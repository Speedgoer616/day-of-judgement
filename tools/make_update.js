// Gera um pacote de atualização rápida (sem novo .exe) para publicar numa Release do GitHub.
// Uso:  node tools/make_update.js 3.0.1 "o que mudou"
// Saída: dist/update/doj-app.asar + dist/update/doj-update.json (assinado com tools/keys/update-private.pem)
// Depois: gh release create v3.0.1 dist/update/doj-app.asar dist/update/doj-update.json --repo Speedgoer616/day-of-judgement --notes "o que mudou"
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const os = require('os');
const { pathToFileURL } = require('url');
async function loadAsar() { try { return await import('@electron/asar'); } catch {} try { return await import(pathToFileURL(path.join(__dirname, '..', 'build', 'node_modules', '@electron', 'asar', 'lib', 'asar.js')).href); } catch {} console.error('Instale o empacotador: npm install @electron/asar (dentro da pasta tools)'); process.exit(1); }

const ROOT = path.join(__dirname, '..');
const [version, notes = ''] = process.argv.slice(2);
if (!/^\d+\.\d+\.\d+$/.test(version || '')) { console.error('Informe a versão: node tools/make_update.js 3.0.1 "notas"'); process.exit(1); }
const keyFile = path.join(__dirname, 'keys', 'update-private.pem');
if (!fs.existsSync(keyFile)) { console.error('Chave privada não encontrada em tools/keys/update-private.pem'); process.exit(1); }

(async () => {
  const asar = await loadAsar();
  const out = path.join(ROOT, 'dist', 'update'); fs.mkdirSync(out, { recursive: true });
  // cópia limpa do app (sem node_modules e sem os .reg, que ficam em resources/ do executável)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'doj-upd-'));
  const SKIP = new Set(['node_modules', 'package-lock.json']);
  const copy = (src, dst) => { for (const e of fs.readdirSync(src, { withFileTypes: true })) { if (SKIP.has(e.name)) continue; const s = path.join(src, e.name), d = path.join(dst, e.name); if (e.isDirectory()) { if (s.endsWith(path.join('assets', 'debloat')) || s.endsWith(path.join('assets', 'licenses'))) continue; fs.mkdirSync(d, { recursive: true }); copy(s, d); } else fs.copyFileSync(s, d); } };
  copy(path.join(ROOT, 'app'), tmp);
  const pkg = JSON.parse(fs.readFileSync(path.join(tmp, 'package.json'), 'utf8')); pkg.version = version; fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify(pkg, null, 2));
  const file = path.join(out, 'doj-app.asar');
  await asar.createPackage(tmp, file);
  fs.rmSync(tmp, { recursive: true, force: true });
  const buf = fs.readFileSync(file);
  const m = { version, sha256: crypto.createHash('sha256').update(buf).digest('hex'), size: buf.length, minShell: '3.0.0', notes, date: new Date().toISOString() };
  const msg = `${m.version}\n${m.sha256}\n${m.minShell}\n${m.size}`;
  m.sig = crypto.sign(null, Buffer.from(msg), fs.readFileSync(keyFile, 'utf8')).toString('base64');
  fs.writeFileSync(path.join(out, 'doj-update.json'), JSON.stringify(m, null, 2));
  console.log(`ok: ${file} (${(buf.length / 1048576).toFixed(1)} MB)`);
  console.log(`publique com:\n  gh release create v${version} "${file}" "${path.join(out, 'doj-update.json')}" --repo Speedgoer616/day-of-judgement --title "v${version}" --notes "${notes.replace(/"/g, "'")}"`);
})();
