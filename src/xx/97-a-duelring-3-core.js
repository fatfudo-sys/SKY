// 97-a-duelring-3-core.js — 比試卷幕（三）：什麼時候張、張多大、裡外怎麼隔開、什麼時候收。
//   XX.duelRing = { on, center{x,y,z}, r, open(opts), close(reason), inside(x,z,m), cfg, moods, state() }
//   open({x,z,y,r,mood,team,rivals,face}) 手動張開；平常不用叫：87-route-life.js 的比試一開始（duelNow() 有東西）就自己張，結束就自己收。
//   close('win'|'lose'|'end') 捲回去；close('now') 立刻拿掉（傳送、倒下、回標題、進屋）
// 說明：docs/modules/duelring.md
if (!window.XX || !XX.game || !XX.duelRing || !XX.duelRing._g) return;
const DR = XX.duelRing, G = DR._g, P = S.player, W = XX.world, { sin, cos, PI, hypot, atan2, max, min, abs } = Math, TAU = PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const cfg = DR.cfg = { on: true, h: 5, field: 10.5, many: 11.5, team: 12.5, min: 7, ring: 1.95, land: 8, dojo: 6.05, dojoH: 3.4, wall: .55, fade: 1, glow: .36, paintMs: 3, tRise: .34, tOpen: 1.22, tBloom: .5, tClose: .95 };
const C = DR.center, RL = () => XX.route && XX.route.life;
let st = 'off', t = 0, cur = null, riv = null, team = false, why = '', K = 0, tch = 0, tcT = 0, px = 0, pz = 0, py = 0, sig = 1, wisp = 0, own = false, base = 0;
DR._vis = false; DR._k = 0; DR.h = cfg.h; DR.mood = 'yun'; DR.why = '';
const inside = DR.inside = (x, z, m) => hypot(x - C.x, z - C.z) < DR.r + (m || 0);
const log = (l, e) => XX.logErr && XX.logErr('duelRing:' + l, e);

// ---- 用哪一卷：指定 → 心魔／黑衣蒙面 → 場地（比武台、武館、劍塚）→ 對手的五行 → 青州用丹霞，其餘雲山 ----
const EL = { metal: 'jian', water: 'jian', ice: 'jian', wood: 'zhu', fire: 'xia', earth: 'xia', lightning: 'yun', wind: 'yun' };
function moodOf(d, o) {
  if (o.mood && DR.moods[o.mood]) return o.mood; const e = d && d.rivals && d.rivals[0], q = XX.qingming; if (e) { if (e.heart || e.name === '心魔' || /black|mask/.test(e.look || '')) return 'ye'; }
  if (d && d.kind === 'ring') return 'yun'; if (hypot(C.x + 16, C.z + 290) < 14) return 'zhu';
  if (hypot(C.x - 150, C.z - 160) < 60) return 'jian';
  if (e && e.kit) { const n = {}; let b = '', bn = 0; for (const a of e.kit) if (a && a.el && EL[a.el]) { const k = EL[a.el]; n[k] = (n[k] || 0) + 1; if (n[k] > bn) { bn = n[k]; b = k; } } if (b && bn > 1) return b; }
  return q && q.inPlain && q.inPlain(C.x, C.z) ? 'xia' : 'yun';
}
// ---- 張在哪裡、多大：不切過房子、不跨斷崖。先試原地，再挪 2、4 m，再縮小（不小於 cfg.min）----
const gy = (x, z, y) => { const g = XX.groundY(x, z, y); return isFinite(g) ? g : hAt(x, z); };
// 直線有沒有穿過實心的面（房屋、圍牆、欄杆；樹不算，絹可以繞著樹張）
const cross = (x0, z0, x1, z1, y) => { const U = XX.solid && XX.solid._; if (!U || !U.setSeg) return 0; for (const q of U.SETS) if (U.setSeg(q, x0, y, z0, x1, y, z1, false) <= 1) return 1; return 0; };
function score(x, z, y, r) {
  let s = 0, X = x, Z = z + r; for (let i = 1; i <= 24; i++) { const a = i / 24 * TAU, X1 = x + sin(a) * r, Z1 = z + cos(a) * r; s += .9 * (cross(X, Z, X1, Z1, y + 1.4) + (DR.h > 4 ? cross(X, Z, X1, Z1, y + 3.6) : 0)); if (i & 1) { s += .8 * cross(x, z, x + (X1 - x) * .9, z + (Z1 - z) * .9, y + 1.3); const d = abs(gy(X1, Z1, y + 2.2) - y); if (d > 1.2) s += min(d, 5) * .4; } X = X1; Z = Z1; } return s;
}
function fit(x, z, y, r) {
  let b = null; const n = r > cfg.min + .1 ? 3 : 1; for (let j = 0; j < n; j++) { const R = mix(r, cfg.min, j / max(1, n - 1)); for (let k = 0; k < 13; k++) { const a = k * TAU / 6 + (k > 6 ? .5 : 0), q = k ? k > 6 ? 4 : 2 : 0, X = x + sin(a) * q, Z = z + cos(a) * q; if (hypot(P.x - X, P.z - Z) > R - 1.4) continue; const s = score(X, Z, y, R) + q * .2 + (r - R) * .45; if (!b || s < b.s) b = { x: X, z: Z, r: R, s }; if (!k && s < .5) return b; } if (b && b.s < (r - R) * .45 + 1.2) break; }
  return b || { x, z, r };
}
const AB = new Float32Array(G.SM);
function survey() {      // 一圈 96 處的地面：下緣貼地，上緣是磨平的地面再加高，兩邊的高低差太大時不跟著掉下斷崖
  const n = G.SM, y0 = C.y, H = DR.h; for (let i = 0; i < n; i++) { const a = G.ang + i / n * TAU, s = sin(a), c = cos(a), g = gy(C.x + s * DR.r, C.z + c * DR.r, y0 + 2.4), gi = gy(C.x + s * (DR.r - .5), C.z + c * (DR.r - .5), y0 + 2.4), go = gy(C.x + s * (DR.r + .5), C.z + c * (DR.r + .5), y0 + 2.4); AB[i] = clamp(g, y0 - 3.2, y0 + 2.4); G.sl[i] = clamp(abs(go - gi) > .8 ? 0 : go - gi, -.8, .8); }
  for (let i = 0; i < n; i++) { const a = AB[(i + n - 1) % n], b = AB[i], c = AB[(i + 1) % n]; G.gy[i * 2] = min(a, b, c, b) - .07 - (max(a, b, c) - min(a, b, c)) * .15; let s = 0; for (let k = -12; k <= 12; k++) s += AB[(i + k + n) % n]; G.gy[i * 2 + 1] = max(mix(s / 25, y0, .55) + H, y0 + H - .7); }
}

// ---- 張、收 ----
DR.open = function (o) {
  o = o || {}; const d = o.duel || null; if (!cfg.on || XX.state === 'title' || XX.interior && XX.interior.active) return false; if (st !== 'off') wipe();
  C.x = o.x != null ? o.x : P.x; C.z = o.z != null ? o.z : P.z; C.y = o.y != null ? o.y : P.y; riv = d ? d.rivals : o.rivals || null; team = !!o.team; DR.h = o.h || cfg.h; let r = o.r || cfg.field;
  if (!o.fixed) { const f = fit(C.x, C.z, C.y, r); C.x = f.x; C.z = f.z; r = f.r; } DR.r = r; C.y = Number.isFinite(o.y) ? o.y : gy(C.x, C.z, P.y + 2);
  const e = riv && riv[0]; let f = o.face != null ? o.face : e ? atan2(e.x - P.x, e.z - P.z) : P.yaw; G.ang = f + PI + PI / G.N * 0; G.uU = clamp(TAU * r / ((DR.h - .84) * 14.22), .5, 1); DR.mood = moodOf(d, o); G.cap = DR.moods[DR.mood].cap; G.tc.fill(0); survey(); DR._boot(); DR._paint(DR.mood); G.ink = DR._tex.ready ? 1 : 0; G.prog = 0; G.rise = .001; G.dis = 0; G.wind = 1; G.fade = cfg.fade;
  st = 'open'; t = 0; DR.on = true; DR._vis = true; why = ''; own = !d; px = P.x; pz = P.z; py = P.y; rec.clear();
  if (riv) for (const q of riv) tuck(q, 1.4); rustle(1.15, 1); clack(.30, .5); XX.emit('duelRingOpen', DR); return true;
};
DR.close = function (reason) { if (st === 'off') return; why = DR.why = reason || 'end'; DR.on = false; riv = null; if (reason === 'now') return wipe(); if (st === 'close' || st === 'bloom') return; st = reason === 'win' ? 'bloom' : 'close'; t = 0; base = G.prog; if (st === 'bloom') bloom(); else rustle(.9, .8); XX.emit('duelRingClose', why); };
function wipe() { st = 'off'; DR.on = false; DR._vis = false; DR._k = K = 0; G.prog = 0; G.rise = 0; riv = null; restore(true); }
function openFor(d) {
  if (d.curtain === false) return; const o = Object.assign({ duel: d }, d.curtain || {}), n = d.rivals.length, e = d.rivals[0], want = o.r || (o.team ? cfg.team : n > 1 ? cfg.many : cfg.field);
  if (d.kind === 'ring') { const g = W.route && W.route.plaza && W.route.plaza.ring || { x: 17, z: -18, r: 8, y: 151 }; Object.assign(o, { x: g.x, z: g.z, y: g.y, r: (g.r || 8) + cfg.ring, fixed: true }); }
  else if (d.kind === 'land') { const l = d.land; Object.assign(o, { x: l.x, z: l.z, y: l.y, r: o.r || cfg.land, fixed: true }); }
  else { const a = d.arena; let mx = 0, mz = 0; for (const q of d.rivals) { mx += q.x / n; mz += q.z / n; }
    if (a.r < 7) Object.assign(o, { x: a.x - 1.6, z: a.z, y: a.y, r: cfg.dojo, h: cfg.dojoH, fixed: true });      // 武館的練武場只有 13 m 深，還有廊簷：卷幕小一圈、矮一截，藏在圍牆裡、簷下
    else Object.assign(o, { x: (P.x + mx) / 2, z: (P.z + mz) / 2, y: a.y != null ? a.y : e.y, r: min(want, a.r) }); }
  if (!DR.open(o)) return; if (d.kind === 'ch1') { const ar = { x: C.x, y: C.y, z: C.z, r: DR.r }; d.arena = ar; for (const q of d.rivals) q.arena = ar; }      // 對手也不出卷幕；離場太遠的判定跟著新的圓
}
// ---- 裡外 ----
const isRiv = e => !!riv && riv.indexOf(e) >= 0;
/** 這一位跟這場比試不相干（卷幕張著的時候，彼此打不到也鎖不到） */
DR.bars = e => { if (!DR.on || !e || e === P || isRiv(e)) return false; if (e.rival && riv) return true; if (riv && e.hp !== undefined && e.T) return true; const x = e.x, z = e.z; return x != null && !inside(x, z, 0); };
/** 飛著的東西碰到卷幕就停。st = 這一幀走的距離 */
DR.stops = (p, d) => { if (!DR.on || p.y > C.y + DR.h + .4) return false; const a = inside(p.x - p.dx * d, p.z - p.dz * d, -.1), b = inside(p.x, p.z, -.1); if (a === b) return false; touch(atan2(p.x - C.x, p.z - C.z), p.y - C.y, .22); return true; };
function touch(a, y, amp) { const i = (tch++ & 3) * 4, q = ((a - G.ang) / TAU % 1 + 1) % 1; G.tc[i] = q; G.tc[i + 1] = clamp(y, .3, DR.h - .4); G.tc[i + 2] = 0; G.tc[i + 3] = amp; }
function tuck(e, m) { const dx = e.x - C.x, dz = e.z - C.z, d = hypot(dx, dz), r = DR.r - m; if (d > r && !e.ringOut) { e.x = C.x + dx / d * r; e.z = C.z + dz / d * r; return true; } return false; }
function hold(q) {      // 主角：軟軟地推回來，衝刺、瞬身也一樣；撞上去的地方起一圈波
  if (!DR.on) return; const dx = q.x - C.x, dz = q.z - C.z, d = hypot(dx, dz), r = DR.r - cfg.wall; if (d > r) { const ux = dx / d, uz = dz / d, over = d - r, vn = (q.vx || 0) * ux + (q.vz || 0) * uz; q.x = C.x + ux * r; q.z = C.z + uz * r; if (vn > 0) { q.vx -= ux * vn; q.vz -= uz * vn; } if ((over > .012 || vn > 1) && tcT <= 0) { tcT = .28; touch(atan2(dx, dz), q.y - C.y + 1.1, clamp(.10 + over * .6 + vn * .012, .12, .38)); rustle(.22, .28); } }
  const top = C.y + max(DR.h - 1.9, 2.8); if ((q.fly || q.air) && q.y > top) { q.y = top; if (q.vy > 0) q.vy = 0; }
}
if (XX.solid && XX.solid.step) { const f = XX.solid.step; XX.solid.step = function (q, x, z) { f.call(this, q, x, z); if (DR.on && q === P) hold(q); }; }
{ const tp = XX.teleport; XX.teleport = function (x, z) { if (st !== 'off' && !inside(x, z, .2)) DR.close('now'); const r = tp.apply(this, arguments); px = P.x; pz = P.z; return r; }; }
for (let i = 0; i < XX.targets.length; i++) { const f = XX.targets[i], out = []; XX.targets[i] = Object.assign(function duelRingTargets() { const L = f.apply(this, arguments); if (!DR.on || !L || !L.length) return L; out.length = 0; for (let j = 0; j < L.length; j++) if (!DR.bars(L[j])) out.push(L[j]); return out; }, { label: f.label || f.name }); }
// 名字、驚嘆號、血條、飄字：隔著卷幕就看不見（從鏡頭連過去，穿過卷幕的地方低於上緣）
{ const f = XX.project; XX.project = function (x, y, z, out) {
  const o = f.call(this, x, y, z, out); if (!DR.on || !o.on || inside(x, z, -.05)) return o; const c = S.cam.pos, ax = c[0] - C.x, az = c[2] - C.z, dx = x - c[0], dz = z - c[2], A = dx * dx + dz * dz, B = ax * dx + az * dz, D = B * B - A * (ax * ax + az * az - DR.r * DR.r);
  if (A > .01 && D > 0) { const t = (-B + Math.sqrt(D)) / A; if (t > 0 && t < 1 && c[1] + (y - c[1]) * t < C.y + DR.h + .2) o.on = false; } return o; }; }
// 旁人與妖物：慢慢讓到卷幕外頭；收了以後，站著不動的人走回原位
const rec = new Map(), OUTM = .75; let rn = 0;
function push(e) {
  let q = rec.get(e); const dx0 = e.x - C.x, dz0 = e.z - C.z, d0 = hypot(dx0, dz0); if (!q) { if (d0 > DR.r + OUTM) return; rec.set(e, q = { x: e.x, z: e.z, sx: e.x, sz: e.z, k: K }); }
  if (abs(e.x - q.sx) > 1e-3 || abs(e.z - q.sz) > 1e-3) { const mx = e.x - q.sx, mz = e.z - q.sz; if (mx * mx + mz * mz > .25) { q.x = e.x; q.z = e.z; } else { q.x += mx; q.z += mz; } }      // 他自己走了幾步
  const dx = q.x - C.x, dz = q.z - C.z, d = hypot(dx, dz) || .01, R = DR.r + OUTM, r = d < R ? mix(d, R + .5 * d / R, K) : d; e.x = C.x + (d < .02 ? 1 : dx / d) * r; e.z = C.z + (d < .02 ? 0 : dz / d) * r; q.sx = e.x; q.sz = e.z; if (r !== d && e.y != null && abs(e.x - q.x) + abs(e.z - q.z) > .05 && !(e.T && e.T.hover)) { const y = gy(e.x, e.z, (q.y == null ? q.y = e.y : q.y) + 1.6); if (abs(y - q.y) < 3) e.y = y; }
}
function restore(all) { for (const [e, q] of rec) { if (abs(e.x - q.sx) < .3 && abs(e.z - q.sz) < .3 && !e.dead) { e.x = q.x; e.z = q.z; if (q.y != null) e.y = q.y; } } if (all) rec.clear(); }
DR.shove = a => { const dx = a.X - C.x, dz = a.Z - C.z, d = hypot(dx, dz), R = DR.r + OUTM; if (d >= R || abs((a.Y || 0) - C.y) > 6) return; const r = mix(d, R + .5 * d / R, K), k = r / (d || .01); a.X = C.x + dx * k; a.Z = C.z + dz * k; };      // 青州街上的人（99-qz-0c-crowd.js 每次算完位置後叫）
function people() {
  const F = XX.enemySys && XX.enemySys.figures, L = XX.enemies; if (F) for (let i = 0; i < F.length; i++) { const e = F[i]; if (!e || e.dead || isRiv(e) || team && e.mate || e.who === '沈家姑娘') continue; if (e.rival && e.yielded) continue; push(e); }
  if (L) for (let i = 0; i < L.length; i++) { const e = L[i]; if (e && !e.rival && !isRiv(e) && !(F && F.indexOf(e) >= 0)) push(e); }
  const B = XX.town && XX.town.npcs; if (B) for (let i = 0; i < B.length; i++) if (B[i] && B[i].x != null) push(B[i]);
  const Q = XX.route && XX.route.build; if (Q && Q.crowd && Q.fig) for (const k in Q.crowd) { const f = Q.fig.get(Q.crowd[k]); if (f && f.vis) push(f); }      // 問道坪候補、神道弟子這些固定的人
}

// ---- 聲音：絹紙展開的沙沙聲、木軸落地的一響（自己合成，跟著音效開關）----
let NB = null;
function rustle(dur, vol) {
  if (!S.sfx) return; try { AC = AC || new AudioContext(); const sr = AC.sampleRate, t0 = AC.currentTime; if (!NB || NB.sampleRate !== sr) { NB = AC.createBuffer(1, sr * 1.4 | 0, sr); const d = NB.getChannelData(0); let e = 0, k = 0; for (let i = 0; i < d.length; i++) { if (--k <= 0) { k = sr * (.004 + Math.random() * .03) | 0; e = .25 + Math.random() * .75; } d[i] = (Math.random() * 2 - 1) * (.35 + .65 * e * (Math.random() < .015 ? 1.6 : 1)); } }
    const s = AC.createBufferSource(), b = AC.createBiquadFilter(), h = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NB; b.type = 'bandpass'; b.Q.value = .7; b.frequency.setValueAtTime(1500, t0); b.frequency.linearRampToValueAtTime(3600, t0 + dur * .7); b.frequency.linearRampToValueAtTime(1900, t0 + dur); h.type = 'highpass'; h.frequency.value = 500; g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(.085 * vol, t0 + dur * .25); g.gain.linearRampToValueAtTime(.06 * vol, t0 + dur * .75); g.gain.exponentialRampToValueAtTime(.0004, t0 + dur); s.connect(b).connect(h).connect(g).connect(AC.destination); s.start(t0, Math.random() * .1); s.stop(t0 + dur + .02); } catch (e) { /* 沒有聲音裝置 */ }
}
function clack(at, vol) { if (!S.sfx || !AC) return; try { const t0 = AC.currentTime + at; for (const [f, v] of [[210, 1], [523, .35], [830, .16]]) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(f * 1.12, t0); o.frequency.exponentialRampToValueAtTime(f, t0 + .03); g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.09 * v * vol, t0 + .004); g.gain.exponentialRampToValueAtTime(.0003, t0 + .13); o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + .15); } } catch (e) { /* */ } }
// ---- 墨煙：軸散去時的幾縷 ----
const INK = [.10, .105, .125], GOLD = [.86, .72, .42];
function smoke(n, gold) { if (typeof spawnPart !== 'function') return; for (let i = 0; i < n; i++) { const k = Math.floor(Math.random() * G.N), a = G.ang + (gold ? Math.random() : k / G.N) * TAU + (Math.random() - .5) * .04, r = DR.r + (gold ? -.25 : (Math.random() - .5) * .3), y = C.y + Math.random() * DR.h * (gold ? .5 : 1) + (gold ? DR.h * .45 : 0); spawnPart(C.x + sin(a) * r, y, C.z + cos(a) * r, (Math.random() - .5) * .5, gold ? -.2 : .2 + Math.random() * .5, (Math.random() - .5) * .5, gold ? GOLD : INK, gold ? .035 + Math.random() * .03 : .10 + Math.random() * .16, gold ? .7 : 1, gold ? 1.6 : .7 + Math.random() * .6, gold ? 1 : 3); } }
function bloom() { rustle(.5, .6); for (let i = 0; i < 4; i++) touch(G.ang + i / 4 * TAU + .4, 2.4, .20); smoke(26, true); }

// ---- 每一幀 ----
function poll() {
  const R = RL(), d = R && R.duelNow ? R.duelNow() : null; if (d === cur) return; const old = cur; cur = d; if (old && !own && st !== 'off') { let w = !!old.rivals.length; for (const e of old.rivals) if (!e.yielded) w = false; DR.close(w ? 'win' : 'lose'); } if (d) try { openFor(d); } catch (e) { log('open', e); wipe(); }
}
DR.step = function (dt) {
  DR._paintStep(st === 'off' ? 1.5 : cfg.paintMs); if (st === 'off') return; t += dt; if (tcT > 0) tcT -= dt; G.fade = cfg.fade; for (let i = 0; i < 16; i += 4) if (G.tc[i + 3]) { G.tc[i + 2] += dt; if (G.tc[i + 2] > 2.6) G.tc[i + 3] = 0; }
  if (DR._tex.ready && G.ink < 1) G.ink = min(1, G.ink + dt * 1.8);
  if (st === 'open') { const a = clamp(t / cfg.tRise, 0, 1), q = clamp((t - cfg.tRise * .8) / (cfg.tOpen - cfg.tRise * .8), 0, 1); G.rise = max(.001, 1 - pow3(1 - a)); G.prog = q < .5 ? 2 * q * q : 1 - 2 * (1 - q) * (1 - q); K = sst(0, .7, t); if (t >= cfg.tOpen) { st = 'on'; G.prog = G.rise = 1; K = 1; } }
  else if (st === 'on') { K = 1; G.wind = 1 + .25 * sin((XX.time || 0) * .31); }
  else if (st === 'bloom') { G.wind = 1 + 2.2 * sin(PI * clamp(t / cfg.tBloom, 0, 1)); if (t >= cfg.tBloom) { st = 'close'; t = 0; base = G.prog; rustle(.9, .8); } }
  else if (st === 'close') { const q = clamp(t / cfg.tClose, 0, 1); G.prog = base * (1 - (q < .5 ? 2 * q * q : 1 - 2 * (1 - q) * (1 - q))); K = 1 - sst(.2, 1, q); G.dis = sst(.95, 1.5, t); if (t > .9 && wisp < 34) { smoke(3); wisp += 3; } if (t > 1.55) { wisp = 0; wipe(); return; } }
  DR._k = K;
};
const pow3 = x => x * x * x;
XX.reg('tick', function duelRingTick(dt) {
  poll(); if (st === 'off') { DR.step(dt); return; }
  const far = hypot(P.x - px, P.z - pz) > 30; px = P.x; pz = P.z; if (XX.state === 'title' || XX.state === 'boot' || XX.state === 'dead' || XX.player && XX.player.dead || XX.interior && XX.interior.active || far) { DR.close('now'); return; }
  DR.step(min(dt, .1));
}, 'duelRingTick');
XX.reg('lateTick', function duelRingLate() { if (st === 'off') return; if (DR.on) { hold(P); if (riv) for (let i = 0; i < riv.length; i++) { const e = riv[i]; if (e && !e.yielded && !e.ring && tuck(e, .75) && tcT <= 0) { tcT = .3; touch(atan2(e.x - C.x, e.z - C.z), 1.2, .14); } } const b = XX.home && XX.home.beast && XX.home.beast.out; if (b && b.o) tuck(b, 1.1); } people(); }, 'duelRingLate');
for (const ev of ['playerDead', 'respawn']) XX.on(ev, () => DR.close('now'));
XX.on('state', s => { if (s === 'title' || s === 'dead') DR.close('now'); });
DR.state = () => ({ st, t: +t.toFixed(2), why, on: DR.on, r: +DR.r.toFixed(2), x: +C.x.toFixed(2), y: +C.y.toFixed(2), z: +C.z.toFixed(2), mood: DR.mood, prog: +G.prog.toFixed(3), rise: +G.rise.toFixed(3), ink: +G.ink.toFixed(2), team, moved: rec.size, draws: G.draws, tris: G.tris, paintMs: Math.round(DR._tex.ms), paintWorst: DR.stats.worst });
