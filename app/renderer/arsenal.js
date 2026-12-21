// ================= ARSENAL: setups, atalhos, atualizações e ações rápidas =================

// ---------- SETUPS ----------
// Cada setup é uma lista de ajustes do catálogo (uid + ligar/desligar) mais opções extras.
const BUILTIN_SETUPS = [
  { id: 'jogos', name: 'Jogos — FPS máximo', desc: 'Prioridade para o jogo, sem gravação em segundo plano, mouse cru, menos coisa disputando a CPU e plano de energia no máximo. Liga também o Modo Jogo automático.',
    power: 'ultimate', game: true,
    items: ['n:gamemode', 'n:gamedvr', 'n:gamedvrpolicy', 'd:DisableGameBarIntegration', 'n:mouseacc', 'n:prioritysep', 'n:gamestask', 'n:hags', 'n:netthrottle', 'n:menudelay', 'n:edgeboost', 'n:restartapps', 'n:startupdelay', 'n:bgapps'].map(uid => ({ uid, on: true })) },
  { id: 'fraco', name: 'PC fraco / pouca RAM', desc: 'Menos efeitos, menos processos (svchost agrupado, apps de fundo cortados) e o Ceifador ligado. A compressão de memória continua ATIVA — em pouca RAM ela ajuda.',
    power: 'high', reaper: { auto: true, cats: { ms: true, edge: true, updaters: true, launchers: true } },
    items: [...['n:visualfx', 'n:menudelay', 'd:DisableTransparency', 'n:bgapps', 'n:widgets', 'n:edgeboost', 'n:restartapps', 'n:startupdelay', 'w:WPFTweaksSvcHostSplitting', 'd:DisableStartWebView2', 'w:WPFTweaksDisableExplorerAutoDiscovery', 'n:gamedvr', 'n:doP2P'].map(uid => ({ uid, on: true })), { uid: 'n:memcompress', on: false }] },
  { id: 'notebook', name: 'Notebook — bateria', desc: 'Economia de energia sem perder fluidez: plano equilibrado, o Windows continua controlando apps de fundo, menos transparência e pré-carregamentos.',
    power: 'balanced',
    items: [...['n:bgapps', 'd:DisableTransparency', 'n:edgeboost', 'n:widgets', 'n:storagesense', 'n:visualfx', 'w:WPFToggleBatteryPercentage', 'n:restartapps'].map(uid => ({ uid, on: true })), { uid: 'n:powerthrottle', on: false }, { uid: 'n:perfepp', on: false }] },
  { id: 'privacidade', name: 'Privacidade total', desc: 'Todos os ajustes de privacidade, anúncios e IA marcados como seguros ou moderados (The Dark) e o P2P de atualizações desligado.',
    dyn: all => all.filter(i => i.card === 'dark' && i.danger <= 1 && i.kind === 'toggle').map(i => ({ uid: i.uid, on: true })).concat([{ uid: 'n:doP2P', on: true }]) },
  { id: 'foco', name: 'Trabalho e estudo — sem distrações', desc: 'Sem sugestões, widgets, Bing, dicas e propagandas do Microsoft 365; extensões de arquivo visíveis e "Finalizar tarefa" na barra.',
    items: ['n:suggest', 'n:widgets', 'n:bing', 'n:tailored', 'n:feedback', 'd:DisableLockscreenTips', 'd:DisableSettings365Ads', 'n:restartapps', 'd:ShowKnownFileExt', 'd:EnableEndTask', 'w:WPFToggleLongPaths'].map(uid => ({ uid, on: true })) },
  { id: 'w11debloat', name: 'Padrão do Win11Debloat', desc: 'A seleção recomendada pelo projeto Win11Debloat (Raphire). Para remover os apps, use a aba Bloatware da The Purge.',
    dyn: all => all.filter(i => i.src === 'debloat' && i.def && i.kind !== 'choice').map(i => ({ uid: i.uid, on: true })) },
  { id: 'wu-min', name: 'WinUtil — mínimo', desc: 'Preset "Minimal" do WinUtil (Chris Titus Tech), mapeado para o catálogo sem repetições.', wu: 'Minimal' },
  { id: 'wu-std', name: 'WinUtil — padrão', desc: 'Preset "Standard" do WinUtil. Limpeza de temporários vira um passo da Cyber Tortura.', wu: 'Standard' },
  { id: 'wu-adv', name: 'WinUtil — avançado', desc: 'Preset "Advanced" do WinUtil: inclui remover o OneDrive e a IA do Windows (perigoso).', wu: 'Advanced' },
  { id: 'padrao', name: 'Voltar tudo ao padrão do Windows', desc: 'Desfaz todos os ajustes reversíveis do catálogo que estão ligados e volta o plano de energia para Equilibrado.', power: 'balanced', revert: true },
];
const POWER_N = { '': 'não mexer', balanced: 'Equilibrado', high: 'Alto desempenho', ultimate: 'Desempenho máximo' };

async function resolveSetup(s, all) {
  let items = s.items || [];
  if (s.dyn) items = s.dyn(all);
  const tort = [...(s.tortura || [])];
  if (s.wu) {
    const pre = (await api('wu:presets').catch(() => ({})))[s.wu] || [];
    const HIDE = { WPFTweaksDiskCleanup: 'clean', WPFTweaksDeleteTempFiles: 'clean' };
    items = [];
    for (const id of pre) {
      if (id === 'WPFTweaksRestorePoint') continue;
      if (HIDE[id]) { if (!tort.includes('clean')) tort.push('clean'); continue; }
      items.push({ uid: 'w:' + id, on: true });
    }
  }
  if (s.revert) items = all.filter(i => i.kind === 'toggle' && i.canUndo).map(i => ({ uid: i.uid, on: false }));
  const map = new Map(all.map(i => [i.uid, i]));
  const out = [], seen = new Set();
  for (const x of items) {
    let it = map.get(x.uid);
    if (!it) { const alias = SETUP_ALIAS[x.uid]; if (alias) it = map.get(alias); }
    if (!it || seen.has(it.uid)) continue;
    seen.add(it.uid); out.push({ it, on: x.on });
  }
  return { steps: out, tortura: tort };
}
// opções fundidas: uid antigo → uid que ficou (espelho do HIDE do catálogo para os presets do WinUtil)
const SETUP_ALIAS = { 'w:WPFTweaksActivity': 'n:activity', 'w:WPFTweaksHiber': 'n:hibernate', 'w:WPFTweaksWidget': 'n:widgets', 'w:WPFTweaksLocation': 'd:DisableLocationServices', 'w:WPFTweaksDeliveryOptimization': 'n:doP2P', 'w:WPFTweaksEndTaskOnTaskbar': 'd:EnableEndTask', 'w:WPFTweaksDisableNotifications': 'd:DisableNotifications', 'w:WPFTweaksRightClickMenu': 'd:RevertContextMenu', 'w:WPFTweaksDisplay': 'n:visualfx', 'w:WPFTweaksStorage': 'n:storagesense', 'w:WPFTweaksDisableBGapps': 'n:bgapps', 'n:telemetry': 'w:WPFTweaksTelemetry', 'd:DisableTelemetry': 'w:WPFTweaksTelemetry', 'w:WPFTweaksRemoveHomeAndGallery': 'd:HideHome', 'w:WPFTweaksPreventDeviceMetadataFromNetwork': 'd:DisableDeviceAutoAppDownload' };

async function openSetups() {
  let all = []; try { all = await api('cat:all'); } catch (e) { return toast(e.message, true); }
  const user = STATE.cfg.setups || [];
  const card = (s, mine) => `<div class="act setup"><h4>${esc(s.name)} ${mine ? '<span class="chip">seu</span>' : ''}</h4><p>${esc(s.desc || '')}</p>
    <div class="tiny dim">${s.items ? s.items.length + ' ajustes' : ''}${s.power ? ' · energia: ' + POWER_N[s.power] : ''}${s.tortura && s.tortura.length ? ' · tortura: ' + s.tortura.length : ''}</div>
    <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn sm" data-ap="${esc(s.id)}">Aplicar</button><button class="btn sm ghost" data-vw="${esc(s.id)}">Ver</button>${mine ? `<button class="btn sm ghost" data-ed="${esc(s.id)}">Editar</button><button class="btn sm ghost" data-rm="${esc(s.id)}">Apagar</button>` : `<button class="btn sm ghost" data-cp="${esc(s.id)}">Copiar e editar</button>`}</div></div>`;
  const find = id => BUILTIN_SETUPS.find(s => s.id === id) || user.find(s => s.id === id);
  modal({ title: 'SETUPS', heading: 'Setups de otimização', wide: true, buttons: [{ label: 'Fechar', value: false, cls: 'ghost' }],
    body: `<p class="small" style="margin-bottom:12px">Um setup aplica de uma vez um conjunto de ajustes do catálogo (com o nível de perigo de cada um), o plano de energia e outras opções. Antes de aplicar você vê exatamente o que muda — e um ponto de restauração é criado.</p>
      <div style="display:flex;gap:8px;margin-bottom:12px"><button class="btn" id="su-new">Criar setup</button><button class="btn ghost" id="su-imp">Importar</button></div>
      ${user.length ? `<div class="group-title">Seus setups</div><div class="grid-actions">${user.map(s => card(s, true)).join('')}</div>` : ''}
      <div class="group-title">Prontos</div><div class="grid-actions">${BUILTIN_SETUPS.map(s => card(s, false)).join('')}</div>`,
    onMount: (mb, close) => {
      $$('[data-ap]', mb).forEach(b => b.onclick = () => { close(); applySetup(find(b.dataset.ap), all); });
      $$('[data-vw]', mb).forEach(b => b.onclick = () => { close(); previewSetup(find(b.dataset.vw), all); });
      $$('[data-ed]', mb).forEach(b => b.onclick = () => { close(); setupBuilder(find(b.dataset.ed), all); });
      $$('[data-cp]', mb).forEach(b => b.onclick = async () => { close(); const s = find(b.dataset.cp); const r = await resolveSetup(s, all); setupBuilder({ id: null, name: s.name + ' (meu)', desc: s.desc, power: s.power || '', items: r.steps.map(x => ({ uid: x.it.uid, on: x.on })), tortura: r.tortura }, all); });
      $$('[data-rm]', mb).forEach(b => b.onclick = async () => { if (!await confirmDlg('Apagar setup?', `<p>${esc(find(b.dataset.rm).name)}</p>`, 'Apagar')) return; await saveCfg({ setups: user.filter(s => s.id !== b.dataset.rm) }); close(); openSetups(); });
      $('#su-new', mb).onclick = () => { close(); setupBuilder(null, all); };
      $('#su-imp', mb).onclick = () => { close(); importSetup(); };
    } });
}

async function previewSetup(s, all) {
  const r = await resolveSetup(s, all);
  const st = r.steps.length ? await api('cat:state', r.steps.map(x => x.it.uid)).catch(() => ({})) : {};
  modal({ title: 'SETUP', heading: esc(s.name), wide: true, buttons: [{ label: 'Fechar', value: false, cls: 'ghost' }, { label: 'Exportar', value: 'exp', cls: 'ghost' }, { label: 'Aplicar', value: 'ap', cls: 'dark' }],
    body: `<p class="small">${esc(s.desc || '')}</p>${stepsTable(r, st)}` }).then(v => { if (v === 'ap') applySetup(s, all); if (v === 'exp') exportSetup(s, r); });
}
function stepsTable(r, st) {
  const cards = [...new Set(r.steps.map(x => x.it.card))];
  return cards.map(c => `<div class="group-title">${esc((CARDS.find(k => k.id === c) || {}).pt || c)}</div><div class="list">${r.steps.filter(x => x.it.card === c).map(x => { const cur = st[x.it.uid]; const same = x.it.kind === 'action' ? cur === true && x.on : !!cur === !!x.on; return `<div class="row ${same ? 'dim' : ''}" style="grid-template-columns:1fr 90px 120px" data-noi18n><span class="nm"><b>${esc(x.it.name)}</b></span><span>${dangerChip(x.it.danger)}</span><span class="r tiny">${same ? tr('já está assim') : x.on ? tr('→ aplicar') : tr('→ desfazer')}</span></div>`; }).join('')}</div>`).join('') +
    (r.tortura.length ? `<div class="group-title">Cyber Tortura</div><div class="small">${r.tortura.map(t => esc((TORTURES.find(x => x.id === t) || {}).n || t)).join(' · ')}</div>` : '');
}

async function applySetup(s, all) {
  const r = await resolveSetup(s, all);
  const st = r.steps.length ? await api('cat:state', r.steps.map(x => x.it.uid)).catch(() => ({})) : {};
  const todo = r.steps.filter(x => x.it.kind === 'action' ? (x.on && st[x.it.uid] !== true) || (!x.on && x.it.canUndo && st[x.it.uid] === true) : !!st[x.it.uid] !== !!x.on);
  const maxD = Math.max(0, ...todo.map(x => x.it.danger));
  const extras = [s.power ? `${tr('plano de energia')}: ${tr(POWER_N[s.power])}` : '', s.game ? tr('Modo Jogo automático ligado') : '', s.reaper ? tr('Ceifador automático ligado') : ''].filter(Boolean);
  if (!todo.length && !extras.length && !r.tortura.length) return toast('Esse setup já está aplicado.');
  if (!await modal({ title: 'APLICAR SETUP', heading: esc(s.name), wide: true, danger: maxD >= 2, buttons: [{ label: 'Cancelar', value: false, cls: 'ghost' }, { label: `Aplicar ${todo.length} mudança(s)`, value: true, cls: 'dark' }],
    body: `<p class="small">${todo.length} ${tr('ajuste(s) vão mudar')}${extras.length ? ' · ' + extras.map(esc).join(' · ') : ''}. ${maxD >= 2 ? `<b>${tr('Inclui itens')} ${dangerChip(maxD)}.</b>` : ''} ${tr('Um ponto de restauração é criado antes.')}</p>${stepsTable({ steps: todo, tortura: r.tortura }, st)}` })) return;
  let box = null; const rows = [...todo.map(x => ({ n: x.it.name, st: '…', x })), ...(s.power ? [{ n: tr('Plano de energia') + ': ' + tr(POWER_N[s.power]), st: '…', k: 'power' }] : []), ...(s.game ? [{ n: tr('Modo Jogo automático'), st: '…', k: 'game' }] : []), ...(s.reaper ? [{ n: tr('Ceifador automático'), st: '…', k: 'reaper' }] : [])];
  const paint = () => { if (box) box.innerHTML = rows.map(r => `<div class="row" style="grid-template-columns:1fr 140px" data-noi18n><span>${esc(r.n)}</span><span class="r mono small">${esc(tr(r.st))}</span></div>`).join(''); };
  modal({ title: 'SETUP EM ANDAMENTO', heading: esc(s.name), wide: true, buttons: [{ label: 'Ocultar', value: true, cls: 'ghost' }], body: '<div class="list" id="setup-box"></div>', onMount: mb => { box = $('#setup-box', mb); paint(); } });
  let ok = 0, fail = 0, reboot = false, explorer = false;
  for (const row of rows) {
    row.st = 'executando...'; paint();
    try {
      if (row.x) { const res = await api('cat:apply', row.x.it.uid, row.x.on, 'setup'); reboot = reboot || !!(res && res.reboot); explorer = explorer || !!(res && res.explorer); }
      else if (row.k === 'power') await api('power:set', s.power);
      else if (row.k === 'game') { await api('game:set', { enabled: true }); }
      else if (row.k === 'reaper') { STATE.cfg.reaper = await api('reap:cfg', { ...STATE.cfg.reaper, ...s.reaper, cats: { ...STATE.cfg.reaper.cats, ...(s.reaper.cats || {}) } }); }
      row.st = 'ok ✓'; ok++;
    } catch (e) { row.st = 'falhou'; fail++; tlog('warn', `${row.n}: ${e.message}`); }
    paint();
  }
  if (explorer) await api('debloat:explorer').catch(() => {});
  STATE.cfg = await api('cfg:get');
  if (r.tortura.length) { $$('#modal-root .mask').forEach(m => m.remove()); await runTortura(r.tortura, { label: s.name }); }
  tlog(fail ? 'warn' : 'ok', `setup "${s.name}": ${ok} aplicados, ${fail} falharam`);
  toast(`${s.name}: ${ok} ok${fail ? ', ' + fail + ' falharam' : ''}${reboot ? ' — reinicie o PC para completar' : ''}`, !!fail);
}

function setupBuilder(s, all) {
  const draft = s ? JSON.parse(JSON.stringify(s)) : { id: null, name: '', desc: '', power: '', items: [], tortura: [] };
  const chosen = new Map((draft.items || []).map(x => [x.uid, x.on]));
  const tort = new Set(draft.tortura || []);
  let q = '';
  const cards = [...new Set(all.map(i => i.card))];
  modal({ title: 'CRIAR SETUP', heading: draft.id ? 'Editar setup' : 'Novo setup', wide: true, buttons: [{ label: 'Cancelar', value: false, cls: 'ghost' }, { label: 'Salvar setup', value: true, cls: 'dark' }],
    body: `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px"><input class="field" id="sb-name" placeholder="nome do setup" value="${esc(draft.name)}"><select class="field" id="sb-power">${Object.entries(POWER_N).map(([k, v]) => `<option value="${k}" ${draft.power === k ? 'selected' : ''}>${tr('energia')}: ${tr(v)}</option>`).join('')}</select></div>
      <input class="field" id="sb-desc" style="width:100%;margin-bottom:10px" placeholder="descrição (opcional)" value="${esc(draft.desc || '')}">
      <div class="group-title">Cyber Tortura no final (opcional)</div><div class="chips">${TORTURES.map(t => `<label class="chip ck-chip"><input type="checkbox" data-tt="${t.id}" ${tort.has(t.id) ? 'checked' : ''}> ${esc(t.n)}</label>`).join('')}</div>
      <div class="group-title">Ajustes <span class="tiny dim" id="sb-count"></span></div><input class="field searchbox" id="sb-q" placeholder="buscar ajuste..." style="width:100%;margin-bottom:8px"><div id="sb-list" style="max-height:44vh;overflow:auto"></div>`,
    onMount: (mb, close) => {
      const draw = () => {
        const l = all.filter(i => i.kind !== 'choice' && (!q || (i.name + ' ' + i.desc).toLowerCase().includes(q)));
        $('#sb-list', mb).innerHTML = cards.map(c => { const g = l.filter(i => i.card === c); if (!g.length) return ''; return `<div class="group-title">${esc((CARDS.find(k => k.id === c) || {}).pt || c)}</div>${g.map(i => `<div class="row" style="grid-template-columns:18px 1fr 90px 110px" data-noi18n><input type="checkbox" class="ck" data-u="${i.uid}" ${chosen.has(i.uid) ? 'checked' : ''}><span class="nm"><b>${esc(i.name)}</b><br><span class="tiny dim">${esc(i.desc)}</span></span><span>${dangerChip(i.danger)}</span><select class="field" data-o="${i.uid}" ${chosen.has(i.uid) ? '' : 'disabled'}><option value="1" ${chosen.get(i.uid) !== false ? 'selected' : ''}>${tr('aplicar')}</option>${i.canUndo ? `<option value="0" ${chosen.get(i.uid) === false ? 'selected' : ''}>${tr('desfazer')}</option>` : ''}</select></div>`).join('')}`; }).join('');
        $$('[data-noi18n] .chip', mb).forEach(e => e.textContent = tr(e.textContent));
        $('#sb-count', mb).textContent = `(${chosen.size})`;
        $$('[data-u]', mb).forEach(k => k.onchange = () => { if (k.checked) chosen.set(k.dataset.u, true); else chosen.delete(k.dataset.u); const sel = $(`[data-o="${k.dataset.u}"]`, mb); sel.disabled = !k.checked; $('#sb-count', mb).textContent = `(${chosen.size})`; });
        $$('[data-o]', mb).forEach(sel => sel.onchange = () => chosen.set(sel.dataset.o, sel.value === '1'));
      };
      $('#sb-q', mb).oninput = e => { q = e.target.value.toLowerCase(); draw(); };
      $$('[data-tt]', mb).forEach(k => k.onchange = () => k.checked ? tort.add(k.dataset.tt) : tort.delete(k.dataset.tt));
      draw();
    } });
  // salva lendo os campos antes de o modal fechar
  const root = $('#modal-root .mask:last-child');
  const saveBtn = root && [...$$('.mf .btn', root)].pop();
  if (saveBtn) saveBtn.addEventListener('click', async () => {
    const name = $('#sb-name', root).value.trim() || tr('Meu setup');
    const out = { id: draft.id || 'u' + Date.now().toString(36), name, desc: $('#sb-desc', root).value.trim(), power: $('#sb-power', root).value, items: [...chosen].map(([uid, on]) => ({ uid, on })), tortura: [...tort] };
    if (!out.items.length && !out.tortura.length && !out.power) { toast('Setup vazio — nada foi salvo.', true); return; }
    const list = (STATE.cfg.setups || []).filter(x => x.id !== out.id); list.push(out);
    await saveCfg({ setups: list }); toast(`Setup "${name}" salvo.`); openSetups();
  }, true);
}

function exportSetup(s, r) {
  const data = JSON.stringify({ doj: 'setup', name: s.name, desc: s.desc || '', power: s.power || '', items: r.steps.map(x => ({ uid: x.it.uid, on: x.on })), tortura: r.tortura });
  navigator.clipboard.writeText(data).then(() => toast('Setup copiado — cole para alguém ou guarde num arquivo.'), () => modal({ title: 'EXPORTAR', heading: 'Copie o texto', body: `<textarea class="field" style="width:100%;height:200px">${esc(data)}</textarea>` }));
}
function importSetup() {
  modal({ title: 'IMPORTAR SETUP', heading: 'Cole o setup exportado', buttons: [{ label: 'Cancelar', value: false, cls: 'ghost' }, { label: 'Importar', value: true }], body: '<textarea class="field" id="imp-t" style="width:100%;height:200px" placeholder="{&quot;doj&quot;:&quot;setup&quot;, ...}"></textarea>',
    onMount: (mb) => { const b = [...$$('.btn', mb.parentElement)].pop(); b.addEventListener('click', async () => {
      try { const d = JSON.parse($('#imp-t', mb).value); if (d.doj !== 'setup' || !Array.isArray(d.items)) throw new Error('formato inválido');
        const out = { id: 'u' + Date.now().toString(36), name: String(d.name || 'Importado').slice(0, 80), desc: String(d.desc || '').slice(0, 300), power: POWER_N[d.power] !== undefined ? d.power : '', items: d.items.filter(x => /^[nwdg]:[\w.-]+$/.test(x.uid)).map(x => ({ uid: x.uid, on: x.on !== false })), tortura: (d.tortura || []).filter(t => TORTURES.some(x => x.id === t)) };
        await saveCfg({ setups: [...(STATE.cfg.setups || []), out] }); toast('Setup importado.'); setTimeout(openSetups, 100);
      } catch (e) { toast('Não foi possível importar: ' + e.message, true); } }, true); } });
}

// ---------- ATALHOS ----------
let scOpen = false;
async function openShortcuts(tab = 'keys') {
  if (scOpen) return; scOpen = true;
  let list = []; try { list = await api('sc:list'); } catch (e) { scOpen = false; return toast(e.message, true); }
  const secs = [...new Set(list.map(s => s.sec))];
  modal({ title: 'ATALHOS', heading: 'Atalhos', wide: true, buttons: [{ label: 'Fechar', value: false, cls: 'ghost' }],
    body: `<div class="tabs" style="margin-bottom:12px"><button data-sct="keys" class="${tab === 'keys' ? 'on' : ''}">Teclado</button><button data-sct="pc" class="${tab === 'pc' ? 'on' : ''}">Atalhos do computador</button></div>
      <div id="sc-keys" class="${tab === 'keys' ? '' : 'hidden'}"></div><div id="sc-pc" class="${tab === 'pc' ? '' : 'hidden'}"><p class="small" style="margin-bottom:10px">Abra direto daqui ou crie um atalho na Área de Trabalho. Os atalhos do Day of Judgement abrem o app já executando a ação.</p><input class="field searchbox" id="sc-q" placeholder="buscar..." style="width:100%;margin-bottom:8px"><div id="sc-list" style="max-height:58vh;overflow:auto"></div></div>`,
    onMount: (mb) => {
      const draw = (q = '') => {
        $('#sc-list', mb).innerHTML = secs.map(sec => { const l = list.filter(s => s.sec === sec && (!q || (s.n + ' ' + (s.d || '')).toLowerCase().includes(q))); if (!l.length) return ''; return `<div class="group-title">${esc(sec)}</div><div class="sc-grid">${l.map(s => `<div class="sc"><b>${esc(s.n)}</b>${s.danger ? ' ' + dangerChip(s.danger) : ''}${s.d ? `<span class="tiny dim">${esc(s.d)}</span>` : ''}<span class="sc-b"><button class="btn sm" data-run="${s.id}">${s.doj === 'godmode' ? 'Criar' : 'Abrir'}</button>${s.deskable && s.doj !== 'godmode' ? `<button class="btn sm ghost" data-desk="${s.id}" title="criar atalho na Área de Trabalho">▤ Área de trabalho</button>` : ''}</span></div>`).join('')}</div>`; }).join('');
        $$('[data-run]', mb).forEach(b => b.onclick = async () => {
          const s = list.find(x => x.id === b.dataset.run);
          if (s.danger >= 2 && !await confirmDlg(esc(s.n) + '?', `<p>${esc(s.d || '')}</p>`, 'Continuar')) return;
          try { if (s.doj) await doAction(s.doj); else { await api('sc:run', s.id); toast(s.n); } } catch (e) { toast(e.message, true); }
        });
        $$('[data-desk]', mb).forEach(b => b.onclick = async () => { try { await api('sc:desktop', b.dataset.desk); toast('Atalho criado na Área de Trabalho'); } catch (e) { toast(e.message, true); } });
      };
      $('#sc-q', mb).oninput = e => draw(e.target.value.toLowerCase());
      draw();
      hotkeysView($('#sc-keys', mb));
      $$('[data-sct]', mb).forEach(b => b.onclick = () => { $$('[data-sct]', mb).forEach(x => x.classList.toggle('on', x === b)); $('#sc-keys', mb).classList.toggle('hidden', b.dataset.sct !== 'keys'); $('#sc-pc', mb).classList.toggle('hidden', b.dataset.sct !== 'pc'); });
    } }).then(() => { scOpen = false; });
}

// ---------- AÇÕES RÁPIDAS (atalhos de mesa, bandeja, linha de comando) ----------
async function doAction(kind) {
  if (String(kind).startsWith('card:')) { if (!STATE.cfg.setupDone) return; if (!$('#module').classList.contains('hidden')) closeModule(); return openModule(kind.slice(5)); }
  if (kind === 'restore') { toast('Criando ponto de restauração...'); const r = await api('sys:restorePoint'); r === 'ok' ? (toast('Ponto de restauração criado ✓'), notify('Day of Judgement', tr('Ponto de restauração criado.'))) : toast(r, true); return; }
  if (kind === 'explorer') { await api('debloat:explorer'); return toast('Explorer reiniciado'); }
  if (kind === 'flushdns') { await api('action', 'flushdns', 'x'); return toast('Cache DNS limpo'); }
  if (kind === 'godmode') { await api('sc:desktop', 'godmode'); return toast('Pasta "Modo Deus" criada na Área de Trabalho'); }
  if (kind === 'backups') return api('sc:backups');
  if (kind === 'ram') {
    const a = await api('sys:mem'); await api('mem:clean', ['ws', 'modified', 'lowstandby']); const b = await api('sys:mem');
    const g = fmtBytes(Math.max(0, b.free - a.free)); tlog('ok', 'RAM purificada: ' + g); toast('RAM purificada: ' + g); notify('Day of Judgement', tr('RAM purificada') + ': ' + g); return;
  }
  if (kind === 'reap') {
    const p = await api('reap:plan'); if (!p.candidates.length) { toast('Nada para ceifar com as regras atuais.'); return notify('Day of Judgement', tr('Nada para ceifar com as regras atuais.')); }
    const r = await api('reap:run', p.candidates); STATE.cfg = await api('cfg:get');
    const msg = `${r.killed + r.closed} ${tr('processo(s) ceifados')} — ${fmtBytes(r.freed)}`; toast(msg); notify('Day of Judgement', msg);
    if (document.visibilityState === 'visible') autopsy('reap', { n: r.killed + r.closed, bytes: r.freed, survivors: r.failed, extra: p.candidates.map(c => c.name) });
    return;
  }
  if (kind === 'tortura' || kind === 'tortura-silent') {
    const ids = torturePreset('rotina');
    return runTortura(ids, { silent: kind === 'tortura-silent' || document.visibilityState !== 'visible', label: 'Rotina' });
  }
}
const notify = (t, b) => api('notify', t, b).catch(() => {});
on('do', d => { doAction(d).catch(e => toast(e.message, true)); });
on('reaped', r => { tlog('ok', `${tr('ceifador')}: ${r.names.join(', ')}`); if (STATE.cfg.reaper.notify && document.visibilityState !== 'visible') notify('Day of Judgement', `${r.killed + r.closed} ${tr('processo(s) ceifados')} — ${fmtBytes(r.freed)}`); });

// ---------- ATUALIZAÇÕES ----------
let UPD = null;
async function checkUpdate(silent) {
  try {
    const r = await api('upd:check');
    UPD = r.available ? r : null;
    const el = $('#upd-badge');
    if (el) { el.classList.toggle('hidden', !UPD); if (UPD) el.innerHTML = `<span>▲ v${esc(UPD.version)} ${tr('disponível')}</span><button class="btn sm">${tr('Atualizar')}</button>`; if (UPD) $('button', el).onclick = updateModal; }
    if (!silent) { if (r.available) updateModal(); else toast(r.needsShell ? 'Há uma versão nova que exige baixar o instalador completo.' : r.reason ? r.reason : 'Você está na versão mais nova (v' + r.running + ').'); }
    return r;
  } catch (e) { if (!silent) toast(e.message, true); return null; }
}
async function updateModal() {
  if (!UPD) return;
  let bar = null, txt = null;
  const off = on('upd-progress', p => { if (bar) bar.style.width = (p.tot ? p.got / p.tot * 100 : 50) + '%'; if (txt) txt.textContent = `${fmtBytes(p.got)} / ${fmtBytes(p.tot)}`; });
  const go = await modal({ title: 'ATUALIZAÇÃO', heading: `Day of Judgement v${esc(UPD.version)}`, wide: true, buttons: [{ label: 'Depois', value: false, cls: 'ghost' }, { label: 'Baixar e reiniciar', value: true, cls: 'dark' }],
    body: `<p class="small">${tr('Você está na')} v${esc(UPD.running)}. ${tr('Só o pacote do app é baixado')} (${fmtBytes(UPD.size)}) — ${tr('sem reinstalar. Assinatura verificada.')}</p><div class="term-box" style="min-height:0;max-height:260px;overflow:auto;white-space:pre-wrap" data-noi18n>${esc(UPD.notes || '—')}</div>` });
  if (!go) { off(); return; }
  modal({ title: 'ATUALIZAÇÃO', heading: 'Baixando...', buttons: [], body: '<div class="meter" style="height:14px"><i id="upd-bar" style="width:0"></i></div><div class="mono small" id="upd-txt" style="margin-top:8px"></div>', onMount: mb => { bar = $('#upd-bar', mb); txt = $('#upd-txt', mb); } });
  try { await api('upd:download', UPD); off(); toast('Atualização instalada — reiniciando...'); setTimeout(() => api('upd:restart'), 900); }
  catch (e) { off(); $$('#modal-root .mask').forEach(m => m.remove()); toast(e.message, true); }
}
