// 98-u-dao-2-ui.js — 道韻的一行小字：「跑步・道韻漸濃」。淡淡地出現、三秒就走，不擋手、不報數字。什麼時候說由 98-u-dao-1-core.js 決定。
(() => {
'use strict';
const XX = window.XX; if (!XX || !XX.dao) return; const D = document;
const st = D.createElement('style'); st.textContent = `#xxDao{position:fixed;z-index:45;left:50%;top:calc(20% + env(safe-area-inset-top));transform:translateX(-50%);padding:3px 26px;font:600 14px/1.6 "Noto Serif TC","Songti TC",serif;letter-spacing:.22em;text-indent:.22em;white-space:nowrap;color:#eef4e6;text-shadow:0 1px 2px rgba(10,20,14,.95),0 0 9px rgba(10,20,14,.7);background:linear-gradient(90deg,transparent,rgba(24,40,32,.42) 25% 75%,transparent);opacity:0;transition:opacity .7s;pointer-events:none}
#xxDao.on{opacity:1}#xxDao.big{color:#f6e6b4}body[data-xs=title] #xxDao,body.xh-modal #xxDao,body.xxw-on #xxDao{visibility:hidden}@media (max-width:600px){#xxDao{top:calc(27% + env(safe-area-inset-top));font-size:13px;padding:3px 18px;letter-spacing:.14em}}@media (max-height:480px){#xxDao{top:17%;font-size:13px}}`;
D.head.appendChild(st); const E = D.createElement('div'); E.id = 'xxDao'; E.setAttribute('role', 'status'); D.body.appendChild(E);
const L = []; let t = 0, on = false;
XX.on('daoHint', (s, big) => { if (L.length > 2) L.shift(); L.push([s, big]); });
// 接著出現：前一句走了才換下一句；開著面板就等
XX.reg('tick', function daoUi(dt, raw) {
  if (!on && !L.length) return; t -= raw || 0; if (t > 0) return;
  if (on) { on = false; E.classList.remove('on'); t = .8; return; } if (XX.state !== 'play') return;
  const q = L.shift(); E.textContent = q[0]; E.className = 'on' + (q[1] ? ' big' : ''); on = true; t = 3;
}, 'daoUi');
})();
