// 99-zt-lu-2-tale.js — 支線〈修橋鋪路〉（lu1）：官道讓水塘截斷，木匠魯大娘要把石橋修回來。不用打架，凡人也能做。
//   三座階段的模型、高度、地圖在 99-zt-lu-1-bridge.js；這裡只有字、步驟、人。進度：state.fl.luSt（階段 0–3）、luName（橋名）、luLion（獅子看哪裡）。
//   外掛步驟：lu_mat 備料　lu_work 照號子幹活（木樁、鋪石、立柱）　lu_turtle 塘底的老龜　lu_stone 搬券石　lu_open 開橋
const XX = window.XX; if (!XX || !XX.saga || !XX.saga.kind || !XX.luBridge || !XX.rsite || !XX.rsite.mover) return;
const G = XX.saga, B = XX.luBridge, K = XX.qzKit, { M, parts: KP } = K, TC = KP.TC, TL = XX.townLife, P = S.player, { T, L, Z, side } = G.dsl, TAU = Math.PI * 2, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
if (XX.EVENTS && XX.EVENTS.indexOf('luStage') < 0) XX.EVENTS.push('luStage');
const fl = () => G.state.fl, toast = m => { try { XX.ui.toast(G.t(m)); } catch (e) { /* hud */ } }, flt = (p, t, c) => { try { XX.ui.floatText(p.x, p.y + 1.7, p.z, t, c || '#ffe7a6', .9); } catch (e) { /* hud */ } };
const ring = (p, r, a) => { try { XX.fx.ring({ x: p.x, y: p.y + .06, z: p.z, r, element: 'earth', dur: .5, a: a || .5 }); } catch (e) { /* fx */ } }, puff = p => { try { XX.fx.burst(p.x, p.y + .3, p.z, .9, 'earth', .5); } catch (e) { /* fx */ } };
const near = (p, r) => hyp(P.x - p.x, P.z - p.z) < r && Math.abs(P.y - p.y) < 5, bye = l => ({ label: l || '好', leave: true, act: () => null });
const tone = (f0, f1, v, d, type) => { try { if (!S.sfx || typeof AC === 'undefined' || !AC || AC.state !== 'running') return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .02); } catch (e) { /* 沒有聲音也能玩 */ } };
const knock = k => { tone(k ? 190 : 150, 62, .16, .16, 'triangle'); tone(900, 420, .03, .05, 'square'); }, clink = () => { tone(1750, 1500, .05, .16); tone(2600, 2300, .025, .1); }, ho = i => tone(i ? 196 : 262, i ? 175 : 247, .035, .34, 'triangle');

// ═══════════════ 換場：天色一暗一亮，過了三天。只畫在自己的畫面上，時辰不動 ═══════════════
let CUT = null; const curtain = document.createElement('div'); curtain.className = 'lu-cut'; curtain.style.cssText = 'position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:#0b0d10;color:#f1e6c8;font:600 30px "Kaiti TC","STKaiti","KaiTi","Noto Serif TC",serif;letter-spacing:.35em;opacity:0;pointer-events:none;text-align:center'; document.body.appendChild(curtain);
// 事情在全黑的那一刻才做。中途存檔、重開也不會漏：清單滿了而這一步還在，各步驟的 tick 會再叫一次；換了存檔，舊的那一幕就作廢
function cut(text, fn) { if (CUT && CUT.z === G.state) return; curtain.textContent = text; CUT = { t: 0, fn, did: false, z: G.state }; }
XX.reg('tick', dt => { if (!CUT) { if (curtain.style.display !== 'none') curtain.style.display = 'none'; return; } const c = CUT; if (c.z !== G.state) { CUT = null; return; } c.t += dt; if (c.t > .55 && !c.did) { c.did = true; try { c.fn(); } catch (e) { XX.logErr('lu.cut', e); } } const a = c.t < .5 ? c.t / .5 : c.t < 1.9 ? 1 : 1 - (c.t - 1.9) / .6; curtain.style.display = 'flex'; curtain.style.opacity = clamp(a, 0, 1).toFixed(3); if (c.t > 2.5) CUT = null; }, 'lu:cut');
const stage = n => { fl().luSt = Math.max(fl().luSt | 0, n); G.save(); B.sync(); };
const walkTo = (u, l) => { const p = B.at(u, l); try { XX.teleport(p.x, p.z, P.yaw || 0, p.y + .1); } catch (e) { P.x = p.x; P.z = p.z; P.y = p.y; } };

// ═══════════════ 會動的東西：岸邊的木石、要打的樁、搬在手上的券石、老龜 ═══════════════
const MV = (u, l, y, o) => { const p = B.at3(u, l, y), m = XX.rsite.mover(Object.assign({ x: p[0], y: p[1], z: p[2], yaw: B.yawAt(u), r: 1.6, solid: false, hide: true, far: 90 }, o)); m.u = u; m.l = l; return m; };
const logM = b => { const r = KP.rng(.37); for (const [z, y] of [[-.17, .13], [.16, .13], [0, .37]]) { b.mat(M.BARK, [1.1, .98, .82], .9 + r() * .2); b.pole([-1.1, y, z], [1.1 + r() * .2, y, z], .135, .12, 10, 0); b.mat(M.WOOD, [1.5, 1.3, 1.0]); b.pole([-1.105, y, z], [-1.095, y, z], .133, .12, 10, 3); b.pole([1.1, y, z], [1.115, y, z], .12, .12, 10, 3); } b.mat(M.STRAW, [.95, .82, .6]); for (const x of [-.7, .7]) b.lathe(x, .02, 0, [[.36, .20], [.37, .24], [.36, .28]], 10, 1, .8); };
const stoneM = b => { b.mat(M.STONE, [.90, .95, .97], .98); b.push(0, 0, 0, .3, .10, .06); b.box(0, -.1, 0, .92, .52, .60, { ch: .05, skip: 0 }); b.pop(); b.mat(M.STONE, [.62, .72, .52], .9); b.lump(-.1, .42, .05, .30, .035, .20, 10, 5, .1, KP.rng(.3)); };
const MATS = [['木', 299.5, 14.6], ['石', 329.0, -5.6], ['木', 315.5, 15.6], ['石', 325.6, 11.4], ['木', 327.5, 17.0], ['石', 336.5, -7.6]].map(q => MV(q[1], q[2], B.ground(q[1], q[2]), { build: q[0] === '木' ? logM : stoneM, kd: q[0] }));
const pileM = b => { b.mat(M.BARK, [1.22, 1.06, .84]); b.pole([0, -3.2, 0], [0, 0, 0], .14, .15, 12, 0); b.mat(M.WOOD, [1.5, 1.3, 1.0]); b.pole([0, 0, 0], [0, .03, 0], .15, .11, 12, 2); b.mat(M.IRON); b.pole([0, -.17, 0], [0, -.09, 0], .162, .162, 12, 0); };
const PILES = [[318.6, 4.5], [312.9, 4.6], [304.9, 4.6]].map(q => MV(q[0], q[1], 1.9, { build: pileM, r: 2.4 }));
const voussoir = b => { b.mat(M.STONE, [1.0, 1.02, .99], 1.02); b.tbox(0, 0, 0, .34, .30, .34, .44, .31, { ch: .025, skip: 0 }); }, CARRY = MV(300, 5, 0, { build: voussoir, r: .8 });
const turtleM = b => { const r = KP.rng(.52), L = 20, R = 12; b.mat(M.STONE, [.50, .56, .40], .86); b.lump(0, .20, 0, .88, .44, 1.08, L, R, .02, r); b.mat(M.STONE, [.42, .52, .32], .80); for (let k = 0; k < 13; k++) { const a = k * 2.4, d = k ? .22 * Math.sqrt(k) : 0, x = sin(a) * d, z = cos(a) * d * 1.18, y = .20 + .44 * Math.sqrt(Math.max(0, 1 - (x / .88) ** 2 - (z / 1.08) ** 2)); b.lump(x, y - .02, z, .185, .055, .20, 7, 4, .02, r); } b.mat(M.STONE, [.58, .62, .44], .84); b.lathe(0, .02, 0, [[.86, .02], [.96, .08], [.92, .15], [.84, .18]], 22, 1, 1.2); b.pole([0, .10, .92], [0, .34, 1.32], .17, .14, 12, 0); b.lump(0, .42, 1.40, .17, .145, .24, 14, 9, .02, r); b.lump(0, .37, 1.58, .11, .085, .11, 12, 7, .01, r); b.mat(M.DARK, [.12, .12, .10]); for (const e of [-1, 1]) b.lump(e * .135, .47, 1.47, .028, .032, .034, 8, 6, 0, r); b.mat(M.STONE, [.58, .62, .44], .80); for (const e of [-1, 1]) for (const z of [-.62, .66]) b.lump(e * .82, .00, z, .30, .10, .21, 10, 6, .05, r); b.mat(M.LEAF, [.55, .75, .35]); for (let k = 0; k < 9; k++) { const a = r() * TAU, d = r() * .6; b.lump(cos(a) * d, .60 - d * .25, sin(a) * d, .09 + r() * .06, .035, .09, 7, 4, .2, r); } };
const TU = MV(309.2, 1.2, -.34, { build: turtleM, r: 2, solid: false }), TUR = { mode: 0, t: 0 }; TU.yaw += Math.PI;
const REST = (() => { for (let l = 9; l < 15; l += .25) if (B.ground(305, l) > .10) return [305, l]; return [305, 11.5]; })();
function turtle(dt) { // 0 還沒來 1 卡在樁下，探出頭 2 慢慢挪開 3 完工後在淺灘曬背
  const m = TUR.mode, put = (u, l, y) => { const p = B.at3(u, l, y); TU.x = p[0]; TU.y = p[1]; TU.z = p[2]; }; TUR.t += dt; TU.hide = !m; if (!m) return; const s = TUR.t;
  if (m === 1) { put(309.2, 1.2, -.38 + .05 * sin(s * .9)); TU.pit = -.05 + .03 * sin(s * .7); TU.yaw = B.yawAt(309) + Math.PI + .18 * sin(s * .33); }
  if (m === 2) { const k = clamp(s / 9, 0, 1); put(309.2 + 2 * k, 1.2 - 9 * k, -.38 - .55 * clamp((k - .6) / .4, 0, 1)); TU.pit = .02 * sin(s * 2); TU.yaw = B.yawAt(309) + .25; if (k >= 1) TUR.mode = 0; }
  if (m === 3) { put(REST[0], REST[1], -.06); TU.pit = -.06; TU.yaw = B.yawAt(305) + .8 + .02 * sin(s * .4); }
}

// ═══════════════ 一、備料：岸邊撿，或用背包裡的木材，或花點錢請人挑來 ═══════════════
const town = () => !(TL.joined && TL.joined()) && !(G.state.m >= 0), left = a => MATS.map((m, i) => i).filter(i => a.v.indexOf(i) < 0);
function gotMat(id, st, a, is, msg) { for (const i of is) if (a.v.indexOf(i) < 0) a.v.push(i); mats(a); if (msg) toast(msg); if (a.v.length >= MATS.length) { toast('木石備齊了。'); G.finish(id, st); } else G.save(); return null; }
function mats(a) { MATS.forEach((m, i) => { m.hide = !a || a.v.indexOf(i) >= 0; }); }
G.kind('lu_mat', {
  nodes: (id, st, a) => left(a).map(i => { const m = MATS[i]; return { key: 'm' + i, p: { x: m.x, z: m.z, y: m.y }, r: 2.6, label: m.kd === '木' ? '扛起一捆木頭' : '撬起舊橋的石頭', act: () => { if (a.v.indexOf(i) >= 0) return null; puff(m); m.kd === '木' ? knock() : clink(); flt(m, (a.v.length + 1) + '/' + MATS.length); return gotMat(id, st, a, [i]); } }; }).concat([{ key: 'lu', npc: '魯大娘', quiet: true, label: '說說木石的事', act: () => matTalk(id, st, a) }]),
  start: (id, st, a) => { mats(a); if (fl().luSt) { fl().luSt = 0; B.sync(); } }, stop: () => mats(null), tick: (dt, id, st, a) => { if (a.v.length >= MATS.length) G.finish(id, st); }, line: (id, st, a) => '（' + a.v.length + '/' + MATS.length + '）'
});
function matTalk(id, st, a) {
  const l = left(a), wood = l.filter(i => MATS[i].kd === '木'), has = TL.has('wood') | 0, n = Math.min(has, wood.length), c = town(), cost = l.length * (c ? 12 : 2), cash = c ? TL.coins() : XX.player.stones | 0, ch = [];
  if (n) ch.push({ label: '交出背包裡的木材 ×' + n, pri: true, act: () => { if (!TL.take('wood', n)) return null; return gotMat(id, st, a, wood.slice(0, n), '魯大娘掂了掂：「乾的，好木頭。」'); } });
  ch.push({ label: '請挑夫把剩下的送來（' + cost + (c ? ' 文' : ' 靈石') + '）', disabled: cash < cost, reason: (c ? '銅錢' : '靈石') + '不足', act: () => { if (c) TL.addCoins(-cost, 'saga'); else XX.combat.addStones(-cost); return gotMat(id, st, a, l, '挑夫把擔子往地上一放：「修橋的料？那我少收兩文。」'); } });
  return G.dlg('魯大娘', '「還差木頭 ' + wood.length + ' 捆、石頭 ' + (l.length - wood.length) + ' 塊。」魯大娘朝塘邊努努嘴，「木頭是上回漲水沖上岸的，石頭是舊橋塌下來的，都沒有主人。搬不動也別硬來，花幾個錢請人挑，不丟臉。」', ch.concat([bye('我去塘邊找找')]));
}

// ═══════════════ 二、照著號子幹活：一聲重、一聲輕，踩在重的那一聲上最省力。亂敲也會成，只是慢 ═══════════════
const BEAT = 1.15, WK = { t: 0, n: -1, p: {} };
G.kind('lu_work', {
  nodes: (id, st, a) => { const q = st.o.jobs[a.v.length]; if (!q) return []; const p = B.at(q.u, q.l); return [{ key: 'j' + a.v.length, p, r: 2.7, label: () => q.verb + '（' + (WK.p[a.v.length] | 0) + '/' + q.n + '）', act: () => {
    const i = a.v.length; if (CUT || i >= st.o.jobs.length) return null; strike(q.u, st.o.pile ? 4.5 : q.l); const d = WK.t % BEAT, good = Math.min(d, BEAT - d) < .24, k = WK.p[i] | 0; knock(good); if (good) { ring(p, 1.5, .9); flt(p, '踩準了！', '#ffe08a'); } else flt(p, '嘿！', '#d8d2c0'); puff(p); WK.p[i] = k + (good ? 2 : 1); jobs(st, a);
    if (WK.p[i] >= q.n) { a.v.push(i); WK.p[i] = 0; if (q.done) toast(q.done); if (a.v.length >= st.o.jobs.length) endWork(id, st); else { G.save(); jobs(st, a); } } return null; } }]; },
  start: (id, st, a) => { WK.p = {}; jobs(st, a); }, stop: () => { PILES.forEach(m => { m.hide = true; }); },
  tick: (dt, id, st, a) => { if (CUT) return; const q = st.o.jobs[a.v.length]; if (!q) { endWork(id, st); return; } const p = B.at(q.u, q.l), on = near(p, 6); WK.t += dt; const n = Math.floor(WK.t / BEAT); if (n !== WK.n) { WK.n = n; if (on) { ho(n & 1); ring(p, .9, .4); } } },
  line: (id, st, a) => '（' + a.v.length + '/' + st.o.jobs.length + '）'
});
function jobs(st, a) { PILES.forEach((m, i) => { const pile = st.o.pile, k = i < a.v.length ? 1 : i === a.v.length ? clamp((WK.p[i] | 0) / st.o.jobs[i % st.o.jobs.length].n, 0, 1) : 0; m.hide = !pile; m.y = -175 + 2.35 - 1.35 * k; }); }
function endWork(id, st) { const o = st.o; if (!o.stage) { G.finish(id, st); return; } cut(o.cut || '三天後', () => { if (G.step(id) !== st) return; G.finish(id, st); stage(o.stage); if (o.after) toast(o.after); }); }

// ═══════════════ 三、塘底的老住戶 ═══════════════
const calm = (id, st) => { TUR.mode = 2; TUR.t = 0; fl().luTurtle = 1; cut0(id, st); return null; }, cut0 = (id, st) => { toast('老龜慢慢挪開，水面盪出三圈紋。走到塘心，牠回頭看了一眼。'); G.finish(id, st); };
G.kind('lu_turtle', {
  nodes: (id, st) => [{ key: 't', p: B.at(309.2, 5.8), r: 3.4, label: '看看是什麼頂著木樁', act: () => G.pages('老龜', ['第四排的樁，怎麼打都打不下去。敲一下，水裡就「咕嚕」一聲。\n\n水面慢慢鼓起一塊長滿青苔的「石頭」。石頭上，睜開了兩隻眼睛。', '「……」老龜看看木樁，又看看你。樁尖正好頂在牠背上，牠也不生氣，只是一臉「我才剛睡著」的樣子。\n\n魯大娘壓低聲音：「我奶奶說過，塘底有個老住戶，比這條路還老。人家先來的，得好好商量。」'], [
    { label: '在樁上輕輕敲三下，請牠讓一讓', pri: true, act: () => ask(id, st, '你敲了三下，不輕不重，像敲鄰居的門。\n\n老龜想了一會兒，也用尾巴在水裡拍了三下。') },
    { label: '把乾糧掰一半，放在水邊', pri: true, act: () => ask(id, st, '老龜伸長脖子，一口吃了。嚼得很慢，慢到魯大娘都打了個呵欠。\n\n然後牠把頭轉過來，等另外一半。') },
    { label: '蹲下來，陪牠安靜一會兒', pri: true, act: () => ask(id, st, '你什麼也沒說。水聲一下一下的，風把柳葉吹到牠背上。\n\n老龜呼出長長一串泡泡，好像說：好吧。') }]) }],
  start: () => { TUR.mode = 1; TUR.t = 0; }, stop: () => { if (TUR.mode === 1) TUR.mode = 0; }
});
const ask = (id, st, t) => G.pages('魯大娘', [t, '「成了，牠肯了。」魯大娘在圖紙上改了一筆，「中間這個橋洞，我開大一點，留給牠當大門。往後水漲水落，牠進進出出都不碰頭。」\n\n「修橋嘛，本來就是讓大家都過得去。」'], [{ label: '目送老龜讓路', pri: true, act: () => calm(id, st) }]);

// ═══════════════ 四、搬券石：抱起一塊，走過去，嵌進拱裡 ═══════════════
const SPOTS = [[316.1, 5.9, '東邊的小拱'], [301.9, 5.9, '西邊的小拱'], [309.0, 5.9, '正中的大拱']], YARD = [334.6, 11.9];
G.kind('lu_stone', {
  nodes: (id, st, a) => { const n = a.v.length; if (n > 2) return []; if (!a.k) return [{ key: 'y' + n, p: B.at(YARD[0], YARD[1]), r: 2.8, label: n === 2 ? '抱起龍門石' : '抱起一塊券石', act: () => { a.k = 1; clink(); toast(n === 2 ? '龍門石比別的都沉。魯大娘在上面敲了兩下：「就是它。」' : '石頭壓在手上，沉甸甸的。慢慢走。'); G.save(); return null; } }];
    const q = SPOTS[n]; return [{ key: 'p' + n, p: B.at(q[0], q[1]), r: 2.8, label: '嵌進' + q[2], act: () => { a.k = 0; a.v.push(n); CARRY.hide = true; const p = B.at(q[0], q[1]); knock(1); clink(); puff(p); ring(p, 1.8, .9); toast(['「左一點……好！」石頭咬住石頭，一點縫也沒有。', '「你看，」魯大娘拍拍拱圈，「每一塊都想往下掉，結果誰也掉不下去。」', '最後一塊落下去，全場靜了一下。然後，拱自己站住了。'][n]); if (a.v.length > 2) arch(id, st); else G.save(); return null; } }]; },
  stop: () => { CARRY.hide = true; arms(false); }, line: (id, st, a) => '（' + a.v.length + '/3）' + (a.k ? '・手上有石頭' : ''),
  tick: (dt, id, st, a) => { if (a.v.length > 2) { CARRY.hide = true; arms(false); if (!CUT) arch(id, st); return; } CARRY.hide = !a.k; arms(!!a.k); if (CARRY.hide) return; const y = P.yaw || 0; CARRY.x = P.x + sin(y) * .42; CARRY.z = P.z + cos(y) * .42; CARRY.y = P.y + .90; CARRY.yaw = y; }
});

const arch = (id, st) => cut('又過了三天', () => { if (G.step(id) !== st) return; G.finish(id, st); stage(2); });
// 主角的手：抱石頭用現成的「雙手托著」，走路時只動上半身；打樁用現成的揮砍
let armed = false; function arms(on) {
  try {
    const h = window.HERO || HERO; if (!h || !h.ready || !h.play || !h.debug) return; const d = h.debug(), up = d.indexOf('+rite_lift') >= 0, full = d.indexOf('rite_lift') === 0;
    if (!on) { if (armed && (up || full) && h.stop) h.stop(); armed = false; return; } armed = true; if (P.air || P.fly || P.swim || S.horse || P.dodge > 0) return;
    const R = XX.shifu && XX.shifu.rite; if (!R || !R.clipIn || !R.clipIn()) return; const A = XX.heroActs; if (!A.luCarry) A.luCarry = { clip: 'rite_lift', loop: 1, once: 1, sheathe: 1, layer: 'luCarry' };
    const v = hyp(P.vx || 0, P.vz || 0); if (v > 3.05) { if (!up) h.play('luCarry', { hold: 1e5 }); } else if (v > .4) { if (full) h.stop(); } else if (!up && !full) h.play('luCarry', { hold: 1e5 });
  } catch (e) { /* 替身沒有這個動作 */ }
}
function strike(u, l) { try { const p = B.at(u, l); if (hyp(p.x - P.x, p.z - P.z) > .3) P.yaw = Math.atan2(p.x - P.x, p.z - P.z); HERO.play('mine', { hold: .3 }); } catch (e) { /* 替身 */ } }

// ═══════════════ 五、橋上的收尾：一隻獅子、一盞燈 ═══════════════
G.kind('lu_trim', {
  nodes: (id, st, a) => { const L = []; if (a.v.indexOf(0) < 0) L.push({ key: 'lion', p: B.at(322.6, -2.9), r: 2.8, label: '最後一隻石獅子', act: () => G.dlg('石匠', '石匠把鑿子遞給你：「欄杆上的獅子，每一隻看的地方都不一樣。就剩這一隻，臉還沒開。你說，讓牠看哪裡？」', [['看水', '「看水好。水漲了，牠先知道。」'], ['看路的盡頭', '「行。有人回家，牠第一個看見。」'], ['看橋上跑來跑去的孩子', '石匠笑了：「那牠可忙了，脖子要刻活一點。」']].map((c, i) => ({ label: c[0], pri: true, act: () => { fl().luLion = i + 1; clink(); return G.dlg('石匠', c[1] + '\n\n你落下第一鑿，他接著刻完。小小的一張臉，慢慢有了神氣。', [{ label: '吹掉石粉', pri: true, act: () => { did(id, st, a, 0); return null; } }]); } })).concat([bye('讓我想想')])) });
    if (a.v.indexOf(1) < 0) L.push({ key: 'lamp', p: B.at(315.0, 2.9), r: 2.8, label: '掛上第一盞燈', act: () => { ring(B.at(315, 2.9), 1.6, .8); tone(520, 780, .04, .5); toast('燈掛上去，晃了兩下，穩住了。魯大娘說：「夜裡走路的人，看見燈，心就不慌。」'); did(id, st, a, 1); return null; } }); return L; },
  tick: (dt, id, st, a) => { if (a.v.length >= 2 && !CUT) opened(id, st); }, line: (id, st, a) => '（' + a.v.length + '/2）'
});
function did(id, st, a, i) { if (a.v.indexOf(i) < 0) a.v.push(i); if (a.v.length < 2) { G.save(); return; } opened(id, st); }
const opened = (id, st) => cut('又過了三天', () => { if (G.step(id) !== st) return; G.finish(id, st); fl().luOp = 0; stage(3); walkTo(333.4, -1.6); toast('石板鋪完了，欄杆也立好了。橋頭已經站滿了人，就等你解開紅布。'); });

// ═══════════════ 六、開橋：第一輛牛車、全村的人、一個孩子 ═══════════════
const LIFE = XX.qzLife, CE = { on: 0, t: 0, A: [], said: 0 }, set = (a, u, l) => { const p = B.at(u, l); a.X = p.x; a.Y = p.y; a.Z = p.z; };
const wait = () => B.shut() && !CE.on, stand = a => { a.fk = CE.on && CE.t < 60 || wait() ? 1 : 0; };      // 紅布還在：牛車、孩子、鄉親都等在橋頭
const walk = (a, dt, u, l, dir, v) => { set(a, u, l); a.W = B.yawAt(u) + (dir < 0 ? -Math.PI / 2 : Math.PI / 2); a.mv = v > 0 ? 1 : 0; a.ph = (a.ph + v * dt / a.stride) % 1; };
const CART = (a, now, dt) => { stand(a); if (!CE.on) { walk(a, dt, 337.4 + a.q.du, .2 + a.q.dl, -1, 0); return; } const v = 1.7, t = Math.max(0, CE.t - 1.5), u = 337.4 - v * t; a.fk = u < 286 ? 0 : a.fk; walk(a, dt, u + a.q.du, .2 + a.q.dl, -1, CE.t > 1.5 ? v : 0); };
const CHILD = (a, now, dt) => { stand(a); if (!CE.on) { walk(a, dt, 333, 2.9, -1, 0); a.go = 0; return; } const t = Math.max(0, CE.t - 4), v = 2.6, u = Math.max(309, 333 - v * t); walk(a, dt, u, 2.35, -1, u > 309 && t > 0 ? v : 0); a.go = u > 309 && t > 0 ? 1 : 0; if (u <= 309) a.W += 1.2; };
if (LIFE && LIFE.person && LIFE.fig) XX.onReady(() => {
  if (LIFE.err) return; const mk = (k, fn, q, o) => { const p = B.at(330, 0), a = LIFE.person(k, { fn, q, X: p.x, Y: p.y, Z: p.z, W: 0, fk: 0 }, o || {}); CE.A.push(a); return a; };
  { const a = mk('oxcart', CART, { du: 0, dl: 0 }); a.go = 1; const f = mk('farmer', CART, { du: -.6, dl: 1.35 }); f.go = 1; } mk('boy', CHILD, {}, { stand: ['kidjump'] });
  [['granny', 334.6, 4.6], ['wife2', 333.4, 5.0], ['farmer', 335.8, 4.4], ['lass', 332.4, 4.9], ['elder', 334.4, -4.7], ['labour', 333.2, -5.0], ['wife2', 335.6, -4.5], ['youth', 332.2, -4.9], ['boy', 336.6, 4.0], ['girl', 285.6, 3.4], ['merchant', 285.0, -3.4], ['farmer', 284.4, 2.8]].forEach(q => mk(q[0], stand, q)); for (const a of CE.A) if (a.q && a.q.length) { set(a, a.q[1], a.q[2]); a.W = Math.atan2(B.at(a.q[1] > 310 ? 326 : 292, 0).x - a.X, B.at(a.q[1] > 310 ? 326 : 292, 0).z - a.Z); }
}, 'lu:folk');
// 橋頭的紅布：一條紅綢橫在橋口，正中一個大花結；解開以後滑到地上
const RIBM = B.at3(B.RIB.u, 0, B.deck(B.RIB.u)), RB = { t: -1, m: XX.rsite.mover({ x: RIBM[0], y: RIBM[1], z: RIBM[2], yaw: B.yawAt(B.RIB.u), r: 4.4, far: 90, solid: false, hide: true, build(b) {
  const r = KP.rng(.41), red = [.86, .13, .10], Y = z => 1.12 - .30 * (1 - (z / 3.6) ** 2); for (const e of [-1, 1]) { b.mat(M.BARK, [1.05, .92, .78]); b.pole([0, -.3, e * 3.62], [0, 1.52, e * 3.62], .055, .045, 9, 2); b.mat(M.CLOTH, red).aux(0); b.lump(0, 1.16, e * 3.62, .11, .13, .11, 10, 7, .08, r); b.sheet((s, t) => [.07 + .03 * sin(t * 5 + s * 3), 1.12 - t * .62, e * 3.62 + (s - .5) * .20], 4, 7, .2, .6, (s, t) => t * .5); }
  b.mat(M.CLOTH, red).aux(0); b.sheet((s, t) => { const z = -3.6 + 7.2 * s; return [.03 * sin(z * 5) * t + .02 * sin(z * 11 + t * 3), Y(z) - t * (.26 + .03 * sin(z * 3)), z]; }, 46, 4, 7.2, .3, 0);
  for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; b.lump(.10, .80 + cos(a) * .17, sin(a) * .17, .07, .12, .12, 9, 6, .10, r); } b.lump(.15, .80, 0, .10, .11, .11, 10, 7, .06, r); for (const e of [-1, 1]) b.sheet((s, t) => [.10 + .03 * sin(t * 6 + e), .72 - t * .62, e * (.08 + t * .10) + (s - .5) * .16], 4, 8, .16, .62, (s, t) => t * .5); } }) };
function ribbon(dt) { const m = RB.m; if (B.shut()) { RB.t = 0; m.hide = false; m.y = RIBM[1]; m.pit = 0; return; } if (RB.t < 0 || CE.on !== 1) { m.hide = true; RB.t = -1; return; } RB.t += dt; const k = clamp(RB.t / .9, 0, 1); m.y = RIBM[1] - 1.55 * k * k; m.roll = 0; if (k >= 1) { m.hide = true; RB.t = -1; } }
const place = () => { for (const a of CE.A) if (a.q && a.q.length) { set(a, a.q[1], a.q[2]); } };
const SAY = [[.4, '魯大娘清了清嗓子，半天只說出一句：「走吧，都走走看。」'], [3.2, '老黃牛在橋頭停了一下，低頭聞聞石板，然後穩穩地踏了上去。'], [8.5, '車輪壓過石板，咯噔、咯噔。車上的雞蛋，一個也沒破。'], [14, '一個孩子跑到橋中央，低頭看看自己的腳，忽然大叫：「奶奶！我的鞋子是乾的！」'], [18, '他奶奶站在橋頭，一邊笑，一邊拿袖子擦眼睛。']];
G.kind('lu_open', {
  start: () => { CE.on = 0; if (fl().luOp) { fl().luOp = 0; B.sync(); } }, nodes: (id, st, a) => CE.on ? [] : [{ key: 'o', p: B.at(332.2, -.6), r: 3.6, label: '解開橋頭的紅布', act: () => { CE.on = 1; fl().luOp = 1; G.save(); B.sync(); CE.t = 0; CE.said = 0; place(); tone(523, 523, .05, .3); tone(784, 784, .04, .5); try { XX.ui.banner('開橋', '官道又通了', 'gold'); } catch (e) { /* hud */ } return null; } }],
  busy: () => CE.on === 1, stop: () => { if (CE.t < 20) CE.on = 0; }, target: () => (CE.on ? null : undefined),
  tick: (dt, id, st) => { if (!CE.on) return; while (CE.said < SAY.length && CE.t > SAY[CE.said][0]) toast(SAY[CE.said++][1]); if (CE.t > 20.5) G.finish(id, st); }
});
XX.reg('tick', dt => { turtle(dt); ribbon(dt); if (CE.on) { CE.t += dt; if (CE.t > 60) CE.on = 0; } if ((poll -= dt) > 0) return; poll = .7; const d = G.state.done.lu1, o = G.state.on.lu1; if (d && TUR.mode !== 3 && B.stage() >= 3) { TUR.mode = 3; TUR.t = 0; } else if (!d && (TUR.mode === 3 || TUR.mode === 1 && !o)) TUR.mode = 0; }, 'lu:tale'); let poll = 0;

// ═══════════════ 七、人與支線 ═══════════════
G.places.lubank = ['官道水塘', 338.6, 23.7]; G.places.lubridge = ['官道石橋', 336.0, 22.6];
const done = () => !!G.state.done.lu1, name = () => fl().luName || '石橋';
G.res.魯大娘 = { title: '修橋的木匠', look: 'woman,old,brown,headband', at: 'lubank', idle: f => done() ? ['「你看，牛車過去了，連鈴鐺都沒亂響。」魯大娘瞇著眼，聽得很享受。', '「有人問我，修這橋賺了多少。我說，賺了好多聲早。每個過橋的人，都跟我說早。」', ['', '「你那隻看水的獅子，前幾天鼻子上停了隻翠鳥，一人一鳥……不，一獅一鳥，看了一下午。」', '「你那隻看路的獅子，趕夜路的人都說，遠遠看見牠，就知道快到家了。」', '「你那隻看孩子的獅子，現在鼻子都給摸亮了。」'][f.luLion | 0] || '「石頭會老，人會走，路還在就好。」', '「塘底那位老鄰居，出太陽就上來曬背。你去看牠，記得走輕一點。」'] : f.luSt ? ['「慢慢來。橋是要給人走一百年的，不差這兩天。」', '「我姓魯。人家都問，是不是魯班的後人。我說是，就是遠得族譜都不認。」'] : ['「過木板道慢點走，那邊第三塊會翹。我每天補，它每天翹。」', '「我姓魯。人家都問，是不是魯班的後人。我說是，就是遠得族譜都不認。」'] };
G.res.趕車的老何 = { title: '官道車夫', look: 'man,old,brown,strawhat', at: [336.4, 19.2], idle: () => ['「以前到這裡，要把一車菜卸下來，一擔一擔挑過去。現在？打個盹就過了。」', '「我跟我家老牛說，這座' + name() + '，有{師兄}一份。牠『哞』了一聲。牠平常不理人的。」', '「石碑上的名字，我一個字一個字摸過了。我不識字，摸著心裡踏實。」'], when: done };
{ // 認得的人也會提一句：只在原來的話後面多一輪，不動他們自己的詞
  const more = (n, t) => { const r = G.res[n]; if (!r) return; const o = r.idle; r.idle = function (f, z) { const a = typeof o === 'function' ? o(f, z) : o, b = Array.isArray(a) ? a : [a]; return done() ? b.concat([typeof t === 'function' ? t() : t]) : b; }; };
  more('田老漢', () => '「東頭那座' + name() + '，我昨天特地去走了三趟。沒事，就是想走走。」他嘿嘿笑，「碑上把我的名字刻在前頭，我說刻小一點，他們不肯。」');
  more('孟獵戶', '「修橋的木頭，有兩根是我扛去的。」孟獵戶難得笑了一下，「我老婆從前最怕走那段水路。現在好了。」');
}
side('lu1', '修橋鋪路', '青州人情', '2.1', '魯大娘', ['「慢點、慢點！那塊板子會翹！」一位捲著袖子的大娘衝你喊。她手裡一把錘子，嘴裡還咬著三根釘子。', '「這官道原來有座石橋。前年發大水，橋塌了，水積在這兒，就成了塘。」魯大娘把釘子吐進手心，「大家搭了條木板道，窄，又滑。牛車要卸了貨才過得去，老人家過一趟，腿要抖半天。」', '「我想把橋修回來。石匠有，力氣大的也有，就缺一個……」她上下看看你，「就缺一個肯停下來聽我說話的人。你願不願意搭把手？」'], [
  L('看看水塘和舊橋', [[[330.2, 31.6], '會翹的木板道', '木板長長短短，補了又補。每一根繩結都打得很仔細。\n\n有人每天來修它。'], [[329.4, 18.0], '塌掉的舊橋', '橋墩歪在水裡，長滿青苔。石頭還是好石頭，扶起來就能用。'], [[288.4, 14.6], '陷住的板車', '車輪陷進泥裡，主人只好把菜一筐一筐抱走。\n\n車板上用炭寫著：「車送給修橋的人當柴燒。」下面又添了一行：「不燒，等橋好了還你。」']]),
  Z('lu_mat', 'lubank', '在塘邊備齊修橋的木石'),
  Z('lu_work', [318.6, 30], '跟著號子，把第一批木樁打下去', { pile: 1, stage: 1, after: '四排木樁，整整齊齊。石匠們也來了。', jobs: [{ u: 318.6, l: 5.9, n: 8, verb: '掄錘打樁', done: '第一根，穩了。號子聲響起來：「嘿──喲！」踩著重的那一聲，最省力。' }, { u: 312.9, l: 5.9, n: 8, verb: '掄錘打樁', done: '第二根也下去了。對岸有人跟著喊號子，喊得比你還大聲。' }, { u: 304.9, l: 5.9, n: 8, verb: '掄錘打樁', done: '第三根。魯大娘把耳朵貼在樁上聽：「吃到硬土了，好！」' }] }),
  Z('lu_turtle', [309, 24], '有一根樁怎麼也打不下去，去看看'),
  Z('lu_stone', 'lubank', '搬券石，把三個橋拱合起來'),
  Z('lu_work', [326, 20], '在橋面上鋪石板', { jobs: [{ u: 322.6, l: 1.5, n: 6, verb: '夯實石板', done: '石板一敲，聲音又清又實。底下沒有空的地方。' }, { u: 321.6, l: -1.2, n: 6, verb: '夯實石板', done: '「中間這一條，留給走路的人。」魯大娘說，「兩邊的溝，留給車輪。」' }] }),
  Z('lu_trim', [320, 20], '最後兩件小事：一隻獅子，一盞燈'),
  Z('lu_open', 'lubridge', '橋修好了，去橋頭開橋'),
  T('魯大娘', '給新橋起個名字', () => ['人群散了，魯大娘還站在橋上，一塊石板一塊石板地走過去，又走回來。', '「四十年前，我爹也想修這座橋。圖紙畫好了，人沒等到。」她把一張發黃的紙摺好，收進懷裡，「今天走上去，跟他圖上畫的一樣高。」', '「石碑我請人刻了，出過力的，一個不漏。」她指指橋頭那隻馱碑的石龜，「你的名字也在上面。就剩橋名空著。你來起。」'], '……', [
    ['「叫同渡橋吧。大家一起過去。」', '「同渡橋。」魯大娘念了兩遍，「好，有人味。」\n\n石匠當場開鑿。最後一筆落下的時候，塘心冒了一串泡泡，好像也有誰同意了。', { flag: { luName: '同渡橋' } }], ['「叫平安橋。走過去的人，都平平安安。」', '「平安橋。」魯大娘點點頭，「老人家最愛聽這兩個字。」\n\n石匠當場開鑿。最後一筆落下的時候，塘心冒了一串泡泡，好像也有誰同意了。', { flag: { luName: '平安橋' } }], ['「叫大娘橋。誰修的，就叫誰。」', '「不行不行！我臉皮薄！」魯大娘擺了半天手，回頭一看，石匠已經刻完「大」字了。\n\n她背過身去，用袖子抹了抹臉：「……風大。」', { flag: { luName: '大娘橋' } }]])
], { st: 180, exp: 20, coin: 60 }, { early: 't' });
XX.luTale = { CE, TUR, WK, MATS, PILES, CARRY, RB, cut: () => CUT, REST, BEAT };
