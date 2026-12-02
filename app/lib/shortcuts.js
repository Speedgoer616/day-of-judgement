// Atalhos para partes do Windows (e para ações do próprio app). Podem ser abertos daqui ou virar
// atalhos na Área de Trabalho. Os painéis clássicos do WinUtil foram fundidos nesta lista.
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

const S = [
  // recuperação
  { id: 'rstrui', sec: 'Recuperação', n: 'Voltar a um ponto de restauração', d: 'Abre a Restauração do Sistema para desfazer mudanças voltando o Windows a uma data anterior. Seus arquivos pessoais não são afetados.', exe: '%SystemRoot%\\System32\\rstrui.exe' },
  { id: 'restorepoint', sec: 'Recuperação', n: 'Criar ponto de restauração agora', d: 'Tira uma "foto" do sistema para poder voltar depois.', doj: 'restore' },
  { id: 'protection', sec: 'Recuperação', n: 'Proteção do sistema', d: 'Ligar a restauração por disco e definir quanto espaço ela pode usar.', exe: '%SystemRoot%\\System32\\SystemPropertiesProtection.exe' },
  { id: 'advboot', sec: 'Recuperação', n: 'Reiniciar na inicialização avançada', d: 'Reinicia em 10 segundos no menu azul de recuperação (Modo de Segurança, UEFI/BIOS, restaurar, prompt). Salve tudo antes.', exe: '%SystemRoot%\\System32\\shutdown.exe', args: '/r /o /t 10', danger: 2 },
  { id: 'regbackup', sec: 'Recuperação', n: 'Pasta de backups do registro (.reg)', d: 'Onde o app guarda as cópias do registro feitas antes de remover entradas quebradas.', doj: 'backups' },
  // ferramentas
  { id: 'taskmgr', sec: 'Ferramentas do Windows', n: 'Gerenciador de Tarefas', exe: '%SystemRoot%\\System32\\Taskmgr.exe' },
  { id: 'resmon', sec: 'Ferramentas do Windows', n: 'Monitor de Recursos', exe: '%SystemRoot%\\System32\\resmon.exe' },
  { id: 'devmgmt', sec: 'Ferramentas do Windows', n: 'Gerenciador de Dispositivos', msc: 'devmgmt.msc' },
  { id: 'diskmgmt', sec: 'Ferramentas do Windows', n: 'Gerenciamento de Disco', msc: 'diskmgmt.msc' },
  { id: 'services', sec: 'Ferramentas do Windows', n: 'Serviços', msc: 'services.msc' },
  { id: 'eventvwr', sec: 'Ferramentas do Windows', n: 'Visualizador de Eventos', msc: 'eventvwr.msc' },
  { id: 'taskschd', sec: 'Ferramentas do Windows', n: 'Agendador de Tarefas', msc: 'taskschd.msc' },
  { id: 'compmgmt', sec: 'Ferramentas do Windows', n: 'Gerenciamento do Computador', msc: 'compmgmt.msc' },
  { id: 'gpedit', sec: 'Ferramentas do Windows', n: 'Editor de Política de Grupo', d: 'Não existe no Windows Home.', msc: 'gpedit.msc' },
  { id: 'regedit', sec: 'Ferramentas do Windows', n: 'Editor de Registro', exe: '%SystemRoot%\\regedit.exe', danger: 1 },
  { id: 'msinfo', sec: 'Ferramentas do Windows', n: 'Informações do Sistema', exe: '%SystemRoot%\\System32\\msinfo32.exe' },
  { id: 'msconfig', sec: 'Ferramentas do Windows', n: 'Configuração do Sistema', exe: '%SystemRoot%\\System32\\msconfig.exe' },
  { id: 'cleanmgr', sec: 'Ferramentas do Windows', n: 'Limpeza de Disco do Windows', exe: '%SystemRoot%\\System32\\cleanmgr.exe' },
  { id: 'dxdiag', sec: 'Ferramentas do Windows', n: 'Diagnóstico do DirectX', exe: '%SystemRoot%\\System32\\dxdiag.exe' },
  { id: 'perfmon', sec: 'Ferramentas do Windows', n: 'Relatório de confiabilidade', d: 'Linha do tempo de travamentos, erros e instalações.', exe: '%SystemRoot%\\System32\\perfmon.exe', args: '/rel' },
  // painéis clássicos (ex-WinUtil)
  { id: 'control', sec: 'Painéis clássicos', n: 'Painel de Controle', exe: '%SystemRoot%\\System32\\control.exe' },
  { id: 'sysadv', sec: 'Painéis clássicos', n: 'Propriedades do Sistema', exe: '%SystemRoot%\\System32\\SystemPropertiesAdvanced.exe' },
  { id: 'appwiz', sec: 'Painéis clássicos', n: 'Programas e Recursos', cpl: 'appwiz.cpl' },
  { id: 'features', sec: 'Painéis clássicos', n: 'Recursos do Windows', exe: '%SystemRoot%\\System32\\OptionalFeatures.exe' },
  { id: 'ncpa', sec: 'Painéis clássicos', n: 'Conexões de Rede', cpl: 'ncpa.cpl' },
  { id: 'powercpl', sec: 'Painéis clássicos', n: 'Opções de Energia', cpl: 'powercfg.cpl' },
  { id: 'sound', sec: 'Painéis clássicos', n: 'Som', cpl: 'mmsys.cpl' },
  { id: 'mouse', sec: 'Painéis clássicos', n: 'Propriedades do Mouse', cpl: 'main.cpl' },
  { id: 'firewall', sec: 'Painéis clássicos', n: 'Firewall do Windows', cpl: 'firewall.cpl' },
  { id: 'printers', sec: 'Painéis clássicos', n: 'Impressoras', exe: '%SystemRoot%\\System32\\control.exe', args: 'printers' },
  { id: 'region', sec: 'Painéis clássicos', n: 'Região', cpl: 'intl.cpl' },
  { id: 'timedate', sec: 'Painéis clássicos', n: 'Data e Hora', cpl: 'timedate.cpl' },
  { id: 'secmaint', sec: 'Painéis clássicos', n: 'Segurança e Manutenção', exe: '%SystemRoot%\\System32\\control.exe', args: '/name Microsoft.ActionCenter' },
  { id: 'envvars', sec: 'Painéis clássicos', n: 'Variáveis de ambiente', exe: '%SystemRoot%\\System32\\rundll32.exe', args: 'sysdm.cpl,EditEnvironmentVariables' },
  // configurações modernas
  { id: 'set-storage', sec: 'Configurações', n: 'Armazenamento', uri: 'ms-settings:storagesense' },
  { id: 'set-update', sec: 'Configurações', n: 'Windows Update', uri: 'ms-settings:windowsupdate' },
  { id: 'set-apps', sec: 'Configurações', n: 'Aplicativos instalados', uri: 'ms-settings:appsfeatures' },
  { id: 'set-startup', sec: 'Configurações', n: 'Aplicativos de inicialização', uri: 'ms-settings:startupapps' },
  { id: 'set-defaults', sec: 'Configurações', n: 'Aplicativos padrão', uri: 'ms-settings:defaultapps' },
  { id: 'set-graphics', sec: 'Configurações', n: 'Gráficos (GPU por aplicativo)', uri: 'ms-settings:display-advancedgraphics' },
  { id: 'set-gaming', sec: 'Configurações', n: 'Modo de Jogo', uri: 'ms-settings:gaming-gamemode' },
  { id: 'set-power', sec: 'Configurações', n: 'Energia e bateria', uri: 'ms-settings:powersleep' },
  { id: 'set-privacy', sec: 'Configurações', n: 'Privacidade e segurança', uri: 'ms-settings:privacy' },
  { id: 'set-recovery', sec: 'Configurações', n: 'Recuperação', uri: 'ms-settings:recovery' },
  { id: 'set-defender', sec: 'Configurações', n: 'Segurança do Windows', uri: 'windowsdefender:' },
  // pastas
  { id: 'godmode', sec: 'Pastas', n: 'Modo Deus', d: 'Pasta especial com mais de 200 configurações do Windows num lugar só (criada na Área de Trabalho).', doj: 'godmode' },
  { id: 'temp', sec: 'Pastas', n: 'Pasta TEMP', folder: '%TEMP%' },
  { id: 'startupf', sec: 'Pastas', n: 'Pasta de inicialização', folder: '%APPDATA%\\Microsoft\\Windows\\Start Menu\\Programs\\Startup' },
  { id: 'appdata', sec: 'Pastas', n: 'AppData', folder: '%APPDATA%' },
  { id: 'localappdata', sec: 'Pastas', n: 'AppData\\Local', folder: '%LOCALAPPDATA%' },
  { id: 'programdata', sec: 'Pastas', n: 'ProgramData', folder: '%ProgramData%' },
  { id: 'hosts', sec: 'Pastas', n: 'Pasta do arquivo hosts', folder: '%SystemRoot%\\System32\\drivers\\etc' },
  { id: 'fonts', sec: 'Pastas', n: 'Fontes', folder: '%SystemRoot%\\Fonts' },
  // ações do próprio app (viram atalhos que abrem o app já executando)
  { id: 'doj-tortura', sec: 'Day of Judgement', n: 'Cyber Tortura (preset Rotina)', d: 'Abre o app e roda a sessão de limpeza rotineira.', doj: 'tortura', desk: '--do=tortura' },
  { id: 'doj-ram', sec: 'Day of Judgement', n: 'Purificar RAM', d: 'Limpa working sets e standby de baixa prioridade.', doj: 'ram', desk: '--do=ram' },
  { id: 'doj-reap', sec: 'Day of Judgement', n: 'Ceifar processos inúteis', d: 'Roda o Ceifador com as suas regras.', doj: 'reap', desk: '--do=reap' },
  { id: 'doj-restore', sec: 'Day of Judgement', n: 'Criar ponto de restauração', d: 'Atalho de mesa que já cria o ponto ao abrir.', doj: 'restore', desk: '--do=restore' },
  { id: 'doj-explorer', sec: 'Day of Judgement', n: 'Reiniciar o Explorer', d: 'Resolve barra de tarefas travada ou ajustes que não apareceram.', doj: 'explorer' },
  { id: 'doj-dns', sec: 'Day of Judgement', n: 'Limpar cache DNS', doj: 'flushdns' },
];

const X = s => s.replace(/%([^%]+)%/g, (m, v) => process.env[v] || process.env[v.toUpperCase()] || m);
const SYS = () => process.env.SystemRoot || 'C:\\Windows';

function list() { return S.map(({ exe, args, msc, cpl, uri, folder, ...s }) => ({ ...s, kind: s.doj ? 'doj' : uri ? 'uri' : folder ? 'folder' : 'exe', deskable: !s.doj || !!s.desk || s.doj === 'godmode' })); }
function target(s) {
  if (s.exe) return { file: X(s.exe), args: s.args || '' };
  if (s.msc) return { file: path.join(SYS(), 'System32', 'mmc.exe'), args: '"' + path.join(SYS(), 'System32', s.msc) + '"' };
  if (s.cpl) return { file: path.join(SYS(), 'System32', 'control.exe'), args: s.cpl };
  if (s.uri) return { file: path.join(SYS(), 'explorer.exe'), args: s.uri };
  if (s.folder) return { file: path.join(SYS(), 'explorer.exe'), args: '"' + X(s.folder) + '"' };
  return null;
}
function run(id) {
  const s = S.find(x => x.id === id); if (!s || s.doj) throw new Error('Atalho desconhecido');
  const t = target(s);
  if (s.uri || s.folder) { const { shell } = require('electron'); return s.uri ? shell.openExternal(s.uri) : shell.openPath(X(s.folder)); }
  const p = spawn(t.file, t.args ? t.args.match(/(?:[^\s"]+|"[^"]*")+/g).map(a => a.replace(/^"|"$/g, '')) : [], { detached: true, stdio: 'ignore', windowsHide: false });
  p.on('error', () => {}); p.unref();
  return true;
}
function desktop(id, exePath) {
  const { shell, app } = require('electron');
  const s = S.find(x => x.id === id); if (!s) throw new Error('Atalho desconhecido');
  const desk = app.getPath('desktop');
  if (s.doj === 'godmode') { const d = path.join(desk, 'Modo Deus.{ED7BA470-8E54-465E-825C-99712043E01C}'); fs.mkdirSync(d, { recursive: true }); return d; }
  const file = path.join(desk, `${s.n.replace(/[\\/:*?"<>|]/g, '')}.lnk`);
  if (s.desk) shell.writeShortcutLink(file, { target: exePath, args: s.desk, description: s.n + ' — Day of Judgement', icon: exePath, iconIndex: 0 });
  else { const t = target(s); shell.writeShortcutLink(file, { target: t.file, args: t.args, description: s.n, icon: s.exe ? X(s.exe) : t.file, iconIndex: 0 }); }
  return file;
}

module.exports = { list, run, desktop };
