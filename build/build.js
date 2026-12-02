// Empacota o app para Windows x64. Uso: cd build && npm install && node build.js
const path = require('path');
const { packager } = require('@electron/packager');
const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'app');
const { version } = require(path.join(APP, 'package.json'));
(async () => {
  const out = await packager({
    dir: APP, out: path.join(ROOT, 'dist'), platform: 'win32', arch: 'x64', electronVersion: '45.4.1',
    name: 'Day of Judgement', executableName: 'Day of Judgement', icon: path.join(APP, 'assets', 'icon.ico'), overwrite: true, asar: true, prune: false,
    appCopyright: 'Matheus 2026', appVersion: version,
    win32metadata: { CompanyName: 'Matheus', FileDescription: 'Day of Judgement', ProductName: 'Day of Judgement', 'requested-execution-level': 'requireAdministrator' },
    ignore: [/node_modules/, /package-lock\.json/, /assets[\\/]debloat/, /assets[\\/]licenses/],
    extraResource: [path.join(APP, 'assets', 'debloat'), path.join(APP, 'assets', 'licenses')],
  });
  console.log(out);
})().catch(e => { console.error(e); process.exit(1); });
