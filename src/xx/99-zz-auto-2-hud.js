// 99-zz-auto-2-hud.js — 自動模式的畫面：圓鈕「自動」（開著時外圈慢慢轉）、一行狀態、長按（右鍵）叫出的小卡、暫歇選單裡的設定。
//   觸控的位置跟著 81-touch-ui.js 的版面；桌面放在技能列最左邊。說明：docs/modules/auto.md
(() => {
'use strict';
const XX = window.XX, A = XX && XX.auto, H = XX && XX.hud, D = document; if (!A || !A.toggle || !H || !H.seg) return;
const TOUCH = D.body.classList.contains('touch'), $ = (s, r) => (r || D).querySelector(s), SERIF = '"Noto Serif TC","Songti TC","PMingLiU",serif', KAI = '"Kaiti TC","STKaiti","BiauKai","DFKai-SB","KaiTi","Noto Serif TC","Songti TC",serif';
const el = (tag, id, html, p) => { const e = D.createElement(tag); if (id) e.id = id; if (html != null) e.innerHTML = html; if (p) p.appendChild(e); return e; };
el('style', null, `
#xaB{position:relative;flex:none;width:50px;height:50px;padding:0;border:0;border-radius:50%;pointer-events:auto;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;
  background:radial-gradient(circle at 38% 28%,rgba(78,58,42,.94),rgba(28,20,14,.9) 62%,rgba(14,10,7,.92));box-shadow:0 0 0 1px rgba(236,211,145,.82),0 0 0 3px rgba(18,12,8,.55),0 3px 10px rgba(0,0,0,.45);color:#ecd391;transition:filter .12s,transform .12s,color .2s}
#xaB:hover{filter:brightness(1.2)}#xaB:active,#xaB.dn{transform:scale(.93);filter:brightness(1.4)}#xaB:focus-visible{outline:2px solid #f0d790;outline-offset:4px}
#xaB b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:700 17px/1 ${KAI};letter-spacing:0;text-shadow:0 1px 3px #000}
#xaB em{position:absolute;right:-5px;top:-5px;width:19px;height:19px;border-radius:50%;background:#2a1d13;box-shadow:0 0 0 1px rgba(236,211,145,.8);font:700 11.5px/19px ${KAI};font-style:normal;text-align:center;color:#ecd391}
#xaB u{position:absolute;inset:-5px;border-radius:50%;opacity:0;transition:opacity .25s;text-decoration:none;background:conic-gradient(from 0deg,rgba(150,236,190,.22) 0 6%,#9ff0c4 26%,#f6e3a4 33%,rgba(150,236,190,.22) 34% 40%,rgba(150,236,190,.22) 56%,#9ff0c4 76%,#f6e3a4 83%,rgba(150,236,190,.22) 84%);
  -webkit-mask:radial-gradient(closest-side,transparent calc(100% - 4.6px),#000 calc(100% - 4px));mask:radial-gradient(closest-side,transparent calc(100% - 4.6px),#000 calc(100% - 4px))}
#xaB.on{color:#f2ffe9;background:radial-gradient(circle at 38% 28%,#4d8a68,#1f5a42 60%,#0f3527)}#xaB.on u{opacity:1;animation:xaSpin 5s linear infinite}#xaB.on em{background:#1d4f3a;color:#eafff0}
#xaB.hold u{animation-play-state:paused;opacity:.45}#xaB.hold{filter:saturate(.45)}
@keyframes xaSpin{to{transform:rotate(1turn)}}
@media (prefers-reduced-motion:reduce){#xaB.on u{animation:none}}
#xaB .ky{position:absolute;left:50%;bottom:-13px;transform:translateX(-50%);min-width:21px;height:17px;padding:0 5px;font:700 11px/16px ${SERIF};text-align:center;color:#26221e;background:linear-gradient(#fbf6e9,#e2d6ba);border:1px solid #a8843a;border-radius:2px;box-shadow:0 1px 3px rgba(0,0,0,.5)}
#xaS{position:absolute;display:none;max-width:250px;padding:3px 12px 4px 10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;pointer-events:none;font:600 12.5px/1.4 ${SERIF};letter-spacing:.04em;color:#e9ffe9;text-shadow:0 1px 2px #000;background:linear-gradient(90deg,rgba(18,40,30,.82),rgba(18,30,24,.5) 75%,rgba(18,30,24,0));border-left:2px solid #9ff0c4;border-radius:2px}
#xaS.on{display:block}#xaS b{color:#f3dd9c;font-weight:700}
#xaC{position:fixed;z-index:47;display:none;box-sizing:border-box;width:236px;padding:10px 12px 12px;border-radius:4px;color:#f6efe0;font:600 13px/1.4 ${SERIF};background:linear-gradient(180deg,rgba(38,27,19,.97),rgba(20,14,10,.97));box-shadow:0 0 0 1px rgba(236,211,145,.7),0 0 0 4px rgba(18,12,8,.6),0 8px 26px rgba(0,0,0,.5);-webkit-user-select:none;user-select:none}
#xaC.on{display:block}#xaC .r{display:flex;align-items:center;gap:8px;margin-top:7px}#xaC .r>span{flex:none;width:34px;color:#ecd391}#xaC .r:first-child{margin-top:0}
#xaC .xh-seg{flex:1;display:flex;border-color:rgba(236,211,145,.55);background:rgba(255,240,208,.05)}#xaC .xh-seg button{flex:1;min-width:0;height:40px;padding:0;color:#efe3c8;border-left-color:rgba(236,211,145,.3);touch-action:manipulation}#xaC .xh-seg button:hover{background:rgba(236,211,145,.16)}#xaC .xh-seg button.on{background:#2c7355;color:#f4fff0}
#xaC p{margin:9px 0 0;font:500 11.5px/1.5 ${SERIF};color:#d9ccb0}
.xh-row[data-r^=xa]>span{white-space:nowrap}#xhPause .ls>.xa-n{height:auto;margin:0 0 4px;text-align:left;line-height:1.55;flex:none}
body.touch #xaB{position:absolute;width:var(--btn);height:var(--btn);left:calc(var(--sl) + 12px + var(--map) + 14px + var(--btn) + 12px);top:calc(var(--st) + 8px)}body.touch #xaB b{font-size:16px}
body.touch #xaS{left:50%;transform:translateX(-50%);bottom:calc(var(--sb) + 52px);max-width:min(250px,calc(var(--pw) - 60px));font-size:12px;padding:2px 14px 3px;text-align:center;border-left:0;border-radius:11px;background:rgba(18,36,28,.72);box-shadow:0 0 0 1px rgba(159,240,196,.4)}
@media (orientation:portrait){body.touch #xaB{left:calc(var(--sl) + 98px + var(--btn) + 12px);top:calc(var(--st) + 56px)}body.touch #xaB b{font-size:15px}body.touch #xtSide{width:min(224px,calc(100vw - 212px - var(--sl) - var(--sr)))}body.touch #xaS{left:calc(var(--sl) + 14px);transform:none;max-width:calc(100vw - var(--sl) - 14px - var(--k)*100px)}}
body:not(.touch) #xaS{right:max(20px,env(safe-area-inset-right));bottom:calc(max(14px,env(safe-area-inset-bottom)) + 98px)}
body:is(.xh-modal,.xh-menu,.xt-panel,.xc-open) #xaC,body:not([data-xs=play]) #xaC{display:none}
`, D.head);
const GL = ['怪', '採', '兼'], bar = $('#xhSB'), host = TOUCH ? $('#xt') : bar; if (!host) return;
const b = el('button', 'xaB', '<u></u><b>自動</b><em></em>' + (TOUCH ? '' : '<span class="ky">2</span>')); b.type = 'button'; b.setAttribute('aria-label', '自動模式'); const em = $('em', b);
if (TOUCH) host.appendChild(b); else { const s = el('div'); s.className = 'sep'; bar.prepend(b, s); }
const line = el('div', 'xaS', '', TOUCH ? host : bar.parentNode); if (TOUCH) $('#vbAtk') && line.setAttribute('aria-live', 'off');
if (!TOUCH) b.title = '自動打怪、採集（2）。右鍵：選打怪、採集、範圍';

// ---- 小卡：做什麼、多遠、服丹 ---------------------------------------------------------------------------------------------------
const ROWS = [['k', '找', [[0, '打怪'], [1, '採集'], [2, '兩者']]], ['r', '範圍', [[0, '近'], [1, '中'], [2, '遠']]], ['p', '服丹', [[0, '三成'], [1, '五成'], [2, '不吃']]]];
const NOTE = '高出自己三級以上的不打，首領不碰。丹只吃行囊裡帶著的。', card = el('div', 'xaC', '', D.body); let segs = [];
for (const [k, n, items] of ROWS) { const r = el('div', null, '<span>' + n + '</span>', card); r.className = 'r'; segs.push(H.seg(r, items, () => A.cfg[k], v => A.set(k, v))); } el('p', null, NOTE, card);
for (const t of ['pointerdown', 'mousedown', 'click', 'contextmenu', 'touchstart', 'wheel']) card.addEventListener(t, e => { e.stopPropagation(); if (t === 'contextmenu') e.preventDefault(); }, { passive: true, capture: false });
function open(v) { if (v === card.classList.contains('on')) return; card.classList.toggle('on', v); if (!v) return; const r = b.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight; card.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))) + 'px'; card.style.top = Math.round(r.top > innerHeight / 2 ? r.top - h - 14 : r.bottom + 10) + 'px'; }
addEventListener('pointerdown', e => { if (card.classList.contains('on') && !card.contains(e.target) && !b.contains(e.target)) open(false); }, true);

// ---- 按一下開關，長按或右鍵叫小卡 -------------------------------------------------------------------------------------------------
let tm = 0, long = false, pid = -1;
b.addEventListener('pointerdown', e => { e.stopPropagation(); if (e.button > 0) return; pid = e.pointerId; long = false; b.classList.add('dn'); clearTimeout(tm); tm = setTimeout(() => { long = true; b.classList.remove('dn'); open(true); }, 420); });
addEventListener('pointerup', e => { if (e.pointerId !== pid) return; pid = -1; clearTimeout(tm); b.classList.remove('dn'); if (long) return; const r = b.getBoundingClientRect(); if (e.clientX < r.left - 12 || e.clientX > r.right + 12 || e.clientY < r.top - 12 || e.clientY > r.bottom + 12) return; if (card.classList.contains('on')) { open(false); return; } tap(); }, true);
addEventListener('pointercancel', e => { if (e.pointerId === pid) { pid = -1; clearTimeout(tm); b.classList.remove('dn'); } }, true);
for (const t of ['mousedown', 'touchstart', 'dblclick']) b.addEventListener(t, e => e.stopPropagation(), { passive: true });
b.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); if (!TOUCH) open(!card.classList.contains('on')); });
b.addEventListener('click', e => { e.stopPropagation(); if (e.detail === 0) tap(); b.blur(); });      // 鍵盤、輔助工具
function tap() { const v = A.toggle(); if (v && TOUCH) { const s = XX.save && XX.save.get ? XX.save.get('autoHint', 0) : 1; if (!s) { XX.ui.toast('長按「自動」可選打怪、採集、範圍'); XX.save.set('autoHint', 1); } } }

// ---- 狀態 -------------------------------------------------------------------------------------------------------------------
const c = { on: null, h: null, k: -1, t: null }, tile = $('#xhQuickMenu [data-qm=auto] span'); let acc = 0; const esc = s => String(s).replace(/[&<>"]/g, q => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[q]));
function sync() {
  const on = A.on, h = on && A.mode().paused, k = A.cfg.k; if (on !== c.on) { c.on = on; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); line.classList.toggle('on', on); if (tile) tile.textContent = on ? '停止自動' : '自動'; if (on) open(false); }
  if (h !== c.h) { c.h = h; b.classList.toggle('hold', !!h); } if (k !== c.k) { c.k = k; em.textContent = GL[k]; }
  if (on) { const t = A.text(); if (t !== c.t) { c.t = t; line.innerHTML = '<b>自動</b>・' + esc(t); } }
}
XX.reg('tick', function autoHud(dt) { if ((acc += dt) < .15) return; acc = 0; sync(); }, 'autoHud'); XX.on('auto', sync); XX.on('autoCfg', () => { for (const s of segs) void s; sync(); if (H.segSync) H.segSync(); });
if (XX.drawUI) XX.on('state', () => { open(false); sync(); }); sync();

// ---- 暫歇選單（手把也由這裡改） ------------------------------------------------------------------------------------------------
{ const at = $('#xhPause .xh-row[data-r=tod]'); if (at) { const L = ['自動・找', '自動・範圍', '自動・服丹']; ROWS.forEach(([k, , items], i) => { const r = el('div', null, '<span>' + L[i] + '</span>'); r.className = 'xh-row'; r.dataset.r = 'xa' + k; at.before(r); H.seg(r, items, () => A.cfg[k], v => A.set(k, v)); }); const n = el('div', null, '範圍：離開啟處約 ' + A.tune.R.join('、') + ' 公尺。' + NOTE); n.className = 'xh-qinfo xa-n'; at.before(n); } }
A.card = open;
})();
