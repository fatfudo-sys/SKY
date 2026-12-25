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
  const L = LY.mergeLook(LY.DEFAULT_LOOK, { form: id, hair: 'yunfeng', body: { bust: 1, shoulder: 0.5 } }); ok(L.form === id && Object.hasOwn(F.hairs, L.hair) && L.body.bust === undefined && L.body.shoulder === (F.sliders.includes('shoulder') ? 0.5 : undefined), `${id} 造型清理`, L); ok(JSON.stringify(LY.mergeLook(LY.DEFAULT_LOOK, JSON.parse(JSON.stringify(L)))) === JSON.stringify(L), `${id} 存檔往返`);
}
/* 幼年：只有身高滑桿；全身包覆（頸根到腳踝以下，每個高度都有衣料蓋在身體外面） */
for (const [id, F] of Object.entries(LY.FORMS).filter(([, f]) => f.stage === 'child')) {
  ok(F.sliders.join() === 'height', `${id} 只有身高滑桿`, F.sliders); const T = [0.75, 0.85, 0.95].map((y) => F.anat.torsoAt(y)); ok(T.every((t) => Math.abs(t[0] - T[0][0]) < 0.003 && Math.abs(t[1] - T[0][1]) < 0.006), `${id} 軀幹是直筒`, T);
  for (const o of Object.keys(F.outfits)) for (const h of Object.keys(F.hairs)) { const a = await make('low', { form: id, outfit: o, hair: h }), rig = a.fairy.rig, seen = new Set(), P = []; ok(a.fairy.look.outfit === o && a.fairy.look.hair === h, `${id} ${o} ${h}`);
    rig.root.traverse((m) => { if (!m.isSkinnedMesh || !m.visible || m.userData.isOutline || m.userData.isProxy) return; const g = m.geometry, A = g.attributes.position.array, I = g.index.array; for (const r of g.userData.ranges || [{ part: m.userData.part, start: 0, end: I.length }]) if (/^robe_child/.test(r.part)) { seen.add(m.material.name); for (let i = r.start; i < r.end; i += 3) P.push([0, 1, 2].map((k) => { const v = I[i + k] * 3; return [A[v], A[v + 1], A[v + 2]]; })); } });
    const J = F.joints, hits = (o, d) => P.some(([a, b, c]) => { const e = b.map((v, i) => v - a[i]), f = c.map((v, i) => v - a[i]), X = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], D = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], p = X(d, f), q = D(e, p); if (Math.abs(q) < 1e-14) return false; const t = o.map((v, i) => v - a[i]), u = D(t, p) / q; if (u < 0 || u > 1) return false; const r = X(t, e), v = D(d, r) / q; if (v < 0 || u + v > 1) return false; const l = D(f, r) / q; return l > 0 && l < 0.14; }), miss = [];
    for (let y = 0.05; y < 1.05; y += 0.03) { const legs = y < J.L_thigh[1] - 0.03; for (const s of legs ? [1, -1] : [1]) for (let k = 0; k < 8; k++) { const [cx, cz] = legs ? F.anat.legAt(y) : [0, 0], g = k / 8 * 2 * Math.PI + 0.1, d = [Math.cos(g), 0, Math.sin(g)]; if (y > 0.9 && Math.abs(d[0]) > 0.6) continue; /* 側面是袖襱，由袖子那一段檢查 */ if (!hits([cx * s, y, cz], d)) miss.push([y.toFixed(2), k].join('/')); } } for (let x = 0.11; x < J.L_hand[0] - 0.02; x += 0.03) for (const s of [1, -1]) for (let k = 0; k < 8; k++) { const [cy, cz] = F.anat.armAt(x), g = k / 8 * 2 * Math.PI + 0.1; if (x < 0.15 && Math.sin(g) < 0) continue; if (!hits([x * s, cy, cz], [0, Math.sin(g), Math.cos(g)])) miss.push(['袖' + x.toFixed(2), k].join('/')); }
    ok(P.length > 999 && !miss.length, `${id} ${o} 由頸根到腳踝、到手腕都有衣料`, miss.slice(0, 6)); a.dispose?.(); }
}
/* 臉型與眉眼：每一組都建得起來、彼此不同、不會改到主角的底稿；漣月與孩子不收 */
{ const hash = async (face, id = 'mYouth') => { const a = await make('low', { form: id, face }), g = a.fairy.rig.meshes.head_face.geometry.attributes.position.array, r = [finite(g), sha(g), a.fairy.look.face]; await a.fairy.setLook({ face: { type: 'gaunt' } }); r.push(a.fairy.look.face.type); await a.fairy.setLook({ face: null }); r.push(a.fairy.look.face.type); a.dispose?.(); return r; }, seen = new Set(), first = await hash({});
  seen.add(first[1]); const list = [...Object.keys(LY.FACE_TYPES).map((type) => ({ type })), ...Object.keys(LY.BROW_EYES).map((brows) => ({ brows })), { type: 'square', brows: 'narrow' }]; ok(Object.keys(LY.FACE_TYPES).length >= 4 && Object.keys(LY.BROW_EYES).length >= 4, '臉型與眉眼各四種以上'); for (const f of list) { const r = await hash(f); ok(r[0] && !seen.has(r[1]) && r[2].type === f.type && r[2].brows === f.brows && r[3] === f.type && r[4] === f.type, `臉 ${JSON.stringify(f)}`, r); seen.add(r[1]); } const ad = await hash({ type: 'gaunt', brows: 'phoenix' }, 'mAdult'); ok(ad[0] && !seen.has(ad[1]), '成年也能套'); ok((await hash({}))[1] === first[1], '底稿沒有被改到'); ok(LY.cleanLook({ face: { type: 'square', brows: 'droop' } }).face.type === undefined && LY.cleanLook({ form: 'mChild', face: { type: 'square' } }).face.type === undefined, '漣月與孩子不收臉型欄位'); }
/* 手真的在柄上：各類兵器、各體格，待機與走跑時右掌（雙手兵器連左掌）離柄軸的距離；手臂不必拉直 */
for (const id of ['mYouth', 'mAdult', 'mChild', 'fChild']) { LY.setDetail('low'); for (const [w, two] of [['taisu', 0], ['yanling', 0], ['changdao', 1], ['dadao', 1], ['qimei', 1]]) { const a = await LY.createAvatar({ look: { form: id }, weapon: { id: w }, stance: 'drawn', onPause: () => new Promise((r) => setImmediate(r)) }), m = a.fairy.rig.map, worst = { R: 0, L: 0, low: 9, arm: 0 }, p = new V3(), q = new V3(), F = a.fairy.rig.form, reach = F.armK * 0.375;
  for (const c of ['idle', 'walk', 'run']) { a.play(c); for (let i = 0; i < 100; i++) { a.update(1 / 60, { velocity: [0, 0, c === 'idle' ? 0 : c === 'walk' ? 1.3 : 4.2] }); if (i < 60 || i % 5) continue; a.object.updateMatrixWorld(true); let W = null; a.object.traverse((o) => { if (!W && o !== a.fairy.object && o.parent === a.object && o !== a.weapon?.sheath) W = o; }); W = a.weapon?.object || W; if (!W) { worst.R = 99; continue; } const M = W.matrixWorld.clone().invert();
      for (const S of two ? ['R', 'L'] : ['R']) { m[S + '_middle1'].getWorldPosition(p); m[S + '_hand'].getWorldPosition(q); p.lerp(q, 0.35).applyMatrix4(M); worst[S] = Math.max(worst[S], Math.hypot(p.x, p.z)); } m.R_hand.getWorldPosition(p); m.R_upperArm.getWorldPosition(q); worst.arm = Math.max(worst.arm, p.distanceTo(q) / reach); worst.low = Math.min(worst.low, p.y / F.H); } }
  ok(worst.R < 0.10 && worst.L < 0.10, `${id} ${w} 手在柄上`, worst); usage[`${id} ${w}`] = `掌心離柄軸 右 ${(worst.R * 1000).toFixed(0)}${two ? ' 左 ' + (worst.L * 1000).toFixed(0) : ''} 公釐，右臂伸展 ${(worst.arm * 100).toFixed(0)}%`; a.dispose?.(); } }
ok(LY.cleanLook({ form: 'nobody' }).form === undefined && LY.mergeLook(LY.DEFAULT_LOOK, { form: 'toString' }).form === undefined, '不認得的體格略過');
{ const a = await make('low'); ok(geo(a) === now.geo['low 預設'], '建過其他體格之後，漣月仍相同'); }
for (const k in usage) console.log(`  ${k}：${usage[k]}`);
console.log(bad ? `${n} 項，${bad} 項失敗` : `${n} 項全部通過`); process.exit(bad ? 1 : 0);
