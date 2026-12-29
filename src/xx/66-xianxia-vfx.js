// 66-xianxia-vfx.js — AAA Xianxia VFX Director (XX.xvfx)
// Unifies sumi-e ink-wash + HDR primitives (XX.fx), 8-family GPU motes (XX.gpuFx),
// and screen-space shockwaves/flash/skyMood (XX.atmo) across combat, cultivation,
// tribulation, world landmarks, alchemy/forging, gathering, farming, and boss auras.
// Automatically excluded from #dev (NN >= 10).
(() => {
  'use strict';
  const XX = window.XX;
  if (!XX || !XX.game) return;

  const F = () => XX.fx || {};
  const GF = () => XX.gpuFx || null;
  const A = () => XX.atmo || null;
  const Q = () => { const a = A(); return a && a.quality ? a.quality() : 2; };
  const P = () => (typeof S !== 'undefined' && S.player) || XX.body || null;
  const gy = (x, z, refY) => { try { return XX.groundY(x, z, refY); } catch (e) { return refY || 0; } };
  const posOf = p => {
    if (!p) { const pl = P(); return pl ? { x: pl.x, y: pl.y != null ? pl.y : gy(pl.x, pl.z), z: pl.z } : { x: 0, y: 0, z: 0 }; }
    const x = +p.x || 0, z = +p.z || 0;
    return { x, y: p.y != null ? +p.y : gy(x, z), z };
  };
  const gpuEmit = (pos, y, kind, col, durScale) => {
    const g = GF(); if (g && g.emit && pos) { try { g.emit(pos, y || 0, kind, col, durScale); } catch (e) { /* fx */ } }
  };
  const sw = (pos, r, str, dur) => { const a = A(); if (a && a.shockwave) { try { a.shockwave(pos, r, str, dur); } catch (e) { /* fx */ } } };
  const fl = (rgb, str, dur) => { const a = A(); if (a && a.flash) { try { a.flash(rgb, str, dur); } catch (e) { /* fx */ } } };
  const mood = (rgb, str, dur) => { const a = A(); if (a && a.skyMood) { try { a.skyMood(rgb, str, dur); } catch (e) { /* fx */ } } };
  const shake = amt => { try { if (typeof HIT !== 'undefined') HIT.shake = Math.max(HIT.shake || 0, amt); } catch (e) { /* engine */ } };

  const EL_RGB = {
    physical: [1, .92, .75], metal: [1, .86, .45], wood: [.36, 1, .56], water: [.28, .74, 1],
    fire: [1, .42, .12], earth: [.95, .68, .34], ice: [.68, .94, 1], lightning: [.76, .52, 1],
    holy_zen: [1, .88, .44], poison_yin: [.58, .95, .42], lilac: [.9, .7, 1], danger: [1, .32, .24]
  };
  const EL_SIDES = { physical: 4, metal: 4, wood: 5, water: 6, fire: 5, earth: 8, lightning: 3, ice: 6, poison_yin: 7, holy_zen: 8 };

  // ---- Orbiting flying sword halo ----
  function swordHalo(follow, dur, count, el) {
    const fx = F(); if (!fx.blade || !follow) return 0;
    const q = Q(), n = Math.max(2, Math.min(8, Math.round((count || 6) * (q === 0 ? .5 : q === 1 ? .75 : 1))));
    const d = dur || 1.6, elem = el || 'metal';
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const rad = 1.65 + (i % 2) * .35;
      fx.blade({
        follow, ox: Math.cos(a0) * rad, oy: 1.35, oz: Math.sin(a0) * rad,
        dx: -Math.sin(a0), dy: .12, dz: Math.cos(a0),
        r: 1.45, element: elem, dur: d, a: 1.25, hdr: 2.0,
        upd(pr, age) {
          const ang = a0 + age * 3.8;
          const rr = rad * (age > d * .7 ? 1 + (age - d * .7) * 1.4 : 1);
          pr.ox = Math.cos(ang) * rr;
          pr.oz = Math.sin(ang) * rr;
          pr.oy = 1.15 + Math.sin(age * 4.5 + i) * .28;
          pr.dx = -Math.sin(ang);
          pr.dz = Math.cos(ang);
          pr.dy = Math.cos(age * 4.5 + i) * .18;
        }
      });
    }
    return n;
  }

  // ---- 10-element tailored burst ----
  function elementBurst(x, y, z, el, scale, rarityIdx) {
    const fx = F(); if (!fx.ring) return;
    const e = el || 'physical', sc = scale || 1, rIdx = rarityIdx || 0;
    const hdr = 1.2 + rIdx * .28, p = { x, y, z };
    const y0 = y != null ? y : gy(x, z);

    if (e === 'lightning') {
      fx.beam({ x0: x + (Math.random() - .5) * 2.5, y0: y0 + 22, z0: z + (Math.random() - .5) * 2.5, x1: x, y1: y0 + .1, z1: z, w: 1.8 * sc, element: 'lightning', style: 1, dur: .34, a: 1.5, hdr: hdr * 1.5 });
      fx.ring({ x, y: y0 + .08, z, r: 4.5 * sc, element: 'lightning', dur: .55, a: 1.3, hdr });
      gpuEmit(p, .8, 0, 'lightning');
      fl([.78, .68, 1], Math.min(.32, .14 * sc), .18);
      sw(p, .26, .65, .36);
      shake(.22 * sc);
    } else if (e === 'fire') {
      fx.pillar({ x, y: y0, z, r: 1.1 * sc, taper: .35, h: 5.5 * sc, style: 3, element: 'fire', dur: .8, a: 1.3, hdr: hdr * 1.25, ink: .4 });
      fx.ring({ x, y: y0 + .08, z, r: 4.2 * sc, element: 'fire', dur: .6, a: 1.2, hdr });
      gpuEmit(p, .3, 4, 'fire', 1.1);
      sw(p, .22, .45, .38);
    } else if (e === 'ice' || e === 'water') {
      fx.circle({ x, y: y0 + .08, z, r: 3.8 * sc, element: e, sides: 6, petals: 6, dur: 1.0, a: 1.15, hdr, ink: .45 });
      fx.ring({ x, y: y0 + .12, z, r: 4.8 * sc, element: e, dur: .65, a: 1.1, hdr });
      gpuEmit(p, .5, 2, e);
      sw(p, .2, .4, .34);
    } else if (e === 'holy_zen') {
      fx.lotus({ x, y: y0 + .1, z, r: 1.9 * sc, element: 'holy_zen', dur: 1.8, a: 1.1, hdr: hdr * 1.3 });
      fx.pillar({ x, y: y0, z, r: .9 * sc, taper: .7, h: 12 * sc, style: 0, element: 'holy_zen', dur: 1.3, a: 1.1, hdr: hdr * 1.2 });
      gpuEmit(p, .4, 3, 'holy_zen');
      sw(p, .24, .5, .45);
    } else if (e === 'metal') {
      fx.arc({ x, y: y0 + 1.1, z, yaw: Math.random() * 6.283, r: 3.4 * sc, angle: 220, tilt: -.35, thick: .6, element: 'metal', dur: .42, a: 1.3, hdr: hdr * 1.25, ink: .8 });
      gpuEmit(p, 1.0, 5, 'metal');
      if (rIdx >= 2) swordHalo(p, 1.0, 4, 'metal');
      sw(p, .18, .48, .3);
    } else if (e === 'poison_yin') {
      fx.pillar({ x, y: y0, z, r: 1.35 * sc, taper: 1.4, h: 3.4 * sc, style: 3, element: 'poison_yin', twist: 2.8, dur: 1.1, a: 1.0, hdr, ink: .78 });
      fx.ring({ x, y: y0 + .08, z, r: 3.6 * sc, element: 'poison_yin', dur: .75, a: 1.0, hdr });
      gpuEmit(p, .5, 6, 'poison_yin');
    } else if (e === 'wood') {
      fx.circle({ x, y: y0 + .08, z, r: 3.2 * sc, element: 'wood', sides: 5, petals: 8, dur: 1.2, a: 1.0, hdr, ink: .4 });
      gpuEmit(p, .3, 3, 'wood');
    } else if (e === 'earth') {
      fx.ring({ x, y: y0 + .08, z, r: 5.0 * sc, element: 'earth', dur: .65, a: 1.25, hdr });
      fx.pillar({ x, y: y0, z, r: 1.1 * sc, taper: 2.0, h: 2.6 * sc, style: 2, element: 'earth', dur: .5, a: 1.15, hdr, ink: .55 });
      sw(p, .25, .62, .4);
      shake(.2 * sc);
    } else {
      fx.arc({ x, y: y0 + 1.1, z, yaw: Math.random() * 6.283, r: 2.8 * sc, angle: 165, tilt: -.3, thick: .5, element: e, dur: .36, a: 1.15, hdr, ink: .65 });
      gpuEmit(p, 1.0, 0, e);
    }
  }

  // ---- WuXing counter burst ----
  function wuxingCounter(x, y, z, atkEl, defEl) {
    const fx = F(); if (!fx.ring) return;
    const p = { x, y: y != null ? y : gy(x, z), z };
    fx.ring({ x, y: p.y + .12, z, r: 4.4, element: atkEl || 'holy_zen', dur: .5, a: 1.35, hdr: 1.8 });
    fx.ring({ x, y: p.y + .18, z, r: 3.0, element: defEl || 'lilac', dur: .42, a: 1.0, delay: .06, hdr: 1.4 });
    fx.glow({ x, y: p.y + 1.1, z, r: 1.8, element: atkEl || 'holy_zen', style: 1, dur: .32, a: 1.4, hdr: 2.0 });
    gpuEmit(p, 1.0, 5, atkEl || 'gold');
    sw({ x, y: p.y + 1.0, z }, .2, .52, .34);
  }

  // ---- Meditation Qi Gathering Vortex ----
  function meditationPulse(pos, auraMult) {
    if (XX.hush && XX.hush.on) return;
    const p = posOf(pos), fx = F(); if (!fx.circle) return;
    const mult = Math.max(.5, Math.min(5, +auraMult || 1));
    const el = mult >= 3.5 ? 'holy_zen' : mult >= 2.0 ? 'lilac' : mult >= 1.2 ? 'wood' : 'water';
    fx.circle({ x: p.x, y: p.y + .06, z: p.z, r: 2.6 + mult * .4, element: el, sides: 8, petals: 8, dur: 1.8, a: .65 + mult * .08, rot: .65 + mult * .15, hdr: 1.0 + mult * .18, ink: .4 });
    gpuEmit(p, .25, 1, el, mult >= 3 ? 1.25 : 1.0);
    if (mult >= 3) gpuEmit(p, .8, 7, 'gold', 1.2);
  }

  // ---- Multi-stage Heavenly Tribulation (渡劫) ----
  function tribulation(pos, big) {
    const p = posOf(pos), fx = F(); if (!fx.beam) return;
    const bolts = big ? 7 : 3;
    mood([.34, .32, .58], big ? .58 : .42, big ? 6.2 : 3.8);
    // Overhead thundercloud vortex disc
    fx.circle({ x: p.x, y: p.y + 14, z: p.z, r: big ? 11 : 7, element: 'lightning', sides: 8, petals: 12, dur: big ? 5.6 : 3.2, a: .9, rot: 2.0, hdr: 1.6 });
    fx.circle({ x: p.x, y: p.y + .08, z: p.z, r: big ? 5.5 : 3.6, element: 'holy_zen', sides: 8, petals: 8, dur: big ? 6.2 : 3.8, a: 1.0, rot: .45, hdr: 1.4, ink: .55 });

    for (let i = 0; i < bolts; i++) {
      const delay = .35 + i * (big ? .58 : .65);
      const isLast = i === bolts - 1;
      const sx = p.x + (Math.random() - .5) * 4, sz = p.z + (Math.random() - .5) * 4;
      fx.beam({ x0: sx, y0: p.y + 24, z0: sz, x1: p.x, y1: p.y + .2, z1: p.z, w: isLast ? 2.6 : 1.7, element: 'lightning', style: 1, dur: .42, delay, a: 1.6, hdr: 2.2 });
      fx.ring({ x: p.x, y: p.y + .1, z: p.z, r: isLast ? 10 : 6.2, element: 'lightning', dur: .75, delay, a: 1.25, hdr: 1.7 });
      setTimeout(() => {
        if (XX.state !== 'play') return;
        gpuEmit(p, .8, 0, 'lightning');
        fl([.82, .78, 1], isLast ? .45 : .24, isLast ? .36 : .18);
        sw({ x: p.x, y: p.y + 1.0, z: p.z }, isLast ? .42 : .24, isLast ? 1.1 : .62, isLast ? .58 : .35);
        shake(isLast ? .55 : .28);
      }, Math.round(delay * 1000));
    }
    // Final golden sky-clearing ascension
    const endDelay = .6 + bolts * (big ? .58 : .65);
    fx.pillar({ x: p.x, y: p.y, z: p.z, r: big ? 2.1 : 1.3, taper: .55, h: big ? 20 : 12, style: 0, element: 'holy_zen', dur: 2.2, delay: endDelay, a: 1.4, hdr: 2.2 });
    fx.lotus({ x: p.x, y: p.y + .12, z: p.z, r: big ? 2.6 : 1.8, element: 'holy_zen', dur: 2.8, delay: endDelay, a: 1.2, hdr: 1.9 });
    setTimeout(() => {
      if (XX.state !== 'play') return;
      gpuEmit(p, .6, 3, 'gold', 1.2);
      fl([1, .92, .65], big ? .5 : .28, .55);
      sw({ x: p.x, y: p.y + 1.2, z: p.z }, .38, .9, .62);
    }, Math.round(endDelay * 1000));
  }

  // ---- Alchemy & Forging VFX ----
  function alchemyFx(pos, tier, success, isHighPill) {
    const p = posOf(pos), fx = F(); if (!fx.pillar) return;
    const t = tier || 1, el = t >= 4 ? 'holy_zen' : t >= 2 ? 'lilac' : 'wood';
    fx.pillar({ x: p.x, y: p.y, z: p.z, r: .9, taper: .4, h: 4.5 + t * 1.2, style: 3, element: success ? el : 'fire', dur: 1.4, a: 1.25, hdr: success ? 1.7 : 1.2 });
    fx.ring({ x: p.x, y: p.y + .12, z: p.z, r: 3.8 + t * .6, element: success ? el : 'danger', dur: .75, a: 1.2, hdr: 1.5 });
    gpuEmit(p, .4, 4, success ? el : 'fire', 1.15);
    if (success) {
      gpuEmit(p, .8, 3, 'gold', 1.1);
      sw({ x: p.x, y: p.y + 1, z: p.z }, .24, .55, .42);
      if (isHighPill || t >= 3) {
        fx.pillar({ x: p.x, y: p.y, z: p.z, r: .6, taper: .45, h: 14, style: 0, element: 'holy_zen', dur: 1.8, a: 1.35, hdr: 2.1 });
        fl([1, .9, .62], .28, .35);
      }
    } else shake(.18);
  }
  function forgeFx(pos, tier, success) {
    const p = posOf(pos), fx = F(); if (!fx.ring) return;
    const t = tier || 1;
    gpuEmit(p, .8, 0, 'fire', 1.0);
    gpuEmit(p, .7, 4, 'metal', 1.1);
    fx.ring({ x: p.x, y: p.y + .12, z: p.z, r: 3.6 + t * .5, element: success ? 'metal' : 'danger', dur: .6, a: 1.25, hdr: 1.6 });
    fx.glow({ x: p.x, y: p.y + 1.1, z: p.z, r: 1.8, element: success ? 'metal' : 'fire', style: 1, dur: .35, a: 1.4, hdr: 1.9 });
    if (success) {
      sw({ x: p.x, y: p.y + 1, z: p.z }, .24, .6, .38);
      if (t >= 2) swordHalo(p, 1.4, 4 + Math.min(4, t), 'metal');
      shake(.16);
    } else shake(.22);
  }

  // ---- Gathering & Farming VFX ----
  function gatherFx(pos, kind) {
    const p = posOf(pos), fx = F();
    if (kind === 'mine') {
      gpuEmit(p, .6, 0, 'metal', .9);
      fx.ring && fx.ring({ x: p.x, y: p.y + .08, z: p.z, r: 2.0, element: 'earth', dur: .42, a: .9, hdr: 1.2 });
      shake(.09);
    } else if (kind === 'wood') {
      gpuEmit(p, 1.0, 3, 'wood', .9);
      fx.sparks && fx.sparks(p.x, p.y + 1.0, p.z, 'wood', 6, 3.2);
    } else if (kind === 'fish') {
      fx.ring && fx.ring({ x: p.x, y: p.y + .08, z: p.z, r: 2.6, element: 'water', dur: .7, a: 1.0, hdr: 1.3 });
      gpuEmit(p, .3, 2, 'water', .9);
    } else {
      gpuEmit(p, .5, 7, 'wood', 1.0);
      fx.glow && fx.glow({ x: p.x, y: p.y + .6, z: p.z, r: 1.0, element: 'wood', dur: .45, a: .9, hdr: 1.3 });
    }
  }
  function farmFx(pos, action, el) {
    const p = posOf(pos), fx = F(), elem = el || 'wood';
    if (action === 'water') {
      fx.ring && fx.ring({ x: p.x, y: p.y + .08, z: p.z, r: 2.5, element: 'water', dur: .65, a: 1.0, hdr: 1.25 });
      gpuEmit(p, .3, 1, 'water', .9);
    } else if (action === 'fertilize') {
      gpuEmit(p, .3, 4, 'gold', .95);
      fx.glow && fx.glow({ x: p.x, y: p.y + .5, z: p.z, r: 1.3, element: 'gold', dur: .5, a: .9, hdr: 1.3 });
    } else if (action === 'harvest') {
      fx.pillar && fx.pillar({ x: p.x, y: p.y, z: p.z, r: .7, taper: .8, h: 4.5, style: 1, element: elem, dur: 1.1, a: 1.1, hdr: 1.55 });
      gpuEmit(p, .5, 3, elem, 1.1);
      sw({ x: p.x, y: p.y + .8, z: p.z }, .18, .35, .32);
    } else {
      fx.ring && fx.ring({ x: p.x, y: p.y + .08, z: p.z, r: 2.0, element: elem, dur: .55, a: .95, hdr: 1.2 });
      gpuEmit(p, .2, 7, elem, .9);
    }
  }

  // ---- Teleport & Spirit Aura Scan ----
  function teleportFx(pos) {
    const p = posOf(pos), fx = F(); if (!fx.circle) return;
    fx.circle({ x: p.x, y: p.y + .08, z: p.z, r: 4.2, element: 'water', sides: 8, petals: 12, dur: 1.6, a: 1.35, rot: 1.2, hdr: 1.85, ink: .5 });
    fx.circle({ x: p.x, y: p.y + .14, z: p.z, r: 5.2, element: 'lilac', style: 7, dur: 1.5, a: 1.1, rot: -1.8, hdr: 1.6 });
    fx.pillar({ x: p.x, y: p.y, z: p.z, r: 1.6, taper: .65, h: 18, style: 0, element: 'water', dur: 1.35, a: 1.4, hdr: 2.1 });
    gpuEmit(p, .3, 1, 'water', 1.1);
    fl([.72, .9, 1], .36, .35);
    sw({ x: p.x, y: p.y + 1.0, z: p.z }, .38, .9, .55);
  }
  function auraPulse(pos, el, mult) {
    const p = posOf(pos), fx = F(); if (!fx.ring) return;
    const elem = el && el !== 'balanced' ? el : 'water';
    fx.ring({ x: p.x, y: p.y + .12, z: p.z, r: 22, element: elem, dur: 1.1, a: 1.15, hdr: 1.6 });
    fx.ring({ x: p.x, y: p.y + .22, z: p.z, r: 12, element: 'lilac', dur: .85, delay: .1, a: .9, hdr: 1.4 });
    gpuEmit(p, .5, 7, elem, 1.3);
    sw({ x: p.x, y: p.y + .8, z: p.z }, .48, .55, .6);
  }

  // ---- Combat Hooks ----
  XX.on('skillCast', (sk) => {
    if (!sk || XX.state !== 'play') return;
    const pl = P(); if (!pl) return;
    if (sk.faction === 'sect_sword' || (sk.tags && sk.tags.includes('sword_intent'))) {
      swordHalo(pl, 1.1, sk.rarityIdx >= 3 ? 6 : 3, sk.element === 'physical' ? 'metal' : sk.element);
    }
    if ((sk.rarityIdx || 0) >= 3) {
      sw({ x: pl.x, y: (pl.y || 0) + 1.1, z: pl.z }, .24, .52, .38);
    }
  });
  XX.on('enemyHit', (e, dealt, crit) => {
    if (!e || !(dealt > 0) || XX.state !== 'play') return;
    if (crit && Q() >= 1) {
      sw({ x: e.x, y: (e.y || 0) + (e.h || 1.6) * .5, z: e.z }, .12, .26, .22);
    }
  });

  // ---- Low-overhead Ambient World Ticker (0.65s interval, quality-gated) ----
  let ambTick = 0;
  function ambient() {
    if (XX.state !== 'play') return;
    const q = Q(); if (q <= 0) return;
    const pl = P(); if (!pl) return;
    ambTick++;
    const range = [0, 25, 35, 45][q];
    const fx = F();

    // 1) Local spirit aura / leyline motes
    if (XX.wuxing && XX.wuxing.getAuraAt && ambTick % 3 === 0) {
      try {
        const info = XX.wuxing.getAuraAt(pl.x, pl.z);
        if (info && info.mult >= 1.1) {
          const el = info.terrainEl && info.terrainEl !== 'balanced' ? info.terrainEl : 'water';
          gpuEmit(pl, .35, info.mult >= 3 ? 1 : 7, el, 1.15);
        }
      } catch (e) { /* aura */ }
    }

    // 2) Enemy rank / boss miasma auras
    const E = XX.enemies || [];
    for (let i = 0; i < E.length; i++) {
      const e = E[i]; if (!e || !e.alive) continue;
      const dx = e.x - pl.x, dz = e.z - pl.z;
      if (dx * dx + dz * dz > range * range) continue;
      if (e.boss || (e.rankIdx >= 6)) {
        if (ambTick % 2 === 0) gpuEmit(e, .4, 6, e.element || 'crimson', 1.0);
        if (ambTick % 4 === 0 && fx.ring) fx.ring({ x: e.x, y: gy(e.x, e.z) + .08, z: e.z, r: Math.max(2.6, (e.r || .8) * 3.0), element: e.element || 'danger', dur: 1.4, a: .7, hdr: 1.35 });
      } else if ((e.elite || e.rankIdx >= 4) && ambTick % 4 === 0 && fx.ring) {
        fx.ring({ x: e.x, y: gy(e.x, e.z) + .08, z: e.z, r: Math.max(1.8, (e.r || .6) * 2.2), element: e.element || 'lilac', dur: 1.2, a: .48, hdr: 1.15 });
      }
    }

    // 3) Mature spirit farm plots sparkle
    if (XX.farm && XX.farm.ripe && !(XX.interior && XX.interior.active) && ambTick % 4 === 1) {
      try {
        const plots = XX.farm.ripe();
        for (let i = 0; i < plots.length; i++) {
          const fp = plots[i];
          const dx = fp.x - pl.x, dz = fp.z - pl.z;
          if (dx * dx + dz * dz < range * range) { gpuEmit(fp, .4, 7, fp.element || 'gold', 1.1); break; }
        }
      } catch (e) { /* farm */ }
    }
  }
  if (typeof XX.every === 'function') XX.every(.65, ambient, 'xvfxAmbient');


  // ---- Weapon-family strike VFX: 劍 / 刀 / 拳 / 掌 / 槍 / 爪, scaled by 階位 (rIdx 0凡…5仙) and tinted by element ----
  const EL_KIND = { physical: 0, lightning: 0, earth: 1, ice: 2, water: 2, holy_zen: 3, wood: 3, fire: 4, metal: 5, poison_yin: 6 };
  // explicit overrides for skills whose names/branches carry no weapon cue (id → family; 'burst' = pure element burst)
  const FAM_BY_ID = {
    jn_m_03: 'palm', jn_m_05: 'palm', mo_m_02: 'palm', nd_m_02: 'palm',
    mu_m_01: 'sabre', dm_m_02: 'sabre', cf_m_01: 'brush', cf_m_04: 'brush',
    wg_m_02: 'whip', ap_m_01: 'whip', yx_m_04: 'tail',
    wf_m_02: 'burst', wf_m_04: 'burst', wf_m_05: 'burst', ta_m_01: 'burst', ta_m_03: 'burst', ta_m_04: 'burst', ta_m_05: 'burst',
    dm_m_03: 'burst', ap_m_04: 'burst', ap_m_05: 'burst'
  };
  function weaponFamily(sk) {
    if (!sk) return 'fist';
    if (sk.id && FAM_BY_ID[sk.id]) return FAM_BY_ID[sk.id];
    const n = sk.name || '', br = sk.branch || '', f = sk.faction || '';
    if (/拳|錘|撼山|鐵布衫|金剛/.test(n)) return 'fist';
    if (/掌|印|佛手|如來/.test(n)) return 'palm';
    if (/爪|抓|撕/.test(n)) return 'claw';
    if (/槍|戟|矛|棍|杖/.test(n)) return 'spear';
    if (/刀|斬|刃|血魔|屠/.test(n)) return 'sabre';
    if (/劍|剑/.test(n)) return 'sword';
    if (/少林外功|怒目金剛/.test(br)) return 'fist';
    if (/掌/.test(br)) return 'palm';
    if (/妖爪/.test(br)) return 'claw';
    if (/長兵/.test(br)) return 'spear';
    if (/血刀/.test(br)) return 'sabre';
    if (f === 'sect_sword' || /劍/.test(br)) return 'sword';
    if (/快刀/.test(br)) return 'sabre';
    return null;
  }
  // o: { x, y, z, yaw, r, el, rIdx, last, light }
  function weaponStrike(fam, o) {
    const fx = F(); if (!fam || !fx.arc || !o) return;
    const q = Q(), r = o.r || 3, light = !!o.light;
    // [equip phase 3] the equipped weapon's VFX tier (L0–L5), elements and affixes ride on every player strike
    const gs = o.gear === false ? null : gearState(), tier = gs ? Math.max(0, gs.tier - (q === 0 ? 1 : 0)) : 0;
    const ri = Math.max(0, Math.min(5, Math.max(o.rIdx | 0, TIER_RI[tier]))), el0 = o.el && o.el !== 'physical' ? o.el : (gs && gs.els[0]) || o.el || 'physical';
    const el = el0 === 'wind' ? 'wood' : el0;
    const big = !!o.last || ri >= 3, hdr = 1.1 + ri * .24;
    const fxv = Math.sin(o.yaw), fzv = Math.cos(o.yaw);
    const tx = o.x + fxv * r * .85, tz = o.z + fzv * r * .85, g = gy(tx, tz, o.y), y = (o.y != null ? o.y : gy(o.x, o.z)) + 1.05;
    const tip = { x: tx, y: g, z: tz }, kind = EL_KIND[el] != null ? EL_KIND[el] : 0, rich = q >= 1 && !light;
    switch (fam) {
      case 'sword':   // thin bright crescent + a 劍氣 line; higher 階 adds fanned echoes and orbiting blades
        fx.arc({ x: o.x, y, z: o.z, yaw: o.yaw, r: r * 1.1, angle: 150, tilt: -.3, thick: .15 + ri * .02, element: el, dur: .3, a: 1.4, hdr: hdr * 1.2, ink: .25 });
        fx.beam({ x0: o.x + fxv * .8, y0: y, z0: o.z + fzv * .8, x1: o.x + fxv * r * (1.5 + ri * .35), y1: y, z1: o.z + fzv * r * (1.5 + ri * .35), w: .3 + ri * .05, element: el, style: 1, dur: .22, a: 1.3, hdr: hdr * 1.3 });
        if (rich && ri >= 2) for (const t of [-.55, .55]) fx.arc({ x: o.x, y, z: o.z, yaw: o.yaw, r: r * 1.05, angle: 120, tilt: t, thick: .1, element: el, dur: .26, delay: .04, a: 1, hdr, ink: .2 });
        if (rich && ri >= 3 && big) swordHalo(tip, .9, 2 + ri, el === 'physical' ? 'metal' : el);
        gpuEmit(tip, 1, 5, el === 'physical' ? 'metal' : el, .8);
        break;
      case 'sabre':   // heavy wide crescent + ground crack; impact shake
        fx.arc({ x: o.x, y: y + .05, z: o.z, yaw: o.yaw, r: r * 1.05, angle: 175, tilt: -.5, thick: .95 + ri * .06, element: el, dur: .46, a: 1.3, hdr, ink: 1, bulge: .55 });
        if (rich) fx.ring({ x: tx, y: g + .06, z: tz, r: 1.5 + ri * .35, element: el === 'physical' ? 'earth' : el, dur: .45, a: 1.1, hdr });
        if (rich && ri >= 3 && big) fx.arc({ x: o.x, y: y + .1, z: o.z, yaw: o.yaw, r: r * 1.25, angle: 160, tilt: .5, dir: -1, thick: .7, element: el, dur: .5, delay: .07, a: 1.1, hdr: hdr * 1.1, ink: .9 });
        if (big) { sw(tip, .16 + ri * .02, .4 + ri * .05, .3); shake(.08 + ri * .04); }
        gpuEmit(tip, .4, 1, el, .9);
        break;
      case 'fist':    // compact shock: flash + shock ring + short pillar; 階 adds echo rings and a square 拳罡 seal
        fx.glow({ x: tx, y: g + 1, z: tz, r: .9 + ri * .15, element: el, style: 1, dur: .2, a: 1.5, hdr: hdr * 1.4 });
        fx.ring({ x: tx, y: g + .1, z: tz, r: 1.2 + ri * .4, element: el, dur: .4, a: 1.3, hdr });
        if (rich) fx.pillar({ x: tx, y: g, z: tz, r: .5 + ri * .08, taper: 1.8, h: 1.2 + ri * .3, style: 2, element: el, dur: .35, a: 1.1, hdr, ink: .5 });
        if (rich && ri >= 2) fx.ring({ x: tx, y: g + .14, z: tz, r: 2.2 + ri * .5, element: el, dur: .5, delay: .08, a: 1, hdr });
        if (rich && ri >= 4 && big) fx.circle({ x: tx, y: g + .06, z: tz, r: 3 + ri * .3, element: el, sides: 4, petals: 4, dur: .8, a: 1, hdr, ink: .6 });
        if (big) { sw({ x: tx, y: g + 1, z: tz }, .2 + ri * .02, .5 + ri * .05, .34); shake(.12 + ri * .05); }
        gpuEmit(tip, 1, kind, el, .8);
        break;
      case 'palm':    // soft broad 掌印 on the ground: wheel of petals + ring; high 階 raises a lotus / light pillar
        fx.circle({ x: tx, y: g + .06, z: tz, r: 1.4 + ri * .45, element: el, sides: 8, petals: 8, dur: .7, a: 1.1, hdr, ink: .4 });
        fx.arc({ x: o.x, y, z: o.z, yaw: o.yaw, r: r, angle: 120, tilt: 0, thick: .8, element: el, dur: .38, a: .9, hdr, ink: .5, bulge: .6 });
        if (rich) fx.ring({ x: tx, y: g + .1, z: tz, r: 2 + ri * .45, element: el, dur: .6, a: 1, hdr });
        if (rich && ri >= 3) fx.lotus({ x: tx, y: g + .1, z: tz, r: 1.2 + ri * .2, element: el, dur: 1.0, a: 1, hdr: hdr * 1.2 });
        if (rich && ri >= 4 && big) fx.pillar({ x: tx, y: g, z: tz, r: .8, taper: .7, h: 7, style: 0, element: el, dur: .9, a: 1, hdr: hdr * 1.2 });
        if (big) sw({ x: tx, y: g + 1, z: tz }, .2, .45, .4);
        gpuEmit(tip, .5, 3, el, .9);
        break;
      case 'spear': { // long needle thrust + spiral; 階 adds a twisting wake
        const L = r * (1.9 + ri * .3), x1 = o.x + fxv * L, z1 = o.z + fzv * L;
        fx.beam({ x0: o.x + fxv * .6, y0: y, z0: o.z + fzv * .6, x1, y1: y, z1, w: .22 + ri * .03, element: el, style: 0, sweep: .12, dur: .26, a: 1.4, hdr: hdr * 1.3 });
        if (rich) fx.beam({ x0: o.x + fxv * .6, y0: y, z0: o.z + fzv * .6, x1, y1: y, z1, w: .7 + ri * .08, element: el, style: 3, sweep: .2, dur: .38, a: .8, hdr, ink: .6 });
        fx.ring({ x: x1, y: g + 1, z: z1, r: .9 + ri * .2, element: el, dur: .3, a: 1, hdr });
        gpuEmit({ x: x1, y: g, z: z1 }, 1, 5, el, .7);
        break;
      }
      case 'brush':   // 判官筆 / 戒尺: a precise ink stroke line + seal circle at the point struck
        fx.beam({ x0: o.x + fxv * .6, y0: y, z0: o.z + fzv * .6, x1: tx + fxv * .8, y1: y - .1, z1: tz + fzv * .8, w: .4 + ri * .06, element: el, style: 1, dur: .3, a: 1.3, hdr, ink: 1 });
        fx.circle({ x: tx, y: g + .06, z: tz, r: 1.2 + ri * .3, element: el, sides: 4, petals: 4, dur: .6, a: 1, hdr, ink: .8 });
        if (rich && ri >= 3) fx.circle({ x: tx, y: g + .08, z: tz, r: 2 + ri * .35, element: el, sides: 8, petals: 8, style: 7, rot: 1.2, dur: .8, a: .9, hdr });
        gpuEmit(tip, 1, 3, el, .7);
        break;
      case 'whip':    // 靈鞭 / 毒藤: a wide S-shaped lash (two opposing arcs) and a snap ring at the tip
        fx.arc({ x: o.x, y, z: o.z, yaw: o.yaw, r: r * 1.15, angle: 200, tilt: -.45, thick: .22, element: el, dur: .4, a: 1.2, hdr, ink: .7, bulge: .7 });
        fx.arc({ x: o.x, y, z: o.z, yaw: o.yaw, r: r * 1.15, angle: 160, tilt: .45, dir: -1, thick: .16, element: el, dur: .4, delay: .05, a: 1, hdr, ink: .7, bulge: .7 });
        if (rich) fx.ring({ x: tx, y: g + .9, z: tz, r: .9 + ri * .25, element: el, dur: .3, a: 1.1, hdr });
        gpuEmit(tip, .8, kind, el, .8);
        break;
      case 'tail':    // 青龍尾: a huge low sweep + shockwave
        fx.arc({ x: o.x, y: y - .2, z: o.z, yaw: o.yaw, r: r * 1.2, angle: 260, tilt: -.15, thick: 1.1 + ri * .05, element: el, dur: .5, a: 1.2, hdr, ink: .9, bulge: .4 });
        fx.ring({ x: o.x, y: g + .1, z: o.z, r: r * 1.1, element: el, dur: .5, a: 1.1, hdr });
        sw({ x: o.x, y: g + 1, z: o.z }, .2, .5, .36); shake(.1 + ri * .04);
        gpuEmit(tip, .5, kind, el, .9);
        break;
      case 'burst':   // spell-like melee: element burst on the strike point, sized by 階
        elementBurst(tx, g, tz, el, .55 + ri * .14, ri);
        break;
      case 'claw':    // three parallel rakes
        for (let k = -1; k <= 1; k++) fx.arc({ x: o.x, y: y + k * .22, z: o.z, yaw: o.yaw + k * .06, r: r * 1.05, angle: 120, tilt: -.7 + k * .1, thick: .16, element: el, dur: .3, delay: Math.abs(k) * .03, a: 1.25, hdr, ink: .8 });
        if (rich && ri >= 2) fx.glow({ x: tx, y: g + 1, z: tz, r: 1.2 + ri * .15, element: el, style: 1, dur: .24, a: 1.2, hdr });
        gpuEmit(tip, 1, kind, el, .7);
        break;
    }
    // top 階 finishers also get the element's own burst on the target point
    if (rich && big && ri >= 4) elementBurst(tx, g, tz, el, .5 + ri * .08, ri);
    if (gs && tier >= 1) gearLayers(o, tier, gs, { x: tx, y: g, z: tz }, y, fxv, fzv, r, big, q);
  }

  // =====================================================================================================
  // [equip phase 3] gear VFX tiers (docs/EQUIP_EXPANSION.md §5): L1 coloured trail + sparks · L2 double trail + small burst ·
  // L3 afterimages + ground array on finishers · L4 energy trail + element burst + screen shockwave · L5 heavenly sign + name.
  // Dual elements braid two trails (primary colour on the trail, secondary on the sparks). Affixes add one small cue each.
  // =====================================================================================================
  const TIER_RI = [0, 0, 1, 2, 3, 4];
  const WIND = { c1: [.92, 1, .97], c2: [.45, .9, .75], c3: [.75, 1, .9] };
  const fxEl = e => e === 'wind' ? WIND : { element: e || 'physical' };
  const gpuEl = e => e === 'wind' ? 'wood' : (e || 'physical');
  const sparkEl = e => e === 'wind' ? 'wood' : (e || 'physical');
  const hex3 = h => { const n = parseInt(String(h || '#ffffff').slice(1), 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  let GEARC = null;
  function gearState() {
    if (GEARC) return GEARC;
    const none = { tier: 0, els: [], afx: [], name: '', id: '' };
    try {
      const TL = XX.townLife, g = TL && TL.gear && TL.gear(), b = g && g.blade, it = b && TL.items[b.id];
      if (!it) return (GEARC = none);
      if (it.gen) {
        const AF = XX.gearGen ? XX.gearGen.AFFIXES : [];
        GEARC = { tier: it.vfx | 0, els: (it.els || []).slice(), afx: (it.af || []).map(i => AF[i] && AF[i][0]).filter(Boolean), name: it.name, plain: it.plain, heir: !!it.heir, id: b.id, col: it.color, sp: it.spirit ? it.spirit.lv : 0 };
      } else {     // fixed gear: tier from the 品 in its description, element from the item
        const m = /(凡|靈|黃|玄|地|天)品/.exec(it.desc || ''), gi = m ? '凡靈黃玄地天'.indexOf(m[1]) : 0;
        GEARC = { tier: [0, 1, 1, 2, 3, 4][gi] || 0, els: it.element && it.element !== 'physical' ? [it.element] : [], afx: [], name: it.name, id: b.id };
      }
    } catch (e) { GEARC = none; }
    return GEARC;
  }
  if (typeof XX.on === 'function') { XX.on('equipChanged', () => { GEARC = null; }); XX.on('bagChanged', () => { GEARC = null; }); }
  let nameT = -99;
  const AFX = {   // affix name → small cue at the strike point (big = finisher)
    '嚐血的': (fx, t, big) => fx.glow({ x: t.x, y: t.y + 1, z: t.z, r: big ? 1.3 : .9, style: 2, dur: .45, a: .9, c1: [1, .5, .5], c2: [.75, .05, .08], c3: [.35, 0, .02] }),
    '驚雷的': (fx, t) => { if (Math.random() < .25) fx.beam({ x0: t.x + (Math.random() - .5) * 2, y0: t.y + 14, z0: t.z + (Math.random() - .5) * 2, x1: t.x, y1: t.y + .1, z1: t.z, w: 1.1, element: 'lightning', style: 1, dur: .26, a: 1.4, hdr: 2 }); },
    '萬劍的': (fx, t, big) => { if (big) swordHalo(t, .8, 5, 'metal'); },
    '焚天的': (fx, t, big) => { if (big) fx.circle({ x: t.x, y: t.y + .05, z: t.z, r: 2.4, element: 'fire', sides: 5, petals: 10, style: 7, rot: 2, dur: .9, a: 1 }); },
    '凝霜的': (fx, t) => fx.circle({ x: t.x, y: t.y + .05, z: t.z, r: 1.4, element: 'ice', sides: 6, petals: 6, dur: .6, a: .8 }),
    '破甲的': (fx, t) => { if (fx.sparks) fx.sparks(t.x, t.y + 1, t.z, 'metal', 10, 6); },
    '葬魂的': (fx, t, big) => { if (big) fx.pillar({ x: t.x, y: t.y, z: t.z, r: .5, taper: 1.6, h: 3, style: 3, element: 'poison_yin', twist: 2, dur: .9, a: .9, ink: .8 }); },
    '誅邪的': (fx, t, big) => { if (big) fx.ring({ x: t.x, y: t.y + .1, z: t.z, r: 3, element: 'holy_zen', dur: .5, a: 1.1, hdr: 1.6 }); },
    '疾風的': (fx, t) => fx.ring({ x: t.x, y: t.y + 1, z: t.z, r: 1.1, c1: WIND.c1, c2: WIND.c2, c3: WIND.c3, dur: .25, a: .8 }),
    '太古的': (fx, t, big) => { if (big) fx.ring({ x: t.x, y: t.y + .08, z: t.z, r: 4.2, element: 'earth', dur: .6, a: 1, hdr: 1.3 }); },
    '狂怒的': (fx, t) => fx.glow({ x: t.x, y: t.y + 1, z: t.z, r: .8, element: 'fire', style: 1, dur: .2, a: 1.2 }),
    '回春的': (fx, t, big) => { if (big) fx.circle({ follow: P(), r: 1.2, element: 'wood', sides: 5, petals: 8, dur: .8, a: .7 }); }
  };
  function gearLayers(o, tier, gs, tip, y, fxv, fzv, r, big, q) {
    const fx = F(); if (!fx.arc) return;
    const e1 = gs.els[0] || (o.el && o.el !== 'physical' ? o.el : 'physical'), e2 = gs.els[1] || null, hdr = 1.1 + tier * .22;
    const arc = (e, d, tilt, k) => fx.arc(Object.assign({ x: o.x, y, z: o.z, yaw: o.yaw, r: r * (1.04 + d * .4), angle: 150, tilt, dir: d > .05 ? -1 : 1, thick: .12 + tier * .02, sweep: .3, dur: .32, delay: d, a: k, hdr, ink: .2 }, fxEl(e)));
    // L1: coloured trail + sparks (dual: braided second trail, sparks in the secondary colour)
    arc(e1, 0, -.35, .95);
    if (e2) arc(e2, .05, .35, .9);
    if (fx.sparks) fx.sparks(tip.x, tip.y + 1, tip.z, sparkEl(e2 || e1), 3 + tier * 2, 3.5 + tier * .4);
    // L2: second trail + small burst at the tip; shock ring on finishers
    if (tier >= 2) {
      fx.glow(Object.assign({ x: tip.x, y: tip.y + 1, z: tip.z, r: .7 + tier * .12, style: 1, dur: .22, a: 1.1, hdr }, fxEl(e1)));
      if (big) fx.ring(Object.assign({ x: tip.x, y: tip.y + .08, z: tip.z, r: 1.4 + tier * .3, dur: .4, a: 1, hdr }, fxEl(e2 || e1)));
    }
    // L3: afterimages; finisher ground array
    if (tier >= 3 && q >= 1) {
      arc(e1, .08, -.2, .6); arc(e2 || e1, .14, .15, .4);
      if (big) fx.circle(Object.assign({ x: tip.x, y: tip.y + .05, z: tip.z, r: 2 + tier * .3, sides: 6, petals: 8, style: 7, rot: 1.4, dur: .8, a: .9, hdr }, fxEl(e1)));
      gpuEmit(tip, 1, 0, gpuEl(e1), .7);
    }
    // L4: energy trail + element burst + screen shockwave
    if (tier >= 4 && q >= 1) {
      const L = r * 2.2;
      fx.beam(Object.assign({ x0: o.x + fxv * .6, y0: y, z0: o.z + fzv * .6, x1: o.x + fxv * L, y1: y, z1: o.z + fzv * L, w: .5, style: 1, sweep: .15, dur: .3, a: 1.1, hdr: hdr * 1.2 }, fxEl(e1)));
      if (big) { elementBurst(tip.x, tip.y, tip.z, gpuEl(e1), .55, tier); sw({ x: tip.x, y: tip.y + 1, z: tip.z }, .22, .55, .36); shake(.18); }
    }
    // L5: heavenly sign + the weapon's name (once per 8 s)
    if (tier >= 5 && big && q >= 1) {
      fx.pillar(Object.assign({ x: tip.x, y: tip.y, z: tip.z, r: .9, taper: .6, h: 14, style: 0, dur: 1.1, a: 1.1, hdr: hdr * 1.4 }, fxEl(e1)));
      if (gs.heir || (gs.afx && gs.afx.indexOf('萬劍的') < 0)) swordHalo(tip, 1.0, 6, gs.els[0] === 'wind' ? 'wood' : gs.els[0] || 'metal');
      if (XX.time - nameT > 8) { nameT = XX.time; try { if (XX.ui && XX.ui.floatText) XX.ui.floatText(tip.x, tip.y + 3, tip.z, gs.plain || gs.name, gs.col || '#f4d47a', 1.3); } catch (e) { /* hud */ } }
    }
    // [equip v4] 器靈：一道隨等級變亮的飄帶，繞過刀光外側
    if (gs.sp) fx.arc(Object.assign({ x: o.x, y: y + .35, z: o.z, yaw: o.yaw, r: r * 1.3, angle: 230, tilt: .9, dir: -1, thick: .05, sweep: .45, dur: .55, delay: .04, a: .5 + gs.sp * .06, hdr: 1.3 + gs.sp * .08, ink: 0 }, fxEl(gs.els[1] || gs.els[0] || 'holy_zen')));
    // affix cues
    for (const a of gs.afx || []) { const f = AFX[a]; if (f) { try { f(fx, tip, big); } catch (e) { /* fx */ } } }
  }

  // ---- idle aura (gearAura): L2 weapon glow · L3 + ground halo and motes · L4 + body aura · L5 + sky mood (high quality only) ----
  let auraN = 0;
  function gearAura() {
    const fx = F(), pl = P(); if (!fx.glow || !pl) return;
    if (XX.state !== 'play' && XX.state !== 'menu') return;
    if (XX.hush && XX.hush.on) return;
    const gs = gearState(), q = Q(), tier = Math.max(0, gs.tier - (q === 0 ? 1 : 0));
    auraN++;
    if (gs.sp && auraN % 3 === 0) fx.ring(Object.assign({ follow: pl, oy: 1.25, r: .55 + gs.sp * .03, dur: 1.2, a: .3 + gs.sp * .03 }, fxEl(gs.els[1] || gs.els[0] || 'holy_zen')));
    if (tier < 2) return;
    const e = gs.els.length === 2 && auraN % 2 ? gs.els[1] : (gs.els[0] || 'holy_zen');
    fx.glow(Object.assign({ follow: pl, oy: 1.0, r: .35 + tier * .08, style: 1, steady: 1, dur: .75, a: .45 + tier * .06 }, fxEl(e)));
    if (tier >= 3) {
      if (auraN % 2 === 0) fx.circle(Object.assign({ follow: pl, oy: .04, r: 1.1 + tier * .1, sides: 6, petals: 6, dur: 1.1, a: .32 }, fxEl(e)));
      if (auraN % 3 === 0) gpuEmit({ x: pl.x, y: pl.y, z: pl.z }, 1.1, 0, gpuEl(e), .6);
    }
    if (tier >= 4 && auraN % 2 === 1) fx.pillar(Object.assign({ follow: pl, r: .75, taper: .9, h: 2.3, style: 1, dur: 1.0, a: .22 }, fxEl(e)));
    if (tier >= 5 && q >= 2 && auraN % 12 === 1) mood(hex3((XX.gearGen && XX.gearGen.ELS[gs.els[0]] || {}).col || '#f4d47a'), .14, 6.5);
  }
  setInterval(() => { try { gearAura(); } catch (e) { /* fx */ } }, 500);

  XX.xvfx = {
    elementBurst, wuxingCounter, swordHalo, meditationPulse, tribulation,
    alchemyFx, forgeFx, gatherFx, farmFx, teleportFx, auraPulse,
    weaponStrike, weaponFamily, gearState: () => gearState(), gearAura, EL_RGB, EL_SIDES,
    version: 'v16-aaa'
  };
})();
