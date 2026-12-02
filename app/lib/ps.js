// Helpers para rodar PowerShell e comandos com saída em tempo real.
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

// Linhas de comando do Windows têm limite (~32 mil caracteres). Scripts grandes vão para um .ps1 temporário
// (corrige o erro spawn ENAMETOOLONG).
function psArgs(script) {
  const full = PRELUDE + script;
  if (full.length < 6000) return { args: ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(full, 'utf16le').toString('base64')], cleanup: () => {} };
  const dir = path.join(os.tmpdir(), 'day-of-judgement');
  try { fs.mkdirSync(dir, { recursive: true }); } catch {}
  const file = path.join(dir, 'doj_' + process.pid + '_' + Date.now() + '_' + Math.random().toString(36).slice(2) + '.ps1');
  fs.writeFileSync(file, '\ufeff' + full, 'utf8');
  return { args: ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', file], cleanup: () => { try { fs.unlinkSync(file); } catch {} } };
}

let logger = () => {};
function setLogger(fn) { logger = fn; }

const PRELUDE = "$ProgressPreference='SilentlyContinue';$WarningPreference='SilentlyContinue';" +
  "[Console]::OutputEncoding=[Text.Encoding]::UTF8;$OutputEncoding=[Text.Encoding]::UTF8;";

function encode(script) {
  return Buffer.from(PRELUDE + script, 'utf16le').toString('base64');
}

// Embute dados JS no script com segurança (base64 -> JSON)
function inject(data) {
  const b64 = Buffer.from(JSON.stringify(data), 'utf8').toString('base64');
  return `($([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${b64}'))) | ConvertFrom-Json)`;
}

function decode(buf) {
  // sfc.exe e alguns utilitários escrevem UTF-16LE
  let zeros = 0;
  for (let i = 1; i < Math.min(buf.length, 400); i += 2) if (buf[i] === 0) zeros++;
  if (buf.length > 4 && zeros > Math.min(buf.length, 400) / 4) return buf.toString('utf16le').replace(/\0/g, '');
  return buf.toString('utf8');
}

function ps(script, { timeout = 120000, label } = {}) {
  return new Promise((resolve, reject) => {
    if (label) logger('cmd', `powershell :: ${label}`);
    const a = psArgs(script);
    const p = spawn('powershell.exe', a.args, { windowsHide: true });
    let out = [], err = [];
    const t = setTimeout(() => { try { p.kill(); } catch {} reject(new Error('Tempo esgotado: ' + (label || 'powershell'))); }, timeout);
    p.stdout.on('data', d => out.push(d));
    p.stderr.on('data', d => err.push(d));
    p.on('error', e => { clearTimeout(t); reject(e); });
    p.on('close', code => {
      clearTimeout(t); a.cleanup();
      const so = decode(Buffer.concat(out)).trim();
      const se = decode(Buffer.concat(err)).trim();
      if (code !== 0 && !so) return reject(new Error(se || `PowerShell saiu com código ${code}`));
      resolve(so);
    });
  });
}

// ---------- PowerShell persistente (consultas rápidas) ----------
// Abrir um powershell.exe custa de 0,3 s (SSD) a 2 s (HD/PC fraco). Leituras frequentes passam por um
// processo que fica aberto e executa um script por vez.
const WORKER = PRELUDE + `
while($true){ $l=[Console]::In.ReadLine(); if($null -eq $l){ break }
 $sp=$l.IndexOf(' '); $id=$l.Substring(0,$sp); $code=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($l.Substring($sp+1)))
 $ok=1; try { $o=(& ([scriptblock]::Create($code)) 2>$null | Out-String -Width 8192) } catch { $ok=0; $o=$_.Exception.Message }
 [Console]::Out.WriteLine('@@DOJ@@ '+$id+' '+$ok+' '+[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes([string]$o))); [Console]::Out.Flush() }`;
let wk = null, wkBuf = '', wkSeq = 0;
const wkQueue = [];
let wkCur = null;
function wkStart() {
  if (wk) return wk;
  wk = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(WORKER, 'utf16le').toString('base64')], { windowsHide: true });
  wkBuf = '';
  wk.stdout.on('data', d => {
    wkBuf += d.toString('utf8');
    let i;
    while ((i = wkBuf.indexOf('\n')) >= 0) {
      const line = wkBuf.slice(0, i).trim(); wkBuf = wkBuf.slice(i + 1);
      if (!line.startsWith('@@DOJ@@ ') || !wkCur) continue;
      const [, id, ok, b64] = line.split(' ');
      if (+id !== wkCur.id) continue;
      const job = wkCur; wkCur = null; clearTimeout(job.timer);
      const out = Buffer.from(b64 || '', 'base64').toString('utf8').trim();
      ok === '1' ? job.resolve(out) : job.reject(new Error(out || 'erro no PowerShell'));
      wkNext();
    }
  });
  wk.on('error', () => { wkKill(new Error('PowerShell indisponível')); });
  wk.on('close', () => { const w = wk; wk = null; if (wkCur && w) { const j = wkCur; wkCur = null; clearTimeout(j.timer); j.fallback(); } wkNext(); });
  return wk;
}
function wkKill(err) { try { wk && wk.kill(); } catch {} wk = null; if (wkCur) { const j = wkCur; wkCur = null; clearTimeout(j.timer); j.reject(err); } }
function wkNext() {
  if (wkCur || !wkQueue.length) return;
  const job = wkQueue.shift(); wkCur = job;
  try { wkStart(); } catch { wkCur = null; return job.fallback(); }
  job.timer = setTimeout(() => { wkKill(new Error('Tempo esgotado: ' + (job.label || 'consulta'))); wkNext(); }, job.timeout);
  wk.stdin.write(job.id + ' ' + Buffer.from(job.script, 'utf8').toString('base64') + '\n');
}
function psFast(script, { timeout = 60000, label } = {}) {
  if (process.platform !== 'win32') return ps(script, { timeout, label });
  return new Promise((resolve, reject) => {
    const job = { id: ++wkSeq, script, timeout, label, resolve, reject, fallback: () => ps(script, { timeout, label }).then(resolve, reject) };
    wkQueue.push(job); wkNext();
  });
}
function psStop() { try { wk && wk.stdin.end(); } catch {} try { wk && wk.kill(); } catch {} wk = null; }

async function psJson(script, opts = {}) {
  const out = opts.fast ? await psFast(script, opts) : await ps(script, opts);
  if (!out) return null;
  const start = out.search(/[\[{]/);
  try { return JSON.parse(start > 0 ? out.slice(start) : out); }
  catch (e) { throw new Error('Resposta inválida do PowerShell: ' + out.slice(0, 300)); }
}

function arr(x) { return Array.isArray(x) ? x : (x == null ? [] : [x]); }

// Executa comando e envia a saída linha a linha
function stream(command, onData, { label } = {}) {
  return new Promise((resolve) => {
    logger('cmd', `exec :: ${label || command}`);
    const p = spawn('cmd.exe', ['/d', '/s', '/c', `chcp 65001>nul & ${command}`], { windowsHide: true, windowsVerbatimArguments: true });
    const handle = d => onData(decode(d).replace(/\r(?!\n)/g, '\n'));
    p.stdout.on('data', handle);
    p.stderr.on('data', handle);
    p.on('error', e => { onData('\n[erro] ' + e.message + '\n'); resolve(-1); });
    p.on('close', code => resolve(code));
  });
}

// PowerShell com saída em tempo real
function psStream(script, onData, { label } = {}) {
  return new Promise((resolve) => {
    logger('cmd', `powershell :: ${label || 'script'}`);
    const a = psArgs(script);
    const p = spawn('powershell.exe', a.args, { windowsHide: true });
    const handle = d => onData(decode(d));
    p.stdout.on('data', handle); p.stderr.on('data', handle);
    p.on('error', e => { onData('\n[erro] ' + e.message + '\n'); resolve(-1); });
    p.on('close', code => { a.cleanup(); resolve(code); });
  });
}

function run(file, args, { timeout = 60000 } = {}) {
  return new Promise((resolve) => {
    const p = spawn(file, args, { windowsHide: true });
    let out = [];
    const t = setTimeout(() => { try { p.kill(); } catch {} }, timeout);
    p.stdout.on('data', d => out.push(d));
    p.stderr.on('data', d => out.push(d));
    p.on('error', () => { clearTimeout(t); resolve({ code: -1, out: '' }); });
    p.on('close', code => { clearTimeout(t); resolve({ code, out: decode(Buffer.concat(out)) }); });
  });
}

module.exports = { psArgs, ps, psFast, psStop, psJson, stream, psStream, run, inject, arr, setLogger };
