// 99-hd-2-mole.js — 田鼠鬧秋：東畈靈米田的限時打地老鼠（骨架 99-hd-0-core.js，身體 99-hd-1-rats.js；說明 docs/modules/hd.md）
//   靈米四天裡熟三天，入秋天天熟；熟的日子田裡一片黃，看田的老農在田心路邊求人幫忙
//   老鼠放在 XX.enemies 裡，普攻、鎖定照舊認得；又放在 ES.figures 裡，由身體系統來畫。不扣血、不給修為，只算分
(() => {
'use strict';
const XX = window.XX, HD = XX && XX.hd; if (!HD || !XX.fields || !XX.hdRats) return;
const F = XX.fields, P = S.player, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, TAU = Math.PI * 2, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const CX = 48.5, CZ = -309.2, R = 9, NH = 14, T = 70, FARM = { x: 40.6, z: -310.25 }, OLD = '何老爹', EARTH = [.30, .24, .17], MUD = [.42, .34, .25], DUST = [.55, .47, .36], GOLD = [1, .86, .42];
const KIND = {      // 分、幾下、出來多久的倍率、身高、粗細
  n: { type: 'hdrat', pt: 10, hp: 1, up: 1, r: .52, h: .95, name: '地老鼠' }, q: { type: 'hdrat_q', pt: 20, hp: 1, up: .62, r: .44, h: .75, name: '快腿鼠' },
  b: { type: 'hdrat_b', pt: 40, hp: 3, up: 1.55, r: .64, h: 1.2, name: '老鼠王' }, g: { type: 'hdrat_g', pt: 60, hp: 1, up: .60, r: .52, h: .95, name: '金毛鼠' }, h: { type: '', pt: -20, hp: 1, up: 1.15, r: .42, h: .6, name: '刺蝟' }
};
const ES = () => XX.enemySys, busy = () => parts.length > 1800, gy = (x, z) => { const g = F.ground(x, z); return g == null ? hAt(x, z) : g; };
const clods = (x, y, z, n, v, r) => { if (busy()) return; if (HD.low()) n >>= 1; for (let i = 0; i < n; i++) { const a = rnd() * TAU, s = v * (.4 + rnd() * .6), q = r * (.4 + .6 * rnd()); spawnPart(x + cos(a) * q, y + .1, z + sin(a) * q, cos(a) * s * .6, s * (.8 + rnd() * .7), sin(a) * s * .6, rnd() < .6 ? EARTH : MUD, .030 + rnd() * .055, 1, .7 + rnd() * .5, 4); } };
const puff = (x, y, z, n, col, r) => { if (busy()) return; for (let i = 0; i < n; i++) { const a = rnd() * TAU, q = r * rnd(); spawnPart(x + cos(a) * q, y + rnd() * .3, z + sin(a) * q, cos(a) * .5, .2 + rnd() * .3, sin(a) * .5, col, .10 + rnd() * .12, 1, .6 + rnd() * .5, 3); } };
const float = (x, y, z, s, c, k) => { try { XX.ui.floatText(x, y, z, s, c, k); } catch (e) { /* hud */ } };

// ---- 哪天熟 ----
const M = { force: null };
M.ripe = n => { if (M.force != null) return !!M.force; const d = n == null ? (XX.day ? XX.day.n | 0 : 1) : n; try { if (XX.farm && XX.farm.season(d).i === 2) return true; } catch (e) { /* farm */ } return ((d % 4) + 4) % 4 !== 3; };
const upper = () => !(XX.interior && XX.interior.active) && !(XX.qingming && XX.qingming.inPlain && XX.qingming.inPlain(P.x, P.z));
// 熟了就讓近處那幾塊靈米跟著秋稻的顏色；人走遠、日子過了就還原
let gold = false; const TI = () => { const L = F.crop && F.crop.tiles; return L ? L.find(s => s.id === 'town') : null; };
function ripen(on) { if (on === gold) return; const s = TI(); if (!s) return; gold = on; const D = s.D; if (on) { for (let i = 4; i < D.length; i += 8) if (D[i] === 1) { D[i] = 0; mark.push(i); } } else { for (const i of mark) D[i] = 1; mark.length = 0; } F.seasonTest = on ? 2 : null; F.crop.redo && F.crop.redo(); }
const mark = [];

// ---- 洞：每場重新挑，水田裡、路邊都有；離埂脊、離老農遠一點，彼此 2.6 公尺以上 ----
function pick() {
  const L = [], ok = (x, z) => { const k = F.kindAt(x, z); if (k !== 'paddy' && k !== 'path') return false; const g = F.ground(x, z); if (g == null) return false; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = F.ground(x + cos(a) * .62, z + sin(a) * .62); if (q == null || Math.abs(q - g) > .07) return false; } if (k === 'path' && Math.abs(z - CZ) < .75) return false; if (hyp(x - FARM.x, z - FARM.z) < 2.6) return false; try { if (XX.solid && XX.solid.blocked && XX.solid.blocked(x, z, g + .4, .5)) return false; } catch (e) { /* solid */ } return true; };
  for (const gap of [2.9, 2.6, 2.3]) for (let t = 0; t < 900 && L.length < NH; t++) { const a = rnd() * TAU, d = R * Math.sqrt(rnd()), x = CX + cos(a) * d, z = CZ + sin(a) * d * .82; if (L.every(h => hyp(h.x - x, h.z - z) >= gap) && ok(x, z)) L.push({ x, z, y: F.ground(x, z) + (F.kindAt(x, z) === 'paddy' ? .165 : -.02), busy: false, rest: 0, fig: null }); }
  return L;
}
let cut = [];
function clear(H) {      // 洞口的稻子讓開，旁邊一圈壓倒
  const s = TI(); if (!s) return; const D = s.D; for (let i = 0; i < D.length; i += 8) { const x = D[i], z = D[i + 2]; if (Math.abs(x - CX) > R + 2 || Math.abs(z - CZ) > R + 2) continue; let k = 1; for (const h of H) { const d = hyp(h.x - x, h.z - z); if (d < 1.35) k = Math.min(k, d < .85 ? 0 : .42); } if (k < 1) { cut.push([i + 7, D[i + 7]]); D[i + 7] *= k; } } F.crop.redo && F.crop.redo();
}
function grow() { const s = TI(); if (s) for (const [i, v] of cut) s.D[i] = v; cut = []; F.crop && F.crop.redo && F.crop.redo(); }

// ---- 夜裡：田邊插幾盞紙燈，燈下的地亮起來，老鼠身上勾一道暖邊 ----
const RIM = { rim: 0, sat: 1 }, POST = [[-8.6, -5.6], [0, -7.4], [8.6, -5.6], [-8.6, 5.8], [0, 7.4], [8.6, 5.8], [-3.4, -.1], [4.6, .1]], GL = { n: 0, k: 0, p: null, B: new Float32Array(8 * 4) };
const dark = () => (XX.atmo && XX.atmo.lamp) || 0;
function lamps(dt) {
  if (!G.lamp) { if (dark() < .3) { RIM.rim = 0; return; } G.lamp = []; GL.n = 0; for (const [u, w] of POST) { let x = CX + u, z = CZ + w; for (const h of G.H) { const d = hyp(h.x - x, h.z - z); if (d < 1.1) { x += (x - h.x) / (d || 1) * (1.1 - d); z += (z - h.z) / (d || 1) * (1.1 - d); } } const y = gy(x, z); G.lamp.push(put(ES().figure({ T: { model: 'hdlamp', hover: 0, far: 90 }, type: '', x, y: y - .1, z, yaw: rnd() * TAU, r: .2, h: 1.9, sc: 1, bornT: -99 }))); GL.B.set([x, y + 1.35, z, 5.4], GL.n++ * 4); } XX.mobKit.want('hdlamp'); GL.k = 0; }
  const k = clamp(dark() * 1.15, 0, 1); GL.k += (k - GL.k) * Math.min(1, dt * 1.5); RIM.rim = 3 * GL.k;
}
XX.reg('drawFxLate', function hdLampLight() {      // 從畫面的深度反推每一點的位置，離燈近的就照它原本的顏色提亮；只在夜裡這一場畫一次
  if (!G || !GL.n || !(GL.k > .02) || !SF.dt || !SF.ct) return; if (!GL.p) { GL.p = program('void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}', `uniform sampler2D uSceneC,uSceneD;uniform mat4 uInvVP;uniform vec4 uP[8];uniform float uK;uniform vec2 uScr;out vec4 o;void main(){ivec2 ip=ivec2(gl_FragCoord.xy);float d=texelFetch(uSceneD,ip,0).r;if(d>=1.)discard;vec4 w=uInvVP*vec4(gl_FragCoord.xy/uScr*2.-1.,d*2.-1.,1.);vec3 q=w.xyz/w.w;float s=0.;for(int i=0;i<8;i++){vec3 v=q-uP[i].xyz;v.y*=.8;float r=clamp(1.-dot(v,v)/(uP[i].w*uP[i].w),0.,1.);s+=r*r*r;}if(s<.003)discard;s=s/(1.+.35*s)*uK;vec3 c=min(texelFetch(uSceneC,ip,0).rgb,vec3(.7));o=vec4(c*vec3(1.,.74,.42)*s*3.1+vec3(.045,.030,.014)*s,0.);}`, 'hdLamp'); GL.v = gl.createVertexArray(); }
  const p = GL.p; gl.useProgram(p); gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, SF.ct); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, SF.dt); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(p.u('uSceneC'), 8); gl.uniform1i(p.u('uSceneD'), 9); gl.uniformMatrix4fv(p.u('uInvVP'), false, invVP); gl.uniform4fv(p.u('uP[0]'), GL.B); gl.uniform2f(p.u('uScr'), SF.w, SF.h); gl.uniform1f(p.u('uK'), GL.k * (.94 + .06 * sin(XX.time * 7) * sin(XX.time * 3.1)));
  gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(GL.v); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.disable(gl.BLEND); if (typeof stats === 'object' && stats) stats.draws++;
}, 'hdLampLight');

// ---- 一場 ----
let G = null;
const put = (fig, foe) => { const s = ES(); if (s.figures.indexOf(fig) < 0) s.figures.push(fig); if (foe) XX.enemies.push(fig); return fig; };
const drop = f => { if (!f) return; f.dead = f.hide = true; f.alive = false; let i = ES().figures.indexOf(f); if (i >= 0) ES().figures.splice(i, 1); i = XX.enemies.indexOf(f); if (i >= 0) XX.enemies.splice(i, 1); if (XX.lockTarget === f) XX.lockTarget = null; };
const unfoe = f => { const i = XX.enemies.indexOf(f); if (i >= 0) XX.enemies.splice(i, 1); f.alive = false; f.noLock = true; try { if (typeof TGT !== 'undefined' && TGT === f) TGT = null; } catch (e) { /* target */ } };
function begin() {
  XX.hdRats.want(); const H = pick(); clear(H); G = { H, L: [], sc: 0, cb: 0, cbT: 0, best: 0, hit: {}, out: 0, bad: 0, wait: .2, gold: [T * (.22 + rnd() * .16), T * (.60 + rnd() * .2)], sw: [], tap: 0, pb: [], n: 0, mis: 0 };
  for (const h of H) { h.fig = put(ES().figure({ T: { model: 'hdhole', hover: 0 }, type: '', x: h.x, y: h.y - .5, z: h.z, yaw: rnd() * TAU, r: .5, h: .3, sc: 1, bornT: -99 })); h.rise = -rnd() * .8; }
}
const top = (h, k) => h.y + (k === 'b' ? -.18 : -.10);      // 腰還在洞裡，前掌搭著洞沿
function spawn(k, h, p) {
  const K = KIND[k], e = ES().figure({ T: { model: k === 'h' ? 'hdhog' : 'hdrat', hover: 0 }, type: K.type, x: h.x, y: top(h, k) - 1, z: h.z, yaw: Math.atan2(P.x - h.x, P.z - h.z) + (rnd() - .5) * 1.2, r: K.r, h: K.h, sc: 1, bornT: -99, kind: 'hdrat', name: K.name, lvl: 1, level: 1, hp: 1e9, hpMax: 0, atk: 0, def: 0, res: {}, statuses: [], alive: true, dead: false, passive: true, mundane: true, statusImmune: true, noKb: true, noKill: true, noMap: true, noCredit: true, solo: true, noLock: k === 'h', hk: 0, nib: 0, pan: 0, tun: 0, spin: 0, diz: 0, cmf: RIM });
  const r = { e, k, K, h, st: 'pre', t: 0, hp: K.hp, up: lerp(2.7, 1.35, p) * K.up * (.9 + .2 * rnd()), pop: 0, last: -9, look: 0, side: 0, nibT: .5 + rnd(), vx: 0, vz: 0, vy: 0 }; h.busy = true; e.hd = r;
  e.takeHit = function (d, o) { r.o = null; if (o && !Object.isFrozen(o)) { r.o = o; o.silent = true; } return 1; };
  e.onHit = function (d, i) { if (r.o) { r.o.silent = false; r.o = null; } e.hp = 1e9; if (!G || i.dot) return; if (i.skill && i.skill.id === 'basic') { if (r.st === 'up' && r.pop > .3) G.sw.push(r); } else if (r.st === 'up') { r.st = 'down'; r.t = 0; float(e.x, e.y + 1.1, e.z, '嚇跑了', '#cfc6b4', .9); } };
  put(e, true); G.L.push(r); G.n++; clods(h.x, h.y + .12, h.z, 5, 1.7, .2); return r;
}
const front = h => { const dx = h.x - P.x, dz = h.z - P.z, d = hyp(dx, dz) || 1, y = S.cam.yaw; return (dx * sin(y) + dz * cos(y)) / d; };
function next(p, t) {
  const F1 = G.H.filter(h => !h.busy && h.rest <= 0 && h.rise >= 1), near = F1.filter(h => { const d = hyp(h.x - P.x, h.z - P.z); return d > .9 && d < 8.5; }), L = near.length ? near : F1; if (!L.length) return;
  let best = null, bv = -9; for (let i = 0; i < 4; i++) { const h = L[rnd() * L.length | 0], v = front(h) * .9 + rnd() - hyp(h.x - P.x, h.z - P.z) * .06; if (v > bv) { bv = v; best = h; } }
  let k = 'n'; if (G.gold.length && t >= G.gold[0]) { k = 'g'; G.gold.shift(); } else { const q = rnd(); if (q < .13 && p > .06 && !G.L.some(r => r.k === 'b' && r.st !== 'gone')) k = 'b'; else if (q < .34 && p > .12) k = 'q'; else if (q < .48 && p > .15 && G.L.filter(r => r.k === 'h').length < 2) k = 'h'; }
  spawn(k, best, p); if (k === 'g') { HD.snd('gold', .6); }
}
const cbk = () => 1 + Math.min(G.cb - 1, 10) * .05;
function whack(r, dx, dz) {
  const now = XX.time, e = r.e; if (r.st !== 'up' || now - r.last < .16) return; r.last = now; const y = e.y + e.h * .8;
  if (r.k === 'h') { G.sc = Math.max(0, G.sc - 20); G.cb = 0; G.bad++; r.st = 'down'; r.t = -.55; e.pan = 1; HD.snd('bad'); float(e.x, y + .4, e.z, '刺蝟！　−20', '#ff8d78', 1.25); if (G.bad === 1) tell('那是刺蝟！替我吃蟲的，打不得。'); XX.emit('hdHit', 'h', G.sc); return; }
  G.cb++; G.cbT = 3.4; G.best = Math.max(G.best, G.cb); r.hp--; clods(e.x, e.y + .3, e.z, 6, 2.4, .15); if (!busy()) for (let i = 0; i < 5; i++) spawnPart(e.x, y, e.z, (rnd() - .5) * 2, 1 + rnd() * 1.6, (rnd() - .5) * 2, r.k === 'g' ? GOLD : [.62, .52, .40], .03 + rnd() * .03, 1.6, .5 + rnd() * .3, 3);
  if (r.hp > 0) { const s = Math.round(5 * cbk()); G.sc += s; r.t = Math.max(0, r.t - .55); r.jolt = 1; e.pan = 1; HD.snd('good', .7); float(e.x, y + .35, e.z, '+' + s, '#ffe3a0', 1); XX.emit('hdHit', r.k, G.sc); return; }
  const s = Math.round(r.K.pt * cbk()); G.sc += s; G.hit[r.k] = (G.hit[r.k] || 0) + 1; G.out++; HD.snd(r.k === 'g' ? 'gold' : 'good', 1); HD.snd('squeak'); float(e.x, y + .45, e.z, '+' + s, r.k === 'g' ? '#ffd23e' : r.k === 'b' ? '#ffb36b' : '#fff0b8', r.k === 'n' ? 1.15 : 1.5); XX.emit('hdHit', r.k, G.sc);
  if (r.k === 'b') { e.lost = true; if (!busy()) for (let i = 0; i < 22; i++) spawnPart(e.x, y - .1, e.z, (rnd() - .5) * 3.4, 1.6 + rnd() * 2.6, (rnd() - .5) * 3.4, rnd() < .6 ? GOLD : [.80, .66, .34], .022 + rnd() * .035, 2.4, .9 + rnd() * .5, 4); }
  if (G.cb === 10 || G.cb === 20 || G.cb === 30) { HD.big('連中 ' + G.cb, '', .7); tell(['好俐落的手！', '這群賊骨頭，今天遇上對頭了。', '老漢看得眼都花了。'][G.cb / 10 - 1]); }
  const l = hyp(dx, dz) || 1; let a = Math.atan2(dx / l, dz / l) + (rnd() - .5) * .7; const v = 3.1 + rnd() * .9; r.vx = sin(a) * v; r.vz = cos(a) * v; r.vy = 4.1 + rnd() * .8; r.st = 'fly'; r.t = 0; r.h.busy = false; r.h.rest = .9; e.pan = 1; unfoe(e);
}
function swings() {      // 一劍掃到好幾隻都算；刺蝟只有專程打牠才算
  if (!G.sw.length) return; const L = G.sw; const rats = L.filter(r => r.k !== 'h'); for (const r of rats) whack(r, r.e.x - P.x, r.e.z - P.z);
  if (!rats.length) for (const r of L) { const dx = r.e.x - P.x, dz = r.e.z - P.z, d = hyp(dx, dz) || 1; if ((dx * sin(P.yaw) + dz * cos(P.yaw)) / d > .80) { whack(r, dx, dz); break; } } L.length = 0;
}
function rat(r, dt) {
  const e = r.e, h = r.h, big = r.k === 'b'; r.t += dt; const depth = (r.k === 'h' ? .55 : .92) * (big ? 1.3 : 1);
  if (r.st === 'pre') { if (r.t > .16 && rnd() < dt * 14) clods(h.x, h.y + .12, h.z, 2, 1.5, .18); if (r.t > .42) { r.st = 'up'; r.t = 0; clods(h.x, h.y + .15, h.z, big ? 16 : 9, 2.6, .2); puff(h.x, h.y + .2, h.z, 3, DUST, .3); HD.snd('pop', clamp(1.4 - hyp(h.x - P.x, h.z - P.z) / 9, .2, 1)); } }
  else if (r.st === 'up') {
    r.pop = clamp(r.pop + dt / (r.k === 'q' || r.k === 'g' ? .16 : r.k === 'h' ? .42 : .24), 0, 1); e.hk = r.k === 'h' ? 0 : 1; r.jolt = Math.max(0, (r.jolt || 0) - dt * 4); if (r.t > .35 && !r.jolt) e.pan = 0;
    if ((r.look -= dt) < 0) { r.look = .35 + rnd() * .7; e.tun = (rnd() - .5) * 1.5; } if ((r.nibT -= dt) < 0) { r.nibT = .7 + rnd() * .9; e.nib = e.nib ? 0 : 1; } if (e.nib) e.tun *= .9;
    const w = Math.atan2(P.x - e.x, P.z - e.z); let d = w - e.yaw; d = Math.atan2(sin(d), cos(d)); if (Math.abs(d) > .9) e.yaw += d * Math.min(1, dt * 3); if (r.t > r.up) { r.st = 'down'; r.t = 0; }
  } else if (r.st === 'down') { if (r.t > 0) { if (e.alive) unfoe(e); r.pop -= dt / (r.k === 'h' ? .34 : .17); e.hk = r.k === 'h' ? 0 : .6; if (r.pop <= 0) { clods(h.x, h.y + .1, h.z, 4, 1.2, .15); if (r.k !== 'h') G.mis++; h.busy = false; h.rest = .7; return end(r); } } }
  else if (r.st === 'fly') {      // 打飛：翻著跟頭落地
    r.vy -= 12.5 * dt; e.x += r.vx * dt; e.z += r.vz * dt; e.y += r.vy * dt; e.spin += dt * 13; e.hk = .3; const g = gy(e.x, e.z); if (r.vy < 0 && e.y <= g + .02) { e.y = g; r.st = 'diz'; r.t = 0; e.spin = 0; e.diz = 1; e.pan = 0; e.hk = .55; e.nib = 0; const k = F.kindAt(e.x, e.z); if (k === 'paddy') { if (!busy()) for (let i = 0; i < 9; i++) spawnPart(e.x, g + .16, e.z, (rnd() - .5) * 2.2, 1.4 + rnd() * 1.5, (rnd() - .5) * 2.2, [.78, .84, .84], .025 + rnd() * .03, 1, .6, 2); } else puff(e.x, g, e.z, 5, DUST, .3); } return; }
  else if (r.st === 'diz') { if (r.t > (big ? 1.2 : .85)) { r.st = 'run'; r.t = 0; let a = Math.atan2(e.x - P.x, e.z - P.z) + (rnd() - .5) * 1.2; r.a = a; } }
  else if (r.st === 'run') {      // 暈頭轉向地跑開，鑽進土裡
    e.hk = 0; e.diz = Math.max(.3, e.diz - dt * .7); const a = r.a + .7 * sin(r.t * 5), v = 3.6 * sst(0, .3, r.t); e.yaw += Math.atan2(sin(a - e.yaw), cos(a - e.yaw)) * Math.min(1, dt * 9); e.x += sin(e.yaw) * v * dt; e.z += cos(e.yaw) * v * dt; e.y += (gy(e.x, e.z) - e.y) * Math.min(1, dt * 14); e.mv = .9; e.ph += v * dt * 2.4;
    if (r.t > 1.15) { r.st = 'dig'; r.t = 0; clods(e.x, e.y, e.z, 9, 2.2, .2); puff(e.x, e.y, e.z, 4, DUST, .3); } return; }
  else if (r.st === 'dig') { e.mv = 0; e.y -= dt * 2.6; e.burrow = clamp(r.t * 3, 0, 1); if (rnd() < dt * 20) clods(e.x, e.y + .4, e.z, 1, 1.6, .2); if (r.t > .36) return end(r); return; }
  if (r.st === 'pre' || r.st === 'up' || r.st === 'down') { const q = r.pop > 0 ? 1 - Math.pow(1 - r.pop, 2) : 0; if (r.k === 'h') { const u = sst(.35, 1, q); e.x = h.x + sin(e.yaw) * .40 * u; e.z = h.z + cos(e.yaw) * .40 * u; e.y = h.y + .13 - .62 * (1 - sst(0, .7, q)); e.burrow = 1 - q; return; }      // 刺蝟四腳著地爬到洞沿上
    e.y = top(h, r.k) - depth * (1 - q) + (r.k === 'q' ? .02 * sin(XX.time * 30) : 0) - .12 * (r.jolt || 0); e.burrow = 1 - q; }
}
function end(r) { drop(r.e); r.st = 'gone'; }
function pebbles(dt) { for (let i = G.pb.length - 1; i >= 0; i--) { const b = G.pb[i]; if ((b.t -= dt) <= 0) { G.pb.splice(i, 1); if (b.r.st === 'up') { sfx('hit', .5); whack(b.r, b.r.e.x - P.x, b.r.e.z - P.z); } } } }
function shake(dt) {      // 頂上來、收回去
  for (const h of G.H) { h.rest -= dt; if (h.rise < 1) { const a = h.rise; h.rise = Math.min(1, h.rise + dt * 1.7); if (a < 0 && h.rise >= 0) { clods(h.x, h.y + .1, h.z, 12, 2.4, .3); HD.snd('pop', .4); } h.fig.y = h.y - .5 * (1 - sst(0, 1, h.rise)); } }
}
let HB = null;
function hud() { const B = HD.H; HD.put(B.sc, 'sc', String(G.sc)); HD.put(B.sub, 'sb', '分'); const on = G.cb > 1 && G.cbT > 0; if (HB !== on) { HB = on; B.cb.classList.toggle('on', on); } if (on && HD.put(B.cbn, 'cb', String(G.cb))) HD.kick(B.cb); }
function tick(dt, c) {
  const p = clamp(c.t / T, 0, 1); shake(dt); lamps(dt); swings(); pebbles(dt); G.tap -= dt; if (G.cbT > 0 && (G.cbT -= dt) <= 0) G.cb = 0;
  for (let i = G.L.length - 1; i >= 0; i--) { rat(G.L[i], dt); if (G.L[i].st === 'gone') G.L.splice(i, 1); }
  if (c.ph === 'play') { let up = 0; for (const r of G.L) if (r.st === 'pre' || r.st === 'up') up++; const cap = p < .08 ? 1 : 2 + Math.floor(p * 3.4); if ((G.wait -= dt) <= 0 && up < cap) { G.wait = lerp(1.0, .40, p) * (.7 + .6 * rnd()); next(p, c.t); } }
  hud();
}
function clean() { if (!G) return; const g = G; G = null; HB = null; for (const r of g.L) drop(r.e); for (const h of g.H) drop(h.fig); for (const f of g.lamp || []) drop(f); GL.n = 0; grow(); }
const over = () => { for (const r of G.L) if (r.st === 'up' || r.st === 'pre') { r.st = 'down'; r.t = 0; } tell('時辰到！歇手，歇手。'); };
const RANK = [[900, '甲'], [550, '乙'], [250, '丙'], [-1, '丁']], PAY = { 甲: [45, 4], 乙: [32, 3], 丙: [20, 2], 丁: [10, 1] };
function finish() {
  const g = G, k = RANK.find(q => g.sc >= q[0])[1], rec = HD.rec('mole'), top0 = rec[0]; rec[0] = Math.max(rec[0], g.sc); rec[1]++; const left = HD.left('mole'), ex = (g.hit.g || 0); const gift = HD.reward('mole', [['coins', PAY[k][0] + ex * 5], ['crop_rice', PAY[k][1] + ex]]);
  const line = { 甲: '老漢看田三十年，頭一回見田鼠這樣怕人。這些米你一定要收下。', 乙: '好身手！今晚牠們該睡不安穩了。', 丙: '趕跑一隻，便多一碗飯。多謝你了。', 丁: '這東西滑溜得很，不怪你。喝口水，再試一回？' }[k];
  return { name: '田鼠鬧秋', big: g.sc, unit: '分', grade: k, gift, rows: [['趕跑田鼠', g.out + ' 隻'], ['老鼠王・金毛鼠', (g.hit.b || 0) + '・' + (g.hit.g || 0)], ['最長連中', String(g.best)], g.bad ? ['誤打刺蝟', g.bad + ' 回'] : null, g.sc > top0 && top0 ? ['刷新自己的最高分', '原 ' + top0] : ['自己的最高分', String(rec[0])]].filter(Boolean), talk: () => dlg(line + (left > 0 && gift ? '\n（' + gift + '）' : ''), again()) };
}
M.def = { id: 'mole', name: '田鼠鬧秋', T, tip: '普攻或輕點田鼠　刺蝟別打', area: p => hyp(p.x - CX, p.z - CZ) - 17, ready: () => XX.hdRats.ready() && G.H.length > 0, begin, tick, clean, finish, over };

// ---- 輕點：丟一顆小土塊過去 ----
let dn = null; const PJ = {};
window.addEventListener('pointerdown', e => { const q = e.target; dn = G && q && (q === canvas || q.closest && q.closest('#vjZone')) ? { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId } : null; }, { passive: true, capture: true });      // 搖桿那一塊也收：手指輕點不算推搖桿
const upEv = e => { const d = dn; if (!d || !G || !HD.cur || HD.cur.ph !== 'play' || e.pointerId !== d.id) return; dn = null; if (XX.state !== 'play' || document.pointerLockElement || performance.now() - d.t > 380 || hyp(e.clientX - d.x, e.clientY - d.y) > 14) return; const b = XX.canvasRect(); M.tap(e.clientX - b.left, e.clientY - b.top, e.pointerType === 'mouse'); };
window.addEventListener('pointerup', upEv, { passive: true, capture: true });
M.tap = (x, y, mouse) => {
  if (!G || G.tap > 0) return false; let best = null, bd = 1e9; for (const r of G.L) { if (r.st !== 'up' || r.pop < .3) continue; const e = r.e; XX.project(e.x, e.y + e.h * .5, e.z, PJ); if (!PJ.on) continue; const x0 = PJ.x, y0 = PJ.y; XX.project(e.x, e.y + e.h, e.z, PJ); const d = hyp(x0 - x, y0 - y), rr = Math.max(44, Math.abs(PJ.y - y0) * 1.7); if (d < rr && d < bd) { bd = d; best = r; } } if (!best) return false;
  const e = best.e, dx = e.x - P.x, dz = e.z - P.z, l = hyp(dx, dz); if (l > 9.5) { HD.snd('tick'); return false; } if (mouse && l < 3) return false;      // 近處滑鼠一按就是揮劍，不重複算
  G.tap = .42; const t = .12 + l * .022; G.pb.push({ r: best, t }); P.yaw = Math.atan2(dx, dz); for (let i = 0; i < 3; i++) spawnPart(P.x + sin(P.yaw) * .4, P.y + 1.35, P.z + cos(P.yaw) * .4, dx / t * (1 - i * .03), (e.y + e.h * .6 - P.y - 1.35) / t + (i ? .3 : 0), dz / t * (1 - i * .03), EARTH, i ? .03 : .07, 1, t + .03, 3); return true;
};

// ---- 老農、記號、對話 ----
// 野草不長在老農腳邊（會搶互動鍵）
if (F.free) { const f0 = F.free; F.free = (id, kind, o) => f0(id, kind, kind === 'herb' ? Object.assign({}, o, { avoid: (o && o.avoid || []).concat(FARM) }) : o); }
const N = { fig: null, it: null, t: 0 }, who = { x: FARM.x, y: 0, z: FARM.z }, TAG = [{ p: who, nm: OLD }];
const tell = t => { try { if (XX.greetBubble) XX.greetBubble.say({ name: OLD, text: t, at: q => { q.x = who.x; q.y = who.y; q.z = who.z; }, h: 1.75, love: false }); } catch (e) { /* bubble */ } };
const dlg = (text, choices) => ({ id: 'hdmole', seal: '何', name: OLD, title: '看田的老農', text, choices });
const bye = { label: '告辭', leave: true, act: () => null }, go = () => { const w = HD.no(); if (w) return dlg(w, [bye]); HD.start(M.def); return null; };
const again = () => [{ label: '再來一場', pri: true, act: go }, bye];
const how = () => dlg('田鼠從土裡探頭，你就給牠一下，揮劍也好，手邊的土塊點過去也好。灰的那種快腿鼠一晃就沒；背著稻束的老鼠王皮厚，得打三下；金毛的難得一見，見了別放過。只有刺蝟打不得，牠替我吃蟲。接連打中，分數越疊越高。', [{ label: '這就開始', pri: true, act: go }, bye]);
function home() {
  const n = HD.left('mole'), r = HD.rec('mole'), kid = !(XX.romance && XX.romance.heroOk && XX.romance.heroOk());
  if (!M.ripe()) return dlg('{少俠}來得不巧。這一茬剛收完，田鼠也搬家去了。過一兩日新穗轉黃，牠們準又回來。', [bye]);
  return dlg((r[1] ? '{少俠}又來啦！你聽，土底下窸窸窣窣的，全是牙。' : '{少俠}且留步！靈米熟了，地裡的田鼠也肥了。一到這時辰就鑽出來啃穗，老漢腿腳慢，' + (kid ? '你人小手快，' : '你手腳俐落，') + '幫我趕上一陣可好？不必傷牠性命，敲暈了自會跑。') + (r[0] ? '\n（最高 ' + r[0] + ' 分）' : '') + (n ? '\n（今日還有 ' + n + ' 份謝禮）' : '\n今日的米已送完了，你若還有興致，陪牠們玩玩也好。'), [{ label: '田鼠鬧秋・開始', pri: true, act: go }, { label: '怎麼打？', act: how }, bye]);
}
M.home = home; M.spot = HD.spot({ id: 'mole', x: FARM.x, y: 0, z: FARM.z, h: 2.45, name: '田鼠鬧秋', on: () => HD.open() && upper() && M.ripe() && HD.left('mole') > 0 });
XX.reg('tick', function hdMole(dt) {
  if ((N.t -= dt) > 0) return; N.t = .4; const d = hyp(P.x - CX, P.z - CZ), up = XX.state !== 'title' && upper(), on = up && HD.open(); ripen(up && d < 170 && M.ripe());
  const mk = XX.route && XX.route.life && XX.route.life._int; if (!mk) return; if (!who.y || d < 110) { who.y = gy(FARM.x, FARM.z); M.spot.y = who.y; }
  if (on && d < 110 && !N.fig) N.fig = mk.mkFig({ look: 'man,old,brown,strawhat,staff', x: FARM.x, y: who.y, z: FARM.z, yaw: 1.2, who: OLD, name: OLD }); else if ((!on || d > 120) && N.fig) { mk.rmFig(N.fig); N.fig = null; }
  if (!N.it && XX.playerFx && XX.playerFx.addInteractable) XX.playerFx.addInteractable(N.it = { id: 'hdmole', x: FARM.x, y: who.y, z: FARM.z, r: 2.8, prio: 1.4, off: true, label: '交談・' + OLD, onInteract: () => HD.talk(home()) });
  if (N.it) { N.it.y = who.y; N.it.off = !N.fig || !!HD.cur || HD.carding; } if (N.fig && hyp(P.x - FARM.x, P.z - FARM.z) < 9) N.fig.yaw = Math.atan2(P.x - FARM.x, P.z - FARM.z); if (on && d < 40 && M.ripe()) XX.hdRats.want();
}, 'hdMole');
XX.onReady(() => { if (XX.saga && XX.saga.tagSrc) XX.saga.tagSrc.push(() => N.fig ? TAG : []); }, 'hd:tag');
M._ = { get G() { return G; }, KIND, whack, spawn, FARM, CX, CZ, N, ripen, get gold() { return gold; }, tiles: TI }; HD.mole = M;
})();
