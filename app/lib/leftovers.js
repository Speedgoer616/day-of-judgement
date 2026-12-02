// Resquícios de programas e jogos desinstalados (pastas órfãs e entradas de registro quebradas).
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const os = require('os');
const { psJson, ps, inject, arr } = require('./ps');
const steam = require('./steam');
const { walk } = require('./cleaner');

const E = process.env;
const DRIVE = (E.SystemDrive || 'C:') + '\\';
const HOME = os.homedir();
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

// nomes que nunca são resquícios (sistema, compartilhados, contêineres)
const SKIP = /^(microsoft.*|windows.*|common files|windowsapps|modifiablewindowsapps|internet explorer|reference assemblies|msbuild|dotnet|uninstall information|package cache|packages|temp|tmp|programs|comms|connecteddevicesplatform|crashdumps|d3dscache|placeholdertilelogofolder|publishers|virtualstore|history|iconcache.*|fontcache|elevateddiagnostics|backup|ssh|regid\..*|desktop\.ini|nvidia.*|amd|ati|intel|realtek|usoshared|usoprivate|softwaredistribution|apple computer|google|mozilla|day-of-judgement|day of judgement|electron|squirreltemp|npm(-cache)?|pip|node-gyp|\.?nuget|jetbrains|packagemanagement|powershell|windowspowershell|systemcertificates|credentials|crypto|protect|vault|identities|media player|windows defender|windows mail|windows nt|windows photo viewer|windows portable devices|windows security|windows sidebar|windowspowershell|wsl|docker|oracle|java|steam|epic games|xboxgames|origin|ea games|ubisoft|gog galaxy|riot games|battle\.net|blizzard entertainment)$/i;

let lastScan = new Map(); // caminho minúsculo -> candidato

async function signals() {
  return psJson(`$u='HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*'
$apps=@(Get-ItemProperty $u -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName } | ForEach-Object { [pscustomobject]@{n=[string]$_.DisplayName;p=[string]$_.Publisher;l=[string]$_.InstallLocation;u=[string]$_.UninstallString;i=[string]$_.DisplayIcon;k=[string]$_.PSPath;sys=($_.SystemComponent -eq 1)} })
$appx=@(Get-AppxPackage -ErrorAction SilentlyContinue | ForEach-Object { [string]$_.Name })
$svc=@(Get-CimInstance Win32_Service -ErrorAction SilentlyContinue | ForEach-Object { [string]$_.PathName })
$proc=@(Get-Process -ErrorAction SilentlyContinue | ForEach-Object { try { [string]$_.Path } catch {} } | Where-Object { $_ })
$run=@(Get-CimInstance Win32_StartupCommand -ErrorAction SilentlyContinue | ForEach-Object { [string]$_.Command })
[pscustomobject]@{apps=$apps;appx=$appx;svc=$svc;proc=$proc;run=$run} | ConvertTo-Json -Depth 4 -Compress`, { label: 'coletando programas instalados, serviços e processos', timeout: 180000 });
}

function exeFrom(s) { if (!s) return null; s = s.trim(); const q = s.match(/^"([^"]+)"/); if (q) return q[1]; const m = s.match(/^(.+?\.exe)/i); return m ? m[1] : null; }

async function scan(onProgress) {
  const sig = await signals();
  const apps = arr(sig.apps), names = [], paths = [];
  for (const a of apps) {
    for (const w of [a.n, a.p]) { const n = norm(w); if (n.length >= 4) names.push(n); }
    // primeira palavra significativa do nome ("Riot Vanguard" -> "riot")
    const first = norm(String(a.n).split(/[\s\-_.]+/)[0]); if (first.length >= 5) names.push(first);
    for (const p of [a.l, exeFrom(a.u), exeFrom(a.i)]) if (p) paths.push(path.resolve(p.replace(/,\d+$/, '')).toLowerCase());
  }
  arr(sig.appx).forEach(n => { const s = norm(n.split('.').pop()); if (s.length >= 4) names.push(s); });
  [...arr(sig.svc), ...arr(sig.proc), ...arr(sig.run)].forEach(s => { const e = exeFrom(s); if (e) paths.push(path.resolve(e).toLowerCase()); });
  const nameSet = [...new Set(names)];
  const used = (p, base) => {
    const lp = p.toLowerCase();
    if (paths.some(x => x === lp || x.startsWith(lp + '\\'))) return 'em uso por um programa instalado';
    const n = norm(base); if (n.length < 3) return 'nome curto demais para afirmar';
    if (nameSet.some(x => x === n || (n.length >= 4 && x.includes(n)) || (x.length >= 5 && n.includes(x)))) return 'nome bate com um programa instalado';
    return null;
  };

  const roots = [
    { p: path.join(DRIVE, 'Program Files'), label: 'Arquivos de Programas', base: 'alta' },
    { p: path.join(DRIVE, 'Program Files (x86)'), label: 'Arquivos de Programas (x86)', base: 'alta' },
    { p: E.ProgramData || path.join(DRIVE, 'ProgramData'), label: 'ProgramData', base: 'media' },
    { p: path.join(E.LOCALAPPDATA || '', 'Programs'), label: 'AppData\\Local\\Programs', base: 'alta' },
    { p: E.LOCALAPPDATA, label: 'AppData\\Local', base: 'media' },
    { p: E.APPDATA, label: 'AppData\\Roaming', base: 'media' },
    { p: path.join(HOME, 'AppData', 'LocalLow'), label: 'AppData\\LocalLow', base: 'media' },
    { p: path.join(HOME, 'Documents', 'My Games'), label: 'Documentos\\My Games', base: 'baixa' },
    { p: path.join(HOME, 'Saved Games'), label: 'Jogos Salvos', base: 'baixa' },
  ].filter(r => r.p && fs.existsSync(r.p));

  const out = [];
  const now = Date.now();
  const add = async (p, label, conf, why) => {
    let st; try { st = await fsp.lstat(p); } catch { return; }
    if (!st.isDirectory() || st.isSymbolicLink()) return;
    onProgress && onProgress(p);
    const files = []; await walk(p, files, null, 150000);
    const size = files.reduce((a, f) => a + f.size, 0);
    const newest = files.reduce((a, f) => Math.max(a, f.mtime), st.mtimeMs);
    let c = conf;
    const recent = now - newest < 30 * 864e5;
    if (recent) c = 'baixa';
    out.push({ p, name: path.basename(p), root: label, size, files: files.length, mtime: newest, conf: c, why: why + (recent ? ' · modificado nos últimos 30 dias (pode estar em uso)' : '') });
  };

  for (const r of roots) {
    let items = []; try { items = await fsp.readdir(r.p, { withFileTypes: true }); } catch { continue; }
    for (const it of items) {
      if (!it.isDirectory() || it.isSymbolicLink() || SKIP.test(it.name) || it.name.startsWith('.') || it.name.startsWith('$')) continue;
      const p = path.join(r.p, it.name);
      if (used(p, it.name)) continue;
      await add(p, r.label, r.base, 'nenhum programa instalado, serviço ou processo aponta para esta pasta');
    }
  }

  // Steam: jogos/workshop/shaders sem appmanifest
  const games = await steam.games();
  for (const lib of await steam.libraries()) {
    const sa = path.join(lib, 'steamapps');
    const dirs = new Set(games.filter(g => g.lib === lib).map(g => g.installdir.toLowerCase()));
    const ids = new Set(games.map(g => String(g.appid)));
    let common = []; try { common = await fsp.readdir(path.join(sa, 'common'), { withFileTypes: true }); } catch {}
    for (const c of common) if (c.isDirectory() && !dirs.has(c.name.toLowerCase()) && !/steamworks shared|steam controller configs|steamvr/i.test(c.name)) await add(path.join(sa, 'common', c.name), 'Steam (jogos)', 'alta', 'jogo não está mais instalado na Steam (sem appmanifest)');
    for (const sub of ['shadercache', 'workshop\\content', 'compatdata']) {
      let ents = []; try { ents = await fsp.readdir(path.join(sa, sub), { withFileTypes: true }); } catch {}
      for (const c of ents) if (c.isDirectory() && /^\d+$/.test(c.name) && !ids.has(c.name)) await add(path.join(sa, sub, c.name), 'Steam (' + sub.split('\\')[0] + ')', 'alta', `dados do app ${c.name}, que não está instalado`);
    }
  }

  // entradas de desinstalação quebradas
  const fsExists = p => { try { return fs.existsSync(p); } catch { return false; } };
  const orphanReg = apps.filter(a => !a.sys && a.u && !/msiexec/i.test(a.u) && !/^rundll32/i.test(a.u)).filter(a => { const e = exeFrom(a.u); return e && !fsExists(e) && (!a.l || !fsExists(a.l)); }).map(a => ({ key: a.k, name: a.n, un: a.u }));

  out.sort((a, b) => ({ alta: 0, media: 1, baixa: 2 }[a.conf] - { alta: 0, media: 1, baixa: 2 }[b.conf]) || b.size - a.size);
  lastScan = new Map(out.map(c => [c.p.toLowerCase(), c]));
  return { folders: out, registry: orphanReg };
}

function isCandidate(p) { return lastScan.has(String(p).toLowerCase()); }
function forget(p) { lastScan.delete(String(p).toLowerCase()); }

async function removeRegistry(entries, backupDir) {
  return psJson(`$a=${inject({ entries, dir: backupDir })}; New-Item -ItemType Directory -Path $a.dir -Force | Out-Null; $ok=0; $fail=0
foreach($e in $a.entries){ try { $native=($e.key -replace '^Microsoft\\.PowerShell\\.Core\\\\Registry::',''); $f=Join-Path $a.dir ((($e.name -replace '[^\\w\\-]','_')) + '_' + (Get-Date -Format yyyyMMddHHmmss) + '.reg'); reg.exe export "$native" "$f" /y | Out-Null; Remove-Item -LiteralPath $e.key -Recurse -Force -ErrorAction Stop; $ok++ } catch { $fail++ } }
[pscustomobject]@{ok=$ok;fail=$fail} | ConvertTo-Json -Compress`, { label: `removendo ${entries.length} entrada(s) órfã(s) do registro (com backup .reg)` });
}

module.exports = { scan, isCandidate, forget, removeRegistry };
