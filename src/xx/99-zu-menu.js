// 99-zu-menu.js — 收過的選單：選單只留角色、行囊、輿圖、任務、社交這幾塊，其餘從面板裡進去
//   角色：技能書、換裝、情緣譜（點左上角的名字直接開角色）。輿圖：青州、飛舟、召舟、修練塔、洞府、回府。
//   任務錄裡有「前往任務」（99-saga-1-engine）；社交和連線兩個面板互相切（96-social-mmo、93-multiplayer）。
//   丹、器、合成、妖核只在爐前或自己家裡開（80-hud 的 stove）；靈田只在洞府。
const XX = window.XX; if (!XX || !XX.hud || !XX.hud.go) return;
const D = document, love = () => !XX.romance || XX.romance.heroOk();
const ROWS = {
  xhSheet: [['book', '技能書'], ['equip', '換裝'], ['love', '情緣譜', love], ['hush', '收斂氣息']],
  xhMapP: [['qz', '青州大地圖'], ['boat', '飛舟'], ['callBoat', '召舟'], ['tower', '修練塔'], ['house', '洞府'], ['goHome', '回府'], ['farm', '靈田', () => !!(XX.farm && XX.farm.remote && XX.farm.remote('home'))]]
};
// ---- 圖示：全部用線條畫（48×48），金線、淡色填底 ----
const F = 'fill="currentColor" fill-opacity=".22"', S_ = 'fill="currentColor" stroke="none"';
const ICON = {
  sheet: `<circle cx="24" cy="7.5" r="3.5" ${S_}/><circle cx="24" cy="17" r="8" ${F}/><path d="M8 43c1-10 8-15 16-15s15 5 16 15z" ${F}/><path d="M17 30l7 9 7-9M24 39v4"/>`,
  bag: `<path d="M17 15c-8 6-11 13-9 20 2 6 8 8 16 8s14-2 16-8c2-7-1-14-9-20z" ${F}/><path d="M17 15l-3-8c4 2 6 2 10 0 4 2 6 2 10 0l-3 8M15 16h18M29 17c2 5 5 6 7 10"/><circle cx="24" cy="30" r="5"/>`,
  map: `<path d="M6 11l12-4 12 5 12-4v29l-12 4-12-5-12 4z" ${F}/><path d="M18 7v29M30 12v29"/><path d="M11 32c4-2 5-9 10-9s6 6 10 2 4-6 6-7" stroke-dasharray="1 5"/><circle cx="37" cy="17" r="3.5" ${S_}/>`,
  saga: `<path d="M11 9h26v30H11z" ${F}/><path d="M8 9h32M8 39h32M19 9v30M29 9v30" /><circle cx="35" cy="35" r="10" fill="#8f2f24" stroke="#e8c978"/><path d="M30.5 35l3 3.2 6-6.4" stroke="#fff2cc"/>`,
  social: `<circle cx="17" cy="16" r="7" ${F}/><path d="M4 40c1-9 6-14 13-14s12 5 13 14z" ${F}/><circle cx="34" cy="19" r="5.5"/><path d="M33 29c6 0 10 4 11 11h-9"/>`,
  beast: `<path d="M24 25c-6 0-12 8-11 13s5 4 11 4 10 1 11-4-5-13-11-13z" ${F}/><ellipse cx="10.5" cy="23" rx="4" ry="5.5" ${F}/><ellipse cx="18.5" cy="13" rx="4" ry="6" ${F}/><ellipse cx="29.5" cy="13" rx="4" ry="6" ${F}/><ellipse cx="37.5" cy="23" rx="4" ry="5.5" ${F}/>`,
  home: `<path d="M5 22c8-2 14-7 19-13 5 6 11 11 19 13" /><path d="M11 22v19h26V22" ${F}/><path d="M20 41V29h8v12M15 28h4M29 28h4"/>`,
  med: `<circle cx="24" cy="11" r="5.5" ${F}/><path d="M24 18c-7 0-9 7-10 14l10-4 10 4c-1-7-3-14-10-14z" ${F}/><path d="M7 38c6-6 12-6 17-2 5-4 11-4 17 2-6 5-12 4-17 2-5 2-11 3-17-2z"/>`,
  gm: `<path d="M24 5l5 13 14 1-11 9 4 14-12-8-12 8 4-14-11-9 14-1z" ${F}/>`,
  scan: `<path d="M5 24c5-9 12-13 19-13s14 4 19 13c-5 9-12 13-19 13S10 33 5 24z" ${F}/><circle cx="24" cy="24" r="7"/><circle cx="24" cy="24" r="2.5" ${S_}/><path d="M24 4v4M10 8l3 4M38 8l-3 4"/>`,
  mouse: `<path d="M24 6c-8 0-12 6-12 13v10c0 8 5 13 12 13s12-5 12-13V19c0-7-4-13-12-13z" ${F}/><path d="M24 6v14M12 20h24"/>`,
  pause: `<path d="M21 5h6l1 5 4 2 4-3 4 4-3 4 2 4 5 1v6l-5 1-2 4 3 4-4 4-4-3-4 2-1 5h-6l-1-5-4-2-4 3-4-4 3-4-2-4-5-1v-6l5-1 2-4-3-4 4-4 4 3 4-2z" ${F}/><circle cx="24" cy="25" r="6"/>`,
  yield: `<path d="M13 43V6"/><path d="M13 8c8-4 14 4 24 0v18c-10 4-16-4-24 0z" ${F}/>`,
  book: `<path d="M24 12c-5-4-12-5-18-3v28c6-2 13-1 18 3 5-4 12-5 18-3V9c-6-2-13-1-18 3z" ${F}/><path d="M24 12v28M11 17h8M11 23h8M29 17h8M29 23h8"/>`,
  equip: `<path d="M17 7l7 5 7-5 12 8-5 9-4-2v20H14V22l-4 2-5-9z" ${F}/><path d="M17 7l7 14 7-14M14 29h20"/>`,
  love: `<path d="M24 40S7 30 7 18c0-6 4-9 9-9 4 0 6 2 8 5 2-3 4-5 8-5 5 0 9 3 9 9 0 12-17 22-17 22z" ${F}/>`,
  qz: `<path d="M5 41V22h6v-5h5v5h16v-5h5v5h6v19z" ${F}/><path d="M18 41V32c0-4 3-6 6-6s6 2 6 6v9M10 17l14-9 14 9"/>`,
  boat: `<path d="M5 31h38l-7 10H13z" ${F}/><path d="M24 31V6l13 20H24M24 10L12 27h12"/>`,
  callBoat: `<path d="M6 33h30l-6 9H12z" ${F}/><path d="M20 33V12l10 16H20"/><path d="M34 6a12 12 0 0110 10M33 12a6 6 0 016 6"/>`,
  tower: `<path d="M24 4v6M14 17l10-7 10 7zM11 29l13-8 13 8zM8 42l16-9 16 9z" ${F}/><path d="M17 17v6M31 17v6M15 29v7M33 29v7"/>`,
  house: `<path d="M4 20l20-12 20 12M9 19v4M39 19v4"/><path d="M9 41V24h30v17" ${F}/><path d="M5 41h38M16 24v17M32 24v17M21 41V31h6v10"/>`,
  goHome: `<path d="M6 23L22 9l16 14"/><path d="M11 21v20h22V21" ${F}/><path d="M45 32H24m7-7l-7 7 7 7"/>`
};
ICON.hush = `<circle cx="24" cy="24" r="7" ${F}/><path d="M24 4v7M24 37v7M4 24h7M37 24h7" stroke-dasharray="2 6"/><path d="M10 10l7 7M38 10l-7 7M10 38l7-7M38 38l-7-7"/><path d="M12 17h5v-5M36 17h-5v-5M12 31h5v5M36 31h-5v5"/>`;
ICON.farm = `<path d="M24 40V20"/><path d="M24 24c-9 1-14-4-14-13 9-1 14 4 14 13zM24 20c0-8 5-13 14-12 0 8-5 13-14 12z" ${F}/><path d="M7 41h34"/>`;
const svg = k => '<svg class="xh-ic" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + ICON[k] + '</svg>';
function paint() { for (const b of D.querySelectorAll('#xhQuickMenu [data-qm]')) { const k = b.dataset.qm, t = b.querySelector('b'); if (t && ICON[k] && !t.querySelector('svg')) t.innerHTML = svg(k); } }
XX.onReady(paint, 'menuIcons'); paint();
const css = D.createElement('style');
css.textContent = '.xh-nav{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:6px 10px}.xh-nav button{min-height:38px;padding:6px 14px}#xhMapP>.xh-nav{position:absolute;left:0;right:0;bottom:8px;z-index:6;pointer-events:none}#xhMapP>.xh-nav button{pointer-events:auto;background:rgba(30,22,14,.94);color:#f3e3b8;border:1px solid rgba(236,211,145,.75);box-shadow:0 4px 12px rgba(0,0,0,.5)}#xhQuickMenu button b .xh-ic{display:block;width:30px;height:30px}#xtMenu #xhQuickMenu>button b .xh-ic{width:34px;height:34px}.xh-nav button{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:74px}.xh-nav .xh-ic{width:28px;height:28px}#xhPF .nm-go{cursor:pointer;text-decoration:underline;text-decoration-color:rgba(236,211,145,.5);text-underline-offset:3px}';
D.head.appendChild(css);
function fill(id) {
  const P = D.getElementById(id); if (!P) return; let row = P.querySelector(':scope > .xh-nav');
  if (!row) { row = D.createElement('div'); row.className = 'xh-nav'; if (id === 'xhSheet') { const hr = P.querySelector('.xh-hr'); hr ? hr.after(row) : P.prepend(row); } else P.appendChild(row);
    row.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); b.blur(); if (b.dataset.go === 'hush') { if (XX.hush) { XX.hush.set(!XX.hush.on); fill(id); XX.ui.toast(XX.hush.on ? '收斂氣息：身上的靈光與法陣收起來了。' : '氣息外放：身上的靈光與法陣回來了。'); } return; } XX.hud.go(b.dataset.go); }); }
  XX.hud.qmVis();
  const html = ROWS[id].filter(([k, , when]) => (!when || when()) && (k === 'equip' || k === 'hush' || XX.hud.qmShown(k))).map(([k, t]) => '<button type="button" class="xh-btn" data-go="' + k + '">' + svg(k) + '<span>' + (k === 'hush' && XX.hush && XX.hush.on ? '收斂中' : t) + '</span></button>').join('');
  if (row.innerHTML !== html) row.innerHTML = html;
}
setInterval(() => { for (const id in ROWS) { const P = D.getElementById(id); if (P && P.classList.contains('on')) fill(id); } }, 200);
XX.on('hudModal', name => { const id = name === 'sheet' ? 'xhSheet' : name === 'map' ? 'xhMapP' : null; if (id) fill(id); });
