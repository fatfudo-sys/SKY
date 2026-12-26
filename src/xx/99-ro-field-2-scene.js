// 99-ro-field-2-scene.js — 院子裡的田會動的部分：作物長高、濕土、一顆鍵的互動、頭上的小牌、播種澆水收成的動靜。
//   規則在 95-farming.js（XX.farm），模型在 99-ro-field-1-kinds.js。附屬品進房間時建一次，之後只改樣子，不增不減（增減會重算整間的光）。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, F = XX && XX.farm; if (!IN || !H || !F || !IN.kinds.f_crop) return;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, rnd = Math.random, PI = Math.PI, doc = document;
const P = S.player, low = () => qName === 'low', B0 = [0, .22, .6, 1], FIXH = { honeysuckle: 1, tr_05: 1, tr_11: 1 };      // 棚架、朽木、水塘不跟著長高
const L = [], BY = new Map(); let dirty = 1, target = null, rm = null, tq = 0, chk = 0, cool = 0;
const snd = k => { try { H.place.snd(k); } catch (e) { /* no audio */ } };

H.busy(o => { if (o.k !== 'field') return ''; const p = F.plotById('home_' + o.opt.uid); return p && F.cropOf(p) ? '田裡還種著東西' : ''; });
const kin = o => { dirty = 1; const p = F.plotById('home_' + o.opt.uid), st = p && F.cropOf(p), a = -o.r * PI / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), sx = -.84, sz = .84;      // 牌子永遠在離鏡頭最近的角
  return [{ k: 'f_wet' }, { k: 'f_crop', opt: { c: st ? st.crop : 'crop_rice', n: 0 } }, { k: 'f_sign', x: c * sx + s * sz, z: -s * sx + c * sz, r: (4 - o.r) & 3, opt: { el: p ? p.el : 'earth', g: p ? p.tier : 1, yaw: -PI / 4 } }]; };

// 田 ↔ 畫面上的東西
function bind() {
  { const n = F.plots.filter(p => p.home).length; IN.crowd = n > 22 ? 3 : n > 16 ? 2 : n > 9 ? 1 : 0; }      // 田多：中畫質的作物用省面的樣子
  dirty = 0; F.sync(); L.length = 0; const K = new Map(); for (const q of IN.objs) if (q.kin && (q.k === 'f_crop' || q.k === 'f_wet' || q.k === 'f_sign')) { let e = K.get(q.kin); if (!e) K.set(q.kin, e = {}); e[q.k] = q; }
  for (const o of IN.objs) { if (o.k !== 'field' || o.gone) continue; const p = F.plotById('home_' + o.opt.uid), e = K.get(o.id); if (!p || !e || !e.f_crop || !e.f_wet) continue; let f = BY.get(p.uid); const born = !f; if (!f) BY.set(p.uid, f = { p, wet: 0, pop: 9, out: 0, id: '', s: -1, h: 1, sp: rnd() }); f.o = o; f.p = p; f.crop = e.f_crop; f.w = e.f_wet; f.sign = e.f_sign; f.s = -1; if (o.opt.g !== p.tier || o.opt.el !== p.el) { o.opt.g = p.tier; o.opt.el = p.el; o.m = null; if (IN.dirty) IN.dirty(o); } const st = F.cropOf(p); if (born && st && st.watered) f.wet = 1; L.push(f); if (f.sign && (f.sign.opt.el !== p.el || f.sign.opt.g !== p.tier)) { f.sign.opt.el = p.el; f.sign.opt.g = p.tier; f.sign.m = null; } shape(f, 0); }
  target = null;
}
function shape(f, dt) {
  const st = F.cropOf(f.p), c = f.crop; f.wet = clamp(f.wet + (st && st.watered ? dt * 1.3 : -dt * .5), 0, 1); f.w.hide = f.wet < .02; f.w.ghost = f.wet > .98 ? 0 : 1 - f.wet;
  if (f.out > 0) { f.out -= dt; const t = clamp(f.out / .22, 0, 1), h = Math.max(.05, t); setH(c, h); c.hl = 1; if (f.out <= 0) { c.hide = true; f.id = ''; f.s = -1; } return; }
  if (!st) { c.hide = true; f.id = ''; f.s = -1; c.hl = 0; return; } const k = clamp(st.p / F.needOf(st), 0, 1), s = F.stageOf(k);
  if (st.crop !== f.id || s !== f.s) { const grew = f.id === st.crop && f.s >= 0; f.id = st.crop; f.s = s; if (c.opt.c !== st.crop || c.opt.n !== s) { c.opt = Object.assign({}, c.opt, { c: st.crop, n: s }); c.m = null; } if (grew) { f.pop = 0; puff(f, s === 3); } }
  c.hide = false; f.pop += dt; const u = s === 3 ? 1 : (k - B0[s]) / (B0[s + 1] - B0[s]); let h = FIXH[st.crop] ? 1 : s === 3 ? 1 : lerp(s ? .80 : .55, 1.04, u); if (f.pop < .7) { const t = f.pop / .7; h *= 1 + Math.sin(t * PI * 2.5) * .20 * (1 - t) - .35 * Math.pow(1 - t, 6); } setH(c, h);
  if (!(H.place && H.place.on)) c.hl = s === 3 ? 1.12 + .12 * Math.sin(XX.time * 2.4 + f.sp * 6) : 0;
}
const setH = (o, h) => { o.opt.s = (1 + h) / 2; o.sq = 2 * h / (1 + h); };      // 只改高度，寬窄不動

// ---- 動靜 ------------------------------------------------------------------------------------------------------------------------------------
const W0 = o => [IN.O[0] + o.x, IN.O[1] + o.y, IN.O[2] + o.z], room4 = () => parts.length < 1400;
function puff(f, gold) { if (!room4()) return; const [x, y, z] = W0(f.o), n = low() ? 6 : gold ? 22 : 12; for (let i = 0; i < n; i++) { const a = rnd() * 6.28, r = rnd() * .85, q = gold ? [1, .80, .34] : [.62, .90, .42]; spawnPart(x + Math.cos(a) * r, y + .15 + rnd() * .3, z + Math.sin(a) * r, Math.cos(a) * .12, .35 + rnd() * .45, Math.sin(a) * .12, q, .018 + rnd() * .012, 1, .7 + rnd() * .7, 5); const p = parts[parts.length - 1]; if (p) p.g = .25; } }
function soil(f) { if (!room4()) return; const [x, y, z] = W0(f.o); for (let i = 0; i < (low() ? 8 : 20); i++) { const a = rnd() * 6.28, r = rnd() * .7; spawnPart(x + Math.cos(a) * r, y + .10, z + Math.sin(a) * r, Math.cos(a) * .25, .25 + rnd() * .3, Math.sin(a) * .25, [.46, .36, .27], .03 + rnd() * .025, 1, .45 + rnd() * .35, 3); } }
// 手一揚，水花成弧灑在田上
const RAIN = []; function pour(f, d) { RAIN.push({ f, t: -(d || 0), n: 0 }); }
function rain(dt) {
  for (let i = RAIN.length - 1; i >= 0; i--) { const q = RAIN[i]; q.t += dt; if (q.t < 0) continue; const [x, y, z] = W0(q.f.o), want = Math.min(1, q.t / .75) * (low() ? 26 : 64); while (q.n < want && room4()) { q.n++; const a = rnd() * 6.28, r = Math.sqrt(rnd()) * .85, hx = P.x + Math.sin(P.yaw || 0) * .35, hz = P.z + Math.cos(P.yaw || 0) * .35, hy = y + 1.25, T = .48 + rnd() * .14; spawnPart(hx, hy, hz, (x + Math.cos(a) * r - hx) / T, (y + .1 - hy + 4.905 * T * T) / T, (z + Math.sin(a) * r - hz) / T, [.72, .90, 1], .020 + rnd() * .018, .7, T, 2); } if (q.t > .85) RAIN.splice(i, 1); }
}
// 收成：真的東西從田裡跳起來，飛進懷裡。物件是一池子，進房間時備好
const POOL = [], FLY = []; const NP = 10;
function pool() { POOL.length = FLY.length = 0; for (let i = 0; i < NP; i++) { const o = IN.add('f_item', 1, 1, 0, { free: true, fixed: true, c: 'crop_rice' }, true); if (o) { o.hide = true; POOL.push(o); } } }
function fly(f, id, n, d, to) { n = Math.min(n, low() ? 2 : 4); for (let i = 0; i < n; i++) { const o = POOL.find(q => !q.busy); if (!o) return; o.busy = 1; if (o.opt.c !== id) { o.opt = Object.assign({}, o.opt, { c: id }); o.m = null; } FLY.push({ o, t: -(d + i * .09), x: f.o.x + (rnd() - .5) * 1.2, y: f.o.y + .15, z: f.o.z + (rnd() - .5) * 1.2, a: rnd() * 6, to, last: i === n - 1 }); } }
function flying(dt) {
  if (!FLY.length) return; const hx = P.x - IN.O[0], hz = P.z - IN.O[2], hy = P.y - IN.O[1] + 1.05;
  for (let i = FLY.length - 1; i >= 0; i--) { const q = FLY[i], o = q.o; q.t += dt; if (q.t < 0) continue; const T = .80, t = q.t / T, g = q.to && q.to(), px = g ? g[0] : hx, py = g ? g[1] : hy, pz = g ? g[2] : hz; if (t >= 1) { o.hide = true; o.busy = 0; FLY.splice(i, 1); if (q.to) continue; snd('pick'); if (room4()) for (let k = 0; k < 4; k++) { spawnPart(P.x, P.y + 1.1, P.z, (rnd() - .5) * .8, .3 + rnd() * .5, (rnd() - .5) * .8, [1, .86, .46], .016, 1, .4 + rnd() * .3, 5); const p = parts[parts.length - 1]; if (p) p.g = 0; } continue; }
    o.hide = false; const e = t < .35 ? 0 : sst((t - .35) / .65), up = Math.sin(Math.min(1, t / .35) * PI / 2) * .55; o.x = lerp(q.x, px, e); o.z = lerp(q.z, pz, e); o.y = lerp(q.y + up, py, e) + Math.sin(e * PI) * .35; o.spin = q.a + t * 7; o.opt.s = 1.25 * (t < .12 ? t / .12 : t > .8 ? lerp(1, .35, (t - .8) / .2) : 1); o.sq = 1; }
}
const face = f => { P.yaw = Math.atan2(IN.O[0] + f.o.x - P.x, IN.O[2] + f.o.z - P.z); }, clip = (n, o) => { try { XX.playClip(n, 1, o); } catch (e) { /* hero */ } };
const near = id => { const p = F.plotById(id); return p && p.home && H.isHome() ? BY.get(p.uid) : null; };
XX.on('farmPlant', e => { const f = near(e.plotId); if (!f) return; f.pop = 0; f.s = -1; f.id = ''; if (e.puppet) { shape(f, 0); return; } if (!(e.n > 1) || f === target) { face(f); clip('gather', { hold: .2 }); snd('brush'); setTimeout(() => snd('put'), 160); } soil(f); shape(f, 0); cool = .45; });
XX.on('farmWater', e => { const f = near(e.plotId); if (!f) return; if (e.auto) { pour(f, rnd() * .4); return; } if (f === target || !target) { face(f); clip('push'); } pour(f, .18); snd('store'); cool = .45; });
XX.on('farmFert', e => { const f = near(e.plotId); if (!f) return; face(f); clip('gather', { hold: .2 }); soil(f); puff(f, 0); snd('brush'); cool = .45; });
let hv = 0; XX.on('farmHarvest', e => { const f = near(e.plotId); if (!f) return; if (e.puppet) { f.out = .22; puff(f, 1); return; } if (XX.time - hv > .5) { hv = XX.time; f.dl = 0; if (f === target) face(f); snd('open'); } f.out = .22; puff(f, 1); fly(f, e.cropId, e.qty, .06 + L.indexOf(f) * .05); cool = .7; });

// ---- 頭上的小牌：作物、還要多久、五行與品級、水與肥 ----------------------------------------------------------------------------------------------
let tag = null; const E = {}, xy = { x: 0, y: 0 };
function mkTag() {
  const st = doc.createElement('style'); st.textContent = `#fmTag{position:fixed;left:0;top:0;z-index:8;min-width:132px;padding:6px 11px 7px;pointer-events:none;opacity:0;transition:opacity .16s;will-change:transform;font-family:"Noto Serif TC","Songti TC","PMingLiU",serif;color:#26221e;background:linear-gradient(172deg,rgba(248,241,225,.95),rgba(230,216,186,.95));border:1px solid rgba(112,84,40,.55);border-radius:5px;box-shadow:0 3px 12px rgba(20,12,4,.32),inset 0 0 0 1px rgba(255,255,255,.45)}
#fmTag.on{opacity:1}#fmTag .a{display:flex;align-items:center;gap:7px;font-size:15px;font-weight:700;letter-spacing:.05em;line-height:1.3;white-space:nowrap}#fmTag .a i{flex:none;min-width:20px;height:20px;padding:0 3px;box-sizing:border-box;border-radius:3px;font:700 12px/20px inherit;font-style:normal;text-align:center;color:#fff6e2}#fmTag .a s{margin-left:auto;padding-left:8px;text-decoration:none;font-size:12.5px;font-weight:600;color:#75603a}
#fmTag .b{position:relative;height:5px;margin:5px 0 4px;border-radius:3px;background:rgba(70,52,28,.20);overflow:hidden}#fmTag .b u{position:absolute;inset:0;transform-origin:0 50%;background:linear-gradient(90deg,#6ea35a,#c9a03c)}#fmTag .c{display:flex;gap:10px;font-size:12.5px;line-height:1.3;color:#5d5448;white-space:nowrap}#fmTag .c b{font-weight:600;color:#2f6f8c}#fmTag .c b.f{color:#8a5a1c}#fmTag.rp .b,#fmTag.no .b{display:none}#fmTag.rp .c{color:#9a5a12;font-weight:700}`;
  doc.head.appendChild(st); tag = doc.createElement('div'); tag.id = 'fmTag'; tag.innerHTML = '<div class="a"><i></i><span></span><s></s></div><div class="b"><u></u></div><div class="c"><span></span><b></b><b class="f"></b></div>'; doc.body.appendChild(tag); const q = s => tag.querySelector(s); E.i = q('i'); E.n = q('.a span'); E.g = q('s'); E.u = q('u'); E.t = q('.c span'); E.w = q('b'); E.f = q('b.f');
}
const put = (e, k, v) => { if (e['_' + k] !== v) { e['_' + k] = v; if (k === 't') e.textContent = v; else if (k === 'bg') e.style.background = v; else e.style.transform = v; } };
const ELC = { metal: '#8a6a1e', wood: '#3f7a3a', water: '#2f6f9c', fire: '#b23a24', earth: '#8a5a2a', balanced: '#6a5488' };
function fillTag(f) {
  const p = f.p, pr = F.progress(p); put(E.i, 't', F.elLabel(p.el)); put(E.i, 'bg', ELC[p.el] || '#75603a'); put(E.g, 't', F.GRADE[p.tier]); tag.classList.toggle('no', !pr); tag.classList.toggle('rp', !!pr && pr.ready);
  if (!pr) { put(E.n, 't', '空著的田'); put(E.t, 't', '可以播種'); put(E.w, 't', ''); put(E.f, 't', ''); return; } const c = F.crops[pr.crop]; put(E.n, 't', c.name); put(E.t, 't', pr.ready ? '熟了' : '還要 ' + F.fmt(pr.remainSec)); put(E.w, 't', pr.watered ? '已澆水' : ''); put(E.f, 't', pr.fertilized ? '已施肥' : ''); put(E.u, 'tr', 'scaleX(' + pr.ratio.toFixed(3) + ')');
}

// ---- 每幀 --------------------------------------------------------------------------------------------------------------------------------------
const shut = () => { if (tag) tag.classList.remove('on'); if (target && target.o) target.o.hl = 0; target = null; };
function pick() {
  const x = P.x - IN.O[0] + Math.sin(P.yaw || 0) * .45, z = P.z - IN.O[2] + Math.cos(P.yaw || 0) * .45; let B = null, bd = 1.75; for (let i = 0; i < L.length; i++) { const f = L[i]; if (f.o.held || f.o.gone) continue; const d = Math.max(Math.abs(f.o.x - x), Math.abs(f.o.z - z)) - (f === target ? .22 : 0); if (d < bd) { bd = d; B = f; } }
  if (B === target) return; if (target) target.o.hl = 0; target = B; tq = 0; if (B && rm) { const w = IN.toWorld(B.o.x, B.o.z); rm.it.x = w[0]; rm.it.z = w[1]; }
}
IN._on.push({ tick(dt) {
  if (!H.isHome() || !IN.view) { if (target || tag && tag.classList.contains('on')) shut(); return; } if (dirty) bind(); const placing = H.place && H.place.on; cool -= dt;
  for (let i = 0; i < L.length; i++) { const f = L[i]; if (f.crop.gone) { dirty = 1; continue; } shape(f, dt); if (f.s === 3 && !placing && (f.sp += dt * (low() ? .5 : 1.4)) > 1 && room4()) { f.sp = rnd() * .5; spawnPart(IN.O[0] + f.o.x + (rnd() - .5) * 1.6, IN.O[1] + f.o.y + .25 + rnd() * .5, IN.O[2] + f.o.z + (rnd() - .5) * 1.6, 0, .16 + rnd() * .12, 0, [1, .82, .40], .016, 1, 1.1 + rnd() * .8, 5); const p = parts[parts.length - 1]; if (p) p.g = 0; } }
  if (RAIN.length) rain(dt); flying(dt); if (placing || XX.state !== 'play') { if (target) shut(); return; } if ((chk -= dt) < 0) { chk = .1; pick(); }
  const f = target; if (!f || F.ui && F.ui.isOpen()) { if (tag) tag.classList.remove('on'); return; } f.o.hl = 1.10 + .05 * Math.sin(XX.time * 4);
  if (!tag) mkTag(); if ((tq -= dt) < 0) { tq = .5; fillTag(f); } XX.project(IN.O[0] + f.o.x, IN.O[1] + f.o.y + (f.s < 0 ? .5 : .75 + .5 * Math.max(0, f.s - 1) * .5), IN.O[2] + f.o.z, xy); if (!f.tw || f.tn !== E._w) { f.tw = tag.offsetWidth; f.tn = E._w; } const x = Math.round(xy.x), y = Math.round(xy.y); if (x !== E.x || y !== E.y) { E.x = x; E.y = y; tag.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-100%)'; } if (!tag.classList.contains('on')) tag.classList.add('on');
} });
function enter() { if (!H.isHome()) return; dirty = 1; BY.clear(); target = null; RAIN.length = 0; pool(); if (rm) rm(); rm = IN.interact({ id: 'home_field', x: 0, z: 0, y: 0, r: 2.9, prio: .15, off: () => !target || cool > 0 || H.place && H.place.on, label: () => target ? F.hint(target.p).label : '', fn: () => { if (target) { const f = target; F.act(f.p.id); tq = 0; } } }); }
XX.on('interiorEnter', enter); XX.on('interiorLeave', () => { shut(); rm = null; L.length = 0; BY.clear(); });
XX.on('farmChange', () => { tq = 0; if (H.isHome() && F.plots.some(p => p.home && !BY.has(p.uid))) dirty = 1; });
XX.onReady(() => { H.attach('field', kin); if (H.isHome()) enter(); }, 'field:scene');
F.scene = { list: L, by: BY, get target() { return target; }, bind, fly, pour, soil };
})();
