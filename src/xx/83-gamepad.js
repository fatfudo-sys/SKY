// 83-gamepad.js — PC 手把（搖桿）操控：遊玩、所有面板的焦點導覽、按鍵圖示、設定頁、按鍵設定精靈、震動。
// It adds one more input device and no rules: play actions go through the engine's own key path (xxKeyDown / xxKeyUp → XX.input) and the virtual
// stick (VPAD); menus are driven by clicking the focused element. Nothing runs until the browser reports a pad. docs/modules/gamepad.md
const D = document, XX = window.XX;
if (!XX || !XX.hud || !XX.hud.settings || typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
const SV = XX.hud.settings, S0 = S, cam = S.cam, clamp = XX.clamp, body = D.body;
const $ = (s, r) => (r || D).querySelector(s), esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const err = (l, e) => { try { XX.logErr('pad.' + l, e); } catch (x) { /* log */ } };
const now = () => performance.now();
const toast = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } };
const SERIF = '"Noto Serif TC","Songti TC","PMingLiU",serif', KAI = '"Kaiti TC","STKaiti","BiauKai","DFKai-SB","KaiTi","Noto Serif TC",serif';

// =====================================================================================================
// 1. settings (part of the HUD settings object: the same save key, kept by 重入仙途 like 畫質 and 音效)
// =====================================================================================================
const DEF = { sens: 1, dz: .14, dzR: .12, inv: false, vib: .7, glyph: 'auto', swap: false };
const C = Object.assign({}, DEF, SV.pad && typeof SV.pad === 'object' ? SV.pad : null);
const obj = o => (o && typeof o === 'object' && !Array.isArray(o) ? Object.assign({}, o) : {});
for (const k of ['sens', 'dz', 'dzR', 'vib']) if (!Number.isFinite(C[k])) C[k] = DEF[k];
C.bind = obj(C.bind); C.maps = obj(C.maps);
let saveH = 0;
function saveNow() { saveH = 0; try { SV.pad = C; XX.save.set('settings', SV); } catch (e) { /* storage off */ } }
function save() { clearTimeout(saveH); saveH = setTimeout(saveNow, 250); }

// =====================================================================================================
// 2. actions and bindings: one button = one action, no combinations. Buttons carry the standard-mapping numbers (0 = the lower face button … 15 = d-pad right),
//    -1 = no button. What has none is used from the 快捷選單 (Menu); the player may give it a free button in the 按鍵 page.
// =====================================================================================================
const N = 16, B = new Uint8Array(N), B0 = new Uint8Array(N), V = new Float32Array(N), AX = new Float32Array(4), HELD = new Array(N).fill(null);
const EV = { pad: true, code: '', key: '', repeat: false, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, target: body, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} };
const own = new Set();
const codeOf = act => { const v = XX.keyMap[act]; return Array.isArray(v) ? v[0] : v; };
function keyDn(code) { if (!code || S0.keys.has(code)) return null; own.add(code); S0.keys.add(code); EV.code = code; xxKeyDown(EV); return code; }      // the same two calls as the engine's keydown listener
function keyUp(code) { if (!code || !own.delete(code)) return; S0.keys.delete(code); EV.code = code; xxKeyUp(EV); }
const K = act => ({ dn: () => keyDn(codeOf(act)), up: keyUp });
const qm = id => ({ dn: () => { const b = $('#xhQuickMenu [data-qm=' + id + ']'); if (b) b.click(); } });
const camBack = () => { cam.yaw = S0.player.yaw; cam.pitch = -.16; };
const FAR = [['近', 3.6], ['中', 6.2], ['遠', 11.5]];
function zoomNext() { if (XX.interior && XX.interior.active) { XX.interior.zoomNext(); return; } let i = 0, d = 1e9; FAR.forEach((f, k) => { const q = Math.abs(f[1] - cam.dist); if (q < d) { d = q; i = k; } }); const f = FAR[(i + 1) % 3]; cam.dist = f[1]; if (!(XX.fight && XX.fight.on)) toast('鏡頭：' + f[0]); }      // the follow camera eases towards it
function lockKey() { if (!(XX.isHardLock && XX.isHardLock()) && !tgScan().length) { camBack(); return; } EV.code = 'Mouse1'; XX.input('Mouse1', true, EV); }
// ctx: g = only on the ground, f = only in flight — the two may share one button
const ACT = {
  attack: { n: '普攻三連', d: 2, e: 1, ...K('attack') },
  jump: { n: '跳躍・二段跳・御劍（飛行：按住上升）', s: '跳躍・御劍', d: 0, e: 1, ...K('jump') },
  dodge: { n: '閃避', d: 1, c: 'g', e: 1, ...K('dodge') },
  descend: { n: '御劍下降（按住）', s: '下降', d: 1, c: 'f', e: 1, ...K('descend') },
  interact: { n: '互動・交談', d: 3, e: 1, ...K('interact') },
  melee: { n: '近戰技', d: 6, e: 1, ...K('melee') },
  ranged: { n: '遠程技', d: 7, e: 1, ...K('ranged') },
  buff: { n: '增益技', d: 4, e: 1, ...K('buff') },
  pill: { n: '服丹', d: 5, e: 1, ...K('pill') },
  lock: { n: '鎖定・解除（附近無敵人：鏡頭回正）', s: '鎖定', d: 11, e: 1, dn: lockKey },
  lockNext: { n: '切換鎖定目標', s: '換目標', d: -1, u: '輕彈 {@rs}', dn: () => XX.lockNext() },
  meditate: { n: '打坐', d: 13, m: 1, ...K('meditate') },
  scan: { n: '探靈術', d: 12, m: 1, dn: () => { if (XX.aura && XX.aura.scan) XX.aura.scan(); } },
  quick: { n: '快捷選單（所有卷宗・暫歇設定）', s: '快捷選單', d: 9, e: 1, dn: () => quickOpen() },
  map: { n: '輿圖', d: 8, m: 1, ...K('map') },
  bag: { n: '行囊', d: 14, m: 1, ...K('bag') },
  saga: { n: '任務錄・追蹤', s: '任務錄', d: 10, m: 1, ...qm('saga') },
  go: { n: '自動前往任務地點', s: '前往任務', d: -1, m: 1, ...qm('go') },
  auto: { n: '自動打怪・採集（開關）', s: '自動', d: -1, m: 1, ...qm('auto') },
  pause: { n: '暫歇・設定', d: -1, m: 1, ...K('pause') },
  skillBook: { n: '技能書', d: -1, m: 1, ...K('skillBook') },
  sheet: { n: '角色與加點', s: '角色', d: -1, m: 1, ...K('sheet') },
  craft: { n: '煉丹', d: -1, m: 1, ...qm('craft') },
  forge: { n: '煉器', d: -1, m: 1, ...qm('forge') },
  farm: { n: '靈田', d: -1, m: 1, ...qm('farm') },
  social: { n: '社交', d: -1, m: 1, ...qm('social') },
  mp: { n: '連線', d: -1, m: 1, ...qm('mp') },
  qz: { n: '青州大地圖', d: -1, m: 1, ...qm('qz') },
  love: { n: '人緣冊', d: -1, m: 1, dn: () => qm('love').dn() },
  tower: { n: '修練塔', d: -1, m: 1, ...qm('tower') },
  core: { n: '妖核', d: -1, m: 1, ...qm('core') },
  zoom: { n: '鏡頭遠近（近・中・遠輪換）', s: '鏡頭遠近', d: 15, dn: zoomNext },
  camBack: { n: '鏡頭回正', d: -1, dn: camBack }
};      // d default button · e must never get lost · m has a tile in the quick menu · u how it is done without a button
const okB = b => Number.isInteger(b) && b >= -1 && b < N;
const bindOf = id => (C.bind[id] != null ? C.bind[id] : ACT[id].d);
const clash = (a, b) => !(ACT[a].c && ACT[b].c && ACT[a].c !== ACT[b].c);
// saved data: version 3 = single buttons only. Before that a second layer existed (values ≥ 100) and other defaults (LIVE). A button the player had
// chosen himself stays; combinations are dropped; the rest takes its new default, and what must not get lost takes the next free button instead.
const LIVE = { attack: 2, jump: 0, dodge: 1, descend: 1, interact: 3, melee: 5, ranged: 7, buff: 4, pill: 12, lock: 11, meditate: 13, pause: 9, map: 8, quick: 15, bag: 14, saga: 10 }, VER = 3;
function migrate() {
  const old = C.bind, put = {}, ids = Object.keys(ACT), at = (id, b) => ids.filter(k => k !== id && put[k] === b && clash(k, id)); C.bind = {};
  for (const id of ids) { const b = old[id]; if (okB(b) && b >= 0 && b !== LIVE[id] && !at(id, b).length) put[id] = b; }
  const mine = new Set(Object.keys(put)); if (!mine.size) return;
  for (const id of ids) if (put[id] == null && ACT[id].d >= 0 && !at(id, ACT[id].d).length) put[id] = ACT[id].d;
  for (const id of ids) if (ACT[id].e && put[id] == null) {
    const L = [LIVE[id], ACT[id].d]; for (let i = 0; i < N; i++) L.push(i); let b = L.find(i => i != null && !ids.some(k => put[k] === i && (!ACT[id].c || clash(k, id) || k === id)));
    if (b == null) b = L.find(i => i != null && at(id, i).every(k => !ACT[k].e && !mine.has(k))); if (b == null) b = L.find(i => i != null && at(id, i).every(k => !ACT[k].e));
    for (const k of at(id, b)) delete put[k]; put[id] = b;
  }
  for (const id of ids) { const b = put[id] == null ? -1 : put[id]; if (b !== ACT[id].d) C.bind[id] = b; }
}
function tidy() {      // broken data: unknown actions or buttons, two actions on one button
  for (const k in C.bind) if (!ACT[k] || !okB(C.bind[k])) delete C.bind[k];
  if (bindOf('quick') < 0) delete C.bind.quick; const ids = Object.keys(ACT); for (const a of ids) for (const b of ids) if (a < b && bindOf(a) >= 0 && bindOf(a) === bindOf(b) && clash(a, b)) { C.bind = {}; return; }
}
if (C.v !== VER) { try { migrate(); } catch (e) { C.bind = {}; err('migrate', e); } C.v = VER; if (SV.pad) SV.pad = C; }      // written with the next change of any setting; until then every start gives the same result
tidy();
let TAB = null;
function table() {      // [button] → action ids; rebuilt only when a binding changes
  if (TAB) return TAB; TAB = []; for (let i = 0; i < N; i++) TAB.push([]); for (const id in ACT) { const b = bindOf(id); if (b >= 0) TAB[b].push(id); } return TAB;
}
/** Give an action a button (-1 = none); whoever had it receives the old one, or none. Returns the ids that changed with it, or null when it is not possible: the quick menu always keeps a button. */
function rebind(id, b) {
  const old = bindOf(id); if (old === b) return []; if (b < 0) { if (id === 'quick') return null; C.bind[id] = -1; TAB = null; save(); return []; }
  const hit = []; for (const k in ACT) if (k !== id && bindOf(k) === b && clash(k, id)) hit.push(k); if (old < 0 && hit.includes('quick')) return null;
  const mates = hit.length && old >= 0 ? Object.keys(ACT).filter(k => k !== id && bindOf(k) === old && hit.some(h => clash(h, k))) : [];      // 閃避／下降 share a button: they move together when a plain action needs it
  C.bind[id] = b; for (const k of hit) C.bind[k] = old; for (const k of mates) C.bind[k] = b;
  TAB = null; save(); return hit;
}

// =====================================================================================================
// 3. key glyphs, drawn as SVG in Xbox / PlayStation / Switch / neutral style
// =====================================================================================================
const NAMES = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3', '十字上', '十字下', '十字左', '十字右'],
  ps: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', '十字上', '十字下', '十字左', '十字右'],
  ns: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '＋', 'L3', 'R3', '十字上', '十字下', '十字左', '十字右'],
  gen: ['下鈕', '右鈕', '左鈕', '上鈕', 'L1', 'R1', 'L2', 'R2', 'Select', 'Start', 'L3', 'R3', '十字上', '十字下', '十字左', '十字右']
};
if (!NAMES[C.glyph]) C.glyph = 'auto';
const LS = 20, RS = 21, DP = 22;
let padId = '', padStd = true;
function styleOf() {
  if (C.glyph !== 'auto') return NAMES[C.glyph] ? C.glyph : 'gen'; const s = padId;
  if (/054c|sony|dualshock|dualsense|playstation|\bps[2-5]\b|^wireless controller/i.test(s)) return 'ps';
  if (/057e|nintendo|switch|joy-?con|^pro controller/i.test(s)) return 'ns';
  if (/045e|xbox|xinput|x-box|microsoft|2dc8|8bitdo|0b05|raikiri|\brog\b/i.test(s) || padStd) return 'xbox';
  return 'gen';
}
const nameOf = b => { const L = NAMES[styleOf()]; return b === LS ? '左搖桿' : b === RS ? '右搖桿' : b === DP ? '十字鍵' : b < 0 ? '選單' : L[b]; };
const sv = (w, s) => '<svg viewBox="0 0 ' + w + ' 24" style="width:' + (w / 24 * 1.5).toFixed(2) + 'em" aria-hidden="true">' + s + '</svg>';
const tx = (x, y, z, t, f) => '<text x="' + x + '" y="' + y + '" font-size="' + z + '" font-weight="800" text-anchor="middle" fill="' + (f || '#f6efe0') + '" font-family="Arial,Helvetica,sans-serif">' + t + '</text>';
const DISC = '<circle cx="12" cy="12" r="10.6" fill="#1f2226" stroke="#c9a45c" stroke-width="1"/>';
function draw(b, st) {
  if (b < 4) {
    if (st === 'xbox') return sv(24, DISC + tx(12, 17, 14, 'ABXY'[b], ['#7fd069', '#f2675a', '#6cb0f5', '#f3cf4a'][b]));
    if (st === 'ns') return sv(24, DISC + tx(12, 17, 14, 'BAYX'[b]));
    if (st === 'ps') return sv(24, DISC + '<g fill="none" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" stroke="' + ['#93b9f0', '#f47f86', '#eaa2cf', '#62d3b4'][b] + '">' + ['<path d="M7.800 7.800l8.400 8.400M16.200 7.800l-8.400 8.400"/>', '<circle cx="12" cy="12" r="5"/>', '<path d="M7.500 7.500h9v9h-9z"/>', '<path d="M12 6.600l5.400 9.200H6.600z"/>'][b] + '</g>');
    const P = [[12, 17.6], [17.6, 12], [6.4, 12], [12, 6.4]]; return sv(24, DISC + P.map((p, i) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i === b ? 3.3 : 2) + '" fill="' + (i === b ? '#ffd873' : 'none') + '" stroke="' + (i === b ? '#ffd873' : '#8d8778') + '" stroke-width="1"/>').join(''));
  }
  if (b < 8) { const t = b > 5, n = NAMES[st][b], w = 32; return sv(w, '<path d="' + (t ? 'M3 21.500V9.500C3 4.500 6 2.500 10 2.500h12c4 0 7 2 7 7v12z' : 'M2 19V11C2 7 5 5 9 5h14c4 0 7 2 7 6v8z') + '" fill="#1f2226" stroke="#c9a45c"/>' + tx(16, t ? 17 : 16.8, 11.5, n)); }
  if (b === 8 || b === 9) {
    if (st === 'xbox') return sv(24, DISC + '<g fill="none" stroke="#f6efe0" stroke-width="1.700" stroke-linecap="round">' + (b === 9 ? '<path d="M7.500 8.500h9M7.500 12h9M7.500 15.500h9"/>' : '<path d="M6.800 7.500h7v6h-7z"/><path d="M10.200 13.700v2.800h7v-6h-3.200"/>') + '</g>');
    if (st === 'ns') return sv(24, DISC + '<path d="' + (b === 9 ? 'M12 7v10M7 12h10' : 'M7 12h10') + '" stroke="#f6efe0" stroke-width="2.300" stroke-linecap="round"/>');
    if (st === 'ps') return sv(30, '<rect x="1.500" y="4" width="27" height="16" rx="8" fill="#1f2226" stroke="#c9a45c"/><g stroke="#f6efe0" stroke-width="1.800" stroke-linecap="round">' + (b === 9 ? '<path d="M10 8.500h10M10 12h10M10 15.500h10"/>' : '<path d="M15 7.500v5M9 9l2.700 4.500M21 9l-2.700 4.500"/>') + '</g>');
    return sv(40, '<rect x="1" y="4.500" width="38" height="15" rx="7.500" fill="#1f2226" stroke="#c9a45c"/>' + tx(20, 15.700, 10, b === 9 ? 'START' : 'SELECT').replace('font-size="10"', 'font-size="' + (b === 9 ? 10 : 8.5) + '"'));
  }
  if (b === LS || b === RS || b === 10 || b === 11) {
    const L = b === LS || b === 10 ? 'L' : 'R', mv = b >= 20;
    return sv(24, '<circle cx="12" cy="12" r="' + (mv ? 7.4 : 9) + '" fill="#1f2226" stroke="#c9a45c" stroke-width="1"/>' + (mv ? '<g fill="#e8c878"><path d="M12 .6l2.600 2.800H9.400zM12 23.400l2.600-2.800H9.400zM.6 12l2.800-2.600v5.200zM23.400 12l-2.800-2.600v5.200z"/></g>' + tx(12, 16, 11, L) : tx(12, 13.200, 9.5, L) + '<path d="M8.600 15.300h6.800L12 19z" fill="#e8c878"/>'));
  }
  const cr = 'M9 2.500h6v6.500h6.500v6H15v6.500H9V15H2.500V9H9z', arm = ['M9.700 3.200h4.600v6l-2.300 2.300-2.300-2.300z', 'M9.700 20.800h4.600v-6L12 12.500l-2.300 2.300z', 'M3.200 9.700v4.600h6l2.300-2.300-2.300-2.300z', 'M20.800 9.700v4.600h-6L12.500 12l2.300-2.300z'];
  return sv(24, '<path d="' + cr + '" fill="#1f2226" stroke="#c9a45c" stroke-linejoin="round"/>' + (b === DP ? '' : '<path d="' + arm[b - 12] + '" fill="#ffd873"/>'));
}
let GC = {}, GCS = '';
function glyph(b) {
  const st = styleOf(); if (st !== GCS) { GC = {}; GCS = st; }
  return GC[b] || (GC[b] = '<xp-k class="xp-g" role="img" aria-label="' + esc(nameOf(b)) + '">' + draw(b, st) + '</xp-k>');      // own tag names: the panels style their spans
}
const OK = () => (C.swap ? 1 : 0), NO = () => (C.swap ? 0 : 1);
// token → glyph; tokens: an action id, or @ok @no @x @y @lb @rb @lt @rt @ls @rs @dp @l3
const TOK = { '@ok': OK, '@no': NO, '@x': () => 2, '@y': () => 3, '@lb': () => 4, '@rb': () => 5, '@lt': () => 6, '@rt': () => 7, '@ls': () => LS, '@rs': () => RS, '@dp': () => DP, '@r3': () => 11 };
const tk = t => { const b = TOK[t] ? TOK[t]() : bindOf(t); return b >= 0 ? glyph(b) : ACT[t].m ? glyph(bindOf('quick')) + '選單' : ACT[t].u ? fmt(ACT[t].u) : '（未設按鍵）'; };
const fmt = s => esc(s).replace(/\{([@\w]+)\}/g, (m, t) => (TOK[t] || ACT[t] ? tk(t) : m));

// =====================================================================================================
// 4. reading a pad: standard mapping, a remembered or guessed map for the rest
//    source: { b: button } | { a: axis, s: ±1, r: value at rest } | { h: hat axis, v: value }
// =====================================================================================================
const rd = (g, s) => {
  if (!s) return 0; if (s.b != null) { const q = g.buttons[s.b]; return q ? (q.value > 0 && q.value < 1 ? q.value : q.pressed || q.value >= 1 ? 1 : 0) : 0; }      // a half-pulled trigger already counts as pressed for the browser: its value decides
  if (s.a != null) { const v = (g.axes[s.a] || 0) - s.r, d = s.s - s.r; return Math.abs(d) < .05 ? 0 : clamp(v / d, 0, 1); }
  const v = g.axes[s.h]; if (!(v >= -1.02 && v <= 1.02)) return 0; let d = Math.abs(Math.round((v + 1) * 3.5) - Math.round((s.v + 1) * 3.5)); if (d > 4) d = 8 - d; return d <= 1 ? 1 : 0;      // eight-way hat: ±1 step = a diagonal
};
const mk = (bs, ax) => ({ b: bs, a: ax, g: true });      // g: a guess, not set by the player
const STD = mk([...Array(N).keys()].map(b => ({ b })), [0, 1, 2, 3].map(a => ({ a, s: 1 })));
function guess(g) {
  if (g.mapping === 'standard') return STD;
  if (g.axes.length >= 10) return mk([1, 2, 0, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(b => ({ b })).concat([-1, 1 / 7, 5 / 7, -3 / 7].map(v => ({ h: 9, v }))), [0, 1, 2, 5].map(a => ({ a, s: 1 })));      // the usual Windows DirectInput order
  if (g.axes.length === 8 && g.buttons.length <= 11) return mk([0, 1, 2, 3, 4, 5].map(b => ({ b })).concat([{ a: 2, s: 1, r: -1 }, { a: 5, s: 1, r: -1 }, { b: 6 }, { b: 7 }, { b: 9 }, { b: 10 }, { a: 7, s: -1, r: 0 }, { a: 7, s: 1, r: 0 }, { a: 6, s: -1, r: 0 }, { a: 6, s: 1, r: 0 }]), [0, 1, 3, 4].map(a => ({ a, s: 1 })));      // the raw Linux order of Xbox-type pads
  return STD;
}
const okMap = m => m && Array.isArray(m.b) && Array.isArray(m.a) && m.a.length === 4;
const mapOf = g => { const m = C.maps[g.id]; return okMap(m) ? m : guess(g); };

// =====================================================================================================
// 5. state of the module
// =====================================================================================================
let raf = 0, act = -1, on = false, last = 0, gate = false, blurred = false, padNow = null, padMap = STD, padMapId = null, hello = false, root = null, dt = 0;
const SEEN = new Map();      // pad index → { b: previous buttons, x: previous "stick out" }
function noteActivity(g, t) {      // true when something was newly pressed or pushed on this pad since the last frame
  const nb = g.buttons.length, na = g.axes.length, std = g.mapping === 'standard'; let q = SEEN.get(g.index);
  if (!q || q.b.length !== nb || q.r.length !== na) { q = { b: new Uint8Array(nb), r: Float32Array.from(g.axes), l: Float32Array.from(g.axes), t: new Float64Array(na).fill(t), z: Array.from(g.axes, v => !std && (v <= -.9 || v > 1.02)), x: 0 }; if (std) q.r.fill(0, 0, 4); SEEN.set(g.index, q); }
  let hit = false, any = false;
  for (let i = 0; i < nb; i++) { const p = g.buttons[i].pressed || g.buttons[i].value > .5 ? 1 : 0; if (p) any = true; if (p && !q.b[i]) hit = true; q.b[i] = p; }
  let x = 0;
  for (let i = 0; i < na; i++) {
    const v = g.axes[i]; if (v !== q.l[i] && Math.abs(v - q.l[i]) > .004) { q.l[i] = v; q.t[i] = t; }
    const still = t - q.t[i]; if (q.z[i] && still > 500 && Math.abs(v) < .2) q.z[i] = false;      // z: rests at the end of its way, so it is a trigger or a hat and no stick
    if (Math.abs(v - q.r[i]) > .5) { if (!(std && i < 4) && still > 2500) q.r[i] = v; else x = 1; }      // first seen while it was held, or a trigger that only now reports its rest value
  }
  if (x) any = true; if (x && !q.x) hit = true; q.x = x; q.any = any; return hit;
}
function releaseAll() {
  for (let i = 0; i < N; i++) HELD[i] = null;
  for (const c of [...own]) keyUp(c);
  stick(0, 0, 0); if (stageDn) stageDrag(0, 0, true);
}
let vOwn = false;
function stick(x, y, m) {      // same fields as the touch stick; only taken back if we were the one pushing it
  if (m > 0) { vOwn = true; VPAD.act = true; VPAD.mx = x * m; VPAD.mz = -y * m; VPAD.m = m; }
  else if (vOwn) { vOwn = false; VPAD.act = false; VPAD.mx = VPAD.mz = VPAD.m = 0; }
}
const ST = { x: 0, y: 0, m: 0 }, SR = { x: 0, y: 0, m: 0 };
function radial(o, x, y, dz) { const r = Math.hypot(x, y); if (r <= dz) { o.x = o.y = o.m = 0; return; } o.x = x / r; o.y = y / r; o.m = Math.min(1, (r - dz) / (.95 - dz)); }

function start() { if (!raf) { last = now(); raf = requestAnimationFrame(poll); } }
function lostPad() {      // the pad in use is gone: let go of everything and pause
  const was = on; act = -1; releaseAll(); if (QK.held) quickClose(); QK.from = 0; B.fill(0); V.fill(0); AX.fill(0); ST.m = SR.m = 0; padNow = null; WZ = CAP = null; TEST = false; setOn(false);
  if (was) { toast('手把已中斷，請重新連接或改用鍵鼠'); if (XX.state === 'play' && !findRoot()) XX.ui.open('pause'); } if (PG.on) render();
}
function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; act = -1; padNow = null; }
function poll() {
  raf = requestAnimationFrame(poll); const t = now(); dt = Math.min(.1, (t - last) / 1000); last = t;
  try { frame(t); } catch (e) { err('poll', e); }
}
function frame(t) {
  const L = navigator.getGamepads(); let n = 0, cur = null, neu = null;
  for (let i = 0; i < L.length; i++) { const g = L[i]; if (!g || !g.connected) continue; n++; const h = noteActivity(g, t); if (g.index === act) cur = g; if (h && (!neu || g.index === act)) neu = g; }
  if (act >= 0 && !cur) lostPad();      // gone from the list before the browser says so
  if (!n) { stop(); return; }
  if (neu && neu !== cur) { const q = cur && SEEN.get(act); if (!cur || !q.any) { act = neu.index; cur = neu; } }      // last pad used wins, but never while the other one is being held (one pad that shows up twice)
  if (!cur) return;
  padNow = cur; if (padId !== cur.id || padStd !== (cur.mapping === 'standard')) { padId = cur.id; padStd = cur.mapping === 'standard'; GCS = ''; if (on) { undeco(); deco(body); } }
  if (padMapId !== cur.id) { padMapId = cur.id; padMap = mapOf(cur); }
  if (WZ) { hideUI(); wizTick(cur, t); return; }
  if (QK.held && !$('#xhQuickMenu.on')) quickFree();      // closed by a click elsewhere
  let any = false;
  for (let i = 0; i < N; i++) { V[i] = rd(cur, padMap.b[i]); B0[i] = B[i]; B[i] = V[i] > (i === 6 || i === 7 ? (B[i] ? .2 : .4) : B[i] ? .35 : .5) ? 1 : 0; if (B[i]) any = true; }
  for (let i = 0; i < 4; i++) { const s = padMap.a[i]; AX[i] = !s || padMap.g && SEEN.get(cur.index).z[s.a] ? 0 : (cur.axes[s.a] || 0) * s.s; }
  if (blurred || D.hidden) { gate = true; }
  if (gate) { if (any || blurred || D.hidden) { B.fill(0); return; } gate = false; }
  radial(ST, AX[0], AX[1], C.dz); radial(SR, AX[2], AX[3], C.dzR); if (!on) { if (ST.m < .4) ST.m = 0; if (SR.m < .4) SR.m = 0; }      // keyboard and mouse in use: a worn stick must not steer
  if (neu === cur && neu) setOn(true); else if (!on && !any && !ST.m && !SR.m && !vOwn) { live(); return; }
  live();
  if (CAP) { capTick(t); ring(); return; }
  if (TEST) { testTick(t); return; }
  if (!padStd && !okMap(C.maps[padId])) offerWizard(cur, t);
  const r = findRoot();
  if (r !== root) enter(r, t);
  if (root) menu(t); else if (XX.state === 'play') play(t); else if (vOwn || own.size) releaseAll();
  if (on) { ring(); if (!barK || t - barT > 200) { barT = t; bar(); } }
}

// =====================================================================================================
// 6. play
// =====================================================================================================
const act_ = f => { const F = XX.fight; if (F) F.user++; try { f(); } finally { if (F) F.user--; } };      // user: what opens now was asked for, it is no popup (79-fight.js)
// ---- the quick menu, called up with one button. The game stands still behind it, as behind every other panel; its tiles start from play again.
// from: 1 = a tile was just used, 2 = in a panel that came from it: B leads back to the menu, Menu and View to the game.
const QK = { held: false, from: 0, t: 0, back: -1e9 };
function quickOpen() { if (XX.state === 'play') { XX.setState('paused'); QK.held = true; } XX.hud.setQuickMenu(true); if (!$('#xhQuickMenu.on')) quickFree(); }
function quickFree() { if (!QK.held) return; QK.held = false; if (XX.state === 'paused' && !(XX.ui.isOpen && XX.ui.isOpen())) XX.setState('play'); }
function quickClose() { XX.hud.setQuickMenu(false); quickFree(); }
let flick = 0, flickT = 0;      // 0 armed, 1 moving out, 2 done until the stick comes back
function play(t) {
  const T = table(), P = S0.player;
  for (let i = 0; i < N; i++) {
    if (XX.boat && XX.boat.aboard && B[i] !== B0[i] && !HELD[i] && XX.boat.padKey(i, !!B[i])) continue;      // 在自己的飛舟上：升、降、武裝、加力、停泊
    if (B[i] && !B0[i]) {
      const L = T[i]; let id = null; for (const k of L) { const c = ACT[k].c; if (!c || (c === 'f') === !!P.fly) { id = k; break; } }
      if (id && i > 9 && i < 12 && ACT[id].m && XX.fight && XX.fight.on) id = null;      // a stick is easily pushed in by accident while fighting: no panel then (the quick menu still has it)
      if (id) { const h = HELD[i] = { id, r: null }; const a = ACT[id]; if (a.dn) act_(() => { h.r = a.dn(); }); }
    } else if (!B[i] && HELD[i]) { const h = HELD[i], a = ACT[h.id]; HELD[i] = null; if (a.up) a.up(h.r); }
  }
  if (XX.state !== 'play' || findRoot()) { releaseAll(); return; }
  if (ST.m > 0) stick(ST.x, ST.y, ST.m); else stick(0, 0, 0);
  // ---- camera ----
  const hard = XX.isHardLock && XX.isHardLock();
  if (hard) {
    if (SR.m < .3) flick = 0; else if (!flick) { flick = 1; flickT = t; }
    if (flick === 1 && SR.m > .8) { if (t - flickT < 170) { swap(SR.x, SR.y); flick = 3; } else flick = 2; }
    if (flick === 3 || flick === 1) return;
  } else flick = 2;
  if (SR.m > 0) {
    const m = Math.pow(SR.m, 1.7), tg = XX.target && XX.target(); let k = C.sens, kx = 1;
    if (tg && isFinite(tg.x) && cam.pos) { const off = Math.abs(XX.angDiff(Math.atan2(tg.x - cam.pos[0], tg.z - cam.pos[2]), cam.yaw)); if (off < .16) k *= .55 + .45 * off / .16; }
    if (hard) kx = .45;
    cam.yaw -= SR.x * m * dt * 3.1 * k * kx;
    cam.pitch = clamp(cam.pitch - SR.y * m * dt * 2 * k * (C.inv ? -1 : 1), -1.35, .45);
  }
}
/** Right-stick flick while locked: the next enemy in that direction on the screen. */
function swap(x, y) {
  const me = XX.target(), P = S0.player; if (!me) return; let best = null, bs = 1e9;
  const yaw = e => Math.atan2(e.x - P.x, e.z - P.z), y0 = yaw(me), d0 = Math.hypot(me.x - P.x, me.z - P.z), side = Math.abs(x) >= Math.abs(y);
  for (const T of tgScan()) { if (T.kind !== 'xx' || T.ref === me) continue; const e = T.ref, d = Math.hypot(e.x - P.x, e.z - P.z), a = -XX.angDiff(yaw(e), y0) * Math.sign(x); const s = side ? (a > .01 ? a + Math.abs(d - d0) * .03 : 1e9) : (y < 0 ? d - d0 : d0 - d) > .3 ? Math.abs(d - d0) + Math.abs(a) * 3 : 1e9; if (s < bs) { bs = s; best = e; } }
  if (best && XX.lockOn(best)) { toast('鎖定：' + (best.name || '目標')); rumble(0, .25, 40); }
}

// ---- vibration ----
let rumT = 0, rumK = 0, shk = 0;
function rumble(strong, weak, ms) {
  if (!(C.vib > 0) || !padNow || !on) return; const t = now(), k = strong + weak; if (t < rumT && k <= rumK) return; rumT = t + ms; rumK = k;
  const a = padNow.vibrationActuator; strong = Math.min(1, strong * C.vib * 1.4); weak = Math.min(1, weak * C.vib * 1.4);
  try {
    if (a && a.playEffect) { const p = a.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: strong, weakMagnitude: weak }); if (p && p.catch) p.catch(() => {}); }
    else { const h = padNow.hapticActuators && padNow.hapticActuators[0]; if (h && h.pulse) h.pulse(Math.max(strong, weak), ms); }
  } catch (e) { /* no motor */ }
}
XX.on('basicHit', i => rumble(i >= 2 ? .28 : .08, i >= 2 ? .4 : .28, i >= 2 ? 120 : 60));
XX.on('enemyHit', (e, d, crit) => { if (!on || !e || e.hitDot) return; if (e.hitSlot && e.hitSlot !== 'basic') rumble(crit ? .5 : .25, .45, crit ? 150 : 100); else if (crit) rumble(.3, .4, 110); });
XX.on('playerHit', (left, o) => { if (!on || (o && o.dot) || !(left > 0)) return; const k = clamp(left / Math.max(1, XX.player.hpMax) * 3, .15, .8); rumble(.25 + k * .7, .3 + k * .4, 140 + k * 200); });
XX.on('land', h => { if (on && h > 7) rumble(h > 13 ? .5 : .12, .25, h > 13 ? 160 : 70); });
XX.on('playerDead', () => rumble(.9, .6, 500));
XX.drawUI.push(function padShake() { if (!on || typeof HIT === 'undefined') return; const s = HIT.shake || 0; if (s - shk > .3 && s > .34) rumble(clamp(s, .35, .9), .4, 220); shk = s; });      // slams near the player shake the camera: feel the strong ones

// =====================================================================================================
// 7. menus: which panel is on top, and what can be focused in it
// =====================================================================================================
const CS = 'button,a[href],input:not([type=hidden]):not([type=file]),select,textarea,summary,[role=button],[data-a],[data-sel],[data-plot],[data-ins],.xp-nd';
// k id · q selector (it exists only while open) · ex further elements · tabs LB/RB · sub LT/RT · item focus = select · start where the ring begins, without a press · go the main button of the selected item · x / y extra buttons · back what B does (default: the panel's own close button)
const esc_ = () => { EV.code = 'Escape'; XX.input('Escape', true, EV); XX.keys.delete('Escape'); };
const skip = () => { const s = XX.state; esc_(); if (s === 'play' && XX.state === 'paused') XX.ui.close(); };      // Esc on a story card also opens the pause menu
const RT_ = [
  { k: 'lost', q: '#xxLost', back: () => {} },
  { k: 'kick', q: '#xxMpKick', back: () => {} },
  { k: 'pad', q: '#xpPad.on', tabs: '.pt button', back: () => padClose() },
  { k: 'dan', q: '#xxDan.on', tabs: '.d-t button' },
  // 煉丹、煉器（93-0-craft-kit.js）：對話框、演出、結果各自接手，再來才是整個畫面
  // 三合升品（93-f-fuse-ui.js）：對話框、演出、照方自動合、挑詞綴、整個畫面
  { k: 'fuD', q: '#xxFuse.on .ck-dlg.on', back: () => XX.fuseUi.back() },
  { k: 'fuP', q: '#xxFuse.anim .fu-sk', none: true, ok: () => XX.fuseUi.act('skip', ''), back: () => XX.fuseUi.act('skip', ''), hint: [['@ok', '略過']] },
  { k: 'fuR', q: '#xxFuse.on .fu-stop', none: true, ok: () => XX.fuseUi.act('stop', ''), back: () => XX.fuseUi.act('stop', ''), hint: [['@ok', '停']] },
  { k: 'fuC', q: '#xxFuse.pick', tabs: '.fu-part button', start: '.fu-af', x: '.fu-pick .ck-go:not([disabled])', xn: '就這樣', back: () => XX.fuseUi.back() },
  { k: 'fuse', q: '#xxFuse.on', tabs: '.fu-part button', sub: '.fu-act button', start: '.fu-it', x: '.fu-dk .ck-go:not([disabled])', xn: '合成', y: '.fu-dk [data-a=fill]', yn: '自動放入', yo: 1, back: () => XX.fuseUi.back() },
  { k: 'ckD', q: '.ck.on .ck-dlg.on', back: () => XX.craftKit.live().back() },
  { k: 'ckP', q: '.ck.play .ck-sk', none: true, ok: () => XX.craftKit.live().act('skip', ''), back: () => XX.craftKit.live().act('skip', ''), hint: [['@ok', '略過']] },
  { k: 'ckR', q: '.ck.res .ck-rs', back: () => XX.craftKit.live().back() },
  { k: 'craft', q: '#xxAlch.on', tabs: '.ck-l .ck-ph button', sub: '.ck-tb button', item: '.ck-rx', go: '.ck-go:not([disabled])', back: () => XX.craftKit.live().back() },
  { k: 'forge', q: '#xxForge.on', tabs: '.fg-md button', sub: '.fr-tb button,.fg-gr button', item: '.ck-rx', go: '.ck-go:not([disabled])', back: () => XX.craftKit.live().back() },
  { k: 'social', q: '#xxSocialPanel.on', tabs: '.sc-tabs button', sub: '[data-ch]' },
  { k: 'farm', q: '#xxFarmPanel.on', tabs: '[data-zone]', sub: '.fm-fl button', item: '[data-plot],[data-seed]', go: '.fm-go:not([disabled])', y: '.fm-all:not([disabled])', yn: '全部收成', yo: 1 },
  { k: 'qz', q: '#qzMap.open', item: '.xp-nd', go: '#qzSide .qz-btn:not(#qzBoat):not([disabled])', open: qzNodes },
  { k: 'btN', q: '#btN.on', item: '.ps button', go: '.ok', back: () => XX.boat.nameBack() },      // 飛舟（99-s-boat-*.js）
  { k: 'btE', q: '#btE.on', back: () => XX.boat.filmSkip() },
  { k: 'hdT', q: '#hdT.on', none: true, ok: () => XX.hdTiger.skip(), back: () => XX.hdTiger.skip(), hint: [['@ok', '略過']] },      // 山君與小虎重逢
  { k: 'btS', q: '#btS.on', none: true, ok: () => XX.boat.filmSkip(), back: () => XX.boat.filmSkip(), hint: [['@ok', '略過']] },
  { k: 'btK', q: '#btK.on', tabs: '.tb button', sub: '.sb button', item: '.it', go: '.dt .go:not([disabled])', back: () => XX.boat.panel.close(), stage: '.stg' },
  { k: 'gm', q: '#xxGm.on', tabs: '.gm-tabs button' },
  { k: 'mp', q: '#xxMpPanel.on' },
  { k: 'yh', q: '#xxYh.on' },
  { k: 'eq', q: '#xxEq.on', tabs: '.flt [data-a=flt]', sub: '.xx-sw button', item: '[data-a=item],[data-a=slot]', go: '.dt [data-a=act]:not([disabled])', stage: '.fig' },
  { k: 'bag', q: '#xxBag.on', own: 1, tabs: '.cats button:not([disabled])', sub: '.xx-sw button', item: '[data-a=item]', go: '.ca .go' },
  { k: 'cshop', q: '#xxCShop.on', tabs: '.xx-sw button', sub: '.so button', item: '[data-a=item]', go: '.ca .go:not(.b2):not([disabled])', back: () => XX.cityShop.ui.back() },      // 青州城的店鋪（99-rk-shop-2-ui.js）
  { k: 'innM', q: '#xxInnM.on', tabs: '.xx-sw button', item: '[data-a=item]', go: '.ca .go:not([disabled])', back: () => XX.inn.menu.back() },      // 孫羊正店的菜牌（99-ry-inn-4-play.js）
  { k: 'innG', q: '#ryGame.on', none: true, raw: () => XX.inn.duel.pad(PADQ), back: () => XX.inn.duel.back() },      // 鬥酒：照著拍子按 A（99-ry-inn-5-games.js）
  { k: 'innD', q: '#ryDine.on', none: true, raw: () => XX.inn.dinePad(PADQ), back: () => XX.inn.rise() },      // 坐在桌邊：B 或推搖桿起身
  { k: 'ren', q: '#xxRen.on', tabs: '.cats button', item: '.gr [data-a=item]', go: '.ca .go:not([disabled])', back: () => XX.renBook.back() },      // 人緣冊（99-zr-ren-4-book.js）
  { k: 'saga', q: '#xxSaga.on', tabs: 'nav button' },
  { k: 'weiN', q: '#weiNail.on', none: true, raw: () => XX.weiNail.pad(PADQ), back: () => XX.weiNail.back() },      // 拔釘：按住 A
  { k: 'weiV', q: '#weiBook.on .vw.on', back: () => XX.weiBook.back() },      // 案卷：單獨看一件、兩件對照
  { k: 'weiB', q: '#weiBook.on', back: () => XX.weiBook.back() },
  { k: 'cards', q: '#xhCards.on', none: true, ok: skip, back: skip, hint: [['@ok', '略過']] },
  { k: 'over', q: '#xhOver.on .xh-panel.on' },
  { k: 'xcdlg', q: '#xcDlg.on' },
  { k: 'hmDlg', q: '#hmDlg.on', back: () => XX.home.ui.dlgBack() },
  { k: 'hmFr', q: '#hmF.on .rs.on', back: () => XX.home.cook.back() },
  { k: 'hmF', q: '#hmF.on', none: true, raw: () => XX.home.cook.pad(PADQ), back: () => XX.home.cook.back() },      // 看火候：按住 A 添柴
  { k: 'hmK', q: '#hmK.on', tabs: '.kt button', item: '.kc', go: '.ka .xh-btn.pri:not([disabled])', back: () => XX.home.panel.close() },
  { k: 'hmC', q: '#hmC.on', x: '.un:not([disabled])', xn: '退一段', y: '.ca .go:not([disabled])', yn: '放水', back: () => XX.home.canal.map.close() },      // 挖渠圖：A 接到這塊田
  { k: 'hmW', q: '#hmW.on', none: true, ok: () => XX.home.canal.skip(), back: () => XX.home.canal.skip(), hint: [['@ok', '略過']] },      // 開渠放水的那一幕
  { k: 'hmU', q: '#hmU.on', none: true, ok: () => XX.home.facSkip(), back: () => XX.home.facSkip(), hint: [['@ok', '略過']] },      // 設施升級的那一幕
  { k: 'hmM', q: '#hmM.on', none: true, ok: () => XX.home.sect.scene.next(), back: () => XX.home.sect.scene.skip(), hint: [['@ok', '往下聽'], ['@no', '略過']] },
  { k: 'sfR', q: '#sfR.on', none: true, ok: () => XX.shifu.rite.next(), back: () => XX.shifu.rite.skip(), hint: [['@ok', '往下聽'], ['@no', '略過']] },      // 拜師大典
  { k: 'hmW', q: '#hmW.on', none: true, ok: () => XX.home.dawn.skip(), back: () => XX.home.dawn.skip(), hint: [['@ok', '起身']] },
  { k: 'hmP', q: '#hmP.on', none: true, raw: () => XX.home.ui.pad(PADQ), back: () => XX.home.ui.back() },      // 佈置：自己讀搖桿與按鈕（一鍵一件事）
  { k: 'xhBook', q: '#xhBook.on', tabs: '.bk-tab', item: '.bk-n', go: '.bk-det .acts button:not([disabled])' },
  { k: 'xhMapP', q: '#xhMapP.on', none: true, map: true, hint: [['@ls', '移動'], ['@lt', ''], ['@rt', '縮放'], ['@y', '回到自己']] },
  { k: 'xhTalk', q: '#xhTalk.on', fresh: true, ok: talkOk },
  { k: 'xhPause', q: '#xhPause.on', back: () => XX.ui.close() },
  { k: 'xhSheet', q: '#xhSheet.on' },
  { k: 'modal', q: '#xhM.on .xh-panel.on' },
  { k: 'xc', q: 'body.xc-open #xcRoot', ex: '#xcCtl', tabs: '#xcRail button:not([hidden])', sub: '#xcBody .part button', x: '#xcBar [data-a=undo]:not([disabled])', xn: '上一步', y: '#xcBar [data-a=rand]', yn: '隨機本頁', stage: '#xcDrag', view: () => { const i = [...D.querySelectorAll('#xcCtl .gp:first-child button')], j = i.findIndex(b => b.classList.contains('on')); if (i.length) i[(j + 1) % i.length].click(); }, hint: [['@rs', '轉身・按下回正'], ['map8', '鏡頭']], r3: () => { const d = $('#xcDrag'); if (d) d.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); } },
  { k: 'dead', q: '#xhDead.on', wait: 1500, back: () => {} },
  { k: 'quick', q: '#xhQuickMenu.on', ex: '#mjBar button,#xxBondStop,#xhPrompt.on', x: '#xhHint.on .sk', xn: '不再提示', back: quickClose },
  { k: 'title', q: '#xhTitle.on', tabs: '.xh-modes button', back: () => {} }
];
const ALLQ = RT_.map(r => r.q).join(',');
for (const r of RT_) r.z = null;
function findRoot() {
  const L = D.querySelectorAll(ALLQ); if (!L.length) return null; let best = null, bz = -1;
  for (const e of L) { let r = null; for (const q of RT_) if (e.matches(q.q)) { r = q; break; } if (!r) continue;
    if (r.k === 'title' && XX.state !== 'title' || r.k === 'dead' && XX.state !== 'dead') continue;
    if (r.z == null) { let p = e; while (p.parentElement && p.parentElement !== body) p = p.parentElement; const z = parseInt(getComputedStyle(p).zIndex, 10); r.z = isFinite(z) ? z : 1; }
    if (r.z >= bz) { bz = r.z; best = r; best.el = e; } }
  if (best && best.k === 'title') { const l = D.getElementById('loading'); if (l && getComputedStyle(l).display !== 'none') return null; }
  return best;
}
let cur = null, sig = null, box = null, tEnter = 0, grd = 0, grdT = 0, fromItem = null, typing = false;
const MEM = {};
const isOn = e => /(^| )(on|sel|act)( |$)/.test(e.className && e.className.baseVal == null ? e.className : '') || e.getAttribute('aria-selected') === 'true';
const isText = e => e && (e.tagName === 'TEXTAREA' || e.tagName === 'INPUT' && !/^(range|checkbox|radio|button|submit|color|file)$/.test(e.type));
const vis = e => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
// the X / Y button of the open panel: its own first, and never one that cannot be seen (a closed bag keeps its 「服用」 in the page)
const own$ = s => { for (const e of root.el.querySelectorAll(s)) if (vis(e)) return e; for (const e of D.querySelectorAll(s)) if (vis(e)) return e; return null; };
const CLOSE = /^(✕|×|關閉( ?[（(].*)?)$/;
const isClose = e => e.classList.contains('xh-x') || e.tagName === 'BUTTON' && CLOSE.test(e.textContent.trim());
// the dots on her face (82-creator.js): A on one is a tap, which brings up its fine sliders in the panel
const faceDots = () => { const d = $('#xcDots'); return d && d.style.display !== 'none' && XX.creator && XX.creator._dots ? XX.creator._dots.list : []; };
const isDot = e => !!e && !!e.parentElement && e.parentElement.id === 'xcDots';
function dotTap(e) {
  const g = $('#xcDrag'), r = e.getBoundingClientRect(); if (!g) return;
  for (const n of ['pointerdown', 'pointerup']) g.dispatchEvent(new PointerEvent(n, { bubbles: true, cancelable: true, pointerId: 9002, pointerType: 'mouse', clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
  if (XX.creator._st.dot) { const i = $('#xcBody input[type=range]'); if (i) focus(i); }
}
function cands() {
  if (!root || root.none) return []; let L = [...root.el.querySelectorAll(CS)]; if (root.ex) for (const x of D.querySelectorAll(root.ex)) { if (x.matches('button,[id=xhPrompt]')) L.push(x); else L.push(...x.querySelectorAll('button')); }
  if (root.k === 'xc') for (const d of faceDots()) { d.el.title = d.name; L.push(d.el); }
  L = L.filter(e => !e.disabled && !e.ownerSVGElement && !(e.dataset.a === 'down') && !isClose(e) && vis(e) && getComputedStyle(e).visibility !== 'hidden');
  return L;
}
const sigOf = (e, L) => { const l = e.querySelector ? e.querySelector('.l') || e : e, s = e.tagName + '|' + e.id + '|' + JSON.stringify(e.dataset), t = (l.textContent || '').trim().slice(0, 14); let i = 0; for (const x of L || []) { if (x === e) break; if (x.tagName === e.tagName && x.id === e.id && JSON.stringify(x.dataset) === JSON.stringify(e.dataset)) i++; } return { s, t, i }; };
function find(g, L, strict) {
  if (!g) return null; const M = L.filter(e => sigOf(e).s === g.s); if (!M.length) return null;
  const T = M.filter(e => sigOf(e).t === g.t); if (T.length === 1) return T[0]; if (strict) return T[0] || null; if (/\{\}$/.test(g.s) && !/\|[^|]+\|/.test(g.s) && T.length) return near(T); return M[Math.min(g.i, M.length - 1)] || near(M);
}
function near(L) { if (!box) return L[0] || null; let b = null, bd = 1e9; for (const e of L) { const r = e.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - box.x, (r.top + r.height / 2 - box.y) * 1.6); if (d < bd) { bd = d; b = e; } } return b; }
function first(L) {
  if (!L.length) return null; const g = s => L.find(e => e.matches(s));
  if (root.item) { const I = L.filter(e => e.matches(root.item)); if (I.length) return I.find(isOn) || I[0]; }
  if (root.start && g(root.start)) return g(root.start);      // where the ring begins when a press does something (item would press it at once)
  if (root.k === 'over') return g('[data-a=n]') || g('.pri') || L[0];      // a question that costs something starts on 再想想
  if (root.k === 'xcdlg' && g('[data-a=n]')) return g('[data-a=n]');
  if (root.k === 'title') return g('.first') || g('.xh-mi') || L[0];
  if (root.k === 'xhTalk') return g('.tk-ch .xh-btn.pri:not(.dis)') || g('.tk-ch .xh-btn:not(.leave):not(.dis)') || L[0];
  if (root.k === 'xhSheet') { const p = L.find(e => /^[＋+]$/.test(e.textContent.trim())); if (p) return p; }
  if (root.k === 'pad') return L.find(e => !e.matches('.pt button')) || L[0];
  if (root.k === 'xc') { const I = L.filter(e => e.closest('#xcBody')); return I.find(e => isOn(e) && e.closest('.xc-pics,.part')) || I[0] || L[0]; }
  return L.find(e => !(root.tabs && e.matches(root.tabs))) || L[0];
}
function enter(r, t) {
  if (root && sig) MEM[root.k + (root.k === 'over' ? root.el.id : '')] = sig;
  if (!root && r) { releaseAll(); if (/^(xhTalk|cards|over)$/.test(r.k)) { grd = 1; grdT = t; } } else if (!r) grd = 0; if (root && root.map) mapOff(); if (stageDn) stageDrag(0, 0, true);
  const back = r && MEM[r.k + (r.k === 'over' ? r.el.id : '')], was = root; if (cur) hover(cur, false); root = r; cur = sig = box = fromItem = null; typing = false; tEnter = t; nav.t = 0; nav.lk = !was; barK = '';
  if (QK.from === 1 && r && r.k !== 'quick') QK.from = t - QK.t < 1500 ? 2 : 0;
  if (!r) { hideUI(); if (QK.from === 2) { QK.from = 0; if (t - QK.back < 500 && XX.state === 'play' && !(XX.fight && XX.fight.on)) quickOpen(); } return; }
  if (r.k === 'over' && r.el.id === 'xhHelp') helpBlock();
  if (r.open) try { r.open(); } catch (e) { err('open', e); }
  if (r.map) MP.on = false;
  // own: the page was opened for one item, and the remembered tile must not select another
  if (on && !r.none) { const L = cands(); if (back && !r.fresh && r.k !== 'over' && (r.k !== 'title' || was && was.k === 'over')) { let e = find(back, L); if (e && r.own && e.matches(r.item)) e = L.find(x => x.matches(r.item) && isOn(x)) || e; if (e) { focus(e, true); return; } } focus(first(L), was != null || true); }
}
function ensure() {      // the focus survives a redraw: same element, else its twin, else the nearest one
  if (!root || root.none) return; if (cur && cur.isConnected && !cur.disabled && vis(cur)) return;
  const L = cands(); let e = find(sig, L, root.fresh); if (!e) e = root.fresh ? first(L) : sig ? near(root.item && /cr-item|"a":"item"/.test(sig.s) ? L.filter(x => x.matches(root.item)).concat() : L) || near(L) : first(L); focus(e, true);
}
function hover(e, inn) {
  try { const r = e.getBoundingClientRect(), o = { bubbles: true, clientX: r.left + r.width * .6, clientY: r.top + r.height * .6, relatedTarget: null }; for (const n of inn ? ['mouseover', 'mousemove'] : ['mouseout']) e.dispatchEvent(new MouseEvent(n, o)); } catch (x) { /* tips are optional */ }
}
let quiet = false;
function focus(e, noScroll) {
  if (e === cur) return; if (cur && cur.isConnected) hover(cur, false); cur = e || null; if (!e) { sig = null; return; }
  const L = cands(); sig = sigOf(e, L); barK = '';
  if (root.item && e.matches(root.item) && !isOn(e) && !quiet) {      // selecting is harmless and shows the details at once
    quiet = XX.padSelecting = true; try { e.click(); } catch (x) { err('select', x); } quiet = XX.padSelecting = false;      // 只是移過去，不是按下去
    if (!e.isConnected || !vis(e)) { const n = find(sig, cands()); if (n) cur = n; }
  }
  if (cur) { if (!isDot(cur)) try { cur.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (x) { /* old browser */ } hover(cur, true); keep(); }
}
function keep() { if (!cur) return; const r = cur.getBoundingClientRect(); box = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
const scrollerOf = e => { for (let p = e; p && p !== body; p = p.parentElement) { if (p.scrollHeight > p.clientHeight + 3 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p; } return null; };
function mainScroller() {
  let s = cur && scrollerOf(cur.parentElement); if (s && root.el.contains(s)) return s; let ba = 0; s = null;
  for (const p of [root.el, ...root.el.querySelectorAll('div,main,section')]) if (p.scrollHeight > p.clientHeight + 3 && p.clientHeight > 40 && /auto|scroll/.test(getComputedStyle(p).overflowY)) { const a = p.clientHeight * p.clientWidth; if (a > ba) { ba = a; s = p; } }
  return s;
}
function move(dx, dy) {
  ensure(); const L = cands(); if (!cur) { focus(first(L)); return; }
  if (dx && /^(INPUT|SELECT)$/.test(cur.tagName) && adjust(cur, dx)) return;
  const a = cur.getBoundingClientRect(), sc = scrollerOf(cur.parentElement), sw = sc && sc.getBoundingClientRect(), more = sc && dy ? (dy > 0 ? sc.scrollHeight - sc.clientHeight - sc.scrollTop : sc.scrollTop) : 0; let best = null, bs = 1e9;
  for (const e of L) {
    if (e === cur || cur.contains(e) && !e.matches('button')) continue; let r = e.getBoundingClientRect(); const s2 = scrollerOf(e.parentElement);
    if (s2 && s2 !== sc && !(sc && s2.contains(cur))) { const w = s2.getBoundingClientRect(), k = clamp(0, w.top - r.bottom + 14, Math.max(w.top - r.bottom + 14, w.bottom - r.top - 14)); if (k) r = { left: r.left, right: r.right, width: r.width, height: r.height, top: r.top + k, bottom: r.bottom + k, off: Math.abs(k) }; }      // scrolled out of view in another column: it counts as standing at the edge of that column
    const cx = r.left + r.width / 2 - a.left - a.width / 2, cy = r.top + r.height / 2 - a.top - a.height / 2, al = dx ? cx * dx : cy * dy; if (al < 3) continue;
    const eg = dx ? (dx > 0 ? r.left - a.right : a.left - r.right) : dy > 0 ? r.top - a.bottom : a.top - r.bottom; if (eg < -Math.min(dx ? a.width : a.height, dx ? r.width : r.height) * .5) continue;
    const og = dx ? Math.max(0, r.top - a.bottom, a.top - r.bottom) : Math.max(0, r.left - a.right, a.left - r.right), oc = Math.abs(dx ? cy : cx);
    if (dx && og > Math.max(0, eg) * 1.5 + 260) continue;
    // a small button within the width of the wide row it belongs to is right there, however far to the side it sits (妖核: 打孔 above its holes)
    // what stands below (above) a list comes after the rest of the list, also the part still scrolled out of sight
    const s = Math.max(0, eg) + og * (dx ? 3 : 2.2) + (dx ? oc * .4 : r.left >= a.left - 1 && r.right <= a.right + 1 ? Math.min(oc * .22, 24 + oc * .02) : oc * .22) + al * .05 + (r.off ? 30 + r.off * .1 : 0) + (more > 2 && !sc.contains(e) && (dy > 0 ? r.top >= sw.bottom - 4 : r.bottom <= sw.top + 4) ? more : 0); if (s < bs) { bs = s; best = e; }
  }
  if (best) { const sel = root.item && best.matches(root.item); focus(best); if (!sel) fromItem = null; return; }
  if (dx > 0 && root.item && root.go && cur.matches(root.item)) { const g = goBtn(); if (g && g.getBoundingClientRect().left >= a.right - 4) { focus(g); fromItem = null; return; } }      // nothing else to the right of the chosen card: its button, however far down it stands
  if (dy) { const s = sc || mainScroller(); if (s) s.scrollTop += dy * 90; }
}
const fire = (e, n) => e.dispatchEvent(new Event(n, { bubbles: true }));
// a held direction is one drag: 'change' (rebuild the page, one undo step) comes when it rests, or before any other button acts
let late = null, lateH = 0;
function settle() { clearTimeout(lateH); const e = late; late = null; if (e && e.isConnected) fire(e, 'change'); }
function settleLater(e) { if (late && late !== e) settle(); late = e; clearTimeout(lateH); lateH = setTimeout(settle, 220); }
function adjust(e, d) {      // left / right on a slider, number, list or colour; false = move the focus instead
  if (e.tagName === 'SELECT') { const n = clamp(e.selectedIndex + d, 0, e.options.length - 1); if (n !== e.selectedIndex) { e.selectedIndex = n; fire(e, 'input'); fire(e, 'change'); } return true; }
  if (e.type === 'range' || e.type === 'number') {
    const lo = e.min === '' ? 0 : +e.min, hi = e.max === '' ? 1e9 : +e.max, st = +e.step || 1, big = e.type === 'range' ? Math.max(st, (hi - lo) / 40) : st, k = Math.round(big / st) * st * (nav.n > 12 ? 2 : 1);
    const v = clamp((+e.value || 0) + d * k, lo, hi); if (v !== +e.value) { e.value = String(+v.toFixed(4)); fire(e, 'input'); settleLater(e); } return true;
  }
  if (e.type === 'color') { const n = parseInt(e.value.slice(1), 16), c = hsl(n >> 16 & 255, n >> 8 & 255, n & 255); if (c[1] < .12) c[1] = .45; e.value = hex((c[0] + d * .035 + 1) % 1, c[1], clamp(c[2], .12, .9)); fire(e, 'input'); settleLater(e); return true; }
  return false;
}
function hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); return [((M === r ? (g - b) / d : M === g ? 2 + (b - r) / d : 4 + (r - g) / d) / 6 + 1) % 1, s, l]; }
function hex(h, s, l) { const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * clamp(l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)), 0, 1)).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }
let tkT = 0;      // a hurried double press must not buy or accept the first answer
function talkOk() {      // A first shows the whole text, as F and Space do; only a second press picks the focused answer
  const x = $('#xhTalk .tk-tx'), n = x ? x.textContent.length : 0; if (x) x.click(); if (x && x.textContent.length !== n) { tkT = now(); return; } if (now() - tkT < 350) return; press(); tkT = now();
}
function goBtn() { const L = [...root.el.querySelectorAll(root.go)].filter(b => vis(b) && !b.disabled); return L.find(b => b.matches('.pri')) || L.find(b => b.matches('.gold')) || L[0]; }      // what the chosen item is mainly for: the highlighted button comes first (裝備 before 煉器)
function press() {
  ensure(); const e = cur; if (!e) return;
  if (isText(e)) { typing = true; try { e.focus(); if (e.select) e.select(); } catch (x) { /* focus */ } barK = ''; return; }
  if (e.tagName === 'SELECT') { const n = (e.selectedIndex + 1) % e.options.length; e.selectedIndex = n; fire(e, 'input'); fire(e, 'change'); return; }
  if (e.type === 'range') return; if (isDot(e)) { dotTap(e); return; }
  if (e.type === 'color') { const n = parseInt(e.value.slice(1), 16), c = hsl(n >> 16 & 255, n >> 8 & 255, n & 255); e.value = hex(c[0], c[1], c[2] > .72 ? .25 : c[2] + .12); fire(e, 'input'); fire(e, 'change'); return; }
  if (root.item && e.matches(root.item) && root.go) { const g = goBtn(); if (g) { const s = sig; focus(g); fromItem = s; } return; }
  if (root.k === 'quick' && e.dataset.qm && !e.dataset.arm) { QK.from = 1; QK.t = now(); MEM.quick = sig; quickFree(); }      // the tile acts as it does from play
  e.click(); if (cur && cur.isConnected && isText(cur)) return; keepLater();
}
const keepLater = () => { if (cur && cur.isConnected) keep(); };
function untype() { typing = false; barK = ''; try { if (D.activeElement && D.activeElement !== body) D.activeElement.blur(); } catch (e) { /* blur */ } }
function goBack(hard) {
  if (typing) { untype(); return; }
  if (!hard && fromItem) { const e = find(fromItem, cands()); fromItem = null; if (e) { focus(e); return; } }
  if (root.back) { root.back(); return; }
  const L = [...root.el.querySelectorAll('button')].filter(vis), g = f => L.find(f);
  const b = g(isClose) || g(e => /^(n|back|close)$/.test(e.dataset.a || '')) || g(e => /^(再想想|取消|返回|離開)$/.test(e.textContent.trim())) || $('#xcRoot.x');
  if (b) b.click(); else for (const n of ['keydown', 'keyup']) (D.activeElement || body).dispatchEvent(new KeyboardEvent(n, { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true }));
}
function tab(sel, d) {
  const L = [...root.el.querySelectorAll(sel)].filter(e => vis(e) && !e.disabled); if (L.length < 2) return false; let i = L.findIndex(e => isOn(e)); if (i < 0) i = d > 0 ? -1 : 0;
  return cyc(L, i, d);
}
function cyc(L, i, d) { L[(i + d + L.length) % L.length].click(); if (cur) hover(cur, false); cur = sig = box = fromItem = null; if (!root.none) { root = findRoot() || root; focus(first(cands())); } return true; }
function page(d) { const s = mainScroller(); if (s) { s.scrollTop += d * s.clientHeight * .8; const L = cands().filter(e => s.contains(e)), w = s.getBoundingClientRect(); const e = L.find(x => { const r = x.getBoundingClientRect(); return r.top >= w.top - 2 && r.bottom <= w.bottom + 2; }); if (e) focus(e); } }
function follow(s) {      // the focus scrolled out of sight: take the nearest thing that is still in view
  if (!cur || !s.contains(cur) || typing) return; const w = s.getBoundingClientRect(), inn = r => r.top + r.height / 2 > w.top + 4 && r.top + r.height / 2 < w.bottom - 4; const c = cur.getBoundingClientRect(); if (inn(c)) return;
  const up = c.top < w.top, x = c.left + c.width / 2; let b = null, bd = 1e9; for (const e of cands()) { if (!s.contains(e)) continue; const r = e.getBoundingClientRect(); if (!inn(r)) continue; const d = (up ? r.top - w.top : w.bottom - r.bottom) + Math.abs(r.left + r.width / 2 - x) * .5; if (d < bd) { bd = d; b = e; } } if (b) focus(b);
}
const nav = { x: 0, y: 0, t: 0, n: 0, lk: false };
const dn = i => B[i] && !B0[i], PADQ = { B, V, ST, SR, dn, up: i => !B[i] && !!B0[i], ok: () => OK(), no: () => NO(), dt: 0 };
let stageDn = false, stT = 0; const stg = { x: 0, y: 0 };
function stageDrag(x, y, end) {      // the paper doll and the creator turn by a pointer drag: play one with the right stick, far off the screen so that it never takes hold of a dot on her face
  const e = root && root.stage && ($(root.stage, root.el) || $(root.stage)); if (!e && !stageDn) return; const tgt = e || stg.e; if (!tgt) return;
  const ev = n => { try { tgt.dispatchEvent(new PointerEvent(n, { bubbles: true, cancelable: true, pointerId: 9001, pointerType: 'mouse', clientX: stg.x, clientY: stg.y })); } catch (er) { /* pointer capture of a made-up pointer */ } };
  if (end) { ev('pointerup'); stageDn = false; return; }
  if (!stageDn) { stageDn = true; stg.e = tgt; stg.x = stg.y = -9999; ev('pointerdown'); }
  stg.x += x; stg.y += y; ev('pointermove');
}
function menu(t) {
  const okB = OK(), noB = NO();
  if (!on) return;
  if (grd) {      // it came up in the middle of play: buttons still being mashed must not answer it. First all of them up, then a short quiet time.
    let any = false, neu = false; for (let i = 0; i < 12; i++) { if (B[i]) any = true; if (B[i] && !B0[i]) neu = true; }
    if (neu && t - tEnter < 6000) grdT = t; if (any) grd = 1; else if (grd === 1) grd = 2;
    if (grd < 2 || t - grdT < 330) { ensure(); return; } grd = 0;
  }
  if (root.raw) { if (t - tEnter > 90) { PADQ.dt = dt; QK.back = -1e9; root.raw(); } return; }
  if (late) for (let i = 0; i < 12; i++) if (dn(i)) { settle(); ensure(); break; }
  if (t - tEnter > (root.wait || 90)) {
    if (dn(okB)) { if (root.ok) root.ok(); else if (typing) untype(); else press(); root = root && root.el.isConnected ? root : null; if (!root) return; }
    if (dn(noB) || dn(9) || root.k === 'quick' && dn(bindOf('quick'))) { QK.back = dn(noB) ? t : -1e9; goBack(!dn(noB)); return; }
    if (root.map) { if (dn(8)) goBack(true); else mapTick(); return; }
    if (dn(4) || dn(5)) { const d = dn(5) ? 1 : -1; if (!(root.tabs && tab(root.tabs, d))) page(d); return; }
    if (dn(6) || dn(7)) { const d = dn(7) ? 1 : -1; if (!(root.sub && tab(root.sub, d))) page(d); return; }
    if (dn(3) && root.y) { const e = own$(root.y); if (e) e.click(); return; }
    if (dn(2) && root.go) { const e = goBtn(); if (e) e.click(); return; }
    if (dn(2) && root.x) { const e = own$(root.x); if (e) e.click(); return; }
    if (dn(11) && root.r3) { root.r3(); return; }
    if (dn(8)) { if (root.view) root.view(); else goBack(true); return; }
  }
  if (root.none) return;
  if (!typing) { const e = D.activeElement; if (isText(e) && !e.disabled && cands().includes(e)) { focus(e); typing = true; barK = ''; } }      // the panel put the caret there itself
  // directions: d-pad or left stick, first repeat after .36 s, then faster
  let x = (B[15] ? 1 : 0) - (B[14] ? 1 : 0), y = (B[13] ? 1 : 0) - (B[12] ? 1 : 0); if (!x && !y && ST.m > .55) { if (Math.abs(ST.x) > Math.abs(ST.y)) x = Math.sign(ST.x); else y = Math.sign(ST.y); } if (x && y) x = 0;
  if (!x && !y) { nav.t = nav.n = nav.x = nav.y = 0; nav.lk = false; }
  else if (nav.lk) { /* the direction held for walking when the panel came up: wait until it is let go */ }
  else if (x !== nav.x || y !== nav.y) { nav.x = x; nav.y = y; nav.n = 0; nav.t = t + 360; if (typing) untype(); move(x, y); }
  else if (t >= nav.t) { nav.n++; nav.t = t + (nav.n > 8 ? 60 : 105); move(x, y); }
  // right stick: turn the figure, otherwise scroll
  const st = root.stage && Math.abs(SR.x) > .5 || root.k === 'xc';
  if (SR.m > 0 && st) { stT = t; stageDrag(SR.x * SR.m * dt * 420, root.k === 'xc' ? SR.y * SR.m * dt * 300 : 0); }
  else { if (stageDn && t - stT > 420) stageDrag(0, 0, true); if (SR.m > 0) { const s = mainScroller(); if (s) { s.scrollTop += SR.y * SR.m * dt * 900; follow(s); } } }
  ensure();
}

// ---- 青州大地圖: the places are painted on a canvas; invisible twins make them focusable ----
function qzNodes() {
  const W = XX.ch2World, cv = $('#qzCv'), box = $('#qzLeft'); if (!W || !W.NODES || !cv || !box) return;
  let L = $('.xp-nl', box); if (L) L.remove(); L = D.createElement('div'); L.className = 'xp-nl'; const c = cv.getBoundingClientRect(), b = box.getBoundingClientRect();
  for (const k in W.NODES) { const n = W.NODES[k], i = D.createElement('i'), x = c.left + n.x / 1000 * c.width, y = c.top + n.y / 920 * c.height; i.className = 'xp-nd' + (k === W.state.curNode ? ' on' : ''); i.dataset.nd = k; i.style.left = x - b.left + 'px'; i.style.top = y - b.top + 'px';
    i.addEventListener('click', e => { e.stopPropagation(); for (const q of L.children) q.classList.toggle('on', q === i); const r = i.getBoundingClientRect(); cv.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); }); L.appendChild(i); }
  box.appendChild(L);
}
// ---- 輿圖: a cursor over the map; view, zoom and names come from XX.mapInk.view (79-map-ink-6-view.js) ----
const MP = { on: false, x: 0, y: 0 };      // CSS pixels inside the map canvas
let mc = null;
function mapHome(v, z) { v.home(z); MP.x = v.X(v.me0().x); MP.y = v.Y(v.me0().z); }
function mapTick() {
  const c = $('#xhMapP canvas'), v = XX.mapInk && XX.mapInk.view; if (!c || !v || !v.on || !v.f) return; const w = v.W, h = v.H, m = Math.min(w, h) * .2;
  if (!MP.on) { MP.on = true; v.tip(null); MP.x = clamp(v.X(v.me0().x), 0, w); MP.y = clamp(v.Y(v.me0().z), 0, h); if (!mc) { mc = D.createElement('div'); mc.id = 'xpCur'; body.appendChild(mc); } mc.classList.add('on'); }
  const zi = V[7] > .2 ? V[7] : 0, zo = V[6] > .2 ? V[6] : 0, rz = Math.abs(SR.y * SR.m) > .3 ? -SR.y * SR.m : 0, q = (zi - zo + rz + (B[5] ? 1 : 0) - (B[4] ? 1 : 0)) * dt * 1.8;
  if (q) { const wx = v.wx(MP.x), wz = v.wz(MP.y); v.zoomAt(MP.x, MP.y, Math.exp(q)); MP.x = v.X(wx); MP.y = v.Y(wz); }
  const dx = ST.m ? ST.x * ST.m : (B[15] ? .6 : 0) - (B[14] ? .6 : 0), dy = ST.m ? ST.y * ST.m : (B[13] ? .6 : 0) - (B[12] ? .6 : 0), sp = Math.max(420, Math.min(w, h) * .75) * dt; MP.x += dx * sp; MP.y += dy * sp;
  const px = MP.x < m && dx < 0 ? m - MP.x : MP.x > w - m && dx > 0 ? w - m - MP.x : 0, py = MP.y < m && dy < 0 ? m - MP.y : MP.y > h - m && dy > 0 ? h - m - MP.y : 0; if (px || py) { const wx = v.wx(MP.x), wz = v.wz(MP.y); v.pan(px, py); MP.x = v.X(wx); MP.y = v.Y(wz); }      // near the edge the paper moves instead of the cursor
  if (dn(3)) mapHome(v); MP.x = clamp(MP.x, 4, w - 4); MP.y = clamp(MP.y, 4, h - 4);
  const r = c.getBoundingClientRect(); mc.style.left = (r.left + MP.x).toFixed(1) + 'px'; mc.style.top = (r.top + MP.y).toFixed(1) + 'px';
  const at = v.at(MP.x, MP.y, 16), P = v.me0(), tx = (at ? at.name + (at.lv ? '　' + at.lv : '') : '山野') + '　' + Math.round(Math.hypot(P.x - v.wx(MP.x), P.z - v.wz(MP.y))) + ' 步'; if (mc.dataset.t !== tx) mc.dataset.t = tx; mc.classList.toggle('l', MP.x > w * .7);
}
function mapOff() { MP.on = false; if (mc) mc.classList.remove('on'); }

// =====================================================================================================
// 8. ring, hint bar
// =====================================================================================================
const css = D.createElement('style');
css.textContent = `
body.xp-pad,body.xp-pad *{cursor:none!important}
body.xp-pad :is(button,input,select,[data-a],[data-sel],[data-plot],[data-ins]){scroll-margin:26px}
.xp-g{display:inline-block;vertical-align:-.36em;line-height:0;margin:0 .12em;letter-spacing:0;text-indent:0}.xp-g svg{height:1.5em;display:block;overflow:visible}
body.xp-pad #xcHelp{display:none}body.xp-pad #xcDots i{width:22px;height:22px;margin:-11px}body.xp-pad #xcDots i::before{margin:11px}
body.xp-pad .xh-kbd.xp-d{background:none;border:0;padding:0;min-width:0;height:auto;line-height:inherit;font-size:14px;box-shadow:none}
body.xp-pad .xh-sl .ky.xp-d{background:none;border:0;box-shadow:none;padding:0;min-width:0;width:auto;height:auto;font-size:15px;line-height:0;left:50%;right:auto;transform:translateX(-50%);bottom:-15px;top:auto}
body.xp-pad #xhQuickMenu button>i.xp-d{font-size:12px;opacity:1;line-height:1.5}
body.xp-pad #xhTalk .xh-btn .k{display:none}
body.xp-pad #xhHelp .gr>:not(.xp-h){display:none}body:not(.xp-pad) #xhHelp .gr>.xp-h{display:none}
#xpRing{position:fixed;left:0;top:0;z-index:100001;pointer-events:none;display:none;border:2px solid #ffd873;border-radius:6px;box-shadow:0 0 0 1px rgba(60,36,6,.75),0 0 14px 2px rgba(255,205,96,.75),inset 0 0 10px rgba(255,216,115,.35);animation:xpR 1.5s ease-in-out infinite}
#xpRing.on{display:block}#xpRing::before,#xpRing::after{content:'';position:absolute;width:9px;height:9px;background:#ffd873;transform:rotate(45deg);top:50%;margin-top:-4.500px;box-shadow:0 0 0 1px rgba(60,36,6,.75)}#xpRing::before{left:-6px}#xpRing::after{right:-6px}
#xpRing.rd{border-radius:50%}
@keyframes xpR{50%{box-shadow:0 0 0 1px rgba(60,36,6,.75),0 0 20px 5px rgba(255,205,96,.95),inset 0 0 12px rgba(255,216,115,.5)}}
#xpBar{position:fixed;right:max(10px,env(safe-area-inset-right));bottom:max(6px,env(safe-area-inset-bottom));z-index:100000;display:none;gap:4px 14px;align-items:center;flex-wrap:wrap;justify-content:flex-end;max-width:calc(100vw - 20px);padding:5px 14px;border-radius:15px;pointer-events:none;color:#f6efe0;font:600 13px/1.5 ${SERIF};letter-spacing:.06em;background:rgba(18,14,10,.86);box-shadow:0 0 0 1px rgba(201,163,82,.55),0 4px 16px rgba(0,0,0,.45)}
#xpBar.on{display:flex}#xpBar span.i{white-space:nowrap}#xpBar em{font-style:normal;color:#ffe3a0;max-width:46vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#xpBar .xp-g{font-size:14px}
#xpCur{position:fixed;width:0;height:0;z-index:295;pointer-events:none;display:none}#xpCur.on{display:block}
#xpCur::before{content:'';position:absolute;left:-13px;top:-13px;width:26px;height:26px;box-sizing:border-box;border:2px solid #b23a2c;border-radius:50%;background:radial-gradient(circle,#b23a2c 0 2.500px,rgba(255,216,115,.25) 3px);box-shadow:0 0 0 1.500px rgba(255,246,226,.95),0 0 12px rgba(255,205,96,.9)}
#xpCur::after{content:attr(data-t);position:absolute;left:19px;top:-13px;padding:3px 10px;white-space:nowrap;font:600 13px/1.5 ${SERIF};color:#fff3da;background:rgba(18,14,10,.86);border-radius:3px;box-shadow:0 0 0 1px rgba(201,163,82,.6)}#xpCur.l::after{left:auto;right:19px}
.xp-nl{position:absolute;inset:0;pointer-events:none}.xp-nl i{position:absolute;width:38px;height:38px;margin:-19px}
#xpPad{position:fixed;inset:0;z-index:200;display:none;align-items:center;justify-content:center;background:rgba(10,7,5,.62);font-family:${SERIF};color:var(--ink,#26221e)}#xpPad.on{display:flex}#xpPad *{box-sizing:border-box}
#xpPad .pb{position:relative;display:flex;flex-direction:column;width:min(860px,96vw);height:min(600px,92vh);height:min(600px,92dvh);padding:16px 26px 40px}
#xpPad .ph{display:flex;align-items:center;gap:12px;font:900 24px/1.2 ${KAI};letter-spacing:.24em}
#xpPad .pt{display:flex;gap:6px;margin:12px 0 10px;border-bottom:1px solid rgba(110,84,40,.45)}#xpPad .pt button{padding:7px 24px;font:700 16px/1.2 ${SERIF};letter-spacing:.2em;color:#5c5140;background:none;border:0;border-bottom:3px solid transparent;cursor:pointer}#xpPad .pt button.on{color:#a02f22;border-color:#b23a2c}
#xpPad .pc{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:4px 10px}
#xpPad .st{display:grid;grid-template-columns:minmax(0,1fr) 270px;gap:22px;align-items:start}#xpPad .st svg.pv{width:100%;max-height:330px;display:block}#xpPad .rt{display:flex;flex-direction:column;gap:10px}
#xpPad .nm{font:700 15px/1.5 ${SERIF};overflow-wrap:anywhere}#xpPad .nm i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:7px;background:#9a9080}#xpPad .nm i.y{background:#3f9a6a;box-shadow:0 0 6px #6fd69a}#xpPad small,#xpPad .nt{display:block;font:500 13px/1.65 ${SERIF};color:#5c5140;letter-spacing:.03em}
#xpPad .rw{display:grid;grid-template-columns:150px minmax(0,1fr) 58px;align-items:center;gap:14px;min-height:42px;font:600 15px/1.3 ${SERIF};letter-spacing:.08em;border-bottom:1px dashed rgba(110,84,40,.25)}body #xpPad .rw input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:28px;margin:0;border:0;border-radius:0;outline:none;cursor:pointer;background:linear-gradient(#6b5c44,#6b5c44) center/100% 3px no-repeat}
body #xpPad .rw input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;border-radius:50%;background:#b23a2c;border:2px solid #fff6e2;box-shadow:0 0 0 1.500px #7d2318,0 1px 4px rgba(0,0,0,.4)}body #xpPad .rw input[type=range]::-moz-range-thumb{width:14px;height:14px;border-radius:50%;background:#b23a2c;border:2px solid #fff6e2;box-shadow:0 0 0 1.500px #7d2318}
#xpPad .rw em{font-style:normal;text-align:right;font-variant-numeric:tabular-nums}#xpPad .rw .xh-seg{grid-column:2/4;justify-self:start}#xpPad .rw .xh-seg button{min-width:64px;letter-spacing:.04em}
#xpPad .bt{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}#xpPad .xh-btn{letter-spacing:.08em;text-indent:.08em}
#xpPad .kg{display:grid;grid-template-columns:1fr 1fr;gap:5px 18px}#xpPad .kr{display:flex;gap:5px}#xpPad .kr .un{flex:none;padding:0 8px;font:600 12px/1 ${SERIF};color:#7a5a34;background:none;border:1px solid rgba(110,84,40,.3);border-radius:3px;cursor:pointer}#xpPad .kb{flex:1;min-width:0;display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:36px;padding:3px 12px;font:600 14px/1.25 ${SERIF};color:inherit;text-align:left;background:rgba(255,255,255,.3);border:1px solid rgba(110,84,40,.35);border-radius:3px;cursor:pointer}#xpPad .kb .xp-g{font-size:16px}#xpPad .kb small.tp{display:inline;margin-right:.4em;font-size:12px}#xpPad .kb.cap{background:#b23a2c;color:#fff3da}#xpPad h5{grid-column:1/-1;margin:8px 0 0;font:700 15px/1.3 ${KAI};letter-spacing:.2em;color:#8a4a20}
#xpPad .wz{text-align:center}#xpPad .wz svg.pv{height:min(300px,42vh);margin:0 auto;display:block}#xpPad .wz h4{margin:4px 0;font:900 22px/1.4 ${KAI};letter-spacing:.12em;color:#a02f22}#xpPad .wz .pg{height:6px;margin:10px auto;width:60%;background:rgba(60,45,25,.2);border-radius:3px;overflow:hidden}#xpPad .wz .pg i{display:block;height:100%;background:#b23a2c}
.pv .k{fill:#ece2cb;stroke:#5c5140;stroke-width:2}.pv .k.on{fill:#ffc94a;stroke:#a02f22}.pv .k.nx{fill:#f0a08f;stroke:#b23a2c;stroke-width:4;animation:xpN .8s infinite}@keyframes xpN{50%{fill:#ffd873}}.pv text{font:700 13px Arial,sans-serif;text-anchor:middle;fill:#26221e;pointer-events:none}.pv .bd{fill:#cdbf9f;stroke:#5c5140;stroke-width:2.500}.pv .w{fill:#b9a985;stroke:#5c5140;stroke-width:1.500}
@media (max-width:700px),(max-height:480px){#xpPad .pb{padding:10px 14px 34px}#xpPad .st{grid-template-columns:1fr}#xpPad .kg{grid-template-columns:1fr}#xpPad .rw{grid-template-columns:110px minmax(0,1fr) 46px;gap:8px}#xpPad .pt button{padding:6px 14px}}
@media (prefers-reduced-motion:reduce){#xpRing,.pv .k.nx{animation:none}}`;
D.head.appendChild(css);
let rg = null, br = null, barK = '', barT = 0;
function ring() {
  const e = root && !root.none && on ? cur : null; if (!rg) { if (!e) return; rg = D.createElement('div'); rg.id = 'xpRing'; body.appendChild(rg); }
  if (!e || !e.isConnected) { rg.classList.remove('on'); return; }
  const r = e.getBoundingClientRect(), s = scrollerOf(e.parentElement), w = s && s.getBoundingClientRect(); if (r.width < 2 || w && (r.bottom < w.top + 6 || r.top > w.bottom - 6)) { rg.classList.remove('on'); return; }
  const p = 3; rg.style.transform = 'translate(' + (r.left - p).toFixed(1) + 'px,' + (r.top - p).toFixed(1) + 'px)'; rg.style.width = r.width + p * 2 + 'px'; rg.style.height = r.height + p * 2 + 'px'; rg.style.boxSizing = 'border-box'; rg.classList.toggle('rd', e.classList.contains('xp-nd') || isDot(e)); rg.classList.add('on');
  if (!box || Math.abs(box.x - r.left - r.width / 2) + Math.abs(box.y - r.top - r.height / 2) > 1) keep();
}
const it = (t, l) => '<span class="i">' + (Array.isArray(t) ? t.map(tk).join('') : t === 'map8' ? glyph(8) : tk(t)) + (l ? ' ' + l : '') + '</span>';
function bar() {
  if (!root || !on || root.raw) { if (br) br.classList.remove('on'); return; }
  const ye = root.yo ? own$(root.y) : null;
  const tip = cur && cur.title && !/（[A-Z]）|\([A-Z]\)/.test(cur.title) ? cur.title : '', k = root.k + (typing ? 'T' : '') + (cur ? cur.tagName + cur.type : '') + tip + styleOf() + C.swap + !!fromItem + (root.x && own$(root.x) ? 'x' : '') + (root.yo ? ye ? ye.dataset.yn : '-' : '') + (CAP ? 'c' : ''); if (k === barK && br && br.classList.contains('on')) return; barK = k;
  if (!br) { br = D.createElement('div'); br.id = 'xpBar'; body.appendChild(br); }
  let h = tip ? '<em>' + esc(tip) + '</em>' : '';
  if (typing) h += '<span class="i">用鍵盤輸入文字</span>' + it('@no', '完成輸入');
  else {
    const seen = e => root.el.querySelectorAll(e).length > 1;
    if (root.hint) for (const q of root.hint) h += it(q[0], q[1]);
    if (!root.none) { const a = cur && (cur.type === 'range' || cur.type === 'number' || cur.type === 'color' || cur.tagName === 'SELECT'); if (a) h += '<span class="i">' + glyph(14) + glyph(15) + ' 調整</span>'; if (!(cur && cur.type === 'range')) h += it('@ok', isText(cur) ? '輸入' : root.item && cur && cur.matches(root.item) && root.go ? '選定' : '確定'); }
    if (root.go && !root.none) h += it('@x', '直接執行'); if (root.y && (!root.yo || ye)) h += it('@y', ye && ye.dataset.yn || root.yn || ''); if (root.x && own$(root.x)) h += it('@x', root.xn);
    if (root.tabs && seen(root.tabs)) h += it(['@lb', '@rb'], '分頁'); if (root.sub && seen(root.sub)) h += it(['@lt', '@rt'], '分類');
    if (!root.none && root.k !== 'xc' && mainScroller()) h += it('@rs', '捲動'); if (root.k !== 'title' && root.k !== 'dead' && root.k !== 'cards') h += it('@no', '返回');
  }
  br.innerHTML = h; br.classList.add('on'); place();
}
function place() {      // bottom right; further left when it would lie on something that can be focused
  br.style.right = br.style.bottom = br.style.maxWidth = ''; if (root.none) return;
  if (root.k === 'xc') {      // the creator on a small screen: beside the panel, or on a tall screen just above it
    const q = root.el.getBoundingClientRect(); if (q.right < innerWidth * .7) { if (br.getBoundingClientRect().left < q.right + 8) br.style.maxWidth = innerWidth - q.right - 20 + 'px'; } else if (q.top > innerHeight * .3 && br.getBoundingClientRect().bottom > q.top) { br.style.bottom = innerHeight - q.top + 6 + 'px'; return; }
  }
  const b = br.getBoundingClientRect(), w = b.width, R = [];
  for (const e of cands()) { const r = e.getBoundingClientRect(), s = scrollerOf(e.parentElement), k = s && s.getBoundingClientRect(), bt = k ? Math.min(r.bottom, k.bottom) : r.bottom; if (bt > b.top + 2 && r.top < b.bottom && (!k || r.top < k.bottom)) R.push(r); }
  const free = L => { let x = b.right; for (let i = 0; i < 12; i++) { const r = L.find(r => r.left < x + 4 && r.right > x - w - 4); if (!r) break; x = r.left - 12; } return x - w >= 6 ? x : 0; };
  const x = free(R) || (cur ? free([cur.getBoundingClientRect()].filter(r => r.bottom > b.top)) : 0); if (x && x < b.right) br.style.right = innerWidth - x + 'px';      // a full small screen: at least not on the focus itself
}
function hideUI() { if (rg) rg.classList.remove('on'); if (br) br.classList.remove('on'); }

// =====================================================================================================
// 9. pad mode on / off and the key hints on the screen. Every replaced hint remembers its original text;
//    the next real mouse or keyboard use puts it back at once.
// =====================================================================================================
const EX = '.xh-kbd,.xh-sl .ky,#xhQuickMenu button>i', SKIP = '#xpPad,#xpBar,#xpCur,#xhFps,#xhGpu,.mp-chat,.sc-log,#xxMpTags,#xxPartyHud,#xtChat,script,style,textarea,select,option,svg,.xp-g,.xp-t';
const QMA = { med: 'meditate', book: 'skillBook', qz: 'qz', saga: 'saga', pause: 'pause' };
const XTRA = { N: 'qz', O: 'social', L: 'craft', U: 'forge', G: 'farm', V: 'scan', Y: 'saga', Esc: 'pause' };
const keyn = c => ({ Space: '空白', Escape: 'Esc', Tab: 'Tab', Mouse1: '中鍵', Mouse2: '右鍵' }[c] || String(c || '').replace(/^Key|^Digit/, ''));
let LBL = null;
function labels() { if (LBL) return LBL; LBL = Object.assign({}, XTRA); for (const a in XX.keyMap) if (ACT[a]) LBL[keyn(codeOf(a))] = a; return LBL; }
const LINE = [
  [/方向鍵選取・Enter 使用・Q／E 換類・Esc 關閉/, ''],
  [/關閉 ?[（(](N \/ Esc|L|Esc)[）)]/, '關閉 {@no}'], [/^拖曳旋轉$/, '右搖桿旋轉'], [/^拖臉上的圓點來捏臉.*$/, '選臉上的圓點，按 {@ok} 細調，左右會一起動。'], [/^也可直接拖臉上的圓點$/, '也可直接選臉上的圓點'],
  [/WASD 方向/, '{@ls} 方向'], [/按住 Space 上升/, '按住 {jump} 上升'], [/按住 X 下降/, '按住 {descend} 下降'], [/Shift 加速/, '推到底加速'], [/輕點 Space 收劍/, '輕點 {jump} 收劍']
];
function rule(s) {      // text → text with {tokens}, or null
  let o = s; for (const [a, b] of LINE) if (a.test(o)) o = o.replace(a, b);
  const L = labels(), t = (m, a, k, z) => (L[k] ? a + '{' + L[k] + '}' + z : m);
  if (/[A-Z]/.test(o)) o = o.replace(/(〔)([A-Z])(〕)/g, (m, a, k) => (L[k] ? '{' + L[k] + '} ' : m)).replace(/([（(])([A-Z])([）)])/g, t).replace(/(按住? ?|再按 ?|輕點 ?)([A-Z])(?![A-Za-z0-9+])()/g, t).replace(/(按住? ?|輕點 ?|再按 ?)Space/g, '$1{jump}');
  return o === s ? null : o;
}
let DEC = [], mo = null;
function decoEl(e) {
  if (e._xpO != null && (e.querySelector('.xp-g') || !e.textContent)) return; const s = e.textContent.trim(); let id = null;
  if (e.parentElement && e.parentElement.dataset.qm) { const q = e.parentElement.dataset.qm; id = QMA[q] || q; } else if (e.classList.contains('ky')) id = e.parentElement.dataset.s; else id = labels()[s];
  if (!ACT[id] && !(e.parentElement && e.parentElement.dataset.qm)) return; e._xpO = e.innerHTML; e.innerHTML = ACT[id] && bindOf(id) >= 0 ? glyph(bindOf(id)) : ''; e.classList.add('xp-d');      // no single button: no key shown at all
  DEC.push(e);
}
function decoTx(n) {
  const s = n.nodeValue; if (!s || s.length > 400 || !/[A-Z]|拖曳|拖臉/.test(s)) return; const p = n.parentElement; if (!p || p.closest(SKIP) || p.matches(EX)) return; const r = rule(s); if (r == null) return;
  const x = D.createElement('xp-t'); x.className = 'xp-t'; x._xpT = s; x.innerHTML = fmt(r); n.replaceWith(x); DEC.push(x);
}
function deco(e) {
  if (!on || !e || !e.isConnected) return; if (e.nodeType === 3) { decoTx(e); return; } if (e.nodeType !== 1 || e.closest(SKIP)) return;
  if (e.matches(EX)) decoEl(e); for (const q of e.querySelectorAll(EX)) decoEl(q);
  const w = D.createTreeWalker(e, NodeFilter.SHOW_TEXT), L = []; while (w.nextNode()) L.push(w.currentNode); for (const n of L) decoTx(n);
}
function undeco() {
  for (const e of DEC) { if (e._xpT != null) { if (e.isConnected) e.replaceWith(D.createTextNode(e._xpT)); } else { if (e.isConnected && (e.querySelector('.xp-g') || !e.textContent)) e.innerHTML = e._xpO; e._xpO = null; e.classList.remove('xp-d'); } }
  DEC = []; if (mo) mo.takeRecords();
}
function onMut(L) {
  try { for (const m of L) { if (m.type === 'characterData') deco(m.target); else for (const n of m.addedNodes) deco(n); if (m.target.nodeType === 1 && m.target.matches(EX)) decoEl(m.target); }
    if (DEC.length > 400) DEC = DEC.filter(e => e.isConnected); } catch (e) { err('hint', e); }
  mo.takeRecords();
}
// onboarding hints: their own wording for the pad
const HT = {
  move: '推 {@ls} 移動，輕推慢走、推到底奔跑；{@rs} 轉動視角，{zoom} 切換鏡頭遠近。', jump: '{jump} 跳躍，空中再按一次可二段跳。', talk: '靠近人物或物件時按 {interact} 交談、查看。', atk: '{attack} 施展普攻三連，命中可回復內息。',
  skill: '{melee} 近戰技、{ranged} 遠程技、{buff} 增益技，留意冷卻與消耗。', dodge: '敵人蓄力時按 {dodge} 閃避，瞬步期間免疫傷害。', lock: '按 {lock} 鎖定目標，再按解除；鎖定時輕彈 {@rs} 切換目標。',
  fly: '二段跳後再按一次 {jump} 御劍飛行；按住升空、{descend} 下降，輕點收劍。飛行會消耗內息。', book: '升級可得屬性點與技能點：按 {quick} 開啟快捷選單，在「角色」裡的「技能書」修習功法、「角色」分配六維。'
};
for (const h of XX.hud.hints || []) if (HT[h.id]) { const o = h.d; h.d = () => (on ? fmt(HT[h.id]) : o()); }
function hintAgain() { const e = $('#xhHint .bd'); if (!e) return; const t = $('b', e), h = t && (XX.hud.hints || []).find(q => q.t === t.textContent); if (h) e.innerHTML = '<b>' + esc(h.t) + '</b>' + h.d() + '<br><button type="button" class="sk">不再提示</button>'; }
function helpBlock() {
  const g = $('#xhHelp .gr'); if (!g) return; for (const e of g.querySelectorAll('.xp-h')) e.remove(); const row = (n, k) => '<div class="xp-h"><span>' + esc(n) + '</span><span>' + fmt(k) + '</span></div>', hd = t => '<h4 class="xp-h">' + t + '</h4>';
  g.insertAdjacentHTML('beforeend', hd('行動') + row('移動（輕推慢走・到底奔跑）', '{@ls}') + row('鏡頭・遠近', '{@rs} · {zoom}') + row('跳躍・二段跳・御劍', '{jump} 連按') + row('飛行升・降', '{jump} / {descend}') + row('閃避（無敵）', '{dodge}') + row('互動・交談', '{interact}') + row('打坐回復', '{meditate}') +
    hd('戰鬥') + row('普攻三連', '{attack}') + row('近戰・遠程・增益技', '{melee}{ranged}{buff}') + row('服丹（耗靈石）', '{pill}') + row('鎖定・切換目標', '{lock} · 彈 {@rs}') + row('鏡頭回正（附近無敵人）', '{lock}') +
    hd('卷宗') + row('快捷選單（所有卷宗・暫歇設定）', '{quick}') + row('輿圖', '{map}') + row('行囊', '{bag}') + row('任務錄', '{saga}') + row('自動前往任務地點', '{go}') + row('自動打怪・採集', '{auto}') + row('探靈術', '{scan}'));
}
function setOn(v) {
  if (v === on) return; on = v; body.classList.toggle('xp-pad', v); hintAgain(); mx = my = 0;
  if (v) {
    LBL = null; deco(body); if (!mo) mo = new MutationObserver(onMut); mo.observe(body, { childList: true, subtree: true, characterData: true }); injectMenus();
    if (root && root.k === 'over') helpBlock();
    if (!hello && XX.state === 'play') { hello = true; const k = (a, t) => (bindOf(a) >= 0 ? nameOf(bindOf(a)) + ' ' + t : ''); toast('手把已啟用　' + [k('quick', '快捷選單'), k('map', '輿圖')].filter(Boolean).join('・')); toast([k('melee', '近戰'), k('ranged', '遠程'), k('buff', '增益'), k('pill', '服丹')].filter(Boolean).join('・')); }
    root = null; for (const k in MEM) delete MEM[k];
  } else { quickFree(); if (mo) mo.disconnect(); undeco(); hideUI(); if (root && root.map) mapOff(); if (cur && cur.isConnected) hover(cur, false); cur = sig = null; root = null; if (typing) typing = false; if (stageDn) stageDrag(0, 0, true); }
}
let mx = 0, my = 0, mT = 0;
addEventListener('mousemove', e => { if (!on || !e.isTrusted) return; const t = now(); if (t - mT > 400) mx = my = 0; mT = t; mx += Math.abs(e.movementX || 0); my += Math.abs(e.movementY || 0); if (mx + my > 8) setOn(false); }, { capture: true, passive: true });
for (const n of ['pointerdown', 'wheel']) addEventListener(n, e => { if (on && e.isTrusted) setOn(false); }, { capture: true, passive: true });
addEventListener('keydown', e => { if (on && e.isTrusted && !typing) setOn(false); }, true);
const lost = () => { blurred = true; releaseAll(); B.fill(0); if (raf) gate = true; };
addEventListener('blur', lost); addEventListener('focus', () => { blurred = false; }); D.addEventListener('visibilitychange', () => { if (D.hidden) lost(); else blurred = false; });
XX.on('state', s => { if (s !== 'play' && (vOwn || own.size)) releaseAll(); });

addEventListener('gamepadconnected', e => { try { const g = e.gamepad; if (act < 0 && g) { act = g.index; } start(); injectMenus(); if (PG.on) render(); if (XX.state !== 'title') toast('手把已連接'); } catch (x) { err('connect', x); } });
addEventListener('gamepaddisconnected', e => {
  try { const i = e.gamepad ? e.gamepad.index : -1; SEEN.delete(i); if (i === act) lostPad(); else if (PG.on) render(); } catch (x) { err('disconnect', x); }
});

// =====================================================================================================
// 10. 手把 settings page: status and live view, handling, keys, the guided 設定按鍵
// =====================================================================================================
const PG = { on: false, el: null, tab: 'st' };
let CAP = null, TEST = false, WZ = null, tHold = 0;
function injectMenus() {      // 暫歇選單: always on a computer, on a phone only once a pad was seen; title: once a pad was seen
  const touch = body.classList.contains('touch'), seen = raf > 0, p = $('#xhPause .ls [data-a=help]');
  const add = (at, c) => { const b = D.createElement('button'); b.type = 'button'; b.className = c; b.textContent = '手把'; b.dataset.xp = '1'; b.addEventListener('click', e => { e.stopPropagation(); padOpen(); }); at.after(b); };
  if (p && (!touch || seen) && !$('#xhPause [data-xp]')) add(p, 'xh-btn wide'); const t = $('#xhTitle [data-a=help]'); if (t && seen && !$('#xhTitle [data-xp]')) add(t, 'xh-mi');
}
const LS_ = [[0, 'A 位置（下方）'], [1, 'B 位置（右方）'], [2, 'X 位置（左方）'], [3, 'Y 位置（上方）'], [4, '左肩鈕'], [5, '右肩鈕'], [6, '左板機'], [7, '右板機'], [8, '檢視／Select'], [9, '選單／Start'], [10, '按下左搖桿'], [11, '按下右搖桿'], [12, '十字鍵　上'], [13, '十字鍵　下'], [14, '十字鍵　左'], [15, '十字鍵　右'], [16, '左搖桿推向　右'], [17, '左搖桿推向　下'], [18, '右搖桿推向　右'], [19, '右搖桿推向　下']];
function diagram() {
  const n = NAMES[styleOf()], c = (b, x, y, r, t) => '<circle class="k" data-b="' + b + '" cx="' + x + '" cy="' + y + '" r="' + r + '"/>' + (t ? '<text x="' + x + '" y="' + (y + 5) + '">' + esc(t) + '</text>' : ''), q = (b, x, y, w, h, t, r) => '<rect class="k" data-b="' + b + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r || 6) + '"/>' + (t ? '<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + 5) + '">' + esc(t) + '</text>' : ''), g = styleOf() === 'gen';
  return '<svg class="pv" viewBox="0 0 440 290">' + q(6, 72, 6, 62, 30, n[6], 10) + q(7, 306, 6, 62, 30, n[7], 10) + q(4, 62, 42, 82, 22, n[4], 9) + q(5, 296, 42, 82, 22, n[5], 9) +
    '<path class="bd" d="M112 66C70 66 52 96 38 150 24 206 18 268 54 276c30 6 50-34 78-52h176c28 18 48 58 78 52 36-8 30-70 16-126C388 96 370 66 328 66z"/>' +
    '<circle class="w" cx="112" cy="122" r="34"/><g data-s="0"><circle class="k" data-b="10" cx="112" cy="122" r="21"/><text x="112" y="127">L</text></g><circle class="w" cx="270" cy="186" r="34"/><g data-s="1"><circle class="k" data-b="11" cx="270" cy="186" r="21"/><text x="270" y="191">R</text></g>' +
    c(3, 328, 92, 14, g ? '' : n[3]) + c(0, 328, 152, 14, g ? '' : n[0]) + c(2, 298, 122, 14, g ? '' : n[2]) + c(1, 358, 122, 14, g ? '' : n[1]) + q(12, 160, 158, 20, 22) + q(13, 160, 200, 20, 22) + q(14, 137, 180, 23, 20) + q(15, 180, 180, 23, 20) + q(8, 180, 104, 30, 16, '', 8) + q(9, 230, 104, 30, 16, '', 8) + '</svg>';
}
function live() {
  if (!PG.on || !PG.el) return; const s = $('.pv', PG.el); if (!s) return;
  for (const e of s.querySelectorAll('[data-b]')) { const b = +e.dataset.b, o = B[b] || V[b] > .15; if (e.classList.contains('on') !== !!o) e.classList.toggle('on', !!o); }
  const g = s.querySelectorAll('[data-s]'); if (g.length) { g[0].setAttribute('transform', 'translate(' + (AX[0] * 14).toFixed(1) + ' ' + (AX[1] * 14).toFixed(1) + ')'); g[1].setAttribute('transform', 'translate(' + (AX[2] * 14).toFixed(1) + ' ' + (AX[3] * 14).toFixed(1) + ')'); }
  const e = $('.ax', PG.el); if (e) { const t = '左 ' + AX[0].toFixed(2) + ' , ' + AX[1].toFixed(2) + '　右 ' + AX[2].toFixed(2) + ' , ' + AX[3].toFixed(2); if (e.textContent !== t) e.textContent = t; }
}
const seg = (k, L) => '<div class="xh-seg">' + L.map(([v, n]) => '<button type="button" data-k="' + k + '" data-v="' + v + '" class="' + (String(C[k]) === String(v) ? 'on' : '') + '">' + n + '</button>').join('') + '</div>';
const SL_ = { sens: ['鏡頭速度', .3, 2.5, .05, v => v.toFixed(2) + '×'], dz: ['左搖桿死區', .04, .4, .01, v => Math.round(v * 100) + '%'], dzR: ['右搖桿死區', .04, .4, .01, v => Math.round(v * 100) + '%'], vib: ['震動強度', 0, 1, .05, v => (v > 0 ? Math.round(v * 100) + '%' : '關')] };
const row = k => { const q = SL_[k]; return '<label class="rw"><span>' + q[0] + '</span><input type="range" data-k="' + k + '" min="' + q[1] + '" max="' + q[2] + '" step="' + q[3] + '" value="' + C[k] + '"><em>' + q[4](C[k]) + '</em></label>'; };
const GRP = [['戰鬥與行動', ['attack', 'jump', 'dodge', 'descend', 'interact', 'melee', 'ranged', 'buff', 'pill', 'lock', 'lockNext', 'meditate', 'scan']], ['選單與卷宗', ['quick', 'pause', 'map', 'bag', 'saga', 'skillBook', 'sheet', 'craft', 'forge', 'farm', 'social', 'qz', 'love', 'tower', 'core', 'mp']], ['鏡頭', ['zoom', 'camBack']]];
const clean = s => s.replace(/\s*\([^()]*(STANDARD GAMEPAD|Vendor:)[^()]*\)\s*/i, '').trim() || s;
const VIEW = {
  st() {
    const g = padNow, own_ = g && okMap(C.maps[g.id]);
    return '<div class="st"><div>' + diagram() + '<small class="ax" style="text-align:center">　</small></div><div class="rt"><div class="nm"><i class="' + (g ? 'y' : '') + '"></i>' + (g ? esc(clean(g.id)) : '尚未偵測到手把') + '</div>' +
      (g ? '<small>' + (g.mapping === 'standard' ? '標準配置' : '非標準配置') + (own_ ? '・使用自訂按鍵' : g.mapping === 'standard' ? '，可直接使用' : '，按鍵若不對請用「設定按鍵」') + '</small>' : '<small>接上 USB 或藍牙手把後，<b>按一下手把上任一按鈕</b>，瀏覽器才會把它交給遊戲。</small>') +
      '<button type="button" class="xh-btn pri" data-p="wiz">設定按鍵</button><button type="button" class="xh-btn" data-p="test">測試按鍵</button>' + (own_ ? '<button type="button" class="xh-btn" data-p="unmap">清除自訂配置</button>' : '') +
      '<small>接多支手把時，以最後按的那支為準。部分瀏覽器要先點過滑鼠或鍵盤一次，才准許播放聲音與切換全屏。</small></div></div>';
  },
  op() {
    return row('sens') + '<div class="rw"><span>反轉俯仰</span>' + seg('inv', [[true, '開'], [false, '關']]) + '</div>' + row('dz') + row('dzR') + row('vib') + '<div class="rw"><span>確定鍵</span>' + seg('swap', [[false, '下方鈕'], [true, '右方鈕']]) + '</div><div class="rw"><span>按鍵圖示</span>' + seg('glyph', [['auto', '自動'], ['xbox', 'Xbox'], ['ps', 'PS'], ['ns', 'Switch'], ['gen', '通用']]) + '</div>' +
      '<div class="bt"><button type="button" class="xh-btn" data-p="vib">試震一下</button><button type="button" class="xh-btn" data-p="def">還原預設</button></div>';
  },
  key() {
    const show = id => (CAP && CAP.id === id ? '請按新按鍵…' : bindOf(id) >= 0 ? tk(id) : '<small class="tp">' + (ACT[id].m ? '選單' : ACT[id].u ? fmt(ACT[id].u) : '無') + '</small>');
    return '<div class="nt">選一項按 ' + tk('@ok') + '，再按想要的按鍵；已被占用時，兩項互換。標「選單」的功能按 ' + tk('quick') + ' 叫出快捷選單使用，也可以自己指定一個按鍵。</div><div class="kg">' + GRP.map(([t, L]) => '<h5>' + t + '</h5>' + L.map(id => '<div class="kr"><button type="button" class="kb' + (CAP && CAP.id === id ? ' cap' : '') + '" data-bind="' + id + '"><span>' + esc(ACT[id].n) + '</span><span>' + show(id) + '</span></button>' + (bindOf(id) >= 0 && id !== 'quick' ? '<button type="button" class="un" data-un="' + id + '" title="' + esc(ACT[id].s || ACT[id].n) + '：不用按鍵">清除</button>' : '') + '</div>').join('')).join('') + '</div><div class="bt"><button type="button" class="xh-btn" data-p="keys">按鍵還原預設</button></div>';
  }
};
function render() {
  if (!PG.el) return; for (const b of PG.el.querySelectorAll('.pt button')) b.classList.toggle('on', b.dataset.pt === PG.tab); const c = $('.pc', PG.el), y = c.scrollTop;
  if (WZ) { const q = LS_[WZ.i]; c.innerHTML = '<div class="wz"><h4>請' + (q[0] > 15 ? '' : q[0] > 9 && q[0] < 12 || q[0] > 11 ? '' : '按 ') + q[1] + '</h4><div class="nt">第 ' + (WZ.i + 1) + ' ／ ' + LS_.length + ' 步　沒有這個鈕：<b>再按一次設定過的鈕</b>，或等 <b class="s"></b> 秒自動略過</div>' + diagram() + '<div class="pg"><i style="width:' + WZ.i / LS_.length * 100 + '%"></i></div><button type="button" class="xh-btn" data-p="wizx">取消（Esc）</button></div>'; const m = q[0] < 16 ? c.querySelector('[data-b="' + q[0] + '"]') : c.querySelector('[data-b="' + (q[0] < 18 ? 10 : 11) + '"]'); if (m) m.classList.add('nx'); if (q[0] > 15) { const g = c.querySelectorAll('[data-s]')[q[0] < 18 ? 0 : 1]; g.setAttribute('transform', q[0] % 2 ? 'translate(0 13)' : 'translate(13 0)'); } return; }
  c.innerHTML = VIEW[PG.tab](); c.scrollTop = y; live();
}
function padOpen(t) {
  if (!PG.el) {
    const e = PG.el = D.createElement('div'); e.id = 'xpPad'; e.innerHTML = '<div class="pb xh-paper" role="dialog" aria-label="手把設定"><div class="ph"><span class="xh-seal">柄</span>手把</div><button type="button" class="xh-x" aria-label="關閉">✕</button><div class="pt"><button type="button" data-pt="st">狀態</button><button type="button" data-pt="op">手感</button><button type="button" data-pt="key">按鍵</button></div><div class="pc"></div></div>'; body.appendChild(e);
    for (const n of ['pointerdown', 'mousedown', 'dblclick', 'contextmenu', 'wheel', 'touchstart']) e.addEventListener(n, x => x.stopPropagation(), { passive: true });
    e.addEventListener('click', x => { x.stopPropagation(); try { click(x); } catch (er) { err('page', er); } });
    e.addEventListener('input', x => { const k = x.target.dataset.k; if (!SL_[k]) return; C[k] = clamp(+x.target.value, SL_[k][1], SL_[k][2]); const m = x.target.parentElement.querySelector('em'); if (m) m.textContent = SL_[k][4](C[k]); save(); });
    e.addEventListener('change', x => { if (x.target.dataset.k === 'vib') rumble(.4, .4, 160); });
  }
  PG.on = true; if (t) PG.tab = t; PG.el.classList.add('on'); render();
}
function padClose() { if (WZ) { WZ = null; gate = true; render(); return; } CAP = null; TEST = false; PG.on = false; if (PG.el) PG.el.classList.remove('on'); }
function click(x) {
  const b = x.target.closest('button'); if (!b) { if (x.target === PG.el) padClose(); return; } const d = b.dataset;
  if (b.classList.contains('xh-x')) { padClose(); return; }
  if (d.pt) { WZ = CAP = null; PG.tab = d.pt; render(); return; }
  if (d.k) { C[d.k] = d.v === 'true' ? true : d.v === 'false' ? false : d.v; save(); redraw(); return; }
  if (d.bind) { if (!padNow) { toast('請先接上手把並按一下任一按鈕'); return; } CAP = { id: d.bind, t: now(), wait: true }; render(); return; }
  if (d.un) { rebind(d.un, -1); redraw(); note('「' + (ACT[d.un].s || ACT[d.un].n) + '」' + (ACT[d.un].m ? '改由快捷選單使用' : '已不用按鍵')); return; }
  if (d.p === 'wiz') wizStart(); else if (d.p === 'wizx') padClose(); else if (d.p === 'test') { if (!padNow) { note('請先接上手把並按一下任一按鈕'); return; } TEST = true; tHold = 0; b.textContent = '測試中…按住 ' + nameOf(NO()) + ' 一秒結束'; b.classList.add('pri'); }
  else if (d.p === 'unmap') { delete C.maps[padId]; padMapId = null; save(); render(); }
  else if (d.p === 'vib') rumble(.7, .7, 350); else if (d.p === 'def') { for (const k in DEF) C[k] = DEF[k]; save(); redraw(); } else if (d.p === 'keys') { C.bind = {}; TAB = null; save(); redraw(); note('按鍵已還原預設'); }
}
const note = t => { const n = PG.el && $('.nm,.nt', PG.el); toast(t); if (n && XX.state === 'title') n.textContent = t; };
function redraw() { GCS = ''; barK = ''; if (on) { undeco(); deco(body); } render(); }
addEventListener('keydown', e => { if (!PG.on) return; if (e.code === 'Escape') padClose(); else if (/^(Tab|Enter|Space|Arrow)/.test(e.code)) { e.stopPropagation(); return; } e.stopImmediatePropagation(); e.preventDefault(); }, true);
XX.on('state', s => { if (PG.on && s === 'play') padClose(); });
function testTick(t) { if (B[NO()]) { if (!tHold) tHold = t; if (t - tHold > 1000) { TEST = false; tHold = 0; gate = true; render(); } } else tHold = 0; if (!PG.on) TEST = false; }
function capTick(t) {      // a new key for one action: wait for all buttons up, then take the next one
  let any = false; for (let i = 0; i < N; i++) if (B[i]) any = true; if (CAP.wait) { if (!any) CAP.wait = false; return; }
  let b = -1; for (let i = 0; i < N; i++) if (B[i] && !B0[i]) b = i;
  if (b < 0) { if (t - CAP.t > 7000) { CAP = null; render(); } return; }
  const id = CAP.id, old = bindOf(id), r = rebind(id, b), nm = L => '「' + L.map(k => ACT[k].s || ACT[k].n).join('、') + '」'; CAP = null; gate = true; redraw();
  note(r == null ? '這是快捷選單的按鍵，請先替快捷選單換一個' : !r.length ? '已設定：' + nameOf(b) : old >= 0 ? '已與' + nm(r) + '互換' : '已設定：' + nameOf(b) + '；' + nm(r) + (r.every(k => ACT[k].m) ? '改由快捷選單使用' : '現在沒有按鍵'));
}
// ---- the guided 設定按鍵: one control after another, read raw ----
function wizStart() { if (!padNow) { note('請先接上手把並按一下任一按鈕'); return; } PG.tab = 'st'; WZ = { i: 0, wait: true, m: { b: [], a: [] }, used: [], rest: null, t: now(), id: padNow.id }; padOpen(); }
let ofT = 0, ofN = 0;
function offerWizard(g, t) {      // once per visit, so that holding a button in play does not keep bringing it up
  if (ofN) return; let any = false; for (const b of g.buttons) if (b.pressed) any = true;
  if (!any || WZ || PG.on) { ofT = 0; return; } if (!ofT) { ofT = t; if (!offerWizard.d) { offerWizard.d = 1; toast('這支手把的按鍵配置未知：按住任一鈕三秒可設定'); } } else if (t - ofT > 3000 && XX.state !== 'dead') { ofT = 0; ofN = 1; releaseAll(); if (XX.state === 'play') XX.ui.open('pause'); wizStart(); } }
function wizTick(g, t) {
  const n = LS_[WZ.i][0], ax = g.axes, bs = g.buttons; if (g.id !== WZ.id) return;
  let act_ = null;
  for (let i = 0; i < bs.length; i++) if (bs[i].pressed || bs[i].value > .55) { act_ = { b: i }; break; }
  if (WZ.wait) { let quietA = true; if (WZ.rest) for (let i = 0; i < ax.length; i++) if (Math.abs(ax[i] - WZ.rest[i]) > .3) quietA = false; if (!act_ && quietA) { if (!WZ.rest) WZ.rest = Float32Array.from(ax); WZ.wait = false; WZ.t = t; } else if (!act_ && t - WZ.t > 4000) { WZ.rest = Float32Array.from(ax); } return; }
  if (!act_ || n > 15) { act_ = n > 15 ? null : act_; let bd = .55; for (let i = 0; i < ax.length; i++) { const d = Math.abs(ax[i] - WZ.rest[i]); if (d > bd) { bd = d; const hat = n > 11 && n < 16 && (Math.abs(WZ.rest[i]) > 1.02 || Math.abs(WZ.rest[i]) > .05 && Math.abs(WZ.rest[i]) < .95); act_ = hat ? { h: i, v: +ax[i].toFixed(4) } : { a: i, s: Math.sign(ax[i] - WZ.rest[i]), r: +WZ.rest[i].toFixed(3) }; } } }
  const left = Math.ceil((10000 - (t - WZ.t)) / 1000), s = PG.el && $('.wz .s', PG.el); if (s && s.textContent !== String(left)) s.textContent = left;
  if (!act_ && left > 0) return;
  const key = act_ ? JSON.stringify(act_.b != null ? { b: act_.b } : act_.h != null ? act_ : { a: act_.a, s: act_.s }) : '', dup = !act_ || WZ.used.includes(key);
  if (n < 16) WZ.m.b[n] = dup ? null : act_; else { if (!dup || act_) { const k = act_ && act_.a != null ? { a: act_.a, s: act_.s } : null; WZ.m.a[n - 16] = k; } else WZ.m.a[n - 16] = null; }
  if (act_ && !dup) WZ.used.push(key); WZ.i++; WZ.wait = true; WZ.t = t; rumble(0, .3, 50);
  if (WZ.i >= LS_.length) { const m = WZ.m, id = WZ.id; for (let i = 0; i < 4; i++) if (!m.a[i]) m.a[i] = null; WZ = null; gate = true;
    if (!m.b[0] || !m.b[1]) note('確定鈕與返回鈕必須設定，這次沒有存檔'); else { C.maps[id] = m; padMapId = null; saveNow(); note('按鍵已設定完成'); } }
  render();
}

injectMenus();
try { for (const g of navigator.getGamepads()) if (g) { start(); break; } } catch (e) { /* blocked by permissions policy */ }
XX.pad = {
  get on() { return on; }, get id() { return padId; }, get root() { return root && root.k; }, get focus() { return cur; }, get running() { return raf > 0; }, settings: C, actions: ACT, bindOf, rebind, table, open: padOpen, close: padClose, glyph, style: styleOf,
  reset() { C.bind = {}; TAB = null; }, migrate(b) { C.bind = b; migrate(); tidy(); TAB = null; }, quick: quickOpen, get guarded() { return grd > 0; }, get wizard() { return WZ && { i: WZ.i, n: LS_[WZ.i][0], wait: WZ.wait }; }, get capturing() { return CAP && !CAP.wait; }, buttons: B,
  step(t) { dt = Math.min(.1, Math.max(0, (t - last) / 1000)); last = t; frame(t); }, list: cands, goto: focus      // for tools/test-pad.mjs
};
