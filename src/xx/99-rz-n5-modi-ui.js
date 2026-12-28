// 99-rz-n5-modi-ui.js — 地底樓層的畫面：門前選難度、休息燈的選單、吊籠、上去下去、狀態列（沿用秘境那一條）、小地圖上的平面圖；灶院的鐵門與旁邊的石門。
const XX = window.XX, MD = XX && XX.modi, Z = XX && XX.mz; if (!MD || !MD.enter) return;
const P = S.player, ES = XX.enemySys, hyp = Math.hypot, UI = MD.ui = {}, NUM = '〇一二三四五六七八九十', DIF = MD.DIF, talk = d => { try { return XX.ui.talk(d); } catch (e) { XX.logErr('modi.talk', e); return false; } };
const LEAVE = t => ({ label: t || '離開', leave: true, act: () => null });

// ================= 門前 =================
// 實力提示：三句話以內。強很多的人也要知道裡面會跟著變硬
UI.hint = (F, dif) => { const g = MD.gauge(), p = MD.power(F, 0), d = p - g.p; return '你是' + MD.rank(g.p) + '，下面的敵人約' + MD.rank(p) + '。' + (g.r > 2.5 ? '你的底子比同級的人厚得多，牠們也會跟著變硬、變重。' : d > 3 ? '他們比你強一截，先備好丹藥。' : '實力相當，看清地上的圈再動。') + (F.later && g.p < 34 ? '宜結丹後再來。' : ''); };
UI.door = function (dun, f, door) {
  const F = MD.floor(dun, f), D = F.dun, w = MD.why(dun, f, door), v = MD.save(D), at = MD.sane(v.at) && v.at.out && !v.at.w && v.at.d === dun && v.at.f === f && v.at.door === door ? v.at : null, best = v.h[f], ch = [];
  if (at && !w) ch.push({ label: '接著上次走（' + DIF[at.dif].name + '）', pri: true, act: () => { MD.enter(dun, f, { dif: at.dif, deep: at.deep, door, resume: true }); return null; } });
  DIF.forEach((q, i) => ch.push({ label: q.name + (best != null && best >= i ? '（已過）' : ''), pri: !w && !at && i === Math.min(v.dif | 0, 2), disabled: !!w, reason: w || q.note, act: () => { MD.enter(dun, f, { dif: i, door }); return null; } }));
  if (!F.trial && !w && (!D.liftOk || D.liftOk(v))) for (const n of v.lamp) if (n !== f && MD.has(dun, n)) ch.push({ label: '坐吊籠到第' + NUM[n] + '層', act: () => UI.liftTo(dun, n, door) });
  return talk({ id: 'modi', seal: F.seal || '井', name: F.name, title: D.name + (F.trial ? '・試煉' : '・第' + NUM[f] + '層'), instant: true, text: (F.lore || '') + '\n\n' + UI.hint(F) + '\n尋常看得清，凶險打得重，絕境不留情。倒下只會回到最近的燈旁，東西一樣不少。' + (w ? '\n\n※ ' + w : ''), choices: ch.concat([LEAVE()]) });
};
UI.liftTo = (dun, n, door) => { const F = MD.floor(dun, n), l = F.lamps.find(q => q.rest); return { id: 'modi', seal: '井', name: F.name, title: '第' + NUM[n] + '層', instant: true, text: UI.hint(F), choices: DIF.map((q, i) => ({ label: q.name, act: () => { MD.enter(dun, n, { dif: i, door, lamp: l && l.id }); return null; } })).concat([LEAVE()]) }; };

// ================= 裡面 =================
UI.rest = function (l) {
  if (!MD.restAt(l)) return; const T = MD.run, D = T.F.dun, v = MD.save(D), ch = [{ label: '繼續走', pri: true, leave: true, act: () => null }]; if (!T.F.trial && l.lift !== false && D.lift !== false && (!D.liftOk || D.liftOk(v))) for (const n of v.lamp) if (n !== T.F.f && MD.has(D.id, n)) ch.push({ label: '坐吊籠到第' + NUM[n] + '層', act: () => { MD.lift(n); return null; } });
  ch.push({ label: MD.word('up', '上去'), act: () => { MD.leave(MD.word('left', '你回到了地面。')); return null; } }); talk({ id: 'modi', seal: MD.word('restSeal', '燈'), name: l.name || '休息燈', title: T.F.name, instant: true, text: l.text || '燈火很小，但是暖的。氣力都回來了。\n倒下的話，會從這裡再站起來。', choices: ch });
};
UI.exit = () => talk({ id: 'modi', seal: MD.word('seal', '井'), name: MD.word('exit', '往上的路'), title: MD.run.F.name, instant: true, text: MD.run.won ? MD.word('exitWon', '這一層已經走完了。要上去嗎？') : MD.word('exitText', '要上去嗎？走過的路記著，下次可以接著走。'), choices: [{ label: MD.word('up', '上去'), pri: true, act: () => { MD.leave(MD.word('left', '你回到了地面。')); return null; } }, LEAVE('再待一會')] });
UI.down = function () {
  const T = MD.run, D = T.F.dun, n = T.F.f + 1, has = MD.has(D.id, n) && !MD.floor(D.id, n).trial; if (!MD.canDown()) return XX.ui.toast('門還關著。'); if (D.words && has) return MD.enter(D.id, n, { dif: T.dif, deep: T.deep, door: T.door, force: true, sub: MD.word('downSub', '') });      // 有自己說法的地城：直接往下走，不問
  talk({ id: 'modi', seal: '井', name: '往下的樓梯', title: T.F.name, instant: true, text: has ? UI.hint(MD.floor(D.id, n)) : '樓梯只通到一半，再下去全是水聲。\n今天就走到這裡。', choices: (has ? [{ label: '往下走', pri: true, act: () => { MD.enter(D.id, n, { dif: T.dif, deep: T.deep, door: T.door, force: true }); return null; } }] : []).concat([{ label: '上去', pri: !has, act: () => { MD.leave('你回到了地面。'); return null; } }, LEAVE('再待一會')]) });
};

// ================= 狀態列：同一時間只會在一個秘境裡，所以共用 #mjBar（觸控、手把、收起名單都已經認得它） =================
let bar = null, bk = null, bT = 0;
const label = () => { const T = MD.run, F = T.F, G = T.G.filter(g => g.st === 'live'), n = G.reduce((a, g) => a + g.foes.filter(e => e.alive).length + g.left.length, 0), s = F.status && F.status(T); return s || (T.won ? '這一層走完了' : T.bossOn ? '擊敗' + T.bossOn.name : n ? '還有 ' + n + ' 個' : T.done.size >= T.G.length - 1 ? '往前走' : '往深處走'); };
XX.reg('tick', function modiBar(dt) {
  if ((bT -= dt) > 0) return; bT = .25; bar = bar || document.getElementById('mjBar'); if (!bar) return; const T = MD.run, k = T ? T.F.name + '・' + DIF[T.dif].name + '|' + label() : ''; if (k === bk) return;
  if (!bar.mdOn) { bar.mdOn = true; bar.querySelector('button').addEventListener('click', e => { if (!MD.run) return; e.stopImmediatePropagation(); e.preventDefault(); UI.exit(); }, true); }
  if (!T) { if (bk) { bar.classList.remove('on'); bar.children[2].textContent = '離境'; } bk = k; return; } bk = k; const q = k.split('|'); bar.classList.add('on'); bar.children[0].textContent = q[0]; bar.children[1].textContent = q[1]; bar.children[2].textContent = MD.word('up', '上去');
});
XX.on('state', s => { if (s === 'title' && bar && bk) { bar.classList.remove('on'); bar.children[2].textContent = '離境'; bk = ''; } });

// ================= 小地圖：這一層的平面圖（與畫面同向，+x 在左） =================
let pc = null, pk = null; const PX = 3;
function plan(s) { const n = 124, c = document.createElement('canvas'); c.width = c.height = n * PX; const g = c.getContext('2d'), I = g.createImageData(n * PX, n * PX), D = I.data, m = n * PX, F = s.fl; let h0 = 1e9, h1 = -1e9; for (const h of F.halls) { h0 = Math.min(h0, h.h); h1 = Math.max(h1, h.h); }
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const x = s.x + n / 2 - (i + .5) / PX, z = s.z + n / 2 - (j + .5) / PX, q = s.cv.at(x, z), o = (j * m + i) * 4; if (q.d > .5) continue; const w = F.hazard && F.hazard(x - s.x, z - s.z), e = q.d > -.35, t = Math.min(1, Math.max(0, (q.h - s.y - h0 + 1) / (h1 - h0 + 2))); D[o] = e ? 42 : w ? 150 : 186 + t * 30; D[o + 1] = e ? 31 : w ? 62 : 172 + t * 30; D[o + 2] = e ? 23 : w ? 52 : 146 + t * 28; D[o + 3] = 255; }
  g.putImageData(I, 0, 0); return c; }
MD.drawPlan = function (g, px, dpr) {
  const s = MD.live; if (!s) return; if (pk !== s.fl) { pk = s.fl; pc = plan(s); } const R = 40, k = px / (2 * R), h2 = px / 2, X = x => h2 - (x - P.x) * k, Y = z => h2 - (z - P.z) * k, w = 124 * k; g.fillStyle = '#7f725e'; g.fillRect(0, 0, px, px); g.drawImage(pc, X(s.x + 62), Y(s.z + 62), w, w);
  const dot = (x, z, r, c, e) => { g.beginPath(); g.arc(X(x), Y(z), r * dpr, 0, 7); g.fillStyle = c; g.fill(); if (e) { g.lineWidth = dpr; g.strokeStyle = e; g.stroke(); } }; for (const l of s.fl.lamps) if (l.rest) dot(l.x + s.x, l.z + s.z, 4, '#f2b04a', '#4a2a14'); const E = s.fl.exit || s.fl.start; dot(E.x + s.x, E.z + s.z, 3.4, '#3f8d78', '#fff6e2'); if (s.fl.down) dot(s.fl.down.x + s.x, s.fl.down.z + s.z, 3.4, '#6b4a86', '#fff6e2');
  for (const d of s.fl.doors) if (!MD.doorOpen(d.id)) { const c = Math.cos(d.yaw || 0) * (d.w || 5) / 2, q = Math.sin(d.yaw || 0) * (d.w || 5) / 2, x = d.x + s.x, z = d.z + s.z; g.strokeStyle = '#6a2018'; g.lineWidth = 2.6 * dpr; g.beginPath(); g.moveTo(X(x - c), Y(z + q)); g.lineTo(X(x + c), Y(z - q)); g.stroke(); }
  for (const e of XX.enemies) if (e.alive && !e.noMap && MD.owns(e.x, e.z)) dot(e.x, e.z, e.mdBoss ? 4.6 : e.rank >= 3 ? 3.3 : 2.4, e.mdBoss ? '#7a1a10' : e.rank >= 3 ? '#c9962c' : e.aggro ? '#d43a2a' : '#8e2c1e', '#fff3cf');
  g.save(); g.translate(h2, h2); g.rotate(-P.yaw); g.beginPath(); g.moveTo(0, -7.5 * dpr); g.lineTo(5 * dpr, 5.5 * dpr); g.lineTo(0, 2.5 * dpr); g.lineTo(-5 * dpr, 5.5 * dpr); g.closePath(); g.fillStyle = '#b23a2c'; g.fill(); g.lineWidth = 1.4 * dpr; g.strokeStyle = '#fff6e2'; g.stroke(); g.restore();
};

// ================= 燈井：兩道門 =================
// 鐵門（灶院，通往第一層）的實物在 99-rz-mz-5-camp.js；石門（血池試煉）在這裡。都沒有劇情條件
const D = MD.dungeon('well', { name: '燈井', save: 'modi', doors: {} });
if (Z && Z.W && Z.L) {
  const L = Z.L, K = XX.qzKit, M = K.M, C = Z.C, PI = Math.PI, Y = h => h + Z.OY, at = (d, s, fd, fs) => { const a = Z.W(d, s), b = Z.W(fd, fs); return { x: a[0], z: a[1], y: Y(L.door.h) + .05, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }; };
  D.doors.iron = at(L.door.d, L.door.s - 2.6, L.door.d, L.door.s - 8);
  const S8 = MD.stoneDoor = { d: 45.2, s: L.door.s - .4, h: L.door.h }; D.doors.pool = at(S8.d, S8.s - 2.6, S8.d + 2, S8.s - 8);
  XX.onReady(() => { const F = XX.playerFx, put = (id, d, s, f, label) => { const w = Z.W(d, s); F.addInteractable({ id, x: w[0], z: w[1], y: Y(L.door.h), r: 2.3, prio: .5, label, onInteract: () => UI.door('well', f, id === 'md_iron' ? 'iron' : 'pool') }); }; put('md_iron', L.door.d, L.door.s - 1.6, 1, '鐵門・燈井'); put('md_pool', S8.d, S8.s - 1.6, 8, '石門・血池試煉'); }, 'modi:doors');
  // 石門：矮一截，黑石框，門上一道水痕，門縫透暗紅
  Z.add(S8.d, S8.s, S8.h, { yaw: PI / 2, r: 4 }, (b, lod) => {
    const w = 2.3, h = 3.1; if (lod === 3) { b.box(0, -.5, .1, w + 1.8, h + 1.4, 1.3, { skip: 4 }); return; } b.mat(M.ASHLAR, C.pale, .8).aux(0); for (const s of [-1, 1]) b.tbox(s * (w / 2 + .5), -.5, .35, 1.05, 1.5, .85, 1.1, h + .7, { a0: .6 }); b.mat(M.STONE, C.pale, .86); b.box(0, h, .35, w + 2.0, .62, 1.35, { ch: .06, skip: 0 }); b.box(0, h + .6, .3, w + 1.1, .3, 1.0, { ch: .05, skip: 4 }); b.box(0, -.16, 1.1, w + .8, .24, 1.0, { ch: .04, skip: 4 });
    b.mat(M.STONE, C.stone, .7); for (const s of [-1, 1]) b.box(s * w / 4, .08, .36, w / 2 - .035, h - .1, .3, { ch: .03, skip: 0 }); b.mat(M.GLOW, [.5, .06, .03]).aux(0); b.face([-w / 2, .012, .54], [w / 2, .012, .54], [w / 2, .075, .54], [-w / 2, .075, .54]); b.face([-.017, .08, .50], [.017, .08, .50], [.017, h - .1, .50], [-.017, h - .1, .50]);
    if (lod < 2) { b.mat(M.IRON, C.iron, .9); for (const s of [-1, 1]) b.lathe(s * .24, 1.32, .60, [[.0, .0], [.11, .02], [.11, .06], [.07, .08]], 12); b.mat(M.STONE, C.stone, .5); for (let k = 0; k < 5; k++) { const y = .55 + k * .5; b.box(0, y, .52, w - .5 - (k & 1) * .3, .035, .03, { skip: 16 }); } }
  });
  Z.lamp(S8.d, S8.s - .9, S8.h, 0, .5, 0, { R: 3.4, k: .55, h: 0 });
}
