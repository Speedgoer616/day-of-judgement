// ================= núcleo: utilidades, modal, toast, terminal =================
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const api = (ch, ...a) => window.doj.call(ch, ...a);
const on = (ch, fn) => window.doj.on(ch, fn);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
function fmtBytes(b) { if (b == null || isNaN(b)) return '—'; const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; b = Number(b); while (b >= 1024 && i < 4) { b /= 1024; i++; } return (i ? b.toFixed(b < 10 ? 2 : 1) : b) + ' ' + u[i]; }
function fmtDate(ms) { if (!ms) return '—'; const d = new Date(ms); return d.toLocaleDateString(locale()) + ' ' + d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' }); }
function fmtNum(n) { return Number(n || 0).toLocaleString(locale()); }
const fileUrl = p => 'file:///' + encodeURI(p.replace(/\\/g, '/')).replace(/#/g, '%23').replace(/\?/g, '%3F');
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

const LAIN = ['lain1', 'lain2', 'lain3', 'lain4', 'lain5', 'lain6', 'lain7', 'lain8', 'lain9', 'lain10', 'lain11', 'lain12', 'lain13'].map(n => `../assets/lain/${n}.jpg`);
const lainImg = (cls = '', src) => `<div class="duo lain ${cls}"><img src="${src || pick(LAIN)}" alt=""></div>`;

const STATE = { cfg: null, env: null, admin: false, info: null };

// imagens de referência: clique abre em tamanho real com opção de salvar
function openViewer(src) {
  const v = h(`<div class="viewer"><img src="${src}" alt=""><div class="vbar"><a class="btn" href="${src}" download="${src.split('/').pop()}">Salvar imagem</a><button class="btn ghost" style="background:#fff">Fechar</button></div></div>`);
  const close = () => { v.remove(); document.removeEventListener('keydown', kd, true); };
  const kd = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  v.onclick = e => { if (e.target === v || e.target.tagName === 'BUTTON') close(); };
  document.addEventListener('keydown', kd, true);
  document.body.append(v);
}
document.addEventListener('click', e => { const d = e.target.closest('.duo'); if (d && !e.target.closest('.card')) { e.stopPropagation(); const img = d.querySelector('img'); if (img) openViewer(img.getAttribute('src')); } }, true);

// ---------- toast ----------
function toast(msg, err) {
  const t = h(`<div class="toast ${err ? 'err' : ''}">${esc(msg)}</div>`);
  $('#toasts').append(t);
  setTimeout(() => { t.style.transition = '.3s'; t.style.opacity = 0; setTimeout(() => t.remove(), 300); }, err ? 6000 : 3800);
}

// ---------- modal ----------
function modal({ title = 'AVISO', heading, body = '', buttons = [{ label: 'OK', value: true }], danger = false, wide = false, onMount }) {
  return new Promise(resolve => {
    const m = h(`<div class="mask"><div class="modal ${danger ? 'danger' : ''}" style="${wide ? 'width:min(820px,94vw)' : ''}">
      <div class="mh"><span>${esc(title)}</span><span>[ESC]</span></div>
      <div class="mb">${heading ? `<h3>${heading}</h3>` : ''}${body}</div>
      <div class="mf"></div></div></div>`);
    const close = v => { m.remove(); document.removeEventListener('keydown', kd); resolve(v); };
    const kd = e => { if (e.key === 'Escape') close(false); };
    buttons.forEach(b => { const el = h(`<button class="btn ${b.cls || ''}">${esc(b.label)}</button>`); el.onclick = () => close(b.value); $('.mf', m).append(el); });
    m.addEventListener('mousedown', e => { if (e.target === m) close(false); });
    document.addEventListener('keydown', kd);
    $('#modal-root').append(m);
    if (onMount) onMount($('.mb', m), close);
  });
}
const confirmDlg = (heading, body, okLabel = 'Confirmar', danger = true) => modal({ title: 'CONFIRMAÇÃO DE JULGAMENTO', heading, body, danger, buttons: [{ label: 'Cancelar', value: false, cls: 'ghost' }, { label: okLabel, value: true, cls: danger ? 'dark' : '' }] });

// pede um texto curto (o valor é lido antes do modal fechar)
function promptText(heading, placeholder = '', value = '') {
  let val = null;
  return modal({ title: 'ENTRADA', heading: esc(heading), buttons: [{ label: 'Cancelar', value: false, cls: 'ghost' }, { label: 'OK', value: true }],
    body: `<input class="field" id="pt-in" style="width:100%" placeholder="${esc(placeholder)}" value="${esc(value)}">`,
    onMount: (mb, close) => { const i = $('#pt-in', mb); i.focus(); const grab = () => { val = i.value.trim(); }; i.oninput = grab; i.onkeydown = e => { if (e.key === 'Enter') { grab(); close(true); } }; } })
    .then(ok => (ok ? val : null));
}

// ---------- terminal global ----------
const LOG = [];
function tlog(level, msg) {
  const e = { t: Date.now(), level, msg };
  LOG.push(e); if (LOG.length > 600) LOG.shift();
  const box = $('#tlog'); if (!box) return;
  appendLog(box, e);
}
function appendLog(box, e) {
  const d = new Date(e.t);
  const ts = d.toTimeString().slice(0, 8);
  const cur = $('.cursor', box); if (cur) cur.remove();
  box.append(h(`<div class="l"><span class="t">${ts}</span><span class="${e.level}">${e.level === 'cmd' ? '$ ' : e.level === 'ok' ? '✓ ' : e.level === 'err' ? '✗ ' : e.level === 'warn' ? '! ' : '> '}${esc(e.msg)}</span></div>`));
  box.append(h('<span class="cursor"></span>'));
  while (box.children.length > 400) box.firstChild.remove();
  box.scrollTop = box.scrollHeight;
}

// ---------- efeitos ----------
function applyFx() {
  const fx = STATE.cfg.fx;
  document.body.className = '';
  document.body.classList.add('theme-' + (fx.theme || 'paper'));
  if (fx.scanlines) document.body.classList.add('fx-scan');
  if (fx.glitch) document.body.classList.add('fx-glitch');
  if (fx.lain) document.body.classList.add('fx-lain');
  // modo leve: PCs com até 4 GB de RAM ou 2 threads (ou escolhido em [cfg]) — sem animações, desfoques e texturas pesadas
  const p = STATE.cfg.perf || {}, e = STATE.env || {};
  STATE.lite = p.lite === 'on' || (p.lite !== 'off' && ((e.totalmem && e.totalmem <= 4.6 * 1073741824) || (e.threads && e.threads <= 2)));
  if (STATE.lite) { document.body.classList.add('lite'); document.body.classList.remove('fx-scan', 'fx-glitch'); }
}
async function saveCfg(patch) { STATE.cfg = await api('cfg:set', patch); return STATE.cfg; }

// digitação estilo terminal
async function typeLines(el, lines, speed = 12) {
  if (STATE.lite) { el.innerHTML += lines.map(ln => `<div>${typeof ln === 'string' ? ln : ln.html}</div>`).join(''); return; }
  for (const ln of lines) {
    const div = document.createElement('div');
    el.append(div);
    const html = typeof ln === 'string' ? ln : ln.html;
    const text = html.replace(/<[^>]+>/g, '');
    for (let i = 0; i <= text.length; i += 2) { div.textContent = text.slice(0, i); await sleep(speed); }
    div.innerHTML = html;
  }
}

// ---------- ordenação simples ----------
function sorter(list, key, dir) { return [...list].sort((a, b) => { const x = a[key], y = b[key]; if (typeof x === 'number' || typeof y === 'number') return ((x || 0) - (y || 0)) * dir; return String(x || '').localeCompare(String(y || ''), 'pt-BR') * dir; }); }

// ---------- cartas ----------
const CARDS = [
  { id: 'extinction', title: 'The Extinction', pt: 'A Extinção', fn: 'Limpeza de lixo', desc: 'Varre temporários, caches, relatórios de erro e restos de navegadores, mais as definições do BleachBit para dezenas de programas. Você escolhe as categorias e vê cada arquivo antes de destruir. O que estiver em uso fica onde está.', ally: { name: 'BleachBit', id: 'BleachBit.BleachBit', desc: 'Limpador open source clássico. As definições de limpeza dele já rodam nesta carta; instale para ter o programa completo.' } },
  { id: 'vast', title: 'The Vast', pt: 'O Vasto', fn: 'Mapa de espaço', desc: 'Mede cada pasta de uma unidade e mostra onde o espaço sumiu: lista, mapa em blocos e tipos de arquivo, como o WinDirStat. Mande para a lixeira só o que quiser.', ally: { name: 'WinDirStat', id: 'WinDirStat.WinDirStat', desc: 'Mapa visual de espaço open source. O mapa em blocos e os tipos de arquivo desta carta seguem a ideia dele.' } },
  { id: 'spiral', title: 'The Spiral', pt: 'A Espiral', fn: 'Purificar RAM', desc: 'Limpa working sets, lista standby e cache de arquivos direto no kernel do Windows — o mesmo método do Mem Reduct.', ally: { name: 'Mem Reduct', id: 'Henry++.MemReduct', desc: 'O projeto que inspirou esta carta: fica na bandeja limpando a RAM.' } },
  { id: 'hunt', title: 'The Hunt', pt: 'A Caçada', fn: 'Inicialização', desc: 'Caça os programas que abrem com o Windows. Desative sem apagar nada — exatamente como o Gerenciador de Tarefas faz.' },
  { id: 'flesh', title: 'The Flesh', pt: 'A Carne', fn: 'Desempenho', desc: 'Modo Jogo automático, plano de energia, efeitos visuais, mouse cru e ajustes de energia e memória — com nível de perigo em cada um.' },
  { id: 'end', title: 'The End', pt: 'O Fim', fn: 'Finalizar processos', desc: 'Processos ao vivo com árvore, detalhes, assinatura e rede de cada um (como o System Informer), Ceifador automático e ajustes para rodar menos processos. Os críticos do Windows ficam protegidos.', ally: { name: 'System Informer', id: 'WinsiderSS.SystemInformer', desc: 'Gerenciador de processos avançado open source (ex-Process Hacker). Os detalhes, a árvore e a rede desta carta seguem o estilo dele.' } },
  { id: 'buried', title: 'The Buried', pt: 'O Enterrado', fn: 'Lixeira', desc: 'Veja o que está enterrado na Lixeira, desenterre o que quiser de volta ou destrua de vez.' },
  { id: 'lonely', title: 'The Lonely', pt: 'O Solitário', fn: 'Arquivos duplicados', desc: 'Encontra cópias idênticas (comparação por conteúdo) e deixa você escolher qual sobrevive.' },
  { id: 'desolation', title: 'The Desolation', pt: 'A Desolação', fn: 'Restos do sistema', desc: 'Cache do Windows Update, Otimização de Entrega, repositório de componentes (WinSxS) e Windows.old.' },
  { id: 'dark', title: 'The Dark', pt: 'O Escuro', fn: 'Privacidade', desc: 'Telemetria, anúncios, IA, localização e navegadores — os ajustes do DoJ, WinUtil e Win11Debloat juntos, sem repetição, mais as listas de bloqueio do simplewall no firewall. Apague as luzes que observam você.', ally: { name: 'simplewall', id: 'Henry++.simplewall', desc: 'Firewall open source. As listas de bloqueio dele já podem ser ligadas aqui; instale para controlar a rede app por app em tempo real.' } },
  { id: 'slaughter', title: 'The Slaughter', pt: 'O Abate', fn: 'Serviços', desc: 'Lista curada de serviços dispensáveis com nível de risco. O estado original é salvo para restaurar depois.' },
  { id: 'stranger', title: 'The Stranger', pt: 'O Estranho', fn: 'Programas instalados', desc: 'Programas, desinstalação em massa silenciosa (como o Bulk Crap Uninstaller), apps da Store, resquícios, alternativas open source e o extermínio do Microsoft Edge.', ally: { name: 'Bulk Crap Uninstaller', id: 'Klocman.BulkCrapUninstaller', desc: 'Desinstalador em massa open source. A desinstalação silenciosa desta carta usa a mesma lógica dele.' } },
  { id: 'web', title: 'The Web', pt: 'A Teia', fn: 'Rede', desc: 'DNS, IP, Winsock, ARP, teste de ping e firewall por programa (como o simplewall), com saída ao vivo do terminal.' },
  { id: 'corruption', title: 'The Corruption', pt: 'A Corrupção', fn: 'Reparar o sistema', desc: 'SFC, DISM e CHKDSK para encontrar e consertar arquivos corrompidos do Windows.' },
  { id: 'eye', title: 'The Eye', pt: 'O Olho', fn: 'Monitor do sistema', desc: 'Status completo ao vivo: CPU por núcleo, clock, temperatura, memória detalhada, GPU, discos, rede, bateria, hardware e diagnóstico de saúde.' },
  { id: 'purge', title: 'The Purge', pt: 'O Expurgo', fn: 'Win11Debloat', isNew: true, desc: 'Bloatware da Microsoft fora pela raiz e a interface do Windows do seu jeito: barra de tarefas, Explorador, menu Iniciar e aparência (Win11Debloat + WinUtil), com desfazer.' },
];
