// 角色單元：仙女＋兵器包成一個可直接放進遊戲的物件。不碰 DOM，只依賴 src/ 內的模組。
//   const a = await createAvatar({ look, weapon: { id: 'taisu', tier: 2, elements: ['fire'] }, stance: 'drawn' }); scene.add(a.object);
//   每幀：a.object.position／rotation 擺好後 a.update(dt, { velocity, wind })
import * as GX from './gl/index.js';
import { createFairy, G, OUTFITS, HAIRS, DEFAULT_LOOK } from './character.js';
import { CLIPS, addClips } from './anim/clips.js';
import { armed } from './anim/stance.js';
import './anim/reactions.js';
import { MOVES } from './anim/moves.js';
import './anim/actions.js';
import './anim/casts.js';
import './anim/clips_men.js';
import './anim/clips_child.js';
import './anim/clips_folk.js';
import './anim/clips_react.js';
import './anim/clips_home.js';
import { SLOTS, TILT } from './anim/ik.js';
import { Grasp, pose, mul, inv } from './anim/grip.js';
import { createWeapon } from './sword/arsenal.js';
import { SWORDS, cleanSword, slimmed } from './sword/index.js';
import { pickLod } from './core/rig.js';
import { makeHarness } from './sword/harness.js';

export { G, OUTFITS, HAIRS, DEFAULT_LOOK, SWORDS };
const V3 = GX.Vector3, Q4 = GX.Quaternion, clamp = GX.MathUtils.clamp, UP = new V3(0, 1, 0), sm = (a, b, x) => GX.MathUtils.smoothstep(x, a, b), HOLD = SLOTS.hold[0], TI = SLOTS.tilt[0];
export const STANCES = ['sheathed', 'drawn', 'float'];
/** 收鞘時兵器繫在哪裡（靜止座標）：at 握點、a 尖端朝向、x 刃口朝向；pull 拔到一半時鞘被帶斜的朝向、reach 手臂順著鞘能抽出多長、slip 鞘往後讓多少。長髮會披在兵器外面（springs.js 的 prop 碰撞體） */
const CARRY = {
  back: { bone: 'chest', at: [-0.124, 1.448, -0.100], a: [0.38, -0.91, -0.17], x: [0.9, 0.40, 0], n: [0, 0, -1], pull: [0.52, -0.84, -0.15], reach: 0.31, slip: 0.10 },
  slab: { bone: 'chest', at: [-0.106, 1.500, -0.128], a: [0.32, -0.94, -0.10], x: [0.94, 0.30, 0], n: [0, 0, -1] }, // 門板寬的重劍：柄高過右肩，劍身幾乎直著蓋住整個背
  pole: { bone: 'chest', at: [-0.180, 1.372, -0.122], a: [-0.38, 0.90, 0.22], x: [0.9, 0.40, 0], n: [0, 0, -1] },
  hip: { bone: 'hips', at: [0.140, 1.020, 0.160], a: [0.26, -0.34, -0.90], x: [0.15, -0.90, 0.40], n: [1, 0, 0], pull: [0.70, -0.28, -0.66], reach: 0.42, slip: 0.10 },
};
/** 端坐時兵器連鞘橫放在膝上（根座標）：柄在她右手邊、尖端朝左，刃面平放、刃口朝前。at 是整件兵器中段的位置 */
const LAP = { at: [0, 0.205, 0.185], q: new Q4().setFromRotationMatrix(new GX.Matrix4().makeBasis(new V3(0, 0, -1), new V3(1, 0, 0), new V3(0, -1, 0))) };
/** 御劍時能自己當飛劍踏的類別；其餘（棍、杖、大刀、拳套）另召一把飛劍，自己的兵器留在背後或手上 */
const RIDE = new Set(['sword', 'saber', 'long']), STEED = { jingang: 'gujian', hupo: 'taisu', tiancan: 'xingque', qimei: 'mujian', dinghai: 'gujian', xizhang: 'gujian', longshou: 'panlong', yulian: 'taisu', dadao: 'gujian', zhenbi: 'mujian' };
CARRY.plumb = { ...CARRY.back, at: [-0.030, 1.330, -0.112], a: [0.0, -0.998, -0.06], x: [1, 0, 0], dye: '#22305f' }; // 陸星河：貼著背脊筆直一條
CARRY.cross = { ...CARRY.back, at: [-0.390, 1.290, -0.150], a: [0.996, 0.088, 0], x: [-0.088, 0.996, 0] }; // 葉驚鴻：掃帚橫在背後，和身子成十字
CARRY.hook = { ...CARRY.hip, a: [0.34, -0.60, -0.72] }; // 彎刀的刃大幅上勾：刀身放陡，尖端才不會橫著伸到身後
/** 舞袖三式：劍氣沿手的軌跡 [起, 迄, 哪隻手]、揮動的傾斜 */
export const SWING = { attack1: [0.17, 0.50, 'R'], attack2: [0.18, 0.56, 'L'], attack3: [0.34, 0.60, 'R'] }, SLANT = { attack1: -0.5, attack2: 0.5, attack3: -0.62 };
const CANCEL = { attack1: 0.56, attack2: 0.62, attack3: 0.95 }; // 各式可接下一招的時間點
const LOOPS = ['idle', 'walk', 'run'], upSwing = (o) => !!o?.upper && !!o.c.swing && o.t > o.c.swing[0] && o.t < o.c.swing[1];
/** 手持時遇到這些動作，兵器先離手浮在身後，做完再回到手中：雙手要結印、合十或端坐 */
const FREE = new Set(['cast', 'meditate', 'bow', 'wave', 'portrait', 'float', 'attack1', 'attack2', 'attack3']);

const free = (n) => FREE.has(n) || !!CLIPS[n]?.free;

/** 網格用途：solid 實體、outline 描邊（背面外擴）、prepass 薄紗的深度預繪、proxy 投影與倒影專用的輕網格（第 2、3 層）、sheer 薄紗與半透明靈刃、effect 光效（加亮、不寫深度） */
export function meshRole(o) { const m = o.material, u = o.userData; return u.isProxy ? 'proxy' : u.isPre ? 'prepass' : u.isOutline || /__outline$/.test(m.name || '') ? 'outline' : !m.transparent ? 'solid' : m.isEffect && !m.depthWrite ? 'effect' : 'sheer'; }
/** 清理存檔：{ v, look, weapon, stance }；壞欄位略過，不丟例外 */
export function cleanSave(d) {
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch { d = null; } } d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  const w = weaponState(d.weapon); return { look: d.look && typeof d.look === 'object' ? d.look : undefined, weapon: w, stance: STANCES.includes(d.stance) ? d.stance : undefined };
}
/** null 表示空手；不認得的名稱也當空手（不會硬塞一把給玩家）。相容 { sword } 與 { id } 兩種寫法 */
function weaponState(w) { if (!w || typeof w !== 'object') return null; const id = w.id ?? w.sword; return typeof id === 'string' && Object.hasOwn(SWORDS, id) ? cleanSword({ ...w, id }) : null; }

/**
 * createAvatar({ look, weapon, stance = 'sheathed', save, castShadow = true, space, onProgress, onPause })
 *   weapon 為 null 時空手；save 給 a.save() 的結果（與 look／weapon 同時給時以 save 為準）
 *   space：兵器要掛在哪個節點（預設就在 a.object 之下）。展示頁傳場景本身，角色隱藏時兵器仍可單獨展示
 */
export async function createAvatar({ look, weapon = null, stance = 'sheathed', save, castShadow = true, space, onProgress, onPause, physics } = {}) {
  if (typeof save === 'string') { try { save = JSON.parse(save); } catch { save = null; } } if (save !== undefined) { const s = cleanSave(save); look = s.look ?? look; weapon = s.weapon ?? (save && 'weapon' in Object(save) && save.weapon === null ? null : weapon); stance = s.stance ?? stance; }
  const fairy = await createFairy({ look, onProgress, onPause, physics }), object = new GX.Group(), { rig, anim } = fairy, own = space || object; object.name = 'avatar'; object.add(fairy.object);
  let W = null, want = STANCES.includes(stance) ? stance : 'sheathed', at = want === 'drawn' ? 'hand' : want === 'float' ? 'air' : 'body', mount = null, riding = false, show = null, wait = null, dead = false, bare = false, seen = null, sit = 0;
  const LEFT = !!rig.form?.lefty, MA = LEFT ? 'L' : 'R', OF = LEFT ? 'R' : 'L', other = (h) => (LEFT && h !== 'B' ? (h === 'L' ? 'R' : 'L') : h); // 慣用手：左撇子的動作由 animator 整個鏡射，兵器掛在另一側
  const grasp = new Grasp(rig), subs = new Map(), cur = { ...pose(), s: 0.8 }, root = pose(), rootInv = pose(), tgt = { ...pose(), s: 1 }, off = { p: new V3(), r: new V3(), t: 9, T: 0.2 };
  const emit = (name, d = {}) => { for (const f of subs.get(name) || []) f({ name, ...d }); for (const f of subs.get('*') || []) f({ name, ...d }); };
  let small = null; const wK = rig.form?.weaponK || 1, G0 = () => { const g = W?.grip; return !g || wK === 1 ? g : small && Object.getPrototypeOf(small) === g ? small : (small = Object.create(g, { S: { value: g.S * wK } })); }, kind = () => G0()?.kind, fist = () => kind() === 'fist', clip = () => anim.current;

  /* ── 動作 ── */
  let loop = 'idle', busy = null, busyT = 0, combo = 0, comboT = 0, queued = null;
  /** 空手動作 → 持械版本 */
  const real = (n) => (at === 'hand' && !riding && W && !bare ? armed(kind(), n) : n);
  /** 單次動作做完後該回到哪個循環 */
  const base = () => (riding ? 'swordfly' : real(loop));
  const relax = (fade = 0.35) => { if (!busy) { const n = base(); if (clip() !== n) anim.play(n, { fade }); } else anim.loop = anim.pick(base()); };
  function play(n, o = {}) {
    if (LOOPS.includes(n) || CLIPS[n]?.loop) { loop = n; busy = null; queued = null; if (n === 'meditate') settle(); return riding ? true : anim.play(real(n), o); }
    if (!CLIPS[n]) return false; busy = n; busyT = 0; queued = null; if (free(n)) settle(); const t0 = o.t0 > 0 ? +o.t0 : 0;
    const ok = anim.play(real(n), { ...o, onDone: (x) => { if (busy === n) { busy = null; comboT = isAttack(n) ? 0.6 : 0; anim.loop = anim.pick(base()); } o.onDone?.(x); } }); if (ok && t0) anim.time = busyT = Math.min(t0, anim.clip.dur - 0.02); return ok; // t0：從動作的第幾秒開始（略過起手）
  }
  /** 手上有兵器、而且該類別有自己的招式時用它；否則舞袖（手持的兵器改以御器方式跟著揮） */
  const moves = () => (at === 'hand' && W && !riding && MOVES[kind()]?.length ? MOVES[kind()] : null);
  const isAttack = (n) => !!n && (n in SWING || Object.values(MOVES).some((l) => l.some((c) => c.name === n)));
  function attack(o) {
    o ||= {}; const { speed = 1, fade = 0.18 / speed, onDone } = o, on = isAttack(busy); if (on && busyT < (CANCEL[busy] ?? CLIPS[busy].cancel ?? CLIPS[busy].dur * 0.7)) { queued = o; return false; }
    if (want === 'drawn' && at !== 'hand') settle(); const m = moves(), n = m ? m.length : 3; combo = (m ? on && busyT < CLIPS[busy].dur - 0.18 : on || comboT > 0) ? combo % n + 1 : 1; /* 持械時，已經回到待機架式就從第一式重新起手 */ play(m ? m[combo - 1].name : 'attack' + combo, { fade, speed, onDone }); return true;
  }

  /* ── 拔出與收回 ── */
  const finish = (ok) => { const f = wait; wait = null; f?.(ok); };
  let going = null; const promise = () => (going = new Promise((r) => { wait = r; }));
  function hold(where, T = 0.45) { if (at === where) return; at = where; shift(T); relax(); emit(where === 'hand' ? 'drawn' : where === 'body' ? 'sheathed' : 'float'); }
  function to(next, T) {
    if (!STANCES.includes(next)) return Promise.resolve(false); if (next === want && !anim.over && at === { drawn: 'hand', sheathed: 'body', float: 'air' }[next]) return Promise.resolve(true); if (next === want && anim.over && wait) return going;
    finish(false); want = next; const was = anim.over && /^(draw|stow)_/.test(anim.over.c.name) ? anim.over : null, back = was ? 1 - was.t / was.c.dur : 0; if (anim.over) anim.unlayer(); const p = promise();
    if (!W || fist() || next === 'float' || at === 'air' || riding || show || bare || busy || clip() === 'meditate') { hold(next === 'drawn' ? 'hand' : next === 'float' ? 'air' : 'body', T); finish(true); return p; } // 兵器正浮在空中：直接飛回手中或背上
    if (!was && (next === 'drawn' ? at === 'hand' : at === 'body')) { relax(); finish(true); return p; }
    const c = G0().draw || kind(), nm = `${next === 'drawn' ? 'draw' : 'stow'}_${c}`; anim.layer(nm, { at: back * CLIPS[nm].dur, onEvent: (e) => { const T = cover() ? 0 : 0.16; if (e === 'draw:take') hold('hand', T); else if (e === 'stow:give') hold('body', T); }, onDone: (ok) => { if (ok) finish(true); } }); return p;
  }
  /** 立刻完成進行中的拔收（要出招、打坐時） */
  function settle() { if (!anim.over) return; anim.unlayer(); hold(want === 'drawn' ? 'hand' : want === 'float' ? 'air' : 'body', 0.3); finish(true); }

  /* ── 兵器姿態 ── */
  const v = new V3(), v2 = new V3(), v3 = new V3(), qa = new Q4(), qb = new Q4(), e = new V3(), hp = pose(), bp = pose(), M = new GX.Matrix4(), M2 = new GX.Matrix4();
  let frame = '', gw = 0, ow = 0, rest = 0, slide = 0, meet = 0, plant = null, amble = 0, held = '', rideT = 0, flat = 1, wide = 1, up = 0, time = 0, spread = 1, power = 0.8; const sway = { a: new V3(), w: new V3(), p: new V3(), v: new V3(), on: false }, sp = { ...pose(), s: 1 }, sw = { ...pose(), s: 1 };
  /** 鞘留在身上：兵器在手、收起、打坐或踏劍時都在；御器浮空、換裝、展示兵器時不出現 */
  const cased = () => !!W?.sheathInfo && (at !== 'air' || glide?.out) && !show && !bare && !(at === 'hand' && G0()?.noStrap); // noStrap：從不離手的（陣筆），身上不繫揹帶
  /** 真的有鞘（不是皮托）：刃要順著鞘出入 */
  const cover = () => { const i = W?.sheathInfo; return i && !i.open ? i : null; };
  let glide = null, stay = '', tuck = 1, caseK = 0, dressKey = null, dressSeen = null, dressT = 0, dressFor = null;
  /** 從目前的位置平順移到新的附著點：記下差距，之後衰減到 0 */
  function shift(T) { if (!T) { off.T = 1; off.t = 2; off.fresh = false; return; } off.T = T; off.t = 0; off.fresh = true; }
  const flip = (C) => ({ ...C, ...Object.fromEntries(['at', 'a', 'x', 'n', 'pull'].filter((k) => C[k]).map((k) => [k, [-C[k][0], C[k][1], C[k][2]]])) }), lefts = new Map(), placeOf = (g) => { const C = W.state.id === 'wandao' ? CARRY.hook : CARRY[g.carry] || CARRY.back; if (!LEFT) return C; if (!lefts.has(C)) lefts.set(C, flip(C)); return lefts.get(C); };
  function carry(out, still = false) {
    const g = G0(), I = cover(), C = placeOf(g), R = rig.rest, t = [0, 0, 0], b = C.bone === 'chest' ? grasp.chest : grasp.hips; (rig.warp?.body || ((x, y, z, o) => { o[0] = x; o[1] = y; o[2] = z; }))(...(rig.form ? rig.form.fromHer(...C.at, [0, 0, 0]) : C.at), t);
    const a = v.set(...C.a); a.normalize(); const x = v2.set(...C.x); x.addScaledVector(a, -x.dot(a)).normalize(); x.negate(); v3.crossVectors(x, a); out.q.setFromRotationMatrix(M.makeBasis(x, a, v3)); // 兵器 -X（刃）朝 C.x
    const c = g.c(g.y); out.p.set(c[0], g.y, c[1]).multiplyScalar(-g.S).applyQuaternion(out.q); // 握點為原點
    if (I && lean > 0.001 && !still) { // 拔、收的途中：鞘繞著掛點被帶斜，並順著自己的方向往後讓一點
      const [px, py] = I.arc.at(0.12), q0 = qa.copy(out.q), k = bp.p.set(px, py, 0).multiplyScalar(g.S).applyQuaternion(q0).clone(); a.set(...C.a).normalize().lerp(v2.set(...C.pull).normalize(), lean).normalize(); const y = v2.set(0, 1, 0).applyQuaternion(q0); out.q.premultiply(qb.setFromUnitVectors(y, a)); out.p.add(k).sub(bp.p.set(px, py, 0).multiplyScalar(g.S).applyQuaternion(out.q)).addScaledVector(a, C.slip * lean); }
    const l = still ? 0 : sway.a.length(); if (l > 1e-5) { qa.setFromAxisAngle(v.copy(sway.a).multiplyScalar(1 / l), l); out.p.applyQuaternion(qa); out.q.premultiply(qa); }
    bp.p.set(...t).sub(R[C.bone]).add(out.p).addScaledVector(v.set(...C.n), (I ? Math.max(Math.min(g.hz, 0.03), I.t + 0.013) - 0.02 : Math.max(g.hz, (W.sheathInfo?.t || 0) + 0.004) - 0.02) * g.S); bp.q.copy(out.q); if (still) { out.p.copy(bp.p).add(R[C.bone]); return out; } mul(b, bp, out); return sit > 0.001 ? lay(out) : out;
  }
  /** 坐下時從背後（腰側）繞過右肩放到膝上，起身時原路放回；sit 0→1 */
  function lay(out) {
    const g = G0(), k = sit * sit * (3 - 2 * sit), a = Math.sin(Math.PI * k), y = (Math.max(W.max, 0) + Math.min(W.min, 0)) / 2 * g.S, th = Math.max(Math.min(g.hz, 0.03), (W.sheathInfo?.t || 0)) * g.S;
    v.set(1, 0, 0).multiplyScalar(-y); v.x += LAP.at[0]; v.y += LAP.at[1] + th; v.z += LAP.at[2]; out.p.lerp(v, k); out.p.x -= 0.34 * a; out.p.y += 0.30 * a; out.q.slerp(LAP.q, k); return out;
  }
  /** 刃順著鞘的弧抽出 d 公尺（未含身高縮放）時，兵器的姿態 */
  function along(d, out) { const { arc: A } = cover(), S = G0().S, w = A.k * d / S, c = Math.cos(w), n = Math.sin(w); out.q.copy(sp.q).multiply(qa.setFromAxisAngle(v.set(0, 0, 1), w)); out.p.set(A.ox - (A.ox * c - A.oy * n), A.oy - (A.ox * n + A.oy * c), 0).multiplyScalar(S).applyQuaternion(sp.q).add(sp.p); return out; }
  let lean = 0, hf = 0; /* hf：半露鋒芒（clip.half）抽出幾成 */ const ln = pose(), L0 = { d: 0, line: 0, meet: 0, cut: 99, hold: 0 };
  /** 拔收的進度（依動作時間）：d 抽出多長、line 兵器聽鞘的（1）還是聽手的（0）、cut 刃凝到哪裡、hold 左手扶鞘 */
  function drawing(o, out_) {
    const c = o.c, I = cover(), S = G0().S, C = CARRY[G0().carry] || CARRY.back, [a, b] = c.pull, t = o.t, all = I.depth * S + 0.008, far = Math.min(all, C.reach * grasp.armLen / 0.375), cut = I.mouth + far / S, len = W.length; L0.far = far;
    if (out_) { const x = clamp((t - a) / (b - a), 0, 1), e = x * x * (3 - 2 * x) * 0.6 + x * x * 0.4; L0.d = far * e; L0.line = t < a ? 0 : 1 - sm(b, b + 0.10, t); L0.meet = at === 'hand' ? 1 - sm(b + 0.05, b + 0.27, t) : sm(a - 0.25, a - 0.01, t); lean = sm(a, b - 0.04, t) * (1 - sm(b + 0.03, b + 0.36, t)); L0.hold = sm(a - 0.24, a - 0.02, t) * (1 - sm(b + 0.06, b + 0.28, t)); L0.cut = far > all - 0.02 || t < b - 0.10 ? 99 : t < b ? cut + (b - t) * 2.4 : t < b + 0.38 ? cut + (len + 0.10 - cut) * sm(b + 0.10, b + 0.38, t) : 99; }
    else { const x = clamp((t - a) / (b - a), 0, 1), e = 1 - (x * x * (3 - 2 * x) * 0.6 + (1 - (1 - x) * (1 - x)) * 0.4); L0.d = far * e; L0.line = at === 'hand' ? sm(a - 0.11, a - 0.02, t) : 1; L0.meet = at === 'hand' ? sm(a - 0.18, a - 0.03, t) : 1 - sm(b + 0.02, b + 0.24, t); lean = sm(a - 0.36, a - 0.03, t) * (1 - sm(a + 0.04, b, t)); L0.hold = sm(a - 0.26, a - 0.04, t) * (1 - sm(b, b + 0.2, t)); L0.cut = far > all - 0.02 || t < a - 0.40 || t > a + 0.08 ? 99 : cut + (len + 0.10 - cut) * (1 - sm(a - 0.40, a - 0.12, t)); }
  }
  /** 左手虎口扶住鞘口（佩刀拔收時）：把鞘當成一根扁柄來握 */
  let scab = null; function scabGrip() { const I = cover(), k = W.state.id + T_(); if (scab?.key === k) return scab; const e = 0.78, R = (y, g) => { const s = I.at(I.arc.to(0, y)[0]), c = Math.cos(g), n = Math.sin(g); return 1 / Math.pow(Math.pow(Math.abs(c) / s.w, 1 / e) + Math.pow(Math.abs(n) / s.z, 1 / e), e); }, C = (y) => { const t = I.arc.to(0, y)[0]; return [I.arc.at(t, I.at(t).c)[0], 0]; }; return (scab = { key: k, S: G0().S, c: C, rad: R, dist: (x, y, z) => { const c = C(y), l = Math.hypot(x - c[0], z); return l - R(y, Math.atan2(z, x - c[0])); } }); }
  const freed = Array.from({ length: 4 }, () => new Q4()), eased = Array.from({ length: 4 }, () => new Q4()); let linger = 0;
  /** 動畫算完、寫進骨骼之後：接近中的手對準柄 → 定出兵器姿態 → 副手與手指貼上去 */
  anim.hands = (P, dt) => {
    sit += ((loop === 'meditate' && !busy ? 1 : 0) - sit) * (anim.snap ? 1 : 1 - Math.exp(-dt * 5)); if (seen !== fairy.springs) { seen = fairy.springs; grasp.refresh(); } // 換裝、改體型後，手的尺寸要重量
    if (!W || fist() || bare) { gw = ow = 0; fairy.springs.setProp(); return; } grasp.fk(); const g = G0(), R = grasp.side[MA]; const o = anim.over, c = o?.c, S = g.S, where = abide(dt), inHand = where === 'hand', out_ = !!c?.name.startsWith('draw'), sheathed = cased(), pull = !!(c?.pull && cover() && sheathed); if (pull) drawing(o, out_); else { lean *= anim.snap ? 0 : Math.exp(-dt * 12); if (lean < 0.002) lean = 0; L0.line = L0.hold = 0; L0.cut = 99; } if (sheathed) { carry(sp); sp.s = S; }
    { const on = anim.clip.half && where === 'body' && sheathed && cover() && !o; hf += ((on ? 1 : 0) - hf) * (anim.snap ? 1 : 1 - Math.exp(-dt * 6)); if (hf < 0.004) hf = 0; }
    // 1. 拔收：手逐漸對準繫在身上的柄，碰到的瞬間完全貼合
    meet = !c?.take || out_ && at === 'hand' ? 0 : out_ || at === 'hand' ? sm(c.take - (out_ ? 0.25 : 0.19), c.take - 0.01, o.t) : 1 - sm(c.take + 0.02, c.take + 0.26, o.t);
    if (pull) { L0.d = Math.max(L0.d, 0.13 * hf); meet = L0.meet; along(L0.d, ln); }
    if (hf && !c?.take && where === 'body') { meet = sm(0, 0.6, hf); along(0.13 * sm(0.35, 1, hf), ln); }
    if (meet > 0) { pull || hf ? (tgt.p.copy(ln.p), tgt.q.copy(ln.q)) : carry(tgt); toHand(R, tgt, g, g.y + P[HOLD + 2], S, hp); grasp.reach(anim.solver, R, hp, poleOf(P, MA), meet); }
    if (!anim.snap && c?.take && !inHand) R.arm.forEach((b, i) => { const l = freed[i], x = l.angleTo(b.quaternion), m = 23 * dt; if (freed.on && x > m) b.quaternion.copy(qa.copy(l).slerp(b.quaternion, m / x)); }); // 空手伸去、收回的途中：前臂翻轉的方向換邊時，用幾幀轉過去，不一幀翻面
    freed.on = true; R.arm.forEach((b, i) => freed[i].copy(b.quaternion)); if (c?.take && !inHand) grasp.fkArm(R);
    if (inHand) {
      const wy = g.y + P[HOLD + 2], lean = g.plant === undefined ? 0 : P[HOLD + 3], two = g.two ? clamp(P[HOLD], 0, 1) : 0; grasp.weaponAt(R, g, wy, P[TI], S, tgt);
      for (let i = 0; two > 0.01 && i < 3; i++) { // 雙手兵器：副手搆不到時，主手把柄往副手那側帶，任何體型都握得住
        const L = grasp.side[OF], y = wy + clamp(g.off + P[HOLD + 1], g.reach[0], g.reach[1]), d = grip(y + (g.reach[1] - g.off) * 0.5).sub(L.shoulder), far = d.length() - (grasp.armLen + 0.022 * grasp.fat); if (far <= 0) break; hp.p.copy(R.hand.p).addScaledVector(d.normalize(), -(far + 0.002) * two); hp.q.copy(R.hand.q); grasp.reach(anim.solver, R, hp, poleOf(P, MA), 1); grasp.weaponAt(R, g, wy, P[TI], S, tgt); }
      if (lean > 0.01) { // 2. 拄地：杖尾定在地上，手跟著杖；放下與提起時握點沿著杖身滑動
        const h = v.copy(tgt.p).add(v2.set(0, wy * S, 0).applyQuaternion(tgt.q)); h.y += ((g.plant - g.lo) * S - h.y) * lean; plant ||= v3.set(h.x + 0.075, 0, h.z + 0.010).clone(); /* 杖尾靠內、杖頭微微向外，頭飾不擋臉 */ if (Math.hypot(h.x - plant.x, h.z - plant.z) > 0.10) { plant.x += (h.x - plant.x) * 0.1; plant.z += (h.z - plant.z) * 0.1; }
        const tip = v3.copy(plant).setY(0), old = rig.form?.stage === 'elder'; if (old) amble += ((anim.clip.gait ? 1 : 0) - amble) * (anim.snap ? 1 : 1 - Math.exp(-dt * 6)); if (old && amble > 0.01) { const st = 0.62, f = (anim.phase + 0.04) % 1, D = anim.ctx.stride * rig.form.legK * st, u = clamp((f - st) / (1 - st), 0, 1), q = u * u * (3 - 2 * u); tip.z += (h.z + 0.03 + D * (f < st ? 0.5 - f / st : q - 0.5) - tip.z) * amble; tip.y = 0.055 * Math.sin(Math.PI * u) * amble; } // 長者拄杖走：杖尾點地後留在原處，再提起往前點
        (rig.tipAt ||= new V3()).copy(tip); rig.tipDown = lean > 0.8 && tip.y < 0.004; /* 杖尾點地：墨長老的墨點用 */ const ax = h.clone().sub(tip), len = ax.length(), y = wy + (g.lo + len / S - wy) * lean; ax.multiplyScalar(1 / len); const q0 = tgt.q.clone(), up = v2.set(0, 1, 0).applyQuaternion(q0); tgt.q.premultiply(qa.setFromUnitVectors(up, ax)); tgt.q.copy(q0.slerp(tgt.q, lean)).multiply(qa.setFromAxisAngle(UP, Math.PI / 2 * lean)); const cc = g.c(y); tgt.p.copy(h).sub(v2.set(cc[0], y, cc[1]).multiplyScalar(S).applyQuaternion(tgt.q));
        toHand(R, tgt, g, y, S, hp, P[TI]); grasp.reach(anim.solver, R, hp, poleOf(P, MA), 1); hp.q.copy(R.hand.q); grasp.seat(R, tgt, g, y, S, hp); tgt.p.add(R.hand.p).sub(hp.p); } else plant = null; // 手腕彎到極限時手轉不到位，改由杖身貼著手掌
      if (pull && L0.line > 0) { tgt.p.lerp(ln.p, L0.line); tgt.q.slerp(ln.q, L0.line); } // 刃還在鞘裡：只能順著鞘走
    } else plant = null;
    if (where === 'body') { if (pull) along(L0.d, tgt); else if (hf) along(0.13 * sm(0.35, 1, hf), tgt); else if (glide && cover()) along(glide.d, tgt); else carry(tgt); } hang(sheathed ? sp : where === 'body' && meet < 0.3 ? tgt : null, g, where === 'body');
    // 3. 兵器在根座標中的姿態（含剛換手時的殘差）
    if (inHand || where === 'body') { tgt.s = S; settleOffset(tgt, dt); }
    // 4. 手指、副手
    const near = off.t < off.T ? 1 - sm(0.03, 0.12, off.p.length() * decay()) : 1, k = 1 - Math.exp(-dt * 20); gw += ((inHand ? near : meet > 0.75 ? sm(0.75, 1, meet) : 0) - gw) * (anim.snap ? 1 : k); const two = inHand && g.two ? clamp(P[HOLD], 0, 1) * near : 0; ow += (two - ow) * (anim.snap ? 1 : 1 - Math.exp(-dt * 12));
    if (gw > 0.01) { grasp.fingers(R, tgt, g, S); grasp.close(R, gw); }
    { const on = anim.clip.scab && !anim.over && !o && where === 'body' && sheathed && g.carry === 'hip'; rest += ((on ? 1 : 0) - rest) * (anim.snap ? 1 : 1 - Math.exp(-dt * 7)); if (rest < 0.004) rest = 0; } const hold = pull ? Math.max(L0.hold, rest) : rest; // clip.scab：待機時副手搭在腰間的鞘口，拇指抵著劍格
    if (ow > 0.01 && g.two) offhand(P, g, S, dt); else if (hold > 0.01 && g.carry === 'hip') { const L = grasp.side[OF], G = scabGrip(), y = W.sheathInfo.arc.at(pull ? 0.034 : 0.030)[1], pole = { x: 0.75, y: -0.35, z: -0.55 }; e.copy(sp.p).add(v2.set(0, y * S, 0).applyQuaternion(sp.q)).sub(L.shoulder); e.set(LEFT ? 0.55 : -0.55, -0.25, 0.80); grasp.handAt(L, sp, G, y, e, 0.1, S, hp); grasp.reach(anim.solver, L, hp, pole, hold); grasp.fingers(L, sp, G, S); grasp.close(L, hold); }
    // 左臂同樣設限：拔收中途反悔、扶鞘的手要放開時，手肘換邊用幾幀轉過去
    linger = c?.take ? 0.4 : Math.max(0, linger - dt); { const L = grasp.side[OF], ease = !anim.snap && linger > 0 && ow < 0.02 && !isAttack(busy) && eased.on; L.arm.forEach((b, i) => { const l = eased[i], x = l.angleTo(b.quaternion), m = 21 * dt; if (ease && x > m) b.quaternion.copy(qa.copy(l).slerp(b.quaternion, m / x)); l.copy(b.quaternion); }); eased.on = true; }
  };
  /** 揹著的兵器撐開長髮：在背後放一根膠囊給布料物理 */
  const pa = new V3(), pb = new V3(), cInv = pose();
  function hang(w, g, full) { const s = fairy.springs; if (!w || sit > 0.25) { s.setProp(); return; } const hip = g.carry === 'hip', T = inv(hip ? grasp.hips : grasp.chest, cInv); for (const [y, o] of [[full ? Math.max(g.lo, g.y - 0.8) : W.sheathInfo.mouth, pa], [g.y + 0.75, pb]]) o.set(0, y * g.S, 0).applyQuaternion(w.q).add(w.p).applyQuaternion(T.q).add(T.p); s.setProp(hip ? 'hip' : 'back', pa, pb, g.hz * g.S * 0.7 + 0.010, hip ? 0 : g.hx * g.S * 0.7); }
  const decay = () => { const w = 5.2 / off.T, t = off.t; return (1 + w * t) * Math.exp(-w * t); };
  const poleOf = (P, S) => { const i = SLOTS[`${S}.e`][0]; return { x: P[i], y: P[i + 1], z: P[i + 2] }; };
  /** 右手握住 w 時的手腕姿態：手指朝前臂的延長方向，手腕最不彎 */
  function toHand(s, w, g, y, S, out, tilt = TILT) { e.copy(s.hand.p).sub(s.elbow); const ax = v2.set(0, 1, 0).applyQuaternion(w.q); for (let i = 0; i < 2; i++) { if (e.clone().addScaledVector(ax, -e.dot(ax)).lengthSq() < 1e-6) e.set(s.g, 0, 0); grasp.handAt(s, w, g, y, e, tilt, S, out); } return out; }
  /** 柄上高度 y 處的中心（根座標） */
  const grip = (y) => { const g = G0(), c = g.c(y); return v.set(c[0], y, c[1]).multiplyScalar(g.S).applyQuaternion(tgt.q).add(tgt.p); };
  const armQ = Array.from({ length: 4 }, () => new Q4()), seat = pose();
  let grab = null;
  function offhand(P, g, S, dt) {
    const L = grasp.side[OF], want = clamp(g.off + P[HOLD + 1], g.reach[0], g.reach[1]) + P[HOLD + 2], max = grasp.armLen * 0.985, ax = v3.set(0, 1, 0).applyQuaternion(tgt.q).clone(); let y = want + slide;
    // 手指方向取前臂方向：反覆兩次收斂；柄上的位置在搆得到的範圍內滑動
    let best = 9, pick = y; for (let i = -8; i <= 8; i++) { const q = clamp(want + i * 0.03, g.reach[0] + P[HOLD + 2], g.reach[1] + P[HOLD + 2]), d = Math.max(0, grip(g.y + q).distanceTo(L.shoulder) - max - 0.03 * grasp.fat) * 30 + Math.abs(q - want); if (d < best) { best = d; pick = q; } } slide += (pick - want - slide) * (1 - Math.exp(-dt * 14)); y = want + slide;
    if (ow < 0.03) grab = null; const g0 = grab, wi = qb.copy(tgt.q).invert().clone(); // 手指繞柄的方位：前臂與柄幾乎平行時方向不明確，慢慢轉過去，不會一幀翻面
    const steer = (e) => { const l = v.copy(e).applyQuaternion(wi), m = Math.hypot(l.x, l.z), t = Math.atan2(l.z, l.x); if (g0 === null) { grab = t; return; } const d = t - g0 - 2 * Math.PI * Math.round((t - g0) / (2 * Math.PI)); grab = g0 + clamp(d * (1 - Math.exp(-dt * 40 * Math.min(1, m * m * 5))), -12 * dt, 12 * dt); { const tw = anim.solver.side[0].ikTwist ?? 0, x = tw > 0.9 ? tw - 0.9 : tw < -2.6 ? tw + 2.6 : 0; if (x && m < 0.75) grab += clamp(x * Math.sign(l.y) * (1 - m / 0.75) * 0.5, -10 * dt, 10 * dt); } /* 方向不明確時，順便把前臂轉回舒服的範圍 */ e.set(Math.cos(grab) * m, l.y, Math.sin(grab) * m).applyQuaternion(tgt.q); if (m < 0.02) e.add(v.set(Math.cos(grab), 0, Math.sin(grab)).applyQuaternion(tgt.q).multiplyScalar(0.05)); };
    const pole = poleOf(P, OF), el = v2.copy(L.elbow); for (let i = 0; i < 3; i++) { const c = grip(g.y + y); e.copy(c).sub(el).normalize(); const t = clamp(e.dot(ax) * 0.6, -0.30, 0.55); steer(e); grasp.handAt(L, tgt, g, g.y + y, e, t, S, hp); elbowAt(L, hp.p, pole, el); }
    const base = L.arm.map((b, i) => armQ[i].copy(b.quaternion)); for (let i = 0; i < 3; i++) { // 前臂扭轉與腕部上限會讓手腕偏離要求約一公分：量出偏差，補進下一次的目標
      grasp.reach(anim.solver, L, hp, pole, 1); seat.q.copy(L.hand.q); grasp.seat(L, tgt, g, g.y + y, S, seat); hp.p.add(seat.p).sub(L.hand.p); L.arm.forEach((b, n) => b.quaternion.copy(base[n])); }
    grasp.reach(anim.solver, L, hp, pole, ow); grasp.fingers(L, tgt, g, S); grasp.close(L, ow);
  }
  /** 兩骨 IK 的手肘位置（只用來估前臂方向） */
  function elbowAt(s, h, pole, out) { const J = rig.rest, a = J.L_upperArm.distanceTo(J.L_forearm), b = J.L_forearm.distanceTo(J.L_hand), d = h.clone().sub(s.shoulder), l = clamp(d.length(), Math.abs(a - b) + 0.01, (a + b) * 0.998); d.normalize(); const p = new V3(pole.x * s.g, pole.y, pole.z).applyQuaternion(grasp.chest.q); p.addScaledVector(d, -p.dot(d)).normalize(); const c = (a * a + l * l - b * b) / (2 * a * l); return out.copy(s.shoulder).addScaledVector(d, a * c).addScaledVector(p, a * Math.sqrt(Math.max(0, 1 - c * c))); }
  function settleOffset(t, dt) {
    if (off.fresh) { off.fresh = false; rootNow(); mul(rootInv, cur, bp); bp.p.multiplyScalar(1 / root.s); off.p.copy(bp.p).sub(t.p); rotVec(qa.copy(t.q).invert().premultiply(bp.q), off.r); off.s = cur.s / root.s - t.s; if (!cur.live) { off.p.set(0, 0, 0); off.r.set(0, 0, 0); off.s = 0; } }
    else off.t += dt; if (off.t > off.T * 1.6) return; const k = decay(), l = off.r.length() * k; t.p.addScaledVector(off.p, k); if (l > 1e-6) t.q.premultiply(qa.setFromAxisAngle(v.copy(off.r).normalize(), l)); t.s += off.s * k;
  }
  /** rig.root 的世界姿態（含身高與外層縮放） */
  function rootNow() { rig.root.updateWorldMatrix(true, false); rig.root.matrixWorld.decompose(root.p, root.q, v); root.s = v.y; inv(root, rootInv); }
  /** 兵器此刻該在哪：手、身上、空中、腳下、展示 */
  function holds() { if (show) return 'show'; if (riding) return RIDE.has(kind()) ? 'air' : 'body'; if (loop === 'meditate' && !busy) return 'body'; const c = clip(); if (at === 'hand') return free(c) ? 'air' : 'hand'; return at; }

  /** 進出鞘的過場：御器、打坐離身時先順著鞘抽出；回來時先飛到鞘口對準，再滑進去 */
  function abide(dt) {
    let h = holds(); if (!cover() || anim.over || !cur.live || h === 'show') { glide = null; stay = h; return h; } const all = cover().depth * G0().S + 0.03;
    if (glide) { glide.t += dt; const t = glide.t; if (glide.out ? h !== 'air' : h !== 'body') { glide = null; if (h === 'body') shift(0.3); } else if (glide.out) { const x = Math.min(1, t / 0.24); glide.d = all * x * x; if (x >= 1) glide = null; else h = 'body'; } else { glide.d = all * (1 - sm(0.40, 0.66, t)); if (t > 0.66) glide = null; } }
    else if (h !== stay && stay) { if (stay === 'body' && h === 'air') { glide = { out: true, t: 0, d: 0 }; h = 'body'; } else if (h === 'body') { glide = { t: 0, d: all }; shift(0.28); shiftNext = false; } }
    stay = glide?.out ? 'air' : h; return h;
  }
  /** 依目前的服裝、體型重做揹帶。拖動體型滑桿時等停手再做 */
  function strapOn(dt) {
    const k = W.dressed, now = W.state.id + T_(); if (k && dressFor === now && dressKey === fairy.springs) return; if (dressSeen !== fairy.springs) { dressSeen = fairy.springs; dressT = 0; } if (k && dressFor === now && (dressT += dt) < 0.2) return; dressT = 0; dressKey = fairy.springs; dressFor = now;
    const g = G0(), q = carry(pose(), true); W.dress(makeHarness(rig, W.sheathInfo, { ...q, s: g.S }, { hip: g.carry === 'hip', left: LEFT, T: T_(), pal: W.sheathInfo.pal, light: fairy.look.outfit === 'susha', key: fairy.springs, dye: CARRY[g.carry]?.dye }));
  }
  const shown = () => !bare && object.visible && fairy.object.visible;
  function place(dt) {
    if (!W) return; time += dt; rootNow(); const h = glide?.out ? 'body' : holds(), T = W.state.tier, isFist = fist(), on = cased(), live = cur.live; caseK = live ? clamp(caseK + (on ? dt : -dt) / 0.35, 0, 1) : on ? 1 : 0; W.sheath.visible = (on || caseK > 0 && !show && !bare && !!W.sheathInfo) && shown(); if (W.sheath.visible) { strapOn(dt); W.setCase(caseK); if (!on) carry(sp); }
    if (cover()) { const o = anim.over, c = o?.c, dr = c?.name.startsWith('draw'), full = h === 'show' || (c?.pull ? (dr ? o.t > c.pull[1] + 0.04 : o.t < c.pull[0] - 0.36) : h !== 'body'); tuck = !live || h === 'show' ? +full : clamp(tuck + (full ? dt / 0.34 : -dt / 0.30), 0, 1); W.setTuck(tuck); W.setReveal(L0.cut); } else W.setTuck(1);
    if (W.sheath.visible) { sw.s = G0().S * root.s; bp.p.copy(sp.p).multiplyScalar(root.s); bp.q.copy(sp.q); mul(root, bp, sw); put(W.sheath, sw, 1); swayStep(dt, sw.p); }
    steed(dt);
    if (isFist && !show) { // 戴在手上
      const o = W.object; own.matrixWorld && o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1); o.visible = shown();
      W.wear(rig, own); vis('worn', false, false, false, at === 'body' ? 0.35 : 0.8); W.setSpread(1); W.update(dt); cur.live = false; return;
    }
    const X = W; X.object.visible = !!show || shown(); const fresh = !cur.live;
    if (h === 'hand' || h === 'body') { // 剛性附著：根座標 → 世界
      cur.s = tgt.s * root.s; bp.p.copy(tgt.p).multiplyScalar(root.s); bp.q.copy(tgt.q); mul(root, bp, cur); flat += (1 - flat) * (1 - Math.exp(-dt * 9)); wide += (1 - wide) * (1 - Math.exp(-dt * 9)); held = h; rideT = 0; const go = isAttack(busy) ? 1 : 0; vis(h, false, false, false, h === 'hand' ? 0.6 + 0.4 * go : 0.3); spread += ((h === 'hand' ? (0.55 + 0.45 * go) * tuck : 0) - spread) * (1 - Math.exp(-dt * 6)); if (!on) { if (h === 'body') swayStep(dt, cur.p); else sway.on = false; }
    } else choreo(h, X, dt, fresh);
    if (frame !== h) { if ((h === 'hand' || h === 'body') && frame && !off.fresh && frame !== 'hand' && frame !== 'body') shiftNext = true; frame = h; }
    X.setStill(h === 'hand' || h === 'body'); X.setSpread(spread); put(X.object, cur, flat, wide); cur.live = true; X.update(dt);
  }
  let shiftNext = false;
  /** 飛劍的姿態：劍面貼著鞋底、劍身順著她的前方，跟著她一起俯仰側傾。腳的位置從骨骼量，任何動作、體型都踩得到 */
  const soles = [new V3(), new V3()], bd = { ...pose(), s: 1 };
  function underfoot(X, out) {
    const hi = X.max, lo = Math.min(X.min, -0.2), S = 1.75 / (hi - lo), q = fairy.object.getWorldQuaternion(bd.fq ||= new Q4()), top = v3.set(0, 1, 0).applyQuaternion(q); let y = 9;
    ['L', 'R'].forEach((s, i) => { const p = rig.map[s + '_foot'].getWorldPosition(soles[i]); p.addScaledVector(v2.set(0, 0, 0.055).applyQuaternion(rig.map[s + '_foot'].getWorldQuaternion(qb)), root.s); });
    const c = v.copy(soles[0]).add(soles[1]).multiplyScalar(0.5); for (const p of soles) y = Math.min(y, v2.copy(p).sub(c).dot(top));
    out.s = S * root.s; out.w = clamp(0.075 / (Math.min(X.grip?.hx || 0.03, 0.06) * S), 1, 2.2); out.q.copy(q).multiply(qb.setFromAxisAngle(v2.set(1, 0, 0), Math.PI / 2));
    out.p.copy(c).addScaledVector(top, y - (rig.rest.L_foot.y + 0.012) * root.s - Math.min(X.grip?.hz || 0.01, 0.022) * 0.35 * out.s).addScaledVector(v2.set(0, 1, 0).applyQuaternion(out.q), -hi * 0.40 * out.s); return out;
  }
  /** 用棍、杖、大刀、拳套的人：腳下另召一把飛劍，落地時縮小收起 */
  function steed(dt) {
    const on = riding && !bare && !show && !RIDE.has(kind()); up += ((on ? 1 : 0) - up) * (1 - Math.exp(-dt * (on ? 7 : 12))); if (!on && up < 0.03) { up = 0; if (mount) mount.object.visible = false; return; } if (!on && !mount) return;
    const w = W.state, id = STEED[w.id] || 'taisu', T = w.tier; if (!mount) { mount = createWeapon({ id, tier: T, elements: w.elements }); own.add(mount.object); seenLod = -1; mount.key = ''; }
    const k = id + T + w.elements.join(); if (mount.key !== k) { mount.key = k; mount.set({ id, tier: T, elements: w.elements }); Object.assign(mount.fx.vis, { ghosts: false, wheel: true, rings: true, calm: false }); mount.fx.place(); }
    underfoot(mount, bd); bd.s *= 0.15 + 0.85 * up; mount.object.visible = shown(); mount.setStill(false); mount.setSpread(1); mount.setCalm(quiet); mount.setPower(quiet ? 0 : up); put(mount.object, bd, 0.35, bd.w); mount.update(dt);
  }
  /** 世界姿態寫回掛載節點底下的局部姿態 */
  function put(o, c, flat, wide = 1) { M.compose(c.p, c.q, v.set(c.s * wide, c.s, c.s * flat)); if (own.isScene) M.decompose(o.position, o.quaternion, o.scale); else { own.updateWorldMatrix(true, false); M2.copy(own.matrixWorld).invert().multiply(M).decompose(o.position, o.quaternion, o.scale); } }
  let quiet = false;      // 收斂氣息：兵器不發光、不冒靈氣（本體照常）
  function vis(key, ghosts, wheel, rings, p) { const f = W.fx.vis; power += (p - power) * 0.12; W.setCalm(quiet); W.setPower(quiet ? 0 : power); if (vis.k === key + W.state.id + T_()) return; vis.k = key + W.state.id + T_(); Object.assign(f, { ghosts, wheel, rings, calm: key === 'body' }); if (!W.busy) W.fx.place(); else vis.k = ''; }
  const T_ = () => W.state.tier;
  /** 御器演出：平時懸在右後方；舞袖時隨指揮出；施法、打坐升到身後展開劍輪；御劍時橫在腳下 */
  function choreo(h, X, dt, fresh) {
    const o = object, p = v3.setFromMatrixPosition(fairy.object.matrixWorld).clone(), q = fairy.object.getWorldQuaternion(new Q4()), f = v.set(0, 0, 1).applyQuaternion(q), yaw = Math.atan2(f.x, f.z), sy = Math.sin(yaw), cy = Math.cos(yaw), z0 = root.s / (rig.root.scale.y || 1), rel = (x, y, z) => cur.t.set(p.x + (x * cy + z * sy) * z0, p.y + y * z0, p.z + (-x * sy + z * cy) * z0), spd = speed;
    cur.t ||= new V3(); const hi = X.max, lo = Math.min(X.min, -0.2), t = time, sw = SWING[busy]; let k = 7, S = 0.8, how = 'back';
    if (show) { how = 'show'; cur.t.copy(show.position); qa.copy(show.quaternion); S = show.scale ?? 1; k = 1e3; }
    else if (riding) { how = 'ride'; underfoot(X, bd); S = bd.s / z0; qa.copy(bd.q); cur.t.copy(bd.p); rideT = (held === 'ride' ? rideT : 0) + dt; k = rideT > 0.45 ? 1e3 : 9 + rideT * 60; }
    else if (sw && busyT > 0.08 && busyT < sw[1] + 0.16) { how = 'hit'; S = 0.8 * Math.min(1, 1.25 / (hi - lo)); const sl = SLANT[busy]; rig.map[sw[2] + '_middle2'].getWorldPosition(v); rig.map[sw[2] + '_upperArm'].getWorldPosition(v2); const d = v.clone().sub(v2), side = d.x * -cy + d.z * sy, y = v2.y - 0.20 * z0 + (v.y - v2.y) * 0.30 + side * sl; d.y *= 0.2; d.normalize(); d.y += (d.x * -cy + d.z * sy) * sl; d.normalize(); d.y += 1.5; d.normalize(); cur.t.set(v.x, y, v.z).addScaledVector(d, (0.10 + Math.max(0, -lo * S - 0.2) * 0.4) * z0); qa.setFromUnitVectors(UP, d); k = 30; }
    else if (busy === 'cast') { how = 'array'; S = Math.min(0.85, 1.35 / (hi - lo)); rel(0, Math.max(-lo * S + 0.06, 2.05 - hi * S), -0.42); qa.setFromAxisAngle(UP, yaw); k = 4; }
    else { rel(-0.40, Math.max(0.92, -lo * S + 0.12) + Math.sin(t * 1.4) * 0.03, -0.40); qa.setFromEuler(E.set(-0.10 - spd * 0.05, yaw + 0.25, 0.20)); k = 9; }
    if (how !== 'show') S *= z0; vis(how, how === 'show' || how === 'array', how !== 'back' && how !== 'hit', how !== 'hit' && how !== 'back', how === 'back' ? 0.8 : 1); held = how; spread += (1 - spread) * (1 - Math.exp(-dt * 6));
    const a = 1 - Math.exp(-k * dt); if (fresh) { cur.q.copy(qa); cur.s = S; } if (fresh || cur.p.distanceTo(cur.t) > 6 * z0) cur.p.copy(cur.t); cur.p.lerp(cur.t, a); cur.q.slerp(qa, a); cur.s += (S - cur.s) * a; flat += ((how === 'ride' ? 0.35 : 1) - flat) * (fresh ? 1 : a); wide += ((how === 'ride' ? bd.w : 1) - wide) * (fresh ? 1 : a); // 御空時壓扁成劍板，浮空件不穿腳
  }
  /** 揹著時的輕晃：以繫點的加速度推動一個彈簧 */
  function swayStep(dt, at) { if (!(dt > 0)) return; const p = v.copy(at); if (!sway.on) { sway.on = true; sway.p.copy(p); sway.v.set(0, 0, 0); return; } const u = v2.copy(p).sub(sway.p).multiplyScalar(1 / dt), acc = v3.copy(u).sub(sway.v).multiplyScalar(1 / dt).clampLength(0, 25).applyQuaternion(qa.copy(root.q).invert()); sway.p.copy(p); sway.v.lerp(u, 1 - Math.exp(-dt * 14)); const T = e.set(acc.z, 0, -acc.x).multiplyScalar(0.55); sway.w.addScaledVector(sway.a, -80 * dt).addScaledVector(T, dt).multiplyScalar(Math.exp(-7 * dt)); sway.a.addScaledVector(sway.w, dt); if (sway.a.length() > 0.09) sway.a.setLength(0.09); }
  const E = new GX.Euler(0, 0, 0, 'YXZ'); let speed = 0;

  /* ── 對外 ── */
  function mountWeapon(state) {
    const s = weaponState(state); if (!s) { if (W) { W.dispose(); W = null; } if (mount) { mount.dispose(); mount = null; } grasp.side.R.key = grasp.side.L.key = ''; gw = ow = 0; if (anim.over) anim.unlayer(); finish(false); relax(); return; }
    if (!W) { W = createWeapon({ ...s, castShadow, carried: true, plain: !!rig.form?.person }); /* plain：場上的人物在低、中畫質不描兵器的邊，省一萬多面與兩次繪製 */ own.add(W.object, W.sheath); cur.live = false; if (at === 'hand' || at === 'body') shift(0.01); } else W.set(s);
    relax();
  }
  let last = '', near = true, seenLod = -1;
  /** 兵器由外部（例如兵器閣）直接 set() 換掉時，也要跟上架勢與握點 */
  function sync() { if (!W) return; const s = W.state, k = s.id + s.tier; if (k === last) return; seenLod = -1; const first = !last; last = k; grasp.side.R.key = grasp.side.L.key = ''; grasp.side.R.thumb = grasp.side.L.thumb = null; plant = null; if (anim.over) settle(); if (!first) relax(0.3); }
  /** 雙掌齊出時取兩手中間 */
  const mid = (n, o) => (rig.map['L_' + n].getWorldPosition(o), o.add(rig.map['R_' + n].getWorldPosition(v2)).multiplyScalar(0.5));
  const hitInfo = () => { const h = other(SWING[busy]?.[2] || CLIPS[busy]?.hand || 'R'), n = { hand: h === 'B' ? mid('hand', new V3()) : rig.map[h + '_hand'].getWorldPosition(new V3()) }; const a = new V3(), b = new V3(); return edge(a, b) ? { ...n, edge: [a, b], point: a.clone().lerp(b, CLIPS[clip()].at ?? 0.62) } : n; };
  /** 記住刃線最近一幀怎麼動，命中時才知道這一刀是橫的還是直的 */
  const tips = [new V3(), new V3()], cut = { a: new V3(), b: new V3(), v: new V3(), on: false };
  function track(dt) { if (!isAttack(busy) || !(dt > 0) || !edge(cut.a, cut.b)) { cut.on = false; return; } const p = tips[0].copy(cut.a).lerp(cut.b, 0.8).applyMatrix4(M2.copy(object.matrixWorld).invert()); if (cut.on) cut.v.copy(p).sub(tips[1]).divideScalar(dt); else cut.v.set(0, 0, 0); tips[1].copy(p); cut.on = true; }
  /** 刃在角色正面看去的走向（弧度，0 橫、±π/2 直）；直刺沒有走向，算 0 */
  function angle() { const n = clip(), s = SLANT[n]; if (s !== undefined) return s * 0.8; if (CLIPS[n].angle !== undefined) return CLIPS[n].angle; const { x, y, z } = cut.v, l = Math.hypot(x, y); if (!cut.on || l < 1 || l < Math.abs(z) * 0.35) return 0; const t = Math.atan2(y, x); return t > Math.PI / 2 ? t - Math.PI : t < -Math.PI / 2 ? t + Math.PI : t; }
  function edge(a, b) {
    if (!W) return false; if (fist() || (riding && SWING[busy])) { const S = other(SWING[busy]?.[2] || CLIPS[busy]?.hand || 'R'); if (S === 'B') { mid('hand', a); mid('middle2', b); return true; } rig.map[S + '_hand'].getWorldPosition(a); rig.map[S + '_middle2'].getWorldPosition(b); return true; }
    W.object.updateWorldMatrix(true, false); a.set(0, 0, 0).applyMatrix4(W.object.matrixWorld); b.set(0, W.length, 0).applyMatrix4(W.object.matrixWorld); return true;
  }
  anim.events.push((n, t, side) => { const d = { time: t }; if (n === 'step') { d.side = side || 'L'; d.point = rig.map[`${d.side}_foot`].getWorldPosition(new V3()); } if (n === 'attack:hit') Object.assign(d, hitInfo(), { combo, move: clip(), angle: angle() }); emit(n, d); });
  const a = {
    object, fairy, get weapon() { return W; }, get springs() { return fairy.springs; },
    get stance() { return want; }, set stance(s) { to(s); }, setStance: to,
    /** 換這個角色自己的架式：{ idle: 'm_idle_fold', sword_idle: 'm_sword_guard' }，null 還原。只有其他體格有（見 IDLES） */ setMoves(m) { const o = {}; if (rig.form) for (const k in m || {}) if (CLIPS[m[k]]?.as === k) o[k] = m[k]; anim.own = Object.keys(o).length ? o : null; if (!busy) { const n = base(), c = anim.pick(n); if (c !== anim.clip) anim.play(n, { fade: 0.4 }); } return a; },
    /** 拔出／收回／御器。回傳 Promise：動作做完為 true，中途改變主意為 false */
    /** draw(T)：出招途中拔劍時，T 秒內到手 */ draw: (T) => to('drawn', T > 0 ? T : undefined), sheathe: () => to('sheathed'), float: () => to('float'),
    /** 御劍飛行的姿勢與踏劍；高度與速度由遊戲控制 a.object */
    ride(on = !riding) { on = !!on; if (on === riding) return; settle(); riding = on; busy = null; queued = null; loop = 'idle'; if (on) { anim.play('swordfly', { fade: 0.45 }); if (W && !RIDE.has(kind()) && at === 'hand') shift(0.45); } else { if (at !== 'air') shift(0.55); relax(0.4); } emit('ride', { on }); }, get riding() { return riding; },
    /** 播放動作。{ fade, speed, onDone, lift, t0 }：speed 為播放速度；t0 從第幾秒開始播；lift = 0 時躍起不離地，高度由遊戲控制 */
    play,
    /** 出招，連按自動接成三式。{ speed, fade, onDone }：speed 會同時縮短可接招的時間；提早按下會排隊（回傳 false），時間到自動接上，被接掉的那一式不呼叫 onDone */
    attack,
    /** 只用上半身出招，腳步照走（飛行、奔跑、騰空）。{ speed, t0 }；兵器還沒在手時直接到手 */
    layer(n, { speed: k = 1, t0 = 0, onDone } = {}) { if (anim.over && !anim.over.upper) settle(); const c = real(n); return !!CLIPS[c] && anim.layer(c, { speed: k, at: t0, upper: true, onDone }); },
    /** 收掉上半身的出招 */ unlayer() { if (anim.over?.upper) anim.unlayer(); }, get layered() { return anim.over?.upper ? anim.over.c.name : null; },
    /** 兵器立刻到手 */ grip() { want = 'drawn'; if (anim.over && !anim.over.upper) settle(); if (at !== 'hand') hold('hand', 0.18); },
    /** 放棄進行中的單次動作（玩家開始移動時），下一次 play() 直接接上 */ cancel() { busy = null; queued = null; }, get busy() { return busy; }, get busyT() { return busyT; }, get combo() { return combo; }, get swing() { if (upSwing(anim.over)) return true; const s = SWING[busy] || CLIPS[busy]?.swing; return !!s && busyT > s[0] && busyT < s[1]; },
    get holding() { return holds(); }, get drawing() { return !!anim.over; },
    lookAt: (p) => fairy.lookAt(p), setExpression: (n, w) => fairy.setExpression(n, w),
    async setLook(p, o) { if (dead) return a; await fairy.setLook(p, o); return a; }, get look() { return fairy.look; }, set beforeShow(f) { fairy.beforeShow = f; },
    /** 鏡頭離她幾公尺：遠了就改畫較省的那一份（兩份索引早已備好，切換不花時間） */
    distance(d) { const k = near ? (d > 3.4 ? 1 : 0) : d < 3 ? 0 : 1; near = !k; fairy.lod(k); const s = slimmed.n + k * 1e6; if (W && s !== seenLod) { seenLod = s; for (const o of [W.object, W.sheath, mount?.object]) o?.traverse((q) => { if (q.geometry) pickLod(q.geometry, k); }); } },
    /** 裝備暫時染色，見 character.js；不進 look */ setOverlay(c) { if (!dead) fairy.setOverlay(c); },
    /** 換兵器；null 卸下。可只給部分欄位，例如 { tier: 3 } */
    get quiet() { return quiet; }, set quiet(v) { quiet = !!v; },
    async equip(s) { if (dead || s === undefined) return false; const m = s && typeof s === 'object' && !(s.id ?? s.sword) && W ? { ...W.state, ...s } : s; if (m && !weaponState(m)) return false; mountWeapon(m); emit('equip', { weapon: W ? W.state : null }); return true; },
    /** 目前的刃線（世界座標，由護手到尖端）；沒有兵器時回傳 false */
    edge,
    /** 御劍時腳下那把劍的柄端與尖端（世界座標）；沒有踏劍時回傳 false */
    board(a, b) { const X = !riding || !W ? null : RIDE.has(kind()) ? W : mount; if (!X) return false; X.object.updateWorldMatrix(true, false); a.set(0, 0, 0).applyMatrix4(X.object.matrixWorld); b.set(0, X.length, 0).applyMatrix4(X.object.matrixWorld); return true; },
    /** 暫時收起兵器、回到空手動作（換裝時看衣服用） */
    get bare() { return bare; }, set bare(b) { b = !!b; if (b === bare) return; settle(); bare = b; if (!b) { cur.live = false; shift(0.01); } relax(0.3); },
    /** 展示兵器：{ position, quaternion, scale }，傳 null 結束 */
    present(p) { if (!show && p) settle(); if (show && !p) { cur.live = false; shift(0.01); } if (p && W?.worn) W.place(); show = p || null; },
    on(n, f) { if (!subs.has(n)) subs.set(n, new Set()); subs.get(n).add(f); return () => subs.get(n)?.delete(f); }, off(n, f) { subs.get(n)?.delete(f); },
    save() { return JSON.parse(JSON.stringify({ v: 1, look: fairy.look, weapon: W ? W.state : null, stance: want })); },
    update(dt, env) {
      env ||= {}; if (dead) return; object.updateWorldMatrix(true, false); if (!object.matrixWorld.elements.every(Number.isFinite)) return; dt = Number.isFinite(dt) ? clamp(dt, 0, 1 / 15) : 0; const u = env.velocity; speed = u ? (Array.isArray(u) ? Math.hypot(u[0] || 0, u[2] || 0) : Math.hypot(u.x || 0, u.z || 0)) : 0; if (!Number.isFinite(speed)) speed = 0;
      sync(); if (busy) { busyT += dt * anim.speed; if (queued && busyT >= (CANCEL[busy] ?? CLIPS[busy].cancel ?? 0)) attack(queued); } else comboT -= dt; if (shiftNext) { shiftNext = false; shift(0.45); }
      fairy.update(dt, env); place(dt); track(dt);
    },
    /** 量測握持狀況（公尺，已除去身高縮放），供測試與調整：axis 掌心到柄面、gap 各指離柄最近處（負＝陷入）、off 副手同樣兩項 */
    inspect() {
      if (!W || fist()) return null; rig.root.updateWorldMatrix(true, true); W.object.updateWorldMatrix(true, false); rootNow(); const g = G0(), M = new GX.Matrix4().copy(W.object.matrixWorld).invert(), k = g.S, at = (b, x, y, z) => new V3(x, y, z).applyMatrix4(b.matrixWorld).applyMatrix4(M), one = (s) => {
        const p = s.palmAt(0.013), c = at(rig.map[`${s.S}_hand`], p.x * s.g, p.y, p.z), J = s.J.map((q, i) => s.fin[i].map((b, n) => { const e = q[n + 1].clone().sub(q[n]); return [0.5, 1].map((f) => { const w = at(b, e.x * f * s.g, e.y * f, e.z * f), r = s.rf[i]; return g.dist(w.x, w.y, w.z) * k - (r[n] + (r[n + 1] - r[n]) * f); }); }).flat()); return { palm: g.dist(c.x, c.y, c.z) * k, y: c.y, deep: Math.min(...J.flat()), touch: J.map((q) => Math.min(...q)) }; };
      return { holding: holds(), meet, grip: gw, off: ow, main: one(grasp.side[MA]), other: one(grasp.side[OF]), low: g.lo };
    },
    /** 傳送、切換場景後呼叫：衣髮重新垂好，兵器與腳步不從舊位置飛過來 */
    reset() { fairy.springs.reset(); anim.foot.reset(); sway.on = cut.on = false; sway.a.set(0, 0, 0); sway.w.set(0, 0, 0); plant = null; cur.live = false; },
    /** 姿勢出錯後重來：動作、衣髮、手與兵器都從乾淨的狀態開始 */
    heal() { busy = queued = null; anim.heal(); freed.on = eased.on = false; grab = null; lean = slide = gw = ow = sit = 0; glide = null; off.t = 9; off.fresh = false; finish(false); a.reset(); },
    /** 直接移到世界座標 position（[x, y, z] 或向量），yaw 為朝向；a.object 的父節點須沒有旋轉縮放 */
    teleport(p, yaw) { if (Array.isArray(p)) object.position.fromArray(p); else if (p) object.position.copy(p); if (yaw !== undefined) object.rotation.y = yaw; object.updateMatrixWorld(true); a.reset(); },
    /** 手掌的世界座標（side：'L'／'R'），空手也有 */
    /** 一根骨頭現在的世界矩陣（16 個數，欄為主）；沒有這根就是 null。外面要把東西綁在身上用 */
    bone(name) { const b = rig.map[name]; return b ? b.matrixWorld.elements : null; },
    hand(side = 'R', out = new V3()) { return rig.map[`${side}_hand`].getWorldPosition(out).lerp(rig.map[`${side}_middle2`].getWorldPosition(v2), 0.5); },
    /** 全部網格與用途：[{ mesh, role }]，role 見 meshRole()。換裝、換兵器後要重新取 */
    meshes() { const l = []; object.traverse((o) => { if (o.isMesh || o.isPoints) l.push({ mesh: o, role: meshRole(o) }); }); return l; },
    /** 目前踩著或懸著的那一件（拳套御空時是坐騎兵器），供飛行尾跡 */
    get mount() { return riding && W ? (RIDE.has(kind()) ? W : mount) : null; },
    dispose() { if (dead) return; dead = true; finish(false); subs.clear(); anim.hands = null; fairy.springs.setProp(); W?.dispose(); mount?.dispose(); W = mount = null; fairy.dispose(); object.removeFromParent(); },
  };
  addMoves(); mountWeapon(weapon); anim.play(real('idle'), { fade: 0 }); return a;
}
let moved = false; function addMoves() { if (moved) return; moved = true; for (const [k, l] of Object.entries(MOVES)) addClips(Object.fromEntries(l.map((c, i) => [c.name || `${k}_attack${i + 1}`, c]))); }
function rotVec(q, out) { const s = q.w < 0 ? -1 : 1, l = Math.hypot(q.x, q.y, q.z), a = 2 * Math.atan2(l, q.w * s); return l < 1e-8 ? out.set(0, 0, 0) : out.set(q.x, q.y, q.z).multiplyScalar(s * a / l); }
