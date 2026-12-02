// ================= LAUDOS DE AUTÓPSIA =================
const GORE_MIN = [0, 50 * 1048576, 500 * 1048576, 2 * 1073741824, 8 * 1073741824];
const KIND_VICTIM = { es: { extinction: 'archivos temporales', quick: 'restos variados', spiral: 'páginas de memoria', vast: 'archivos y carpetas', lonely: 'copias duplicadas', buried: 'restos de la Papelera', end: 'procesos', purge: 'apps de Microsoft', slaughter: 'servicios', desolation: 'restos del sistema', leftovers: 'restos de programas' },
  ja: { extinction: '一時ファイル', quick: '雑多な残骸', spiral: 'メモリページ', vast: 'ファイルとフォルダー', lonely: '重複コピー', buried: 'ごみ箱の遺骸', end: 'プロセス', purge: 'Microsoft アプリ', slaughter: 'サービス', desolation: 'システムの残骸', leftovers: 'プログラムの残骸' },
  ru: { extinction: 'временных файлов', quick: 'разных останков', spiral: 'страниц памяти', vast: 'файлов и папок', lonely: 'дубликатов', buried: 'останков из Корзины', end: 'процессов', purge: 'приложений Microsoft', slaughter: 'служб', desolation: 'системных останков', leftovers: 'останков программ' },
  ko: { extinction: '임시 파일', quick: '각종 잔해', spiral: '메모리 페이지', vast: '파일과 폴더', lonely: '중복 사본', buried: '휴지통 유해', end: '프로세스', purge: 'Microsoft 앱', slaughter: '서비스', desolation: '시스템 잔해', leftovers: '프로그램 잔해' } };

function autopsy(kind, d = {}) {
  const lang = (STATE.cfg && STATE.cfg.lang) || 'pt';
  const G = GORE[lang] || GORE.pt;
  const T = G[kind] || (G._default ? { ...G._default, victim: (KIND_VICTIM[lang] || {})[kind] || G._default.victim } : null) || GORE.pt[kind] || GORE.pt.extinction;
  const U = G.ui;
  const n = d.n || 0, size = d.bytes || 0, s = d.survivors || 0;
  const fill = t => String(t).replace(/\{n\}/g, fmtNum(n)).replace(/\{size\}/g, fmtBytes(size)).replace(/\{s\}/g, fmtNum(s));
  const bytesForLevel = size || n * 30 * 1048576;
  const lvlIdx = GORE_MIN.reduce((a, min, i) => bytesForLevel >= min ? i : a, 0);
  const pct = Math.min(100, (lvlIdx + 1) / GORE_MIN.length * 100);
  if (STATE.cfg.fx.gore === false) {
    return modal({ title: 'VEREDITO', heading: esc(fill(T.victim)), body: `<div class="term-box" style="min-height:0">> ${fmtNum(n)} ${esc(T.victim)}${size ? `\n> ${fmtBytes(size)}` : ''}${s ? `\n> ${fmtNum(s)} ${esc(U.surv.toLowerCase())}` : ''}${(d.extra || []).map(x => '\n> ' + esc(x)).join('')}</div>` });
  }
  const take = (arr, k) => [...(arr || [])].sort(() => Math.random() - .5).slice(0, k).map(fill);
  const num = String(Math.floor(Math.random() * 900) + 100) + '/' + String(new Date().getFullYear()).slice(2);
  const art = pick(['../assets/img/blood_lain.jpg', '../assets/img/burn.jpg', '../assets/red/hands.jpg', '../assets/red/knives.jpg', '../assets/red/chains.jpg']);
  const sec = (t, arr) => arr.length ? `<div class="lau-sec">${t}</div>${arr.map(l => `<p>${esc(l)}</p>`).join('')}` : '';
  const html = `<div class="laudo" data-noi18n>
      <div class="lau-eyes" data-cap="${esc(U.conf || '')}"><img src="${pick(['../assets/img/eyes.jpg', '../assets/red/eyes2.jpg'])}" alt=""></div>
      <div class="lau-head">${esc(fill(T.head || ''))}</div>
      <div class="lau-grid">
        <div class="lau-txt">
          <div class="lau-kicker">${U.case}: #${num}</div>
          <h3 class="lau-h">${fmtNum(n)} <small>${esc(T.victim)}</small></h3>
          <div class="lau-kv"><span>${U.removed}</span><b>${size ? fmtBytes(size) : '—'}</b><span>${U.surv}</span><b>${fmtNum(s)}</b><span>${U.time}</span><b>${new Date().toLocaleString()}</b><span>${U.state}</span><b>${esc(pick(G.state))}</b></div>
          <div class="lau-cause">${U.cause}: <b>${esc(pick(T.cause))}</b></div>
          <div class="lau-story">
            ${sec(U.ext, take(T.ext, 2))}
            ${sec(U.int, take(T.int, 2))}
            ${sec(U.dyn, take(T.lines, 3))}
            ${s && T.surv && T.surv.length ? `<div class="lau-next"><b>${U.next}</b><p>${esc(fill(pick(T.surv)))}</p></div>` : ''}
            ${(d.extra || []).map(x => `<p class="lau-extra">› ${esc(x)}</p>`).join('')}
            ${sec(U.end, take(T.end, 1))}
          </div>
          <div class="lau-lvl"><span>${U.lvl}</span><div class="lau-bar"><i style="width:${pct}%"></i></div><b>${U.levels[lvlIdx]}</b></div>
          <div class="lau-sign">${esc(U.sign)}</div>
        </div>
        <div class="lau-art"><img src="${art}" alt=""><span>${U.evidence} A-${num.split('/')[0]}</span></div>
      </div></div>`;
  return modal({ title: `${U.title} Nº ${num} // ${U.inst}`, danger: true, wide: true, buttons: [{ label: U.archive, value: true, cls: 'dark' }], body: html });
}
