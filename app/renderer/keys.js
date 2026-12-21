// ================= ATALHOS DE TECLADO =================
// Dentro do app: abrir cartas, paleta de comandos, setups, Cyber Tortura...
// Em qualquer lugar do Windows (globais): registrados pelo processo principal enquanto o app estiver aberto ou na bandeja.
const CARD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
function hkActions() {
  const cards = CARDS.map((c, i) => ({ id: 'card:' + c.id, label: c.title, sub: c.fn, local: i < 10 ? 'Ctrl+' + CARD_KEYS[i] : 'Ctrl+Shift+' + (i - 9), card: true }));
  return [
    { id: 'palette', label: 'Paleta de comandos', sub: 'procurar qualquer carta ou ação', local: 'Ctrl+K' },
    { id: 'help', label: 'Lista de atalhos', sub: 'esta janela', local: 'F1' },
    { id: 'show', label: 'Mostrar o Day of Judgement', sub: 'traz a janela para a frente', global: 'Ctrl+Alt+J', globalOnly: true },
    { id: 'tortura', label: 'Cyber Tortura (Rotina)', sub: 'roda o preset Rotina', local: 'Ctrl+T', global: 'Ctrl+Alt+T' },
    { id: 'ram', label: 'Purificar RAM', sub: 'na hora, sem abrir nada', local: 'Ctrl+Shift+R', global: 'Ctrl+Alt+R' },
    { id: 'reap', label: 'Ceifar processos agora', sub: 'regras do Ceifador', local: 'Ctrl+Shift+K', global: 'Ctrl+Alt+K' },
    { id: 'restore', label: 'Criar ponto de restauração', sub: 'antes de mexer em algo', local: 'Ctrl+Shift+P', global: 'Ctrl+Alt+P' },
    { id: 'eye', label: 'Abrir The Eye (status)', sub: 'monitor do sistema', global: 'Ctrl+Alt+E', globalOnly: true },
    { id: 'setups', label: 'Setups', sub: 'pacotes de otimização', local: 'Ctrl+Shift+S' },
    { id: 'shortcuts', label: 'Atalhos do computador', sub: 'restauração, painéis, Modo Deus', local: 'Ctrl+Shift+A' },
    { id: 'settings', label: 'Configurações', sub: '[cfg]', local: 'Ctrl+,' },
    { id: 'back', label: 'Voltar / fechar carta', sub: 'sai da carta aberta', local: 'Escape', fixed: true },
    ...cards,
  ];
}
const hkLocal = (a) => { const m = (STATE.cfg.hotkeys && STATE.cfg.hotkeys.localMap) || {}; return a.id in m ? m[a.id] : a.local; };
const hkGlobal = (a) => { const m = (STATE.cfg.hotkeys && STATE.cfg.hotkeys.globalMap) || {}; return a.id in m ? m[a.id] : a.global; };

const KEYNAME = { Comma: ',', Period: '.', Slash: '/', Minus: '-', Equal: '=', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', Backquote: '`', Space: 'Space', Enter: 'Enter', Escape: 'Escape', Tab: 'Tab', Backspace: 'Backspace', Delete: 'Delete', Insert: 'Insert', Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right' };
function comboOf(e) {
  let k = e.code || '';
  if (/^Digit\d$/.test(k)) k = k.slice(5);
  else if (/^Numpad\d$/.test(k)) k = 'num' + k.slice(6);
  else if (/^Key[A-Z]$/.test(k)) k = k.slice(3);
  else if (/^F\d{1,2}$/.test(k)) { /* F1..F24 */ }
  else if (KEYNAME[k]) k = KEYNAME[k];
  else if (['ControlLeft', 'ControlRight', 'ShiftLeft', 'ShiftRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight'].includes(k)) return null;
  else k = e.key && e.key.length === 1 ? e.key.toUpperCase() : (e.key || k);
  return [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', k].filter(Boolean).join('+');
}
const hkPretty = c => c ? c.replace(/\+/g, ' + ') : '—';

let hkCapturing = false;
const hkInCourt = () => { const c = $('#court'); return !!c && !c.classList.contains('hidden'); };
function hkRun(id) {
  const inCourt = hkInCourt();
  if (id === 'palette') return openPalette();
  if (id === 'help') return openShortcuts('keys');
  if (id === 'back') return;
  if (id === 'settings') { const b = $('#tb-settings'); if (b) b.click(); return; }
  if (id === 'setups') return typeof openSetups === 'function' && openSetups();
  if (id === 'shortcuts') return openShortcuts('pc');
  if (id === 'tortura') return typeof quickJudgement === 'function' && inCourt ? quickJudgement() : doAction('tortura');
  if (id.startsWith('card:')) { if (!STATE.cfg.setupDone) return; if (!$('#module').classList.contains('hidden')) closeModule(); return openModule(id.slice(5)); }
  return doAction(id).catch(e => toast(e.message, true));
}

document.addEventListener('keydown', (e) => {
  if (hkCapturing || e.repeat) return;
  const c = comboOf(e); if (!c) return;
  const t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  if (typing && !/^(Ctrl|Alt)\+/.test(c) && !/^F\d/.test(c)) return;
  if (!STATE.cfg || !STATE.cfg.setupDone || !hkInCourt()) return;
  if ($('#modal-root').children.length) return;
  const a = hkActions().find(a => !a.globalOnly && !a.fixed && hkLocal(a) === c);
  if (!a) return;
  e.preventDefault(); e.stopPropagation();
  hkRun(a.id);
}, true);

// ---------- paleta de comandos ----------
let paletteOpen = false;
function openPalette() {
  if (paletteOpen) return; paletteOpen = true;
  const acts = hkActions().filter(a => !['palette', 'back', 'show'].includes(a.id));
  let sel = 0, list = acts;
  modal({ title: 'PALETA', heading: 'O que você quer julgar?', wide: true, buttons: [],
    body: `<input class="field" id="pl-q" style="width:100%;margin-bottom:8px" placeholder="digite uma carta ou ação... (↑ ↓ Enter)"><div class="list" id="pl-l" style="max-height:52vh;overflow:auto"></div>`,
    onMount: (mb, close) => {
      const q = $('#pl-q', mb), box = $('#pl-l', mb);
      const draw = () => {
        const s = q.value.trim().toLowerCase();
        list = acts.filter(a => !s || (tr(a.label) + ' ' + tr(a.sub || '') + ' ' + a.label).toLowerCase().includes(s));
        sel = Math.min(sel, Math.max(0, list.length - 1));
        box.innerHTML = list.map((a, i) => `<div class="row click ${i === sel ? 'sel' : ''}" data-i="${i}" style="grid-template-columns:1fr 150px"><span class="nm"><b ${a.card ? 'data-noi18n' : ''}>${esc(a.label)}</b> <span class="tiny dim">${esc(a.sub || '')}</span></span><span class="r"><span class="kbd">${esc(hkPretty(hkLocal(a) || hkGlobal(a)))}</span></span></div>`).join('') || '<div class="row dim">nada encontrado</div>';
        $$('[data-i]', box).forEach(r => r.onclick = () => { const a = list[+r.dataset.i]; close(); hkRun(a.id); });
        const cur = $('.row.sel', box); if (cur) cur.scrollIntoView({ block: 'nearest' });
      };
      q.oninput = () => { sel = 0; draw(); };
      q.onkeydown = (e) => {
        if (e.key === 'ArrowDown') { sel = Math.min(list.length - 1, sel + 1); draw(); e.preventDefault(); }
        else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); draw(); e.preventDefault(); }
        else if (e.key === 'Enter' && list[sel]) { const a = list[sel]; close(); hkRun(a.id); }
      };
      draw(); setTimeout(() => q.focus(), 0);
    } }).then(() => { paletteOpen = false; });
}

// ---------- configurar atalhos ----------
function hotkeysView(box) {
  const H = () => STATE.cfg.hotkeys || { global: true, tray: false, globalMap: {}, localMap: {} };
  let fails = {};
  api('hotkeys:status').then(r => { fails = r || {}; draw(); }).catch(() => {});
  const draw = () => {
    const h = H(), acts = hkActions();
    const row = (a, scope) => {
      const v = scope === 'g' ? hkGlobal(a) : hkLocal(a);
      const bad = scope === 'g' && h.global && v && fails[a.id] === false;
      return `<div class="row" style="grid-template-columns:1fr 190px 70px"><span class="nm"><b ${a.card ? 'data-noi18n' : ''}>${esc(a.label)}</b> <span class="tiny dim">${esc(a.sub || '')}</span></span>
        <span class="r">${a.fixed ? `<span class="kbd">${esc(hkPretty(v))}</span>` : `<button class="btn sm ghost kbd-btn" data-cap="${scope}:${a.id}">${esc(hkPretty(v))}</button>`}${bad ? ' <span class="chip d2" title="outro programa já usa essa combinação">em uso</span>' : ''}</span>
        <span class="r">${a.fixed ? '' : `<button class="btn sm ghost" data-clr="${scope}:${a.id}" title="sem atalho">×</button>`}</span></div>`;
    };
    box.innerHTML = `<p class="small" style="margin-bottom:10px">Clique num atalho e aperte a nova combinação (Esc cancela). Os atalhos <b>em qualquer lugar do Windows</b> funcionam mesmo com o app minimizado.</p>
      <div class="group-title">Em qualquer lugar do Windows</div>
      <div class="row" style="grid-template-columns:1fr 60px"><span>Ativar atalhos globais</span><span class="r"><div class="toggle ${h.global ? 'on' : ''}" id="hk-g"></div></span></div>
      <div class="row" style="grid-template-columns:1fr 60px"><span>Ficar na bandeja ao fechar a janela <span class="tiny dim">(os atalhos continuam funcionando)</span></span><span class="r"><div class="toggle ${h.tray ? 'on' : ''}" id="hk-t"></div></span></div>
      <div class="list">${acts.filter(a => a.global).map(a => row(a, 'g')).join('')}</div>
      <div class="group-title">Dentro do Day of Judgement</div>
      <div class="list">${acts.filter(a => !a.globalOnly).map(a => row(a, 'l')).join('')}</div>
      <div style="margin-top:10px"><button class="btn sm ghost" id="hk-reset">Voltar ao padrão</button></div>`;
    const save = async (patch) => { try { const r = await api('hotkeys:set', patch); STATE.cfg.hotkeys = r.cfg; fails = r.result || {}; draw(); hkDecorate(); } catch (e) { toast(e.message, true); } };
    $('#hk-g', box).onclick = () => save({ global: !H().global });
    $('#hk-t', box).onclick = () => save({ tray: !H().tray });
    $('#hk-reset', box).onclick = async () => { const r = await api('hotkeys:reset'); STATE.cfg.hotkeys = r.cfg; fails = r.result || {}; draw(); toast('Atalhos de volta ao padrão'); };
    $$('[data-clr]', box).forEach(b => b.onclick = () => { const [sc, id] = b.dataset.clr.split(/:(.+)/); save(sc === 'g' ? { globalMap: { [id]: '' } } : { localMap: { [id]: '' } }); });
    $$('[data-cap]', box).forEach(b => b.onclick = () => {
      const [sc, id] = b.dataset.cap.split(/:(.+)/);
      b.textContent = tr('aperte a combinação...'); b.classList.add('on'); hkCapturing = true; api('hotkeys:pause', true).catch(() => {});
      const done = (combo) => { document.removeEventListener('keydown', kd, true); hkCapturing = false; api('hotkeys:pause', false).catch(() => {}); if (combo === null) return draw();
        const dup = hkActions().find(a => a.id !== id && (sc === 'g' ? hkGlobal(a) : hkLocal(a)) === combo);
        if (dup) toast(tr('Essa combinação já é de') + ' ' + tr(dup.label) + ' — ' + tr('ela ficou sem atalho.'));
        const map = { [id]: combo }; if (dup) map[dup.id] = '';
        save(sc === 'g' ? { globalMap: map } : { localMap: map }); };
      const kd = (e) => { e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') return done(null); const c = comboOf(e); if (!c) return;
        if (sc === 'g' && !/^(Ctrl|Alt)/.test(c) && !/^F\d/.test(c.split('+').pop())) { toast('Atalhos globais precisam de Ctrl ou Alt.', true); return; }
        done(c); };
      document.addEventListener('keydown', kd, true);
    });
  };
  draw();
}

// mostra o atalho de cada carta no canto dela
function hkDecorate() {
  const acts = hkActions();
  $$('.card[data-card]').forEach(c => {
    const a = acts.find(x => x.id === 'card:' + c.dataset.card); const k = a && hkLocal(a);
    let b = $('.hk-badge', c); if (!k) { if (b) b.remove(); return; }
    if (!b) { b = h('<span class="hk-badge" data-noi18n></span>'); c.append(b); }
    b.textContent = k; c.title = (c.title ? c.title.split(' · ')[0] + ' · ' : '') + k;
  });
}
