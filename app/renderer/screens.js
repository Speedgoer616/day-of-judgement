// ================= telas: splash, configuração, tribunal =================
function show(id) { $$('.screen').forEach(s => s.classList.toggle('active', s.id === id)); }
function setStatus(t) { $('#tb-status').textContent = '// ' + t; }

// ---------- SPLASH ----------
function renderSplash() {
  const el = $('#splash');
  el.innerHTML = `
    <div class="sp-clouds"></div><div class="sp-tower"></div>
    <div class="sp-hud mono">SEC_EP // RCN.002<br>JUDGEMENT.SYS <b>ARMED</b><br>&lt;&gt; ▮▮◀▶ G-47</div>
    <div class="sp-jp mono">審判の日 ・ 最後の審判</div>
    <div class="sp-cross" style="left:40%;top:9%"></div><div class="sp-cross" style="left:58%;top:84%"></div><div class="sp-cross" style="left:3%;top:72%"></div>
    ${lainImg('sp-lain', LAIN[0])}
    <div class="sp-code mono">#define blank 0<br>#define judge 1<br>int verdict(Pos p);<br>// connection refused</div>
    <h1 class="sp-title"><span class="glitch" data-text="Foda-se">Foda-se</span><span><i>seu</i></span><span class="glitch" data-text="computador">computador</span></h1>
    <img class="sp-sonic" src="../assets/img/sonic.png" alt="">
    <div class="sp-boot mono" id="sp-boot"></div>
    <div class="sp-press mono">[ CLIQUE OU PRESSIONE QUALQUER TECLA PARA SER JULGADO ]</div>
    <div class="sp-bar"></div>`;
  typeLines($('#sp-boot'), [
    '> montando /dev/julgamento ............ ok',
    `> privilégios: ${STATE.admin ? '<b style="background:#fff;color:#0000f2;padding:0 4px">ADMINISTRADOR</b>' : '<b style="background:#000;padding:0 4px">USUÁRIO COMUM</b>'}`,
    '> carregando 16 cartas do tarô .......... ok',
    '> arquivos do usuário: PROTEGIDOS',
    '> aguardando o réu_',
  ], 8);
  let done = false;
  const go = () => { if (done) return; done = true; document.removeEventListener('keydown', go); STATE.cfg.setupDone ? enterCourt() : renderSetup(0); };
  setTimeout(() => { el.onclick = go; document.addEventListener('keydown', go); }, 600);
  show('splash'); setStatus('aguardando o réu');
}

// ---------- SETUP ----------
const STEPS = ['Protocolo', 'Segurança', 'Exclusões', 'Estética', 'Memória', 'Automação'];
let draft = null;
function renderSetup(step) {
  if (!draft) draft = JSON.parse(JSON.stringify(STATE.cfg));
  const el = $('#setup');
  el.innerHTML = `
    <div class="su-wrap">
      <aside class="su-side">
        <div class="mono tiny ink">CONFIGURAÇÃO DO TRIBUNAL</div>
        <h1>Antes do<br><i>julgamento</i></h1>
        <ul class="su-steps">${STEPS.map((s, i) => `<li class="${i === step ? 'on' : i < step ? 'done' : ''}"><b>0${i + 1}</b>${s.toUpperCase()}</li>`).join('')}</ul>
        ${lainImg('', LAIN[3])}
        <div class="mono tiny dim" style="margin-top:8px">ela está observando a configuração.</div>
      </aside>
      <div class="su-main" id="su-main"></div>
    </div>
    <div class="su-foot">
      <button class="btn ghost" id="su-back" ${step === 0 ? 'disabled' : ''}>Voltar</button>
      <span class="mono tiny dim">ETAPA 0${step + 1} / 0${STEPS.length}</span>
      <button class="btn ${step === STEPS.length - 1 ? 'big' : ''}" id="su-next">${step === STEPS.length - 1 ? 'Iniciar julgamento' : 'Próximo'}</button>
    </div>`;
  const main = $('#su-main');
  SETUP_STEPS[step](main);
  $('#su-back').onclick = () => renderSetup(step - 1);
  $('#su-next').onclick = async () => {
    if (step < STEPS.length - 1) return renderSetup(step + 1);
    draft.setupDone = true;
    const live = await api('cfg:get'); draft.boot = live.boot; draft.reaper = live.reaper; draft.game = live.game; draft.stats = live.stats;
    await saveCfg(draft); draft = null; applyFx(); enterCourt();
  };
  show('setup'); setStatus('configuração ' + (step + 1) + '/' + STEPS.length);
}

const tgl = (on, id) => `<div class="toggle ${on ? 'on' : ''}" data-t="${id}"></div>`;
function bindToggles(root, get, set) { $$('.toggle[data-t]', root).forEach(t => t.onclick = () => { const v = !get(t.dataset.t); set(t.dataset.t, v); t.classList.toggle('on', v); }); }

const SETUP_STEPS = [
  // 01 protocolo
  async (m) => {
    m.innerHTML = `<div class="langs" data-noi18n>${LANGS.map(([k, n]) => `<button class="btn sm ${STATE.cfg.lang === k ? '' : 'ghost'}" data-lang="${k}">${n}</button>`).join('')}</div>
      <div class="mono tiny ink">01 // PROTOCOLO</div><h2 class="glitch" data-text="Identificando o réu">Identificando o réu</h2>
      <p class="lead">O Day of Judgement mexe no sistema de verdade, então primeiro ele confere com quem está falando. Nada é alterado nesta etapa.</p>
      <div class="term-box" id="su-term"></div>`;
    $$('[data-lang]', m).forEach(b => b.onclick = async () => { draft.lang = b.dataset.lang; await saveCfg({ lang: b.dataset.lang }); setLang(b.dataset.lang); renderSetup(0); });
    const t = $('#su-term');
    const lines = [`> privilégios .......... ${STATE.admin ? '<span class="hl">ADMINISTRADOR</span>' : '<span class="err">SEM ADMIN — várias cartas não vão funcionar</span>'}`];
    try {
      if (!STATE.info) STATE.info = await api('sys:info');
      const i = STATE.info;
      lines.push(`> host ................ ${esc(i.host)} // ${esc(i.user)}`, `> sistema ............. ${esc(i.os)} (build ${esc(i.build)})`, `> cpu ................. ${esc(i.cpu)} — ${i.cores}C/${i.threads}T`,
        `> memória ............. ${fmtBytes(i.ram)}`, `> gpu ................. ${esc((i.gpu || []).join(' / '))}`,
        ...(i.disks || []).map(d => `> disco ${d.id} ........... ${fmtBytes(d.free)} livres de ${fmtBytes(d.size)}`),
        ...(i.phys || []).map(d => `> físico .............. ${esc(d.name)} [${esc(d.type)}/${esc(d.bus)}]`));
    } catch (e) { lines.push(`<span class="err">> não foi possível ler o sistema: ${esc(e.message)}</span>`); }
    lines.push('<span class="ok">> pronto para configurar_</span>');
    await typeLines(t, lines, 4);
    if (!STATE.admin) { const b = h('<button class="btn dark" style="margin-top:14px">Reabrir como administrador</button>'); b.onclick = () => api('relaunchAdmin'); m.append(b); }
  },
  // 02 segurança
  (m) => {
    m.innerHTML = `<div class="mono tiny ink">02 // SEGURANÇA</div><h2>Rede de proteção</h2>
      <p class="lead">Tudo que o app altera no sistema pode ser desfeito, mas um ponto de restauração é a garantia final. Arquivos pessoais nunca são apagados direto: eles vão para a Lixeira.</p>
      <div class="opt"><div class="grow"><h4>Criar ponto de restauração automaticamente</h4><p>Antes da primeira alteração de sistema em cada sessão (serviços, registro, energia, rede).</p></div>${tgl(draft.restoreBeforeChanges, 'rp')}</div>
      <div class="opt"><div class="grow"><h4>Criar um ponto de restauração agora</h4><p>Leva de 30 segundos a alguns minutos. O Windows precisa estar com a Proteção do Sistema disponível.</p><div class="mono small ink" id="rp-out" style="margin-top:6px"></div></div><button class="btn ghost" id="rp-now">Criar agora</button></div>
      <div class="opt"><div class="grow"><h4>Ignorar temporários recentes</h4><p>Arquivos temporários modificados nas últimas <b id="age-v">${draft.minAgeHours}</b> horas não são apagados (podem pertencer a instaladores rodando agora).</p>
        <input type="range" min="0" max="72" step="1" value="${draft.minAgeHours}" id="age" style="width:100%;margin-top:10px"></div></div>
      <div class="opt"><div class="grow"><h4>Áreas sempre protegidas</h4><p>C:\\Windows, Arquivos de Programas, pagefile/hiberfil, pastas pessoais do Windows (Documentos, Área de Trabalho...), o próprio app e sua lista de exclusões. Arquivos em uso pelo sistema são simplesmente pulados.</p></div><span class="chip blocked">trancado</span></div>`;
    bindToggles(m, () => draft.restoreBeforeChanges, (_k, v) => draft.restoreBeforeChanges = v);
    $('#age', m).oninput = e => { draft.minAgeHours = +e.target.value; $('#age-v').textContent = e.target.value; };
    $('#rp-now', m).onclick = async (e) => {
      e.target.disabled = true; $('#rp-out').textContent = '> criando ponto de restauração... aguarde';
      try { const r = await api('sys:restorePoint'); $('#rp-out').textContent = r === 'ok' ? '> ponto de restauração criado ✓' : '> ' + r; } catch (er) { $('#rp-out').textContent = '> erro: ' + er.message; }
      e.target.disabled = false;
    };
  },
  // 03 exclusões
  (m) => {
    const draw = () => {
      m.innerHTML = `<div class="mono tiny ink">03 // EXCLUSÕES</div><h2>Intocáveis</h2>
        <p class="lead">Pastas que o Day of Judgement nunca vai apagar, mover ou listar como lixo — projetos, saves de jogos, backups. Você pode mudar isso depois em [cfg].</p>
        <div class="excl-list">${draft.exclusions.length ? draft.exclusions.map((x, i) => `<div><span>${esc(x)}</span><button class="btn sm ghost" data-rm="${i}">Remover</button></div>`).join('') : '<div class="dim">nenhuma pasta excluída ainda</div>'}</div>
        <button class="btn" id="ex-add" style="margin-top:12px">Adicionar pasta</button>`;
      $$('[data-rm]', m).forEach(b => b.onclick = () => { draft.exclusions.splice(+b.dataset.rm, 1); draw(); });
      $('#ex-add', m).onclick = async () => { const p = await api('pickFolder'); if (p && !draft.exclusions.includes(p)) { draft.exclusions.push(p); draw(); } };
    };
    draw();
  },
  // 04 estética
  (m) => {
    m.innerHTML = `<div class="mono tiny ink">04 // ESTÉTICA</div><h2>A cara do tribunal</h2>
      <p class="lead">Escolha o tom. Dá pra trocar quando quiser.</p>
      <div class="theme-pick" style="margin-bottom:22px">
        <button data-th="paper" style="background:#f4f4ef;color:#0000f2;border-color:#0000f2">PAPEL<br><span class="serif" style="font-size:40px;font-weight:400;letter-spacing:0">Judgement</span></button>
        <button data-th="void" style="background:#000060;color:#fff;border-color:#6b6bff">VAZIO<br><span class="serif" style="font-size:40px;font-weight:400;letter-spacing:0">Judgement</span></button>
        <button data-th="red" style="background:#0b0002 url('../assets/red/cells.jpg') center/cover;color:#fff;border-color:#ff3344;text-shadow:0 0 8px #f00">SANGUE<br><span class="serif" style="font-size:40px;font-weight:400;letter-spacing:0">Judgement</span></button>
      </div>
      <div class="opt"><div class="grow"><h4>Linhas de varredura (CRT)</h4><p>Textura de monitor antigo por cima de tudo.</p></div>${tgl(draft.fx.scanlines, 'scanlines')}</div>
      <div class="opt"><div class="grow"><h4>Glitch</h4><p>Títulos falham de vez em quando.</p></div>${tgl(draft.fx.glitch, 'glitch')}</div>
      <div class="opt"><div class="grow"><h4>Lain</h4><p>Ela aparece pelos cantos do aplicativo.</p></div>${tgl(draft.fx.lain, 'lain')}</div>
      <div class="opt"><div class="grow"><h4>Laudos sangrentos</h4><p>Cada julgamento termina com um laudo de autópsia visceral contando o massacre. Desligado: resumo simples.</p></div>${tgl(draft.fx.gore !== false, 'gore')}</div>`;
    const sel = () => $$('[data-th]', m).forEach(b => b.classList.toggle('sel', b.dataset.th === draft.fx.theme));
    $$('[data-th]', m).forEach(b => b.onclick = () => { draft.fx.theme = b.dataset.th; sel(); STATE.cfg.fx = draft.fx; applyFx(); });
    sel();
    bindToggles(m, k => draft.fx[k], (k, v) => { draft.fx[k] = v; STATE.cfg.fx = draft.fx; applyFx(); });
  },
  // 05 memória
  (m) => {
    m.innerHTML = `<div class="mono tiny ink">05 // MEMÓRIA</div><h2>Espiral automática</h2>
      <p class="lead">Enquanto o app estiver aberto, ele pode purificar a RAM sozinho quando o uso passar de um limite (usa só os modos seguros: working sets + standby de baixa prioridade).</p>
      <div class="opt"><div class="grow"><h4>Limpeza automática de RAM</h4><p>Verifica a cada <b id="iv">${draft.autoRam.interval}</b> min e limpa acima de <b id="th">${draft.autoRam.threshold}</b>% de uso.</p>
        <div style="display:grid;grid-template-columns:90px 1fr;gap:8px;margin-top:12px;align-items:center" class="small">
          <span>limite %</span><input type="range" min="50" max="95" value="${draft.autoRam.threshold}" id="r-th">
          <span>intervalo</span><input type="range" min="1" max="30" value="${draft.autoRam.interval}" id="r-iv"></div></div>${tgl(draft.autoRam.enabled, 'ar')}</div>
`;
    bindToggles(m, () => draft.autoRam.enabled, (_k, v) => draft.autoRam.enabled = v);
    $('#r-th', m).oninput = e => { draft.autoRam.threshold = +e.target.value; $('#th').textContent = e.target.value; };
    $('#r-iv', m).oninput = e => { draft.autoRam.interval = +e.target.value; $('#iv').textContent = e.target.value; };
  },
  // 06 automação, desempenho e atualizações
  async (m) => {
    const b = STATE.cfg.boot, t = b.tortura, pf = draft.perf || (draft.perf = { lite: 'auto', gpu: true }), up = draft.update || (draft.update = { repo: '', auto: true });
    const presets = [['rotina', 'Rotina diária'], ['semanal', 'Semanal'], ['pesada', 'Pesada (demorada)'], ...(STATE.cfg.torturePresets || []).map(p => [p.id, p.name])];
    let info = {}; try { info = await api('upd:info'); } catch {}
    m.innerHTML = `<div class="mono tiny ink">06 // AUTOMAÇÃO</div><h2>O tribunal trabalha sozinho</h2>
      <p class="lead">Ligar com o Windows, torturar o lixo sozinho, ceifar processos inúteis, rodar leve em qualquer PC e se atualizar sem baixar outro instalador.</p>
      <div class="opt"><div class="grow"><h4>Iniciar com o Windows (na bandeja)</h4><p>Tarefa agendada com privilégio de administrador, 30 segundos depois do login. Fechar a janela deixa o app na bandeja.</p></div>${tgl(b.start, 'bstart')}</div>
      <div class="opt"><div class="grow"><h4>Cyber Tortura automática ao iniciar</h4><p>Roda o preset escolhido sozinho, em silêncio, alguns minutos depois de ligar (para não pesar o boot) e avisa com uma notificação.</p>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px">
          <select class="field" id="bt-pre">${presets.map(([k, n]) => `<option value="${esc(k)}" ${t.preset === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
          <select class="field" id="bt-delay">${[1, 2, 5, 10].map(x => `<option value="${x}" ${t.delay === x ? 'selected' : ''}>${x} min ${tr('depois de ligar')}</option>`).join('')}</select>
          <select class="field" id="bt-freq">${[['boot', 'a cada inicialização'], ['day', 'no máximo 1x por dia'], ['week', 'no máximo 1x por semana']].map(([k, n]) => `<option value="${k}" ${t.freq === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>${tgl(t.on, 'bt')}</div>
      <div class="opt"><div class="grow"><h4>Ceifador automático de processos</h4><p>Finaliza apps inúteis em segundo plano no intervalo definido. As regras ficam na carta The End → Ceifador.</p></div>${tgl(STATE.cfg.reaper.auto, 'rp')}</div>
      <div class="group-title" style="margin-top:22px">Desempenho do próprio app</div>
      <div class="opt"><div class="grow"><h4>Modo leve</h4><p>Desliga animações, desfoques, glitch e texturas pesadas e lê o sistema com menos frequência. "Automático" liga sozinho em PCs com até 4 GB de RAM ou 2 núcleos lógicos. Agora: <b>${STATE.lite ? 'leve' : 'completo'}</b>.</p></div>
        <select class="field" id="pf-lite">${[['auto', 'automático'], ['on', 'sempre leve'], ['off', 'sempre completo']].map(([k, n]) => `<option value="${k}" ${pf.lite === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="opt"><div class="grow"><h4>Aceleração de GPU na interface</h4><p>Desligue se a janela piscar, ficar preta ou travar (drivers de vídeo antigos, Intel HD antigas). Vale depois de reabrir o app.</p></div>${tgl(pf.gpu !== false, 'gpu')}</div>
      <div class="group-title" style="margin-top:22px">Atalhos de teclado</div>
        <div class="row" style="grid-template-columns:1fr auto"><span class="small">Abrir cartas, Cyber Tortura, purificar RAM e mais pelo teclado — dentro do app (Ctrl+1…) ou em qualquer lugar do Windows (Ctrl+Alt+…).</span><button class="btn ghost" id="hk-open">Configurar atalhos</button></div>
      <div class="group-title" style="margin-top:22px">Atualizações rápidas</div>
      <div class="opt"><div class="grow"><h4>Atualizar pelo GitHub, sem novo instalador</h4><p>O app baixa só o pacote novo (~15 MB) das Releases do repositório, confere a assinatura digital e reinicia. Versão atual: <b>v${esc(info.running || STATE.env.version)}</b>${info.updated ? ` (${tr('atualizada sobre o executável')} v${esc(info.shell)})` : ''}.</p>
        <div style="display:grid;grid-template-columns:1fr auto auto;gap:8px;margin-top:10px"><input class="field" id="up-repo" value="${esc(up.repo || '')}" placeholder="dono/repositório"><button class="btn ghost" id="up-check">Verificar agora</button>${info.updated ? '<button class="btn ghost" id="up-back">Voltar à versão do instalador</button>' : ''}</div>
        <div class="mono small ink" id="up-out" style="margin-top:6px"></div></div>${tgl(up.auto !== false, 'upauto')}</div>
      <div class="term-box" style="min-height:0">> configuração concluída.\n> ao iniciar, as 16 cartas serão distribuídas.\n> <span class="hl">escolha uma carta para julgar o seu computador.</span></div>`;
    const setB = async (patch) => { const r = await api('boot:set', patch); STATE.cfg.boot = r.boot; draft.boot = r.boot; if (r.ok === false) toast(r.out || 'não foi possível criar a tarefa agendada', true); return r; };
    bindToggles(m, k => ({ bstart: STATE.cfg.boot.start, bt: STATE.cfg.boot.tortura.on, rp: STATE.cfg.reaper.auto, gpu: pf.gpu !== false, upauto: up.auto !== false })[k], async (k, v) => {
      if (k === 'bstart') { const r = await setB({ start: v }); if (!r.ok) renderSetup(5); }
      if (k === 'bt') { await setB({ tortura: { on: v } }); if (v && !STATE.cfg.boot.start) { await setB({ start: true }); toast('Início com o Windows ligado junto.'); renderSetup(5); } }
      if (k === 'rp') { STATE.cfg.reaper = await api('reap:cfg', { auto: v }); draft.reaper = STATE.cfg.reaper; }
      if (k === 'gpu') { pf.gpu = v; await saveCfg({ perf: pf }); toast('Vale ao reabrir o app.'); }
      if (k === 'upauto') { up.auto = v; await saveCfg({ update: up }); }
    });
    $('#bt-pre', m).onchange = e => setB({ tortura: { preset: e.target.value } });
    $('#bt-delay', m).onchange = e => setB({ tortura: { delay: +e.target.value } });
    $('#bt-freq', m).onchange = e => setB({ tortura: { freq: e.target.value } });
    $('#pf-lite', m).onchange = async e => { pf.lite = e.target.value; await saveCfg({ perf: pf }); applyFx(); };
    $('#up-repo', m).onchange = async e => { up.repo = e.target.value.trim(); await saveCfg({ update: up }); };
    if ($('#hk-open', m)) $('#hk-open', m).onclick = () => openShortcuts('keys');
    $('#up-check', m).onclick = async () => { $('#up-out').textContent = '> consultando GitHub...'; const r = await checkUpdate(true); $('#up-out').textContent = !r ? '> não foi possível consultar (repositório existe e tem releases?)' : r.available ? `> v${r.version} disponível!` : r.reason ? '> ' + r.reason : `> você está na mais nova (v${r.running}).`; if (r && r.available) updateModal(); };
    if ($('#up-back', m)) $('#up-back', m).onclick = async () => { await api('upd:rollback'); toast('Na próxima abertura o app volta para a versão do instalador.'); };
  },
];

// ---------- TRIBUNAL ----------
function enterCourt() {
  const el = $('#court');
  const freed = STATE.cfg.stats?.freed || 0;
  el.innerHTML = `
    <div class="ct-main">
      ${!STATE.admin ? `<div class="banner"><span>! SEM PRIVILÉGIOS DE ADMINISTRADOR — limpeza de sistema, serviços, RAM e reparos vão falhar.</span><button class="btn sm" id="ct-admin">Reabrir como admin</button></div>` : ''}
      <div class="ct-head">
        <span class="blk" style="right:210px;top:0;width:70px;height:40px"></span>
        <span class="blk" style="right:230px;top:104px;width:110px;height:38px"></span>
        <span class="blk" style="right:196px;top:150px;width:34px;height:60px"></span>
        <div class="hud" style="left:30px;top:16px">DAY OF JUDGEMENT // 審判の日<br><b>v${esc(STATE.env.version)}</b> ${STATE.admin ? 'ADMIN::TRUE' : 'ADMIN::FALSE'}</div>
        <div class="hud" style="left:460px;top:16px">${esc(STATE.info?.host || '—')} // ${esc(STATE.info?.os || '')}<br>FREED_TOTAL: <b>${fmtBytes(freed)}</b></div>
        <h1 class="glitch" data-text="Judgement">Judge<i>ment</i></h1>
        ${lainImg('', LAIN[1])}
        <div class="lain-cap lain mono">FIG.01 — OBSERVADORA</div>
      </div>
      <div class="redwarn"><span>⚠ ESTE PROGRAMA CONTÉM VIOLÊNCIA GRÁFICA CONTRA ARQUIVOS ⚠ &nbsp;&nbsp; NENHUM ARQUIVO SAI VIVO DAQUI &nbsp;&nbsp; ⚠ DISCRIÇÃO DO USUÁRIO É RECOMENDADA ⚠ &nbsp;&nbsp; OS SOBREVIVENTES SERÃO OS PRÓXIMOS</span></div>
      <div class="ct-bar" style="margin-top:12px"><div><h3>// Escolha sua carta</h3><p>Cada carta executa um julgamento diferente sobre o seu computador. Nada é apagado sem você ver antes.</p></div>
        <span class="mono tiny dim">16 CARTAS // ARTE DAS CARTAS: @lucilleinks · WIN11DEBLOAT + WINUTIL (MIT)</span></div>
      <div class="deck">${CARDS.map((c, i) => `
        <div class="card" data-card="${c.id}" style="animation-delay:${i * 40}ms">
          <span class="num">${String(i + 1).padStart(2, '0')}${c.isNew ? ' · NOVO' : ''}</span>
          <div class="face"><img src="../assets/cards/${c.id}.png" alt="${esc(c.title)}" draggable="false"></div>
          <div class="lbl"><b>${esc(c.pt)}</b><span>${esc(c.fn)}</span></div>
        </div>`).join('')}</div>
    </div>
    <aside class="ct-side">
      <div class="upd hidden" id="upd-badge"></div>
      <div class="side-block vit" id="vitals" title="clique para o status completo">
        <h5><span>SINAIS VITAIS <span class="dim">▸ status</span></span><span class="dim" id="up">—</span></h5>
        <div class="vital"><span>CPU</span><div class="meter"><i id="m-cpu" style="width:0"></i></div><span class="v" id="v-cpu">—</span></div>
        <div class="vital"><span>RAM</span><div class="meter"><i id="m-ram" style="width:0"></i></div><span class="v" id="v-ram">—</span></div>
        <div id="v-disks"></div>
        <div class="admin-flag ${STATE.admin ? 'yes' : 'no'}"><span>${STATE.admin ? '■ MODO ADMINISTRADOR ATIVO' : '□ SEM ADMIN'}</span><span>${STATE.cfg.autoRam.enabled ? 'AUTO-RAM ' + STATE.cfg.autoRam.threshold + '%' : ''}</span></div>
      </div>
      <div class="quick"><div class="bgi"></div><h4>Cyber<br><i>Tortura</i></h4><p>Limpeza e otimização rotineira em uma sessão só: escolha os instrumentos ou use os presets Rotina, Semanal ou Pesada.</p><button class="btn" id="quick">Torturar</button>
        <div class="arsenal"><button class="btn sm ghost" id="ar-setups">Setups</button><button class="btn sm ghost" id="ar-sc">Atalhos</button><button class="btn sm ghost" id="ar-st">Status</button></div></div>
      <div class="terminal"><div class="th"><span>REGISTRO DO JULGAMENTO</span><span>tty0</span></div><div class="tlog" id="tlog"></div></div>
    </aside>`;
  const box = $('#tlog'); LOG.forEach(e => appendLog(box, e));
  if (!LOG.length) tlog('info', 'tribunal aberto. aguardando escolha de carta.');
  $$('.card', el).forEach(c => {
    c.onclick = () => openModule(c.dataset.card);
    const f = $('.face', c);
    if (!STATE.lite) c.onmousemove = e => { const r = f.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; f.style.transform = `rotateY(${x * 18}deg) rotateX(${-y * 18}deg) translateY(-6px)`; };
    c.onmouseleave = () => f.style.transform = '';
  });
  if (typeof hkDecorate === 'function') hkDecorate();
  $('#quick').onclick = quickJudgement;
  $('#ar-setups').onclick = openSetups; $('#ar-sc').onclick = openShortcuts;
  $('#ar-st').onclick = $('#vitals').onclick = () => openModule('eye');
  if (UPD) checkUpdate(true);
  if ($('#ct-admin')) $('#ct-admin').onclick = () => api('relaunchAdmin');
  show('court'); setStatus('tribunal em sessão');
  startVitals();
}

let vitalsTimer = null, lastCpu = null;
async function startVitals() {
  clearInterval(vitalsTimer);
  const tick = async () => {
    if (document.hidden) return; // janela na bandeja: não gasta CPU desenhando medidores
    try {
      const c = await api('sys:cpu');
      if (lastCpu) { const used = 1 - (c.idle - lastCpu.idle) / (c.total - lastCpu.total); const p = Math.max(0, Math.min(100, used * 100)); if ($('#m-cpu')) { $('#m-cpu').style.width = p + '%'; $('#v-cpu').textContent = p.toFixed(0) + '%'; } }
      lastCpu = c;
      const m = await api('sys:mem');
      const p = (1 - m.free / m.total) * 100;
      if ($('#m-ram')) { $('#m-ram').style.width = p + '%'; $('#v-ram').textContent = p.toFixed(0) + '%'; $('#up').textContent = 'UP ' + Math.floor(m.uptime / 3600) + 'h' + String(Math.floor(m.uptime % 3600 / 60)).padStart(2, '0'); }
    } catch {}
  };
  tick(); vitalsTimer = setInterval(tick, STATE.lite ? 4000 : 2000);
  try {
    const d = await api('sys:disks');
    if ($('#v-disks')) $('#v-disks').innerHTML = d.map(x => { const p = (1 - x.free / x.size) * 100; return `<div class="vital"><span>${esc(x.id)}</span><div class="meter"><i style="width:${p}%"></i></div><span class="v">${fmtBytes(x.free)}</span></div>`; }).join('');
  } catch {}
}

// ---------- módulo ----------
let modCleanup = null;
function openModule(id) {
  const c = CARDS.find(x => x.id === id);
  const idx = CARDS.indexOf(c);
  const m = $('#module');
  m.innerHTML = `
    <aside class="md-side">
      <div class="mono tiny">CARTA ${String(idx + 1).padStart(2, '0')} / ${CARDS.length}</div>
      <img class="card-big" src="../assets/cards/${c.id}.png" alt="">
      <h2>${esc(c.title)}</h2>
      <span class="fn">${esc(c.fn)}</span>
      <p>${esc(c.desc)}</p>
      ${c.ally ? `<div class="ally"><span class="tiny">ALIADO OPEN SOURCE</span><b>${esc(c.ally.name)}</b>${esc(c.ally.desc)}<br><button class="btn sm" id="md-ally">Instalar</button></div>` : lainImg('', pick(LAIN))}
      <button class="btn back" id="md-back">Voltar ao tribunal <span class="kbd">ESC</span></button>
    </aside>
    <section class="md-main">
      <div class="md-top"><h3>// ${esc(c.pt)} — ${esc(c.fn)}</h3><div class="tools" id="md-tools"></div></div>
      <div class="md-body" id="md-body"></div>
      <div class="md-foot hidden" id="md-foot"></div>
    </section>`;
  m.classList.remove('hidden');
  const ctx = { id, tools: $('#md-tools'), body: $('#md-body'), foot: $('#md-foot'), card: c };
  ctx.setFoot = (html) => { ctx.foot.classList.toggle('hidden', !html); if (typeof html === 'string') ctx.foot.innerHTML = html; return ctx.foot; };
  $('#md-back').onclick = closeModule;
  if ($('#md-ally')) $('#md-ally').onclick = () => installAlly(c.ally);
  tlog('info', `carta ${c.title.toUpperCase()} revelada.`);
  setStatus(c.title.toLowerCase());
  try { modCleanup = MODULES[id](ctx) || null; } catch (e) { ctx.body.innerHTML = `<div class="out">${esc(e.stack)}</div>`; }
}
function closeModule() {
  if (typeof modCleanup === 'function') try { modCleanup(); } catch {}
  modCleanup = null;
  $('#module').classList.add('hidden'); $('#module').innerHTML = '';
  setStatus('tribunal em sessão');
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#module').classList.contains('hidden') && !$('#modal-root').children.length) closeModule(); });

// ---------- instalar aliado/alternativa open source ----------
async function installAlly(a) {
  if (!await confirmDlg('Instalar ' + esc(a.name) + '?', `<p>Primeiro pelo <b>winget</b> (fonte oficial). Se o winget faltar ou falhar, os aliados open source são baixados direto da Release oficial do projeto no GitHub e instalados em silêncio.</p><p class="tiny dim" style="margin-top:6px">${esc(a.id)}</p>`, 'Instalar', false)) return;
  const r = await streamModal('Instalando ' + a.name, sid => api('ally:install', a.id, sid));
  if (r && r.code === 0) { toast(a.name + (r.already ? ' já estava instalado ✓' : ' instalado ✓')); tlog('ok', `aliado: ${a.name} (${r.method})`); }
  else toast('Não deu para instalar ' + a.name + ' — veja o terminal.', true);
  return r;
}

// ---------- CYBER TORTURA (juízo rápido com várias opções) ----------
const TORTURES = [
  { id: 'restore', n: 'Ponto de restauração antes', d: 'Garantia antes de qualquer coisa.', pre: ['pesada'] },
  { id: 'clean', n: 'Temporários, caches e logs', d: 'Todas as categorias padrão da The Extinction (navegadores, Steam, ProgramData...).', pre: ['rotina', 'semanal', 'pesada'] },
  { id: 'ram', n: 'Purificar RAM', d: 'Working sets, lista modificada e standby de baixa prioridade.', pre: ['rotina', 'semanal', 'pesada'] },
  { id: 'reap', n: 'Ceifar processos inúteis', d: 'Roda o Ceifador da The End com as suas regras.', pre: ['rotina', 'semanal', 'pesada'] },
  { id: 'dns', n: 'Limpar cache DNS', d: 'Esquece endereços velhos.', pre: ['rotina', 'semanal', 'pesada'] },
  { id: 'recycle', n: 'Esvaziar a Lixeira', d: 'Destrói de vez o que está enterrado.', pre: ['semanal', 'pesada'] },
  { id: 'wuclean', n: 'Cache do Windows Update', d: 'Instaladores de atualizações já aplicadas.', pre: ['semanal', 'pesada'] },
  { id: 'doclean', n: 'Cache de Otimização de Entrega', d: 'Atualizações compartilhadas com outros PCs.', pre: ['semanal', 'pesada'] },
  { id: 'trim', n: 'TRIM no SSD', d: 'Mantém a velocidade de escrita do SSD.', pre: ['semanal', 'pesada'] },
  { id: 'compclean', n: 'Limpar WinSxS (DISM)', d: 'Demora de 5 a 30 minutos.', pre: ['pesada'] },
  { id: 'sfc', n: 'Verificar arquivos do sistema (SFC)', d: 'Demora de 10 a 20 minutos.', pre: ['pesada'] },
];
const TORT_PRE = [['rotina', 'Rotina diária'], ['semanal', 'Semanal'], ['pesada', 'Pesada (demorada)']];
function torturePreset(id) {
  const c = (STATE.cfg.torturePresets || []).find(p => p.id === id);
  if (c) return c.ids.filter(x => TORTURES.some(t => t.id === x));
  return TORTURES.filter(t => t.pre.includes(id)).map(t => t.id);
}
async function quickJudgement() {
  let sel = new Set(torturePreset('rotina'));
  const custom = STATE.cfg.torturePresets || [];
  const ok = await modal({ title: 'CYBER TORTURA', heading: 'Escolha os instrumentos', wide: true, buttons: [{ label: 'Cancelar', value: false, cls: 'ghost' }, { label: 'Salvar como preset', value: 'save', cls: 'ghost' }, { label: 'Começar a tortura', value: true, cls: 'dark' }],
    body: `<p class="small" style="margin-bottom:10px">Monte a sessão ou use um preset. Tudo roda em sequência e termina com o laudo. Para rodar sozinho ao ligar o PC: [cfg] → Automação.</p>
      <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">${TORT_PRE.map(([k, n]) => `<button class="btn sm ${k === 'pesada' ? 'dark' : ''}" data-p="${k}">${n}</button>`).join('')}${custom.map(p => `<span class="chip">${'<a data-p="' + esc(p.id) + '">' + esc(p.name) + '</a>'} <a data-del="${esc(p.id)}" title="apagar">×</a></span>`).join('')}</div>
      <div class="list">${TORTURES.map(t => `<label class="row" style="grid-template-columns:18px 1fr;cursor:pointer"><input type="checkbox" class="ck" data-t="${t.id}"><span class="nm"><b>${esc(t.n)}</b><br><span class="tiny dim">${esc(t.d)}</span></span></label>`).join('')}</div>`,
    onMount: (mb, close) => {
      const sync = () => $$('[data-t]', mb).forEach(k => k.checked = sel.has(k.dataset.t));
      $$('[data-t]', mb).forEach(k => k.onchange = () => k.checked ? sel.add(k.dataset.t) : sel.delete(k.dataset.t));
      $$('[data-p]', mb).forEach(b => b.onclick = () => { sel = new Set(torturePreset(b.dataset.p)); sync(); });
      $$('[data-del]', mb).forEach(a => a.onclick = async () => { await saveCfg({ torturePresets: custom.filter(p => p.id !== a.dataset.del) }); close(false); quickJudgement(); });
      sync();
    } });
  if (ok === 'save') {
    if (!sel.size) return;
    const name = await promptText('Nome do preset', 'ex: antes de jogar');
    if (!name) return quickJudgement();
    await saveCfg({ torturePresets: [...custom, { id: 'p' + Date.now().toString(36), name: name.slice(0, 40), ids: [...sel] }] });
    toast(`Preset "${name}" salvo.`); return quickJudgement();
  }
  if (!ok || !sel.size) return;
  runTortura([...sel], {});
}

async function runTortura(ids, { silent = false, label = '' } = {}) {
  const tasks = TORTURES.filter(t => ids.includes(t.id));
  if (!tasks.length) return null;
  const btn = $('#quick'); if (btn) { btn.disabled = true; btn.textContent = 'Torturando...'; }
  let box = null;
  const rows = tasks.map(t => ({ ...t, st: '…' }));
  const paint = () => { if (box) box.innerHTML = rows.map(r => `<div class="row" style="grid-template-columns:1fr 160px"><span><b>${esc(r.n)}</b></span><span class="r mono small">${esc(r.st)}</span></div>`).join(''); };
  if (!silent) modal({ title: 'CYBER TORTURA EM ANDAMENTO', heading: 'Sessão iniciada', wide: true, buttons: [{ label: 'Ocultar', value: true, cls: 'ghost' }], body: '<div class="list" id="tt-box"></div>', onMount: mb => { box = $('#tt-box', mb); paint(); } });
  tlog('info', `cyber tortura${label ? ' (' + label + ')' : ''}: ${tasks.length} instrumento(s)`);
  const res = { n: 0, bytes: 0, surv: 0, extra: [] };
  for (const r of rows) {
    r.st = 'executando...'; paint();
    try {
      if (r.id === 'restore') { const x = await api('sys:restorePoint'); r.st = x === 'ok' ? 'criado ✓' : 'não criado'; }
      else if (r.id === 'clean') { const cats = await api('clean:scan'); const c = cats.filter(x => x.def && x.count); const x = await api('clean:run', c.map(y => y.id), []); res.n += x.deleted; res.bytes += x.freed; res.surv += x.failed.length; r.st = fmtBytes(x.freed) + ' ✓'; }
      else if (r.id === 'ram') { const a = await api('sys:mem'); await api('mem:clean', ['ws', 'modified', 'lowstandby']); const b = await api('sys:mem'); r.st = fmtBytes(Math.max(0, b.free - a.free)) + ' ✓'; res.extra.push('RAM: ' + r.st.replace(' ✓', '') + ' recuperados'); }
      else if (r.id === 'reap') { const p = await api('reap:plan'); if (p.candidates.length) { const x = await api('reap:run', p.candidates); res.n += x.killed + x.closed; r.st = (x.killed + x.closed) + ' ceifados ✓'; res.extra.push('Ceifados: ' + p.candidates.map(c => c.name).join(', ')); } else r.st = 'nada a ceifar'; }
      else if (r.id === 'recycle') { await api('recycle:empty'); r.st = 'vazia ✓'; res.extra.push('Lixeira esvaziada'); }
      else if (r.id === 'dns') { await api('action', 'flushdns', 'tt'); r.st = 'limpo ✓'; res.extra.push('DNS limpo'); }
      else { const x = await api('action', r.id, 'tt'); r.st = x.code === 0 ? 'concluído ✓' : 'código ' + x.code; res.extra.push(r.n + ': ' + r.st); }
    } catch (e) { r.st = 'falhou'; res.extra.push(r.n + ': ' + e.message); }
    paint();
  }
  STATE.cfg = await api('cfg:get');
  if (btn) { btn.disabled = false; btn.textContent = 'Torturar'; }
  const summary = `${fmtNum(res.n)} ${tr('vítimas')} · ${fmtBytes(res.bytes)}`;
  api('history:add', { at: Date.now(), kind: 'tortura', label, n: res.n, bytes: res.bytes, extra: res.extra.slice(0, 12) }).catch(() => {});
  if (silent) { tlog('ok', 'cyber tortura concluída: ' + summary); notify('Cyber Tortura', summary); return res; }
  $$('#modal-root .mask').forEach(m => m.remove());
  autopsy('quick', { n: res.n, bytes: res.bytes, survivors: res.surv, extra: res.extra });
  return res;
}

// Cyber Tortura automática ao ligar o PC
function bootTortura() {
  const b = STATE.cfg.boot; if (!STATE.env.args.boot || !b || !b.tortura.on) return;
  const now = Date.now(), last = b.last || 0, day = new Date(); day.setHours(0, 0, 0, 0);
  if ((b.tortura.freq === 'day' && last >= day.getTime()) || (b.tortura.freq === 'week' && now - last < 7 * 86400000)) return tlog('info', 'tortura automática: já rodou neste período');
  tlog('info', `tortura automática agendada para daqui a ${b.tortura.delay} min`);
  setTimeout(async () => { await api('boot:set', { last: Date.now() }).catch(() => {}); runTortura(torturePreset(b.tortura.preset), { silent: true, label: 'automática' }); }, b.tortura.delay * 60000);
}

// ---------- RAM automática ----------
let autoRamTimer = null;
function startAutoRam() {
  clearInterval(autoRamTimer);
  const a = STATE.cfg.autoRam;
  if (!a.enabled) return;
  autoRamTimer = setInterval(async () => {
    try {
      const m = await api('sys:mem'); const p = (1 - m.free / m.total) * 100;
      if (p >= a.threshold) { tlog('warn', `auto-espiral: RAM em ${p.toFixed(0)}% — purificando`); const before = m.free; await api('mem:clean', ['ws', 'lowstandby']); const after = (await api('sys:mem')).free; tlog('ok', `auto-espiral: ${fmtBytes(Math.max(0, after - before))} recuperados`); }
    } catch {}
  }, a.interval * 60000);
}

// ---------- init ----------
(async function init() {
  $$('[data-win]').forEach(b => b.onclick = () => api('win', b.dataset.win));
  on('log', e => tlog(e.level, e.msg));
  STATE.env = await api('env');
  STATE.cfg = await api('cfg:get');
  setLang(STATE.cfg.lang || 'pt');
  applyFx();
  STATE.admin = await api('admin').catch(() => false);
  $('#tb-settings').onclick = () => { closeModule(); draft = null; renderSetup(0); };
  if (STATE.env.args.tray && STATE.cfg.setupDone) enterCourt(); else renderSplash();
  api('sys:info').then(i => { STATE.info = i; }).catch(() => {});
  startAutoRam();
  bootTortura();
  if (STATE.cfg.update && STATE.cfg.update.auto !== false && Date.now() - (STATE.cfg.update.last || 0) > 6 * 3600000) setTimeout(() => checkUpdate(true), 8000);
  // reage à mudança de config de RAM
  const orig = saveCfg;
  window.saveCfg = async (p) => { const r = await orig(p); startAutoRam(); return r; };
})();
