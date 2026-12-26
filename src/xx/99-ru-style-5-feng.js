// 99-ru-style-5-feng.js — 靈韻風水：院子分成九宮，各有五行；擺著哪一行、坐對了方位，各加一點點。沒有壞處，也不催人。
//   加成：床靠後牆 1%、門前開闊 1%、五行各 0.2%（有一件 0.1%、坐在自己的方位再 0.1%）；連靈韻全部合計最多 8%（洞府企劃第 9 節）。
//   佈置時按「風水」（鍵盤 F、手把 View 鍵）在地上看九宮；拿著東西時，合它的格子會亮起來。離開家也算數：床與門的結果記在存檔裡。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home; if (!IN || !H || !H.stat || !H.place) return;
const PM = H.place, D = document, ELS = ['木', '火', '土', '金', '水'];
const COL = { 木: [.36, .84, .42], 火: [1.0, .42, .26], 土: [.92, .72, .32], 金: [.90, .92, 1.0], 水: [.30, .60, 1.0] }, CSS = { 木: '#4f9a55', 火: '#c8452f', 土: '#b48a35', 金: '#8b93a3', 水: '#3f78b8' };
const Z9 = [['金', '西北'], ['水', '北'], ['土', '東北'], ['金', '西'], ['土', '中宮'], ['木', '東'], ['土', '西南'], ['火', '南'], ['木', '東南']], WHERE = { 木: '東邊、東南', 火: '南邊', 土: '正中、東北、西南', 金: '西邊、西北', 水: '北邊' }, LIKE = { 木: '花木、竹器', 火: '燈燭、爐火', 土: '陶石、蒲團', 金: '鐵器、櫃架', 水: '水缸、茶具' };
const side = () => { const s = H.state(), T = H.tier(); return H.isHome() ? IN.room.size[0] : T.size[s.grown | 0] || T.size[0]; };
const zoneAt = (x, z, W) => { const c = v => Math.min(2, Math.max(0, Math.floor(v / W * 3))); return c(z) * 3 + c(x); };

const st0 = H.stat;
const five = () => { const s = H.state(), W = side(), R = {}; for (const e of ELS) R[e] = [0, 0]; for (const q of s.objs) { const it = H.items[q[1]]; if (!it || !R[it.el]) continue; R[it.el][0]++; if (Z9[zoneAt(q[2] / 4, q[3] / 4, W)][0] === it.el) R[it.el][1]++; } return R; };
H.stat = function () {
  const r = st0(), s = H.state(), m = H.data('feng'); let bed = r.feng.includes('床靠後牆'), door = r.feng.includes('門前開闊'); if (H.isHome()) { m.bed = bed ? 1 : 0; m.door = door ? 1 : 0; m.tier = s.tier; } else if (m.tier === s.tier) { bed = !!m.bed; door = !!m.door; }
  const F = five(); let n = 0; for (const e of ELS) n += (F[e][0] ? 1 : 0) + (F[e][1] ? 1 : 0); r.five = F; r.pips = n; r.bed = bed; r.door = door; r.feng = [bed && '床靠後牆', door && '門前開闊', n === 10 && '五行俱全'].filter(Boolean); r.aFrom = H.tier().cap * r.part; r.fFrom = (bed ? .01 : 0) + (door ? .01 : 0) + n * .001; r.bonus = Math.min(.08, r.aFrom + r.fFrom); return r;
};
const pct = v => '+' + (v * 100).toFixed(1).replace(/\.0$/, '') + '%';

// ---- 一句話的提點 -----------------------------------------------------------------------------------------------------------
const hint = r => { const o = PM.on && PM.hand, it = o && H.items[o.opt.it]; if (it && it.el) return it.name + '屬' + it.el + '，擺在' + WHERE[it.el] + '最順。'; const a = ELS.find(e => !r.five[e][0]); if (a) return '還沒有屬' + a + '的東西，' + LIKE[a] + '都算。'; const c = ELS.find(e => !r.five[e][1]); if (c) return '挑一件屬' + c + '的，挪到' + WHERE[c] + '，氣會更順。'; if (!r.bed) return '臥榻靠著後牆，睡得安穩。'; if (!r.door) return '正屋門前空出一步半，氣進得來。'; return '五行各歸其位，這樣就很好。'; };
H.feng = { on: false, Z9, zoneAt, hint: () => hint(H.stat()), rows: () => { const r = H.stat(); return { r, five: ELS.map(e => [e, r.five[e][0], r.five[e][1], WHERE[e], LIKE[e]]), hint: hint(r) }; }, pct };

// ---- 地上的九宮 ---------------------------------------------------------------------------------------------------------------
const seat = new Set(); let ft = 0;
(PM.over = PM.over || []).push(quad => {
  if (!H.feng.on || !IN.room) return; const W = IN.room.size[0], c = W / 3, o = PM.hand, it = o && H.items[o.opt.it], el = it && it.el, hz = o && PM.chk ? zoneAt(PM.chk.x, PM.chk.z, W) : -1; for (let i = 0; i < 9; i++) { const [e] = Z9[i], x = (i % 3) * c, z = (i / 3 | 0) * c, hit = el === e, a = el ? hit ? (hz === i ? .62 : .44 + .06 * Math.sin(performance.now() * .003)) : .10 : seat.has(i) ? .34 : .20, put = (x0, z0, x1, z1, y, r) => { x0 = Math.max(x0, x + .06); z0 = Math.max(z0, z + .06); x1 = Math.min(x1, x + c - .06); z1 = Math.min(z1, z + c - .06); if (x1 - x0 > .1 && z1 - z0 > .1) quad(x0, z0, x1 - x0, z1 - z0, y, COL[e], a, 1, r); };
    put(0, 0, W, W, .034, .5); for (const h of IN.room.houses) put(h.x, h.z, h.x + h.w, h.z + h.d, (h.y == null ? .15 : h.y) + .036, .12); for (const f of IN.room.floors) if (f.y > .2 && f.walk !== false && !f.ramp && f.w > 1.5 && f.d > 1.5) put(f.x, f.z, f.x + f.w, f.z + f.d, f.y + .036, .12); }
});

// ---- 介面：格子上的字、一條小紙籤 -----------------------------------------------------------------------------------------------
const css = `
#hmFs{position:fixed;inset:0;z-index:39;pointer-events:none;display:none;font-family:"Noto Serif TC","Songti TC","Source Han Serif TC","PMingLiU",serif;color:#26221e}#hmFs.on{display:block}
#hmFs .z{position:absolute;left:0;top:0;display:flex;align-items:center;gap:5px;padding:2px 9px 2px 3px;background:rgba(248,241,225,.86);border:1px solid rgba(112,84,40,.4);border-radius:20px;font-size:13px;line-height:1;white-space:nowrap;will-change:transform;transition:opacity .2s}
#hmFs .z i{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;font:400 15px/1 "Kaiti TC","STKaiti","DFKai-SB",serif;color:#fffaf0}#hmFs .z.dim{opacity:.35}#hmFs .z.hit{box-shadow:0 0 0 2px #ffe08a,0 4px 14px rgba(20,12,4,.4)}
#hmFs .p{position:absolute;left:calc(12px + env(safe-area-inset-left));top:calc(68px + env(safe-area-inset-top));max-width:min(340px,calc(100vw - 24px));box-sizing:border-box;padding:8px 13px 9px;background:linear-gradient(172deg,rgba(248,241,225,.96),rgba(232,218,190,.95));border:1px solid rgba(112,84,40,.5);border-radius:4px;box-shadow:0 5px 18px rgba(20,12,4,.28)}
#hmFs .p .a{display:flex;align-items:baseline;justify-content:space-between;gap:16px;font-size:14px;font-weight:600}#hmFs .p .a b{color:#9c2f20;font-size:16px}#hmFs .p .e{display:flex;gap:9px;margin:7px 0 6px}#hmFs .p .e span{display:flex;align-items:center;gap:4px;font-size:12px}#hmFs .p .e i{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;font:400 14px/1 "Kaiti TC","STKaiti","DFKai-SB",serif;color:#fffaf0}#hmFs .p .e u{width:7px;height:7px;border-radius:50%;border:1.2px solid currentColor;box-sizing:border-box}#hmFs .p .e u.f{background:currentColor}
#hmFs .p .k{display:flex;flex-wrap:wrap;gap:3px 12px;font-size:13px;color:#5d5448}#hmFs .p .k .y{color:#3d7350;font-weight:600}#hmFs .p .h{margin-top:5px;font-size:14px;line-height:1.45}
@media (max-height:480px){#hmFs .p{top:calc(58px + env(safe-area-inset-top));padding:6px 11px 7px;max-width:290px}#hmFs .p .e{margin:5px 0 4px}}@media (max-width:560px){#hmFs .z{font-size:12px;padding-right:7px}#hmFs .z i{width:21px;height:21px;font-size:13px}}`;
let R = null, P = null, L = [], key = ''; const pj = {}; const mk = (t, c, h, p) => { const e = D.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; (p || D.body).appendChild(e); return e; };
function build() { mk('style', null, css, D.head); R = mk('div'); R.id = 'hmFs'; P = mk('div', 'p', '', R); L = Z9.map(([e, n]) => mk('div', 'z', '<i style="background:' + CSS[e] + '">' + e + '</i><span>' + n + '</span>', R)); }
function text() {
  const r = H.stat(), h = hint(r), k = JSON.stringify([r.five, r.bed, r.door, r.aura, h]); seat.clear(); const W = IN.room.size[0]; for (const q of H.state().objs) { const it = H.items[q[1]], z = zoneAt(q[2] / 4, q[3] / 4, W); if (it && it.el === Z9[z][0]) seat.add(z); } if (k === key) return; key = k;
  P.innerHTML = '<div class="a"><span>靈韻 ' + r.aura + ' / ' + r.full + '</span><span>修煉與作物 <b>' + pct(r.bonus) + '</b></span></div><div class="e">' + ELS.map(e => '<span style="color:' + CSS[e] + '"><i style="background:' + CSS[e] + '">' + e + '</i><u class="' + (r.five[e][0] ? 'f' : '') + '"></u><u class="' + (r.five[e][1] ? 'f' : '') + '"></u></span>').join('') + '</div><div class="k"><span class="' + (r.bed ? 'y' : '') + '">床靠後牆' + (r.bed ? ' ✓' : '') + '</span><span class="' + (r.door ? 'y' : '') + '">門前開闊' + (r.door ? ' ✓' : '') + '</span></div><div class="h">' + h + '</div>';
}
H.feng.toggle = v => { H.feng.on = v == null ? !H.feng.on : !!v; if (H.feng.on && !R) build(); if (R) R.classList.toggle('on', H.feng.on && PM.on); key = ''; ft = 0; PM.snd(H.feng.on ? 'open' : 'step'); XX.emit('homeFeng', H.feng.on); return H.feng.on; };
XX.on('homePlace', on => { if (!on) { H.feng.on = false; if (R) R.classList.remove('on'); XX.emit('homeFeng', false); } });
for (const e of ['homeEdit', 'homeHand']) XX.on(e, () => { ft = 0; });
IN._on.push({ tick(dt) {
  if (!H.feng.on || !PM.on || !R) return; if ((ft -= dt) <= 0) { ft = .5; text(); } const W = IN.room.size[0], c = W / 3, o = PM.hand, el = o && H.items[o.opt.it] && H.items[o.opt.it].el, bt = D.querySelector('#hmP .bt'), y1 = bt ? bt.offsetTop - 50 : innerHeight, pr = P.getBoundingClientRect();
  for (let i = 0; i < 9; i++) { const x = (i % 3 + .5) * c, z = ((i / 3 | 0) + .5) * c, e = L[i]; XX.project(IN.O[0] + x, IN.O[1] + IN.heightAt(x, z) + .1, IN.O[2] + z, pj); const w = e.offsetWidth, vis = pj.x > w / 2 && pj.x < innerWidth - w / 2 && pj.y > 70 && pj.y < y1 && !(pj.x - w / 2 < pr.right + 4 && pj.y - 15 < pr.bottom + 4); e.style.visibility = vis ? '' : 'hidden'; if (vis) e.style.transform = 'translate(' + (pj.x - w / 2).toFixed(1) + 'px,' + (pj.y - 15).toFixed(1) + 'px)'; e.className = 'z' + (el ? el === Z9[i][0] ? ' hit' : ' dim' : ''); }
} });

// ---- 角色面板 --------------------------------------------------------------------------------------------------------------------
(XX.statSources = XX.statSources || []).push(() => { const r = H.stat(); return r.bonus > 0 ? { src: '洞府靈韻', name: H.tier().name, text: '在家修煉、作物生長 ' + pct(r.bonus) + (r.feng.length ? '（' + r.feng.join('、') + '）' : '') } : null; });
})();
