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
    (l.core ? '' : '<small>（' + rg(l) + '）' + (l.f >= .9 ? '★' : '') + '</small>')).join('、') + '</i>').join('') + '</div>' + sockHTML(it);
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
    out.push({ k, d, u: (b[k] || a[k]).u });
  }
  return out.sort((x, y) => (y.d > 0) - (x.d > 0));
}
const cmpHTML = id => { const c = compareLines(id); return c.length ? '<span class="cmp">較裝備中：' + c.map(x => '<em class="' + (x.d > 0 ? 'up' : 'dn') + '">' + esc(x.k) + (x.d > 0 ? ' ▲' : ' ▼') + Math.abs(x.d) + x.u + '</em>').join('') + '</span>' : ''; };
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
let el = null, open = false, sel = null, msg = '', lastPow = -1, flt = 'all', sortBy = 'grade', tip = null;
// [equip v7] 武防 filter by category: 頭 上物 下身 鞋 法器 介子 劍 刀 拳套 棍 (+ 奇門 騎 令), shared with the 煉器閣
const FLT = (XX.gearGen && XX.gearGen.UI_CATS) || [];
const catOf = it => (XX.gearGen && XX.gearGen.catOf ? XX.gearGen.catOf(it) : null);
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
#xxEq .col{display:flex;flex-direction:column;gap:8px}
#xxEq .sl{position:relative;width:64px;height:64px;border:1px solid #9a7a42;border-radius:6px;background:rgba(255,250,236,.65);display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;box-shadow:inset 0 0 0 2px rgba(255,255,255,.4);padding:2px}
#xxEq .sl .c{font:700 22px/1 "Kaiti TC","STKaiti","KaiTi",serif;color:#5a4630}
#xxEq .sl .n{font-size:10px;line-height:1.15;margin-top:3px;text-align:center;color:#6a5234;max-width:60px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#xxEq .sl.has{background:linear-gradient(160deg,#3a2c1c,#1d150d);border-color:var(--ec,#c9a352)}
#xxEq .sl.has .c{color:var(--ec,#ecd391);text-shadow:0 0 8px rgba(0,0,0,.6)}#xxEq .sl.has .n{color:#f3e7c9}
#xxEq .sl.na{opacity:.5;cursor:default}
#xxEq .sl.sel,#xxEq .it.sel{outline:2px solid #a8322a;outline-offset:2px}
#xxEq .fig{position:relative;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;cursor:grab;touch-action:none}
#xxEq .fig.dn{cursor:grabbing}
#xxEq .fig .stg{flex:1;width:100%}
#xxEq .fig .lab{padding:3px 14px;border-radius:12px;background:rgba(20,15,10,.55);color:#fbf3e4;text-align:center}
#xxEq .fig .lab .rl{color:#ecd391}
#xxEq .fig .hint{font-size:10px;color:rgba(251,243,228,.8);margin-top:2px}
#xxEq .fig.flat{justify-content:center}
#xxEq .fig svg{height:250px;width:auto;filter:drop-shadow(0 6px 10px rgba(60,40,20,.35))}
#xxEq .fig .nm{font:700 17px/1.3 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.2em;margin-top:4px}
#xxEq .fig .rl{font-size:12px;color:#7a5a2a;letter-spacing:.12em}
#xxEq .dt{margin:6px 16px 0;min-height:70px;max-height:170px;overflow-y:auto;padding:8px 12px;border-top:1px solid rgba(110,84,40,.35);border-bottom:1px solid rgba(110,84,40,.35);display:flex;gap:12px;align-items:flex-start}
#xxEq .dt .tx{flex:1;font-size:13px;line-height:1.55}
#xxEq .dt .tx b{font-size:15px;color:#7a2a20}
#xxEq .dt .tx i{font-style:normal;color:#2f6a4a;margin-right:10px}
#xxEq .dt .tx .ms{color:#a8322a}
#xxEq .bt{flex:none;padding:8px 18px;border:1px solid #8a6a32;border-radius:4px;background:linear-gradient(#f8efd8,#e4d2a8);font:700 14px/1 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.2em;color:#3a2a18;cursor:pointer}
#xxEq .bt.pri{background:linear-gradient(#c24a3a,#8e2c22);color:#fbe9d0;border-color:#6a1e16}
#xxEq .grid{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:grid;grid-template-columns:repeat(auto-fill,minmax(66px,1fr));gap:8px;align-content:start;padding:6px 16px 16px}
#xxEq .it{position:relative;aspect-ratio:1;border:1px solid #9a7a42;border-radius:6px;background:rgba(255,250,236,.7);display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;padding:3px}
#xxEq .it .c{font:700 22px/1 "Kaiti TC","STKaiti","KaiTi",serif;color:var(--ec,#5a4630)}
#xxEq .it.g{background:linear-gradient(160deg,#3a2c1c,#1d150d)}#xxEq .it.g .n{color:#f3e7c9}
#xxEq .it .n{font-size:10px;line-height:1.15;margin-top:3px;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#4a3a28}
#xxEq .it .q{position:absolute;right:3px;bottom:2px;font:700 10px/1 Georgia,serif;color:#7a5a2a}
#xxEq .it.g .q{color:#ecd391}
#xxEq .it .eqd{position:absolute;left:2px;top:2px;padding:0 3px;font-size:9px;line-height:13px;background:#a8322a;color:#fff;border-radius:3px}
#xxEq .it.gx{border:2px solid var(--gc,#9a7a42);box-shadow:0 0 8px var(--gc,transparent),inset 0 0 10px rgba(0,0,0,.5)}
#xxEq .it .el{position:absolute;right:2px;top:2px;padding:0 3px;font-size:9px;line-height:13px;border-radius:3px;background:rgba(0,0,0,.55);color:var(--ec,#fff)}
#xxEq .it.gx .q{font-family:inherit;font-size:9px;color:var(--gc,#ecd391)}
#xxEq .none{grid-column:1/-1;text-align:center;color:#8a7458;padding:20px 0}
#xxEq .sl.gx{border:2px solid var(--gc);box-shadow:0 0 10px var(--gc),inset 0 0 10px rgba(0,0,0,.5)}
#xxEq .sl .el,#xxEq .sl .up,#xxEq .it .up,#xxEq .sl .sp,#xxEq .it .sp{position:absolute;font-size:9px;line-height:13px;padding:0 3px;border-radius:3px}
#xxEq .sl .el{right:2px;top:2px;background:rgba(0,0,0,.55);color:var(--ec,#fff)}
#xxEq .sl .up,#xxEq .it .up{left:50%;bottom:-7px;transform:translateX(-50%);background:#3a2a18;border:1px solid #c9a352;color:#ffe28a;font-family:Georgia,serif;z-index:1}
#xxEq .sl .sp,#xxEq .it .sp{left:2px;top:2px;background:#2f6a4a;color:#e8ffe8}
#xxEq .it .eqd~.sp{top:16px}
#xxEq .it .so{position:absolute;left:3px;bottom:2px;font-size:9px;line-height:1;color:#ff9b6a;letter-spacing:-1px}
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
#xxEqTip.on{display:block}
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
@media (max-width:560px){#xxEq .flt{padding:0 8px 4px}#xxEq .dt{max-height:24vh;overflow-y:auto;font-size:12px;line-height:1.45}#xxEq .dt .tx b{font-size:14px}#xxEq .dt .cmp{font-size:11px}#xxEq .dt .bt{padding:7px 10px;letter-spacing:.1em}}
@media (max-width:560px){
  #xxEq .eq{border-radius:0;border:0;height:100vh;height:100dvh}
  #xxEq .top{padding:2px 8px 6px;gap:4px}
  #xxEq .sl{width:54px;height:54px}#xxEq .sl .c{font-size:19px}#xxEq .sl .n{font-size:9px;max-width:50px}
  #xxEq .col{gap:6px}#xxEq .top{min-height:46%}#xxEq .fig svg{height:190px}
  #xxEq .dt{margin:0 8px;padding:6px 6px}#xxEq .grid{padding:6px 8px 14px;grid-template-columns:repeat(auto-fill,minmax(58px,1fr))}
}
}
/* [bag v2] filter chips: one scrolling row (the sort button stays pinned at the right) */
#xxEq .flt{flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin;padding-bottom:6px}
#xxEq .flt button{flex:none;white-space:nowrap}
#xxEq .flt .so{position:sticky;right:0;background:#f3ead6;box-shadow:-8px 0 8px #f3ead6}
#xxEq .grid{grid-template-columns:repeat(auto-fill,minmax(72px,1fr))}
/* wide screens: character on the left, detail + bag on the right at full height */
@media (min-width:900px) and (min-height:521px){
  #xxEq .eq{width:min(1240px,96vw);height:min(820px,94vh);height:min(820px,94dvh);display:grid;grid-template-columns:minmax(420px,42%) minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr);
    background:linear-gradient(90deg,rgba(246,239,222,.5) 0,rgba(246,239,222,.08) 40%,rgba(246,239,222,0) 44%)}
  #xxEq .hd{grid-column:1/-1;grid-row:1;background:linear-gradient(180deg,rgba(246,239,222,.92),rgba(246,239,222,.6))}
  #xxEq .pw{grid-column:1;grid-row:2}
  #xxEq .top{grid-column:1;grid-row:3;min-height:0;height:100%}
  #xxEq .fig svg{height:320px}
  #xxEq .bot{grid-column:2;grid-row:2/4;min-width:0;min-height:0;border-top:0;border-left:1px solid #8a6a32;box-shadow:-8px 0 24px rgba(0,0,0,.25);border-radius:0 0 6px 0}
  #xxEq .dt{flex:none;min-height:96px;max-height:200px;margin:10px 14px 0}
  #xxEq .flt{padding:10px 14px 6px}#xxEq .grid{padding:6px 14px 16px}
  #xxEq .pw .sets{max-width:420px}
}
@media (max-width:899px) and (min-height:521px){
  #xxEq .top{min-height:34%}#xxEq .dt{max-height:120px}
}
/* 頁籤（與道具頁共用 .xx-sw） */
#xxEq .xx-sw{background:#33261b}
/* 手機橫向：左為人物與裝備欄，右為說明與清單 */
@media (max-height:540px) and (min-width:641px){
  #xxEq .eq{width:100vw;height:100vh;height:100dvh;border:0;border-radius:0;display:grid;grid-template-columns:minmax(0,46%) minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr);background:linear-gradient(90deg,rgba(246,239,222,.5),rgba(246,239,222,.08) 40%,rgba(246,239,222,0) 46%)}
  #xxEq .hd{grid-column:1/-1;padding:5px calc(12px + env(safe-area-inset-right,0px)) 5px calc(12px + env(safe-area-inset-left,0px));background:linear-gradient(180deg,rgba(246,239,222,.94),rgba(246,239,222,.7))}
  #xxEq .x{width:44px;height:44px}#xxEq .xx-sw button{min-width:56px;padding:0 8px;font-size:15px}
  #xxEq .pw{grid-column:1;font-size:15px;padding:2px 0}#xxEq .pw b{font-size:18px}#xxEq .pw .sets{display:none}
  #xxEq .top{grid-column:1;min-height:0;height:100%;padding:0 8px 6px calc(10px + env(safe-area-inset-left,0px));gap:4px}
  #xxEq .col{gap:4px}#xxEq .sl{width:52px;height:min(52px,calc((100vh - 106px)/5));border-radius:5px;padding:1px}#xxEq .sl .c{font-size:17px}#xxEq .sl .n{font-size:9px;max-width:48px;margin-top:1px}
  #xxEq .fig{min-height:0}#xxEq .fig svg{height:150px}#xxEq .fig .nm{font-size:14px}#xxEq .fig .rl{font-size:11px}
  #xxEq .bot{grid-column:2;grid-row:2/4;min-width:0;border-top:0;border-left:1px solid #8a6a32;padding-right:env(safe-area-inset-right,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
  #xxEq .dt{flex:none;min-height:56px;max-height:42vh;margin:6px 10px 0;padding:5px 8px;gap:8px}#xxEq .dt .tx{font-size:12px;line-height:1.45}#xxEq .dt .bt{padding:0 12px;height:40px;letter-spacing:.1em}
  #xxEq .flt{flex:none;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding:6px 10px 5px}#xxEq .flt button{flex:none;padding:9px 11px}#xxEq .flt .so{order:-1;margin-left:0}#xxEq .grid{padding:3px 10px 10px;grid-template-columns:repeat(auto-fill,minmax(62px,1fr));gap:7px}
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
    else if (a === 'slot') { sel = { slot: v }; msg = ''; render(); }
    else if (a === 'item') { sel = { id: v }; msg = ''; render(); }
    else if (a === 'act') act(v);
    else if (a === 'flt') { flt = v; render(); }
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
    tip.innerHTML = '<b>' + esc(nameOf(id)) + '</b>' + (it.spirit ? '<div class="sp">器靈「' + esc(it.spirit.n) + '」' + esc(it.spirit.label) + ' Lv' + it.spirit.lv + '</div>' : '') +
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
function slotHTML([k, ch, label]) {
  const id = equippedId(k), it = id && ITEMS[id];
  const na = false;
  const col = it && it.element ? elCol(it.element) : '', gc = it && it.gen ? GRADE_COL[it.grade] : '', m = it ? meta(id) : null;
  return '<div class="sl' + (it ? ' has' : '') + (it && it.gen ? ' gx' : '') + (na ? ' na' : '') + (sel && sel.slot === k ? ' sel' : '') + '" data-a="slot" data-v="' + k + '"' + (it ? ' data-tip="' + esc(id) + '"' : ' title="' + esc(label) + '"') + ' style="' + (col ? '--ec:' + col + ';' : '') + (gc ? '--gc:' + gc : '') + '">' +
    (it && it.gen && it.els && it.els.length ? '<span class="el">' + it.els.map(e => esc(elName(e))).join('') + '</span>' : '') +
    (it && it.spirit ? '<span class="sp">靈</span>' : '') + (m && m.up > 0 ? '<span class="up">+' + m.up + '</span>' : '') +
    '<span class="c">' + esc(ch) + '</span><span class="n">' + esc(it ? (it.gen ? it.short : nameOf(id)) : na ? '未得' : label) + '</span></div>';
}
function detailHTML() {
  let h = '', btn = '';
  if (sel && sel.slot) {
    const all = LEFT.concat(RIGHT), row = all.find(r => r[0] === sel.slot), id = equippedId(sel.slot), it = id && ITEMS[id];
    if (it) {
      h = '<b' + (it.gen ? ' style="color:' + GRADE_TX[it.grade] + '"' : '') + '>' + esc(nameOf(id)) + '</b>　<span>' + esc(row[2]) + '</span><br>' + statLines(it).map(s => '<i>' + esc(s) + '</i>').join('') + afxHTML(it) + setHTML(it) + '<br>' + esc(it.desc || '');
      if (GEAR_OF[sel.slot]) btn = (it.gen && XX.craft ? '<button class="bt" type="button" data-a="act" data-v="refine">煉器</button>' : '') + (it.sockets > 0 && XX.yaohe ? '<button class="bt" type="button" data-a="act" data-v="core">妖核</button>' : '') + '<button class="bt" type="button" data-a="act" data-v="unequip">卸下</button>';
    } else if (sel.slot === 'token') h = '<b>令牌</b><br>身上沒有令牌。問道牌、薦書等信物會顯示在此。';
    else h = '<b>' + esc(row[2]) + '</b><br>尚未裝備。在裝備清單中點選可裝備的器物；吳貨郎有賣凡品，靈品、玄品可在煉器坊鍛造。';
  } else if (sel && sel.id && ITEMS[sel.id] && TL.has(sel.id)) {
    const id = sel.id, it = ITEMS[id], gs = TL.gearSlotOf(it), gear = TL.gear ? TL.gear() : {};
    const eq = gs && gear[gs] && gear[gs].id === id;
    h = '<b' + (it.gen ? ' style="color:' + GRADE_TX[it.grade] + '"' : '') + '>' + esc(nameOf(id)) + '</b>' + (it.gen ? '' : '　×' + TL.has(id)) + '<br>' + statLines(it).map(s => '<i>' + esc(s) + '</i>').join('') + (statLines(it).length ? '<br>' : '') + (it.gen ? afxHTML(it) : '') + esc(it.desc || '') + (eq ? '' : cmpHTML(id));
    if (gs && it.gen && XX.craft) btn = '<button class="bt" type="button" data-a="act" data-v="refine">煉器</button>';
    if (it.sockets > 0 && XX.yaohe) btn += '<button class="bt" type="button" data-a="act" data-v="core">妖核</button>';
    if (gs) btn += eq ? '<button class="bt" type="button" data-a="act" data-v="unequip">卸下</button>' : '<button class="bt pri" type="button" data-a="act" data-v="use">裝備</button>';
  } else h = '點選裝備欄或物品查看詳情。';
  if (msg) h += '<br><span class="ms">' + esc(msg) + '</span>';
  return '<div class="tx">' + h + '</div>' + btn;
}
function act(v) {
  try {
    if (v === 'refine') {   // [equip v4] jump to the 煉器閣 with this item selected
      const id = sel && sel.slot ? equippedId(sel.slot) : sel && sel.id;
      if (id && XX.craft && XX.craft.open) { close(); XX.craft.open('enhance', id); }
      return;
    }
    if (v === 'core') {
      const id = sel && sel.slot ? equippedId(sel.slot) : sel && sel.id;
      if (id && XX.yaohe) { close(); XX.yaohe.open(id); }
      return;
    }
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
function render() {
  if (!el || !open) return;
  const coins = TL.coins ? TL.coins() : 0, stones = PL ? PL.stones | 0 : 0;
  el.querySelector('.cur').textContent = '銅錢 ' + coins + ' 文　靈石 ' + stones;
  lastPow = power();
  el.querySelector('.pw').innerHTML = '戰力：<b>' + lastPow.toLocaleString() + '</b>' + '<div class="sets">' + setHTML(null, false) + '</div>';
  el.querySelector('.L').innerHTML = LEFT.map(slotHTML).join('');
  el.querySelector('.R').innerHTML = RIGHT.map(slotHTML).join('');
  const robe = equippedId('body'), robeCol = robe && ITEMS[robe] && ITEMS[robe].element ? elCol(ITEMS[robe].element) || '#e9e2d0' : '#e9e2d0';
  const realm = (PL.realm || '') + (PL.sub ? '・' + PL.sub : '');
  const fig = el.querySelector('.fig'), live = stageOk();
  fig.classList.toggle('flat', !live);
  fig.innerHTML = (live ? '<div class="stg"></div>' : FIG(robeCol, !!equippedId('weapon'))) + '<div class="lab"><div class="nm">' + esc(PL.name || '無名') + '</div><div class="rl">' + esc(realm) + (PL.lv ? '　' + PL.lv + ' 級' : '') + '</div>' + (live ? '<div class="hint">拖曳旋轉</div>' : '') + '</div>';
  if (live) requestAnimationFrame(() => stage(false));
  el.querySelector('.dt').innerHTML = detailHTML();
  const bag = (TL.state && TL.state.bag) || {}, list = [], gear = TL.gear ? TL.gear() : {}, slotCnt = {};
  for (const k in bag) {
    const it = ITEMS[k]; if (!it || !(bag[k] > 0) || !TL.gearSlotOf(it)) continue;
    const ct = catOf(it); if (ct) slotCnt[ct] = (slotCnt[ct] || 0) + 1;
    if (flt === 'all' || ct === flt) list.push(k);
  }
  // [equip v5] filter by slot, sort by 品階 / 類別 (worn first, then grade, then slot)
  el.querySelector('.flt').innerHTML = '<button type="button" data-a="flt" data-v="all"' + (flt === 'all' ? ' class="on"' : '') + '>全部</button>' +
    FLT.map(([k, n]) => '<button type="button" data-a="flt" data-v="' + k + '" class="' + (flt === k ? 'on' : '') + (slotCnt[k] ? '' : ' z') + '">' + n + (slotCnt[k] ? ' ' + slotCnt[k] : '') + '</button>').join('') +
    '<button type="button" class="so" data-a="sort">' + (sortBy === 'grade' ? '依品階' : '依類別') + ' ⇅</button>';
  const worn = k => { const gs = TL.gearSlotOf(ITEMS[k]); return gs && gear[gs] && gear[gs].id === k ? 1 : 0; };
  const gr = k => (ITEMS[k].gen ? ITEMS[k].grade * 10 + (ITEMS[k].qual | 0) : -1);
  const so = k => FLT.findIndex(f => f[0] === catOf(ITEMS[k]));
  list.sort((a, b) => worn(b) - worn(a) || (sortBy === 'grade' ? gr(b) - gr(a) || so(a) - so(b) : so(a) - so(b) || gr(b) - gr(a)));
  el.querySelector('.grid').innerHTML = list.length ? list.map(k => {
    const it = ITEMS[k], g = !!TL.gearSlotOf(it), gs = g ? TL.gearSlotOf(it) : null, eq = gs && gear[gs] && gear[gs].id === k;
    const col = it.element ? elCol(it.element) : '', gc = it.gen ? GRADE_COL[it.grade] : '', m = g ? meta(k) : null;
    return '<div class="it' + (g ? ' g' : '') + (it.gen ? ' gx' : '') + (sel && sel.id === k ? ' sel' : '') + '" data-a="item" data-v="' + esc(k) + '" data-tip="' + esc(k) + '" style="' + (col ? '--ec:' + col + ';' : '') + (gc ? '--gc:' + gc : '') + '">' +
      (eq ? '<span class="eqd">裝</span>' : '') + (it.spirit ? '<span class="sp">靈</span>' : '') + (it.sockets > 0 ? '<span class="so">' + it.cores.map(c => c ? '◆' : '◇').join('') + '</span>' : '') + (it.gen && it.els && it.els.length ? '<span class="el">' + it.els.map(e => esc(elName(e))).join('') + '</span>' : '') + (m && m.up > 0 ? '<span class="up">+' + m.up + '</span>' : '') + '<span class="c">' + esc(Array.from(it.short || it.name)[0]) + '</span><span class="n">' + esc(it.gen ? it.plain : it.name) + '</span><span class="q">' + (it.gen ? (XX.gearGen.GRADES[it.grade] || {}).n || '' : bag[k]) + '</span></div>';
  }).join('') : '<div class="none">沒有此類裝備</div>';
}
// ---- live 3D paper doll: the in-game hero, framed through the panel's centre by the stage camera ----
let prevState = 'play', yawOff = 0;
const stageOk = () => !!(XX.cam && XX.cam.stage && typeof S !== 'undefined' && S.player);
function stage(snap) {
  if (!open || !stageOk()) return;
  const fig = el.querySelector('.fig'); if (!fig) return;
  const r = fig.getBoundingClientRect(), W = innerWidth, H = innerHeight; if (!r.height) return;
  const P = S.player, hgt = (XX.hero && XX.hero.get && XX.hero.get() && XX.hero.get().dna && XX.hero.get().dna.height) || 1.62;
  const fov = 30, frac = Math.max(.2, (r.height - 40) / H);
  const dist = Math.max(1.6, hgt * 1.18 / (frac * 2 * Math.tan(fov * Math.PI / 360)));
  const cx = (r.left + r.width / 2) / W * 2 - 1, cy = 1 - (r.top + (r.height - 30) / 2) / H * 2;
  XX.cam.stage({ focus: [P.x, P.y + hgt * .5, P.z], yaw: P.yaw + Math.PI + .25 + yawOff, pitch: -.32, dist, fov, sx: cx, sy: cy, snap: !!snap });
}
function unstage() { try { if (XX.cam && XX.cam.stage) { XX.cam.stage(null); if (XX.cam.snap) XX.cam.snap(); } } catch (e) { /* cam */ } }
function bindDrag() {
  let x0 = null, y0 = 0;
  el.addEventListener('pointerdown', e => { const f = e.target.closest && e.target.closest('.fig'); if (!f || !stageOk()) return; x0 = e.clientX; y0 = yawOff; f.classList.add('dn'); try { f.setPointerCapture(e.pointerId); } catch (er) { /* capture */ } });
  el.addEventListener('pointermove', e => { if (x0 == null) return; yawOff = y0 - (e.clientX - x0) * .012; stage(false); });
  const up = () => { if (x0 == null) return; x0 = null; const f = el.querySelector('.fig'); if (f) f.classList.remove('dn'); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  addEventListener('resize', () => { if (open) stage(true); });
}
function openEq() {
  if (XX.state !== 'play' && XX.state !== 'paused') return false;
  const first = !el;
  ensure(); if (first) bindDrag();
  prevState = XX.state; open = true; yawOff = 0;
  if (stageOk()) XX.setState('menu');       // the hero stands still and idles while being dressed
  el.classList.add('on'); D.body.classList.add('xh-modal');
  try { if (D.pointerLockElement && D.exitPointerLock) D.exitPointerLock(); } catch (e) { /* lock */ }
  msg = ''; render(); requestAnimationFrame(() => stage(true)); return true;
}
function close() { if (!open) return true; open = false; if (tip) tip.classList.remove('on'); unstage(); if (XX.state === 'menu') XX.setState(prevState === 'paused' ? 'paused' : 'play'); if (el) el.classList.remove('on'); if (!D.querySelector('.xh-panel.on,#xhBook.on,#xhSheet.on')) D.body.classList.remove('xh-modal'); return true; }
function toggle(m) { if (open) return close(); if (m) msg = m; return openEq(); }

addEventListener('keydown', e => {
  if (!open) return;
  if (e.code === 'Escape' || (XX.keyMap.bag || []).includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); close(); }
}, true);
setInterval(() => { try { if (open && power() !== lastPow) render(); } catch (e) { /* ui */ } }, 500);
if (typeof XX.on === 'function') { XX.on('bagChanged', render); XX.on('equipChanged', render); XX.on('state', s => { if (open && s !== 'play' && s !== 'paused' && s !== 'menu') close(); }); }

// ---- live look: the equipped robe recolours the hanfu, the weapon recolours the blade (XX.playerFx.lookParams) ----
const hexRgb = s => { const n = parseInt(String(s).slice(1), 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), lighten = (c, k) => mix3(c, [1, 1, 1], k), darken = (c, k) => c.map(z => z * (1 - k));
const BLADE_OF = { metal: 'jadeSword', holy_zen: 'jadeSword', wood: 'lotusSword', water: 'iceSword', ice: 'iceSword', fire: 'fireSword', lightning: 'darkSword', poison_yin: 'darkSword' };
let lookBase = null;
function gearLook() {
  const fx = XX.playerFx; if (!fx || !fx.lookParams) return;
  try {
    const LP = fx.lookParams();
    if (!lookBase) lookBase = { pal: LP.pal || null, edge: LP.edge || null, silkG: LP.silkG || null, swPal: LP.swPal || null };
    const g = TL.gear ? TL.gear() : {}, robe = g.robe && ITEMS[g.robe.id], blade = g.blade && ITEMS[g.blade.id];
    const o = {};
    if (robe && robe.element && elCol(robe.element)) {
      const G = hexRgb(elCol(robe.element)), M = lighten(G, .78), B = darken(G, .6), R = lighten(G, .25), L = darken(G, .35);
      o.pal = { C: M, B: mix3(M, G, .6), A: darken(mix3(B, L, .4), .35), G: R, P: R, L: lighten(R, .5) }; o.edge = darken(L, .55); o.silkG = lighten(R, .15);
    } else { o.pal = lookBase.pal; o.edge = lookBase.edge; o.silkG = lookBase.silkG; }
    const BP = XX.hero && XX.hero.look && XX.hero.look.tables ? XX.hero.look.tables.BLADE_PAL : null;
    o.swPal = blade && blade.element && BP && BLADE_OF[blade.element] ? BP[BLADE_OF[blade.element]] : lookBase.swPal;
    fx.lookParams(o);
  } catch (e) { XX.logErr('equipUi.look', e); }
}
XX.on('equipChanged', gearLook);
XX.on('charReady', () => setTimeout(gearLook, 1500));
setTimeout(gearLook, 4000);

if (!XX.itemPage) TL.openBag = toggle;    // normally the 道具 page owns the 囊 button and the I key
XX.equipUi = { open: openEq, close, toggle, power, isOpen: () => open };
