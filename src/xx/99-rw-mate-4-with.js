// 99-rw-mate-4-with.js — 道侶同住（四）：在一起的時候。迎門、送行、隨口的一句、說話的選項、一起吃飯喝茶看月、偶爾塞給你的一點小東西。
//   · 一起吃飯：每個遊戲日一次，算一件同心事（三件進一級，一天最多兩件），氣血內力回滿；喝茶、看月不限次數，不給數值。兩個人真的坐在同一張桌子邊（桌邊要有兩張椅子；沒有就並肩站在院子裡）。
//   · 小東西：每個遊戲日最多一樣，都是低階的家常之物（茶、藥、饅頭、紅繩……），進門時隨手給，不用去領，也不會催。
//   · 幫忙：每個遊戲日最多替你澆四塊田（99-rw-mate-2-body.js 的 HELP）。不代收、不代種，不拿走任何東西。
//   XX.home.mate：talkTo(人)、begin('meal'|'tea'|'moon')、end()、scene、gift()
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, MT = H && H.mate, V = H && H.guest; if (!MT || !MT.TALK || !MT.come) return;
const P = S.player, PL = XX.player, PI = Math.PI, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, rnd = Math.random, tryq = (f, d) => { try { return f(); } catch (e) { return d; } }, say = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } }, TL = () => XX.townLife, me = () => IN.toRoom(P.x, P.z), data = MT.data, day = MT.day;
const time = () => XX.time || 0;
XX.onReady(() => { const A = XX.heroActs; if (A) for (const k of ['h_eat', 'h_tea', 'h_moon', 'h_moonf']) A[k] = A[k] || { clip: k, loop: 1, once: 1, sheathe: 1 }; }, 'mate:acts');      // 主角也坐得下來

// ---- 小東西 ------------------------------------------------------------------------------------------------------------------------------------------------------------
const GIFT = MT.GIFT = { lin: [['oldIron', 2], ['qingcha', 2], ['pill_13', 1]], su: [['pill_13', 1], ['herb', 2], ['dish_broth', 1]], bai: [['pill_12', 1], ['honeysuckle', 2], ['mint', 2]], fang: [['dish_bun', 1], ['dish_congee', 1], ['wood', 3]], lian: [['qingcha', 2], ['dish_mintcake', 1], ['mint', 2]], awu: [['dish_yam', 1], ['oldIron', 2], ['ration', 2]], bond: [['dish_yam', 1], ['fert_spirit', 1], ['pill_13', 1]] };
MT.gift = function () { const d = data(); if (d.gift === day()) return null; const L = (GIFT[MT.id()] || GIFT.bond).filter(q => TL().items[q[0]]); if (!L.length) return null; const q = L[rnd() * L.length | 0]; d.gift = day(); H.save(); TL().give(q[0], q[1]); return { id: q[0], n: q[1], name: TL().items[q[0]].name }; };

// ---- 迎門 --------------------------------------------------------------------------------------------------------------------------------------------------------------
let inT = 0, hello = '', saidT = 0, byeT = -999, nearT = 20, evT = -99, rainT = -999, wetWas = false;
MT.meet = () => rnd() < .7 || (data().seen && day() - data().seen >= 2) || MT.has('hurt');      // 多半在門邊迎你；其餘時候在忙，聽見了才過來
MT.onHome = late => { const d = data(); inT = 0; if (late) { hello = 'near'; return; } MT.gone = d.seen ? Math.max(0, day() - d.seen) : 0; d.seen = day(); H.save(); hello = MT.woke != null && time() - MT.woke < 4 ? '' : 'hi'; };
const greet = () => { const h = MT.has; if (h('hurt')) return ['hi_hurt', 'h_hand']; if ((MT.gone | 0) >= 2) return ['hi_long', 'h_hand']; if (h('win') && rnd() < .8) return ['hi_win', '']; if (S.tod >= 21.5 || S.tod < 5) return ['hi_late', '']; if (h('rain') && rnd() < .4) return ['rain', '']; return ['hi', rnd() < .4 ? 'h_hand' : '']; };
const events = [];
for (const [e, k] of [['farmHarvest', 'reap'], ['dishCooked', 'dish'], ['beastPet', 'pet'], ['breakthrough', 'up'], ['levelup', 'up']]) XX.on(e, x => { if (e === 'farmHarvest' && x && (x.puppet || x.auto)) return; if (MT.act && H.isHome()) events[0] = k; });
const gateOf = () => IN.room.doors.find(q => !q.to || q.to === 'exit') || IN.room.doors[0];
let lastD = 99, dwell = 0;
MT.tickTalk = function (dt, A) {
  inT += dt; if (XX.state !== 'play' || XX.ui.talkOpen && XX.ui.talkOpen() || SC) return; const a = me(), d = hyp(a[0] - A.x, a[1] - A.z);
  if (hello && inT > 1.2 && !XX.interior.busy) { const k = hello; hello = ''; if (k === 'near') { MT.come(() => MT.quip('hi'), { t: 4 }); return; }
    if (H.level('pen') || 1) { const [w, pose] = greet(); const g = rnd() < .55 || w === 'hi_long' ? () => { const q = MT.gift(); if (q) setTimeout(() => { if (MT.act && H.isHome()) { MT.bubble(MT.quip('gift')); say(MT.name() + '塞給你' + q.name + (q.n > 1 ? ' ×' + q.n : '')); tryq(() => H.place.snd('put')); } }, 3200); } : null; MT.come(() => MT.quip(w), { t: 6, pose, then: g }); nearT = 40; return; } }
  // 送行：在家待了一會兒，正往院門走
  const g = gateOf(), gd = hyp(a[0] - g.x, a[1] - g.z), toward = gd < lastD - .002; lastD = gd; if (inT > 40 && gd < 5 && toward && d < 20 && time() - byeT > 150 && !A.bed && A.st !== 'go!') { dwell += dt; if (dwell > .25) { byeT = time(); dwell = 0; if (d < 7) MT.come(() => MT.quip('bye'), { t: 5, pose: d < 4 && rnd() < .6 ? 'h_hand' : 'wave' }); else MT.bubble(MT.quip('bye')); nearT = 40; return; } } else dwell = 0;
  if (events[0] && time() - evT > 45) { const k = events[0]; events.length = 0; if (d < 9 && !A.bed) { evT = time(); setTimeout(() => { if (MT.act && H.isHome() && XX.state === 'play') MT.bubble(MT.quip(k)); }, 900); nearT = 30; return; } } else if (events[0]) events.length = 0;
  const w = MT.has('rain'); if (w && !wetWas && time() - rainT > 300 && d < 12 && !A.bed) { rainT = time(); MT.bubble(MT.quip('rain')); if (A.st === 'do' && IN.houseAt(A.x, A.z) < 0) A.t = Math.min(A.t, 1.5); } wetWas = w;
  if ((nearT -= dt) < 0) { nearT = 55 + rnd() * 60; if (d < 4.6 && !A.bed && !A.path) MT.bubble(MT.quip('near')); }
};

// ---- 說話 --------------------------------------------------------------------------------------------------------------------------------------------------------------
const hearts = () => tryq(() => { const n = Math.min(5, Math.floor(XX.daolv.aff(MT.id()) / 20)); return '❤'.repeat(n) + '♡'.repeat(5 - n); }, ''), DOING = { cook: '在煮飯', tea: '在喝茶', eat: '在吃飯', read: '在看書', write: '在寫字', crops: '在看田', water: '在澆水', beast: '在陪靈獸', hens: '在餵雞', flower: '在理花草', sweep: '在掃地', train: '在練功', qin: '在撫琴', calm: '在打坐', moon: '在看月亮' };
const heartN = () => tryq(() => XX.ren.seen(MT.id()).h | 0, 0), heartOk = () => heartN() < 2 && tryq(() => XX.ren.get(MT.id()) < XX.ren.MAX, false);
const mealOk = () => data().meal !== day();
const dlg = (text, choices) => { const id = MT.id(), A = MT.act, dn = A && A.st === 'do' && DOING[A.what]; return { id: /^(lian|awu|bond)$/.test(id) ? id : 'mate', seal: MT.name()[0], name: MT.name(), title: '道侶' + (dn ? '・' + dn : '') + '　' + hearts(), text, choices }; };
function menu(text) {
  const night = S.tod >= 19.2 || S.tod < 4.5, wet = MT.has('rain') || MT.has('snow'), C = [{ label: '再聊聊', act: () => menu(MT.line()) }];
  C.push(mealOk() ? { label: '一起吃飯', note: heartOk() ? '同心事 +1' : '氣血內力回滿', act: () => { begin('meal'); return null; } } : { label: '一起吃飯', disabled: true, reason: '今天一起吃過了', act: () => null }); C.push({ label: '一起喝茶', act: () => { begin('tea'); return null; } }); if (night && !wet) C.push({ label: '一起看月亮', act: () => { begin('moon'); return null; } });
  C.push({ label: '雙修・贈禮・住處', dl: true, act: () => { setTimeout(() => XX.daolv.talk(MT.id()), 30); return null; } }); C.push({ label: '去忙吧', leave: true, act: () => null }); return dlg(text, C);
}
MT.talkTo = function (A) { if (!A || SC) return; XX.ui.talk(menu(MT.line())); };

// ---- 一起：兩個人在同一張桌子邊 ---------------------------------------------------------------------------------------------------------------------------------------------
let SC = null; Object.defineProperty(MT, 'scene', { get: () => SC });
const TXT = {
  meal: { lin: '林岫先替你盛了一碗，才盛自己的。\n「菜不多。」她想了想，「剛好兩個人。」\n吃到一半，她把碗裡最大的一塊，默默放進你碗裡。', su: '「這道是我做的，這道也是！」蘇清荷緊張地看著你夾第一口，「……怎麼樣？」\n看見你點頭，她才笑出酒窩，端起自己的碗。', bai: '「放心吃，今天我沒進廚房。」白芷把筷子遞給你，自己先嘗了一口，「看，沒事。」\n「有事也是我先有事。」她笑，「這叫誠意。」', fang: '方遠把堆得尖尖的一碗推到你面前，又怕不夠，再添一個饅頭。\n「多吃點，練功的人餓得快。」\n他自己埋頭吃得飛快，吃完就看著你吃，笑呵呵的。', lian: '「先喝口湯，再吃飯，最後喝茶。」阿蓮一樣一樣擺好，「順序不能亂的。」\n說完她自己先夾了塊甜糕，「……這個不算，這個是嘗味道。」', awu: '「開動！」阿武捧起大碗，稀里呼嚕半碗下肚，抬頭看見你才慢下來。\n「在路上吃慣了，怕被人搶。」他把好菜往你那邊撥，「在家，不搶。你吃。」', bond: '兩個人的筷子同時夾住最後一塊。\n「我先的。」{T}說。\n過了一會兒，{T}鬆開筷子，「……給你啦。小時候你都讓我的。」' },
  tea: { lin: '茶煙慢慢升上來。林岫沒有說話，你也沒有。\n過了很久，她輕輕說：「這樣很好。」', su: '「這裡面有陳皮、一點甘草。」蘇清荷捧著杯子，熱氣熏得她臉頰微紅，\n「還有一味不能說。說了，就不靈了。」', bai: '「敬你。」白芷跟你碰了碰杯，「敬什麼？嗯……敬今天沒有人中毒。」\n她抿了一口，眼睛彎起來，「好茶，也好日子。」', fang: '方遠雙手捧著小小的茶杯，坐得筆直。\n「我不懂茶。」他老實說，「可是跟你坐著，喝白水也好喝。」', lian: '第一泡洗杯，第二泡聞香，第三泡，阿蓮才遞給你。\n「從前這一杯端給你，我就得走了。」她在你旁邊坐下來，「現在可以坐著，陪你喝完。」', awu: '阿武捏著小茶杯，一口一個，喝到第七杯才停。\n「解渴是解渴了。」他撓頭，「阿蓮姑娘說要品，我品了半天……品出來了，是甜的。」', bond: '「小時候我們偷喝過客棧的茶，苦得要命。」{T}皺著鼻子喝了一口，\n「奇怪，現在不苦了。是茶換了，還是人換了？」' },
  moon: { lin: '月光落在石階上，像一層薄霜。\n「師父說，月亮是有人替你點的燈。」林岫站得離你近了一點，「今晚，我也替你點了一盞。」', su: '「你看，月亮旁邊那一圈，明天會起風。」蘇清荷替你攏了攏衣領，\n「我不是要說教。我是想說……你明天可以晚一點再出門。」', bai: '「月亮上真的有藥嗎？」白芷仰著頭，扇子也忘了搖。\n「有的話，你別去拿。」她把頭靠在你肩上，「嫦娥就是這樣走掉的。」', fang: '「我爹說，看月亮要看石頭後面那塊暗的。」方遠指給你看，\n「說那是個打鐵的，天天打，把月亮越打越亮。」他笑，「我信到十五歲。」', lian: '「今晚的月亮，像剛洗好的茶碗。」阿蓮輕輕說。\n她數著什麼，數到二十，悄悄握住了你的手。「……好了，剛剛好。」', awu: '「趕夜路的時候，我們都盼著有月亮。」阿武把披風分你一半，\n「看得見路，也看得見後頭有沒有人跟著。」他笑了，「現在有人跟著，挺好。」', bond: '「小時候屋頂上只坐得下兩個人。」{T}挨著你，肩膀碰著肩膀。\n「現在這裡這麼大，」{T}說，「還是只要坐得下兩個人就好。」' }
};
const POS = { meal: 'h_eat', tea: 'h_tea' };
/** 桌邊相鄰或相對的兩張椅子；沒有就回 null */
function table(kind) {
  const SEAT = /chair|stool|drum|(^|_)bench$|longbench|_seat$/, L = IN.objs.filter(o => MT.it(o) && !o.held && !o.kin && SEAT.test(MT.it(o)) && !/^bench_farm/.test(MT.it(o)) && Math.min(o.w, o.d) <= 1), T = IN.objs.filter(o => MT.it(o) && !o.held && /table|t_chess|_tea$|^m_go$|teapoy|desk/.test(MT.it(o))), a = me(), R = [];
  for (const t of T) { const S_ = L.filter(o => hyp(o.x - t.x, o.z - t.z) < 1.65 && Math.abs(o.y - t.y) < .3).map(o => ({ o, x: o.x, z: o.z, y: o.y, yaw: Math.round(Math.atan2(t.x - o.x, t.z - o.z) / (PI / 2)) * PI / 2 })); if (S_.length < 2) continue; let b = null, bs = -1; for (const p of S_) for (const q of S_) { if (p === q) continue; const s = hyp(p.x - q.x, p.z - q.z) + (Math.abs(sin((p.yaw - q.yaw) / 2)) > .9 ? .6 : 0); if (s > bs) { bs = s; b = [p, q]; } } R.push({ t, s: b, d: hyp(t.x - a[0], t.z - a[1]) * .6 + (IN.houseAt(t.x, t.z) < 0 ? MT.has('rain') || MT.has('snow') ? 60 : kind === 'meal' ? 24 : 0 : 0) + (kind === 'meal' && /m_go$|t_chess|desk|teapoy|_tea$/.test(MT.it(t)) ? 24 : 0) + (kind === 'tea' && /desk/.test(MT.it(t)) ? 20 : 0) }); }
  R.sort((p, q) => p.d - q.d); return R[0] || null;
}
const body = (x, z, y, yaw, pose) => { const n = MT.name(), w = IN.toWorld(x, z), e = XX.enemySys.figure({ look: MT.she() ? 'woman,young,white' : 'man,young,white', x: w[0], y: IN.O[1] + y, z: w[1], yaw, who: n, name: n }); e.fineId = MT.fine(); e.interior = 1; e.fpose = /^h_/.test(pose) ? pose : ''; e.pose = pose === 'h_moon' || pose === 'h_moonf' ? '' : 'sit'; XX.enemySys.figures.push(e); return e; };
function begin(kind) {
  if (SC || !MT.act || !HERO.ready || P.fly || !XX.romance.ok(MT.id())) return false; const me_ = SC = { kind, on: false, t: 0, pr: [] };
  XX.ui.fade(700, () => {
    if (SC !== me_) return; if (!H.isHome() || !MT.living()) { SC = null; return; } const id = MT.id(), T = kind === 'moon' ? null : table(kind); MT.hold(true); me_.on = true; me_.back = [P.x, P.y, P.z, P.yaw]; IN.cutaway = 'all';
    const put = (x, z, y, yaw) => { const w = IN.toWorld(x, z); P.x = w[0]; P.z = w[1]; P.y = IN.O[1] + y; P.vx = P.vz = P.vy = 0; P.yaw = yaw; };
    if (T) { const [p, q] = T.s; me_.free = [me_.back[0], me_.back[2]]; me_.pin = [...IN.toWorld(p.x, p.z), IN.O[1] + p.y, p.yaw]; put(p.x, p.z, p.y, p.yaw); me_.e = body(q.x, q.z, q.y, q.yaw, POS[kind]); HERO.play(POS[kind], { hold: 1e6 }); me_.c = [(p.x + q.x) / 2, (p.z + q.z) / 2, p.y + .95]; const opp = Math.abs(sin((p.yaw - q.yaw) / 2)) > .9; me_.cy = opp ? p.yaw + PI / 2 : (p.yaw + q.yaw) / 2 + PI; me_.d = 4.6; me_.cy = view(me_.c, me_.cy, p, q, IN.houseAt(p.x, p.z) >= 0); me_.pair = [p, q]; dish(me_, T, p, q); for (const [who, s] of [['me', p], ['her', q]]) for (const k of kind === 'meal' ? ['bowl', 'chop'] : ['cup']) { const h = MT.PROP[k], o = IN.add(h.k, s.x, s.z, 0, { free: true, fixed: true, yaw: s.yaw }, true); if (o) me_.pr.push({ o, h, who, s }); } }
    else { let a = me(); const y = tryq(() => { const m = XX.day.moonDir(); return kind === 'moon' && m[1] > .05 ? Math.atan2(m[0], m[2]) : null; }, null), Y = y == null ? P.yaw : y, by = q => ({ x: q[0], z: q[1], y: IN.heightAt(q[0], q[1]), yaw: Y }); { let top = -1e9; for (const q of clearing()) { const m = by(q), v = view(q, Y + PI + .55, m, m, IN.houseAt(q[0], q[1]) >= 0, kind === 'moon' ? .03 : .42, true) - hyp(q[0] - a[0], q[1] - a[1]) * .02; if (v > top) { top = v; me_.go = q; } } a = me_.go || a; } let bx = a[0], bz = a[1]; for (const s of [1, -1]) { const x = a[0] + cos(Y) * .62 * s, z = a[1] - sin(Y) * .62 * s; if (IN.reachable(x, z)) { bx = x; bz = z; break; } } const hy = IN.heightAt(a[0], a[1]); put(a[0], a[1], hy, Y); const ps = kind === 'moon' ? MT.she() ? 'h_moonf' : 'h_moon' : ''; me_.e = body(bx, bz, IN.heightAt(bx, bz), Y, ps); if (kind === 'moon') HERO.play( tryq(() => XX.hero.fmt('{他}') === '她', false) ? 'h_moonf' : 'h_moon', { hold: 1e6 }); me_.pin = [P.x, P.z, IN.O[1] + hy, Y]; me_.c = [(a[0] + bx) / 2, (a[1] + bz) / 2, hy + 1.18]; me_.d = 4.4; me_.cy = view(me_.c, Y + PI + .55, { x: a[0], z: a[1], y: hy, yaw: Y }, { x: bx, z: bz, y: hy, yaw: Y }, IN.houseAt(a[0], a[1]) >= 0, kind === 'moon' ? .03 : .42); }
    if (me_.c && IN.houseAt(me_.c[0], me_.c[1]) < 0) IN.cutaway = null;      // 在院子裡：背後的屋子屋頂蓋著
    HERO.pin = me_.pin; IN.nearAt = me_.c ? [me_.c[0], me_.c[1], 4] : null; if (XX.figBridge) { XX.figBridge.select(); XX.figBridge.sync(); } if (kind === 'meal') { const d = data(); if (d.meal !== day()) { d.meal = day(); const ho = heartOk(), h0 = heartN(); XX.daolv.addAff(id, null, 'meal'); me_.heart = ho && heartN() > h0; PL.hp = PL.hpMax; PL.mp = PL.mpMax; H.save(true); XX.emit('mateMeal', id); me_.up = 1; } }
    const t = MT.txt(TXT[kind][id] || TXT[kind].bond); if (me_.up) say('氣血內力回滿' + (me_.heart ? '，同心事 +1' : '')); XX.ui.talk({ id: 'mateScene', seal: MT.name()[0], name: MT.name(), title: { meal: '一起吃飯', tea: '一起喝茶', moon: '一起看月亮' }[kind], text: t, choices: [{ label: kind === 'moon' ? '回去吧' : '吃好了'.replace('吃', kind === 'tea' ? '喝' : '吃'), pri: true, leave: true, act: () => null }, { label: '再坐一會兒'.replace('坐', kind === 'moon' ? '看' : '坐'), act: () => ({ id: 'mateScene', seal: MT.name()[0], name: MT.name(), title: '道侶', text: MT.line(), choices: [{ label: '好', pri: true, leave: true, act: () => null }] }) }] }); me_.talk = 1;
  }); return true;
}
// 站著的時候挑近處一塊空地：不在門樓底下、不貼著燈柱和樹
function clearing() { const a = me(), hs = IN.houseAt(a[0], a[1]), T = IN.objs.filter(o => !o.held && o.y + (o.kind.h || 0) > 1.2), g = gateOf(), L = [], good = (x, z) => IN.reachable(x, z) && IN.reachable(x + .6, z) && IN.reachable(x - .6, z) && IN.houseAt(x, z) === hs && (!g || hyp(x - g.x, z - g.z) > 4.5) && !T.some(o => hyp(o.x - x, o.z - z) < 1.3 + Math.max(o.kind.size[0], o.kind.size[1]) / 2); for (let r = 0; r <= 9; r += .75) for (let i = 0; i < (r ? 16 : 1); i++) { const x = a[0] + sin(i * PI / 8) * r, z = a[1] + cos(i * PI / 8) * r; if (good(x, z)) { L.push([x, z]); if (L.length > 23) return L; break; } } const N = (MT.NOOK[H.state().tier] || {}).moon || []; for (const n of N) if (good(n[0], n[1])) L.push(n); return L; }
// 鏡頭從哪邊看：兩個人都沒被石頭、櫃子、樹擋住，正臉多一點；屋裡用平常那一側（那兩面牆會讓開）
function view(c, y0, p, q, room, up, val) {
  up = up == null ? .42 : up; const rail = room ? [] : IN.walls().filter(w => hyp(w.x0 + w.ux * w.L / 2 - c[0], w.z0 + w.uz * w.L / 2 - c[1]) < 7 + w.L / 2);
  const big = IN.objs.filter(o => !o.held && !o.hide && hyp(o.x - c[0], o.z - c[1]) < 7 && hyp(o.x - c[0], o.z - c[1]) > .9); let B = y0, b = -1e9;
  for (let i = 0; i < 24; i++) { const y = y0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * PI / 12, f = [sin(y), cos(y)]; let s = -Math.abs(Math.ceil(i / 2)) * .05; for (const m of [p, q]) { const face = -(sin(m.yaw) * f[0] + cos(m.yaw) * f[1]); s += face > -.25 ? .6 + face * .3 : -1.6; for (const o of big) { const dx = o.x - m.x, dz = o.z - m.z, t = -(dx * f[0] + dz * f[1]); if (t < .5 || t > 5.4) continue; const w = Math.abs(dx * f[1] - dz * f[0]), r = Math.max(o.kind.size[0], o.kind.size[1]) / 2 + .25; if (w < r && o.y + (o.kind.h || 0) > (m.y || 0) + (up < .1 ? .9 : .5) + t * up) s -= 1.3; } for (const w of rail) { const D = w.ux * -f[1] + w.uz * f[0]; if (Math.abs(D) < 1e-4) continue; const ex = w.x0 - m.x, ez = w.z0 - m.z, t = (ex * -w.uz + ez * w.ux) / (f[0] * w.uz - f[1] * w.ux) * 1, u = (m.x - f[0] * t - w.x0) * w.ux + (m.z - f[1] * t - w.z0) * w.uz; if (t > .3 && t < 5.2 && u > -.3 && u < w.L + .3 && (w.y || 0) + w.h + .3 > (m.y || 0) + .8 + t * up) s -= 1.3; } } const sep = Math.abs((p.x - q.x) * f[1] - (p.z - q.z) * f[0]); s += innerWidth < innerHeight ? -Math.abs(sep - .9) * .8 : Math.min(1, sep) * .9;      // 直的畫面窄，斜一點看才容得下兩個人
    if (room) { const k = Math.abs(((y - IN.YAW) % (2 * PI) + 3 * PI) % (2 * PI) - PI); s -= k > PI / 3 ? 3 : k * .3; } if (s > b) { b = s; B = y; } } return val ? b : B;
}
// 桌上原來沒有菜就擺兩樣
function dish(m, T, p, q) { if (m.kind !== 'meal' || !IN.kinds.c_dish) return; const top = T.t.y + (T.t.kind.top || .78), k = tryq(() => H.cook.LIST.filter(d => H.cook.taught(d.id)), []) || [], n = k.length || 1; [0, 1].forEach(i => { const s = i ? -1 : 1, v = k.length ? k[(day() + i * 2) % n].v : i, o = IN.add('c_dish', T.t.x + (Math.abs(p.x - q.x) > .5 ? 0 : s * .22), T.t.z + (Math.abs(p.x - q.x) > .5 ? s * .20 : 0), 0, { v, free: true, fixed: true }, true); if (o) { o.y = top; m.pr.push({ o, still: 1 }); } }); }
function end(now) {
  const m = SC; if (!m) return; SC = null; if (now && m.talk) tryq(() => XX.ui.talkClose()); const fin = () => { for (const p of m.pr) if (!p.o.gone) IN.remove(p.o); if (m.e) { m.e.dead = m.e.gone = m.e.hide = true; const L = XX.enemySys.figures, i = L.indexOf(m.e); if (i >= 0) L.splice(i, 1); } if (m.on) { XX.cam.stage(null); HERO.lookTarget = null; HERO.guests.awake = false; HERO.stop(); HERO.pin = null; IN.cutaway = undefined; IN.nearAt = null; P.x = m.back[0]; P.y = m.back[1]; P.z = m.back[2]; P.vx = P.vz = 0; } MT.hold(false); }; if (now || !m.on) fin(); else XX.ui.fade(520, fin);
}
MT.begin = begin; MT.end = end;
const HV = {}; const hv = (av, s) => { const c = HV.v || (HV.v = av.hand('R').clone ? av.hand('R').clone() : av.hand('R')); av.hand(s, c); return [c.x - IN.O[0], c.y - IN.O[1], c.z - IN.O[2]]; };
XX.reg('drawUI', function mateScene() {
  const m = SC; if (!m || !m.on) return; if (XX.state === 'dead' || XX.state === 'title' || !IN.active) { end(true); return; } const dt = Math.min(.1, XX.rawDt || .016), e = m.e; m.t += dt; P.x = m.pin[0]; P.z = m.pin[1]; P.y = m.pin[2]; P.yaw = m.pin[3]; P.vx = P.vz = 0;
  HERO.guests.awake = true; HERO.lookTarget = m.kind === 'moon' ? null : m.t % 9 > 4 ? [e.x, e.y + 1.05, e.z] : null; const s = XX.fine.slots.get(MT.fine()), on = s && s.live && s.o === e && s.g && s.g.on, mine = tryq(() => HERO.avatar || HERO.av, null);
  for (const p of m.pr) { if (p.still) continue; const h = p.h.h || 'R', av = p.who === 'me' ? mine : on ? s.g.av : null; let c = null; if (av && av.hand) c = tryq(() => { if (h === 'M') { const a = hv(av, 'L'), b = hv(av, 'R'); return [(a[0] + b[0]) / 2, a[1] + .03, (a[2] + b[2]) / 2]; } return hv(av, h); }, null); if (!c) { const t = p.h.at, y = p.s.yaw; c = [p.s.x + sin(y) * t[2] - cos(y) * t[0], p.s.y + t[1] - .42, p.s.z + cos(y) * t[2] + sin(y) * t[0]]; } p.o.x = c[0]; p.o.y = c[1]; p.o.z = c[2]; p.o.opt.yaw = p.s.yaw; }
  const w = IN.toWorld(m.c[0], m.c[1]), nar = innerWidth < innerHeight; XX.cam.stage({ focus: [w[0], IN.O[1] + m.c[2], w[1]], yaw: m.cy, pitch: m.kind === 'moon' ? .02 : -.40, dist: nar && m.pair ? Math.min(9.5, Math.max(m.d * 1.35, (Math.abs((m.pair[0].x - m.pair[1].x) * cos(m.cy) - (m.pair[0].z - m.pair[1].z) * sin(m.cy)) / 2 + .7) / (.2867 * innerWidth / innerHeight))) : m.d * (nar ? 1.35 : 1.08), fov: 32, sx: 0, sy: nar ? .34 : .38 });
  if (m.talk && !(XX.ui.talkOpen && XX.ui.talkOpen())) end();
}, 'mateScene');
// 住處總覽「今天的院子」多一張：他（她）現在在做什麼，要一起吃飯、喝茶、看月也可以從這裡開始
if (H.today) H.today.splice(5, 0, () => {
  const id = MT.living(); if (!id) return null; const A = MT.act, n = MT.name(), w = A && A.st === 'do' && DOING[A.what], night = S.tod >= 19.2 || S.tod < 4.5, wet = MT.has('rain') || MT.has('snow'), can = !!A && !SC && HERO.ready, go = (t, k, pri) => ({ t, pri, off: !can, fn() { H.panel.close(); begin(k); } });
  return { key: 'tm', name: n, sub: !A ? MT.needed() ? '有事出門了' : '還沒回到家' : A.bed ? '睡了' : w || '在家', cls: A && mealOk() ? 'ok' : '', parts: [{ k: 'lowtable', opt: { v: 2 } }, { k: 'teaset', y: .34 }], pk: 'td_mate', detail: () => ({ text: !A ? n + '現在不在家，忙完就回來。' : A.bed ? '夜深了，讓' + (MT.she() ? '她' : '他') + '好好睡一覺吧。' : n + (w || '在家') + '。不用特地做什麼，回家就好。', rows: [['情誼', hearts()], ['一起吃飯', mealOk() ? '今天還沒' : '今天吃過了']], btns: !A || A.bed ? [] : [mealOk() ? go('一起吃飯', 'meal', true) : go('一起喝茶', 'tea', true), mealOk() ? go('一起喝茶', 'tea') : null, night && !wet ? go('一起看月亮', 'moon') : null].filter(Boolean) }) };
});
XX.on('heroCommit', () => { if (!XX.romance.heroOk()) end(true); }); XX.on('interiorLeave', () => { if (SC) end(true); events.length = 0; });
})();
