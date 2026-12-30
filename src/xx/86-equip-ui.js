// 86-equip-ui.js — 行囊・裝備頁（道具另頁，見 86-d-item-page.js；直接開啟用 XX.equipUi.open()）
// Layout: 戰力 on top; equipment slots left (頭 身 下 腳) and right (騎 武 飾 法器 令) around the hero figure;
// a detail strip for the selected piece; the carried equipment below, filtered by category.
// Works on top of XX.townLife (items, bag counts, equip / useItem). Slots that have no item type yet show as 未得.
const XX = window.XX;
const TL = XX.townLife;
if (!TL || !TL.items) return;
const D = document, ITEMS = TL.items, PL = XX.player;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---- slot model: key → { ch, label, gear (townLife gear slot or null) } ----
const LEFT = [['head', '頭', '頭冠'], ['body', '身', '衣袍'], ['legs', '下', '下裳'], ['feet', '腳', '鞋履']];
const RIGHT = [['mount', '騎', '坐騎'], ['weapon', '武', '兵器'], ['jewel', '飾', '佩飾'], ['artifact', '法器', '法器'], ['token', '令', '令牌']];
const GEAR_OF = { head: 'head', body: 'robe', legs: 'legs', feet: 'feet', mount: 'mount', weapon: 'blade', jewel: 'jewel', artifact: 'offhand', token: 'token' };
const TOKENS = ['token', 'letter'];               // carried 令 / 薦書 shown in the 令 slot (display only)
const EL_COL = { physical: '#d9cfb8', metal: '#f0d27a', wood: '#7fd68f', water: '#6fb8f0', fire: '#f08a5a', earth: '#d8a868', lightning: '#b99cf2', ice: '#a8e4f4', poison_yin: '#9ed873', holy_zen: '#f4e3a0' };

const elCol = e => EL_COL[e] || (XX.gearGen && XX.gearGen.ELS[e] ? XX.gearGen.ELS[e].col : '');
const elName = e => (XX.gearGen && XX.gearGen.ELS[e] ? XX.gearGen.ELS[e].n : '');
function meta(id) { try { return XX.craft && XX.craft.gearMeta ? XX.craft.gearMeta(id) : null; } catch (e) { return null; } }
function nameOf(id) {
  const it = ITEMS[id]; if (!it) return id;
  const m = meta(id);
  if (it.gen) return it.name;                      // generated names already carry grade, elements and +N
  return (m && m.qualLabel && m.qualTier > 0 ? '[' + m.qualLabel + ']' : '') + it.name + (m && m.up > 0 ? ' +' + m.up : '');
}
const MOD_N = { crit: '暴擊', hpRegen: '氣血回復', mpRegen: '內力回復', atk: '雙攻', def: '雙防', statusChance: '異常機率', atkSpd: '攻速', move: '移速', lifesteal: '吸血', heal: '治療', pen: '破防', dmg: '增傷', dmgMelee: '近戰增傷', critDmg: '暴傷', projSpeed: '彈速', dmgRanged: '遠程增傷', cdr: '冷卻縮減', dmgMartial: '武道增傷', dmgSpell: '術法增傷', shield: '護盾', statusRes: '異常抗性', dr: '減傷', ccDur: '受控時間', exp: '修為', mp: '內力上限', hp: '氣血上限', allStat: '全屬性', radius: '範圍', dmgSword: '劍招增傷', dmgDot: '持續傷害', dodge: '閃避' };
const GRADE_COL = ['#b8b0a0', '#d8b45a', '#9b7ae0', '#e0604a', '#f4d47a'];
const GRADE_LT = ['#ded5c2', '#ecca78', '#c9b2ff', '#ffa48c', '#ffe49a'];        // the same on a dark ground
const GRADE_TX = ['#5a4a36', '#9a7420', '#6a48b0', '#b23a28', '#a8781a'];
function statLines(it) {
  const o = [];
  if (it.atk) o.push('外功 +' + it.atk);
  if (it.spellAtk || it.spellAtkFlat) o.push('法攻 +' + (it.spellAtk || it.spellAtkFlat));
  if (it.hp) o.push('氣血 +' + it.hp);
  if (it.pdef) o.push('外防 +' + it.pdef);
  if (it.crit) o.push('暴擊 +' + it.crit + '%');
  if (it.cdr) o.push('冷卻 −' + it.cdr + '%');
  if (it.critDmg) o.push('暴傷 +' + it.critDmg + '%');
  if (it.move) o.push('移速 +' + it.move + '%');
  if (it.dodge) o.push('閃避 +' + it.dodge + '%');
  if (it.mods) {                                   // [equip v6] affix lines are shown on their own (afxHTML); the rest = element / 器靈
    const rest = Object.assign({}, it.mods); for (const l of it.lines || []) rest[l.m] = r1((rest[l.m] || 0) - l.v);
    for (const k in rest) if (Math.abs(rest[k]) > .05) o.push((MOD_N[k] || k) + ' ' + (rest[k] > 0 ? '+' : '') + rest[k] + (k === 'shield' ? '' : '%'));
  }
  return o;
}
// [equip v6] Diablo-style affix lines (value + roll range; ★ = top 10 % roll) and the 套裝 this piece belongs to
const pctU = m => m === 'shield' ? '' : '%';
function sockHTML(it) {
  if (!it || !(it.sockets > 0)) return '';
  return '<div class="sk">妖核孔 ' + it.cores.map(c => c ? '<b class="t' + (c.tier | 0) + '">◆' + esc(c.name) + '</b>' : '<b class="e">◇空</b>').join('') + '</div>';
}
function afxHTML(it) {
  if (!it || !it.lines || !it.lines.length) return sockHTML(it);
  const sg = v => (v >= 0 ? '+' : '−') + Math.abs(v), rg = l => l.lo < 0 ? Math.abs(l.lo) + '–' + Math.abs(l.hi) : l.lo + '–' + l.hi, grp = [];
  for (const l of it.lines) { const g = grp[grp.length - 1]; if (g && g.n === l.n) g.ls.push(l); else grp.push({ n: l.n, leg: l.leg, ls: [l] }); }   // one affix = one line
  return '<div class="afx">' + grp.map(g => '<i class="' + (g.ls[0].core ? 'co' : g.leg ? 'lg' : 'af') + '">' + esc(g.n) + '：' + g.ls.map(l => esc(MOD_N[l.m] || l.m) + ' ' + sg(l.v) + pctU(l.m) +
    (l.core || l.px || l.lo === l.hi ? '' : '<small>（' + rg(l) + '）' + (l.f >= .9 ? '★' : '') + '</small>')).join('、') + '</i>').join('') + '</div>' + sockHTML(it);
}
function wornItems() { const g = TL.gear ? TL.gear() : {}; return Object.keys(g).map(k => g[k] && ITEMS[g[k].id]).filter(Boolean); }
function setHTML(it, all) {
  const G = XX.gearGen; if (!G || !G.sets) return '';
  let list = G.sets(wornItems());
  if (it) { if (!it.gen) return ''; const el = (it.els && it.els[0]) || 'none', key = it.grade + ':' + el; list = list.filter(s => s.key === key);
    if (!list.length) return '<div class="set"><em>' + esc(G.SET_NAME[el] + '・' + G.GRADES[it.grade].n) + '套</em><small>（同品階同屬性 2 件起生效）</small></div>'; }
  if (!it && !all) return list.map(s => '<div class="set"><em style="color:' + s.col + '">' + esc(s.name) + '套 ' + s.n + ' 件</em>' +
    s.lines.filter(l => l.on).map(l => esc(MOD_N[l.m] || l.m) + ' +' + l.v + pctU(l.m)).join('・') + '</div>').join('');
  if (!list.length) return all ? '<div class="set"><small>套裝：同品階、同屬性的裝備 2 件起生效（2 件 1 條・3 件 2 條・4 件 5 條，其後每件 +1 條）</small></div>' : '';
  return list.map(s => '<div class="set"><em style="color:' + s.col + '">' + esc(s.name) + '套</em>（' + s.n + ' 件）' +
    s.lines.map(l => '<i class="' + (l.on ? 'on' : 'off') + '">' + (l.on ? '' : '〔' + l.need + ' 件〕') + esc(MOD_N[l.m] || l.m) + ' +' + l.v + pctU(l.m) + '</i>').join('') + '</div>').join('');
}
// [equip v5] numeric stat vector (label → value, unit) for comparisons
function statVec(it) {
  const v = {}; if (!it) return v;
  const put = (k, n, u) => { if (n) v[k] = { n: (v[k] ? v[k].n : 0) + +n, u }; };
  put('外功', it.atk, ''); put('法攻', it.spellAtk || it.spellAtkFlat, ''); put('氣血', it.hp, ''); put('外防', it.pdef, '');
  put('暴擊', it.crit, '%'); put('冷卻', it.cdr, '%'); put('暴傷', it.critDmg, '%'); put('移速', it.move, '%'); put('閃避', it.dodge, '%');
  if (it.mods) for (const k in it.mods) put(MOD_N[k] || k, it.mods[k], k === 'shield' ? '' : '%');
  return v;
}
const r1 = n => Math.round(n * 10) / 10;
function compareLines(id) {
  const it = ITEMS[id], gs = it && TL.gearSlotOf(it); if (!gs) return [];
  const g = TL.gear ? TL.gear() : {}, cur = g[gs] && g[gs].id;
  if (cur === id) return [];
  const a = statVec(cur && ITEMS[cur]), b = statVec(it), out = [];
  for (const k of new Set(Object.keys(a).concat(Object.keys(b)))) {
    const d = r1((b[k] ? b[k].n : 0) - (a[k] ? a[k].n : 0)); if (!d) continue;
    out.push({ k, d, u: (b[k] || a[k]).u, good: k === MOD_N.ccDur ? d < 0 : d > 0 });      // 受控時間越短越好
  }
  return out.sort((x, y) => y.good - x.good);
}
const cmpHTML = id => { const c = compareLines(id); return c.length ? '<span class="cmp">較裝備中：' + c.map(x => '<em class="' + (x.good ? 'up' : 'dn') + '">' + esc(x.k) + (x.d > 0 ? ' ▲' : ' ▼') + Math.abs(x.d) + x.u + '</em>').join('') + '</span>' : ''; };
function power() {
  const p = PL || {};
  const crit = +p.crit || 0;
  return Math.round((p.atk || 0) * 2 + (p.matk || 0) * 2 + (p.def || 0) * 3 + (p.mdef || 0) * 3 + (p.hpMax || 0) * .3 + (p.mpMax || 0) * .2 + (crit > 1 ? crit : crit * 100) * 12 + (p.lv || 1) * 25);
}
function equippedId(slot) {
  const g = GEAR_OF[slot]; const gear = TL.gear ? TL.gear() : null;
  if (g && gear && gear[g]) return gear[g].id;
  if (slot === 'token') { for (const t of TOKENS) if (TL.has(t)) return t; }
  return null;
}

// ---- DOM ----
let el = null, open = false, sel = null, msg = '', lastPow = -1, flt = 'all', fltAuto = false, sortBy = 'grade', tip = null;
// [equip v7] 武防 filter by category: 頭 上物 下身 鞋 法器 介子 劍 刀 拳套 棍 (+ 奇門 騎 令), shared with the 煉器閣
const FLT = (XX.gearGen && XX.gearGen.UI_CATS) || [];
const catOf = it => (XX.gearGen && XX.gearGen.catOf ? XX.gearGen.catOf(it) : null);
// 點左邊的裝備格 → 右邊清單跳到同一類。兵器格看手上那把是哪一類；空手就看包裡有哪一類
function slotCat(k) { const id = equippedId(k), c = id && ITEMS[id] ? catOf(ITEMS[id]) : null; if (c && FLT.some(f => f[0] === c)) return c; if (k !== 'weapon') return FLT.some(f => f[0] === k) ? k : null; const bag = (TL.state && TL.state.bag) || {}, h = {}; for (const i in bag) if (bag[i] > 0 && ITEMS[i] && TL.gearSlotOf(ITEMS[i])) h[catOf(ITEMS[i])] = 1; return ['sword', 'sabre', 'fist', 'pole', 'exotic'].find(q => h[q]) || 'sword'; }
const CSS = `
#xxEq{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 35%,rgba(10,8,6,0) 30%,rgba(10,8,6,.5) 80%)}
#xxEq.on{display:flex}
#xxEq .eq{position:relative;width:min(780px,100vw);height:min(760px,100vh);height:min(760px,100dvh);display:flex;flex-direction:column;background:linear-gradient(180deg,rgba(246,239,222,.92) 0,rgba(246,239,222,.15) 120px,rgba(246,239,222,0) 45%);color:#2a221a;border:1px solid #8a6a32;border-radius:6px;box-shadow:0 18px 60px rgba(0,0,0,.6);font-family:"Noto Serif TC","Songti TC",serif;overflow:hidden}
#xxEq .hd{display:flex;align-items:center;gap:12px;padding:12px 16px 6px}
#xxEq .seal{width:40px;height:40px;flex:none;display:flex;align-items:center;justify-content:center;background:#a8322a;color:#fbe9d0;font:700 24px/1 "Kaiti TC","STKaiti","KaiTi",serif;border-radius:4px;box-shadow:inset 0 0 0 2px rgba(255,230,200,.35)}
#xxEq .ttl{font:700 22px/1 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.3em}
#xxEq .cur{margin-left:auto;font-size:13px;color:#7a5a2a;letter-spacing:.08em;white-space:nowrap}
#xxEq .x{width:36px;height:36px;border:0;background:none;font-size:24px;color:#5a4630;cursor:pointer}
#xxEq .pw{text-align:center;font:700 20px/1.2 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.2em;color:#a8322a;padding:2px 0 4px}
#xxEq .pw b{font-family:Georgia,serif;font-size:24px;letter-spacing:.04em;color:#7a2a20}
#xxEq .top{flex:none;min-height:44%;display:grid;grid-template-columns:auto 1fr auto;gap:10px;padding:4px 16px 8px;align-items:center}
#xxEq .bot{flex:1;min-height:0;display:flex;flex-direction:column;background:linear-gradient(170deg,#f6efde,#e6dbc2);border-top:1px solid #8a6a32;box-shadow:0 -8px 24px rgba(0,0,0,.25)}
#xxEq .pw{text-shadow:0 0 6px #fbf3e4,0 0 2px #fbf3e4}
#xxEq .col{display:flex;flex-direction:column;gap:8px;--p:var(--sp,64px)}
#xxEq .sl{position:relative;height:var(--sp,64px);display:flex;align-items:stretch;cursor:pointer;border-radius:5px}#xxEq .R .sl{flex-direction:row-reverse}
#xxEq .ic{position:relative;flex:none;width:var(--p);height:var(--p);border-radius:4px;background:#241a14;box-shadow:0 1px 4px rgba(20,12,6,.45)}
#xxEq .ic canvas{display:block}
#xxEq .ic .gl{position:absolute;inset:0;width:100%;height:100%}#xxEq .sl:not(.has) .ic{background-size:100% 100%}
#xxEq .sl .n{align-self:center;display:flex;flex-direction:row-reverse;gap:1px;padding:3px 3px;font:700 12.5px/1.08 "Kaiti TC","STKaiti","KaiTi",serif;color:var(--gt,#f3e7c9);background:linear-gradient(180deg,rgba(34,24,16,.88),rgba(24,16,11,.76));border-radius:0 3px 3px 0}#xxEq .sl .n i{width:1em;font-style:normal;word-break:break-all;text-align:center}
#xxEq .R .sl .n{border-radius:3px 0 0 3px}#xxEq .sl:not(.has) .n{color:#cdbb95;font-weight:400;background:rgba(28,20,14,.6)}
@media (hover:hover){#xxEq .sl:hover .ic,#xxEq .it:hover .ic{filter:brightness(1.14)}}
#xxEq .sl.sel,#xxEq .it.sel .ic{outline:2px solid #a8322a;outline-offset:2px}#xxEq .sl.sel{outline-color:#e0604a}
#xxEq .fig{position:relative;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;cursor:grab;touch-action:none}
#xxEq .fig.dn{cursor:grabbing}
#xxEq .fig .stg{flex:1;width:100%}
#xxEq .fig .lab{padding:3px 14px;border-radius:12px;background:rgba(20,15,10,.55);color:#fbf3e4;text-align:center}
#xxEq .fig .lab .rl{color:#ecd391}
#xxEq .fig .hint{font-size:10px;color:rgba(251,243,228,.8);margin-top:2px}
#xxEq .fig.flat{justify-content:center}
#xxEq .fig svg{height:250px;width:auto;filter:drop-shadow(0 6px 10px rgba(60,40,20,.35))}
#xxEq .fig .nm{font:700 17px/1.3 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.2em;margin-top:4px}
#xxEq .fig .rl{white-space:nowrap;font-size:12px;color:#7a5a2a;letter-spacing:.12em}
#xxEq .dt{flex:none;margin:6px 16px 0;min-height:88px;max-height:170px;padding:8px 12px;border-top:1px solid rgba(110,84,40,.35);border-bottom:1px solid rgba(110,84,40,.35);display:flex;gap:12px}
#xxEq .dt .ic{--p:72px}#xxEq .dt .ac{flex:none;display:flex;flex-direction:column;gap:6px}
#xxEq .dt .tx{flex:1;min-width:0;overflow-y:auto;overscroll-behavior:contain;font-size:13px;line-height:1.55}
#xxEq .dt .tx b{font-size:15px;color:#7a2a20}
#xxEq .dt .tx i{font-style:normal;color:#2f6a4a;margin-right:10px}
#xxEq .dt .tx .ms{color:#a8322a}
#xxEq .bt{flex:none;padding:8px 18px;border:1px solid #8a6a32;border-radius:4px;background:linear-gradient(#f8efd8,#e4d2a8);font:700 14px/1 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.2em;color:#3a2a18;cursor:pointer}
#xxEq .bt.pri{background:linear-gradient(#c24a3a,#8e2c22);color:#fbe9d0;border-color:#6a1e16}
#xxEq .grid{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:grid;grid-template-columns:repeat(auto-fill,minmax(calc(var(--gp,64px) + 6px),1fr));gap:9px 6px;align-content:start;padding:8px 16px 16px;--p:var(--gp,64px)}
#xxEq .it{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;cursor:pointer}
#xxEq .it .n{max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:11px;line-height:1.25;color:var(--gt,#4a3a28)}
#xxEq .ic>:is(.eqd,.sp,.bt2,.up,.so){position:absolute;pointer-events:none}
#xxEq .ic .tl{position:absolute;left:3px;top:3px;display:flex;flex-direction:column;gap:2px;pointer-events:none}
#xxEq .ic .tl b{display:block;width:15px;height:15px;border-radius:3px;font:700 10px/15px "Noto Serif TC","Songti TC",serif;text-align:center;color:#fff3e0;box-shadow:0 0 0 1px rgba(18,10,6,.75)}
#xxEq .ic .eqd{background:#a8322a}#xxEq .ic .sp{background:#2f6a4a}
#xxEq .ic .tl .lk{background:#8a6420}#xxEq .ic .tl .be{height:13px;background:none;box-shadow:none}#xxEq .be svg{display:block;width:15px;height:13px}
#xxEq .ic .up{right:4px;bottom:3px;font:700 12px/1 Georgia,serif;color:#ffe9a8;text-shadow:0 0 2px #140b06,0 0 2px #140b06,0 1px 2px #140b06,0 0 4px #140b06}
#xxEq .ic .so{left:4px;bottom:4px;display:flex;gap:3px;padding:3px;border-radius:4px;background:rgba(16,10,7,.7)}
#xxEq .ic .so i{width:5px;height:5px;transform:rotate(45deg);box-shadow:0 0 0 1px #c9a878}#xxEq .so .t0{background:#9ccb6a}#xxEq .so .t1{background:#c48af0}#xxEq .so .t2{background:#ffa25c}#xxEq .so .t3{background:#ff6a58}
#xxEq .none{grid-column:1/-1;text-align:center;color:#8a7458;padding:20px 0}
#xxEq .afx i.co,#xxEqTip .afx i.co{color:#c0392b}#xxEqTip .afx i.co{color:#ff9b6a}
#xxEq .sk,#xxEqTip .sk{margin-top:3px;font-size:12px}#xxEq .sk b,#xxEqTip .sk b{font-weight:400;margin-left:6px}
#xxEq .sk b.e,#xxEqTip .sk b.e{opacity:.6}#xxEq .sk b.t0{color:#6a7f3a}#xxEq .sk b.t1{color:#7a3ab0}#xxEq .sk b.t2{color:#c0602a}#xxEq .sk b.t3{color:#c0392b}
#xxEqTip .sk b.t0{color:#b5d58a}#xxEqTip .sk b.t1{color:#d4a2ff}#xxEqTip .sk b.t2{color:#ffb27a}#xxEqTip .sk b.t3{color:#ff8a7a}
#xxEq .flt{display:flex;gap:4px;padding:0 16px 4px;flex-wrap:wrap;align-items:center}
#xxEq .flt button{padding:3px 9px;border:1px solid #b89a62;border-radius:10px;background:rgba(255,250,236,.55);font:12px/1.2 inherit;color:#6a5234;cursor:pointer}
#xxEq .flt button.on{background:#7a2a20;color:#fbe9d0;border-color:#6a1e16}
#xxEq .flt .so{margin-left:auto}#xxEq .flt button.z:not(.on){opacity:.45}
#xxEq .dt .cmp{display:block;margin-top:2px;font-size:12px}
#xxEq .cmp em,#xxEqTip .cmp em{font-style:normal;margin-right:8px}
#xxEq .cmp .up,#xxEqTip .cmp .up{color:#2f8a4a}#xxEq .cmp .dn,#xxEqTip .cmp .dn{color:#b23a28}
#xxEqTip{position:fixed;z-index:61;pointer-events:none;max-width:280px;padding:9px 12px;border-radius:6px;background:rgba(24,18,12,.95);border:1px solid var(--gc,#8a6a32);box-shadow:0 8px 24px rgba(0,0,0,.5);color:#efe4cc;font:12px/1.55 "Noto Serif TC","Songti TC",serif;display:none}
#xxEqTip.on{display:block}#xxEqTip>.xx-gi{float:left;margin:0 10px 4px 0}#xxEqTip :is(.afx,.set,.cmp){clear:left}
#xxEqTip .afx i,#xxEq .afx i{display:block;font-style:normal;color:#7fb5ff}#xxEqTip .afx i.lg,#xxEq .afx i.lg{color:#f0a050}
#xxEq .afx i{color:#2f5fae}#xxEq .afx i.lg{color:#b8621c}#xxEqTip .afx small,#xxEq .afx small{opacity:.7;margin-left:2px}
#xxEqTip .set,#xxEq .set{margin-top:4px;padding-top:3px;border-top:1px dashed rgba(201,163,82,.45)}
#xxEqTip .set em,#xxEq .set em{font-style:normal;font-weight:700;margin-right:4px}#xxEqTip .set i,#xxEq .set i{display:block;font-style:normal}
#xxEqTip .set i.on{color:#9fe0a0}#xxEqTip .set i.off{color:#8a7f6a}#xxEq .set i.on{color:#2f7a3a}#xxEq .set i.off{color:#9a8f7a}
#xxEq .pw .sets{font:12px/1.45 "Noto Serif TC",serif;letter-spacing:0;color:#4a3a26;text-shadow:none;max-width:560px;margin:2px auto 0;text-align:left}
#xxEq .pw .sets .set{margin:1px 0 0;padding:1px 8px;border-top:0;background:rgba(251,243,228,.82);border-radius:4px;display:block;text-align:center}
#xxEqTip b{display:block;font-size:14px;color:var(--gc,#f3dfb0);margin-bottom:2px}
#xxEqTip .ds{color:#bfb29a}#xxEqTip i{font-style:normal;color:#9fe0b4;margin-right:8px;display:inline-block}
#xxEqTip .sp{color:#9fe0b4}#xxEqTip .cmp{display:block;margin-top:4px;border-top:1px solid rgba(255,255,255,.12);padding-top:4px}
#xxEqTip .cmp .up{color:#7de3a2}#xxEqTip .cmp .dn{color:#f08a8a}
/* filter chips: one scrolling row, the sort button pinned at the right */
#xxEq .flt{flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;scrollbar-width:none}#xxEq .flt::-webkit-scrollbar{display:none}
#xxEq .flt button{flex:none;white-space:nowrap}
#xxEq .flt .so{position:sticky;right:0;background-color:#f3ead6}
@media (hover:none),(max-width:560px),(max-height:540px){      /* the chip looks as before, but answers to a finger on 44 px */
  #xxEq .flt{gap:0;padding-top:0;padding-bottom:0}#xxEq .flt button,#xxEq .flt button.on{height:44px;padding:0 10px;border:solid transparent;border-width:8px 2px;border-radius:12px;background-clip:padding-box}
  #xxEq .flt button:not(.on){box-shadow:none;background-color:rgba(190,160,104,.24)}#xxEq .flt .so,#xxEq .flt .so:not(.on){background:linear-gradient(#dfd0ab,#dfd0ab) padding-box,#f1e8d3 border-box;border-radius:0}
  #xxEq .xx-sw button{height:44px}#xxEq .x{width:44px;height:44px}
}
@media (max-width:560px){
  #xxEq .eq{border-radius:0;border:0;height:100vh;height:100dvh}#xxEq .hd{gap:8px;padding:6px 6px 4px 10px}#xxEq .xx-sw button{min-width:62px;padding:0 8px}
  #xxEq .top{padding:0 8px 4px;gap:4px}#xxEq .col{gap:4px}#xxEq .fig svg{height:190px}#xxEq .sl .n{font-size:10.5px;padding:2px}#xxEq .top{min-height:38%}
  #xxEq .flt{padding-left:8px;padding-right:0}#xxEq .grid{padding:4px 8px 14px}
  #xxEq .dt{margin:0 8px;padding:6px 4px;max-height:25vh;font-size:12px;gap:4px 8px;display:grid;grid-template:minmax(0,1fr) auto/auto minmax(0,1fr)}#xxEq .dt .tx{font-size:12px;line-height:1.45}#xxEq .dt .tx b{font-size:14px}#xxEq .dt .cmp{font-size:11px}
  #xxEq .dt .ic{--p:48px}#xxEq .dt .ac{grid-column:1/-1;flex-direction:row}#xxEq .dt .bt{flex:1;height:44px;padding:0 8px}
}
/* wide screens: character on the left, detail + bag on the right at full height */
@media (min-width:900px) and (min-height:521px){
  #xxEq .eq{width:min(1240px,96vw);height:min(820px,94vh);height:min(820px,94dvh);display:grid;grid-template-columns:minmax(420px,42%) minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr);
    background:linear-gradient(90deg,rgba(246,239,222,.26) 0,rgba(246,239,222,.04) 24%,rgba(246,239,222,0) 44%)}
  #xxEq .hd{grid-column:1/-1;grid-row:1;background:linear-gradient(180deg,rgba(246,239,222,.92),rgba(246,239,222,.6))}
  #xxEq .pw{grid-column:1;grid-row:2}
  #xxEq .top{grid-column:1;grid-row:3;min-height:0;height:100%}
  #xxEq .fig svg{height:320px}
  #xxEq .bot{grid-column:2;grid-row:2/4;min-width:0;min-height:0;border-top:0;border-left:1px solid #8a6a32;box-shadow:-8px 0 24px rgba(0,0,0,.25);border-radius:0 0 6px 0}
  #xxEq .dt{min-height:102px;max-height:200px;margin:10px 14px 0}
  #xxEq .flt{padding:10px 14px 6px;flex-wrap:wrap}#xxEq .grid{padding:6px 14px 16px}
  #xxEq .pw .sets{max-width:420px}
}
@media (max-width:899px) and (min-height:521px){
  #xxEq .top{min-height:34%}
}
/* 頁籤（與道具頁共用 .xx-sw） */
#xxEq .xx-sw{background:#33261b}
/* 手機橫向：左為人物與裝備欄，右為說明與清單 */
@media (max-height:540px) and (min-width:641px){
  #xxEq .eq{width:100vw;height:100vh;height:100dvh;border:0;border-radius:0;display:grid;grid-template-columns:minmax(0,46%) minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr);background:linear-gradient(90deg,rgba(246,239,222,.26),rgba(246,239,222,.04) 24%,rgba(246,239,222,0) 46%)}
  #xxEq .hd{grid-column:1/-1;padding:5px calc(12px + env(safe-area-inset-right,0px)) 5px calc(12px + env(safe-area-inset-left,0px));background:linear-gradient(180deg,rgba(246,239,222,.94),rgba(246,239,222,.7))}
  #xxEq .x{width:44px;height:44px}#xxEq .xx-sw button{min-width:56px;padding:0 8px;font-size:15px}
  #xxEq .pw{grid-column:1;font-size:15px;padding:2px 0}#xxEq .pw b{font-size:18px}#xxEq .pw .sets{display:none}
  #xxEq .top{grid-column:1;min-height:0;height:100%;padding:0 8px 6px calc(10px + env(safe-area-inset-left,0px));gap:4px}
  #xxEq .col{gap:4px}#xxEq .sl .n{font-size:10px;padding:1px 2px}
  #xxEq .fig{min-height:0}#xxEq .fig svg{height:150px}#xxEq .fig .nm{font-size:14px}#xxEq .fig .rl{font-size:11px;letter-spacing:0}#xxEq .fig .lab{padding:3px 10px}
  #xxEq .bot{grid-column:2;grid-row:2/4;min-width:0;border-top:0;border-left:1px solid #8a6a32;padding-right:env(safe-area-inset-right,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
  #xxEq .dt{min-height:56px;max-height:42vh;margin:4px 10px 0;padding:5px 4px;gap:8px}#xxEq .dt .tx{font-size:12px;line-height:1.45}#xxEq .dt .ic{--p:48px}#xxEq .dt .ac{gap:3px}#xxEq .dt .bt{padding:0 12px;height:44px;letter-spacing:.1em}#xxEq .dt .ac:has(.bt:nth-child(4)){display:grid;grid-template-columns:1fr 1fr;align-content:start}
  #xxEq .flt{flex:none;padding:0 10px}#xxEq .flt .so{order:-1;margin-left:0;right:auto;left:0}#xxEq .grid{padding:3px 10px 10px}
}
`;
const FIG = (robe, weapon) => `<svg viewBox="0 0 120 260" aria-hidden="true">
  <defs><linearGradient id="xxEqRobe" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${robe}" stop-opacity=".95"/><stop offset="1" stop-color="${robe}" stop-opacity=".55"/></linearGradient></defs>
  <ellipse cx="60" cy="250" rx="42" ry="7" fill="rgba(60,40,20,.18)"/>
  <path d="M60 18c-11 0-18 8-18 19 0 9 5 16 11 19l-1 6h16l-1-6c6-3 11-10 11-19 0-11-7-19-18-19z" fill="#3a2a1c"/>
  <path d="M42 30c2-14 34-14 36 0-6-6-30-6-36 0z" fill="#1d150d"/>
  <path d="M38 70c6-6 38-6 44 0l12 70-8 4 4 100H30l4-100-8-4z" fill="url(#xxEqRobe)" stroke="#3a2a1c" stroke-width="1.2"/>
  <path d="M60 66l-10 40h20z" fill="rgba(255,250,236,.55)"/>
  <path d="M40 120h40" stroke="#7a2a20" stroke-width="5"/>
  <path d="M26 140c-8 20-10 40-6 60M94 140c8 20 10 40 6 60" stroke="${robe}" stroke-opacity=".5" stroke-width="5" fill="none" stroke-linecap="round"/>
  ${weapon ? '<path d="M100 60l-6 150" stroke="#c9a352" stroke-width="3"/><path d="M92 200h12" stroke="#5a4630" stroke-width="5"/>' : ''}
</svg>`;

function ensure() {
  if (el) return el;
  const st = D.createElement('style'); st.textContent = CSS; D.head.appendChild(st);
  el = D.createElement('div'); el.id = 'xxEq';
  el.innerHTML = '<div class="eq" role="dialog" aria-label="行囊・裝備"><div class="hd">' + (XX.itemPage ? XX.itemPage.swHTML('gear') : '<span class="seal">囊</span><span class="ttl">裝備</span>') + '<span class="cur"></span><button class="x" type="button" aria-label="關閉">×</button></div>' +
    '<div class="pw"></div><div class="top"><div class="col L"></div><div class="fig"></div><div class="col R"></div></div>' +
    '<div class="bot"><div class="dt"></div><div class="flt"></div><div class="grid"></div></div></div>';
  D.body.appendChild(el);
  for (const t of ['pointerdown', 'mousedown', 'click', 'dblclick', 'contextmenu', 'wheel', 'touchstart'])
    el.addEventListener(t, e => { e.stopPropagation(); if (t === 'contextmenu') e.preventDefault(); }, { passive: t === 'wheel' || t === 'touchstart' });
  el.addEventListener('click', e => {
    const t = e.target.closest ? e.target.closest('[data-a]') : null;
    if (e.target === el) { close(); return; }
    if (!t) return;
    const a = t.dataset.a, v = t.dataset.v;
    if (a === 'close') close();
    else if (a === 'page') { if (v === 'item') { close(); XX.itemPage.open(); } }
    else if (a === 'slot') { sel = { slot: v }; msg = ''; const c = slotCat(v); if (c && c !== flt && !XX.padSelecting) { flt = c; fltAuto = true; el.querySelector('.grid').scrollTop = 0; } render(); const on = el.querySelector('.flt .on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' }); }
    else if (a === 'item') { sel = { id: v }; msg = ''; render(); }
    else if (a === 'act') act(v);
    else if (a === 'flt') { flt = v; fltAuto = false; el.querySelector('.grid').scrollTop = 0; render(); }
    else if (a === 'sort') { sortBy = sortBy === 'grade' ? 'slot' : 'grade'; render(); }
  });
  // [equip v5] hover card (mouse only): full name in grade colour, stats, description, comparison with what is worn
  tip = D.createElement('div'); tip.id = 'xxEqTip'; D.body.appendChild(tip);
  const fine = () => !(matchMedia && matchMedia('(hover: none)').matches) && !D.body.classList.contains('touch');
  el.addEventListener('mouseover', e => {
    const t = e.target.closest ? e.target.closest('[data-tip]') : null;
    if (!t || !fine()) { tip.classList.remove('on'); return; }
    const id = t.dataset.tip, it = ITEMS[id]; if (!it) { tip.classList.remove('on'); return; }
    tip.style.setProperty('--gc', it.gen ? GRADE_COL[it.grade] : '#c9a352');
    const sl = statLines(it), worn = (() => { const gs = TL.gearSlotOf(it), g = TL.gear ? TL.gear() : {}; return gs && g[gs] && g[gs].id === id; })();
    tip.innerHTML = (TL.gearSlotOf(it) ? pic(id, 56) : '') + '<b>' + esc(nameOf(id)) + '</b>' + (it.spirit ? '<div class="sp">器靈「' + esc(it.spirit.n) + '」' + esc(it.spirit.label) + ' Lv' + it.spirit.lv + '</div>' : '') +
      (sl.length ? '<div>' + sl.map(x => '<i>' + esc(x) + '</i>').join('') + '</div>' : '') + afxHTML(it) + setHTML(it) + '<div class="ds">' + esc(it.desc || '') + '</div>' +
      (worn ? '<div class="ds">（裝備中）</div>' : cmpHTML(id));
    tip.classList.add('on'); placeTip(e);
  });
  el.addEventListener('mousemove', e => { if (tip.classList.contains('on')) placeTip(e); });
  el.addEventListener('mouseleave', () => tip.classList.remove('on'));
  el.querySelector('.x').dataset.a = 'close';
  return el;
}
function placeTip(e) {
  const W = innerWidth, H = innerHeight, r = tip.getBoundingClientRect();
  let x = e.clientX + 16, y = e.clientY + 14;
  if (x + r.width > W - 6) x = e.clientX - r.width - 12;
  if (y + r.height > H - 6) y = Math.max(6, H - r.height - 6);
  tip.style.left = Math.max(6, x) + 'px'; tip.style.top = y + 'px';
}
// ---- pictures: worn pieces and the detail at once, the grid as its cells come into view (XX.itemPage.gearTag / gearFill) ----
const IP = XX.itemPage, pic = (id, px) => (XX.gearIcons ? XX.gearIcons.tag(id, px, { plate: true }) : '');
// empty slot: a quiet line drawing of what belongs there (48 × 48)
const LINE = {
  head: 'M10 31c1-9 5-14 9-16l5-6 5 6c4 2 8 7 9 16M8 31c10-5 22-5 32 0l-2 6c-9-4-19-4-28 0zM24 9v9M5 22l38-4M24 19l3 4-3 4-3-4z',
  body: 'M18 8 9 12 3 33l8 3 4-11-2 17c7 2 15 2 22 0l-2-17 4 11 8-3-6-21-9-4M18 8l6 13 6-13M24 21l-8 6M15 27h18M15 30h18',
  legs: 'M14 9h20v5H14zM14 14 8 41c10 3 22 3 32 0l-6-27M20 14l-3 28M24 14v29M28 14l3 28M31 11l7 9',
  feet: 'M13 8h13l1 16c4 4 9 5 14 5 4-1 4-5 1-6 5 0 6 8 1 12H12c-1-9 1-17 1-27zM11 35v5h32v-5M13 13h13M27 24c-4 3-9 3-13 1',
  mount: 'M12 42c0-9 2-16 9-22l1-9 5 5c6 2 9 8 13 15l-3 6c-6 1-9-2-12-4-1 4 1 6 3 9M21 20c-6 1-10 7-12 15M18 15c-5 1-9 5-11 10M30 22v1M36 34l3-1M26 31l11-7',
  weapon: 'M42 6 21 30M42 6l-3 9-16 17M42 6l-9 3-14 18M14 25l10 10M12 28c0 3-1 4 1 4M21 37c0-2 0-3 3-1M19 30l-9 9M16 33l-9 9M7 38l4 4-3 2-3-3z',
  jewel: 'M24 4v7M24 11a10 10 0 1 0 .1 0zM24 17a4 4 0 1 0 .1 0zM24 31v4M21 35h6l-1 4h-4zM22 39l-1 6M24 39v6M26 39l1 6',
  artifact: 'M22 5h4v4h-4zM24 9c5 0 7 3 7 6 0 4-3 5-3 7 6 2 9 6 9 11 0 6-6 10-13 10s-13-4-13-10c0-5 3-9 9-11 0-2-3-3-3-7 0-3 2-6 7-6zM19 22h10M31 21c5 1 8 5 7 10',
  token: 'M17 7c2-4 12-4 14 0 4 0 5 3 3 6v20l-10 6-10-6V13c-2-3-1-6 3-6zM19 15h10v15l-5 3-5-3zM24 39v6M22 41h4M24 19v7M21 22h6'
}, PLATE = {};
const glyph = k => '<svg class="gl" viewBox="0 0 48 48" aria-hidden="true"><g transform="translate(6 6) scale(.75)" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="' + LINE[k] + '" stroke="#120b08" stroke-width="4" opacity=".5"/><path d="' + LINE[k] + '" stroke="#b39a68" stroke-width="1.9" opacity=".72"/></g></svg>';
function emptyPlate(px) { const n = Math.round(px * Math.min(2, window.devicePixelRatio || 1)); try { return PLATE[n] || (PLATE[n] = 'url(' + XX.gearIcons.plate(n, { empty: true }).toDataURL() + ')'); } catch (e) { return 'none'; } }
const ARROW = '<svg viewBox="0 0 15 13" aria-hidden="true"><path d="M7.5 1 14 7.6h-3.6V12H4.6V7.6H1z" fill="#6fdc8c" stroke="#0f2a18" stroke-width="1.4" stroke-linejoin="round"/></svg>';
/** Marks on a cell. worn: 1 / 0; the arrow only when every line of the existing comparison is a gain. */
function marks(id, worn, up) {
  const it = ITEMS[id], m = meta(id), tl = (worn ? '<b class="eqd">裝</b>' : up ? '<b class="be">' + ARROW + '</b>' : '') + (it.spirit ? '<b class="sp">靈</b>' : '') + (XX.gearFuse && XX.gearFuse.locked(id) ? '<b class="lk">鎖</b>' : '');
  return (tl ? '<span class="tl">' + tl + '</span>' : '') + (it.sockets > 0 ? '<span class="so">' + it.cores.map(c => '<i' + (c ? ' class="t' + (c.tier | 0) + '"' : '') + '></i>').join('') + '</span>' : '') + (m && m.up > 0 ? '<span class="up">+' + m.up + '</span>' : '');
}
const better = id => { const c = compareLines(id); return c.length > 0 && c.every(x => x.good); };
const SIZE = { s: 64, g: 64, d: 72 };          // px of a slot, a grid cell, the picture in the detail strip
function sizes() {
  const W = innerWidth, H = innerHeight, low = H <= 540 && W > 560, big = W >= 1500 && H >= 850;
  SIZE.s = low ? Math.max(44, Math.min(52, Math.floor((H - 134) / 5))) : W <= 560 ? 50 : big ? 76 : 64; SIZE.g = low ? 52 : W <= 560 ? 56 : big ? 76 : 64; SIZE.d = low || W <= 560 ? 48 : 72;
  el.style.setProperty('--sp', SIZE.s + 'px'); el.style.setProperty('--gp', SIZE.g + 'px');
}
/** The name on the tablet beside a slot, top to bottom, long ones in two columns from the right. (Not writing-mode: some fallback fonts pile the characters up.) */
function up(t) { const L = Array.from(t), n = Math.ceil(L.length / 4), k = Math.ceil(L.length / n), o = []; for (let i = 0; i < L.length; i += k) o.push('<i>' + esc(L.slice(i, i + k).join('')) + '</i>'); return o.join(''); }
function slotHTML([k, ch, label]) {
  const id = equippedId(k), it = id && ITEMS[id], gear = it && TL.gearSlotOf(it), nm = it ? (it.gen ? it.short : it.name) : label;
  return '<div class="sl' + (it ? ' has' : '') + '" role="button" aria-label="' + esc(label + '：' + (it ? nameOf(id) : '空')) + '" data-a="slot" data-v="' + k + '"' + (it ? ' data-tip="' + esc(id) + '"' : ' title="' + esc(label) + '"') + (it && it.gen ? ' style="--gt:' + GRADE_LT[it.grade] + '"' : '') + '><span class="ic"' + (gear ? '' : ' style="background-image:' + emptyPlate(SIZE.s) + '"') + '>' +
    (gear ? pic(id, SIZE.s) + marks(id) : it && IP ? '<span style="position:absolute;inset:12%">' + IP.icon(id, Math.round(SIZE.s * .76)) + '</span>' : glyph(k)) + '</span><span class="n">' + up(nm) + '</span></div>';
}
function detailHTML() {
  let h = '', btn = '', pid = null;
  if (sel && sel.slot) {
    const all = LEFT.concat(RIGHT), row = all.find(r => r[0] === sel.slot), id = equippedId(sel.slot), it = id && ITEMS[id];
    if (it) {
      if (TL.gearSlotOf(it)) pid = id;
      h = '<b' + (it.gen ? ' style="color:' + GRADE_TX[it.grade] + '"' : '') + '>' + esc(nameOf(id)) + '</b>　<span>' + esc(row[2]) + '</span><br>' + statLines(it).map(s => '<i>' + esc(s) + '</i>').join('') + afxHTML(it) + setHTML(it) + '<br>' + esc(it.desc || '');
      if (GEAR_OF[sel.slot]) btn = (it.gen && XX.craft ? '<button class="bt" type="button" data-a="act" data-v="refine">煉器</button>' : '') + (it.sockets > 0 && XX.yaohe ? '<button class="bt" type="button" data-a="act" data-v="core">妖核</button>' : '') + '<button class="bt" type="button" data-a="act" data-v="unequip">卸下</button>';
    } else if (sel.slot === 'token') h = '<b>令牌</b><br>身上沒有令牌。問道牌、薦書等信物會顯示在此。';
    else h = '<b>' + esc(row[2]) + '</b><br>尚未裝備。在裝備清單中點選可裝備的器物；吳貨郎有賣凡品，靈品、玄品可在煉器坊鍛造。';
  } else if (sel && sel.id && ITEMS[sel.id] && TL.has(sel.id)) {
    const id = sel.id, it = ITEMS[id], gs = TL.gearSlotOf(it), gear = TL.gear ? TL.gear() : {}; pid = id;
    const eq = gs && gear[gs] && gear[gs].id === id;
    h = '<b' + (it.gen ? ' style="color:' + GRADE_TX[it.grade] + '"' : '') + '>' + esc(nameOf(id)) + '</b>' + (it.gen ? '' : '　×' + TL.has(id)) + '<br>' + statLines(it).map(s => '<i>' + esc(s) + '</i>').join('') + (statLines(it).length ? '<br>' : '') + (it.gen ? afxHTML(it) : '') + esc(it.desc || '') + (eq ? '' : cmpHTML(id));
    if (gs && it.gen && XX.craft) btn = '<button class="bt" type="button" data-a="act" data-v="refine">煉器</button>';
    if (gs && it.gen && XX.fuseUi) btn += '<button class="bt" type="button" data-a="act" data-v="fuse">三合</button>' + (eq ? '' : '<button class="bt" type="button" data-a="act" data-v="lock" title="上了鎖，就不會被合掉、拆掉、賣掉">' + (XX.gearFuse.locked(id) ? '解鎖' : '上鎖') + '</button>');
    if (it.sockets > 0 && XX.yaohe) btn += '<button class="bt" type="button" data-a="act" data-v="core">妖核</button>';
    if (gs) btn += eq ? '<button class="bt" type="button" data-a="act" data-v="unequip">卸下</button>' : '<button class="bt pri" type="button" data-a="act" data-v="use">裝備</button>';
  } else h = '點選裝備欄或物品查看詳情。';
  if (msg) h += '<br><span class="ms">' + esc(msg) + '</span>';
  return (pid ? '<span class="ic">' + pic(pid, SIZE.d) + '</span>' : '') + '<div class="tx">' + h + '</div>' + (btn ? '<div class="ac">' + btn + '</div>' : '');
}
function act(v) {
  try {
    if (v === 'refine') {   // [equip v4] jump to the 煉器閣 with this item selected
      const id = sel && sel.slot ? equippedId(sel.slot) : sel && sel.id;
      if (id && XX.craft && XX.craft.open) XX.hud.stove(() => { close(); XX.craft.open('enhance', id); });
      return;
    }
    if (v === 'core') {
      const id = sel && sel.slot ? equippedId(sel.slot) : sel && sel.id;
      if (id && XX.yaohe) XX.hud.stove(() => { close(); XX.yaohe.open(id); });
      return;
    }
    if (v === 'fuse') { const id = sel && sel.id; if (id && XX.fuseUi) XX.hud.stove(() => { close(); XX.fuseUi.open({ id, back: () => { openEq(); if (TL.has(id)) { sel = { id }; render(); } } }); }); return; }
    if (v === 'lock') { if (sel && sel.id) msg = XX.gearFuse.setLock(sel.id) ? '已上鎖：不會被合掉、拆掉、賣掉。' : '已解鎖。'; render(); return; }
    if (v === 'unequip') {
      let gs = sel && sel.slot ? GEAR_OF[sel.slot] : null;
      if (!gs && sel && sel.id) gs = TL.gearSlotOf(ITEMS[sel.id]);
      if (gs && TL.equip(gs, null)) msg = '已卸下。';
    } else if (v === 'use' && sel && sel.id) {
      const r = TL.useItem(sel.id);
      msg = typeof r === 'string' ? r : '';
      if (!msg) { const gs = TL.gearSlotOf(ITEMS[sel.id]); msg = gs ? '已裝備。' : '已使用。'; }
      if (!TL.has(sel.id)) sel = null;
    }
  } catch (e) { XX.logErr('equipUi.act', e); msg = '……'; }
  render();
}
/** Write a part only when its markup changed: a click on a piece then leaves the 100 pictures of the grid alone. */
const HAD = {};
function put(q, h) { if (HAD[q] === h) return false; HAD[q] = h; el.querySelector(q).innerHTML = h; return true; }
function render() {
  if (!el || !open) return;
  sizes();
  const coins = TL.coins ? TL.coins() : 0, stones = PL ? PL.stones | 0 : 0;
  el.querySelector('.cur').textContent = '銅錢 ' + coins + ' 文　靈石 ' + stones;
  lastPow = power();
  put('.pw', '戰力：<b>' + lastPow.toLocaleString() + '</b>' + '<div class="sets">' + setHTML(null, false) + '</div>');
  const ks = k => { const id = equippedId(k[0]); return slotHTML(k) + '<!--' + (id && XX.gearIcons ? XX.gearIcons.key(id) : '') + '-->'; };
  put('.L', LEFT.map(ks).join('')); put('.R', RIGHT.map(ks).join(''));
  const robe = equippedId('body'), robeCol = robe && ITEMS[robe] && ITEMS[robe].element ? elCol(ITEMS[robe].element) || '#e9e2d0' : '#e9e2d0';
  const realm = (PL.realm || '') + (PL.sub ? '・' + PL.sub : '');
  const fig = el.querySelector('.fig'), live = stageOk();
  fig.classList.toggle('flat', !live);
  put('.fig', (live ? '<div class="stg"></div>' : FIG(robeCol, !!equippedId('weapon'))) + '<div class="lab"><div class="nm">' + esc(PL.name || '無名') + '</div><div class="rl">' + esc(realm) + (PL.lv ? '　' + PL.lv + ' 級' : '') + '</div>' + (live ? '<div class="hint">拖曳旋轉</div>' : '') + '</div>');
  if (live) requestAnimationFrame(() => stage(false));
  if (put('.dt', detailHTML())) { const t = el.querySelector('.dt .tx'); if (t) t.scrollTop = 0; }
  const bag = (TL.state && TL.state.bag) || {}, list = [], gear = TL.gear ? TL.gear() : {}, slotCnt = {};
  for (const k in bag) {
    const it = ITEMS[k]; if (!it || !(bag[k] > 0) || !TL.gearSlotOf(it)) continue;
    const ct = catOf(it); if (ct) slotCnt[ct] = (slotCnt[ct] || 0) + 1;
    if (flt === 'all' || ct === flt) list.push(k);
  }
  // [equip v5] filter by slot, sort by 品階 / 類別 (worn first, then grade, then slot)
  put('.flt', '<button type="button" data-a="flt" data-v="all"' + (flt === 'all' ? ' class="on"' : '') + '>全部</button>' +
    FLT.map(([k, n]) => '<button type="button" data-a="flt" data-v="' + k + '" class="' + (flt === k ? 'on' : '') + (slotCnt[k] ? '' : ' z') + '">' + n + (slotCnt[k] ? ' ' + slotCnt[k] : '') + '</button>').join('') +
    '<button type="button" class="so" data-a="sort">' + (sortBy === 'grade' ? '依品階' : '依類別') + ' ⇅</button>');
  const worn = k => { const gs = TL.gearSlotOf(ITEMS[k]); return gs && gear[gs] && gear[gs].id === k ? 1 : 0; };
  const gr = k => (ITEMS[k].gen ? ITEMS[k].grade * 10 + (ITEMS[k].qual | 0) : -1);
  const so = k => FLT.findIndex(f => f[0] === catOf(ITEMS[k]));
  list.sort((a, b) => worn(b) - worn(a) || (sortBy === 'grade' ? gr(b) - gr(a) || so(a) - so(b) : so(a) - so(b) || gr(b) - gr(a)));
  const grid = el.querySelector('.grid'), nw = put('.grid', list.length ? list.map(k => {
    const it = ITEMS[k], eq = worn(k);
    return '<div class="it" role="button" aria-label="' + esc(nameOf(k) + (eq ? '（裝備中）' : '')) + '" data-a="item" data-v="' + esc(k) + '" data-tip="' + esc(k) + '"' + (it.gen ? ' style="--gt:' + GRADE_TX[it.grade] + '"' : '') + '>' +
      '<span class="ic">' + (IP ? IP.gearTag(k, SIZE.g) : pic(k, SIZE.g)) + marks(k, eq, !eq && better(k)) + '</span><span class="n">' + esc(it.gen ? it.short : it.name) + '</span></div>';
  }).join('') : '<div class="none">沒有此類裝備</div>');
  if (nw && IP) IP.gearFill(grid);
  const sk = sel ? sel.slot || sel.id : null; for (const e of el.querySelectorAll('.sl,.it')) e.classList.toggle('sel', !!sk && e.dataset.v === sk && (!!sel.slot === (e.dataset.a === 'slot')));
}
// ---- live 3D paper doll: the in-game hero, framed through the panel's centre by the stage camera ----
let prevState = 'play', yawOff = 0, yaw0 = null;
const stageOk = () => !!(XX.cam && XX.cam.stage && typeof S !== 'undefined' && S.player);
function stage(snap) {
  if (!open || !stageOk()) return;
  const fig = el.querySelector('.fig'); if (!fig) return;
  const r = fig.getBoundingClientRect(), W = innerWidth, H = innerHeight; if (!r.height) return;
  const P = S.player, hgt = HERO.height, lab = fig.querySelector('.lab'), lh = lab ? lab.offsetHeight : 30;
  const fov = 30, frac = Math.max(.12, (r.height - lh - 14) / H);
  const dist = Math.max(1.6, hgt * 1.18 / (frac * 2 * Math.tan(fov * Math.PI / 360)));
  const cx = (r.left + r.width / 2) / W * 2 - 1, cy = 1 - (r.top + (r.height - lh - 4) / 2) / H * 2;
  { const a = P.yaw + .25 + yawOff + .55, l = Math.hypot(1, .8), k = 1 - .2 * ((typeof L !== 'undefined' && L.night) || 0); HERO.light = { dir: [Math.sin(a) / l, .8 / l, Math.cos(a) / l], sun: [.95 * k, .93 * k, .92 * k], shade: [.77 * k, .76 * k, .81 * k] }; }      // key light from the camera side, as in 82: never a dark figure at night or against the sun
  XX.cam.stage({ focus: [P.x, P.y + hgt * .5, P.z], yaw: P.yaw + Math.PI + .25 + yawOff, pitch: -.32, dist, fov, sx: cx, sy: cy, snap: !!snap });
}
function unstage() { HERO.light = null; try { if (XX.cam && XX.cam.stage) { XX.cam.stage(null); if (XX.cam.snap) XX.cam.snap(); } } catch (e) { /* cam */ } }
function bindDrag() {
  let x0 = null, y0 = 0;
  el.addEventListener('pointerdown', e => { const f = e.target.closest && e.target.closest('.fig'); if (!f || !stageOk()) return; x0 = e.clientX; y0 = yawOff; f.classList.add('dn'); try { f.setPointerCapture(e.pointerId); } catch (er) { /* capture */ } });
  el.addEventListener('pointermove', e => { if (x0 == null) return; yawOff = y0 - (e.clientX - x0) * .012; stage(false); });
  const up = () => { if (x0 == null) return; x0 = null; const f = el.querySelector('.fig'); if (f) f.classList.remove('dn'); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  addEventListener('resize', () => { if (open) { render(); stage(true); } });
}
function openEq() {
  if (XX.state !== 'play' && XX.state !== 'paused') return false;
  const first = !el;
  ensure(); if (first) bindDrag();
  prevState = XX.state; open = true; yawOff = 0; yaw0 = null;
  try { if (stageOk() && XX.creator && XX.creator.openYaw && HERO.kind !== 'fallback') { yaw0 = S.player.yaw; const y = XX.creator.openYaw(); if (y != null) S.player.yaw = y; } } catch (e) { XX.logErr('equipUi.yaw', e); }      // 靠牆時把她轉向開闊的一側，鏡頭才不會進牆
  if (stageOk()) XX.setState('menu');       // the hero stands still and idles while being dressed
  el.classList.add('on'); D.body.classList.add('xh-modal');
  try { if (D.pointerLockElement && D.exitPointerLock) D.exitPointerLock(); } catch (e) { /* lock */ }
  if (fltAuto) { flt = 'all'; fltAuto = false; sel = null; }      // 上次是點裝備格跳過去的分類：重開回到全部
  msg = ''; render(); requestAnimationFrame(() => stage(true)); return true;
}
function close() { if (!open) return true; open = false; if (tip) tip.classList.remove('on'); if (yaw0 != null) { S.player.yaw = yaw0; yaw0 = null; } unstage(); if (XX.state === 'menu') XX.setState(prevState === 'paused' ? 'paused' : 'play'); if (el) el.classList.remove('on'); if (!D.querySelector('.xh-panel.on,#xhBook.on,#xhSheet.on')) D.body.classList.remove('xh-modal'); return true; }
function toggle(m) { if (open) return close(); if (m) msg = m; return openEq(); }

addEventListener('keydown', e => {
  if (!open) return;
  if (e.code === 'Escape' || (XX.keyMap.bag || []).includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); close(); }
}, true);
setInterval(() => { try { if (open && power() !== lastPow) render(); } catch (e) { /* ui */ } }, 500);
if (typeof XX.on === 'function') { XX.on('bagChanged', render); XX.on('equipChanged', render); XX.on('state', s => { if (open && s !== 'play' && s !== 'paused' && s !== 'menu') close(); }); }

// (the weapon in her hand follows the equipped blade's class: 51-hero-body.js, wantWeapon)
if (!XX.itemPage) TL.openBag = toggle;    // normally the 道具 page owns the 囊 button and the I key
XX.equipUi = { glyph, open: openEq, close, toggle, power, isOpen: () => open, compare: compareLines, stats: statLines, vec: statVec, afx: afxHTML, mods: MOD_N, unit: pctU };
