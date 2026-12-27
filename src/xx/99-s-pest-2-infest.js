// 99-s-pest-2-infest.js — 蟲害：哪幾片田有變異蟲獸、多少、多強，以及「除害」（一陣一陣來，除滿了領謝禮）
//   · 平時田裡就有幾隻可打（area.cap）。人到了二十秒後鬧一次蟲害：三陣，除滿 area.total 隻，剩下的潰散，出過力的各領一份；歇一會兒再來。
//     沒人理也不罰：人走開，或拖了四分鐘，就悄悄散掉。
//   · 刷怪、上限、同時幾隻出手，都交給 70-enemies 與 70-z-dense 的總規則；這裡只加區域（world.zones、zonePop）和蟲害期間的數量。
//   · 靈藥園在宗門裡，新弟子很早就會路過：入門以前沒有；強弱跟著主角走（area.power），同時最多兩隻出手、三隻追人，沒有精英，也不出園子。
//   · 田的範圍與落點取自 XX.fields（05-fields-early.js）；沒有的話用下面 STAND 的輪廓。
//   · 聯機：主持那一區的電腦算數，在 'en' 的 v 裡夾一筆 ['fp', 區, 階段, 數, 總數]（舊版收到會略過）；每個人自己記自己打的，除滿時各領各的。
//   介面 XX.pest.areas；XX.pest.addArea({ id, name, field, spots(): [[x, z]…], x, z, r, lv, cap, wave, total, back, mix, maxOf, … })；XX.pest.state(id)、start(id)、stop(id)
(() => {
'use strict';
const XX = window.XX, ES = XX && XX.enemySys, PT = XX && XX.pest; if (!PT || !ES || !ES.net || !XX.world || !XX.world.zones) return;
const N = ES.net, TL = XX.townLife, C = XX.combat, P = S.player, PL = XX.player, ZW = XX.world.zones, ZP = ES.zonePop, rnd = Math.random, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, now = N.now;
const TU = { first: 20, again: [150, 240], near: 25, waves: 3, waveT: 25, left: 2, far: 60, farT: 40, last: 240, calm: 60, full: 3, share: .3, minKills: 2 };
const TOUCH = typeof IS_TOUCH !== 'undefined' && IS_TOUCH, low = () => TOUCH || typeof qName === 'string' && qName === 'low' || typeof AQ !== 'undefined' && AQ.on && AQ.lvl >= 3;
const q2 = (u, v) => [1200 - u, 300 + v];
// 沒有 05-fields-early.js 時的替身
const STAND = {
  sect: [[14, 78], [39, 78], [39, 90], [49, 91], [49, 111], [37, 111], [33, 95], [25, 93], [14, 93]],
  qzP: [[-14, 102], [76, 102], [76, 160], [30, 160], [30, 146], [-14, 146]].map(p => q2(p[0], p[1])),
  qzT: [[-6, -166], [126, -166], [126, -108], [-6, -108]].map(p => q2(p[0], p[1]))
};
const inside = (A, x, z) => { let c = false; for (let i = 0, j = A.length - 1; i < A.length; j = i++) { const a = A[i], b = A[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const AREAS = {}, STA = {};
const rP = () => { try { const R = XX.realm; return R && R.ready ? R.P() : PL.lv || 1; } catch (e) { return 1; } }, mortal = () => { try { return !!(XX.realm && XX.realm.ready && XX.realm.isMortal()); } catch (e) { return false; } };
const joined = () => { try { return !TL || !TL.joined || !!TL.joined(); } catch (e) { return false; } };

// 能出現的點：田埂、路、乾的地方；取一次就記住
function spots(a) {
  if (a.pts) return a.pts; let L = null; const F = XX.fields; try { L = a.spots ? a.spots() : F && F.spawnPts && F.areas && F.areas[a.field] ? F.spawnPts(a.field) : null; } catch (e) { XX.logErr('pest.spots', e); }
  if (!L || !L.length) { const poly = STAND[a.field]; if (!poly) return a.pts = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of poly) { x0 = min(x0, p[0]); x1 = max(x1, p[0]); z0 = min(z0, p[1]); z1 = max(z1, p[1]); } L = []; const s = max(4, Math.sqrt((x1 - x0) * (z1 - z0) / 160)); for (let x = x0 + 2; x < x1 - 1; x += s) for (let z = z0 + 2; z < z1 - 1; z += s) if (inside(poly, x, z)) L.push([x + (rnd() - .5) * s * .6, z + (rnd() - .5) * s * .6]); }
  return a.pts = L;
}
// 腳邊長著靈草的點先不要：採草的人不必老在蟲獸腳下伸手
const herbNear = (a, x, z, m) => { const W = XX.wildHerbs; if (!W) return false; for (const q of W.seats) if (q.a === a.field && (q.st === 'on' || q.st === 'grow') && hyp(q.n.x - x, q.n.z - z) < m) return true; return false; };
function addArea(o) {
  const a = AREAS[o.id] = Object.assign({ lv: [2, 4], cap: 8, wave: [12, 9], total: 18, back: 10, near: 7, ring: [13, 36], seenD: 17, gap: 3, leash: 20 }, o);
  a.zone = { id: a.id, name: a.name, kind: 'wild', x: a.x, z: a.z, r: a.r, lv: a.lv, prio: 3, pest: true, qz: !!a.qz,
    pick(rr, tries) { const L = spots(a), R = rr || rnd; const T = tries || 6, hg = a.herbGap || 5; for (let i = 0; i < T && L.length; i++) { const p = L[Math.floor(R() * L.length) % L.length], x = p[0] + (R() - .5), z = p[1] + (R() - .5); if (i < T - 2 && herbNear(a, x, z, hg)) continue; if (N.canStand(ES.types.fd_huang, x, z, null)) return { x, y: hAt(x, z), z }; } return null; } };
  if (!ZW.some(z => z.id === a.id)) ZW.push(a.zone);
  a.pop = ZP[a.id] = Object.assign({ cap: a.cap, mix: a.mix, maxOf: a.maxOf, packMax: a.packMax || 4, tune: { leash: a.leash, giveUp: a.leash + 5, respawn: a.back * 3, minSpawnDist: 10 }, dense: { more: a.more || 1.2, lite: 1, back: a.back, near: a.near, turn: a.turn || 3, ring: a.ring, seenD: a.seenD, gap: a.gap } }, a.popX);
  STA[a.id] = { phase: 'idle', n: 0, total: a.total, wave: 0, waveT: 0, t0: 0, next: 0, nearT: 0, farT: 0, mine: 0, host: true };
  return a;
}
XX.on('enemySpawn', e => { const a = e.zone && AREAS[e.zone]; if (a && a.atk) e.atk *= a.atk; });      // 藥園裡的下手輕一些
addArea({ id: 'f_sect', field: 'sect', name: '雲夢靈藥園', x: 31, z: 94, r: 25, lv: [2.2, 3.4], cap: 5, wave: [7, 5], total: 12, back: 14, near: 4, turn: 2, more: 1, herbGap: 3, aggro: 5, chase: 3, leash: 16, packMax: 3, ring: [11, 34], seenD: 14, atk: .5,
  mix: [['fd_huang', 5], ['fd_e', 2], ['fd_e', 2, { night: true }], ['fd_que', 3], ['fd_shu', 3], ['fd_zhu', .7, { from: 4 }]], maxOf: { fd_zhu: 1, fd_e: 2 },
  popX: { maxRank: 2, suppress: () => !joined() || mortal(), power: () => min(9, max(1, rP() - .6)) },
  gift: { stones: 30, items: [['tr_01', 3], ['herb', 2]] }, thanks: '藥園的田七師兄鬆了口氣：「多虧你，這幾畦藥保住了。」' });
addArea({ id: 'f_qzp', field: 'qzP', name: '青州平疇', qz: true, x: 1171, z: 431, r: 46, lv: [12, 16], cap: 8, wave: [12, 9], total: 18, back: 10,
  mix: [['fd_huang', 5], ['fd_e', 2], ['fd_e', 2, { night: true }], ['fd_que', 3], ['fd_shu', 3], ['fd_zhu', 1]], maxOf: { fd_zhu: 2, fd_e: 4 }, popX: { maxRank: 3 }, gift: { stones: 120, items: [['tr_01', 4], ['crop_rice', 4]] }, thanks: '田埂上的田老漢作了個揖：「這一季的飯碗，是道友替咱們保下來的。」' });
addArea({ id: 'f_qzt', field: 'qzT', name: '雲階梯田', qz: true, x: 1156, z: 160, r: 74, lv: [14, 19], cap: 10, wave: [14, 10], total: 22, back: 10,
  mix: [['fd_huang', 5], ['fd_e', 2], ['fd_e', 2, { night: true }], ['fd_que', 3], ['fd_shu', 3], ['fd_zhu', 1]], maxOf: { fd_zhu: 2, fd_e: 4 }, popX: { maxRank: 3 }, gift: { stones: 160, items: [['tr_05', 1], ['tr_01', 4]] }, thanks: '山上傳來農人的歌聲，一階一階地接下來。' });

// ---- 存檔：今天領了幾次、頭一回 ----
const today = () => { const d = new Date(); return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); };
function SV() { let v = null; try { v = XX.save.get('fieldPest', null); } catch (e) { v = null; } if (!v || typeof v !== 'object' || !v.n || !v.first) v = { v: 1, day: 0, n: {}, first: {} }; if (v.day !== today()) { v.day = today(); v.n = {}; } return v; }
const keep = v => { try { XX.save.set('fieldPest', v); } catch (e) { /* storage */ } };

// ---- 畫面上的一行 ----
const el = document.createElement('div'); el.id = 'xhPest'; el.innerHTML = '<b></b><em></em><i><u></u></i>';
{ const s = document.createElement('style'); s.textContent = `#xhPest{position:absolute;left:50%;top:max(112px,calc(env(safe-area-inset-top) + 104px));transform:translate(-50%,-6px);padding:5px 18px 7px;min-width:190px;text-align:center;pointer-events:none;opacity:0;transition:opacity .4s,transform .4s;background:linear-gradient(90deg,rgba(22,26,14,0),rgba(22,26,14,.68) 22%,rgba(22,26,14,.68) 78%,rgba(22,26,14,0));color:#f4efd8;text-shadow:0 1px 3px #000;font-family:'Kaiti TC','STKaiti','KaiTi',serif}
#xhPest.on{opacity:.95;transform:translate(-50%,0)}#xhPest b{font-size:14px;letter-spacing:.14em;color:#d8e08e;font-weight:700}#xhPest em{font-style:normal;font-size:14px;margin-left:10px;letter-spacing:.06em}#xhPest i{display:block;height:3px;margin:5px 14px 0;background:rgba(244,239,216,.2);border-radius:2px;overflow:hidden}#xhPest u{display:block;height:100%;width:0;background:linear-gradient(90deg,#a8b85a,#e4d684);transition:width .3s}
@media (max-aspect-ratio:3/4){#xhPest{top:calc(env(safe-area-inset-top) + 196px)}}
@media (max-height:520px){#xhPest{top:66px;transform:translate(-50%,-6px) scale(.9)}#xhPest.on{transform:translate(-50%,0) scale(.9)}}`; document.head.appendChild(s); }
let key = ''; const hud = () => { if (!el.parentNode) { const r = document.getElementById('xh'); if (!r) return; r.appendChild(el); } const a = at(TU.near), s = a && STA[a.id], on = !!s && s.phase === 'on'; const k = on ? a.id + s.n + '/' + s.total : ''; if (k === key) return; key = k; el.classList.toggle('on', on); if (!on) return; el.querySelector('b').textContent = '除害'; el.querySelector('em').textContent = '消滅變異蟲獸 ' + min(s.n, s.total) + '/' + s.total; el.querySelector('u').style.width = min(100, s.n / s.total * 100) + '%'; };
const dist = (a, o) => hyp(o.x - a.x, o.z - a.z) - a.r, at = m => { let b = null, bd = m; for (const id in AREAS) { const d = dist(AREAS[id], P); if (d < bd) { bd = d; b = AREAS[id]; } } return b; };
const ui = (f, ...v) => { try { XX.ui[f](...v); } catch (e) { /* hud */ } };

// ---- 輿圖與小地圖：鬧著蟲害的田插一個紅記號（和妖物來犯同一種）；人已經在田裡，小地圖上就不插 ----
if (TL && TL.markers) { const m0 = TL.markers, MK = []; TL.markers = function () { const b = m0.apply(this, arguments); let n = 0; const big = XX.mapInk && XX.mapInk.view && XX.mapInk.view.on; for (const id in AREAS) { if (STA[id].phase !== 'on') continue; const a = AREAS[id]; if (!big && dist(a, P) < 0) continue; if (!n++) { MK.length = 0; for (const q of b) MK.push(q); } MK.push(a.mark || (a.mark = { kind: 'yao', note: '蟲害', x: a.x, z: a.z, name: '蟲害・' + a.name })); } return n ? MK : b; }; }

// ---- 誰在算數 ----
const online = () => !!(XX.netmob && XX.netmob.on && XX.netmob.on()), hostOf = a => { if (!online()) return true; const h = XX.netmob.hosts[a.id]; return !!h && h === XX.mp.id(); };
function tell(a, phase) { const s = STA[a.id]; if (online()) try { XX.mp.sendRaw({ t: 'en', v: [['fp', a.id, phase, s.n, s.total]] }); } catch (e) { /* offline */ } }
XX.on('mpMessage', m => { if (!m || m.t !== 'en' || !Array.isArray(m.v)) return; for (const v of m.v) if (Array.isArray(v) && v[0] === 'fp' && AREAS[v[1]]) heard(AREAS[v[1]], v[2], +v[3] || 0, +v[4] || 0); });
function heard(a, phase, n, total) { if (hostOf(a)) return; const s = STA[a.id]; if (phase === 'on') { if (s.phase !== 'on') open(a); s.n = max(s.n, min(n, 99)); s.total = min(max(1, total || s.total), 99); s.beat = now(); } else if (s.phase === 'on') { s.n = n; close(a, phase === 'done'); } }

function open(a) { const s = STA[a.id]; s.phase = 'on'; s.had = {}; s.n = 0; s.mine = 0; s.total = a.total; s.wave = 0; s.waveT = 0; s.t0 = now(); s.farT = 0; s.beat = now(); if (dist(a, P) < TU.far) { ui('banner', '蟲害・' + a.name, '變異的蟲獸湧進田裡，除掉牠們'); XX.emit('pestStart', a.id); } }
function close(a, done) {
  const s = STA[a.id]; if (s.phase !== 'on') return; s.phase = 'idle'; s.next = now() + (done ? TU.again[0] + rnd() * (TU.again[1] - TU.again[0]) : 60); s.calm = done ? now() + TU.calm : 0; a.pop.cap = a.cap;
  if (s.host || hostOf(a)) { tell(a, done ? 'done' : 'end'); if (done) for (const e of PT.list.slice()) if (e.zone === a.id) PT.flee(e); }
  if (done && s.mine >= min(TU.minKills, s.total) && !PL.dead) pay(a); XX.emit('pestEnd', a.id, done);
}
function pay(a) {
  const v = SV(), n = v.n[a.id] = (v.n[a.id] | 0) + 1, full = n <= TU.full, k = full ? 1 : TU.share, g = a.gift || {}, got = []; const st = Math.round((g.stones || 0) * k), lv = max(a.lv[0], min(rP(), a.popX && a.popX.power ? 9 : a.lv[1]));
  try { if (st && C.addStones) { C.addStones(st); got.push('靈石 ×' + st); } } catch (e) { /* */ }
  if (full && TL && TL.give) for (const [id, c] of g.items || []) try { if (TL.give(id, c, 0)) got.push(TL.iname(id) + ' ×' + c); } catch (e) { XX.logErr('pest.gift', e); }
  try { const ex = Math.round(4 * ES.stats('fd_huang', lv).exp * k), R = XX.realm; if (ex > 0) { const got1 = R && R.ready ? R.gain(ex, 'quest') : (C.gainExp(ex), ex); if (got1 > 0) got.push('修為 +' + got1); } } catch (e) { XX.logErr('pest.exp', e); }
  const first = !v.first[a.id]; v.first[a.id] = 1; keep(v); ui('banner', '蟲害已除', a.name); if (got.length) ui('toast', '謝禮：' + got.join('、')); if (first && a.thanks) setTimeout(() => ui('toast', a.thanks), 3600);
}

// ---- 倒下一隻 ----
PT.onFall = e => { const a = AREAS[e.zone], s = a && STA[a.id]; if (!s || s.phase !== 'on' || e.fleeT) return; if (e.credit) s.mine++; if (!hostOf(a)) return; s.n++; tell(a, 'on'); if (s.n >= s.total) close(a, true); };

// ---- 每半秒 ----
const RING = { x: 0, z: 0, y: 0 }; let tT = 0;
function burst(a, s) {      // 這一陣還沒來齊：一次補一群，從看不見的地方
  const want = min(low() ? a.wave[1] : a.wave[0], Math.ceil(s.total / TU.waves) + 1, s.total - s.n), zs = N.zst[a.id]; if (!zs || !zs.filled) return; let live = 0; for (const e of PT.list) if (e.alive && e.zone === a.id && !e.fleeT) { live++; s.had[e.type] = 1; }
  const miss = s.wave > 1 ? a.pop.mix.map(m => m[0]).find(t => !s.had[t]) : null;      // 第二陣起，還沒露過面的種類先來一隻
  if (live >= want || s.sent >= want + 3 || XX.dense && ES.list.length >= XX.dense.limit) return; const o = s.who || P; RING.x = o.x; RING.z = o.z; RING.y = o.y; const m = N.spawnGroup(a.zone, a.pop, 0, miss || null, XX.dense && XX.dense.on ? RING : null); s.sent += m || 0;
}
XX.reg('tick', function infestTick(dt) {
  if (XX.state !== 'play' && XX.state !== 'dead' || !(dt > 0)) return; if ((tT -= dt) > 0) return; tT = .5; const tm = now(), EY = [P]; if (online()) for (const o of XX.mp.live().values()) if (o.placed && XX.mp.samePlace(o)) EY.push(o);
  for (const id in AREAS) {
    const a = AREAS[id], s = STA[id]; let d = 1e9; for (const o of EY) { const q = dist(a, o); if (q < d) { d = q; s.who = o; } } if (d > 200 && s.phase === 'idle') continue; const host = s.host = hostOf(a);
    if (a.pop.power) { const p = rP(), q = a.pop.power(); a.pop.mix = a.mix.filter(m => !(m[2] && m[2].from > p)); a.zone.lv[0] = q; a.zone.lv[1] = min(9.4, q + .4); }      // 輿圖上寫的也是眼前真正的強弱      // 泥豬等主角站穩了才來
    // 靈藥園：聞到人才動，最多幾隻一起追
    if (a.aggro) { let c = 0; for (const e of PT.list) if (e.zone === id && e.aggro) c++; for (const e of PT.list) if (e.zone === id && !e.aggro && !e.fleeT) { const no = c >= (a.chase || 3) || hyp(e.x - P.x, e.z - P.z) > a.aggro * (e.r > .7 ? 1.3 : 1); e.noJoin = true; if (!no) c++; if (no) e.noAggroT = max(e.noAggroT, .7); } }
    if (!host) { if (s.phase === 'on' && tm - s.beat > 45) close(a, false); continue; }
    if (s.phase === 'on') {
      a.pop.cap = low() ? a.wave[1] : a.wave[0]; s.farT = d > TU.far ? s.farT + .5 : 0; if (s.farT > TU.farT || tm - s.t0 > TU.last || a.pop.suppress && a.pop.suppress()) { close(a, false); continue; } if (tm - (s.told || 0) > 5) { s.told = tm; tell(a, 'on'); }
      let live = 0; for (const e of PT.list) if (e.alive && e.zone === id) live++; if (s.wave < TU.waves && (!s.wave || live <= TU.left || tm - s.waveT > TU.waveT)) { s.wave++; s.waveT = tm; s.sent = 0; if (s.wave > 1 && dist(a, P) < TU.near) ui('toast', s.wave === TU.waves ? '最後一陣來了。' : '又來了一陣。'); } if (d < TU.near + 10) burst(a, s); continue;
    }
    a.pop.cap = s.calm > tm ? Math.ceil(a.cap / 2) : a.cap; const here = d < TU.near && !(a.pop.suppress && a.pop.suppress()) && (a.zone.lv[0] <= rP() + 4 || a.pop.power); s.nearT = here ? s.nearT + .5 : max(0, s.nearT - 1); if (here && s.nearT >= TU.first && tm >= s.next && XX.state === 'play' && !PL.meditating) { open(a); tell(a, 'on'); }
  }
  hud();
}, 'infestTick');
Object.assign(PT, { areas: AREAS, addArea, tune: TU, spots: id => AREAS[id] ? spots(AREAS[id]) : [], state: id => STA[id], start: id => { const a = AREAS[id]; if (a && STA[id].phase === 'idle') { open(a); tell(a, 'on'); } }, stop: id => AREAS[id] && close(AREAS[id], false) });
})();
