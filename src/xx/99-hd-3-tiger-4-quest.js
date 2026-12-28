// 99-hd-3-tiger-4-quest.js — 山君尋子（二）：找線索、哄小虎、帶牠回去、重逢的一幕、信物，以及之後遠遠看得到的一大一小
//   線索隨時都在，順序不拘；找不到時先有一句提示，再久一點輿圖上就標出來。小虎從頭到尾都在牠待的地方，不必先「解開」才會出現。
//   小虎是跟著走的，走丟了會自己追上來；離開這一帶、換場景、存檔重來都不會不見。
window.XX.onReady(function hdTigerQuest() {
const XX = window.XX, HT = XX.hdTiger, BE = XX.beasts, TL = XX.townLife || null, C = XX.combat, W = XX.world; if (!HT || !HT.D || !HT.prop) return;
const { sin, cos, abs, min, max, hypot, atan2, PI } = Math, TAU = PI * 2, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, among = (a, b) => a + rnd() * (b - a), P = S.player, PL = XX.player, ES = XX.enemySys;
const tryq = (f, d) => { try { return f(); } catch (e) { return d; } }, ui = (f, ...a) => { try { XX.ui[f](...a); } catch (e) { /* hud */ } }, toast = t => ui('toast', t), D = HT.D, keep = HT.keep, seen = (x, y, z, r) => !XX.sphereVisible || XX.sphereVisible(x, y + .5, z, r || 1), dist = (o, x, z) => hypot(o.x - (x == null ? P.x : x), o.z - (z == null ? P.z : z));
const wrap = a => { a %= TAU; return a > PI ? a - TAU : a < -PI ? a + TAU : a; };
const ITEM = 'hdFrostTuft'; if (TL && TL.items && !TL.items[ITEM]) TL.items[ITEM] = { name: '霜毫結', kind: 'quest', desc: '山君背上的一撮霜白長毛，結成一枚小結。帶在身上，腳步輕了些：身法 +2%、閃避 +1%' };
if (C && Array.isArray(C.modSources)) { const M = { move: 2, dodge: 1 }; C.modSources.push(function hdTigerMods() { return D().keep ? M : null; }); }

// =====================================================================================================
// 1. 線索與小虎待的地方。at：大概的位置，實際的點由 HT.spot 找旁邊站得住的
// =====================================================================================================
const CUBS = HT.cubs = [
  { n: '千年古樟', x: -165.7, z: -289, yaw: .9, scent: '樟木' }, { n: '西園柴堆', x: -62.2, z: -291.3, yaw: 1.4, scent: '乾柴' }, { n: '林口大石', x: -122, z: -271, yaw: 1.2, scent: '松脂' }
];
const WAIT = { x: -92.5, z: -257.5 }, GATE = { x: -97.2, z: -254.6, d: 1.279 };      // 山君在林口的木門前等；重逢後從門下走回林子
const TEXT = {
  fur: { k: 'hd_clue_fur', n: '一撮細毛', t: ['山君方才低頭聞的，就是這個。勾在斷枝上的毛又軟又短，奶黃色，一點也不像牠自己的。', '湊近聞，有一股河魚的腥味。'], say: '這是小虎的毛。牠在有魚的地方待過，水邊去看看。', where: '山君離開的地方' },
  print: { k: 'hd_clue_print', n: '泥地上的腳印', t: ['湖邊的軟泥上有一串小腳印，步子很碎，腳掌卻大得不相稱。旁邊散著兩個啃過的魚頭。', '腳印走走停停，繞著一塊石頭轉了兩圈，然後往西園的草地去了。'], say: '往西，西園的草邊。', where: '南湖岸邊', go: '往水邊看看', near: '湖水邊一帶' },
  ball: { k: 'hd_clue_ball', n: '啃過的藤球', t: ['草叢裡有一只藤球，上頭歪歪扭扭繫著紅線，是鎮上虎子的東西。藤條被啃得起了毛，全是細細的牙印。', '球上黏著一片乾葉子，揉碎了有樟木的香氣。鎮上沒有樟樹。'], say: '鎮上沒有樟樹。林子裡有。', where: '西園草邊', go: '往西園的草邊看看', near: '西園草邊一帶' },
  trap: { k: 'hd_clue_trap', n: '老獵夾', t: ['林口埋著一副生鏽的獸夾，不知是哪一年的東西，彈起來時崩斷了半邊。沒有血。', '夾子旁的麻繩斷了一截，拖痕一路往林子深處去。小虎大概是拖著繩套跑的，跑不快，會找個能鑽進去的洞躲起來。'], say: '繩套還纏在牠腳上。要找一個能鑽進去的洞。', where: '林口', go: '往林口的草叢看看', near: '林口一帶' }
};
// 這一輪的線索：頭一輪四處；之後兩處，直接說出大概在哪
function clues() {
  const d = D(), q = HT.places.find(q => q.id === d.last[d.last.length - 1]) || HT.places[1], q0 = HT.spot(q) || q, at = { x: q0.x + 2.5, z: q0.z + 2 };
  if (!d.run) return [{ id: 'fur', ...at }, { id: 'print', x: 22.5, z: -345 }, { id: 'ball', x: -63.2, z: -284 }, { id: 'trap', x: -112.5, z: -263 }];
  return [{ id: 'fur', ...at }, d.cub === 1 ? { id: 'ball', x: -53, z: -281 } : { id: 'trap', x: -98.5, z: -249 }];
}
const BARE = { print: 1.7, ball: 1.15, trap: 1.3, fur: 1.0 }; let LIVE = null, cuts = [], CUB = null, DAD = null, off = [], pulse = 0, wrong = 0;
const put = (x, z, y) => { const q = { x, z }; let r = HT.clear(x, z, y, .35); if (r === r) { q.y = r; return q; } const k = HT.spot(q); if (k) return k; q.x = x; q.z = z; q.y = hAt(x, z); return q; };
// 物件放得平：附近五公尺內地面最平、旁邊沒有東西擋著的一點
const flat = (x, z, R, dirt) => { let b = null, bs = 1e9; for (let i = 0; i < R * R * 4.7; i++) { const a = i * 2.4, r = i ? .46 * Math.sqrt(i) : 0, u = x + sin(a) * r, w = z + cos(a) * r, y = HT.clear(u, w, null, .5); if (y !== y) continue; let s = r * .012; if (dirt) { const q = tryq(() => RF[(Math.round(w + HALF) * RN + Math.round(u + HALF)) * 2]); if (q > 2 && q < 3) s -= .22; } for (let k = 0; k < 8; k++) { const g = XX.groundY(u + sin(k * PI / 4) * .6, w + cos(k * PI / 4) * .6, y + 1); s += abs(g - y); } if (s < bs) { bs = s; b = { x: u, z: w, y }; } } return b || put(x, z); };
const ground = o => { const y = XX.groundY(o.x, o.z, (o.y == null ? hAt(o.x, o.z) : o.y) + 1.2); return y > -1e4 ? y : hAt(o.x, o.z); };
const inter = o => { const f = XX.playerFx && XX.playerFx.addInteractable ? XX.playerFx.addInteractable(o) : () => { }; off.push(f); return f; };
function clear() { if (CUB && CUB.aim) aimOff(CUB); if (SEEN) lookOff(); for (const f of cuts.splice(0)) tryq(f); for (const f of off.splice(0)) tryq(f); if (LIVE) for (const c of LIVE) c.b.dispose(); LIVE = null; if (CUB) { CUB.b.dispose(); if (CUB.rope) CUB.rope.dispose(); if (CUB.den) CUB.den.dispose(); } CUB = null; if (DAD) DAD.b.dispose(); DAD = null; }
const cubSpot = () => CUBS[D().cub] || CUBS[0], busy = () => !!(XX.fight && XX.fight.on) || !!HT.film || !!(XX.hd && XX.hd.cur) || XX.interior && XX.interior.active;

function setup() {      // 依存檔擺出該有的東西；換存檔、換階段時重擺
  clear(); const d = D(); HT._key = d.ph + d.run + ':' + d.cub; if (d.ph !== 'seek' && d.ph !== 'bring') return;
  if (d.ph === 'seek') {
    LIVE = clues().map((c, i) => { const T = TEXT[c.id], p = flat(c.x, c.z, c.id === 'ball' ? 3 : c.id === 'print' ? 8 : 5, c.id === 'print'), b = HT.prop(T.k, p.x, p.y, p.z, i * 1.7 + .4), cut = cuts.push(HT.bare(p.x, p.z, BARE[c.id] || .7)), o = { i, id: c.id, T, b, cut, x: p.x, y: p.y, z: p.z }; inter({ id: 'hdClue' + i, x: p.x, y: p.y, z: p.z, r: 2.6, prio: .6, label: () => (D().clue >> i & 1 ? '再看一眼・' : '察看・') + T.n, get off() { return busy(); }, onInteract: () => look(o) }); return o; });
    const s = cubSpot(), p = flat(s.x, s.z, 3), b = BE.create('hd_tiger_cub', 'grown', { x: p.x, y: p.y, z: p.z, yaw: s.yaw, seed: .37 }); b.set('shy'); cuts.push(HT.bare(p.x, p.z, 1.5)); const den = HT.prop('hd_den', p.x - sin(s.yaw) * .62, p.y - .02, p.z - cos(s.yaw) * .62, s.yaw), col = { x: den.x - sin(s.yaw) * .66, z: den.z - cos(s.yaw) * .66, r: .72, bot: p.y - 1, top: p.y + .8 }; if (XX.colliders) { XX.colliders.push(col); cuts.push(() => { const i = XX.colliders.indexOf(col); if (i >= 0) XX.colliders.splice(i, 1); }); } CUB = { b, den, dir: s.yaw, o: .25, st: 'hide', x: p.x, y: p.y, z: p.z, trust: 0, rope: HT.prop('hd_snare', p.x - .06, p.y, p.z - .16, s.yaw + .5), mew: 4 };
    inter({ id: 'hdCub', get x() { return b.x; }, get y() { return b.y; }, get z() { return b.z; }, r: 3, prio: .8, mover: true, label: () => CUB && CUB.shy > 0 ? '小虎縮成一團' : '安撫小虎', get off() { return busy() || !CUB || CUB.st !== 'hide'; }, onInteract: () => coax() });
  } else mkFollow();
  { const p = put(WAIT.x, WAIT.z), b = BE.create('hd_frost_tiger', 'grown', { x: p.x, y: p.y, z: p.z, yaw: PI / 2 }); b.mood = .15; b.set('watch'); cuts.push(HT.bare(p.x, p.z, 1.6)); DAD = { b, x: p.x, y: p.y, z: p.z, call: 6, near: 0 }; inter({ id: 'hdDad', x: p.x, y: p.y, z: p.z, r: 3.6, label: '看著山君', get off() { return busy() || D().ph !== 'seek'; }, onInteract: () => talkDad() }); }
}
function mkFollow() {
  const a = P.yaw + 2.4, x = P.x + sin(a) * 1.6, z = P.z + cos(a) * 1.6, b = BE.create('hd_tiger_cub', 'grown', { x, y: P.y, z, yaw: P.yaw, seed: .37 }); b.mood = .8; CUB = { b, st: 'follow', x, y: P.y, z, sp: 0, trip: 6, mew: 8, carry: false };
  inter({ id: 'hdCub', get x() { return CUB && CUB.carry ? P.x : b.x; }, get y() { return b.y; }, get z() { return CUB && CUB.carry ? P.z : b.z; }, r: 2, prio: -.8, mover: true, label: () => CUB && CUB.carry ? '放小虎下來' : '讓小虎趴在肩上', get off() { return busy() || !CUB || CUB.st !== 'follow' || P.fly; }, onInteract: () => { CUB.carry = !CUB.carry; HT.voice('mew', .5); if (!CUB.carry) { b.x = P.x + sin(P.yaw) * .9; b.z = P.z + cos(P.yaw) * .9; b.y = P.y; b.set('happy'); } else b.set('cling'); } });
}

// =====================================================================================================
// 2. 看線索
// =====================================================================================================
const dlg = (seal, name, title, text, choices, o) => Object.assign({ seal, name, title, text, choices }, o), ch = (label, act, o) => Object.assign({ label, act: act || (() => null) }, o);
const got = () => { const n = LIVE ? LIVE.length : 0; let k = 0; for (let i = 0; i < n; i++) if (D().clue >> i & 1) k++; return k; }, all = () => LIVE && got() >= LIVE.length;
// 蹲下來細看：鏡頭湊近那樣東西，對話一關就還給玩家
const flat0 = () => innerHeight < 480;      // 橫拿手機：對話框佔掉大半個畫面，主體往上擺、鏡頭退遠
let SEEN = null; const lookOff = () => { SEEN = null; tryq(() => HERO.stop()); XX.cam.stage(null); };
function lookOn(o) { const a = atan2(P.x - o.x, P.z - o.z), nar = innerWidth < innerHeight, h = o.id === 'fur' ? .42 : .14; P.yaw = a + PI; SEEN = o; o.lt = 0; tryq(() => HERO.play('hdKneel', { hold: 90, t0: .3 })); XX.cam.stage({ focus: [o.x + sin(a) * .16, o.y + h, o.z + cos(a) * .16], yaw: a + PI + .8 * (open([o.x, o.y + .4, o.z], a + PI + .8, -.5, 2.4) ? -1 : 1), pitch: -.5, dist: (flat0() ? 1.9 : nar ? 1.4 : 1) * (1.75 + h * 1.6), fov: 40, sx: 0, sy: flat0() ? .70 : nar ? .30 : .36, snap: false }); }
function look(o) {
  const d = D(), first = !(d.clue >> o.i & 1); lookOn(o); if (first) { d.clue |= 1 << o.i; d.ht = 0; keep(); lineT = 0; sfx('hit', .15); XX.emit('hdTiger', 'clue', o.id); }
  const n = got(), N1 = LIVE.length, tail = first && n >= N1 ? ch('把線索想一遍', () => think(), { pri: true }) : ch(first ? '記下了' : '嗯', null, { pri: true, leave: true });
  XX.ui.talk(dlg('尋', o.T.n, '線索 ' + n + '／' + N1, o.T.t.join('\n') + '\n（' + o.T.say + '）', [tail].concat(all() && !(first && n >= N1) ? [ch('再想一想小虎在哪', () => think())] : [])));
}
// 想一想：三個去處，只有一個和線索對得上；猜錯只是回頭再想
function think() {
  const d = D(), s = cubSpot(), c = LIVE ? LIVE.map(o => o.id) : []; if (d.run) { d.told |= 1; keep(); return dlg('尋', '小虎會在哪裡', '', '毛上沾著' + s.scent + '的氣味。上一回牠就愛往能藏身的地方鑽，這一回多半在「' + s.n + '」附近。', [ch('去看看', null, { pri: true, leave: true })]); }
  const facts = [c.includes('print') && '牠在湖邊吃過魚，然後往西走', c.includes('ball') && '球上黏著樟樹的葉子', c.includes('trap') && '腳上拖著繩套，要找能鑽的洞'].filter(Boolean).map(t => '・' + t).join('\n');
  const no = t => () => { wrong++; return dlg('尋', '再想一想', '', t, [ch('重新想一遍', () => think(), { pri: true }), ch('先四處走走', null, { leave: true })]); };
  return dlg('尋', '小虎會在哪裡', '', facts + '\n拖著繩子走不遠，又得躲得進去。青冥林裡，哪裡對得上？', [ch('墨潭邊', no('潭邊有水有魚，可是四面空曠，沒有可以鑽的洞。那片葉子也不是水邊的。')), ch('千年古樟', () => { d.told |= 1; keep(); XX.emit('hdTiger', 'solved'); return dlg('尋', '千年古樟', '', '樟樹的葉子，樹根底下的洞。那棵老樟樹就在林子裡，順著山徑往西走便能望見。', [ch('去找牠', null, { pri: true, leave: true })]); }), ch('虎嘯岩', no('那是白額山君的舊巢，氣味還在。小虎再膽大，也不敢往別家的窩裡鑽。何況那裡沒有樟樹。'))]);
}
HT.think = think;
const HINT = { fur: '山君離開前，在地上聞了很久。回去那裡看看。', print: '湖邊的漁人說，昨夜有什麼東西偷了他兩條魚。', ball: '虎子在街上哭：他的藤球丟在西園草邊，不見了。', trap: '林口那邊的草叢裡，有什麼東西反了一下光。' };
HT.hint = () => { const d = D(); if (d.ph === 'bring') return '小虎跟著你呢。往林口去，山君在那裡等。'; if (d.ph !== 'seek' || !LIVE) return ''; const o = LIVE.find(o => !(d.clue >> o.i & 1)); return o ? HINT[o.id] : '線索都齊了：' + cubSpot().n + '。'; };
function talkDad() { HT.voiceAt('chuff', DAD.b.x, DAD.b.z, .7); XX.ui.talk(dlg('山', HT.name, '', '牠坐在林子邊上，看著鎮子的方向。你走近，牠只動了動耳朵，沒有起身，也沒有吼。\n每隔一會兒，牠便朝風裡低低喚一聲，然後等著。', [ch('去找小虎', null, { pri: true, leave: true }), ch('還有什麼地方沒找過', () => dlg('山', HT.name, '', HT.hint(), [ch('知道了', null, { pri: true, leave: true })]))])); }

// =====================================================================================================
// 3. 哄小虎：慢、低、不出聲。用錯了牠只是縮回去，等一等再來
// =====================================================================================================
// 鏡頭放左邊還是右邊：看哪一邊到主體之間沒有東西擋著
const open = (f, yaw, pit, d) => { let w = 0; const cp = cos(pit), S = XX.solid; for (let l = .8; l <= d; l += .4) { const x = f[0] - sin(yaw) * cp * l, z = f[2] - cos(yaw) * cp * l, y = f[1] - sin(pit) * l; if (S && S.blocked && tryq(() => S.blocked(x, z, y - .9, .22))) w += 1; for (const c of XX.colliders || []) if (c.r && c.r < 9 && hypot(c.x - x, c.z - z) < c.r + .15 && (c.top == null || y < c.top + .2)) { w += 1; break; } } return w; };
const side = (f, yaw, s, d) => open(f, yaw + s, -.1, d) <= open(f, yaw - s, -.1, d) ? s : -s;
// 說話時鏡頭低下來看著小虎；對話一關就還給玩家（見每一格）
function aimCub(c) {      // 你跪在洞口的一邊，鏡頭低低地從另一邊看進去：人和小虎都在畫面裡
  const nar = innerWidth < innerHeight; if (!c.aim) { const s0 = wrap(atan2(P.x - c.x, P.z - c.z) - c.dir) >= 0 ? 1 : -1; let best = null; for (const s of [s0, -s0]) for (const u of [.62, .8, .45]) { const a = c.dir + s * u, x = c.x + sin(a) * 1.45, z = c.z + cos(a) * 1.45, y = HT.clear(x, z, c.y, .25); if (y !== y || abs(y - c.y) > .7) continue; const w = open([c.x + sin(c.dir) * .4, c.y + .5, c.z + cos(c.dir) * .4], c.dir + PI - s * .42, -.12, 3.6) + (s === s0 ? 0 : .5); if (!best || w < best.w) best = { w, s, x, y, z }; } if (best) { XX.teleport(best.x, best.z, atan2(c.x - best.x, c.z - best.z), best.y); c.sd = best.s; } else c.sd = s0; P.vx = P.vz = 0; }
  c.aim = 1; P.yaw = atan2(c.b.x - P.x, c.b.z - P.z); tryq(() => HERO.play('hdKneel', { hold: 90, t0: .3 })); if (!c.cutg) { c.cutg = 1; for (const l of [1.2, 2.2]) cuts.push(HT.bare(c.x + sin(c.dir - c.sd * .3) * l, c.z + cos(c.dir - c.sd * .3) * l, 1.1)); }
  XX.cam.stage({ focus: [c.x + sin(c.dir + c.sd * .5) * .62, c.y + .60, c.z + cos(c.dir + c.sd * .5) * .62], yaw: c.dir + PI - c.sd * .42, pitch: -.12, dist: flat0() ? 5.4 : nar ? 6.6 : 3.5, fov: 42, sx: 0, sy: flat0() ? .66 : nar ? .34 : .38, snap: true }); }
const aimOff = c => { c.aim = 0; tryq(() => HERO.stop()); XX.cam.stage(null); };
function coax() {
  const c = CUB, b = c.b; if (!c || c.shy > 0) { toast('小虎縮在洞裡發抖。先等一等，別出聲。'); return; } b.look({ x: P.x, y: P.y + .6, z: P.z }); HT.voiceAt('mew', b.x, b.z, .8); aimCub(c);
  const bad = t => () => { c.shy = 6; b.set('shy'); return dlg('虎', '小虎崽', '', t, [ch('退開兩步，等牠', null, { pri: true, leave: true })]); }, fish = TL && (TL.has('ration') > 0);
  const free = () => dlg('虎', '小虎崽', '', '你按著繩結，一圈一圈鬆開。牠起先咬著你的袖子不放，後來鬆了口，舔了舔你的手指。\n繩套掉在地上。牠抖了抖腳，站起來走了兩步，跌了一跤，又走回你腳邊。', [ch('「走，帶你去找牠」', () => { freed(); return null; }, { pri: true })], { onClose() { freed(); } });
  const step2 = t => { c.trust = 1; b.set('sit'); return dlg('虎', '小虎崽', '', t + '\n牠的後腳上纏著一圈麻繩，勒進毛裡，另一頭絞死在樹根上。', [ch('用力把繩子扯斷', bad('繩子一緊，牠痛得叫了一聲，又縮了回去。得慢慢解。')), ch('低聲哄著，慢慢解開繩結', () => free()), ch('先不動牠', null, { leave: true })]); };
  if (c.trust) { XX.ui.talk(step2('牠還記得你，沒有再往後躲。')); return; }
  XX.ui.talk(dlg('虎', '小虎崽', '兩個月大', '洞裡有一雙圓圓的眼睛。小虎崽弓著背，衝著你哈氣，可惜聲音太細，聽起來像在打噴嚏。', [
    ch('伸手把牠抱出來', bad('手才伸過去，牠就往裡縮成一團，連尾巴也藏起來了。')), ch('蹲下來，手放在地上，等牠自己過來', () => step2('你蹲了很久。一只涼涼的小鼻子碰了碰你的手背。')), fish ? ch('掰一小塊乾糧放在地上', () => { tryq(() => TL.take('ration', 1)); return step2('牠盯著那塊乾糧看了又看，忽然撲上去，連草一起吞了，又抬頭看你。'); }, { small: 1, note: '乾糧 1' }) : null, ch('先離開', null, { leave: true })].filter(Boolean)));
}
function freed() { const d = D(); if (d.ph !== 'seek') return; d.ph = 'bring'; d.ht = 0; keep(); const c = CUB; XX.emit('hdTiger', 'freed'); if (c && c.rope) c.rope.dispose(); const x = c.b.x, z = c.b.z, y = c.b.y, w = c.b.yaw; setup(); if (CUB) Object.assign(CUB.b, { x, y, z, yaw: w, px: x, pz: z }); CUB.b.set('happy'); HT.voice('mew', .7); ui('banner', '小虎崽', '跟著你走'); setTimeout(() => toast('帶牠回林口去，山君在那裡等。走太快牠會跟不上，也可以讓牠趴在肩上。'), 1800); }

// =====================================================================================================
// 4. 小虎跟著走
// =====================================================================================================
function follow(c, dt) {
  const b = c.b; if (c.carry) { if (P.fly || PL.dead) { c.carry = false; b.set('idle'); } else { const s = sin(P.yaw), k = cos(P.yaw); const h = (tryq(() => +HERO.height) || 1.66) / 1.66; b.x = b.px = P.x - s * .15 * h; b.z = b.pz = P.z - k * .15 * h; b.y = P.y + 1.17 * h; b.yaw = P.yaw + PI / 2 - .12; b.set('cling'); b.look({ x: P.x + s * 6 + k * 3, y: P.y + 1.3, z: P.z + k * 6 - s * 3 }); b.tick(dt); return; } }
  const d = dist(b), run = hypot(P.vx || 0, P.vz || 0), gx = P.x - sin(P.yaw) * 1.3 + cos(P.yaw) * .7, gz = P.z - cos(P.yaw) * 1.3 - sin(P.yaw) * .7;
  if (d > 34 || d > 13 && !seen(b.x, b.y, b.z) || abs(P.y - b.y) > 5 && d < 34) { if (!P.fly && !P.swim) { const a = P.yaw + PI + (rnd() - .5), r = 5; let x = P.x + sin(a) * r, z = P.z + cos(a) * r, y = HT.clear(x, z, P.y, .2); if (y !== y || abs(y - P.y) > 2.5) { x = gx; z = gz; y = P.y; } b.x = b.px = x; b.z = b.pz = z; b.y = y; } }
  if (c.trip2 > 0) { c.trip2 -= dt; b.y = ground(b); b.tick(dt); return; }
  const g = hypot(gx - b.x, gz - b.z), want = d < 1.5 ? 0 : g > .5 ? clamp(g * 1.6, .5, max(2.4, min(7.4, run * 1.12 + .6))) : 0; c.sp += (want - c.sp) * min(1, dt * 5);
  if (c.sp > .15 && g > .1) { let a = atan2(gx - b.x, gz - b.z); const st = c.sp * dt; let ok = false; for (const k of [0, .7, -.7, 1.4, -1.4]) { const x = b.x + sin(a + k) * st, z = b.z + cos(a + k) * st, y = XX.groundY(x, z, b.y + .7); if (y > -1e4 && abs(y - b.y) < .5 + st && !(XX.solid && XX.solid.blocked(x, z, y, .16))) { b.x = x; b.z = z; b.y = y; a += k; ok = true; HT.tread(x, z); break; } } if (!ok && d < 9) c.sp = 0; b.yaw += clamp(wrap(a - b.yaw), -8 * dt, 8 * dt); if (b.action !== 'idle' && !b.busy) b.set('idle'); if ((c.trip -= dt * (c.sp > 2 ? 1 : .4)) < 0) { c.trip = among(7, 16); c.trip2 = .75; c.sp = 0; b.set('stumble'); } }
  else { b.y = ground(b); if ((c.rest = (c.rest || 0) + dt) > 5 && !b.busy && b.action === 'idle') { c.rest = 0; b.set(rnd() < .35 ? 'play' : rnd() < .5 ? 'sit' : 'rub', { dur: 4 }); } }
  if (c.sp > .3) c.rest = 0; b.look({ x: P.x, y: P.y + 1.3, z: P.z }); if ((c.mew -= dt) < 0) { c.mew = among(9, 20); HT.voiceAt('mew', b.x, b.z, .5, 26); } b.tick(dt);
}
// 小虎在身邊時，林子裡的獸類不會撲上來，只在遠處看
function truce() { for (const e of ES.list) if (e.alive && !e.boss && !e.solo && !e.rep && e.zone && e.dist < 40 && !e.aggro && XX.route && XX.route.world && XX.route.world.forest.zones.includes(e.zone)) e.noAggroT = max(e.noAggroT || 0, 1.2); }

// =====================================================================================================
// 5. 重逢：先記帳再演，中途關掉也算數；按任何鍵略過
// =====================================================================================================
const EL = document.createElement('div'); EL.id = 'hdT'; EL.innerHTML = '<i class="u"></i><i class="d"></i><p></p><button type="button">略過</button>';
{ const s = document.createElement('style'); s.textContent = `body.hdT-scene :is(#xh,#xhCv,#xhMid,#vpad,#tgRet,#xpPrompt,#xhPrompt,#mjBar,#xhHint,#hmGo,#xhToasts,#xhQk,#btHud,#btPad,#xhSB,#vbtns,#xt,#xtStack,#xtFeed,#xhBanner,#sagaTags){opacity:0!important;pointer-events:none!important}
#hdT{position:fixed;inset:0;z-index:44;display:none;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}#hdT.on{display:block}#hdT i{position:absolute;left:0;right:0;height:9%;background:#0b0a0b;transition:transform .7s}#hdT i.u{top:0;transform:translateY(-101%)}#hdT i.d{height:12%;bottom:0;transform:translateY(101%)}#hdT.in i{transform:none}
#hdT p{position:absolute;left:5%;right:5%;bottom:0;height:12%;margin:0;display:flex;align-items:center;justify-content:center;text-align:center;font:500 clamp(16px,2.7vh,23px)/1.5 "Noto Serif TC","Songti TC","PMingLiU",serif;letter-spacing:.1em;color:#fff3da;text-shadow:0 2px 10px rgba(10,8,6,.9),0 0 3px rgba(10,8,6,.8);opacity:0;transition:opacity .7s}#hdT p.on{opacity:1}
#hdT button{position:absolute;right:calc(16px + env(safe-area-inset-right));top:calc(1.6vh + env(safe-area-inset-top));min-width:76px;min-height:44px;border:0;background:none;color:#f4e6c4;font:400 16px/1 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.14em;text-shadow:0 1px 4px #000;cursor:pointer}`; document.head.appendChild(s); }
let capT = 0; const cap = t => { const p = EL.children[2]; clearTimeout(capT); p.classList.remove('on'); if (t) capT = setTimeout(() => { p.textContent = t; p.classList.add('on'); }, p.textContent ? 420 : 60); };
function reunite() {
  const d = D(), first = !d.run, full = HT.fullPay(); if (d.ph !== 'bring' || HT.film || !CUB || !DAD) return false; const c = CUB, b = DAD.b, k = c.b;
  if (c.carry) { c.carry = false; k.x = P.x + sin(P.yaw) * .9; k.z = P.z + cos(P.yaw) * .9; k.y = ground(k); }
  for (const f of off.splice(0)) tryq(f); CUB = null; DAD = null; d.ph = 'rest'; d.run++; d.n = 0; d.clue = 0; d.told = 0; d.ht = 0; d.days = HT.cfg.rest; d.left = among(...HT.cfg.first); if (!first && full) d.wn++; d.cub = (d.cub + 1) % CUBS.length; d.seen = 0; keep(); HT._key = 'rest' + d.run + ':' + d.cub; const say = give(first, full); tryq(() => XX.save.flush());      // 謝禮先入帳、先存檔，片子演到一半關掉也不會少
  HT.film = { cut: [], t: 0, wait: .5, b, k, a: 0, first, full, say, i: 0, n: 0, x: b.x, z: b.z }; tryq(() => XX.ui.fade(420)); XX.lockMove('hdTiger', true); P.vx = P.vz = 0; XX.emit('hdTiger', 'reunion', d.run); return true;
}
// 黑的那一下把人和虎擺好：你在鎮子這一側，山君背後是林口的木門；石碑、門柱都不在鏡頭與牠們之間
function place(F) {
  const b = F.b, k = F.k; b.x = b.px = F.x; b.z = b.pz = F.z; { const u = GATE.d - .34, x = b.x + sin(u) * 5, z = b.z + cos(u) * 5; let y = HT.clear(x, z, null, .4); if (!(y === y)) y = hAt(x, z); if (P.fly) tryq(() => XX.setFly && XX.setFly(false)); XX.teleport(x, z, u + PI, y); }
  k.set('idle'); b.set('idle'); b.look(null); k.look(null); // 小虎先擺在離牠四公尺、中間沒有東西擋著的地方（第一個鏡頭看不到牠）
  let a = GATE.d + .12; { let bs = 1e9, q = null; for (let i = 0; i < 15; i++) { const u = a + (i & 1 ? 1 : -1) * ((i + 1) >> 1) * .22; let w = 0; for (const l of [1.4, 2, 2.7, 3.4, 4]) { const y = HT.clear(b.x + sin(u) * l, b.z + cos(u) * l, b.y, .3); w += y === y ? abs(y - b.y) * .6 : 3; } w += abs(wrap(u - a)) * .8; if (w < bs) { bs = w; q = u; } } a = q; k.x = k.px = b.x + sin(a) * 4; k.z = k.pz = b.z + cos(a) * 4; k.y = ground({ x: k.x, z: k.z, y: b.y }); k.yaw = a + PI; }
  const cut = F.cut; cut.push(HT.bare(b.x, b.z, 2.1)); for (const l of [2.4, 3.6, 4.6]) cut.push(HT.bare(b.x + sin(a) * l, b.z + cos(a) * l, 1.3)); F.a = a; F.s0 = side([b.x, b.y + 1.1, b.z], a + PI, .62, 5); F.s1 = side([b.x, b.y + .6, b.z], a, 1.05, 5); document.body.classList.add('hdT-scene'); if (!EL.parentNode) document.body.appendChild(EL); EL.children[2].textContent = ''; EL.classList.add('on'); requestAnimationFrame(() => EL.classList.add('in')); P.vx = P.vz = 0; P.yaw = atan2(b.x - P.x, b.z - P.z);
}
HT.reunite = reunite;
function endFilm(cut) {
  const F = HT.film; if (!F) return; HT.film = null; for (const f of F.cut) tryq(f); cap(''); EL.classList.remove('on', 'in'); document.body.classList.remove('hdT-scene'); XX.lockMove('hdTiger', false); if (!cut) tryq(() => HERO.stop()); XX.cam.stage(null); tryq(() => XX.cam.snap()); F.b.dispose(); F.k.dispose(); if (!cut) F.say();
}
function give(first, full) {
  const d = D(), got = [], p = HT.power(), st = ES.stats(ES.types.hd_shuangji, p, false), q = first ? 1.6 : full ? 1 : HT.cfg.share; tryq(() => { const RL = XX.realm, ex = Math.round(st.exp * 7 * q), g = RL && RL.ready ? RL.gain(ex, 'quest') : (C.gainExp(ex), ex); if (g > 0) got.push('修為 +' + g); }); tryq(() => { const n = Math.round(st.stones * 9 * q); C.addStones(n); got.push('靈石 ×' + n); });
  if (first) { if (!d.keep) { d.keep = 1; keep(); tryq(() => { if (!(TL.has(ITEM) > 0)) TL.give(ITEM, 1, 0); }); tryq(() => C.recalc && C.recalc()); } } if (full) tryq(() => { TL.give('tr_01', first ? 5 : 2, 0); got.push(TL.iname('tr_01') + ' ×' + (first ? 5 : 2)); });
  return () => { ui('banner', first ? '山君尋子' : '又回家了', first ? '一大一小，回林子去了' : '小虎崽被叼著後頸，四隻腳還在划'); if (first) setTimeout(() => toast('山君坐過的地方留著一撮霜白的長毛。你把它結成一枚「霜毫結」，貼身收好。'), 1700); setTimeout(() => toast((first ? '鎮上的人湊了謝禮：' : '謝禮：') + got.join('、')), first ? 5200 : 1700); };
}
addEventListener('keydown', e => { if (!HT.film || HT.film.t < .6 || /^F\d+$/.test(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && /^(Escape|Space|Enter|KeyF|KeyE)$/.test(e.code)) skip(); }, true);
EL.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (HT.film && HT.film.t > .6 && e.target.tagName === 'BUTTON') skip(); });
const skip = HT.skip = () => { if (!HT.film || HT.film.out || HT.film.wait > 0) return; HT.film.out = 1; let done = false; const f = () => { if (!done) { done = true; endFilm(); } }; tryq(() => XX.ui.fade(420, f)); setTimeout(f, 900); };
const goTo = (o, x, z, sp, dt, stop) => { const l = hypot(x - o.x, z - o.z); if (l <= (stop || .1)) return true; const s = min(l, sp * dt), a = atan2(x - o.x, z - o.z); o.x += sin(a) * s; o.z += cos(a) * s; o.y = ground(o); o.yaw += clamp(wrap(a - o.yaw), -5 * dt, 5 * dt); return false; }, turn = (o, x, z, dt, k) => { o.yaw += clamp(wrap(atan2(x - o.x, z - o.z) - o.yaw), -(k || 2.4) * dt, (k || 2.4) * dt); };
const BEAT = [0, 3.2, 7.6, 12.6, 16.4, 22.5], CAP = ['山君抬起了頭。', '小虎崽跌了一跤，爬起來，又往前跑。', '牠低低地噴著鼻息，把小虎從頭到尾聞了一遍，又一遍。', '牠望了你一會兒，慢慢把頭低了下去。', '一大一小，往林子裡走。小的那隻走幾步，便回頭看你一眼。'];
function filmTick(dt) {
  const F = HT.film, b = F.b, k = F.k; PL.invuln = max(PL.invuln || 0, .5); if (F.wait > 0) { F.wait -= dt; b.tick(dt); k.tick(dt); if (F.wait <= 0) place(F); else return; } F.t += dt; let i = 0; while (i < 5 && F.t >= BEAT[i + 1]) i++; if (i >= 5) { if (!F.out) skip(); i = 4; } const t = F.t - BEAT[i], fresh = i !== F.on; F.on = i; if (fresh) cap(CAP[i]); const nar = innerWidth < innerHeight ? 1.45 : 1, mx = (o, u) => [b.x + (o.x - b.x) * u, b.y + .9, b.z + (o.z - b.z) * u], shot = (f, yaw, pit, d, fov, sy) => XX.cam.stage({ focus: f, yaw, pitch: pit, dist: d * nar, fov: fov || 40, sx: 0, sy: sy || 0, snap: fresh });
    if (i === 0) { turn(b, k.x, k.z, dt, 1.6); if (fresh) { b.set('idle'); k.set('sit'); } if (t > 1.3 && !F.m1) { F.m1 = 1; k.set('mew', { dur: 1.4 }); HT.voice('mew', .9); } if (t > 2.2 && !F.m2) { F.m2 = 1; HT.voice('chuff', .9); } b.look({ x: k.x, y: k.y + .3, z: k.z }); shot([b.x + sin(F.a) * .5, b.y + 1.12, b.z + cos(F.a) * .5], F.a + PI + F.s0, -.04, 4.4 - t * .16, 36); }
  else if (i === 1) { if (fresh) { k.set('idle'); b.look({ x: k.x, y: k.y + .3, z: k.z }); } b.look({ x: k.x, y: k.y + .3, z: k.z }); turn(b, k.x, k.z, dt); if (t > 1.3 && t < 2.15) { if (!F.tr) { F.tr = 1; k.set('stumble'); } } else goTo(k, b.x + sin(b.yaw) * 1.35, b.z + cos(b.yaw) * 1.35, 3, dt); shot([k.x * .6 + b.x * .4, k.y + .55, k.z * .6 + b.z * .4], F.a + F.s1, -.20, 4.6, 40); }
  else if (i === 2) { if (fresh) { b.set('nuzzle'); k.set('rub'); HT.voice('chuff', 1); } goTo(k, b.x + sin(b.yaw) * 1.42, b.z + cos(b.yaw) * 1.42, 2, dt); turn(k, b.x + cos(b.yaw) * .9, b.z - sin(b.yaw) * .9, dt, 3); if (t > 2.4 && !F.m3) { F.m3 = 1; HT.voice('chuff', .8); k.set('happy'); } if (t > 4.6 && !F.m4) { F.m4 = 1; k.set('rub'); } b.look({ x: k.x, y: k.y + .3, z: k.z }); shot([b.x + sin(b.yaw) * 1.15, b.y + .62, b.z + cos(b.yaw) * 1.15], b.yaw + (F.s1 > 0 ? 1.18 + t * .035 : -1.18 - t * .035), -.09, 3.1, 38); }
  else if (i === 3) { if (fresh) { b.set('idle'); k.set('cling', { dur: 4 }); } b.look({ x: P.x, y: P.y + (t > 1.9 ? -.6 : 1.4), z: P.z }); turn(b, P.x, P.z, dt, 1); if (t > 1.9 && !F.m5) { F.m5 = 1; b.set('bowHead'); HT.voice('chuff', .7); } const u = atan2(P.x - b.x, P.z - b.z); shot([b.x + sin(u) * .7, b.y + 1.05, b.z + cos(u) * .7], u + PI - .42, -.03, 4.6, 36); }
  else { if (fresh) { b.set('idle'); b.look(null); k.set('idle'); k.look(null); } const gs = sin(GATE.d), gc = cos(GATE.d); if (!F.gate) F.gate = goTo(b, GATE.x + gs * 1.5, GATE.z + gc * 1.5, 1.6, dt, .5); else goTo(b, GATE.x - gs * 16, GATE.z - gc * 16, 1.5, dt); const u = b.yaw, back = t > 2.6 && t < 4; if (back) { k.look({ x: P.x, y: P.y + 1, z: P.z }); if (!F.m6) { F.m6 = 1; k.set('mew', { dur: 1.2 }); HT.voice('mew', .6); } turn(k, P.x, P.z, dt, 4); } else { if (k.action !== 'idle') k.set('idle'); k.look(null); goTo(k, b.x - sin(u) * .5 + cos(u) * 1.0, b.z - cos(u) * .5 - sin(u) * 1.0, 2.5, dt, .15); } { const u = atan2(GATE.x - P.x, GATE.z - P.z), s = sin(u), q = cos(u), D = hypot(GATE.x - P.x, GATE.z - P.z) - 1.2; if (fresh) P.yaw = u; const X = P.x - s * 2.7 - q * .95, Z = P.z - q * 2.7 + s * .95, v = atan2(GATE.x - X, GATE.z - Z), l = D + 2.4; shot([X + sin(v) * l, P.y + 1.35, Z + cos(v) * l], v, -.07, l / nar, 40); } }
  b.tick(dt); k.tick(dt);
}
BE.defs.hd_frost_tiger.act.bowHead = { fn(b, g) { g.bow = .28; g.hd = .85; g.eye = .7; g.ear = -.1; } };

// =====================================================================================================
// 6. 平安之後：偶爾看得到牠們在林子邊上。走近了，牠便起身帶著小虎離開
// =====================================================================================================
const SEE = [[-88, -240], [-87.9, -268.6], [-90, -318], [-86.5, -295.5]]; let PAIR = null, pairT = 40;
function pair(force) { let b = null, bs = 1e9; for (const q of SEE) { const l = dist({ x: q[0], z: q[1] }); if (!force && (l < 26 || l > 90)) continue; const s = abs(l - 48) + rnd() * 14; if (s < bs) { bs = s; b = q; } } if (!b) return false; const p = put(b[0], b[1]), a = BE.create('hd_frost_tiger', 'grown', { x: p.x, y: p.y, z: p.z, yaw: PI / 2 + (rnd() - .5) }), k = BE.create('hd_tiger_cub', 'grown', { x: p.x + 1.7, y: p.y, z: p.z + .9, yaw: 0, seed: .37 }); a.mood = k.mood = .9; a.set('recline'); k.set('play'); PAIR = { cut: HT.bare(p.x, p.z, 2.3), a, k, x: p.x, z: p.z, t: 0, next: 5, go: 0, u: 0 }; return true; }
function pairEnd() { if (PAIR) { PAIR.cut(); PAIR.a.dispose(); PAIR.k.dispose(); } PAIR = null; pairT = among(260, 480); }
function pairTick(dt) {
  const q = PAIR, a = q.a, k = q.k; q.t += dt; const l = dist(a); if (l > 120 || q.t > 150 && !seen(a.x, a.y, a.z, 2)) { pairEnd(); return; } if (!q.told && l < 60 && seen(a.x, a.y, a.z, 1)) { q.told = 1; const d = D(); if (!d.seen) toast('林子邊上，一大一小正曬著太陽。'); d.seen++; keep(); }
  if (!q.go && (l < 15 || q.t > 130)) { q.go = .01; a.set('idle'); k.set('idle'); a.look({ x: P.x, y: P.y + 1.3, z: P.z }); HT.voiceAt('chuff', a.x, a.z, .8); }
  if (q.go) { q.go += dt; if (q.go < 2.2) turn(a, P.x, P.z, dt, 1.4); else { a.look(null); goTo(a, q.x - 40, q.z - 4, 1.7, dt); goTo(k, a.x - sin(a.yaw) * .6 + cos(a.yaw) * 1.05, a.z - cos(a.yaw) * .6 - sin(a.yaw) * 1.05, 2.9, dt, .15); if (hypot(a.x - q.x, a.z - q.z) > 34 || q.go > 7 && !seen(a.x, a.y, a.z, 2)) { pairEnd(); return; } } }
  else if ((q.next -= dt) < 0) { q.next = among(4, 8); const r = rnd(); if (r < .4) { q.u = rnd() * TAU; q.mv = 1; k.set('idle'); } else k.set(r < .7 ? 'play' : r < .85 ? 'rub' : 'happy', { dur: 4 }); }
  if (!q.go && q.mv) { if (goTo(k, a.x + sin(q.u) * 1.9, a.z + cos(q.u) * 1.9, 1.3, dt, .2)) { q.mv = 0; turn(k, a.x, a.z, 1, 3); } } a.y = ground(a); k.y = ground(k); a.tick(dt); k.tick(dt);
}
HT.pair = pair; HT.pairNow = () => PAIR;

// =====================================================================================================
// 7. 每一格
// =====================================================================================================
// 畫面上的一行：現在到哪一步、往哪裡找；點一下看找到了什麼
const LN = document.createElement('div'); LN.id = 'hdTL'; LN.setAttribute('role', 'button'); LN.tabIndex = -1; LN.innerHTML = '<b>尋</b><div><p></p><em></em></div>'; let lineK = '', lineT = 0;
{ const s = document.createElement('style'); s.textContent = `#hdTL{display:none;align-self:flex-end;max-width:230px;box-sizing:border-box;margin-top:6px;padding:7px 12px 8px 10px;gap:9px;align-items:flex-start;color:#fff6e2;text-shadow:0 1px 2px #000;background:linear-gradient(270deg,rgba(18,14,10,.70),rgba(18,14,10,.52) 70%,rgba(18,14,10,0));border-right:2px solid #a5753a;pointer-events:auto;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;font-family:"Noto Serif TC","Songti TC","PMingLiU",serif}#hdTL.on{display:flex}#hdTL:hover{filter:brightness(1.15)}#hdTL b{flex:none;width:19px;height:19px;margin-top:1px;font:700 12px/19px "Noto Serif TC",serif;text-align:center;color:#fff2d8;background:#8a5a24}#hdTL p{margin:0;font:700 13px/1.35 "Noto Serif TC",serif;letter-spacing:.05em;color:#f3dd9c}#hdTL em{display:block;font:500 12px/1.45 "Noto Serif TC",serif}body.touch #hdTL{position:fixed;z-index:20;left:calc(var(--sl) + 12px);top:calc(var(--st) + 72px + var(--map));width:fit-content;max-width:min(230px,46vw);margin:0;padding:4px 10px 5px 7px;gap:6px;border-right:0;border-left:2px solid #a5753a;background:linear-gradient(90deg,rgba(18,14,10,.74),rgba(18,14,10,.46))}body.touch #hdTL p{font-size:12px;letter-spacing:0}body.touch #hdTL em{font-size:11.5px;line-height:1.3}body.touch #hdTL b{width:17px;height:17px;line-height:17px;font-size:11px}body.touch:has(#xxPartyHud) #hdTL{top:calc(var(--st) + 90px + var(--map))}body.touch:has(#hdTL.on) #xtFeed{top:calc(var(--st) + 118px + var(--map))}body.touch:has(#hdTL.on):has(#xxPartyHud) #xtFeed{top:calc(var(--st) + 136px + var(--map))}body.hdT-scene #hdTL,#hdTL.off{display:none!important}`; document.head.appendChild(s); }
const step = d => { if (d.ph === 'bring') return ['山君尋子', '帶小虎回林口，山君在那裡等']; if (all()) return ['山君尋子・線索齊了', d.told & 1 ? '去「' + cubSpot().n + '」找小虎' : '想一想，小虎會在哪裡']; const o = LIVE && LIVE.find(o => !(d.clue >> o.i & 1)); return ['山君尋子・線索 ' + got() + '／' + (LIVE ? LIVE.length : 4), o ? o.i ? o.T.go : '回山君停過的地方看看' : '四處找找']; };
function line(d, on) {
  const show = on && (d.ph === 'bring' || d.ph === 'seek' && LIVE) && !(XX.hd && XX.hd.cur) && !HT.film; if (!show) { if (lineK) { lineK = ''; LN.classList.remove('on'); } return; }
  const box = document.body.classList.contains('touch') ? document.body : document.getElementById('xhTR'); if (box && LN.parentNode !== box) box.appendChild(LN); const q = step(d), k = q.join('|'); if (k !== lineK) { lineK = k; LN.querySelector('p').textContent = q[0]; LN.querySelector('em').textContent = q[1]; LN.classList.add('on'); }
}
function recap() { const d = D(); if (busy() || XX.ui.talkOpen && XX.ui.talkOpen() || d.ph !== 'seek' && d.ph !== 'bring') return false; const f = LIVE ? LIVE.filter(o => d.clue >> o.i & 1).map(o => '・' + o.T.n + '：' + o.T.say) : []; XX.ui.talk(dlg('尋', '山君尋子', d.ph === 'seek' ? '線索 ' + got() + '／' + LIVE.length : '小虎找到了', (f.length ? f.join('\n') + '\n' : '') + HT.hint(), [ch('知道了', null, { pri: true, leave: true })].concat(d.ph === 'seek' && all() ? [ch('想一想小虎在哪', () => think())] : []))); return true; }
XX.on('state', s => LN.classList.toggle('off', s !== 'play')); HT.recap = recap; for (const e of ['pointerdown', 'mousedown', 'touchstart']) LN.addEventListener(e, q => q.stopPropagation(), { passive: true }); LN.addEventListener('click', e => { e.stopPropagation(); recap(); });

const MK = []; HT.marks = () => { MK.length = 0; const d = D(); if (d.ph === 'seek' && LIVE) { for (const o of LIVE) { if (d.clue >> o.i & 1) continue; if (o.i && d.clue && d.ht <= 150) { MK.push(o.ma || (o.ma = { kind: 'quest', note: '線索', x: o.x + sin(o.i * 2.3) * 9, z: o.z + cos(o.i * 2.3) * 9, name: '線索・' + o.T.near })); break; } if (o.i === 0 || d.ht > 150) { MK.push(o.mk || (o.mk = { kind: 'quest', note: '線索', x: o.x, z: o.z, name: o.i ? '線索・' + o.T.where : '山君留下的東西' })); break; } } if (CUB && all() && (d.told & 1 || d.ht > 120)) MK.push(CUB.mk || (CUB.mk = { kind: 'quest', note: '小虎', x: CUB.x, z: CUB.z, name: '小虎・' + cubSpot().n })); } else if (d.ph === 'bring' && DAD) MK.push(DAD.mk || (DAD.mk = { kind: 'quest', note: '山君', x: DAD.x, z: DAD.z, name: '山君在林口等' })); return MK; };
HT.blocked = () => { const d = D(); return d.ph === 'seek' || d.ph === 'bring'; };
if (XX.heroActs) XX.heroActs.hdKneel = { clip: 'get_up', freeze: .2, speed: 1, sheathe: 1 };      // 起身動作的開頭正好是單膝跪著，停在那裡
let sT = 0, gT = 0;
let LIVEP = false;
function hidden(dt) { const c = CUB, b = c.b, l = dist(b); { const w = c.shy > 0 ? 0 : c.trust ? 1 : c.aim ? .55 : .25; c.o += clamp(w - c.o, -2.4 * dt, 1.1 * dt); const q = c.o * 1.2 - .62; b.x = b.px = c.x + sin(c.dir) * q; b.z = b.pz = c.z + cos(c.dir) * q; } if (c.shy > 0) c.shy -= dt; if ((c.mew -= dt) < 0) { c.mew = l < 40 ? among(5, 9) : 6; if (l < 60) { b.set('mew'); HT.voiceAt('mew', b.x, b.z, 1.1, 60); } } b.look(l < 9 ? { x: P.x, y: P.y + 1.2, z: P.z } : null); if (!b.hide) b.tick(dt); if (l < 14 && !c.told) { c.told = 1; toast(!all() ? '樹根底下傳來細細的叫聲。' : '是牠。慢一點，別嚇著牠。'); } }
XX.reg('tick', function hdTigerQuestTick(dt, raw) {
  // 跪下來看、哄小虎的那幾句話：對話一開遊戲就停，這裡讓畫面繼續走（人跪下、鏡頭湊近、小虎探頭）；腳步鎖著。旁邊有追著人的妖物就照舊停住
  if ((SEEN || CUB && CUB.aim) && XX.state === 'paused' && XX.ui.talkOpen && XX.ui.talkOpen() && !(XX.enemies || []).some(e => e.alive && e.aggro && dist(e) < 40)) { XX.paused = false; if (!LIVEP) { LIVEP = true; XX.lockMove('hdSeen', true); } PL.invuln = max(PL.invuln || 0, .5); if (dt > 0 && CUB && CUB.aim) hidden(dt); return; }
  if (LIVEP) { LIVEP = false; XX.lockMove('hdSeen', false); XX.paused = XX.state === 'paused'; if (XX.paused) return; }
  if (HT.film) { if (XX.state === 'play') filmTick(min(.1, dt || raw || 0)); return; } if (!(dt > 0) || XX.state !== 'play') return; const d = D(), inn = XX.interior && XX.interior.active;
  if ((sT -= dt) <= 0) {
    sT = .4; const key = d.ph + d.run + ':' + d.cub; if (HT._key !== key && !HT.ev) setup(); const on = !inn && P.x > -330 && P.x < 130 && P.z < -120 && P.z > -430;
    if (LIVE) for (const o of LIVE) o.b.hide = !on || dist(o) > 60; if (DAD) DAD.b.hide = !on || dist(DAD) > 130; if (CUB) { CUB.away = !on || PL.dead; CUB.b.hide = CUB.away || CUB.st === 'hide' && dist(CUB) > 70; if (CUB.rope) CUB.rope.hide = CUB.b.hide; if (CUB.den) CUB.den.hide = CUB.b.hide; }
    if ((d.ph === 'seek' || d.ph === 'bring') && on && !(XX.hd && XX.hd.cur)) { d.ht += .4; if ((gT += .4) > 15) { gT = 0; keep(); } if (d.ph === 'seek' && (abs(d.ht - 75) < .21 || abs(d.ht - 240) < .21)) toast(HT.hint()); } if (d.ph === 'bring' && on) truce();
    if (d.run >= 1 && !d.keep) { d.keep = 1; keep(); tryq(() => { if (!(TL.has(ITEM) > 0)) TL.give(ITEM, 1, 0); }); tryq(() => C.recalc && C.recalc()); }      // 早先演到一半關掉、沒拿到信物的，補上
    line(d, on);
    if (d.ph === 'rest' && d.days <= 0 && !PAIR) { d.ph = 'wait'; d.n = 0; keep(); } if (d.run && !PAIR && (d.ph === 'rest' || d.ph === 'wait') && on && !HT.ev && (pairT -= .4) <= 0) { if (!HT.why(true) && d.ph === 'rest' && !busy()) { if (!pair()) pairT = 12; } else pairT = 30; }
  }
  if (PAIR) { if (inn || HT.ev || D().ph !== 'rest') pairEnd(); else pairTick(dt); }
  if (LIVE && (pulse += dt) > .55) { pulse = 0; for (const o of LIVE) if (!o.b.hide && !(d.clue >> o.i & 1) && dist(o) < 26 && typeof spawnPart === 'function') { const n = dist(o) < 15 ? 3 : 1; for (let i = 0; i < n; i++) { const a = rnd() * TAU, h = i ? rnd() * 1.3 : rnd() * .3; spawnPart(o.x + sin(a) * .28, o.y + .12 + h, o.z + cos(a) * .28, 0, .42, 0, [1, .88, .48], i ? .030 : .024, 1.1, 1.8, 5); } } }
  if (DAD && !DAD.b.hide) { const b = DAD.b, l = dist(b); b.y = DAD.y; if ((DAD.call -= dt) < 0) { DAD.call = among(13, 22); b.set('call', { dur: 3.6 }); HT.voiceAt('call', b.x, b.z, 1, 150); } b.look(l < 16 ? { x: P.x, y: P.y + 1.3, z: P.z } : null); b.tick(dt); }
  if (CUB && CUB.aim && !(XX.ui.talkOpen && XX.ui.talkOpen())) aimOff(CUB); if (SEEN && (SEEN.lt += dt) > .2 && !(XX.ui.talkOpen && XX.ui.talkOpen())) lookOff();
  if (CUB && !CUB.away) {
    if (CUB.st === 'follow') { follow(CUB, dt); if (DAD && !busy() && (dist(CUB.b, DAD.x, DAD.z) < 11 || dist(DAD) < (CUB.carry ? 9.5 : 5)) && !P.fly && !P.air && abs(P.y - DAD.y) < 4 && ES.inCombat <= 0 && !HT.why(true) && !(XX.ui.talkOpen && XX.ui.talkOpen())) reunite(); }
    else hidden(dt);
  }
}, 'hdTigerQuestTick');
XX.on('newDay', () => { const d = D(); if (d.ph === 'rest' && d.days > 0) { d.days--; keep(); } }); XX.on('state', s => { if (s === 'title') { if (HT.film) endFilm(true); pairEnd(); clear(); HT._key = ''; } }); XX.on('playerDead', () => { if (HT.film) endFilm(true); if (CUB) CUB.carry = false; });
HT.q = { get live() { return LIVE; }, get cub() { return CUB; }, get dad() { return DAD; }, setup, clear, look, coax, freed, think, endFilm, BEAT, ITEM };
});
