// 99-rz-mz-b2-gait.js — 魔宗的獸怎麼動：血獒的低頭步、撲、咬住甩、仰頭長嗥、挨打、倒地；貙的伏身、掃尾；彘的拱與衝；鏈子永遠往下垂、拖在地上。
//   · 一律由 A.pull（蓄）與 A.hit（出）推動，預警時間歸 b3-foes.js 的招式表。
//   · e.mime = { ak, pull, hit, wp }：籠裡的獸不是敵手，用它借同一套動作。
const XX = window.XX, KIT = XX && XX.mobKit, F = XX && XX.mz && XX.mz.folk, B0 = F && F.beasts; if (!KIT || !B0 || !B0.bodies) return;
const AN = KIT.anim, { sst, clamp } = KIT.math, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, fr = x => x - Math.floor(x), lerp = (a, b, t) => a + (b - a) * t;
const idle = (r, A, k, per) => { const t = A.t / per + k * .37, c = Math.floor(t), f = t - c, h = fr(sin(c * 91.7 + k * 17.3) * 437.5); return h > .45 ? 0 : sst(0, .16, f) * sst(1, .84, f) * (1 - (r.st.run || 0)) * (1 - max(A.pull, A.hit)) * (1 - A.die); };
const borrow = (A, e) => { const m = e.mime; if (!m) return; A.ak = m.ak || ''; A.pull = m.pull || 0; A.hit = m.hit || 0; A.wp = m.wp != null ? m.wp : A.pull; };
// 鏈：等身體定了再放。每節朝下，跑起來往後飄、轉身往外甩；碰到地就一節節躺平拖著
function hang(r, A, e, st) {
  const L = r.lk; if (!L || !L.length || !F.ik) return; r.solve(); const s = r.st, R = r.R, P = r.P, o = r.par[L[0]] * 9, yw = Math.atan2(R[o + 2], R[o + 8]), n = L.length;
  const by = P[r.B.body * 3 + 1], sw = r.spring(clamp(s.vz * .13, -.4, 1.05) + (by - (s.lb == null ? by : s.lb)) * 9, 1.5, .20), sx = r.spring(clamp(-s.vx * .10 + s.turn * .22, -.8, .8) + r.e[r.B.neck * 3 + 1] * .3, 1.3, .20); s.lb = by; let lay = 0;
  for (let i = 0; i < n; i++) { const q = (i + 1) / n, p = r.par[L[i]] * 3, y = i ? P[p + 1] - cos(lay) * st : P[p + 1] - .03, g = r.floor(P[p], P[p + 2]) + .014, room = y - g; let a = sw * (.5 + .8 * q) + sin(A.t * 1.7 - i * .8) * .035 + sin(s.ph * TAU * 2 - i * .9) * .07 * (s.run || 0), b = sx * (.4 + q) + sin(A.t * 1.3 - i * .7) * .03; if (room < st * cos(a) * 1.02) { const m = Math.acos(clamp(room / st, .02, 1)); a = max(a, m); if (m > 1.0) b = b * .6 + .22 * sin(i * 2.1 + (e.seed || 0) * 9); } lay = a; F.ik.plumb(r, L[i], a, b, yw + (a > 1 ? .25 * sin(i * 1.7 + (e.seed || 0) * 6) : 0)); const j = L[i] * 3, f = r.floor(P[j], P[j + 2]) + .012; if (P[j + 1] < f) P[j + 1] = f; }
}

// ===============================================================================================================
// 血獒
// ===============================================================================================================
const G = { walk: 1.45, trot: 3.5, h: .715, rr: .165, crouch: .20, jaw: .64, lift: .105, stride: 1.02, sway: 1.35, bounce: .95, flex: 1.05, tail: .8, tailUp: .06, lunge: 1.05 };
function houndPose(r, A, e) {
  borrow(A, e); const B = r.B, s = r.st, lord = e.type === 'mz_houndlord' || e.lord, k = A.ak, pl = A.pull, ht = A.hit, t = A.t, act = max(pl, ht), dead = A.die > 0, howl = k === 'cast' || k === 'summon' || k === 'rain', rip = k === 'sweep', bark = k === 'roar' || k === 'breath', slam = k === 'slam', sn = idle(r, A, 1, 9), sc = idle(r, A, 3, 11), sh = idle(r, A, 5, 17), ag = r.spring(e.aggro || e.mime && e.mime.mad ? 1 : 0, 1.4, 1) * (1 - A.die), sd = (e.seed || 0) < .5 ? 1 : -1;
  // 平時頭低過肩；聞地、抬頭張望、甩一身毛
  r.rot(B.neck, .20 + sn * .62 - sc * .30 + ag * .10, 0, 0); r.rot(B.neck1, .04 + sn * .26 - sc * .10, 0, 0); r.rot(B.head, -.20 + sn * .10 + sc * .18 - ag * .06 + sin(t * 8.5) * .022 * sn, 0, 0); r.rot(B.chest, ag * .035, 0, 0); r.crouch += ag * .022 * (1 - (s.run || 0)) + sn * .02;
  if (sh > 0) { const w = sin(t * 31) * sh; r.rot(B.neck, 0, 0, w * .22); r.rot(B.head, 0, 0, w * .35); r.rot(B.chest, 0, 0, w * -.10); r.rot(B.hips, 0, 0, w * .12); }
  const ak0 = A.ak; if (rip || bark || slam) A.ak = 'bite'; if (howl) A.ak = 'none', A.pull = A.hit = 0; AN.hunter(r, A, e, G); A.ak = ak0; A.pull = pl; A.hit = ht;
  if (rip) {      // 咬住，左右甩：前腿撐開，肩、頸、頭依次跟上
    const w = sin((e.stT || 0) * 33) * sst(.15, .5, ht) * (e.state === 'windup' ? 0 : 1); r.rot(B.chest, 0, pl * sd * -.16 + w * .10, w * .08); r.rot(B.neck, ht * .16, pl * sd * .26 + w * .30, w * .16); r.rot(B.neck1, 0, w * .26, w * .12); r.rot(B.head, ht * .10, pl * sd * .20 + w * .30, w * -.38 + pl * sd * .2); r.crouch += .055 * max(pl * .6, ht); if (e.state !== 'windup') r.jawA = lerp(r.jawA, .16 + .05 * abs(w), sst(.3, .8, ht)); }
  else if (bark) { const w = ht * (.5 + .5 * sin((e.stT || 0) * 17)); r.rot(B.neck, -pl * .18 - ht * .16 + w * .20, 0, 0); r.rot(B.head, -w * .28, 0, 0); r.jawA = max(r.jawA, .15 * pl + .75 * w); r.mov(B.body, 0, 0, w * .05); }
  else if (slam) { r.rot(B.body, -pl * .42 + ht * .12, 0, 0); r.rot(B.neck, pl * .30, 0, 0); r.crouch -= pl * .02; }
  else if (howl) {      // 蹲後腿、抬胸、頭朝天；嘴攏成圓口，喉嚨跟著氣抖
    const u = sst(0, .75, pl), q = max(u * .8, ht), v = ht > .05 || e.state === 'strike' ? ht : 0; r.rot(B.body, -.20 * q, 0, 0); r.rot(B.hips, .16 * q, 0, 0); r.crouch += .05 * q; r.rot(B.chest, -.10 * q, 0, 0); r.rot(B.neck, .22 * pl * (1 - v) - .52 * q, 0, sin(t * 2.3) * .03 * v); r.rot(B.neck1, -.42 * q, 0, 0); r.rot(B.head, -.46 * q + sin(t * 27) * .012 * v, 0, 0); r.jawA = .10 * pl + .42 * v + sin(t * 22) * .012 * v; r.scl(B.chest, 1 + .05 * pl * (1 - v), 1 + .02 * pl, 1); }
  if (ag > 0 && !howl) r.jawA += ag * .10 * (1 - pl) * (1 + .5 * sin(t * 9.5));      // 喘
  const cr0 = r.crouch; AN.quad(r, A, e, G); if (slam && pl > 0) for (const i of [1, 3]) { const L = r.legs[i], u = pl * (1 - ht); L.ty += u * .34; L.tz += u * .10; L.lp += u * 1.0; L.fp += u * 1.2; }
  if (rip || bark) for (const i of [1, 3]) { const L = r.legs[i]; L.tx += L.side * .05 * act; L.tz += .06 * act; }
  A.ak = howl || rip || bark || slam ? '' : ak0; AN.hunterFeet(r, A, e, G); A.ak = ak0;
  // 尾：平時垂，發怒時平舉，嗥叫時夾緊；四腳在空中時後擺
  const T = r.tails, up = r.spring((ag * .42 - (howl ? act * .5 : 0)) * (1 - A.die), 1.8, .5); for (let i = 0; i < T.length; i++) r.rot(T[i], -up * (i ? .30 : .85), sin(t * (ag > .5 ? 5.2 : 2.1) - i * .6) * (.05 + .05 * ag) * (1 - A.die), 0);
  r.rot(B.jaw, -.045, 0, 0); KIT.glow(s, max(.14 + .10 * sin(t * 2.1), XX.time < (e.enrage || 0) || act > .1 ? .55 + .45 * act : 0) * (1 - A.die), 0, 0); hang(r, A, e, .066);
}

// ===============================================================================================================
// 赤鱗貙：虎的步子放得更低；掃尾
// ===============================================================================================================
const GT = { walk: 1.7, trot: 3.6, h: .80 * 1.42, rr: .20 * 1.42, crouch: .24, jaw: .80, lift: .13, stride: 1.12, sway: 1.9, bounce: .6, tail: 1.2, tailUp: .16, lunge: 1 };
function chuPose(r, A, e) {
  borrow(A, e); const B = r.B, k = A.ak, pl = A.pull, ht = A.hit, t = A.t, tail = k === 'slam', sd = (e.seed || 0) < .5 ? 1 : -1, s = r.st; r.rot(B.neck, .30, 0, 0); r.rot(B.head, -.22, 0, 0); r.crouch += .085;
  if (tail) { A.ak = 'none'; A.pull = A.hit = 0; } AN.hunter(r, A, e, GT); A.ak = k; A.pull = pl; A.hit = ht; if (tail) { r.crouch += .12 * pl; r.rot(B.body, 0, sd * (pl * .50 - ht * .95), 0); r.rot(B.hips, 0, sd * (pl * .35 - ht * .6), 0); r.rot(B.neck, pl * .1, -sd * (pl * .6 - ht * 1.1), 0); r.jawA += .3 * max(pl, ht); }
  AN.quad(r, A, e, GT); A.ak = tail ? '' : k; AN.hunterFeet(r, A, e, GT); A.ak = k; const T = r.tails, live = 1 - A.die; for (let i = 0; i < T.length; i++) { r.rot(T[i], tail ? -(i ? .02 : .45) * max(pl, ht) : 0, live * (tail ? sd * (pl * .26 - ht * .55) : sin(t * 1.9 - i * .8) * .09), 0); }
  KIT.glow(s, 0, (.10 + .9 * max(pl, ht) + (XX.time < (e.enrage || 0) ? .4 : 0)) * live, 0); hang(r, A, e, .090);
}
const boar = KIT.defs.boar.pose, zhiPose = (r, A, e) => { borrow(A, e); boar(r, A, e); KIT.glow(r.st, max(.15, max(A.pull, A.hit)) * (1 - A.die), 0, 0); hang(r, A, e, .058); };
for (const n of ['mzHoundA', 'mzHoundB', 'mzHoundLord']) KIT.defs[n].pose = houndPose; KIT.defs.mzChu.pose = chuPose; KIT.defs.mzZhi.pose = zhiPose;
