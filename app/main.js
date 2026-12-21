// Day of Judgement — processo principal
const { app, BrowserWindow, ipcMain, dialog, shell, Menu, Tray, nativeImage, globalShortcut } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const PS = require('./lib/ps');
const sys = require('./lib/system');
const cleaner = require('./lib/cleaner');
const disk = require('./lib/disk');
const safety = require('./lib/safety');
const debloat = require('./lib/debloat');
const winutil = require('./lib/winutil');
const leftovers = require('./lib/leftovers');
const steam = require('./lib/steam');
const gamer = require('./lib/gamer');
const catalog = require('./lib/catalog');
const edge = require('./lib/edge');
const reaper = require('./lib/reaper');
const monitor = require('./lib/monitor');
const shortcuts = require('./lib/shortcuts');
const updater = require('./lib/updater');
const allies = require('./lib/allies');
const procx = require('./lib/procx');
const firewall = require('./lib/firewall');
const uninst = require('./lib/uninst');
const os = require('os');

let win = null;
const isWin = process.platform === 'win32';
const APP_VERSION = (global.__DOJ_UPDATE__ && global.__DOJ_UPDATE__.version) || app.getVersion();

// A config é lida antes do app ficar pronto: a aceleração de GPU só pode ser desligada aqui (PCs com driver de vídeo ruim).
try { const pre = JSON.parse(fs.readFileSync(path.join(app.getPath('userData'), 'config.json'), 'utf8')); if (pre.perf && pre.perf.gpu === false) app.disableHardwareAcceleration(); } catch {}

const doArg = (argv) => { const a = (argv || []).find(x => String(x).startsWith('--do=')); return a ? a.slice(5) : null; };
let pendingDo = doArg(process.argv);
// Uma cópia só. Se já existe outra, ela recebe o pedido e mostra a janela. Se a outra estiver travada
// (sem sinal de vida há mais de 20 s), esta cópia avisa e oferece fechar a travada em vez de sumir calada.
const PRIMARY = app.requestSingleInstanceLock();
const alivePath = () => path.join(app.getPath('userData'), 'instance.json');
if (!PRIMARY) {
  app.whenReady().then(async () => {
    let a = null; try { a = JSON.parse(fs.readFileSync(alivePath(), 'utf8')); } catch {}
    const stale = a && a.pid && a.pid !== process.pid && Date.now() - (a.t || 0) > 20000;
    if (stale) {
      const pt = !/^en|^es|^ja|^ru|^ko/.test(a.lang || 'pt');
      const r = await dialog.showMessageBox({ type: 'warning', title: 'Day of Judgement', buttons: pt ? ['Fechar a cópia travada e abrir', 'Cancelar'] : ['Close the stuck copy and open', 'Cancel'], defaultId: 0, cancelId: 1,
        message: pt ? 'Outra cópia do Day of Judgement está aberta, mas parou de responder.' : 'Another copy of Day of Judgement is open but stopped responding.',
        detail: pt ? `Processo ${a.pid}${a.ver ? ' (v' + a.ver + ')' : ''}. Fechar ela libera o app para abrir de novo.` : `Process ${a.pid}${a.ver ? ' (v' + a.ver + ')' : ''}. Closing it lets the app open again.` });
      if (r.response === 0) { try { require('child_process').execFileSync('taskkill.exe', ['/PID', String(a.pid), '/T', '/F'], { windowsHide: true }); } catch {} app.relaunch(); }
    }
    app.exit(0);
  });
}
app.on('second-instance', (_e, argv) => {
  const d = doArg(argv);
  if (!win || win.isDestroyed()) { createWindow(); return; }
  try { if (win.webContents.isCrashed()) win.reload(); } catch {}
  if (d) send('do', d);
  if (!d || d === 'tortura' || d.startsWith('card:')) { win.show(); if (win.isMinimized()) win.restore(); win.focus(); }
});

// ---------- Configurações ----------
const cfgPath = () => path.join(app.getPath('userData'), 'config.json');
const DEFAULTS = {
  setupDone: false, restoreBeforeChanges: true, restoreDoneSession: false, minAgeHours: 24, exclusions: [],
  autoRam: { enabled: false, threshold: 85, interval: 5 }, fx: { theme: 'paper', scanlines: true, glitch: true, lain: true, sound: false, gore: true },
  serviceBackup: {}, stats: { freed: 0, runs: 0 }, lang: 'pt',
  game: { enabled: false, plan: true, ram: true, priority: true, webhelper: true, services: false, close: false, closeList: [], extra: [], tray: true },
  boot: { start: false, tortura: { on: false, preset: 'rotina', delay: 2, freq: 'day' }, last: 0 },
  reaper: { auto: false, every: 10, notify: true, cats: { ms: true, edge: true, updaters: true, launchers: false }, always: [], never: [], idleApps: { on: false, min: 60 }, idleBg: { on: false, min: 30, mb: 150 } },
  perf: { lite: 'auto', gpu: true }, update: { repo: 'Speedgoer616/day-of-judgement', auto: true, last: 0 },
  setups: [], torturePresets: [], history: [],
  hotkeys: { global: true, tray: false, globalMap: { show: 'Ctrl+Alt+J', tortura: 'Ctrl+Alt+T', ram: 'Ctrl+Alt+R', reap: 'Ctrl+Alt+K', restore: 'Ctrl+Alt+P', eye: 'Ctrl+Alt+E' }, localMap: {} },
  bleachbit: true
};
let cfg = { ...DEFAULTS };
function loadCfg() {
  try { cfg = { ...DEFAULTS, ...JSON.parse(fs.readFileSync(cfgPath(), 'utf8')) }; cfg.fx = { ...DEFAULTS.fx, ...cfg.fx }; cfg.autoRam = { ...DEFAULTS.autoRam, ...cfg.autoRam }; cfg.game = { ...DEFAULTS.game, ...cfg.game };
    cfg.boot = { ...DEFAULTS.boot, ...cfg.boot, tortura: { ...DEFAULTS.boot.tortura, ...(cfg.boot || {}).tortura } };
    cfg.reaper = { ...DEFAULTS.reaper, ...cfg.reaper, cats: { ...DEFAULTS.reaper.cats, ...(cfg.reaper || {}).cats }, idleApps: { ...DEFAULTS.reaper.idleApps, ...(cfg.reaper || {}).idleApps }, idleBg: { ...DEFAULTS.reaper.idleBg, ...(cfg.reaper || {}).idleBg } };
    cfg.perf = { ...DEFAULTS.perf, ...cfg.perf }; cfg.update = { ...DEFAULTS.update, ...cfg.update };
    cfg.hotkeys = { ...DEFAULTS.hotkeys, ...cfg.hotkeys, globalMap: { ...DEFAULTS.hotkeys.globalMap, ...(cfg.hotkeys || {}).globalMap }, localMap: { ...(cfg.hotkeys || {}).localMap } };
    if (cfg.game.autostart && !cfg.boot.start) cfg.boot.start = true; } catch {}
  cfg.restoreDoneSession = false;
  safety.configure({ exclusions: cfg.exclusions, selfDir: path.dirname(app.getPath('exe')) });
}
function saveCfg() { try { fs.mkdirSync(path.dirname(cfgPath()), { recursive: true }); fs.writeFileSync(cfgPath(), JSON.stringify(cfg, null, 2)); } catch {} safety.configure({ exclusions: cfg.exclusions, selfDir: path.dirname(app.getPath('exe')) }); }

// ---------- Log para o terminal da interface ----------
function log(level, msg) { if (win && !win.isDestroyed()) win.webContents.send('log', { t: Date.now(), level, msg }); }
PS.setLogger(log);
const send = (ch, data) => { if (win && !win.isDestroyed()) win.webContents.send(ch, data); };

// Cria ponto de restauração uma vez por sessão antes da primeira mudança no sistema
async function guard() {
  if (!cfg.restoreBeforeChanges || cfg.restoreDoneSession) return;
  cfg.restoreDoneSession = true;
  log('warn', 'primeira alteração da sessão — criando ponto de restauração...');
  const r = await sys.restorePoint().catch(e => 'erro: ' + e.message);
  log(r === 'ok' ? 'ok' : 'warn', r === 'ok' ? 'ponto de restauração criado.' : 'ponto de restauração: ' + r);
}

function createWindow() {
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1360, height: 860, minWidth: 1100, minHeight: 700, frame: false, backgroundColor: '#0000f2', show: false,
    icon: path.join(__dirname, 'assets', 'icon.png'), title: 'Day of Judgement',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: false, webSecurity: true },
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.once('ready-to-show', () => win.show());
  win.on('maximize', () => send('win-state', 'max'));
  win.on('unmaximize', () => send('win-state', 'normal'));
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  // com vigias ligados (Modo Jogo, Ceifador, início com o Windows), fechar manda para a bandeja
  win.on('close', (e) => { if (!quitting && keepAlive()) { e.preventDefault(); win.hide(); ensureTray(); } });
  win.webContents.on('render-process-gone', (_e, d) => { log('err', 'interface caiu (' + (d && d.reason) + ') — recarregando'); if (!quitting) setTimeout(() => { try { win.reload(); } catch {} }, 800); });
  if (process.argv.includes('--tray')) win.once('ready-to-show', () => { win.hide(); ensureTray(); });
  win.webContents.once('did-finish-load', () => { setTimeout(() => updater.markGood(), 15000); if (pendingDo) { const d = pendingDo; pendingDo = null; setTimeout(() => send('do', d), 2500); } });
}
const keepAlive = () => (cfg.game.enabled && cfg.game.tray) || cfg.reaper.auto || cfg.boot.start || (cfg.hotkeys.global && cfg.hotkeys.tray);
let tray = null, quitting = false;
function ensureTray() {
  if (tray) return;
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'assets', 'icon.png')).resize({ width: 16, height: 16 }));
  tray.setToolTip('Day of Judgement — vigiando');
  const T = (pt, en) => (cfg.lang === 'pt' ? pt : en);
  tray.setContextMenu(Menu.buildFromTemplate([{ label: T('Abrir Day of Judgement', 'Open Day of Judgement'), click: () => { win.show(); win.focus(); } }, { type: 'separator' },
    { label: 'Cyber Tortura', click: () => send('do', 'tortura-silent') }, { label: T('Ceifar processos', 'Reap processes'), click: () => send('do', 'reap') }, { label: T('Purificar RAM', 'Purge RAM'), click: () => send('do', 'ram') },
    { type: 'separator' }, { label: T('Sair', 'Quit'), click: () => { quitting = true; app.quit(); } }]));
  tray.on('double-click', () => { win.show(); win.focus(); });
}
app.on('before-quit', () => { quitting = true; gamer.stop(); monitor.stop(); PS.psStop(); if (PRIMARY) { try { fs.unlinkSync(alivePath()); } catch {} } });

app.whenReady().then(() => {
  if (!PRIMARY) return;
  const beat = () => { try { fs.mkdirSync(app.getPath('userData'), { recursive: true }); fs.writeFileSync(alivePath(), JSON.stringify({ pid: process.pid, t: Date.now(), ver: APP_VERSION, lang: cfg.lang })); } catch {} };
  beat(); setInterval(beat, 5000);
  if (app.isPackaged) debloat.setRegRoot(path.join(process.resourcesPath, 'debloat'));
  loadCfg(); createWindow();
  if (cfg.game.enabled) setTimeout(() => gamer.start(cfg, (d) => send('game', d), log).catch(e => log('err', 'modo jogo: ' + e.message)), 4000);
  if (keepAlive() && process.argv.includes('--tray')) ensureTray();
  registerHotkeys();
  reaperLoop();
});


app.on('window-all-closed', () => { if (!keepAlive() || quitting) app.quit(); });

// ---------- Ceifador automático (roda no processo principal: funciona com a janela escondida) ----------
let reapTimer = null, reapNext = 0;
function reaperLoop() {
  clearInterval(reapTimer); reapTimer = null;
  if (!cfg.reaper.auto || !isWin) return;
  reapNext = Date.now() + cfg.reaper.every * 60000;
  const tick = async () => {
    try {
      const snap = await reaper.snapshot();
      if (Date.now() < reapNext) return;
      reapNext = Date.now() + cfg.reaper.every * 60000;
      const p = reaper.plan(snap, cfg.reaper, gameActive());
      if (!p.candidates.length) return;
      const r = await reaper.execute(p.candidates);
      cfg.stats.reaped = (cfg.stats.reaped || 0) + r.killed + r.closed; saveCfg();
      log('ok', `ceifador: ${r.killed + r.closed} processo(s) ceifados (${p.candidates.map(c => c.name).join(', ')}) — ${Math.round(r.freed / 1048576)} MB`);
      send('reaped', { ...r, names: p.candidates.map(c => c.name) });
    } catch (e) { log('warn', 'ceifador: ' + e.message); }
  };
  tick(); reapTimer = setInterval(tick, 120000);
}
const gameActive = () => { try { const s = gamer.status(); return !!(s && s.active && s.active.length); } catch { return false; } };

// ---------- IPC ----------
const handle = (ch, fn) => ipcMain.handle(ch, async (e, ...args) => {
  try { return { ok: true, data: await fn(...args) }; }
  catch (err) { log('err', `${ch}: ${err.message}`); return { ok: false, error: err.message }; }
});

handle('win', (a) => { if (a === 'min') win.minimize(); else if (a === 'max') win.isMaximized() ? win.unmaximize() : win.maximize(); else if (a === 'close') win.close(); });
handle('cfg:get', () => cfg);
handle('cfg:set', (patch) => { cfg = { ...cfg, ...patch }; saveCfg(); return cfg; });
handle('env', () => ({ platform: process.platform, isWin, version: APP_VERSION, shell: app.getVersion(), home: safety.HOME, drive: safety.DRIVE, sysroot: safety.SYS, totalmem: os.totalmem(), threads: os.cpus().length, args: { boot: process.argv.includes('--boot'), tray: process.argv.includes('--tray'), do: doArg(process.argv) } }));
handle('sys:mem', () => { const os = require('os'); return { total: os.totalmem(), free: os.freemem(), uptime: os.uptime() }; });
handle('admin', () => sys.isAdmin());
handle('relaunchAdmin', () => {
  const exe = process.execPath;
  const args = app.isPackaged ? [] : [app.getAppPath()];
  const argStr = args.length ? `-ArgumentList '${args.map(a => `"${a}"`).join(' ')}'` : '';
  spawn('powershell.exe', ['-NoProfile', '-Command', `Start-Process -FilePath '${exe}' ${argStr} -Verb RunAs`], { detached: true, stdio: 'ignore' }).unref();
  setTimeout(() => app.quit(), 400);
});
handle('pickFolder', async () => { const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'] }); return r.canceled ? null : r.filePaths[0]; });
handle('reveal', (p) => shell.showItemInFolder(p));
handle('openPath', (p) => shell.openPath(p));
handle('openExternal', (u) => shell.openExternal(u));
handle('sys:info', () => sys.info());
handle('sys:disks', () => sys.disks());
handle('sys:cpu', () => sys.cpuSample());
handle('sys:restorePoint', async () => { const r = await sys.restorePoint(); if (r === 'ok') cfg.restoreDoneSession = true; return r; });

// EXTINCTION
async function steamCategories() {
  const c = await steam.cachePaths().catch(() => null);
  if (!c) return [];
  return [
    { id: 'steam_client', group: 'Jogos & GPU', name: 'Steam — cache do cliente', desc: 'appcache\\httpcache, depotcache, logs e dumps da Steam. Feche a Steam antes. Jogos e logins não são tocados.', def: true, noPrune: true, targets: [...c.client, ...c.web].map(p => ({ path: p, mode: 'contents' })) },
    { id: 'steam_shader', group: 'Jogos & GPU', name: 'Steam — cache de shaders dos jogos', desc: 'steamapps\\shadercache de todas as bibliotecas. É recompilado ao abrir cada jogo (a primeira partida pode engasgar).', def: false, targets: c.shader.map(p => ({ path: p, mode: 'contents' })) },
    { id: 'steam_temp', group: 'Jogos & GPU', name: 'Steam — temporários de download', desc: 'steamapps\\temp: sobras de downloads e atualizações interrompidas.', def: true, targets: c.temp.map(p => ({ path: p, mode: 'contents' })) },
  ];
}
async function procNames() { try { const r = await PS.run('tasklist.exe', ['/fo', 'csv', '/nh'], { timeout: 15000 }); return r.out.split(/\r?\n/).map(l => (l.match(/^"([^"]+)"/) || [])[1]).filter(Boolean); } catch { return []; } }
handle('clean:scan', async () => {
  const extra = [...await steamCategories(), ...(cfg.bleachbit === false ? [] : cleaner.bleachbitCategories(cfg.lang || 'pt'))];
  return cleaner.scan(cfg, (n) => send('progress', { scope: 'clean', msg: 'varrendo ' + n }), extra, await procNames());
});
handle('clean:list', (id) => cleaner.list(id));
handle('clean:run', async (ids, exclude) => {
  log('warn', `executando extinção em ${ids.length} categoria(s)...`);
  const r = await cleaner.clean(ids, exclude, (m) => send('progress', { scope: 'clean', msg: m }));
  cfg.stats.freed += r.freed; cfg.stats.runs++; saveCfg();
  log('ok', `${r.deleted} arquivos destruídos, ${(r.freed / 1048576).toFixed(1)} MB liberados, ${r.failed.length} resistiram.`);
  return r;
});

// VAST / LONELY / preview / lixeira
handle('disk:scan', (root) => disk.scanTree(root, (p) => send('progress', { scope: 'vast', ...p })));
handle('disk:cancel', () => disk.cancel());
handle('disk:children', (d) => disk.children(d));
handle('disk:top', () => disk.topFiles());
handle('disk:ext', () => disk.extensions());
handle('disk:treemap', (p) => disk.treemap(p));
handle('disk:peek', (p) => disk.peek(p));
handle('disk:classify', (p) => safety.classify(p));
handle('disk:dups', (root, min) => disk.duplicates(root, min, (p) => send('progress', { scope: 'lonely', ...p })));
handle('disk:trash', async (paths, force) => {
  const res = { ok: [], failed: [], blocked: [] };
  for (const p of paths) {
    const c = safety.classify(p);
    if (c.level === 'blocked' || (c.level === 'warn' && !force)) { res.blocked.push({ p, reason: c.reason }); continue; }
    try { await shell.trashItem(p); res.ok.push(p); disk.forget(p); }
    catch (e) { res.failed.push({ p, err: e.message }); }
  }
  log(res.ok.length ? 'ok' : 'warn', `lixeira: ${res.ok.length} enviados, ${res.failed.length} recusaram, ${res.blocked.length} protegidos.`);
  return res;
});

// BURIED
handle('recycle:list', () => sys.recycleList());
handle('recycle:empty', () => sys.recycleEmpty());
handle('recycle:action', (items, action) => sys.recycleAction(items, action));

// END
handle('proc:list', () => sys.processes());
handle('proc:kill', (pids) => {
  const own = new Set([process.pid, ...(win ? [win.webContents.getOSProcessId()] : [])]);
  return sys.kill(pids.filter(p => !own.has(p)));
});

// SPIRAL
handle('mem:status', () => sys.memStatus());
handle('mem:clean', (flags) => sys.memClean(flags));

// HUNT
handle('startup:list', () => sys.startupList());
handle('startup:set', async (e, en) => { await guard(); return sys.startupSet(e, en); });

// STRANGER
handle('apps:list', () => sys.apps());
handle('apps:store', () => sys.storeApps());
handle('apps:uninstall', (un) => { log('cmd', 'abrindo desinstalador: ' + un); return sys.uninstall(un); });
handle('apps:removeStore', async (id) => { await guard(); return sys.removeStoreApp(id); });

// SLAUGHTER
handle('svc:list', () => sys.services());
handle('svc:set', async (name, mode, original) => {
  await guard();
  if (original && !cfg.serviceBackup[name]) { cfg.serviceBackup[name] = original; saveCfg(); }
  return sys.serviceSet(name, mode);
});
handle('svc:backup', () => cfg.serviceBackup);

// DARK / FLESH
handle('tweak:list', (card) => sys.tweaks(card));
handle('tweak:set', async (id, on) => { await guard(); return sys.tweakSet(id, on); });
handle('power:list', () => sys.powerPlans());
handle('power:set', async (kind, guid) => { await guard(); return sys.powerSet(kind, guid); });

// WEB / CORRUPTION / DESOLATION
handle('action', async (id, streamId) => {
  if (['winsock', 'ipreset', 'compclean', 'wuclean'].includes(id)) await guard();
  return sys.action(id, (d) => send('stream', { id: streamId, data: d }));
});
handle('folderSize', async (p) => {
  const files = []; await cleaner.walk(p, files, null, 2000000);
  return { size: files.reduce((a, f) => a + f.size, 0), count: files.length };
});

// PURGE (Win11Debloat)
handle('debloat:info', (build) => debloat.forBuild(build, cfg.lang || 'pt'));
handle('debloat:state', (build) => debloat.state(build));
handle('debloat:apply', async (id) => { await guard(); const r = await debloat.apply(id); log('ok', 'win11debloat: aplicado ' + id); return r; });
handle('debloat:undo', async (id) => { await guard(); const r = await debloat.undo(id); log('ok', 'win11debloat: desfeito ' + id); return r; });
handle('debloat:explorer', () => debloat.restartExplorer());
handle('debloat:apps', () => debloat.installedAppsLoc(cfg.lang || 'pt'));
handle('debloat:remove', async (ids, streamId) => { await guard(); const r = await debloat.removeApps(ids, (d) => send('stream', { id: streamId, data: d })); log(r.fail.length ? 'warn' : 'ok', `purge: ${r.ok.length} apps removidos, ${r.fail.length} falharam`); return r; });

// HUNT — tarefas agendadas
handle('tasks:list', () => sys.tasks());
handle('tasks:set', async (p, name, en) => { await guard(); return sys.taskSet(p, name, en); });
// aliados open source
handle('winget:install', (id, streamId) => allies.install(id, (d) => send('stream', { id: streamId, data: d })));
handle('ally:install', (id, streamId) => allies.install(id, (d) => send('stream', { id: streamId, data: d })));
handle('ally:winget', () => allies.findWinget());
handle('procx:tree', () => procx.tree());
handle('procx:details', (pid) => procx.details(pid));
handle('procx:suspend', (pid, on) => procx.suspend(pid, on));
handle('procx:priority', (pid, cls) => procx.priority(pid, cls));
handle('procx:killTree', (pid) => procx.killTree(pid));
handle('procx:net', () => procx.connections());
handle('fw:status', () => firewall.status());
handle('fw:apps', () => firewall.blockedApps());
handle('fw:block', (p, on) => firewall.blockApp(p, on));
handle('pickExe', async () => { const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'Programas', extensions: ['exe'] }] }); return r.canceled ? null : r.filePaths[0]; });
handle('uninst:analyze', (list) => uninst.analyze(list));
handle('uninst:run', (list, streamId) => uninst.run(list, (d) => send('stream', { id: streamId, data: d })));
// DESOLATION — raio-X da ProgramData
handle('pd:xray', async () => {
  const fsp = fs.promises;
  const root = safety.PD;
  const out = [];
  const measure = async (p) => { const files = []; await cleaner.walk(p, files, null, 400000); return { size: files.reduce((a, f) => a + f.size, 0), count: files.length }; };
  const add = async (p, depth) => { const m = await measure(p); const c = safety.classify(p); out.push({ p, rel: p.slice(root.length + 1), depth, ...m, level: c.level, kind: c.kind, note: c.note }); send('progress', { scope: 'xray', msg: p }); };
  let top = []; try { top = await fsp.readdir(root, { withFileTypes: true }); } catch {}
  for (const d of top) {
    if (!d.isDirectory() || d.isSymbolicLink()) continue;
    const p = path.join(root, d.name);
    await add(p, 0);
    if (/^(microsoft|nvidia corporation|usoshared)$/i.test(d.name)) {
      let sub = []; try { sub = await fsp.readdir(p, { withFileTypes: true }); } catch {}
      for (const s of sub) if (s.isDirectory() && !s.isSymbolicLink()) {
        const sp = path.join(p, s.name); await add(sp, 1);
        if (/^(windows|visualstudio|edgeupdate)$/i.test(s.name) && /^microsoft$/i.test(d.name)) {
          let sub2 = []; try { sub2 = await fsp.readdir(sp, { withFileTypes: true }); } catch {}
          for (const t of sub2) if (t.isDirectory() && !t.isSymbolicLink()) await add(path.join(sp, t.name), 2);
        }
      }
    }
  }
  return out;
});

// WINUTIL
handle('wu:tweaks', () => winutil.listTweaks());
handle('wu:state', () => winutil.tweakState());
handle('wu:apply', async (id, undo, streamId) => { await guard(); return winutil.tweakApply(id, undo, (d) => send('stream', { id: streamId, data: d })); });
handle('wu:presets', () => winutil.presets());
handle('wu:features', () => winutil.features(cfg.lang || 'pt'));
handle('wu:feature', async (id, streamId) => winutil.featureRun(id, (d) => send('stream', { id: streamId, data: d })));
handle('wu:dns', () => winutil.dnsList());
handle('wu:dnsCurrent', () => winutil.dnsCurrent());
handle('wu:dnsSet', async (name, streamId) => { await guard(); return winutil.dnsSet(name, (d) => send('stream', { id: streamId, data: d })); });
handle('wu:updates', async (mode, streamId) => { await guard(); return winutil.updatesPolicy(mode, (d) => send('stream', { id: streamId, data: d })); });
handle('wu:apps', () => winutil.apps(cfg.lang || 'pt'));

// RESQUÍCIOS
handle('left:scan', () => leftovers.scan((p) => send('progress', { scope: 'left', msg: p })));
handle('left:remove', async (paths) => {
  const res = { ok: [], failed: [], blocked: [] };
  for (const p of paths) {
    if (!leftovers.isCandidate(p)) { res.blocked.push({ p, reason: 'não veio da varredura de resquícios' }); continue; }
    try { await shell.trashItem(p); res.ok.push(p); leftovers.forget(p); } catch (e) { res.failed.push({ p, err: e.message }); }
  }
  log(res.ok.length ? 'ok' : 'warn', `resquícios: ${res.ok.length} enviados à lixeira, ${res.failed.length} resistiram`);
  return res;
});
handle('left:reg', async (entries) => { await guard(); return leftovers.removeRegistry(entries, path.join(app.getPath('userData'), 'backups')); });

// STEAM / MODO JOGO
handle('steam:library', async () => { steam.reset(); const g = await steam.games(); const s = await steam.shortcuts(); return { root: await steam.root(), libraries: await steam.libraries(), games: g, shortcuts: s }; });
handle('game:status', () => gamer.status());
handle('game:set', async (patch) => {
  cfg.game = { ...cfg.game, ...patch }; saveCfg();
  if (cfg.game.enabled) return gamer.start(cfg, (d) => send('game', d), log); gamer.stop(); return { ok: true, stopped: true };
});
async function setAutostart(on) {
  if (!isWin) return { ok: false };
  const P = require('./lib/ps');
  const r = on ? await P.run('schtasks.exe', ['/Create', '/F', '/TN', 'DayOfJudgement', '/SC', 'ONLOGON', '/DELAY', '0000:30', '/RL', 'HIGHEST', '/TR', `"${process.execPath}" --tray --boot`])
    : await P.run('schtasks.exe', ['/Delete', '/F', '/TN', 'DayOfJudgement']);
  return { ok: r.code === 0 || (!on && /não pode|cannot find|não foi poss/i.test(r.out)), out: r.out };
}
handle('game:autostart', async (on) => { const r = await setAutostart(on); cfg.boot.start = on && r.ok; cfg.game.autostart = cfg.boot.start; saveCfg(); return r; });
handle('boot:set', async (patch) => {
  const before = cfg.boot.start;
  cfg.boot = { ...cfg.boot, ...patch, tortura: { ...cfg.boot.tortura, ...(patch.tortura || {}) } };
  let r = { ok: true };
  if (patch.start !== undefined && patch.start !== before) { r = await setAutostart(!!patch.start); if (!r.ok) cfg.boot.start = before; }
  cfg.game.autostart = cfg.boot.start; saveCfg(); return { ...r, boot: cfg.boot };
});
handle('steam:lite', async (startup) => {
  const root = await steam.root(); if (!root) throw new Error('Steam não encontrada');
  const exe = path.join(root, 'steam.exe');
  const args = '-silent -cef-disable-gpu -cef-disable-gpu-compositing -cef-in-process-gpu';
  const desk = path.join(app.getPath('desktop'), 'Steam (Leve).lnk');
  shell.writeShortcutLink(desk, { target: exe, args, cwd: root, description: 'Steam com menos RAM (Day of Judgement)', icon: exe, iconIndex: 0 });
  if (startup) { const P = require('./lib/ps'); await P.ps(`$e=${P.inject({ exe, args })}; $k='HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run'; if((Get-ItemProperty $k -Name Steam -ErrorAction SilentlyContinue).Steam){ Set-ItemProperty $k -Name Steam -Value ('"' + $e.exe + '" ' + $e.args) }; 'ok'`); }
  log('ok', 'atalho "Steam (Leve)" criado na Área de Trabalho' + (startup ? ' e inicialização da Steam ajustada' : ''));
  return { shortcut: desk };
});

// ================= v3.0 =================
// CATÁLOGO ÚNICO DE AJUSTES (nativo + WinUtil + Win11Debloat, sem duplicatas)
handle('cat:list', (card) => catalog.list(card, cfg.lang || 'pt'));
handle('cat:all', () => catalog.all(cfg.lang || 'pt'));
handle('cat:state', (uids) => catalog.state(uids, cfg.lang || 'pt'));
handle('cat:apply', async (uid, on, streamId) => { await guard(); const r = await catalog.apply(catalog.resolve(uid), on, (d) => send('stream', { id: streamId, data: d })); log('ok', `${on === false ? 'revertido' : 'aplicado'}: ${uid}`); return r; });

// MICROSOFT EDGE
handle('edge:status', () => edge.status());
handle('edge:remove', async (streamId) => { await guard(); const r = await edge.remove((d) => send('stream', { id: streamId, data: d })); log(r.code === 0 ? 'ok' : 'warn', r.code === 0 ? 'Microsoft Edge removido' : 'Edge: o instalador recusou a remoção'); return r; });
handle('edge:reinstall', async (streamId) => edge.reinstall((d) => send('stream', { id: streamId, data: d })));

// CEIFADOR
handle('reap:plan', async () => { const snap = await reaper.snapshot(); return reaper.plan(snap, cfg.reaper, gameActive()); });
handle('reap:run', async (cands) => { const r = await reaper.execute(cands); cfg.stats.reaped = (cfg.stats.reaped || 0) + r.killed + r.closed; saveCfg(); log('ok', `ceifador: ${r.killed} finalizados, ${r.closed} fechados, ${r.failed} resistiram`); return r; });
handle('reap:cfg', (patch) => { cfg.reaper = { ...cfg.reaper, ...patch }; saveCfg(); reaperLoop(); return cfg.reaper; });
handle('reap:history', () => reaper.history());

// STATUS DETALHADO
handle('mon:start', (ms) => monitor.start((d) => send('mon', d), Math.max(1000, ms || 2000)));
handle('mon:stop', () => monitor.stop());
handle('mon:hw', () => monitor.hardware());

// ATALHOS
handle('sc:list', () => shortcuts.list());
handle('sc:run', (id) => shortcuts.run(id));
handle('sc:desktop', (id) => shortcuts.desktop(id, process.execPath));
handle('sc:backups', () => { const d = path.join(app.getPath('userData'), 'backups'); fs.mkdirSync(d, { recursive: true }); return shell.openPath(d); });

// ATUALIZAÇÕES (GitHub Releases, sem novo .exe)
handle('upd:info', () => ({ ...updater.info(), repo: cfg.update.repo }));
handle('upd:check', async (repo) => { const r = await updater.check(repo || cfg.update.repo); cfg.update.last = Date.now(); saveCfg(); return r; });
handle('upd:download', async (info) => updater.download(info, (got, tot) => send('upd-progress', { got, tot })));
handle('upd:restart', () => { quitting = true; app.relaunch({ args: process.argv.slice(1).filter(a => !a.startsWith('--do=')) }); app.exit(0); });
handle('upd:rollback', () => updater.rollback());

// NOTIFICAÇÕES / HISTÓRICO
handle('notify', (title, body) => { try { const { Notification } = require('electron'); new Notification({ title, body, icon: path.join(__dirname, 'assets', 'icon.png') }).show(); } catch {} return true; });
handle('history:add', (h) => { cfg.history = [h, ...(cfg.history || [])].slice(0, 30); saveCfg(); return cfg.history; });
handle('show', () => { win.show(); win.focus(); });

// ---------- Atalhos de teclado globais (funcionam com o app aberto ou na bandeja) ----------
let hkResult = {};
function hotkeyFire(act) {
  if (!win || win.isDestroyed()) return;
  if (act === 'show' || act.startsWith('card:') || act === 'eye') { win.show(); if (win.isMinimized()) win.restore(); win.focus(); }
  if (act === 'show') return;
  send('do', act === 'eye' ? 'card:eye' : act);
}
function registerHotkeys() {
  try { globalShortcut.unregisterAll(); } catch {}
  hkResult = {};
  if (!cfg.hotkeys || !cfg.hotkeys.global) return hkResult;
  for (const [act, acc] of Object.entries(cfg.hotkeys.globalMap || {})) {
    if (!acc) continue;
    try { hkResult[act] = globalShortcut.register(acc, () => hotkeyFire(act)); } catch { hkResult[act] = false; }
    if (!hkResult[act]) log('warn', `atalho ${acc} já está em uso por outro programa`);
  }
  return hkResult;
}
handle('hotkeys:set', (h) => { cfg.hotkeys = { ...cfg.hotkeys, ...h, globalMap: { ...cfg.hotkeys.globalMap, ...(h.globalMap || {}) }, localMap: { ...cfg.hotkeys.localMap, ...(h.localMap || {}) } }; saveCfg(); return { cfg: cfg.hotkeys, result: registerHotkeys() }; });
handle('hotkeys:reset', () => { cfg.hotkeys = JSON.parse(JSON.stringify(DEFAULTS.hotkeys)); saveCfg(); return { cfg: cfg.hotkeys, result: registerHotkeys() }; });
handle('hotkeys:status', () => hkResult);
handle('hotkeys:pause', (on) => { if (on) { try { globalShortcut.unregisterAll(); } catch {} } else registerHotkeys(); return true; });
app.on('will-quit', () => { try { globalShortcut.unregisterAll(); } catch {} });
