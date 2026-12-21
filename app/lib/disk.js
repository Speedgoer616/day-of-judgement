// THE VAST (mapa de espaço) e THE LONELY (duplicados) + preview e lixeira.
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');
const { classify } = require('./safety');

// ---------- Árvore de tamanhos ----------
let tree = null; // { root, nodes: Map(pathLower -> node), top: [] }
let cancelFlag = false;

async function pool(tasks, n) {
  let i = 0;
  const workers = Array.from({ length: n }, async () => { while (i < tasks.length) { const t = tasks[i++]; await t(); } });
  await Promise.all(workers);
}

async function scanTree(root, onProgress) {
  cancelFlag = false;
  root = path.resolve(root);
  const nodes = new Map();
  const top = [];
  const exts = new Map();
  let files = 0, bytes = 0, last = 0;
  const mk = (p, parent, depth) => { const n = { p, parent, depth, size: 0, files: 0, kids: [] }; nodes.set(p.toLowerCase(), n); if (parent) parent.kids.push(n); return n; };
  const rootNode = mk(root, null, 0);
  let level = [rootNode];
  while (level.length && !cancelFlag) {
    const next = [];
    await pool(level.map(node => async () => {
      if (cancelFlag) return;
      let items; try { items = await fsp.readdir(node.p, { withFileTypes: true }); } catch { node.denied = true; return; }
      for (const it of items) {
        const p = path.join(node.p, it.name);
        if (it.isSymbolicLink()) continue;
        if (it.isDirectory()) { next.push(mk(p, node, node.depth + 1)); continue; }
        try {
          const s = await fsp.lstat(p);
          node.size += s.size; node.files++; files++; bytes += s.size;
          const dot = it.name.lastIndexOf('.'); const ext = dot > 0 && it.name.length - dot <= 12 ? it.name.slice(dot).toLowerCase() : '(sem extensão)';
          const e = exts.get(ext); if (e) { e.size += s.size; e.count++; } else exts.set(ext, { size: s.size, count: 1 });
          if (s.size > 50e6) { top.push({ p, size: s.size, mtime: s.mtimeMs }); if (top.length > 400) { top.sort((a, b) => b.size - a.size); top.length = 200; } }
        } catch {}
      }
      const now = Date.now();
      if (now - last > 400) { last = now; onProgress && onProgress({ files, bytes, current: node.p }); }
    }), 48);
    level = next;
  }
  // propaga tamanhos para cima
  const all = [...nodes.values()].sort((a, b) => b.depth - a.depth);
  for (const n of all) { n.total = (n.total || 0) + n.size; n.totalFiles = (n.totalFiles || 0) + n.files; if (n.parent) { n.parent.total = (n.parent.total || 0) + n.total; n.parent.totalFiles = (n.parent.totalFiles || 0) + n.totalFiles; } }
  top.sort((a, b) => b.size - a.size); top.length = Math.min(top.length, 200);
  tree = { root, nodes, top, exts };
  return { root, total: rootNode.total, files: rootNode.totalFiles, cancelled: cancelFlag };
}

function cancel() { cancelFlag = true; }

async function children(dir) {
  dir = path.resolve(dir);
  const node = tree && tree.nodes.get(dir.toLowerCase());
  const out = [];
  if (node) for (const k of node.kids) out.push({ p: k.p, name: path.basename(k.p), dir: true, size: k.total || 0, files: k.totalFiles || 0, denied: !!k.denied, ...classify(k.p) });
  let items = [];
  try { items = await fsp.readdir(dir, { withFileTypes: true }); } catch {}
  for (const it of items) {
    const p = path.join(dir, it.name);
    if (it.isDirectory() && node) continue;
    if (it.isSymbolicLink()) continue;
    try { const s = await fsp.lstat(p); out.push({ p, name: it.name, dir: s.isDirectory(), size: s.isDirectory() ? null : s.size, mtime: s.mtimeMs, ...classify(p) }); } catch {}
  }
  out.sort((a, b) => (b.size || 0) - (a.size || 0));
  return { dir, size: node ? node.total : null, items: out, parent: path.dirname(dir) !== dir ? path.dirname(dir) : null, inTree: !!node };
}

// Tipos de arquivo (como a lista de extensões do WinDirStat)
function extensions(limit = 80) {
  if (!tree || !tree.exts) return { total: 0, items: [] };
  const items = [...tree.exts.entries()].map(([ext, v]) => ({ ext, ...v })).sort((a, b) => b.size - a.size);
  const total = items.reduce((a, x) => a + x.size, 0);
  return { total, count: items.length, items: items.slice(0, limit) };
}
// Blocos para o mapa em árvore (treemap) de uma pasta: até 2 níveis, só o que pesa
function treemap(dir, depth = 2) {
  if (!tree) return null;
  const node = tree.nodes.get(path.resolve(dir).toLowerCase());
  if (!node) return null;
  const mk = (n, d) => {
    const kids = d > 0 ? n.kids.filter(k => (k.total || 0) > 0).sort((a, b) => b.total - a.total).slice(0, 40).map(k => mk(k, d - 1)) : [];
    const rest = (n.total || 0) - kids.reduce((a, k) => a + k.size, 0);
    if (kids.length && rest > 0) kids.push({ name: '(arquivos)', p: n.p, size: rest, files: true });
    return { name: path.basename(n.p) || n.p, p: n.p, size: n.total || 0, kids };
  };
  return mk(node, depth);
}

function topFiles() { return tree ? tree.top.map(f => ({ ...f, name: path.basename(f.p), ...classify(f.p) })) : []; }

// Remove nós apagados da árvore em memória
function forget(p) {
  if (!tree) return;
  const n = tree.nodes.get(path.resolve(p).toLowerCase());
  if (n) {
    let up = n.parent; while (up) { up.total -= n.total || 0; up = up.parent; }
    if (n.parent) n.parent.kids = n.parent.kids.filter(k => k !== n);
    tree.nodes.delete(n.p.toLowerCase());
  }
  tree.top = tree.top.filter(f => f.p.toLowerCase() !== path.resolve(p).toLowerCase());
}

// ---------- Preview ----------
const TEXT = /\.(txt|log|md|json|xml|ini|cfg|conf|csv|js|ts|py|bat|cmd|ps1|html|css|yml|yaml|lua|java|c|cpp|h|cs|rs|go|sql|reg|nfo)$/i;
const IMG = /\.(png|jpe?g|gif|webp|bmp|ico|svg)$/i;
const VID = /\.(mp4|webm|mkv|mov)$/i;
const AUD = /\.(mp3|wav|ogg|flac|m4a)$/i;

async function peek(p) {
  let s; try { s = await fsp.lstat(p); } catch (e) { return { error: e.code }; }
  const info = { p, name: path.basename(p), size: s.size, mtime: s.mtimeMs, ctime: s.birthtimeMs, dir: s.isDirectory(), ...classify(p) };
  if (info.dir) {
    let items = []; try { items = await fsp.readdir(p, { withFileTypes: true }); } catch { info.denied = true; }
    info.items = items.slice(0, 300).map(i => ({ name: i.name, dir: i.isDirectory() }));
    info.count = items.length;
    return info;
  }
  if (IMG.test(p)) info.kind = 'image';
  else if (VID.test(p)) info.kind = 'video';
  else if (AUD.test(p)) info.kind = 'audio';
  else if (TEXT.test(p) || s.size < 64 * 1024) {
    try {
      const fh = await fsp.open(p, 'r'); const buf = Buffer.alloc(Math.min(6000, s.size)); await fh.read(buf, 0, buf.length, 0); await fh.close();
      const bin = buf.slice(0, 1000).filter(b => b === 0).length > 5;
      info.kind = bin ? 'binary' : 'text';
      info.text = bin ? buf.slice(0, 256).toString('hex').replace(/(..)/g, '$1 ') : buf.toString('utf8');
    } catch (e) { info.kind = 'locked'; }
  } else info.kind = 'binary';
  return info;
}

// ---------- Duplicados ----------
async function hashFile(p, bytes) {
  return new Promise((resolve) => {
    const h = crypto.createHash('sha1');
    const st = fs.createReadStream(p, bytes ? { start: 0, end: bytes - 1 } : {});
    st.on('data', d => h.update(d)); st.on('end', () => resolve(h.digest('hex'))); st.on('error', () => resolve(null));
  });
}

// Pastas e tipos que pertencem a programas/jogos: cópias idênticas ali são intencionais
const DUP_SKIP_DIRS = /^(node_modules|\.git|\.svn|venv|\.venv|site-packages|__pycache__|steamapps|steam|riot games|epic games|xboxgames|windowsapps|common|battle\.net|ubisoft game launcher|ea games|gog galaxy|minecraft|\.minecraft|unity|android|sdk|jdk.*|python\d*|nodejs|program files.*)$/i;
const DUP_SKIP_EXT = /\.(dll|exe|sys|ocx|msi|cab|pak|vpk|uasset|uexp|ucas|utoc|assets|resource|bundle|bin|dat|so|jar|pyd|node|lib|pdb|ini|cfg|json|xml|manifest|cat|mui|db|ldb|log|lnk)$/i;

async function duplicates(root, minSize, onProgress) {
  cancelFlag = false;
  const rootLevel = classify(root).level;
  const bySize = new Map();
  const stack = [path.resolve(root)];
  let n = 0, last = 0;
  while (stack.length && !cancelFlag) {
    const d = stack.pop();
    let items; try { items = await fsp.readdir(d, { withFileTypes: true }); } catch { continue; }
    for (const it of items) {
      const p = path.join(d, it.name);
      if (it.isSymbolicLink()) continue;
      if (it.isDirectory()) { if (DUP_SKIP_DIRS.test(it.name) || it.name.startsWith('$')) continue; const c = classify(p); if (c.level === 'ok' || c.keep || (c.level === 'warn' && rootLevel === 'warn')) stack.push(p); continue; }
      if (DUP_SKIP_EXT.test(it.name)) continue;
      try { const s = await fsp.lstat(p); if (s.size >= minSize) { if (!bySize.has(s.size)) bySize.set(s.size, []); bySize.get(s.size).push({ p, size: s.size, mtime: s.mtimeMs }); n++; } } catch {}
    }
    if (Date.now() - last > 400) { last = Date.now(); onProgress && onProgress({ phase: 'listando', n, current: d }); }
  }
  const groups = [];
  const cands = [...bySize.values()].filter(g => g.length > 1);
  let done = 0;
  for (const g of cands) {
    if (cancelFlag) break;
    const partial = new Map();
    for (const f of g) { const h = await hashFile(f.p, 65536); if (!h) continue; if (!partial.has(h)) partial.set(h, []); partial.get(h).push(f); }
    for (const pg of partial.values()) {
      if (pg.length < 2) continue;
      const full = new Map();
      for (const f of pg) { const h = pg[0].size <= 65536 ? 'small' : await hashFile(f.p); if (!h) continue; if (!full.has(h)) full.set(h, []); full.get(h).push(f); }
      for (const fg of full.values()) if (fg.length > 1) groups.push({ size: fg[0].size, files: fg.sort((a, b) => a.mtime - b.mtime).map(f => ({ ...f, name: path.basename(f.p), ...classify(f.p) })) });
    }
    if (++done % 10 === 0) onProgress && onProgress({ phase: 'comparando', n: done, total: cands.length });
  }
  groups.sort((a, b) => b.size * (b.files.length - 1) - a.size * (a.files.length - 1));
  return groups;
}

module.exports = { scanTree, cancel, children, topFiles, forget, peek, duplicates, extensions, treemap };
