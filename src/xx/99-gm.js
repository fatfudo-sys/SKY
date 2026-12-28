// 99-gm.js — GM（天道管理）：官方 MMOG 的管理帳號
//   · 權限由伺服器判定：只有以 GM 帳號登入的連線送出的 'gm' 指令會被轉送（cloudflare/worker.mjs gmCommand）。
//     本檔的面板只是介面 —— 其他玩家就算自己打開面板，伺服器也不會理會。
//   · 被管理的玩家：在線時指令立刻生效；離線時存進雲端信箱，下次登入時生效。
//   · 指令 cmd = { op, … }（applyCmd）：set 修為／靈石／銅錢／點數・gear 裝備・item 物品・heal・tp 傳送・mob 召喚・report 回報數值。
const XX = window.XX; if (!XX || !XX.mp || !XX.townLife || !XX.realm) return;
const C = XX.combat, PL = XX.player, P = S.player, TL = XX.townLife, RL = XX.realm, ES = XX.enemySys, GG = XX.gearGen, MP = XX.mp;
const toast = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } };
const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(+v)));
const num = v => v !== undefined && v !== null && v !== '' && isFinite(+v);
const RT = () => XX.DB.realm2;

// ---------------------------------------------------------------------------------------------------------------
// 1. carrying out a command on this computer's character
// ---------------------------------------------------------------------------------------------------------------
function report() {
  const s = RL.state(), t = x => (x ? { r: x.r, lv: x.lv, xp: Math.round(x.xp || 0) } : null);
  return { m: t(s.m), i: t(s.i), stones: PL.stones | 0, statPts: PL.statPts | 0, skillPts: PL.skillPts | 0, coins: TL.coins(), sect: TL.joined(), hp: Math.round(PL.hp), hpMax: Math.round(PL.hpMax), dead: !!PL.dead, x: Math.round(P.x), z: Math.round(P.z), live: true };
}
function setTrack(t, q) {
  const R = RT()[q.r | 0]; if (!R || (t === 'i') !== ((q.r | 0) >= 4)) return false;
  const lv = int(q.lv || 1, 1, R.max + 1000), over = Math.ceil((lv - R.max) / 10), fl = RL.state().flags;
  if (over > 0 && fl) fl['xr' + (q.r | 0)] = Math.max(fl['xr' + (q.r | 0)] | 0, over);      // beyond the realm's cap = 破限
  return !!XX.debug.setRealm(t, q.r | 0, lv);
}
function groundNear(o, i, n, r) {
  for (let k = 0; k < 14; k++) {
    const a = (o.yaw || 0) + (i - (n - 1) / 2) * .5 + k * .55, d = r + (k % 3) * 1.5, x = o.x + Math.sin(a) * d, z = o.z + Math.cos(a) * d, y = XX.groundY(x, z, o.y + 2);
    if (Math.abs(y - o.y) < 5) return { x, z };
  }
  return { x: o.x + 3, z: o.z };
}
const okKey = (id, k) => (XX.vr && XX.vr.allow && k && XX.vr.keyOf(k) !== '0' && XX.vr.allow(id, XX.vr.keyOf(k)) ? k : '0');
const HANDLERS = {
  set(c) {
    const out = [];
    if (XX.craft && (num(c.danLv) || num(c.forgeLv))) { const s = XX.craft.state(), o = {}; for (const [k, t, n] of [['danLv', 'alchemy', '煉丹'], ['forgeLv', 'forging', '煉器']]) if (num(c[k])) { o[t] = Object.assign(s[t], { lv: int(c[k], 1, 20), xp: 0 }); out.push(n + ' ' + o[t].lv + ' 級'); } XX.craft._set(o); XX.emit('craftState', 'alchemy'); }
    if (c.m && setTrack('m', c.m)) out.push('武道 ' + RT()[c.m.r].name + ' ' + (c.m.lv | 0) + ' 級');
    if (c.i && setTrack('i', c.i)) out.push('仙道 ' + RT()[c.i.r].name + ' ' + (c.i.lv | 0) + ' 級');
    if (num(c.stones)) { C.addStones(int(c.stones, 0, 1e9) - (PL.stones | 0)); out.push('靈石 ' + PL.stones); }
    if (num(c.coins)) { TL.addCoins(int(c.coins, 0, 1e9) - TL.coins(), 'gm'); out.push('銅錢 ' + TL.coins()); }
    if (num(c.statPts)) { PL.statPts = int(c.statPts, 0, 1e5); out.push('屬性點 ' + PL.statPts); }
    if (num(c.skillPts)) { PL.skillPts = int(c.skillPts, 0, 1e5); out.push('技能點 ' + PL.skillPts); }
    if (c.sect && TL.joinSect && !TL.joined()) { TL.joinSect(); out.push('拜入宗門'); }
    return out.join('・');
  },
  gear(c) {
    const s = c.spec || {}; if (!GG || !GG.CATS[s.cat]) return '';
    const o = { source: 'normal', cat: s.cat, grade: int(s.g || 0, 0, GG.GRADES.length - 1), qual: int(s.q || 0, 0, GG.QUALS.length - 1) };
    if (num(s.b) && GG.BASES[s.cat][s.b | 0]) o.base = s.b | 0;
    if (Array.isArray(s.els)) o.els = s.els;
    if (Array.isArray(s.af) && s.af.length) o.af = s.af.map(Number);
    const spec = GG.roll(o); if (!spec) return '';
    if (num(s.up)) spec.up = int(s.up, 0, 30);
    if (num(s.so)) spec.so = int(s.so, 0, 3);
    if (c.spec.ln != null || c.spec.px != null) { spec.ln = int(num(s.ln) ? s.ln : 0, 0, 3); if (num(s.px) && GG.AFFIXES[s.px | 0]) { spec.ln = 3; spec.px = s.px | 0; } if (XX.craft && XX.craft.gear) XX.craft.gear.sign(spec); }      // 煉器成品：器紋、完美、自有其名
    const id = TL.giveGear(spec);
    return id ? '裝備 ' + TL.items[id].name : '';
  },
  item(c) { const n = int(c.n || 1, 1, 9999); return TL.items[c.id] && !TL.items[c.id].gen && TL.give(c.id, n, c.k) ? TL.items[c.id].name + (XX.stars ? XX.stars.tag(c.id, okKey(c.id, c.k)) : '') + ' ×' + n : ''; },
  heal() {
    if (PL.dead) { const x = P.x, y = P.y, z = P.z, w = P.yaw; try { C.respawn(); XX.teleport(x, z, w, y); } catch (e) { XX.logErr('gm.revive', e); } if (XX.state === 'dead') XX.setState('play'); }
    PL.hp = PL.hpMax; PL.mp = PL.mpMax; if (PL.spMax > 0) PL.sp = PL.spMax; return '氣血法力全復';
  },
  tp(c) {
    if (!num(c.x) || !num(c.z)) return '';
    if ((XX.tower && XX.tower.busy && XX.tower.busy()) || (XX.mijing && XX.mijing.busy())) return '';
    if (XX.modi && XX.modi.busy()) XX.modi.drop();      // 地底：先收掉那一層再送出去
    XX.teleport(+c.x, +c.z, P.yaw, num(c.y) ? +c.y : undefined); return '傳送';
  },
  mob(c) {
    if (!ES.types[c.type]) return '';
    const n = int(c.n || 1, 1, 10); let k = 0, nm = '';
    for (let i = 0; i < n; i++) {
      const q = groundNear(P, i, n, 9), o = { p: num(c.p) ? Math.max(1, +c.p) : Math.max(1, PL.p || PL.lv || 1) };
      if (num(c.rank)) o.rank = int(c.rank, 0, 7);
      if (c.prefix) o.prefix = c.prefix;
      const e = ES.spawn(c.type, q.x, q.z, o);
      if (e) { k++; nm = e.name; e.respawnT = 1e9; try { XX.fx.ring({ x: e.x, y: e.y + .15, z: e.z, r: 2.2, element: 'fire', dur: .7 }); } catch (er) { /* fx */ } }
    }
    return k ? '召喚 ' + nm + (k > 1 ? ' ×' + k : '') : '';
  }
};
function applyCmd(c, self) {
  if (!c || !c.op) return '';
  if (c.op === 'report') { MP.sendRaw({ t: 'gmr', to: c.to, data: report() }); return ''; }
  const f = Object.prototype.hasOwnProperty.call(HANDLERS, c.op) ? HANDLERS[c.op] : null; if (!f) return '';
  let tx = ''; try { tx = f(c); } catch (e) { XX.logErr('gm.' + c.op, e); }
  if (!tx) return '';
  try { C.recalc(); C.save(); RL.save && RL.save(true); XX.hud.refresh(); } catch (e) { XX.logErr('gm.refresh', e); }
  toast((self ? 'GM：' : '【GM】') + tx);
  if (c.op !== 'mob' && c.op !== 'tp' && c.op !== 'heal') MP.uploadSave(true);
  return tx;
}

// ---------------------------------------------------------------------------------------------------------------
// 2. panel (GM only)
// ---------------------------------------------------------------------------------------------------------------
const isGM = () => !!MP.state().gm && MP.online();
let el = null, told = false, tab = 'player', info = null, rid = 0;
const wait = new Map();
const self = { god: false, mp: false, dmg: 0, move: 0 };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ERR = { not_found: '查無此道號', offline: '對方不在線上', queue_full: '對方的離線指令已滿', gm_password: 'GM 密碼請在 Cloudflare 更改', invalid_name: '道號格式不正確' };

function ask(op, to, more) {
  return new Promise(res => {
    const id = ++rid; wait.set(id, res);
    if (!MP.sendRaw(Object.assign({ t: 'gm', op, to, rid: id }, more || {}))) { wait.delete(id); res({ ok: false, error: '尚未連線' }); return; }
    setTimeout(() => { if (wait.delete(id)) res({ ok: false, error: '伺服器沒有回應' }); }, 6000);
  });
}
const targetId = () => { const v = el ? el.querySelector('[data-f=target]').value.trim() : ''; const n = MP.normName(v); return !n || n === MP.id() ? '' : n; };
// to oneself directly, to others through the server
async function send(cmd, note) {
  if (!isGM()) return;
  const to = targetId();
  if (!to) { const t = applyCmd(cmd, true); say(t || '未能執行，請檢查欄位', !t); refreshSelf(); return; }
  const r = await ask('cmd', to, { cmd });
  if (r.ok) say(r.how === 'queued' ? '「' + r.name + '」不在線上，將於下次登入時生效：' + note : '已送達「' + r.name + '」：' + note);
  else say(ERR[r.error] || r.error || '失敗', true);
  if (r.ok && r.how === 'live') setTimeout(() => look(true), 500);
}
function say(t, bad) { const m = el && el.querySelector('.gm-msg'); if (m) { m.textContent = t || ''; m.classList.toggle('bad', !!bad); } }

const opt = (v, t, sel) => '<option value="' + esc(v) + '"' + (sel ? ' selected' : '') + '>' + esc(t) + '</option>';
const fld = (label, html) => '<label class="gm-f"><span>' + label + '</span>' + html + '</label>';
const inp = (f, ph, w) => '<input data-f="' + f + '" placeholder="' + (ph || '') + '" inputmode="numeric" autocomplete="off"' + (w ? ' style="width:' + w + '"' : '') + '>';
const b = (a, t, cls) => '<button type="button" data-a="' + a + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + t + '</button>';

const TABS = {
  player: ['玩家', () => {
    const R = RT(), rs = (a, z) => opt('', '不變') + R.slice(a, z).map(q => opt(q.idx, q.name + '（1～' + q.max + '）')).join('');
    return '<div class="gm-info"></div>' +
      '<div class="gm-g2">' + fld('武道', '<select data-f="mr">' + rs(0, 4) + '</select>') + fld('等級', inp('ml')) + fld('仙道', '<select data-f="ir">' + rs(4) + '</select>') + fld('等級', inp('il')) +
      fld('靈石', inp('stones')) + fld('銅錢', inp('coins')) + fld('屬性點', inp('statPts')) + fld('技能點', inp('skillPts')) + fld('煉丹等級', inp('danLv')) + fld('煉器等級', inp('forgeLv')) + '</div>' +
      '<div class="gm-row">' + b('apply', '套用參數', 'hi') + b('sect', '拜入宗門') + b('heal', '復活・補滿') + '</div>' +
      '<div class="gm-row">' + b('goto', '傳送過去') + b('bring', '召來身邊') + b('kick', '請離頻道', 'warn') + b('resetpw', '密碼重設為 0000', 'warn') + '</div>' +
      '<div class="gm-row"><input data-f="say" maxlength="120" placeholder="全頻道公告">' + b('say', '公告') + '</div>';
  }],
  gear: ['裝備', () => {
    const cats = Object.keys(GG.CATS);
    return '<div class="gm-g2">' + fld('部位', '<select data-f="cat">' + cats.map(k => opt(k, GG.CATS[k].n)).join('') + '</select>') + fld('款式', '<select data-f="base"></select>') +
      fld('品階', '<select data-f="grade">' + GG.GRADES.map(q => opt(q.id, q.n, q.id === GG.GRADES.length - 1)).join('') + '</select>') + fld('品質', '<select data-f="qual">' + GG.QUALS.map(q => opt(q.id, q.n, q.id === GG.QUALS.length - 1)).join('') + '</select>') +
      [1, 2].map(i => fld('屬性 ' + i, '<select data-f="el' + i + '">' + opt('', i === 1 ? '隨機' : '無') + (i === 1 ? opt('none', '無屬性') : '') + GG.EL_IDS.map(k => opt(k, GG.ELS[k].n)).join('') + '</select>')).join('') +
      fld('強化 +', inp('up', '0')) + fld('妖核孔', '<select data-f="so">' + opt('', '隨機') + [0, 1, 2, 3].map(n => opt(n, n + ' 孔')).join('') + '</select>') +
      [0, 1, 2, 3].map(i => fld('詞條 ' + (i + 1), '<select data-f="af' + i + '">' + opt('', '隨機') + GG.AFFIXES.map((a, k) => opt(k, a[0].replace(/的$/, '') + (a[1] === 'leg' ? '（傳奇）' : ''))).join('') + '</select>')).join('') +
      fld('器紋', '<select data-f="ln">' + opt('', '非煉器') + ['無紋', '一紋', '二紋', '三紋', '完美'].map((t, i) => opt(i, t)).join('') + '</select>') +
      '</div><div class="gm-row"><span class="gm-pv"></span><span class="gm-note"></span>' + b('gear', '生成裝備', 'hi') + '</div>' +
      '<div class="gm-row"><input data-f="item" list="xxGmItems" placeholder="物品名稱（丹藥・材料・妖核道具）"><select data-f="itemK" aria-label="成色" style="flex:0 1 104px;min-width:0">' + keyOpts('') + '</select><input data-f="itemN" value="1" inputmode="numeric" style="width:46px">' + b('item', '給予') + '</div>' +
      '<datalist id="xxGmItems">' + itemList().map(q => '<option value="' + esc(q[1]) + '">').join('') + '</datalist>';
  }],
  mob: ['怪物', () => '<div class="gm-g2">' +
      fld('妖怪', '<select data-f="type">' + Object.keys(ES.types).filter(k => !ES.types[k].dummy).map(k => opt(k, (ES.types[k].name || k) + (ES.types[k].boss ? '（首領）' : ''))).join('') + '</select>') +
      fld('階位', '<select data-f="rank">' + opt('', '隨機') + ES.ranks.map((q, i) => opt(i, q.name)).join('') + '</select>') +
      fld('詞綴', '<select data-f="prefix">' + opt('', '隨機') + opt('none', '無') + Object.keys(ES.prefixes).map(k => opt(k, ES.prefixes[k].label.replace(/的$/, ''))).join('') + '</select>') +
      fld('強度', inp('p', '同對象')) + fld('數量', inp('n', '1')) + '</div><div class="gm-row"><span class="gm-note">出現在上方選定的玩家身邊</span>' + b('mob', '召喚', 'hi') + '</div>' +
      '<div class="gm-row"><select data-f="wb">' + XX.worldBoss.regions.map((q, i) => opt(i, '世界首領・' + q.name)).join('') + '</select>' + b('wb', '降臨在我身邊') + '</div>' +
      '<div class="gm-row">' + b('clear', '清除我附近的召喚妖怪') + '</div>'],
  self: ['自身', () => '<div class="gm-row">' + [['god', '無敵'], ['mp', '法力無限']].map(q => '<button type="button" data-a="tg" data-k="' + q[0] + '" aria-pressed="' + self[q[0]] + '">' + q[1] + '</button>').join('') + '</div>' +
      '<div class="gm-g2">' + fld('傷害 +%', '<input data-f="dmg" inputmode="numeric" value="' + self.dmg + '">') + fld('移速 +%', '<input data-f="move" inputmode="numeric" value="' + self.move + '">') + fld('座標 X', inp('tx', String(Math.round(P.x)))) + fld('座標 Z', inp('tz', String(Math.round(P.z)))) + '</div>' +
      '<div class="gm-row">' + b('selfmod', '套用加成', 'hi') + b('goxz', '傳送到座標') + '</div><div class="gm-note">這一頁只作用於自己，離線後即失效。</div>']
};
/** 成色：材料選星、丹藥選紋與完美的加乘；沒選物品時只有素品 */
function keyOpts(id) {
  const SR = XX.stars, L = [['0', '素品']]; if (id && SR && SR.able(id)) for (const n of [1, 2, 3]) L.push([n, '★'.repeat(n)]); if (id && SR && SR.isPill(id)) { L[0][1] = '無紋'; for (const n of [1, 2, 3]) L.push([n, '一二三'[n - 1] + '紋']); for (const q of XX.pills.bonuses(id)) L.push([q.key, '完美・' + q.name]); }
  return L.map(q => opt(q[0], q[1])).join('');
}
function itemList() { const o = []; for (const k in TL.items) { const t = TL.items[k]; if (t && t.name && !t.gen && t.kind !== 'quest') o.push([k, t.name]); } return o; }

function css() {
  const st = document.createElement('style');
  st.textContent = '#xxGm{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:89;width:min(430px,94vw);max-height:86vh;overflow:auto;display:none;border-radius:12px;background:rgba(24,22,16,.97);border:1px solid rgba(255,216,107,.42);color:#f4ecd8;font:12.5px/1.5 "Noto Serif TC",serif;box-shadow:0 12px 40px rgba(0,0,0,.5)}' +
    '#xxGm.on{display:block}#xxGm .gm-h{display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid rgba(255,216,107,.25)}#xxGm .gm-h b{flex:1;font-size:14px;color:#ffe7a6}' +
    '#xxGm .gm-b{padding:10px 12px;display:flex;flex-direction:column;gap:8px}#xxGm .gm-tabs{display:flex;gap:4px}#xxGm .gm-tabs button{flex:1}' +
    '#xxGm .gm-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}#xxGm .gm-row input:not([style]),#xxGm .gm-row select{flex:1;min-width:0}#xxGm .gm-row .gm-note{flex:1}#xxGm .gm-pv{flex:none;width:64px;height:64px;border-radius:4px;background:#1c1510}#xxGm .gm-pv :is(canvas,svg){display:block;width:64px;height:64px}' +
    '#xxGm .gm-g2{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px}#xxGm .gm-f{display:flex;align-items:center;gap:6px}#xxGm .gm-f span{flex:0 0 52px;color:#cbbd97}#xxGm .gm-f input,#xxGm .gm-f select{flex:1;min-width:0;width:100%}' +
    '#xxGm input,#xxGm select{box-sizing:border-box;padding:5px 7px;border-radius:6px;border:1px solid rgba(255,255,255,.2);background:#17150f;color:#f6efdd;font:inherit}' +
    '#xxGm button{padding:5px 10px;border-radius:6px;border:1px solid rgba(255,216,107,.4);background:rgba(255,216,107,.12);color:#fbeecb;font:inherit;cursor:pointer}#xxGm button:hover{background:rgba(255,216,107,.24)}' +
    '#xxGm button.hi,#xxGm button[aria-pressed=true],#xxGm .gm-tabs .on{background:rgba(255,216,107,.34);border-color:#ffd86b}#xxGm button.warn{border-color:rgba(240,120,100,.6);background:rgba(240,120,100,.14)}' +
    '#xxGm button:focus-visible,#xxGm input:focus-visible,#xxGm select:focus-visible{outline:2px solid #ffd86b;outline-offset:1px}' +
    '#xxGm .gm-info{min-height:36px;padding:6px 8px;border-radius:6px;background:rgba(0,0,0,.3)}#xxGm .gm-note{color:#b9ad8c;font-size:11.5px}#xxGm .gm-msg{min-height:18px;color:#a8e6bd}#xxGm .gm-msg.bad{color:#ff9f8e}';
  document.head.appendChild(st);
}
function build() {
  if (el) return;
  css();
  el = document.createElement('div'); el.id = 'xxGm'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'GM 管理');
  el.innerHTML = '<div class="gm-h"><b>GM 天道管理</b>' + b('close', '關閉') + '</div><div class="gm-b">' +
    '<div class="gm-row"><input data-f="target" list="xxGmWho" placeholder="對象道號（空白＝自己）" autocomplete="off"><datalist id="xxGmWho"></datalist>' + b('look', '查詢') + '</div>' +
    '<div class="gm-tabs">' + Object.keys(TABS).map(k => '<button type="button" data-t="' + k + '">' + TABS[k][0] + '</button>').join('') + '</div><div class="gm-c"></div><div class="gm-msg" role="status"></div></div>';
  for (const ev of ['keydown', 'keyup', 'pointerdown', 'mousedown', 'wheel', 'touchstart']) el.addEventListener(ev, e => { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Escape') toggle(false); }, { passive: true });
  el.addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; e.stopPropagation(); if (t.dataset.t) { tab = t.dataset.t; render(); } else if (t.dataset.a) act(t.dataset.a, t); });
  el.addEventListener('change', e => { const f = e.target.dataset.f; if (f === 'cat' || f === 'grade') bases(); if (f === 'item') { const s = el.querySelector('[data-f=itemK]'), q = itemList().find(x => x[1] === e.target.value || x[0] === e.target.value), o = s.value; s.innerHTML = keyOpts(q ? q[0] : ''); s.value = o; if (!s.value) s.value = '0'; } if (tab === 'gear') preview(); if (f === 'target') look(); });
  document.body.appendChild(el);
}
const val = f => { const q = el.querySelector('.gm-c [data-f=' + f + ']'); return q ? q.value.trim() : ''; };
function bases() {
  const s = el.querySelector('[data-f=base]'); if (!s) return;
  const old = s.dataset.cat === val('cat') ? s.value : ''; s.dataset.cat = val('cat');
  s.innerHTML = opt('', '隨機') + GG.BASES[val('cat')].map((q, i) => opt(i, q.n + (q.heir ? '（傳世・地品以上）' : ''))).join(''); s.value = old;
  const g = +val('grade'); el.querySelectorAll('[data-f^=af]').forEach((x, i) => { x.disabled = i >= g; });      // 詞條數＝品階
  el.querySelector('.gm-note').textContent = g > 0 ? GG.GRADES[g].n + '有 ' + g + ' 條詞條' : GG.GRADES[g].n + '沒有詞條';
}
/** 將要生成的那一件；款式隨機時只畫該部位的線圖 */
function preview() {
  const n = el.querySelector('.gm-pv'), E = XX.equipUi; if (!n) return; const els = [val('el1'), val('el2')].filter(k => k && k !== 'none');
  n.innerHTML = val('base') !== '' && XX.gearIcons ? XX.gearIcons.tag({ cat: val('cat'), b: +val('base'), g: +val('grade'), q: +val('qual'), els }, 64, { plate: true }) : E && E.glyph ? E.glyph(SLOT[val('cat')] || 'weapon') : '';
}
const SLOT = { head: 'head', body: 'body', legs: 'legs', feet: 'feet', mount: 'mount', jewel: 'jewel', artifact: 'artifact', token: 'token' };
function render() {
  el.querySelectorAll('[data-t]').forEach(x => x.classList.toggle('on', x.dataset.t === tab));
  el.querySelector('.gm-c').innerHTML = '<div class="gm-b" style="padding:0">' + TABS[tab][1]() + '</div>'; say('');
  if (tab === 'gear') { bases(); preview(); } if (tab === 'player') showInfo();
}
function showInfo() {
  const q = el.querySelector('.gm-info'); if (!q) return;
  if (!info) { q.textContent = '輸入道號後按「查詢」。在線玩家可直接從清單選取。'; return; }
  const d = info.data || {}, R = RT(), t = x => (x && R[x.r] ? R[x.r].name + ' ' + x.lv + ' 級' : '無');
  q.innerHTML = '<b>' + esc(info.name) + '</b>　' + (info.online ? '在線' : '離線' + (info.savedAt ? '・上次存檔 ' + new Date(info.savedAt).toLocaleString('zh-TW') : '')) + (info.queued ? '・待生效指令 ' + info.queued : '') +
    '<br>武道 ' + t(d.m) + '・仙道 ' + t(d.i) + (d.sect ? '・宗門弟子' : '') + '<br>靈石 ' + (d.stones | 0) + '・銅錢 ' + (d.coins | 0) + '・屬性點 ' + (d.statPts | 0) + '・技能點 ' + (d.skillPts | 0) + (d.live ? '・氣血 ' + d.hp + '/' + d.hpMax : '');
}
function refreshSelf() { if (!targetId()) { info = { id: '', name: MP.state().name + '（自己）', online: true, data: report() }; showInfo(); } }
async function look(quiet) {
  const to = targetId(); if (!to) { refreshSelf(); return; }
  const r = await ask('peek', to); if (targetId() !== to) return;
  if (!r.ok) { info = null; showInfo(); if (!quiet) say(ERR[r.error] || r.error || '查詢失敗', true); return; }
  if (!quiet) say('');
  const lv = info && info.id === to && info.data && info.data.live ? info.data : null;
  info = { id: to, name: r.name, online: r.online, savedAt: r.savedAt, queued: r.queued, data: r.online && lv ? lv : r.data }; showInfo();
}
async function act(a, t) {
  if (a === 'close') return toggle(false);
  if (!isGM()) return say('GM 尚未連線', true);
  const to = targetId();
  if (a === 'look') look();
  else if (a === 'apply') {
    const c = { op: 'set' };
    if (val('mr') !== '') c.m = { r: +val('mr'), lv: +val('ml') || 1 }; if (val('ir') !== '') c.i = { r: +val('ir'), lv: +val('il') || 1 };
    const cur = info && info.data;                             // only the level given: keep the realm
    if (!c.m && num(val('ml')) && cur && cur.m) c.m = { r: cur.m.r, lv: +val('ml') }; if (!c.i && num(val('il')) && cur && cur.i) c.i = { r: cur.i.r, lv: +val('il') };
    for (const k of ['stones', 'coins', 'statPts', 'skillPts', 'danLv', 'forgeLv']) if (num(val(k))) c[k] = +val(k);
    if (Object.keys(c).length === 1) return say('請先填寫要更改的項目', true);
    send(c, '參數已更改');
  }
  else if (a === 'sect') send({ op: 'set', sect: 1 }, '拜入宗門');
  else if (a === 'heal') send({ op: 'heal', live: 1 }, '復活・補滿');
  else if (a === 'goto') {
    const pr = to && MP.live().get(to); if (!pr || !pr.placed) return say('對方不在這個頻道', true);
    if (pr.sp) return say('對方在獨立空間內，無法前往', true);
    HANDLERS.tp({ x: pr.x + 2, z: pr.z + 2, y: pr.y + .5 }); say('已傳送到「' + pr.name + '」身邊');
  }
  else if (a === 'bring') { if (!to) return say('請先選擇對象', true); send({ op: 'tp', x: P.x + 2, y: P.y + .5, z: P.z + 2, live: 1 }, '已召來'); }
  else if (a === 'kick' || a === 'resetpw') {
    if (!to) return say('請先選擇對象', true);
    if (t.dataset.sure !== to) { t.dataset.sure = to; const o = t.textContent; t.textContent = '再按一次確認'; setTimeout(() => { t.dataset.sure = ''; t.textContent = o; }, 3000); return; }
    const r = await ask(a, to); say(r.ok ? (a === 'kick' ? '已請離「' + r.name + '」' : '「' + r.name + '」的密碼已重設為 0000') : ERR[r.error] || r.error, !r.ok);
  }
  else if (a === 'say') { const r = await ask('say', '', { text: val('say') }); say(r.ok ? '公告已送出' : '請輸入公告內容', !r.ok); }
  else if (a === 'gear') {
    const e1 = val('el1'), s = { cat: val('cat'), g: +val('grade'), q: +val('qual'), up: +val('up') || 0 };
    if (val('base') !== '') s.b = +val('base'); if (val('so') !== '') s.so = +val('so');
    if (e1 || val('el2')) s.els = [...new Set([e1, val('el2')])].filter(x => x && x !== 'none');
    const af = [...new Set([0, 1, 2, 3].slice(0, s.g).map(i => val('af' + i)).filter(x => x !== '').map(Number))]; if (af.length) s.af = af;
    if (val('ln') !== '') { s.ln = Math.min(3, +val('ln')); if (+val('ln') === 4) { const L = GG.AFFIXES.map((a, i) => i).filter(i => GG.AFFIXES[i][1] !== 'leg'); s.px = L[Math.floor(Math.random() * L.length)]; } }
    send({ op: 'gear', spec: s }, GG.GRADES[s.g].n + GG.QUALS[s.q].n + GG.CATS[s.cat].n);
  }
  else if (a === 'item') { const v = val('item'), q = itemList().find(x => x[1] === v || x[0] === v); if (!q) return say('沒有這個物品', true); const k = okKey(q[0], val('itemK')); send({ op: 'item', id: q[0], n: +val('itemN') || 1, k: k === '0' ? undefined : k }, q[1] + (XX.stars ? XX.stars.tag(q[0], k) : '')); }
  else if (a === 'mob') { const c = { op: 'mob', live: 1, type: val('type'), n: +val('n') || 1 }; if (val('rank') !== '') c.rank = +val('rank'); if (val('prefix')) c.prefix = val('prefix'); if (num(val('p'))) c.p = +val('p'); send(c, '召喚 ' + (ES.types[c.type].name || c.type)); }
  else if (a === 'wb') {
    const i = +val('wb'); if (P.fly) return say('請先落地', true);
    MP.sendRaw({ t: 'z', op: 'take', k: 'wb' }); let n = 0;
    const iv = setInterval(() => { if (XX.netmob.hosts.wb === MP.id()) { clearInterval(iv); const e = XX.worldBoss.spawn(i, true); say(e ? '世界首領 ' + e + ' 已降臨' : '此處無法降臨', !e); } else if (++n > 30) { clearInterval(iv); say('伺服器沒有回應', true); } }, 100);
  }
  else if (a === 'clear') { let n = 0; for (const e of ES.list.slice()) if (!e.rep && e.alive && !e.nk && !e.noKill && !e.zone && Math.hypot(e.x - P.x, e.z - P.z) < 80) { ES.remove(e); n++; } say('已清除 ' + n + ' 隻'); }
  else if (a === 'tg') { self[t.dataset.k] = !self[t.dataset.k]; t.setAttribute('aria-pressed', self[t.dataset.k]); if (!self.god && t.dataset.k === 'god') PL.invuln = 0; }
  else if (a === 'selfmod') { self.dmg = int(val('dmg') || 0, 0, 100000); self.move = int(val('move') || 0, 0, 500); C.recalc(); say('加成已套用'); }
  else if (a === 'goxz') { if (num(val('tx')) && num(val('tz'))) { HANDLERS.tp({ x: +val('tx'), z: +val('tz') }); say('已傳送'); } else say('請輸入座標', true); }
}
function toggle(v) {
  if (!isGM()) v = false;
  build(); const on = v == null ? !el.classList.contains('on') : v;
  el.classList.toggle('on', on);
  if (on) { try { if (document.exitPointerLock) document.exitPointerLock(); } catch (e) { /* lock */ } el.querySelector('#xxGmWho').innerHTML = MP.peers().map(p => '<option value="' + esc(p.name) + '">').join(''); render(); look(true); }
}
C.modSources.push(() => (isGM() && (self.dmg || self.move) ? { dmg: self.dmg, move: self.move } : null));
XX.reg('tick', function gmTick() {
  if (!(self.god || self.mp) || !isGM()) return;
  if (self.god && !PL.dead) PL.invuln = Math.max(PL.invuln, 1);
  if (self.mp) PL.mp = PL.mpMax;
}, 'gmTick');
setInterval(() => {
  const on = isGM();
  if (on && !told && XX.state === 'play') { told = true; toast('GM 權限已啟用：左上角「選單」→「GM 管理」'); }
  if (!on && el) el.classList.remove('on');
}, 1000);

XX.on('mpMessage', m => {
  if (m.t === 'gmcmd') applyCmd(m.cmd);
  else if (m.t === 'gmAck') { const f = wait.get(m.rid); if (f) { wait.delete(m.rid); f(m); } }
  else if (m.t === 'gmr' && el && m.from === targetId()) { info = { id: m.from, name: m.name, online: true, queued: 0, data: m.data || {} }; showInfo(); }
});
XX.gm = { is: isGM, open: () => toggle(true), close: () => toggle(false), apply: applyCmd, ask, report, self };
