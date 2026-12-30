// 連線時看到的別人＝對方自己設定的模樣（外觀卡）。
// 外觀卡是一段 JSON：{ l 造型, w 兵器, wt 品階, we 屬性, t 法衣染色, q 收斂氣息 }，跟著帳號存在伺服器；別人一出現就由伺服器附上，缺的走近時再問（lookOf）。
// 舊版遊戲的人沒有卡：伺服器從雲端存檔現做 { l, wn 兵器名稱, dna 更舊的捏臉 }。
// 收到的人用主角同一套精細模型畫（HERO.guests）；遠處、名額之外、或還沒做好時，仍由原本的輕量人偶頂著。
(() => {
  const LIMIT = 3000, Q = { low: [3, 26], med: [4, 30], high: [6, 36], ultra: [8, 48] };      // 畫質：[同時幾位, 多近開始換]
  const G = new Map();                                   // id -> { g, sig, card, building, bad, v, yaw, x, z, clip, one }
  const asked = new Map(); let sent = '', pickT = 0, askT = 0, want = [];
  const tryq = f => { try { return f(); } catch (e) { return null; } }, now = () => performance.now();
  const qual = () => Q[typeof qName === 'string' && Q[qName] ? qName : 'med'], lod = () => tryq(() => XX.fine.cfg.q[qName].lod) || 'low';
  XX.on('mpWelcome', () => { sent = ''; asked.clear(); });      // 重新連上：再送一次（一樣的內容伺服器不會重播）
  const none = () => { const n = tryq(() => XX.heroTune.weapon.none); return n ? typeof n === 'string' ? { id: n } : n : null; };
  function mine() {
    const h = tryq(() => XX.hero.get()), look = h && h.look || null, gear = tryq(() => XX.heroGear.now()) || {}; let w = tryq(() => HERO.weaponOverride) || gear.weapon || none() || {}; if (typeof w === 'string') w = { id: w };
    const o = { l: look, w: w.id || '', wt: w.tier | 0, we: (w.elements || []).slice(0, 2) }; if (gear.tint) o.t = gear.tint; if (XX.hush && XX.hush.on) o.q = 1;
    let s = JSON.stringify(o);
    if (s.length > LIMIT && look && look.face) { o.l = Object.assign({}, look, { face: Object.assign({}, look.face) }); delete o.l.face.pts; s = JSON.stringify(o); }   // 太長：捏臉的細點先不傳
    return s.length > LIMIT ? '' : s;
  }
  /** 送出自己的外觀；用時鐘跑，所以分頁在背景、開著選單、還沒進場時也會送 */
  function send() {
    const M = XX.mp; if (!M || !M.online || !M.online() || !M.ownsSave() || !XX.save.used) return;
    const v = mine(); if (v && v !== sent && M.sendRaw({ t: 'look', v })) sent = v;
  }
  setInterval(() => tryq(send), 1500);
  // 別人送來的東西：只收認得的造型欄位、兵器代號、屬性與色槽
  const EL = ['metal', 'wood', 'water', 'fire', 'earth', 'ice', 'wind', 'lightning', 'holy_zen', 'poison_yin'];
  function parse(v) {
    if (typeof v !== 'string' || v.length > LIMIT) return null;
    const d = tryq(() => JSON.parse(v)); if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
    let look = tryq(() => XX.hero.fixLook(d.l)) || null; if (!look && d.dna) look = tryq(() => XX.hero.dnaToLook(d.dna)) || null;
    let id = typeof d.w === 'string' && /^[A-Za-z0-9_]{1,24}$/.test(d.w) ? d.w : ''; if (!id && typeof d.wn === 'string' && d.wn) id = tryq(() => XX.heroGear.lookup(d.wn.slice(0, 20))) || '';
    const n = none(), weapon = id ? { id, tier: Math.max(0, Math.min(4, d.wt | 0)), elements: (Array.isArray(d.we) ? d.we : []).filter((e, i, a) => EL.includes(e) && a.indexOf(e) === i).slice(0, 2) } : n && Object.assign({ tier: 0, elements: [] }, n);
    const c = d.t && tryq(() => XX.hero.fixLook({ colors: d.t }));
    return { look, weapon, tint: c && c.colors || null, quiet: !!d.q };
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function drop(id) { const s = G.get(id); if (!s) return; G.delete(id); if (s.g) tryq(() => HERO.guests.drop(s.g)); }
  function wear(s, d) { const a = s.g.av; a.setOverlay(d.tint); a.quiet = d.quiet; }
  function make(id, s, pr) {
    const d = parse(pr.av); if (!d) { s.failed = pr.av; s.bad = Infinity; return false; }
    s.building = true; s.lod = lod(); const sig = pr.av;
    HERO.guests.make({ look: d.look, weapon: d.weapon, level: s.lod, stopIf: () => G.get(id) !== s }).then(g => {
      s.building = false; if (!g) { s.bad = now() + 2000; return; }
      if (G.get(id) !== s) { HERO.guests.drop(g); return; }
      s.g = g; s.sig = sig; s.card = d; s.fresh = true; tryq(() => wear(s, d));
    }, e => { s.building = false; s.bad = now() + 6e4; XX.logErr('peerLook.make', e); });
    return true;
  }
  // 臉或衣服換了要整個重做：第一次馬上做，兩分鐘內再換就隔 8、16…秒（最長一分鐘），中間先看舊的，免得一個人占住唯一的製作名額
  const redo = new Map();
  function mayRedo(id) { const t = now(), q = redo.get(id); if (!q || t - q.t > 12e4) { redo.set(id, { t, n: 0 }); return true; } if (t - q.t < Math.min(60, 8 << Math.min(q.n, 3)) * 1000) return false; q.t = t; q.n++; return true; }
  /** 只換了兵器、衣色、收斂：在原來的身上換，不必整個人重做。回傳 false＝要重做 */
  function change(id, s, av) {
    const d = parse(av); if (!d || !same(d.look, s.card.look) || !d.weapon !== !s.card.weapon) return false;
    const w = !same(d.weapon, s.card.weapon); s.sig = av; s.card = d; wear(s, d);
    if (w) HERO.guests.equip(s.g, d.weapon, s.lod).catch(e => XX.logErr('peerLook.equip', e));
    return true;
  }
  function animate(s, pr, dt) {
    const g = s.g, a = g.av, ob = a.object, f = pr.fig, T = XX.heroActs;
    const jump = s.fresh || Math.hypot(pr.x - g.x, pr.z - g.z) > 2.5;
    const v = !jump && dt > 0 ? Math.hypot(pr.x - g.x, pr.z - g.z) / dt : 0; s.v = jump ? 0 : s.v + (Math.min(v, 12) - s.v) * (1 - Math.exp(-dt * 10));
    g.x = pr.x; g.y = pr.y; g.z = pr.z; if (jump) s.yaw = pr.yaw; else { let q = pr.yaw - s.yaw; q -= Math.round(q / 6.2831853) * 6.2831853; s.yaw += q * (1 - Math.exp(-dt * 16)); }
    ob.position.set(g.x, g.y, g.z); ob.rotation.set(0, s.yaw, 0); ob.updateMatrixWorld(true);
    if (s.fresh) { a.reset(); s.clip = ''; s.fresh = false; }
    const act = f.state === 'windup' ? (f.cur && f.cur.anim) || 'act' : f.fl > .45 ? 'hurt' : '';
    if (act && act !== s.one) { const n = act === 'hurt' ? 'hurt' : 'cast'; if (T[n]) { a.play(T[n].clip, { fade: .12, speed: n === 'cast' ? 1.8 : 1.1 }); s.until = XX.time + .7; s.clip = ''; } }
    s.one = act;
    const flying = pr.state === 'fly' || /^bt/.test(pr.state), k = pr.state === 'dead' ? 'dead' : pr.state === 'soak' ? 'meditate' : flying ? 'fly' : s.v > 2.6 ? 'run' : s.v > .25 ? 'walk' : 'idle';
    if ((k !== 'idle' || k === 'dead') && XX.time < (s.until || 0)) s.until = 0;
    if (XX.time >= (s.until || 0) && s.clip !== k) {
      const c = T[k]; s.clip = k;
      if (k === 'fly') a.ride(true); else { if (a.riding) a.ride(false); if (c) a.play(c.clip, { fade: k === 'dead' ? .2 : .25 }); }
    }
    if (k === 'dead' && s.clip === 'dead' && a.fairy.anim.time >= T.dead.freeze) a.fairy.anim.speed = 1e-4;      // 停在倒地那一格
    else if (T[k] && T[k].pace && XX.time >= (s.until || 0)) a.fairy.anim.speed = XX.clamp(s.v / T[k].pace, .7, 1.45); else a.fairy.anim.speed = 1;
    const cam = S.cam.pos;
    a.distance(Math.hypot(cam[0] - g.x, cam[1] - g.y - 1, cam[2] - g.z) / (XX.lensK || 1));
    const wind = [0, 0, 0], vel = [Math.sin(s.yaw) * s.v, 0, Math.cos(s.yaw) * s.v]; if (s.v < .12) vel[0] = vel[2] = 0;
    a.update(Math.min(dt, 1 / 15), { velocity: vel, wind });
  }
  XX.reg('lateTick', function peerLooks(dt, raw) {
    const M = XX.mp; if (!M || !M.live) return; dt = Math.min(.1, raw || dt || 0);
    const t = now(), peers = M.live(), [MAX, NEAR] = qual();
    const ready = typeof HERO !== 'undefined' && HERO.ready && HERO.guests && !HERO.studio;
    if (t > pickT) {
      pickT = t + 500; const B = S.player;
      want = !ready ? [] : [...peers.values()].filter(p => p.av && p.fig && M.samePlace(p)).map(p => [Math.hypot(p.x - B.x, p.z - B.z), p])
        .filter(([d, p]) => d < NEAR + (G.has(p.id) && G.get(p.id).g ? 8 : 0)).sort((a, b) => a[0] - b[0]).slice(0, MAX).map(x => x[1].id);
      for (const id of [...G.keys()]) { const p = peers.get(id), s = G.get(id); if (!p || !want.includes(id) || s.g && s.sig !== p.av && !change(id, s, p.av) && mayRedo(id)) drop(id); }
    }
    if (t > askT && M.online && M.online()) {               // 有人沒帶外觀：向伺服器要（一個人隔 4、8、16…秒再問，最長一分鐘）
      askT = t + 1000; const ids = []; for (const p of peers.values()) { if (p.av) continue; const q = asked.get(p.id) || { t: 0, n: 0 }; if (t < q.t || ids.length > 11) continue; q.n++; q.t = t + Math.min(60, 2 << Math.min(q.n, 5)) * 1000; asked.set(p.id, q); ids.push(p.id); }
      if (ids.length) M.sendRaw({ t: 'lookOf', ids });
    }
    let busy = false; for (const s of G.values()) busy = busy || s.building;
    for (const id of want) {
      const p = peers.get(id); if (!p || !p.fig) continue;
      let s = G.get(id); if (!s) G.set(id, s = { g: null, building: false, bad: 0, v: 0, yaw: 0, clip: '', one: '' });
      if (s.failed && s.failed !== p.av) { s.failed = ''; s.bad = 0; }
      if (!s.g && !s.building && !busy && t > s.bad && ready) busy = make(id, s, p);
      if (!s.g) continue;
      const show = !p.fig.hide || s.on && peers.has(id) && M.samePlace(p) && XX.state === 'play';
      s.g.on = s.on = !!show; if (show) { p.fig.hide = true; tryq(() => animate(s, p, dt)); }
    }
    for (const [id, s] of G) if (s.g && !peers.has(id)) drop(id);
  }, 'peerLooks');
  XX.peerLook = { mine, parse, send, slots: G };
})();
