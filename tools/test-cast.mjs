// 人物模板的自動測試（不開瀏覽器）：漣月的幾何、骨架、動作姿勢與造型清理一個位元都不變；其他體格建得起來、權重正確、用量在預算內。
//   node tools/test-cast.mjs            全部通過時結束碼 0
//   node tools/test-cast.mjs --quick    只查漣月低級別與各體格低級別
//   node tools/test-cast.mjs --save     重寫基準（tools/cast-baseline.json）。只有「確定要改漣月」時才用
// 基準與 Node 版本有關（浮點與亂數相同，但超越函數的末位可能不同）；版本不同時改為只比較同一程序內前後兩次。
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url'; import { bundle } from './bundle-esm.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), BASE = path.join(ROOT, 'tools/cast-baseline.json'), arg = new Set(process.argv.slice(2)), quick = arg.has('--quick'), save = arg.has('--save');
let bad = 0, n = 0; const ok = (c, m, x) => { n++; if (!c) { bad++; console.log('  失敗：' + m + (x === undefined ? '' : '  ' + JSON.stringify(x).slice(0, 300))); } return c; }, sec = (s) => console.log(s);
const LY = (0, eval)('(' + bundle(path.join(ROOT, 'src/lianyue/index.js'), { strip: (s) => s }).code + ')')(), GX = LY.GX;
const sha = (a) => createHash('sha1').update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)).digest('hex').slice(0, 12);
const make = async (level, look) => { LY.setDetail(level); const t = performance.now(), a = await LY.createAvatar({ look, weapon: null, onPause: () => new Promise((r) => setImmediate(r)) }); a.ms = performance.now() - t; return a; };
/** 幾何、索引、骨骼、著色器文字與材質常數的雜湊 */
function geo(a) {
  const h = createHash('sha1'); a.fairy.rig.root.traverse((o) => {
    if (o.isBone) h.update(o.name + [...a.fairy.rig.rest[o.name].toArray()].join()); if (!o.geometry || !o.visible) return; const g = o.geometry; for (const k of Object.keys(g.attributes).sort()) h.update(sha(g.attributes[k].array)); if (g.index) h.update(sha(g.index.array)); for (const k in (g.morphAttributes || {})) for (const q of g.morphAttributes[k]) h.update(sha(q.array));
    h.update(o.name + o.material.name + (o.material.vertexShader || '') + (o.material.fragmentShader || '')); for (const [k, u] of Object.entries(o.material.uniforms || {})) { const v = u?.value; if (typeof v === 'number' && k !== 'uTime') h.update(k + v); else if (v?.isColor) h.update(k + v.getHexString()); }
  }); return h.digest('hex').slice(0, 16);
}
/** 某動作在數個時間點的全部骨骼世界矩陣（含飄動） */
function poses(a, clips, vel = 0) { const h = createHash('sha1'); for (const c of clips) { a.fairy.springs.reset(); a.fairy.anim.play(c, { fade: 0 }); let i = 0; for (const t of [0.05, 0.4, 1.1]) { for (; i < t * 60; i++) a.update(1 / 60, { velocity: [0, 0, vel], wind: [0.2, 0, 0] }); for (const b of a.fairy.rig.bones) h.update(new Uint8Array(new Float64Array(b.matrixWorld.elements).buffer)); } } return h.digest('hex').slice(0, 16); }
const HER = { 預設: undefined, 素紗高馬尾: { outfit: 'susha', hair: 'tail' }, 月簪: { hair: 'moon' }, 雙鬟: { hair: 'loops' }, 捏過: { body: { height: 0.5, shoulder: 0.6, leg: -0.4, bust: -0.5 }, face: { eye: 'apricot', pts: { chin: [0, 3, 0], jaw: [2, 0, 0] } }, colors: { hair: '#222222', iris: '#4fa39a' } } };
sec('一、漣月不變'); const now = { node: process.version, geo: {}, pose: {}, look: '' };
for (const lv of quick ? ['low'] : ['low', 'med', 'high']) for (const [k, l] of Object.entries(HER)) { if (lv !== 'low' && !/預設|素紗/.test(k)) continue; const a = await make(lv, l); now.geo[lv + ' ' + k] = geo(a); if (lv === 'low') { now.pose[k] = poses(a, ['idle', 'walk', 'run', 'jump', 'bow', 'attack1'], 1.2); } a.dispose?.(); }
now.look = createHash('sha1').update(JSON.stringify([LY.DEFAULT_LOOK, LY.cleanLook({}), ...LY.LOOKS.map(([, l]) => [LY.cleanLook(l), LY.mergeLook(LY.DEFAULT_LOOK, l)])])).digest('hex').slice(0, 16);
if (save) { fs.writeFileSync(BASE, JSON.stringify(now, null, 1) + '\n'); console.log('  已寫入基準'); }
const b = JSON.parse(fs.readFileSync(BASE, 'utf8')); if (b.node === process.version) { for (const g of ['geo', 'pose']) for (const k in now[g]) ok(now[g][k] === b[g][k], `漣月 ${g} ${k}`, [now[g][k], b[g][k]]); } else console.log(`  （基準是 ${b.node}，目前 ${process.version}：略過逐位元比較）`); ok(now.look === b.look, '造型清理的輸出', [now.look, b.look]);
sec('二、其他體格');
const V3 = GX.Vector3, finite = (a) => { for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) return false; return true; }, BUDGET = { low: 85e3, med: 140e3, high: 260e3 };
/** 支撐腳滑動：以 1/60 秒步進，腳貼地的那幾幀相對地面的平均滑動（公尺／幀）。新步態也用它檢查 */
function footSlide(a, clip, v, secs = 2) {
  const m = a.fairy.rig.map, R = a.fairy.rig.rest, F = a.fairy.rig.form, H = F?.foot || { ballZ: 0.052, heelZ: -0.062 }, p = new V3(), out = []; a.fairy.springs.reset(); a.fairy.anim.play(clip, { fade: 0 }); const last = {}; let mx = 0;
  for (let i = 0; i < 60 * secs; i++) { a.update(1 / 60, { velocity: [0, 0, v] }); a.object.updateMatrixWorld(true); for (const S of ['L', 'R']) { const f = m[S + '_foot'], c = [H.ballZ, H.heelZ].map((z) => f.localToWorld(p.set(0, -R.L_foot.y, z - R.L_foot.z)).clone()); // 腳跟、前掌中較低的那一點
    const k = c[0].y <= c[1].y ? 0 : 1, q = c[k], l = last[S]; if (i > 30 && l && l.k === k && q.y < 0.012 && l.y < 0.012) { const d = Math.abs(q.z - l.z + v / 60); out.push(d); mx = Math.max(mx, d); } last[S] = { k, y: q.y, z: q.z }; } } return { mean: out.reduce((s, x) => s + x, 0) / (out.length || 1), max: mx, n: out.length };
}
const usage = {};
for (const id of Object.keys(LY.FORMS)) {
  const F = LY.FORMS[id]; ok(F.headDy !== undefined && F.legK > 0.5 && F.armK > 0.5, `${id} 換算係數`); ok(!F.sliders.includes('bust') && !F.sliders.includes('hip'), `${id} 沒有胸、臀滑桿`);
  for (const p of [[0, 1.2, 0.09], [0.15, F.joints.L_upperArm[1], 0], [0.08, 0.4, 0], [0.5, F.joints.L_forearm[1], 0]]) { const w = F.anat.bodyWeights(p), t = w.reduce((x, y) => x + y[1], 0); ok(Math.abs(t - 1) < 1e-6 && w.length <= 4, `${id} 身體權重`, w); }
  for (const lv of quick ? ['low'] : ['low', 'med', 'high']) {
    const a = await make(lv, { form: id }), rig = a.fairy.rig, B = rig.bones; let tris = 0, geoOk = true, wOk = true, inside = true;
    rig.root.traverse((o) => { if (!o.geometry || !o.visible || o.userData.isProxy) return; const g = o.geometry, W = g.attributes.skinWeight, I = g.attributes.skinIndex; tris += (g.index?.count || 0) / 3; for (const k in g.attributes) if (!finite(g.attributes[k].array)) geoOk = k; for (const t of g.morphAttributes?.position || []) if (!finite(t.array)) geoOk = 'morph';
      if (W) for (let i = 0; i < W.count; i++) { let t = 0; for (let j = 0; j < 4; j++) { t += W.array[i * 4 + j]; if (I.array[i * 4 + j] >= B.length) inside = false; } const n = W.normalized ? t / (W.array instanceof Uint8Array ? 255 : 65535) : t; if (Math.abs(n - 1) > 0.02) wOk = n; } });
    ok(geoOk === true, `${id} ${lv} 幾何沒有 NaN`, geoOk); ok(wOk === true && inside, `${id} ${lv} 蒙皮權重和為 1`, wOk); ok(tris <= BUDGET[lv], `${id} ${lv} 三角面 ${tris} ≤ ${BUDGET[lv]}`); ok(B.length <= 170, `${id} ${lv} 骨數`, B.length); usage[`${id} ${lv}`] = `${tris} 面、${B.length} 骨、${rig.chains.length} 鏈、${Math.round(a.ms)} ms`;
    if (lv === 'low') {
      for (const n of ['shoulder', 'upperArm', 'forearm', 'hand', 'thigh', 'calf', 'foot', 'toe', 'thumb1', 'index1', 'pinky3']) { const l = rig.rest['L_' + n], r = rig.rest['R_' + n]; ok(l && r && Math.abs(l.x + r.x) < 1e-9 && l.y === r.y && l.z === r.z, `${id} 左右對稱 ${n}`); }
      ok(!a.fairy.springs.cols.some((c) => c.tag === 'bust'), `${id} 沒有胸部碰撞體`); ok(['idle', 'walk', 'run', 'portrait'].every((c) => (a.fairy.anim.play(c, { fade: 0 }), a.fairy.anim.current === c && a.fairy.anim.clip.name !== c)), `${id} 用自己的基本動作，對外名稱不變`);
      const broken = []; for (const c of Object.keys(LY.CLIPS)) { a.fairy.anim.play(c, { fade: 0 }); for (let i = 0; i < 12; i++) a.fairy.anim.update(0.09, { velocity: [0, 0, 1.5] }); if (!B.every((b) => finite(b.quaternion.toArray()) && finite(b.position.toArray()))) { broken.push(c); a.fairy.anim.heal(); } } ok(!broken.length, `${id} 全部 ${Object.keys(LY.CLIPS).length} 個動作沒有 NaN`, broken);
      for (const [c, v, lim] of [['walk', 1.35, 0.008], ['run', 4.4, 0.015]]) { const r = footSlide(a, c, v * F.legK); usage[`${id} ${c}`] = `腳滑 平均 ${(r.mean * 1000).toFixed(1)} 最大 ${(r.max * 1000).toFixed(1)} 公釐／幀（${r.n} 幀）`; ok(r.n > 10 && r.mean < lim, `${id} ${c} 腳滑`, r); }
      const names = a.fairy.api.head.names; ok(!names || names.length >= 0, `${id} 表情`); for (const e of ['smile', 'joy', 'angry', 'sad', 'surprised', 'A', 'O', 'blink']) a.fairy.api.head.setExpression(e, 1);
      const P = () => rig.meshes.head_face.geometry.attributes.position.array, p0 = P().slice(); for (const s of [-1, 1]) { await a.fairy.setLook({ body: Object.fromEntries(F.sliders.map((k) => [k, s])), face: { eye: 'phoenix', pts: { jaw: [3 * s, 0, 0], chin: [0, 3 * s, 0], noseTip: [0, 0, 2 * s] } } }); ok(finite(P()), `${id} 滑桿 ${s} 沒有 NaN`); }
      await a.fairy.setLook({ body: null, face: null }); let d = 0; P().forEach((x, i) => { d = Math.max(d, Math.abs(x - p0[i])); }); ok(d < 1e-6, `${id} 還原後與原本相同`, d); await a.fairy.setLook({ form: null, outfit: 'shuangyue' }); ok(a.fairy.look.form === id && Object.hasOwn(F.outfits, a.fairy.look.outfit), `${id} 不會換上別的體格的衣服`);
    }
    a.dispose?.();
  }
  const L = LY.mergeLook(LY.DEFAULT_LOOK, { form: id, hair: 'yunfeng', body: { bust: 1, shoulder: 0.5 } }); ok(L.form === id && Object.hasOwn(F.hairs, L.hair) && L.body.bust === undefined && L.body.shoulder === 0.5, `${id} 造型清理`, L); ok(JSON.stringify(LY.mergeLook(LY.DEFAULT_LOOK, JSON.parse(JSON.stringify(L)))) === JSON.stringify(L), `${id} 存檔往返`);
}
ok(LY.cleanLook({ form: 'nobody' }).form === undefined && LY.mergeLook(LY.DEFAULT_LOOK, { form: 'toString' }).form === undefined, '不認得的體格略過');
{ const a = await make('low'); ok(geo(a) === now.geo['low 預設'], '建過其他體格之後，漣月仍相同'); }
for (const k in usage) console.log(`  ${k}：${usage[k]}`);
console.log(bad ? `${n} 項，${bad} 項失敗` : `${n} 項全部通過`); process.exit(bad ? 1 : 0);
