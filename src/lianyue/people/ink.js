// 墨：會自己淡掉的墨點與筆跡（墨長老走過的地方、雲嵐真人的指尖）。每一塊掛一根自己的骨，用世界座標定住，縮小就是淡去；一個人多畫一次。
import * as GX from '../gl/index.js';
const { sin, cos, PI, min, max } = Math;
/** 一灘墨：不圓的邊、旁邊濺出兩三點；平放在地上，厚 1 公釐 */
function splat(kit, seed, r) { const R = kit.rng(seed), G = [], blob = (x, z, k, n) => { const p = [R() * 6, R() * 6, R() * 6]; G.push(kit.grid((u, v) => { const a = u * 2 * PI, q = k * max(0.001, 1 - v) * (1 + 0.16 * sin(a * 2 + p[0]) + 0.10 * sin(a * 3 + p[1]) + 0.07 * sin(a * 5 + p[2])); return [x + cos(a) * q, 0.0012 * min(1, v * 3), z + sin(a) * q]; }, n, 2, { closedU: true, flip: true })); }; blob(0, 0, r, 20); for (let i = 0; i < 4; i++) { const a = R() * 6.3, d = r * (1.35 + 0.8 * R()); blob(cos(a) * d, sin(a) * d, r * (0.10 + 0.16 * R()), 8); } return kit.merge(G); }
/** n 塊墨。回傳 drop(世界座標, 秒數)。at 是靜止時藏的位置（縮成 0） */
export function inkDots(ctx, { name, n, r, mat }) {
  const { rig, kit } = ctx, B = [], life = [], pos = [], m = new GX.Matrix4(), q = new GX.Quaternion(), s = new GX.Vector3(), t = new GX.Vector3(); let next = 0;
  for (let i = 0; i < n; i++) { const b = rig.bone(`${name}${i}`, null, [0, 0, 0]); b.scale.setScalar(0.0001); B.push(b); life.push(0); pos.push(new GX.Vector3()); rig.add(splat(kit, 31 + i * 7, r * (0.80 + 0.35 * ((i * 5) % 3) / 2)), mat, { name: `${name}_dot`, skin: `${name}${i}`, outline: false, cast: false, lod: 0.3 }); }
  rig.updaters.push((dt) => { let on = false; for (let i = 0; i < n; i++) if (life[i] > 0) on = true; if (!on) return; m.copy(rig.root.matrixWorld).invert(); m.decompose(t, q, s); for (let i = 0; i < n; i++) { const b = B[i]; if (life[i] <= 0) continue; life[i] = max(0, life[i] - dt * 0.42); const l = life[i], k = min(1, (1 - l) * 9) * Math.pow(min(1, l * 1.5), 0.7); b.position.copy(pos[i]).applyMatrix4(m); b.quaternion.copy(q); b.scale.setScalar(max(0.0001, k)); } });
  return (p) => { pos[next].copy(p); life[next] = 1; next = (next + 1) % n; };
}
/** 指尖（bone：手指的末節骨）拖出的一筆：n 節的帶子，每節一根骨，記著指尖走過的地方；on() 是不是正在畫 */
export function inkTrail(ctx, { name, n = 14, r, mat, bone, on }) {
  const { rig, kit } = ctx, B = [], H = [], m = new GX.Matrix4(), v = new GX.Vector3(); let acc = 0, k = 0;
  for (let i = 0; i < n; i++) { const b = rig.bone(`${name}${i}`, null, [(i % 2) * 0.02, 0, i * 0.02]); b.scale.setScalar(0.0001); B.push(b); H.push(new GX.Vector3()); }
  /* 綁定時排成鋸齒：排成一直線會被減面收掉 */ const g = kit.grid((u, j) => { const i = Math.round(j * (n - 1)); return [cos(u * 2 * PI) * r + (i % 2) * 0.02, sin(u * 2 * PI) * r, i * 0.02 + j * 1e-4]; }, 6, n - 1, { closedU: true }), U = g.attributes.uv, row = Array.from({ length: U.count }, (_, i) => Math.round(U.getY(i) * (n - 1)));
  rig.add(g, mat, { name: `${name}_line`, skin: (p, i) => [[`${name}${row[i]}`, 1]], outline: false, cast: false, solo: true, lod: 0.01 });
  rig.updaters.push((dt) => { const w = on() ? 1 : 0; if (!w && k < 0.004) { if (k) { k = 0; for (const b of B) b.scale.setScalar(0.0001); } return; } const tip = rig.map[bone]; if (!tip) return; tip.localToWorld(v.copy(tip.position).multiplyScalar(0.95)); /* 末節骨再往前一節就是指尖 */ if (k === 0) for (const h of H) h.copy(v); k += (w - k) * (1 - Math.exp(-dt * (w ? 6 : 1.6))); acc += dt; H[0].copy(v); while (acc > 0.075) { acc -= 0.075; for (let i = n - 1; i > 0; i--) H[i].copy(H[i - 1]); } const f = acc / 0.075;
    m.copy(rig.root.matrixWorld).invert(); for (let i = 0; i < n; i++) { const b = B[i]; b.position.copy(H[i]); if (i && i < n - 1) b.position.lerp(H[i - 1], 0).lerp(H[i + 1], 0); b.position.applyMatrix4(m); const t = (i + (i ? f : 0)) / n; b.scale.setScalar(max(0.0001, k * Math.pow(max(0, 1 - t * 1.12), 0.9) * (0.75 + 0.25 * sin(i * 1.3)))); } });
}
