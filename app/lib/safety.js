// Regras de proteção: o que nunca pode ser apagado e o que pede cuidado.
const path = require('path');
const os = require('os');

const env = process.env;
const SYS = (env.SystemRoot || 'C:\\Windows');
const DRIVE = (env.SystemDrive || 'C:') + '\\';
const HOME = os.homedir();

const norm = p => path.resolve(p).replace(/[\\/]+$/, '').toLowerCase();
const within = (p, root) => { const a = norm(p), b = norm(root); return a === b || a.startsWith(b + '\\') || a.startsWith(b + '/'); };

// Pastas que nunca podem ser apagadas (nem elas nem o conteúdo)
const BLOCKED_TREES = [
  SYS,
  path.join(DRIVE, 'Program Files'),
  path.join(DRIVE, 'Program Files (x86)'),
  path.join(DRIVE, 'Program Files (Arm)'),
  path.join(DRIVE, 'System Volume Information'),
  path.join(DRIVE, '$Recycle.Bin'),
  path.join(DRIVE, 'Recovery'),
  path.join(DRIVE, 'Boot'),
  path.join(DRIVE, '$WinREAgent'),
  path.join(DRIVE, 'ProgramData', 'Microsoft'),
  path.join(DRIVE, 'ProgramData', 'Packages'),
  path.join(DRIVE, 'ProgramData', 'Package Cache'),
  path.join(DRIVE, 'ProgramData', 'USOPrivate'),
  path.join(DRIVE, 'ProgramData', 'ssh'),
  path.join(HOME, 'AppData', 'Local', 'Microsoft', 'Windows', 'UsrClass.dat'),
  path.join(HOME, 'AppData', 'Local', 'Packages'),
];

// Arquivos de sistema conhecidos (em qualquer unidade)
const BLOCKED_NAMES = new Set(['pagefile.sys', 'hiberfil.sys', 'swapfile.sys', 'dumpstack.log.tmp', 'bootmgr', 'bootnxt',
  'ntuser.dat', 'ntuser.dat.log1', 'ntuser.dat.log2', 'ntuser.ini', 'usrclass.dat', 'desktop.ini', 'autorun.inf']);

// Pastas que podem ter o conteúdo apagado, mas não elas próprias
const KEEP_FOLDERS = [HOME, path.join(HOME, 'Desktop'), path.join(HOME, 'Documents'), path.join(HOME, 'Downloads'),
  path.join(HOME, 'Pictures'), path.join(HOME, 'Music'), path.join(HOME, 'Videos'), path.join(HOME, 'AppData'),
  path.join(HOME, 'AppData', 'Local'), path.join(HOME, 'AppData', 'Roaming'), path.join(HOME, 'AppData', 'LocalLow'),
  path.join(HOME, 'OneDrive'), path.join(DRIVE, 'Users'), path.join(DRIVE, 'ProgramData'), path.join(DRIVE, 'Users', 'Public')];

// Áreas onde apagar pode quebrar programas (pede confirmação dupla)
const WARN_TREES = [path.join(DRIVE, 'ProgramData'), path.join(HOME, 'AppData'), path.join(DRIVE, 'Users', 'Default')];

// Raio-X da ProgramData: o que é crítico, importante, cache ou log
const PD = path.join(DRIVE, 'ProgramData');
const PD_MAP = [
  // críticos (nunca apagar)
  ['microsoft\\crypto', 'critical', 'Chaves de criptografia e certificados da máquina. Apagar quebra logins, Wi-Fi e HTTPS.'],
  ['microsoft\\vault', 'critical', 'Cofre de credenciais do Windows.'],
  ['microsoft\\identitycrl', 'critical', 'Identidade da conta Microsoft.'],
  ['microsoft\\drm', 'critical', 'Licenças de mídia protegida.'],
  ['microsoft\\wlansvc', 'critical', 'Perfis e senhas das redes Wi-Fi salvas.'],
  ['microsoft\\windows defender', 'critical', 'Antivírus: definições, plataforma e quarentena. O próprio Defender gerencia.'],
  ['microsoft\\windows\\start menu', 'critical', 'Atalhos do menu Iniciar de todos os usuários.'],
  ['microsoft\\windows\\apprepository', 'critical', 'Registro dos apps da Store. Apagar quebra todos os apps UWP.'],
  ['microsoft\\windows\\clipsvc', 'critical', 'Licenciamento de apps da Store.'],
  ['microsoft\\windows\\systemdata', 'critical', 'Tela de bloqueio e dados do sistema.'],
  ['microsoft\\search', 'critical', 'Índice do Windows Search. Para encolher, reconstrua o índice nas Opções de Indexação.'],
  ['microsoft\\network', 'critical', 'Fila do BITS (downloads do Windows Update em andamento).'],
  ['microsoft\\netframework', 'critical', 'Dados do .NET Framework.'],
  ['microsoft\\clicktorun', 'critical', 'Instalação do Microsoft Office.'],
  ['microsoft\\user account pictures', 'critical', 'Fotos das contas de usuário.'],
  ['package cache', 'critical', 'Instaladores guardados (.NET, Visual C++, SDKs). Sem eles, desinstalar ou reparar esses programas falha. NÃO é lixo.'],
  ['packages', 'critical', 'Dados por máquina dos apps da Store.'],
  ['usoprivate', 'critical', 'Estado interno do Windows Update.'],
  ['softwaredistribution', 'critical', 'Dados do Windows Update (não confundir com C:\\Windows\\SoftwareDistribution).'],
  ['ssh', 'critical', 'Chaves do servidor OpenSSH.'],
  ['regid.', 'critical', 'Etiquetas de identificação de software (licenças).'],
  // logs e caches (limpáveis pela The Extinction)
  ['microsoft\\windows\\wer', 'logs', 'Relatórios de erro. Limpável (Extinction → Relatórios de erro).'],
  ['usoshared\\logs', 'logs', 'Logs ETL do orquestrador do Windows Update. Limpável (Extinction → ProgramData).'],
  ['usoshared', 'logs', 'Logs do Windows Update.'],
  ['microsoft\\edgeupdate\\log', 'logs', 'Logs do atualizador do Edge. Limpável.'],
  ['microsoft\\windows\\devicemetadatacache', 'cache', 'Cache de ícones/infos de dispositivos. Recriado sozinho.'],
  ['microsoft\\windows\\power efficiency diagnostics', 'logs', 'Relatórios antigos de eficiência de energia. Limpável.'],
  ['microsoft\\windows\\sqm', 'logs', 'Dados de telemetria aguardando envio. Limpável.'],
  ['microsoft\\diagnosticlogcsp', 'logs', 'Coletores de log de diagnóstico (MDM). Limpável.'],
  ['microsoft\\diagnosis', 'logs', 'Telemetria do DiagTrack. Protegida pelo sistema — desligue a telemetria (carta The Dark) em vez de apagar.'],
  ['microsoft\\visualstudio\\packages', 'cache', 'Cache do instalador do Visual Studio. Pode limpar; reparos do VS vão baixar de novo.'],
  ['microsoft\\windows\\caches', 'cache', 'Cache de fontes/versões do sistema — fica em uso, não vale a pena.'],
  ['microsoft\\mapdata', 'cache', 'Mapas offline. Gerencie em Configurações → Mapas offline.'],
  ['nvidia corporation\\downloader', 'cache', 'Instaladores de drivers baixados pelo GeForce Experience/App. Limpável.'],
  ['nvidia corporation\\nv_cache', 'cache', 'Cache de shaders da NVIDIA. Recriado nos jogos.'],
  ['gamemakerstudio2\\cache', 'cache', 'Runtimes baixados pelo GameMaker. Limpável — ele baixa de novo quando precisar.'],
  ['blizzard entertainment\\battle.net\\cache', 'cache', 'Cache do Battle.net. Limpável.'],
  ['battle.net\\agent\\data\\cache', 'cache', 'Cache do agente do Battle.net. Limpável.'],
  ['apple\\installer cache', 'important', 'Instaladores da Apple (iTunes/iCloud) — usados para reparar/desinstalar.'],
  ['epic\\epicgameslauncher\\data\\manifests', 'important', 'Manifestos dos jogos da Epic. Apagar faz os jogos "sumirem" do launcher.'],
  ['obs-studio-hook', 'important', 'Hook de captura de jogos do OBS.'],
];
function pdInfo(p) {
  const n = norm(p), root = norm(PD);
  if (n === root) return { kind: 'important', note: 'Dados de todos os programas. Aqui ficam caches e logs, mas também licenças, chaves e instaladores.' };
  if (!n.startsWith(root + '\\')) return null;
  const rel = n.slice(root.length + 1);
  let best = null;
  for (const [pre, kind, note] of PD_MAP) if ((rel === pre || rel.startsWith(pre + '\\') || (pre.endsWith('.') && rel.startsWith(pre))) && (!best || pre.length > best[0].length)) best = [pre, kind, note];
  return best ? { kind: best[1], note: best[2] } : { kind: 'important', note: 'Dados de programa. Não é cache conhecido — apagar pode resetar ou quebrar o programa dono.' };
}

let userExclusions = [];
let appDir = '';
function configure({ exclusions = [], selfDir = '' } = {}) { userExclusions = exclusions.filter(Boolean); appDir = selfDir; }

function classify(p) { const r = classifyBase(p); const pd = pdInfo(p); if (pd) { r.kind = pd.kind; r.note = pd.note; if (pd.kind === 'critical') { r.level = 'blocked'; r.reason = pd.note; } else if ((pd.kind === 'cache' || pd.kind === 'logs') && r.level === 'warn') { r.level = 'ok'; r.reason = ''; } } return r; }
function classifyBase(p) {
  const n = norm(p);
  const base = path.basename(n);
  if (/^[a-z]:$/.test(n) || /^[a-z]:\\?$/.test(n)) return { level: 'blocked', reason: 'Raiz de unidade' };
  if (BLOCKED_NAMES.has(base)) return { level: 'blocked', reason: 'Arquivo de sistema' };
  if (/^[a-z]:\\(\$recycle\.bin|system volume information|recovery|config\.msi|\$windows\.~bt|\$windows\.~ws)/.test(n)) return { level: 'blocked', reason: 'Área protegida do sistema' };
  for (const t of BLOCKED_TREES) if (within(n, t)) return { level: 'blocked', reason: 'Pasta do sistema/programas (use a carta The Stranger para desinstalar)' };
  if (appDir && within(n, appDir)) return { level: 'blocked', reason: 'O próprio Day of Judgement' };
  for (const k of KEEP_FOLDERS) if (norm(k) === n) return { level: 'blocked', keep: true, reason: 'Pasta pessoal do Windows (o conteúdo pode ser escolhido, a pasta não)' };
  for (const x of userExclusions) if (within(n, x)) return { level: 'blocked', reason: 'Está na sua lista de exclusões' };
  for (const w of WARN_TREES) if (within(n, w)) return { level: 'warn', reason: 'Dados de programas — apagar pode quebrar configurações' };
  return { level: 'ok', reason: '' };
}

function isExcluded(p) { return userExclusions.some(x => within(p, x)); }

module.exports = { pdInfo, PD, classify, isExcluded, within, norm, configure, SYS, DRIVE, HOME };
