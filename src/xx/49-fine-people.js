// 49-fine-people.js — 場上的精緻人物：玩家走近有名有姓的人（道侶與重要人物）時，用漣月體系的模型換掉 46 figKit 的輕量人偶。
//   登記（誰）→ 48-figbridge 的名單（在哪裡、什麼姿勢）→ 這裡決定誰有名額 → 51-hero-body 的 HERO.guests 做與畫。
//   擁有者（鎮民、劇情人物、切磋對手……）的欄位一律不動；出招時機照 70-enemies 原本的 windDur／actDur／recDur。說明：docs/modules/fine-people.md
(() => {
  'use strict';
  const XX = window.XX; if (!XX || !XX.game || typeof HERO === 'undefined') return;
  const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, now = () => performance.now(), tryq = f => { try { return f(); } catch (e) { return undefined; } };
  const CFG = { on: true, up: 6, down: 9, keep: 14, stay: 4, fade: .3, talkCam: true, slowMs: 0,
    //         同時幾位（演出中幾位）、留在記憶體幾位、多遠開始準備、細緻度
    q: { low: { n: 1, scene: 2, cache: 2, pre: 20, lod: 'low' }, med: { n: 1, scene: 2, cache: 3, pre: 30, lod: 'low' }, high: { n: 2, scene: 3, cache: 4, pre: 34, lod: 'low' }, ultra: { n: 5, scene: 6, cache: 8, pre: 55, lod: 'guest', up: 15, down: 19, keep: 26 } } };
  const Q = () => CFG.q[typeof qName === 'string' && CFG.q[qName] ? qName : 'med'];

  // ===================================================================================================
  // 1. 登記簿。REG[id] = { names, match(o, town), town（鎮民代號）, look, weapon, moves, gesture, far（figKit 的遠看版）, poses, talk }
  //    look／weapon／moves 省略時取 lianyue 的人物表 PEOPLE[id]（體格代號 p_<id>）；人物表還沒有這一位時用 stand 這套樣板
  // ===================================================================================================
  const REG = {};
  const FK = () => XX.figKit && XX.figKit.LOOKS;
  function register(id, d) { const r = REG[id] = Object.assign(REG[id] || { id }, d); farMade[id] = 0; return r; }
  const farMade = {};
  /** 遠看版的 figKit 描述（鍵 'fine:<id>'；r.alt() 說現在是另一個樣子時用 r.fars[樣子]，鍵再加 ':<樣子>'）：人物表載入後再做一次，身高、膚、髮、眼、衣色都取自精緻版 */
  function farKey(id) {
    const T = FK(), r = REG[id], L = lib(), want = L ? 2 : 1; if (!T || !r || !r.far) return null; const v = r.fars && r.alt && r.alt() || '', far = v && r.fars[v] || r.far, key = 'fine:' + id + (v && ':' + v); if (farMade[key] === want) return key; farMade[key] = want;
    const D = data(id) || {}, C = D.colors || {}, F = D.far || {}, pick = v => { const [a, b] = String(v).split('|'); return a[0] === '#' ? a : C[a] || b || '#888888'; }, col = {}, src = Object.assign({}, far.col, F.col);
    for (const k in src) col[k] = pick(src[k]); if (C.skin || !col.skin) col.skin = C.skin || '#F3D8C4'; if (C.hair || !col.hair) col.hair = C.hair || '#221A1C';
    T[key] = Object.assign({}, far, { nf: 'p_' + id, fid: id }, F, { H: D.H || far.H, iris: C.iris || '#5A4632', col, hair: Object.assign({}, far.hair, F.hair), robe: Object.assign({}, far.robe, F.robe), gear: Object.assign({}, far.gear, F.gear) }); return key;
  }
  const woman = l => /(^|,)woman(,|$)/.test(l || '');
  /** 這個擁有者是哪一位？不是就回傳 null */
  function idOf(o, town) {
    if (!o) return null; if (o.guise) return REG[o.guise] ? o.guise : null; for (const id in REG) { const r = REG[id]; if (r.town ? town && o.id === r.town : false) return id; if (r.match ? r.match(o, town) : false) return id; if (!town && r.names && (r.names.includes(o.who) || r.names.includes(o.name)) && !(r.not && r.not(o))) return id; }
    return null;
  }
  const bondName = () => tryq(() => XX.bond && XX.bond.name()) || '青梅竹馬', isBond = o => { const n = bondName(); return o.who === n || o.name === n; };
  // 遠看的人偶：剪影用 figKit 的欄位寫；顏色寫 '色槽|備用色'，色槽取自 PEOPLE[id].colors，所以精緻版換了顏色，遠看版跟著換。PEOPLE[id].far 可以整個或部分改寫
  const LONG = [{ slot: 'inner', hem: 'ankle', rHem: .22, amp: .01 }, { slot: 'outer', hem: 'ankle', open: .44, back: .06, rHem: .27, amp: .018 }], SHORT = [{ slot: 'outer', hem: .31, rHem: .27, amp: .02 }];
  const far = (body, H, face, hair, robe, col, gear) => ({ body, H, face, blob: body === 'm' ? .6 : .55, hair, robe: Object.assign({ sleeve: 'narrow', sash: 1, layers: LONG }, robe), col, gear: gear || {} });
  const PANTS = { legs: 'shin', legSlot: 10, shinR: 1.15, wraps: 1, layers: SHORT };
  register('lin', { name: '林岫', names: ['林岫'], stand: { form: 'fYouth', hair: 'b_long.f_mid', outfit: 'w_subu' }, weapon: { id: 'gujian' },
    far: far('f', 1.68, 'F2', { style: 'ponyHigh', orn: ['tieRibbon'], end: .8 }, { ribbon: .4 }, { outer: 'a_main|#F4F6F8', inner: 'a_teal|#8296AB', under: '#FFFFFF', trim: 'a_teal|#8296AB', sash: 'a_navy|#5A6B80', accent: 'gold|#B93A2E', silver: 'silver|#CFD6E2' }, { weapon: 'jian', sheath: 'hip', sheathSlot: 4 }) });
  register('su', { name: '蘇清荷', names: ['蘇清荷'], stand: { form: 'fYouth', hair: 'b_rings.f_eight', outfit: 'w_subu' },
    far: far('f', 1.60, 'F1', { style: 'twinLoops', orn: ['tieRibbon'] }, { sleeve: 'rolled', ribbon: .3 }, { outer: 'a_teal|#8FBDAB', inner: 'a_main|#F6EFDD', under: '#FFFDF4', trim: 'a_navy|#4F7F73', sash: 'gold|#DBA94A', accent: 'hairband|#E0A93C' }) });
  register('bai', { name: '白芷', names: ['白芷'], stand: { form: 'fAdult', hair: 'b_plait.f_side', outfit: 'w_subu' },
    far: far('f', 1.70, 'F3', { style: 'braid', orn: [] }, { sleeve: 'wide', ribbon: .6 }, { outer: 'a_teal|#A98CC8', inner: 'a_navy|#2F4D43', under: 'a_main|#EFE9DC', trim: 'a_navy|#2F4D43', sash: 'a_main|#EFE9DC', accent: 'hairband|#8463AE', silver: 'gold|#C9CCD8' }) });
  register('fang', { name: '方遠', names: ['方遠'], stand: { form: 'mAdult', hair: 'b_topknot.f_messy', outfit: 'm_plain' }, weapon: { id: 'liyue' },
    far: far('m', 1.86, 'M2', { style: 'topknot', orn: [] }, Object.assign({ ribbon: .4 }, PANTS), { outer: 'a_navy|#2F3F66', inner: 'a_teal|#646C70', under: 'a_main|#DDD3BD', trim: 'a_teal|#646C70', sash: 'hairband|#B0592F', accent: 'hairband|#B0592F', dark: 'a_teal|#646C70', steel: '#5C5E66' }, { weapon: 'jian', sheath: 'back' }) });
  register('lian', { name: '阿蓮', town: 'lian', stand: { form: 'fYouth', hair: 'b_chignon.f_eight', outfit: 'w_subu' }, poses: { pour: 'idle' },
    far: far('f', 1.60, 'F1', { style: 'lowBun', orn: ['pinWood'] }, { ribbon: .3 }, { outer: 'a_teal|#9FC4CF', inner: 'a_main|#F6EDEA', under: '#FFFDF8', trim: 'hairband|#8A6644', sash: 'a_navy|#3F5D86', accent: 'a_navy|#3F5D86' }) });
  register('awu', { name: '阿武', town: 'awu', stand: { form: 'mAdult', hair: 'b_low.f_swept', outfit: 'm_plain' }, weapon: { id: 'yanling' },
    far: far('m', 1.82, 'M1', { style: 'ponyLow', orn: [] }, Object.assign({ ribbon: .3 }, PANTS), { outer: 'a_navy|#4A5F7A', inner: 'hairband|#6E4E34', under: 'a_main|#D6C8AC', trim: 'hairband|#6E4E34', sash: 'a_teal|#D59F45', accent: 'a_teal|#D59F45', dark: 'hairband|#6E4E34', steel: '#8A8E96' }, { weapon: 'dao', sheath: 'hip' }) });
  const bondFar = (f, H) => far(f ? 'f' : 'm', H, f ? 'F2' : 'M1', { style: f ? 'ponyHigh' : 'ponyLow', orn: ['headband'] }, { ribbon: .4, wraps: 1 }, { outer: 'a_teal|#7F98B4', inner: 'a_main|#EEF1F4', under: '#FFFFFF', trim: 'a_navy|#4A6484', sash: 'hairband|#3E63A0', accent: 'hairband|#3E63A0' }, { weapon: 'jian', sheath: 'hip' });
  const child = l => /(^|,)(kid|boy)(,|$)/.test(l || '');
  register('bond', { name: '青梅竹馬', match: o => isBond(o) && !woman(o.look) && !child(o.look), stand: { form: 'mYouth', hair: 'b_half.f_mid', outfit: 'm_plain' }, weapon: { id: 'tongxing' }, far: bondFar(0, 1.80) });
  register('bondf', { name: '青梅竹馬（女）', match: o => isBond(o) && woman(o.look) && !child(o.look), stand: { form: 'fYouth', hair: 'b_long.f_blunt', outfit: 'w_subu' }, weapon: { id: 'tongxing' }, far: bondFar(1, 1.65) });
  // 宗門的三位長老與白衣女子（people/xuansong、chiyang、xuanshuang、baiyi）
  register('xuansong', { name: '玄松長老', names: ['玄松長老'],
    far: Object.assign(far('e', 1.79, 'E', { style: 'topknot', beard: 'long', orn: ['pinWood'] }, { sleeve: 'wide', cuff: .2, lobe: .30, ribbon: .3 }, { outer: 'a_teal|#4A6353', inner: 'a_main|#C9CBC3', under: 'a_main|#C9CBC3', trim: 'a_navy|#5B4636', sash: 'a_navy|#5B4636', accent: '#3F6A3A' }, { weapon: 'whisk', extra: ['cape'] }), { whiteBrows: 1 }) });
  register('chiyang', { name: '赤陽長老', names: ['赤陽長老'], weapon: { id: 'chiyangjian' },
    far: far('big', 1.76, 'M3', { style: 'topknot', beard: 'mid', orn: ['wrap'] }, { ribbon: .2 }, { outer: 'a_navy|#3A3230', inner: 'a_teal|#8E2F28', under: 'a_main|#D8C6A8', trim: 'gold|#B87A45', sash: 'a_navy|#3A3230', accent: 'gold|#B87A45', silver: 'gold|#B87A45' }, { weapon: 'jian', sheath: 'hip', sheathSlot: 4 }) });
  register('xuanshuang', { name: '玄霜仙子', names: ['玄霜仙子'], weapon: { id: 'xuanshuangjian' },
    far: far('f', 1.74, 'F3', { style: 'long', orn: ['tieRibbon'], end: .8 }, { sleeve: 'wide', cuff: .16, lobe: .22, ribbon: .5, layers: [{ slot: 'outer', hem: 'ankle', rHem: .32, amp: .006 }] }, { outer: 'a_teal|#5D7C9B', inner: 'a_navy|#1F2736', under: 'a_navy|#1F2736', trim: 'a_navy|#1F2736', sash: 'a_navy|#1F2736', accent: 'a_main|#E4EDF3', silver: '#C4E2F0' }, { weapon: 'jian', sheath: 'hip', sheathSlot: 4, extra: ['pauldrons'] }) });
  register('baiyi', { name: '白衣女子', names: ['白衣女子'], weapon: { id: 'jiubaijian' },
    far: far('f', 1.70, 'F1', { style: 'topknot', orn: ['pinWood'] }, { sleeve: 'wide', cuff: .18, lobe: .30, ribbon: .3 }, { outer: 'a_main|#EBE4D4', inner: 'a_teal|#A8405A', under: 'a_teal|#A8405A', trim: 'a_teal|#A8405A', sash: 'a_navy|#6B4638', accent: '#C9874A', wood: '#C9874A' }, { weapon: 'jian', sheath: 'hip', extra: ['gourd'] }) });
  // 主角是幼年時的玩伴：同齡的孩子（童身童裝、藍頭帶的藍），不是上面兩位大人
  const pal = (f, hair) => ({ name: '玩伴', match: o => isBond(o) && child(o.look) && f === woman(o.look), stand: { form: f ? 'fChild' : 'mChild', outfit: 'c_duanhe', hair: hair, colors: { hair: f ? '#4a2f24' : '#3e2a22', iris: f ? '#3f7299' : '#4d5a5e', a_teal: '#7f98b4', a_navy: '#4a6484', a_main: '#eef1f4', hairband: '#3e63a0' }, face: { type: f ? 'c_round' : 'c_square', lids: 'e_grape', brow: 'b_sword', lips: 'l_smile' } }, weapon: { id: 'mujian' },
    far: { body: 'b', H: f ? 1.35 : 1.36, face: f ? 'G' : 'B', blob: .45, hair: { style: f ? 'twinLoops' : 'short', orn: ['headband'] }, robe: { sleeve: 'rolled', sash: 1, ribbon: .2, legs: 1, layers: [{ slot: 'outer', hem: 'knee', rHem: .2, amp: .01, pat: 'hem' }] }, col: { outer: '#7F98B4', inner: '#EEF1F4', under: '#FFFFFF', trim: '#4A6484', sash: '#3E63A0', accent: '#3E63A0', hair: f ? '#4A2F24' : '#3E2A22' }, gear: {} } });
  register('pal', pal(false, 'b_tuft.f_messy')); register('palf', pal(true, 'b_buns.f_blunt'));
  // 雲夢宗的執事與長老。周執事在第二章被畫皮使頂替：從第二章開頭到庶務堂那一戰為止，除了寒潭裡的那一位，見到的都是假的（不眨眼、眼鏡端正、衣領歪一邊）
  let FAKE_I = -1; const isFake = o => { const G = XX.saga, z = tryq(() => G.state); if (!z || !(z.m >= 0) || o && o.x !== undefined && hyp(o.x + 76, o.z - 156) < 25) return false; if (FAKE_I < 0) FAKE_I = G.main.findIndex(q => q.name === '雲上有人'); if (z.m !== FAKE_I) return z.m < FAKE_I; const q = G.main[FAKE_I], a = z.on[q.id], n = q.steps.findIndex(t => t.k === 'duel'); return !!a && (a.s | 0) <= (n < 0 ? 7 : n); };
  const ROBE1 = [{ slot: 'outer', hem: 'ankle', rHem: .24, amp: .012, pat: 'hem' }], zhouFar = up => Object.assign(far('m', 1.79, 'M2', { style: 'topknot', beard: 'tash', orn: ['fangjin', 'glasses', 'earPen'] }, { ribbon: .5, bracer: 'dark', layers: ROBE1 }, { outer: 'a_main|#B9BCC2', inner: 'a_navy|#2C2D36', under: '#E4E4E2', trim: 'a_navy|#2C2D36', sash: 'a_navy|#2C2D36', accent: 'hairband|#B93A2C', dark: 'a_navy|#2C2D36', gold: 'gold|#C9A45C' }, { extra: ['ledger'] }), { glassesUp: up });
  register('zhou', { name: '周執事', names: ['周執事'], not: isFake, twin: 'zhoux', stand: { form: 'mAdult', hair: 'b_topknot.f_swept', outfit: 'm_plain' }, far: zhouFar(0) });
  register('zhoux', { name: '周執事', names: ['周執事'], not: o => !isFake(o), stand: { form: 'mAdult', hair: 'b_topknot.f_swept', outfit: 'm_plain' }, far: zhouFar(1) });
  register('mo', { name: '墨長老', names: ['墨長老'], stand: { form: 'mElder', hair: 'b_topknot.f_swept', outfit: 'm_plain' }, weapon: { id: 'zhenbi' },
    far: Object.assign(far('e', 1.72, 'E', { style: 'topknot', beard: 'goat', orn: ['hoodUp'] }, { sash: 1, ribbon: .3, bracer: 'dark' }, { outer: 'a_main|#3C4A75', inner: 'a_navy|#22232C', under: 'a_navy|#22232C', trim: 'a_teal|#4F8F7C', sash: 'a_navy|#22232C', accent: 'a_teal|#4F8F7C', dark: 'a_navy|#22232C', gold: 'gold|#8F9A72' }, { weapon: 'brush', extra: ['cape'] }), { whiteBrows: 1 }) });
  register('yunlan', { name: '雲嵐真人', names: ['雲嵐真人'], stand: { form: 'mElder', hair: 'b_topknot.f_swept', outfit: 'm_plain' },
    far: Object.assign(far('e', 1.71, 'E', { style: 'topknot', beard: 'short', orn: ['pinWood'] }, { sleeve: 'wide', cuff: .22, lobe: .36, sash: 1, ribbon: .4 }, { outer: 'a_main|#F1E5CC', inner: 'a_teal|#93BFDB', under: '#FFFDF6', trim: 'a_teal|#93BFDB', sash: 'a_teal|#93BFDB', accent: 'a_navy|#5B7EA3', gold: 'gold|#D8BD80' }, {}), { girth: 1.12 }) });
  // 柳青霜、韓厲、血煞真人、畫皮使（add 的零件寫法見 47-a-second-tier.js）
  register('liu', { name: '柳青霜', names: ['柳青霜'], weapon: { id: 'qingdaijian' },
    far: Object.assign(far('f', 1.67, 'F2', { style: 'short', crop: 2.2, orn: [] }, Object.assign({ ribbon: .2 }, PANTS), { outer: 'a_teal|#33616E', inner: 'a_main|#F3F2EA', under: 'a_main|#F3F2EA', trim: 'gold|#D8602F', sash: 'hairband|#D4552C', accent: 'hairband|#D4552C', dark: 'a_navy|#22404C' }, { weapon: 'jian', sheath: 'hip', sheathSlot: 2 }), { add: [['cape', 'u', { len: .07 }]] }) });
  register('hanli', { name: '韓厲', names: ['韓厲'], poses: { guard: 'palm' },
    far: Object.assign(far('m', 1.77, 'M4', { style: 'short', crop: 1.1, bang: 1, orn: [] }, Object.assign({ ribbon: .3 }, PANTS, { layers: [{ slot: 'inner', hem: .27, rHem: .265, amp: .022 }, { slot: 'outer', hem: .37, rHem: .275, amp: .024 }] }), { outer: '#46607C', inner: 'a_teal|#4A141C', under: 'a_main|#CFC4B0', trim: 'a_teal|#4A141C', sash: 'a_teal|#4A141C', accent: 'hairband|#7A1C26', dark: 'a_teal|#4A141C', silver: '#E4EEF3' }, { weapon: 'daggers' }), { add: [['band', 'a', .36, .13], ['at', 'belt', 'x v 7 -9 2 3.6 5.2 .6']] }) });
  register('xuesha', { name: '血煞真人', names: ['血煞真人'],
    far: Object.assign(far('m', 1.92, 'M1', { style: 'halfUp', orn: ['crownSilver'], end: .7, beard: 'short', beardL: 1.15 }, { sleeve: 'wide', cuff: .26, lobe: .56, ribbon: .4, layers: [{ slot: 'inner', hem: 'ankle', rHem: .30, amp: .010 }, { slot: 'dark', hem: 'ankle', open: .30, back: .02, rHem: .34, amp: .012 }] }, { outer: 'a_teal|#6A1622', inner: 'a_teal|#6A1622', under: 'a_main|#E9DCC0', trim: 'a_navy|#1D1719', sash: 'a_navy|#1D1719', accent: '#8E1626', dark: 'a_navy|#1D1719', silver: 'silver|#E6D8BC' }, {}), { add: [['cape', 'd', { len: .10 }], ['scar', 'a', [.02, 1.02, .30, .92, .52, .74], .003], ['scar', 'a', [.02, -1.02, .30, -.92, .52, -.74], .003]], brow: '#35353C' }) });
  register('huapi', { name: '畫皮使', names: ['畫皮使'],
    far: Object.assign(far('f', 1.74, 'F3', { style: 'long', orn: [], end: .55 }, { sleeve: 'wide', cuff: .16, lobe: .36, ribbon: .3, layers: [{ slot: 'outer', hem: 'ankle', rHem: .20, amp: .004 }] }, { outer: 'a_main|#F3EFE6', inner: 'a_navy|#232027', under: 'a_main|#FAF7F0', trim: 'a_navy|#232027', sash: 'hairband|#B4303E', accent: 'a_navy|#232027', dark: 'a_navy|#232027' }, {}), { add: [['patch', 'u', [.56, -.99, -1.25, 1.25], .012]] }) });
  // 三位的樣子跟著故事走（鍵是髮型／衣裳的代號）。done(支線)、since(主線名, 哪一步)：0 還沒到、1 那一步剛過、2 整段都過了
  const story = () => tryq(() => XX.saga.state), done = q => !!(story() || { done: {} }).done[q], since = (name, f) => { const G = XX.saga, z = story(); if (!z) return 0; const i = G.main.findIndex(q => q.name === name); if (i < 0 || z.m !== i) return i >= 0 && z.m > i ? 2 : 0; const q = G.main[i], a = z.on[q.id]; return a && (a.s | 0) > (f ? q.steps.findIndex(f) : -1) ? 1 : 0; };
  // 雲裳：鏡湖望月亭那一夜第一次解下面紗，之後平日仍戴著；虹橋上放走面紗（yun3）就不再戴
  const yunAlt = () => done('yun3') ? 'bare' : since('鏡湖水祭', t => t.npc === '雲裳@lake_pav') === 1 ? 'open' : '';
  const yunFar = m => far('f', 1.67, 'F1', { style: 'halfUp', orn: m ? ['mask', 'tieRibbon'] : ['tieRibbon'], end: .5 }, { sleeve: 'wide', cuff: .20, lobe: .36, ribbon: .6, sashW: 1.1, silk: ['outer', 'inner', 'under'], layers: [{ slot: 'under', hem: 'ankle', rHem: .27, amp: .014, pat: 'hem' }, { slot: 'inner', hem: 'shin', rHem: .27, amp: .02 }] }, { outer: 'a_main|#E4ECF7', inner: 'a_teal|#A5C3E2', under: 'a_main|#E4ECF7', trim: 'a_navy|#5A78A4', sash: 'a_navy|#5A78A4', accent: 'hairband|#EA8570', silver: 'gold|#CDD7E4', dark: 'a_main|#E4ECF7' });
  register('yun', { name: '雲裳', names: ['雲裳'], town: 'yunshang', alt: yunAlt, look: () => ({ form: 'p_yun', hair: 'yun_' + (yunAlt() || 'hair') }), gesture: () => !yunAlt() && since('鏡湖水祭') === 2 ? 'p_yun_veil' : 'p_yun_fix', stand: { form: 'fAdult', hair: 'b_half.f_mid', outfit: 'w_subu' }, far: yunFar(1), fars: { open: yunFar(0), bare: yunFar(0) } });
  // 夜宴那一晚他爹要他穿得金光閃閃：不論米換了沒有都穿著金錦袍（平日那件的式樣，藏青換成金），說到「我爹從來不說為你好」時脫下
  // 慕容凌霄：把金線袍換成米之後（mu4 的第二步起）穿粗布衣，老虎拆下來縫在襟上
  const PLAIN = { a_navy: '#7e8aa3', a_main: '#e2dac8', a_teal: '#a9b4c6', hairband: '#a8936c' }, GOLD = { a_navy: '#b5872f', a_main: '#f7ecd0', a_teal: '#8c5f22' }, muAlt = () => since('夜宴青州城') === 1 ? (since('夜宴青州城', t => t.t === '告訴他') ? 'plain' : 'gold') : done('mu4') || tryq(() => XX.saga.state.on.mu4.s > 0) ? 'plain' : '';
  register('mu', { name: '慕容凌霄', names: ['慕容凌霄'], alt: muAlt, look: () => muAlt() === 'plain' ? { form: 'p_mu', outfit: 'mu_plain', hair: 'mu_tied', colors: PLAIN } : muAlt() ? { form: 'p_mu', colors: GOLD } : { form: 'p_mu' }, stand: { form: 'mYouth', hair: 'b_half.f_mid', outfit: 'm_plain' }, weapon: { id: 'xingque' },
    far: far('m', 1.84, 'M4', { style: 'ponyHigh', orn: ['crownGold'], tie: 'gold', end: .6 }, { ribbon: .3, sashW: 1.15, layers: LONG }, { outer: 'a_navy|#2B3B69', inner: 'a_main|#EFE5CF', under: 'a_main|#EFE5CF', trim: 'gold|#C2994C', sash: 'a_main|#EFE5CF', accent: 'gold|#C2994C', gold: 'gold|#C2994C', dark: 'a_navy|#2B3B69', pibo: 'a_teal|#33467C' }, { weapon: 'jian', sheath: 'back', extra: ['cape'] }),
    fars: { gold: far('m', 1.84, 'M4', { style: 'ponyHigh', orn: ['crownGold'], tie: 'gold', end: .6 }, { ribbon: .3, sashW: 1.15, layers: LONG }, { outer: GOLD.a_navy, inner: GOLD.a_main, under: GOLD.a_main, trim: 'gold|#C2994C', sash: GOLD.a_main, accent: 'gold|#C2994C', gold: 'gold|#C2994C', dark: GOLD.a_navy, pibo: GOLD.a_teal }, { weapon: 'jian', sheath: 'back', extra: ['cape'] }),
      plain: far('m', 1.84, 'M4', { style: 'ponyHigh', orn: [], end: .6 }, Object.assign({ ribbon: .3 }, PANTS), { outer: PLAIN.a_navy, inner: PLAIN.a_main, under: PLAIN.a_main, trim: PLAIN.a_teal, sash: PLAIN.hairband, accent: PLAIN.hairband, dark: '#3A4152' }, { weapon: 'jian', sheath: 'back' }) } });
  // 趙小安（十四歲，永遠童裝，不進情緣）：決賽前把旗上「夢」字少的那一橫補好了。揹著掃帚旗，比劃時才拿木劍
  register('zhao', { name: '趙小安', names: ['趙小安'], look: () => ({ form: 'p_zhao', outfit: since('決戰陸星河') ? 'zhao_fixed' : 'zhao_outfit' }), stand: { form: 'mChild', outfit: 'c_duanhe', hair: 'b_tuft.f_messy' }, weapon: { id: 'mujian' }, poses: { blade: { c: 'guard', free: 1 } },
    far: { body: 'b', H: 1.50, face: 'B', blob: .45, hair: { style: 'topknot', orn: [] }, robe: { sleeve: 'rolled', sash: 1, ribbon: .24, legs: 1, layers: [{ slot: 'outer', hem: 'knee', rHem: .2, amp: .01, pat: 'hem' }] }, col: { outer: 'a_main|#EBE6D6', inner: 'a_teal|#8AA65A', under: 'a_navy|#B38B4E', trim: 'a_teal|#8AA65A', sash: 'a_teal|#8AA65A', accent: 'hairband|#C2A064', wood: '#A4814A', dark: '#7A5C34' }, gear: { weapon: 'flag' } } });
  // 大比的三位對手。陸星河：借到一文錢之後（s16 的第一步起），胸前才有那方絲帕包著的銅錢；揹的劍、掃帚都貼在背上
  const luAlt = () => done('s16') || tryq(() => XX.saga.state.on.s16.s > 0) ? '' : 'bare';
  const luFar = coin => Object.assign(far('m', 1.82, 'M4', { style: 'halfUp', orn: ['tieRibbon'], end: .5 }, { ribbon: 0, layers: [{ slot: 'inner', hem: 'ankle', rHem: .19, amp: .004 }, { slot: 'outer', hem: 'ankle', open: .30, back: .06, rHem: .225, amp: .005 }] }, { outer: 'a_navy|#2C3D7C', inner: 'a_teal|#1F2C60', under: '#EEF1F6', trim: 'gold|#C3CDDD', sash: '#EEF1F6', accent: '#EEF1F6', silver: 'gold|#C3CDDD', gold: '#D8A84A', dark: 'a_teal|#1F2C60' }, { weapon: 'jian', sheath: 'back' }), coin ? { add: [['at', 'chest', 'x u 7 1 .4 4.2 4.2 .5;d g 7 2 1 1.7 .4 z']] } : {});
  register('lu', { name: '陸星河', names: ['陸星河'], alt: luAlt, look: () => ({ form: 'p_lu', outfit: luAlt() ? 'lu_bare' : 'lu_outfit' }), stand: { form: 'mYouth', hair: 'b_half.f_mid', outfit: 'm_plain' }, weapon: { id: 'zhuixing' }, far: luFar(1), fars: { bare: luFar(0) } });
  register('luo', { name: '洛清漪', names: ['洛清漪'], stand: { form: 'fAdult', hair: 'b_long.f_mid', outfit: 'w_subu' },
    far: Object.assign(far('f', 1.66, 'F1', { style: 'long', orn: [], end: .9 }, { sleeve: 'wide', cuff: .20, lobe: .40, ribbon: .5, silk: ['outer'], layers: [{ slot: 'outer', hem: 'ankle', rHem: .165, amp: .006 }] }, { outer: 'a_teal|#5FA9AD', inner: 'a_main|#E9E9F2', under: 'a_main|#E9E9F2', trim: 'a_navy|#A99BCD', sash: 'a_navy|#A99BCD', accent: 'a_navy|#A99BCD', silver: 'gold|#CFD9E4' }), { add: [['at', 'head', 'o v 0 -5.4 9.6 .8 1.2 .7;o v 4.6 -3 8.6 .8 .8 .8;o v -4.6 -3 8.6 .8 .8 .8;o v 8.4 -6 3 .9 .9 .9;o v -8.4 -6 3 .9 .9 .9;o v 5 -1 2 .8 .8 .8;o v -5 -1 2 .8 .8 .8']] }) });
  register('ye', { name: '葉驚鴻', names: ['葉驚鴻'], stand: { form: 'mYouth', hair: 'b_topknot.f_messy', outfit: 'm_plain' }, weapon: { id: 'saoye' },
    far: Object.assign(far('m', 1.80, 'M1', { style: 'topknot', orn: [] }, Object.assign({ sleeve: 'rolled', ribbon: .3 }, PANTS, { legSlot: 4 }), { outer: 'a_teal|#6F9660', inner: 'a_main|#DCDCD2', under: 'a_main|#DCDCD2', trim: 'a_navy|#3F5A40', sash: 'hairband|#D3AC58', accent: 'hairband|#D3AC58', gold: 'gold|#C9A660', wood: '#B99A55', dark: 'a_navy|#3F5A40' }), { add: [['at', 'head', 'o a 0 -.6 -1.4 6.9 5.2 7.6;l a .9 0 -3 -9 2 -10 -12 2.6 -17 -12.5;l a .8 0 -3 -9 -2 -9 -12 -3 -14 -13'], ['at', 'back', 'x w -14 2 -4 42 1.6 1.6;x w 35 2.4 -4 8 2.6 2.2;x w 47 3 -4 6 4.4 3;x w 57 3.6 -4 6 6.6 3.4;l w .7 60 7 -4 72 13 -4;l w .7 60 4 -4 73 5 -4;l w .7 60 1 -4 71 -4 -4']] }) });
  const lib = () => HERO.guests && HERO.guests.lib, data = id => { const L = lib(), P = L && L.PEOPLE; return P && (P[id] || (id === 'bondf' && (P.bondf || P.bondF))) || null; };
  const known = id => { const L = lib(), P = L && L.PEOPLE; return P && (P[id] ? id : id === 'bondf' && P.bondF ? 'bondF' : null); };
  const lookOf = (id, o) => { const r = REG[id], k = known(id), l = typeof r.look === 'function' ? r.look(o) : r.look || (k ? { form: 'p_' + k } : r.stand), D = data(id), more = D && typeof D.lookOf === 'function' ? D.lookOf(o) : null; return more ? Object.assign({}, l, more) : l; };
  const gestOf = id => { const g = REG[id].gesture; return g ? g() : (data(id) || {}).gesture; }, sigOf = (id, o) => JSON.stringify(lookOf(id, o));
  const armsOf = (id, o) => { const D = data(id), w = D && D.weapon !== undefined ? D.weapon : REG[id].weapon; return typeof w === 'function' ? w(o) : w || null; };

  // ===================================================================================================
  // 2. 姿勢表。figKit 的動作編號或 e.pose 的字 → 漣月體系的片段。沒列到的（別的分支新加的）：敵意中＝戒備，其餘＝站。
  //    { c 片段, at 停在第幾秒（單次動作）, armed 兵器在手, free 不轉頭, x 表情 }；字串＝只有片段
  // ===================================================================================================
  const NAME = { 0: 'idle', 1: 'walk', 2: 'talk', 3: 'bow', 4: 'wave', 5: 'swing', 6: 'wash', 7: 'sweep', 8: 'pour', 9: 'hammer', 10: 'sweep', 11: 'spar', 13: 'sit', 14: 'work', 15: 'abacus', 16: 'nod', 17: 'cheer', 18: 'guard', 19: 'run', 20: 'atk1', 21: 'atk2', 22: 'atk3', 23: 'cast', 24: 'dodge', 25: 'hurt', 26: 'kneel', 27: 'block', 29: 'throw', 30: 'bow', 31: 'slump', 32: 'cheer',
    33: 'startle', 34: 'panic', 35: 'huddle', 36: 'peek', 37: 'blade', 38: 'palm', 39: 'calm', 40: 'half', 42: 'relax' };      // 33 起：附近有妖（99-zq-react-2-pose.js）
  const POSES = { idle: 'idle', talk: 'talk', nod: 'idle', bow: { c: 'bow', at: 1.45, free: 1 }, wave: { c: 'wave', loop: 1 }, cheer: { c: 'triumph', loop: 1 }, sit: 'sit', kneel: 'kneel', slump: { c: 'kneel', x: { sad: .6 } }, meditate: 'meditate', dual: 'dual',
    guard: { c: 'idle', armed: 1 }, block: { c: 'idle', armed: 1, x: { angry: .35 } }, spar: { c: 'idle', armed: 1 }, hurt: { c: 'hurt', armed: 1 }, dodge: { c: 'dodge', armed: 1 }, cast: { c: 'cast_push', armed: 1 }, throw: { c: 'cast_point', armed: 1 },
    pour: 'idle', wash: 'cook', work: 'cook', hammer: 'cook', sweep: 'idle', swing: 'idle', abacus: 'idle', fear: { c: 'cower', free: 1 }, cower: { c: 'cower', free: 1 }, scared: { c: 'cower', free: 1 },
    startle: { c: 'startle', free: 1 }, panic: { c: 'panic', free: 1 }, huddle: { c: 'huddle', free: 1 }, peek: { c: 'peek', free: 1 }, relax: { c: 'relax', free: 1 }, blade: { c: 'guard', armed: 1, free: 1 }, palm: { c: 'palm', free: 1 }, calm: { c: 'calm', free: 1 }, half: { c: 'half', free: 1 } };      // 遇妖：anim/clips_react.js、people/clips_fear.js
  const poseOf = (id, k, o) => { const own = REG[id].poses, D = data(id); let v = own && own[k] || D && D.poses && D.poses[k] || POSES[k]; if (!v) v = o && (o.aggro || o.state === 'duel') || /guard|alert|watch/.test(k) ? POSES.guard : 'idle'; return typeof v === 'string' ? { c: v } : v; };

  // ===================================================================================================
  // 3. 名額。每 .25 秒排一次：正在對話 → 道侶與隨行 → 最近
  // ===================================================================================================
  const SLOT = new Map();                // id → { id, g, o（現在替誰）, R, k 淡入, live, since, seen, busy… }
  const LIVE = [];                       // 正在露面（含淡出中）的 slot
  const LOG = { built: 0, ms: [], worst: 0, swaps: 0, evict: 0, fail: 0 };
  const P = S.player; let stage = null, selT = 0, building = null, slowT = 0, slowUntil = 0, tall = 0;
  let RT = 0;      // 真實時間：開著對話時遊戲時間是停的（XX.time 不動、dt＝0），人還是要呼吸、說話、眨眼
  const TALK = { d: null, id: null, t0: 0, until: 0 };
  const inRoom = () => !!(XX.interior && XX.interior.active), distOf = o => hyp(o.x - P.x, (o.y - P.y) * 1.5, o.z - P.z);
  const partner = () => tryq(() => XX.daolv && XX.daolv.partner()) || null, talking = () => !!(TALK.d && XX.ui && XX.ui.talkOpen && XX.ui.talkOpen());
  const spk = o => o.spk && Q().cache > 2, cast2 = () => talking() || inRoom() || !!(XX.shifu && XX.shifu.rite && XX.shifu.rite.on);      // o.spk：演出裡正在說話的那一位（99-zs-shifu-1b-rite.js）
  /** 同名的兩張臉（真假周執事）：站在面前的是哪一位，說話的就是哪一位；都不在就照故事 */
  const nearTwin = (a, b) => { const f = id => Math.min(99, ...owners(id).map(distOf)); return f(b) < Math.min(6, f(a)) ? b : a; };
  function speakerOf(d) { if (!d) return null; for (const id in REG) { const r = REG[id]; if (!(r.twin && r.not()) && (d.name && ((r.names && r.names.includes(d.name)) || r.name === d.name && r.town === d.id) || r.town && d.id === r.town)) { const t = r.twin || Object.keys(REG).find(k => REG[k].twin === id); return t ? nearTwin(id, t) : id; } } if (d.id === 'bond' || d.name && d.name === bondName()) return ['bondf', 'pal', 'palf'].find(k => SLOT.has(k) && SLOT.get(k).live || owners(k).length) || 'bond'; return null; }
  function owners(id) { const a = []; if (XX.figBridge) for (const [o, R] of XX.figBridge.recs) if (R.fine === id && !R.dup) a.push(o); return a; }
  function rate(id, o, had) { const t = TALK.id === id && talking() ? -200 : 0; return distOf(o) + t + (partner() === id || o.ally || o.follow ? -20 : 0) - (had ? 2 : 0) - (stage && stage.fig === o || spk(o) ? 150 : 0); }
  // 屋裡鏡頭拉遠，人在畫面上只剩幾十個像素高：輕量人偶就夠了（正在說話、展示的除外）
  const pxOf = o => { const c = S.cam.pos; return 1.7 * (SF.h || 720) * (XX.lensK || 1) / (1.109 * Math.max(.5, hyp(c[0] - o.x, c[1] - o.y - 1, c[2] - o.z))); };
  function pick() {
    const F = XX.figBridge, q = Q(), W = []; if (!F) return W; const yard = inRoom() && q === CFG.q.low && XX.interior.room && Math.max(...XX.interior.room.size) > 30, room = inRoom() && !yard, up = yard ? 4.5 : q.up || CFG.up, down = yard ? 7 : q.down || CFG.down, keep = yard ? 7 : q.keep || CFG.keep;      // 低畫質的大院子：走到身邊才換細緻的模型
    for (const [o, R] of F.recs) {
      const id = R.fine; if (o.guise && o.under && !o.hide && distOf(o) < q.pre) W.push({ id: o.under, o, R, d: distOf(o), r: distOf(o) + 1 });      /* 披著別人的皮：底下那一位先做好 */ if (!id || o.hide || o.dead || R.dup) continue; const s = SLOT.get(id), mine = s && s.o === o && s.live, d = distOf(o), tk = TALK.id === id && talking() && d < 12, far = !XX.ultra() && inRoom() && !tk && !spk(o) && !(stage && stage.fig === o) && pxOf(o) < (mine ? 54 : 60);
      W.push({ id, o, R, d, tk, mine, r: rate(id, o, mine), near: !far && (tk || stage && stage.fig === o || spk(o) || d < (mine ? down : up) || room && d < 12), hold: mine && !far && (d < keep || XX.time - s.since < CFG.stay && d < (q.keep || 24)) });
    }
    W.sort((a, b) => a.r - b.r); const seen = new Set(); return W.filter(w => !seen.has(w.id) && seen.add(w.id));      // 同名的分身只有最要緊的那一位
  }
  function select() {
    const W = pick(), q = Q(), slow = CFG.slowMs && now() < slowUntil && !stage; let left = slow ? (talking() ? 1 : 0) : cast2() ? q.scene : q.n;
    const go = new Set(); for (const w of W) if (left > 0 && w.near && !slowOut(w, slow)) { go.add(w); left--; } for (const w of W) if (left > 0 && !go.has(w) && w.hold) { go.add(w); left--; }
    for (const s of SLOT.values()) if (s.o && ![...go].some(w => w.id === s.id && w.o === s.o)) s.live = false;
    for (const w of go) { const s = SLOT.get(w.id); if (!s || !s.g) continue; if (s.sig !== sigOf(w.id, w.o) && !w.tk) { s.live = false; if (s.k <= 0) drop(s); continue; } /* 故事走到這裡，換了一身：淡出、重做 */ if (s.o && s.o !== w.o && s.k > 0) { s.live = false; continue; } if (!s.live) { s.o = w.o; s.R = w.R; s.live = true; s.since = XX.time; LOG.swaps++; } }
    // 先做起來：會用到的最近一位；記憶體滿了先請最久沒用的離開
    const need = W.filter(w => w.d < q.pre || w.tk || w.near || go.has(w)).slice(0, q.cache); for (const w of need) { const s = SLOT.get(w.id); if (s) s.used = now(); }
    if (!building && HERO.ready && !(HERO.studio) && document.visibilityState !== 'hidden') { const w = need.find(w => !(SLOT.get(w.id) && SLOT.get(w.id).g) && !(SLOT.get(w.id) && SLOT.get(w.id).bad > now())); if (w && make1(w.id, w.o, need)) return; }
    for (const s of [...SLOT.values()]) if (s.g && !s.live && s.k <= 0 && now() - s.used > (q === CFG.q.low ? 3e4 : 9e4)) drop(s);
    for (const s of SLOT.values()) if (s.g && s.lod !== q.lod && !s.live && s.k <= 0) { drop(s); break; }
  }
  const slowOut = (w, slow) => slow && !w.tk;
  function drop(s) { if (s.g) { HERO.guests.drop(s.g); LOG.evict++; } SLOT.delete(s.id); }
  function make1(id, o, need) {
    const q = Q(), have = [...SLOT.values()].filter(s => s.g); if (have.length >= q.cache) { const old = have.filter(s => !s.live && s.k <= 0 && !need.some(w => w.id === s.id)).sort((a, b) => a.used - b.used)[0]; if (!old) return false; drop(old); }
    const s = SLOT.get(id) || { id, k: 0, live: false, o: null, bad: 0, tries: 0 }; SLOT.set(id, s); s.used = now(); s.lod = q.lod; building = id; const sig = sigOf(id, o);
    HERO.guests.make({ look: lookOf(id, o), weapon: armsOf(id, o), level: q.lod, progress: k => { s.progress = k; }, stopIf: () => SLOT.get(id) !== s || !CFG.on || now() - s.used > 6000 }).then(g => {
      building = null; if (!g) { s.bad = now() + 1500; selT = 0; return; }      // 換裝讓路，或做到一半人已經走遠：先做別人
      if (SLOT.get(id) !== s) { HERO.guests.drop(g); return; }
      s.g = g; s.sig = sig; LOG.built++; LOG.ms.push([id, g.ms]); if (LOG.ms.length > 20) LOG.ms.shift(); const m = REG[id].moves || (data(id) || {}).moves; if (m) g.av.setMoves(m); g.av.fairy.anim.seed = 3 + 11 * Object.keys(REG).indexOf(id); s.head = headY(g); selT = 0;
    }, e => { building = null; s.bad = now() + (++s.tries < 3 ? 5e3 : 1e9); LOG.fail++; XX.logErr('finePeople.make:' + id, e); });
    return true;
  }
  const headY = g => g.height * .925;

  // ===================================================================================================
  // 4. 每幀：由 51 在主角之後呼叫。位置、朝向、身高直接用輕量人偶那一幀的值（48-figbridge 的 R.sp），所以換的瞬間人不會動
  // ===================================================================================================
  const camP = [0, 0, 0]; let cut = false;
  function play(s, name, o) { if (s.clip === name && !(o && o.again)) return; s.clip = name; s.g.av.play(name, Object.assign({ fade: .28 }, o)); }
  /** 出招：命中事件對準 70-enemies 的 windDur；之後的收勢走完 actDur＋recDur。傷害一律由 70-enemies 結算 */
  function strike(s, o, pose) {
    const a = s.g.av, c0 = o.cur || {}, T = o.windDur + o.actDur + o.recDur, e = o.state === 'windup' ? o.stT : o.state === 'strike' ? o.windDur + o.stT : o.windDur + (o.actDur || 0) + o.stT, L = lib();
    if (s.cur !== c0 && o.state !== 'recover' || !s.path) {
      s.cur = c0; const kind = a.weapon && a.weapon.grip ? a.weapon.grip.kind : null, M = kind && L.MOVES[kind], i = pose === 'atk3' ? 2 : pose === 'atk2' ? 1 : (s.nth = (s.nth || 0) + 1) % 2; let name = pose === 'cast' ? 'cast_push' : pose === 'throw' ? 'cast_point' : M ? M[i].name : 'attack' + (i + 1);
      const clip = L.CLIPS[name]; if (!clip) return; if (M && a.holding !== 'hand' && pose !== 'cast' && pose !== 'throw') a.grip();
      const mk = XX.heroBeat.marks(name, clip, null), H = Math.max(.05, o.windDur); s.path = XX.heroBeat.path(mk, { hit: H, len: Math.min(T, H + 1.1), at: c0.hits > 1 && c0.gap ? Array.from({ length: c0.hits }, (_, j) => H + j * c0.gap) : null });
      s.from = Math.max(0, H - .55); s.atk = name; s.clip = ''; s.go = false;
    }
    if (!s.go) { if (e < s.from) { base(s, 'idle', true); return; } s.go = true; s.clip = s.atk; a.play(s.atk, { t0: s.path.at(0), speed: 1e-4, fade: Math.min(.16, s.path.fade + .04) }); }      // 起手很長的招：先戒備，最後半秒才出手
    // 起手長的招把起手段拉開：從 from 到命中這一段照比例走
    const x = s.from > 0 && e < s.path.hit ? (e - s.from) / (s.path.hit - s.from) * s.path.hit : e; a.fairy.anim.speed = Math.max(1e-4, s.path.at(Math.max(0, x)) - a.fairy.anim.time) / Math.max(1e-4, s.dt);
  }
  /** PEOPLE[id].inHand：兵器就是手杖，從不離手 */
  const kept = s => !!(data(s.id) || {}).inHand;
  function base(s, c, armed) { const a = s.g.av; if ((armed || kept(s)) && a.weapon) { if (a.stance !== 'drawn') a.draw(.25); } else if (a.stance !== 'sheathed' && XX.time - (s.fightT || -9) > 4) a.sheathe(); play(s, c); }
  /** 遇妖（99-zq-react-* 掛著 o.rx）：姿勢照它的名稱；驚、鬆是單次，逃的步子照真實速度，兵器只在 blade 時出鞘，收勢後一會兒就收 */
  function react(s, o, sp, first) {
    const a = s.g.av, f = a.fairy.anim; let k = NAME[sp.anim] || 'idle'; if (s.one) { a.cancel(); s.one = null; } if (!POSES[k] || k === 'idle') { const go = s.v > .12; s.fightT = Math.min(s.fightT || -9, XX.time - 2.8); base(s, go ? s.v > (s.clip === 'run' ? 2.2 : 2.7) ? 'run' : 'walk' : 'idle'); return go ? 'walk' : 'idle'; }
    const p = poseOf(s.id, k, o), c = L1(p.c); if (p.armed) s.fightT = XX.time; if (c.loop) { base(s, p.c, p.armed); return k; }
    if (s.clip !== p.c) play(s, p.c, { fade: k === 'startle' ? .13 : .34, t0: first ? Math.min(sp.animT || 0, c.dur * .6) : 0 }); else if (!a.busy && f.loop !== a.fairy.anim.pick('idle')) { a.play('idle', { fade: .5 }); } return k;
  }
  const PAIR = new Set(['lin', 'su', 'bai', 'fang', 'lian', 'awu', 'bond', 'bondf']), atEase = (id, o) => !PAIR.has(id) && !o.rival && !o.aggro && !o.rx && !(stage && stage.fig === o);      // 道侶人選照原來的樣子站崗
  function posing(s, o, sp, first) {
    const g = s.g, a = g.av, an = sp.anim; let k = o.pose && !NAME[an] ? o.pose : NAME[an] || 'idle'; if (!o.rx && o.pose && POSES[o.pose] && (o.lover || k === 'idle' || k === 'guard')) k = o.pose; if (k === 'guard' && atEase(s.id, o)) k = 'idle'; if (!o.rx && o.fpose && POSES[o.fpose]) k = o.fpose; if (s.force && RT < s.force.until) k = s.force.pose;      /* 太平時站崗的人（青州各島、情節裡佩劍的人）：劍收著，用自己的站姿與小動作；動手了才拔 */
    if (o.dieT > 0) k = 'slump'; const hot = o.aggro || o.state === 'duel'; if (hot) s.fightT = XX.time;
    if ((o.state === 'windup' || o.state === 'strike' || o.state === 'recover') && o.windDur > 0) { strike(s, o, k); s.fightT = XX.time; return k; }
    if (s.path) { s.path = s.cur = null; s.clip = ''; a.cancel(); a.fairy.anim.speed = 1; }
    if (o.hitT !== s.hitT) { if (s.hitT !== undefined && XX.time - o.hitT < .2) { k = 'hurt'; s.clip = ''; } s.hitT = o.hitT; }
    if (o.rx) return react(s, o, sp, first);
    if (s.one && a.busy) { if (s.v < .6 && k !== 'dodge' && !(o.pin && o.pose && s.one === 'gesture')) return k; if (k === s.one) return k; a.cancel(); }      /* 演出點了姿勢：自己的小動作讓路 */ s.one = null;
    if (s.v > .12 && k !== 'dodge') { const run = s.v > (s.clip === 'run' ? 2.2 : 2.7); base(s, run ? 'run' : 'walk', hot); return run ? 'run' : 'walk'; }
    if (k === 'walk' || k === 'run') k = 'idle'; if (TALK.id === s.id && talking() && (k === 'idle' || k === 'nod' || k === 'pour')) { k = RT < TALK.until || a.fairy.anim.time % 7 > .4 && s.clip === 'talk' ? 'talk' : 'idle'; }
    const p = poseOf(s.id, k, o), c = L1(p.c); if (p.armed) s.fightT = XX.time;
    // 自己的小動作：近處、閒站、沒在說話時，隔一陣子做一次（PEOPLE[id].gesture）；收到喜歡的禮物也做
    if (k === 'idle' && !hot) { const gs = gestOf(s.id); if (gs && (s.want || !talking() && distOf(o) < 8 && RT > (s.gT || (s.gT = RT + 5 + RAND(s) * 6)))) { if (a.holding === 'hand' && !kept(s)) { if (a.stance !== 'sheathed') a.sheathe(); base(s, 'idle'); return k; } s.want = false; s.gT = RT + 17 + RAND(s) * 15; s.one = 'gesture'; s.clip = 'gesture'; a.play(gs, { fade: .4 }); return k; } }
    if (c.loop) { base(s, p.c, p.armed); return k; }
    if (s.clip !== p.c || p.loop && !a.busy) { if (p.armed && a.weapon && a.holding !== 'hand' && (k === 'hurt' || k === 'dodge')) a.grip(); s.clip = ''; play(s, p.c); if (k === 'hurt' || k === 'dodge') s.one = k; }
    if (p.at && s.clip === p.c && a.fairy.anim.clip === c || p.at && a.busy) a.fairy.anim.speed = a.fairy.anim.time >= p.at ? 1e-4 : 1; return k;
  }
  const RAND = s => (Math.sin((s.nG = (s.nG || 0) + 1) * 12.9898 + s.id.length * 7.1) * 43758.5453 % 1 + 1) % 1;
  const L1 = n => (lib().CLIPS[n] || lib().CLIPS.idle);
  function lips(s, dt) {
    const a = s.g.av, t = RT, on = TALK.id === s.id && talking() && t < TALK.until || !!(s.o && s.o.rx && s.o.rx.say); s.lip = (s.lip || 0) + ((on ? 1 : 0) - (s.lip || 0)) * (1 - Math.exp(-dt * 9)); if (s.lip < .01) { if (s.lipOn) { a.setExpression('A', 0); a.setExpression('O', 0); s.lipOn = false; } return; } s.lipOn = true;
    const f = Math.max(0, Math.sin(t * 13.1) * .55 + Math.sin(t * 7.3 + 1) * .45), o = Math.max(0, Math.sin(t * 5.1 + 2)); a.setExpression('A', .46 * f * s.lip); a.setExpression('O', .24 * o * f * s.lip);      // 說話只是輕輕開合
  }
  /** 畫皮使學人：主角的姿勢留一小串，慢 0.7 秒交給他的站姿去疊（people/clips_foes.js 的 mime） */
  function mime(s, d, rel, k, t) {
    const A = tryq(() => HERO.guests.hero().fairy.anim.cur), M = s.mime || (s.mime = { q: [], t: 0, w: 0, P: null }), Q = M.q; if (!A) return; if (Q.length && t - Q[Q.length - 1].t > .5) Q.length = 0; if (!Q.length || t - Q[Q.length - 1].t > .04) Q.push({ t, P: A.slice() }); while (Q.length > 2 && Q[1].t < t - .7) Q.shift();
    const a = Q[0], b = Q[1] || a, f = b === a ? 0 : clamp((t - .7 - a.t) / (b.t - a.t), 0, 1), on = d < 6 && rel < 1.6 && s.v < .2 && (k === 'idle' || k === 'talk') && !s.one; M.P = M.P || A.slice(); for (let i = 0; i < A.length; i++) M.P[i] = a.P[i] + (b.P[i] - a.P[i]) * f; M.w += ((on ? .92 : 0) - M.w) * (1 - Math.exp(-2.5 * clamp(t - M.t, 0, .1))); M.t = t; s.g.av.fairy.rig.map.head.userData.copy = M.w > .01 ? M : null;
  }
  const AMB = [0, 0, 0], eye = [0, 0, 0], WIND = [0, 0, 0], VEL = [0, 0, 0];
  function show(s, dt) {
    const g = s.g, a = g.av, o = s.o, R = s.R, sp = R.sp, ob = a.object, gone = !XX.figBridge.recs.has(o) || XX.figBridge.recs.get(o) !== R; if (gone) { s.live = false; }
    const on = s.live && !gone && !o.hide && sp.vis0 !== false, d = distOf(sp);
    const seen = (XX.sphereVisible || (() => true))(sp.x, sp.y + .95, sp.z, 1.3); if (cut || !seen || gone) s.k = on ? 1 : 0; else s.k = clamp(s.k + (on ? 1 : -1) * Math.min(.1, XX.rawDt || dt) / CFG.fade, 0, 1);
    if (s.k <= 0) { g.on = false; if (!on) { s.live = false; s.o = null; s.R = null; s.fresh = true; s.clip = ''; s.path = null; } return; }
    const first = !g.on || s.fresh; g.on = true; s.fresh = false; s.dt = dt;
    const dx = sp.x - g.x, dz = sp.z - g.z, jump = first || hyp(dx, dz) > 2.5; if (!jump && dt > 0) { const v = hyp(dx, dz) / dt; s.v = (s.v || 0) + (Math.min(v, 12) - (s.v || 0)) * (1 - Math.exp(-dt * 14)); } else if (jump) s.v = 0;
    g.x = sp.x; g.y = sp.y; g.z = sp.z; let yw = sp.yaw; if (jump) s.yaw = yw; else { let q = yw - s.yaw; q -= Math.round(q / 6.2831853) * 6.2831853; s.yaw += q * (1 - Math.exp(-dt * 16)); }
    ob.position.set(g.x, g.y, g.z); ob.rotation.set(0, s.yaw, 0); ob.updateMatrixWorld(true);
    g.k = sst(0, 1, s.k) * (sp.al0 === undefined || TALK.id === s.id && talking() ? 1 : sp.al0); const hit = sp.hit || 0, gl = sp.glow; g.flash = hit > 0 ? [1, 1, 1, hit * .55] : o.frozen && gl ? [gl[0], gl[1], gl[2], .4] : null;
    if (inRoom() && XX.interior.ambBase) { const l = XX.interior.lampAt ? XX.interior.lampAt(g.x, g.y + 1, g.z) : AMB, b = XX.interior.ambBase; g.amb = [0, 1, 2].map(i => Math.sqrt(b[i] * b[i] + Math.min(.42, l[i] * .42))); } else g.amb = null;
    if (first) { a.fairy.anim.speed = 1; s.hitT = o.hitT; if (kept(s) && a.weapon && a.holding !== 'hand') a.grip(); }
    const k = posing(s, o, sp, first), p = POSES[k], still = typeof p === 'object' && p.free;
    if (first) { const f = a.fairy.anim; f.started = false; f.snap = true; if (sp.anim === 1 || sp.anim === 19) f.phase = ((sp.animT || 0) * (sp.anim === 1 ? 6.4 : 10.5) / 6.2831853 + .25) % 1; else if (sp.anim === 34) f.phase = sp.animT % 1; a.reset(); }      // 從輕量人偶當下的步伐接手
    // 看主角：說話時一定看；平常走到 4 公尺內、而且在身前才看過來
    const tk = TALK.id === s.id && talking(), ang = Math.atan2(P.x - g.x, P.z - g.z) - s.yaw, rel = Math.abs(ang - Math.round(ang / 6.2831853) * 6.2831853); let look = !still && (tk || d < 4.2 && s.v < .3) && rel < 1.35; if (look) { eye[0] = P.x; eye[1] = P.y + (HERO.height || 1.69) * .925; eye[2] = P.z; }
    if (stage && stage.fig === o && stage.o.cam !== false && !still) { look = true; const c = S.cam.pos; eye[0] = c[0]; eye[1] = c[1]; eye[2] = c[2]; }      // 展示：看鏡頭
    if (o.rx) { look = !/panic|huddle|relax/.test(k); const q = s.yaw + (sp.head || 0); eye[0] = g.x + Math.sin(q) * 6; eye[1] = g.y + g.height * .72; eye[2] = g.z + Math.cos(q) * 6; }      // 遇妖：看妖物，不看主角
    if (o.rx && o.rx.eye) { look = o.rx.look; eye[0] = o.rx.eye[0]; eye[1] = o.rx.eye[1]; eye[2] = o.rx.eye[2]; }      // 主動招呼（99-zr-greet）：看著主角的臉
    a.lookAt(look ? eye : null); lips(s, dt); const c = S.cam.pos; a.distance(hyp(c[0] - g.x, c[1] - g.y - 1, c[2] - g.z) * (XX.lensK ? 1 / XX.lensK : 1));
    // 6 公尺外或鏡頭外：衣髮每兩（四）幀才算一次
    const away = d > 6.5 && !tk, skip = first ? 1 : seen ? (away ? 2 : 1) : 6; s.acc = (s.acc || 0) + dt; s.fr = (s.fr || 0) + 1; if (s.fr % skip) return; const h = Math.min(s.acc, 1 / 15); s.acc = 0;
    if (s.id === 'huapi') mime(s, d, rel, k, RT);
    if (s.path || s.one) s.dt = h; const wk = S.wind ? S.wind.s * 1.3 : .2, wd = S.wind ? S.wind.d : 0; WIND[0] = Math.cos(wd) * wk; WIND[2] = Math.sin(wd) * wk; if (inRoom()) WIND[0] = WIND[2] = 0; VEL[0] = Math.sin(s.yaw) * s.v; VEL[2] = Math.cos(s.yaw) * s.v; if (s.v < .12) VEL[0] = VEL[2] = 0;
    a.update(h, { velocity: VEL, wind: WIND });
    if (sp.anim === 39 && o.rx && s.k > .5 && XX.react.poseDisc) { const v = s.hv || (s.hv = new (lib().GX.Vector3)()); a.hand(a.fairy.rig.form && a.fairy.rig.form.lefty ? 'L' : 'R', v); XX.react.poseDisc(R.id, v.x + Math.sin(s.yaw) * .1, v.y, v.z + Math.cos(s.yaw) * .1, s.yaw); }      // 掌前清光
  }
  function tick(dt) {
    if (!CFG.on) return; const t0 = now(), c = S.cam.pos; RT += XX.rawDt || dt; if (!dt && talking()) dt = Math.min(.1, XX.rawDt || 0); cut = hyp(c[0] - camP[0], c[1] - camP[1], c[2] - camP[2]) > 3; camP[0] = c[0]; camP[1] = c[1]; camP[2] = c[2];
    talkTick(dt); if (stage) stageTick(); if ((selT -= XX.rawDt || dt) <= 0) { selT = .25; select(); }
    if (CFG.slowMs) { slowT = (XX.rawDt || dt) * 1000 > CFG.slowMs ? slowT + (XX.rawDt || dt) : Math.max(0, slowT - 2 * dt); if (slowT > 4) { slowT = 0; slowUntil = now() + 2e4; } }
    const was = LIVE.length; LIVE.length = 0; for (const s of SLOT.values()) if (s.g && s.o) { try { show(s, dt); } catch (e) { XX.logErr('finePeople:' + s.id, e); s.live = false; s.k = 0; s.g.on = false; s.o = null; if (++s.tries > 3) { drop(s); } } if (s.g && s.g.on) LIVE.push(s); }
    if (XX.paused && LIVE.length + was) XX.figBridge.sync();      // 對話中遊戲時間停著，48 不會跑：人偶的退場由這裡補上
    LOG.worst = Math.max(LOG.worst * .995, now() - t0); LOG.cpu = (LOG.cpu || 0) * .95 + (now() - t0) * .05;
  }
  /** 48-figbridge 問：這個人現在由精緻模型蓋住幾成（0＝沒有，1＝完全）。人偶那邊用同一張網點退場 */
  function cover(o) { for (const s of LIVE) if (s.o === o && s.g && s.g.on) return sst(0, 1, s.k); return 0; }

  // ===================================================================================================
  // 5. 對話：誰在說、說多久、鏡頭
  // ===================================================================================================
  const CAM = { on: false, ref: null, yaw: 0 };
  function hear(d) { if (!d || typeof d !== 'object') return; TALK.d = d; TALK.id = speakerOf(d); TALK.t0 = RT; TALK.until = RT + clamp(String(d.text || '').replace(/（[^）]*）|〔[^〕]*〕/g, '').length * .085, .5, 7); selT = 0; }
  function talkTick() {
    const open = talking(); if (TALK.d && !open && RT - TALK.t0 > .4) { TALK.d = null; TALK.id = null; }
    const s = TALK.id && SLOT.get(TALK.id) || {}, w = open && TALK.id ? s.o || owners(TALK.id).sort((a, b) => distOf(a) - distOf(b))[0] : null, ok = CFG.talkCam && open && w && !w.hide && !inRoom() && !(stage && stage.o.cam !== false) && distOf(w) < 5 && Math.abs(w.y - P.y) < 1.2 && !P.fly && !P.swim && !S.horse, C = XX.cam; if (!C || !C.stage) return;
    if (CAM.on && (!ok || !C.staged || C.stageState.t.fov !== CAM.fov)) { if (C.staged && C.stageState.t.fov === CAM.fov) C.stage(null); CAM.on = false; HERO.lookTarget = null; HERO.guests.awake = false; if (!ok) return; }
    if (!ok || !CAM.on && C.staged) return;
    // 越過主角的肩看對方：主角的背影在一邊，對方的臉與上半身在另一邊；對話框在下方，所以人往上放
    const o = w, ax = o.x - P.x, az = o.z - P.z, L = Math.max(.6, hyp(ax, az)), dir = Math.atan2(ax, az), H = s.g ? s.g.height : 1.7, h0 = HERO.height || 1.69, ready = s.g && s.k > .5, narrow = (canvas.clientWidth || 16) < (canvas.clientHeight || 9), sat = /sit|dual|meditate|slump|kneel/.test(o.pose || '') ? .45 : 0;
    if (!CAM.on) { const cy = S.cam.yaw || 0, q = cy - dir; CAM.ang = angle(dir, Math.sin(q) >= 0 ? 1 : -1, o, L, narrow); CAM.fov = 34.01 + Math.random() * .01; CAM.on = true; CAM.e = narrow ? .40 : .50; }
    // 鏡頭放在兩人眼睛的高度、微微往下看，視平線落在畫面上方（e＝離中心多高，1 是頂端）：兩張臉齊高，胸腰露在對話框上面。矮螢幕（手機橫拿）或選項多時框蓋得高，人再往上放；同一段話裡只升不降
    const box = document.getElementById('xhTalk'), bt = box && box.getBoundingClientRect ? box.getBoundingClientRect() : null, vh = innerHeight || 720; if (bt && bt.height > 40) CAM.e = Math.max(CAM.e, Math.min(.74, (narrow ? .40 : .50) + ((narrow ? .5 : .6) - bt.top / vh) * 1.1));
    HERO.lookTarget = [o.x, o.y + H * .92 - sat, o.z]; HERO.guests.awake = true; const u = narrow ? .74 : .60, ey = P.y + h0 * .93, en = o.y + H * .93 - sat, E = ey + (en - ey) * (.5 + Math.min(.4, Math.abs(en - ey) * .45)) + .02, D = (ready ? 1.95 : 2.7) + L * (narrow ? .95 : .5) + (narrow ? 1 : 0), dn = Math.atan(CAM.e * .306); C.stage({ focus: [P.x + ax * u, E - Math.sin(dn) * D, P.z + az * u], yaw: dir + CAM.ang, pitch: -dn, dist: D, fov: CAM.fov, sx: 0, sy: 0 });
  }
  /** 開口時挑一次角度：從鏡頭看得到兩個人的臉（柱子、旗桿、牆、坡都算遮擋；一般鏡頭不理細柱）。都擋住就選擋得最少的 */
  function angle(dir, side, o, L, narrow) {
    const mx = (P.x + o.x) / 2, mz = (P.z + o.z) / 2, D = 2.3 + L * (narrow ? .95 : .45) + (narrow ? 1 : 0), H = 1.5, inn = (c, x, z, m) => { const dx = x - c.x, dz = z - c.z; if (c.hw == null) return dx * dx + dz * dz < ((c.r || 0) + m) ** 2; const a = c.yaw || 0, k = Math.cos(a), n = Math.sin(a); return Math.abs(k * dx - n * dz) < c.hw + m && Math.abs(n * dx + k * dz) < c.hd + m; };
    const near = (XX.colliders || []).filter(c => c && !c.off && Math.abs(c.x - mx) < 7 + (c.r || hyp(c.hw || 0, c.hd || 0)) && Math.abs(c.z - mz) < 7 + (c.r || hyp(c.hw || 0, c.hd || 0)) && !inn(c, P.x, P.z, .1) && !inn(c, o.x, o.z, .1));
    if (XX.figBridge) for (const f of XX.figBridge.recs.keys()) if (f !== o && !f.hide && !f.hidden && !f.dead && Math.abs(f.x - mx) < 5 && Math.abs(f.z - mz) < 5 && Math.abs((f.y || 0) - P.y) < 1.2) near.push({ x: f.x, z: f.z, r: .2, top: (f.y || 0) + 1.8 });      // 旁邊的人也會擋鏡頭
    const TF = XX.world && XX.world.town && XX.world.town.npcs || XX.town && XX.town.npcs; if (Array.isArray(TF)) for (const f of TF) if (f !== o && f.id !== o.id && !f.hide && !f.hidden && Math.abs(f.x - mx) < 5 && Math.abs(f.z - mz) < 5) near.push({ x: f.x, z: f.z, r: .24, top: P.y + 1.8 });      // 鎮民離得近、還沒換上骨架的也算
    const LF = XX.qzLife; if (LF && LF.ready && LF.A) for (const f of LF.A) if (f.lt > 0 && Math.abs(f.X - mx) < 5 && Math.abs(f.Z - mz) < 5 && Math.abs(f.Y - P.y) < 1.5) near.push({ x: f.X, z: f.Z, r: .3, top: f.Y + 1.85 });      // 青州街上的行人
    const hit = (x, y, z) => { if (hAt(x, z) > y - .1) return true; for (const c of near) { const g = c.h != null && c.top == null ? hAt(c.x, c.z) + c.h : c.top; if ((g == null || y < g) && (c.bot == null || y > c.bot) && inn(c, x, z, .16)) return true; } return false; };
    const tight = (x, y, z) => near.some(c => { const g = c.h != null && c.top == null ? hAt(c.x, c.z) + c.h : c.top; return (g == null || y < g + .3) && (c.bot == null || y > c.bot - .3) && inn(c, x, z, .75); });
    let best = 0, low = 1e9; for (const [i, a] of [.62, .4, .9, 1.2].flatMap(a => [a * side, -a * side]).entries()) {
      const ex = mx - Math.sin(dir + a) * D, ez = mz - Math.cos(dir + a) * D, ey = P.y + H + .1; let n = i * .1;
      if (tight(ex, ey, ez)) n += 4;      // 鏡頭貼著牆柱或別人：那一面會化成網點蓋住半個畫面
      for (const [t, w] of [[o, 3], [P, 2]]) for (let u = 0; u < 1; u += .05) if (hit(ex + (t.x - ex) * u, ey + (t.y + H - ey) * u, ez + (t.z - ez) * u)) n += w;
      if (n < low) { low = n; best = a; }
    }
    return best;
  }

  // ===================================================================================================
  // 6. 展示：網址 #person=lin（可加 &pose=sit&dist=2.4&yaw=.5&tod=21&at=x,z&far=1）。開發與驗收用；也可以呼叫 XX.fine.stage('lin', {…})
  // ===================================================================================================
  function setStage(id, o) {
    if (stage && stage.fig) { const l = XX.enemySys.figures, i = l.indexOf(stage.fig); if (i >= 0) l.splice(i, 1); } if (stage) XX.cam.stage(null); stage = null; if (!id || !REG[id]) return false; o = o || {}; const r = REG[id];
    const x = o.x !== undefined ? o.x : P.x + Math.sin(P.yaw) * 2.4, z = o.z !== undefined ? o.z : P.z + Math.cos(P.yaw) * 2.4, e = XX.enemySys.figure({ look: r.far && r.far.body === 'f' ? 'woman,young,white' : 'man,young,white', x, y: XX.groundY ? XX.groundY(x, z, P.y + 2) : hAt(x, z), z, yaw: Math.atan2(P.x - x, P.z - z) + (o.face !== undefined ? +o.face : 1.3), who: r.name, name: r.name }); e.fineId = id; e.pose = o.pose || ''; if (XX.interior && XX.interior.active) e.interior = 1; if (!XX.enemySys.figures.includes(e)) XX.enemySys.figures.push(e);
    stage = { id, fig: e, o }; if (o.tod !== undefined) S.tod = +o.tod; selT = 0; return e;
  }
  function stageTick() { const o = stage.o, e = stage.fig; if (o.cam === false) return; const s = SLOT.get(stage.id), H = s && s.g ? s.g.height : 1.7, d = +o.dist || 3.6; XX.cam.stage({ focus: [e.x, e.y + Math.max(H * .54, H * 1.07 - d * .287), e.z], yaw: e.yaw + Math.PI + (+o.yaw || 0), pitch: o.pitch !== undefined ? +o.pitch : -.02, dist: d, fov: 32, sx: 0, sy: 0 }); }
  const HASH = (() => { const h = location.hash || '', g = k => { const m = new RegExp('[#&]' + k + '=([^&]+)').exec(h); return m ? decodeURIComponent(m[1]) : undefined; }; return g('person') ? { id: g('person'), pose: g('pose'), dist: g('dist'), yaw: g('yaw'), pitch: g('pitch'), tod: g('tod'), at: g('at') } : null; })();

  function stats() {
    const L = HERO.guests, list = [...SLOT.values()].map(s => { let tris = 0, draws = 0, bytes = 0; if (s.g) s.g.av.object.traverse(o => { if (!o.geometry || !o.isMesh) return; let v = true; for (let q = o; q; q = q.parent) if (!q.visible) v = false; const m = o.material, gr = o.geometry, n = Math.min(gr.drawRange.count, gr.index ? gr.index.count : gr.attributes.position.count) / 3; for (const k in gr.attributes) { const A = gr.attributes[k], arr = A.array || A.data && A.data.array; if (arr && !seenB.has(arr)) { seenB.add(arr); bytes += arr.byteLength; } } if (gr.index && gr.index.array && !seenB.has(gr.index.array)) { seenB.add(gr.index.array); bytes += gr.index.array.byteLength; } if (v && !(o.userData && o.userData.isProxy)) { tris += n; draws++; } });
      return { id: s.id, ready: !!s.g, live: !!s.live, k: +s.k.toFixed(2), clip: s.clip, tris: Math.round(tris), draws, drawn: s.g ? { draws: Object.assign({}, s.g.draws), tris: Object.assign({}, s.g.tris) } : null, frames: s.g && s.g.frames, ms: s.g && s.g.ms, mb: +(bytes / 1048576).toFixed(1), lod: s.lod, progress: s.progress }; }), seen = 0;
    return { on: CFG.on, quality: typeof qName === 'string' ? qName : '', limit: cast2() ? Q().scene : Q().n, cache: Q().cache, building, live: LIVE.map(s => s.id), list, built: LOG.built, ms: LOG.ms.slice(), cpu: +(LOG.cpu || 0).toFixed(2), worst: +LOG.worst.toFixed(1), swaps: LOG.swaps, evicted: LOG.evict, failed: LOG.fail, talk: TALK.id, bones: list.length && lib() ? [...SLOT.values()].filter(s => s.g).map(s => s.g.av.fairy.rig.bones ? s.g.av.fairy.rig.bones.length : 0) : [] };
  }
  let seenB = new WeakSet();
  /** 87 的人物（宗門中人、切磋對手、青梅竹馬）每幀問：這個人歸這裡管嗎？名字沒變就不重認 */
  function owns(f) { if (!CFG.on || !XX.figBridge || !XX.figBridge.cfg.on) return false; const k = (f.guise || '') + '|' + (f.who || f.name || ''); if (f._fineK !== k) { f._fineK = k; f._fine = idOf(f, 0); } return !!f._fine; }
  const turned = (o, id) => { const r = REG[id]; return !!(r && r.not && r.not(o)); };
  XX.fine = { turned, atEase, speaker: speakerOf, cfg: CFG, reg: REG, register, owns, farKey, idOf: (o, t) => o && o.fineId || idOf(o, t), poses: POSES, names: NAME, cover, slots: SLOT, stats: () => { seenB = new WeakSet(); return stats(); }, stage: setStage, force(id, pose, sec) { const s = SLOT.get(id); if (s) s.force = { pose, until: RT + (sec || 6) }; return !!s; }, gesture(id) { const s = SLOT.get(id); if (s && s.live) s.want = true; return !!(s && s.live); }, get talk() { return TALK; }, off() { CFG.on = false; for (const s of [...SLOT.values()]) drop(s); LIVE.length = 0; }, get live() { return LIVE.map(s => s.id); } };
  XX.onReady(() => {
    HERO.guests.tick = tick; const U = XX.ui; if (U && U.talk) { const f = U.talk; U.talk = function (d) { const r = f.apply(this, arguments); try { hear(d); } catch (e) { XX.logErr('finePeople.hear', e); } return r; }; }
    if (HASH && REG[HASH.id]) { const go = () => { if (XX.state !== 'play' || !HERO.ready) return setTimeout(go, 400); const o = Object.assign({}, HASH); if (o.at) { const [x, z] = o.at.split(',').map(Number); if (isFinite(x) && isFinite(z)) { P.x = x; P.z = z - 2.4; P.y = XX.groundY ? XX.groundY(P.x, P.z, 1e3) : hAt(P.x, P.z); o.x = x; o.z = z; } } delete o.at; setStage(o.id, o); }; go(); }
  }, 'finePeople');
})();
