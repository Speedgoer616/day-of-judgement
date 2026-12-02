// Catálogo único de ajustes: nativos do Day of Judgement + WinUtil (Chris Titus Tech, MIT) + Win11Debloat (Raphire, MIT).
// Cada opção aparece numa só carta, com nível de perigo e textos no idioma escolhido.
// Opções repetidas entre as três fontes foram fundidas (HIDE): fica a implementação mais completa/reversível.
const os = require('os');
const { TWEAKS } = require('./defs');
const WU = require('./winutil-data.json');
const DB = require('./debloat-data.json');
const TXT = require('./catalog-text.json');
const sys = require('./system');
const winutil = require('./winutil');
const debloat = require('./debloat');

// 0 seguro · 1 moderado · 2 arriscado · 3 perigoso
// [carta, seção (pt — traduzida pela interface), perigo]
const PLACE = {
  // ---------- nativos ----------
  'n:adid': ['dark', 'Anúncios e sugestões', 0], 'n:activity': ['dark', 'Telemetria e coleta de dados', 0], 'n:bing': ['dark', 'Busca', 0],
  'n:suggest': ['dark', 'Anúncios e sugestões', 0], 'n:tailored': ['dark', 'Anúncios e sugestões', 0], 'n:feedback': ['dark', 'Telemetria e coleta de dados', 0],
  'n:copilot': ['dark', 'Inteligência artificial', 0], 'n:widgets': ['dark', 'Anúncios e sugestões', 0], 'n:recall': ['dark', 'Inteligência artificial', 0],
  'n:cortana': ['dark', 'Busca', 0], 'n:doP2P': ['web', 'Tráfego e protocolos', 0],
  'n:visualfx': ['flesh', 'Interface rápida', 0], 'n:menudelay': ['flesh', 'Interface rápida', 0], 'n:gamemode': ['flesh', 'Jogos', 0], 'n:gamedvr': ['flesh', 'Jogos', 0],
  'n:gamedvrpolicy': ['flesh', 'Jogos', 0], 'n:gamestask': ['flesh', 'Jogos', 1], 'n:mouseacc': ['flesh', 'Jogos', 0], 'n:prioritysep': ['flesh', 'Jogos', 1],
  'n:hags': ['flesh', 'Jogos', 1], 'n:netthrottle': ['flesh', 'Jogos', 1], 'n:powerthrottle': ['flesh', 'Energia', 1], 'n:perfepp': ['flesh', 'Energia', 1],
  'n:hibernate': ['flesh', 'Energia', 1], 'n:memcompress': ['flesh', 'Memória', 2],
  'n:bgapps': ['end', 'Menos processos', 1], 'n:edgeboost': ['end', 'Menos processos', 0], 'n:restartapps': ['end', 'Menos processos', 0],
  'n:startupdelay': ['hunt', 'Ajustes de inicialização', 0], 'n:storagesense': ['desolation', 'Limpeza automática', 0],
  // ---------- WinUtil ----------
  'w:WPFTweaksTelemetry': ['dark', 'Telemetria e coleta de dados', 1], 'w:WPFTweaksConsumerFeatures': ['dark', 'Anúncios e sugestões', 0],
  'w:WPFTweaksDisableStoreSearch': ['dark', 'Busca', 0], 'w:WPFTweaksEdgeDebloat': ['dark', 'Navegadores', 0], 'w:WPFTweaksWindowsAI': ['dark', 'Inteligência artificial', 3],
  'w:WPFTweaksSvcHostSplitting': ['end', 'Menos processos', 2], 'w:WPFTweaksServices': ['slaughter', 'Pacote de serviços', 1],
  'w:WPFTweaksWPBT': ['hunt', 'Ajustes de inicialização', 1], 'w:WPFTweaksIPv46': ['web', 'Tráfego e protocolos', 1], 'w:WPFTweaksTeredo': ['web', 'Tráfego e protocolos', 2],
  'w:WPFTweaksDisableIPv6': ['web', 'Tráfego e protocolos', 2], 'w:WPFTweaksReservedStorage': ['desolation', 'Espaço reservado', 2],
  'w:WPFTweaksRemoveOneDrive': ['stranger', 'Remover componentes da Microsoft', 2], 'w:WPFTweaksRazerBlock': ['stranger', 'Bloquear instalações automáticas', 1],
  'w:WPFTweaksLogiBlock': ['stranger', 'Bloquear instalações automáticas', 1], 'w:WPFTweaksDisableExplorerAutoDiscovery': ['flesh', 'Interface rápida', 1],
  'w:WPFTweaksUTC': ['corruption', 'Diagnóstico e compatibilidade', 2], 'w:WPFTweaksDisableWarningForUnsignedRdp': ['corruption', 'Diagnóstico e compatibilidade', 2],
  'w:WPFTweaksRevertStartMenu': ['purge', 'Menu Iniciar e busca', 1],
  'w:WPFToggleDetailedBSoD': ['corruption', 'Diagnóstico e compatibilidade', 0], 'w:WPFToggleVerboseLogon': ['corruption', 'Diagnóstico e compatibilidade', 0],
  'w:WPFToggleLongPaths': ['corruption', 'Diagnóstico e compatibilidade', 1], 'w:WPFToggleS3Sleep': ['flesh', 'Energia', 2],
  'w:WPFToggleBatteryPercentage': ['purge', 'Barra de tarefas', 0], 'w:WPFToggleNewOutlook': ['purge', 'Outros', 1], 'w:WPFToggleScrollbars': ['purge', 'Aparência', 0],
  'w:WPFToggleNumLock': ['purge', 'Sistema', 0], 'w:WPFToggleLoginBlur': ['purge', 'Aparência', 0], 'w:WPFToggleDisableLockscreen': ['purge', 'Aparência', 1],
  // ---------- Win11Debloat (fora da THE PURGE) ----------
  'd:DisableLocationServices': ['dark', 'Localização', 1], 'd:DisableFindMyDevice': ['dark', 'Localização', 1], 'd:DisableLockscreenTips': ['dark', 'Anúncios e sugestões', 0],
  'd:DisableSettings365Ads': ['dark', 'Anúncios e sugestões', 0], 'd:DisableClickToDo': ['dark', 'Inteligência artificial', 0], 'd:DisableAISvcAutoStart': ['dark', 'Inteligência artificial', 1],
  'd:DisableEdgeAI': ['dark', 'Navegadores', 0], 'd:DisableChromeAI': ['dark', 'Navegadores', 0], 'd:DisablePaintAI': ['dark', 'Inteligência artificial', 0],
  'd:DisableNotepadAI': ['dark', 'Inteligência artificial', 0], 'd:DisableBraveBloat': ['dark', 'Navegadores', 0],
  'd:DisableGameBarIntegration': ['flesh', 'Jogos', 0], 'd:DisableTransparency': ['flesh', 'Interface rápida', 0], 'd:DisableFastStartup': ['flesh', 'Energia', 0],
  'd:DisableModernStandbyNetworking': ['flesh', 'Energia', 1], 'd:DisableStartWebView2': ['end', 'Menos processos', 1],
  'd:DisableBitlockerAutoEncryption': ['corruption', 'Diagnóstico e compatibilidade', 2],
  'd:DisableUpdateASAP': ['desolation', 'Windows Update', 0], 'd:PreventUpdateAutoReboot': ['desolation', 'Windows Update', 0], 'd:DisableDriverUpdates': ['desolation', 'Windows Update', 1],
  'd:DisableDeviceAutoAppDownload': ['stranger', 'Bloquear instalações automáticas', 0],
  'd:DisableNotifications': ['purge', 'Sistema', 1], 'd:RevertContextMenu': ['purge', 'Explorador de Arquivos', 1], 'd:DisableStartAllApps': ['purge', 'Menu Iniciar e busca', 1],
  'd:HideDriveLetters': ['purge', 'Explorador de Arquivos', 1], 'd:DisableWindowSnapping': ['purge', 'Multitarefa', 1],
};

// opções clonadas → a que ficou no lugar
const HIDE = {
  'n:telemetry': 'w:WPFTweaksTelemetry', 'd:DisableTelemetry': 'w:WPFTweaksTelemetry',
  'w:WPFTweaksActivity': 'n:activity', 'w:WPFTweaksHiber': 'n:hibernate', 'w:WPFTweaksWidget': 'n:widgets', 'w:WPFTweaksLocation': 'd:DisableLocationServices',
  'w:WPFTweaksBraveDebloat': 'd:DisableBraveBloat', 'w:WPFTweaksDeliveryOptimization': 'n:doP2P', 'd:DisableDeliveryOptimization': 'n:doP2P',
  'w:WPFTweaksRemoveHomeAndGallery': 'd:HideHome', 'w:WPFTweaksDisplay': 'n:visualfx', 'd:DisableAnimations': 'n:visualfx',
  'w:WPFTweaksEndTaskOnTaskbar': 'd:EnableEndTask', 'w:WPFTweaksStorage': 'n:storagesense', 'd:DisableStorageSense': 'n:storagesense',
  'w:WPFTweaksPreventDeviceMetadataFromNetwork': 'd:DisableDeviceAutoAppDownload', 'w:WPFTweaksDisableNotifications': 'd:DisableNotifications',
  'w:WPFTweaksRightClickMenu': 'd:RevertContextMenu', 'w:WPFTweaksDiskCleanup': 'x:clean', 'w:WPFTweaksDeleteTempFiles': 'x:clean',
  'w:WPFTweaksDisableSearchIndexing': 's:WSearch', 'w:WPFTweaksDisableBGapps': 'n:bgapps',
  'w:WPFToggleDarkMode': 'd:EnableDarkMode', 'w:WPFToggleShowExt': 'd:ShowKnownFileExt', 'w:WPFToggleHiddenFiles': 'd:ShowHiddenFolders',
  'w:WPFToggleMouseAcceleration': 'n:mouseacc', 'd:DisableMouseAcceleration': 'n:mouseacc', 'w:WPFToggleWindowSnapping': 'd:DisableWindowSnapping',
  'w:WPFToggleStandbyFix': 'd:DisableModernStandbyNetworking', 'w:WPFToggleHideSettingsHome': 'd:DisableSettingsHome',
  'w:WPFToggleBingSearch': 'n:bing', 'd:DisableBing': 'n:bing', 'w:WPFToggleStartMenuRecommendations': 'd:DisableStartRecommended',
  'w:WPFToggleStickyKeys': 'd:DisableStickyKeys', 'w:WPFToggleTaskbarAlignment': 'd:TaskbarAlignLeft', 'w:WPFToggleTaskbarSearch': 'd:HideSearchTb',
  'w:WPFToggleTaskView': 'd:HideTaskview', 'w:WPFToggleGameMode': 'n:gamemode', 'd:DisableSuggestions': 'n:suggest', 'd:DisableEdgeAds': 'w:WPFTweaksEdgeDebloat',
  'd:DisableCopilot': 'n:copilot', 'd:DisableRecall': 'n:recall', 'd:DisableDVR': 'n:gamedvr', 'd:DisableStartupDelay': 'n:startupdelay',
};
const PURGE_SEC = { Appearance: 'Aparência', Taskbar: 'Barra de tarefas', FileExplorer: 'Explorador de Arquivos', StartMenuSearch: 'Menu Iniciar e busca', MultiTasking: 'Multitarefa', System: 'Sistema', Other: 'Outros', PrivacySuggestedContent: 'Anúncios e sugestões', AI: 'Inteligência artificial', Gaming: 'Jogos', WindowsUpdate: 'Windows Update' };
const EXPLORER_CATS = new Set(['Taskbar', 'FileExplorer', 'StartMenuSearch', 'Appearance', 'MultiTasking']);
const PURGE_DANGER = { DisableStartAllApps: 1, HideDriveLetters: 1, RevertContextMenu: 1, DisableNotifications: 1, DisableWindowSnapping: 1, HideGallery: 0 };

const build = () => { if (process.platform !== 'win32') return 26100; const p = String(os.release()).split('.'); return parseInt(p[2], 10) || 26100; };
const tx = (uid, lang) => { const t = TXT[uid]; if (!t) return null; return t[lang] || t.en || t.pt; };

let cache = null, cacheLang = null;
function all(lang = 'pt') {
  if (cache && cacheLang === lang) return cache;
  const items = [];
  const B = build();
  // nativos
  for (const t of TWEAKS) {
    const uid = 'n:' + t.id; if (HIDE[uid]) continue;
    const p = PLACE[uid] || [t.card, 'Ajustes', t.risk === 'safe' ? 0 : 1];
    const tr = lang === 'pt' ? [t.name, t.desc] : (tx(uid, lang) || [t.name, t.desc]);
    items.push({ uid, src: 'native', id: t.id, card: p[0], sec: p[1], danger: p[2], reboot: !!t.reboot, kind: 'toggle', canUndo: true, name: tr[0], desc: tr[1] });
  }
  // WinUtil
  for (const t of WU.tweaks) {
    const uid = 'w:' + t.id; if (HIDE[uid] || !PLACE[uid]) continue;
    const p = PLACE[uid];
    const tr = (lang === 'en' ? null : tx(uid, lang)) || [t.title, t.desc];
    const hasUndo = !!t.undo || t.reg.some(r => r.o !== undefined) || t.svc.length > 0;
    const stateful = t.reg.length > 0 || t.svc.length > 0;
    items.push({ uid, src: 'winutil', id: t.id, card: p[0], sec: p[1], danger: p[2], reboot: /restart|reboot/i.test(t.desc), kind: t.toggle || (stateful && hasUndo) ? 'toggle' : 'action', canUndo: hasUndo, stateful, name: tr[0], desc: tr[1] });
  }
  // Win11Debloat
  const ok = x => (!x.min || B >= x.min) && (!x.max || B <= x.max);
  const loc = (o) => (lang !== 'pt' && o.i18n && o.i18n[lang]) ? (typeof o.i18n[lang] === 'string' ? { label: o.i18n[lang] } : o.i18n[lang]) : { label: o.label, tip: o.tip };
  const inGroup = new Set(DB.groups.flatMap(g => g.options.map(o => o.id)));
  for (const f of DB.features) {
    const uid = 'd:' + f.id; if (HIDE[uid] || inGroup.has(f.id) || !ok(f)) continue;
    const p = PLACE[uid] || ['purge', PURGE_SEC[f.cat] || 'Outros', PURGE_DANGER[f.id] ?? 0];
    const L = loc(f);
    items.push({ uid, src: 'debloat', id: f.id, card: p[0], sec: p[1], danger: p[2], reboot: !!f.reboot, kind: f.undo ? 'toggle' : 'action', canUndo: !!f.undo, def: !!f.def, explorer: EXPLORER_CATS.has(f.cat), name: L.label || f.label, desc: L.tip || f.tip || '' });
  }
  for (const g of DB.groups) {
    const opts = g.options.filter(o => { const f = DB.features.find(x => x.id === o.id); return f && ok(f); });
    if (!opts.length) continue;
    const L = loc(g);
    items.push({ uid: 'g:' + g.id, src: 'debloat', id: g.id, card: 'purge', sec: PURGE_SEC[g.cat] || 'Outros', danger: g.id === 'StartAllAppsView' ? 1 : 0, kind: 'choice', canUndo: true, explorer: EXPLORER_CATS.has(g.cat),
      name: L.label || g.label, desc: L.tip || g.tip || '', options: opts.map(o => ({ id: o.id, label: (lang !== 'pt' && o.i18n && o.i18n[lang]) || o.label })) });
  }
  cache = items; cacheLang = lang;
  return items;
}
function list(card, lang) { return all(lang).filter(i => i.card === card); }
function find(uid, lang) { return all(lang).find(i => i.uid === uid); }
function resolve(uid) { let u = uid, n = 0; while (HIDE[u] && n++ < 5) u = HIDE[u]; return u; }

let wuCache = null, wuAt = 0, dbCache = null, dbAt = 0;
async function state(uids, lang) {
  const items = uids.map(u => find(u, lang)).filter(Boolean);
  const res = {};
  const nat = items.filter(i => i.src === 'native');
  const wus = items.filter(i => i.src === 'winutil');
  const dbs = items.filter(i => i.src === 'debloat');
  const jobs = [];
  if (nat.length) jobs.push(sys.tweaks(nat.map(i => i.id)).then(l => l.forEach(t => res['n:' + t.id] = !!t.on)).catch(() => {}));
  if (wus.length) jobs.push((Date.now() - wuAt < 4000 && wuCache ? Promise.resolve(wuCache) : winutil.tweakState().then(s => { wuCache = s; wuAt = Date.now(); return s; }))
    .then(s => wus.forEach(i => res[i.uid] = s[i.id] ?? null)).catch(() => {}));
  if (dbs.length) jobs.push((Date.now() - dbAt < 4000 && dbCache ? Promise.resolve(dbCache) : debloat.state(build()).then(s => { dbCache = s; dbAt = Date.now(); return s; }))
    .then(s => dbs.forEach(i => { if (i.kind === 'choice') { const o = i.options.find(o => s[o.id]); res[i.uid] = o ? o.id : null; } else res[i.uid] = !!s[i.id]; })).catch(() => {}));
  await Promise.all(jobs);
  return res;
}

// on: true = aplicar, false = desfazer; para 'choice', on = id da opção
async function apply(uid, on, onData = () => {}) {
  const i = find(uid, 'pt'); if (!i) throw new Error('Ajuste desconhecido: ' + uid);
  wuAt = 0; dbAt = 0;
  if (i.src === 'native') { await sys.tweakSet(i.id, !!on); return { code: 0, reboot: i.reboot }; }
  if (i.src === 'winutil') { const r = await winutil.tweakApply(i.id, !on, onData); return { code: r.code, reboot: i.reboot }; }
  if (i.kind === 'choice') { await debloat.apply(on); return { code: 0, explorer: i.explorer }; }
  await (on ? debloat.apply(i.id) : debloat.undo(i.id));
  return { code: 0, reboot: i.reboot, explorer: i.explorer };
}

module.exports = { all, list, find, state, apply, resolve, HIDE };
