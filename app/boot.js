// Inicializador do Day of Judgement.
// Se uma atualização baixada do GitHub existir (userData/updates/<versão>/app.asar) e for mais nova
// que a embutida, ela é carregada no lugar. Se falhar duas vezes seguidas, volta para a embutida sozinho.
const { app } = require('electron');
const path = require('path');
const fs = require('fs');

const BUNDLED = require('./package.json').version;
const mainBundled = path.join(__dirname, 'main.js');
function cmp(a, b) { const x = String(a).split('.').map(n => parseInt(n, 10) || 0), y = String(b).split('.').map(n => parseInt(n, 10) || 0); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0) ? 1 : -1; } return 0; }

let target = mainBundled;
try {
  if (!process.argv.includes('--no-update')) {
    const dir = path.join(app.getPath('userData'), 'updates');
    const cur = JSON.parse(fs.readFileSync(path.join(dir, 'current.json'), 'utf8'));
    const asar = path.join(dir, cur.version, 'app.asar');
    const flagP = path.join(dir, 'boot.json');
    let flag = {}; try { flag = JSON.parse(fs.readFileSync(flagP, 'utf8')); } catch {}
    const tries = flag.version === cur.version ? (flag.tries || 0) : 0;
    if (tries < 2 && cmp(cur.version, BUNDLED) > 0 && require('original-fs').existsSync(asar)) {
      fs.writeFileSync(flagP, JSON.stringify({ version: cur.version, tries: tries + 1 }));
      global.__DOJ_UPDATE__ = { version: cur.version, asar, shell: BUNDLED };
      target = path.join(asar, 'main.js');
    }
  }
} catch {}

try { require(target); }
catch (e) {
  if (target === mainBundled) throw e;
  global.__DOJ_UPDATE__ = null;
  require(mainBundled);
}
