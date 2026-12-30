// 99-qz-fort-5-folk.js — 鎮河水寨的人：九位高手與各家的弟子、兵卒（長相、站位、日常、說的話）。說明見 docs/modules/fort.md 第 2 節
//   人都是 ES.figures（48-figbridge 畫），玩家走近才擺出來。站位讀 XX.qzFortL（98-qz-fort-ground.js），沒有那份版面時用這裡的備用表。
//   平常：巡牆、站崗、操弩、對練、搬箭、修船、煉符……。妖潮時由 99-qz-fort-6-raid.js 接手（F.war）。
//   API XX.fortFolk { M 高手名冊, list 在場的人, get(key), L() 版面, say(f, 字), jump(f, x, z, y, 秒), on, count(), war, _ }
const XX = window.XX; if (!XX || !XX.game || !XX.enemySys || !XX.world) return;
const { sin, cos, abs, min, max, hypot, atan2, PI, round } = Math, TAU = PI * 2, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, pick = L => L[(rnd() * L.length) | 0];
const P = S.player, PL = XX.player, ES = XX.enemySys, TL = XX.townLife || null, C = XX.combat, FK = XX.figKit;
const tryq = f => { try { return f(); } catch (e) { return undefined; } };
const wrapA = d => { d %= TAU; return d > PI ? d - TAU : d < -PI ? d + TAU : d; };

// =====================================================================================================
// 1. 長相。N(名字, 體格, 身高, '眼 嘴', '髮型 飾', 衣式, '外 裡 襯 邊 帶 飾 暗 木', …) 寫法見 docs/modules/figures.md 6.5
// =====================================================================================================
const N = FK && FK.addSecond;
// 弩：握在右手，弓臂橫在前頭
const XBOW = 'x w 0 6 0 1.7 24 2.2;x d 0 20 -2.6 1.1 7 1;l d 1.3 -30 18 .6 -19 27 .4 0 31 .2 19 27 .4 30 18 .6;l u .32 -30 18 .6 0 -2 1.4 30 18 .6;l e .7 0 -2 2.4 0 40 2.4;o e 0 41.5 2.4 1 2.6 1';
const HELM = 'c e 0 -7.6 -1 7.6 10.2 7.4;o e 0 -1.2 -1 7.8 4.8 8;d g 0 -7.4 -1 10.7 .7 y;l g .9 0 2 -1 0 7 -1;o s 0 10 -1.8 2.3 5 2.3;x e 0 -11.4 -9.6 8 4 .8;x e 8.8 -11.2 -3 .8 3.6 3;x e -8.8 -11.2 -3 .8 3.6 3';
const CREST = { crest: 'd g 0 2 1.6 7.2 .5 z;x s 0 2 2.2 3.8 3.8 .3;l g .5 -3 4.6 2.6 3 4.6 2.6;l g .5 -3 2 2.6 3 2 2.6;l g .5 0 5.4 2.6 0 -1.6 2.6' };
const QUIVER = 'c w -8 4 -9 4.6 3.8 24;' + [-10, -8.4, -7, -5.8].map((x, i) => `l u .4 ${x} 24 -9 ${x - 1} ${34 + i} -9;o a ${x - 1} ${33 + i} -9 .7 2.6 .7`).join(';');
const TALI = [-3.4, 0, 3.4].map((x, i) => `x a ${x} -9 3 1.4 6 .2;l s .3 ${x} -5.4 3.4 ${x} -12 3.4;l s .3 ${x - .8} -8 3.4 ${x + .8} -8 3.4`).join(';');
const FLAGS = (cs, s) => [[-13, -.34], [-5, -.12], [5, .12], [13, .34]].map(([x, t], i) => `l w .7 ${x * .5} -6 -8 ${x + t * 26} 46 -11;x ${cs[i % cs.length]} ${x + t * 22 + (x < 0 ? -6.4 : 6.4)} 38 -11 6 5.4 .25;x ${s} ${x + t * 22 + (x < 0 ? -6.4 : 6.4)} 32 -11 6 .7 .35`).join(';');
const SWORDS = [-16, -9.6, -3.2, 3.2, 9.6, 16].map((x, i) => `l v 1 ${x * .32} -14 -8 ${x} 30 -11;l d 1.4 ${x} 31 -11 ${x * 1.18} 42 -11.6;l g 1 ${x * 1.02 - 3} 30.6 -11 ${x * 1.02 + 3} 30.6 -11;o ${i % 2 ? 'a' : 't'} ${x * 1.22} 43.4 -11.6 1.3 1.3 1.3`).join(';');
const LOOK = {};
if (N) {
  N('裴照川', 'm', 1.86, 'M3 M2', 'topknot crownGold', 'C', '8E2024 3A2E30 E8DCC4 C89A40 3A2022 D8A84A 2A1E20 4A2C22', { iris: '3A2A20', skin: 'CE9C78', hc: '2E2826', girth: 1.06, bone: { jaw: 1.1, chin: 1.0, nose: 1.14, fat: -.25, age: .45 }, hair: { beard: 'short', beardL: 1.25 }, w: 'spear', x: ['cape'], more: { steel: 'A9A6A2', silver: 'C8C2B4', gold: 'D0A048' }, robe: { bracer: 'metal' }, add: [['cuirass', 'e', CREST], ['pauld', 0, 'e', 3], ['girdle', 'd', .06, .02], ['at', 'wp', 'l g 1.2 0 88 0 0 96 0;o s 0 86 0 4.4 5 4.4;l s .9 0 88 0 7 76 2 10 60 4;l s .9 0 88 0 -6 78 3 -7 62 6;l e 2.1 0 -94 0 0 -84 0']] });
  N('杜橫舟', 'big', 1.88, 'M2 M6', 'topknot headband', 'K', '7A2A24 2E2A2C D8CCB0 5A3A2C 2E2426 C08A3C 241E20 4A3426', { iris: '3A2C20', skin: 'B8835E', hc: '241C1A', girth: 1.04, bone: { jaw: 1.2, chin: 1.04, nose: 1.1, fat: .35 }, hair: { beard: 'short', beardL: .8 }, w: 'bare', hold: 1, robe: { sleeve: 'rolled', bracer: 0 }, more: { steel: '8A8C92' }, add: [['pauld', -1, 'e', 3], ['cuirass', 'd', { crest: 'x e 0 2 1.8 8 1 .5;x e 0 -3 1.8 7.4 1 .5;x e 0 7 1.8 7.4 1 .5' }], ['cuff', 1, 'e', { r: .026, a: .3 }], ['cuff', -1, 'e', { r: .026, a: .3 }], ['at', 'wp', 'l d 1.7 0 -13 0 0 1 0;d g 0 2 0 4 .9 y;l e 2.3 0 3 0 0 76 0;' + [12, 22, 32, 42, 52, 62].map(y => `d e 0 ${y} 0 3.1 1 y`).join(';') + ';o g 0 -14 0 2.4 2.4 2.4'], ['at', 'handL', 'l d 1.7 0 -7 -13 0 -7 1;d g 0 -7 2 4 .9 z;l e 2.3 0 -7 3 0 -7 74;' + [12, 22, 32, 42, 52, 62].map(z => `d e 0 -7 ${z} 3.1 1 z`).join(';')]] });
  N('溫若拙', 'm', 1.79, 'M5 M3', 'halfUp jadePin', 'L', 'F0F2EE A9D0CC FFFFFF 6FA8A6 5E9896 8FC4B4 3E5A5C 7A6248', { iris: '4A5250', skin: 'E9C8AC', hc: '2A2826', girth: .92, bone: { jaw: .9, chin: .98, nose: 1.02, fat: -.2, age: .25 }, hair: { beard: 'goat', beardL: .55 }, w: 'jian', scab: 'i', pat: 'cloud', x: ['medbox'], robe: { silk: ['outer', 'inner'] }, add: [['at', 'hipR', 'c w 0 -8 3 4.4 3.4 7;l a .5 -3 -1 4 0 -3 6.6 3 -1 4;o a 0 .4 3 3 1.6 3'], ['at', 'chest', 'l t .5 -9 13 .5 -3 4 2 0 1 2.4;d a 0 0 2.6 2.4 .5 z']] });
  N('柳驚瀾', 'f', 1.72, 'F3 F1', 'ponyHigh crownSilver', 'C', '2F6E8E BFDDE6 F4FAFA 1E4460 1E4460 6CC0D4 1C2E3E 4A4A50', { iris: '3A6A82', skin: 'F2D4C2', hc: '14161E', girth: .95, bone: { jaw: .88, chin: .98, nose: .94, fat: -.4 }, hair: { end: .98, bang: 1 }, w: 'jian', scab: 'd', robe: { bracer: 'metal' }, more: { silver: 'D6E2EA', steel: 'B8C8D4' }, add: [['at', 'back', SWORDS + ';x d 0 6 -8 11 1.4 1.4;x d 0 -4 -8 7 1.4 1.4'], ['pauld', -1, 'v', 2]] });
  N('魯大櫓', 'big', 1.96, 'M6 M2', 'bald headband', 'W', 'B4802E 4E3626 E0C48E 6A4420 5A3A24 C8502A 2E2218 6A4628', { iris: '3A2A1A', skin: 'A8714A', hc: '241A16', bulk: 1.08, girth: 1.08, bone: { jaw: 1.24, chin: .96, nose: 1.22, fat: .9 }, hair: { beard: 'mid', beardL: 1.3 }, w: 'bare', more: { steel: '4E565E', under: '8A5A34' }, robe: { sleeve: 'rolled', bracer: 0 }, add: [['at', 'wp', 'l e 2.6 0 -34 0 0 74 0;l e 2 -17 60 0 17 60 0;l e 3 -30 -14 0 -24 -31 0 0 -40 0 24 -31 0 30 -14 0;x e -31 -9 0 5.4 5.6 1.6;x e 31 -9 0 5.4 5.6 1.6;d e 0 82 0 7.4 1.4 z;l d 1.4 0 82 0 8 70 5 10 52 7 4 38 9'], ['at', 'shL', 'l w 1.5 3 5 -2 -3 -1 11 -14 -26 15 -20 -27 13 -14 -1 9 4 5 -2;l w 1.5 3 6 -4 -4 -2 -13 -16 -26 -16 -20 -26 -15 -14 -2 -12 4 5 -3'], ['cuff', 1, 'd', { a: .5, b: .98, r: .024 }], ['cuff', -1, 'd', { a: .5, b: .98, r: .024 }]] });
  N('顧衡岳', 'e', 1.82, 'E M3', 'topknot crownSilver', 'L', 'E8ECF2 2A3A66 FFFFFF 2A3A66 2A3A66 9FB4DC 1E2840 3A3E50', { iris: '5A6A8A', skin: 'E2BEA2', hc: 'E8E8E6', whiteBrows: 1, girth: .98, bone: { jaw: 1.0, chin: 1.02, nose: 1.16, fat: -.7 }, hair: { beard: 'long', beardL: 1.25 }, w: 'jian', sheath: 'back', scab: 'i', pat: 'cloud', x: ['cape'], robe: { cuff: .2, lobe: .34, silk: ['outer', 'inner'] }, more: { silver: 'D8E0EC' }, add: [['brow', 'h', 2.6], ['at', 'chest', 'd v 0 3 2.4 5.6 .6 z;l i .6 0 -1.4 3.2 0 8 3.2;l i .6 -2.6 1 3.2 2.6 1 3.2'], ['at', 'belt', 'x i 0 -10 2.4 3 9 .3;x v 0 -19 2.6 3.2 .8 .5']] });
  N('古青禾', 'f', 1.68, 'F5 F2', 'braid headband flower', 'K', '6A5030 7E9A4A E8DEC0 3E3420 4A6A34 C8A04A 2E2618 8A6A40', { iris: '6A7A2E', skin: 'DDAE88', hc: '3A2618', girth: .98, bone: { fat: .15, jaw: .92, nose: .88, eye: 1.08 }, hair: { end: 1.0, bang: 1 }, w: 'bare', robe: { sleeve: 'narrow' }, more: { silver: 'EFE6D0' }, add: [['cape', 'o', { len: .13, fur: 'oi' }], ['at', 'chest', 'l d .3 -11 12 1 0 -4 4 11 12 1;' + [[-8, 7], [-5, 2.4], [-1.8, -1.6], [1.8, -1.6], [5, 2.4], [8, 7]].map(([x, y]) => `o v ${x} ${y} 3 1 2.6 .9`).join(';')], ['at', 'wp', 'l v 1.5 0 -20 0 0 30 0;o v 0 31 0 2.4 2 2.2;o v 0 -21 0 2.2 2 2;' + [-8, -2, 4, 10, 16].map(y => `o d 0 ${y} 1.5 .7 .7 .5`).join(';') + ';l a .6 0 -20 0 3 -30 1 2 -40 2'], ['at', 'hipR', 'o o 0 -6 2 4.4 6 3.4;l d .5 -3 -1 4 3 -1 4']] });
  N('謝玄微', 'm', 1.81, 'M4 M3', 'topknot crownGold', 'L', '4E2E78 D8B44C F4ECD8 C89A34 2E1C4A C89A34 2A1A40 5A3E2A', { iris: '6A4A8A', skin: 'EACBB2', hc: '1A141E', girth: .94, bone: { jaw: .88, chin: 1.02, nose: 1.06, fat: -.4 }, hair: { beard: 'goat', beardL: .7 }, w: 'brush', pat: 'brocade', robe: { silk: ['outer', 'inner'], cuff: .19, lobe: .32 }, add: [['at', 'back', FLAGS(['a', 's', 'g', 'o'], 'g')], ['at', 'belt', TALI]] });
  N('瞎眼老魏', 'e', 1.71, 'E M6', 'looseKnot', 'W', '77736A 5A5650 B8B0A0 4A4844 5A4A38 8A5A3A 34322E 8A6A3E', { iris: '8A8A86', skin: 'BE8E6A', hc: 'B8B4AC', brow: '9A968E', girth: .9, bent: .06, slouch: .05, bone: { fat: -.8, nose: 1.2, jaw: 1, chin: 1 }, hair: { beard: 'mid', beardL: .85, bang: 0 }, w: 'dao', scab: 'w', pat: 'patch', x: ['gourd'], robe: { wraps: 1 }, add: [['band', 'd', -.10, .22], ['at', 'hipR', 'o w 0 -8 4 5.4 6 5.4;o w 0 0 4 3.4 3.8 3.4;l s .8 -3 -3 5 3 -3 5;o d 0 4 4 1.2 1.4 1.2;l s .5 0 4 4 4 9 1'], ['at', 'chest', 'x o -5 -3 3 3 3 .3;x i 6 2 2.6 2.6 3.4 .3']] });
  // ---- 弟子與兵卒：每家兩三種長相，同一種可以有好幾位 ----
  const NAVY = (n, H, face, hair, skin, o) => N(n, o && o.body || 'm', H, face, hair, 'K', '8A2A2A 3A3032 D8CCB4 5A2422 2E2426 C8963C 2A2022 5A3E2A', Object.assign({ skin, hc: '221C1A', restGuard: 1, w: 'spear', more: { steel: '9A9CA2' }, add: [['cuirass', 'd', { crest: 'x e -4 4 1.6 3 2 .4;x e 4 4 1.6 3 2 .4;x e -4 -1 1.6 3 2 .4;x e 4 -1 1.6 3 2 .4' }], ['pauld', 0, 'e', 2], ['at', 'head', HELM]] }, o));
  NAVY('fort:zhen0', 1.79, 'M1 M2', 'capped', 'D0A07C'); NAVY('fort:zhen1', 1.75, 'M6 M1', 'capped', 'BE8A66', { body: 'stocky', hair: { beard: 'short', beardL: .7 } }); NAVY('fort:zhen2', 1.83, 'M2 M5', 'capped', 'C89470');
  for (const [n, H, f, sk] of [['fort:nu0', 1.76, 'M5 M1', 'CE9C78'], ['fort:nu1', 1.72, 'F4 F1', 'E8BE9E']]) N(n, f[0] === 'F' ? 'f' : 'm', H, f, f[0] === 'F' ? 'ponyHigh headband' : 'topknot headband', 'K', '7A2624 4A3A34 D8CCB4 3A2A26 2E2426 C8963C 2A2022 6A4A30', { skin: sk, hc: '221A18', w: 'bare', more: { steel: '8E9298' }, add: [['pauld', 1, 'd', 2], ['at', 'wp', XBOW], ['at', 'back', QUIVER], ['cuff', 1, 'd', { a: .2, b: .98 }]] });
  N('fort:yun0', 'm', 1.77, 'M1 M4', 'topknot crownSilver', 'N', 'EEF1EE A9D0CC FFFFFF 6FA8A6 5E9896 8FC4B4 3E5A5C 7A6248', { hc: '1C1A1E', w: 'jian', scab: 'i' });
  N('fort:yun1', 'f', 1.64, 'F1 F4', 'halfUp jadePin', 'L', 'F2F4F0 B8DCD4 FFFFFF 6FA8A6 5E9896 A8D8C4 3E5A5C 7A6248', { hc: '1E181C', w: 'jian', scab: 'i', robe: { sleeve: 'narrow' } });
  N('fort:lan0', 'm', 1.80, 'M4 M1', 'ponyHigh', 'C', '3A7896 D0E4EA FFFFFF 1E4460 1E4460 6CC0D4 1C2E3E 4A4A50', { hc: '16161C', w: 'jian', sheath: 'back', scab: 'd' });
  N('fort:lan1', 'f', 1.67, 'F2 F3', 'ponyHigh tieRibbon', 'C', '4488A4 E0EEF2 FFFFFF 1E4460 1E4460 6CC0D4 1C2E3E 4A4A50', { hc: '18141A', w: 'jian', scab: 'd' });
  N('fort:cao0', 'stocky', 1.76, 'M2 M6', 'capped douli', 'W', 'A8782E 5A4028 D8BC88 6A4420 5A3A24 B4562E 2E2218 9A7844', { skin: 'B07A52', hc: '2A201A', robe: { sleeve: 'rolled' }, w: 'hammer' });
  N('fort:cao1', 'm', 1.74, 'M5 M6', 'topknot headband', 'W', 'B88A3E 4E3626 E0C48E 6A4420 8A3A22 C8502A 2E2218 8A6438', { skin: 'B8825A', hc: '241C18', hold: 1, robe: { sleeve: 'rolled' }, add: [['at', 'hold', 'x w -8 -6 6 15 10 11;x d -8 -6 6 15.4 1.2 11.4;x d -20 -6 6 1.2 10.4 11.4;x d 4 -6 6 1.2 10.4 11.4;' + [-16, -12, -8, -4, 0].map((x, i) => `l u .5 ${x} 4 6 ${x + 1} ${15 + i % 2} 5;o a ${x + 1} ${15 + i % 2} 5 1 2.6 .5`).join(';')]] });
  N('fort:qy0', 'm', 1.82, 'M1 M5', 'topknot crownSilver', 'L', 'E4E8F0 2E4070 FFFFFF 2E4070 2E4070 9FB4DC 1E2840 3A3E50', { hc: '16161C', w: 'jian', scab: 'i', robe: { sleeve: 'narrow' }, pat: 'cloud' });
  N('fort:qy1', 'f', 1.66, 'F3 F2', 'ponyHigh crownSilver', 'L', 'EAEDF4 3A4E80 FFFFFF 2E4070 2E4070 B4C4E4 1E2840 3A3E50', { hc: '1A161E', w: 'jian', scab: 'i', robe: { sleeve: 'narrow' } });
  N('fort:yl0', 'm', 1.74, 'M3 M5', 'ponyLow headband', 'K', '6E5634 8A9A52 E0D4B4 3E3420 4A6A34 C8A04A 2E2618 8A6A40', { skin: 'C08E68', hc: '3A2A1E', w: 'staff', add: [['cape', 'o', { len: .1, fur: 'oi' }]] });
  N('fort:xq0', 'm', 1.77, 'M4 M1', 'capped cap', 'S', '5A3A86 D8B44C F4ECD8 C89A34 2E1C4A C89A34 2A1A40 5A3E2A', { hc: '1A141E', add: [['at', 'belt', TALI]], w: 'flag' });
  N('fort:xq1', 'f', 1.63, 'F1 F5', 'cloudBun jadePin', 'S', '6A4A98 E4C868 FAF2E0 C89A34 2E1C4A C89A34 2A1A40 5A3E2A', { hc: '1E161E', add: [['at', 'belt', TALI]] });
  N('fort:san0', 'm', 1.82, 'M2 M3', 'looseKnot', 'K', '5E6468 6A5A46 C4BCA8 3E4246 5A4A38 8A5A3A 34322E 7A5A3A', { skin: 'C08C66', hc: '3A3430', w: 'dao', scab: 'd', pat: 'patch', hair: { beard: 'short', beardL: 1 } });
  N('fort:san1', 'f', 1.70, 'F4 F3', 'ponyHigh headband', 'K', '7A6A5A 4A5A5E D0C8B4 4A4438 6A3A2E A8603A 34302C 7A5A3A', { skin: 'D8A884', hc: '2A201C', w: 'spear', pat: 'patch' });
  N('fort:san2', 'stocky', 1.70, 'M6 M2', 'bald headband', 'W', '6A6E5E 5A4838 C8BCA0 4A4C40 7A4A30 A8603A 34322E 7A5A3A', { skin: 'B8805A', w: 'ironStaff', pat: 'patch', robe: { sleeve: 'rolled' }, girth: 1.12 });
}

// =====================================================================================================
// 2. 名冊
// =====================================================================================================
const FAC = { zhen: '青州水師', yun: '雲夢宗', lan: '青嵐劍閣', cao: '汴河漕幫', qy: '青雲御劍宗', yl: '御靈門', xq: '玄清符閣', san: '散修盟' };
/** 每位：calm 平時、alarm 妖潮將至、after 剛打完、thank 玩家出過力之後、peer 對同門；shout 出招前喊的 */
const M = {
  pei: { name: '裴照川', title: '青州水師・都統', fac: 'zhen', bank: 's', h: 1.86, pose: 'guard', rng: 0, el: 'physical',
    calm: ['「寨牆六丈一哨，望樓四座，床弩十二張。夠用。就怕人鬆。」', '「這條河往上三十里沒有人煙，只有妖。所以寨子蓋在這裡。」', '「各家的人湊在一起，吵是吵。號角一響，倒沒人遲到過。」'],
    alarm: ['「閘放下去。弩手上牆。別慌，跟平常一樣。」'], after: ['「清點箭支，看傷的有幾個。酒等一下再喝。」'], thank: ['「你那幾下我看見了。下回站我左邊，那裡缺人。」', '「水師的名冊上沒有你，灶上的碗有你一只。」'], shout: ['橫江！', '別讓牠過這條線！'] },
  du: { name: '杜橫舟', title: '青州水師・副將', fac: 'zhen', bank: 's', h: 1.88, pose: 'idle', rng: 0, el: 'earth',
    calm: ['「都統說話斯文，我不行。要打就敲鼓，我陪你打。」', '「這對鐧一根二十八斤。別摸，上回摸的那個腳趾斷了。」', '「想請戰？鼓在那邊。敲了就別喊停。」'],
    alarm: ['「來了來了！老子等半天了！」'], after: ['「痛快！就是少了點。」'], thank: ['「行，你能打。我認你這個兄弟。」', '「下回比比誰砸得多。輸的請酒。」'], shout: ['斷流！', '給老子趴下！'] },
  wen: { name: '溫若拙', title: '雲夢宗・執事', fac: 'yun', bank: 's', h: 1.79, pose: 'work', rng: 1, el: 'wood',
    calm: ['「傷藥在左邊的棚子，不收錢。要是能順手把地上的繃帶撿起來，就更好了。」', '「我劍法一般。所以我多帶了三箱藥。」', '「前線打仗，拼的是誰先把人扶起來。」'],
    alarm: ['「受傷的往棚子這邊退，別硬撐。」'], after: ['「手伸出來我看看。……嗯，皮外傷。你運氣好。」'], thank: ['「有你在前面擋著，我今天少用了半箱藥。多謝。」'], peer: ['「是自家弟子啊。掌門來信問起你，我說你很好。別讓我說錯。」', '「同門就不跟你客氣了，幫我把那筐紗布搬過來？」'], shout: ['春風渡。', '站穩，我在。'] },
  liu: { name: '柳驚瀾', title: '青嵐劍閣・劍客', fac: 'lan', bank: 's', h: 1.72, pose: 'guard', rng: 1, el: 'metal',
    calm: ['「七口劍，各有各的脾氣。第四口最懶，得催。」', '「劍閣說我練得太雜。我說你們練得太閒。」', '「站遠一點。它們認生。」'],
    alarm: ['「七口都醒了。好。」'], after: ['「少了一口……喔，在那頭妖怪身上。等等，我去拿。」'], thank: ['「你出手的時機很準。學過劍？……沒學過也沒關係。」'], shout: ['七劍，去！', '醒醒，第四口！'] },
  lu: { name: '魯大櫓', title: '汴河漕幫・幫主', fac: 'cao', bank: 's', h: 1.96, pose: 'idle', rng: 0, el: 'earth',
    calm: ['「我鐵匠哥哥說這錨太重，掄不動。你看，掄得動。」', '「河裡有妖，船就不敢走；船不走，城裡就沒米。所以這仗是為了吃飯打的。」', '「幫裡三百條船，我每條都認得。人我記不太住，你叫啥來著？」'],
    alarm: ['「船拴牢！錨給我！」'], after: ['「哪個王八把我的新船撞了個洞？……喔，是我。」'], thank: ['「往後坐漕幫的船，報我名字，艙裡最乾的那塊地方歸你！」'], shout: ['起——錨！', '下來吧你！'] },
  gu: { name: '顧衡岳', title: '青雲御劍宗・長老', fac: 'qy', bank: 'n', h: 1.82, pose: 'idle', rng: 1, el: 'metal',
    calm: ['「老夫金丹初成那年，這裡還只有一根木樁。」', '「劍不在大。……好吧，老夫那把是大了一點。」', '「年輕人，看河的時候別只看水面。」'],
    alarm: ['「取劍來。不，不用取，它自己會來。」'], after: ['「尚可。比十年前那一回小得多。」'], thank: ['「後生可畏。老夫這句話，一年說不到兩次。」'], shout: ['岳落！', '讓開些。'] },
  he: { name: '古青禾', title: '御靈門・馴獸師', fac: 'yl', bank: 'n', h: 1.68, pose: 'idle', rng: 1, el: 'wood',
    calm: ['「白的叫霜牙，會咬人。灰的叫寄雪，會啄人。都很乖。」', '「妖和靈獸差在哪？差在有沒有人好好跟牠說話。」', '「別摸耳朵！……我是說我的笛子，它也不喜歡人摸。」'],
    alarm: ['「霜牙，寄雪，開飯了。」'], after: ['「那些妖獸，有幾頭本來可以不死的。……沒事，風大。」'], thank: ['「霜牙剛剛蹭你了，對不對？牠上回蹭人是三年前。」'], shout: ['去！', '纏住牠！'] },
  xie: { name: '謝玄微', title: '玄清符閣・符師', fac: 'xq', bank: 'n', h: 1.81, pose: 'talk', rng: 1, el: 'lightning',
    calm: ['「這張符值三百靈石。這張五百。那張……別對著它打噴嚏。」', '「陣旗插偏一寸，雷就偏十丈。上回劈了伙房。」', '「符閣派我來，是因為我畫得快。也因為我吃得少。」'],
    alarm: ['「都別踩我的旗子！」'], after: ['「用掉四十七張。帳單要寄給誰？」'], thank: ['「給你記一筆人情。符閣的人情，可以打九折。」'], shout: ['五旗，引雷！', '閉眼！'] },
  wei: { name: '瞎眼老魏', title: '散修盟・看門的', fac: 'san', bank: 'n', h: 1.71, pose: 'sit', rng: 0, el: 'physical',
    calm: ['「眼睛瞎了好。看不見妖怪有多大，就不怕。」', '「我？我就是個看茶棚的。酒是自己帶的。」', '「你走路，右腳比左腳重。袋子裡靈石不少吧？嘿嘿。」'],
    alarm: ['「吵死了。喝完這口。」'], after: ['「打完啦？我怎麼一個都沒碰上。……刀？刀上是茶漬。」'], thank: ['「剛才那個人是你吧。我聽得出來。來，喝一口。」'], shout: ['借過。', '酒還沒涼呢。'] }
};
for (const k in M) M[k].key = k;
const BEASTS = { shuang: { name: '霜牙', title: '古青禾的靈獸', model: 'greywolf', r: .6, h: 1.25, sc: 1.42, cmf: { tint: [.86, .94, 1.06, .62], sat: .35, em: .03, rim: 0 }, off: [2.2, 1.2] }, ji: { name: '寄雪', title: '古青禾的靈獸', model: 'crane', r: .5, h: 1.5, sc: 1.1, cmf: { tint: [.78, .84, .92, .4], sat: .6, em: 0, rim: 0 }, off: [-2.3, 1.6] } };
// 兵卒弟子：依重要排序，畫質低時只取前面幾位。job：gate 站門、wall 巡牆、bow 守弩、drill 對練、carry 搬箭、mend 修船、post 守自家位置、walk 走動
const UNITS = [
  ['zhen0', 'zhen', 'gate', 0], ['zhen1', 'zhen', 'gate', 1], ['nu0', 'zhen', 'bow', 0], ['zhen2', 'zhen', 'wall', 0], ['qy0', 'qy', 'drill', 0],
  ['yun1', 'yun', 'post', 1], ['lan0', 'lan', 'post', 1], ['cao0', 'cao', 'mend', 0], ['san0', 'san', 'drill', 1], ['nu1', 'zhen', 'bow', 1], ['xq0', 'xq', 'post', 1], ['yl0', 'yl', 'post', 1], ['cao1', 'cao', 'carry', 0],
  ['zhen1', 'zhen', 'wall', 1], ['qy1', 'qy', 'drill', 2], ['san1', 'san', 'drill', 3], ['nu0', 'zhen', 'bow', 2], ['nu1', 'zhen', 'bow', 3], ['lan1', 'lan', 'walk', 0], ['yun0', 'yun', 'walk', 1], ['zhen0', 'zhen', 'wall', 2], ['cao1', 'cao', 'carry', 1], ['san2', 'san', 'post', 0], ['xq1', 'xq', 'post', 2], ['zhen2', 'zhen', 'walk', 2]
];
const UNAME = { zhen: '水師兵卒', nu: '水師弩手', yun: '雲夢宗弟子', lan: '青嵐劍閣弟子', cao: '漕幫幫眾', qy: '青雲御劍宗弟子', yl: '御靈門弟子', xq: '玄清符閣弟子', san: '散修' };
const CHAT = {
  calm: { zhen: ['牆上風大，站久了臉會歪。', '都統又在數箭了。', '今天的飯是魚。昨天也是魚。', '換崗換崗。'], yun: ['藥棚的布又不夠了。', '溫執事昨晚又沒睡。'], lan: ['第四口劍今天又賴床。', '看劍！……啊，抱歉，沒看到有人。'], cao: ['這塊板子再補就全是新的了。', '嘿——喲！', '箭來了，讓讓！'], qy: ['顧長老又在看河了。', '這招我練了三年。', '再來一次。'], yl: ['霜牙偷吃了我的午飯。', '別跟牠對看。'], xq: ['別踩旗子！', '這張畫歪了，會往左邊劈。'], san: ['有酒沒有？', '老魏今天又贏了我三文。', '散修沒門派，有口飯就行。'] },
  alarm: ['妖潮來了！', '上牆！上牆！', '弩上弦！', '閘門放下去！'], win: ['打退了！', '贏了！', '哈哈哈，痛快！', '收工！'], hi: { zhen: '道友好。', cao: '小心腳下。', san: '喲。', yun: '道友安好。' }
};

// =====================================================================================================
// 3. 版面：98-qz-fort-ground.js 的 XX.qzFortL；還沒有時用建造單上的數字
// =====================================================================================================
const FALL = {
  yard: { x: 1630, z: 168, r: 16 }, drill: { x: 1625, z: 104, r: 13 }, sluice: { x: 1690, z0: 119, z1: 145, y: -175 }, drum: { x: 1660, z: 170, yaw: -PI / 2 },
  gates: [{ x: 1641, z: 189, yaw: 0 }], towers: [{ x: 1608, z: 149, y: -172, yaw: PI }, { x: 1684, z: 149, y: -172, yaw: PI }, { x: 1594, z: 113, y: -172, yaw: 0 }, { x: 1684, z: 112, y: -172, yaw: 0 }],
  bows: [{ x: 1612, z: 150, y: -172, yaw: PI }, { x: 1652, z: 150, y: -172, yaw: PI }, { x: 1610, z: 112, y: -172, yaw: 0 }, { x: 1660, z: 112, y: -172, yaw: 0 }],
  posts: { zhen: [{ x: 1664, z: 164, yaw: -PI / 2 }, { x: 1660, z: 158, yaw: -PI / 2 }], yun: [{ x: 1650, z: 172, yaw: -PI / 2 }, { x: 1651, z: 176, yaw: -PI / 2 }], lan: [{ x: 1612, z: 156, yaw: 1.2 }, { x: 1610, z: 160, yaw: 1.2 }], cao: [{ x: 1646, z: 151, yaw: PI }, { x: 1640, z: 150, yaw: PI }], qy: [{ x: 1652, z: 98, yaw: 0 }, { x: 1648, z: 100, yaw: 0 }], yl: [{ x: 1672, z: 104, yaw: -.6 }, { x: 1676, z: 106, yaw: -.6 }], xq: [{ x: 1640, z: 94, yaw: 0 }, { x: 1636, z: 95, yaw: .3 }], san: [{ x: 1610, z: 108, yaw: 1.2 }, { x: 1608, z: 104, yaw: 1.2 }] },
  landing: [{ x: 1628, z: 149 }, { x: 1644, z: 149 }, { x: 1662, z: 149 }, { x: 1620, z: 113 }, { x: 1648, z: 113 }], foot: [{ x: 1582, z: 164 }, { x: 1590, z: 205 }, { x: 1582, z: 104 }], paths: null
};
let LY = null, lySrc = null;
// 牆道、台地、樓板都是實體網格：給了高度就連網格一起查，沒給就是地形
const SOL = XX.solid, GY = (x, z, y) => y != null && y < 1e3 && SOL && SOL.heroGround ? SOL.heroGround(x, z, y) : XX.groundY(x, z, y == null ? 1e4 : y);
const gy = (x, z, y) => { const g = GY(x, z, y); return g > -1e4 ? g : -172; };
function L() {
  const Q = XX.qzFortL || null; if (LY && lySrc === Q) return LY; lySrc = Q; const o = {}; for (const k in FALL) { const v = Q && Q[k]; o[k] = v && (!Array.isArray(v) || v.length) ? v : FALL[k]; }
  if (Q && Q.posts) o.posts = Object.assign({}, FALL.posts, norm(Q.posts)); o.src = Q; o.c = { x: 1642, z: 132 }; LY = o; return o;
}
const FKEY = { '青州水師': 'zhen', '雲夢宗': 'yun', '青嵐劍閣': 'lan', '汴河漕幫': 'cao', '漕幫': 'cao', '青雲御劍宗': 'qy', '青雲': 'qy', '御靈門': 'yl', '御靈': 'yl', '玄清符閣': 'xq', '玄清': 'xq', '散修盟': 'san', '散修': 'san', shuishi: 'zhen', navy: 'zhen', yunmeng: 'yun', qinglan: 'lan', caobang: 'cao', qingyun: 'qy', yuling: 'yl', xuanqing: 'xq', sanxiu: 'san' };
function norm(p) { const o = {}; for (const k in p) { const v = [].concat(p[k]).filter(q => q && q.x != null); if (v.length) o[FAC[k] ? k : FKEY[k] || k] = v; } return o; }

// =====================================================================================================
// 4. 擺人、收人
// =====================================================================================================
const F = XX.fortFolk = { M, FAC, on: true, list: [], war: null, L, near: 128 };
const QN = () => typeof qName === 'string' ? qName : 'med';
F.count = () => ({ low: 14, med: 22, high: 34, ultra: 34 })[QN()] || 22;
F.get = k => F.list.find(f => f.fk === k) || null;
const post = (fac, i) => { const A = L().posts[fac] || FALL.posts[fac], q = A[min(i, A.length - 1)], o = { x: q.x, z: q.z, y: q.y, yaw: q.yaw || 0 }; if (i >= A.length) { const a = (q.yaw || 0) + PI / 2, k = i - A.length + 1; o.x += sin(a) * 1.8 * k; o.z += cos(a) * 1.8 * k; } return o; };
// 副將站都統旁邊
const mpost = m => {
  const q = m.key === 'du' ? post('zhen', 1) : post(m.fac, 0), T = m.key === 'wei' && L().src && L().src.site && L().src.site.tea; if (!T) return q;
  const c = cos(T.yaw), s = sin(T.yaw); q.x = T.x + 1.9 * c + 3.8 * s; q.z = T.z - 1.9 * s + 3.8 * c; return q;      // 坐在茶棚靠外那條長凳上
};
function add(o, extra) {
  const f = ES.figure(Object.assign({ T: { model: 'human', hover: 0, far: 125 }, r: .42, h: 1.78, glow: 0, pose: 'idle', sc: 1 }, o)); f.y = gy(f.x, f.z, o.y != null ? o.y + .4 : undefined); Object.assign(f, { fort: 1, ally: 1, hpF: 1, hx: f.x, hz: f.z, hy: f.y, hyaw: f.yaw, job: 'post', jt: rnd() * 6, wp: 0, vx: 0, vz: 0, dead: false, sayT: 6 + rnd() * 30, state: 'idle', stT: 0 }, extra); ES.figures.push(f); F.list.push(f); return f;
}
function rm(f) { if (f.off) { f.off(); f.off = null; } f.dead = f.hide = true; let i = ES.figures.indexOf(f); if (i >= 0) ES.figures.splice(i, 1); i = F.list.indexOf(f); if (i >= 0) F.list.splice(i, 1); }
function clear() { for (const f of F.list.slice()) rm(f); up = false; }
let up = false, upN = 0;
function show() {
  up = true; upN = F.count();
  for (const k in M) { const m = M[k], q = mpost(m), f = add({ x: q.x, y: q.y, z: q.z, yaw: q.yaw, look: 'man,sword', pose: m.pose, h: m.h }, { fk: k, m, name: m.name, title: m.title, fac: m.fac, bank: m.bank, rank: 2, pose0: m.pose }); talkTo(f); if (k === 'he') for (const b in BEASTS) { const B = BEASTS[b], c = cos(q.yaw), s = sin(q.yaw), x = q.x + c * B.off[0] + s * B.off[1], z = q.z - s * B.off[0] + c * B.off[1]; add({ T: { model: B.model, hover: 0, far: 110, stride: 3, attacks: [], own: true }, x, z, y: q.y, yaw: q.yaw + (rnd() - .5), r: B.r, h: B.h, sc: B.sc }, { fk: b, beast: B, name: B.name, title: B.title, fac: 'yl', bank: 'n', rank: 1, cmf: B.cmf, seed: b === 'ji' ? .3 : .7, lift: 0, mist: 0, burrow: 0 }); } }
  const n = max(4, upN - F.list.length); for (let i = 0; i < min(n, UNITS.length); i++) { const u = UNITS[i], q = spot(u, i); const f = add({ x: q.x, y: q.y, z: q.z, yaw: q.yaw, look: 'man,spear', pose: q.pose || 'guard' }, { fk: 'u' + i, who: 'fort:' + u[0], u, name: UNAME[u[0].replace(/\d/, '')] || '守寨人', fac: u[1], bank: 'zhen yun lan cao'.includes(u[1]) ? 's' : 'n', rank: 0, job: u[2], pose0: q.pose || 'guard', path: q.path || null, title: '' }); f.bank = q.bank || (f.z > 131 ? 's' : 'n'); f.bow = q.bow || null; }
}
const GRID = [[-3.2, -2.4], [3.2, -2.4], [-3.2, 2.4], [3.2, 2.4]];
const role = (fac, r) => (L().posts[fac] || []).filter(q => q.r === r);
function spot(u, i) {
  const Y = L(), k = u[3], at = (q, o) => Object.assign({ x: q.x, z: q.z, y: q.y, yaw: q.yaw || 0, pose: 'guard' }, o);
  if (u[2] === 'gate') { const R = role('zhen', 'gate'); if (R.length) return at(R[k % R.length], { yaw: (R[k % R.length].yaw || 0) + PI }); const g = Y.gates[0], s = k ? 1 : -1, a = g.yaw || 0; return at({ x: g.x + cos(a) * s * 4 - sin(a) * 1.4, z: g.z - sin(a) * s * 4 + cos(a) * 1.4, y: g.y, yaw: a }); }
  if (u[2] === 'bow') { const R = role('zhen', 'bow'); if (R.length) { const q = R[[1, 5, 3, 2][k] % R.length]; return at(q, { bow: 1 }); } const b = Y.bows[(k * 3 + 1) % Y.bows.length], a = b.yaw || 0; return at({ x: b.x - sin(a) * 1.5, z: b.z - cos(a) * 1.5, y: b.y, yaw: a }, { bow: 1 }); }
  if (u[2] === 'drill') { const R = role('san', 'train'); if (R[k]) return at(R[k], { pose: 'spar' }); const d = Y.drill, g = GRID[k % 4]; return at({ x: d.x + g[0], z: d.z + g[1], y: d.y, yaw: k % 2 ? -PI / 2 : PI / 2 }, { pose: 'spar' }); }
  if (u[2] === 'wall') { const W = walls(), p = W[k % W.length]; return at({ x: p[0].x, z: p[0].z, y: p[0].y }, { path: p }); }
  if (u[2] === 'mend') return at(post('cao', 2), { pose: 'hammer' });
  if (u[2] === 'carry') { const y = Y.yard, p = k ? [{ x: y.x + 21, z: y.z - 10 }, { x: y.x - 8, z: y.z - 11 }, { x: y.x - 14, z: y.z - 2 }] : [{ x: y.x + 17.6, z: y.z - 14.5 }, { x: y.x + 19, z: y.z - 3 }, { x: y.x + 17, z: y.z + 11 }]; return at({ x: p[0].x, z: p[0].z, y: y.y }, { path: p, pose: 'idle' }); }
  if (u[2] === 'walk') { const n = k === 2, y = n ? Y.drill : Y.yard, r = (y.r || 13) - 1.2, p = []; for (let j = 0; j < 5; j++) { const a = j / 5 * TAU + k; p.push({ x: y.x + sin(a) * r, z: y.z + cos(a) * r }); } return at({ x: p[0].x, z: p[0].z, y: y.y }, { path: p, pose: 'idle' }); }
  return at(post(u[1], k));
}
/** 巡牆的路：沿版面每一段寨牆的牆道中線來回（兩端留一點，不走進望樓） */
let WL = null, wlSrc = 0;
function walls() {
  const Y = L(); if (WL && wlSrc === Y) return WL; wlSrc = Y; WL = []; const Q = Y.src;
  if (Q && Q.walls) for (const id of ['S_river', 'N_river', 'S_south', 'S_west']) { const w = Q.walls.find(v => v.id === id); if (!w || !w.a) continue; const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], n = hypot(dx, dz), p = []; for (const s of [5, n * .28, n * .5, n * (w.ramp ? .8 : .74), n - (w.dead ? 9 : 5)]) { const k = clamp(s / n, 0, 1), h = w.ramp ? lerp(w.ha, w.hb, clamp((s - w.ramp[0]) / (w.ramp[1] - w.ramp[0]), 0, 1)) : w.ha; p.push({ x: w.a[0] + dx * k, z: w.a[1] + dz * k, y: Q.Y ? Q.Y(h) : -165.5 }); } WL.push(p); }
  if (!WL.length) WL = [[{ x: 1612, z: 152 }, { x: 1656, z: 152 }], [{ x: 1600, z: 112 }, { x: 1650, z: 112 }], [{ x: 1612, z: 184 }, { x: 1652, z: 184 }]]; return WL;
}

// =====================================================================================================
// 5. 日常
// =====================================================================================================
const face = (f, x, z, dt, k) => { f.yaw += clamp(wrapA(atan2(x - f.x, z - f.z) - f.yaw), -(k || 5) * dt, (k || 5) * dt); };
const say = F.say = (f, t, col) => { try { XX.ui.floatText(f.x, f.y + (f.h || 1.75) + .75, f.z, t, col || '#fff1c8', .86); } catch (e) { /* hud */ } };
F.face = face; F.gy = gy; F.GY = GY;
/** 朝一點走一步；走不過去回傳 false。人在牆道、台地上走，每一步的高低差不超過一階 */
function walk(f, x, z, sp, dt) {
  const dx = x - f.x, dz = z - f.z, d = hypot(dx, dz); if (d < .12) { f.mv = max(0, f.mv - dt * 6); return true; } const s = min(d, sp * dt), nx = f.x + dx / d * s, nz = f.z + dz / d * s, g = GY(nx, nz, f.y + .25);
  if (!(g > -1e4) || abs(g - f.y) > .75 || XX.solid && XX.solid.blocked && XX.solid.blocked(nx, nz, g + .2, .28)) { f.stk = (f.stk || 0) + dt; f.mv = 0; return false; }
  f.stk = 0; f.x = nx; f.z = nz; f.y += (g - f.y) * min(1, dt * 12); f.mv = sp > 3 ? 1 : .5; f.yaw += clamp(wrapA(atan2(dx, dz) - f.yaw), -7 * dt, 7 * dt); return true;
}
F.walk = walk;
/** 輕功：從這裡躍到那裡。沒有路也到得了，人人都會 */
F.jump = function (f, x, z, y, sec) { const g = y != null ? y : gy(x, z, f.y + 14), d = hypot(x - f.x, z - f.z); f.jp = { x0: f.x, y0: f.y, z0: f.z, x1: x, y1: g, z1: z, t: 0, T: sec || clamp(d / 17, .38, 1.3), h: 1 + d * .13 + max(0, g - f.y) * .35 }; f.mv = 0; };
function air(f, dt) { const j = f.jp; j.t += dt; const k = min(1, j.t / j.T); f.x = lerp(j.x0, j.x1, k); f.z = lerp(j.z0, j.z1, k); f.y = lerp(j.y0, j.y1, k); f.air = sin(k * PI) * j.h; f.mv = 1; if (hypot(j.x1 - j.x0, j.z1 - j.z0) > .5) f.yaw = atan2(j.x1 - j.x0, j.z1 - j.z0); if (k >= 1) { f.jp = null; f.air = 0; f.mv = 0; f.y = j.y1; } }
F.air = air;
const dP = f => hypot(P.x - f.x, P.z - f.z);
function daily(f, dt) {
  f.jt -= dt; if (f.beast) { pet(f, dt); return; } const d = dP(f), nearP = d < 5.5 && abs(P.y - f.y) < 2.5;
  // 走動的人：沿自己的路來回；玩家擋在前面就停下來看一眼
  if (f.path) {
    if (nearP && d < 1.7) { f.mv = 0; f.pose = 'idle'; face(f, P.x, P.z, dt); return; } if (f.wait > 0) { f.wait -= dt; f.mv = 0; f.pose = f.job === 'carry' && f.lift ? 'lift' : f.pose0; return; }
    const q = f.path[f.wp % f.path.length]; if (hypot(q.x - f.x, q.z - f.z) < .4) { f.wp = f.job === 'wall' ? (f.wp + (f.dir || 1)) : (f.wp + 1) % f.path.length; if (f.job === 'wall' && (f.wp >= f.path.length || f.wp < 0)) { f.dir = -(f.dir || 1); f.wp = clamp(f.wp, 0, f.path.length - 1) + f.dir; f.wp = clamp(f.wp, 0, f.path.length - 1); } f.wait = f.job === 'carry' ? 2.4 : 1.5 + rnd() * 3; f.lift = f.job === 'carry'; return; }
    if (!walk(f, q.x, q.z, f.job === 'carry' ? 1.15 : 1.35, dt) && f.stk > 1.2) { f.stk = 0; if ((f.bad = (f.bad || 0) + 1) > 4) { f.path = null; f.pose = f.pose0; } else f.wp = f.job === 'wall' ? clamp(f.wp + (f.dir = -(f.dir || 1)), 0, f.path.length - 1) : (f.wp + 1) % f.path.length; } return;
  }
  const dh = hypot(f.hx - f.x, f.hz - f.z); if (dh > 2.5 || abs(f.hy - f.y) > 1.2 && dh < 3) { if (!f.jp) F.jump(f, f.hx, f.hz, f.hy); return; } if (dh > .25) { if (!walk(f, f.hx, f.hz, 1.6, dt)) { f.x = f.hx; f.z = f.hz; f.y = f.hy; } return; } f.mv = 0;
  if (f.m) master(f, dt, nearP, d); else if (f.job === 'drill') { const k = (XX.time * .5 + f.u[3] * .5) % 6; f.pose = k < 4.4 ? 'spar' : 'guard'; f.yaw = f.hyaw; } else if (nearP && d < 3 && f.job !== 'mend') { f.pose = f.job === 'gate' || f.job === 'bow' ? 'guard' : 'idle'; face(f, P.x, P.z, dt, 3); } else { f.pose = f.pose0; f.yaw += clamp(wrapA(f.hyaw - f.yaw), -2 * dt, 2 * dt); if (f.job === 'post' && f.jt < 0) { f.jt = 6 + rnd() * 9; f.pose0 = pick(f.fac === 'xq' ? ['work', 'talk', 'idle'] : f.fac === 'yun' ? ['work', 'idle', 'talk'] : f.fac === 'yl' ? ['sweep', 'idle', 'talk'] : ['guard', 'idle', 'spar', 'talk']); } }
}
// 高手的日常：各自一兩件小事輪著做，做的時候有自己的光影
function master(f, dt, nearP, d) {
  const k = f.fk; if (nearP && !(k === 'wei' && d > 3)) { f.pose = k === 'wei' ? 'sit' : f.m.pose === 'guard' ? 'guard' : 'idle'; if (k !== 'wei') face(f, P.x, P.z, dt, 3.5); f.sip = 0; return; } f.yaw += clamp(wrapA(f.hyaw - f.yaw), -2 * dt, 2 * dt);
  if (f.jt < 0) { f.act = !f.act; f.jt = f.act ? 5 + rnd() * 4 : 7 + rnd() * 9; } const on = f.act, X = XX.fx, close = d < 60; f.fxT = (f.fxT || 0) - dt; f.sip = 0;
  switch (k) {
    case 'pei': f.pose = on ? 'spar' : 'guard'; break;
    case 'du': f.pose = on ? 'spar' : 'idle'; break;
    case 'wen': f.pose = on ? 'work' : 'idle'; if (on && close && f.fxT < 0) { f.fxT = 1.1; spark(f, [.6, 1, .75], 3, .9, .8); } break;
    case 'liu': f.pose = 'guard'; if (close && f.fxT < 0) { f.fxT = 3.9; orbit(f, 4, on ? 5 : 3); } break;
    case 'lu': f.pose = on ? 'hammer' : 'idle'; break;
    case 'gu': f.pose = 'idle'; f.head = 0; if (on && close && f.fxT < 0) { f.fxT = 4.6; tryq(() => X.blade({ x: f.x - sin(f.yaw) * 1.6, y: f.y + 5.4, z: f.z - cos(f.yaw) * 1.6, dx: 0, dy: -1, dz: .001, r: 4.2, element: 'ice', dur: 4.6, a: .5, hdr: 1.2, upd(p, t) { p.y = f.y + 5.4 + sin(t * 1.3) * .25; } })); } break;
    case 'he': f.pose = on ? 'pour' : 'idle'; if (on && close && f.fxT < 0) { f.fxT = .7; spark(f, [.72, 1, .45], 2, 1.5, .5); } break;
    case 'xie': f.pose = on ? 'work' : 'talk'; if (on && close && f.fxT < 0) { f.fxT = 2.6; tryq(() => X.circle({ x: f.x, z: f.z, y: f.y, r: 1.7, element: 'lilac', dur: 2.6, a: .42, sides: 5 })); } break;
    case 'wei': f.pose = 'sit'; f.sip = on ? clamp(sin((f.jt % 2.4) / 2.4 * PI) * 1.6 - .3, 0, 1) : 0; break;
  }
}
function pet(f, dt) {
  const h = F.get('he'); if (!h) return; f.vfx = 0; if (f.wait > 0) { f.wait -= dt; f.mv += (0 - f.mv) * min(1, dt * 6); if (dP(f) < 4) face(f, P.x, P.z, dt, 2.5); return; }
  if (f.tx == null) { const a = rnd() * TAU, r = 1.8 + rnd() * 3.4; f.tx = h.hx + sin(a) * r; f.tz = h.hz + cos(a) * r; f.mt = 0; }
  const ok = walk(f, f.tx, f.tz, 1.1, dt); f.ph = (f.ph || 0) + 1.1 * dt * 3 * (ok ? 1 : 0); f.mv = ok ? .35 : 0; if (!ok || hypot(f.tx - f.x, f.tz - f.z) < .3 || (f.mt += dt) > 8) { f.tx = null; f.wait = 2 + rnd() * 6; }
}
const spark = F.spark = (f, c, n, r, up) => { if (typeof spawnPart !== 'function' || typeof parts !== 'undefined' && parts.length > 2200) return; for (let i = 0; i < n; i++) { const a = rnd() * TAU, q = r * rnd(); spawnPart(f.x + sin(a) * q, f.y + .3 + rnd() * 1.3, f.z + cos(a) * q, 0, up + rnd() * .4, 0, c, .045, 1, 1.1, 5); } };
/** 柳驚瀾身邊繞著的劍 */
const orbit = F.orbit = (f, sec, n) => tryq(() => { for (let i = 0; i < n; i++) { const a0 = i / n * TAU; XX.fx.blade({ x: f.x, y: f.y + 1.5, z: f.z, dx: 0, dy: 1, dz: .01, r: .62, element: 'water', dur: sec, a: .7, hdr: 1.3, upd(p, t) { const a = a0 + t * 1.5, r = 1.15 + .12 * sin(t * 2 + i), y = 1.25 + .3 * sin(t * 1.7 + i * 2); p.x = f.x + sin(a) * r; p.z = f.z + cos(a) * r; p.y = f.y + (f.air || 0) + y; p.dx = cos(a) * .25; p.dz = -sin(a) * .25; p.dy = -1; } }); } });

// =====================================================================================================
// 6. 說話
// =====================================================================================================
const sectOf = () => { const s = tryq(() => XX.ch2.state.sect) || tryq(() => XX.ch2World.state.sect); return typeof s === 'string' && s ? s : tryq(() => TL.joined()) ? 'yunmeng' : ''; };
const peer = f => { const s = sectOf(); return !!s && (f.fac === 'yun' && /yunmeng|雲夢/.test(s) || f.fac === 'qy' && /qingyun|青雲/.test(s) || f.fac === 'lan' && /qinglan|青嵐/.test(s) || f.fac === 'yl' && /yuling|御靈/.test(s) || f.fac === 'xq' && /xuanqing|玄清/.test(s)); };
F.peer = peer;
const lastI = {};
function lineOf(f) {
  const m = f.m, R = XX.fort || {}, st = R.raid && R.raid.state, w = st && st.st; let A = w === 'alarm' ? m.alarm : st && st.ago < 240 ? st.helped && rnd() < .6 ? m.thank : m.after : null;
  if (!A) { A = m.calm; if (peer(f) && m.peer && rnd() < .5) A = m.peer; else if (tryq(() => R.merit()) >= 30 && rnd() < .3) A = m.thank; } if (A.length < 2) return A[0]; let i = (rnd() * A.length) | 0; if (lastI[f.fk] === A[i]) i = (i + 1) % A.length; return lastI[f.fk] = A[i];
}
let healT = -999;
function dlg(f) {
  const m = f.m, R = XX.fort || {}, ch = [], again = t => { const d = dlg(f); d.text = t; return d; };
  if (f.fk === 'wen') { const hurt = PL.hp < PL.hpMax * .98, w = XX.time - healT < 90; ch.push({ label: '請他看看傷', pri: hurt, disabled: !hurt || w, reason: w ? '剛敷過藥，等一下再來' : '你沒有受傷', act: () => { healT = XX.time; tryq(() => C.healPlayer(PL.hpMax * .6)); tryq(() => XX.fx.lotus({ follow: P, x: P.x, y: P.y, z: P.z, oy: .1, r: 1.3, element: 'wood', dur: 1.6 })); return again('溫若拙：「好了。下次早點來，別等到流這麼多。」'); } }); }
  if (f.fk === 'pei' || f.fk === 'du') {
    const st = tryq(() => R.info()) || null; if (st) ch.push({ label: '寨裡怎麼算功勞', act: () => again(st) });
    if (f.fk === 'du' && R.raid) { const why = tryq(() => R.why()) || ''; ch.push({ label: '替我擂鼓請戰', pri: true, disabled: !!why, reason: why, act: () => { setTimeout(() => tryq(() => R.drum()), 350); return null; }, leave: true }); }
  }
  if (f.fk === 'xie') ch.push({ label: '符陣怎麼用', act: () => again('謝玄微：「五面旗插成一圈，圈裡的東西站著不動，雷就劈得準。會動的，要靠別人按住。所以我最喜歡魯幫主。」') });
  if (f.fk === 'he') ch.push({ label: '摸摸霜牙', act: () => again(tryq(() => R.merit()) >= 30 ? '霜牙把頭擱在你手上，尾巴掃了兩下。古青禾：「牠記得你。」' : '霜牙看了你一眼，把頭轉開。古青禾：「等你跟牠一起打過一仗再說。」') });
  if (f.fk === 'lu') ch.push({ label: '「魯大錘是你什麼人？」', act: () => again('魯大櫓：「我哥！他打鐵，我打魚。小時候家裡就一把錘子，他搶到了，我只好拿錨。」') });
  if (f.fk === 'wei') ch.push({ label: '「前輩的眼睛……」', act: () => again('瞎眼老魏：「早年跟一條大蜈蚣換的。牠要我兩隻眼，我要牠一條命。這筆生意，我沒虧。」') });
  ch.push({ label: '告辭', leave: true, act: () => null });
  return { id: 'fort_' + f.fk, seal: m.name[0], name: m.name, title: m.title, text: m.name + '：' + lineOf(f), choices: ch };
}
F.dlg = k => { const f = F.get(k); return f ? dlg(f) : null; };
function talkTo(f) {
  const X = XX.playerFx; if (!X || !X.addInteractable) return;
  const o = { id: 'fort_' + f.fk, x: f.x, y: null, z: f.z, r: 2.9, prio: 1.2, label: () => '交談・' + f.m.name, onInteract: () => { if (F.war) { say(f, pick(f.m.shout)); return; } tryq(() => XX.ui.talk(dlg(f))); } }; f.it = o; f.off = X.addInteractable(o);
}
let chatT = 8;
function chatter(dt) {
  if ((chatT -= dt) > 0) return; chatT = 7 + rnd() * 9; if (tryq(() => XX.ui.talkOpen()) || F.war) return; let b = null, bd = 15; for (const f of F.list) { if (f.beast || f.hide || f.sayT > XX.time) continue; const d = dP(f) + rnd() * 5; if (d < bd && abs(P.y - f.y) < 6) { bd = d; b = f; } }
  if (!b) return; b.sayT = XX.time + 40; const A = b.m ? null : CHAT.calm[b.fac]; say(b, b.m ? pick(b.m.calm).replace(/[「」]/g, '').split(/(?<=[。！？])/)[0] : pick(A));
}
F.chat = CHAT;

// =====================================================================================================
// 7. 每格
// =====================================================================================================
let acc = 0;
/** 這裡現在該不該有人：玩家在附近、在地面這一層、不在室內或副本裡。劇情在寨裡開打時人照樣在，只是退到自己的位置 */
F.want = () => { if (!F.on || XX.interior && XX.interior.active || XX.modi && XX.modi.live || XX.state === 'title') return false; const c = L().c, d = hypot(P.x - c.x, P.z - c.z); return d < (up ? F.near + 14 : F.near) && P.y < -40; };
function tick(dt) {
  if ((acc += dt) > .5 || !dt) { acc = 0; const w = F.want(); if (w && !up) { if (XX.state === 'play' || XX.state === 'menu') show(); } else if (!w && up) clear(); else if (up && (upN !== F.count() || F.list[0] && F.ly !== LY)) { if (!F.war) { clear(); show(); } } F.ly = L(); }
  if (!up || !(dt > 0) || XX.state !== 'play' && XX.state !== 'dead') return; dt = min(dt, .1);
  for (let i = F.list.length - 1; i >= 0; i--) { const f = F.list[i]; if (!f) continue; f.stT += dt; if (f.jp) air(f, dt); else if (F.war) { try { F.war(f, dt); } catch (e) { XX.logErr('fort.war', e); } } else { if (f.state !== 'idle') { f.state = 'idle'; f.cur = null; } daily(f, dt); } if (f.it) { f.it.x = f.x; f.it.z = f.z; } }
  chatter(dt);
}
XX.reg('tick', tick, 'fort:folk');
XX.on('state', s => { if (s === 'title') clear(); });
F._ = { show, clear, tick, spot, walls, post, mpost, FALL, UNITS, BEASTS, sectOf, lineOf, get up() { return up; } };
