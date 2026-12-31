// 99-sw-wei-a-debug.js — 封山那幾種步驟的試玩入口。只給測試與排錯用：平常不登記任何任務，任務錄與存檔裡都看不到。
//   主控台：XX.wei.debug.play('run')   換成別的：catch carry count both stealth run past calm hush chase ferry film fight room
//   第二個參數 { s: 第幾步, in: false }：in 預設 true，圍山裡的步驟會直接入局。XX.wei.debug.clear() 收掉
(() => {
'use strict';
const XX = window.XX, W = XX && XX.wei, G = XX && XX.saga; if (!W || !W.debug || !G || !G.dsl) return;
const { Z, W: WV, P: GO } = G.dsl, RUN = { from: 'w:1530,244', to: 'w:1532,388', r: 5, lane: [[1530, 280], [1529, 316], [1530, 352]] };
const DATA = {
  catch: () => [Z('catch', 'w:5,-17', '三個地方', { sec: 40, bonus: 15, flag: 'spy', who: '林岫', askAt: 'w:5,-17', helpers: ['{T}', '林岫'], list: [
    { id: 'sun', who: '孫執事', name: '庶務堂後院', at: 'w:36,14.4', p: [37, 12.5], help: [34, 15.2], pose: 'crouch', meet: ['他的手停在半空。'], first: ['「我認得你的腳步。」他說。'] },
    { id: 'qian', who: '錢副執事', name: '丹窯後面', at: 'w:-34,9', p: [-34.6, 9.6], help: [-32, 11], pose: 'crouch', meet: ['他沒有跑。'], first: ['「窯還熱著。」他說。'] },
    { id: 'wu', who: '吳執事', name: '藏經塔外', at: 'w:-65,79', p: [-65.5, 78], help: [-63, 80.4], pose: 'idle', meet: ['他把燈放在地上。'], first: ['「輕一點。」他說，「有人在睡。」'] }] })],
  carry: () => [Z('carry', 'w:1031,-66', '把丹箱搬上船', { from: 'w:1031,-66', to: 'w:1018,-54', n: 4, per: 2, name: '丹箱' })],
  count: () => [Z('count', 'w:897,465', '數一數', COUNT())],
  both: () => [Z('both', 'w:1031,-66', '兩家都要去', { parts: [{ id: 'dan', kind: 'carry', name: '丹宗', from: 'w:1031,-66', to: 'w:1018,-54', at: 'w:1031,-66', n: 2, per: 2 }, Object.assign({ id: 'cui', kind: 'count', name: '翠微' }, COUNT())] })],
  stealth: () => [Object.assign(Z('stealth', 'w:-65,79', '塔底的暗道', { room: 'wei-under', label: '下到塔底', out: 'w:3.7,140.3', outYaw: Math.PI, lines: ['外面有人提著燈走過去。光從石縫裡掃進來。', '過了一道。', '再一道。', '前面有風。'] }), { wei: 1, phase: 'under', cp: 'w:-66,81.5', hour: 1.5 })],
  room: () => [Z('room', 'w:829,431', '地上有一塊板子在動', { room: 'wei-cellar', who: '白玉衡', x: 4.6, z: 3, say: ['「別出聲。」他說。'], go: '記著。', label: '往下看' })],
  hush: () => [Z('hush', 'w:829,431', '坐著別動', { room: 'wei-cellar', door: '往下看', sec: 8, who: '沈百味', folk: ['沈百味'], lines: ['「別動。」', '他剪開袖子，看了一眼。', '藥是涼的，然後是熱的。'] })],
  run: () => [Object.assign(Z('run', RUN.from, '往南，跑', Object.assign({}, RUN, { sec: 30, extra: 10, say: ['「三十息。」鐵寒山沒有回頭，「往南，跑。」'], who: '鐵寒山', whoAt: 'w:1528,243', block: [{ k: 'net', at: [1530, 282] }, { k: 'crate', at: [1528.5, 316] }, { k: 'man', at: [1531, 350] }],
    back: [{ who: '鐵寒山', p: [1528.4, 236], vs: 1, foe: 1 }, { who: '骨面人', look: 'man,dark,mask,sword', p: [1528.8, 233.4], vs: 0 }, { who: '宋知白', p: [1532, 236], vs: 3, foe: 1 }, { who: '骨面人', look: 'man,dark,mask,sword', p: [1531.7, 233.2], vs: 2 }, { who: '捕快', look: 'man,young,navy,topknot,sword', p: [1526, 238], vs: 5, lod: 2 }, { who: '骨面人', look: 'man,dark,mask,sword', p: [1525.6, 235.4], vs: 4, lod: 2 }], lines: [[8, '「二十二！」'], [16, '後面有東西倒了。沒有人叫。'], [24, '「六！」他還在數。']] })), { hour: 18.6 })],
  past: () => [Z('run', 'w:-12,196', '從他們旁邊過去', { mode: 'past', from: 'w:-12,196', to: 'w:-8,226', r: 4, label: '走過去', foes: { at: [-12, 210], n: 3, keep: 4, types: ['mz_blade'], boss: ['mz_guard', '金丹外護'], leash: 16 } })],
  calm: () => [Z('run', 'w:0,-43', '慢慢走上去', { calm: true, from: 'w:0,-46', to: 'w:0,-20', r: 2.5, lines: [[4, '石頭是冷的。'], [12, '有人在上面等。']] })],
  chase: () => [Object.assign(Z('voyage', 'edge', '坐船出去', { mode: 'chase', sec: 75, foes: 4, name: '崖口', noBoat: ['崖下停著一條小船，船頭刻著「雲夢」。', '墨長老先叫人放在這裡的。'], lines: [[2, '船燈亮了。'], [14, '後面多了四盞燈。燈是倒著的。'], [30, '箭會轉彎。'], [52, '前面的雲，顏色變淡了。快出去了。']], end: { to: 'w:1151.7,-26.9', fade: 1200 } }), { at: 'w:-8,228', wei: 1, phase: 'boat', cp: 'w:-8,226', hour: 4.6 }), GO('w:1151.7,-26.9', '醒過來')],
  ferry: () => [Object.assign(Z('voyage', 'w:1106,455', '跟著那條水路', { mode: 'ferry', sec: 32, path: [[1106, 455], [1125, 475], [1150, 492], [1184, 505]], shore: ['洛清漪', 1101.5, 452.5], lines: [[2, '船沒有聲音。'], [11, '兩邊的水是黑的，中間是亮的。'], [21, '「回程的時候，」她說，「點一盞燈。我看得見。」', 6]], end: { to: 'w:1186,508' } }), { hour: 5.6 })],
  film: () => [Z('voyage', 'qz_ziyun', '起航', { mode: 'film', at: 'qz_ziyun', fleet: 8, shots: [{ k: 'rise', d: 5, line: '船一條一條升起來。' }, { k: 'bow', d: 4.5, line: '三個銅扣，還是緊的。' }, { k: 'far', d: 5, line: '雲底下，還有燈。' }], end: {} })],
  fight: () => [Object.assign(WV('w:0,-59', 1, 4, '撐住六十息', { mix: 'wei', stand: 60, keep: [3, 4, 5, 6, 6], fail: '先退一步。台階還在。', hook: 'weiDbg' }), { wei: 1, cp: 'w:0,-46', hour: 21.5 })]
};
const COUNT = () => ({ at: 'w:897,465', who: '石破天', rows: [[469, 9], [470.8, 10]], x0: 890.9, dx: 1.35, ans: 19, hide: { 4: { x: 893.4, z: 473.4, pose: 'kneel' }, 15: { x: 901.4, z: 474.6, pose: 'sit', up: .55 } }, open: ['「你自己數。」他說。'], close: ['「都在。」'] });
let QS = [];
const make = k => { const id = 'wei_dbg_' + k, q = G.dsl.side(id, '試走・' + k, '試走', '4.1', '周執事', '', DATA[k](), {}, {}), i = G.sides.indexOf(q); if (i >= 0) G.sides.splice(i, 1); QS.push(id); return id; };
W.debug.kinds = Object.keys(DATA); W.debug.log = [];
G.hooks.weiDbg = { start: F => W.debug.log.push('start ' + F.keep), wave: (F, n) => W.debug.log.push('wave ' + n), tick: F => { W.debug.ticks = (W.debug.ticks | 0) + 1; }, end: (F, st, ok) => W.debug.log.push('end ' + ok) };
W.debug.clear = () => { if (W.on) W.leave('button', { instant: true }); const z = G.state; for (const id of QS) { if (z.on[id]) { G.abandon(id); delete z.on[id]; } delete z.done[id]; delete G.quests[id]; if (z.track === id) z.track = null; } QS = []; W.debug.log.length = 0; G.save(); };
/** 直接玩某一種步驟：接下、追蹤、移到旁邊；圍山裡的步驟順便入局 */
W.debug.play = (k, o) => {
  o = o || {}; if (!DATA[k]) return W.debug.kinds.join(' '); W.debug.clear(); const id = make(k), z = G.state, st = G.quests[id].steps[o.s | 0]; z.on[id] = Object.assign(G.fresh(G.quests[id]), { s: o.s | 0 }); z.track = id; G.save();
  if (st.wei) { if (o.in !== false) W.enter({ instant: true, quiet: true }); if (o.in !== false && st.at) W.own(() => { const p = G.place(st.at); XX.teleport(p.x + .6, p.z - 1.6, 0, p.y + .3); }); }
  else { const p = G.place(st.at); XX.teleport(p.x + .8, p.z + 1.2, Math.PI, p.y + .3); } G._int.rebuild(); return id;
};
})();
