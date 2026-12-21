// Instalação dos aliados open source e dos apps do WinUtil.
// 1) winget (procurado também fora do PATH, com fonte "winget" forçada e conserto automático da fonte);
// 2) se o winget faltar ou falhar, os aliados são baixados direto da Release oficial no GitHub e instalados em silêncio;
// 3) no fim confere no registro se o programa ficou mesmo instalado.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { ps, psJson, stream, inject, run } = require('./ps');

const ALLIES = {
  'BleachBit.BleachBit': { name: 'BleachBit', repo: 'bleachbit/bleachbit', asset: /^BleachBit-[\d.]+-setup\.exe$/i, args: '/S', reg: 'BleachBit' },
  'WinDirStat.WinDirStat': { name: 'WinDirStat', repo: 'windirstat/windirstat', asset: /^WinDirStat(-[\d.]+)?-x64\.msi$/i, msi: true, reg: 'WinDirStat' },
  'WinsiderSS.SystemInformer': { name: 'System Informer', repo: 'winsiderss/systeminformer', asset: /-release-setup\.exe$/i, args: '-silent', reg: 'System Informer' },
  'Henry++.simplewall': { name: 'simplewall', repo: 'henrypp/simplewall', asset: /^simplewall-[\d.]+-setup\.exe$/i, args: '/S', reg: 'simplewall' },
  'Klocman.BulkCrapUninstaller': { name: 'Bulk Crap Uninstaller', repo: 'BCUninstaller/Bulk-Crap-Uninstaller', asset: /_setup\.exe$/i, args: '/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /SP-', reg: 'Bulk Crap Uninstaller|BCUninstaller' },
  'Henry++.MemReduct': { name: 'Mem Reduct', repo: 'henrypp/memreduct', asset: /^memreduct-[\d.]+-setup\.exe$/i, args: '/S', reg: 'Mem Reduct' },
};

async function installed(regex) {
  if (!regex) return null;
  try {
    const r = await psJson(`$re=${inject(regex)}; $k='HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*'
$x=@(Get-ItemProperty $k -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -match $re } | Select-Object -First 1); if($x.Count){ [pscustomobject]@{name=[string]$x[0].DisplayName;ver=[string]$x[0].DisplayVersion} | ConvertTo-Json -Compress } else { 'null' }`, { timeout: 30000, fast: true });
    return r || null;
  } catch { return null; }
}

let wingetPath;
async function findWinget() {
  if (wingetPath !== undefined) return wingetPath;
  try {
    const r = await ps(`$c=Get-Command winget.exe -ErrorAction SilentlyContinue; if($c){ $c.Source; return }
$a=Join-Path $env:LOCALAPPDATA 'Microsoft\\WindowsApps\\winget.exe'; if(Test-Path -LiteralPath $a){ $a; return }
$p=Get-AppxPackage -Name Microsoft.DesktopAppInstaller -ErrorAction SilentlyContinue | Sort-Object Version -Descending | Select-Object -First 1
if($p){ $e=Join-Path $p.InstallLocation 'winget.exe'; if(Test-Path -LiteralPath $e){ $e; return } }; ''`, { timeout: 30000 });
    wingetPath = String(r || '').trim().split(/\r?\n/).pop() || null;
  } catch { wingetPath = null; }
  return wingetPath;
}

// códigos do winget (HRESULT) que interessam
const HR = c => (c >>> 0).toString(16).toUpperCase();
const ALREADY = new Set(['8A150061', '8A15002B']); // já instalado / nada a atualizar
const SOURCE = new Set(['8A15000F', '8A150008', '8A150046', '8A15003B']); // fonte quebrada / dados faltando

async function viaWinget(id, onData) {
  const w = await findWinget();
  if (!w) { onData('\n! winget não encontrado neste Windows (o "Instalador de Aplicativo" da Microsoft Store está faltando ou desatualizado).\n'); return { code: -1, nowinget: true }; }
  const cmd = `"${w}" install --id ${id} -e --source winget --accept-package-agreements --accept-source-agreements --disable-interactivity --silent`;
  onData(`\n$ winget install --id ${id} -e --source winget --silent\n`);
  let code = await stream(cmd, onData, { label: 'winget ' + id });
  if (code !== 0 && SOURCE.has(HR(code))) {
    onData('\n! fonte do winget com problema — consertando (source reset/update) e tentando de novo...\n');
    await stream(`"${w}" source reset --force --disable-interactivity`, onData, { label: 'winget source reset' });
    await stream(`"${w}" source update --disable-interactivity`, onData, { label: 'winget source update' });
    code = await stream(cmd, onData, { label: 'winget ' + id + ' (2ª tentativa)' });
  }
  if (code !== 0) onData(`\n[winget terminou com o código 0x${HR(code)}${ALREADY.has(HR(code)) ? ' — já estava instalado' : ''}]\n`);
  return { code: ALREADY.has(HR(code)) ? 0 : code };
}

async function download(url, file, onData) {
  const { net } = require('electron');
  const res = await net.fetch(url, { headers: { 'User-Agent': 'DayOfJudgement' } });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const total = +res.headers.get('content-length') || 0;
  const out = fs.createWriteStream(file);
  const reader = res.body.getReader();
  let got = 0, step = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    got += value.length;
    if (!out.write(Buffer.from(value))) await new Promise(r => out.once('drain', r));
    const pct = total ? Math.floor(got / total * 10) : 0;
    if (pct > step) { step = pct; onData(`  ${pct * 10}%  (${(got / 1048576).toFixed(1)} MB)\n`); }
  }
  await new Promise((r, j) => out.end(e => e ? j(e) : r()));
  if (total && got !== total) throw new Error('download incompleto');
  return got;
}

async function viaGitHub(a, onData) {
  const { net } = require('electron');
  onData(`\n$ github: ${a.repo} (Release mais recente)\n`);
  const r = await net.fetch(`https://api.github.com/repos/${a.repo}/releases/latest`, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'DayOfJudgement' } });
  if (!r.ok) throw new Error('GitHub respondeu ' + r.status);
  const rel = await r.json();
  const asset = (rel.assets || []).find(x => a.asset.test(x.name));
  if (!asset) throw new Error('nenhum instalador para Windows na Release ' + rel.tag_name);
  onData(`  versão ${rel.tag_name} · ${asset.name} (${(asset.size / 1048576).toFixed(1)} MB)\n`);
  const dir = path.join(os.tmpdir(), 'doj-allies'); fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, asset.name);
  await download(asset.browser_download_url, file, onData);
  try { const sig = await ps(`$s=Get-AuthenticodeSignature -LiteralPath ${inject(file)}; "$($s.Status) $(if($s.SignerCertificate){ $s.SignerCertificate.Subject -replace '^.*?CN=([^,]+).*$','$1' })"`, { timeout: 30000 }); onData(`  assinatura: ${String(sig).trim() || 'sem assinatura'}\n`); } catch {}
  onData(`$ instalando em silêncio...\n`);
  const res = a.msi ? await run('msiexec.exe', ['/i', file, '/qn', '/norestart'], { timeout: 900000 }) : await run(file, a.args.split(' '), { timeout: 900000 });
  if (res.out) onData(res.out + '\n');
  try { fs.unlinkSync(file); } catch {}
  return { code: res.code };
}

async function install(id, onData = () => {}) {
  const a = ALLIES[id];
  const regex = a ? a.reg : null;
  if (regex) { const have = await installed(regex); if (have) { onData(`\n✓ ${have.name} ${have.ver || ''} já está instalado.\n`); return { code: 0, already: true, method: 'none' }; } }
  let w = { code: -1 };
  try { w = await viaWinget(id, onData); } catch (e) { onData('\n! winget: ' + e.message + '\n'); }
  if (w.code === 0) { onData('\n✓ instalado pelo winget\n'); return { code: 0, method: 'winget' }; }
  if (!a) {
    if (w.nowinget) onData('\nInstale o "Instalador de Aplicativo" pela Microsoft Store e tente de novo.\n');
    return { code: w.code || -1, method: 'winget', nowinget: !!w.nowinget };
  }
  onData('\n— tentando direto pelo GitHub oficial do projeto —\n');
  try {
    const g = await viaGitHub(a, onData);
    const ok = await installed(regex);
    onData(ok ? `\n✓ ${ok.name} instalado pelo GitHub\n` : `\n× o instalador terminou (código ${g.code}) mas o programa não apareceu na lista de instalados\n`);
    return { code: ok ? 0 : (g.code || -1), method: 'github' };
  } catch (e) { onData('\n× GitHub: ' + e.message + '\n'); return { code: -1, method: 'github' }; }
}

module.exports = { install, findWinget, installed, ALLIES };
