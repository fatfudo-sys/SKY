// 無瀏覽器的煉丹煉器實驗室：把真的模組（裝備生成、行囊、煉製、精修、洞府庫房的成色）放進假的核心裡跑。給 test-craft.mjs、sim-craft.mjs 用。
//   const { XX, setRng } = lab({ save })；setRng(seed) 讓 Math.random 可重現。
import fs from 'node:fs';
import vm from 'node:vm';
const HERE = new URL('../src/xx/', import.meta.url);
export function rng(a) { return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const FILES = ['20-data.js', '21-gear-data.js', '84-a-variants.js', '84-gear-gen.js', '84-gear-name.js', '85-town-life.js', '92-0-craft-data.js', '92-a-stars.js', '92-b-craft-core.js', '92-c-pills.js', '92-d-forge.js', '92-e-0-fuse-data.js', '92-e-fuse.js', '93-gear-refine.js'];
export function lab(o = {}) {
  const SRC = o.src || HERE;      // src：換讀另一份原始碼（test-prices.mjs 用來比對改動前後）
  const hole = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : hole), apply: () => hole, construct: () => hole, set: () => true });
  const ev = {}, errs = [], store = JSON.parse(JSON.stringify(o.save || {})), npc = new Proxy({}, { get: () => ({ x: 0, z: 0, yaw: 0 }) });
  const XX = {
    EVENTS: [], tick: [], state: 'play', time: 0, dt: .016, isReady: false, world: { town: new Proxy({ npcs: [], spawns: npc }, { get: (t, k) => (k in t ? t[k] : hole) }), spawn: { x: 0, z: 0 } }, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), game: true,
    player: { stones: 0, lv: 1, tier: 1, hp: 100, hpMax: 100, mp: 50, mpMax: 50, exp: 0, x: 0, y: 0, z: 0, stats: {} }, enemies: [], logErr: (w, e) => errs.push(w + ': ' + (e && e.stack || e)),
    on: (n, f) => { (ev[n] = ev[n] || []).push(f); }, emit: (n, ...a) => { for (const f of ev[n] || []) f(...a); }, reg: (n, f, l) => { if (l === 'townLateBag') ready.push(f); return f; }, onReady: f => { ready.push(f); },
    save: { get: (k, d) => (store[k] === undefined ? d : store[k]), set: (k, v) => { store[k] = JSON.parse(JSON.stringify(v)); }, flush() {}, data: store },
    ui: { toast: m => { if (o.log) console.log('  ·', m); }, floatText() {}, talk() {}, talkClose() {} }, combat: { recalc() {}, addStones: n => { XX.player.stones = Math.max(0, XX.player.stones + n); }, usePill: () => false, mods: {}, gainExp: () => 0 }
  }, ready = [];
  const doc = new Proxy({ body: null, head: null, querySelector: () => null }, { get: (t, k) => (k in t ? t[k] : hole) });
  const M = Object.create(Object.prototype, Object.getOwnPropertyDescriptors(Math)), g = { window: { XX }, XX, S: { player: { x: 0, y: 0, z: 0, pos: hole } }, document: doc, console, Math: M, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, addEventListener() {}, performance, localStorage: { getItem: () => null, setItem() {} }, JSON, Date };
  if (o.seed != null) M.random = rng(o.seed); g.window.addEventListener = () => {};
  const cx = vm.createContext(g); for (const f of o.files || FILES) { const s = fs.readFileSync(new URL(f, SRC), 'utf8'); try { vm.runInContext('(function(){\'use strict\';' + s + '\n})()', cx, { filename: f }); } catch (e) { errs.push(f + ': ' + e.stack); } }
  if (XX.craftData && XX.townLife) for (const r of XX.craftData.RECIPES) for (const id of [r.out].concat(r.mats.map(m => m[0]))) if (!XX.townLife.items[id]) XX.townLife.items[id] = { name: id === r.out ? r.name : id, kind: /^pill_b/.test(id) ? 'use' : 'mat', sell: 30, buff: 'tea' };      // 由後面模組（丹田、秘境、青州）登記的東西
  XX.isReady = true; for (const f of ready) { try { f(); } catch (e) { errs.push('ready: ' + e.stack); } }
  const add = f => { const s = fs.readFileSync(new URL(f, SRC), 'utf8'), n0 = ready.length; try { vm.runInContext('(function(){\'use strict\';' + s + '\n})()', cx, { filename: f }); for (const q of ready.slice(n0)) q(); } catch (e) { errs.push(f + ': ' + e.stack); } };      // 之後再加一個模組（sim-shifu.mjs）
  return { XX, hole, store, errs, add, setRng: s => { M.random = rng(s); }, ev, run: s => vm.runInContext(s, cx) };
}
