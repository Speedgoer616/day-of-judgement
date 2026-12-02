// THE PURGE — integração com o Win11Debloat (Raphire, licença MIT).
// Usa os mesmos arquivos .reg do projeto: aplicar = reg import, desfazer = reg import do arquivo Undo.
const path = require('path');
const { ps, psJson, run, inject, arr } = require('./ps');
const DATA = require('./debloat-data.json');

let regRoot = path.join(__dirname, '..', 'assets', 'debloat');
function setRegRoot(p) { regRoot = p; }

function loc(o, lang, keys) { if (!o || lang === 'pt' || !o.i18n || !o.i18n[lang]) { const { i18n, ...r } = o; return r; } const t = o.i18n[lang]; const { i18n, ...r } = o; if (typeof t === 'string') { r[keys[0]] = t || r[keys[0]]; return r; } for (const k of keys) if (t[k]) r[k] = t[k]; return r; }
function forBuild(build, lang = 'pt') {
  const ok = x => (!x.min || build >= x.min) && (!x.max || build <= x.max);
  return { categories: DATA.categories.map(c => loc(c, lang, ['label'])), features: DATA.features.filter(ok).map(({ ops, ...f }) => loc(f, lang, ['label', 'tip'])),
    groups: DATA.groups.map(g => { const r = loc(g, lang, ['label', 'tip']); r.options = g.options.map(o => loc(o, lang, ['label'])); return r; }), defaults: DATA.defaults };
}
function appsLoc(list, lang) { return list.map(a => lang !== 'pt' && a.i18n && a.i18n[lang] ? { ...a, desc: a.i18n[lang] } : a); }

const same = (cur, o) => {
  if (o.chk === 'nokey') return cur === null || cur === undefined;
  if (o.t === 'skip') return true;
  if (o.v === null) return cur === null || cur === undefined;
  if (cur === null || cur === undefined) return false;
  if (o.t === 'd') return (Number(cur) >>> 0) === (o.v >>> 0);
  if (o.t === 'b') return Array.isArray(cur) && cur.length === o.v.length && cur.every((x, i) => x === o.v[i]);
  return String(cur) === String(o.v);
};

async function state(build) {
  const feats = DATA.features.filter(x => (!x.min || build >= x.min) && (!x.max || build <= x.max));
  const reads = [];
  const seen = new Map();
  for (const f of feats) for (const o of f.ops) {
    const key = o.k + '|' + (o.chk || o.n);
    if (!seen.has(key)) { seen.set(key, reads.length); reads.push({ k: o.k, n: o.n || '', c: o.chk || '' }); }
  }
  const vals = arr(await psJson(`$r=New-Object System.Collections.ArrayList
foreach($o in ${inject(reads)}){ $v=$null
  if($o.c -eq 'nokey'){ if(Test-Path -LiteralPath $o.k){ $v=1 } }
  else { try { $v=(Get-ItemProperty -LiteralPath $o.k -Name $o.n -ErrorAction Stop).($o.n) } catch {}; if($v -is [byte[]]){ $v=@($v | ForEach-Object { [int]$_ }) } }
  [void]$r.Add($v) }
ConvertTo-Json -InputObject @($r) -Depth 4 -Compress`, { label: 'lendo estado dos ajustes do Win11Debloat', timeout: 120000, fast: true }));
  const st = {};
  for (const f of feats) st[f.id] = f.ops.every(o => same(vals[seen.get(o.k + '|' + (o.chk || o.n))], o));
  return st;
}

async function importReg(file) {
  const r = await run('reg.exe', ['import', file], { timeout: 60000 });
  if (r.code !== 0) throw new Error(r.out.trim() || 'reg import falhou');
  return 'ok';
}
async function apply(id) {
  const f = DATA.features.find(x => x.id === id); if (!f) throw new Error('Ajuste desconhecido');
  return importReg(path.join(regRoot, f.reg));
}
async function undo(id) {
  const f = DATA.features.find(x => x.id === id); if (!f || !f.undo) throw new Error('Este ajuste não tem desfazer — escolha outra opção do grupo.');
  return importReg(path.join(regRoot, 'Undo', f.undo));
}
async function restartExplorer() {
  return ps(`Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue; Start-Sleep -Milliseconds 1500; if(-not (Get-Process explorer -ErrorAction SilentlyContinue)){ Start-Process explorer.exe }; 'ok'`, { label: 'reiniciando o Explorer' });
}

// ---------- bloatware ----------
async function installedApps() {
  const appx = DATA.apps.filter(a => a.method === 'Appx');
  const found = arr(await psJson(`$ids=${inject(appx.map(a => a.id))}
$all=@(Get-AppxPackage -AllUsers -ErrorAction SilentlyContinue) + @(Get-AppxPackage -ErrorAction SilentlyContinue)
$prov=@(Get-AppxProvisionedPackage -Online -ErrorAction SilentlyContinue)
$r=@(); foreach($id in $ids){ $p=$all | Where-Object { $_.Name -like "*$id*" } | Select-Object -First 1; $v=$prov | Where-Object { $_.DisplayName -like "*$id*" } | Select-Object -First 1
 if($p -or $v){ $r+=[pscustomobject]@{id=$id;installed=[bool]$p;provisioned=[bool]$v} } }
@($r) | ConvertTo-Json -Compress`, { label: 'procurando bloatware (lista do Win11Debloat)', timeout: 180000 }));
  const map = new Map(found.map(f => [f.id, f]));
  return DATA.apps.filter(a => a.method === 'WinGet' || map.has(a.id)).map(a => ({ ...a, ...(map.get(a.id) || { installed: null }) }));
}
async function installedAppsLoc(lang) { return appsLoc(await installedApps(), lang);
}

async function removeApps(ids, onData) {
  const appx = ids.filter(id => DATA.apps.find(a => a.id === id && a.method === 'Appx'));
  const wg = ids.filter(id => DATA.apps.find(a => a.id === id && a.method === 'WinGet'));
  const res = { ok: [], fail: [] };
  if (appx.length) {
    const r = arr(await psJson(`$out=@(); foreach($id in ${inject(appx)}){ $pat="*$id*"; $ok=$true
  foreach($p in @(Get-AppxPackage -AllUsers -Name $pat -ErrorAction SilentlyContinue)){ try { Remove-AppxPackage -Package $p.PackageFullName -AllUsers -ErrorAction Stop } catch { try { Remove-AppxPackage -Package $p.PackageFullName -ErrorAction Stop } catch { $ok=$false } } }
  foreach($p in @(Get-AppxPackage -Name $pat -ErrorAction SilentlyContinue)){ try { Remove-AppxPackage -Package $p.PackageFullName -ErrorAction Stop } catch { $ok=$false } }
  foreach($v in @(Get-AppxProvisionedPackage -Online -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -like $pat })){ try { Remove-AppxProvisionedPackage -Online -PackageName $v.PackageName -ErrorAction Stop | Out-Null } catch {} }
  $out+=[pscustomobject]@{id=$id;ok=$ok} }
@($out) | ConvertTo-Json -Compress`, { label: `removendo ${appx.length} app(s) — método Win11Debloat`, timeout: 900000 }));
    r.forEach(x => (x.ok ? res.ok : res.fail).push(x.id));
  }
  for (const id of wg) {
    const r = await run('winget', ['uninstall', '--accept-source-agreements', '--disable-interactivity', '--silent', '--id', id], { timeout: 600000 });
    onData && onData(r.out);
    const absent = /no installed package|nenhum pacote instalado|not found|não encontrado/i.test(r.out);
    (r.code === 0 || absent ? res.ok : res.fail).push(id);
  }
  return res;
}

module.exports = { installedAppsLoc, forBuild, state, apply, undo, restartExplorer, installedApps, removeApps, setRegRoot };
