// 96-bgm-3-play.js — 音樂的演奏：照譜排音、每一輪換花樣、淡入淡出、遭遇的鼓、首領戰的三段、勝敗的一小段。      docs/modules/bgm.md
//   一個 player 只認得交給它的 context 與出口。遊戲裡由 96-bgm-4-state.js 每 0.1 秒叫一次 tick(now)；離線試聽由工具每 0.1 秒叫一次，走的是同一條路。
//   API XX.bgmKit.player(ctx, out, store, opt) → { want(key, {fade, skip}), layer(0..3), boss(phase|0, {why, short}), phase(n), sting(k), duck(dB), muffle(on), tick(now), stats(), log, dispose() }
(() => {
'use strict';
const XX = window.XX, K = XX && XX.bgmKit, SC = XX && XX.bgmScore; if (!K || !SC) return;
const { P, F, J, TRIM, SETS } = SC, { rng, hz } = K, db = d => Math.pow(10, d / 20);
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, pc = n => (PC[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0) + 12) % 12, midi = n => { const m = /^([A-G][#b]?)(-?\d)$/.exec(n); return pc(m[1]) + 12 * (+m[2] + 1) - (m[1] === 'Cb' ? 12 : 0); };
const phrase = s => s.replace(/\|/g, ' ').trim().split(/\s+/).map(t => { const [a, b] = t.split(':'); return [a === 'r' ? null : midi(a), +b]; });
// 「拍=音@力度~長度」
const pats = {}, pat = s => pats[s] || (pats[s] = s.split('|').map(b => b.trim().split(/\s+/).filter(Boolean).map(t => { const m = /^([\d.]+)=(-?[\w.]+?)(?:@([\d.]+))?(?:~([\d.]+))?$/.exec(t); if (!m) throw new Error('bgm: ' + t); return [+m[1], m[2], m[3] ? +m[3] : .5, m[4] ? +m[4] : 0]; })));
const STRIP = { rim: 'war', tom: 'war', drip: 'soft', bug: 'soft', bang: 'soft', tai: 'kit', tai2: 'kit', kick: 'kit', snare: 'kit', hat: 'kit', crash: 'kit', boom: 'kit', strr: 'str', gl: 'gtm', gr: 'gtm' }, stripOf = k => STRIP[k] || k, DRUM = k => !!K.STRIPS[stripOf(k)] && !K.STRIPS[stripOf(k)].list;
// 主奏各樂器的份量：同一句調到一樣響（工具量出來的）
const LEAD = { xiao: .125, dizi: .25, erhu: .21, guan: .19, xun: .115, qin: .64, zheng: .86, pipa: .66, ruan: .86, yang: .64, bell: .46, brass: .55 };
const FAST = { pipa: .078, yang: .11 };
const setsOf = key => { const p = P[key] || J[key], l = new Set(); if (!p) return []; for (const k in p.mix) if (K.STRIPS[stripOf(k)]) l.add(stripOf(k)); if (p.boss) return SETS.boss; for (const q of p.lead || []) for (const o of q.split('+')) { const n = o.replace(/-?\d+$/, ''); if (K.STRIPS[n]) l.add(n); } return [...l]; };

function scaleOf(p) { return p._sc || (p._sc = p.sc.split(' ').map(pc).sort((a, b) => a - b)); }
function step(p, m, n) { const s = scaleOf(p), L = s.length; let o = Math.floor(m / 12), i = s.indexOf(((m % 12) + 12) % 12); if (i < 0) { i = 0; while (i < L && s[i] < m % 12) i++; if (n > 0) i--; } i += n; o += Math.floor(i / L); return s[((i % L) + L) % L] + 12 * o; }

function player(c, out, st, opt) {
  const O = Object.assign({ look: .6, lookF: .35 }, opt), V = K.voices(c, st), G = v => { const g = c.createGain(); g.gain.value = v; return g; };
  const sum = G(1), duck = G(1), comp = c.createDynamicsCompressor(), up = G(1), place = G(1), muf = c.createBiquadFilter(), fil = c.createBiquadFilter(), loud = G(1), low = K.bq(c, 'highpass', 34, .7), wetP = G(1), wetL = G(1);
  comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 3; comp.attack.value = .006; comp.release.value = .18;
  // 壓縮器規格書寫明會自己加的量：全刻度時壓掉多少，取 0.6 次方補回來；這裡除掉，免得變大聲
  { const T = -16, W = 8, R = 3, full = T + W / 2 + (0 - T - W / 2) / R - 0; up.gain.value = db(full * .6 - .12); }
  for (const n of [muf, fil]) { n.type = 'lowpass'; n.frequency.value = 20000; n.Q.value = -3; } place.connect(muf); muf.connect(sum); loud.connect(sum); sum.connect(low); low.connect(fil); fil.connect(duck); duck.connect(comp); comp.connect(up); up.connect(out);
  const rev = K.reverb(c, sum); wetP.connect(rev.inp); wetL.connect(rev.inp); rev.room(2.5, 3600, 0);
  const pl = { V, c, st, inp: sum, log: [], parts: [], cur: null, bossP: null, lay: null, mem: {}, late: 0, now: 0, quiet: 0, tickMax: 0, rnd: rng(20261), muffled: false, sawBoss: 0 };
  const note = (w, k, x) => { pl.log.push(Object.assign({ t: +pl.now.toFixed(3), w, k }, x)); if (pl.log.length > (O.keepLog || 300)) pl.log.shift(); };
  const ramp = (p, v, t, d) => { const x = p.value; p.cancelScheduledValues(t); p.setValueAtTime(x, t); p.setTargetAtTime(v, t, Math.max(.005, d / 3)); };
  const fadeTo = (p, v0, v1, t, d) => { p.setValueAtTime(v0, t); p.linearRampToValueAtTime(v1, t + d); };

  // ----------------- 一個正在響的東西：曲子、遭遇的鼓、首領戰、一小段 -----------------
  function Part(key, score, dest, wet) {
    const q = { key, score, ev: [], buses: {}, out: G(1), wet: G(1), lead: G(1), leadW: G(1), fades: 0, stopT: Infinity, deadT: Infinity, beat: 60 / score.bpm, bar: score.bar || 4, secs: [], gen: null, nextT: 0, n: 0 };
    q.tr = db((score.trim || 0) + (+TRIM[key] || 0)); q.out.gain.value = q.tr; q.wet.gain.value = q.tr * (score.send || 1); q.out.connect(dest); q.wet.connect(wet); q.lead.connect(q.out); q.leadW.connect(q.wet); pl.parts.push(q);
    // 樂器的總線：主奏另外一條，遭遇時單獨收掉
    q.bus = (name, ld) => { const id = (ld ? 'L:' : '') + name; if (q.buses[id]) return q.buses[id]; const m = (score.mix || {})[name] || [.7, 0, .7], g = G(ld ? (m[0] || .7) : m[0]), s = G(m[2] * (/^(str|strr|choir)$/.test(name) ? .22 : .42)); let x = g, n = [g, s]; const pan = V.lite && /^g[lr]$/.test(name) ? 0 : m[1]; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); x = p; n.push(p); }
      for (const [ty, f, d] of (score.eq || {})[name] || []) { const e = K.bq(c, ty, f, ty === 'peaking' ? 1 : .7, d); x.connect(e); x = e; n.push(e); }
      x.connect(ld ? q.lead : q.out); x.connect(s); s.connect(ld ? q.leadW : q.wet); n.x = x; q.buses[id] = g; q.nodes.push(...n); return g; };
    q.nodes = [q.out, q.wet, q.lead, q.leadW];
    q.at = (t, fn) => { if (t < q.stopT) q.ev.push([t, fn]); };
    q.hit = (name, m, t, v, x) => q.at(t, () => V.hit(q.bus(name, x && x.ld), q, (x && x.strip) || stripOf(name), m, t, v, x));
    q.cut = t => { q.ev = q.ev.filter(e => e[0] < t); };
    q.stop = (t, fade) => {      // t 之後不再有新的音；音量在 fade 秒內收掉
      if (q.deadT < Infinity) return; q.cut(t); q.stopT = t; q.gen = null; const f = Math.max(.03, fade), n = pl.now; for (const [g, v] of [[q.out.gain, q.tr], [q.wet.gain, q.tr * (score.send || 1)]]) { if (q.fades > n) { g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); } else g.setValueAtTime(v, Math.max(n, t - f * .5)); g.linearRampToValueAtTime(0, Math.max(n, t - f * .5) + f); } q.deadT = t + f + .1;
    };
    q.quit = () => { V.kill(q); for (const n of q.nodes) try { n.disconnect(); } catch (e) { /* 已經斷了 */ } const i = pl.parts.indexOf(q); if (i >= 0) pl.parts.splice(i, 1); };
    return q;
  }
  const beatAfter = (q, t) => q.t0 + Math.ceil((t - q.t0) / q.beat - 1e-6) * q.beat, barAfter = (q, t, k) => { const B = q.beat * q.bar * (k || 1); return q.t0 + Math.ceil((t - q.t0) / B - 1e-6) * B; };
  const secAt = (q, t) => { for (let i = q.secs.length - 1; i >= 0; i--) if (t >= q.secs[i].t - 1e-6) return q.secs[i]; return q.secs[0] || null; };
  const rootAt = (q, t) => { const s = secAt(q, t); if (!s) return pc(q.score.roots.split(' ')[0]); return s.roots[Math.min(3, Math.max(0, Math.floor((t - s.t) / (q.beat * q.bar) + 1e-6)))]; };

  // ----------------- 伴奏的一句 -----------------
  const swing = (p, b) => { if (!p.swing) return b; const f = b % 1; return Math.abs(f - .5) < .01 ? b + p.swing : b; };
  function degree(p, r, tok) { if (tok[0] === 's') return step(p, r, +tok.slice(1)); let n = +tok; if (p.fifth && n % 12 === 7) { for (const k in p.fifth) if (pc(k) === ((r % 12) + 12) % 12) n += p.fifth[k] - 7; } return r + n; }
  function accomp(q, pt, t0, roots, dyn, rn, bars) {
    const p = q.score, B = q.beat;
    for (const key in pt) {
      if (key === 'roots') continue; const [name, oct] = key.split(':'), L = pat(pt[key]), dr = DRUM(name), loop = !dr && K.STRIPS[stripOf(name)].loop;
      for (let b = 0; b < (bars || 4); b++) for (const [x, tok, v, len] of L[b % L.length]) {
        if (x >= q.bar) continue; const hum = dr || loop ? 0 : (rn() - .5) * .014, t = Math.max(pl.now + .01, t0 + (b * q.bar + swing(p, x)) * B + hum), w = v * dyn * (1 + (rn() - .5) * .16);
        if (dr) q.hit(name, tok, t, w, { p: name === 'soft' || name === 'rim' ? 0 : 1 }); else { const m = degree(p, roots[b] + 12 * (+oct + 1), tok), s = loop || name === 'brass'; q.hit(name, m, t, w * (loop ? .34 : 1), s ? { len: (len || q.bar) * B * (loop ? 1 : .96), a: name === 'choir' ? .5 * B : loop ? Math.min(.9, .5 * B) : 0, r: loop ? Math.min(1.1, .7 * B) : .12, ph: rn(), p: oct > 3 ? 0 : 1 } : { p: 1 }); }
      }
    }
  }
  // ----------------- 主奏的一句：spec 像「pipa+dizi-12」-----------------
  function lead(q, spec, L, t0, dyn, rn, x) {
    const p = q.score, B = q.beat, o = x || {}, all = spec.split('+' ).map(s => s.trim()).reduce((a, s) => { if (/^\d+$/.test(s)) a[a.length - 1] += '+' + s; else a.push(s); return a; }, []);
    all.forEach((s, vi) => {
      const m0 = /^([a-z]+)([+-]\d+)?$/.exec(s), name = m0[1], tr = (m0[2] ? +m0[2] : 0) + (o.up || 0), g = LEAD[name] * dyn * (vi ? .72 : 1) * (all.length > 1 ? .86 : 1), bus = q.bus(name, true); let b = 0;
      if (K.SING[name]) {
        const N = L.map(([m, d], i) => { const st = b; b += d; if (m == null) return [null, d]; const M = m + tr, r = rn(), fx = { v: (st % q.bar === 0 ? 1.06 : 1) * (1 + (rn() - .5) * .1) }; if (d >= 1 && !o.plain) { if (r < .17) fx.g = step(p, M, 1); else if (r < .31) fx.s = step(p, M, -1); else if (r < .42 && d >= 1.5 && name === 'dizi') fx.t = step(p, M, 1); } return [M, d, fx]; });
        if (p.swing) { let a = 0; for (const n of N) { const e = a + n[1]; n[1] = swing(p, e) - swing(p, a); a = e; } }
        const late = o.plain ? 0 : rn() * .05; q.at(t0 + late, () => V.sing(bus, q, name, t0 + late, N, B, g)); return;
      }
      for (let i = 0; i < L.length; i++) {
        const [m, d] = L[i], st = b; b += d; if (m == null) continue; const M = m + tr, t = t0 + swing(p, st) * B + (o.plain ? 0 : (rn() - .5) * .016), v = g * (st % 1 === 0 ? 1 : .86) * (st % q.bar === 0 ? 1.06 : 1) * (1 + (rn() - .5) * .12), h = { p: 2, ld: 1, role: 'lead' }, r = rn();
        const fast = FAST[name];
        if (fast && d * B >= .7 && (o.lun !== false)) { const n = Math.max(3, Math.round((d - .12) * B / (o.lun || fast))); for (let j = 0; j < n; j++) q.hit(name, M, t + j * (o.lun || fast) + (j ? (rn() - .5) * .006 : 0), v * (j ? .50 + .36 * Math.sin(Math.PI * Math.min(1, j / n * 1.15)) : .95), Object.assign({ len: .5, r: .12 }, h)); continue; }
        if (name === 'brass') { q.hit(name, M, t, v, Object.assign({ len: d * B * .95, r: .14 }, h)); continue; }
        if (!o.plain && d >= 1 && name !== 'bell' && name !== 'pipa') { if (r < .28) h.from = step(p, M, r < .19 ? -1 : 1); else if (r < .40 && name !== 'ruan') { const n = 3; for (let j = 0; j < n; j++) q.hit(name, step(p, M, j - n), t - (n - j) * .055, v * .5, { p: 1, ld: 1, role: 'orn' }); } if (d >= 1.5 || rn() < .3) h.vib = name === 'zheng' ? .010 : .007; }
        q.hit(name, M, Math.max(t, pl.now), v, h); if (name === 'qin' && d >= 2 && r > .8) q.hit(name, M - 12, t + .03, v * .5, { p: 1, ld: 1, role: 'orn' });
      }
    });
  }

  // ----------------- 地方的曲子 -----------------
  const REST = { 'str:3': '0=0@.5~4 | 0=0@.46~4 | 0=7@.4~4 | 0=0@.36~4' }, OUTDOOR = /^(sect|town|city|wild)/;
  function pieceGen(q) {
    const p = q.score, key = q.key, M = pl.mem[key] || (pl.mem[key] = { cyc: 0, sec: 0, cnt: {}, left: -1e9, rest: 0, xn: 0 }), form = p.form.split(' '); q.mem = M; const ph = {}; for (const k in p.ph) ph[k] = phrase(p.ph[k]);
    const base = p.roots.split(' ').map(pc);
    q.gen = () => {
      const t = q.nextT, len = 4 * q.bar * q.beat; let sec = form[M.sec], pt, roots = base;
      if (M.sec === 0) { const r = rng(M.cyc * 613 + key.length * 37 + key.charCodeAt(0) * 11 + 5), L = form.map((f, i) => (ph[f] ? i : -1)).filter(i => i > 2); M.skip = L.length >= 5 && M.cyc > 0 ? L[Math.floor(r() * L.length)] : -1; }
      const rn = rng(M.cyc * 97 + M.sec * 1013 + key.charCodeAt(1) * 7 + key.length), pos = M.sec / form.length; let dyn = .88 + .2 * Math.sin(Math.PI * Math.min(1, pos * 1.1)) + (rn() - .5) * .08, ld = null;
      if (M.rest > 0) { M.rest--; sec = 'rest'; pt = M.rest === 1 && P[key].mix.str ? REST : {}; }
      else if (ph[sec] && M.sec !== M.skip) {
        const LD = (p.only && p.only[sec]) || p.lead, n = M.cnt[sec] = (M.cnt[sec] || 0) + 1, i = n - 1 + sec.charCodeAt(0) + (sec[1] | 0), na = p.acc.length, nl = LD.length;      // 主奏與伴奏各轉各的：湊完所有組合才會重複
        ld = LD[i % nl]; pt = p.acc[(na === nl ? i + Math.floor(i / nl) : i) % na];
        if (!q.mute) lead(q, ld, ph[sec], t, dyn, rn); q.leadAt = t; note('sec', key, { sec, ld, ac: p.acc.indexOf(pt), cyc: M.cyc, at: +t.toFixed(3), mute: q.mute ? 1 : 0 });
      } else if (sec === 'i') pt = M.cyc && p.x.length ? p.x[M.cyc % p.x.length] : p.i; else if (sec === 'o') { pt = p.o; if (pt.roots) roots = pt.roots.split(' ').map(pc); } else { pt = p.x[(M.xn = (M.xn | 0) + 1) % p.x.length]; dyn *= .94; }
      if (!ld) note('sec', key, { sec, ld: '', ac: -1, cyc: M.cyc, at: +t.toFixed(3) });
      accomp(q, pt, t, roots, dyn, rn, 4); ambient(q, t, len, rn);
      if (p.bang && sec === 'x') for (const d of [0, .55]) q.hit('bang', 'bang', t + 2 * q.beat + d, .7, { p: 0 });
      q.secs.push({ t, roots, sec }); if (q.secs.length > 4) q.secs.shift(); q.nextT = t + len;
      if (sec !== 'rest' || M.rest === 0) { if (sec === 'rest') M.sec = 0; else if (++M.sec >= form.length) { M.sec = 0; M.cyc++; if (M.cyc % 2 === 0 && OUTDOOR.test(key)) M.rest = Math.max(2, Math.round(40 / len)); } }
    };
  }
  function ambient(q, t0, len, rn) { for (const [bus, names, gap, v] of q.score.amb || []) for (let t = t0 + rn() * gap; t < t0 + len; t += gap * (.6 + rn() * .8)) q.hit(bus, names[Math.floor(rn() * names.length)], t, v * (.7 + rn() * .5), { p: 0, rate: bus === 'bug' ? 1 : .9 + rn() * .25 }); }

  // ----------------- 遭遇：借當地曲子的拍子與低音 -----------------
  const DEG = { gong: { 1: 0, 3: 4, 5: 7, 6: 9 }, yu: { 1: 0, 4: 5, 5: 7, 7: 10 }, shang: { 1: 0, 4: 5, 5: 7, 7: 10 }, jue: { 1: 0, 3: 3, 4: 5, 7: 10 } };
  const fightTrim = k => { const T = TRIM.fight || {}, v = T[k] == null ? T[P[k] && P[k].of] : T[k]; return v == null ? -10 : v; };      // 每首底曲各有自己的份量，疊起來才都一樣響
  function layStart(lv) {
    const h = pl.cur; if (!h) return; const p = h.score, dbl = p.bpm <= 76 ? 2 : 1, q = Part('fight', { bpm: p.bpm * dbl, bar: h.bar, mix: F.mix, send: .8, trim: fightTrim(h.key), sc: p.sc, roots: p.roots, fifth: p.fifth }, loud, wetL); q.host = h; q.lv = lv; q.t0 = h.t0; q.dbl = dbl;
    q.born = pl.now; const t = Math.max(h.t0, beatAfter(q, pl.now + .05)), B = q.beat * q.bar; q.nextT = q.t0 + Math.floor((t - q.t0) / B + 1e-6) * B; q.from = t; q.n = 0; q.dr = q.pi = -1; h.mute = true; const n = pl.now; for (const g of [h.lead.gain, h.leadW.gain]) ramp(g, 0, n, .5); note('fight', 'on', { lv, at: +t.toFixed(3), host: h.key });
    const other = (o, n2) => { let i = Math.floor(pl.rnd() * n2); if (i === o) i = (i + 1) % n2; return i; };
    q.gen = () => {
      const t1 = q.nextT, r = rootAt(q.host, t1 + .01), roots = [r], L = q.lv, rn = pl.rnd, first = q.n === 0, D = first && q.from > t1 + .02, cut = q.from - .01; const old = q.at; if (D) q.at = (tt, fn) => { if (tt >= cut) old(tt, fn); };
      if (q.n % 2 === 0 || q.dr < 0) q.dr = other(q.dr, 4); if (L >= 2) q.pi = other(q.pi, 4); const fill = D || q.n % 4 === 3;
      const pt = Object.assign({}, fill ? F.fill : F.drum[q.dr], { rim: F.rim, 'bass:1': F.bass }); if (L >= 3) pt.tai = fill ? '0=tai@.8 2=tai@.6 3=tai@.7' : '0=tai@.8 2.5=tai2@.5'; accomp(q, pt, t1, roots, 1, rn, 1);
      if (first) q.hit('war', 'cym', Math.max(t1, q.from), .34, { p: 0 });
      if (L >= 2) { const cell = F.pi[p.mode].split(' '), bt = F.beat[q.pi], tn = pc(p.sc.split(' ')[0]), oct = 60 + ((tn - 9 + 12) % 12) - 3 + (q.n % 4 === 2 ? 12 : 0), sw = q.n % 2 ? 4 : 0; for (let i = 0; i < 8; i++) if (bt[i] < q.bar) q.hit('pipa', oct + DEG[p.mode][cell[(i + sw) % 8]], t1 + bt[i] * q.beat, (i % 4 === 0 ? .62 : .46) * (1 + (rn() - .5) * .14), { p: 1, len: .6 }); const s = pat(F.stab); for (const [x, tok, v, l] of s[q.n % 2]) for (const e of [48, 55]) if (x < q.bar) q.hit('str', degree(q.score, r + e - (e > 48 ? 7 : 0), e > 48 ? '7' : '0'), t1 + x * q.beat, v * .34, { len: l * q.beat, a: .02, r: .1, ph: rn(), p: 0 }); }
      if (L >= 3 && !D) for (const [x, tok, v, l] of pat(F.horn)[q.n % 4] || []) q.hit('brass', degree(q.score, r + 48, tok), t1 + x * q.beat, v, { len: l * q.beat, r: .2 });
      q.at = old; q.n++; q.nextT = t1 + B;
    };
    pl.lay = q;
  }
  function layStop(fast) {
    const q = pl.lay; if (!q) return; pl.lay = null; const h = q.host, t = fast ? pl.now + .02 : barAfter(q, pl.now + .1); if (!fast) { q.cut(t); q.hit('war', 'big', t, .8); q.hit('war', 'cym', t, .22, { p: 0 }); q.hit('bass', 24 + 12 + rootAt(h, t + .01) - (rootAt(h, t + .01) > 7 ? 12 : 0), t, .6); } const keep = q.ev; q.stop(t + (fast ? 0 : 1), fast ? .4 : 1.6); if (!fast) q.ev = keep;
    if (h && h.deadT === Infinity) { h.mute = false; const back = h.nextT; for (const g of [h.lead.gain, h.leadW.gain]) { g.cancelScheduledValues(pl.now); g.setValueAtTime(0, pl.now); g.setValueAtTime(0, Math.max(pl.now, back - .05)); g.linearRampToValueAtTime(1, Math.max(pl.now, back - .05) + .04); } } note('fight', 'off', { at: +t.toFixed(3) });
  }

  // ----------------- 首領戰 -----------------
  const num = s => s.split(' ').map(Number);
  function bossStart(ph, short) {
    const p = P.boss, q = Part('boss', p, loud, wetL), B = q.beat, lines = {}; for (const k in p.ph) lines[k] = phrase(p.ph[k]); q.t0 = q.nextT = pl.now + .06; q.phase = Math.max(1, ph || 1); q.want = q.phase; q.i = 0; q.sn = 0; q.dual = -1; pl.bossP = q; rev.room(p.room[0], p.room[1], pl.now);
    const base = p.roots.split(' ').map(n => pc(n) + 36 + (pc(n) > 9 ? -12 : 0)), rn = rng(811 + pl.sawBoss * 31); pl.sawBoss++;
    const chug = (t, m, len, v, mute) => { const s = mute ? 'gtm' : 'gto', x = mute ? { len: Math.min(len, .2), r: .03 } : { len, r: .06 }; q.hit('gl', m, t, v, Object.assign({ strip: s, p: 1 }, x)); q.hit('gr', m, t + .009, v * .96, Object.assign({ strip: s, p: 0, rate: 1.0035 }, x)); };
    const dr = (bus, k, t, v, pr) => q.hit(bus, k, t, v * (1 + (rn() - .5) * .08), { p: pr == null ? 1 : pr });
    const FILL = [(t, up) => { for (let x = 3; x < 4; x += .25) dr('snare', 'snare', t + x * B, .45 + (x - 3) * .6, 2); }, t => { [3, 3.25].forEach(x => dr('snare', 'snare', t + x * B, .7, 2)); [3.5, 3.75].forEach((x, i) => q.hit('tai', 'tomf', t + x * B, .8, { p: 2, rate: i ? .8 : 1 })); }, t => { for (let x = 2.5, i = 0; x < 4; x += .25, i++) q.hit(i % 2 ? 'tai2' : 'tai', 'tomf', t + x * B, .55 + i * .07, { p: 2, rate: 1.25 - i * .09 }); }, t => { dr('snare', 'snare', t + 3 * B, .9, 2); dr('snare', 'snare', t + 3.5 * B, .7, 2); dr('snare', 'snare', t + 3.75 * B, .9, 2); dr('tai', 'tai', t + 3.5 * B, .7); }];
    function bar(t, n, o) {
      const r = base[n % 4] + q.up, mk = P.boss;
      if (o.half) { chug(t, r, B * 3.9, .8, false); q.hit('bass', r - 12, t, .9, { p: 2, len: .7 }); q.hit('bass', r - 12, t + 2 * B, .8, { p: 2, len: .7 }); q.hit('bass', r - 12, t + 3.5 * B, .6, { p: 1 }); }
      else for (const [x, s] of mk.riff) { const open = s !== 0; if (!o.open) chug(t + x * B, r + s, B * (open ? .45 : .22), open ? .74 : .95, !open); q.hit('bass', r - 12 + s, t + x * B, .86, { p: 2, len: B * .45 }); }
      if (o.open) { for (const [x, s, l] of [[0, 0, 1.9], [2, 0, .9], [3, n % 4 === 3 ? 2 : 7, .9]]) chug(t + x * B, r + s - (r + s > 47 ? 12 : 0), B * l, .8, false); }
      if (o.pad) for (const s of [24, 31]) q.hit(s > 24 ? 'strr' : 'str', r + s, t, .3, { len: B * 3.9, a: .12, r: .2, ph: rn(), p: 0 });
      if (o.choir) for (const s of o.choir > 2 ? [12, 19, 24] : [12, 19]) q.hit('choir', r + s, t, .34, { len: B * 3.8, a: .22, r: .3, ph: rn(), p: s === 24 ? 0 : 1 });
      if (o.spic) for (let i = 0; i < 16; i++) q.hit(i % 2 ? 'strr' : 'str', r + 24 + [0, 0, 12, 0, 7, 0, 12, 7][i % 8], t + i * .25 * B, i % 4 ? .22 : .32, { len: .06, a: .012, r: .07, ph: rn(), p: 0 });
      if (o.half) { dr('kick', 'kick', t, 1, 2); dr('kick', 'kick', t + 2.75 * B, .8, 2); dr('snare', 'snare', t + 2 * B, 1, 2); for (let i = 0; i < 4; i++) dr('hat', 'hato', t + i * B, .3, 0); }
      else { for (const x of num(o.dbl ? mk.dbl : mk.kick[o.kv])) dr('kick', 'kick', t + x * B, o.dbl && x % 1 ? .82 : 1, 2); dr('snare', 'snare', t + B, 1, 2); dr('snare', 'snare', t + 3 * B, 1, 2); if (o.kv === 1) dr('snare', 'ghost', t + 1.75 * B, .5, 0); for (let i = 0; i < 8; i++) dr('hat', o.open && i % 2 === 0 ? 'hato' : 'hat', t + i * .5 * B, o.open ? .36 : i % 2 ? .3 : .5, 0); }
      dr('tai', 'tai', t, .8); if (o.big) dr('tai2', 'tai2', t + 1.5 * B, .6); if (n % 2 === 1) dr('tai2', 'tai2', t + 3.5 * B, .7);
      if (n % 4 === 0) { dr('crash', 'crash', t, o.half ? .8 : 1, 1); q.hit('boom', 'boom', t, .6, { p: 1 }); } if (n % 4 === 3) FILL[o.fv](t);
    }
    // 琵琶：長音輪指，低八度有銅管撐著
    const line = (L, t, v, dbg) => { let x = 0; for (const [m, d] of L) { if (m != null) { const M = m + q.up; if (d >= 1.5) for (let y = 0; y < d - .1; y += .25) q.hit('pipa', M, t + (x + y) * B, v * (y ? .66 + .3 * y / d : 1), { p: y ? 1 : 2, len: .5, role: 'lead', roll: y > 0 }); else q.hit('pipa', M, t + x * B, v, { p: 2, role: 'lead' }); q.hit('brass', M - 12, t + x * B, v * .62, { p: 2, len: B * d * .92, r: .1, role: 'low' }); if (dbg === 1) q.hit('str', M, t + x * B, .34, { len: B * d * .92, a: .03, r: .12, ph: rn(), p: 0 }); if (dbg === 2 && d >= 1) q.hit('choir', M - 12, t + x * B, .3, { len: B * d * .95, a: .1, r: .2, ph: rn(), p: 0 }); if (dbg === 3 && d < 1.5) q.hit('pipa', M - 12, t + x * B, v * .5, { p: 0 }); } x += d; } };
    const boom = (t, v) => { dr('kick', 'kick', t, 1.1, 2); dr('snare', 'snare', t, .9, 2); dr('tai', 'tai', t, 1.1, 2); dr('tai2', 'tai2', t + .012, 1, 1); q.hit('boom', 'boom', t, v, { p: 2 }); dr('crash', 'crash', t, 1, 2); };
    q.up = p.up[q.phase - 1];
    q.gen = () => {
      const t = q.nextT; if (q.want > q.phase && !q.turn) { q.phase = q.want; q.i = 0; q.up = p.up[q.phase - 1]; note('phase', 'boss', { n: q.phase, at: +t.toFixed(3) }); } else if (q.want < q.phase) { q.phase = q.want; q.i = 0; q.up = p.up[q.phase - 1]; note('phase', 'boss', { n: q.phase, at: +t.toFixed(3) }); }
      if (q.lvN !== q.phase) { const T = TRIM.boss || [0, 0, 0], v = db(T[q.phase - 1]); if (q.lvN) { for (const [g, k] of [[q.out.gain, 1], [q.wet.gain, p.send]]) g.setTargetAtTime(v * k, t, .02); } else { q.out.gain.value = v; q.wet.gain.value = v * p.send; } q.tr = v; q.lvN = q.phase; }
      if (q.turn) { q.turn = false; for (let i = 0; i < 16; i++) { const x = i / 4; q.hit(i % 4 < 2 ? 'tai' : 'tai2', i % 4 < 2 ? 'tai' : 'tai2', t + x * B, .5 + i * .035, { p: 2, rate: 1 + (i % 2) * .06 }); if (i >= 8) dr('snare', 'snare', t + x * B, .4 + (i - 8) * .08, 2); } for (const x of [0, 1, 2, 3]) dr('kick', 'kick', t + x * B, 1, 2); q.hit('boom', 'boom', t, .8, { p: 2 }); q.secs.push({ t, roots: [4, 4, 4, 4], sec: 'fill' }); q.nextT = t + 4 * B; return; }
      if (q.sn === 0 && !short) {      // 前奏四小節：一擊、琵琶往上衝、鼓越來越密
        boom(t, 1); chug(t, 40, B * 7.6, .8, false); for (const m of [40, 47, 52]) q.hit('choir', m, t, .34, { len: B * 14, a: .3, r: .4, ph: rn() });
        for (let i = 0; i < 32; i++) q.hit('pipa', [76, 76, 79, 76, 81, 76, 83, 81][i % 8], t + (8 + i * .25) * B, .40 + i * .013, { p: 2, len: .4 }); for (let b = 8; b < 15; b++) { dr('kick', 'kick', t + b * B, .6 + (b - 8) * .06, 2); dr('tai', 'tai', t + b * B, .5 + (b - 8) * .07); if (b > 10) dr('tai2', 'tai2', t + (b + .5) * B, .3 + (b - 11) * .1); } for (let x = 15; x < 16; x += .125) dr('snare', x % .25 ? 'ghost' : 'snare', t + x * B, .35 + (x - 15) * .65, 2); chug(t + 8 * B, 40, B * 5.8, .5, false);
        q.secs.push({ t, roots: [4, 4, 4, 4], sec: 'i' }); note('sec', 'boss', { sec: 'i', ph: q.phase, at: +t.toFixed(3) }); q.sn++; q.nextT = t + 16 * B; return;
      }
      if (q.sn === 0) boom(t, 1);
      const form = p.phases[q.phase - 1].split(' '), s = form[q.i % form.length], F2 = q.phase, v = (q.fvN = ((q.fvN == null ? rn() * 4 | 0 : q.fvN) + 1 + (rn() * 3 | 0)) % 4), round = Math.floor(q.i / form.length);
      const o = { half: s === 'K' && F2 < 3, open: /^(H|L)/.test(s) || s === 'K' && F2 === 3, dbl: F2 === 3 && s !== 'K' || F2 === 2 && q.i % 2 === 1, kv: (q.i + round) % 3, fv: v, choir: F2 === 1 ? 0 : F2 === 2 ? (s[0] === 'T' || s === 'R' ? 0 : 2) : 3, pad: F2 > 1 && s !== 'R', big: F2 > 1, spic: F2 === 3 && /^(T|L)/.test(s) || F2 === 2 && s === 'R' };
      if (F2 === 1 && s === 'K') o.pad = true; for (let n = 0; n < 4; n++) bar(t + n * 4 * B, n, o);
      if (lines[s]) line(lines[s], t, s === 'T' ? .92 : .86, (round + q.i) % 4); else for (let i = 0; i < 16; i++) if (i % 4 !== 3) q.hit('pipa', 64 + q.up + [0, 0, 3, 0, 7, 0, 5, 3][i % 8] - 12 * (i > 11), t + (i + (i % 2 ? .5 : 0)) * B, .42, { p: 1, len: .4 });      // R：只有短短的琵琶點綴
      if (F2 === 3 && lines[s]) { let x = 0; for (const [m, d] of lines[s]) { if (d >= 2 && d < 5) for (const e of [1.25, 1.5, 1.75]) if (e < d) q.hit('brass', base[Math.min(3, Math.floor(x / 4))] + q.up + 24 + (e > 1.4 ? 7 : 0), t + (x + e) * B, .42, { p: 0, len: .16, r: .06 }); x += d; } }
      note('sec', 'boss', { sec: s, ph: q.phase, up: q.up, fv: v, db: (round + q.i) % 4, kv: o.kv, at: +t.toFixed(3) }); q.secs.push({ t, roots: base, sec: s }); if (q.secs.length > 4) q.secs.shift(); q.i++; q.sn++; q.nextT = t + 16 * B;
    };
    q.end = t => { q.cut(t); q.gen = null; boom(t, 1.1); chug(t, 40 + q.up, 2.4, .85, false); for (const m of [52, 59, 64]) q.hit('choir', m + q.up, t, .36, { len: 1.8, a: .05, r: .8, ph: rn() }); q.hit('brass', 52 + q.up, t, .6, { len: 1.4, r: .3 }); q.hit('pipa', 64 + q.up, t, .9, { p: 2 }); const keep = q.ev; q.stop(t + 2.2, 1.2); q.ev = keep; };
    note('boss', 'on', { ph: q.phase, at: +q.t0.toFixed(3) });
  }

  // ----------------- 對外 -----------------
  pl.want = function (key, o) {
    o = o || {}; if (pl.key === key && !o.again) return; pl.key = key; pl.wantO = o; pl.pend = true; if (key) st.need(setsOf(key), true); note('want', key);
  };
  function swap() {
    const key = pl.key, o = pl.wantO || {}; if (pl.bossP || pl.now < pl.quiet) return; if (key && !st.has(setsOf(key))) return; pl.pend = false; const old = pl.cur, fade = o.fade == null ? 3 : o.fade; let t = pl.now + .06;
    if (old && key && old.key === key) return; const lv = pl.lay && pl.lay.lv; if (pl.lay) layStop(true);
    if (old) { const b = barAfter(old, pl.now + .08); t = b - pl.now <= 2.5 && fade > 1 ? b : beatAfter(old, pl.now + .08); if (t - pl.now > 2.5) t = pl.now + .1; leave(old, t, key ? fade : fade || 1); }
    pl.cur = null; if (!key) { note('stop', old && old.key); return; }
    const p = P[key], q = Part(key, p, place, wetP), M = pl.mem[key]; if (M) { if (pl.now - M.left < 180) { /* 剛離開不久：接著下一句 */ } else { M.sec = 0; M.rest = 0; if (M.left > -1e8) M.cyc++; } }
    q.t0 = q.nextT = t; pieceGen(q); const f = o.skip ? .05 : Math.min(2, fade * .4); for (const [g, v] of [[q.out.gain, q.tr], [q.wet.gain, q.tr * (p.send || 1)]]) fadeTo(g, 0, v, t, f); q.fades = t + f; rev.room(p.room[0], p.room[1], t); pl.cur = q; st.touch(setsOf(key)); note('play', key, { at: +t.toFixed(3) }); if (lv) layStart(lv);
  }
  function leave(q, t, fade) { if (q.mem) q.mem.left = t; for (const g of [q.lead.gain, q.leadW.gain]) { if (!q.mute) { g.setTargetAtTime(0, Math.max(pl.now, t - .3), .12); } } q.stop(t, fade); note('leave', q.key, { at: +t.toFixed(3) }); }
  pl.layer = function (lv) { if (pl.bossP) lv = 0; if (!lv) { if (pl.lay) layStop(false); return; } if (pl.lay) { if (pl.lay.lv !== lv) { pl.lay.lv = lv; note('fight', 'lv', { lv }); } return; } if (pl.cur && pl.cur.deadT === Infinity && pl.now >= pl.cur.t0 - .4) layStart(lv); };
  // 首領的樂器還沒算完：先不換，底下的曲子照放，叫的人每 0.25 秒再問一次；等太久就有什麼用什麼
  const WAIT = 8, hush = () => { pl.stingAt = null; pl.quiet = 0; for (const q of pl.parts) if (/^sting/.test(q.key)) { q.deadT = Infinity; q.stop(pl.now + .05, .3); } };
  pl.waiting = () => !!pl.pend || !!pl.askT && pl.now - pl.askL < 1;
  pl.boss = function (ph, o) {
    o = o || {}; if (ph) { if (pl.bossP) { pl.phase(ph); return; } st.need(SETS.boss, true); if (!st.has(SETS.boss)) { if (!pl.askT || pl.now - pl.askL > 5) pl.askT = pl.now; pl.askL = pl.now; if (pl.now - pl.askT < WAIT) return; } if (pl.lay) layStop(true); if (pl.cur) { leave(pl.cur, pl.now + .05, .4); pl.cur = null; } pl.pend = !!pl.key; pl.askT = 0; hush(); bossStart(ph, o.short); return; }
    const q = pl.bossP; if (!q) return; pl.bossP = null; pl.pend = !!pl.key; if (o.why === 'win') { const t = beatAfter(q, pl.now + .05); q.end(t); pl.quiet = t + 1.6 + 4.2 + 2; pl.stingAt = [t + 1.6, 'win']; } else { q.stop(pl.now + (o.fade || 2.5) * .5, o.fade || 2.5); pl.quiet = pl.now + (o.why === 'dead' ? .4 : 1.4); } note('boss', 'off', { why: o.why || '' });
  };
  pl.phase = function (n) {
    const q = pl.bossP; if (!q || q.want === n) return; if (n < q.want && n < q.phase) { q.want = n; return; } q.want = n; if (n === 3 && q.sn > 0) { const t = barAfter(q, pl.now + .12 + (pl.far || 0)); q.cut(t); q.nextT = t; q.turn = true; q.phase = 3; q.i = 0; q.up = P.boss.up[2]; note('phase', 'boss', { n: 3, at: +t.toFixed(3) }); }
  };
  pl.sting = function (k) {
    const s = J[k]; if (!s) return; st.need(setsOf(k), true); if (!st.has(setsOf(k))) { pl.stingAt = [pl.now + .3, k]; return; } const q = Part('sting:' + k, s, loud, wetL), t = pl.now + .05, rn = rng(k.length * 7), r = pc(s.root); q.t0 = t; q.tr = db(TRIM['sting:' + k] || 0); q.out.gain.value = q.tr; q.wet.gain.value = q.tr; pl.last = pl.now;
    for (const ld of s.lead) lead(q, ld, phrase(s.ph), t, 1, rn, { plain: k !== 'lose' }); accomp(q, s.parts, t, [r, r], 1, rn, 2); q.deadT = t + s.len + 1; rev.room(k === 'lose' ? 3.6 : 2.6, 4000, t); note('sting', k, { at: +t.toFixed(3) });
    if (pl.cur && !pl.bossP) { ramp(place.gain, db(-12), t, .3); place.gain.setTargetAtTime(place._v == null ? 1 : place._v, t + s.len * .55, 1); }
  };
  pl.stopAll = function (fade) { if (pl.lay) layStop(true); if (pl.cur) { leave(pl.cur, pl.now + .05, fade); pl.cur = null; } if (pl.bossP) { pl.bossP.stop(pl.now + .05, fade); pl.bossP = null; } pl.key = null; pl.pend = false; pl.stingAt = null; for (const q of pl.parts) if (q.deadT === Infinity || /^sting/.test(q.key)) { q.deadT = Infinity; q.stop(pl.now + .05, fade); } };
  // 倒下：整個音樂往下悶、往下收
  pl.fall = function (d) { const t = pl.now, g = fil.frequency; g.cancelScheduledValues(t); g.setValueAtTime(9000, t); g.exponentialRampToValueAtTime(260, t + d); g.setValueAtTime(20000, t + d + .35); pl.stingAt = null; pl.quiet = 0; pl.askT = 0; for (const q of [...pl.parts]) { if (/^sting/.test(q.key)) q.deadT = Infinity; q.stop(t + d * .5, d); } pl.cur = null; pl.bossP = null; pl.lay = null; pl.key = null; pl.pend = false; note('fall', ''); };
  pl.duck = (dB, d) => { if (pl.dk === dB) return; const down = dB < (pl.dk || 0); pl.dk = dB; ramp(duck.gain, db(dB), pl.now, d == null ? (down ? .25 : .8) : d); };
  pl.muffle = on => { if (pl.muffled === !!on) return; pl.muffled = !!on; place._v = on ? db(-5) : 1; ramp(muf.frequency, on ? 900 : 20000, pl.now, 1); ramp(place.gain, place._v, pl.now, 1); ramp(wetP.gain, on ? .35 : 1, pl.now, 1); };
  pl.lite = on => { V.lite = !!on; V.cap = on ? 24 : 56; };
  pl.sets = setsOf;
  pl.tick = function (now) {
    const w0 = performance.now(), gap = Math.min(2, Math.max(0, now - (pl.lastT == null ? now : pl.lastT))); pl.lastT = now; pl.now = now; pl.slow = Math.max(gap, (pl.slow || 0) * .97 + gap * .03); const far = pl.slow > .25 ? Math.min(1.6, pl.slow * 1.3 + .05) : 0; pl.far = far;      // 機器慢、隔很久才叫一次：多排一點在前面，免得音來不及
    if (pl.stingAt && now >= pl.stingAt[0]) { const k = pl.stingAt[1]; pl.stingAt = null; pl.sting(k); } if (pl.pend) swap();
    for (const q of [...pl.parts]) {
      if (now > q.deadT) { q.quit(); continue; } const look = Math.max(far, q.key === 'boss' || q.key === 'fight' ? O.lookF : O.look);
      for (let g = 0; q.gen && q.nextT < now + look + .05 && g < 8; g++) { q.gen(); }
      q.ev.sort((a, b) => a[0] - b[0]); let i = 0; for (; i < q.ev.length && q.ev[i][0] < now + look; i++) { if (q.ev[i][0] < now - .04) { pl.late++; continue; } q.ev[i][1](); } if (i) q.ev.splice(0, i);
    }
    const d = performance.now() - w0; pl.busy = (pl.busy || 0) + d; if (d > pl.tickMax) pl.tickMax = d;
  };
  // 主執行緒卡住太久：丟掉的不補，時間往前推到現在
  pl.catchUp = now => { for (const q of pl.parts) if (q.gen && q.nextT < now - 1) { const L = q.beat * q.bar * (q.key === 'fight' ? 1 : 4); while (q.nextT < now) q.nextT += L; } };
  pl.stats = () => ({ piece: pl.cur && pl.cur.key || null, want: pl.key || null, boss: pl.bossP ? pl.bossP.phase : 0, layer: pl.lay ? pl.lay.lv : 0, parts: pl.parts.map(q => q.key), voices: V.live.size, peak: V.peak, nodes: V.alive + pl.parts.reduce((a, q) => a + q.nodes.length, 0), born: V.born, dropped: V.dropped, missed: V.missed, late: pl.late, mb: +st.mb.toFixed(2), strips: Object.keys(st.bufs), tickMax: +pl.tickMax.toFixed(2), busy: +(pl.busy || 0).toFixed(1), lite: V.lite, duck: pl.dk || 0 });
  pl.dispose = () => { for (const q of [...pl.parts]) q.quit(); rev.off(); for (const n of [sum, low, duck, comp, up, place, muf, fil, loud, wetP, wetL]) try { n.disconnect(); } catch (e) { /* 已經斷了 */ } };
  return pl;
}
K.player = player; K.sets = setsOf; K.phrase = phrase; K.pat = pat; K.degree = null; K.step = step; K.pc = pc;
})();
