// Atualização rápida sem baixar um novo .exe: só o pacote do app (app.asar, ~15 MB) é trocado.
// Fonte: Releases de um repositório do GitHub. Cada release traz doj-app.asar + doj-update.json,
// assinado com a chave privada do autor (tools/keys) — o app só aceita pacotes com assinatura válida.
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { app, net } = require('electron');
const ofs = require('original-fs'); // grava o .asar sem o Electron tentar "abrir" o arquivo

const PUBKEY = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEACRUxVRKFyLJEHO81Ubx0Nk08+PrxP3ZIXrfn4IUfCQU=
-----END PUBLIC KEY-----`;

const SHELL = app.getVersion(); // versão do executável instalado
const RUNNING = (global.__DOJ_UPDATE__ && global.__DOJ_UPDATE__.version) || SHELL;
const dir = () => path.join(app.getPath('userData'), 'updates');

function cmp(a, b) { const x = String(a).replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0), y = String(b).replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0) ? 1 : -1; } return 0; }
const signed = m => `${m.version}\n${m.sha256}\n${m.minShell || '0.0.0'}\n${m.size || 0}`;
function verify(m) { try { return crypto.verify(null, Buffer.from(signed(m)), PUBKEY, Buffer.from(m.sig, 'base64')); } catch { return false; } }

async function getJson(url) {
  const r = await net.fetch(url, { headers: { 'User-Agent': 'DayOfJudgement/' + RUNNING, Accept: 'application/vnd.github+json' } });
  if (r.status === 404) throw new Error('Repositório ou release não encontrado (' + url.split('/repos/')[1] + ')');
  if (!r.ok) throw new Error('GitHub respondeu ' + r.status);
  return r.json();
}

async function check(repo) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo || '')) throw new Error('Repositório inválido — use o formato dono/nome');
  const rel = await getJson(`https://api.github.com/repos/${repo}/releases/latest`);
  const a = (rel.assets || []);
  const mf = a.find(x => x.name === 'doj-update.json'), pk = a.find(x => x.name === 'doj-app.asar');
  if (!mf || !pk) return { available: false, running: RUNNING, shell: SHELL, latest: rel.tag_name, reason: 'a release mais recente não tem doj-update.json + doj-app.asar' };
  const m = await (await net.fetch(mf.browser_download_url, { headers: { 'User-Agent': 'DayOfJudgement' } })).json();
  if (!verify(m)) throw new Error('Assinatura inválida no pacote de atualização — ignorado por segurança.');
  const needsShell = cmp(SHELL, m.minShell || '0.0.0') < 0;
  return { available: cmp(m.version, RUNNING) > 0 && !needsShell, needsShell, version: m.version, notes: m.notes || rel.body || '', size: m.size, url: pk.browser_download_url, manifest: m, running: RUNNING, shell: SHELL, published: rel.published_at };
}

async function download(info, onProgress = () => {}) {
  const m = info.manifest;
  if (!verify(m)) throw new Error('Assinatura inválida.');
  const r = await net.fetch(info.url, { headers: { 'User-Agent': 'DayOfJudgement' } });
  if (!r.ok) throw new Error('Falha no download: ' + r.status);
  const reader = r.body.getReader(); const chunks = []; let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(Buffer.from(value)); got += value.length; onProgress(got, m.size); }
  const buf = Buffer.concat(chunks);
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  if (sha !== m.sha256) throw new Error('O arquivo baixado não confere (sha256). Tente de novo.');
  const target = path.join(dir(), m.version); fs.mkdirSync(target, { recursive: true });
  const tmp = path.join(target, 'app.asar.part'); ofs.writeFileSync(tmp, buf); ofs.renameSync(tmp, path.join(target, 'app.asar'));
  fs.writeFileSync(path.join(dir(), 'current.json'), JSON.stringify({ version: m.version, at: Date.now() }));
  // limpa versões antigas (mantém a atual e a anterior)
  try { const keep = new Set([m.version, RUNNING]); for (const v of fs.readdirSync(dir())) { if (/^\d+\.\d+\.\d+$/.test(v) && !keep.has(v)) ofs.rmSync(path.join(dir(), v), { recursive: true, force: true }); } } catch {}
  return { version: m.version };
}

// chamado quando a interface carregou bem: zera o contador de falhas do boot
function markGood() { try { fs.writeFileSync(path.join(dir(), 'boot.json'), JSON.stringify({ version: RUNNING, tries: 0 })); } catch {} }
function rollback() { try { fs.unlinkSync(path.join(dir(), 'current.json')); } catch {} return true; }
function info() { return { running: RUNNING, shell: SHELL, updated: RUNNING !== SHELL, electron: process.versions.electron }; }

module.exports = { check, download, markGood, rollback, info, cmp };
