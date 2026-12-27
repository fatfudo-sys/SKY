// 99-rq-fac-2-rules.js — 設施（二）：等級怎麼變成好處。級數與花費在 99-rn-home-1-core.js 的設施表；這裡管：物件跟著等級換樣子、新設施蓋好擺在哪、
//   安眠、住處靈氣（聚靈陣、靜室、靈韻都加在這裡）、自家丹房的爐火、在家開爐煉器、木人練功。
//   XX.home：facItem(id)、facParts(id, 級)、facBuilt(id)、facSpot(id)、facPut(id, 位置)、facRefresh(id)、medMul()、cropMul(田)、danVenue()、drill。外面的丹房、鍛爐、演武場照舊。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home; if (!H || !H.facLook || !H.panel) return;
const P = S.player, PL = XX.player, C = XX.combat, { look, EL } = H.facLook, hyp = Math.hypot, TL = () => XX.townLife, tryq = f => { try { return f(); } catch (e) { return undefined; } }, say = t => tryq(() => XX.ui.toast(t)), snd = k => tryq(() => H.place.snd(k)), body = document.body;

// ---- 登記：新設施各有一件東西 -----------------------------------------------------------------------------------------------------------------------
const F = (fac, id, name, k, el, text, o) => { H.facility(fac, Object.assign({ item: id }, o)); H.item(id, { name, k, cat: 'fac', sz: 0, style: 'farm', cost: {}, el, fac, one: 1, text }); };
F('pill', 'pill_home', '八卦丹爐', 'fc_pill', '火', '自家的丹爐。爐火養得住黃品的丹');
F('calm', 'calm_home', '蓮紋坐臺', 'fc_calm', '土', '焚香靜坐的地方。坐在上面打坐，修為多一分');
F('array', 'array_home', '聚靈陣', 'fc_array', '土', '青玉陣盤，把山裡的靈氣聚到院子裡。六公尺內的田也沾光');
F('nursery', 'nursery', '育苗棚', 'fc_nursery', '木', '育苗、配土、養肥的棚子。田的品級要靠它往上養');
F('dummy', 'dummy_home', '練功木人', 'fc_dummy', '金', '站到它面前就能出招，打多重都不會壞');
H.item('study_home', { name: '書房案', k: 'fc_study', cat: 'furn', sz: 'm', style: 'tile', cost: { 木材: 18 }, el: '木', text: '案上攤著洞府簿，翻一翻就知道哪裡還能添置' });
H.facItem = id => H.items[(H.fac[id] || {}).item] || null;
const lvOf = id => Math.max(1, H.level(id)), lookOf = (q, l) => IN.kinds[q.k] && IN.kinds[q.k].looks ? Math.max(1, Math.min(IN.kinds[q.k].looks, l)) : look({ lv: l });      // looks：這種東西有幾種樣子（沒寫是三種）
// 老家的東西（uid 0）停在當年的樣子
{ const f = H.optOf; H.optOf = (id, uid) => { const q = H.items[id]; if (q && q.fac && !q.opt.red) q.opt.lv = lookOf(q, lvOf(q.fac)); const o = f(id, uid); if (q && q.fac && uid === 0) o.lv = 1; if (id === 'dummy_home') { const m = H.data('fac').doll || ''; o.el = m === 'plain' || o.lv < 2 ? '' : m; } return o; }; }
{ const f = H.canGet; H.canGet = id => { const q = H.items[id]; return q && q.fac && !H.level(q.fac) ? { ok: false, why: '先到「設施」把' + H.fac[q.fac].name + '蓋起來' } : f(id); }; }
// 某一級的樣子（預覽用）
H.facParts = (id, lv) => { const q = H.facItem(id); return q ? [{ k: q.k, opt: Object.assign({}, q.opt, { lv: lookOf(q, lv) }) }] : null; };
H.facRefresh = function (id) { const q = H.facItem(id); if (!q || !H.isHome()) return; const l = lookOf(q, lvOf(id)); q.opt.lv = l; for (const o of IN.objs) { const it = H.items[o.opt.it]; if (it && it.fac === id && o.opt.lv !== l) { o.opt.lv = l; o.m = null; if (IN.dirty) IN.dirty(o); } } };
XX.on('homeFacility', id => { if (!H.facHold) H.facRefresh(id); });
H.facBuilt = id => { const q = H.facItem(id); return H.level(id) > 0 && !!q && H.placed(q.id) > 0; };

// ---- 蓋好擺在哪：先看那一階的老位置，再往外找；擋路的不要 ------------------------------------------------------------------------------------------------
const WISH = { tian: { pill: [38.75, 17.25], calm: [4, 42.5], dummy: [29.5, 45.5], nursery: [19.5, 35], pen: [44.5, 44.5], dock: [3.5, 5], array: [24, 18.5] }, di: { pill: [23.75, 3.25], calm: [23.5, 19], dummy: [10.5, 33.5], nursery: [6.5, 17.5], pen: [32.5, 33.5], dock: [2.5, 33.5], array: [34.25, 16.75] }, xuan: { pill: [23.75, 3.25], calm: [23.5, 19], dummy: [17.25, 21.5], nursery: [18, 9.5], pen: [2.25, 12.5] }, huang: { dummy: [9, 14], nursery: [14, 12], pen: [2.25, 12.5] }, cabin: { pen: [2.25, 12.5] } }, AWAY = { pill: 'h_furnace' };
H.facSpot = function (id) {
  const q = H.facItem(id); if (!q || !H.isHome()) return null; const k = IN.kinds[q.k], t = H.state().tier; let w = (WISH[t] || {})[id]; const old = AWAY[id] && H.find(AWAY[id]).filter(o => id !== 'pill' || !o.held);
  if (id === 'pill' && old && old.length) { const o = w ? old.slice().sort((a, b) => hyp(a.x - w[0], a.z - w[1]) - hyp(b.x - w[0], b.z - w[1]))[0] : old[0]; return { x: o.x, z: o.z, r: o.r, away: [o] }; }
  if (id === 'calm' && w) {      // 坐臺自己有蓆有墊：原來那一塊的蓆子與坐墊收進庫房
    const L = IN.objs.filter(o => !o.held && !(o.layer > 1) && o.opt.it && /^(mat|cushion)/.test(o.k) && Math.abs(o.x - w[0]) < 1.6 && Math.abs(o.z - w[1]) < 1.6); let g = null; L.forEach(o => { o.held = 1; }); for (const [a, b] of [[0, 0], [-.25, 0], [-.5, 0], [0, -.5], [-.5, -.5]]) { const c = IN.canPlace(q.k, w[0] + a, w[1] + b, 0, q.opt); if (c.ok) { g = c; break; } } L.forEach(o => { o.held = 0; }); if (g) return { x: g.x, z: g.z, r: 0, away: L.filter(o => Math.abs(o.x - g.x) < 1.6 && Math.abs(o.z - g.z) < 1.4) };
  }
  if (id === 'pen' && w) {      // 獸欄：井邊那塊空地；原來的瓜棚先收進庫房
    const L = IN.objs.filter(o => !o.held && !(o.layer > 1) && /^trellis/.test(o.opt.it || '') && Math.abs(o.x - w[0]) < 2.8 && Math.abs(o.z - w[1]) < 2.8); L.forEach(o => { o.held = 1; }); const c = IN.canPlace(q.k, w[0], w[1], 0, q.opt), ok = c.ok && IN.allReach({ k: q.k, x: c.x, z: c.z, r: 0 }); L.forEach(o => { o.held = 0; }); if (ok) return { x: c.x, z: c.z, r: 0, away: L };
  }
  if (!w) { const L = H.find('field'); w = (id === 'array' || id === 'nursery') && L.length ? [L.reduce((a, o) => a + o.x, 0) / L.length, L.reduce((a, o) => a + o.z, 0) / L.length] : [IN.room.size[0] / 2, IN.room.size[1] * .6]; }
  const FL = H.find('field'), A = IN.toRoom(P.x, P.z), R = [], solid = k.solid !== false && !k.walk; for (let j = 0; j < IN.grid.nz; j++) for (let i = 0; i < IN.grid.nx; i++) { const x = i / 2, z = j / 2, d = hyp(x - w[0], z - w[1]); if (d < 13) R.push([id === 'array' ? d - 40 * FL.filter(f => hyp(f.x - x, f.z - z) <= 5.8).length : d, x, z]); } R.sort((a, b) => a[0] - b[0]);
  const SP = ((XX.farm && XX.farm.soilTest || {}).SPOT || {})[t] || [], hx = k.size[0] / 2 + .95, hz = k.size[1] / 2 + .95;      // 田契要落的空位先讓出來
  for (const keep of SP.length ? [1, 0] : [0]) { let n = 0; for (const [, x, z] of R) for (const r of k.size[0] === k.size[1] ? [0] : [0, 1, 3]) { const c = IN.canPlace(q.k, x, z, r, q.opt); if (!c.ok || keep && SP.some(p => Math.abs(p[0] - c.x) < hx && Math.abs(p[1] - c.z) < hz && !FL.some(f => hyp(f.x - p[0], f.z - p[1]) < .6)) || solid && hyp(c.x - A[0], c.z - A[1]) < Math.max(k.size[0], k.size[1]) / 2 + .5) continue; if (solid) { if (++n > 40) break; if (!IN.allReach({ k: q.k, x: c.x, z: c.z, r })) continue; } return { x: c.x, z: c.z, r }; } }
  return null;
};
H.facPut = function (id, at) {      // 沒有地方就收進庫房
  const q = H.facItem(id), s = H.state(); if (!q || H.owned(q.id)) return null; if (!at) { H.store.add(q.id, 1); return null; } for (const o of at.away || []) if (!o.gone) H.stowRaw(o);
  const uid = s.nid++, o = IN.add(q.k, at.x, at.z, at.r, H.optOf(q.id, uid), true); s.objs.push([uid, q.id, Math.round(at.x * 4), Math.round(at.z * 4), at.r]); H.kin(o); H.sync(); H.save(true); XX.emit('homeChanged'); return o;
};
// 等級有了、東西卻不見（舊存檔、動工那一幕演到一半就關掉）：照樣擺出來，沒有空位才收進庫房
XX.on('interiorEnter', () => { if (!H.isHome()) return; for (const id in H.fac) { const q = H.facItem(id); if (q && !q.need && H.level(id) > 0 && !H.owned(q.id)) { let at = null; try { at = H.facSpot(id); } catch (e) { /* 收進庫房 */ } H.facPut(id, at); if (!at) XX.ui && XX.ui.toast && XX.ui.toast(H.fac[id].name + '收在庫房裡，到「佈置」就能擺出來。'); } H.facRefresh(id); } });

// ---- 臥榻：安眠 ---------------------------------------------------------------------------------------------------------------------------------------
const SLEEP = [0, 0, 10, 15, 20, 25];
XX.onReady(() => {
  const T = TL(); if (!T || !T.buffs) return; T.buffs.home_sleep = { name: '安眠', ch: '眠', dur: 600, mods: { hpRegen: 10, mpRegen: 10 }, desc: '氣血與內力回復 +10%' };
  const setB = () => { const l = Math.min(5, H.level('bed')), v = SLEEP[l] || 10, b = T.buffs.home_sleep; b.mods = { hpRegen: v, mpRegen: v }; b.desc = '氣血與內力回復 +' + v + '%'; b.dur = l >= 5 ? 900 : 600; return l; }; setB(); XX.on('homeFacility', id => { if (id === 'bed') setB(); }); XX.on('interiorEnter', setB); XX.on('state', s => { if (s === 'play') setB(); });
  const r0 = T.rest; if (r0) T.rest = (after, label) => r0(t => { if (H.isHome() && setB() >= 2) { T.addBuff('home_sleep'); t = t + '枕席安穩，得了「安眠」：氣血內力回復 +' + SLEEP[Math.min(5, H.level('bed'))] + '%。'; } return after(t); }, label);
}, 'fac:sleep');

// ---- 靈氣：住處階級 + 聚靈陣，乘上靜室與靈韻 -----------------------------------------------------------------------------------------------------------------
const CALM = [0, .05, .08, .10]; let bT = -99, bV = 0;
H.bonusNow = function () { const m = H.data('fac'); if (!H.isHome()) return +m.bonus || 0; if (Math.abs(XX.time - bT) > 3) { bT = XX.time; bV = H.bonus(); if (Math.abs((+m.bonus || 0) - bV) > 1e-4) { m.bonus = +bV.toFixed(4); H.save(); } } return bV; };
XX.on('homeChanged', () => { bT = -99; });
const arrayAt = () => { const l = H.level('array'); if (!l) return null; for (const q of H.state().objs) if (q[1] === 'array_home') return { l: Math.min(3, l), x: q[2] / 4, z: q[3] / 4 }; return null; };
H.onCalm = () => { if (!H.level('calm') || !H.isHome()) return false; const a = IN.toRoom(P.x, P.z); return H.find('calm_home').some(o => !o.held && Math.abs(o.x - a[0]) < 1.1 && Math.abs(o.z - a[1]) < 1.1); };
H.medMul = function () { if (!H.isHome()) return 0; const a = arrayAt(); return ((H.TIERS[H.tier().no] || {}).aura || 1) + (a ? .1 * a.l : 0); };      // 靈氣幾倍
H.medPlus = () => (1 + (H.onCalm() ? CALM[Math.min(3, H.level('calm'))] : 0)) * (1 + H.bonusNow());                                                // 打坐再多幾成
// 陣法 6 公尺內的田 +5%／級；靈韻風水整個院子都算
H.arrayK = p => { const a = arrayAt(); return a && hyp(a.x - p.x, a.z - p.z) <= 6 ? 1 + .05 * a.l : 1; };
H.cropMul = p => H.arrayK(p) * (1 + H.bonusNow());
XX.onReady(() => { const A = XX.aura; if (!A || !A.effects) return; const f = A.effects; A.effects = function (x, z) { const r = f.apply(this, arguments), m = H.medMul(); return m ? Object.assign({}, r, { cultMul: m * H.medPlus() }) : r; }; }, 'fac:aura');
const sitDown = o => { if (o.held) return; const w = IN.toWorld(o.x, o.z); P.x = w[0]; P.z = w[1]; P.vx = P.vz = 0; P.yaw = o.r * Math.PI / 2; tryq(() => XX.playerFx.meditate(true)); say('靜室：打坐修為 +' + Math.round(CALM[Math.min(3, H.level('calm'))] * 100) + '%　靈氣 ' + H.medMul().toFixed(1) + ' 倍'); };

// ---- 丹房：自家的爐火（黃品 +1%、玄品 +2%、玄品 +3%）---------------------------------------------------------------------------------------------------------
const PMAX = [0, 2, 3, 3], HV = { id: 'home', n: '自家丹房', full: '自家丹房', npc: '', max: 2, fire: 1, home: 1, rate: [0], mats: [], pills: [] };
H.danVenue = function () { const l = Math.min(3, H.level('pill')); if (!l || !H.isHome()) return null; const a = IN.toRoom(P.x, P.z); if (!H.find('pill_home').some(o => !o.held && hyp(o.x - a[0], o.z - a[1]) < 4.5)) return null; HV.max = PMAX[l]; HV.fire = l; return HV; };

// ---- 木人：站到跟前開始，走遠就收 -------------------------------------------------------------------------------------------------------------------------
const DOLL = { plain: { name: '尋常木人', text: '沒有五行、也不加皮甲，看自己真正的斤兩。' }, wood: { name: '木行符', el: 'wood' }, fire: { name: '火行符', el: 'fire' }, earth: { name: '土行符', el: 'earth' }, metal: { name: '金行符', el: 'metal' }, water: { name: '水行符', el: 'water' }, hide: { name: '厚皮甲', def: 2, text: '外頭裹上三層牛皮，刀劍的力道去掉一截。' }, ward: { name: '避法符', mdef: 2, text: '貼滿避法符，術法落在身上要打折扣。' } };
const DR = H.drill = { on: false, o: null, e: null, n: 0, sum: 0, max: 0, t0: 0, last: null, kinds: DOLL, get mode() { const m = H.data('fac').doll; return H.level('dummy') >= 2 && DOLL[m] ? m : 'plain'; }, set mode(v) { if (DOLL[v]) { H.data('fac').doll = v; H.save(); } } };
const hush = on => { if (IN.room) IN.room.allow.drill = on; body.classList.toggle('xin-calm', !on && !(IN.room && IN.room.allow.combat)); };
DR.start = function (o) {
  o = o || H.find('dummy_home')[0]; if (!o || DR.on || !C || !C.dummies || !H.isHome()) return false; const q = DOLL[DR.mode], w = IN.toWorld(o.x, o.z), lv = Math.max(1, PL.lv | 0), a = o.r * Math.PI / 2;
  const L = C.dummies(1, { at: [{ x: w[0], z: w[1], yaw: a }], immortal: true, lv, hp: 4000 + lv * 900 + (PL.atk + PL.matk || 0) * 40, name: q === DOLL.plain ? '練功木人' : '練功木人・' + q.name, element: q.el || null }), e = L[0]; if (!e) return false;
  e.hide = 1; e.noMap = true; e.home = 1; e.r = .32; const base = 6 + lv * 4; if (q.def || q.mdef) { e.def = base * (q.def || 1); e.mdef = base * (q.mdef || 1); }
  Object.assign(DR, { on: true, o, e, n: 0, sum: 0, max: 0, t0: XX.time }); hush(true); snd('step'); say('可以出招了。走開幾步，或再按一次就收勢。'); XX.emit('homeDrill', true); return true;
};
DR.stop = function (quiet) { if (!DR.on) return; DR.on = false; if (DR.o) DR.o.spin = 0; hush(false); tryq(() => C.cancelCast()); if (C.dummyList().includes(DR.e)) C.clearDummies(); const s = Math.max(1, XX.time - DR.t0); if (DR.n) { DR.last = { n: DR.n, sum: Math.round(DR.sum), max: Math.round(DR.max), s: Math.round(s), mode: DR.mode }; if (!quiet) say('練功：' + DR.n + ' 下，共 ' + DR.last.sum + '，最重一擊 ' + DR.last.max + '，每息 ' + Math.round(DR.sum / s)); } DR.o = DR.e = null; XX.emit('homeDrill', false); };
XX.on('enemyHit', (e, v) => { if (!DR.on || e !== DR.e || !(v > 0)) return; if (!DR.n) DR.t0 = XX.time; DR.n++; DR.sum += v; DR.max = Math.max(DR.max, v); DR.hit = 1; });
IN._on.push({ tick(dt) { if (!DR.on) return; const o = DR.o, a = IN.toRoom(P.x, P.z); if (o.gone || o.held || !DR.e.alive || XX.state === 'play' && hyp(o.x - a[0], o.z - a[1]) > 6) { DR.stop(); return; } if (XX.state === 'menu' && H.place.on) { DR.stop(true); return; } DR.hit = Math.max(0, (DR.hit || 0) - dt * 2.6); o.spin = DR.hit > 0 ? Math.sin(XX.time * 34) * .16 * DR.hit * DR.hit : 0; }, close() { DR.stop(true); } });
XX.on('state', s => { if (DR.on && (s === 'title' || s === 'dead')) DR.stop(true); });

// ---- 用處 ---------------------------------------------------------------------------------------------------------------------------------------------------
XX.onReady(() => {
  const K = H.panel; H.use('pill_home', { label: '開爐煉丹', r: 1.9, prio: .35, fn: () => { tryq(() => XX.craft.open('alchemy')); } });
  H.use('calm_home', { label: () => PL.meditating ? '' : '靜坐', r: 1.5, prio: .25, when: () => !PL.meditating, fn: sitDown });
  H.use('array_home', { label: '看聚靈陣', r: 1.6, prio: .15, fn: () => H.facOpen('array') });
  H.use('dummy_home', { label: () => DR.on ? '收勢' : '練功', r: 1.9, prio: .6, fn: o => { if (DR.on) DR.stop(); else if (H.level('dummy') >= 2) K.open('dummy'); else DR.start(o); } });
  H.use('study_home', { label: '翻洞府簿', prio: .2, fn: () => H.facOpen() });
  H.use('well_farm', { label: () => H.level('well') >= 3 ? '掬一捧靈泉' : '打一桶水', fn: () => { const l = H.level('well'), T = l >= 3 ? ['泉水沁涼，喝一口，一身的塵都落了。', '水從石上流下來，落進池裡，叮叮咚咚。', '六公尺內的田，泉水自己會去澆。'] : l === 2 ? ['井欄上的雲紋還帶著潮氣，水又清又甜。', '竹筧滴滴答答，石槽裡永遠有水。', '默念「行雨訣」，四公尺內的田一次就能澆透。'] : ['井水清涼，桶一提上來，天光也跟著晃。', '轆轤吱呀一聲，像小時候一樣。', '井裡映著一小片天。']; say(T[Math.random() * T.length | 0]); if (l >= 3 && PL.mp < PL.mpMax) tryq(() => C.restoreMp(Math.round(PL.mpMax * .05))); } });
  const B = K.get('bench'); if (B) B.extra = () => H.level('bench') >= 3 ? [{ t: '開爐煉器', fn() { K.close(); tryq(() => XX.craft.open('forging')); } }] : [];
  K.reg('dummy', { seal: '武', title: '練功場', fac: 'dummy', cols: 3,
    list: () => [{ sec: '本來面目' }, 'plain', { sec: '五行符', note: '看相剋差多少' }, 'wood', 'fire', 'earth', 'metal', 'water', { sec: '護身' }, 'hide', 'ward'].map(k => typeof k !== 'string' ? k : { key: k, name: DOLL[k].name, sub: DR.mode === k ? '現在這樣' : DOLL[k].el ? '屬' + XX.farm.elLabel(DOLL[k].el) : k === 'hide' ? '擋刀劍' : k === 'ward' ? '擋術法' : '不加不減', cls: DR.mode === k ? 'ok' : '', parts: k === 'plain' ? [{ k: 'fc_dummy', opt: { lv: 2 } }] : [{ k: 'fc_charm', opt: { el: DOLL[k].el || k } }], pk: 'doll_' + k }),
    detail(q) { const d = DOLL[q.key], l = DR.last; return { title: d.name, tall: 1, parts: [{ k: 'fc_dummy', opt: { lv: 2, el: d.el || (q.key === 'plain' ? '' : q.key) } }], pk: 'dolls_' + q.key, text: d.text || '胸前換上' + d.name + '，木人就當作' + XX.farm.elLabel(d.el) + '行的對手，五行相剋都照算。', rows: l ? [['上回', l.n + ' 下，共 <b>' + l.sum + '</b>'], ['最重', l.max], ['每息', Math.round(l.sum / Math.max(1, l.s))]] : [], btns: [{ t: '就這樣練', pri: true, fn() { DR.mode = q.key; const o = H.find('dummy_home')[0]; K.close(); if (o) { o.opt.el = DOLL[q.key].el || (q.key === 'plain' ? '' : q.key); o.m = null; } DR.start(o); } }], note: '木人打不壞，練熟只到「熟練」為止' }; } });
}, 'fac:use');
void EL;
})();
