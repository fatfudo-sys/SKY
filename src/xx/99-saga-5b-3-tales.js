// 99-saga-5b-3-tales.js — 山上的三件小事：雲封崖下（送飯）、雲上有大魚（半封信）、山上開窗（三扇窗）。圍山之前先安靜地埋下幾件東西，三件都不給答案。
//   地方在 99-saga-5b-1-place.js，雲裡的魚在 99-saga-5b-2-fish.js。語法見 99-saga-1-engine.js 第 3 節，外掛步驟見 docs/modules/wei.md，這三件見 docs/modules/fengya.md
//   旗標（XX.saga.state.fl）：rice 送過飯、door 聽見那一句、fish 看見大魚、winfold 記下雙層的紋、window 看過三扇窗。後面的回目可以讀，這裡不解釋。
const XX = window.XX; if (!XX || !XX.saga || !XX.saga.kind || !XX.saga.dsl) return;
const G = XX.saga, P = S.player, { T, L, Q, Z, side } = G.dsl, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = Math.random;
const FY = () => XX.fengya, FISH = () => XX.cloudFish, toast = m => { try { XX.ui.toast(G.t(m)); } catch (e) { /* hud */ } }, fl = () => G.state.fl, near = (p, r) => hyp(P.x - p.x, P.z - p.z) < r && Math.abs(P.y - p.y) < 6, still = () => hyp(P.vx || 0, P.vz || 0) < .7;
const ring = (x, y, z, r, el, a, dur) => { try { XX.fx.ring({ x, y, z, r, element: el, dur: dur || .8, a }); } catch (e) { /* fx */ } };
const bye = l => ({ label: l || '收好', leave: true, act: () => null }), read = (n, t, l) => G.pages(n, Array.isArray(t) ? t : [t], [bye(l)]);
const tone = (f0, f1, v, d, type) => { try { if (!S.sfx || typeof AC === 'undefined' || !AC || AC.state !== 'running') return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.06, d * .3)); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .05); } catch (e) { /* audio */ } };
const swish = () => { try { if (!S.sfx || typeof AC === 'undefined' || !AC || AC.state !== 'running') return; const t = AC.currentTime, n = AC.sampleRate * .45 | 0, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (rnd() * 2 - 1) * Math.sin(i / n * Math.PI); const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .6; g.gain.value = .05; s.buffer = b; s.connect(f).connect(g).connect(AC.destination); s.start(t); } catch (e) { /* audio */ } };
const bd = (n, k) => ({ bond: { [n]: k } }), rw = (st, exp, bond, o) => Object.assign({ st, exp, bond }, o), A = '同門情誼';

// ═══════════════ 甲、掃開石階上的落葉（a.v 掃過的幾堆） ═══════════════
const LF = [];                                   // 掃起來還在飛的幾片：用魚那邊的雲沫畫不像，所以把葉堆整個推走、壓扁、收掉
G.kind('b5_sweep', {
  nodes: (id, st, a) => (FY() ? FY().heaps : []).map((h, i) => ({ key: 'h' + i, p: { x: h.x, z: h.z, y: h.y }, r: 2.3, glow: a.v.indexOf(i) < 0 ? 1 : 2, quiet: a.v.indexOf(i) >= 0, label: '把落葉掃到一邊', act: () => {
    if (a.v.indexOf(i) >= 0) return null; a.v.push(i); LF.push({ h, t: 0, x: h.x, z: h.z, s: P.x > h.x ? -1 : 1 }); swish(); const L = (st.o.say || [])[a.v.length - 1]; if (L) toast(L); if (a.v.length >= FY().heaps.length) G.finish(id, st); else G.save(); return null; } })).filter(n => !n.quiet),
  start: (id, st, a) => heaps(a), stop: () => { for (const l of LF) l.h.x = l.x; LF.length = 0; },
  tick: dt => { for (let i = LF.length - 1; i >= 0; i--) { const l = LF[i]; l.t += dt; const k = clamp(l.t / .55, 0, 1); l.h.x = l.x + l.s * 1.5 * k * (2 - k); l.h.pit = 0; if (k >= 1) { l.h.hide = true; l.h.x = l.x; LF.splice(i, 1); } } },
  target: () => undefined, line: (id, st, a) => '（' + a.v.length + '/' + (FY() ? FY().heaps.length : 5) + '）'
});
function heaps(a) { const F = FY(); if (!F) return; const q = G.state.on.yun_door, s = q ? q.s : -1, done = G.state.done.yun_door, away = hyp(P.x - F.D.x, P.z - F.D.z) > 60;
  if (s === 1) F.heaps.forEach((h, i) => { h.hide = !!(a && a.v && a.v.indexOf(i) >= 0) && !LF.some(l => l.h === h); }); else if (s > 1) F.heaps.forEach(h => { h.hide = true; }); else if (!done || away) F.heaps.forEach(h => { h.hide = false; });      // 過幾天，葉子又落滿了
  if (!F.bowl) return; F.bowl.hide = !(s > 2 && (s > 3 || (q.k | 0) >= 1)); F.bowl2.hide = !(q && s < 6); if (done && away) F.bowl1.hide = false; else if (!done) F.bowl1.hide = true; }        // 做完以後，門前是洗好倒扣的碗

// ═══════════════ 乙、門前：放下碗，站一會兒，不出聲（a.k 0 還沒放 1 放下了） ═══════════════
const QUIET = 7; const DR = { t: 0, said: 0, warn: 0 };
G.kind('b5_door', {
  nodes: (id, st, a) => { const F = FY(), p = F.at(1.75, .5, 2.4); return (a.k | 0) === 0 ? [{ key: 'b', p: { x: p.x, z: p.z, y: p.y }, r: 2.6, label: '把碗放在平石上', act: () => { a.k = 1; fl().rice = 1; heaps(a); tone(1240, 1190, .035, .5); toast('碗底碰到石頭，很輕的一聲。林岫在坪邊，朝你搖了搖頭：別說話。'); DR.t = 0; G.save(); return null; } }] : []; },
  start: (id, st, a) => { DR.t = 0; DR.said = 0; heaps(a); }, stop: () => { DR.t = 0; },
  target: (id, st, a) => ((a.k | 0) ? FY().at(0, 0, 3.4) : undefined),
  tick(dt, id, st, a) {
    if ((a.k | 0) !== 1) return; const p = FY().at(0, 0, 3.4); if (!near(p, 5.2)) { DR.t = Math.max(0, DR.t - dt); return; }
    if (!still()) { if (DR.t > 1.5 && (DR.warn -= dt) <= 0) { DR.warn = 6; toast('腳步一動，霜上的光就暗了。再站一會兒。'); } return; } DR.t += dt;
    if (DR.t > 2 && DR.said < 1) { DR.said = 1; toast('風繞著石坪走，沒有進來。'); tone(170, 150, .02, 1.6); }
    if (DR.t > 4.6 && DR.said < 2) { DR.said = 2; toast('門縫裡的霜，裂了很細的一聲。'); tone(2600, 1700, .02, .22, 'triangle'); const q = FY().at(0, .06, .9); ring(q.x, q.y, q.z, 1.8, 'ice', .5, 1.4); }
    if (DR.t > QUIET) { DR.t = 0; a.k = 2; fl().door = 1; G.save(); XX.ui.talk(voice(id, st)); }
  },
  line: (id, st, a) => ((a.k | 0) ? '　' + (DR.t > 4.6 ? '……' : '站著，不要出聲') : ''), win: () => { fl().rice = 1; fl().door = 1; }
});
const voice = (id, st) => { const end = t => () => { setTimeout(() => toast(t), 60); G.finish(id, st); return null; }; return G.pages('門後', ['門後有人說話。聲音不老，也不冷，像泡了很久的茶，還是溫的。只是很累。', '「青州，太淺了。」', '然後就沒有了。霜又慢慢長回門縫裡。'], [{ label: '對著門行一禮', pri: true, act: end('你退了三步，才轉身。') }, { label: '「前輩，飯要趁熱。」', act: end('沒有人回答。可是碗邊的霜，退開了一圈。') }]); };
// 步驟停在 k=2 而對話被關掉、重新載入：再聽一次
const DK = G.kinds.b5_door, dn = DK && DK.nodes; if (DK) DK.nodes = (id, st, a) => ((a.k | 0) === 2 ? [{ key: 'v', p: (q => ({ x: q.x, z: q.z, y: q.y }))(FY().at(0, 0, 2.6)), r: 3, label: '再聽一聽', act: () => voice(id, st) }] : dn(id, st, a));

side('yun_door', '雲封崖下', A, '2.2', '林岫', ['「送飯。」林岫手裡提著一隻竹籃，蓋得很緊，「陪我走一趟。」', '你問送給誰。', '「不知道。」她想了想，又說，「沒見過。師父走以前交代的。每月初九，一碗飯，放在門口。」'], [
  T('林岫@fengmouth', '東崖下，松林邊的界碑', ['碑上只有兩個字：止步。', '林岫沒有停。她從碑旁邊走過去，像走過自己家的門檻。', '「掌門每天掃整座山的石階。」她指給你看，落葉蓋了厚厚一層，「只有這一條，他不掃。」'], '「為什麼？」', [['「為什麼？」', '「我問過。」林岫說，「他說，葉子不亂，就是沒有人走過。他每天來看一眼葉子。」'], ['「那我們掃了，他不就知道了？」', '林岫看著你，嘴角動了一下。「所以今天帶你。兩個人掃，算兩個人的錯。」', bd('林岫', 2)]]),
  Z('b5_sweep', 'fengmouth', '把石階上的落葉掃開，往上走', { mate: ['林岫'], say: ['石階是青的。青苔很滑，中間卻踩低了一塊。', '「師父走路快。」林岫在後面說，「我小時候跟不上，就數台階。三十六級。」', '你聞到松脂的味道，還有一點冷。', '「不要踩邊上那塊。」林岫說，「會響。」', '最後一堆葉子底下，是一級洗得很乾淨的石階。']}),
  T('林岫@fengdoor', '石坪上，兩扇結霜的石門', ['崖是黑的，門是青的。門上沒有環，也沒有鎖，只有霜。風是暖的，霜卻有一指厚。', '「就是這裡。」林岫把竹籃打開，飯還冒著熱氣，「放在那塊平的石頭上。放好，站一會兒，再走。」', '「站多久？」「不說話，站到覺得可以走了。」'], '接過碗'),
  Z('b5_door', 'fengdoor', '把飯放在門前的平石上，安靜地站一會兒', { mate: ['林岫'] }),
  T('林岫@fengmouth', '下了石階，林岫才開口', ['她走得比來的時候快。到了界碑前面，忽然停下來。', '「他說話了。」林岫說，「十年，一百二十碗飯。他沒有對我說過一句。」', '她低頭看那隻空籃子。「青州很淺嗎？」'], '回答她', [['「我不覺得淺。我才走了一點點。」', '「嗯。」林岫說，「我也是。」她把籃子換到另一隻手，走得慢了些。', bd('林岫', 8)], ['「他聽起來很累。」', '「累的人，應該睡覺。」林岫想得很認真，「下個月，帶被子。」', bd('林岫', 8)], ['「飯有人吃，就好。」', '「碗每次都是洗過的。」林岫說。她好像第一次想到，這是一件好事。', bd('林岫', 8)]]),
  L('把上個月的碗帶回去', [['fengmouth:-.9,1.2', '界碑後面的舊碗', '碗倒扣在石頭上，洗得很乾淨，連碗底的泥都擦過。你把它拿起來。石頭是冰的，碗是溫的。']], { mate: ['林岫'] })
], rw(300, 26, { 林岫: 8 }, { flag: { rice: 2 }, items: { it_44: 2 } }), { mate: ['林岫'] });

// ═══════════════ 丙、窗外的巡山陣：光掃過去之後，有一口氣的空檔（a.k 量到第幾處） ═══════════════
const BEAM = 5.2, GAPT = 2.1; let bt = 0, brm = 0; const inGap = () => bt % BEAM > BEAM - GAPT, WIN = [[-1.9, 1.2, '左邊的窗角'], [0, 1.6, '窗子正中'], [1.9, 1.2, '右邊的窗角']];
const wAt = (st, i) => { const c = G.place(st.at), w = WIN[clamp(i, 0, 2)], x = c.x + w[0], z = c.z + w[1]; return { x, z, y: XX.groundY(x, z, c.y + 2) }; };
G.kind('b5_gap', {
  nodes: (id, st, a) => { const i = clamp(a.k | 0, 0, 2); return [{ key: 'g', p: wAt(st, i), r: 2.4, label: () => (inGap() ? '伸手量一量・' : '等光過去・') + WIN[i][2], act: () => {
    if (!inGap()) { toast('光正掃過來。手背一麻，你把手收了回去。等它過去。'); tone(300, 120, .04, .18, 'square'); return null; }
    a.k = (a.k | 0) + 1; tone(700 + a.k * 120, 760 + a.k * 120, .035, .3); const s = (st.o.say || [])[a.k - 1]; if (s) toast(s); if (a.k >= 3) G.finish(id, st); else G.save(); return null; } }]; },
  tick(dt, id, st) { const c = G.place(st.at); if (hyp(P.x - c.x, P.z - c.z) > 26) return; const g0 = inGap(); bt += dt; if (g0 !== inGap() && inGap()) tone(420, 520, .015, .3); if (!inGap() && (brm -= dt) <= 0) { brm = .16; const k = (bt % BEAM) / (BEAM - GAPT), x = c.x - 5 + 10 * k; ring(x, c.y + .1, c.z + 1.4, 1.5, 'lightning', .55, .5); } },
  line: (id, st, a) => '（' + (a.k | 0) + '/3）　' + (inGap() ? '光過去了' : '光正掃過窗子')
});

// ═══════════════ 丁、崖邊看魚：坐定，別動，等牠上來（a.k 坐下了 1、看見一次 2） ═══════════════
const FW = { t: 0, yaw: null, pit: null, free: 0, warn: 0, said: 0, w: 0, want: 0 };
// 看魚的時候，鏡頭從背後慢慢移到石台外緣，不讓石台擋住雲海；一走動、一看完就退回來
const eyeAt = () => { const v = XX.fengya.view; return [v.x + 6.8, v.y + 2.4, v.z - .8]; };
XX.reg('lateTick', dt => {
  FW.w += ((FW.want > 0 && XX.state === 'play' ? 1 : 0) - FW.w) * (1 - Math.exp(-dt * 1.6)); FW.want -= dt; if (FW.w < .004) return; const c = S.cam.pos, v = XX.fengya.view, w = FW.w * FW.w * (3 - 2 * FW.w); if (hyp(P.x - v.x, P.z - v.z) > 14) { FW.w = 0; return; }
  // 引擎用同一個陣列認出自己的鏡頭，所以就地改；看的方向不變
  const L = XX.cam && XX.cam.state && XX.cam.state.look, e = eyeAt(); for (let i = 0; i < 3; i++) { const d = (e[i] - c[i]) * w; c[i] += d; if (L) L[i] += d; }
}, 'cloudFish:cam');
G.kind('b5_fish', {
  nodes: (id, st, a) => ((a.k | 0) ? [] : [{ key: 's', p: 'cloudrim', r: 3.4, label: '在崖邊坐定，看雲', act: () => { a.k = 1; FW.t = 0; FW.said = 0; FW.go = 0; G.save(); toast('「別出聲。」雲嵐說，「看遠一點的地方。」'); return null; } }]),
  start: () => { FW.t = 0; FW.yaw = null; FW.go = 0; FW.said = 0; }, stop: () => { const F = FISH(); if (F) F.hide(); FW.yaw = null; }, target: (id, st, a) => ((a.k | 0) ? null : undefined),
  tick(dt, id, st, a) {
    if (!(a.k | 0)) return; const c = G.place('cloudrim'), F = FISH(); if (!near(c, 9)) { if ((FW.warn -= dt) <= 0) { FW.warn = 9; toast('走遠了，看不到崖下的雲。回去再坐一會兒。'); } return; }
    if (!F || F.bad) { FW.t += dt; if (FW.t > 6) { fl().fish = 1; G.finish(id, st); } return; }                // 畫不出來也走得完
    if (!still()) { if ((FW.warn -= dt) <= 0) { FW.warn = 7; toast('腳步一響，雲面就平了。站定。'); } return; }
    FW.want = .3; if (!FW.go || !F.on || !F.forced) { FW.go = 1; FW.said = 0; F.show(0, true); F.v = 24; F.amp = 58; F.leap(168); FW.t = 0; } FW.t += dt; const h = F.head(), up = h.y > -4;
    // 鏡頭慢慢跟過去；玩家自己轉了鏡頭，就三秒不插手
    const cam = S.cam; if (FW.yaw !== null && (Math.abs(cam.yaw - FW.yaw) > .012 || Math.abs(cam.pitch - FW.pit) > .012)) FW.free = 3; FW.free -= dt; if (FW.free <= 0 && !XX.ui.talkOpen()) { const e0 = eyeAt(), dx = h.x - e0[0], dy = Math.max(h.y, -12) - e0[1], dz = h.z - e0[2], y = Math.atan2(dx, dz), p = clamp(Math.atan2(dy, hyp(dx, dz)), -1.0, .3), k = 1 - Math.exp(-dt * 1.5); let e = (y - cam.yaw) % (Math.PI * 2); if (e > Math.PI) e -= Math.PI * 2; if (e < -Math.PI) e += Math.PI * 2; if (Math.abs(e) < 1.9) { cam.yaw += e * k; cam.pitch += (p - cam.pitch) * k; } } FW.yaw = cam.yaw; FW.pit = cam.pitch;
    if (FW.said < 1 && FW.t > 2.5) { FW.said = 1; toast('雲面上，有一道很長的影子。'); }
    if (FW.said < 2 && up) { FW.said = 2; a.k = 2; fl().fish = 1; G.save(); }
    if (FW.said < 3 && FW.said === 2 && FW.t > 8 && !up) { FW.said = 3; toast('「還在。」雲嵐輕輕地說，「等牠換一口氣。」'); }
    if (FW.said < 4 && h.y > 118) { FW.said = 4; toast('牠的眼睛從你面前過去。像一口很老的井，裡面有光。'); }
    if (FW.said === 4 && !up || FW.t > 60) { fl().fish = 1; F.v = 15; F.leap(60); G.finish(id, st); }
  },
  line: (id, st, a) => ((a.k | 0) ? '　看東邊的雲海，別走動' : ''), win: () => { fl().fish = 1; }
});

side('yun_fish', '雲上有大魚', A, '2.13', '周執事', ['「我把桌子擦了三遍。」周執事的手上還裹著布，聲音已經跟以前一樣大，「那個冒牌貨坐了三個月，墨都不會磨！抽屜縫裡，還給我塞了紙！」', '是半封信，邊上燒焦了。上面寫著：周某若失，即棄。山門內線，另有大魚。', '「我管了二十年的名冊。」老人把聲音壓下來，壓得很辛苦，「山上養沒養魚，我會不知道？」'], [
  Z('b5_gap', 'steward', '假周執事逃走那夜破的那扇高窗，量一量巡山的光留下的縫', { say: ['左邊：光貼著窗框過去，一根手指也伸不出去。', '中間：也一樣。', '右邊：空了半尺。整面窗，只有這裡，光會遲一口氣。'] }),
  T('周執事', '告訴周執事', ['「半尺？」周執事比了比自己的腰，又比了比肩膀，「人過不去。紙過得去。」', '他忽然不說話了。過一會兒才說：「巡山的陣，每天辰時重排一次。誰排的，不寫在我的名冊裡。」'], '「那寫在哪裡？」', [['「那寫在哪裡？」', '「不寫。」他把桌上的筆擺正，又擺了一次，「不寫的東西，才要你去看。」'], ['「您先坐下，手還沒好。」', '「我坐了三個月冰！」他吼完，還是坐下了，「……去寒潭看看。那天你們撈我，沒有人看過潭邊的石頭。」', bd('周執事', 4)]]),
  Q('coldpool', ['往左的一道浪', '往右的一道浪', '再往左的一道', '又往右的一道'], '潭邊的石頭上刻著兩層紋，順著摸一遍', { hint: '一層往左，一層往右，左邊的先', verb: '用指頭摸過・' }),
  L('半封信上有一點冷香，去聞一聞哪裡有同樣的味道', [['library', '藏經塔的墨香', '墨長老的味道：陳墨、舊紙、一點點酒。不是這一種。'], ['spiritpool', '洗靈池邊的藥香', '池水裡泡著艾草和桂枝，暖的。不是。'], ['plaza:3,18', '大殿簾子後面', '有了。很淡，像冬天的杉樹，雪落在上面。簾子裡是長老們議事的地方。香爐是冷的，今天沒有人來。']], { seq: 1 }),
  T('雲嵐真人@cloudrim', '東崖上，雲嵐在等你', ['雲嵐的掃帚靠在石頭上。他把那半封信看完，摺好，還給你。', '「冷杉香。」他說，「山上點這種香的，有九個人。」', '他看著雲海。「我也是一個。」'], '「掌門早就知道了？」', [['「掌門早就知道了？」', '「知道有魚。」雲嵐說，「不知道是哪一條。陪我坐一會兒。」'], ['「弟子可以再查。」', '「先坐。」雲嵐拍了拍旁邊的石頭，「看魚的人，要比魚安靜。」']]),
  Z('b5_fish', 'cloudrim', '坐在崖邊，等雲裡的東西上來'),
  T('雲嵐真人@cloudrim', '雲又合起來了', ['「牠比這座山老。」雲嵐說，「我第一次看見牠，比你現在還小。喊了一聲，牠三年沒有再來。」', '他站起來，拍掉袍子上的草。', '「你現在下網，捉到的不會是那條大的。捉到的是三百個人，互相看。」他說，「我不是放著不管。我在等牠換氣。」'], '回答掌門', [['「弟子明白。這三件事，我先收著。」', '「窗、紋、香。」雲嵐替你數了一遍，「收好。別給人看，也別忘記。」', { bond: { 雲嵐真人: 6 }, flag: { winfold: 1 } }], ['「要是牠先咬人呢？」', '雲嵐把掃帚拿起來，很久沒有掃。「那就是我的錯。」他說，「你記得今天問過我。」', { bond: { 雲嵐真人: 6 }, flag: { winfold: 1, askfish: 1 } }]]),
  T('周執事', '回去告訴周執事一聲', ['「掌門怎麼說？」', '你說，掌門請你看了一條魚。', '「……哼。」周執事把那半封信夾進名冊最後一頁，用鎮紙壓好，「二十年前，他也請我看過。我說看到了一片雲。」他頓了頓，「那天風大，我眼睛裡進了沙。」'], '「下次再一起去看。」')
], rw(460, 44, { 周執事: 6, 雲嵐真人: 4 }, { items: { mt_spirit: 1 } }));

// ═══════════════ 戊、翻名冊：一頁一頁翻，找出重新縫過的那一頁（a.k 翻到第幾頁） ═══════════════
const PAGES = [['第一頁', '線是舊的，發黃，走得很密。邊上有一塊茶漬，是周執事十年前打翻的，他還在旁邊寫了「某月某日，茶」。'], ['第七頁', '線是舊的。紙角捲起來，被人用米湯黏過，黏得很仔細。'], ['第十九頁', '字很大，是趙小安學寫字那一年，周執事讓他抄的。線是舊的。'], ['第二十六頁', '前後的線都發黃，只有這裡兩針是白的。針腳也不一樣，周執事一寸五針，這兩針很寬。中間比別處薄，像少了一張。'], ['第三十三頁', '線是舊的。印泥很紅，摸上去是乾的。'], ['第四十頁', '最後一頁，空白。線是舊的，尾巴打了一個很難看的結。周執事的結，一直都很難看。']];
G.kind('b5_book', {
  nodes: (id, st) => [{ key: 'b', npc: st.o.npc, label: '對著光，一頁一頁翻名冊', act: () => leafOver(id, st, 0) }],
  line: () => '　找線不一樣的地方', target: () => undefined
});
const leafOver = (id, st, i) => { const n = PAGES.length, p = PAGES[(i % n + n) % n]; return G.dlg('名冊', p[0] + '。' + p[1], [{ label: '翻下一頁', act: () => leafOver(id, st, i + 1) }, { label: '就是這一頁', pri: true, act: () => ((i % n) === 3 ? G.pages('周執事', ['周執事把老花鏡推上去，看了很久。他的手慢慢放到桌子上。', '「這不是我縫的。」他說，「這兩針，不是我。」', '他沒有大聲。你第一次聽見他不大聲。「少的這一頁，是外放的人。三個人，管三處莊子。一年了，沒有寄信回來。」他停了一下，「我……沒有想到要問。」'], [{ label: '「不是您的錯。」', pri: true, act: () => { G.finish(id, st); setTimeout(() => toast('周執事把名冊合上，又打開，對著那兩針看。「天冷。」他說，「出去多穿一件。」'), 60); return null; } }]) : G.dlg('周執事', '「這一頁好好的！」周執事很不高興，「線是我縫的，縫了二十年，你看那個結！」', [{ label: '再翻', pri: true, act: () => leafOver(id, st, i + 1) }])) }, bye('先放下')]); };

// ═══════════════ 己、聽傳音玉簡：聲音斷了就按，又通了再按一次（a.k 記下幾回） ═══════════════
const TE = { on: 0, t: 0, dead: 0, beat: 0, wait: 6, hit: 0, len: 7 };
const teaReset = () => { TE.t = 0; TE.dead = 0; TE.beat = 0; TE.hit = 0; TE.wait = 5 + rnd() * 5; TE.len = 6 + rnd() * 2; };
G.kind('b5_tea', {
  nodes: (id, st, a) => [{ key: 't', p: st.at, r: 3, label: () => (!TE.on ? '把玉簡貼在耳邊' : TE.dead ? (TE.hit ? '等它再響' : '斷了！記下來') : TE.hit ? '又通了！記下來' : '聽著'), act: () => {
    if (!TE.on) { TE.on = 1; teaReset(); toast('玉簡裡一聲一聲，很穩，像有人在數豆子。仔細聽，也看著它的光。'); return null; }
    if (TE.dead && !TE.hit) { TE.hit = 1; toast('斷了。桌上那杯茶，還很滿。'); return null; }
    if (!TE.dead && TE.hit) { a.k = (a.k | 0) + 1; teaReset(); toast((st.o.say || [])[a.k - 1] || '又通了。'); if (a.k >= 2) { TE.on = 0; G.finish(id, st); } else G.save(); return null; }
    toast(TE.dead ? '還沒有聲音。再等一等。' : '還響著。別急。'); return null; } }],
  start: () => { TE.on = 0; teaReset(); }, stop: () => { TE.on = 0; },
  tick(dt, id, st, a) {
    if (!TE.on) return; const c = G.place(st.at); if (!near(c, 7)) { TE.on = 0; toast('走遠了，玉簡就聽不清楚。回去再聽。'); return; } TE.t += dt;
    if (!TE.dead && !TE.hit && TE.t > TE.wait) { TE.dead = 1; TE.t = 0; tone(300, 180, .03, .25); }
    if (TE.dead && TE.t > TE.len) { TE.dead = 0; TE.t = 0; if (!TE.hit) { teaReset(); toast('剛才好像斷過一下。不要緊，它還會再斷。'); } }
    if (!TE.dead && TE.hit && TE.t > 9) { teaReset(); toast('通了，也沒有人記下時辰。再聽一次。'); }
    if (!TE.dead && (TE.beat -= dt) <= 0) { TE.beat = .95; tone(860, 840, .03, .22); ring(P.x, P.y + .08, P.z, 1.5, 'holy_zen', .5, .55); }
  },
  line: (id, st, a) => '（' + (a.k | 0) + '/2）' + (TE.on ? '　' + (TE.dead ? '沒有聲音了' : TE.hit ? '又響了' : '玉簡一聲一聲響著') : ''), busy: () => !!TE.on
});

// ═══════════════ 庚、跟著香味走：一站一站，濃了、淡了，到界碑就沒有了（a.k 走到第幾站） ═══════════════
const SC = { d: 99, w: 0, puff: 0, far: 0 };
G.kind('b5_scent', {
  nodes: (id, st, a) => { const L = st.o.path, i = a.k | 0; return i >= L.length ? [{ key: 'e', p: 'backstele', r: 3.4, label: '看一看界碑後面', act: () => G.pages('界碑', ['香味到這裡，像被刀切斷了。碑前面還有，碑後面一點也沒有。', '不是散掉的。風是往這邊吹的。', '碑後面的草，沒有人踩過。霧很白，很厚，沒有動。你站了一會兒，手心有點涼。'], [{ label: '不往前走，回去', pri: true, act: () => { G.finish(id, st); return null; } }]) }] : []; },
  start: () => { SC.w = 0; }, target: (id, st, a) => { const L = st.o.path, i = a.k | 0; if (i >= L.length) return undefined; const p = G.place(L[i]); return i === 0 && hyp(P.x - p.x, P.z - p.z) > 14 ? p : null; },
  tick(dt, id, st, a) {
    const L = st.o.path, i = a.k | 0; if (i >= L.length) return; const p = G.place(L[i]), d = SC.d = hyp(P.x - p.x, P.z - p.z), F = FISH();
    if ((SC.puff -= dt) <= 0 && d < 46) { SC.puff = .42; const k = rnd() * 6.28, r = .4 + rnd() * 1.1; if (F && F.puff) F.puff(p.x + Math.cos(k) * r, p.y + .5 + rnd() * .8, p.z + Math.sin(k) * r, .9 + rnd() * .9, .34, .3, .35, .2, 3.4); }      // 一縷很淡的灰煙，近了才看得出來
    if (d < 3.6) { a.k = i + 1; tone(520 + i * 70, 560 + i * 70, .025, .6); const s = (st.o.say || [])[i]; if (s) toast(s); SC.d = 99; G.save(); }
  },
  line: (id, st, a) => { const n = st.o.path.length, i = a.k | 0; return i >= n ? '' : '（' + i + '/' + n + '）　' + (SC.d < 9 ? '味道很濃' : SC.d < 20 ? '聞得到一點，往有灰煙的地方' : SC.d < 46 ? '很淡，好像在附近' : i ? '聞不到了，回頭找一找灰煙' : ''); }
});

side('yun_window', '山上開窗', A, '3.13', '墨長老', ['「伐谷那一夜，有個人快斷氣了，還在笑。」墨長老的眼睛沒有睜開，「他說，等山上開窗。」', '「我不看門，我看窗。」老人把杖橫在膝上，「山上的窗，我數過，三百一十二扇。你替我去看三扇。」', '他睜開一隻眼睛。「只是看。手不要伸出去。」'], [
  Z('b5_book', 'steward', '第一扇：到庶務堂，翻一翻外門的名冊', { npc: '周執事' }),
  Z('b5_tea', 'gate', '第二扇：夜裡有兩次，傳音斷了半杯茶。到山門陣樞旁聽一聽', { say: ['半杯茶涼了，它才又響。陣沒有動，風也沒有動。', '又是半杯茶。一樣長。壞掉的東西，不會每次都一樣長。'] }),
  Z('b5_scent', 'library', '第三扇：值夜的弟子說，有一股甜香往後山去了', { path: ['library:3,6', 'w:-46,104', 'w:-30,124', 'w:-14,136', 'backhill'], say: ['塔後的石欄上有一點甜味，像沉在水底的木頭。', '往北走，濃了一點。值夜的人不會用這麼貴的香。', '草尖上沒有露水。有人剛走過去，走得很輕。', '更濃了。那個人在這裡停了一下。', '前面是後山。味道直直地往一塊碑去。'] }),
  T('墨長老', '三扇都看過了', ['你把三件事說了一遍：少了一頁的名冊，兩次半杯茶，停在碑前的香。', '墨長老聽完，沒有說是誰，也沒有說不是誰。他用手指沾了一點冷茶，在桌上畫了三扇窗，又用袖子擦掉。', '「先別追。」他說。'], '聽他說完', [['「為什麼不追？」', '「你追，窗就關了。」老人說，「關著的窗，跟牆一樣，看不出來。現在開著，多好。」', { bond: { 墨長老: 6 }, flag: { window: 1 } }], ['「我記在心裡，不寫下來。」', '墨長老笑了，鬍子上的墨跟著動。「會寫字的人多，會不寫的人少。」他說，「書架最上面那一層，以後你可以自己拿。」', { bond: { 墨長老: 8 }, flag: { window: 1 } }], ['「那三個沒有寄信回來的人呢？」', '老人不笑了。「我已經請人去莊子上看。」他說，「你問了他們。名冊上那麼多年，沒有人問。」', { bond: { 墨長老: 8 }, flag: { window: 1, asked3: 1 } }]])
], rw(720, 58, { 墨長老: 6, 周執事: 4 }, { items: { it_27: 1, it_44: 1 } }));

// ═══════════════ 後來：熟人會提起（99-zr-greet-* 的紙條），林岫與雲嵐的對話裡多一句話 ═══════════════
const D = (n, t) => () => G.dlg(n, G.t(t), [bye('「嗯。」')]);
const EX = (n, f) => { const o = G.extra[n]; G.extra[n] = () => (o ? o() || [] : []).concat(f().filter(Boolean)); };
EX('林岫', () => [G.state.done.yun_door && { label: '「初九，還送飯嗎？」', act: D('林岫', fl().fish ? '「送。」林岫說，「上次在石坪上，看見雲裡有很大的東西翻過去。我把飯放下，先看完才走。」' : '「送。」林岫說，「我帶了被子去。第二天，被子疊好了，放在界碑旁邊。他不要。……疊得比我好。」') }]);
EX('周執事', () => [G.state.done.yun_window && { label: '「那兩針，後來呢？」', act: D('周執事', '「拆了，我自己重縫！一寸五針！」周執事把名冊往桌上一放，聲音又小了，「少的那一頁，我空著。等人回來，自己寫。」') }]);
XX.onReady(() => {
  heaps(null); const GR = XX.greet, LN = XX.greetLines; if (!GR || !GR.COND || !LN || !LN.of) return; const C = GR.COND, dn = k => () => !!G.state.done[k];
  C.yundoor = dn('yun_door'); C.yunfish = dn('yun_fish'); C.yunwin = dn('yun_window'); if (LN.conds && LN.conds.push) LN.conds.push('yundoor', 'yunfish', 'yunwin');
  const add = (n, a) => { if (LN.of[n]) LN.of[n].more = (LN.of[n].more || []).concat(a.map(([c, lv, t]) => ({ if: c, lv, t: t.split('>') }))); };
  add('林岫', [['yundoor', 1, '初九。飯。'], ['yundoor', 2, '第三十六級。你那天踩響了。'], ['yundoor&evening', 2, '那條石階，又滿了葉子。>我沒掃。']]);
  add('趙小安', [['yundoor', 1, '掌門又繞過那條石階了。>我想幫他掃，他說不用。'], ['yunfish&morning', 1, '{師兄}，東崖的雲剛才在動！>……你怎麼一點都不驚訝？'], ['yunwin', 2, '周執事叫我抄名冊。>第二十六頁，他讓我空著。']]);
  add('周執事', [['yunfish', 1, '昨天我去東崖了。>……是一片雲！'], ['yunwin', 1, '天冷，多穿一件。'], ['yunfish&yunwin', 2, '莊子上還沒有信。>我每天去山門看一次。']]);
  add('墨長老', [['yunwin', 1, '三百一十二扇。>今天都關得好好的。太好了一點。'], ['yunwin&night', 2, '夜裡別往後山走。>不是怕你，是怕你嚇到人。']]);
  add('方遠', [['yunfish', 2, '聽說你在崖邊坐了半天。>下次叫我，我帶餅。']]);
}, 'saga5b:lines');
XX.on('sagaDone', () => heaps(null)); XX.reg('tick', (() => { let t = 0; return dt => { if ((t -= dt) > 0) return; t = 1.5; const a = G.state.on.yun_door; heaps(a); }; })(), 'saga5b');
