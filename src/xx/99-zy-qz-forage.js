// 99-zy-qz-forage.js — 青州各處的採收點與庫房：要親自走到。採收一地一次，三十分鐘再生；掠奪要先打退三名守衛。docs/modules/today.md
//   XX.qzForage { list, at(id, kind) 人在不在那裡, go(id, kind) 走過去（不在當地就打開青州地圖）, raid(id), raidWhy(id) 不能掠奪的理由, run 進行中的一場 }
//   給付、次數與再生時間在 89-ch2-world.js 與 98-today.js；這裡管位置、提示、守衛、地圖記號。
(() => {
'use strict';
const XX = window.XX, ES = XX && XX.enemySys, W2 = XX && XX.ch2World, T = XX && XX.today, FXP = XX && XX.playerFx; if (!ES || !W2 || !T || !FXP || !FXP.addInteractable) return;
const P = S.player, NODES = W2.NODES, hyp = Math.hypot, PL = () => XX.player, say = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } }, tryq = f => { try { return f(); } catch (e) { return null; } };
const HARV = {      // [x, z, y]：都是走得到的平地
  qz_forest: [914, 470, -171.7], qz_mine: [879, 100.6, -136], qz_danxia: [1030, -55, -92], qz_lake: [1070, 464, -173.2], qz_grotto_bixia: [1042, 179.2, -171.6], qz_beast_valley: [1600, 654, -130.2], qz_bone_cave: [760.2, 196.1, -172],
  qz_east_sea: [1601, 168, -172], qz_ziyun: [1254, -130, -99.3], qz_grotto_sword: [1544, -85, -97.4], qz_ziyun_foot: [1396, -113, -110.9], qz_talisman_peak: [1384, 730, -91.4], qz_blood_altar: [784, -140, -95]
};
const RAID = {      // 守衛：[種類, 稱呼]
  qz_mine: { at: [882.8, 142, -152.1], mob: 'qz_heisha_thug', who: '黑煞門' }, qz_bone_cave: { at: [744.2, 156.1, -156.8], mob: 'qz_bone_puppet', who: '陰煞谷' }, qz_blood_altar: { at: [756, -140, -95], mob: 'qz_blood_cultist', who: '血魔殿' }
};
const TU = { near: 6, far: 60, r: 2.8, ring: 4.6 }, LIST = [];
let run = null, sayT = 0;

const spot = (id, kind) => LIST.find(s => s.id === id && s.kind === kind) || null;
const near = (s, r) => !!s && !(XX.interior && XX.interior.active) && hyp(s.x - P.x, s.z - P.z) <= r && Math.abs(s.y - P.y) < 8;
const hostile = id => { const n = NODES[id]; return !!(n && n.annex && n.owner && W2.getRelation(n.owner) === 'hostile' && W2.state.annexed.indexOf(id) < 0); };
const Q = XX.qzForage = {
  V: 1, list: LIST, TUNE: TU, get run() { return run; },
  raids: () => Object.keys(RAID).filter(hostile), harvests: () => Object.keys(HARV).filter(id => NODES[id] && W2.state.discovered.indexOf(id) >= 0),
  at: (id, kind) => near(spot(id, kind), TU.near), pay: id => W2.raidStones(id),
  raidWhy: id => (!hostile(id) ? '這裡不是敵對勢力的據點。' : T.why('raid', id)),
  go(id, kind) {
    const s = spot(id, kind); if (!s) return false; const r = W2.state.curNode === id && !(XX.away && XX.away());
    if (!r) { W2.openMap(id); say('先到「' + NODES[id].name + '」，再走去' + s.name.replace(/^.*・/, '') + '。'); return false; }
    if (near(s, 2.2)) { say('就在這裡。'); return false; }
    return !!(XX.auto && XX.auto.walkTo && XX.auto.walkTo({ x: s.x, z: s.z, y: s.y, r: 1.8 }, { name: s.name }));
  },
  raid(id) {
    const s = spot(id, 'raid'), why = Q.raidWhy(id); if (!s || why) { say(why || '這裡沒有庫房。'); return false; }
    if (!near(s, TU.near)) { say('要親自走到「' + s.name + '」才能動手。'); return false; }
    if (run) { say(run.id === id ? '守衛還沒打退。' : '另一處還沒了結。'); return false; }
    if (PL().dead || ES.inCombat > 0) { say('先解決眼前的敵人。'); return false; }
    return start(s);
  },
  stop: () => end('')
};

// ---- 守衛：倒下時什麼都不給，三人都打退才一次給修為（和平常打倒他們一樣多）
function fall(o) { const e = this; e.beforeDeath = null; const k = (e.p || 1) - lvP(); e.owe = Math.round(e.exp * (k >= 0 ? 1 + .06 * Math.min(k, 5) : Math.max(.1, 1 + .12 * k))); XX.combat.killEnemy(e, Object.assign({}, o, { noCredit: true })); return true; }
const lvP = () => (XX.realm && XX.realm.ready ? XX.realm.P() : PL().lv || 1);
function start(s) {
  const q = RAID[s.id], z = (XX.world.zones || []).find(o => o.id === s.id), lv = z && z.lv || [14, 18], me = lvP(), p = Math.min(lv[1], Math.max(lv[0], me)), mobs = [];
  for (let i = 0; i < 3; i++) {
    let x = s.x, zz = s.z; for (let k = 0; k < 12; k++) { const a = s.yaw + (i - 1) * 1.5 + k * .53, d = TU.ring - k * .2, u = s.x + Math.sin(a) * d, v = s.z + Math.cos(a) * d; if (hyp(u - P.x, v - P.z) > 2 && Math.abs(XX.groundY(u, v, s.y + 2) - s.y) < 2 && (!ES.canStand || ES.canStand(ES.types[q.mob], u, v, null))) { x = u; zz = v; break; } }
    const e = ES.spawn(q.mob, x, zz, { p: i ? p : p + .5, rank: i ? 1 : 3, prefix: false, yaw: Math.atan2(P.x - x, P.z - zz) }); if (!e) continue;
    Object.assign(e, { solo: true, noDrop: true, stones: 0, leash: TU.far, giveUp: TU.far + 10, siteGuard: s.id, beforeDeath: fall }); mobs.push(e); try { XX.fx.ring({ x, y: s.y + .1, z: zz, r: 1.3, element: 'fire', dur: .6 }); } catch (x_) { /* fx */ }
  }
  if (!mobs.length) return false; for (const e of mobs) ES.aggro(e);
  run = { id: s.id, s, mobs }; say('「有人闖庫房！」' + q.who + '守衛圍了上來。打退三人就能搬走。'); return true;
}
function end(why) { const r = run; if (!r) return; run = null; for (const e of r.mobs) if (e.alive) ES.remove(e); if (why) say(why); }
function win() {
  const r = run; run = null; if (!W2.raidPay(r.id)) return; const n = r.mobs.reduce((a, e) => a + (e.owe || 0), 0), f = r.s.fig; f.open = 1;
  if (n) tryq(() => { const R = XX.realm, g = R && R.ready ? R.gain(n, 'kill', R.style ? R.style() : null) : XX.combat.gainExp(n); if (g > 0) say('守衛退盡・修為 +' + g); }); r.s.openT = 20;
  try { XX.fx.ring({ x: r.s.x, y: r.s.y + .1, z: r.s.z, r: 1.6, element: 'holy_zen', dur: .8 }); } catch (e) { /* fx */ }
}

// ---- 位置：圖樣、提示 ----
function make(id, kind, a) {
  const n = NODES[id]; if (!n) return; const g = XX.groundY(a[0], a[1], a[2] + 2.5), y = Number.isFinite(g) && Math.abs(g - a[2]) < 3 ? g : a[2], raid = kind === 'raid', res = n.res || [];
  const s = { id, kind, x: a[0], z: a[1], y, yaw: 0, name: n.name + (raid ? '・庫房' : '・採收處'), openT: 0 }, r = (XX.qingzhou && XX.qingzhou.region && XX.qingzhou.region(id)) || null; if (r && r.arrive) s.yaw = Math.atan2(r.arrive.x - s.x, r.arrive.z - s.z);
  const model = raid ? 'chest' : res.indexOf('stone_mine') >= 0 ? 'ore' : res.indexOf('spirit_field') >= 0 ? 'spiritherb' : 'lingzhi';
  s.fig = ES.figure({ T: { model, hover: 0, far: 75 }, x: s.x, y, z: s.z, yaw: s.yaw, r: .6, h: 1, sc: raid ? 1.35 : 1.25, ore: model === 'ore' ? 'crystal' : undefined, cmf: model === 'chest' ? undefined : { vfxCol: model === 'ore' ? [.78, .56, 1] : [.42, .95, .62] } }); ES.figures.push(s.fig);
  s.it = { id: 'qzsite_' + kind + '_' + id, x: s.x, y, z: s.z, r: TU.r, prio: .6, off: true, label: () => (raid ? '掠奪・' + n.name + (T.why('raid', id) ? '（今日已滿）' : '（守衛三人）') : '採收・' + n.name + (W2.harvestLeft(id) > 0 ? '（還要 ' + T.span(W2.harvestLeft(id)) + '）' : '')), onInteract: () => (raid ? Q.raid(id) : W2.harvestNode(id)) };
  FXP.addInteractable(s.it); LIST.push(s);
}
XX.onReady(() => { for (const id in HARV) make(id, 'harv', HARV[id]); for (const id in RAID) make(id, 'raid', RAID[id].at); refresh(); }, 'qzForage');
function refresh() {
  for (const s of LIST) { const off = s.kind === 'raid' && !hostile(s.id); s.it.off = off || !!run; s.fig.hide = off || s.kind === 'harv' && W2.harvestLeft(s.id) > 0; if (s.openT > 0 && (s.openT -= .5) <= 0) s.fig.open = 0; }
}
let t = 0; XX.reg('tick', dt => {
  if ((t += dt) < .5) return; t = 0; if (XX.state === 'title') { end(''); return; } refresh(); if (!run) return;
  if (PL().dead) end('守衛把你趕了出來。'); else if (XX.away && XX.away() || hyp(run.s.x - P.x, run.s.z - P.z) > TU.far) end('你離開了，守衛回到崗上。');
  else if (run.mobs.every(e => !e.alive)) { if (run.mobs.every(e => e.state === 'dead')) win(); else end('守衛退回去了。'); }
}, 'qzForage');
XX.on('saveModeChanged', () => end(''));

// ---- 地圖記號：點一下看說明，再點一次走過去 ----
const TL = XX.townLife, MK = [];
if (TL && TL.markers) { const m0 = TL.markers; TL.markers = function () {
  const b = m0.apply(this, arguments); if (!LIST.length || !(XX.qingming && XX.qingming.inPlain(P.x, P.z))) return b; MK.length = 0; for (const m of b || []) MK.push(m);
  for (const s of LIST) { if (s.kind === 'raid' ? !hostile(s.id) : W2.state.discovered.indexOf(s.id) < 0) continue; s.mk = s.mk || { x: s.x, z: s.z, name: s.name, site: s }; s.mk.kind = run && run.s === s ? 'yao' : 'place'; s.mk.note = '守衛還在'; MK.push(s.mk); }
  return MK;
}; }
const I = XX.mapInk; let tap = null; if (I) (I.picks = I.picks || []).push(q => {
  const s = q && q.kind === 'place' && LIST.find(o => hyp(o.x - q.x, o.z - q.z) < .5); if (!s) { tap = null; return false; }
  if (tap && tap.s === s && performance.now() - tap.t < 9000) { tap = null; if (W2.state.curNode === s.id) { XX.ui.close(); setTimeout(() => Q.go(s.id, s.kind), 60); } else Q.go(s.id, s.kind); return true; }
  tap = { s, t: performance.now() }; const w = s.kind === 'raid' ? T.why('raid', s.id) : W2.harvestLeft(s.id) > 0 ? '還要 ' + T.span(W2.harvestLeft(s.id)) : ''; q.note = (w || '去處') + '　再點一次前往'; return false;
});
})();
