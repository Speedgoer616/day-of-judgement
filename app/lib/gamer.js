// Modo Jogo automático: detecta jogos da biblioteca Steam (inclusive não-Steam adicionados nela) e aplica um boost.
const { spawn } = require('child_process');
const path = require('path');
const { psArgs, ps, inject } = require('./ps');
const steam = require('./steam');
const sys = require('./system');

let watcher = null, cfg = null, emit = () => {}, log = () => {};
let lib = { dirs: [], exes: [], names: {} };
const active = new Map(); // pid -> nome do jogo
let saved = null; // estado antes do boost

const IGNORE_EXE = /(unitycrashhandler|crashreport|crashpad|crash_reporter|vc_?redist|dxsetup|directx|dotnet|uninst|unins\d*|setup|installer|easyanticheat_setup|be_service|steamerrorreporter|ue4prereq|launcherprereq)/i;

async function loadLibrary(extra = []) {
  const g = await steam.games(), s = await steam.shortcuts();
  lib = { dirs: g.map(x => ({ dir: x.dir.toLowerCase() + '\\', name: x.name })), exes: s.map(x => ({ exe: x.exe.toLowerCase(), name: x.name })).concat(extra.map(e => ({ exe: e.toLowerCase(), name: path.basename(e) }))) };
  return { games: g, shortcuts: s };
}

function matchGame(p) {
  if (!p) return null;
  const lp = p.toLowerCase();
  if (IGNORE_EXE.test(path.basename(lp))) return null;
  const d = lib.dirs.find(x => lp.startsWith(x.dir)); if (d) return d.name;
  const e = lib.exes.find(x => x.exe === lp); if (e) return e.name;
  return null;
}

const WATCH = `$ErrorActionPreference='SilentlyContinue'
Register-CimIndicationEvent -ClassName Win32_ProcessStartTrace -SourceIdentifier dojStart | Out-Null
Register-CimIndicationEvent -ClassName Win32_ProcessStopTrace -SourceIdentifier dojStop | Out-Null
[Console]::Out.WriteLine('{"t":"ready"}'); [Console]::Out.Flush()
while($true){ $e=Wait-Event -Timeout 10; if(-not $e){ continue }
  $ev=$e.SourceEventArgs.NewEvent; $id=[int]$ev.ProcessID; $nm=[string]$ev.ProcessName
  if($e.SourceIdentifier -eq 'dojStart'){ Start-Sleep -Milliseconds 250; $p=$null; try { $p=(Get-Process -Id $id -ErrorAction Stop).Path } catch {}; $o=@{t='start';pid=$id;name=$nm;path=$p} } else { $o=@{t='stop';pid=$id;name=$nm} }
  [Console]::Out.WriteLine(($o | ConvertTo-Json -Compress)); [Console]::Out.Flush()
  Remove-Event -EventIdentifier $e.EventIdentifier }`;

async function boostOn(pid, name) {
  log('warn', `MODO JOGO: ${name} detectado — preparando o abate dos recursos`);
  emit({ state: 'on', name });
  const c = cfg.game;
  saved = { plan: null, services: [] };
  if (c.plan) {
    try { const out = await ps(`(powercfg /getactivescheme | Out-String)`); const m = out.match(/([0-9a-f-]{36})/i); saved.plan = m && m[1]; await sys.powerSet('ultimate').catch(() => sys.powerSet('high')); log('ok', 'plano de energia: desempenho máximo'); } catch {}
  }
  if (c.ram) { try { await sys.memClean(['ws', 'modified', 'standby']); log('ok', 'RAM purificada para o jogo'); } catch {} }
  const script = [];
  if (c.priority) script.push(`try { (Get-Process -Id ${pid}).PriorityClass='High' } catch {}`);
  if (c.webhelper) script.push(`Get-Process steamwebhelper -ErrorAction SilentlyContinue | ForEach-Object { try { $_.PriorityClass='BelowNormal' } catch {} }`);
  if (c.services) { script.push(`$s=@(); foreach($n in 'WSearch','wuauserv','SysMain'){ $x=Get-Service $n -ErrorAction SilentlyContinue; if($x -and $x.Status -eq 'Running'){ Stop-Service $n -Force -ErrorAction SilentlyContinue; $s+=$n } }; $s -join ','`); }
  if (c.close && c.closeList && c.closeList.length) script.push(`foreach($n in ${inject(c.closeList)}){ Get-Process -Name ($n -replace '\\.exe$','') -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue }`);
  if (script.length) { try { const out = await ps(script.join('\n'), { label: 'boost do jogo' }); if (c.services) saved.services = (out.trim().split(/\r?\n/).pop() || '').split(',').filter(Boolean); } catch {} }
}

async function boostOff() {
  log('info', 'MODO JOGO: jogo encerrado — devolvendo o PC ao normal');
  emit({ state: 'off' });
  if (!saved) return;
  if (saved.plan) await sys.powerSet(null, saved.plan).catch(() => {});
  if (saved.services.length) await ps(`foreach($n in ${inject(saved.services)}){ Start-Service $n -ErrorAction SilentlyContinue }`).catch(() => {});
  saved = null;
}

async function start(config, emitter, logger) {
  cfg = config; emit = emitter || emit; log = logger || log;
  stop();
  if (process.platform !== 'win32') return { ok: false };
  const l = await loadLibrary(cfg.game.extra || []);
  const a = psArgs(WATCH);
  watcher = spawn('powershell.exe', a.args, { windowsHide: true });
  let buf = '';
  watcher.stdout.on('data', d => {
    buf += d.toString('utf8'); let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line.startsWith('{')) continue;
      let ev; try { ev = JSON.parse(line); } catch { continue; }
      if (ev.t === 'start') { const g = matchGame(ev.path); if (g) { const first = active.size === 0; active.set(ev.pid, g); if (first) boostOn(ev.pid, g); } }
      else if (ev.t === 'stop' && active.has(ev.pid)) { active.delete(ev.pid); if (active.size === 0) boostOff(); }
    }
  });
  watcher.on('close', () => { a.cleanup(); watcher = null; });
  log('ok', `modo jogo automático armado: ${l.games.length} jogos Steam + ${l.shortcuts.length} não-Steam na biblioteca`);
  return { ok: true, games: l.games.length, shortcuts: l.shortcuts.length };
}

function stop() { if (watcher) { try { watcher.kill(); } catch {} watcher = null; } if (active.size) { active.clear(); boostOff(); } }
function status() { return { running: !!watcher, active: [...new Set(active.values())] }; }

module.exports = { start, stop, status, loadLibrary };
