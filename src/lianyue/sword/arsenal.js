// 兵器外層：一般兵器就是一把；拳套是左右一對，可獨立展示，也可綁在角色手上。介面與 createSword 相同。
import * as GX from '../gl/index.js';
import { createSword, SWORDS } from './index.js';

/* 拳套座標系（左手）：原點＝手腕，+Y 指向指尖，+Z 手背，+X 拇指側。換到角色靜止座標：x→Z、y→±X、z→Y */
const M = [1, -1].map((s) => new GX.Matrix4().set(0, s, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1));

export function createWeapon(opt) {
  const a = createSword(opt), b = createSword({ ...a.state, castShadow: opt?.castShadow }), object = new GX.Group(); object.name = 'weapon'; object.add(a.object, b.object);
  const tmp = new GX.Vector3(), pair = () => a.cat === 'quan';
  let worn = null, job = null;
  /** 展示時的兩手位置：左手在左、右手鏡射在右，拇指相對 */
  function place() {
    b.object.visible = pair();
    for (const [i, s] of [a, b].entries()) { const o = s.object; o.matrixAutoUpdate = true; o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1); if (pair()) { o.position.x = i ? 0.075 : -0.075; o.scale.x = i ? -1 : 1; } s.bind(null); }
    worn = null;
  }
  const W = [new GX.Matrix4(), new GX.Matrix4()], T = new GX.Matrix4(), U = new GX.Matrix4();
  /** 綁到手上：每幀在骨架更新後呼叫 */
  function wear(rig) {
    worn = rig; b.object.visible = true; object.updateWorldMatrix(true, false); U.copy(object.matrixWorld).invert();
    for (const [i, s] of [a, b].entries()) {
      const S = i ? 'R_' : 'L_', wrist = (rig.rest0?.[S + 'hand'] || rig.rest[S + 'hand']), hk = rig.form?.handK || 1, k = [hk, hk, hk]; // k：體型調整對手臂粗細、長短的縮放，手套跟著放大
      if (rig.warp) { const w0 = wrist.toArray(), p0 = [0, 0, 0], p1 = [0, 0, 0]; rig.warp.arm(...w0, p0); for (let j = 0; j < 3; j++) { const d = w0.slice(); d[j] += 0.002; rig.warp.arm(...d, p1); k[j] = (p1[j] - p0[j]) / 0.002 * hk; } }
      const get = (bone) => { const n = S + bone, rest = rig.rest0?.[n] || rig.rest[n]; rig.map[n].updateWorldMatrix(true, false); return W[i].clone().copy(rig.map[n].matrixWorld).multiply(T.makeScale(...k)).multiply(T.makeTranslation(tmp.copy(wrist).sub(rest).x, tmp.y, tmp.z)).multiply(M[i]); };
      s.object.matrixAutoUpdate = false; s.object.matrix.multiplyMatrices(U, get('hand')); /* 手的姿態是世界座標，要換到掛載節點底下，角色走到哪都戴得住 */ s.object.matrixWorldNeedsUpdate = true; s.bind(get);
    }
  }
  const sync = () => { b.set(a.state); };
  place();
  const api = {
    object, get uniforms() { return a.uniforms; }, get state() { return a.state; }, get length() { return a.length; }, get min() { return a.min; }, get max() { return a.max; }, get cat() { return a.cat; }, get grip() { return a.grip; }, get sheath() { return a.sheath; }, get sheathInfo() { return a.sheathInfo; }, get dressed() { return a.dressed; }, dress: (h) => a.dress(h), setCase: (k) => a.setCase(k), setTuck: (k) => a.setTuck(k), setStill: (k) => a.setStill(k), get tuck() { return a.tuck; }, setReveal: (y) => a.setReveal(y), get pair() { return pair(); }, get worn() { return !!worn; }, get busy() { return a.busy; },
    get stats() { const x = a.stats, y = pair() ? b.stats : { tris: 0, draws: 0 }; return { tris: x.tris + y.tris, draws: x.draws + y.draws, sheath: x.sheath }; },
    fx: { vis: a.fx.vis, get beam() { return a.fx.beam; }, get shock() { return a.fx.shock; }, place() { Object.assign(b.fx.vis, a.fx.vis); a.fx.place(); b.fx.place(); } },
    set(patch) { job = null; const before = pair(); a.set(patch); sync(); if (pair() !== before || !worn) place(); return api; },
    upgrade(to, o) { if (!pair()) return a.upgrade(to, o); if (job) return Promise.resolve(false); const p = job = Promise.all([a.upgrade(to, o), b.upgrade(to)]).then(([r]) => { if (job !== p) return false; job = null; sync(); return r; }); return p; },
    setOpen(k) { a.setOpen(k); b.setOpen(k); }, setPower(k) { a.setPower(k); b.setPower(k); }, setCalm(q) { a.setCalm(q); b.setCalm(q); }, setSpread(k) { a.setSpread(k); b.setSpread(k); },
    place, wear,
    update(dt) { a.update(dt); if (pair()) b.update(dt); },
    dispose() { object.removeFromParent(); a.dispose(); b.dispose(); },
  };
  return api;
}
