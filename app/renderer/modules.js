// ================= as 16 cartas =================
const MODULES = {};

function scanningView(body, title, sub = '') {
  body.innerHTML = `<div class="scanning"><div class="big glitch" data-text="${esc(title)}">${esc(title)}</div><div class="progress"><i></i></div><div class="mono small" id="sc-msg">${esc(sub)}</div><div class="cur mono" id="sc-cur"></div></div>`;
  return { msg: t => { const e = $('#sc-msg', body); if (e) e.textContent = t; }, cur: t => { const e = $('#sc-cur', body); if (e) e.textContent = t; } };
}
function emptyView(body, big, text, extra = '') {
  body.innerHTML = `<div class="empty-state">${lainImg()}<div class="big">${big}</div><div>${text}</div>${extra}</div>`;
}
function streamBox(container, height = 320) {
  const id = 's' + Math.random().toString(36).slice(2);
  const box = h(`<div class="out" style="height:${height}px">aguardando comando_</div>`);
  container.append(box);
  let first = true;
  const off = on('stream', d => { if (d.id !== id) return; if (first) { box.textContent = ''; first = false; } box.textContent += d.data; if (box.textContent.length > 200000) box.textContent = box.textContent.slice(-150000); box.scrollTop = box.scrollHeight; });
  return { id, box, off, reset: () => { first = true; } };
}
async function runAction(actionId, sb, btns = []) {
  btns.forEach(b => b.disabled = true);
  try {
    const r = await api('action', actionId, sb.id);
    sb.box.textContent += `\n[fim — código ${r.code}]${r.reboot ? '\n! reinicie o computador para concluir.' : ''}\n`;
    sb.box.scrollTop = sb.box.scrollHeight;
    if (r.reboot) toast('Reinicie o PC para aplicar.');
    return r;
  } catch (e) { sb.box.textContent += '\n[erro] ' + e.message; toast(e.message, true); }
  finally { btns.forEach(b => b.disabled = false); }
}

const KIND = { critical: 'crítico', important: 'importante', cache: 'cache', logs: 'logs' };
// preview de arquivo/pasta
async function renderPeek(pv, p) {
  pv.innerHTML = `<div class="mono small dim">lendo...</div>`;
  let i;
  try { i = await api('disk:peek', p); } catch (e) { pv.innerHTML = `<div class="out">${esc(e.message)}</div>`; return; }
  if (i.error) { pv.innerHTML = `<h4>${esc(p)}</h4><div class="why blocked">Inacessível: ${esc(i.error)}</div>`; return; }
  let media = '';
  if (i.kind === 'image') media = `<img src="${fileUrl(i.p)}">`;
  else if (i.kind === 'video') media = `<video src="${fileUrl(i.p)}" controls muted></video>`;
  else if (i.kind === 'audio') media = `<audio src="${fileUrl(i.p)}" controls style="width:100%;margin-top:12px"></audio>`;
  else if (i.kind === 'text') media = `<pre>${esc(i.text)}</pre>`;
  else if (i.kind === 'binary') media = `<pre>${esc(i.text || 'arquivo binário — sem pré-visualização')}</pre>`;
  else if (i.kind === 'locked') media = `<div class="why warn">Arquivo em uso / bloqueado.</div>`;
  if (i.dir) media = i.denied ? '<div class="why warn">Acesso negado ao conteúdo.</div>' : `<div class="mono tiny ink" style="margin-top:12px">${fmtNum(i.count)} ITENS DENTRO</div><ul>${i.items.map(x => `<li>${x.dir ? '▸ ' : '· '}${esc(x.name)}</li>`).join('')}${i.count > i.items.length ? '<li class="dim">…</li>' : ''}</ul>`;
  pv.innerHTML = `<div class="mono tiny ink">${i.dir ? 'PASTA' : 'ARQUIVO'} // PREVIEW</div><h4>${esc(i.name)}</h4>
    <div class="kv">caminho: <b>${esc(i.p)}</b><br>${i.dir ? '' : `tamanho: <b>${fmtBytes(i.size)}</b><br>`}modificado: <b>${fmtDate(i.mtime)}</b><br>criado: <b>${fmtDate(i.ctime)}</b></div>
    ${i.kind ? `<div class="why" style="border:1px solid var(--line)"><span class="chip k-${i.kind}">${KIND[i.kind]}</span> ${esc(i.note)}</div>` : ''}
    ${i.level !== 'ok' ? `<div class="why ${i.level}">${i.level === 'blocked' ? '■ PROTEGIDO — ' : '! CUIDADO — '}${esc(i.reason)}</div>` : ''}
    <div style="display:flex;gap:6px;margin-top:10px"><button class="btn sm ghost" data-a="reveal">Mostrar no Explorer</button>${i.dir ? '' : '<button class="btn sm ghost" data-a="open">Abrir</button>'}</div>${media}`;
  $('[data-a=reveal]', pv).onclick = () => api('reveal', i.p);
  const o = $('[data-a=open]', pv); if (o) o.onclick = () => api('openPath', i.p);
}

// ============ 01 THE EXTINCTION ============
MODULES.extinction = (ctx) => {
  let cats = [], sel = new Set(), excluded = new Set();
  ctx.tools.innerHTML = `<button class="btn" id="x-scan">Varrer o sistema</button>`;
  emptyView(ctx.body, 'Nada foi julgado ainda.', 'Clique em <b>varrer o sistema</b>. Nada é apagado na varredura: você vê cada categoria e cada arquivo antes.');
  const offP = on('progress', p => { if (p.scope === 'clean') { const e = $('#sc-msg', ctx.body); if (e) e.textContent = p.msg; } });
  const scan = async () => {
    scanningView(ctx.body, 'Varrendo', 'procurando lixo...'); ctx.setFoot('');
    try { cats = await api('clean:scan'); } catch (e) { toast(e.message, true); return; }
    sel = new Set(cats.filter(c => c.def && c.count).map(c => c.id)); excluded = new Set();
    draw();
  };
  const draw = () => {
    const groups = [...new Set(cats.map(c => c.group))];
    ctx.body.innerHTML = groups.map(g => `<div class="group-title">${esc(g)}</div>${g === 'Programas (BleachBit)' ? '<p class="tiny dim" style="margin:-4px 0 8px">Definições de limpeza do BleachBit (open source) para os programas encontrados neste PC. Nada aqui vem marcado: escolha o que quiser.</p>' : ''}` + cats.filter(c => c.group === g).map(c => `
      <div class="cat ${c.count ? '' : 'empty'}"><input type="checkbox" class="ck" data-id="${c.id}" ${sel.has(c.id) ? 'checked' : ''} ${c.count ? '' : 'disabled'}>
        <div><h4><span ${c.bb ? 'data-noi18n' : ''}>${esc(c.name)}</span> ${c.def ? '' : '<span class="chip">opcional</span>'}${c.warn ? ' <span class="chip d2">cuidado</span>' : ''}${c.running && c.running.length ? ' <span class="chip d1">aberto agora</span>' : ''}</h4><p ${c.bb ? 'data-noi18n' : ''}>${esc(c.desc)}</p>${c.warn ? `<p class="tiny" style="color:var(--warn,#c60)" data-noi18n>! ${esc(c.warn)}</p>` : ''}${c.running && c.running.length ? `<p class="tiny dim">feche ${esc(c.running.join(', '))} antes para limpar tudo</p>` : ''}</div>
        <div><div class="sz">${fmtBytes(c.size)}</div><div class="ct">${fmtNum(c.count)} arquivos</div></div>
        <div style="text-align:right">${c.count ? `<button class="btn sm ghost" data-view="${c.id}">Ver arquivos</button>` : '<span class="mono tiny dim">limpo</span>'}</div></div>`).join('')).join('');
    $$('.ck', ctx.body).forEach(k => k.onchange = () => { k.checked ? sel.add(k.dataset.id) : sel.delete(k.dataset.id); foot(); });
    $$('[data-view]', ctx.body).forEach(b => b.onclick = () => view(b.dataset.view));
    foot();
  };
  const foot = () => {
    const chosen = cats.filter(c => sel.has(c.id));
    const total = chosen.reduce((a, c) => a + c.size, 0);
    ctx.setFoot(`<div class="sum">selecionado: <b>${fmtBytes(total)}</b> <span class="dim">em ${chosen.length} categorias · ${excluded.size} arquivos poupados manualmente</span></div><button class="btn big" id="x-run" ${chosen.length ? '' : 'disabled'}>Executar extinção</button>`);
    $('#x-run').onclick = run;
  };
  const view = async (id) => {
    const c = cats.find(x => x.id === id);
    const data = await api('clean:list', id);
    modal({ title: 'PREVIEW // ' + c.name.toUpperCase(), heading: esc(c.name), wide: true, buttons: [{ label: 'Fechar', value: true }],
      body: `<p class="small">Desmarque um arquivo para poupá-lo. Mostrando os ${fmtNum(data.files.length)} maiores de ${fmtNum(data.total)}.</p>
        <p class="tiny dim" style="margin:6px 0 10px">raízes: ${data.roots.map(esc).join(' · ')}</p>
        <div class="list" style="max-height:52vh;overflow:auto">${data.files.map((f, i) => `<div class="row" style="grid-template-columns:18px 1fr 120px 80px"><input type="checkbox" class="ck" data-i="${i}" ${excluded.has(f.p) ? '' : 'checked'}><span class="path" title="${esc(f.p)}">${esc(f.p)}</span><span class="tiny dim">${fmtDate(f.mtime)}</span><span class="sz">${fmtBytes(f.size)}</span></div>`).join('')}</div>`,
      onMount: (mb) => $$('.ck', mb).forEach(k => k.onchange = () => { const f = data.files[+k.dataset.i]; k.checked ? excluded.delete(f.p) : excluded.add(f.p); foot(); }) });
  };
  const run = async () => {
    const chosen = cats.filter(c => sel.has(c.id));
    const ok = await confirmDlg('Executar extinção?', `<p>${fmtNum(chosen.reduce((a, c) => a + c.count, 0))} arquivos em ${chosen.length} categorias (${fmtBytes(chosen.reduce((a, c) => a + c.size, 0))}). Caches são recriados automaticamente pelos programas. Arquivos em uso serão pulados.</p><p class="small dim" style="margin-top:8px">Feche navegadores e o Discord para limpar mais.</p>`, 'Destruir');
    if (!ok) return;
    scanningView(ctx.body, 'Executando', 'destruindo...'); ctx.setFoot('');
    try {
      const r = await api('clean:run', [...sel], [...excluded]);
      ctx.body.innerHTML = `<div class="empty-state" style="padding-top:30px">${lainImg()}<div class="big">Extinto.</div>
        <div class="term-box" style="margin:16px auto;text-align:left">> ${fmtNum(r.deleted)} arquivos destruídos\n> <span class="hl">${fmtBytes(r.freed)} liberados</span>\n> ${fmtNum(r.failed.length)} resistiram (em uso ou protegidos) e ficaram onde estavam</div>
        ${r.failed.length ? `<details style="text-align:left;max-width:760px;margin:0 auto"><summary class="link small">ver arquivos que resistiram</summary><div class="list" style="max-height:240px;overflow:auto;margin-top:8px">${r.failed.map(f => `<div class="row" style="grid-template-columns:1fr 70px"><span class="path">${esc(f.p)}</span><span class="tiny">${esc(f.err)}</span></div>`).join('')}</div></details>` : ''}
        <button class="btn" id="x-again" style="margin-top:16px">Varrer de novo</button></div>`;
      $('#x-again').onclick = scan;
      autopsy('extinction', { n: r.deleted, bytes: r.freed, survivors: r.failed.length });
    } catch (e) { toast(e.message, true); }
  };
  $('#x-scan').onclick = scan;
  return () => offP();
};

// ---------- treemap (squarified) ----------
const TM_COLORS = ['#e0283a', '#2f6bff', '#f5a524', '#19a974', '#9b51e0', '#00b8d9', '#ff6b9a', '#8aa000', '#ff7a1a', '#5c6ac4', '#c0392b', '#16a085'];
function tmColor(i) { return TM_COLORS[i % TM_COLORS.length]; }
function squarify(items, x, y, w, h) {
  const out = []; const total = items.reduce((a, i) => a + i.size, 0); if (!total || w <= 0 || h <= 0) return out;
  let list = items.map(i => ({ ...i, a: i.size / total * w * h })), rect = { x, y, w, h };
  const worst = (row, side) => { const s = row.reduce((a, r) => a + r.a, 0); const mx = Math.max(...row.map(r => r.a)), mn = Math.min(...row.map(r => r.a)); return Math.max(side * side * mx / (s * s), (s * s) / (side * side * mn)); };
  while (list.length) {
    const side = Math.min(rect.w, rect.h); let row = [list[0]], i = 1;
    while (i < list.length && worst([...row, list[i]], side) <= worst(row, side)) { row.push(list[i]); i++; }
    const s = row.reduce((a, r) => a + r.a, 0);
    if (rect.w >= rect.h) { const cw = s / rect.h; let cy = rect.y; for (const r of row) { const ch = r.a / cw; out.push({ ...r, x: rect.x, y: cy, w: cw, h: ch }); cy += ch; } rect = { x: rect.x + cw, y: rect.y, w: rect.w - cw, h: rect.h }; }
    else { const ch = s / rect.w; let cx = rect.x; for (const r of row) { const cw = r.a / ch; out.push({ ...r, x: cx, y: rect.y, w: cw, h: ch }); cx += cw; } rect = { x: rect.x, y: rect.y + ch, w: rect.w, h: rect.h - ch }; }
    list = list.slice(i);
  }
  return out;
}
function treemapDraw(cv, tree, tip, onPick, onUp) {
  const wrap = cv.parentElement, W = wrap.clientWidth, H = Math.max(260, wrap.clientHeight || 420), dpr = window.devicePixelRatio || 1;
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  const boxes = [];
  const lv1 = squarify(tree.kids.filter(k => k.size > 0), 0, 0, W, H);
  lv1.forEach((b, i) => {
    const col = tmColor(i);
    boxes.push({ ...b, depth: 1, col });
    const kids = (b.kids || []).filter(k => k.size > 0);
    const pad = b.w > 40 && b.h > 34 ? 3 : 0, head = b.w > 60 && b.h > 40 ? 14 : 0;
    if (kids.length && pad) squarify(kids, b.x + pad, b.y + pad + head, b.w - pad * 2, b.h - pad * 2 - head).forEach(k => boxes.push({ ...k, depth: 2, col }));
  });
  for (const b of boxes) {
    g.fillStyle = b.col; g.globalAlpha = b.depth === 1 ? 0.35 : (b.files ? 0.55 : 0.85);
    g.fillRect(b.x, b.y, b.w, b.h); g.globalAlpha = 1; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1; g.strokeRect(b.x + .5, b.y + .5, b.w - 1, b.h - 1);
    if ((b.depth === 1 && b.w > 60 && b.h > 18) || (b.depth === 2 && b.w > 70 && b.h > 26)) {
      g.fillStyle = '#fff'; g.font = (b.depth === 1 ? 'bold 12px' : '11px') + ' "JetBrains Mono", monospace';
      const label = (b.files ? tr(b.name) : b.name) + '  ' + fmtBytes(b.size); g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip(); g.fillText(label, b.x + 5, b.y + 12); g.restore();
    }
  }
  const hit = (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null; for (const b of boxes) if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) best = b; return best; };
  cv.onmousemove = (e) => { const b = hit(e); if (!b) { tip.classList.add('hidden'); return; } tip.classList.remove('hidden'); tip.innerHTML = `<b data-noi18n>${esc(b.files ? tr(b.name) : b.name)}</b><br>${fmtBytes(b.size)}${b.files ? '' : '<br><span class="dim">clique para entrar</span>'}`; const r = cv.getBoundingClientRect(); tip.style.left = Math.min(e.clientX - r.left + 14, W - 220) + 'px'; tip.style.top = (e.clientY - r.top + 14) + 'px'; };
  cv.onmouseleave = () => tip.classList.add('hidden');
  cv.onclick = (e) => { const b = hit(e); if (!b) return; const top = b.depth === 2 && !b.files ? b : (lv1.find(x => b.x >= x.x && b.x < x.x + x.w && b.y >= x.y && b.y < x.y + x.h) || b); onPick(top.files ? b : top); };
  cv.oncontextmenu = (e) => { e.preventDefault(); onUp(); };
}

// ============ 02 THE VAST ============
MODULES.vast = (ctx) => {
  let cur = null, data = null, tab = 'dirs', sel = new Map(), focus = null;
  ctx.tools.innerHTML = `<button class="btn ghost" id="v-pick">Escolher pasta</button><button class="btn ghost hidden" id="v-new">Nova varredura</button>`;
  const offP = on('progress', p => { if (p.scope !== 'vast') return; const m = $('#sc-msg', ctx.body), c = $('#sc-cur', ctx.body); if (m) m.textContent = `${fmtNum(p.files)} arquivos · ${fmtBytes(p.bytes)}`; if (c) c.textContent = p.current; });
  const start = async () => {
    ctx.setFoot(''); $('#v-new').classList.add('hidden');
    ctx.body.innerHTML = `<div class="empty-state" style="padding-top:20px">${lainImg()}<div class="big">Onde foi parar o espaço?</div><div>Escolha uma unidade ou pasta para medir. A varredura só lê — nada é alterado.</div></div><div class="drives" id="v-drives" style="justify-content:center"></div>`;
    try {
      const d = await api('sys:disks');
      const box = $('#v-drives');
      d.forEach(x => { const p = (1 - x.free / x.size) * 100; const b = h(`<button class="drive"><b>${esc(x.id)}</b> <span class="small">${esc(x.label || 'Disco local')}</span><div class="s">${fmtBytes(x.free)} livres de ${fmtBytes(x.size)}</div><div class="bar"><i style="width:${p}%"></i></div></button>`); b.onclick = () => scan(x.id + '\\'); box.append(b); });
      const hb = h(`<button class="drive"><b>Pasta do usuário</b><div class="s">${esc(STATE.env.home)}</div><div class="bar"><i style="width:0"></i></div></button>`); hb.onclick = () => scan(STATE.env.home); box.append(hb);
    } catch (e) { toast(e.message, true); }
  };
  const scan = async (root) => {
    const s = scanningView(ctx.body, 'Medindo o vazio', 'iniciando...');
    const cb = h('<button class="btn ghost" style="margin-top:14px">Cancelar</button>'); cb.onclick = () => api('disk:cancel'); $('.scanning', ctx.body).append(cb);
    try { const r = await api('disk:scan', root); tlog('ok', `vasto: ${root} = ${fmtBytes(r.total)} em ${fmtNum(r.files)} arquivos`); sel.clear(); $('#v-new').classList.remove('hidden'); nav(r.root); }
    catch (e) { toast(e.message, true); start(); }
  };
  const nav = async (dir) => {
    cur = dir; focus = null;
    data = await api('disk:children', dir);
    draw();
  };
  const crumbs = (p) => { const parts = p.split('\\').filter(Boolean); let acc = ''; return parts.map((x, i) => { acc += (i ? '\\' : '') + x + (i === 0 ? '\\' : ''); return `<span data-nav="${esc(acc.replace(/\\\\$/, '\\'))}">${esc(x)}</span>`; }).join('<i class="dim">\\</i>'); };
  const draw = async () => {
    if (tab === 'map' || tab === 'ext') return drawExtra();
    const items = tab === 'dirs' ? data.items : await api('disk:top');
    const max = Math.max(1, ...items.map(i => i.size || 0));
    ctx.body.innerHTML = `<div class="split" style="margin:-18px -24px;height:calc(100% + 36px)"><div style="padding:18px 24px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px">
        <div class="tabs"><button data-tab="dirs" class="${tab === 'dirs' ? 'on' : ''}">Pastas</button><button data-tab="map" class="${tab === 'map' ? 'on' : ''}">Mapa</button><button data-tab="ext" class="${tab === 'ext' ? 'on' : ''}">Tipos de arquivo</button><button data-tab="top" class="${tab === 'top' ? 'on' : ''}">Maiores arquivos</button></div>
        <span class="mono small">${tab === 'dirs' ? `total: <b class="ink">${fmtBytes(data.size)}</b>` : 'arquivos acima de 50 MB'}</span></div>
      ${tab === 'dirs' ? `<div class="crumbs">${data.parent ? `<span data-nav="${esc(data.parent)}">↑ subir</span>` : ''}${crumbs(cur)}</div>` : ''}
      <div class="list"><div class="row head" style="grid-template-columns:18px 1fr 140px 90px 70px"><span></span><span>nome</span><span>proporção</span><span class="r">tamanho</span><span class="r">status</span></div>
      ${items.map((it, i) => `<div class="row click ${focus === it.p ? 'sel' : ''}" data-i="${i}" style="grid-template-columns:18px 1fr 140px 90px 70px">
        <input type="checkbox" class="ck" ${sel.has(it.p) ? 'checked' : ''} ${it.level === 'blocked' ? 'disabled' : ''}>
        <span class="nm" title="${esc(it.p)}">${it.dir ? '▸ <b>' + esc(it.name) + '</b>' : esc(it.name)}${tab === 'top' ? `<br><span class="tiny dim">${esc(it.p)}</span>` : ''}</span>
        <div class="bar"><i style="width:${((it.size || 0) / max * 100).toFixed(1)}%"></i></div>
        <span class="sz">${it.size == null ? '—' : fmtBytes(it.size)}</span>
        <span class="r">${it.kind ? `<span class="chip k-${it.kind}" title="${esc(it.note)}">${KIND[it.kind]}</span>` : it.level === 'ok' ? '' : `<span class="chip ${it.level}">${it.level === 'blocked' ? 'protegido' : 'cuidado'}</span>`}</span></div>`).join('') || '<div class="row dim">vazio</div>'}</div>
      <p class="tiny dim" style="margin-top:8px">clique para ver o conteúdo · duplo clique em uma pasta para entrar</p>
      </div><div class="pv" id="v-pv"><div class="empty-state" style="padding:30px 0"><div class="big" style="font-size:34px">Preview</div>selecione algo para ver o que há dentro</div></div></div>`;
    $$('[data-tab]', ctx.body).forEach(b => b.onclick = () => { tab = b.dataset.tab; draw(); });
    $$('[data-nav]', ctx.body).forEach(b => b.onclick = () => nav(b.dataset.nav));
    $$('.row[data-i]', ctx.body).forEach(r => {
      const it = items[+r.dataset.i];
      const ck = $('.ck', r);
      ck.onclick = e => { e.stopPropagation(); ck.checked ? sel.set(it.p, it) : sel.delete(it.p); foot(); };
      r.onclick = () => { focus = it.p; $$('.row.sel', ctx.body).forEach(x => x.classList.remove('sel')); r.classList.add('sel'); renderPeek($('#v-pv'), it.p); };
      r.ondblclick = () => { if (it.dir && tab === 'dirs') nav(it.p); };
    });
    foot();
  };
  // Mapa em árvore e tipos de arquivo (ideia do WinDirStat)
  const drawExtra = async () => {
    const tabsHtml = `<div class="tabs"><button data-tab="dirs">Pastas</button><button data-tab="map" class="${tab === 'map' ? 'on' : ''}">Mapa</button><button data-tab="ext" class="${tab === 'ext' ? 'on' : ''}">Tipos de arquivo</button><button data-tab="top">Maiores arquivos</button></div>`;
    if (tab === 'ext') {
      const e = await api('disk:ext');
      const max = Math.max(1, ...e.items.map(i => i.size));
      ctx.body.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px">${tabsHtml}<span class="mono small">${fmtNum(e.count || 0)} tipos · <b class="ink">${fmtBytes(e.total)}</b></span></div>
        <p class="small" style="margin-bottom:10px">Quanto cada tipo de arquivo ocupa na varredura inteira — como a lista de extensões do WinDirStat.</p>
        <div class="list"><div class="row head" style="grid-template-columns:140px 1fr 90px 90px 60px"><span>tipo</span><span>proporção</span><span class="r">arquivos</span><span class="r">tamanho</span><span class="r">%</span></div>
        ${e.items.map((x, i) => `<div class="row" style="grid-template-columns:140px 1fr 90px 90px 60px"><span class="nm"><i class="tm-dot" style="background:${tmColor(i)}"></i><b ${x.ext.startsWith('(') ? '' : 'data-noi18n'}>${esc(x.ext)}</b></span><div class="bar"><i style="width:${(x.size / max * 100).toFixed(1)}%"></i></div><span class="r tiny">${fmtNum(x.count)}</span><span class="sz">${fmtBytes(x.size)}</span><span class="r tiny">${(x.size / Math.max(1, e.total) * 100).toFixed(1)}</span></div>`).join('')}</div>`;
    } else {
      const t = await api('disk:treemap', cur);
      ctx.body.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px">${tabsHtml}<span class="mono small">total: <b class="ink">${fmtBytes(data.size)}</b></span></div>
        <div class="crumbs">${data.parent ? `<span data-nav="${esc(data.parent)}">↑ subir</span>` : ''}${crumbs(cur)}</div>
        <div class="tm-wrap"><canvas id="v-tm"></canvas><div class="tm-tip hidden" id="v-tip"></div></div>
        <p class="tiny dim" style="margin-top:6px">cada bloco é proporcional ao tamanho · clique numa pasta para entrar · botão direito sobe um nível</p>`;
      if (t) treemapDraw($('#v-tm'), t, $('#v-tip'), (n) => { if (!n.files && n.p && n.p !== cur) { tab = 'map'; nav(n.p); } }, () => { if (data.parent) nav(data.parent); });
    }
    $$('[data-tab]', ctx.body).forEach(b => b.onclick = () => { tab = b.dataset.tab; draw(); });
    $$('[data-nav]', ctx.body).forEach(b => b.onclick = () => nav(b.dataset.nav));
    foot();
  };
  const foot = () => {
    const total = [...sel.values()].reduce((a, i) => a + (i.size || 0), 0);
    ctx.setFoot(`<div class="sum">selecionado: <b>${fmtBytes(total)}</b> <span class="dim">${sel.size} itens — vão para a Lixeira (recuperável)</span></div><div style="display:flex;gap:8px"><button class="btn ghost" id="v-clear" ${sel.size ? '' : 'disabled'}>Limpar seleção</button><button class="btn big" id="v-trash" ${sel.size ? '' : 'disabled'}>Enviar à lixeira</button></div>`);
    $('#v-clear').onclick = () => { sel.clear(); draw(); };
    $('#v-trash').onclick = trash;
  };
  const trash = async () => {
    const list = [...sel.values()];
    const warn = list.filter(i => i.level === 'warn');
    const ok = await confirmDlg('Enviar à lixeira?', `<p>${list.length} itens (${fmtBytes(list.reduce((a, i) => a + (i.size || 0), 0))}) vão para a Lixeira — dá para recuperar pela carta <b>The Buried</b>.</p>
      <div class="list" style="margin:10px 0;max-height:200px;overflow:auto">${list.map(i => `<div class="row" style="grid-template-columns:1fr 80px"><span class="path">${esc(i.p)}</span><span class="sz">${fmtBytes(i.size)}</span></div>`).join('')}</div>
      ${warn.length ? `<div class="why warn" style="padding:8px;border:1px solid #000">! ${warn.length} item(ns) estão em dados de programas (AppData/ProgramData). Apagar pode resetar configurações ou quebrar o programa.</div>` : ''}`, 'Enviar');
    if (!ok) return;
    const r = await api('disk:trash', list.map(i => i.p), warn.length > 0);
    const okSet = new Set(r.ok);
    autopsy('vast', { n: r.ok.length, bytes: list.filter(i => okSet.has(i.p)).reduce((a, i) => a + (i.size || 0), 0), survivors: r.failed.length + r.blocked.length });
    sel.clear(); nav(cur);
  };
  $('#v-pick').onclick = async () => { const p = await api('pickFolder'); if (p) scan(p); };
  $('#v-new').onclick = start;
  start();
  return () => { offP(); api('disk:cancel').catch(() => {}); };
};

// ============ 03 THE SPIRAL ============
MODULES.spiral = (ctx) => {
  const OPTS = [
    { id: 'ws', name: 'Working sets', desc: 'Tira páginas ociosas dos processos. Eles recarregam o que precisarem.', def: true },
    { id: 'filecache', name: 'Cache de arquivos do sistema', desc: 'Esvazia o cache de leitura de arquivos.', def: true },
    { id: 'modified', name: 'Lista modificada', desc: 'Grava no disco páginas pendentes e libera.', def: true },
    { id: 'lowstandby', name: 'Standby (prioridade 0)', desc: 'Cache standby menos importante.', def: true },
    { id: 'standby', name: 'Standby completo', desc: 'Todo o cache standby. Libera muito, mas apps recém-usados abrem mais devagar por um tempo.', def: false },
    { id: 'combine', name: 'Combinar páginas idênticas', desc: 'Junta páginas duplicadas (Windows 8.1+).', def: false },
  ];
  const sel = new Set(OPTS.filter(o => o.def).map(o => o.id));
  const hist = [];
  ctx.tools.innerHTML = `<button class="btn ghost" id="sp-ref">Atualizar</button>`;
  ctx.body.innerHTML = `<div class="stat-big" id="sp-stats"></div>
    <div class="mono tiny ink">COMPOSIÇÃO DA MEMÓRIA FÍSICA</div><div class="membar" id="sp-bar"></div>
    <div class="legend"><span style="--c:#0000f2">em uso</span><span style="--c:#000">modificada</span><span style="--c:#8c8cff">standby (cache)</span><span style="--c:transparent">livre</span></div>
    <div class="group-title">Áreas a purificar</div>
    <div>${OPTS.map(o => `<div class="tw"><div><h4>${esc(o.name)}</h4><p>${esc(o.desc)}</p></div><span></span><input type="checkbox" class="ck" data-o="${o.id}" ${sel.has(o.id) ? 'checked' : ''}></div>`).join('')}</div>
    <div class="group-title">Espiral automática</div>
    <div class="tw"><div><h4>Purificar sozinho enquanto o app estiver aberto</h4><p>Quando a RAM passar de <b id="sp-th">${STATE.cfg.autoRam.threshold}</b>% — checando a cada <b id="sp-iv">${STATE.cfg.autoRam.interval}</b> min (modo seguro).</p>
      <div style="display:grid;grid-template-columns:80px 1fr 80px 1fr;gap:10px;margin-top:10px;align-items:center" class="small"><span>limite</span><input type="range" min="50" max="95" value="${STATE.cfg.autoRam.threshold}" id="sp-rth"><span>intervalo</span><input type="range" min="1" max="30" value="${STATE.cfg.autoRam.interval}" id="sp-riv"></div></div>
      <span></span><div class="toggle ${STATE.cfg.autoRam.enabled ? 'on' : ''}" id="sp-auto"></div></div>
    <div class="group-title">Histórico</div><div class="out" id="sp-hist" style="min-height:80px;height:120px">nenhuma purificação nesta sessão_</div>`;
  $$('[data-o]', ctx.body).forEach(k => k.onchange = () => k.checked ? sel.add(k.dataset.o) : sel.delete(k.dataset.o));
  const saveAuto = (patch) => saveCfg({ autoRam: { ...STATE.cfg.autoRam, ...patch } });
  $('#sp-auto').onclick = async e => { const v = !STATE.cfg.autoRam.enabled; e.target.classList.toggle('on', v); await saveAuto({ enabled: v }); toast(v ? 'Espiral automática ligada' : 'Espiral automática desligada'); };
  $('#sp-rth').onchange = e => saveAuto({ threshold: +e.target.value }); $('#sp-rth').oninput = e => $('#sp-th').textContent = e.target.value;
  $('#sp-riv').onchange = e => saveAuto({ interval: +e.target.value }); $('#sp-riv').oninput = e => $('#sp-iv').textContent = e.target.value;
  let st = null;
  const refresh = async () => {
    try { st = await api('mem:status'); } catch (e) { return; }
    const used = st.total - st.avail;
    const inuse = Math.max(0, used - st.modified);
    $('#sp-stats').innerHTML = [['EM USO', (used / st.total * 100).toFixed(0) + '%', fmtBytes(used) + ' de ' + fmtBytes(st.total)], ['DISPONÍVEL', fmtBytes(st.avail).replace(' ', '<small style="font-size:20px"> ') + '</small>', 'standby + livre'], ['STANDBY', fmtBytes(st.standby).replace(' ', '<small style="font-size:20px"> ') + '</small>', 'cache reaproveitável'], ['COMMIT', (st.commit / st.commitLimit * 100).toFixed(0) + '%', fmtBytes(st.commit) + ' de ' + fmtBytes(st.commitLimit)]]
      .map(([k, v, s]) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join('');
    const pc = x => (x / st.total * 100).toFixed(2) + '%';
    $('#sp-bar').innerHTML = `<i style="width:${pc(inuse)};background:#0000f2"></i><i style="width:${pc(st.modified)};background:#000"></i><i style="width:${pc(st.standby)};background:#8c8cff"></i><i style="flex:1"></i>`;
  };
  ctx.setFoot(`<div class="sum">método: NtSetSystemInformation <span class="dim">(o mesmo do Mem Reduct)</span></div><button class="btn big" id="sp-go">Purificar memória</button>`);
  $('#sp-go').onclick = async (e) => {
    if (!sel.size) return toast('Escolha ao menos uma área.', true);
    e.target.disabled = true; e.target.textContent = 'Purificando...';
    try {
      const before = await api('mem:status');
      const r = await api('mem:clean', [...sel]);
      await sleep(600);
      const after = await api('mem:status');
      const freedFree = Math.max(0, after.free - before.free);
      const fails = Object.entries(r || {}).filter(([k, v]) => v !== 0 && v !== true).map(([k]) => k);
      hist.unshift(`${new Date().toLocaleTimeString('pt-BR')} > ${fmtBytes(freedFree)} devolvidos à memória livre (${[...sel].join(', ')})${fails.length ? ' · falhou: ' + fails.join(', ') : ''}`);
      $('#sp-hist').textContent = hist.join('\n');
      tlog(fails.length ? 'warn' : 'ok', `espiral: ${fmtBytes(freedFree)} livres recuperados`);
      autopsy('spiral', { n: Math.round(freedFree / 4096), bytes: freedFree, extra: fails.length ? ['áreas que resistiram: ' + fails.join(', ')] : [] });
      refresh();
    } catch (er) { toast(er.message, true); }
    e.target.disabled = false; e.target.textContent = 'Purificar memória';
  };
  $('#sp-ref').onclick = refresh;
  refresh();
  const t = setInterval(refresh, 4000);
  return () => clearInterval(t);
};

// ============ 04 THE HUNT ============
MODULES.hunt = (ctx) => {
  ctx.tools.innerHTML = `<button class="btn ghost" id="h-ref">Atualizar</button>`;
  const load = async () => {
    scanningView(ctx.body, 'Caçando', 'lendo registro e pastas de inicialização...');
    let list; try { list = await api('startup:list'); } catch (e) { toast(e.message, true); return; }
    const onC = list.filter(x => x.enabled).length;
    ctx.body.innerHTML = `<p class="small" style="margin-bottom:12px"><b class="ink">${onC}</b> de ${list.length} itens abrem junto com o Windows. Desativar não apaga nada — o programa só deixa de abrir sozinho (igual ao Gerenciador de Tarefas).</p>
      <div class="list"><div class="row head" style="grid-template-columns:1fr 120px 70px 60px"><span>programa</span><span>escopo</span><span>tipo</span><span class="r">ativo</span></div>
      ${list.map((x, i) => `<div class="row" style="grid-template-columns:1fr 120px 70px 60px"><span class="nm"><b>${esc(x.name)}</b><br><span class="tiny dim" title="${esc(x.cmd)}">${esc(x.cmd)}</span></span><span class="small">${esc(x.scope)}</span><span class="chip">${x.type === 'reg' ? 'registro' : 'pasta'}</span><span style="display:flex;justify-content:flex-end"><div class="toggle ${x.enabled ? 'on' : ''}" data-i="${i}"></div></span></div>`).join('') || '<div class="row dim">nenhum programa de inicialização encontrado</div>'}</div>`;
    ctx.body.append(h(`<div style="margin-top:22px"><div class="group-title">Tarefas agendadas — a inicialização escondida</div><p class="small" style="margin-bottom:10px">Atualizadores de terceiros e tarefas de telemetria da Microsoft que rodam sozinhas em segundo plano. Desativar não apaga a tarefa.</p><div id="h-tasks"><div class="progress"><i></i></div></div></div>`));
    loadTasks();
    const tw = h('<div style="margin-top:22px"></div>'); ctx.body.append(tw); catalogView(tw, 'hunt');
    $$('.toggle[data-i]', ctx.body).forEach(t => t.onclick = async () => {
      const x = list[+t.dataset.i]; const v = !x.enabled; t.classList.add('busy');
      try { await api('startup:set', x, v); x.enabled = v; t.classList.toggle('on', v); tlog('ok', `${x.name}: ${v ? 'liberado' : 'aprisionado'}`); } catch (e) { toast(e.message, true); }
      t.classList.remove('busy');
    });
  };
  const loadTasks = async () => {
    const box = $('#h-tasks'); let tasks;
    try { tasks = await api('tasks:list'); } catch (e) { box.innerHTML = `<div class="out">${esc(e.message)}</div>`; return; }
    tasks.sort((a, b) => (b.telemetry - a.telemetry) || a.name.localeCompare(b.name));
    box.innerHTML = `<div class="list"><div class="row head" style="grid-template-columns:1fr 110px 60px"><span>tarefa</span><span>tipo</span><span class="r">ativa</span></div>
      ${tasks.map((t, i) => `<div class="row" style="grid-template-columns:1fr 110px 60px"><span class="nm"><b>${esc(t.name)}</b> <span class="tiny dim">${esc(t.path)}</span><br><span class="tiny dim">${esc(t.exe)} ${esc(t.args)}</span></span><span>${t.telemetry ? '<span class="chip safe">telemetria</span>' : '<span class="chip">terceiros</span>'}</span><span style="display:flex;justify-content:flex-end"><div class="toggle ${t.state !== 'Disabled' ? 'on' : ''}" data-tk="${i}"></div></span></div>`).join('') || '<div class="row dim">nenhuma tarefa encontrada</div>'}</div>`;
    $$('[data-tk]', box).forEach(t => t.onclick = async () => {
      const x = tasks[+t.dataset.tk]; const v = x.state === 'Disabled'; t.classList.add('busy');
      try { await api('tasks:set', x.path, x.name, v); x.state = v ? 'Ready' : 'Disabled'; t.classList.toggle('on', v); tlog('ok', `tarefa ${x.name}: ${v ? 'liberada' : 'aprisionada'}`); } catch (e) { toast(e.message, true); }
      t.classList.remove('busy');
    });
  };
  $('#h-ref').onclick = load; load();
};

// ============ CATÁLOGO ÚNICO DE AJUSTES (nativo + WinUtil + Win11Debloat) ============
const DANGER = [['seguro', 'd0', 'Não quebra nada e é fácil de desfazer.'], ['moderado', 'd1', 'Muda um comportamento que alguém pode usar. Reversível.'], ['arriscado', 'd2', 'Pode afetar recursos, jogos ou rede, ou exige reiniciar. Leia antes.'], ['perigoso', 'd3', 'Difícil de desfazer ou remove componentes. Só se tiver certeza.']];
const SRC = { native: 'DoJ', winutil: 'WinUtil', debloat: 'Win11Debloat', simplewall: 'simplewall' };
const dangerChip = d => `<span class="chip ${DANGER[d][1]}" title="${esc(DANGER[d][2])}">${DANGER[d][0]}</span>`;
const dangerLegend = () => `<div class="dlegend">${DANGER.map((x, i) => `<span>${dangerChip(i)} <span class="tiny dim">${esc(x[2])}</span></span>`).join('')}</div>`;
let needExplorer = false;
async function confirmDanger(it, on) {
  if (on === false || it.danger < 2) return true;
  return confirmDlg(esc(it.name), `<p>${esc(it.desc)}</p><p style="margin-top:10px">${dangerChip(it.danger)} ${esc(DANGER[it.danger][2])}</p>${it.kind === 'action' && !it.canUndo ? '<p class="small" style="margin-top:8px"><b>Sem desfazer automático.</b> Um ponto de restauração é criado antes.</p>' : ''}`, 'Aplicar', it.danger >= 3);
}
// on: true/false para ajustes; id da opção para escolhas
async function catApply(it, on, el) {
  if (!await confirmDanger(it, on)) return false;
  if (el) { el.classList.add('busy'); el.disabled = true; }
  try {
    const r = it.src === 'winutil' ? await streamModal((on === false ? 'Desfazendo: ' : 'Aplicando: ') + it.name, sid => api('cat:apply', it.uid, on, sid)) : await api('cat:apply', it.uid, on, 'x');
    if (r && r.reboot) toast('Reinicie o PC para aplicar: ' + it.name);
    if (r && r.explorer) needExplorer = true;
    tlog('ok', `${on === false ? 'revertido' : 'aplicado'}: ${it.name}`);
    return true;
  } catch (e) { toast(e.message, true); return false; }
  finally { if (el) { el.classList.remove('busy'); el.disabled = false; } }
}
async function catalogView(container, card, opts = {}) {
  container.innerHTML = '<div class="progress"><i></i></div>';
  let items, st;
  try { items = await api('cat:list', card); if (opts.filter) items = items.filter(opts.filter); st = items.length ? await api('cat:state', items.map(i => i.uid)) : {}; }
  catch (e) { container.innerHTML = `<div class="out">${esc(e.message)}</div>`; return { items: [], st: {} }; }
  if (!items.length) { container.innerHTML = ''; return { items, st }; }
  const secs = [...new Set(items.map(i => i.sec))];
  const row = (it) => {
    const s = st[it.uid];
    let ctl;
    if (it.kind === 'choice') ctl = `<select class="field" data-ch="${it.uid}">${s ? '' : '<option selected disabled>— personalizado —</option>'}${it.options.map(o => `<option value="${esc(o.id)}" ${s === o.id ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`;
    else if (it.kind === 'toggle') ctl = `<div class="toggle ${s ? 'on' : ''}" data-tg="${it.uid}"></div>`;
    else ctl = `<span style="display:flex;gap:4px"><button class="btn sm" data-ap="${it.uid}" ${s === true ? 'disabled' : ''}>Aplicar</button>${it.canUndo ? `<button class="btn sm ghost" data-un="${it.uid}">Desfazer</button>` : ''}</span>`;
    const stChip = it.kind === 'action' ? `<span class="chip ${s === true ? 'on' : s === false ? 'off' : ''}">${s === true ? 'aplicado' : s === false ? 'não aplicado' : 'script'}</span>` : '<span></span>';
    return `<div class="tw" data-noi18n><div><h4>${esc(it.name)} ${dangerChip(it.danger)} ${it.reboot ? '<span class="chip">reiniciar</span>' : ''} <span class="src">${SRC[it.src]}</span></h4><p>${esc(it.desc)}</p></div>${stChip}${ctl}</div>`;
  };
  const after = async () => { st = await api('cat:state', items.map(i => i.uid)).catch(() => st); draw(); if (needExplorer && opts.onExplorer) opts.onExplorer(); };
  const draw = () => {
    container.innerHTML = (opts.legend !== false ? dangerLegend() : '') + secs.map(sec => `<div class="group-title">${esc(sec)}</div>${items.filter(i => i.sec === sec).map(row).join('')}`).join('') +
      (items.some(i => i.src === 'winutil') || items.some(i => i.src === 'debloat') ? `<p class="tiny dim" style="margin-top:10px">Ajustes marcados WinUtil (Chris Titus Tech) e Win11Debloat (Raphire) usam os scripts originais desses projetos (licença MIT). Opções repetidas entre as fontes foram fundidas: cada uma aparece em um só lugar.</p>` : '');
    // os nomes vêm do backend já no idioma certo; os rótulos fixos (aplicado, seguro...) são traduzidos aqui
    $$('[data-noi18n] .chip, [data-noi18n] .btn, [data-noi18n] option[disabled]', container).forEach(e => { e.textContent = tr(e.textContent); if (e.title) e.title = tr(e.title); });
    const find = u => items.find(i => i.uid === u);
    $$('[data-tg]', container).forEach(t => t.onclick = async () => { const it = find(t.dataset.tg); if (await catApply(it, !st[it.uid], t)) after(); });
    $$('[data-ap]', container).forEach(b => b.onclick = async () => { if (await catApply(find(b.dataset.ap), true, b)) after(); });
    $$('[data-un]', container).forEach(b => b.onclick = async () => { if (await catApply(find(b.dataset.un), false, b)) after(); });
    $$('[data-ch]', container).forEach(sel => sel.onchange = async () => { if (await catApply(find(sel.dataset.ch), sel.value, sel)) after(); });
  };
  draw();
  const api_ = { items, get st() { return st; }, redraw: draw,
    async applySafe() {
      const todo = items.filter(i => i.danger === 0 && i.kind === 'toggle' && !st[i.uid]);
      if (!todo.length) { toast('Todos os ajustes seguros desta carta já estão aplicados.'); return 0; }
      if (!await confirmDlg('Aplicar ajustes seguros?', `<div class="term-box" style="min-height:0;max-height:260px;overflow:auto" data-noi18n>${todo.map(i => '- ' + esc(i.name)).join('\n')}</div>`, 'Aplicar', false)) return 0;
      for (const it of todo) await catApply(it, true);
      await after(); return todo.length;
    } };
  return api_;
}

MODULES.dark = (ctx) => {
  ctx.tools.innerHTML = `<button class="btn" id="d-all">Apagar todas as luzes seguras</button>`;
  ctx.body.innerHTML = `<p class="small" style="margin-bottom:12px">Telemetria, anúncios, IA e rastreamento — juntando os ajustes do Day of Judgement, do WinUtil e do Win11Debloat sem repetição. Cada um mostra o nível de perigo.</p><div id="d-list"></div>`;
  let cv = null; catalogView($('#d-list'), 'dark').then(v => cv = v);
  $('#d-all').onclick = async () => { if (cv && await cv.applySafe()) toast('Luzes apagadas.'); };
};

MODULES.flesh = (ctx) => {
  ctx.tools.innerHTML = `<button class="btn" id="f-all">Aplicar ajustes seguros</button>`;
  ctx.body.innerHTML = `<div class="group-title">Modo Jogo & Steam</div><div id="f-game"></div><div class="group-title">Plano de energia</div><div id="f-power" class="grid-actions"></div><div id="f-list"></div>
    <div class="group-title">Manutenção de disco</div><div class="grid-actions">
      <div class="act"><h4>TRIM no SSD</h4><p>Avisa o SSD quais blocos estão livres — mantém a velocidade de escrita. Seguro, leva segundos.</p><button class="btn sm" data-dk="trim">Executar TRIM</button></div>
      <div class="act"><h4>Fragmentação (HD)</h4><p>Analisa a fragmentação. Desfragmentar só faz sentido em HD mecânico; em SSD o Windows faz TRIM.</p><button class="btn sm ghost" data-dk="defrag">Analisar</button></div></div><div id="f-out"></div>`;
  const fsb = streamBox($('#f-out'), 200);
  const dks = $$('[data-dk]', ctx.body); dks.forEach(b => b.onclick = () => runAction(b.dataset.dk, fsb, dks));
  const power = async () => {
    const box = $('#f-power'); box.innerHTML = '<div class="progress"><i></i></div>';
    let plans = []; try { plans = await api('power:list'); } catch (e) { box.innerHTML = `<div class="out">${esc(e.message)}</div>`; return; }
    const quick = [{ k: 'balanced', n: 'Equilibrado', d: 'Padrão do Windows. Bom para notebook na bateria.' }, { k: 'high', n: 'Alto desempenho', d: 'CPU sem economizar energia.' }, { k: 'ultimate', n: 'Desempenho máximo', d: 'Plano "Ultimate Performance" — latência mínima. Gasta mais energia.' }];
    box.innerHTML = quick.map(q => `<div class="act"><h4>${q.n}</h4><p>${q.d}</p><button class="btn sm" data-k="${q.k}">Ativar</button></div>`).join('') +
      `<div class="act"><h4>Planos no PC</h4><div class="small">${plans.map(p => `<div style="display:flex;justify-content:space-between;align-items:center;padding:3px 0">${p.active ? '<b class="ink">■ ' : '□ '}${esc(p.name)}${p.active ? '</b>' : ''}${p.active ? '' : `<button class="btn sm ghost" data-g="${p.guid}">usar</button>`}</div>`).join('')}</div></div>`;
    $$('[data-k]', box).forEach(b => b.onclick = async () => { b.disabled = true; try { await api('power:set', b.dataset.k); toast('Plano ativado'); } catch (e) { toast(e.message, true); } power(); });
    $$('[data-g]', box).forEach(b => b.onclick = async () => { try { await api('power:set', null, b.dataset.g); toast('Plano ativado'); } catch (e) { toast(e.message, true); } power(); });
  };
  let cv = null;
  power(); catalogView($('#f-list'), 'flesh').then(v => cv = v);
  gameSection($('#f-game'));
  $('#f-all').onclick = async () => { if (cv && await cv.applySafe()) toast('Carne fortalecida.'); };
  return () => fsb.off();
};

// ============ 06 THE END ============
function procView(ctx) {
  const PROT = new Set(['system', 'idle', 'registry', 'smss', 'csrss', 'wininit', 'winlogon', 'services', 'lsass', 'svchost', 'dwm', 'fontdrvhost', 'memory compression', 'memcompression', 'sihost', 'ctfmon', 'securityhealthservice', 'msmpeng', 'lsaiso', 'secure system', 'wudfhost', 'spoolsv', 'searchindexer', 'day of judgement', 'conhost', 'audiodg', 'nissrv', 'startmenuexperiencehost', 'shellexperiencehost', 'textinputhost', 'explorer']);
  let procs = [], sel = new Set(), sort = { k: 'mem', d: -1 }, q = '', auto = false, timer = null, treeMode = false, parents = new Map(), focus = null;
  const threads = STATE.info?.threads || navigator.hardwareConcurrency || 4;
  ctx.sub.innerHTML = `<input class="field searchbox" placeholder="buscar processo..." id="e-q"><button class="btn ghost" id="e-tree">Árvore</button><button class="btn ghost" id="e-ref">Atualizar</button><span class="small">auto</span><div class="toggle" id="e-auto"></div>`;
  const load = async () => {
    try { const [l, t] = await Promise.all([api('proc:list'), treeMode ? api('procx:tree').catch(() => []) : Promise.resolve(null)]); procs = l; if (t) parents = new Map(t.map(x => [x.pid, x.ppid])); draw(); }
    catch (e) { toast(e.message, true); }
  };
  const ordered = (list) => {
    if (!treeMode || q) return sorter(list, sort.k, sort.d).map(p => ({ p, depth: 0 }));
    const by = new Map(list.map(p => [p.pid, p])), kids = new Map();
    for (const p of list) { const pp = parents.get(p.pid); const k = by.has(pp) && pp !== p.pid ? pp : 0; if (!kids.has(k)) kids.set(k, []); kids.get(k).push(p); }
    const out = [], seen = new Set();
    const walk = (pid, d) => { for (const c of sorter(kids.get(pid) || [], sort.k, sort.d)) { if (seen.has(c.pid)) continue; seen.add(c.pid); out.push({ p: c, depth: d }); walk(c.pid, d + 1); } };
    walk(0, 0); for (const p of list) if (!seen.has(p.pid)) out.push({ p, depth: 0 });
    return out;
  };
  const draw = () => {
    const list = procs.filter(p => !q || (p.name + ' ' + (p.desc || '') + ' ' + (p.title || '') + ' ' + p.pid).toLowerCase().includes(q));
    const tot = procs.reduce((a, p) => a + p.mem, 0);
    const rows = ordered(list).slice(0, 500);
    ctx.body.innerHTML = `<div class="split" style="margin:-18px -24px;height:calc(100% + 36px)"><div style="padding:18px 24px;overflow:auto">
      <p class="small" style="margin-bottom:10px">${procs.length} processos · ${fmtBytes(tot)} em working sets. Clique num processo para ver os detalhes (como no System Informer). Processos críticos do Windows e o próprio app ficam protegidos (cadeado).</p>
      <div class="list"><div class="row head" style="grid-template-columns:18px 1fr 70px 70px 90px"><span></span><span data-sort="name">processo</span><span class="r" data-sort="pid">pid</span><span class="r" data-sort="cpu">cpu</span><span class="r" data-sort="mem">memória</span></div>
      ${rows.map(({ p, depth }) => { const prot = PROT.has(p.name.toLowerCase()); return `<div class="row click ${focus === p.pid ? 'sel' : ''}" data-row="${p.pid}" style="grid-template-columns:18px 1fr 70px 70px 90px"><input type="checkbox" class="ck" data-pid="${p.pid}" ${sel.has(p.pid) ? 'checked' : ''} ${prot ? 'disabled' : ''}>
        <span class="nm" style="padding-left:${depth * 14}px">${depth ? '<span class="dim">└ </span>' : ''}${prot ? '🔒 ' : ''}<b data-noi18n>${esc(p.name)}</b> <span class="tiny dim" data-noi18n>${esc(p.desc || p.title || '')}</span></span><span class="r tiny">${p.pid}</span><span class="r">${(p.cpu / threads).toFixed(1)}%</span><span class="sz">${fmtBytes(p.mem)}</span></div>`; }).join('')}</div>
      </div><div class="pv" id="e-pv"><div class="empty-state" style="padding:30px 0"><div class="big" style="font-size:34px">Detalhes</div>selecione um processo</div></div></div>`;
    $$('[data-sort]', ctx.body).forEach(s => s.onclick = () => { sort = { k: s.dataset.sort, d: sort.k === s.dataset.sort ? -sort.d : -1 }; draw(); });
    $$('.ck[data-pid]', ctx.body).forEach(k => { k.onclick = e => e.stopPropagation(); k.onchange = () => { const id = +k.dataset.pid; k.checked ? sel.add(id) : sel.delete(id); foot(); }; });
    $$('[data-row]', ctx.body).forEach(r => r.onclick = () => { focus = +r.dataset.row; $$('.row.sel', ctx.body).forEach(x => x.classList.remove('sel')); r.classList.add('sel'); details(focus); });
    if (focus) details(focus);
    foot();
  };
  const SIG = { Valid: ['on', 'assinado'], NotSigned: ['d2', 'sem assinatura'], HashMismatch: ['d3', 'assinatura adulterada'], NotTrusted: ['d2', 'assinatura não confiável'], UnknownError: ['d2', 'assinatura inválida'] };
  const PRIO = [['Idle', 'Ociosa'], ['BelowNormal', 'Abaixo do normal'], ['Normal', 'Normal'], ['AboveNormal', 'Acima do normal'], ['High', 'Alta']];
  const details = async (pid) => {
    const pv = $('#e-pv'); if (!pv) return;
    pv.innerHTML = '<div class="mono small dim">lendo...</div>';
    let d; try { d = await api('procx:details', pid); } catch (e) { pv.innerHTML = `<div class="out">${esc(e.message)}</div>`; return; }
    if (focus !== pid || !$('#e-pv')) return;
    if (!d || d.gone) { pv.innerHTML = '<div class="why warn">O processo já terminou.</div>'; return; }
    const prot = PROT.has(String(d.name || '').replace(/\.exe$/i, '').toLowerCase());
    const sg = d.sig ? (SIG[d.sig.status] || SIG.UnknownError) : null;
    const tcp = d.tcp || [];
    pv.innerHTML = `<div class="mono tiny ink">PROCESSO // ${pid}</div><h4 data-noi18n>${esc(d.name)}</h4>
      ${d.ver && (d.ver.desc || d.ver.company) ? `<div class="small" data-noi18n>${esc(d.ver.desc || '')}${d.ver.company ? ' · ' + esc(d.ver.company) : ''}${d.ver.version ? ' · v' + esc(d.ver.version) : ''}</div>` : ''}
      <div style="margin:8px 0">${sg ? `<span class="chip ${sg[0]}">${sg[1]}</span> ${d.sig.signer ? `<span class="tiny" data-noi18n>${esc(d.sig.signer)}</span>` : ''}` : '<span class="chip">sem arquivo</span>'} ${d.suspended ? '<span class="chip d2">suspenso</span>' : ''} ${prot ? '<span class="chip">protegido</span>' : ''}</div>
      <div class="kv">caminho: <b data-noi18n>${esc(d.path || '—')}</b><br>linha de comando: <b data-noi18n>${esc(d.cmd || '—')}</b><br>usuário: <b data-noi18n>${esc(d.owner || '—')}</b><br>
      pai: ${d.parent ? `<span class="link" data-goto="${d.parent.pid}" data-noi18n>${esc(d.parent.name)} (${d.parent.pid})</span>` : '<b>—</b>'}<br>
      iniciado: <b>${d.start ? fmtDate(Date.parse(d.start)) : '—'}</b> · tempo de CPU: <b>${d.cpuSec != null ? d.cpuSec.toFixed(1) + ' s' : '—'}</b><br>
      threads: <b>${d.threads}</b> · handles: <b>${fmtNum(d.handles)}</b> · memória: <b>${fmtBytes(d.mem)}</b> · privada: <b>${fmtBytes(d.priv)}</b><br>
      prioridade: <b>${esc((PRIO.find(x => x[0] === d.priority) || [0, d.priority || '—'])[1])}</b></div>
      ${(d.children || []).length ? `<div class="group-title">Filhos</div><div class="tiny">${d.children.map(c => `<span class="link" data-goto="${c.pid}" data-noi18n>${esc(c.name)} (${c.pid})</span>`).join(' · ')}</div>` : ''}
      ${(d.services || []).length ? `<div class="group-title">Serviços dentro dele</div><div class="tiny" data-noi18n>${d.services.map(x => esc(x.display || x.name)).join(' · ')}</div>` : ''}
      <div class="group-title">Rede</div><div class="tiny">${tcp.length} conexões TCP · ${d.udp || 0} portas UDP</div>
      ${tcp.length ? `<div class="list" style="max-height:160px;overflow:auto;margin-top:6px">${tcp.slice(0, 60).map(c => `<div class="row" style="grid-template-columns:1fr 1fr 80px"><span class="tiny" data-noi18n>${esc(c.local)}</span><span class="tiny" data-noi18n>${esc(c.remote)}</span><span class="tiny dim" data-noi18n>${esc(c.state)}</span></div>`).join('')}</div>` : ''}
      <div class="group-title">Ações</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn sm dark" data-x="kill" ${prot ? 'disabled' : ''}>Finalizar</button><button class="btn sm dark" data-x="tree" ${prot ? 'disabled' : ''}>Finalizar árvore</button>
        <button class="btn sm ghost" data-x="susp" ${prot ? 'disabled' : ''}>${d.suspended ? 'Retomar' : 'Suspender'}</button>
        <select class="field" data-x="prio" ${prot ? 'disabled' : ''} style="width:auto">${PRIO.map(([v, n]) => `<option value="${v}" ${d.priority === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
        ${d.path ? '<button class="btn sm ghost" data-x="open">Abrir local</button><button class="btn sm ghost" data-x="fw">Bloquear internet</button>' : ''}
        <button class="btn sm ghost" data-x="web">Pesquisar na web</button></div>`;
    $$('[data-goto]', pv).forEach(g => g.onclick = () => { focus = +g.dataset.goto; draw(); });
    const act = async (fn, ok) => { try { await fn(); if (ok) toast(ok); } catch (e) { toast(e.message, true); } setTimeout(load, 500); };
    const X = k => $(`[data-x="${k}"]`, pv);
    X('kill').onclick = async () => { if (await confirmDlg('Finalizar ' + esc(d.name) + '?', '<p>Trabalho não salvo nele será perdido.</p>', 'Finalizar')) act(() => api('proc:kill', [pid]), 'Finalizado'); };
    X('tree').onclick = async () => { if (await confirmDlg('Finalizar a árvore?', `<p>${esc(d.name)} e todos os processos filhos dele.</p>`, 'Finalizar')) act(() => api('procx:killTree', pid), 'Árvore finalizada'); };
    X('susp').onclick = () => act(() => api('procx:suspend', pid, !d.suspended), d.suspended ? 'Retomado' : 'Suspenso — ele congela até você retomar');
    X('prio').onchange = e => act(() => api('procx:priority', pid, e.target.value), 'Prioridade alterada');
    if (X('open')) X('open').onclick = () => api('reveal', d.path);
    if (X('fw')) X('fw').onclick = async () => { if (await confirmDlg('Bloquear a internet?', `<p>Cria regras no Firewall do Windows para <b data-noi18n>${esc(d.path)}</b>. Dá para liberar depois na carta The Web.</p>`, 'Bloquear')) act(() => api('fw:block', d.path, true), 'Internet bloqueada para ' + d.name); };
    X('web').onclick = () => api('openExternal', 'https://duckduckgo.com/?q=' + encodeURIComponent((d.name || '') + ' processo'));
  };
  const foot = () => {
    ctx.setFoot(`<div class="sum"><b>${sel.size}</b> selecionados <span class="dim">— trabalho não salvo nesses programas será perdido</span></div><button class="btn big dark" id="e-kill" ${sel.size ? '' : 'disabled'}>Finalizar</button>`);
    $('#e-kill').onclick = async () => {
      const names = procs.filter(p => sel.has(p.pid)).map(p => `${p.name} (${p.pid})`);
      if (!await confirmDlg('Decretar o fim?', `<p>Finalizar à força:</p><div class="term-box" style="min-height:0;margin-top:8px">${names.map(esc).join('\n')}</div>`, 'Finalizar')) return;
      const n = await api('proc:kill', [...sel]); autopsy('end', { n: +n || 0, survivors: Math.max(0, sel.size - (+n || 0)) }); sel.clear(); setTimeout(load, 600);
    };
  };
  $('#e-q').oninput = e => { q = e.target.value.toLowerCase(); draw(); };
  $('#e-ref').onclick = load;
  $('#e-tree').onclick = e => { treeMode = !treeMode; e.target.classList.toggle('on', treeMode); load(); };
  $('#e-auto').onclick = e => { auto = !auto; e.target.classList.toggle('on', auto); clearInterval(timer); if (auto) timer = setInterval(load, 5000); };
  scanningView(ctx.body, 'Observando processos'); load();
  return () => clearInterval(timer);
};

// ---------- Rede por processo (THE END) ----------
function netView(ctx) {
  let rows = [], q = '', blocked = [];
  ctx.sub.innerHTML = `<input class="field searchbox" placeholder="buscar programa ou endereço..." id="n-q"><button class="btn ghost" id="n-ref">Atualizar</button>`;
  const load = async () => {
    scanningView(ctx.body, 'Escutando a rede');
    try { [rows, blocked] = await Promise.all([api('procx:net'), api('fw:apps').catch(() => [])]); } catch (e) { toast(e.message, true); return; }
    draw();
  };
  const draw = () => {
    const isBlocked = p => p && blocked.some(b => b.program && b.program.toLowerCase() === p.toLowerCase());
    const groups = new Map();
    for (const r of rows) { if (q && !(r.name + ' ' + r.remote + ' ' + r.local).toLowerCase().includes(q)) continue; const k = r.pid; if (!groups.has(k)) groups.set(k, { pid: r.pid, name: r.name, path: r.path, list: [] }); groups.get(k).list.push(r); }
    const g = [...groups.values()].sort((a, b) => b.list.filter(x => x.state === 'Established').length - a.list.filter(x => x.state === 'Established').length || b.list.length - a.list.length);
    ctx.body.innerHTML = `<p class="small" style="margin-bottom:10px">Quem está usando a rede agora — conexões TCP e portas UDP de cada processo, como a aba Rede do System Informer. "Bloquear" cria regras no Firewall do Windows (ideia do simplewall).</p>
      ${g.map(x => { const est = x.list.filter(c => c.state === 'Established').length; return `<details class="netg"><summary><b data-noi18n>${esc(x.name || 'pid ' + x.pid)}</b> <span class="tiny dim">pid ${x.pid}</span> <span class="chip">${est} ativas</span> <span class="chip">${x.list.length} no total</span>
        ${x.path ? (isBlocked(x.path) ? `<span class="chip d2">bloqueado</span> <button class="btn sm ghost" data-unb="${esc(x.path)}">Liberar</button>` : `<button class="btn sm ghost" data-blk="${esc(x.path)}">Bloquear internet</button>`) : ''}</summary>
        <div class="list" style="margin:6px 0 10px">${x.list.slice(0, 80).map(c => `<div class="row" style="grid-template-columns:50px 1fr 1fr 100px"><span class="tiny">${c.proto}</span><span class="tiny" data-noi18n>${esc(c.local)}</span><span class="tiny" data-noi18n>${esc(c.remote || '—')}</span><span class="tiny dim" data-noi18n>${esc(c.state)}</span></div>`).join('')}</div></details>`; }).join('') || '<div class="dim">nenhuma conexão</div>'}`;
    $$('[data-blk]', ctx.body).forEach(b => b.onclick = async (e) => { e.preventDefault(); if (!await confirmDlg('Bloquear a internet?', `<p data-noi18n>${esc(b.dataset.blk)}</p>`, 'Bloquear')) return; try { await api('fw:block', b.dataset.blk, true); toast('Bloqueado'); load(); } catch (er) { toast(er.message, true); } });
    $$('[data-unb]', ctx.body).forEach(b => b.onclick = async (e) => { e.preventDefault(); try { await api('fw:block', b.dataset.unb, false); toast('Liberado'); load(); } catch (er) { toast(er.message, true); } });
  };
  $('#n-q').oninput = e => { q = e.target.value.toLowerCase(); draw(); };
  $('#n-ref').onclick = load;
  load();
  return () => {};
}

// ---------- Ceifador (auto-limpeza de processos) ----------
const REAP_CATS = [
  ['ms', 'Apps da Microsoft em segundo plano', 'Vincular ao Celular, Widgets, Game Bar, Skype, Fotos, Clipchamp, Copilot... quando estão rodando sem janela.'],
  ['edge', 'Edge escondido', 'Processos do Edge que ficam vivos depois que você fecha todas as janelas (o WebView2 dos outros apps nunca é tocado).'],
  ['updaters', 'Atualizadores e auxiliares', 'Java Update, Google/Adobe/Brave Update, Creative Cloud, iTunes Helper, NVIDIA Share... Eles voltam quando precisam.'],
  ['launchers', 'Launchers de jogos ociosos', 'Epic, EA, Battle.net, Riot, Ubisoft, GOG, Rockstar — só quando nenhum jogo está aberto (nunca durante o jogo).'],
];
function reaperView(ctx) {
  const R = () => STATE.cfg.reaper;
  const save = async (patch) => { STATE.cfg.reaper = await api('reap:cfg', { ...R(), ...patch }); };
  let plan = null, sel = new Set();
  const opt = (v, list, unit) => list.map(x => `<option value="${x}" ${+v === x ? 'selected' : ''}>${x} ${unit}</option>`).join('');
  const draw = () => {
    const r = R();
    ctx.body.innerHTML = `<div class="stat-big" style="grid-template-columns:repeat(3,1fr)">
        <div class="stat"><div class="k">CEIFADOR</div><div class="v" style="font-size:38px">${r.auto ? 'AUTOMÁTICO' : 'MANUAL'}</div><div class="s">${r.auto ? 'a cada ' + r.every + ' min, também com a janela fechada' : 'só quando você mandar'}</div></div>
        <div class="stat"><div class="k">CEIFADOS NO TOTAL</div><div class="v" style="font-size:38px">${fmtNum(STATE.cfg.stats?.reaped || 0)}</div><div class="s">processos inúteis</div></div>
        <div class="stat"><div class="k">REGRAS ATIVAS</div><div class="v" style="font-size:38px">${Object.values(r.cats).filter(Boolean).length + (r.idleApps.on ? 1 : 0) + (r.idleBg.on ? 1 : 0) + (r.always.length ? 1 : 0)}</div><div class="s">${r.always.length} na lista de ceifa · ${r.never.length} protegidos</div></div></div>
      <div class="tw" style="border-width:2px"><div><h4>Ceifador automático</h4><p>Roda sozinho no intervalo escolhido, mesmo com o app na bandeja. Nunca toca em processos do sistema, antivírus, drivers, sincronização (OneDrive, Dropbox), players de mídia, Discord, Steam nem no programa que está na sua frente.</p></div>
        <select class="field" id="rp-every">${opt(r.every, [5, 10, 15, 30, 60], 'min')}</select><div class="toggle ${r.auto ? 'on' : ''}" id="rp-auto"></div></div>
      <div class="group-title">O que ceifar</div>
      ${REAP_CATS.map(([k, n, d]) => `<div class="tw"><div><h4>${n} ${dangerChip(k === 'launchers' ? 1 : 0)}</h4><p>${d}</p></div><span></span><div class="toggle ${r.cats[k] ? 'on' : ''}" data-rc="${k}"></div></div>`).join('')}
      <div class="tw"><div><h4>Apps com janela parados há muito tempo ${dangerChip(1)}</h4><p>Programas abertos que não usam CPU há esse tempo (e não estão na sua frente). O fechamento é educado: o app recebe o pedido de fechar e pode perguntar se você quer salvar.</p></div>
        <select class="field" id="rp-imin">${opt(r.idleApps.min, [30, 60, 120, 240, 480], 'min')}</select><div class="toggle ${r.idleApps.on ? 'on' : ''}" id="rp-iapps"></div></div>
      <div class="tw"><div><h4>Segundo plano ocioso e pesado ${dangerChip(2)}</h4><p>Programas sem janela, fora do Windows, parados há esse tempo e usando mais RAM que o limite. Pode fechar apps de bandeja que você queria — confira a lista abaixo e proteja o que usa.</p></div>
        <span style="display:flex;gap:4px"><select class="field" id="rp-bmin">${opt(r.idleBg.min, [15, 30, 60, 120], 'min')}</select><select class="field" id="rp-bmb">${opt(r.idleBg.mb, [50, 100, 150, 300, 500], 'MB')}</select></span><div class="toggle ${r.idleBg.on ? 'on' : ''}" id="rp-ibg"></div></div>
      <div class="group-title">Suas listas</div>
      <div class="grid-actions" style="grid-template-columns:1fr 1fr">
        <div class="act"><h4>Sempre ceifar</h4><p>Nomes de processo que nunca valem a pena (quando estão sem janela).</p><div class="chips" id="rp-al">${r.always.map((n, i) => `<span class="chip">${esc(n)} <a data-dal="${i}">×</a></span>`).join('') || '<span class="tiny dim">vazio</span>'}</div><input class="field" id="rp-aladd" placeholder="ex: AdobeARM"></div>
        <div class="act"><h4>Nunca ceifar</h4><p>Protegidos por você, mesmo que caiam em alguma regra.</p><div class="chips" id="rp-nv">${r.never.map((n, i) => `<span class="chip">${esc(n)} <a data-dnv="${i}">×</a></span>`).join('') || '<span class="tiny dim">vazio</span>'}</div><input class="field" id="rp-nvadd" placeholder="ex: Teams"></div></div>
      <div class="group-title">Agora</div>
      <p class="small" style="margin-bottom:10px">O tempo parado é medido enquanto o Day of Judgement está aberto (ou na bandeja)${plan ? ` — observando há <b>${plan.tracked}</b> min` : ''}.</p>
      <div id="rp-plan"><button class="btn" id="rp-look">Ver o que seria ceifado agora</button></div>
      <div id="rp-bg"></div><div id="rp-hist"></div>`;
    $('#rp-auto').onclick = async () => { await save({ auto: !R().auto }); draw(); toast(R().auto ? 'Ceifador automático armado' : 'Ceifador automático desligado'); };
    $('#rp-every').onchange = e => save({ every: +e.target.value }).then(draw);
    $$('[data-rc]', ctx.body).forEach(t => t.onclick = async () => { await save({ cats: { ...R().cats, [t.dataset.rc]: !R().cats[t.dataset.rc] } }); draw(); });
    $('#rp-iapps').onclick = async () => { await save({ idleApps: { ...R().idleApps, on: !R().idleApps.on } }); draw(); };
    $('#rp-imin').onchange = e => save({ idleApps: { ...R().idleApps, min: +e.target.value } });
    $('#rp-ibg').onclick = async () => { if (!R().idleBg.on && !await confirmDlg('Ligar a regra de segundo plano?', '<p>Programas sem janela parados e pesados serão finalizados. Proteja na lista "Nunca ceifar" os apps de bandeja que você usa (chat, VPN, backup, etc.).</p>', 'Ligar', false)) return; await save({ idleBg: { ...R().idleBg, on: !R().idleBg.on } }); draw(); };
    $('#rp-bmin').onchange = e => save({ idleBg: { ...R().idleBg, min: +e.target.value } });
    $('#rp-bmb').onchange = e => save({ idleBg: { ...R().idleBg, mb: +e.target.value } });
    const addTo = (k, v) => { v = v.trim().replace(/\.exe$/i, ''); if (!v) return; const l = [...R()[k]]; if (!l.some(x => x.toLowerCase() === v.toLowerCase())) l.push(v); save({ [k]: l }).then(draw); };
    $('#rp-aladd').onkeydown = e => { if (e.key === 'Enter') addTo('always', e.target.value); };
    $('#rp-nvadd').onkeydown = e => { if (e.key === 'Enter') addTo('never', e.target.value); };
    $$('[data-dal]', ctx.body).forEach(a => a.onclick = () => { const l = [...R().always]; l.splice(+a.dataset.dal, 1); save({ always: l }).then(draw); });
    $$('[data-dnv]', ctx.body).forEach(a => a.onclick = () => { const l = [...R().never]; l.splice(+a.dataset.dnv, 1); save({ never: l }).then(draw); });
    $('#rp-look').onclick = look;
    if (plan) paintPlan();
    history();
  };
  const look = async () => {
    const box = $('#rp-plan'); box.innerHTML = '<div class="progress"><i></i></div>';
    try { plan = await api('reap:plan'); } catch (e) { box.innerHTML = `<div class="out">${esc(e.message)}</div>`; return; }
    sel = new Set(plan.candidates.map(c => c.pid)); paintPlan();
  };
  const paintPlan = () => {
    const box = $('#rp-plan'); const c = plan.candidates;
    box.innerHTML = c.length ? `<div class="list"><div class="row head" style="grid-template-columns:18px 1fr 1.2fr 80px 90px"><span></span><span>processo</span><span>motivo</span><span>ação</span><span class="r">memória</span></div>
      ${c.map(x => `<div class="row" style="grid-template-columns:18px 1fr 1.2fr 80px 90px"><input type="checkbox" class="ck" data-rp="${x.pid}" ${sel.has(x.pid) ? 'checked' : ''}><span class="nm"><b>${esc(x.name)}</b> <span class="tiny dim">${x.pid}</span></span><span class="small">${esc(x.reason)}</span><span class="chip ${x.action === 'close' ? '' : 'caution'}">${x.action === 'close' ? 'fechar' : 'finalizar'}</span><span class="sz">${fmtBytes(x.mem)}</span></div>`).join('')}</div>
      <div style="display:flex;gap:8px;margin-top:10px"><button class="btn dark" id="rp-go">Ceifar selecionados</button><button class="btn ghost" id="rp-re">Olhar de novo</button></div>`
      : `<div class="term-box" style="min-height:0">> nada para ceifar com as regras atuais.</div><button class="btn ghost" id="rp-re" style="margin-top:8px">Olhar de novo</button>`;
    $$('[data-rp]', box).forEach(k => k.onchange = () => k.checked ? sel.add(+k.dataset.rp) : sel.delete(+k.dataset.rp));
    $('#rp-re').onclick = look;
    if ($('#rp-go')) $('#rp-go').onclick = async () => {
      const cands = c.filter(x => sel.has(x.pid)); if (!cands.length) return;
      const r = await api('reap:run', cands).catch(e => { toast(e.message, true); return null; });
      if (r) { STATE.cfg = await api('cfg:get'); autopsy('reap', { n: r.killed + r.closed, bytes: r.freed, survivors: r.failed, extra: cands.map(x => x.name) }); plan = null; draw(); }
    };
    const bg = $('#rp-bg');
    bg.innerHTML = plan.background.length ? `<div class="group-title">Rodando em segundo plano (sem janela)</div><p class="small" style="margin-bottom:8px">Marque o que nunca vale a pena e o que deve ser protegido. Programas do Windows e protegidos de fábrica não aparecem aqui.</p>
      <div class="list"><div class="row head" style="grid-template-columns:1fr 90px 90px 200px"><span>processo</span><span class="r">parado</span><span class="r">memória</span><span></span></div>
      ${plan.background.map(x => `<div class="row" style="grid-template-columns:1fr 90px 90px 200px"><span class="nm"><b>${esc(x.name)}</b>${x.marked ? ' <span class="chip caution">na lista</span>' : ''}<br><span class="tiny dim">${esc(x.path)}</span></span><span class="r tiny">${x.idle} min</span><span class="sz">${fmtBytes(x.mem)}</span><span class="r" style="display:flex;gap:4px;justify-content:flex-end"><button class="btn sm ghost" data-al="${esc(x.name)}">Sempre ceifar</button><button class="btn sm ghost" data-nv="${esc(x.name)}">Proteger</button></span></div>`).join('')}</div>` : '';
    $$('[data-al]', bg).forEach(b => b.onclick = () => { addTo('always', b.dataset.al); });
    $$('[data-nv]', bg).forEach(b => b.onclick = () => { addTo('never', b.dataset.nv); });
    function addTo(k, v) { const l = [...R()[k]]; if (!l.includes(v)) l.push(v); const o = k === 'always' ? 'never' : 'always'; save({ [k]: l, [o]: R()[o].filter(x => x !== v) }).then(() => { toast(v + (k === 'always' ? ' → lista de ceifa' : ' → protegido')); draw(); }); }
  };
  const history = async () => {
    const h = await api('reap:history').catch(() => []); if (!h.length) return;
    $('#rp-hist').innerHTML = `<div class="group-title">Últimas ceifas</div><div class="list">${h.slice(0, 15).map(x => `<div class="row" style="grid-template-columns:120px 1fr 90px"><span class="tiny">${fmtDate(x.at)}</span><span class="small">${esc(x.names.join(', '))}</span><span class="sz">${fmtBytes(x.freed)}</span></div>`).join('')}</div>`;
  };
  draw();
  const off = on('reaped', () => { api('cfg:get').then(c => { STATE.cfg = c; if (!plan) draw(); }); });
  return off;
}

MODULES.end = (ctx) => {
  let tab = 'proc', clean = null;
  ctx.tools.innerHTML = `<div class="tabs"><button data-t="proc" class="on">Processos agora</button><button data-t="net">Rede</button><button data-t="reap">Ceifador automático</button><button data-t="tw">Menos processos</button></div><span id="e-sub" style="display:flex;gap:8px;align-items:center"></span>`;
  ctx.sub = $('#e-sub');
  const go = () => {
    if (typeof clean === 'function') clean(); clean = null; ctx.sub.innerHTML = ''; ctx.setFoot('');
    if (tab === 'proc') clean = procView(ctx);
    else if (tab === 'net') clean = netView(ctx);
    else if (tab === 'reap') clean = reaperView(ctx);
    else { ctx.body.innerHTML = `<p class="small" style="margin-bottom:12px">Ajustes que diminuem de vez quantos processos ficam rodando — o oposto de ficar finalizando um por um. Inclui as dicas do vídeo do iGust sobre reduzir processos (agrupar o svchost, cortar apps em segundo plano).</p><div id="e-tw"></div>`; catalogView($('#e-tw'), 'end'); }
  };
  $$('[data-t]', ctx.tools).forEach(b => b.onclick = () => { tab = b.dataset.t; $$('[data-t]', ctx.tools).forEach(x => x.classList.toggle('on', x === b)); go(); });
  go();
  return () => { if (typeof clean === 'function') clean(); };
};

// ============ 07 THE BURIED ============
MODULES.buried = (ctx) => {
  let items = [], sel = new Set();
  ctx.tools.innerHTML = `<button class="btn ghost" id="b-ref">Atualizar</button><button class="btn dark" id="b-empty">Esvaziar tudo</button>`;
  const load = async () => {
    scanningView(ctx.body, 'Exumando', 'lendo a Lixeira...'); sel.clear();
    try { items = await api('recycle:list'); } catch (e) { toast(e.message, true); return; }
    if (!items.length) { emptyView(ctx.body, 'Nada enterrado.', 'A Lixeira está vazia.'); ctx.setFoot(''); return; }
    draw();
  };
  const draw = () => {
    const tot = items.reduce((a, i) => a + i.size, 0);
    ctx.body.innerHTML = `<p class="small" style="margin-bottom:10px">${items.length} itens · ${fmtBytes(tot)} enterrados.</p>
      <div class="list"><div class="row head" style="grid-template-columns:18px 1fr 1fr 120px 80px"><span><input type="checkbox" class="ck" id="b-all"></span><span>nome</span><span>local original</span><span>apagado em</span><span class="r">tamanho</span></div>
      ${items.map((i, n) => `<div class="row" style="grid-template-columns:18px 1fr 1fr 120px 80px"><input type="checkbox" class="ck" data-n="${n}" ${sel.has(n) ? 'checked' : ''}><span class="nm">${i.dir ? '▸ ' : ''}<b>${esc(i.name)}</b></span><span class="path">${esc(i.from)}</span><span class="tiny">${esc(i.date)}</span><span class="sz">${i.dir ? '—' : fmtBytes(i.size)}</span></div>`).join('')}</div>`;
    $$('.ck[data-n]', ctx.body).forEach(k => k.onchange = () => { const n = +k.dataset.n; k.checked ? sel.add(n) : sel.delete(n); foot(); });
    $('#b-all').onchange = e => { sel = e.target.checked ? new Set(items.map((_, i) => i)) : new Set(); draw(); };
    foot();
  };
  const foot = () => {
    ctx.setFoot(`<div class="sum"><b>${sel.size}</b> selecionados</div><div style="display:flex;gap:8px"><button class="btn ghost" id="b-res" ${sel.size ? '' : 'disabled'}>Desenterrar (restaurar)</button><button class="btn dark" id="b-del" ${sel.size ? '' : 'disabled'}>Destruir de vez</button></div>`);
    const act = async (action) => {
      const chosen = [...sel].map(n => items[n]);
      if (action === 'delete' && !await confirmDlg('Destruir de vez?', `<p>${chosen.length} itens serão apagados permanentemente. Isso não pode ser desfeito.</p>`, 'Destruir')) return;
      try { const r = await api('recycle:action', chosen, action); if (action === 'restore') toast(`${r.ok} desenterrados${r.fail ? `, ${r.fail} falharam` : ''}`); else autopsy('buried', { n: r.ok, bytes: chosen.reduce((a, i) => a + (i.size || 0), 0), survivors: r.fail }); } catch (e) { toast(e.message, true); }
      load();
    };
    $('#b-res').onclick = () => act('restore'); $('#b-del').onclick = () => act('delete');
  };
  $('#b-ref').onclick = load;
  $('#b-empty').onclick = async () => { if (!await confirmDlg('Esvaziar a Lixeira?', '<p>Tudo que está na Lixeira (de todas as unidades) será apagado permanentemente.</p>', 'Esvaziar')) return; const nItems = items.length, bItems = items.reduce((a, i) => a + (i.size || 0), 0); await api('recycle:empty'); tlog('ok', 'lixeira esvaziada'); autopsy('buried', { n: nItems, bytes: bItems }); load(); };
  load();
};

// ============ 08 THE LONELY ============
MODULES.lonely = (ctx) => {
  let root = STATE.env.home, groups = [], sel = new Map();
  ctx.tools.innerHTML = `<input class="field" style="width:280px" id="l-root" value="${esc(root)}"><button class="btn ghost" id="l-pick">Escolher</button>
    <select class="field" id="l-min"><option value="1048576">≥ 1 MB</option><option value="10485760" selected>≥ 10 MB</option><option value="104857600">≥ 100 MB</option><option value="1024">≥ 1 KB</option></select><button class="btn" id="l-go">Procurar</button>`;
  emptyView(ctx.body, 'Ninguém está sozinho?', 'Procura arquivos com conteúdo idêntico (comparação real por hash, não só pelo nome).<br>Ideal para Downloads, Imagens, Vídeos e Documentos. Pastas do sistema, AppData, jogos, projetos de código e arquivos de programa (.dll, .exe, .pak...) são ignorados.');
  const offP = on('progress', p => { if (p.scope !== 'lonely') return; const m = $('#sc-msg', ctx.body), c = $('#sc-cur', ctx.body); if (m) m.textContent = p.phase === 'listando' ? `${fmtNum(p.n)} arquivos candidatos` : `comparando ${fmtNum(p.n)} / ${fmtNum(p.total)} grupos`; if (c && p.current) c.textContent = p.current; });
  const go = async () => {
    root = $('#l-root').value.trim(); if (!root) return;
    scanningView(ctx.body, 'Procurando gêmeos', 'listando...'); ctx.setFoot(''); sel.clear();
    const cb = h('<button class="btn ghost" style="margin-top:14px">Cancelar</button>'); cb.onclick = () => api('disk:cancel'); $('.scanning', ctx.body).append(cb);
    try { groups = await api('disk:dups', root, +$('#l-min').value); } catch (e) { toast(e.message, true); return; }
    if (!groups.length) { emptyView(ctx.body, 'Todos são únicos.', 'Nenhum duplicado encontrado nesse tamanho mínimo.'); return; }
    groups.forEach(g => g.files.forEach((f, i) => { if (i > 0 && f.level !== 'blocked') sel.set(f.p, f); }));
    draw();
  };
  const draw = () => {
    const waste = groups.reduce((a, g) => a + g.size * (g.files.length - 1), 0);
    ctx.body.innerHTML = `<div class="split" style="margin:-18px -24px;height:calc(100% + 36px)"><div style="padding:18px 24px">
      <p class="small" style="margin-bottom:12px">${groups.length} grupos · <b class="ink">${fmtBytes(waste)}</b> desperdiçados. Por padrão o mais antigo de cada grupo sobrevive.</p>
      ${groups.slice(0, 300).map((g, gi) => `<div class="dup"><div class="dh"><span>${g.files.length} CÓPIAS · ${fmtBytes(g.size)} CADA</span><span>desperdício ${fmtBytes(g.size * (g.files.length - 1))}</span></div>
        ${g.files.map((f, fi) => `<div class="row click" data-g="${gi}" data-f="${fi}" style="grid-template-columns:18px 1fr 120px"><input type="checkbox" class="ck" ${sel.has(f.p) ? 'checked' : ''} ${f.level === 'blocked' ? 'disabled' : ''}><span class="nm"><b>${esc(f.name)}</b> ${fi === 0 ? '<span class="chip">original?</span>' : ''}<br><span class="tiny dim">${esc(f.p)}</span></span><span class="tiny r">${fmtDate(f.mtime)}</span></div>`).join('')}</div>`).join('')}
      </div><div class="pv" id="l-pv"><div class="empty-state" style="padding:30px 0"><div class="big" style="font-size:34px">Preview</div>clique em um arquivo</div></div></div>`;
    $$('.row[data-g]', ctx.body).forEach(r => {
      const f = groups[+r.dataset.g].files[+r.dataset.f]; const ck = $('.ck', r);
      ck.onclick = e => { e.stopPropagation(); ck.checked ? sel.set(f.p, f) : sel.delete(f.p); foot(); };
      r.onclick = () => { $$('.row.sel', ctx.body).forEach(x => x.classList.remove('sel')); r.classList.add('sel'); renderPeek($('#l-pv'), f.p); };
    });
    foot();
  };
  const foot = () => {
    const tot = [...sel.values()].reduce((a, f) => a + f.size, 0);
    // impede apagar todas as cópias de um grupo
    const orphan = groups.some(g => g.files.every(f => sel.has(f.p)));
    ctx.setFoot(`<div class="sum">selecionado: <b>${fmtBytes(tot)}</b> <span class="dim">${sel.size} arquivos → Lixeira${orphan ? ' · <b style="background:#000;color:#fff;padding:0 4px;font-size:11px">! algum grupo ficaria sem nenhuma cópia</b>' : ''}</span></div><button class="btn big" id="l-trash" ${sel.size && !orphan ? '' : 'disabled'}>Enviar duplicados à lixeira</button>`);
    $('#l-trash').onclick = async () => {
      if (!await confirmDlg('Separar os gêmeos?', `<p>${sel.size} cópias (${fmtBytes(tot)}) vão para a Lixeira. Pelo menos uma cópia de cada arquivo continua no lugar.</p>`, 'Enviar')) return;
      const r = await api('disk:trash', [...sel.keys()], true);
      autopsy('lonely', { n: r.ok.length, bytes: r.ok.reduce((a, p) => a + (sel.get(p)?.size || 0), 0), survivors: r.failed.length });
      const gone = new Set(r.ok.map(x => x.toLowerCase()));
      groups = groups.map(g => ({ ...g, files: g.files.filter(f => !gone.has(f.p.toLowerCase())) })).filter(g => g.files.length > 1);
      sel.clear(); groups.length ? draw() : emptyView(ctx.body, 'Todos são únicos.', 'Duplicados enviados à Lixeira.');
    };
  };
  $('#l-pick').onclick = async () => { const p = await api('pickFolder'); if (p) $('#l-root').value = p; };
  $('#l-go').onclick = go;
  return () => { offP(); api('disk:cancel').catch(() => {}); };
};

// ============ 09 THE DESOLATION ============
MODULES.desolation = (ctx) => {
  const SR = STATE.env.sysroot || 'C:\\Windows';
  const old = STATE.env.drive + 'Windows.old';
  ctx.body.innerHTML = `<div class="grid-actions">
      <div class="act"><h4>Cache do Windows Update</h4><p>Instaladores de atualizações já aplicadas (SoftwareDistribution\\Download). O Windows baixa de novo se precisar.</p><div class="meta" id="ds-wu">medindo...</div><button class="btn sm" data-a="wuclean">Limpar</button></div>
      <div class="act"><h4>Otimização de Entrega</h4><p>Cache de atualizações compartilhadas com outros PCs.</p><div class="meta">—</div><button class="btn sm" data-a="doclean">Limpar</button></div>
      <div class="act"><h4>Repositório de componentes</h4><p>WinSxS: versões antigas de componentes substituídos por atualizações. A limpeza é feita pelo próprio DISM (seguro).</p><div style="display:flex;gap:6px"><button class="btn sm ghost" data-a="analyze">Analisar</button><button class="btn sm" data-a="compclean">Limpar</button></div></div>
      <div class="act"><h4>Windows.old</h4><p>Instalação anterior do Windows após uma atualização grande. Remova pelo Sensor de Armazenamento (precisa de permissões especiais).</p><div class="meta" id="ds-old">medindo...</div><button class="btn sm ghost" id="ds-sense">Abrir armazenamento</button></div>
      <div class="act"><h4>Pontos de restauração</h4><p>Quanto espaço as cópias de sombra ocupam.</p><button class="btn sm ghost" data-a="shadow">Ver espaço</button></div>
      <div class="act"><h4>Pacote "Windows Update: só segurança"</h4><p>Pacote do WinUtil que junta drivers fora do Windows Update, sem reinício automático e adiamentos (recursos 365 dias, qualidade 4 dias). Os itens soltos ficam na lista abaixo.</p><div style="display:flex;gap:6px"><button class="btn sm" data-wup="security">Aplicar</button><button class="btn sm ghost" data-wup="default">Padrão</button></div></div>
    </div><div id="ds-out"></div><div id="ds-tw"></div>
    <div class="group-title">Raio-X da ProgramData</div>
    <p class="small" style="margin-bottom:10px">Mede cada pasta de ProgramData e diz o que é <span class="chip k-critical">crítico</span>, <span class="chip k-important">importante</span>, <span class="chip k-cache">cache</span> ou <span class="chip k-logs">logs</span>. Caches e logs conhecidos são limpos pela carta <b>The Extinction</b> (grupo ProgramData). Pastas desconhecidas são tratadas como importantes.</p>
    <button class="btn" id="ds-xray">Radiografar ProgramData</button><div id="ds-xr" style="margin-top:12px"></div>`;
  const sb = streamBox($('#ds-out'), 300);
  const btns = $$('[data-a]', ctx.body);
  btns.forEach(b => b.onclick = async () => {
    if (['compclean', 'wuclean'].includes(b.dataset.a) && !await confirmDlg('Executar?', `<p>${b.dataset.a === 'compclean' ? 'A limpeza do repositório pode levar de 5 a 30 minutos. Não desligue o PC durante o processo.' : 'Os serviços de atualização serão parados e reiniciados.'}</p>`, 'Executar', false)) return;
    const before = b.dataset.a === 'wuclean' ? (await api('folderSize', SR + '\\SoftwareDistribution\\Download').catch(() => ({ size: 0, count: 0 }))) : null;
    await runAction(b.dataset.a, sb, btns); measure();
    if (before) { const after = await api('folderSize', SR + '\\SoftwareDistribution\\Download').catch(() => ({ size: 0, count: 0 })); autopsy('desolation', { n: Math.max(0, before.count - after.count), bytes: Math.max(0, before.size - after.size), survivors: after.count }); }
  });
  $('#ds-sense').onclick = () => api('openExternal', 'ms-settings:storagesense');
  catalogView($('#ds-tw'), 'desolation');
  $$('[data-wup]', ctx.body).forEach(b => b.onclick = () => streamModal('Windows Update: ' + b.textContent, sid => api('wu:updates', b.dataset.wup, sid)));
  const offX = on('progress', p => { if (p.scope === 'xray') { const e = $('#xr-cur'); if (e) e.textContent = p.msg; } });
  $('#ds-xray').onclick = async (e) => {
    e.target.disabled = true; const box = $('#ds-xr');
    box.innerHTML = '<div class="progress"><i></i></div><div class="mono tiny dim" id="xr-cur"></div>';
    let rows; try { rows = await api('pd:xray'); } catch (er) { box.innerHTML = `<div class="out">${esc(er.message)}</div>`; e.target.disabled = false; return; }
    const tot = rows.filter(r => r.depth === 0).reduce((a, r) => a + r.size, 0);
    const clean = rows.filter(r => (r.kind === 'cache' || r.kind === 'logs') && !rows.some(o => o !== r && r.p.toLowerCase().startsWith(o.p.toLowerCase() + '\\') && (o.kind === 'cache' || o.kind === 'logs'))).reduce((a, r) => a + r.size, 0);
    box.innerHTML = `<div class="stat-big" style="grid-template-columns:repeat(3,1fr)"><div class="stat"><div class="k">TOTAL</div><div class="v" style="font-size:40px">${fmtBytes(tot)}</div></div><div class="stat"><div class="k">CACHE + LOGS</div><div class="v" style="font-size:40px">${fmtBytes(clean)}</div><div class="s">limpável</div></div><div class="stat"><div class="k">PASTAS</div><div class="v" style="font-size:40px">${rows.length}</div></div></div>
      <div class="list"><div class="row head" style="grid-template-columns:1fr 90px 90px"><span>pasta</span><span>tipo</span><span class="r">tamanho</span></div>
      ${rows.map(r => `<div class="row" style="grid-template-columns:1fr 90px 90px;padding-left:${12 + r.depth * 22}px"><span class="nm">${r.depth ? '└ ' : ''}<b>${esc(r.rel.split('\\').pop())}</b><br><span class="tiny dim">${esc(r.note || '')}</span></span><span><span class="chip k-${r.kind}">${KIND[r.kind] || r.kind}</span></span><span class="sz">${fmtBytes(r.size)}</span></div>`).join('')}</div>`;
    e.target.disabled = false;
  };
  const measure = async () => {
    try { const r = await api('folderSize', SR + '\\SoftwareDistribution\\Download'); $('#ds-wu').textContent = fmtBytes(r.size); } catch { $('#ds-wu').textContent = '—'; }
    try { const r = await api('folderSize', old); $('#ds-old').textContent = r.count ? fmtBytes(r.size) : 'não existe'; } catch { $('#ds-old').textContent = '—'; }
  };
  measure();
  return () => { sb.off(); offX(); };
};

// ============ 10 THE SLAUGHTER ============
MODULES.slaughter = (ctx) => {
  ctx.tools.innerHTML = `<button class="btn ghost" id="s-ref">Atualizar</button><button class="btn" id="s-safe">Abater os seguros</button>`;
  const MODES = { Automatic: 'Automático', Manual: 'Manual', Disabled: 'Desativado' };
  let list = [], backup = {};
  const load = async () => {
    scanningView(ctx.body, 'Afiando a lâmina');
    try { list = await api('svc:list'); backup = await api('svc:backup'); } catch (e) { toast(e.message, true); return; }
    ctx.body.innerHTML = `<p class="small" style="margin-bottom:12px">"Manual" é o mais seguro: o serviço não inicia sozinho, mas abre se algum programa precisar. O estado original é guardado na primeira mudança.</p>
      <div class="list"><div class="row head" style="grid-template-columns:1fr 80px 80px 130px 190px"><span>serviço</span><span>risco</span><span>estado</span><span>inicialização</span><span class="r">ação</span></div>
      ${list.map((s, i) => `<div class="row" style="grid-template-columns:1fr 80px 80px 130px 190px"><span class="nm"><b>${esc(s.label)}</b> <span class="tiny dim">${esc(s.name)}</span><br><span class="tiny dim">${esc(s.desc)}</span></span>
        <span class="chip ${s.risk}">${s.risk === 'safe' ? 'seguro' : 'cuidado'}</span><span class="small">${s.status === 'Running' ? '<b class="ink">rodando</b>' : 'parado'}</span>
        <select class="field" data-i="${i}">${Object.entries(MODES).map(([k, v]) => `<option value="${k}" ${s.start === k ? 'selected' : ''}>${v}</option>`).join('')}${MODES[s.start] ? '' : `<option selected>${esc(s.start)}</option>`}</select>
        <span class="r" style="display:flex;gap:4px;justify-content:flex-end">${s.start !== s.rec ? `<button class="btn sm" data-rec="${i}">${MODES[s.rec]}</button>` : '<span class="chip on">ok</span>'}${backup[s.name] && backup[s.name] !== s.start ? `<button class="btn sm ghost" data-res="${i}">Restaurar</button>` : ''}</span></div>`).join('')}</div>`;
    $$('select[data-i]', ctx.body).forEach(e => e.onchange = () => set(list[+e.dataset.i], e.value));
    $$('[data-rec]', ctx.body).forEach(b => b.onclick = () => set(list[+b.dataset.rec], list[+b.dataset.rec].rec));
    $$('[data-res]', ctx.body).forEach(b => b.onclick = () => set(list[+b.dataset.res], backup[list[+b.dataset.res].name]));
    const tw = h('<div style="margin-top:22px"></div>'); ctx.body.append(tw); catalogView(tw, 'slaughter', { legend: false });
  };
  const set = async (s, mode, silent) => {
    try { await api('svc:set', s.name, mode, s.start); tlog('ok', `serviço ${s.name}: ${s.start} → ${mode}`); s.start = mode; } catch (e) { toast(e.message, true); }
    if (!silent) load();
  };
  $('#s-ref').onclick = load;
  $('#s-safe').onclick = async () => {
    const t = list.filter(s => s.risk === 'safe' && s.start !== s.rec);
    if (!t.length) return toast('Todos os seguros já foram abatidos.');
    if (!await confirmDlg('Abater serviços seguros?', `<div class="term-box" style="min-height:0">${t.map(s => `${esc(s.label)} → ${MODES[s.rec]}`).join('\n')}</div>`, 'Abater')) return;
    for (const s of t) await set(s, s.rec, true);
    autopsy('slaughter', { n: t.length, extra: t.map(s => `${s.label} → ${MODES[s.rec]}`) });
    load();
  };
  load();
};

// alternativas open source (vídeos do Flow de Dados + clássicos)
const ALTS = [
  { id: 'Zen-Team.Zen-Browser', name: 'Zen Browser', cat: 'Navegador', re: /google chrome|microsoft edge|opera/i, rep: 'Chrome / Edge / Opera', desc: 'Baseado no Firefox, com abas verticais e espaços de trabalho.', vid: true },
  { id: 'ImputNet.Helium', name: 'Helium', cat: 'Navegador', re: /google chrome|microsoft edge|brave/i, rep: 'Chrome / Edge', desc: 'Chromium sem rastreamento e com bloqueador de anúncios embutido.', vid: true },
  { id: 'Mozilla.Firefox', name: 'Firefox', cat: 'Navegador', re: /google chrome|microsoft edge/i, rep: 'Chrome / Edge', desc: 'O navegador open source mais estabelecido.' },
  { id: 'TheDocumentFoundation.LibreOffice', name: 'LibreOffice', cat: 'Escritório', re: /microsoft (office|365)|wps office/i, rep: 'Microsoft Office / WPS', desc: 'Pacote completo e compatível com .docx/.xlsx. (O WPS do vídeo não é open source.)', vid: true },
  { id: 'OpenShot.OpenShot', name: 'OpenShot', cat: 'Vídeo', re: /vegas|magix|filmora|capcut|clipchamp/i, rep: 'VEGAS / Filmora / CapCut', desc: 'Editor de vídeo simples e leve.', vid: true },
  { id: 'KDE.Kdenlive', name: 'Kdenlive', cat: 'Vídeo', re: /vegas|magix|premiere|filmora/i, rep: 'VEGAS / Premiere', desc: 'Editor de vídeo mais completo, com várias trilhas e efeitos.' },
  { id: 'Bitwarden.Bitwarden', name: 'Bitwarden', cat: 'Senhas', re: /lastpass|1password|dashlane|norton password/i, rep: 'LastPass / 1Password', desc: 'Gerenciador de senhas na nuvem, gratuito e auditado.', vid: true },
  { id: 'KeePassXCTeam.KeePassXC', name: 'KeePassXC', cat: 'Senhas', re: /lastpass|1password|dashlane/i, rep: 'senhas salvas no navegador', desc: 'Cofre de senhas 100% offline em um arquivo seu.', vid: true },
  { id: 'KDE.Krita', name: 'Krita', cat: 'Imagem', re: /photoshop|clip studio|paint tool sai|medibang/i, rep: 'Photoshop / Clip Studio', desc: 'Pintura digital e ilustração profissional.', vid: true },
  { id: 'GIMP.GIMP.3', name: 'GIMP', cat: 'Imagem', re: /photoshop/i, rep: 'Photoshop', desc: 'Edição e manipulação de fotos.' },
  { id: 'Inkscape.Inkscape', name: 'Inkscape', cat: 'Imagem', re: /illustrator|coreldraw/i, rep: 'Illustrator / CorelDRAW', desc: 'Desenho vetorial.' },
  { id: 'Nextcloud.NextcloudDesktop', name: 'Nextcloud', cat: 'Nuvem', re: /onedrive|google drive|dropbox/i, rep: 'OneDrive / Google Drive', desc: 'Cliente de nuvem própria (precisa de um servidor Nextcloud).', vid: true },
  { id: 'Proton.ProtonMail', name: 'Proton Mail', cat: 'E-mail', re: /outlook/i, rep: 'Outlook / Gmail', desc: 'E-mail criptografado com apps de código aberto.', vid: true },
  { id: 'Mozilla.Thunderbird', name: 'Thunderbird', cat: 'E-mail', re: /outlook/i, rep: 'Outlook', desc: 'Cliente de e-mail para qualquer conta.' },
  { id: 'Audacity.Audacity', name: 'Audacity', cat: 'Áudio', re: /audition|wavepad/i, rep: 'Audition', desc: 'Gravação e edição de áudio.' },
  { id: 'LMMS.LMMS', name: 'LMMS', cat: 'Áudio', re: /fl studio|image-line/i, rep: 'FL Studio', desc: 'Produção musical com piano roll — inspirado no FL.' },
  { id: 'VideoLAN.VLC', name: 'VLC', cat: 'Mídia', re: /kmplayer|gom player|potplayer/i, rep: 'players comerciais', desc: 'Toca qualquer formato.' },
  { id: '7zip.7zip', name: '7-Zip', cat: 'Utilitário', re: /winrar|winzip/i, rep: 'WinRAR / WinZip', desc: 'Compactador leve que abre .rar também.' },
  { id: 'VSCodium.VSCodium', name: 'VSCodium', cat: 'Código', re: /microsoft visual studio code/i, rep: 'VS Code', desc: 'O VS Code sem a telemetria da Microsoft.' },
  { id: 'qBittorrent.qBittorrent', name: 'qBittorrent', cat: 'Utilitário', re: /utorrent|bittorrent/i, rep: 'µTorrent', desc: 'Torrent sem anúncios nem mineradores.' },
  { id: 'ShareX.ShareX', name: 'ShareX', cat: 'Utilitário', re: /lightshot|snagit|gyazo/i, rep: 'Lightshot / Snagit', desc: 'Prints, gravação de tela e GIFs.' },
];
// ============ 11 THE STRANGER ============
MODULES.stranger = (ctx) => {
  let tab = 'win', apps = [], store = [], q = '', sort = { k: 'size', d: -1 };
  const bsel = new Set();
  const KINDN = { msi: 'MSI silencioso', inno: 'Inno Setup silencioso', nsis: 'NSIS silencioso', quiet: 'comando silencioso do programa', manual: 'sem modo silencioso — abre o desinstalador' };
  const bfoot = () => {
    if (tab !== 'win') return;
    ctx.setFoot(`<div class="sum"><b>${bsel.size}</b> marcados <span class="dim">— um por vez, esperando cada desinstalador terminar</span></div><div style="display:flex;gap:8px"><button class="btn ghost" id="b-clr" ${bsel.size ? '' : 'disabled'}>Limpar</button><button class="btn big dark" id="b-run" ${bsel.size ? '' : 'disabled'}>Desinstalar em massa</button></div>`);
    $('#b-clr').onclick = () => { bsel.clear(); draw(); };
    $('#b-run').onclick = bulk;
  };
  const bulk = async () => {
    const list = apps.filter(a => bsel.has(a.name)).map(a => ({ name: a.name, un: a.un, quiet: a.quiet, msi: !!a.msi, guid: a.guid, key: a.key, loc: a.loc }));
    let kinds = [];
    try { kinds = await api('uninst:analyze', list); } catch (e) { toast(e.message, true); return; }
    const silent = kinds.filter(k => k.kind !== 'manual').length;
    if (!await confirmDlg('Desinstalar ' + list.length + ' programa(s)?', `<p>${silent} de ${list.length} saem em silêncio. Os outros abrem o próprio desinstalador para você terminar.</p>
      <div class="list" style="margin:10px 0;max-height:240px;overflow:auto">${kinds.map(k => `<div class="row" style="grid-template-columns:1fr 210px"><span class="nm" data-noi18n>${esc(k.name)}</span><span class="tiny ${k.kind === 'manual' ? 'dim' : 'ink'}">${KINDN[k.kind] || k.kind}</span></div>`).join('')}</div>
      <p class="small dim">Depois dá para caçar os restos deles na aba Resquícios.</p>`, 'Desinstalar')) return;
    const r = await streamModal('Desinstalação em massa', sid => api('uninst:run', list, sid));
    const gone = (r && r.result || []).filter(x => x.gone).length;
    if (gone) await autopsy('purge', { n: gone, survivors: list.length - gone });
    bsel.clear(); apps = []; await load();
    if (gone && await confirmDlg('Caçar os restos?', `<p>${gone} programa(s) saíram. Quer procurar as pastas e entradas que eles deixaram para trás?</p>`, 'Caçar resquícios', false)) $('[data-t="left"]', ctx.tools).click();
  };
  ctx.tools.innerHTML = `<div class="tabs"><button data-t="win" class="on">Programas</button><button data-t="store">Apps da Store</button><button data-t="alt">Alternativas open source</button><button data-t="inst">Instalar (WinUtil)</button><button data-t="left">Resquícios</button><button data-t="edge">Microsoft Edge</button><button data-t="comp">Componentes</button></div><input class="field searchbox" placeholder="buscar..." id="st-q">`;
  const load = async () => {
    scanningView(ctx.body, 'Reconhecendo estranhos');
    try { if (tab === 'win' || tab === 'alt') apps = await api('apps:list'); else store = await api('apps:store'); } catch (e) { toast(e.message, true); return; }
    draw();
  };
  const fdate = d => d && d.length === 8 ? `${d.slice(6)}/${d.slice(4, 6)}/${d.slice(0, 4)}` : (d || '—');
  const draw = () => {
    if (tab === 'alt') {
      const names = apps.map(a => a.name);
      const has = re => names.filter(n => re.test(n));
      const installed = id => apps.some(a => a.name.toLowerCase().includes(ALTS.find(x => x.id === id).name.toLowerCase()));
      let l = ALTS.filter(a => !q || (a.name + a.cat + a.rep).toLowerCase().includes(q)).map(a => ({ ...a, found: has(a.re), mine: installed(a.id) }));
      l.sort((a, b) => (b.found.length > 0) - (a.found.length > 0) || a.cat.localeCompare(b.cat));
      ctx.body.innerHTML = `<p class="small" style="margin-bottom:12px">Substitutos open source para programas fechados. Os que trocam algo que <b>você tem instalado</b> aparecem primeiro. Instalação pelo winget (fonte oficial). Alternativas marcadas com <span class="chip">do vídeo</span> vêm dos vídeos do Flow de Dados.</p>
        <div class="list">${l.map(a => `<div class="row alt-row" style="grid-template-columns:1fr 200px 120px"><span class="nm"><b>${esc(a.name)}</b> <span class="chip os">open source</span> <span class="chip">${esc(a.cat)}</span> ${a.vid ? '<span class="chip">do vídeo</span>' : ''}<br><span class="tiny dim">${esc(a.desc)}</span></span>
          <span class="tiny">${a.found.length ? `<b class="ink">substitui: ${esc(a.found.slice(0, 2).join(', '))}</b>` : 'alternativa a ' + esc(a.rep)}</span>
          <span class="r">${a.mine ? '<span class="chip on">instalado</span>' : `<button class="btn sm ghost" data-alt="${esc(a.id)}">Instalar</button>`}</span></div>`).join('')}</div>`;
      $$('[data-alt]', ctx.body).forEach(b => b.onclick = () => installAlly(ALTS.find(x => x.id === b.dataset.alt)));
    } else if (tab === 'win') {
      let l = apps.filter(a => !q || (a.name + ' ' + a.pub).toLowerCase().includes(q)); l = sorter(l, sort.k, sort.d);
      ctx.body.innerHTML = `<p class="small" style="margin-bottom:10px">${apps.length} programas · ${fmtBytes(apps.reduce((a, x) => a + (x.size || 0), 0))} (tamanho informado pelos instaladores). Marque vários para desinstalar em massa e em silêncio (como o Bulk Crap Uninstaller), ou use o botão de cada um para abrir o desinstalador normal.</p>
        <div class="list"><div class="row head" style="grid-template-columns:18px 1fr 110px 90px 90px 120px"><span></span><span data-sort="name">nome</span><span data-sort="ver">versão</span><span data-sort="date">instalado</span><span class="r" data-sort="size">tamanho</span><span></span></div>
        ${l.map(a => `<div class="row" style="grid-template-columns:18px 1fr 110px 90px 90px 120px"><input type="checkbox" class="ck" data-bun="${esc(a.name)}" ${bsel.has(a.name) ? 'checked' : ''}><span class="nm"><b data-noi18n>${esc(a.name)}</b><br><span class="tiny dim" data-noi18n>${esc(a.pub)}</span></span><span class="tiny" data-noi18n>${esc(a.ver)}</span><span class="tiny">${fdate(a.date)}</span><span class="sz">${a.size ? fmtBytes(a.size) : '—'}</span><span class="r"><button class="btn sm ghost" data-un="${esc(a.name)}">Desinstalar</button></span></div>`).join('')}</div>`;
      $$('[data-un]', ctx.body).forEach(b => b.onclick = async () => {
        const a = apps.find(x => x.name === b.dataset.un);
        if (!await confirmDlg('Expulsar o estranho?', `<p>Abrir o desinstalador de <b>${esc(a.name)}</b>?</p><p class="tiny dim" style="margin-top:6px">${esc(a.un)}</p>`, 'Desinstalar')) return;
        await api('apps:uninstall', a.un); toast('Desinstalador aberto — siga as instruções dele.');
      });
      $$('[data-bun]', ctx.body).forEach(k => k.onchange = () => { k.checked ? bsel.add(k.dataset.bun) : bsel.delete(k.dataset.bun); bfoot(); });
      bfoot();
    } else {
      let l = store.filter(a => !q || a.name.toLowerCase().includes(q)); l = sorter(l, 'name', 1);
      ctx.body.innerHTML = `<p class="small" style="margin-bottom:10px">${store.length} apps da Microsoft Store removíveis (frameworks e componentes do sistema ficam de fora).</p>
        <div class="list"><div class="row head" style="grid-template-columns:1fr 140px 120px"><span>pacote</span><span>versão</span><span></span></div>
        ${l.map(a => `<div class="row" style="grid-template-columns:1fr 140px 120px"><span class="nm"><b>${esc(a.name.replace(/^Microsoft\./, '').replace(/([a-z])([A-Z])/g, '$1 $2'))}</b><br><span class="tiny dim">${esc(a.name)}</span></span><span class="tiny">${esc(a.ver)}</span><span class="r"><button class="btn sm ghost" data-rm="${esc(a.id)}">Remover</button></span></div>`).join('')}</div>`;
      $$('[data-rm]', ctx.body).forEach(b => b.onclick = async () => {
        if (!await confirmDlg('Remover app?', `<p>${esc(b.dataset.rm)}</p><p class="small" style="margin-top:6px">Pode ser reinstalado pela Microsoft Store.</p>`, 'Remover')) return;
        b.disabled = true; try { await api('apps:removeStore', b.dataset.rm); toast('App removido'); store = store.filter(s => s.id !== b.dataset.rm); draw(); } catch (e) { toast(e.message, true); b.disabled = false; }
      });
    }
    $$('[data-sort]', ctx.body).forEach(s => s.onclick = () => { sort = { k: s.dataset.sort, d: sort.k === s.dataset.sort ? -sort.d : (s.dataset.sort === 'size' ? -1 : 1) }; draw(); });
  };
  let leftClean = null;
  $$('[data-t]', ctx.tools).forEach(b => b.onclick = async () => { tab = b.dataset.t; $$('[data-t]', ctx.tools).forEach(x => x.classList.toggle('on', x === b)); ctx.setFoot('');
    if (leftClean) { leftClean(); leftClean = null; }
    if (tab === 'left') { leftClean = await leftoversView(ctx); return; }
    if (tab === 'inst') return wuAppsView(ctx, q);
    if (tab === 'edge') return edgeView(ctx);
    if (tab === 'comp') { ctx.body.innerHTML = `<p class="small" style="margin-bottom:12px">Componentes da Microsoft e de fabricantes que se instalam sozinhos. Para remover bloatware da Store, use a carta The Purge.</p><div id="st-tw"></div>`; return catalogView($('#st-tw'), 'stranger'); }
    (tab === 'store' ? store : apps).length ? draw() : load(); });
  $('#st-q').oninput = e => { q = e.target.value.toLowerCase(); if (tab === 'inst') wuAppsView(ctx, q); else if (!['left', 'edge', 'comp'].includes(tab)) draw(); };
  load();
  return () => { if (leftClean) leftClean(); };
};

// ---------- Microsoft Edge (THE STRANGER) ----------
async function edgeView(ctx) {
  scanningView(ctx.body, 'Examinando o Edge');
  let s; try { s = await api('edge:status'); } catch (e) { ctx.body.innerHTML = `<div class="out">${esc(e.message)}</div>`; return; }
  const TAME = ['n:edgeboost', 'w:WPFTweaksEdgeDebloat', 'd:DisableEdgeAI'];
  const dflt = /msedge/i.test(s.defaultProg) ? 'Microsoft Edge' : (s.defaultProg ? s.defaultProg.replace(/(URL|HTML|\.\w+)$/i, '') : '—');
  ctx.body.innerHTML = `<div class="stat-big" style="grid-template-columns:repeat(4,1fr)">
      <div class="stat"><div class="k">MICROSOFT EDGE</div><div class="v" style="font-size:34px">${s.installed ? 'VIVO' : 'MORTO'}</div><div class="s">${s.installed ? 'versão ' + esc(s.version) : s.blocked ? 'reinstalação bloqueada' : 'não encontrado'}</div></div>
      <div class="stat"><div class="k">PROCESSOS AGORA</div><div class="v" style="font-size:34px">${s.procs}</div><div class="s">msedge.exe</div></div>
      <div class="stat"><div class="k">NAVEGADOR PADRÃO</div><div class="v" style="font-size:22px;line-height:1.2">${esc(dflt)}</div></div>
      <div class="stat"><div class="k">WEBVIEW2</div><div class="v" style="font-size:34px">${s.webview2 ? 'OK' : '—'}</div><div class="s">${s.webview2 ? 'preservado sempre' : 'não instalado'}</div></div></div>
    <div class="grid-actions">
      <div class="act"><h4>Domar o Edge ${dangerChip(0)}</h4><p>Desliga o que mais irrita sem remover nada: pré-carregamento na RAM, rodar escondido depois de fechado, pop-ups, compras, barra lateral, IA e telemetria (ajustes do DoJ, WinUtil e Win11Debloat juntos).</p><button class="btn" id="eg-tame">Domar</button></div>
      <div class="act" style="border-color:var(--ink)"><h4>Exterminar o Edge ${dangerChip(3)}</h4><p>Desinstala o navegador com o próprio instalador da Microsoft, apaga os atalhos e bloqueia a reinstalação automática. O WebView2 fica — Teams, Widgets e vários launchers dependem dele.</p><button class="btn dark" id="eg-kill" ${s.installed ? '' : 'disabled'}>Exterminar o Edge</button></div>
      <div class="act"><h4>Ressuscitar o Edge</h4><p>Tira o bloqueio e instala de novo pelo winget (fonte oficial). Use se algum programa reclamar da falta dele.</p><button class="btn ghost" id="eg-back">Reinstalar</button></div></div>
    <div class="group-title">Checklist antes de exterminar</div>
    <div class="list">
      <div class="row" style="grid-template-columns:24px 1fr"><b class="ink">${s.others.length ? '✓' : '✗'}</b><span>${s.others.length ? 'Outro navegador instalado: <b>' + esc(s.others.join(', ')) + '</b>' : 'Nenhum outro navegador encontrado — instale um antes:'} ${s.others.length ? '' : `<span style="display:inline-flex;gap:6px;margin-left:8px"><button class="btn sm" data-br="Mozilla.Firefox">Firefox</button><button class="btn sm ghost" data-br="Brave.Brave">Brave</button><button class="btn sm ghost" data-br="LibreWolf.LibreWolf">LibreWolf</button></span>`}</span></div>
      <div class="row" style="grid-template-columns:24px 1fr"><b class="ink">${/msedge/i.test(s.defaultProg) ? '✗' : '✓'}</b><span>${/msedge/i.test(s.defaultProg) ? 'O Edge ainda é o navegador padrão — troque em Aplicativos padrão.' : 'O navegador padrão não é o Edge.'} <button class="btn sm ghost" id="eg-def">Aplicativos padrão</button></span></div>
      <div class="row" style="grid-template-columns:24px 1fr"><b class="ink">!</b><span class="small">Links internos do Windows (Widgets, Ajuda, pesquisa na web do Iniciar) podem pedir outro app ou não abrir. Atualizações grandes do Windows às vezes trazem o Edge de volta — é só exterminar de novo.</span></div></div>`;
  $$('[data-br]', ctx.body).forEach(b => b.onclick = () => installAlly({ name: b.textContent, id: b.dataset.br }));
  $('#eg-def').onclick = () => api('openExternal', 'ms-settings:defaultapps');
  $('#eg-tame').onclick = async () => {
    const all = await api('cat:all'); const st = await api('cat:state', TAME);
    const todo = all.filter(i => TAME.includes(i.uid) && !st[i.uid]);
    if (!todo.length) return toast('O Edge já está domado.');
    for (const it of todo) await catApply(it, true);
    toast('Edge domado: sem pré-carregamento, sem segundo plano, sem chatices.'); edgeView(ctx);
  };
  $('#eg-kill').onclick = async () => {
    if (!s.others.length && !await confirmDlg('Nenhum outro navegador!', '<p>Sem outro navegador você vai ficar sem internet no PC até instalar um (dá pelo winget/Microsoft Store). Continuar mesmo assim?</p>', 'Continuar', true)) return;
    if (!await confirmDlg('Exterminar o Microsoft Edge?', `<p>${dangerChip(3)} O navegador Edge será desinstalado e impedido de voltar sozinho.</p>
      <div class="term-box" style="min-height:0;margin-top:10px">- o WebView2 é mantido (apps continuam funcionando)
- favoritos/senhas do Edge somem junto — exporte antes se precisar
- links "microsoft-edge:" do Windows deixam de abrir
- dá para ressuscitar depois pelo botão Reinstalar</div><p class="small" style="margin-top:8px">Um ponto de restauração é criado antes.</p>`, 'Exterminar', true)) return;
    const r = await streamModal('Exterminando o Microsoft Edge', sid => api('edge:remove', sid));
    if (r && r.code === 0) autopsy('edge', { n: 1, extra: ['Microsoft Edge desinstalado', 'reinstalação bloqueada', 'WebView2 preservado'] });
    else toast('O instalador da Microsoft recusou nesta versão — use "Domar o Edge".', true);
    edgeView(ctx);
  };
  $('#eg-back').onclick = async () => { if (!await confirmDlg('Reinstalar o Edge?', '<p>Remove o bloqueio e instala pelo winget.</p>', 'Reinstalar', false)) return; await streamModal('Reinstalando o Edge', sid => api('edge:reinstall', sid)); edgeView(ctx); };
}

// ============ 12 THE WEB / 13 THE CORRUPTION ============
function actionModule(ctx, acts, note, extra) {
  ctx.body.innerHTML = `${note ? `<p class="small" style="margin-bottom:12px">${note}</p>` : ''}<div class="grid-actions">${acts.map(a => `<div class="act"><h4>${esc(a.n)} ${a.reboot ? '<span class="chip">reiniciar</span>' : ''}</h4><p>${esc(a.d)}</p><button class="btn sm ${a.ghost ? 'ghost' : ''}" data-a="${a.id}">${esc(a.b || 'Executar')}</button></div>`).join('')}</div><div id="act-out"></div>`;
  const sb = streamBox($('#act-out'), 340);
  const btns = $$('[data-a]', ctx.body);
  btns.forEach(b => b.onclick = async () => {
    const a = acts.find(x => x.id === b.dataset.a);
    if (a.confirm && !await confirmDlg(a.n + '?', `<p>${esc(a.confirm)}</p>`, 'Executar', false)) return;
    runAction(a.id, sb, btns);
  });
  if (extra) extra(ctx);
  return () => sb.off();
}
MODULES.web = (ctx) => { const cl = actionModule(ctx, [
  { id: 'flushdns', n: 'Limpar cache DNS', d: 'Resolve sites que não abrem ou abrem o endereço antigo.' },
  { id: 'renew', n: 'Renovar IP', d: 'Pede um novo endereço ao roteador. A internet cai por alguns segundos.', confirm: 'A conexão vai cair por alguns segundos.' },
  { id: 'arp', n: 'Limpar cache ARP', d: 'Ajuda quando o PC "não acha" outros aparelhos da rede.' },
  { id: 'winsock', n: 'Resetar Winsock', d: 'Conserta conexões corrompidas por VPNs ou programas antigos.', reboot: true, confirm: 'Reseta o catálogo Winsock. Será preciso reiniciar o PC.' },
  { id: 'ipreset', n: 'Resetar TCP/IP', d: 'Restaura a pilha de rede ao padrão. IPs fixos manuais são perdidos.', reboot: true, confirm: 'Configurações manuais de IP serão perdidas. Será preciso reiniciar.' },
  { id: 'ping', n: 'Teste de ping', d: 'Mede latência e perda de pacotes até Cloudflare e Google.', ghost: true, b: 'Testar' },
  { id: 'adapters', n: 'Adaptadores e DNS', d: 'Lista placas de rede, velocidade e servidores DNS.', ghost: true, b: 'Ver' },
  { id: 'ipconfig', n: 'ipconfig /all', d: 'Configuração completa de rede.', ghost: true, b: 'Ver' },
]);
  const box = h(`<div><div class="group-title">Trocar DNS (WinUtil)</div><p class="small" style="margin-bottom:10px">Aplica nos adaptadores conectados. "DHCP" volta ao DNS automático do roteador.</p><div id="dns-cur" class="small dim" style="margin-bottom:10px">lendo DNS atual...</div><div class="grid-actions" id="dns-list"></div></div>`);
  ctx.body.insertBefore(box, $('#act-out', ctx.body));
  const fw = h(`<div><div class="group-title">Firewall por programa (simplewall)</div><p class="small" style="margin-bottom:8px">Corte a internet de qualquer programa com regras no Firewall do Windows — o que o simplewall faz, sem instalar nada. Para ver quem está conectado agora, use a aba <b>Rede</b> da carta The End.</p>
    <div id="fw-st" class="small dim" style="margin-bottom:8px"></div><div id="fw-list" class="list" style="margin-bottom:8px"></div><button class="btn ghost" id="fw-add">Bloquear um programa...</button></div>`);
  ctx.body.insertBefore(fw, $('#act-out', ctx.body));
  const fwLoad = async () => {
    try {
      const [st, apps] = await Promise.all([api('fw:status'), api('fw:apps')]);
      const off = (st && st.profiles || []).filter(x => !x.on).map(x => x.name);
      $('#fw-st').innerHTML = off.length ? `<span class="chip d2">firewall desligado: ${esc(off.join(', '))}</span> as regras só funcionam com o Firewall do Windows ligado.` : '<span class="chip on">Firewall do Windows ligado</span>';
      const progs = [...new Map(apps.map(a => [a.program.toLowerCase(), a])).values()];
      $('#fw-list').innerHTML = progs.map(a => `<div class="row" style="grid-template-columns:1fr 110px"><span class="path" data-noi18n title="${esc(a.program)}">${esc(a.program)}</span><span class="r"><button class="btn sm ghost" data-fwun="${esc(a.program)}">Liberar</button></span></div>`).join('') || '<div class="row dim">nenhum programa bloqueado</div>';
      $$('[data-fwun]', fw).forEach(b => b.onclick = async () => { try { await api('fw:block', b.dataset.fwun, false); toast('Liberado'); fwLoad(); } catch (e) { toast(e.message, true); } });
    } catch (e) { $('#fw-st').textContent = e.message; }
  };
  $('#fw-add').onclick = async () => { const p = await api('pickExe'); if (!p) return; try { await api('fw:block', p, true); toast('Internet bloqueada'); fwLoad(); } catch (e) { toast(e.message, true); } };
  fwLoad();
  const tw = h('<div></div>'); ctx.body.insertBefore(tw, $('#act-out', ctx.body)); catalogView(tw, 'web');
  const cur = async () => { try { const c = await api('wu:dnsCurrent'); $('#dns-cur').innerHTML = c.map(a => `<b class="ink">${esc(a.name)}</b>: ${esc((a.dns || []).join(', ') || 'automático')}`).join(' · '); } catch { $('#dns-cur').textContent = ''; } };
  api('wu:dns').then(d => {
    const DESC = { Google: 'Rápido e estável.', Cloudflare: 'O mais rápido na maioria dos lugares, focado em privacidade.', Cloudflare_Malware: 'Cloudflare bloqueando malware.', Cloudflare_Malware_Adult: 'Cloudflare bloqueando malware e conteúdo adulto.', Open_DNS: 'OpenDNS (Cisco).', Quad9: 'Bloqueia domínios maliciosos.', AdGuard_Ads_Trackers: 'Bloqueia anúncios e rastreadores.', AdGuard_Ads_Trackers_Malware_Adult: 'AdGuard + malware + adulto.' };
    $('#dns-list').innerHTML = [['DHCP', { Primary: 'automático' }], ...Object.entries(d || {})].map(([k, v]) => `<div class="act"><h4>${esc(k.replace(/_/g, ' '))}</h4><p>${esc(DESC[k] || 'Volta ao DNS do roteador.')}<br><span class="tiny">${esc(v.Primary)}${v.Secondary ? ' · ' + esc(v.Secondary) : ''}</span></p><button class="btn sm ${k === 'DHCP' ? 'ghost' : ''}" data-dns="${esc(k)}">Usar</button></div>`).join('');
    $$('[data-dns]', box).forEach(b => b.onclick = async () => { await streamModal('DNS → ' + b.dataset.dns, sid => api('wu:dnsSet', b.dataset.dns, sid)); cur(); });
  });
  cur();
  return cl;
};
MODULES.corruption = (ctx) => actionModule(ctx, [
  { id: 'sfc', n: 'SFC /scannow', d: 'Verifica e repara arquivos protegidos do Windows. 10–20 minutos.', confirm: 'Leva de 10 a 20 minutos. Pode continuar usando o PC.' },
  { id: 'dismcheck', n: 'DISM ScanHealth', d: 'Verifica a imagem do Windows por corrupção (sem alterar nada).', ghost: true, b: 'Verificar' },
  { id: 'dismfix', n: 'DISM RestoreHealth', d: 'Repara a imagem do Windows baixando arquivos limpos do Windows Update. Rode antes do SFC se o SFC falhar.', confirm: 'Precisa de internet e pode levar 15–40 minutos.' },
  { id: 'chkdsk', n: 'CHKDSK online', d: 'Procura erros no sistema de arquivos sem travar o disco (somente leitura).', ghost: true, b: 'Verificar' },
], 'Ordem recomendada quando o Windows está instável: <b>DISM RestoreHealth</b> → <b>SFC /scannow</b>. A saída aparece ao vivo abaixo.', async (ctx) => {
  const box = h(`<div><div class="group-title">Consertos (WinUtil)</div><div class="grid-actions">
      <div class="act"><h4>Resetar o Windows Update</h4><p>Para os serviços, renomeia SoftwareDistribution e catroot2 (backup) e reinicia tudo. Resolve atualizações travadas.</p><button class="btn sm" data-fx="reset">Resetar</button></div>
      <div class="act"><h4>Sincronizar relógio (NTP)</h4><p>Usa pool.ntp.org e força a sincronização da hora.</p><button class="btn sm ghost" data-fx="ntp">Sincronizar</button></div></div>
    <div class="group-title">Recursos do Windows (WinUtil)</div><div class="grid-actions" id="ft-list"><div class="progress"><i></i></div></div><div id="cr-tw"></div></div>`);
  ctx.body.insertBefore(box, $('#act-out', ctx.body));
  catalogView($('#cr-tw'), 'corruption');
  $$('[data-fx]', box).forEach(b => b.onclick = async () => { if (b.dataset.fx === 'reset' && !await confirmDlg('Resetar o Windows Update?', '<p>Os serviços de atualização serão parados e o cache renomeado. Reinicie o PC depois.</p>', 'Resetar', false)) return; streamModal(b.textContent, sid => api('wu:updates', b.dataset.fx, sid)); });
  const fts = (await api('wu:features').catch(() => [])).filter(f => f.cat === 'Features');
  $('#ft-list').innerHTML = fts.map(f => `<div class="act"><h4>${esc(f.title)}</h4><p>${esc(f.desc)}</p><button class="btn sm ghost" data-ft="${f.id}">Executar</button></div>`).join('');
  $$('[data-ft]', box).forEach(b => b.onclick = async () => { const f = fts.find(x => x.id === b.dataset.ft); if (!await confirmDlg(esc(f.title) + '?', `<p>${esc(f.desc)}</p><p class="small" style="margin-top:6px">Pode exigir reiniciar o PC.</p>`, 'Executar', false)) return; streamModal(f.title, sid => api('wu:feature', f.id, sid)); });
});

// ============ 14 THE EYE — status detalhado ============
MODULES.eye = (ctx) => {
  let tab = 'live', hw = null, lastS = null, offMon = null, fallback = null;
  const H = { cpu: [], ram: [], gpu: [], disk: [], net: [] };
  const push = (k, v) => { H[k].push(v); if (H[k].length > 90) H[k].shift(); };
  const rate = b => fmtBytes(b) + '/s';
  ctx.tools.innerHTML = `<div class="tabs"><button data-t="live" class="on">Ao vivo</button><button data-t="hw">Hardware</button><button data-t="health">Saúde</button></div>`;
  const spark = (cv, data, max = 100) => {
    if (!cv) return; const dpr = devicePixelRatio || 1, w = cv.clientWidth, hh = cv.clientHeight; if (!w || !hh) return; cv.width = w * dpr; cv.height = hh * dpr;
    const g = cv.getContext('2d'); g.scale(dpr, dpr); const ink = getComputedStyle(document.body).getPropertyValue('--ink').trim() || '#0000f2';
    g.clearRect(0, 0, w, hh); g.strokeStyle = ink; g.globalAlpha = .2; for (let y = 0; y <= hh; y += hh / 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.globalAlpha = 1;
    if (data.length < 2) return; const step = w / 89, m = Math.max(max, ...data) || 1;
    g.beginPath(); data.forEach((v, i) => { const x = w - (data.length - 1 - i) * step, y = hh - v / m * hh; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.lineWidth = 1.6; g.stroke();
    g.lineTo(w, hh); g.lineTo(w - (data.length - 1) * step, hh); g.closePath(); g.globalAlpha = .16; g.fillStyle = ink; g.fill(); g.globalAlpha = 1;
  };
  const liveHTML = () => `<div class="eye-grid">
      <div class="eye-p"><div class="k">CPU <span id="ey-cpun" class="dim"></span></div><div class="v" id="ey-cpu">—</div><div class="s" id="ey-cpus">—</div><canvas id="cv-cpu"></canvas><div class="cores" id="ey-cores"></div></div>
      <div class="eye-p"><div class="k">MEMÓRIA</div><div class="v" id="ey-ram">—</div><div class="s" id="ey-rams">—</div><canvas id="cv-ram"></canvas><div class="membar" id="ey-mbar"></div><div class="tiny dim" id="ey-mleg"></div></div>
      <div class="eye-p"><div class="k">GPU <span id="ey-gpun" class="dim"></span></div><div class="v" id="ey-gpu">—</div><div class="s" id="ey-gpus">—</div><canvas id="cv-gpu"></canvas></div>
      <div class="eye-p"><div class="k">DISCOS</div><div class="v" id="ey-dsk">—</div><div class="s" id="ey-dsks">—</div><canvas id="cv-disk"></canvas><div id="ey-dlist" class="tiny"></div></div>
      <div class="eye-p"><div class="k">REDE</div><div class="v" id="ey-net">—</div><div class="s" id="ey-nets">—</div><canvas id="cv-net"></canvas></div>
      <div class="eye-p"><div class="k">SISTEMA</div><div class="kv" id="ey-sys"><span>ligado há</span><b>—</b></div></div></div>
    <div style="display:grid;grid-template-columns:1.3fr 1fr;gap:14px;margin-top:14px">
      <div><div class="group-title">Mais pesados agora (CPU)</div><div class="list" id="ey-top"><div class="row dim">lendo...</div></div></div>
      <div><div class="group-title">Espaço</div><div id="ey-vols"></div><div class="group-title">Liberado pelo app</div><div class="kv"><span>espaço liberado</span><b>${fmtBytes(STATE.cfg.stats?.freed || 0)}</b><span>extinções</span><b>${fmtNum(STATE.cfg.stats?.runs || 0)}</b><span>processos ceifados</span><b>${fmtNum(STATE.cfg.stats?.reaped || 0)}</b></div></div></div>`;
  const paint = (d) => {
    if (tab !== 'live' || !$('#ey-cpu')) return;
    lastS = d;
    const cpu = d.cpu ?? 0; push('cpu', cpu);
    $('#ey-cpu').textContent = cpu.toFixed(0) + '%';
    const mhz = hw && hw.cpu && d.perf ? Math.round(hw.cpu.mhz * d.perf / 100) : 0;
    $('#ey-cpus').innerHTML = [mhz ? (mhz / 1000).toFixed(2) + ' GHz' : '', d.temp ? d.temp + ' °C' : '', d.sys ? `<span>fila ${d.sys.queue}</span>` : ''].filter(Boolean).join(' · ') || '—';
    if (d.cores) $('#ey-cores').innerHTML = d.cores.map(c => `<i style="height:${Math.max(4, c)}%" title="${c}%"></i>`).join('');
    spark($('#cv-cpu'), H.cpu);
    if (d.mem) {
      const tot = (hw && hw.ram && hw.ram.total) || STATE.env.totalmem || (d.mem.avail * 2); const used = Math.max(0, tot - d.mem.avail), p = used / tot * 100; push('ram', p);
      $('#ey-ram').textContent = p.toFixed(0) + '%'; $('#ey-rams').textContent = `${fmtBytes(used)} de ${fmtBytes(tot)} · commit ${fmtBytes(d.mem.commit)} / ${fmtBytes(d.mem.limit)}`;
      const free = Math.max(0, d.mem.avail - d.mem.standby), inUse = Math.max(0, tot - d.mem.avail - d.mem.modified);
      const seg = [[inUse, 'em uso'], [d.mem.modified, 'modificada'], [d.mem.standby, 'standby (cache)'], [free, 'livre']];
      $('#ey-mbar').innerHTML = seg.map(([v], i) => `<i class="s${i}" style="width:${v / tot * 100}%"></i>`).join('');
      $('#ey-mleg').innerHTML = seg.map(([v, n], i) => `<span><i class="sw s${i}"></i>${n} ${fmtBytes(v)}</span>`).join(' ');
      spark($('#cv-ram'), H.ram);
    }
    if (d.gpu !== undefined) { push('gpu', d.gpu); $('#ey-gpu').textContent = d.gpu.toFixed(0) + '%'; const vt = hw && hw.gpu && hw.gpu[0] ? hw.gpu[0].vram : 0; $('#ey-gpus').textContent = `VRAM ${fmtBytes(d.vram || 0)}${vt ? ' / ' + fmtBytes(vt) : ''} · compartilhada ${fmtBytes(d.vshared || 0)}`; spark($('#cv-gpu'), H.gpu); }
    else $('#ey-gpus').textContent = 'contadores de GPU indisponíveis (Windows 10 1709+)';
    if (d.disk) { const busy = Math.max(0, ...d.disk.map(x => x.busy)); push('disk', busy); $('#ey-dsk').textContent = busy.toFixed(0) + '%'; const r = d.disk.reduce((a, x) => a + x.r, 0), w = d.disk.reduce((a, x) => a + x.w, 0); $('#ey-dsks').textContent = `leitura ${rate(r)} · escrita ${rate(w)}`; $('#ey-dlist').innerHTML = d.disk.map(x => `<div>${esc(x.n)} — ${x.busy.toFixed(0)}% · <span>fila ${x.q}</span></div>`).join(''); spark($('#cv-disk'), H.disk); }
    if (d.net) { const act = d.net.filter(n => n.rx + n.tx > 0 || n.bw > 0); const rx = act.reduce((a, n) => a + n.rx, 0), tx = act.reduce((a, n) => a + n.tx, 0); push('net', rx + tx); $('#ey-net').textContent = rate(rx + tx); $('#ey-nets').textContent = `↓ ${rate(rx)} · ↑ ${rate(tx)}`; spark($('#cv-net'), H.net, 1); }
    if (d.sys) { const up = d.sys.up; $('#ey-sys').innerHTML = `<span>ligado há</span><b>${Math.floor(up / 86400)}d ${Math.floor(up % 86400 / 3600)}h ${Math.floor(up % 3600 / 60)}m</b><span>processos</span><b>${d.sys.procs}</b><span>threads</span><b>${fmtNum(d.sys.threads)}</b><span>trocas de contexto</span><b>${fmtNum(Math.round(d.sys.ctx))}/s</b>${d.mem ? `<span>page faults</span><b>${fmtNum(Math.round(d.mem.faults))}/s</b><span>cache do sistema</span><b>${fmtBytes(d.mem.cache)}</b><span>pool paginado</span><b>${fmtBytes(d.mem.pagedPool)}</b>` : ''}${d.bat ? `<span>bateria</span><b>${d.bat.pct}%${d.bat.status === 2 ? ' ⚡' : ''}</b>` : ''}`; }
    if (d.top) { const threads = STATE.env.threads || 4; $('#ey-top').innerHTML = d.top.map(p => `<div class="row" style="grid-template-columns:1fr 70px 120px 80px"><span class="nm"><b>${esc(p.n)}</b> <span class="tiny dim">${p.pid}</span></span><span class="r">${(p.cpu / threads).toFixed(1)}%</span><div class="bar"><i style="width:${Math.min(100, p.cpu / threads)}%"></i></div><span class="sz">${fmtBytes(p.mem)}</span></div>`).join(''); }
  };
  const vols = () => { const v = (hw && hw.vols) || STATE.info?.disks || []; const box = $('#ey-vols'); if (!box) return; box.innerHTML = v.map(d => { const p = (1 - d.free / d.size) * 100; return `<div class="vital" style="grid-template-columns:40px 1fr 170px"><b class="ink">${esc(d.id)}</b><div class="meter"><i style="width:${p}%"></i></div><span class="v">${fmtBytes(d.free)} livres / ${fmtBytes(d.size)}</span></div>`; }).join(''); };
  const startLive = async () => {
    ctx.body.innerHTML = liveHTML(); vols();
    if (hw && hw.cpu) { $('#ey-cpun').textContent = '— ' + hw.cpu.name; }
    if (hw && hw.gpu && hw.gpu[0]) $('#ey-gpun').textContent = '— ' + hw.gpu[0].name;
    if (lastS) paint(lastS);
    if (!offMon) { offMon = on('mon', paint); const ok = await api('mon:start', STATE.lite ? 3000 : 2000).catch(() => false); if (!ok) startFallback(); }
  };
  const startFallback = () => { // sem Windows/PowerShell: usa os contadores do Node
    let last = null; clearInterval(fallback);
    fallback = setInterval(async () => { try { const c = await api('sys:cpu'); const m = await api('sys:mem'); let cpu = 0; if (last) cpu = Math.max(0, Math.min(100, (1 - (c.idle - last.idle) / (c.total - last.total)) * 100)); last = c; paint({ cpu, mem: { avail: m.free, commit: m.total - m.free, limit: m.total, cache: 0, standby: 0, modified: 0, pagedPool: 0, faults: 0 }, sys: { up: m.uptime, procs: 0, threads: 0, queue: 0, ctx: 0 } }); } catch {} }, 2000);
  };
  const T = (title, rows) => `<div class="group-title">${title}</div><div class="kv wide">${rows.filter(r => r && r[1] !== undefined && r[1] !== null && r[1] !== '').map(r => `<span>${esc(r[0])}</span><b>${esc(String(r[1]))}</b>`).join('')}</div>`;
  const hwView = () => {
    if (!hw) { ctx.body.innerHTML = '<div class="progress"><i></i></div>'; return; }
    const MT = { 20: 'DDR', 21: 'DDR2', 24: 'DDR3', 26: 'DDR4', 34: 'DDR5', 30: 'LPDDR4', 35: 'LPDDR5' };
    ctx.body.innerHTML = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:18px">
      <div>${T('Processador', hw.cpu ? [['modelo', hw.cpu.name], ['núcleos / threads', hw.cpu.cores + ' / ' + hw.cpu.threads], ['clock base', (hw.cpu.mhz / 1000).toFixed(2) + ' GHz'], ['cache L2 / L3', `${hw.cpu.l2 ? (hw.cpu.l2 / 1024).toFixed(1) + ' MB' : '—'} / ${hw.cpu.l3 ? (hw.cpu.l3 / 1024).toFixed(1) + ' MB' : '—'}`], ['soquete', hw.cpu.socket], ['virtualização', hw.cpu.virt ? 'ligada' : 'desligada']] : [])}
        ${T('Memória', hw.ram ? [['total', fmtBytes(hw.ram.total)], ['pentes / slots', (hw.ram.modules || []).length + ' / ' + (hw.ram.slots || '?')], ...(hw.ram.modules || []).map((m, i) => [`pente ${i + 1} (${m.slot || '?'})`, `${fmtBytes(m.size)} ${MT[m.type] || ''} ${m.speed || m.max || '?'} MT/s · ${m.maker || ''} ${m.part || ''}`])] : [])}
        ${T('Placa-mãe e BIOS', hw.board ? [['computador', hw.board.pc], ['placa-mãe', `${hw.board.maker || ''} ${hw.board.model || ''}`], ['BIOS', hw.board.bios], ['Secure Boot', hw.secureBoot === null ? '—' : hw.secureBoot ? 'ligado' : 'desligado'], ['TPM', hw.tpm === null ? '—' : hw.tpm ? 'pronto' : 'não pronto']] : [])}</div>
      <div>${(hw.gpu || []).map((g, i) => T('Placa de vídeo' + (hw.gpu.length > 1 ? ' ' + (i + 1) : ''), [['modelo', g.name], ['VRAM', g.vram ? fmtBytes(g.vram) : '—'], ['driver', `${g.driver || ''} ${g.date ? '(' + String(g.date).slice(0, 10) + ')' : ''}`], ['tela', g.res && g.res !== 'x' ? `${g.res} @ ${g.hz || '?'} Hz` : '—']])).join('')}
        ${(hw.disks || []).map(d => T('Disco: ' + d.name, [['tipo', `${d.type} · ${d.bus}`], ['tamanho', fmtBytes(d.size)], ['saúde', d.health], ['temperatura', d.temp ? d.temp + ' °C' : null], ['desgaste', d.wear !== null && d.wear !== undefined ? d.wear + '%' : null], ['horas ligado', d.hours ? fmtNum(d.hours) + ' h' : null], ['erros de leitura', d.errors]])).join('')}
        ${T('Rede', (hw.net || []).map(n => [n.name, `${n.desc} · ${n.speed} · ${n.ip || 'sem IP'}`]))}
        ${T('Windows', hw.os ? [['sistema', `${hw.os.name} (${hw.os.arch})`], ['build', hw.os.build], ['instalado em', fmtDate(Date.parse(hw.os.installed))], ['último boot', fmtDate(Date.parse(hw.os.boot))], ['usuário', `${hw.os.user} @ ${hw.os.host}`], ['arquivo de paginação', hw.pagefile ? `${fmtBytes(hw.pagefile.used)} usados de ${fmtBytes(hw.pagefile.size)}` : null]] : [])}</div></div>`;
  };
  const healthView = () => {
    if (!hw) { ctx.body.innerHTML = '<div class="progress"><i></i></div>'; return; }
    const out = [];
    const add = (lvl, title, text, card) => out.push({ lvl, title, text, card });
    for (const v of hw.vols || []) { const p = v.free / v.size; if (p < 0.08) add(2, `Disco ${v.id} quase cheio`, `${fmtBytes(v.free)} livres (${(p * 100).toFixed(0)}%). Windows fica lento abaixo de ~10% livre.`, 'vast'); else if (p < 0.15) add(1, `Disco ${v.id} enchendo`, `${fmtBytes(v.free)} livres.`, 'extinction'); }
    for (const d of hw.disks || []) { if (d.health && !/healthy|íntegro|saudável/i.test(d.health)) add(2, `Saúde do disco ${d.name}: ${d.health}`, 'Faça backup dos seus arquivos importantes agora.', null); if (d.wear >= 80) add(2, `SSD ${d.name} com ${d.wear}% de desgaste`, 'Perto do fim da vida útil prevista. Tenha backup.', null); if (d.temp >= 60) add(1, `Disco ${d.name} quente (${d.temp} °C)`, 'Verifique a ventilação do gabinete/notebook.', null); if (d.errors > 0) add(2, `Disco ${d.name} com erros de leitura`, `${d.errors} erros não corrigidos registrados.`, 'corruption'); }
    if (hw.battery && hw.battery.design) { const w = hw.battery.full / hw.battery.design; if (w < 0.7) add(1, `Bateria com ${(w * 100).toFixed(0)}% da capacidade original`, 'Desgaste alto — a autonomia caiu bastante.', null); else add(0, `Bateria com ${(w * 100).toFixed(0)}% da capacidade original`, 'Dentro do normal.', null); }
    if (hw.ram && (hw.ram.modules || []).length === 1 && hw.ram.slots > 1) add(1, 'Memória em canal único', 'Só um pente instalado com slots livres: um segundo pente igual (dual channel) aumenta muito o desempenho, principalmente em vídeo integrado e jogos.', null);
    if (hw.ram && hw.ram.total && hw.ram.total <= 8.5 * 1073741824) add(1, `Pouca RAM (${fmtBytes(hw.ram.total)})`, 'Mantenha o Ceifador ligado e a compressão de memória ATIVA (não desligue em The Flesh).', 'end');
    if (lastS && lastS.mem && hw.ram && hw.ram.total && (1 - lastS.mem.avail / hw.ram.total) > 0.85) add(1, 'Memória acima de 85% agora', 'Purifique a RAM ou ceife processos inúteis.', 'spiral');
    if (hw.os) { const up = (Date.now() - Date.parse(hw.os.boot)) / 86400000; if (up > 7) add(1, `Ligado há ${Math.floor(up)} dias sem reiniciar`, 'Reiniciar limpa vazamentos de memória e aplica atualizações pendentes. (Desligar com Inicialização Rápida não conta como reinício.)', null); }
    if (hw.defender) { if (!hw.defender.rt) add(2, 'Proteção em tempo real do Defender desligada', 'Se não usa outro antivírus, ligue em Segurança do Windows.', null); }
    if (lastS && lastS.temp >= 85) add(2, `Temperatura alta (${lastS.temp} °C)`, 'Poeira, pasta térmica velha ou ventilação ruim. O processador reduz a velocidade para não queimar.', null);
    for (const g of hw.gpu || []) { const dt = Date.parse(String(g.date).slice(0, 10)); if (dt && Date.now() - dt > 400 * 86400000 && !/basic|microsoft/i.test(g.name)) add(1, `Driver de vídeo antigo (${String(g.date).slice(0, 10)})`, `${g.name}: atualize pelo site da NVIDIA/AMD/Intel para ganhar desempenho e correções.`, null); }
    if (hw.pagefile && hw.pagefile.peak > hw.pagefile.size * 0.8) add(1, 'Arquivo de paginação quase no limite', 'O Windows chegou perto de faltar memória virtual. Mais RAM ou menos programas abertos.', 'end');
    if (!out.length) add(0, 'Nada preocupante encontrado', 'Discos, memória, bateria e sistema dentro do normal.', null);
    out.sort((a, b) => b.lvl - a.lvl);
    const L = ['ok', 'atenção', 'grave'];
    ctx.body.innerHTML = `<p class="small" style="margin-bottom:12px">Diagnóstico a partir do hardware e das leituras ao vivo. Clique para ir à carta que resolve, quando houver.</p><div class="list">${out.map(x => `<div class="row health l${x.lvl}" style="grid-template-columns:90px 1fr 140px"><span><span class="chip ${['d0', 'd1', 'd3'][x.lvl]}">${L[x.lvl]}</span></span><span class="nm"><b>${esc(x.title)}</b><br><span class="tiny dim">${esc(x.text)}</span></span><span class="r">${x.card ? `<button class="btn sm ghost" data-goto="${x.card}">${esc(CARDS.find(c => c.id === x.card).pt)}</button>` : ''}</span></div>`).join('')}</div>`;
    $$('[data-goto]', ctx.body).forEach(b => b.onclick = () => openModule(b.dataset.goto));
  };
  const show_ = () => { if (tab === 'live') startLive(); else if (tab === 'hw') hwView(); else healthView(); };
  $$('[data-t]', ctx.tools).forEach(b => b.onclick = () => { tab = b.dataset.t; $$('[data-t]', ctx.tools).forEach(x => x.classList.toggle('on', x === b)); show_(); });
  api('mon:hw').then(r => { hw = r || {}; if (tab !== 'live') show_(); else { if (hw.cpu && $('#ey-cpun')) $('#ey-cpun').textContent = '— ' + hw.cpu.name; if (hw.gpu && hw.gpu[0] && $('#ey-gpun')) $('#ey-gpun').textContent = '— ' + hw.gpu[0].name; vols(); } }).catch(() => { hw = {}; });
  show_();
  return () => { api('mon:stop').catch(() => {}); if (offMon) offMon(); clearInterval(fallback); };
};

// ============ 16 THE PURGE (Win11Debloat) ============
MODULES.purge = (ctx) => {
  let tab = 'apps', apps = null, sel = new Set();
  ctx.tools.innerHTML = `<div class="tabs"><button data-t="apps" class="on">Bloatware</button><button data-t="ui">Interface do Windows</button></div><button class="btn ghost" id="pg-setups">Setups prontos</button>`;

  // ---------- bloatware ----------
  const loadApps = async () => {
    scanningView(ctx.body, 'Farejando bloatware', 'comparando com a lista do Win11Debloat...'); ctx.setFoot('');
    try { apps = await api('debloat:apps'); } catch (e) { toast(e.message, true); return; }
    sel = new Set(apps.filter(a => a.def && a.installed !== null).map(a => a.id));
    drawApps();
  };
  const REC = { safe: ['seguro', 'safe', 'Seguros de remover'], optional: ['opcional', 'caution', 'Opcionais — você pode usar algum'], unsafe: ['perigoso', 'blocked', 'Perigosos — só se souber o que está fazendo'] };
  const drawApps = () => {
    if (!apps.length) { emptyView(ctx.body, 'Limpo.', 'Nenhum app da lista do Win11Debloat foi encontrado.'); ctx.setFoot(''); return; }
    ctx.body.innerHTML = `<p class="small" style="margin-bottom:12px">${apps.filter(a => a.installed !== null).length} apps da lista do Win11Debloat encontrados. Os marcados são a seleção padrão do projeto. A remoção vale para todos os usuários e impede a reinstalação automática em contas novas. <b>Procurando o Edge?</b> <a class="lnk" id="pg-edge">The Stranger → Microsoft Edge</a>.</p>` +
      ['safe', 'optional', 'unsafe'].map(r => { const l = apps.filter(a => a.rec === r); if (!l.length) return ''; return `<div class="group-title">${REC[r][2]}</div><div class="list">${l.map(a => `
        <div class="row" style="grid-template-columns:18px 1fr 150px 80px"><input type="checkbox" class="ck" data-id="${esc(a.id)}" ${sel.has(a.id) ? 'checked' : ''}>
        <span class="nm"><b>${esc(a.name)}</b> <span class="tiny dim">${esc(a.id)}</span><br><span class="tiny dim">${esc(a.desc)}</span></span>
        <span class="tiny">${a.method === 'WinGet' ? 'via winget (não detectado)' : a.installed ? 'instalado' : 'pré-instalado p/ novos usuários'}</span><span class="r"><span class="chip ${REC[r][1]}">${REC[r][0]}</span></span></div>`).join('')}</div>`; }).join('');
    $$('.ck[data-id]', ctx.body).forEach(k => k.onchange = () => { k.checked ? sel.add(k.dataset.id) : sel.delete(k.dataset.id); footApps(); });
    $('#pg-edge').onclick = () => { openModule('stranger'); setTimeout(() => { const b = $('[data-t="edge"]'); if (b) b.click(); }, 50); };
    footApps();
  };
  const footApps = () => {
    ctx.setFoot(`<div class="sum"><b>${sel.size}</b> apps selecionados <span class="dim">— reinstaláveis pela Microsoft Store</span></div><button class="btn big dark" id="pg-rm" ${sel.size ? '' : 'disabled'}>Expurgar</button>`);
    $('#pg-rm').onclick = async () => {
      const chosen = apps.filter(a => sel.has(a.id));
      const risky = chosen.filter(a => a.rec === 'unsafe');
      if (!await confirmDlg('Expurgar apps?', `<div class="term-box" style="min-height:0;max-height:240px;overflow:auto">${chosen.map(a => `${a.rec === 'unsafe' ? '! ' : '- '}${esc(a.name)}`).join('\n')}</div>${risky.length ? `<p style="margin-top:10px"><b>${risky.length} marcado(s) como perigoso</b> — podem quebrar recursos do Windows (Store, Câmera, etc.).</p>` : ''}<p class="small dim" style="margin-top:8px">Pode levar alguns minutos.</p>`, 'Expurgar')) return;
      scanningView(ctx.body, 'Expurgando', `removendo ${chosen.length} apps...`); ctx.setFoot('');
      const sb = streamBox(ctx.body, 160);
      try { const r = await api('debloat:remove', [...sel], sb.id); autopsy('purge', { n: r.ok.length, survivors: r.fail.length, extra: r.fail.length ? ['resistiram: ' + r.fail.join(', ')] : [] }); }
      catch (e) { toast(e.message, true); }
      sb.off(); loadApps();
    };
  };

  // ---------- interface (catálogo: Win11Debloat + preferências do WinUtil) ----------
  const restartExp = async () => { await api('debloat:explorer'); needExplorer = false; ctx.setFoot(''); toast('Explorer reiniciado'); };
  const expFoot = () => { ctx.setFoot(`<div class="sum">! algumas mudanças só aparecem depois de reiniciar o Explorer</div><button class="btn" id="pg-exp2">Reiniciar Explorer agora</button>`); $('#pg-exp2').onclick = restartExp; };
  const loadUi = () => { ctx.setFoot(''); ctx.body.innerHTML = `<p class="small" style="margin-bottom:12px">Barra de tarefas, Explorador, menu Iniciar, aparência e multitarefa — os ajustes oficiais do Win11Debloat para o build ${esc(String(STATE.info?.build || '?'))} junto com as preferências do WinUtil, sem repetições. Privacidade, IA e desempenho foram para as cartas The Dark e The Flesh.</p><div id="pg-tw"></div>`; catalogView($('#pg-tw'), 'purge', { onExplorer: expFoot }); };
  $('#pg-setups').onclick = () => openSetups();
  $$('[data-t]', ctx.tools).forEach(b => b.onclick = () => { tab = b.dataset.t; $$('[data-t]', ctx.tools).forEach(x => x.classList.toggle('on', x === b)); ctx.setFoot('');
    tab === 'apps' ? (apps ? drawApps() : loadApps()) : loadUi(); });
  loadApps();
};

// ================= utilidades para saídas ao vivo em modal =================
function streamModal(title, run) {
  const id = 's' + Math.random().toString(36).slice(2);
  let box = null, buf = '';
  const off = on('stream', d => { if (d.id !== id) return; buf += d.data; if (box) { box.textContent = buf; box.scrollTop = box.scrollHeight; } });
  modal({ title: 'TERMINAL', heading: esc(title), wide: true, buttons: [{ label: 'Fechar', value: true }],
    body: `<div class="out" style="height:46vh">executando...\n</div>`, onMount: (mb) => { box = $('.out', mb); } }).then(() => off());
  return run(id).then(r => { buf += `\n[fim${r && r.code !== undefined ? ' — código ' + r.code : ''}]\n`; if (box) box.textContent = buf; return r; }).catch(e => { buf += '\n[erro] ' + e.message; if (box) box.textContent = buf; });
}

// ================= Resquícios (THE STRANGER) =================
async function leftoversView(ctx) {
  const body = ctx.body;
  let data = null, sel = new Map(), regSel = new Set();
  const offP = on('progress', p => { if (p.scope === 'left') { const c = $('#sc-cur', body); if (c) c.textContent = p.msg; } });
  const intro = () => { emptyView(body, 'Restos de quem já foi.', 'Procura pastas em Arquivos de Programas, ProgramData, AppData, Meus Jogos e bibliotecas da Steam que não pertencem a nenhum programa instalado, além de entradas de desinstalação quebradas.<br>Tudo vai para a Lixeira; entradas do registro ganham backup .reg.', '<button class="btn" id="lf-go" style="margin-top:16px">Caçar resquícios</button>'); $('#lf-go').onclick = go; ctx.setFoot(''); };
  const go = async () => {
    scanningView(body, 'Exumando restos', 'cruzando pastas com programas instalados...');
    try { data = await api('left:scan'); } catch (e) { toast(e.message, true); intro(); return; }
    sel = new Map(data.folders.filter(f => f.conf === 'alta').map(f => [f.p, f])); regSel = new Set();
    draw();
  };
  const CONF = { alta: ['alta', 'safe'], media: ['média', 'caution'], baixa: ['baixa', 'off'] };
  const draw = () => {
    if (!data.folders.length && !data.registry.length) { emptyView(body, 'Nenhum resto.', 'Não achei pastas órfãs nem entradas quebradas.'); ctx.setFoot(''); return; }
    body.innerHTML = `<div class="split" style="margin:-18px -24px;height:calc(100% + 36px)"><div style="padding:18px 24px">
      <p class="small" style="margin-bottom:10px">${data.folders.length} pastas suspeitas · ${fmtBytes(data.folders.reduce((a, f) => a + f.size, 0))}. Confiança <span class="chip safe">alta</span> já vem marcada; <span class="chip caution">média</span> e <span class="chip off">baixa</span> você confere no preview antes.</p>
      <div class="list"><div class="row head" style="grid-template-columns:18px 1fr 150px 70px 80px"><span></span><span>pasta</span><span>onde</span><span>confiança</span><span class="r">tamanho</span></div>
      ${data.folders.map((f, i) => `<div class="row click" data-i="${i}" style="grid-template-columns:18px 1fr 150px 70px 80px"><input type="checkbox" class="ck" ${sel.has(f.p) ? 'checked' : ''}><span class="nm"><b>${esc(f.name)}</b><br><span class="tiny dim">${esc(f.why)}</span></span><span class="tiny">${esc(f.root)}</span><span><span class="chip ${CONF[f.conf][1]}">${CONF[f.conf][0]}</span></span><span class="sz">${fmtBytes(f.size)}</span></div>`).join('')}</div>
      ${data.registry.length ? `<div class="group-title">Entradas de desinstalação quebradas</div><p class="small" style="margin-bottom:8px">Aparecem em "Programas instalados" mas o desinstalador não existe mais. Removidas com backup .reg.</p><div class="list">${data.registry.map((r, i) => `<div class="row" style="grid-template-columns:18px 1fr"><input type="checkbox" class="ck" data-r="${i}"><span class="nm"><b>${esc(r.name)}</b><br><span class="tiny dim">${esc(r.un)}</span></span></div>`).join('')}</div>` : ''}
      </div><div class="pv" id="lf-pv"><div class="empty-state" style="padding:30px 0"><div class="big" style="font-size:34px">Preview</div>clique numa pasta para ver o que sobrou dentro</div></div></div>`;
    $$('.row[data-i]', body).forEach(r => { const f = data.folders[+r.dataset.i]; const ck = $('.ck', r);
      ck.onclick = e => { e.stopPropagation(); ck.checked ? sel.set(f.p, f) : sel.delete(f.p); foot(); };
      r.onclick = () => { $$('.row.sel', body).forEach(x => x.classList.remove('sel')); r.classList.add('sel'); renderPeek($('#lf-pv'), f.p); }; });
    $$('.ck[data-r]', body).forEach(k => k.onchange = () => { k.checked ? regSel.add(+k.dataset.r) : regSel.delete(+k.dataset.r); foot(); });
    foot();
  };
  const foot = () => {
    const tot = [...sel.values()].reduce((a, f) => a + f.size, 0);
    ctx.setFoot(`<div class="sum">selecionado: <b>${fmtBytes(tot)}</b> <span class="dim">${sel.size} pastas → Lixeira · ${regSel.size} entradas de registro</span></div><div style="display:flex;gap:8px"><button class="btn ghost" id="lf-re">Varrer de novo</button><button class="btn big dark" id="lf-rm" ${sel.size || regSel.size ? '' : 'disabled'}>Exterminar resquícios</button></div>`);
    $('#lf-re').onclick = go;
    $('#lf-rm').onclick = async () => {
      const low = [...sel.values()].filter(f => f.conf !== 'alta');
      if (!await confirmDlg('Exterminar resquícios?', `<p>${sel.size} pastas (${fmtBytes(tot)}) vão para a Lixeira${regSel.size ? ` e ${regSel.size} entradas saem do registro (com backup)` : ''}.</p>${low.length ? `<p style="margin-top:8px"><b>${low.length} com confiança média/baixa</b> — confira se nenhum programa portátil ou save de jogo seu está entre elas.</p>` : ''}`, 'Exterminar')) return;
      let r = { ok: [], failed: [] }, rr = { ok: 0 };
      if (sel.size) r = await api('left:remove', [...sel.keys()]);
      if (regSel.size) rr = await api('left:reg', [...regSel].map(i => data.registry[i]));
      const okSet = new Set(r.ok);
      autopsy('leftovers', { n: r.ok.length + (rr.ok || 0), bytes: [...sel.values()].filter(f => okSet.has(f.p)).reduce((a, f) => a + f.size, 0), survivors: r.failed.length });
      data.folders = data.folders.filter(f => !okSet.has(f.p)); data.registry = data.registry.filter((_, i) => !regSel.has(i));
      sel.clear(); regSel.clear(); draw();
    };
  };
  intro();
  return () => offP();
}

// ================= Catálogo de apps do WinUtil (THE STRANGER) =================
async function wuAppsView(ctx, q) {
  const body = ctx.body;
  if (!wuAppsView.list) { scanningView(body, 'Abrindo o catálogo'); wuAppsView.list = await api('wu:apps'); wuAppsView.sel = new Set(); }
  const list = wuAppsView.list, sel = wuAppsView.sel;
  const cats = [...new Set(list.map(a => a.cat))].sort();
  const f = list.filter(a => !q || (a.name + a.desc + a.cat).toLowerCase().includes(q));
  body.innerHTML = `<p class="small" style="margin-bottom:10px">Catálogo do WinUtil: ${list.length} programas instaláveis pelo winget. Marque vários e instale de uma vez. <span class="chip os">foss</span> = código aberto.</p>` +
    cats.map(c => { const l = f.filter(a => a.cat === c); if (!l.length) return ''; return `<div class="group-title" data-noi18n>${esc(l[0].catLabel || c)}</div><div class="list">${l.map(a => `<div class="row" style="grid-template-columns:18px 1fr 220px"><input type="checkbox" class="ck" data-id="${esc(a.id)}" ${sel.has(a.id) ? 'checked' : ''}><span class="nm"><b>${esc(a.name)}</b> ${a.foss ? '<span class="chip os">foss</span>' : ''}<br><span class="tiny dim" data-noi18n>${esc(a.desc)}</span></span><span class="tiny dim">${esc(a.id)}</span></div>`).join('')}</div>`; }).join('');
  $$('.ck[data-id]', body).forEach(k => k.onchange = () => { k.checked ? sel.add(k.dataset.id) : sel.delete(k.dataset.id); foot(); });
  const foot = () => {
    ctx.setFoot(`<div class="sum"><b>${sel.size}</b> para instalar</div><button class="btn big" id="wa-go" ${sel.size ? '' : 'disabled'}>Instalar selecionados</button>`);
    $('#wa-go').onclick = async () => {
      const ids = [...sel];
      if (!await confirmDlg('Instalar ' + ids.length + ' programa(s)?', `<div class="term-box" style="min-height:0">${ids.map(esc).join('\n')}</div><p class="small" style="margin-top:8px">Via winget, um de cada vez. Alguns instaladores abrem janela própria.</p>`, 'Instalar', false)) return;
      await streamModal('Instalando pelo winget', async sid => { for (const id of ids) await api('winget:install', id, sid); return { code: 0 }; });
      sel.clear(); foot();
    };
  };
  foot();
}

// ================= MODO JOGO & STEAM (THE FLESH) =================
async function gameSection(box) {
  const g = () => STATE.cfg.game;
  const draw = async () => {
    let libr = null; try { libr = await api('steam:library'); } catch {}
    let stt = { running: false, active: [] }; try { stt = await api('game:status'); } catch {}
    const T = (k, label, desc) => `<div class="tw"><div><h4>${label}</h4><p>${desc}</p></div><span></span><div class="toggle ${g()[k] ? 'on' : ''}" data-gk="${k}"></div></div>`;
    box.innerHTML = `<div class="stat-big" style="grid-template-columns:repeat(3,1fr)">
        <div class="stat"><div class="k">MODO JOGO</div><div class="v" style="font-size:38px">${g().enabled ? (stt.active.length ? 'EM JOGO' : 'ARMADO') : 'DESLIGADO'}</div><div class="s">${stt.active.length ? esc(stt.active.join(', ')) : g().enabled ? 'esperando você abrir um jogo da biblioteca' : 'ligue abaixo'}</div></div>
        <div class="stat"><div class="k">JOGOS STEAM</div><div class="v" style="font-size:38px">${libr ? libr.games.length : '—'}</div><div class="s">${libr && libr.root ? esc(libr.libraries.length + ' biblioteca(s)') : 'Steam não encontrada'}</div></div>
        <div class="stat"><div class="k">NÃO-STEAM NA BIBLIOTECA</div><div class="v" style="font-size:38px">${libr ? libr.shortcuts.length : '—'}</div><div class="s">também contam como jogo</div></div></div>
      <div class="tw" style="border-width:2px"><div><h4>Modo Jogo automático</h4><p>Quando um jogo da sua biblioteca Steam abre (ou um programa salvo nela como jogo), o PC entra em modo de combate; quando fecha, tudo volta ao normal. Outros programas nunca disparam.</p></div><span></span><div class="toggle ${g().enabled ? 'on' : ''}" data-gk="enabled"></div></div>
      ${T('plan', 'Plano de energia no máximo', 'Troca para Desempenho Máximo durante o jogo e restaura o plano anterior ao sair.')}
      ${T('ram', 'Purificar a RAM ao abrir o jogo', 'Working sets + lista modificada + standby, uma vez no início.')}
      ${T('priority', 'Prioridade alta para o jogo', 'O processo do jogo recebe prioridade Alta.')}
      ${T('webhelper', 'Rebaixar o steamwebhelper', 'O navegador interno da Steam vai para prioridade baixa enquanto você joga.')}
      ${T('services', 'Pausar indexação, Windows Update e SysMain', 'Esses serviços param durante o jogo e voltam ao sair.')}
      ${T('close', 'Fechar apps da lista ao entrar no jogo', 'Feche navegadores ou launchers que você não usa jogando. Lista abaixo (nomes de processo).')}
      <div style="padding:10px 14px;border:1px solid var(--line);margin-bottom:-1px;background:var(--panel)"><input class="field" id="gm-close" style="width:100%" placeholder="ex: chrome, msedge, EpicGamesLauncher" value="${esc((g().closeList || []).join(', '))}"></div>
      ${T('tray', 'Ficar na bandeja ao fechar a janela', 'Com o Modo Jogo ligado, fechar a janela mantém o vigia rodando no canto do relógio.')}
      <div class="tw"><div><h4>Iniciar com o Windows</h4><p>Agora fica num lugar só, junto com a Cyber Tortura automática e o Ceifador: [cfg] → Automação. Estado atual: <b>${STATE.cfg.boot && STATE.cfg.boot.start ? 'ligado' : 'desligado'}</b>.</p></div><span></span><button class="btn sm ghost" id="gm-auto">Abrir Automação</button></div>
      <div class="group-title">Steam mais leve</div>
      <div class="grid-actions">
        <div class="act"><h4>Atalho "Steam (Leve)"</h4><p>Cria na Área de Trabalho um atalho que abre a Steam minimizada e com o navegador interno sem aceleração de GPU — economiza RAM e VRAM (a ideia do vídeo da "configuração secreta").</p><div style="display:flex;gap:6px"><button class="btn sm" data-sl="0">Criar atalho</button><button class="btn sm ghost" data-sl="1">Criar + usar na inicialização</button></div></div>
        <div class="act"><h4>Configurações da Steam</h4><p>Recomendado: desligar a sobreposição no jogo, "Permitir downloads durante o jogo", e ligar o "Modo de baixo desempenho" da biblioteca.</p><button class="btn sm ghost" id="gm-st">Abrir configurações da Steam</button></div>
        <div class="act"><h4>Caches da Steam</h4><p>Cache do cliente, shaders e temporários de download agora aparecem na carta The Extinction (grupo Jogos & GPU).</p></div>
      </div>
      ${libr && libr.games.length ? `<div class="group-title">Sua biblioteca</div><div class="list">${libr.games.sort((a, b) => b.size - a.size).map(x => `<div class="row" style="grid-template-columns:1fr 90px"><span class="nm"><b>${esc(x.name)}</b> <span class="tiny dim">${esc(x.dir)}</span></span><span class="sz">${x.size ? fmtBytes(x.size) : '—'}</span></div>`).join('')}${libr.shortcuts.map(x => `<div class="row" style="grid-template-columns:1fr 90px"><span class="nm"><b>${esc(x.name)}</b> <span class="chip">não-Steam</span> <span class="tiny dim">${esc(x.exe)}</span></span><span></span></div>`).join('')}</div>` : ''}`;
    $$('[data-gk]', box).forEach(t => t.onclick = async () => { t.classList.add('busy'); const k = t.dataset.gk; try { await api('game:set', { [k]: !g()[k] }); STATE.cfg = await api('cfg:get'); } catch (e) { toast(e.message, true); } draw(); });
    $('#gm-close', box).onchange = async e => { await api('game:set', { closeList: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }); STATE.cfg = await api('cfg:get'); toast('Lista salva'); };
    $('#gm-auto', box).onclick = () => { closeModule(); draft = null; renderSetup(STEPS.length - 1); };
    $$('[data-sl]', box).forEach(b => b.onclick = async () => { try { await api('steam:lite', b.dataset.sl === '1'); toast('Atalho "Steam (Leve)" criado na Área de Trabalho'); } catch (e) { toast(e.message, true); } });
    $('#gm-st', box).onclick = () => api('openExternal', 'steam://open/settings');
  };
  box.innerHTML = '<div class="progress"><i></i></div>';
  draw();
}
on('game', d => { if (d.state === 'on') toast('MODO JOGO: ' + d.name + ' — recursos sendo abatidos'); else toast('Jogo encerrado — PC de volta ao normal'); });
