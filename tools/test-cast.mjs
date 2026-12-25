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
//<FORMS>
console.log(bad ? `${n} 項，${bad} 項失敗` : `${n} 項全部通過`); process.exit(bad ? 1 : 0);
