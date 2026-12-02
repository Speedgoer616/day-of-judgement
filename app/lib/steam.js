// Leitura da biblioteca Steam: pastas, jogos instalados (appmanifest) e jogos não-Steam adicionados (shortcuts.vdf).
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const { ps } = require('./ps');

let cache = null;

async function root() {
  if (cache && cache.root !== undefined) return cache.root;
  let r = null;
  try { r = (await ps(`(Get-ItemProperty 'HKCU:\\Software\\Valve\\Steam' -Name SteamPath -ErrorAction Stop).SteamPath`, { timeout: 15000 })).trim().replace(/\//g, '\\'); } catch {}
  if (!r) for (const c of ['C:\\Program Files (x86)\\Steam', 'C:\\Program Files\\Steam']) if (fs.existsSync(c)) { r = c; break; }
  cache = { root: r && fs.existsSync(r) ? r : null };
  return cache.root;
}

// parser simples de VDF texto ("chave" "valor")
function vdfValues(txt, key) { const re = new RegExp('"' + key + '"\\s+"([^"]*)"', 'gi'); const out = []; let m; while ((m = re.exec(txt))) out.push(m[1].replace(/\\\\/g, '\\')); return out; }

async function libraries() {
  const r = await root(); if (!r) return [];
  const libs = new Set([r]);
  try { const t = await fsp.readFile(path.join(r, 'steamapps', 'libraryfolders.vdf'), 'utf8'); vdfValues(t, 'path').forEach(p => libs.add(p)); } catch {}
  return [...libs].filter(p => fs.existsSync(path.join(p, 'steamapps')));
}

async function games() {
  const out = [];
  for (const lib of await libraries()) {
    let files = []; try { files = await fsp.readdir(path.join(lib, 'steamapps')); } catch {}
    for (const f of files) {
      if (!/^appmanifest_\d+\.acf$/i.test(f)) continue;
      try {
        const t = await fsp.readFile(path.join(lib, 'steamapps', f), 'utf8');
        const appid = vdfValues(t, 'appid')[0], name = vdfValues(t, 'name')[0], installdir = vdfValues(t, 'installdir')[0], size = +(vdfValues(t, 'SizeOnDisk')[0] || 0);
        if (installdir) out.push({ appid, name, installdir, lib, dir: path.join(lib, 'steamapps', 'common', installdir), size, steam: true });
      } catch {}
    }
  }
  // ferramentas da Steam (Proton, redistribuíveis, SDKs) não são jogos
  return out.filter(g => !/steamworks common redistributables|proton|steam linux runtime|sdk|dedicated server/i.test(g.name || ''));
}

// jogos não-Steam salvos na biblioteca: userdata/<id>/config/shortcuts.vdf (VDF binário)
async function shortcuts() {
  const r = await root(); if (!r) return [];
  const out = [];
  let users = []; try { users = await fsp.readdir(path.join(r, 'userdata')); } catch {}
  for (const u of users) {
    let buf; try { buf = await fsp.readFile(path.join(r, 'userdata', u, 'config', 'shortcuts.vdf')); } catch { continue; }
    const s = buf.toString('latin1');
    const re = /\x01appname\x00([^\x00]*)\x00\x01exe\x00([^\x00]*)\x00/gi; let m;
    while ((m = re.exec(s))) { const exe = Buffer.from(m[2], 'latin1').toString('utf8').replace(/^"|"$/g, ''); out.push({ name: Buffer.from(m[1], 'latin1').toString('utf8'), exe, steam: false }); }
  }
  return out;
}

async function cachePaths() {
  const r = await root(); const libs = await libraries();
  const LOCAL = process.env.LOCALAPPDATA || '';
  return {
    client: r ? [path.join(r, 'appcache', 'httpcache'), path.join(r, 'depotcache'), path.join(r, 'logs'), path.join(r, 'dumps')] : [],
    web: [path.join(LOCAL, 'Steam', 'htmlcache')],
    shader: libs.map(l => path.join(l, 'steamapps', 'shadercache')),
    temp: libs.flatMap(l => [path.join(l, 'steamapps', 'temp')]),
  };
}

function reset() { cache = null; }
module.exports = { root, libraries, games, shortcuts, cachePaths, reset };
