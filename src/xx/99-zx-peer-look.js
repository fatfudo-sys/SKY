// 連線時看到的別人＝對方自己設定的模樣：傳造型與兵器，收到的人用主角同一套精細模型畫（HERO.guests）。
// 遠處、低名額之外、或還沒做好時，仍由原本的輕量人偶頂著。
(() => {
  const MAX = 3, NEAR = 28, FAR = 36, LIMIT = 3000;
  const G = new Map();                                   // id -> { g, sig, building, bad, v, yaw, x, z, clip, one }
  let sent = '', sendT = 0, pickT = 0, want = [];
  const tryq = f => { try { return f(); } catch (e) { return null; } };
  XX.on('mpWelcome', () => { sent = ''; sendT = 0; });      // 重新連上：伺服器手上的那份沒了，再送一次
  function mine() {
    const look = tryq(() => (XX.hero.get() || {}).look) || null;
    const w = tryq(() => { const o = HERO.weaponOverride || XX.heroGear.now().weapon; return typeof o === 'string' ? o : o && o.id; }) || tryq(() => { const n = XX.heroTune.weapon.none; return typeof n === 'string' ? n : n.id; }) || '';
    let s = JSON.stringify({ l: look, w });
    if (s.length > LIMIT && look && look.face) { const l = Object.assign({}, look, { face: Object.assign({}, look.face) }); delete l.face.pts; s = JSON.stringify({ l, w }); }   // 太長：捏臉的細點先不傳
    return s.length > LIMIT ? '' : s;
  }
  function parse(v) {                                    // 別人送來的東西：只收認得的造型欄位與兵器代號
    if (typeof v !== 'string' || v.length > LIMIT) return null;
    const d = tryq(() => JSON.parse(v)); if (!d || typeof d !== 'object') return null;
    return { look: tryq(() => XX.hero.fixLook(d.l)) || null, weapon: typeof d.w === 'string' && /^[A-Za-z0-9_]{1,24}$/.test(d.w) ? { id: d.w } : null };
  }
  function drop(id) { const s = G.get(id); if (!s) return; G.delete(id); if (s.g) tryq(() => HERO.guests.drop(s.g)); }
  function make(id, s, pr) {
    const d = parse(pr.av); if (!d) { s.failed = pr.av; s.bad = Infinity; return false; }
    s.building = true; const sig = pr.av;
    HERO.guests.make({ look: d.look, weapon: d.weapon, level: 'low', stopIf: () => G.get(id) !== s }).then(g => {
      s.building = false; if (!g) { s.bad = performance.now() + 2000; return; }
      if (G.get(id) !== s) { HERO.guests.drop(g); return; }
      s.g = g; s.sig = sig; s.fresh = true;
    }, e => { s.building = false; s.bad = performance.now() + 6e4; XX.logErr('peerLook.make', e); });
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
    const t = performance.now(), peers = M.live();
    if (t > sendT && M.online && M.online()) { sendT = t + 2000; const v = mine(); if (v && v !== sent && M.sendRaw({ t: 'look', v })) sent = v; }
    const ready = typeof HERO !== 'undefined' && HERO.ready && HERO.guests && !HERO.studio;
    if (t > pickT) {
      pickT = t + 500; const B = S.player;
      want = !ready ? [] : [...peers.values()].filter(p => p.av && p.fig && M.samePlace(p)).map(p => [Math.hypot(p.x - B.x, p.z - B.z), p])
        .filter(([d, p]) => d < (G.has(p.id) && G.get(p.id).g ? FAR : NEAR)).sort((a, b) => a[0] - b[0]).slice(0, MAX).map(x => x[1].id);
      for (const id of [...G.keys()]) { const p = peers.get(id), s = G.get(id); if (!p || !want.includes(id) || s.g && s.sig !== p.av) drop(id); }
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
})();
