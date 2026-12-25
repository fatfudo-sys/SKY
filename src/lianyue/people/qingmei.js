// 青梅竹馬（男女共用的兩樣信物）：七歲削的小木劍、從頭戴到尾的藍頭帶；還有兩人同款的佩劍「同行」（太素劍形，佩在腰間，才能和小木劍並排）。
//   woodSword(ctx, T, { id, at, dir })　T：makeTailor／modes 的工具組。at 握點、dir 劍尖方向（漣月的公尺，form.fromHer 換算）
//   headband(h, ctx, T, { y0, y1, w, tails })　在 compose() 的 back.build(h, ctx, T) 裡呼叫；y0 額前、y1 腦後的高（頭部座標），w 半寬，tails 兩條尾巴的長
import { DESIGNS } from '../sword/forge.js';

/** 一塊柴削出來的小木劍：刃口不齊、尖端偏一點，刀痕還在；藍布條（和頭帶同一塊）纏的柄。只有一片板、一根橫木，全身約六百面 */
export function woodSword(ctx, T, { id, at = [0.168, 0.968, 0.150], dir = [0.24, -0.44, -0.865] }) {
  const { GX, rig, kit, canvasTex } = ctx, { lerp } = kit, V = (...p) => new GX.Vector3(...p), y = V(...dir).normalize(), x = V(0, 1, 0).addScaledVector(y, -y.y).normalize(), z = x.clone().cross(y), M = new GX.Matrix4().makeBasis(x, y, z), p = [0, 0, 0]; ctx.form.fromHer(...at, p); M.setPosition(...p);
  const wood = ctx.toon({ name: `${id}_mujian`, kind: 'cloth', tint: false, color: '#ffffff', recv: 0.3, rim: 0.1, line: '#5a3a22', shade: '#d9b7a0', shade2: '#bf957e', map: canvasTex(64, 512, (c, w, h) => { c.fillStyle = '#cf9f68'; c.fillRect(0, 0, w, h); const r = kit.rng(7); for (let i = 0; i < 26; i++) { const u = r() * w, k = 3 * r(); c.strokeStyle = `rgba(${r() > 0.5 ? '150,98,52' : '236,200,148'},.45)`; c.lineWidth = 0.8 + 1.6 * r(); c.beginPath(); for (let j = 0; j <= 16; j++) c.lineTo(u + k * Math.sin(j * 0.7 + i), j / 16 * h); c.stroke(); }
    c.fillStyle = 'rgba(112,68,34,.75)'; c.beginPath(); c.ellipse(w * 0.62, h * 0.44, 6, 13, 0.2, 0, 7); c.fill(); c.strokeStyle = '#6d4322'; c.lineWidth = 3.4; c.lineCap = 'round'; for (const L of [[[20, 180], [42, 180]], [[31, 164], [31, 214]], [[31, 186], [18, 208]], [[31, 186], [45, 210]], [[22, 300], [42, 292]], [[22, 312], [42, 304]]]) { c.beginPath(); L.forEach((q) => c.lineTo(...q)); c.stroke(); } }) }); // 刀尖歪歪刻的一個「木」字，兩道槓是兩個人
  const cloth = T.dawnMat('band', { color: '#4c5f9a' }), G = [], put = (g, m, name) => { g.applyMatrix4(M); rig.add(g, m, { name: `${id}_${name}`, skin: 'hips', outlineScale: 0.8, lod: 0.35 }); }, uv = (g, l, w) => { const A = g.attributes, P = A.position; g.setAttribute('uv', new GX.Float32BufferAttribute(Float32Array.from({ length: P.count * 2 }, (_, i) => (i % 2 ? (P.getY(i >> 1) + 0.12) / l : 0.5 + P.getX(i >> 1) / w)), 2)); return g; };
  const L = 0.330, half = (t, s) => 0.0165 * (1 - 0.16 * t) * (t > 0.86 ? Math.cos((t - 0.86) / 0.14 * 1.5) ** 0.7 : 1) + 0.0009 * Math.sin(t * 23 + s * 2) * (1 - t), side = (s) => Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [s * half(t, s) + 0.003 * t * t, -0.004 + L * t]; });
  G.push(uv(kit.plate([...side(1), ...side(-1).reverse()], 0.0095, 0.0030, { bevelSegments: 1 }), 0.46, 0.036));
  G.push(uv(kit.plate([[-0.046, -0.008], [0.043, -0.0065], [0.0455, 0.0065], [-0.043, 0.0075]], 0.0150, 0.0030, { bevelSegments: 1 }), 0.46, 0.1)); G.push(uv(kit.lathe([[0.0001, -0.119], [0.0115, -0.117], [0.0145, -0.108], [0.0110, -0.099], [0.0095, -0.094]], [0, 0, 0], 12), 0.46, 0.06)); put(kit.merge(G), wood, 'mujian');
  const w = kit.lathe([...Array.from({ length: 13 }, (_, i) => [0.0098 + 0.0020 * (i % 2), lerp(-0.096, -0.008, i / 12)])], [0, 0, 0], 12), tail = (a, l, e) => kit.ribbon(kit.curve([[0.010, -0.014, 0.004], [0.020, -0.020, 0.012 + a], [0.012 - l * 0.6, -0.028 + e, 0.016 + a], [0.004 - l, -0.030 + e * 1.6, 0.012 + a]]), [0, 1, 0.2], (t) => 0.0055 * (0.7 + 0.5 * t), { segs: 8, nu: 2, thickness: 0.0010 }); // 柄上的布條、垂下的兩截布頭
  const loop = (yy) => kit.tube(kit.curve(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.2832; return [Math.cos(a) * 0.0205, yy + 0.003 * Math.sin(a), Math.sin(a) * 0.0095]; }), true), 0.0024, { segs: 16, radial: 5, closed: true }), hang = (yy) => kit.tube(kit.curve([[0.018, yy, 0], [0.045, yy + 0.003, -0.012], [0.072, yy + 0.012, -0.020]]), 0.0022, { segs: 5, radial: 5 });
  put(kit.merge([w, tail(0, 0.065, 0), tail(0.004, 0.048, 0.008), loop(0.030), hang(0.030), loop(0.190), hang(0.190)]), cloth, 'mjband'); 
}

/** 藍頭帶：橫過額前（在髮際下、瀏海後），繞到腦後打結，兩條長尾 */
export function headband(h, ctx, T, { y0 = 1.5985, y1 = 1.574, w = 0.0088, tails = [0.36, 0.29], x = 0.030, out = 0.0180, loops = 0.020, ramp = [0.20, 0.44] } = {}) {
  const { V } = h, { kit } = ctx, { lerp, smooth } = kit, P = (u, v) => { const a = (u - 0.5) * 2 * Math.PI, k = Math.abs(a) / Math.PI; return h.ringAt(a, lerp(y0, y1, smooth(0.10, 0.92, k)) + (2 * v - 1) * w, lerp(0.0034, out, smooth(...ramp, k)) + 0.0012 * (1 - (2 * v - 1) ** 2)).p; };
  T.cloth(kit.grid(P, 60, 3, { closedU: true })); const o = P(0, 0.5), n = V(0, 0.1, -1), k = kit.bead([0, 0, 0], 1, 10); k.scale(0.0105, 0.0120, 0.0085); T.cloth(kit.place(k, o.clone().addScaledVector(n, 0.004), n));
  if (loops) T.bow(o.clone().addScaledVector(n, 0.004), n, loops, { tails: 0.030 });
  tails.forEach((l, i) => { const s = i ? -1 : 1, z = -0.150; h.ribbon(`hb${i}`, [o.clone().add(V(0, 0, -0.006)), V(o.x + x * 0.4 * s, o.y - 0.012, o.z - 0.022), V(x * s, o.y - l * 0.35, z), V(x * 1.35 * s, o.y - l * 0.68, z), V(x * 1.6 * s, o.y - l, z)], 0.0088, { segs: 4, m: T.band(), sway: 0.30 }); });
}

/** 佩劍「同行」：樣子是最樸素的太素劍，靛藍漆鞘，佩在腰間、由腰間拔出（才能和小木劍並排） */
export const TONGXING = { name: '同行', cat: 'jian', kind: '佩劍', steps: ['素鐵直刃、靛藍漆鞘', '', '', '', ''], hold: { carry: 'hip', draw: 'swordhip' }, own: 'bond', design: (t) => Object.assign(DESIGNS.taisu(t), { style: { skin: [['lacquer', '#3f5f8a']], metal: ['silver'], n: 2.4, deco: 'cloud', wrap: ['silk', '#6f859c'] } }) };
