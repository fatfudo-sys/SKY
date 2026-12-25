// 99-rp-sect-4-move.js — 搬家：什麼時候該住哪一階（看劇情走到哪，舊存檔一次補到位）、交鑰匙的那一幕、擴地、住處總覽（選單「洞府」）。
//   XX.home.sect.due()、move()、scene（begin／next／skip）。帶東西走的規則在 99-rn-home-1-core.js 的 HOME.promote。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, HOME = XX && XX.home, SK = HOME && HOME.sect; if (!SK || !SK.xuan || !HOME.panel) return;
const D = document, body = D.body, P = S.player, cam = S.cam, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, tryq = f => { try { return f(); } catch (e) { return undefined; } }, say = t => tryq(() => XX.ui.toast(t)), snd = k => tryq(() => HOME.place.snd(k)), T = HOME.TIERS;
const el = (t, c, x, p) => { const e = D.createElement(t); if (c) e.className = c; if (x != null) e.innerHTML = x; if (p) p.appendChild(e); return e; }, KAI = '"Kaiti TC","STKaiti","DFKai-SB","BiauKai","KaiTi","Noto Serif TC","Songti TC","PMingLiU",serif', SERIF = '"Noto Serif TC","Songti TC","Source Han Serif TC","PMingLiU",serif';
const { M, C, parts: Q } = IN.kit;

// ---- 趙小安抱來的第一盆藥苗 ------------------------------------------------------------------------------------------------------------------------
IN.kind('h_herbpot', { size: [.5, .5], h: .62, contact: .7, build(b, o, lod) { const r = Q.rng(.37), cer = [.62, .36, .24]; b.mat(M.CERAMIC, cer); b.lathe(0, 0, 0, [[.12, 0], [.13, .02], [.19, .20], [.205, .26], [.185, .27], [.17, .22], [0, .215]], lod ? 10 : 20); b.mat(M.CLOTH, [.72, .18, .13]).aux(0); b.lathe(0, .17, 0, [[.192, 0], [.197, .02], [.200, .035]], lod ? 10 : 18); b.push(.02, .19, .195); b.box(-.05, -.02, 0, .10, .035, .02, { ch: .008, skip: 0 }); b.box(.05, -.03, 0, .10, .035, .02, { ch: .008, skip: 0 }); b.pop();
  for (let i = 0; i < 7; i++) { const a = i * 2.4, q = .10 * Math.sqrt(i / 7), x = Math.cos(a) * q, z = Math.sin(a) * q, h = .14 + r() * .16; b.mat(M.BAMBOO, [.5, .72, .36]).aux(0); b.pole([x, .21, z], [x * 1.5, .21 + h, z * 1.5], .006, .004, 4, 0); for (let k = 0; k < (lod ? 3 : 6); k++) IN.kit.farm.leaf(b, [x * 1.5, .21 + h * (.55 + k * .09), z * 1.5], a + k * 1.9, .25 + r() * .4, .10 + r() * .05, .032, [[.40, .62, .26], [.48, .68, .30], [.34, .54, .24]][k % 3], 24); if (i % 3 === 0) IN.kit.farm.flower && tryq(() => IN.kit.farm.flower(b, x * 1.5, .23 + h, z * 1.5, .03, [.93, .90, .98])); } } });
XX.onReady(() => { HOME.item('herb_pot', { name: '第一盆藥苗', k: 'h_herbpot', cat: 'out', sz: 's', el: '木', cost: {}, style: 'tile', one: 1, gift: 1, text: '趙小安從外門藥圃一路抱過來的，盆上還繫著紅繩' }); const R = HOME.rooms.xuan; if (R) R.start.push({ item: 'herb_pot', at: [9.25, 8.75], r: 0 }); }, 'sect:pot');

// ---- 該住哪一階 ------------------------------------------------------------------------------------------------------------------------------------
// 入宗 → 黃階；第 22 回起（首次歷練回來）→ 玄階。更後面的身分目前也住玄階
SK.due = function () { const TL = XX.townLife, c = XX.ch1 && XX.ch1.state; if (!TL || !TL.joined || !TL.joined()) return 'cabin'; return c && (c.chapter | 0) >= 22 ? 'xuan' : 'huang'; };
const no = id => T.findIndex(t => t.id === id), calm = () => XX.state === 'play' && !IN.active && !IN.busy && !XX.player.dead && !tryq(() => XX.ui.talkOpen()) && !(tryq(() => XX.enemySys.inCombat) > 0) && !(HOME.dawn && HOME.dawn.state.on) && !tryq(() => XX.saga && XX.saga.playing && XX.saga.playing());
const WHO = { huang: { name: '周執事', title: '外門庶務執事', look: 'man,grey,topknot,robe' }, xuan: { name: '趙小安', title: '外門師弟', look: 'boy,young,white,headband' } };
SK.move = function (to) {      // 東西先搬好，鑰匙等玩家第一次走進新家再交
  const s = HOME.state(); to = to || SK.due(); if (no(to) <= no(s.tier)) return false; const r = HOME.promote(to); if (!r.ok) return false; const m = HOME.data('move'); m.scene = to; m.from = m.from || r.from; HOME.save(true); if (IN.near) IN.near(HOME.roomId());
  const q = IN.defs[HOME.roomId()].name; if (XX.ui && XX.ui.banner) tryq(() => XX.ui.banner('遷居　' + q, T[no(to)].name + '，' + (to === 'huang' ? '大殿後方的山壁下' : '大殿後方的竹林裡'))); setTimeout(() => IN.active || say(WHO[to].name + '在「' + q + '」等你，選單裡按「回府」就到。'), 2600); return true;
};
let chk = 2; XX.reg('tick', Object.assign(function homeMove(dt) { if ((chk -= dt) > 0) return; chk = 1.5; if (!calm() || !HOME.roomId()) return; if (no(SK.due()) > no(HOME.state().tier)) SK.move(); }, { label: 'homeMove' }));

// ---- 交鑰匙 --------------------------------------------------------------------------------------------------------------------------------------------
el('style', null, `
#hmM{position:fixed;inset:0;z-index:45;display:none;cursor:pointer;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}#hmM.on{display:block}
#hmM i{position:absolute;left:0;right:0;height:11%;background:#0b0705;transition:transform .7s cubic-bezier(.2,.7,.2,1)}#hmM i.u{top:0;transform:translateY(-101%)}#hmM i.d{bottom:0;transform:translateY(101%)}#hmM.go i{transform:none}
#hmM .c{position:absolute;left:50%;bottom:calc(14% + env(safe-area-inset-bottom));width:min(760px,calc(100% - 32px));transform:translateX(-50%);box-sizing:border-box;padding:15px 26px 17px 96px;min-height:92px;border-radius:5px;background:linear-gradient(172deg,#f8f1e1,#ecdfc6 72%,#e4d5b7);border:1px solid rgba(112,84,40,.55);box-shadow:0 8px 30px rgba(20,12,4,.42),inset 0 0 0 1px rgba(255,255,255,.6);color:#26221e;font-family:${SERIF};opacity:0;transition:opacity .3s}#hmM .c.on{opacity:1}
#hmM .c em{position:absolute;left:22px;top:18px;width:54px;height:54px;border-radius:4px;background:#b23a2c;color:#fff3da;font:400 32px/54px ${KAI};text-align:center;font-style:normal}#hmM .c b{display:block;font:400 20px/1.3 ${KAI};letter-spacing:.1em;color:#6d2417}#hmM .c b small{margin-left:10px;font:500 13px/1 ${SERIF};letter-spacing:.04em;color:#75603a}#hmM .c p{margin:5px 0 0;font-size:18px;line-height:1.65;letter-spacing:.03em}
#hmM .n{position:absolute;right:16px;bottom:9px;width:0;height:0;border:7px solid transparent;border-top-color:#b23a2c;border-bottom:0;animation:hmMn 1s infinite alternate}@keyframes hmMn{to{transform:translateY(4px)}}
#hmM .s{position:absolute;right:calc(14px + env(safe-area-inset-right));top:calc(14px + env(safe-area-inset-top));min-width:76px;min-height:44px;padding:0 18px;border-radius:22px;border:1px solid rgba(240,214,160,.55);background:rgba(28,19,10,.62);color:#f6e6c2;font:500 16px/1 ${SERIF};letter-spacing:.12em;cursor:pointer}
#hmM .k{position:absolute;left:50%;top:71%;transform:translate(-50%,-50%) scale(.9);opacity:0;text-align:center;padding:26px 74px 24px;background:radial-gradient(closest-side,rgba(24,15,8,.86),rgba(24,15,8,.62) 60%,rgba(24,15,8,0));color:#ffeec4;font-family:${KAI};pointer-events:none}#hmM .k.on{opacity:1;transform:translate(-50%,-50%);transition:opacity .5s,transform .6s cubic-bezier(.2,1.4,.4,1)}#hmM .k svg{display:block;width:92px;height:92px;margin:0 auto 6px;filter:drop-shadow(0 3px 8px rgba(0,0,0,.6))}#hmM .k h2{margin:0;font-size:46px;font-weight:400;letter-spacing:.18em;text-indent:.18em}#hmM .k span{font-size:18px;letter-spacing:.14em;opacity:.9}
@media (max-height:480px){#hmM .c{padding:9px 20px 10px 72px;min-height:66px;bottom:calc(12% + env(safe-area-inset-bottom))}#hmM .c em{left:14px;top:12px;width:44px;height:44px;font-size:26px;line-height:44px}#hmM .c b{font-size:17px}#hmM .c p{font-size:16px;line-height:1.5;margin-top:2px}#hmM .k{padding:10px 60px;top:70%}#hmM .k svg{width:56px;height:56px}#hmM .k h2{font-size:34px}#hmM .k span{font-size:15px}}
@media (max-width:560px){#hmM .c{padding:13px 16px 18px 68px}#hmM .c em{left:12px;top:14px;width:44px;height:44px;font-size:26px;line-height:44px}#hmM .c p{font-size:17px}#hmM .k{padding:26px 44px;white-space:nowrap}#hmM .k h2{font-size:36px}}
body.hm-move :is(#xh,#xhMid,#vpad,#tgRet,#xpPrompt,#xhPrompt,#mjBar,#xhHint,#hmGo,#xhToasts,#xhQk,#fmTag){opacity:0!important;pointer-events:none!important}
`, D.head);
const KEY = '<svg viewBox="0 0 92 92" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M31 24c-11 0-18 8-18 17s8 17 18 17c7 0 13-4 16-9l32-2v10h-7v-9" stroke="#4a2c0c" stroke-width="11"/><path d="M31 24c-11 0-18 8-18 17s8 17 18 17c7 0 13-4 16-9l32-2v10h-7v-9" stroke="#e8b84e" stroke-width="6.5"/><circle cx="31" cy="41" r="6.5" stroke="#4a2c0c" stroke-width="5" /><path d="M20 55c-4 9-3 17 1 26M27 58c-1 8 1 14 5 20" stroke="#c23a28" stroke-width="4.5"/></svg>';
// 每一句：[說的話, 鏡頭看哪裡 { x, z, h 畫面高 }, 進到這一句要做的事]
// 站的地方：前面沒有樹、也沒有門樓擋著鏡頭；玩家搬了東西過去就往旁邊讓
const AT = { huang: { me: [4.5, 14.5], he: [5.1, 13.1], prop: [6.0, 13.4], out: [[5.7, 14.8, 0]] }, xuan: { me: [7.3, 21.9], he: [7.7, 20.5], prop: [6.7, 20.5], out: [[6.1, 21.1, 0]] } };
const free = p => { let B = p, b = 1e9; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const x = p[0] + i * .4, z = p[1] + j * .4, d = i * i + j * j; if (d < b && IN.reachable(x, z)) { b = d; B = [x, z]; } } return B; };
const LINES = {
  huang: (m, W) => [['來了？名冊上添了你的名字，這院子就歸你住。門檻高，抬腳。', { x: 4.9, z: 13.9, h: 7.6 }], ['接著！先掃，再修仙。', { x: 5.2, z: 13.8, h: 6.2 }, broom], ['正屋朝南，冬天曬得到太陽。東邊那間石室是前輩一錘一錘鑿出來的，靜得很，打坐正好。', { x: 13.5, z: 6.5, h: 15 }], ['山泉從壁上下來，一年到頭不斷，兩塊坡田靠它澆。', { x: W - 3.5, z: 13.5, h: 12 }], ['你老家的東西都替你搬來了，照原來的位子擺，灶上那鍋粥都沒灑。鑰匙，收好。', { x: 4.9, z: 13.9, h: 6.8 }, 'key']],
  xuan: (m, W) => [[m.from === 'cabin' ? '師兄！周執事原本替你留了雲棲小院，誰曉得你升得這麼快，鑰匙還沒捂熱，就換成這一把了。' : '師兄！恭喜！楓谷那一趟之後，長老們點了頭，這座院子就撥給你了。', { x: 7.4, z: 21.2, h: 7.6 }], ['喏，這是第一盆藥苗，我從藥圃一路抱過來的，一片葉子都沒掉。', { x: 7.2, z: 21.1, h: 6 }, pot], ['正屋旁邊是丹房，爐子是舊的，火性卻穩，青藜長老還誇過。', { x: 18.5, z: 5, h: 15 }], ['順著木廊走到底，是水上的靜室。夜裡聽竹子、聽水，什麼心事都沉得下去。', { x: 21.5, z: 16.5, h: 14 }], ['舊院子的東西一件沒少，地裡的苗也連土搬來了。鑰匙給你，改天請我喝茶！', { x: 7.4, z: 21.2, h: 6.8 }, 'key']]
};
const A = SK.scene = { on: false, i: -1 }; let R = null; const E = {};
function broom() { snd('put'); A.prop = IN.add('c_broom', ...AT.huang.prop, 0, { free: true, fixed: true }, true); }
function pot() { snd('put'); A.prop = IN.add('h_herbpot', ...AT.xuan.prop, 0, { free: true, fixed: true }, true); if (A.prop) A.prop.t0 = 0; }
function mk() { if (R) return; R = el('div', null, '<i class="u"></i><i class="d"></i><div class="k">' + KEY + '<h2></h2><span></span></div><div class="c"><em></em><b></b><p></p><div class="n"></div></div>', body); R.id = 'hmM'; E.c = R.querySelector('.c'); E.em = R.querySelector('em'); E.b = R.querySelector('b'); E.p = R.querySelector('p'); E.k = R.querySelector('.k'); E.x = el('button', 's', '略過', R); E.x.type = 'button'; E.x.addEventListener('click', e => { e.stopPropagation(); A.skip(); }); R.addEventListener('pointerdown', e => { if (e.target === E.x) return; e.preventDefault(); e.stopPropagation(); if (HOME.eatClick) HOME.eatClick(); A.next(); }); }
A.begin = function (id) {      // 走進新家的第一步
  if (A.on || !IN.active || !HOME.isHome() || !LINES[id]) return false; mk(); const W = IN.room.size[0], m = HOME.data('move'), w = WHO[id]; Object.assign(A, { on: true, id, i: -1, W, L: LINES[id](m, W), t: 0, kd: cam.dist, prop: null, v: { x: 5.2, z: AT[id].me[1] + 1, h: Math.max(9, cam.dist) } }); HOME.hush = true; if (XX.state === 'play') XX.setState('menu'); body.classList.add('hm-move');
  const Z = AT[id], me = free(Z.me), at = IN.toWorld(me[0], me[1]); P.x = at[0]; P.z = at[1]; P.vx = P.vz = 0; P.yaw = PI; if (!A.who) { const h = free(Z.he); if (Math.hypot(h[0] - me[0], h[1] - me[1]) < .7) h[1] -= .9; A.who = IN.addPerson({ id: 'homeKeeper', name: w.name, who: w.name, look: w.look, x: h[0], z: h[1], yaw: 0 }); } E.em.textContent = w.name[0]; E.b.innerHTML = w.name + '<small>' + w.title + '</small>'; E.k.className = 'k'; R.className = 'on'; void R.offsetWidth; R.classList.add('go'); A.wait = .9; return true;
};
A.next = function () {
  if (!A.on) return; if (A.i >= 0 && A.t < .35) return; if (A.end) { fin(); return; } if (++A.i >= A.L.length) { fin(); return; } A.t = 0; const q = A.L[A.i]; E.p.textContent = '「' + q[0] + '」'; E.c.classList.add('on'); if (q[2] === 'key') { A.key = 1; } else if (q[2]) q[2](); else snd('step');
};
function card() { A.end = 1; A.t = 0; E.c.classList.remove('on'); E.k.querySelector('h2').textContent = IN.room.name; E.k.querySelector('span').textContent = T[no(A.id)].name + '　鑰匙到手'; E.k.classList.add('on'); snd('done'); petals(qName === 'low' ? 26 : 70); }
function petals(n) { const O = IN.O; for (let i = 0; i < n && parts.length < 1200; i++) spawnPart(O[0] + A.v.x + (Math.random() - .5) * 11, O[1] + 3.5 + Math.random() * 4, O[2] + A.v.z + (Math.random() - .5) * 11, .25, -.35, .15, [[.98, .84, .86], [.95, .70, .74], [.98, .86, .52]][i % 3], .04, .9, 5 + Math.random() * 3, 1); }
A.skip = function () { if (A.on) fin(); };
function clean() { A.on = false; A.end = A.key = 0; if (A.prop && !A.prop.gone) IN.remove(A.prop); A.prop = null; if (R) R.className = ''; if (E.c) E.c.classList.remove('on'); body.classList.remove('hm-move'); IN.viewAt = null; HOME.hush = false; }
function fin() { const k = A.kd; const m = HOME.data('move'); delete m.scene; delete m.from; HOME.save(true); clean(); cam.dist = k; if (XX.state === 'menu') XX.setState('play'); XX.emit('homeMoved', A.id); setTimeout(() => { if (HOME.tell) HOME.tell(); if (HOME.isHome()) say('想添什麼、換位置，按「佈置」；擴地、添田看選單裡的「洞府」。'); }, 900); if (A.who) { const n = A.who, W = A.W; n.busyT = 0; n.q.path = [[n.x, n.z, 0]].concat(AT[A.id].out, [[4.9, W - 1.2, 1e6]]); n.path = null; n.stop = 0; n.wait = 0; n.q.pass = 1; n.q.speed = 1.3; A.leave = n; } A.who = null; }
IN._on.push({
  tick(dt, raw) {
    const n = A.leave; if (n && !A.on) { if (n.z > A.W - 1.5 || (n.age = (n.age || 0) + dt) > 20) { n.q.when = () => false; A.leave = null; } }
    if (!A.on) return; if (XX.state !== 'menu') { fin(); return; } const d = Math.min(raw || dt, .1); A.t += d; if (A.wait > 0 && (A.wait -= d) <= 0) A.next(); const q = A.L[Math.max(0, A.i)][1], tall = innerHeight > innerWidth ? 1.35 : 1, k = 1 - Math.exp(-d * 2.4), v = A.v; v.x += (q.x - v.x) * k; v.z += (q.z - v.z) * k; v.h += (q.h * tall - v.h) * k; IN.viewAt = { x: v.x, z: v.z, sx: 0, sy: .10 }; cam.dist = v.h;
    if (A.who && A.who.fig) { A.who.busyT = 1; A.who.fig.yaw = Math.atan2(P.x - A.who.fig.x, P.z - A.who.fig.z); } P.yaw = Math.atan2((A.who && A.who.fig ? A.who.fig.x : P.x) - P.x, (A.who && A.who.fig ? A.who.fig.z : P.z - 1) - P.z);
    if (A.key && !A.end && A.t > 3.2) card(); else if (A.end && A.t > 4.2) fin(); else if (!A.end && A.i >= 0 && A.t > 3.2 + A.L[A.i][0].length * .13) A.next();
  },
  close() { if (A.on) clean(); A.who = A.leave = null; }
});
{ const nx = A.next; A.next = function () { if (A.on && A.key && !A.end) { if (A.t < .35) return; card(); return; } nx(); }; }      // 最後一句按下去：亮出鑰匙
addEventListener('keydown', e => { if (!A.on || /^F\d+$/.test(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (e.code === 'Escape') A.skip(); else A.next(); }, true);
let pend = 0; XX.on('interiorEnter', () => { if (HOME.isHome() && HOME.data('move').scene === HOME.state().tier) { HOME.hush = true; pend = .01; } });
IN._on.push({ tick(dt) { if (pend && HOME.isHome() && !IN.busy && XX.state === 'play') { pend += dt; if (pend > .12) { pend = 0; if (!A.begin(HOME.state().tier)) HOME.hush = false; } } }, close() { if (pend) HOME.hush = false; pend = 0; } });

// ---- 擴地：人在家裡就淡黑一下，睜眼院子已經大了 ----------------------------------------------------------------------------------------------------------
XX.on('homeExpanded', side => { if (!HOME.isHome()) return; const a = IN.toRoom(P.x, P.z), id = HOME.roomId(), yaw = P.yaw; setTimeout(() => { HOME.panel.close(); IN.enter(id, { at: { x: a[0], z: a[1], yaw } }); setTimeout(() => say('山壁往後退，院牆往外移：' + side + ' 公尺見方了'), 1500); }, 1300); });

// ---- 住處總覽（用設施面板的殼）--------------------------------------------------------------------------------------------------------------------------
const needs = c => Object.keys(c || {}).map(k => { const id = k === '靈石' ? k : HOME.idOf(k) || k; return { id, name: k, n: c[k], have: HOME.have(k) }; }), NEXT = ['入宗之後，周執事會撥一座院子給你', '從落霞楓谷歷練回來（第二十二回）之後', '晉升內門之後的事，眼下還沒有院子可撥', '', ''];
HOME.panel.reg('house', {
  seal: '府', get title() { return IN.room ? IN.room.name : '洞府'; }, fac: null, lv: () => HOME.tier().name, cols: 2,
  foot() { const t = HOME.tier(), b = HOME.burden(); return '<b>' + t.side + ' × ' + t.side + '</b> 公尺　靈田 <b>' + HOME.placed('field') + '</b> / ' + t.fields + '　承載 <b>' + b.n + '</b> / ' + b.max; },
  list() {
    const t = HOME.tier(), s = HOME.state(), g = t.grow[s.grown], st = HOME.stat(), R = HOME.facCard ? [HOME.facCard()] : []; const TR = [{ k: 'h_table' }];
    R.push({ key: 'grow', name: '擴地', sub: g ? t.size[s.grown] + ' → ' + t.size[s.grown + 1] + ' 公尺' : '已經開闊到底', parts: [{ k: t.no > 1 ? 'h_gate2' : t.no ? 'h_gate1' : 'c_gate' }], pk: 'hs_gate' + t.no });
    R.push({ key: 'field', name: '添田', sub: t.fields < t.field[1] ? t.fields + ' → ' + (t.fields + 1) + ' 塊' : '已經開滿', parts: [{ k: HOME.items.field.k, opt: { it: 'field', uid: -1 } }], pk: 'hs_field' });
    R.push({ key: 'aura', name: '靈韻風水', sub: st.aura + ' / ' + st.full, parts: HOME.items.h_censer ? [{ k: 'h_censer' }] : TR, pk: 'hs_aura' }); R.push({ key: 'next', name: '遷居', sub: T[t.no + 1] ? T[t.no + 1].name : '已是最高', parts: [{ k: 'h_lamp' }], pk: 'hs_next' });
    if (t.no) R.push({ key: 'old', name: '老家', sub: '沈家小木屋', parts: [{ k: 'c_stove' }], pk: 'hs_old' }); return R;
  },
  detail(q) {
    const t = HOME.tier(), s = HOME.state(), B = { title: q.name, parts: q.parts, pk: q.pk, rows: [] };
    if (q.key === 'fac') return HOME.facCard(true);
    if (q.key === 'grow') { const c = t.grow[s.grown]; if (!c) return Object.assign(B, { text: t.no ? '這塊地已經擴到底了。再要寬敞，就得等下一次遷居。' : '沈家後院就這麼大，擠一擠反而暖和。' }); const m = HOME.short(c).length; return Object.assign(B, { tag: '擺設與作物都不動', text: t.id === 'huang' ? '山壁往後退四公尺，石室多鑿一進，前院更寬，多兩塊田的地方。' : '竹林往後退六公尺，前面多出一片園子，塘邊添一座望月亭。', rows: [['大小', t.size[s.grown] + ' → <b>' + t.size[s.grown + 1] + '</b> 公尺見方']], need: needs(c), btns: [{ t: '擴地', pri: true, off: !!m, fn() { const r = HOME.expand(); if (!r.ok) { snd('no'); say(r.why); return; } snd('done'); HOME.panel.stamp('院子開闊了'); HOME.panel.refresh(); } }], note: m ? '材料還不夠' : '' }); }
    if (q.key === 'field') { const full = t.fields >= t.field[1], c = { 靈石: t.extra }, m = HOME.short(c).length, free = t.fields - HOME.owned('field'), dn = XX.farm.deedNote ? XX.farm.deedNote() : '', wait = dn && !full; return Object.assign(B, { text: full ? '這一階的田已經開滿了。' : '請人多翻一塊地。開好的田在「佈置」的靈田一頁，自己挑地方放。', rows: [['現在', t.fields + ' 塊，最多 ' + t.field[1] + ' 塊'], free > 0 ? ['還沒擺出來', free + ' 塊'] : null, dn ? ['田契', dn] : null].filter(Boolean), need: full || wait ? null : needs(c), btns: full || wait ? null : [{ t: '添一塊田', pri: true, off: !!m, fn() { const r = HOME.addField(); if (!r.ok) { snd('no'); say(r.why); return; } snd('done'); HOME.panel.stamp('多一塊田'); HOME.panel.refresh(); } }], note: wait ? '先把手上的田契落了地，再請人開新田' : m && !full ? '靈石還不夠' : '' }); }
    if (q.key === 'aura') { const F = HOME.feng && HOME.feng.rows(), a = F ? F.r : HOME.stat(), yes = (v, n) => v ? '<b>' + n + '</b>　+1%' : '還沒有'; return Object.assign(B, { tag: '修煉與作物 +' + (a.bonus * 100).toFixed(1) + '%', text: '屋裡屋外添的東西養出來的氣韻。同一款擺第二件只算一半，再多就不算了，不必堆滿。', rows: [['靈韻', a.aura + ' / ' + a.full + (F ? '　+' + (a.aFrom * 100).toFixed(1) + '%' : '')], ['臥榻靠著後面的牆', yes(a.feng.includes('床靠後牆'), '床靠後牆')], ['正屋門前空出一步半', yes(a.feng.includes('門前開闊'), '門前開闊')]].concat(F ? F.five.map(e => ['五行・' + e[0] + '　<small>' + e[3] + '</small>', e[2] ? '<b>坐在自己的方位</b>　+0.2%' : e[1] ? '有，還沒坐對方位　+0.1%' : '還沒有']) : []), note: F ? F.hint + '（佈置時按「風水」看得到九宮）' : '' }); }
    if (q.key === 'next') { const n = T[t.no + 1], r = n && HOME.rooms[n.id]; return Object.assign(B, { title: n ? n.name : t.name, text: n ? NEXT[t.no] + (r ? '。到時候東西、作物、設施都一起搬，不必收費。' : '。') : '', rows: r ? [['大小', n.size[0] + ' 公尺，可擴到 ' + n.size[n.size.length - 1]], ['靈田', n.field[0] + ' 塊，可添到 ' + n.field[1]], ['承載', n.load]] : [] }); }
    return Object.assign(B, { title: '沈家小木屋', text: '煙雨鎮沈家後院，隨時可以回去坐坐。田有沈嬸照看，庫房和這裡通用。' });
  }
});

// ---- 現成的擺法：每一階兩套。原來的樣子＝各階附的家當照原位；另一套把床搬到隔壁那間，正屋騰出來打坐待客 ----------------------------------------------------
const ALT = [['bed_farm', 13.75, 1.75, 18.75, 1.75], ['dresser', 14.75, 3, 19.75, 3], ['rug_small', 13, 3, 17.25, 3.25], ['mat_2', 17.5, 3, 13, 3], ['lowtable', 17.5, 2.5, 13, 2.5], ['h_censer', 17.5, 1.75, 13, 1.75], ['cushion_sage', 17.5, 3.25, 13, 3.25], ['scrolls', 17.25, 2.5, 12.75, 2.5], ['candle', 17.75, 2.25, 13.25, 2.25], ['lampstand', 19.75, 1.25, 14.75, 1.25], ['shelf_book', 19.75, 3.75, 19.75, 4.25]];
const whole = (n, alt) => { const o = []; for (let k = 0; k <= n; k++) for (const q of HOME.rooms[T[k].id].start) { const m = alt && ALT.find(e => e[0] === q.item && e[1] === q.at[0] && e[2] === q.at[1]), p = m ? [m[3], m[4]] : q.at; o.push([q.item, Math.round(p[0] * 4), Math.round(p[1] * 4), q.r | 0]); } return { o, f: [], w: [], k: {}, t: HOME.rooms[T[n].id].stones.map((_, i) => i) }; };
XX.onReady(() => { if (!HOME.sample) return; for (const [t, a, b, c] of [['huang', '剛搬來的樣子', '石室安眠', '床與妝台搬進石室，冬暖夏涼；正屋東頭擺上蒲團與香爐。'], ['xuan', '剛搬來的樣子', '東廂安歇', '床與妝台搬到東廂，正屋東頭空出來，焚香打坐、待客說話。']]) { HOME.sample(t, { n: a, text: '宗門交到你手上時的模樣。', get: () => whole(no(t), 0) }); HOME.sample(t, { n: b, text: c, get: () => whole(no(t), 1) }); } }, 'sect:samples');

// ---- 老家：貓跟著搬走了 -----------------------------------------------------------------------------------------------------------------------------------
{ const c = IN.defs['shen-home'], all = c && c.objects; if (all) SK.rooms['shen-home'] = d => { d.objects = HOME.state().tier === 'cabin' ? all : all.filter(o => o.k !== 'c_cat'); }; }
})();
