// ================= idiomas: tradução automática da interface (DOM) =================
// O código é escrito em português; cada texto renderizado é trocado pelo dicionário do idioma ativo.
window.I18N = window.I18N || {};
const LANGS = [['pt', 'Português'], ['en', 'English'], ['es', 'Español'], ['ja', '日本語'], ['ru', 'Русский'], ['ko', '한국어']];
const LOCALES = { pt: 'pt-BR', en: 'en-US', es: 'es-ES', ja: 'ja-JP', ru: 'ru-RU', ko: 'ko-KR' };
let LANG = 'pt', DICT = null, PATS = [];
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function tr(s) {
  if (!DICT || !s) return s;
  const t = s.trim().replace(/\u00a0/g, ' ').replace(/ {2,}/g, m => m); if (!t || t.length > 600) return s;
  let r = DICT[t];
  if (r === undefined) for (const [re, v] of PATS) { const m = t.match(re); if (m) { let i = 1; r = v.replace(/\{\}/g, () => { const g = m[i++] ?? ''; const t2 = DICT[g.trim()]; return t2 === undefined ? g : t2; }); break; } }
  return r === undefined ? s : (s.includes(t) ? s.replace(t, r) : r);
}

function skip(node) { const el = node.nodeType === 1 ? node : node.parentElement; return !el || !!el.closest('[data-noi18n], .out, script, style, textarea, .tlog .t'); }
function trText(n) {
  if (skip(n)) return;
  const v = n.nodeValue;
  if (n.__tr !== undefined && v === n.__tr) return; // já traduzido por nós
  n.__pt = v;
  const out = tr(v);
  n.__tr = out;
  if (out !== v) n.nodeValue = out;
}
function trAttr(el) {
  for (const a of ['placeholder', 'title', 'data-text']) {
    if (!el.hasAttribute || !el.hasAttribute(a)) continue;
    const v = el.getAttribute(a), key = '__' + a;
    if (el[key + 'tr'] === v) continue;
    el[key] = v; const out = tr(v); el[key + 'tr'] = out; if (out !== v) el.setAttribute(a, out);
  }
}
function trTree(root) {
  if (!DICT) return;
  if (root.nodeType === 3) return trText(root);
  if (root.nodeType !== 1 || skip(root)) return;
  trAttr(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n; while ((n = w.nextNode())) { if (n.nodeType === 3) trText(n); else trAttr(n); }
}
function restoreTree(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n; while ((n = w.nextNode())) {
    if (n.nodeType === 3) { if (n.__pt !== undefined && n.nodeValue === n.__tr) n.nodeValue = n.__pt; n.__tr = undefined; }
    else for (const a of ['placeholder', 'title', 'data-text']) if (n['__' + a] !== undefined && n.getAttribute(a) === n['__' + a + 'tr']) { n.setAttribute(a, n['__' + a]); n['__' + a + 'tr'] = undefined; }
  }
}

const obs = new MutationObserver(muts => {
  if (!DICT) return;
  obs.disconnect();
  for (const m of muts) {
    if (m.type === 'childList') m.addedNodes.forEach(trTree);
    else if (m.type === 'characterData') trText(m.target);
    else if (m.type === 'attributes') trAttr(m.target);
  }
  watch();
});
function watch() { obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'data-text'] }); }

function setLang(l) {
  obs.disconnect();
  restoreTree(document.body);
  LANG = LOCALES[l] ? l : 'pt';
  DICT = LANG === 'pt' ? null : (I18N[LANG] || null);
  PATS = [];
  if (DICT) for (const k in DICT) if (k.includes('{}')) PATS.push([new RegExp('^' + k.split('{}').map(escRe).join('([\\s\\S]+?)') + '$'), DICT[k]]);
  PATS.sort((a, b) => b[0].source.length - a[0].source.length);
  document.documentElement.lang = LOCALES[LANG];
  if (DICT) trTree(document.body);
  watch();
}
function locale() { return LOCALES[LANG] || 'pt-BR'; }
