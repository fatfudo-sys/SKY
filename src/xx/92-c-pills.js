// 92-c-pills.js — 丹紋與完美丹的加乘：吃下去真的不一樣（docs/modules/craft.md §4）
//   XX.pills { mul, buff, bonuses, bonusOf, bonusName, info, rollBonus, brk, how, use, setUse }
//   紋：藥效（回復、修為）×1／1.12／1.25／1.4；增益丹的藥力與時間各加一點；衝關丹每顆 +1／2／3%。
//   完美丹＝三紋＋隨機一種加乘。行囊裡的成色鍵是 'p:加乘'（84-a-variants.js）。
const XX = window.XX, TL = XX && XX.townLife, VR = XX && XX.vr, ST = XX && XX.stars; if (!TL || !ST) return;
const ITEMS = TL.items, MUL = [1, 1.12, 1.25, 1.4], BK = [1, 1.08, 1.16, 1.25], BD = [1, 1.1, 1.2, 1.3], BRK = [0, 1, 2, 3], BRK_MAX = 6;
// 加乘：k → [名字, 說明, 增益 mods]；十分鐘
const B = {
  gu: ['壯骨', '氣血上限 +6%', { hp: 6 }], feng: ['鋒芒', '外功與法攻 +5%', { physAtk: 5, spellAtk: 5 }], hu: ['護體', '減傷 +3%', { dr: 3 }], qing: ['輕身', '移動 +6%', { move: 6 }],
  chun: ['回春', '氣血回復 +30%', { hpRegen: 30 }], yong: ['湧泉', '內力回復 +25%', { mpRegen: 25 }], wu: ['悟道', '修為所得 +8%', { exp: 8 }], shen: ['凝神', '暴擊 +3%', { crit: 3 }],
  shuang: ['雙效', '這一顆的藥力再加三成', null],
  dao: ['道心', '衝關成功率再 +2%', null], liu: ['留香', '衝關失敗時，還回一顆無紋的同名丹', null], shun: ['順行', '衝關之後三十分鐘，修為所得 +10%', { exp: 10 }]
};
const DUR = { shun: 1800 }, EAT = ['gu', 'feng', 'hu', 'qing', 'chun', 'yong', 'wu', 'shen', 'shuang'], GATE = ['dao', 'liu', 'shun'];
for (const k in B) if (B[k][2]) TL.buffs['pf_' + k] = { name: '丹韻・' + B[k][0], ch: B[k][0][0], dur: DUR[k] || 600, mods: B[k][2], desc: B[k][1] };
const isBrk = id => !!ITEMS[id] && ITEMS[id].kind === 'brk';
const bonusOf = k => { const s = String(k); return s[0] === 'p' && B[s.slice(2)] ? s.slice(2) : ''; };
const bonusName = k => { const b = bonusOf(k); return b ? B[b][0] : ''; };
const bonuses = id => (isBrk(id) ? GATE : EAT).map(k => ({ key: 'p:' + k, name: B[k][0], desc: B[k][1] }));
const rollBonus = id => { const L = isBrk(id) ? GATE : EAT; return 'p:' + L[Math.floor(Math.random() * L.length) % L.length]; };
const lines = k => VR.star(k);
const mul = k => MUL[lines(k)] * (bonusOf(k) === 'shuang' ? 1.3 : 1);
const buff = k => [+(BK[lines(k)] * (bonusOf(k) === 'shuang' ? 1.12 : 1)).toFixed(3), BD[lines(k)]];
function after(id, k) { const b = bonusOf(k); if (!b || !B[b][2]) return ''; TL.addBuff('pf_' + b); return '丹韻「' + B[b][0] + '」：' + B[b][1] + '。'; }

/** 衝關時吃哪一顆：最好的先吃。sel＝指定成色。回傳 { key, add, lines, bonus } */
function brk(id, sel) {
  const M = TL.mix(id), L = Object.keys(M).sort(VR.byRank); if (!L.length) return null; const pref = L.filter(k => bonusOf(k) === 'dao')[0];
  const key = sel != null && M[sel] ? String(sel) : pref || L[L.length - 1], b = bonusOf(key); return { key, lines: lines(key), bonus: b, add: BRK[lines(key)] + (b === 'dao' ? 2 : 0) };
}
/** 給畫面：這種成色的效果，一句話 */
function info(id, k) {
  k = VR.keyOf(k); const n = lines(k), b = bonusOf(k), o = [];
  if (isBrk(id)) { if (n) o.push('衝關成功率另 +' + BRK[n] + '%'); } else if (ITEMS[id] && ITEMS[id].kind === 'use') { if (n) o.push('藥力 ×' + BK[n] + '、時間 ×' + BD[n]); } else if (n) o.push('藥效 ×' + MUL[n]);
  if (b) o.push('「' + B[b][0] + '」' + B[b][1]); return o.join('；') || '尋常藥效';
}
// ---- 快捷與行囊：沒指定時吃哪一種。設定存在 craft.use（'low' 先吃低紋、'high' 先吃高紋） ----
const useMode = () => (XX.craft && XX.craft.useMode ? XX.craft.useMode() : 'low');
const how = () => useMode();
Object.assign(TL.pillHook, { how, mul, buff, after });
// ---- 角色面板「其他加成」：正在生效的丹藥，一行寫完（丹韻＝完美丹的加乘） ----
const left = t => (t >= 60 ? Math.ceil(t / 60) + ' 分' : Math.ceil(t) + ' 秒');
(XX.statSources = XX.statSources || []).push(() => { const L = TL.buffList().filter(b => /^(pf|dan)_/.test(b.id) && b.t > 0); return L.length ? { src: '丹藥', name: L.some(b => /^pf_/.test(b.id)) ? '丹韻加乘' : '藥力', text: L.map(b => b.name.replace('丹韻・', '「') + (/^pf_/.test(b.id) ? '」' : '：') + b.desc + '（剩 ' + left(b.t) + '）').join('；') } : null; });

XX.pills = { MUL, BK, BD, BRK, BRK_MAX, bonuses, bonusOf, bonusName, rollBonus, lines, mul, buff, after, brk, info, isBrk, use: useMode, setUse: m => XX.craft && XX.craft.setUseMode(m) };
