// 93-multiplayer.js — Cloudflare 多人連線客戶端（唯一名字即 ID 記錄 + 雲端存檔 + 即時 3D 同行與聊天）
const XX = window.XX; if (!XX) return;
const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

if (Array.isArray(XX.EVENTS)) {
  for (const ev of ['mpState', 'mpChat', 'mpPeerJoin', 'mpPeerLeave', 'mpMessage']) {
    if (XX.EVENTS.indexOf(ev) < 0) XX.EVENTS.push(ev);
  }
}

const LS_CFG = 'yunmeng.mp.cfg.v1';
const LS_TOK = 'yunmeng.mp.tokens.v1';

const MP = {
  url: '',
  name: '',
  id: '',
  room: 'global',
  token: '',
  status: 'offline', // offline | connecting | online | error
  ws: null,
  peers: new Map(),   // id -> { id, name, x, y, z, yaw, tx, ty, tz, tyaw, air, mv, state, realm, lv, hp, hpMax, fig, tag }
  chat: [],
  sendT: 0,
  saveT: 0,
  pingT: 0,
  manualClose: false,
  lastErr: '',
  gm: false, defaultPw: false, gmQueue: [],
  session: false,     // logged in (title screen or after); the socket opens when play starts
  retry: 0, retryT: 0, posAt: 0, lastPos: '', saving: null
};
const B = () => S.player;      // the body: position, facing, velocity (XX.player only holds the numbers)

function normName(raw) {
  if (typeof raw !== 'string') return '';
  const clean = raw.normalize('NFKC').trim();
  if (clean.length < 2 || clean.length > 16) return '';
  if (/[\s\x00-\x1f\x7f<>'"\\\/]/.test(clean)) return '';
  return clean.toLowerCase();
}

function normBaseUrl(raw) {
  const s = String(raw || '').trim().replace(/\/+$/, '');
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  return 'https://' + s;
}

function loadCfg() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_CFG) || '{}') || {};
    MP.url = normBaseUrl(window.XX_MP_URL || raw.url || 'https://sky.fatfudo.workers.dev');
    MP.name = String(raw.name || (XX.player && XX.player.name) || '').trim();
    MP.room = String(raw.room || 'global').trim() || 'global';
  } catch (e) { /* storage */ }
}

function saveCfg() {
  try {
    localStorage.setItem(LS_CFG, JSON.stringify({ url: MP.url, name: MP.name, room: MP.room }));
  } catch (e) { /* storage */ }
}

function getTokenFor(id) {
  try {
    const map = JSON.parse(localStorage.getItem(LS_TOK) || '{}') || {};
    return typeof map[id] === 'string' ? map[id] : '';
  } catch (e) { return ''; }
}

function setTokenFor(id, tok) {
  try {
    const map = JSON.parse(localStorage.getItem(LS_TOK) || '{}') || {};
    map[id] = tok;
    localStorage.setItem(LS_TOK, JSON.stringify(map));
  } catch (e) { /* storage */ }
}

const WPN = { sword: 'sword', sabre: 'sabre', fist: 'fists', spear: 'spear' };
const HRGB = { white: [.93, .93, .91], lilac: [.74, .62, .9], teal: [.3, .62, .6], blue: [.3, .43, .68], jade: [.55, .82, .72], pink: [.92, .64, .74], indigo: [.26, .28, .52], cyan: [.42, .72, .82], red: [.72, .2, .18], green: [.38, .58, .38], ochre: [.74, .54, .28], black: [.14, .14, .17] };
function localLook() {
  // 朋友看到的是一般的低模人物，不是主角本人：性別與年紀照體格，衣色取與主色最近的一種（沒改過就是素白）
  let g = 'woman', w = 'sword', hue = 'white';
  try { const I = XX.hero.formInfo((XX.hero.get() || {}).look); g = I.stage === 'child' ? (I.sex === 'm' ? 'boy' : 'girl') : I.sex === 'm' ? 'man' : 'woman'; } catch (e) { /* hero */ }
  try { const l = HERO.look, c = l && l.colors, v = c && c[l.outfit === 'susha' ? 'b_main' : 'a_main'], m = /^#(..)(..)(..)$/.exec(v || ''); if (m) { const a = m.slice(1).map(x => parseInt(x, 16) / 255); let b = 9; for (const k in HRGB) { const q = HRGB[k], d = (a[0] - q[0]) ** 2 + (a[1] - q[1]) ** 2 + (a[2] - q[2]) ** 2; if (d < b) { b = d; hue = k; } } } } catch (e) { /* look */ }
  try { w = WPN[XX.realm.weaponType()] || 'sword'; } catch (e) { /* realm */ }
  return g + ',young,robe,' + hue + ',topknot,' + w;
}
// where the player is, as far as others are concerned: '' = the shared world, 'solo:…' = a private space (修練塔)
function space() { try { if (XX.interior && XX.interior.active) return 'solo:' + MP.id; if (XX.tower && XX.tower.busy && XX.tower.busy()) return 'solo:' + MP.id; if (XX.mijing && XX.mijing.busy()) return 'solo:' + MP.id; if (XX.modi && XX.modi.busy()) return XX.modi.space(MP.id); } catch (e) { /* tower */ } return ''; }
const busyNow = () => (document.hidden || (XX.state !== 'play' && XX.state !== 'dead')) ? 1 : 0;

function localMeta() {
  const P = XX.player || {}, W = B(), sp = Math.hypot(W.vx || 0, W.vz || 0);
  const realm = P.realm || '凡人境', lv = P.rlv | 0 || P.lv | 0 || 1;
  let sect = '', el = '', weapon = '', robe = '', partyId = '';
  try {
    const s2 = XX.ch2World && XX.ch2World.state;
    if (s2 && s2.sectId && XX.ch2World.SECTS && XX.ch2World.SECTS[s2.sectId]) sect = XX.ch2World.SECTS[s2.sectId].name;
    else if (XX.townLife && XX.townLife.joined && XX.townLife.joined()) sect = '雲夢宗';
  } catch (e) { /* sect */ }
  try {
    if (XX.wuxing && XX.wuxing.playerEquipElement) el = XX.wuxing.playerEquipElement('blade') || '';
  } catch (e) { /* wx */ }
  try {
    const g = XX.townLife && XX.townLife.gear ? XX.townLife.gear() : null;
    if (g && g.blade && g.blade.id) weapon = XX.townLife.iname(g.blade.id);
    if (g && g.robe && g.robe.id) robe = XX.townLife.iname(g.robe.id);
  } catch (e) { /* gear */ }
  try {
    if (XX.social && XX.social.party) partyId = XX.social.party().id || '';
  } catch (e) { /* party */ }
  const at = XX.interior && XX.interior.active ? XX.interior.outside : XX.modi && XX.modi.live ? XX.modi.outside() : W;      // inside a room: to everybody else she stands at its door, unseen
  return {
    x: +(at.x || 0).toFixed(2), y: +(at.y || 0).toFixed(2), z: +(at.z || 0).toFixed(2), yaw: +(at.yaw || 0).toFixed(3),
    air: W.air ? 1 : 0, mv: +sp.toFixed(2),
    state: P.dead ? 'dead' : XX.soak && XX.soak.on ? 'soak' : XX.boat && XX.boat.netState && XX.boat.netState() ? XX.boat.netState() : W.fly ? 'fly' : sp > .3 ? 'move' : 'idle',
    realm, lv,
    hp: Math.max(0, Math.round(P.hp || 0)), hpMax: Math.max(1, Math.round(P.hpMax || 100)),
    sect, el, weapon, robe, partyId, sp: space(), look: localLook(), busy: busyNow()
  };
}

// =====================================================================================================
// 1. 遠端玩家 3D 模型（複用 70-enemies figure batch）與浮動名牌（XX.project）
// =====================================================================================================
let tagLayer = null;
function ensureTagLayer() {
  if (tagLayer || typeof document === 'undefined' || !document.body) return tagLayer;
  const st = document.createElement('style');
  st.textContent =
    '#xxMpTags{position:fixed;inset:0;pointer-events:none;z-index:30;overflow:hidden}' +
    '.xx-mptag{position:absolute;transform:translate(-50%,-100%);padding:2px 7px;border-radius:6px;' +
    'background:rgba(14,20,18,.78);border:1px solid rgba(154,214,168,.42);color:#eef6ef;' +
    'font-family:"Noto Serif TC","Songti TC",sans-serif;font-size:11px;white-space:nowrap;text-align:center;' +
    'box-shadow:0 2px 8px rgba(0,0,0,.35);display:none;pointer-events:auto;cursor:pointer}' +
    '.xx-mptag .mp-sub{font-size:10px;color:#ffd86b;margin-left:4px}' +
    '.xx-mptag .mp-hp{height:2px;margin-top:2px;background:rgba(255,255,255,.15);border-radius:1px;overflow:hidden}' +
    '.xx-mptag .mp-hpf{height:100%;background:#68d694}';
  document.head.appendChild(st);
  tagLayer = document.createElement('div');
  tagLayer.id = 'xxMpTags';
  document.body.appendChild(tagLayer);
  return tagLayer;
}

// positions arrive ten times a second: show them 150 ms late and glide between the two samples around that moment
const LAG = 150;
function pushPos(pr, x, y, z, yaw) {
  const t = performance.now(), b = pr.buf, l = b[b.length - 1];
  if (!l || Math.hypot(x - l.x, y - l.y, z - l.z) > 18) { b.length = 0; pr.x = x; pr.y = y; pr.z = z; pr.yaw = yaw; pr.vx = pr.vz = 0; }   // first sight / teleport
  else if (t - l.t > 260) b.push({ t: t - 110, x: l.x, y: l.y, z: l.z, yaw: l.yaw });     // stood still until just now
  b.push({ t, x, y, z, yaw });
  if (b.length > 12) b.splice(0, b.length - 12);
}
function addOrUpdatePeer(data) {
  if (!data || !data.id || data.id === MP.id) return null;
  if (data.look != null) data.look = XX.hero && XX.hero.fixPeerLook ? XX.hero.fixPeerLook(data.look) : '';      // 別人送來的外觀先過同一道檢查
  let pr = MP.peers.get(data.id);
  if (pr && typeof data.av === 'string') pr.av = data.av;
  const ES = XX.enemySys;
  if (!pr) {
    let fig = null;
    if (ES && ES.figure && Array.isArray(ES.figures)) {
      fig = ES.figure({
        T: { model: 'human', hover: 0, far: 160 },
        x: +data.x || 0, y: +data.y || 0, z: +data.z || 0,
        yaw: +data.yaw || 0, r: 0.45, h: 1.75, frozen: false, glow: 0.35, look: data.look || 'woman,young,white,topknot,sword'
      });
      fig.peer = 1; ES.figures.push(fig);
    }
    const layer = ensureTagLayer();
    let tag = null;
    if (layer) {
      tag = document.createElement('div');
      tag.className = 'xx-mptag';
      tag.title = '點擊檢視道友';
      tag.innerHTML = '<span class="mp-nm"></span><span class="mp-sub"></span><div class="mp-hp"><div class="mp-hpf"></div></div>';
      const pid = data.id;
      tag.addEventListener('click', e => {
        e.stopPropagation();
        try { if (XX.peerAct) XX.peerAct.open(pid); else if (XX.social && XX.social.inspectPeer) XX.social.inspectPeer(pid); } catch (err) { /* */ }
      });
      layer.appendChild(tag);
    }
    pr = {
      id: data.id,
      name: data.name || data.id,
      x: +data.x || 0, y: +data.y || 0, z: +data.z || 0, yaw: +data.yaw || 0,
      vx: 0, vz: 0, buf: [], seen: performance.now(), placed: false, act: null, bladeT: 0,
      mv: +data.mv || 0, sp: data.sp || '', busy: +data.busy || 0, look: data.look || '',
      state: data.state || 'idle',
      realm: data.realm || '凡人境',
      lv: +data.lv || 1,
      hp: +data.hp || 100,
      hpMax: Math.max(1, +data.hpMax || 100),
      sect: data.sect || '', el: data.el || '', weapon: data.weapon || '', robe: data.robe || '', partyId: data.partyId || '',
      fig, tag
    };
    MP.peers.set(data.id, pr);
    if (typeof data.av === 'string') pr.av = data.av;
  } else {
    if (data.name) pr.name = data.name;
    pr.seen = performance.now(); pr.placed = true;
    if (Number.isFinite(+data.x) && Number.isFinite(+data.z)) pushPos(pr, +data.x, +data.y || 0, +data.z, +data.yaw || 0);
    if (typeof data.sp === 'string') pr.sp = data.sp;
    pr.busy = +data.busy || 0;
    if (data.look && data.look !== pr.look) { pr.look = data.look; if (pr.fig) { pr.fig.look = data.look; pr.fig.lk = null; } }
    if (Number.isFinite(+data.mv)) pr.mv = +data.mv;
    if (data.state) pr.state = data.state;
    if (data.realm) pr.realm = data.realm;
    if (Number.isFinite(+data.lv)) pr.lv = +data.lv;
    if (Number.isFinite(+data.hp)) pr.hp = +data.hp;
    if (Number.isFinite(+data.hpMax)) pr.hpMax = Math.max(1, +data.hpMax);
    if (typeof data.sect === 'string') pr.sect = data.sect;
    if (typeof data.el === 'string') pr.el = data.el;
    if (typeof data.weapon === 'string') pr.weapon = data.weapon;
    if (typeof data.robe === 'string') pr.robe = data.robe;
    if (typeof data.partyId === 'string') pr.partyId = data.partyId;
  }
  return pr;
}

function removePeer(id) {
  const pr = MP.peers.get(id);
  if (!pr) return;
  if (pr.fig && XX.enemySys && Array.isArray(XX.enemySys.figures)) {
    const i = XX.enemySys.figures.indexOf(pr.fig);
    if (i >= 0) XX.enemySys.figures.splice(i, 1);
  }
  if (pr.tag && pr.tag.parentNode) pr.tag.parentNode.removeChild(pr.tag);
  MP.peers.delete(id);
}

function clearPeers() {
  for (const id of [...MP.peers.keys()]) removePeer(id);
}

const PRJ = { x: 0, y: 0, w: 0, on: false };
const samePlace = pr => pr.placed && pr.sp === space();
function stepPeers(dt) {
  const inPlay = XX.state === 'play' || XX.state === 'dead', t = performance.now() - LAG, w = B();
  for (const pr of MP.peers.values()) {
    const b = pr.buf, ox = pr.x, oz = pr.z;
    while (b.length > 2 && b[1].t <= t) b.shift();
    if (b.length) {
      const p = b[0], q = b[1] || p, f = q.t > p.t ? Math.max(0, Math.min(1, (t - p.t) / (q.t - p.t))) : 1;
      pr.x = p.x + (q.x - p.x) * f; pr.y = p.y + (q.y - p.y) * f; pr.z = p.z + (q.z - p.z) * f;
      let dy = q.yaw - p.yaw; dy -= Math.PI * 2 * Math.round(dy / (Math.PI * 2));
      pr.yaw = p.yaw + dy * f;
    }
    const dead = pr.state === 'dead', step = Math.hypot(pr.x - ox, pr.z - oz), sp = dt > 0 ? step / dt : 0;
    if (dt > 0 && sp < 60) { const k = Math.min(1, dt * 8); pr.vx += ((pr.x - ox) / dt - pr.vx) * k; pr.vz += ((pr.z - oz) / dt - pr.vz) * k; }
    pr.dead = dead || !!pr.busy || performance.now() - pr.seen > 6000;      // what monsters may not chase: fallen, in a menu, connection stalled
    const show = inPlay && samePlace(pr), far = Math.hypot(pr.x - w.x, pr.z - w.z);
    const f = pr.fig;
    if (f) {
      f.x = pr.x; f.y = pr.y; f.z = pr.z; f.yaw = pr.yaw; f.air = 0;        // y already contains jumps and flight
      const boat = /^bt/.test(pr.state), run = boat || pr.state === 'fly' ? 0 : Math.min(1.1, sp / 3.2);
      f.mv += (run - f.mv) * Math.min(1, dt * 10); f.ph += Math.min(step, 2) * 2.4;
      f.fl = Math.max(0, f.fl - dt * 4); f.pose = dead ? 'kneel' : pr.state === 'soak' ? 'sit' : boat || pr.state === 'fly' ? 'guard' : ''; f.slump = dead ? .5 : 0;
      f.hide = !show;
      if (show && far < 90) actStep(pr, f, dt);
      if (show && far < 90 && pr.state === 'fly' && !dead && (pr.bladeT -= dt) <= 0) {   // 御劍: the sword under the feet
        pr.bladeT = .22;
        try { XX.fx.blade({ x: pr.x, y: pr.y - .05, z: pr.z, dx: Math.sin(pr.yaw), dy: 0, dz: Math.cos(pr.yaw), r: 1.2, dur: .32, a: .8, element: 'metal' }); } catch (e) { /* fx */ }
      }
    }
    if (pr.tag) {
      let on = show && !!XX.project;
      if (on) { XX.project(pr.x, pr.y + 2.15, pr.z, PRJ); on = PRJ.on && PRJ.w < 95; }
      pr.tag.style.display = on ? 'block' : 'none';
      if (!on) continue;
      pr.tag.style.left = PRJ.x + 'px';
      pr.tag.style.top = PRJ.y + 'px';
      const sub = pr.realm + ' ' + pr.lv + ' 級' + (dead ? '・重傷' : pr.busy ? '・暫離' : ''), pct = Math.max(0, Math.min(100, Math.round((pr.hp / Math.max(1, pr.hpMax)) * 100)));
      const key = pr.name + '|' + sub + '|' + pct;
      if (pr.tagKey !== key) {
        pr.tagKey = key;
        pr.tag.querySelector('.mp-nm').textContent = pr.name;
        pr.tag.querySelector('.mp-sub').textContent = sub;
        pr.tag.querySelector('.mp-hpf').style.width = pct + '%';
      }
    }
  }
}

// ---- what the others are doing: swings, skills, dodges, hits taken ----
function actStep(pr, f, dt) {
  if (f.state === 'windup' && (f.stT += dt) >= f.windDur) { f.state = 'strike'; f.stT = 0; if (pr.act) { const a = pr.act; pr.act = null; try { a(); } catch (e) { XX.logErr('mp.act', e); } } }
  else if (f.state === 'strike' && (f.stT += dt) >= f.actDur) { f.state = 'recover'; f.stT = 0; }
  else if (f.state === 'recover' && (f.stT += dt) >= f.recDur) { f.state = 'idle'; f.stT = 0; f.cur = null; }
}
function pose(pr, anim, wind, act, rec, fire) {
  const f = pr.fig; if (!f) return;
  if (pr.act) { try { pr.act(); } catch (e) { /* fx */ } }
  f.cur = { anim }; f.state = 'windup'; f.stT = 0; f.windDur = Math.max(.02, wind); f.actDur = act; f.recDur = rec; pr.act = fire || null;
}
function peerFx(m) {
  const pr = MP.peers.get(m.id), F = XX.fx; if (!pr || !F || !samePlace(pr) || XX.state !== 'play') return;
  XX.emit('mpPeerFx', m, pr);
  if (Math.hypot(pr.x - B().x, pr.z - B().z) > 90) return;
  const yaw = +m.yaw || pr.yaw;
  if (m.kind === 'swing') {
    // c = combo step; ct = seconds until the blow lands (sent with the start of the swing; older clients send 0 at the moment of the hit)
    const lk = String(pr.look || (pr.fig && pr.fig.look) || ''), kind = /sabre/.test(lk) ? 'saber' : /spear|staff/.test(lk) ? 'pole' : /fists/.test(lk) ? 'fist' : 'sword', c = Math.max(0, Math.min(2, m.c | 0)), A = XX.heroBeat ? XX.heroBeat.arc(c, kind) : { tilt: c % 2 ? -.35 : .35, dir: 1, angle: 125, thick: .5 };
    pose(pr, kind === 'pole' && c === 2 ? 'spin' : A.line || kind === 'fist' ? 'thrust' : 'slash', m.ct > 0 ? Math.min(.4, +m.ct) : .08, .14, .2, () => F.arc({ x: pr.x, y: pr.y + 1.05, z: pr.z, yaw, r: 2.7, angle: A.angle, tilt: A.tilt, dir: A.dir, thick: A.thick, element: pr.el || 'metal', dur: .28, a: .9 }));
  } else if (m.kind === 'skill') {
    const sk = XX.DB && XX.DB.skill(m.sk); if (!sk) return;
    const el = sk.element, sh = sk.shape, pa = sk.params || {}, R = Math.min(9, pa.radius || pa.r || 3), dx = m.tx - pr.x, dz = m.tz - pr.z, far = Math.hypot(dx, dz) < 40;
    const tx = far ? m.tx : pr.x + Math.sin(yaw) * 8, tz = far ? m.tz : pr.z + Math.cos(yaw) * 8, ty = XX.groundY(tx, tz, pr.y + 4);
    try { XX.ui.floatText(pr.x, pr.y + 2.5, pr.z, sk.name, '#d8ecff', .9); } catch (e) { /* hud */ }
    if (m.ct > .25) F.circle({ x: pr.x, y: pr.y + .06, z: pr.z, r: 1.5, element: el, dur: +m.ct + .2, a: .8 });
    pose(pr, sk.slot === 'melee' ? (sh === 'dash_strike' ? 'dash' : 'slash') : 'cast', Math.min(3, +m.ct || .05), .22, .3, () => {
      const y = pr.y + 1.25;
      if (sh === 'self_aura' || sk.slot === 'buff') { F.ring({ x: pr.x, y: pr.y + .1, z: pr.z, r: 2.4, element: el, dur: .7 }); F.pillar({ x: pr.x, y: pr.y, z: pr.z, r: .9, taper: .6, h: 5, style: 1, element: el, dur: .9, a: .6 }); }
      else if (sh === 'arc_cone') F.arc({ x: pr.x, y: pr.y + 1.05, z: pr.z, yaw, r: Math.min(8, sk.range || 3.5), angle: pa.angle || 120, element: el, dur: .35 });
      else if (sh === 'circle_aoe' || sh === 'ground_zone' || sh === 'ring') {
        const near = sk.slot === 'melee' || sh === 'ring', cx = near ? pr.x : tx, cz = near ? pr.z : tz, cy = near ? pr.y : ty;
        F.circle({ x: cx, y: cy + .06, z: cz, r: R, element: el, dur: .9, a: .9 }); F.burst(cx, cy + .5, cz, R, el, 1);
      } else if (sh === 'dash_strike') { F.beam({ x0: pr.x, y0: y, z0: pr.z, x1: tx, y1: ty + 1.1, z1: tz, w: .9, element: el, dur: .3 }); F.arc({ x: tx, y: ty + 1, z: tz, yaw, r: 3, angle: 140, element: el, dur: .3 }); }
      else {
        const n = sh === 'multi_projectile' ? Math.min(5, pa.count || 3) : 1, d = Math.hypot(tx - pr.x, tz - pr.z) || 8, a0 = Math.atan2(tx - pr.x, tz - pr.z);
        for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * (n > 1 ? .16 : 0); F.beam({ x0: pr.x, y0: y, z0: pr.z, x1: pr.x + Math.sin(a) * d, y1: ty + 1, z1: pr.z + Math.cos(a) * d, w: sh === 'line_pierce' ? 1.1 : .5, element: el, dur: .32, delay: i * .04 }); }
        F.hitFlash(tx, ty + 1, tz, el, .9);
      }
    });
  } else if (m.kind === 'dodge') F.ring({ x: pr.x, y: pr.y + .15, z: pr.z, r: 1.3, element: 'wind', dur: .3, a: .7 });
  else if (m.kind === 'hurt' && pr.fig) { pr.fig.hitT = XX.time; pr.fig.fl = .5; }
}
function sendFx(o) { const w = B(); sendRaw(Object.assign({ t: 'fx', x: w.x, y: w.y, z: w.z, yaw: +w.yaw.toFixed(2) }, o)); }

// =====================================================================================================
// 2. Cloudflare REST API（註冊唯一名字 ID / 雲端存檔）與 WebSocket 連線
// =====================================================================================================
function setStatus(s, err) {
  MP.status = s;
  MP.lastErr = err || '';
  syncBtn();
  if (panelOpen) renderPanel();
  XX.emit('mpState', { status: s, id: MP.id, name: MP.name, room: MP.room, peers: MP.peers.size, err: MP.lastErr });
}

function pushChat(entry) {
  MP.chat.push(entry);
  if (MP.chat.length > 40) MP.chat.shift();
  if (panelOpen) renderChat();
  XX.emit('mpChat', entry);
}

// this page plays the character of MP.id (not the single-player save, not another ID)
const ownsSave = () => !!(XX.save && XX.save.mode === 'mmog' && XX.save.owner() === MP.id && !XX.save.frozen);

function uploadSave(quiet, last) {
  if (!MP.url || !MP.id || !MP.token || !ownsSave()) {
    if (!quiet) toast('尚未登入官方 MMOG，無法上傳雲端存檔。');
    return Promise.resolve({ ok: false, reason: 'offline' });
  }
  const run = async () => {
    try {
      try { XX.combat.save(); XX.realm.save(true); } catch (e) { /* modules */ }
      const body = JSON.stringify({ name: MP.id, token: MP.token, saveData: XX.save.data, meta: localMeta(), card: XX.peerLook ? XX.peerLook.mine() : '' });
      // keepalive lets the request outlive the page; browsers allow it up to 64 KB
      const res = await fetch(MP.url + '/api/save', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body, keepalive: !!last && new Blob([body]).size < 60000 });
      const d = await res.json();
      if (!d.ok) { if (!quiet) toast('雲端存檔失敗：' + (d.error === 'unauthorized' ? '此道號已在其他裝置登入' : d.error || res.status)); return d; }
      if (!quiet) toast('已將存檔同步至雲端（ID：' + MP.name + '）');
      return d;
    } catch (e) {
      if (!quiet) toast('雲端存檔連線失敗');
      return { ok: false, reason: 'network' };
    }
  };
  if (last) return run();
  // one upload at a time, in order: an older snapshot must never land after a newer one
  return MP.saving = (MP.saving || Promise.resolve()).then(run, run);
}

async function api(path, body) {
  const res = await fetch(MP.url + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return res.json();
}

// 登入（標題畫面／連線面板）：道號＋密碼，哪一台電腦都可以。回傳 { ok, src, reload } —
//   src 'local' | 'cloud' | 'copy' | 'none'（沒有角色，要新建）；reload＝存檔換了，頁面需重新載入才能讓所有模組讀到。
async function enter(o) {
  o = o || {};
  const rawName = String(o.name != null ? o.name : MP.name).trim(), id = normName(rawName);
  const url = normBaseUrl(o.url != null ? o.url : MP.url), room = String(o.room || MP.room || 'global').trim() || 'global';
  const bad = (error, message, more) => { setStatus('error', message); return Object.assign({ ok: false, error, message }, more); };
  if (!url) return bad('missing_url', '缺少伺服器網址');
  if (!id) return bad('invalid_name', '道號需 2～16 字，不可含空白或特殊符號');
  if (o.password && [...String(o.password).normalize('NFC')].length !== 4) return bad('invalid_password', '密碼必須剛好 4 個字元');
  if (MP.session && XX.save.used) await uploadSave(true);
  // saves from before IDs were recorded belong to the last name that logged in here
  const last = normName(MP.name), legacy = last && getTokenFor(last) ? last : '';
  disconnect(true);
  MP.url = url; MP.name = rawName; MP.id = id; MP.room = room; MP.token = '';
  setStatus('connecting', '');
  let d = null;
  try { d = await api('/api/login', { name: rawName, password: o.password || '', token: getTokenFor(id), room }); }
  catch (e) { return bad('network', '無法連線至伺服器', { offline: XX.save.owner() === id && XX.save.hasMmoSave() }); }
  if (!d || !d.ok) return bad((d && d.error) || 'login', (d && d.message) || '登入失敗');
  accept(d);
  saveCfg();
  setStatus('offline', '');
  const finish = prefer => Object.assign({ ok: true, id: MP.id, name: MP.name, isNew: !!d.isNew },
    XX.save.adoptMmog(MP.id, { same: d.sameDevice || prefer === 'local', cloud: d.saveData, copy: o.copy, legacy }));
  // an old local save of this ID that may never have reached the cloud (earlier versions did not upload): let the player choose
  const old = !d.sameDevice && legacy === MP.id && !XX.save.owner() && XX.save.peekMmog();
  if (old && XX.save.isSave(old) && XX.save.isSave(d.saveData)) return { ok: true, conflict: { local: brief(old), cloud: brief(d.saveData) }, finish };
  return finish();
}
function brief(s) {
  const R = XX.DB && XX.DB.realm2, m = s.realm && s.realm.m, i = s.realm && s.realm.i, t = i && R[i.r] ? i : m;
  return t && R && R[t.r] ? R[t.r].name + ' ' + (t.lv | 0) + ' 級' : '等級 ' + ((s.player && s.player.lv) | 0 || 1);
}
function accept(d) {
  MP.token = d.token; MP.id = d.id; MP.name = d.displayName || MP.name; MP.session = true;
  MP.gm = !!d.gm; MP.defaultPw = !!d.defaultPw; MP.gmQueue = MP.gmQueue.concat(d.gmQueue || []);
  setTokenFor(MP.id, MP.token);
  if (XX.player) XX.player.name = MP.name;
}
// the login survives the page reload that loads the character (80-hud runPlan)
const session = () => ({ id: MP.id, name: MP.name, room: MP.room, gm: MP.gm, defaultPw: MP.defaultPw, gmQueue: MP.gmQueue });
function resume(s) {
  if (!s || !s.id || XX.save.owner() !== s.id || !getTokenFor(s.id)) return false;
  MP.room = s.room || MP.room; accept({ token: getTokenFor(s.id), id: s.id, displayName: s.name, gm: s.gm, defaultPw: s.defaultPw, gmQueue: s.gmQueue });
  return true;
}

// play has started (or the line dropped): open the socket. Reconnects use the token only, so a computer that was replaced
// by a newer login can never push that one out again.
async function goOnline(again) {
  if (XX.save.mode !== 'mmog' || XX.save.frozen) return false;
  MP.id = MP.id || normName(MP.name);
  if (MP.ws) return true;
  MP.manualClose = false;
  setStatus('connecting', '');
  if (again || !MP.session) {
    let d = null;
    try { d = await api('/api/login', { name: MP.id, token: getTokenFor(MP.id), room: MP.room, resume: true }); } catch (e) { return later(); }
    if (MP.manualClose || MP.ws) return false;
    if (!d || !d.ok) { if (d && d.error === 'session_replaced') kickedOut('same_id_login'); else later(); return false; }
    accept(d);
  }
  openWs();
  return true;
}
function later() {
  MP.retry = Math.min(MP.retry + 1, 6); MP.retryT = performance.now() + Math.min(30, Math.pow(2, MP.retry - 1)) * 1000;
  setStatus('connecting', '連線中斷，正在重新連線'); return false;
}

function openWs() {
  const ws = new WebSocket(MP.url.replace(/^http/i, 'ws') + '/ws?name=' + encodeURIComponent(MP.id) + '&token=' + encodeURIComponent(MP.token) + '&room=' + encodeURIComponent(MP.room));
  MP.ws = ws; MP.lastPos = '';
  const live = () => MP.ws === ws;                          // events of a replaced socket are ignored
  ws.onopen = () => {
    if (!live()) return;
    const first = !MP.greeted; MP.greeted = true; MP.retry = 0;
    setStatus('online', '');
    pushChat({ sys: true, text: (first ? '已連線至頻道「' : '已重新連線至頻道「') + MP.room + '」（ID：' + MP.name + '）' });
    sendPos(true); uploadSave(true);
    const q = MP.gmQueue; MP.gmQueue = [];
    for (const cmd of q) XX.emit('mpMessage', { t: 'gmcmd', cmd });
    if (first && MP.defaultPw) setTimeout(() => { toast('你的密碼還是預設的 0000，任何人都能登入。請從左上角「選單」→「社交」→「連線」更改密碼。'); }, 4000);
  };
  ws.onmessage = ev => { if (!live()) return; let m = null; try { m = JSON.parse(ev.data); } catch (e) { return; } if (m && m.t) { try { onMsg(m); } catch (e) { XX.logErr('mp.msg.' + m.t, e); } } };
  ws.onclose = () => {
    if (!live()) return;
    MP.ws = null; clearPeers(); XX.emit('mpMessage', { t: 'offline' });
    if (MP.manualClose) setStatus('offline', ''); else later();
  };
  ws.onerror = () => { /* onclose follows */ };
}

function onMsg(msg) {
  switch (msg.t) {
    case 'welcome':
      if (msg.serverTs && XX.aura && XX.aura.setServerTime) XX.aura.setServerTime(msg.serverTs);
      clearPeers(); XX.emit('mpWelcome');
      if (Array.isArray(msg.peers)) for (const p of msg.peers) { const pr = addOrUpdatePeer(p); if (pr && (p.x || p.z)) addOrUpdatePeer(p); }
      syncBtn(); if (panelOpen) renderPanel();
      break;
    case 'join': if (msg.p) { addOrUpdatePeer(msg.p); pushChat({ sys: true, text: (msg.p.name || msg.p.id) + ' 踏入了此地。' }); XX.emit('mpPeerJoin', msg.p); syncBtn(); sendPos(true); } break;
    case 'pos': if (msg.p) { if (!MP.peers.has(msg.p.id)) { addOrUpdatePeer(msg.p); syncBtn(); } addOrUpdatePeer(msg.p); } break;
    case 'look': { const pr = MP.peers.get(msg.id); if (pr && typeof msg.v === 'string') pr.av = msg.v.slice(0, 3000); break; }
    case 'leave': removePeer(msg.id); pushChat({ sys: true, text: (msg.name || msg.id) + ' 離開了此地。' }); XX.emit('mpPeerLeave', msg); syncBtn(); break;
    case 'chat': pushChat({ name: msg.name || msg.id, id: msg.id, text: msg.text, self: msg.id === MP.id }); if (!panelOpen && msg.id !== MP.id && !XX.touchUI) toast('[' + (msg.name || msg.id) + '] ' + msg.text); break;
    case 'fx': peerFx(msg); break;
    case 'gmSay': try { XX.ui.banner('天音傳世', msg.text); } catch (e) { /* hud */ } pushChat({ sys: true, text: '【GM】' + msg.text }); break;
    case 'saveNow':                                       // 另一台電腦正在登入：先把最新進度存上去
      uploadSave(true).then(() => sendRaw({ t: 'saved' })); break;
    case 'kicked': kickedOut(msg.reason); return;
    default: break;
  }
  XX.emit('mpMessage', msg);
}

// 此道號已在別處登入（或被 GM 請離）：停止寫入任何存檔，請玩家重新登入
function kickedOut(reason) {
  if (XX.save.frozen) return;
  disconnect(true); MP.session = false; MP.lastErr = '已在其他裝置登入';
  XX.save.flush(); XX.save.frozen = true;
  setStatus('error', MP.lastErr);
  XX.emit('mpMessage', { t: 'offline' });
  const el = document.createElement('div'); el.id = 'xxMpKick';
  el.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(10,14,13,.78);font-family:"Noto Serif TC","Songti TC",serif;color:#f3eee0';
  const why = reason === 'gm' ? '你已被 GM 請離頻道。' : reason === 'reconnected' ? '此道號已在這台電腦的另一個分頁連線。' : '此道號已在另一台電腦登入。';
  el.innerHTML = '<div style="max-width:340px;padding:22px 26px;border-radius:12px;background:rgba(24,31,30,.97);border:1px solid rgba(154,214,188,.45);text-align:center;line-height:1.7">' +
    '<div style="font-size:17px;margin-bottom:6px">連線已轉移</div><div style="font-size:13px;opacity:.85">' + why + '進度已存到雲端；若要在這裡繼續，請重新登入。</div>' +
    '<button type="button" style="margin-top:14px;padding:8px 20px;border-radius:7px;border:1px solid rgba(154,214,188,.6);background:rgba(104,199,158,.24);color:inherit;font:inherit;cursor:pointer">重新登入</button></div>';
  el.querySelector('button').addEventListener('click', () => location.reload());
  document.body.appendChild(el);
  try { if (XX.state === 'play') XX.setState('paused'); } catch (e) { /* state */ }
}

function disconnect(silent) {
  MP.manualClose = true; MP.retryT = 0;
  const ws = MP.ws; MP.ws = null;
  if (ws) { try { ws.close(1000); } catch (e) { /* */ } XX.emit('mpMessage', { t: 'offline' }); }
  clearPeers();
  if (!silent) { setStatus('offline', ''); toast('已中斷多人連線'); }
}

// 連線面板：換 ID、換頻道、重新連線
async function panelConnect(o) {
  const same = MP.session && normName(o.name) === MP.id && XX.save.mode === 'mmog' && XX.save.used && !XX.save.frozen && !o.password;
  if (same) {
    await uploadSave(true); disconnect(true);
    MP.url = normBaseUrl(o.url) || MP.url; MP.room = String(o.room || 'global').trim() || 'global'; saveCfg();
    return goOnline(true);
  }
  const r = await enter(o);
  if (!r.ok) { toast(r.message); return r; }
  if (XX.save.used || r.reload) { XX.save.planReload({ mode: 'mmog', act: r.src === 'none' ? 'new' : 'cont', sess: session() }); return r; }
  return r;
}
// connect() is kept for callers written against the old API
const connect = o => panelConnect(Object.assign({ name: MP.name, room: MP.room, url: MP.url }, o || {}));

async function changePassword(old, next) {
  if (!MP.token) return { ok: false, message: '請先登入。' };
  if (MP.gm) return { ok: false, message: 'GM 密碼請在 Cloudflare 的 GM_PASSWORD 更改。' };
  if ([...String(next).normalize('NFC')].length !== 4) return { ok: false, message: '新密碼必須剛好 4 個字元。' };
  try { const d = await api('/api/password', { name: MP.id, token: MP.token, old: String(old || ''), next: String(next) }); if (d.ok) MP.defaultPw = false; return d; }
  catch (e) { return { ok: false, message: '無法連線至伺服器。' }; }
}

function sendPos(force) {
  if (!MP.ws || MP.ws.readyState !== 1) return;
  const m = JSON.stringify(Object.assign({ t: 'pos' }, localMeta())), t = performance.now();
  if (!force && m === MP.lastPos && t - MP.posAt < 1000) return;      // standing still: once a second is enough
  MP.lastPos = m; MP.posAt = t;
  try { MP.ws.send(m); } catch (e) { /* */ }
}

function sendChat(text) {
  const s = String(text || '').trim().slice(0, 120);
  if (!s) return false;
  if (!MP.ws || MP.ws.readyState !== 1) { toast('請先連線至伺服器'); return false; }
  try {
    MP.ws.send(JSON.stringify({ t: 'chat', text: s }));      // the server echoes it to everyone, the sender included
    return true;
  } catch (e) { return false; }
}

const online = () => MP.status === 'online' && !!MP.ws && MP.ws.readyState === 1;
{
  let hurtAt = 0;
  XX.on('swingStart', i => { if (online()) sendFx({ kind: 'swing', c: i.combo | 0, ct: +i.hit.toFixed(2) }); });
  XX.on('skillCast', sk => { if (!online() || !sk) return; const c = XX.combat.casting && XX.combat.casting(); sendFx(c ? { kind: 'skill', sk: sk.id, yaw: +(c.yaw || 0).toFixed(2), tx: c.x, tz: c.z, ct: +(c.castT || 0).toFixed(2) } : { kind: 'skill', sk: sk.id, tx: B().x, tz: B().z }); });
  XX.on('dodge', () => { if (online()) sendFx({ kind: 'dodge' }); });
  XX.on('playerHit', () => { const t = performance.now(); if (online() && t - hurtAt > 350) { hurtAt = t; sendFx({ kind: 'hurt' }); } });
}
XX.reg('tick', function mpTick(dt, raw) {
  stepPeers(raw || dt || 0);
  if (!online()) return;
  const t = performance.now();
  if (t - MP.sendT >= 95) { MP.sendT = t; sendPos(); }
}, 'mpTick');
// wall clock: also runs while the game is paused or the tab is hidden
setInterval(() => {
  const t = performance.now();
  if (MP.retryT && t > MP.retryT && !MP.ws) { MP.retryT = 0; goOnline(true); }
  if (!online()) return;
  if (t - MP.posAt > 950) sendPos(true);
  if (t - MP.saveT > 30000) { if (MP.saveT) uploadSave(true); MP.saveT = t; }
  for (const pr of [...MP.peers.values()]) if (t - pr.seen > 150000) removePeer(pr.id);
}, 500);
addEventListener('pagehide', () => { if (online()) uploadSave(true, true); });
document.addEventListener('visibilitychange', () => { if (online()) { sendPos(true); if (document.hidden) uploadSave(true); } });

// =====================================================================================================
// 3. 常駐快捷按鈕（連線 M）與連線／聊天面板
// =====================================================================================================
let btnEl = null, panelEl = null, panelOpen = false;

function ensureBtn() {
  if (btnEl || typeof document === 'undefined' || !document.body) return btnEl;
  const st = document.createElement('style');
  st.textContent =
    '#xxMpBtn{position:fixed;right:138px;bottom:24px;z-index:44;padding:6px 11px;border-radius:9px;' +
    'background:rgba(16,22,22,.84);border:1px solid rgba(138,214,196,.42);color:#e2f5ee;' +
    'font-family:"Noto Serif TC","Songti TC",sans-serif;font-size:12px;letter-spacing:.06em;cursor:pointer;' +
    'box-shadow:0 4px 14px rgba(0,0,0,.38);backdrop-filter:blur(4px);display:none;align-items:center;gap:6px}' +
    '#xxMpBtn.on{display:inline-flex}' +
    '#xxMpBtn:hover{background:rgba(104,199,158,.24);border-color:#8fe0b8}' +
    '#xxMpBtn .mp-dot{width:7px;height:7px;border-radius:50%;background:#889390}' +
    '#xxMpBtn.online .mp-dot{background:#52e39a;box-shadow:0 0 6px #52e39a}' +
    '#xxMpBtn.connecting .mp-dot{background:#ffd86b}' +
    '#xxMpBtn.error .mp-dot{background:#f07878}' +
    '#xxMpBtn .mp-k{font-size:10px;padding:1px 5px;border-radius:4px;background:rgba(255,255,255,.1);color:#d8e2de}';
  document.head.appendChild(st);
  btnEl = document.createElement('button');
  btnEl.id = 'xxMpBtn';
  btnEl.type = 'button';
  btnEl.innerHTML = '<span class="mp-dot"></span><span class="mp-lbl">連線</span><span class="mp-k">M</span>';
  btnEl.addEventListener('click', () => togglePanel());
  document.body.appendChild(btnEl);
  return btnEl;
}

function syncBtn() {
  const b = ensureBtn();
  if (!b) return;
  b.classList.toggle('on', XX.state === 'play');
  b.classList.toggle('online', MP.status === 'online');
  b.classList.toggle('connecting', MP.status === 'connecting');
  b.classList.toggle('error', MP.status === 'error');
  b.querySelector('.mp-lbl').textContent = MP.status === 'online' ? ('在線 ' + (MP.peers.size + 1)) : (MP.status === 'connecting' ? '連線中' : '連線');
}

function ensurePanel() {
  if (panelEl || typeof document === 'undefined' || !document.body) return panelEl;
  const st = document.createElement('style');
  st.textContent =
    '#xxMpPanel{position:fixed;right:16px;bottom:68px;z-index:88;width:min(350px,92vw);border-radius:12px;' +
    'background:linear-gradient(180deg,rgba(24,31,30,.96),rgba(16,22,21,.96));border:1px solid rgba(154,214,188,.45);' +
    'color:#eaf4ee;font-family:"Noto Serif TC","Songti TC",sans-serif;font-size:12px;display:none;flex-direction:column;' +
    'box-shadow:0 16px 40px rgba(0,0,0,.55);overflow:hidden}' +
    '#xxMpPanel.on{display:flex}' +
    '#xxMpPanel .mp-hdr{padding:9px 12px;background:rgba(104,199,158,.12);border-bottom:1px solid rgba(154,214,188,.25);display:flex;justify-content:space-between;align-items:center}' +
    '#xxMpPanel .mp-bd{padding:10px 12px;display:flex;flex-direction:column;gap:7px}' +
    '#xxMpPanel input{width:100%;box-sizing:border-box;padding:6px 8px;border-radius:6px;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.28);color:#f0f8f2;font-family:inherit;font-size:12px}' +
    '#xxMpPanel .mp-row{display:flex;gap:6px}' +
    '#xxMpPanel button.mp-btn{padding:6px 10px;border-radius:6px;border:1px solid rgba(154,214,188,.45);background:rgba(104,199,158,.2);color:#eefaf2;cursor:pointer;font-family:inherit;font-size:12px;white-space:nowrap}' +
    '#xxMpPanel button.mp-btn:hover{background:rgba(104,199,158,.34)}' +
    '#xxMpPanel .mp-chat{height:110px;overflow-y:auto;padding:6px 8px;border-radius:6px;background:rgba(0,0,0,.26);border:1px solid rgba(255,255,255,.1);line-height:1.5}' +
    '#xxMpPanel .mp-sys{color:#ffd86b}#xxMpPanel .mp-err{color:#f28b8b;font-size:11px}';
  document.head.appendChild(st);
  panelEl = document.createElement('div');
  panelEl.id = 'xxMpPanel';
  panelEl.innerHTML =
    '<div class="mp-hdr"><b>官方 MMOG 連線（道號即 ID）</b><span><button class="mp-btn" id="xxMpSocial" style="padding:2px 8px">社交</button> <button class="mp-btn" id="xxMpClose" style="padding:2px 8px">×</button></span></div>' +
    '<div class="mp-bd">' +
      '<input id="xxMpUrl" placeholder="Worker 網址 (https://yunmeng-mp.xxx.workers.dev)">' +
      '<div class="mp-row"><input id="xxMpName" placeholder="唯一道號 / ID (2~16字)"><input id="xxMpRoom" placeholder="頻道" style="max-width:96px"></div>' +
      '<input id="xxMpPw" type="password" autocomplete="off" maxlength="8" placeholder="密碼 4 字（未設定過：0000；同一道號重連可留空）">' +
      '<div class="mp-row">' +
        '<button class="mp-btn" id="xxMpConn" style="flex:1">登入並讀取存檔</button>' +
        '<button class="mp-btn" id="xxMpSave">上傳存檔</button>' +
        '<button class="mp-btn" id="xxMpDisc">斷線</button>' +
      '</div>' +
      '<div class="mp-row" id="xxMpPwRow" style="display:none"><input id="xxMpPw0" type="password" autocomplete="off" maxlength="8" placeholder="目前密碼"><input id="xxMpPw1" type="password" autocomplete="off" maxlength="8" placeholder="新密碼（4 字）"><button class="mp-btn" id="xxMpPwBtn">更改密碼</button></div>' +
      '<div id="xxMpStat" style="font-size:11px;color:#b8d4c4"></div>' +
      '<div class="mp-chat" id="xxMpChat"></div>' +
      '<div class="mp-row"><input id="xxMpMsg" placeholder="輸入聊天訊息，Enter 發送"><button class="mp-btn" id="xxMpSend">送出</button></div>' +
    '</div>';
  document.body.appendChild(panelEl);

  panelEl.querySelector('#xxMpClose').addEventListener('click', closePanel);
  panelEl.querySelector('#xxMpSocial').addEventListener('click', () => { closePanel(); if (XX.social && XX.social.open) XX.social.open(); });
  panelEl.querySelector('#xxMpConn').addEventListener('click', () => {
    panelConnect({
      password: panelEl.querySelector('#xxMpPw').value,
      url: panelEl.querySelector('#xxMpUrl').value,
      name: panelEl.querySelector('#xxMpName').value,
      room: panelEl.querySelector('#xxMpRoom').value
    });
  });
  panelEl.querySelector('#xxMpPwBtn').addEventListener('click', async () => {
    const a = panelEl.querySelector('#xxMpPw0'), b = panelEl.querySelector('#xxMpPw1'), d = await changePassword(a.value, b.value);
    toast(d.ok ? '密碼已更改，下次登入請用新密碼。' : d.message || '更改密碼失敗');
    if (d.ok) { a.value = b.value = ''; renderPanel(); }
  });
  panelEl.querySelector('#xxMpSave').addEventListener('click', () => uploadSave(false));
  panelEl.querySelector('#xxMpDisc').addEventListener('click', () => disconnect(false));
  const doSend = () => {
    const inp = panelEl.querySelector('#xxMpMsg');
    if (sendChat(inp.value)) inp.value = '';
  };
  panelEl.querySelector('#xxMpSend').addEventListener('click', doSend);
  panelEl.querySelector('#xxMpMsg').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); doSend(); }
  });
  return panelEl;
}

function renderChat() {
  if (!panelEl) return;
  const box = panelEl.querySelector('#xxMpChat');
  box.innerHTML = MP.chat.map(m =>
    m.sys
      ? '<div class="mp-sys">• ' + esc(m.text) + '</div>'
      : '<div><b style="color:' + (m.self ? '#9ef0a8' : '#8ed4ff') + '">' + esc(m.name) + '</b>：' + esc(m.text) + '</div>'
  ).join('');
  box.scrollTop = box.scrollHeight;
}

function renderPanel() {
  const el = ensurePanel();
  if (!el) return;
  const u = el.querySelector('#xxMpUrl'), n = el.querySelector('#xxMpName'), r = el.querySelector('#xxMpRoom');
  if (document.activeElement !== u) u.value = MP.url;
  if (document.activeElement !== n) n.value = MP.name;
  if (document.activeElement !== r) r.value = MP.room;
  el.querySelector('#xxMpPwRow').style.display = MP.session && !MP.gm ? 'flex' : 'none';
  el.querySelector('#xxMpPw0').placeholder = MP.defaultPw ? '目前密碼（0000）' : '目前密碼';
  const st = el.querySelector('#xxMpStat');
  const modeTag = '<span style="padding:1px 6px;border-radius:4px;font-size:10.5px;margin-right:6px;background:' +
    (XX.save && XX.save.mode === 'mmog' ? 'rgba(82,227,154,.2);color:#7ef0b4' : 'rgba(255,216,107,.16);color:#ffd86b') + '">' +
    (XX.save && XX.save.mode === 'mmog' ? '官方 MMOG 存檔' : '單機存檔') + '</span>';
  if (MP.status === 'online') {
    st.innerHTML = modeTag + '狀態：<b style="color:#52e39a">在線</b>・ID：<b>' + esc(MP.name) + '</b>・同頻人數：<b>' + (MP.peers.size + 1) + '</b>';
  } else if (MP.status === 'connecting') {
    st.innerHTML = modeTag + '狀態：<b style="color:#ffd86b">連線中…</b>';
  } else if (MP.status === 'error') {
    st.innerHTML = modeTag + '<span class="mp-err">錯誤：' + esc(MP.lastErr || '連線失敗') + '</span>';
  } else {
    st.innerHTML = modeTag + '狀態：離線（輸入道號與密碼登入，任何電腦都能接續同一個角色）';
  }
  renderChat();
}

function sendRaw(obj) {
  if (!MP.ws || MP.ws.readyState !== 1) return false;
  try { MP.ws.send(JSON.stringify(obj)); return true; } catch (e) { return false; }
}

function apiFetch(path, opts) {
  const base = normBaseUrl(MP.url);
  if (!base) return Promise.reject(new Error('missing_url'));
  return fetch(base + path, opts);
}

function openPanel() {
  const el = ensurePanel();
  if (!el) return false;
  panelOpen = true;
  renderPanel();
  el.classList.add('on');
  return true;
}

function closePanel() {
  if (panelEl) panelEl.classList.remove('on');
  panelOpen = false;
}

function togglePanel() {
  if (panelOpen) closePanel();
  else openPanel();
  return panelOpen;
}

loadCfg();
if (typeof XX.on === 'function') {
  XX.on('state', syncBtn);
  XX.on('saveModeChanged', () => { if (panelOpen) renderPanel(); });
}
if (typeof XX.onReady === 'function') XX.onReady(syncBtn, 'mpHudBtn');
setTimeout(syncBtn, 450);

if (typeof addEventListener === 'function') {
  addEventListener('keydown', e => {
    if (e.repeat) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.code === 'KeyM' && (XX.state === 'play' || panelOpen)) {
      e.preventDefault();
      togglePanel();
    } else if (e.code === 'Escape' && panelOpen) {
      closePanel();
    }
  });
}

XX.mp = {
  state: () => ({ status: MP.status, url: MP.url, id: MP.id, name: MP.name, room: MP.room, peerCount: MP.peers.size, lastErr: MP.lastErr, gm: MP.gm, defaultPw: MP.defaultPw }),
  peers: () => [...MP.peers.values()].map(p => ({ id: p.id, name: p.name, x: p.x, y: p.y, z: p.z, state: p.state, realm: p.realm, lv: p.lv, hp: p.hp, hpMax: p.hpMax, sect: p.sect || '', el: p.el || '', weapon: p.weapon || '', robe: p.robe || '', partyId: p.partyId || '', busy: !!p.busy, here: samePlace(p) })),
  live: () => MP.peers, samePlace, online, ownsSave, id: () => MP.id, busy: busyNow, space,
  enter, entered: () => MP.session, session, resume, goOnline, changePassword,
  connect, disconnect, sendChat, sendRaw, apiFetch,
  token: () => MP.token,
  uploadSave, normName,
  open: openPanel, close: closePanel, toggle: togglePanel, isOpen: () => panelOpen
};
