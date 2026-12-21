// THE EXTINCTION — categorias de lixo seguras, varredura, preview e limpeza.
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const { within, isExcluded, SYS, classify } = require('./safety');

const E = process.env;
const LOCAL = E.LOCALAPPDATA || '';
const ROAM = E.APPDATA || '';
const PD = E.ProgramData || 'C:\\ProgramData';
const TEMP = E.TEMP || path.join(LOCAL, 'Temp');

const chromium = (base) => ['Cache\\Cache_Data', 'Code Cache', 'GPUCache', 'Service Worker\\CacheStorage', 'DawnCache', 'DawnGraphiteCache', 'GrShaderCache', 'ShaderCache']
  .map(s => ({ path: path.join(base, '*', s), mode: 'contents' }))
  .concat(['GrShaderCache', 'ShaderCache', 'component_crx_cache'].map(s => ({ path: path.join(base, s), mode: 'contents' })));

const CATEGORIES = [
  { id: 'usertemp', group: 'Sistema', name: 'Temporários do usuário', desc: '%TEMP% — sobras de instaladores e programas. Arquivos recentes são ignorados.', def: true, age: true,
    targets: [{ path: TEMP, mode: 'contents' }] },
  { id: 'wintemp', group: 'Sistema', name: 'Temporários do Windows', desc: 'C:\\Windows\\Temp', def: true, age: true,
    targets: [{ path: path.join(SYS, 'Temp'), mode: 'contents' }] },
  { id: 'thumbs', group: 'Sistema', name: 'Cache de miniaturas', desc: 'Miniaturas do Explorer. São recriadas sozinhas (arquivos em uso ficam).', def: true,
    targets: [{ path: path.join(LOCAL, 'Microsoft\\Windows\\Explorer\\thumbcache_*.db'), mode: 'file' }] },
  { id: 'wer', group: 'Sistema', name: 'Relatórios de erro', desc: 'Windows Error Reporting — relatórios de travamentos já enviados ou na fila.', def: true,
    targets: [{ path: path.join(PD, 'Microsoft\\Windows\\WER\\ReportArchive'), mode: 'contents' }, { path: path.join(PD, 'Microsoft\\Windows\\WER\\ReportQueue'), mode: 'contents' },
      { path: path.join(PD, 'Microsoft\\Windows\\WER\\Temp'), mode: 'contents' }, { path: path.join(LOCAL, 'Microsoft\\Windows\\WER'), mode: 'contents' }] },
  { id: 'dumps', group: 'Sistema', name: 'Despejos de memória', desc: 'Minidumps e dumps de travamento (só úteis para diagnóstico de tela azul).', def: true,
    targets: [{ path: path.join(SYS, 'Minidump'), mode: 'contents' }, { path: path.join(SYS, 'MEMORY.DMP'), mode: 'file' }, { path: path.join(LOCAL, 'CrashDumps'), mode: 'contents' }] },
  { id: 'logs', group: 'Sistema', name: 'Logs antigos do Windows', desc: 'Arquivos .log/.etl de setup e manutenção com mais de 7 dias.', def: false, ageDays: 7, noPrune: true,
    targets: [{ path: path.join(SYS, 'Logs'), mode: 'contents', filter: /\.(log|etl|old)$/i }, { path: path.join(SYS, 'Panther'), mode: 'contents', filter: /\.(log|etl)$/i }] },
  { id: 'prefetch', group: 'Sistema', name: 'Prefetch', desc: 'Dados de pré-carregamento. Apagar NÃO acelera nada — o próximo boot fica um pouco mais lento até o Windows reconstruir.', def: false,
    targets: [{ path: path.join(SYS, 'Prefetch\\*.pf'), mode: 'file' }] },
  // ---------- ProgramData (estudo da pasta: só caches e logs conhecidos) ----------
  { id: 'pd_uso', group: 'ProgramData', name: 'Logs do Windows Update (USOShared)', desc: 'ProgramData\\USOShared\\Logs — rastros ETL do orquestrador de atualizações. Logs com mais de 3 dias.', def: true, ageDays: 3, noPrune: true,
    targets: [{ path: path.join(PD, 'USOShared\\Logs'), mode: 'contents' }] },
  { id: 'pd_edgelog', group: 'ProgramData', name: 'Logs do atualizador do Edge', desc: 'ProgramData\\Microsoft\\EdgeUpdate\\Log.', def: true, ageDays: 1, noPrune: true,
    targets: [{ path: path.join(PD, 'Microsoft\\EdgeUpdate\\Log'), mode: 'contents' }] },
  { id: 'pd_diag', group: 'ProgramData', name: 'Diagnósticos antigos', desc: 'Relatórios de eficiência de energia, dados SQM de telemetria e coletores de log MDM.', def: true, noPrune: true,
    targets: [{ path: path.join(PD, 'Microsoft\\Windows\\Power Efficiency Diagnostics'), mode: 'contents' }, { path: path.join(PD, 'Microsoft\\Windows\\Sqm'), mode: 'contents' }, { path: path.join(PD, 'Microsoft\\DiagnosticLogCSP\\Collectors'), mode: 'contents' }] },
  { id: 'pd_devmeta', group: 'ProgramData', name: 'Cache de metadados de dispositivos', desc: 'Ícones e informações de impressoras/dispositivos. Recriado sozinho.', def: true, noPrune: true,
    targets: [{ path: path.join(PD, 'Microsoft\\Windows\\DeviceMetadataCache'), mode: 'contents' }] },
  { id: 'pd_vs', group: 'ProgramData', name: 'Cache do instalador do Visual Studio', desc: 'Pacotes baixados pelo Visual Studio Installer. Reparar/modificar o VS vai baixar de novo.', def: false,
    targets: [{ path: path.join(PD, 'Microsoft\\VisualStudio\\Packages'), mode: 'contents', filter: /\.(vsix|msi|cab|zip|nupkg|exe|json|xml|txt)$/i }] },
  { id: 'pd_gpu', group: 'ProgramData', name: 'Instaladores de driver de vídeo', desc: 'Drivers baixados pela NVIDIA e pastas de extração C:\\NVIDIA e C:\\AMD (o driver instalado continua).', def: false,
    targets: [{ path: path.join(PD, 'NVIDIA Corporation\\Downloader'), mode: 'contents' }, { path: path.join(PD, 'NVIDIA Corporation\\NV_Cache'), mode: 'contents' },
      { path: path.join(process.env.SystemDrive || 'C:', '\\NVIDIA'), mode: 'contents' }, { path: path.join(process.env.SystemDrive || 'C:', '\\AMD'), mode: 'contents' }] },
  { id: 'pd_apps', group: 'ProgramData', name: 'Caches de launchers e ferramentas', desc: 'GameMaker (runtimes baixados) e Battle.net. São baixados de novo quando necessário.', def: false,
    targets: [{ path: path.join(PD, 'GameMakerStudio2\\Cache'), mode: 'contents' }, { path: path.join(PD, 'Blizzard Entertainment\\Battle.net\\Cache'), mode: 'contents' }, { path: path.join(PD, 'Battle.net\\Agent\\data\\cache'), mode: 'contents' }] },
  { id: 'shaders', group: 'Jogos & GPU', name: 'Cache de shaders', desc: 'DirectX, NVIDIA e AMD. É recriado ao abrir os jogos (primeira partida pode engasgar um pouco).', def: false,
    targets: [{ path: path.join(LOCAL, 'D3DSCache'), mode: 'contents' }, { path: path.join(LOCAL, 'NVIDIA\\DXCache'), mode: 'contents' }, { path: path.join(LOCAL, 'NVIDIA\\GLCache'), mode: 'contents' },
      { path: path.join(LOCAL, 'AMD\\DxCache'), mode: 'contents' }, { path: path.join(LOCAL, 'AMD\\DxcCache'), mode: 'contents' }, { path: path.join(LOCAL, 'AMD\\GLCache'), mode: 'contents' }] },
  { id: 'chrome', group: 'Navegadores', name: 'Google Chrome — cache', desc: 'Só cache. Senhas, cookies, histórico e favoritos NÃO são tocados. Feche o navegador antes.', def: true,
    targets: chromium(path.join(LOCAL, 'Google\\Chrome\\User Data')) },
  { id: 'edge', group: 'Navegadores', name: 'Microsoft Edge — cache', desc: 'Só cache. Dados de login preservados.', def: true,
    targets: chromium(path.join(LOCAL, 'Microsoft\\Edge\\User Data')) },
  { id: 'brave', group: 'Navegadores', name: 'Brave — cache', desc: 'Só cache. Dados de login preservados.', def: true,
    targets: chromium(path.join(LOCAL, 'BraveSoftware\\Brave-Browser\\User Data')) },
  { id: 'opera', group: 'Navegadores', name: 'Opera / Opera GX — cache', desc: 'Só cache.', def: true,
    targets: ['Opera Stable', 'Opera GX Stable'].flatMap(o => [{ path: path.join(LOCAL, 'Opera Software', o, 'Cache'), mode: 'contents' }, { path: path.join(ROAM, 'Opera Software', o, 'Code Cache'), mode: 'contents' }, { path: path.join(ROAM, 'Opera Software', o, 'GPUCache'), mode: 'contents' }]) },
  { id: 'firefox', group: 'Navegadores', name: 'Firefox — cache', desc: 'Só a pasta cache2 dos perfis.', def: true,
    targets: [{ path: path.join(LOCAL, 'Mozilla\\Firefox\\Profiles\\*\\cache2'), mode: 'contents' }, { path: path.join(LOCAL, 'Mozilla\\Firefox\\Profiles\\*\\startupCache'), mode: 'contents' }] },
  { id: 'discord', group: 'Apps', name: 'Discord — cache', desc: 'Imagens e scripts em cache. Login preservado. Feche o Discord antes.', def: true,
    targets: ['discord', 'discordptb', 'discordcanary'].flatMap(d => ['Cache\\Cache_Data', 'Code Cache', 'GPUCache'].map(s => ({ path: path.join(ROAM, d, s), mode: 'contents' }))) },
  { id: 'spotify', group: 'Apps', name: 'Spotify — cache de áudio', desc: 'Músicas em cache de streaming (não apaga downloads offline do app).', def: false, noPrune: true,
    targets: [{ path: path.join(LOCAL, 'Spotify\\Data'), mode: 'contents' }] },
  { id: 'steam', group: 'Apps', name: 'Steam — cache web', desc: 'Cache do navegador interno da Steam.', def: false,
    targets: [{ path: path.join(LOCAL, 'Steam\\htmlcache'), mode: 'contents' }] },
  { id: 'vscode', group: 'Apps', name: 'VS Code — cache', desc: 'Cache, CachedData e logs do editor.', def: false,
    targets: ['Cache', 'CachedData', 'Code Cache', 'GPUCache', 'logs'].map(s => ({ path: path.join(ROAM, 'Code', s), mode: 'contents' })) },
];


// ---------- Programas (definições CleanerML do BleachBit, GPL-3.0-or-later) ----------
// Só ações de apagar arquivos em caminhos do Windows. Raízes protegidas (Windows, Arquivos de Programas,
// ProgramData\Microsoft...) são puladas pelas mesmas regras da carta The Vast.
let BB = null;
function bbData() { if (!BB) { try { BB = require('./bleachbit-data.json'); } catch { BB = { cleaners: [] }; } } return BB; }
const envFix = p => p.replace(/%([^%]+)%/g, (m, v) => { const k = Object.keys(E).find(x => x.toLowerCase() === v.toLowerCase()); return k ? E[k] : m; });
function bbExpand(p, vars) {
  let outs = [p];
  for (const v of (p.match(/\$\$(\w+)\$\$/g) || []).map(x => x.slice(2, -2))) {
    const vals = (vars && vars[v]) || [];
    outs = outs.flatMap(o => vals.map(val => o.split('$$' + v + '$$').join(val)));
  }
  return outs.map(envFix).filter(x => !/%[^%]+%|\$\$/.test(x)).map(x => x.replace(/\\+$/, ''));
}
function pyRe(r) { try { let f = ''; r = r.replace(/^\(\?i\)/, () => { f = 'i'; return ''; }); return new RegExp(r, f); } catch { return null; } }
function bleachbitCategories(lang = 'pt') {
  const L = o => (o && (o[lang] || o.en)) || '';
  const out = [];
  for (const c of bbData().cleaners) {
    for (const o of c.opts) {
      const targets = [];
      for (const a of o.acts) {
        if (a.t === 'd') continue;
        const re = a.re ? pyRe(a.re) : null, nre = a.nre ? pyRe(a.nre) : null;
        const filter = re || nre ? { test: n => (!re || re.test(n)) && (!nre || !nre.test(n)) } : null;
        for (const p of bbExpand(a.p, c.vars)) {
          if (classify(p).level === 'blocked' && !/\*/.test(p)) continue;
          if (a.s === 'file' || a.s === 'glob') targets.push({ path: p, mode: 'file', filter });
          else targets.push({ path: p, mode: 'contents', filter, prune: a.s !== 'walk.files' });
        }
      }
      if (!targets.length) continue;
      out.push({ id: 'bb:' + c.id + ':' + o.id, group: 'Programas (BleachBit)', name: L(c.label) + ' — ' + L(o.label), desc: L(o.desc), warn: o.warn ? L(o.warn) : '',
        def: false, hideEmpty: true, bb: true, running: c.running || [], noPrune: !targets.some(t => t.prune), targets });
    }
  }
  return out;
}

// Expande padrões com * em segmentos
async function expand(pattern) {
  const parts = pattern.split(/[\\/]+/);
  let bases = [parts[0] + '\\'];
  for (let i = 1; i < parts.length; i++) {
    const seg = parts[i];
    const next = [];
    for (const b of bases) {
      if (seg.includes('*')) {
        const re = new RegExp('^' + seg.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
        let items = [];
        try { items = await fsp.readdir(b, { withFileTypes: true }); } catch {}
        for (const it of items) if (re.test(it.name) && !it.isSymbolicLink()) next.push(path.join(b, it.name));
      } else {
        const p = path.join(b, seg);
        try { await fsp.lstat(p); next.push(p); } catch {}
      }
    }
    bases = next;
    if (!bases.length) break;
  }
  return bases;
}

async function walk(dir, out, filter, cap = 400000) {
  const stack = [dir];
  while (stack.length && out.length < cap) {
    const d = stack.pop();
    let items;
    try { items = await fsp.readdir(d, { withFileTypes: true }); } catch { continue; }
    for (const it of items) {
      const p = path.join(d, it.name);
      if (it.isSymbolicLink()) continue;
      if (it.isDirectory()) { stack.push(p); continue; }
      if (filter && !filter.test(it.name)) continue;
      try { const s = await fsp.lstat(p); out.push({ p, size: s.size, mtime: s.mtimeMs }); } catch {}
    }
  }
}

let lastScan = {}; // id -> { files, roots }

async function scan(settings, onProgress, extra = [], procNames = []) {
  const res = [];
  const procs = new Set(procNames.map(x => String(x).toLowerCase()));
  const minAge = (settings.minAgeHours ?? 24) * 3600e3;
  const now = Date.now();
  for (const c of [...CATEGORIES, ...extra]) {
    onProgress && onProgress(c.name);
    const files = [], roots = [];
    for (const t of c.targets) {
      const matches = await expand(t.path);
      for (const m of matches) {
        let st; try { st = await fsp.lstat(m); } catch { continue; }
        if (c.bb && classify(m).level === 'blocked') continue;
        if (t.mode === 'contents' && st.isDirectory()) { roots.push(m); await walk(m, files, t.filter); }
        else if (t.mode === 'file' && st.isFile() && (!t.filter || t.filter.test(path.basename(m)))) { roots.push(path.dirname(m)); files.push({ p: m, size: st.size, mtime: st.mtimeMs }); }
      }
    }
    const ageLimit = c.ageDays ? c.ageDays * 864e5 : (c.age ? minAge : 0);
    const kept = files.filter(f => !isExcluded(f.p) && (!ageLimit || now - f.mtime > ageLimit));
    if (c.hideEmpty && !kept.length) continue;
    lastScan[c.id] = { files: kept, roots: [...new Set(roots)], noPrune: !!c.noPrune };
    const running = (c.running || []).filter(x => procs.has(x.toLowerCase()));
    res.push({ id: c.id, group: c.group, name: c.name, desc: c.desc, warn: c.warn || '', bb: !!c.bb, running, def: c.def, count: kept.length, size: kept.reduce((a, f) => a + f.size, 0), roots: [...new Set(roots)] });
  }
  return res;
}

function list(id, limit = 1500) {
  const s = lastScan[id];
  if (!s) return { files: [], total: 0 };
  const files = [...s.files].sort((a, b) => b.size - a.size).slice(0, limit).map(f => ({ p: f.p, size: f.size, mtime: f.mtime }));
  return { files, total: s.files.length, roots: s.roots };
}

async function clean(ids, excludeList = [], onProgress) {
  const ex = new Set(excludeList.map(x => x.toLowerCase()));
  const result = { deleted: 0, freed: 0, failed: [], perCat: {} };
  for (const id of ids) {
    const s = lastScan[id];
    if (!s) continue;
    let d = 0, fr = 0, fail = 0, i = 0;
    for (const f of s.files) {
      if (++i % 200 === 0) onProgress && onProgress(`${id}: ${i}/${s.files.length}`);
      if (ex.has(f.p.toLowerCase())) continue;
      if (!s.roots.some(r => within(f.p, r))) continue; // dupla checagem de segurança
      if (isExcluded(f.p)) continue;
      try { await fsp.unlink(f.p); d++; fr += f.size; }
      catch (e) {
        try { await fsp.chmod(f.p, 0o666); await fsp.unlink(f.p); d++; fr += f.size; }
        catch { fail++; if (result.failed.length < 300) result.failed.push({ p: f.p, err: e.code || 'EBUSY' }); }
      }
    }
    // remove subpastas vazias (nunca a raiz)
    if (!s.noPrune) for (const r of s.roots) await pruneEmpty(r, true);
    result.perCat[id] = { deleted: d, freed: fr, failed: fail };
    result.deleted += d; result.freed += fr;
    delete lastScan[id];
  }
  return result;
}

async function pruneEmpty(dir, isRoot) {
  let items; try { items = await fsp.readdir(dir, { withFileTypes: true }); } catch { return; }
  for (const it of items) if (it.isDirectory() && !it.isSymbolicLink()) await pruneEmpty(path.join(dir, it.name), false);
  if (!isRoot) { try { await fsp.rmdir(dir); } catch {} }
}

module.exports = { scan, list, clean, CATEGORIES, walk, bleachbitCategories };
