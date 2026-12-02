// THE END — Ceifador: encontra e finaliza processos que não valem a pena estar rodando.
// Regras: (1) categorias conhecidas de lixo em segundo plano, (2) lista do usuário, (3) apps com janela parados
// há muito tempo (fechamento educado: o app pode pedir para salvar), (4) segundo plano ocioso e pesado (opcional).
const path = require('path');
const { psJson, ps, inject, arr } = require('./ps');

const CATS = {
  ms: { names: ['PhoneExperienceHost', 'YourPhone', 'Widgets', 'WidgetService', 'GameBar', 'GameBarFTServer', 'SkypeApp', 'SkypeBackgroundHost', 'Cortana', 'Video.UI', 'Microsoft.Photos', 'HxCalendarAppImm', 'PeopleApp', 'Clipchamp', 'Copilot', 'M365Copilot'] },
  edge: { names: ['msedge'], group: true },
  updaters: { names: ['jusched', 'jucheck', 'GoogleUpdate', 'AdobeARM', 'CCXProcess', 'CCLibrary', 'AdobeIPCBroker', 'AdobeCollabSync', 'Adobe Desktop Service', 'iTunesHelper', 'SpotifyWebHelper', 'OneDriveStandaloneUpdater', 'DropboxUpdate', 'BraveUpdate', 'opera_autoupdate', 'GoogleCrashHandler', 'GoogleCrashHandler64', 'CrashReporter', 'NvBackend', 'NVIDIA Share', 'NVIDIA Web Helper', 'RazerCentralService', 'LogiOptionsMgr', 'lghub_updater'] },
  launchers: { names: ['EpicGamesLauncher', 'EpicWebHelper', 'EADesktop', 'EABackgroundService', 'Battle.net', 'RiotClientServices', 'RiotClientUx', 'RiotClientUxRender', 'upc', 'UplayWebCore', 'GalaxyClient', 'GalaxyClient Helper', 'GOG Galaxy Notifications Renderer', 'Origin', 'OriginWebHelperService', 'RockstarService'], gameSafe: true },
};

// Nunca tocar: sistema, segurança, drivers, sincronização, entrada, acessibilidade, o próprio app.
const PROTECT = new Set(['system', 'idle', 'registry', 'smss', 'csrss', 'wininit', 'winlogon', 'services', 'lsass', 'svchost', 'dwm', 'fontdrvhost', 'memory compression', 'sihost', 'ctfmon', 'explorer', 'taskhostw', 'runtimebroker', 'searchhost', 'searchapp', 'searchindexer', 'startmenuexperiencehost', 'shellexperiencehost', 'textinputhost', 'applicationframehost', 'systemsettings', 'lockapp', 'securityhealthservice', 'securityhealthsystray', 'msmpeng', 'nissrv', 'mpdefendercoreservice', 'smartscreen', 'audiodg', 'conhost', 'dllhost', 'spoolsv', 'wudfhost', 'dashost', 'useroobebroker', 'credentialuibroker', 'consent', 'msedgewebview2', 'webviewhost',
  'day of judgement', 'electron', 'powershell', 'pwsh', 'cmd', 'windowsterminal', 'openconsole',
  'onedrive', 'dropbox', 'googledrivefs', 'megasync', 'nextcloud', 'syncthing', 'icloudservices', 'idrive',
  'rtkauduservice64', 'rtkngui64', 'nvdisplay.container', 'nvcontainer', 'igfxem', 'igfxcuiservice', 'igfxtray', 'amdrsserv', 'radeonsoftware', 'amdow', 'atieclxx', 'atiesrxx', 'wacomhost', 'synaptics', 'syntpenh', 'etdctrl',
  'avp', 'avgui', 'avastui', 'avastsvc', 'bdagent', 'mbam', 'mbamservice', 'mbamtray', 'nortonsecurity', 'ns', 'mcuicnt', 'eset', 'egui', 'ekrn', 'kavtray',
  'keepass', 'keepassxc', 'bitwarden', '1password', 'nordvpn', 'protonvpn', 'expressvpn', 'openvpn-gui', 'wireguard', 'anydesk', 'teamviewer', 'rustdesk', 'parsecd',
  'obs64', 'obs32', 'streamlabs obs', 'discord', 'spotify', 'vlc', 'mpc-hc64', 'mpc-be64', 'foobar2000', 'musicbee', 'aimp', 'winamp', 'potplayermini64', 'wmplayer', 'music.ui', 'steam', 'steamwebhelper', 'gamebarpresencewriter',
  'magnify', 'narrator', 'osk', 'nvda', 'jfw', 'zoomtext', 'powertoys', 'autohotkey', 'autohotkey64', 'autohotkeyu64', 'everything', 'flow.launcher', 'ditto', 'sharex', 'greenshot', 'lightshot']);

const SNAP = `$fg=0; try { if(-not ('DojFg' -as [type])){ Add-Type 'using System;using System.Runtime.InteropServices;public class DojFg{[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();[DllImport("user32.dll")]public static extern int GetWindowThreadProcessId(IntPtr h,out int p);}' }; $p=0; [void][DojFg]::GetWindowThreadProcessId([DojFg]::GetForegroundWindow(),[ref]$p); $fg=$p } catch {}
$win=$env:SystemRoot
$l=@(Get-Process | Where-Object { $_.SessionId -ne 0 -and $_.Id -ne $PID } | ForEach-Object { $c=0; try { $c=[math]::Round($_.TotalProcessorTime.TotalSeconds,2) } catch {}; $pa=''; try { $pa=[string]$_.Path } catch {}
 [pscustomobject]@{pid=$_.Id;name=$_.ProcessName;cpu=$c;mem=[double]$_.WorkingSet64;win=($_.MainWindowHandle -ne 0);title=[string]$_.MainWindowTitle;path=$pa;sys=($pa -like "$win*")} })
[pscustomobject]@{fg=$fg;list=$l} | ConvertTo-Json -Depth 3 -Compress`;

const seen = new Map(); // pid -> { name, cpu, activeAt }
let lastSnap = null, history = [];

async function snapshot() {
  const r = await psJson(SNAP, { fast: true, timeout: 45000, label: 'ceifador: lendo processos' });
  const now = Date.now(), list = arr(r && r.list);
  const alive = new Set();
  for (const p of list) {
    alive.add(p.pid);
    const s = seen.get(p.pid);
    if (!s || s.name !== p.name) seen.set(p.pid, { name: p.name, cpu: p.cpu, activeAt: now, firstAt: now });
    else { if (p.cpu - s.cpu > 0.4) s.activeAt = now; s.cpu = p.cpu; }
    const st = seen.get(p.pid); p.idleMin = Math.floor((now - st.activeAt) / 60000); p.seenMin = Math.floor((now - st.firstAt) / 60000);
  }
  for (const k of [...seen.keys()]) if (!alive.has(k)) seen.delete(k);
  lastSnap = { at: now, fg: r ? r.fg : 0, list };
  return lastSnap;
}

const lc = s => String(s || '').toLowerCase();
// cfg = { cats:{ms,edge,updaters,launchers}, always:[], never:[], idleApps:{on,min}, idleBg:{on,min,mb} }
function plan(snap, cfg, gameActive) {
  const never = new Set((cfg.never || []).map(lc)), always = new Set((cfg.always || []).map(lc));
  const out = [], bg = [];
  const byName = {};
  for (const p of snap.list) (byName[lc(p.name)] = byName[lc(p.name)] || []).push(p);
  const prot = p => PROTECT.has(lc(p.name)) || never.has(lc(p.name)) || p.pid === snap.fg;
  const add = (p, reason, cat, action = 'kill') => { if (!out.some(x => x.pid === p.pid)) out.push({ pid: p.pid, name: p.name, mem: p.mem, idle: p.idleMin, reason, cat, action, path: p.path }); };
  for (const [cat, def] of Object.entries(CATS)) {
    if (!cfg.cats || !cfg.cats[cat]) continue;
    if (def.gameSafe && gameActive) continue;
    for (const n of def.names) {
      const ps_ = byName[lc(n)]; if (!ps_) continue;
      if (def.group) { if (ps_.some(p => p.win) || ps_.some(p => p.pid === snap.fg)) continue; ps_.forEach(p => add(p, 'Edge rodando escondido sem nenhuma janela aberta', cat)); continue; }
      ps_.filter(p => !p.win && !never.has(lc(p.name)) && p.pid !== snap.fg).forEach(p => add(p, cat === 'ms' ? 'app da Microsoft parado em segundo plano' : cat === 'updaters' ? 'atualizador/auxiliar rodando à toa' : 'launcher aberto sem nenhum jogo', cat));
    }
  }
  for (const p of snap.list) {
    if (always.has(lc(p.name)) && !p.win && p.pid !== snap.fg) add(p, 'está na sua lista de ceifa', 'user');
  }
  if (cfg.idleApps && cfg.idleApps.on) {
    for (const p of snap.list) if (p.win && !p.sys && !prot(p) && p.idleMin >= cfg.idleApps.min) add(p, `janela parada há ${p.idleMin} min`, 'idle', 'close');
  }
  for (const p of snap.list) {
    if (p.win || p.sys || prot(p) || !p.path) continue;
    const item = { pid: p.pid, name: p.name, mem: p.mem, idle: p.idleMin, path: p.path, marked: always.has(lc(p.name)) };
    bg.push(item);
    if (cfg.idleBg && cfg.idleBg.on && p.idleMin >= cfg.idleBg.min && p.mem >= cfg.idleBg.mb * 1048576) add(p, `segundo plano ocioso há ${p.idleMin} min usando ${Math.round(p.mem / 1048576)} MB`, 'idlebg');
  }
  bg.sort((a, b) => b.mem - a.mem);
  return { candidates: out, background: bg.slice(0, 80), at: snap.at, tracked: Math.max(0, ...snap.list.map(p => p.seenMin || 0)) };
}

async function execute(cands) {
  if (!cands.length) return { killed: 0, closed: 0, failed: 0, freed: 0 };
  const r = await psJson(`$c=${inject(cands.map(c => ({ pid: c.pid, a: c.action })))}; $k=0; $cl=0; $f=0
foreach($x in $c){ try { $p=Get-Process -Id ([int]$x.pid) -ErrorAction Stop
  if($x.a -eq 'close'){ if($p.CloseMainWindow()){ $cl++ } else { $f++ } } else { Stop-Process -Id $p.Id -Force -ErrorAction Stop; $k++ } } catch { $f++ } }
[pscustomobject]@{killed=$k;closed=$cl;failed=$f} | ConvertTo-Json -Compress`, { label: `ceifador: finalizando ${cands.length} processo(s)` });
  const freed = cands.filter(c => c.action === 'kill').reduce((a, c) => a + (c.mem || 0), 0);
  const entry = { at: Date.now(), names: cands.map(c => c.name), freed, ...r };
  history.unshift(entry); history = history.slice(0, 60);
  for (const c of cands) seen.delete(c.pid);
  return { ...r, freed };
}

module.exports = { snapshot, plan, execute, history: () => history, last: () => lastSnap, CATS };
