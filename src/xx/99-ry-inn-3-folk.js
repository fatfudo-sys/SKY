// 99-ry-inn-3-folk.js — 孫羊正店（三）：店裡的人。掌櫃、跑堂、大廚、說書的、琴師與歌者天天在；客人一桌一桌進來，坐下吃喝、下棋、爭詩、扳手腕、擦刀、咬耳朵，吃完走人，空出來的桌子跑堂會收。
//   · 每三個時辰換一批（同一段時間進出都是同一批），白天多商旅與文人，夜裡多武者。畫質高 26 人、中 18、低 10。
//   · 坐著吃喝、拼酒、扳手腕、擦刀、題壁、彈琴、說書、端盤子……這些身段是 figKit 的 id 50–76，寫在第一節；碗、筆、刀、托盤跟著真正的手骨走（FK.poseAt）。
//   · 全都是成年人。沒有打鬥，要鬧事的只動口。　說明：docs/modules/city-shops.md 第二節。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, INN = XX && XX.inn, FK = XX && XX.figKit; if (!IN || !INN || !INN.TABLES || !FK) return;
const P = S.player, PI = Math.PI, TAU = PI * 2, { sin, cos, abs, min, max, hypot: hyp, exp } = Math, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(sin(a), cos(a)), sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, fr = x => x - Math.floor(x), tryq = (f, d) => { try { const r = f(); return r === undefined ? d : r; } catch (e) { return d; } };
const now = () => XX.time || 0;

// =====================================================================================================
// 1. 身段。手的位置：x 離中線、y 離肩、z 向前（身高 1.7 的人的公尺）；後三個是手肘朝哪邊
// =====================================================================================================
const POSE = INN.POSE = { table: 50, eat: 51, drink: 52, toast: 53, wrest: 54, wipe: 55, write: 56, qin: 57, tell: 58, chess: 59, tray: 60, trayS: 61, clap: 62, doze: 63, chin: 64, chat: 65, cook: 66, chop: 67, knead: 68, sing: 69, whisper: 70, recite: 71, argue: 72, beads: 73, drunk: 74, think: 75, sway: 76 };
const SEATED = new Set([50, 51, 52, 53, 54, 55, 57, 59, 62, 63, 64, 65, 70, 72, 73, 74, 75]), BYF = new Map(), H = [0, 0, 0, 0, 0, 0], put = (x, y, z, px, py, pz) => { H[0] = x; H[1] = y; H[2] = z; H[3] = px == null ? .85 : px; H[4] = py == null ? -.55 : py; H[5] = pz == null ? -.15 : pz; };
const REST = [.15, -.12, .33], MOUTH = [.02, .13, .19], to = (a, b, k) => put(mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k), .9, -.45, -.05);
let X0, ID0, HOLD0; XX.onReady(() => { X0 = FK.poseX; ID0 = FK.poseId; HOLD0 = FK.poseHold;      // 99-zq-react-2-pose.js 排在後面，等它掛好再包一層
FK.poseId = (f, L, st) => (f.anim | 0) >= 50 ? f.anim | 0 : ID0(f, L, st);
FK.poseHold = (an, hold, wp, L) => an >= 50 ? (wp === 'fan' || wp === 'whisk' ? 'hand' : hold === 'hand' || hold === 'sheath' ? (L.sheath ? 'sheath' : 'rest') : hold) : HOLD0(an, hold, wp, L);
FK.poseX = (an, f, T, L, st) => {
  if (an < 50) return X0(an, f, T, L, st);
  const c = st.c, s = L.S, J = s.J, D = st.dyn, sL = s.H / 1.7, shY = s.ySh, a = BYF.get(f.id), u = f.animT, ph = a ? a.ph : 0, t = T + ph, w = a && a.side || 1, old = !!s.b.old, fem = !!s.b.fem, seat = SEATED.has(an), hy = s.yHip / .95;
  if (an === 60 || an === 61) { FK.poseEval(an === 60 ? 1 : 0, u, t, f.head || 0, L.d, c, st.ikm, false); }
  let tP = old ? .10 : .03, tY = 0, hP = 0, hY = clamp(f.head || 0, -1.1, 1.1), roll = 0, dy = seat ? -.47 : 0, wL = .2, wR = .2, mask = 3, legL = .06, legR = .06, thL = 1.5, thR = 1.5, kL = 1.5, kR = 1.5;
  const hand = h => { const o = h > 0 ? 0 : 6; D[o] = h * H[0] * sL; D[o + 1] = shY - J[7] + H[1] * sL; D[o + 2] = H[2] * sL - J[8]; D[o + 3] = h * H[3]; D[o + 4] = H[4]; D[o + 5] = H[5]; }, br = sin(t * 1.7) * .006, rest = h => { put(REST[0], REST[1] + br, REST[2]); hand(h); };
  switch (an) {
    case 50: rest(1); rest(-1); tP += .06; hP = .02 + .04 * sin(t * .4); hY += .22 * sin(t * .31); break;
    case 51: { const q = fr(t / 3.1), k = sst(.12, .34, q) * (1 - sst(.52, .74, q)), m = sin(t * 7) * .012 * sst(.55, .6, q); put(.13, -.06 + br, .25, .9, -.5); hand(1); to([.02, -.10, .43], MOUTH, k); H[1] += .05 * sin(k * PI) + m * .3; hand(-1); tP = .14 + .05 * k; hP = .14 - .05 * k + m; wR = .5; break; }
    case 52: { const q = fr(t / 7.5), k = sst(.10, .26, q) * (1 - sst(.42, .58, q)), tip = sst(.22, .30, q) * (1 - sst(.38, .46, q)); rest(1); to([.10, -.12, .36], MOUTH, k); hand(-1); hP = .05 - .34 * tip; tP = .06 - .08 * tip; wR = .3 + .5 * tip; if (q > .62) hY += .35 * sin((q - .62) * 9); break; }
    case 53: {      // 拼酒：一齊舉碗，仰頭乾了，往桌上一頓，哈哈大笑
      const q = fr(t / 6.4), up = sst(.04, .16, q) * (1 - sst(.28, .36, q)), k = sst(.26, .36, q) * (1 - sst(.56, .64, q)), tip = sst(.36, .44, q) * (1 - sst(.54, .60, q)), laugh = sst(.68, .72, q) * (1 - sst(.92, 1, q)); put(.22, -.10, .26, .9, -.3, -.4); hand(1); const x = [.10, -.12, .36], v = [.05, .12 + .02 * sin(t * 5), .46]; to(x, v, up); if (k > 0) to(up > 0 ? [H[0], H[1], H[2]] : x, MOUTH, k); hand(-1); hP = -.42 * tip - .22 * laugh; tP = .10 * up - .16 * tip - .10 * laugh + laugh * .03 * sin(t * 15); roll = .04 * sin(t * 1.3); legL = .26; legR = .26; wR = .2 + .6 * tip; break; }
    case 54: {      // 扳手腕：手肘立在桌上，兩個人的手握在桌子正中，左右拉鋸
      const g = .5 * sin(t * .7) + .32 * sin(t * 1.63) + .10 * sin(t * 6.1), x = g * .15 * w; put(-.02 - x, .02 - abs(g) * .05, .52, .55, -.95, -.15); hand(-1); put(.27, -.13, .28, .95, -.2, -.3); hand(1); tP = .30; tY = .20; roll = g * w * .13 + .015 * sin(t * 31); hP = -.10 + .02 * sin(t * 27); legL = .28; legR = .24; hY *= .3; break; }
    case 55: { const q = .5 - .5 * cos(t * 1.15); put(.10, -.24, .27, .9, -.4, -.2); hand(1); put(mix(-.02, .30, q), -.19 + .01 * q, .30, .8, -.6, -.2); hand(-1); tP = .13; hP = .30; hY = -.22 + .30 * (.5 - q) + .2 * sst(.92, 1, sin(t * .23)); legL = .2; legR = .2; tY = -.10 * q; break; }
    case 56: {      // 題壁：右手懸腕而書，寫完一行退半步看一看
      const q = fr(t / 11), wr = q < .74 ? 1 : 0, y = .22 - .42 * fr(q / .74 * 3), k = sst(.74, .79, q) * (1 - sst(.94, 1, q)); put(mix(.05 + .035 * sin(t * 5.3) * wr, .16, k), mix(y + .018 * sin(t * 8.1) * wr, -.20, k), mix(.46, .28, k), .85, -.5, -.1); hand(-1); put(mix(.02, .03, k), mix(-.05 + y * .3, -.36, k), mix(.32, -.17, k), .85, -.5, -.2); hand(1); tP = mix(.05, -.05, k); hP = mix(-.10 + (.22 - y) * .35, -.08, k); hY = mix(-.06, .22 * sin(t * 1.1), k); dy = -.02; break; }
    case 57: {      // 琴：左手吟猱，右手勾挑；曲子有緊有慢
      const e = .55 + .45 * sin(t * .19), b = t * (2.2 + .0), pl = Math.pow(max(0, sin(b * 1.9)), 6), sl = sin(t * .62) + .5 * sin(t * 1.37); put(.20 + .13 * sl, -.20 + .02 * max(0, sin(t * 1.24)), .37 + .012 * sin(t * 9) * e, .9, -.4, -.1); hand(1); put(.20 + .03 * sin(b * .7), -.185 + .035 * pl * e, .37 - .03 * pl, .9, -.4, -.1); hand(-1); tP = .08 + .03 * sin(t * .62); hP = .20 + .05 * sin(t * .62); hY = .10 * sl; roll = .035 * sin(t * .62); wL = wR = .5; break; }
    case 58: {      // 說書：摺扇一指、雙手一攤、醒木一拍
      const q = fr(t / 9), sl = sst(.86, .90, q) * (1 - sst(.93, .97, q)), g = sin(t * 1.9), p = q < .30 ? 0 : q < .58 ? 1 : 2; if (p === 0) { put(.30 + .08 * g, .10 + .10 * sin(t * 1.3), .38, .8, -.6, -.1); hand(-1); put(.04, -.34, -.16, .85, -.4, -.5); hand(1); hY += .30 * sin(t * .8); tY = -.12; } else if (p === 1) { for (const h of [1, -1]) { put(.32 + .05 * g, -.08 + .07 * sin(t * 2.3 + h), .34, .8, -.6, -.1); hand(h); } hY += .5 * sin(t * .6); tP = -.02; } else { put(.10, mix(-.12, -.34, sl) + .32 * sst(.80, .86, q) * (1 - sl), .40, .85, -.5, -.1); hand(-1); put(.16, -.32, .34, .85, -.5, -.1); hand(1); tP = .14 + .12 * sl; hP = -.12; } roll = .03 * g; break; }
    case 59: { const q = fr(t / 8.5), k = sst(.55, .68, q) * (1 - sst(.80, .93, q)); to([.27, -.13, .30], [.03 + .05 * sin(ph * 7), -.10, .47], k); H[1] += .07 * sin(k * PI); hand(-1); put(.05, .03 + br, .16, .6, -.95, .3); hand(1); tP = .20 + .04 * k; hP = .26; hY = .08 * sin(t * .5); break; }
    case 60: case 61: { put(.17, .07 + .008 * sin(t * 6.4), .20, .75, -.65, -.15); hand(-1); mask = 2; D[12] = mask; st.ikm[0] = 99; c[20] = 1; c[17] = 1.0; return; }
    case 62: { const on = sin(t * .5) > -.35, b = on ? abs(sin(t * 6.2)) : .25; for (const h of [1, -1]) { put(.022 + .10 * b, .00 + .02 * b, .30, .85, -.5, -.1); hand(h); } wL = wR = .5; tP = .02; hP = -.05 + .04 * sin(t * 3.1) * on; break; }
    case 63: for (const h of [1, -1]) { put(h > 0 ? .02 : .10, -.11, h > 0 ? .34 : .40, .95, -.2, .1); hand(h); } tP = .72 + .018 * sin(t * 1.5); hP = .28; hY = .62; roll = .05; break;
    case 64: put(.05, .055 + br, .15, .5, -.98, .35); hand(1); put(.06, -.12, .33, .95, -.3); hand(-1); tP = .22; hP = .02 + .02 * sin(t * .7); roll = .06; hY += .12 * sin(t * .4); break;
    case 65: { const g = sst(-.2, .3, sin(t * .9)), b = sin(t * 3.1); rest(1); put(mix(.15, .20 + .05 * b, g), mix(-.12, -.03 + .05 * sin(t * 2.3), g), mix(.33, .38, g)); hand(-1); hP = .04 * sin(t * 2.6) * g; hY += .10 * sin(t * .8); tP = .08; wR = .3 + .4 * g; break; }
    case 66: { const q = fr(t / 7), tos = q > .78 ? sin((q - .78) / .22 * PI * 3) * .5 + .5 : 0, b = t * 3.4; put(.18, mix(-.42, -.30, tos), .40 + .05 * tos, .8, -.4, -.5); hand(1); put(.08 + .10 * cos(b), -.36 + .03 * sin(b * 2), .46 + .09 * sin(b), .85, -.5, -.2); hand(-1); tP = .16 + .04 * tos; hP = .26; hY = .05; dy = -.015; break; }
    case 67: { const q = Math.pow(abs(sin(t * 6.4)), .7); put(.12, -.47, .36, .85, -.4, -.3); hand(1); put(.05, -.46 + .11 * q, .39, .85, -.4, -.4); hand(-1); tP = .22; hP = .34; hY = .12 * sin(t * .4); break; }
    case 68: { const b = sin(t * 2.4), k = max(0, b); for (const h of [1, -1]) { put(.08, -.42 - .05 * k, .34 + .10 * k, .9, -.3, -.4); hand(h); } tP = .22 + .12 * k; hP = .22; dy = -.02 - .02 * k; break; }
    case 69: { const b = sin(t * .55), k = sst(-.3, .8, b); put(mix(.04, .36, k), mix(-.24, -.02, k), mix(.22, .30, k), .85, -.5, -.1); hand(1); put(.05, -.17 + .02 * sin(t * .9), .22, .9, -.4, -.1); hand(-1); tP = -.02; tY = .10 * b; hP = -.05 + .03 * sin(t * 1.1); hY += .16 * b + .05; roll = .03 * b; wL = .4 * k; break; }
    case 70: { rest(-w); put(.06, .10, .17, .85, -.5, .1); hand(w); tY = .40 * w; roll = -.14 * w; tP = .16; hY = .42 * w; hP = .06 + .03 * sin(t * 3.3) * (sin(t * .8) > 0); break; }
    case 71: { const b = sin(t * .7); put(.03, -.38, -.17, .85, -.3, -.6); hand(1); put(.20 + .10 * b, .02 + .07 * sin(t * 1.05), .36, .85, -.5, -.1); hand(-1); tP = -.05; hP = -.10 + .06 * sin(t * 1.4); hY += .24 * b; roll = .04 * b; break; }
    case 72: { const e = sin(t * .55 + (w > 0 ? 0 : PI)), k = sst(-.1, .3, e), b = sin(t * 7); put(.20, -.11, .28); hand(1); put(mix(.15, .07, k), mix(-.12, .04 + .03 * b, k), mix(.33, .47, k), .8, -.7); hand(-1); tP = .06 + .13 * k; hP = -.03 + .05 * b * k; hY += (1 - k) * .3 * sin(t * 2.1); legL = legR = .14; break; }
    case 73: { put(.05, -.20 + br, .22, .9, -.4); hand(1); put(.04, -.17 + .012 * sin(t * 2.2), .22, .9, -.4); hand(-1); tP = 0; hP = .10 + .03 * sin(t * .5); break; }
    case 74: { rest(1); const q = fr(t / 8), k = sst(.4, .52, q) * (1 - sst(.66, .78, q)); to([.12, -.12, .34], MOUTH, k); hand(-1); roll = .13 * sin(t * .8); tP = .16 + .06 * sin(t * .63); hP = .14 - .3 * k; hY = .3 * sin(t * .5); break; }
    case 75: { put(.07, -.05, .26, .9, -.5); hand(1); put(.03, .055, .17, .6, -.95, .3); hand(-1); tP = .12; hP = .10 + .04 * sin(t * .6); hY += .10 * sin(t * .33); break; }
    default: { for (const h of [1, -1]) { put(.08, -.30, .20, .9, -.4); hand(h); } hY += .2 * sin(t * .4); roll = .02 * sin(t * .8); }
  }
  D[12] = mask; st.ikm[0] = 99; const K = sL / hy; c[0] = tP; c[1] = tY; c[2] = hP; c[3] = hY; c[4] = c[5] = .3; c[6] = .12; c[7] = -.12; c[8] = seat ? thL : .04; c[9] = seat ? thR : -.04; c[10] = seat ? 1.3 : 0; c[11] = dy * K; c[12] = 0; c[13] = 0; c[14] = c[15] = .4; c[16] = wL; c[17] = wR; c[18] = seat ? kL : .06; c[19] = seat ? kR : .06; c[20] = 1; c[21] = 0; c[22] = roll; c[23] = legL; c[24] = legR;
};
}, 'inn:pose');
// 手上的東西：手骨 10 右、7 左；沿前臂往前一點就是手心
FK.poseAt = (f, T) => {
  const a = BYF.get(f.id); if (!a || !a.prop) return; const s = f.scale || 1, cy = cos(f.yaw) * s, sy = sin(f.yaw) * s; for (const p of a.prop) { const o = p.o; if (!o || o.gone) continue; const h = p.h === 'L' ? 21 : 30, e = p.h === 'L' ? 18 : 27, dx = T[h] - T[e], dY = T[h + 1] - T[e + 1], dz = T[h + 2] - T[e + 2], l = hyp(dx, dY, dz) || 1, k = (p.k == null ? .075 : p.k) / l, x = T[h] + dx * k, y = T[h + 1] + dY * k + (p.y || 0), z = T[h + 2] + dz * k + (p.z || 0); o.x = f.x + cy * x + sy * z - IN.O[0]; o.z = f.z - sy * x + cy * z - IN.O[2]; o.y = f.y + y * s - IN.O[1]; o.spin = f.yaw + (p.yaw || 0); o.at = now(); o.hide = f.alpha < .5; }
};

// =====================================================================================================
// 2. 名冊
// =====================================================================================================
// staff：天天在的人。who 用來定長相，全都是成年人
const STAFF = INN.STAFF = [
  { id: 'sun', name: '孫三娘', title: '孫羊正店掌櫃', seal: '孫', look: 'woman,crimson,gold,bun', at: [5, 3.0, 0], pose: 'count', n: 1, sc: 1.0 },
  { id: 'fu', name: '快腿阿福', title: '跑堂', seal: '福', look: 'man,young,indigo,apron,headband,short', at: [16.8, 4.6, 0], n: 1, sp: 2.0 },
  { id: 'yang', name: '羊一刀', title: '大廚', seal: '羊', look: 'man,big,white,apron,cap', at: [21.25, 2.45, PI], pose: 'cook', n: 1 },
  { id: 'bai', name: '白先生', title: '說書先生', seal: '白', look: 'man,old,lilacgrey,scholar,beard,fan', at: [12.35, 7.98, 0], pose: 'tell', n: 1, up: 1 },
  { id: 'ruan', name: '阮冰絃', title: '琴師', seal: '阮', look: 'woman,teal,bun,robe', at: [14.45, 7.95, 0], pose: 'qin', n: 2, up: 1 },
  { id: 'gu', name: '顧小憐', title: '歌者', seal: '顧', look: 'woman,young,lilac,topknot', at: [13.5, 9.0, .1], pose: 'sing', n: 2, up: 1 },
  { id: 'shun', name: '二順', title: '跑堂', seal: '順', look: 'man,brown,apron,headscarf,short', at: [17.0, 5.6, 0], n: 2, sp: 1.6 },
  { id: 'liusao', name: '柳嫂', title: '廚娘', seal: '柳', look: 'woman,ochre,apron,headscarf', at: [20.5, 3.9, 0], pose: 'knead', n: 2 },
  { id: 'gui', name: '迎客阿貴', title: '門口迎客', seal: '貴', look: 'man,green,cap,short', at: [13.1, 16.9, -PI / 2], pose: '', n: 3 }
];
const WEN = INN.WEN = { id: 'wen', name: '溫如舊', title: '落第書生', seal: '溫', look: 'man,young,scholar,fangjin', at: [22.85, 9.4, PI / 2], pose: 'write', n: 1, solo: 1 }, LU = INN.LU = { id: 'lu', name: '陸紅纓', title: '虎威鏢局鏢頭', seal: '陸', look: 'woman,red,topknot,headband,sabre' };
STAFF.push(WEN);
/* 客人：一組一桌。fit 桌上擺什麼的桌子合用；h 什麼時辰來（起、迄，可跨夜）；w 分量；m 成員 [名字, 稱呼, 長相, 座位, 姿勢, 說的話]；
   prop：bowl 碗、cup 杯、sword 刀、brush 筆；say 一桌人的一段對話 [[第幾個人, 話]…]；tell 請喝酒時願意開口的程度 */
const GROUPS = INN.GROUPS = [
  { id: 'lu', fit: 'set', h: [10, 26], w: 9, m: [['陸紅纓', '虎威鏢局鏢頭', LU.look, 1, 'drink'], ['大眼杜平', '鏢師', 'man,stocky,brown,headband,sabre', 3, 'eat'], ['瘦馬秦九', '鏢師', 'man,thin,black,topknot', 2, 'wipe']], say: [[[0, '這趟過的是黑風口。誰的刀還鈍著，現在就去磨。'], [2, '頭兒，在磨了。'], [1, '等我把這盤簽子吃完，成嗎？']], [[1, '頭兒，咱們幾時接一趟太平鏢？'], [0, '太平鏢？太平鏢叫送信。']]] },
  { id: 'pin', fit: 'set', h: [15, 28], w: 5, m: [['石敢', '採石場的力士', 'man,big,ochre,headband,short', 1, 'toast'], ['胡大腿', '碼頭腳夫頭', 'man,stocky,darkbrown,topknot,short', 3, 'toast']], say: [[[0, '乾！這碗算我的，下一碗也算我的！'], [1, '少廢話，手別抖，灑一滴罰一碗！']], [[1, '我就問你，去年中秋是誰先趴下的？'], [0, '那是地滑！']]] },
  { id: 'wan', fit: 'set', h: [12, 28], w: 5, m: [['鐵腕周', '武館教頭', 'man,big,black,topknot', 1, 'wrest'], ['馬三斤', '打鐵的', 'man,stocky,leatherapron,headband', 3, 'wrest'], ['看熱鬧的老何', '木匠', 'man,old,brown,headscarf', 2, 'clap']], say: [[[2, '押老周！我押三文！'], [1, '老何，你去年還欠我三文。']], [[0, '你……手勁……見長啊。'], [1, '天天……掄錘子……你說呢！']]] },
  { id: 'dao', fit: 'set', h: [16, 28], w: 4, m: [['獨行客霍七', '刀客', 'man,black,douli,sabre', 3, 'wipe']], say: [[[0, '……刀不擦，會忘了自己是刀。']]] },
  { id: 'mi', fit: 'set', h: [17, 29], w: 4, m: [['韓五', '江湖人', 'man,thin,darkbrown,headband', 0, 'whisper'], ['沙老四', '江湖人', 'man,stocky,grey,topknot', 1, 'chin']], side: [1, 1], say: [[[0, '小聲些……你聽說沒有，昨晚城西有人看見一道青光。'], [1, '是仙人？'], [0, '是你家曬的綠布。']], [[1, '那張圖，你到底看懂沒有？'], [0, '看懂了。看懂了它是假的。']]] },
  { id: 'zui', fit: 'set', h: [13, 29], w: 4, m: [['醉漢宋六', '從前的鏢師', 'man,patched,headband,beard', 2, 'doze']], say: [[[0, '……別走……酒還沒……呼……']]] },
  { id: 'zui2', fit: 'set', h: [18, 29], w: 3, m: [['張半罈', '酒中仙', 'man,portly,purple,topknot', 1, 'drunk'], ['李一口', '他的酒友', 'man,thin,ochre,cap', 3, 'chat']], say: [[[0, '你看，月亮……有兩個。'], [1, '那是人家的燈籠。']], [[1, '再喝，嫂子要來了。'], [0, '哪個嫂子？'], [1, '你的！']]] },
  { id: 'qi', fit: 'chess', h: [8, 22], w: 9, m: [['方敬亭', '書院山長', 'man,old,scholar,fangjin,beard', 1, 'chess'], ['蘇小山', '書院學生', 'man,young,palegreen,fangjin', 3, 'think']], say: [[[0, '落子無悔。'], [1, '先生，您方才悔了兩回。'], [0, '……那是教你怎麼悔。']], [[1, '這一片，活了？'], [0, '活倒是活了，就是活得不大好看。']]] },
  { id: 'qi2', fit: 'chess', h: [18, 28], w: 7, m: [['慧明和尚', '雲遊僧', 'man,ochre,bald,robe,beads', 1, 'think'], ['卜半仙', '算命先生', 'man,old,indigo,topknot,beard', 3, 'chess']], say: [[[1, '貧道早算到你要走這一步。'], [0, '阿彌陀佛，那施主為何還輸？']]] },
  { id: 'shi', fit: 'papers', h: [9, 24], w: 9, m: [['柳未央', '詩社社主', 'man,young,white,fangjin,fan', 1, 'argue'], ['杜子衡', '詩社同好', 'man,blue,fangjin', 3, 'argue'], ['沈素秋', '女先生', 'woman,lilacgrey,bun', 0, 'chin']], say: [[[0, '「推」字好！'], [1, '「敲」字好！'], [2, '那門要是開著呢？']], [[1, '你這句是抄的。'], [0, '是用典！'], [2, '典也得還。']]] },
  { id: 'shi2', fit: 'papers', h: [9, 22], w: 6, m: [['韋長吟', '寫話本的', 'man,thin,scholar,cap', 3, 'think'], ['書商錢掌櫃', '書鋪東家', 'man,portly,gold,cap', 1, 'chat']], say: [[[1, '第三回什麼時候交稿？'], [0, '主角還沒想好要不要死。'], [1, '死了怎麼賣第四回！']]] },
  { id: 'shang', fit: 'goods', h: [7, 21], w: 9, m: [['綢商鄭員外', '綢緞商', 'man,portly,crimson,cap', 1, 'chat'], ['胡商安思明', '西域行商', 'man,teal,headscarf,beard', 3, 'chat']], say: [[[0, '這價錢，我連船錢都虧進去了。'], [1, '鄭兄，你上回也這麼說，然後又買了一條船。']], [[1, '一匹綢，換兩囊香料。'], [0, '三囊。'], [1, '兩囊半，外加這壺酒。'], [0, '成交！']]] },
  { id: 'shang2', fit: 'goods', h: [6, 24], w: 6, m: [['茶販老葛', '茶販', 'man,old,green,douli', 1, 'eat'], ['賣炭的趙四', '炭商', 'man,black,headscarf,short', 3, 'eat']], say: [[[0, '今年的雨水，喝茶的高興，曬茶的哭。'], [1, '賣炭的笑。']]] },
  { id: 'dao2', fit: 'set4', h: [7, 21], w: 9, m: [['清風道長', '雲遊道士', 'man,old,white,topknot,whisk,beard', 1, 'beads'], ['淨遠和尚', '掛單僧人', 'man,grey,bald,robe,beads', 3, 'drink']], cup: 1, say: [[[0, '大師以為，這酒樓裡，道在何處？'], [1, '在廚房。'], [0, '……貧道以為在碗裡。']], [[1, '吵嗎？'], [0, '吵。'], [1, '吵得好，都是活人。']]] },
  { id: 'cha', fit: 'set4', h: [8, 20], w: 6, m: [['賀蘭夫人', '香鋪東家', 'woman,purple,bun', 1, 'drink'], ['薛五娘', '繡莊東家', 'woman,palegreen,bun', 3, 'chat']], cup: 1, say: [[[1, '他說忙，忙了三年，忙出一屋子的鳥。'], [0, '至少鳥會叫你起床。']], [[0, '這家的絃，比上元那天彈得還好。'], [1, '她有心事。']]] },
  { id: 'jia', fit: 'set', h: [10, 21], w: 5, m: [['老農田伯', '進城賣菜', 'man,old,brown,douli', 3, 'eat'], ['田伯母', '他老伴', 'woman,old,indigo,headscarf', 1, 'eat']], say: [[[1, '你倒是吃啊，盯著價牌看什麼。'], [0, '我在數，一隻雞抵幾擔菜。'], [1, '今天不數，今天我生辰。']]] },
  { id: 'ke', fit: 'set', h: [6, 24], w: 5, m: [['趕考的莫書生', '外鄉舉子', 'man,young,scholar,fangjin', 3, 'eat'], ['書僮阿硯', '二十歲的書僮', 'man,young,ochre,bun', 1, 'table']], say: [[[1, '公子，咱們的銀子只夠吃到初七。'], [0, '初八放榜。'], [1, '所以初七那天要吃飽。']]] },
  { id: 'yi', fit: 'set', h: [11, 23], w: 4, m: [['女俠葉聽霜', '走江湖的', 'woman,young,white,topknot,sword', 1, 'drink'], ['她師兄唐木', '走江湖的', 'man,blue,topknot,sword', 3, 'eat']], say: [[[0, '師兄，你吃慢些，沒人和你搶。'], [1, '在山上吃了十年蘿蔔。你讓我快些。']]] },
  { id: 'guan', fit: 'set', h: [11, 22], w: 4, m: [['稅吏賈守成', '市舶務小吏', 'man,indigo,cap,portly', 1, 'chat'], ['船主龐大海', '海船船主', 'man,stocky,ochre,headband,beard', 3, 'drink']], say: [[[1, '賈大人，這一箱真的只是鹹魚。'], [0, '鹹魚會發光？'], [1, '……新鮮的鹹魚。']]] },
  { id: 'ting', fit: 'set', h: [9, 26], w: 5, m: [['聽書的老周', '老主顧', 'man,old,grey,headscarf', 2, 'chin'], ['聽書的小魏', '布莊夥計', 'man,young,palegreen,cap', 1, 'clap']], say: [[[1, '好！再來一段！'], [0, '噓，正講到要緊處。你這一喊，他又要收錢了。']]] }
];
// 二樓的客人
const UPG = INN.UPG = [
  { id: 'u-cha', t: 'u1', h: [8, 22], m: [['崔夫人', '城東崔家', 'woman,crimson,bun', 1, 'drink'], ['崔家大姑奶奶', '城東崔家', 'woman,old,purple,bun', 3, 'chat']], cup: 1, say: [[[1, '這門親事，我看行。'], [0, '姑姑，您前年看那盆蘭花也說行。']]] },
  { id: 'u-shi', t: 'u2', h: [10, 27], m: [['秦觀水', '畫院待詔', 'man,lilacgrey,fangjin,beard', 1, 'recite2'], ['陸九淵', '書院教習', 'man,scholar,fangjin', 3, 'think']], say: [[[0, '山是山，水是水，酒是……酒呢？'], [1, '你題在紙上的時候，喝了。']]] },
  { id: 'u-mi', t: 'u3', h: [14, 29], m: [['蒙著斗笠的客人', '不肯留名', 'man,black,douli,sword', 1, 'drink'], ['青衣人', '不肯留名', 'man,teal,topknot', 0, 'whisper'], ['護衛老譚', '護衛', 'man,stocky,darkbrown,topknot,sabre', 3, 'wipe']], side: [1, 1, 1], say: [[[1, '那東西，今晚子時，老地方。'], [0, '老地方是哪裡？'], [1, '……我以為你知道。']]] },
  { id: 'u-jing', t: 'u6', h: [6, 24], m: [['靜慧師太', '水月庵', 'woman,old,grey,headscarf,robe,beads', 1, 'beads'], ['女居士梅氏', '香客', 'woman,palegreen,bun', 3, 'drink']], cup: 1, say: [[[1, '師太，心不靜，怎麼辦？'], [0, '先喝茶。涼了更不靜。']]] }
];
// 自己一個人說的話：staff 與路過
const TALK = INN.LINES = {
  fu: ['來咯——讓一讓，湯燙！', '三號桌加一壺和旨！', '客官裡邊請！', '羊頭簽一份，好了沒——', '慢用慢用！'], shun: ['碗放著，我來收！', '小心腳下。', '酒馬上到！'], yang: ['火再大些！', '這塊肉，等的就是這一刀。', '誰把我的鹽挪走了！', '出菜——'], liusao: ['麵要揉到它肯聽話。', '灶下添柴！'], sun: ['記帳上了，跑不了。', '阿福，慢點，摔了碗扣你工錢。', '今天的帳，倒是好看。'], gui: ['客官裡邊請，樓上有雅座！', '兵器請放架上，丟了找我。'],
  bai: ['且說那人一劍既出，滿江的月亮都碎了——', '諸位猜，門後站的是誰？', '欲知後事如何……先喝口茶。', '這一段，說的是忠義，也說的是笨。', '醒木一響，前塵都到眼前來！'], gu: ['♪ 柳外輕舟，載得幾分春去……', '♪ 一盞燈，照兩岸人家……', '♪ 問歸期，山也不語，水也不語……'], ruan: ['（琴聲如簷下細雨，一滴一滴。）', '（一聲泛音，滿堂都靜了一靜。）'], wen: ['「滿身猶是……」猶是什麼呢。', '這面牆，比考官有耐性。', '寫壞了。不過牆不收回。']
};

// =====================================================================================================
// 3. 在場的人
// =====================================================================================================
const L = INN.folk = [], OCC = {}; let room = '', blk = -1, spawnT = 0, bubT = 3, conv = null, quiet = false, dirtyT = 0, cb = 0; const GONE = new Set();      // GONE：這一段已經走掉的
const hash = (a, b) => { let h = Math.imul((a | 0) ^ 0x51ed, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }, clock = () => ((XX.day && XX.day.n) | 0) * 24 + S.tod, blockNo = INN.block = () => Math.floor(clock() / 3), inH = (h, t) => h[0] <= t && t < h[1] || h[0] <= t + 24 && t + 24 < h[1];
const CAP = INN.CAP = { high: 38, med: 26, low: 14 }, cap = () => CAP[qName] || 18, lvQ = () => qName === 'low' ? 1 : qName === 'med' ? 2 : 3, yAt = (x, z) => IN.heightAt(x, z);
const PROP = { drink: [['ry_bowl', 'R', 0]], toast: [['ry_bowl', 'R', 2]], drunk: [['ry_bowl', 'R', 2]], eat: [['rw_chop', 'R', 0]], wipe: [['ry_blade', 'L', 0], ['ry_cloth', 'R', 0]], write: [['ry_brush', 'R', 0]], tray: [['ry_tray', 'R', 0]], trayS: [['ry_tray', 'R', 0]], cook: [['ry_steelyard', 'R', 0]], chop: [['ry_knife', 'R', 0]] };
const AN = k => k === 'recite2' ? 65 : POSE[k];
function props(a) {      // 換姿勢時換手上的東西
  const k = a.pose, w = PROP[k] || null, key = w ? k + (a.cup || 0) + (a.load || 0) : ''; if (a.pk === key) return; a.pk = key; for (const p of a.prop || []) if (p.o && !p.o.gone) IN.remove(p.o); a.prop = null; if (!w) return;
  a.prop = w.map(([k2, h, v]) => { if (!IN.kinds[k2]) return null; const o = IN.add(k2, a.x, a.z, 0, { free: true, fixed: true, v: k2 === 'ry_bowl' && a.cup ? 1 : k2 === 'ry_tray' ? a.load | 0 : v }, true); if (o) { o.hide = true; o.at = now(); } return { o, h, y: k2 === 'ry_brush' ? -.05 : k2 === 'ry_tray' ? .035 : k2 === 'ry_bowl' ? -.02 : 0, k: k2 === 'ry_tray' ? .05 : k2 === 'ry_steelyard' ? .06 : .075, z: 0, yaw: k2 === 'rw_chop' ? 0 : 0 }; }).filter(Boolean);
}
function add(q, x, z, yaw, o) {
  const a = Object.assign({ q, id: q.id || q.name, name: q.name, x, z, y: yAt(x, z) + (q.up && 0 || 0), yaw, ty: yaw, st: 'idle', pose: '', path: null, i: 0, t: 1 + rnd() * 3, ph: rnd() * 40, side: 1, head: 0, ht: rnd() * 3, hw: 0, fade: 0, fk: 1, mv: 0, sp: q.sp || .95 + rnd() * .3, off: null, talk: 0, wait: 0, stuck: 0 }, o), w = IN.toWorld(x, z), ES = XX.enemySys;
  a.fig = ES.figure({ name: q.name, who: q.who || 'inn·' + q.name, look: q.look, x: w[0], y: IN.O[1] + a.y, z: w[1], yaw, sc: q.sc || 1, pose: '' }); a.fig.interior = 1; a.fig.fade = 0; ES.figures.push(a.fig);
  a.off = IN.interact({ id: 'in_talk', x, z, y: a.y, r: q.up ? 2.5 : 1.9, prio: STAFF.includes(q) ? .28 : .1, label: () => '與' + a.name + '說話', off: () => a.gone || quiet || a.fade < .6 || a.st === 'go' || !INN.talkTo || !!(INN.dine && INN.dine.on), fn: () => { a.talk = 1e-3; INN.talkTo(a); } }); L.push(a); return a;
}
function kill(a) { a.gone = true; if (a.off) a.off(); a.off = null; for (const p of a.prop || []) if (p.o && !p.o.gone) IN.remove(p.o); a.prop = null; const F = XX.enemySys.figures, f = a.fig; if (f) { f.dead = f.hide = true; f.rx = null; const i = F.indexOf(f); if (i >= 0) F.splice(i, 1); } const j = L.indexOf(a); if (j >= 0) L.splice(j, 1); }
INN.clear = () => { for (const a of L.slice()) kill(a); for (const k in OCC) delete OCC[k]; conv = null; BYF.clear(); };
INN.addFolk = (q, x, z, o) => { const a = add(q, x, z, o.yaw || 0, Object.assign({ guest: 1, fade: 1 }, o)); if (a.tb) sit(a, true); return a; };
INN.capNow = () => cap();
INN.who = n => L.find(a => a.name === n || a.id === n) || null;
INN.can = t => !!t && !OCC[t.id];
INN.tables = OCC;
// ---- 桌面：有人來就擺上，走了收乾淨 --------------------------------------------------------------------------------------------------------------
function dress(t, on, v0) { const o = IN.objs.find(q => q.opt.topset && q.opt.tb === t.id); if (o && o.dressed === on) return; const x = t.x, z = t.z; if (o) IN.remove(o); const k = on && t.set ? 'ry_' + t.set.replace(/\d/, '') : 'ry_set', v = on && t.set ? +(t.set.match(/\d/) || [0])[0] : 5, n = IN.add(v0 != null ? 'ry_set' : k, x, z, 0, { v: v0 != null ? v0 : v, tb: t.id, topset: 1, fixed: true }); if (n) n.dressed = on; }
INN.dress = dress;
// ---- 一桌人 ----------------------------------------------------------------------------------------------------------------------------------------
const doorAt = () => room === 'inn-hall' ? { x: 11.5, z: 18.4, in: [11.5, 17.0], yaw: PI } : { x: 3.6, z: 9.0, in: [4.0, 7.6], yaw: PI };
const fit = (g, t) => g.fit === 'set' ? /^set[0-3]$/.test(t.set) : g.fit === t.set, ROOMT = r => INN.TABLES.filter(t => t.room === r);
const want = INN.want = id => !!(INN.wanted && INN.wanted(id));      // 有事要找的人一定在
function plan() {      // 這一段誰坐哪一桌：由日子與時辰定，進出店都一樣
  const b = blockNo(), h = S.tod, used = new Set(), R = []; if (room === 'inn-up') { for (const g of UPG) if (inH(g.h, h) && hash(b, g.id.length * 31 + g.t.charCodeAt(1)) < .82) R.push([g, INN.table(g.t)]); return R; }
  const T = ROOMT('inn-hall').filter(t => t.set).map((t, i) => [t, hash(b, 7 + i * 13)]).sort((a, c) => a[1] - c[1]).map(e => e[0]); T.sort((a, c) => (/chess|papers|goods|set4/.test(c.set) ? 1 : 0) - (/chess|papers|goods|set4/.test(a.set) ? 1 : 0) + (hash(b, a.x * 3 + a.z) - hash(b, c.x * 3 + c.z)) * 2.4);
  const DK = GROUPS.filter(g => /^(pin|zui2|wan|lu|yi|guan)$/.test(g.id) && inH(g.h, h)); let first = DK.length ? T.find(t => /^set[0-3]$/.test(t.set)) : null;      // 人再少，也留一桌肯和你喝酒的
  for (const t of first ? [first].concat(T.filter(q => q !== first)) : T) { let best = null, bv = -1; GROUPS.forEach((g, i) => { if (t === first && !DK.includes(g) && !want(g.id) || used.has(g) || !fit(g, t) || !inH(g.h, h) && !want(g.id)) return; const v = (want(g.id) ? 900 : 0) + g.w * (.25 + hash(b, 101 + i * 17 + (t.x * 2 | 0))); if (v > bv) { bv = v; best = g; } }); if (best) { used.add(best); R.push([best, t]); } }
  return R;
}
INN.plan = plan;
const outSeat = (t, i) => { const s = INN.seat(t, i), dx = s[0] - t.x, dz = s[1] - t.z; return [t.x + dx * 1.67, t.z + dz * 1.67]; };
function sit(a, snap) { const s = INN.seat(a.tb, a.seat); a.x = s[0]; a.z = s[1]; a.ty = s[2]; if (snap) a.yaw = s[2]; a.y = yAt(s[0], s[1]); a.st = 'sit'; a.path = null; a.cb = null; a.pose = a.pose0; a.t = 60; }
function party(g, t, walk) {
  if (OCC[t.id]) return null; const d = doorAt(), G = { g, t, m: [], left: 150 + rnd() * 160, say: 0, came: walk ? 1 : 0 }; OCC[t.id] = G; const ph = rnd() * 40; g.m.forEach((m, i) => {
    const q = { id: g.id + i, name: m[0], title: m[1], look: m[2], seal: [...m[0]][0] === '「' ? '客' : [...m[0]][0], g }, s = INN.seat(t, m[3]), a = add(q, walk ? d.x + (i - 1) * .5 : s[0], walk ? d.z + .3 * (i % 2) : s[1], walk ? d.yaw : s[2], { tb: t, seat: m[3], pose0: m[4], ph: /toast|wrest|argue/.test(m[4]) ? ph : ph + i * 7.3, side: g.side ? g.side[i] : i & 1 ? -1 : 1, G, cup: g.cup, guest: 1 }); G.m.push(a);
    if (walk) { a.t = i * .9; a.st = 'wait'; a.then = () => goSeat(a); } else { sit(a, true); a.fade = 1; } });
  if (!walk) dress(t, true); return G;
}
function goSeat(a) { const o = outSeat(a.tb, a.seat); if (!route(a, o[0], o[1], [INN.seat(a.tb, a.seat)], () => { sit(a); if (!a.G.set) { a.G.set = 1; order(a.tb); } })) { sit(a, true); order(a.tb); } }
function route(a, x, z, tail, cb) { let sx = a.x, sz = a.z; const pre = []; if (a.st === 'sit' && a.tb) { const o = outSeat(a.tb, a.seat); pre.push([a.x, a.z], o); sx = o[0]; sz = o[1]; } const p = IN.path(sx, sz, x, z); if (!p) return false; a.path = pre.length ? pre.concat(p.slice(1)) : p.slice(); for (const q of tail || []) a.path.push(q); a.i = 1; a.cb = cb || null; a.wait = a.stuck = 0; a.st = 'walk'; return true; }
function leave(G) { const d = doorAt(); G.going = true; G.m.forEach((a, i) => { a.then = () => { if (!route(a, d.in[0], d.in[1], [[d.x, d.z]], () => { a.fk = 0; a.st = 'go'; })) { a.fk = 0; a.st = 'go'; } }; a.wt = i * .8; a.t = i * .8; a.stand = 1; }); }
INN.leave = leave;
const JOBS = []; const order = t => { JOBS.push({ t, k: 'bring' }); };
// ---- 跑堂：廚下取菜 → 桌邊放下 → 回去；客人走了去收碗 --------------------------------------------------------------------------------------------------
INN.serve = (t, cb) => { JOBS.unshift({ t, k: 'hero', cb }); };
const side = t => { let b = null, bd = 1e9; for (const [x, z] of [[1.25, 1.25], [-1.25, 1.25], [1.25, -1.25], [-1.25, -1.25], [1.25, .75], [-1.25, .75], [.75, 1.25], [.75, -1.25]]) { const X = t.x + x, Z = t.z + z, d = hyp(X - 17, Z - 6); if (d < bd && IN.reachable(X, Z)) { bd = d; b = [X, Z]; } } return b; };
function waiter(a) {      // 一趟一趟，永遠有事做
  if (a.st !== 'idle' && a.st !== 'job') return; const up = room === 'inn-up', PK = up ? [4.2, 7.2] : [17.25, 5.6], j = a.job; if (!j) { a.job = JOBS.shift() || null; if (!a.job) { const O = Object.values(OCC).filter(G => G.m.length && !G.going); const G = O[rnd() * O.length | 0]; a.job = G ? { t: G.t, k: rnd() < .3 ? 'wipe' : 'bring' } : { k: 'idle' }; } a.ph2 = 0; if (a.job.k === 'idle') { a.t = 4; a.job = null; return; } }
  const J = a.job, s = side(J.t); if (!s) { a.job = null; a.t = 2; return; }
  if (a.ph2 === 0) { a.ph2 = 1; if (J.k === 'clear' || J.k === 'wipe') { a.load = 2; a.carry = J.k === 'clear' ? 0 : 0; a.ph2 = 2; waiter(a); return; } a.carry = 0; if (!route(a, PK[0], PK[1], null, () => { a.st = 'job'; a.ty = up ? PI : PI / 2; a.t = 1.1; a.pose = 'take'; })) { a.job = null; a.st = 'idle'; a.t = 3; } }
  else if (a.ph2 === 1) { a.ph2 = 2; a.load = J.k === 'hero' ? 1 : rnd() < .5 ? 0 : 1; a.carry = 1; if (rnd() < .5 || J.k === 'hero') say(a, TALK[a.id === 'shun' ? 'shun' : 'fu'][J.k === 'hero' ? 0 : rnd() * 3 | 0]); waiter(a); }
  else if (a.ph2 === 2) { a.ph2 = 3; if (!route(a, s[0], s[1], null, () => { a.st = 'job'; a.ty = Math.atan2(J.t.x - a.x, J.t.z - a.z); a.t = J.k === 'wipe' || J.k === 'clear' ? 2.6 : 1.3; a.pose = J.k === 'wipe' || J.k === 'clear' ? 'wash' : 'take'; })) { a.carry = 0; a.job = null; a.st = 'idle'; a.t = 2; if (J.cb) J.cb(); } }
  else { if (J.k === 'clear') { if (!OCC[J.t.id]) dress(J.t, false); a.load = 2; a.carry = 1; } else a.carry = 0; if (J.k === 'bring' && OCC[J.t.id]) dress(J.t, true); if (J.cb) J.cb(); const c = J.k === 'clear'; a.job = null; a.ph2 = 0; if (c) { if (!route(a, PK[0], PK[1], null, () => { a.st = 'idle'; a.carry = 0; a.t = 1; })) { a.st = 'idle'; a.carry = 0; a.t = 1; } } else { a.st = 'idle'; a.t = .8 + rnd() * 2.2; a.pose = ''; } }
}
// ---- 孫三娘在櫃後走動；羊一刀顧灶也切菜 ----------------------------------------------------------------------------------------------------------------
const BEAT = { sun: [[5.25, 3.0, 0, 'abacus', 14], [3.4, 2.9, 0, 'pour', 7], [7.2, 2.9, 0, 'count', 9], [5.5, 2.2, PI, 'take', 6]], yang: [[21.25, 2.45, PI, 'cook', 16], [20.15, 2.45, PI, 'cook', 10], [22.35, 2.45, PI, 'take', 5]], gui: [[13.1, 16.9, -PI / 2, '', 9], [13.1, 16.9, -PI / 2, 'bow', 2.4], [13.0, 16.6, -2.6, 'wave', 2.5]] };
function beat(a) { const B = BEAT[a.id]; if (a.st !== 'idle' && a.st !== 'job') return; const s = B[a.bi = ((a.bi | 0) + (a.first ? 1 + (rnd() * (B.length - 1) | 0) : 0)) % B.length]; a.first = 1; const done = () => { a.st = 'job'; a.ty = s[2]; a.pose = s[3]; a.t = s[4] * (.7 + rnd() * .6); }; if (hyp(s[0] - a.x, s[1] - a.z) < .3) { done(); return; } a.pose = ''; if (!route(a, s[0], s[1], null, done)) { a.x = s[0]; a.z = s[1]; done(); } }

// =====================================================================================================
// 4. 每幀
// =====================================================================================================
function move(a, dt) {
  const t = a.path[a.i]; if (!t) { const f = a.cb; a.path = null; a.mv = 0; a.st = 'idle'; if (f) f(); return; }
  const dx = t[0] - a.x, dz = t[1] - a.z, l = hyp(dx, dz), w = IN.toRoom(P.x, P.z), px = w[0] - a.x, pz = w[1] - a.z;
  if (hyp(px, pz) < .75 && px * dx + pz * dz > 0 && a.wait < 1.8) { a.wait += dt; a.mv = 0; return; } if (hyp(px, pz) > 1.2) a.wait = 0;
  for (const q of L) if (q !== a && q.path && hyp(q.x - a.x, q.z - a.z) < .65 && (q.x - a.x) * dx + (q.z - a.z) * dz > 0 && L.indexOf(q) < L.indexOf(a) && a.stuck < 1.4) { a.stuck += dt; a.mv = 0; return; }
  const v = a.sp * dt; if (l <= v) { a.x = t[0]; a.z = t[1]; a.i++; } else { a.x += dx / l * v; a.z += dz / l * v; a.yaw += wrap(Math.atan2(dx, dz) - a.yaw) * min(1, dt * 8); } a.mv = .35;
}
const RXS = { walk: 1 };
function live(a, dt) {
  const f = a.fig, T = a.talk > 0; if (T) { if (XX.ui.talkOpen && XX.ui.talkOpen()) a.talk = 1e-3; else if ((a.talk += dt) > .8) a.talk = 0; }
  if (a.path && !T) move(a, dt); else { a.mv = 0; if (!T && (a.t -= dt) <= 0) { if (a.then) { const g = a.then; a.then = null; g(); } else if (a.id === 'fu' || a.id === 'shun') waiter(a); else if (BEAT[a.id]) beat(a); else a.t = 5; } a.yaw += wrap((T && a.st !== 'sit' && !a.q.up && a.pose !== 'cook' ? Math.atan2(IN.toRoom(P.x, P.z)[0] - a.x, IN.toRoom(P.x, P.z)[1] - a.z) : a.ty) - a.yaw) * min(1, dt * 7); }
  { const w = IN.toRoom(P.x, P.z), d = hyp(w[0] - a.x, w[1] - a.z); if ((a.ht -= dt) <= 0) { a.ht = 2 + rnd() * 4; a.look = d < 3.2 && rnd() < .4 ? 1 : 0; } let h = T || a.look && d < 4 ? wrap(Math.atan2(w[0] - a.x, w[1] - a.z) - a.yaw) : 0; if (abs(h) > 1.35 || a.path || /doze|write|wrest|whisper|cook|wipe/.test(a.pose) && !T) h = 0; a.head += (clamp(h, -.95, .95) - a.head) * (1 - exp(-dt * 4)); }
  a.fade = clamp(a.fade + (a.fk ? dt * 1.7 : -dt * 1.5), 0, 1); if (!a.fk && a.fade <= 0) { kill(a); return; }
  const gy = a.q.up ? .45 : a.st === 'sit' ? a.y : yAt(a.x, a.z); a.y += (gy - a.y) * min(1, dt * 10);
  let pose = a.pose; if (a.carry) pose = a.mv ? 'tray' : 'trayS'; else if (a.mv) pose = ''; if (T && a.st === 'sit' && !/doze/.test(pose)) pose = /drink|toast|eat|wrest|wipe|chess|argue/.test(pose) ? 'table' : pose; if (a.say > 0) { a.say -= dt; if (a.st === 'sit' && /table|eat|drink|chin|think|beads/.test(pose)) pose = 'chat'; }
  if (a.id === 'bai' || a.id === 'ruan' || a.id === 'gu') { const b = INN.show(); if (a.id === 'bai') pose = b === 'tell' ? 'tell' : 'sway'; else if (a.id === 'ruan') pose = b === 'qin' ? 'qin' : 'table2'; else pose = b === 'qin' ? 'sing' : 'sway'; }
  if (pose !== a.shown) { a.shown = pose; const k = a.pose; a.pose = pose; props(a); a.pose = k; }
  const w = IN.toWorld(a.x, a.z), an = AN(pose === 'table2' ? 'table' : pose); f.x = w[0]; f.z = w[1]; f.y = IN.O[1] + a.y; f.yaw = a.yaw; f.mv = a.mv; f.head = a.head; f.fade = a.fade; f.hide = quiet; f.sip = 0;
  if (an) { const r = a.rx || (a.rx = { x: 0, y: 0, z: 0, yaw: 0, head: 0, an: 0, pose: '' }); r.x = f.x; r.y = f.y; r.z = f.z; r.yaw = a.yaw; r.head = a.head; r.an = an; f.rx = r; } else { f.rx = null; f.pose = T && a.st !== 'sit' ? 'talk' : a.mv ? '' : pose === 'count' ? 'abacus' : pose || ''; }
  const R = XX.figBridge && XX.figBridge.recs.get(f); if (R && a.rid !== R.id) { a.rid = R.id; BYF.set(R.id, a); } for (const p of a.prop || []) if (p.o && now() - p.o.at > .6) p.o.hide = true;
  if (a.off && a.off.it) { a.off.it.x = w[0]; a.off.it.z = w[1]; a.off.it.y = IN.O[1] + yAt(a.x, a.z); }
}
/** 臺上現在是什麼：tell 說書、qin 琴與歌；兩刻鐘一換，夜裡多唱 */
INN.show = () => { if (INN.storyOn) return 'tell'; const m = fr(clock() * (qName === 'low' ? 0 : 1)); return qName === 'low' ? 'tell' : S.tod >= 18 || S.tod < 4 ? m < .35 ? 'tell' : 'qin' : m < .65 ? 'tell' : 'qin'; };
// ---- 說話：頭頂的小紙條；一桌的對話一句接一句 ------------------------------------------------------------------------------------------------------------
function say(a, t) { const B = XX.greetBubble; if (!B || !a || a.gone || quiet) return null; a.say = 2.5 + t.length * .1; return B.say({ name: a.name, text: t, by: a, h: () => a.st === 'sit' ? 1.32 : 1.85, at: q => { const w = IN.toWorld(a.x, a.z); q.x = w[0]; q.y = IN.O[1] + a.y; q.z = w[1]; } }); }
INN.say = say;
function chatter(dt) {
  if (conv) { if (conv.b && !conv.b.done && conv.b.t < conv.b.life * .82) return; if ((conv.t -= dt) > 0) return; const s = conv.L[conv.i++]; if (!s || conv.G.going || !OCC[conv.G.t.id]) { conv = null; bubT = 6 + rnd() * 7; return; } conv.b = say(conv.G.m[s[0]], s[1]); conv.t = .35; return; }
  if ((bubT -= dt) > 0 || XX.greetBubble && XX.greetBubble.live > 0) return; bubT = 5 + rnd() * 6; const w = IN.toRoom(P.x, P.z), near = L.filter(a => a.fade > .9 && hyp(a.x - w[0], a.z - w[1]) < 7.5).sort((a, b) => (hyp(a.x - w[0], a.z - w[1]) - hyp(b.x - w[0], b.z - w[1])) + (rnd() - .5) * 6); const a = near.find(q => q.G && q.G.g.say && !q.G.going && q.st === 'sit' && q !== chatter.last || TALK[q.id] && q !== chatter.last); if (!a) return; chatter.last = a;
  if (a.G) { const S_ = a.G.g.say; conv = { G: a.G, L: S_[(a.G.say++) % S_.length], i: 0, t: 0, b: null }; } else { if ((a.id === 'bai') !== (INN.show() === 'tell') && /bai|gu|ruan/.test(a.id)) return; const s = TALK[a.id]; say(a, s[rnd() * s.length | 0]); }
}
// ---- 進店、換批、招呼 ------------------------------------------------------------------------------------------------------------------------------------
function fill() {      // 剛進店：人都已經在了
  INN.clear(); JOBS.length = 0; GONE.clear(); blk = blockNo(); const c = cap(), q = lvQ(); if (room === 'inn-hall') for (const s of STAFF) { if (s.solo ? !inH([9, 23], S.tod) && !want(s.id) : (4 - s.n) > q + (s.n === 1 ? 9 : 0) && s.n > q) continue; if (s.n > q) continue; const a = add(s, s.at[0], s.at[1], s.at[2], { pose: s.pose || '' }); a.fade = 1; if (s.up) { a.y = .45; a.st = 'stage'; } else if (s.solo) a.st = 'stand'; } else { const s = STAFF.find(e => e.id === 'shun'), a = add(s, 4.4, 7.0, PI, {}); a.fade = 1; }
  for (const [g, t] of plan()) { if (L.length + g.m.length > c - (q > 1 ? 1 : 0)) continue; if (INN.seatHold && INN.seatHold(t)) continue; party(g, t, false); } for (const t of ROOMT(room)) if (t.set && !OCC[t.id]) dress(t, false); spawnT = 14 + rnd() * 12; if (INN.guests) INN.guests(true);
}
INN.fill = fill;
function flow(dt) {      // 一桌走，一桌來
  for (const k in OCC) { const G = OCC[k]; if (G.hero || G.note) continue; if (!G.m.some(a => !a.gone)) { delete OCC[k]; GONE.add(G.g.id); JOBS.push({ t: G.t, k: 'clear' }); if (lvQ() === 1) dress(G.t, false); continue; } if (G.going) continue; if (want(G.g.id)) continue; if ((G.left -= dt) < 0 && !G.m.some(a => a.talk || a.path) && !(conv && conv.G === G)) { G.left = 60; const n = Object.values(OCC).filter(q => q.m.length && !q.going).length; if (n > (lvQ() === 1 ? 1 : 2)) leave(G); } }
  if ((spawnT -= dt) > 0) return; const c = cap(); spawnT = (16 + rnd() * 18) * (c > 30 ? .5 : c > 20 ? .7 : 1); if (blk !== blockNo()) { blk = blockNo(); GONE.clear(); let n = 0; const W = plan().map(e => e[0]); for (const k in OCC) if (!OCC[k].hero && !OCC[k].note && !W.includes(OCC[k].g) && n++ < 3) OCC[k].left = min(OCC[k].left, n * 9); }
  const C = plan().filter(([g, t]) => !OCC[t.id] && !GONE.has(g.id) && !Object.values(OCC).some(G => G.g === g) && !(INN.seatHold && INN.seatHold(t)) && L.length + g.m.length <= c); let e = C[rnd() * C.length | 0]; if (!e && room === 'inn-hall') { const F = GROUPS.filter(g => inH(g.h, S.tod) && !Object.values(OCC).some(G => G.g === g) && L.length + g.m.length <= c), T = ROOMT(room).filter(q => q.set && !OCC[q.id] && !JOBS.some(j => j.t === q) && !(INN.seatHold && INN.seatHold(q))); for (let i = F.length; i > 0 && !e; i--) { const g = F.splice(rnd() * F.length | 0, 1)[0], t = T.find(q => fit(g, q)); if (t) e = [g, t]; } } if (e) { const G = party(e[0], e[1], true), r = INN.who('gui') || INN.who('fu'); if (G && r) say(r, ['客官裡邊請！', '樓上有雅座，樓下有熱鬧！', '幾位？這邊坐！'][rnd() * 3 | 0]); }
}
INN.onRoom = () => { room = ''; };
const calm = () => XX.state !== 'title' && !IN.busy && !XX.player.dead;
const HOOK = {
  close() { INN.clear(); JOBS.length = 0; room = ''; if (XX.greetBubble && XX.greetBubble.clear) XX.greetBubble.clear(); },
  tick(dt) {
    if (!INN.inside()) return; if (room !== IN.room.id) { for (const a of L.slice()) kill(a); room = IN.room.id; fill(); }
    const q = !calm(); if (q !== quiet) quiet = q; dt = min(dt, .1); for (const a of L.slice()) live(a, dt); if (quiet) return; if (!INN.freeze) flow(dt); if (!(XX.ui.talkOpen && XX.ui.talkOpen()) && XX.state === 'play') chatter(dt); if (INN.tick) INN.tick(dt);
  }
};
IN._on.push(HOOK); INN.step = dt => HOOK.tick(dt);      // step：測試用，讓店裡的時間走一格
XX.on('interiorLeave', () => { INN.clear(); });
XX.on('todJump', () => { if (INN.inside() && room) fill(); });
void PROP; void RXS; void cb; void dirtyT;
})();
