// test-nav.mjs 注入遊戲頁面的測試程式（window.NAVT）：把主角放到起點，請 XX.auto 走去目標，用 XX.debug.step 跑真正的遊戲。
//   判定不問找路模組：穿牆用 test-walls-page.js 的線段對三角面；到了沒有，看 XX.playerFx 那個互動點是不是真的在範圍內。
(() => {
'use strict';
const P = S.player, hyp = Math.hypot, wait = ms => new Promise(r => setTimeout(r, ms));
const START = { gate: [0, -50], hall: [0, -14], maple: [140, 0], town: [0, -226], quay: [0, -330], den: [-228, -246], tomb: [120, 90],
  city: 'qz_city', village: 'qz_forest', market: 'qz_market', lake: 'qz_lake', mine: 'qz_mine' };
const spot = v => { if (Array.isArray(v)) return v; const s = XX.qingming.spots[v], O = XX.qingming.O; return s.wx != null ? [s.wx, s.wz] : [O.x - s.x, O.z + s.z]; };
const T = {
  // 目標：互動點（人、攤位、傳送陣、碼頭…）加上人物名冊；相距 6 m 內只留一個
  list() {
    const N = XX.nav;
    const out = [], add = (id, x, z, y, g, r) => { if (!isFinite(x) || !isFinite(z)) return; const m = N.mapOf(x, z); if (m !== 'up' && m !== 'qz') return; if (out.some(o => hyp(o.x - x, o.z - z) < 6)) return; const O = XX.qingming.O, U = O.x - x, V = z - O.z, city = m === 'qz' && U > -430 && U < -118 && V > -124 && V < 170; out.push({ id, x, z, y, g, r, area: city ? 'qzCity' : m === 'qz' ? 'plain' : z < -185 ? 'town' : 'sect' }); };
    for (const o of XX.playerFx.interactables) if (o && !o.off && o.id && !/^boatPoler/.test(o.id)) add(String(o.id), o.x, o.z, isFinite(o.y) && o.y != null ? o.y : undefined, 'i', (o.r || 2.6) - .3);      // r：站多近才按得到；崖上的花草旁邊兩三公尺有路不等於採得到
    if (XX.people && XX.people.list) for (const n of XX.people.list) { const p = XX.people.posOf(n); if (p) add('人 ' + n.name, p.x, p.z, p.y, 'p'); }
    return out;
  },
  // 魔宗城寨：由坊市、城裡、礦洞走到壇、上殿臺、校場、獸欄坪、灶院，彼此之間，再走回坊市。[起點, 目標]
  demon() {
    const Z = XX.mz; if (!Z || !Z.routes) return []; const pt = (id, k) => { const L = Z.routes[k], q = typeof L[0] === 'number' ? L : L[L.length - 1], w = Z.W(q[0], q[1]); return { id: '城寨·' + id, x: w[0], z: w[1], y: q[2] + Z.OY, area: 'demon' }; };
    const O = Object.assign({ 壇: [9, 9, 80], 臺: [46, 14, 104] }, {}), at = q => { const w = Z.W(q[0], q[1]); return { x: w[0], z: w[1], y: q[2] + Z.OY }; }, G = { 壇: { id: '城寨·壇', area: 'demon', ...at(O.壇) }, 臺: { id: '城寨·上殿臺', area: 'demon', ...at(O.臺) }, 門: pt('殿門', 'stair'), 場: pt('校場', 'yard'), 欄: pt('獸欄坪', 'pen'), 灶: pt('灶院', 'kitchen') }, S = spot('qz_market'), m = { id: '城寨·回坊市', area: 'demon', x: S[0], z: S[1] };
    const f = k => typeof G[k] === 'object' ? [G[k].x, G[k].z] : k; return [['market', G.壇], ['city', G.臺], ['lake', G.場], ['mine', G.欄], ['market', G.灶], [f('壇'), G.門], [f('臺'), G.場], [f('場'), G.灶], [f('灶'), G.欄], [f('欄'), G.臺], [f('臺'), G.壇], [f('臺'), m], [f('灶'), m]];
  },
  start(name, area) { const L = area === 'sect' ? ['gate', 'hall', 'town', 'maple'] : area === 'town' ? ['town', 'quay', 'gate', 'den'] : area === 'qzCity' ? ['city', 'market', 'village'] : ['city', 'lake', 'market', 'mine']; return name || L; },
  async load(name) { const N = XX.nav; const s = spot(START[name] || name); XX.teleport(s[0], s[1], 0); if (XX.solid.resetHero) XX.solid.resetHero(); for (let i = 0; i < 700; i++) { XX.debug.step(1, 1 / 30); if (i % 12 === 0) await wait(4); if (i > 40 && (N.mapOf(P.x, P.z) !== 'qz' || XX.qzKit && XX.qzKit.on)) break; } P.vx = P.vz = 0; },
  async go(t, from, o) {
    const N = XX.nav; o = o || {}; const lim = o.lim || 420, hz = o.hz || 60, dt = 1 / hz, st = N.stats, W = XX.auto.walker; await T.load(from); { const id = t.id, q = t.g === 'p' ? null : XX.playerFx.interactables.find(q => q && q.id === id && !q.off && hyp(q.x - t.x, q.z - t.z) < 60); if (q) { const t1 = t; t = { id, area: t1.area, get x() { return q.x; }, get z() { return q.z; }, get y() { return q.y != null && isFinite(q.y) ? q.y : undefined; } }; } else if (t.g === 'p') { const n = XX.people.of(id.slice(2)), a = t.area; let c = XX.people.posOf(n) || t, k = 0; const up = () => { if (++k % 30 === 0) c = XX.people.posOf(n) || c; return c; }; t = { id, area: a, get x() { return up().x; }, get z() { return c.z; }, get y() { return c.y; } }; } } const a = [P.x, P.y, P.z], d0 = hyp(t.x - P.x, t.z - P.z), r = { id: t.id, area: t.area, from, straight: Math.round(d0) };
    const c0 = { ...W.cnt }, says = []; const T0 = XX.ui.toast; XX.ui.toast = m => { says.push(String(m)); return T0(m); }; let sec = 0, walls = [], wet = 0, first = -1, hits = 0, max = 0, frames = 0, tot = 0, dist = 0, slow = 0; const tick = N.tick; N.tick = () => { const q = __PERF.realNow(); tick(); const e = __PERF.realNow() - q; if (N.busy() || e > .05) { frames++; tot += e; if (e > max) max = e; if (e > 3) slow++; } };
    try {
      const press = () => XX.auto.walkTo(t, { text: '' }); if (!press()) { r.state = hyp(t.x - P.x, t.z - P.z) < 5 ? 'near' : 'no'; r.say = says.join('；'); return r; }
      let px = P.x, py = P.y, pz = P.z, res = XX.solid.stats.rescues | 0;
      while (sec < lim) {
        XX.player.hp = XX.player.hpMax; if (!o.hits) XX.player.invuln = 9; XX.debug.step(1, dt); sec += dt; const m = hyp(P.x - px, P.z - pz); if (first < 0 && hyp(P.x - a[0], P.z - a[2]) > .5) first = sec; dist += m; if (P.swim) wet += dt;
        if (m > 3) r.jump = [px, pz, P.x, P.z].map(Math.round); else if (m > .001) { const c = NAVT.pass ? WALLS.pass(px, py + 1, pz, P.x, P.y + 1, P.z) : null; if (c) walls.push([c.x, c.y, c.z].map(v => +v.toFixed(1)).join()); } px = P.x; py = P.y; pz = P.z;
        if (!XX.auto.walking) { if (says.some(s => /遇襲/.test(s)) && hits < 30) { hits++; says.length = 0; for (const e of XX.enemies) if (e.alive && hyp(e.x - P.x, e.z - P.z) < 30 && e.x !== t.x) e.aggro = false; for (let i = 0; i < 20; i++) XX.debug.step(1, dt); if (!press()) break; continue; } break; }
        if ((sec * hz | 0) % 120 === 0) await wait(0);
      }
      const d = hyp(t.x - P.x, t.z - P.z); XX.auto.stopWalk(''); for (let i = 0; i < 15; i++) XX.debug.step(1, dt); const cur = XX.playerFx.currentInteractable(), io = XX.playerFx.interactables.find(q => q && q.id === t.id && !q.off), rr = io ? io.r || 2.6 : 6.3;
      Object.assign(r, { state: d <= rr + .15 && Math.abs((t.y == null ? P.y : t.y) - P.y) < 3 ? 'ok' : sec >= lim ? 'time' : 'stop', d: +d.toFixed(1), tries: W.job && W.job.tries, prompt: !!(cur && (cur === io || hyp(cur.x - t.x, cur.z - t.z) < 3)), sec: +sec.toFixed(1), dist: Math.round(dist), first: +first.toFixed(2), replans: W.cnt.replans - c0.replans, stucks: W.cnt.stucks - c0.stucks, hits, walls, wet: +wet.toFixed(1), resc: (XX.solid.stats.rescues | 0) - res, at: [P.x, P.y, P.z].map(v => +v.toFixed(1)), say: says.join('；'), max: +max.toFixed(2), ms: +tot.toFixed(1), frames, slow, face: +Math.abs(Math.atan2(Math.sin(Math.atan2(t.x - P.x, t.z - P.z) - P.yaw), Math.cos(Math.atan2(t.x - P.x, t.z - P.z) - P.yaw))).toFixed(2) });
      if (r.state === 'ok' && /過不去|不好走|四面不通|走不到/.test(r.say)) r.state = 'says';      // 人到了卻說過不去：也是錯
      return r;
    } finally { XX.player.invuln = 0; N.tick = tick; XX.ui.toast = T0; if (XX.auto.walking) XX.auto.stopWalk(''); }
  },
  // 離開道路的走法：由城、鎮往外把走得到的地方全部走一遍，取到每個目標的最短路，留下道路圖上沒有的那幾段（78-navways.js 的資料；格子要開大，見 test-nav.mjs --ways）
  async ways() {
    const N = XX.nav, _ = N._; N.anchors = N.anchors.filter(a => !/^way_/.test(a.id));      /* 別的模組自己接的路留著 */ const out={};
    for(const [map,sx,sz,load] of [['up',0,-226,'town'],['qz',1458,326,'city']]){
     await T.load(load);XX.teleport(sx,sz,0);XX.debug.step(10,1/30);N.regraph();_.fns();_.fresh();N.clear();
     const TG=map==='up'?T.list().filter(t=>t.area==='sect'||t.area==='town'):T.list().filter(t=>t.area==='plain'||t.area==='qzCity');
     _.legStart(P,[{x:0,z:0,r:.01,y:-9999}],.01,6.9e6,0,false);const o=out[map]={r:_.legStep(1e18),none:[],lines:[]},st=_.stamp();
     const g=N.graph(map).N.map(n=>[n.x,n.y,n.z]);const near=(x,y,z,R)=>g.some(n=>hyp(n[0]-x,n[2]-z)<R&&Math.abs(n[1]-y)<4);
     const paths=[];for(const t of TG){let b=0,bd=9;for(let i=_.ci(t.x-3);i<=_.ci(t.x+3);i++)for(let j=_.ci(t.z-3);j<=_.ci(t.z+3);j++)for(const r of _.recs(i,j))if(_.STP[r]===st&&_.DONE[r]&&(t.y==null||Math.abs(_.RY[r]-t.y)<3)){const d=hyp(_.cx(i)-t.x,_.cx(j)-t.z);if(d<bd){bd=d;b=r}}
      if(!b||bd>(t.r||3.2)){o.none.push(t.id+'@'+[t.x|0,t.z|0]);continue}const p=[];for(let r=b;r;r=_.PAR[r])p.push([_.cx(_.iOf(r)),_.RY[r],_.cx(_.jOf(r))]);p.reverse();paths.push([t.id,p])}
     paths.sort((a,b)=>b[1].length-a[1].length);
     for(const [id,p] of paths){let i=0;while(i<p.length){while(i<p.length&&near(...p[i],9))i++;let j=i;while(j<p.length&&!near(...p[j],9))j++;if(j-i>50){const q=p.slice(Math.max(0,i-12),Math.min(p.length,j+12));
       // simplify: greedy, keep deviation <1.2 and dy
       const s=[q[0]];let a=0;while(a<q.length-1){let e=Math.min(q.length-1,a+44);for(;e>a+1;e--){let bad=false;for(let k=a+1;k<e&&!bad;k++){const t=(k-a)/(e-a),dx=q[a][0]+(q[e][0]-q[a][0])*t-q[k][0],dz=q[a][2]+(q[e][2]-q[a][2])*t-q[k][2];if(hyp(dx,dz)>2)bad=true}if(!bad)break}s.push(q[e]);a=e}
       o.lines.push(s.map(v=>v.map(Math.round)));for(let k=0;k<q.length;k+=8)g.push(q[k]);}i=Math.max(j,i+1)}}
     o.n=o.lines.length;o.pts=o.lines.reduce((a,l)=>a+l.length,0)}
    return out
  },
  // 停下的規矩、換地圖、任務條與按鍵。回傳 [[說明, 過了嗎, 內容], …]
  stops() {
    const A = XX.auto, out = [], L = [], st = n => XX.debug.step(n, 1 / 30), T0 = XX.ui.toast; XX.ui.toast = m => { L.push(String(m)); return T0(m); };
    const reset = () => { A.stopWalk(''); S.keys.clear(); VPAD.act = false; VPAD.m = VPAD.mx = 0; P.fly = false; XX.setState('play'); XX.teleport(0, -14, 0); st(20); L.length = 0; };
    const chk = (n, want, f, k, say) => { reset(); A.walkTo({ x: 58, z: 86 }); st(10); const a = A.walking; f(); st(k || 3); out.push([n, a && A.walking === want && (!say || L.some(s => say.test(s))), L.slice()]); };
    try {
      chk('走著', true, () => { }, 20); chk('推方向鍵', false, () => S.keys.add('KeyA')); chk('推搖桿', false, () => { VPAD.act = true; VPAD.m = 1; VPAD.mx = 1; }); chk('出手', false, () => XX.press('attack'), 6); chk('閃避', false, () => XX.press('dodge'), 6);
      chk('挨打', false, () => XX.emit('playerHit', 5, { from: null }), 3, /遇襲/); chk('持續傷害不停', true, () => XX.emit('playerHit', 5, { dot: true })); chk('暫停', false, () => XX.setState('paused')); chk('被傳走', false, () => XX.teleport(40, 40, 0)); chk('打坐', false, () => XX.press('meditate'), 6);
      chk('轉鏡頭不停', true, () => { S.cam.yaw += 1; }); chk('跳不停', true, () => XX.press('jump'), 20); reset(); S.keys.add('KeyW'); A.walkTo({ x: 58, z: 86 }); st(15); { const a = A.walking; st(40); out.push(['開始時還按著方向：等一下才算', a && !A.walking, []]); }
      reset(); P.fly = true; out.push(['飛行中先說要落地', !A.walkTo({ x: 9, z: 9 }) && L.some(s => /落地/.test(s)), L.slice()]); reset(); A.walkTo({ x: 1458, z: 326 }); st(500); out.push(['隔著雲海：走到渡雲泊台', !A.walking && L.some(s => /到渡雲泊台了/.test(s)) && hyp(P.x - 55, P.z + 31) < 7, L.slice()]);
      reset(); const q = XX.townLife.quest(), e = document.getElementById('xhQuest'); if (q && q.target) { A.questWalk(); st(6); XX.hud.questWalk(); const a = A.walking && e.classList.contains('going') && /前往中|尋路/.test(e.innerText); A.questWalk(); XX.hud.questWalk(); out.push(['任務條：前往中、再按停下', a && !A.walking && !e.classList.contains('going'), [e.innerText.replace(/\n/g, ' ')]]); XX.debug.key('KeyH'); const b = A.walking; st(2); XX.debug.key('KeyH'); out.push(['H 鍵開、關', b && !A.walking, []]); }
    } finally { reset(); XX.ui.toast = T0; } return out;
  },
  // 由屋裡各處走出門、由水裡走上岸。回傳 [[說明, 過了嗎, 內容], …]
  async outs() {
    const A = XX.auto, I = XX.interior, out = [], L = [], T0 = XX.ui.toast, st = n => { for (let i = 0; i < n; i++) XX.debug.step(1, 1 / 60); }; XX.ui.toast = m => { L.push(String(m)); return T0(m); };
    const run = async (lim, f) => { let n = 0; while (n++ < lim && f()) { st(1); if (n % 60 === 0) await wait(0); } };
    try {
      for (const id of Object.keys(I ? I.defs : {}).filter(k => !/^test/.test(k)).slice(0, 8)) { for (let k = 0; k < 4; k++) {
        XX.setState('play'); XX.teleport(0, -226, 0); st(20); try { I.enter(id); } catch (e) { break; } for (let i = 0; i < 40 && !(I.active && !I.busy); i++) { st(6); await wait(20); } if (!I.active) break; await wait(350); st(20); XX.setState('play');      // 第一次進新家會跳出說明
         const R = I.room, O = I.O; let a = 0;
        for (let q = 0; q < 60; q++) { const x = O[0] + 1 + ((q * 7 + k * 3) % 11) / 11 * (R.size[0] - 2), z = O[2] + 1 + ((q * 5 + k * 4) % 13) / 13 * (R.size[1] - 2); XX.nav._.fns(); XX.nav._.fresh(); if (XX.nav._.seat(x, z, P.y, .4)) { P.x = x; P.z = z; a = 1; break; } } if (!a) continue; st(4); L.length = 0; const s = [P.x - O[0], P.z - O[2]].map(v => +v.toFixed(1)); XX.setState('play');
        if (!A.walkTo({ x: 0, z: -240 }, { text: '' })) { out.push([id + ' 出門', false, [s, L.slice()]]); continue; } let w = 0; for (let q = 0; w < 900 && A.walking; w++) { st(4); if (w % 10 === 0) await wait(12); while (I.busy && q++ < 700) { st(1); await wait(15); } }      // 墨幕走的是真的時間 out.push([id + ' 出門・' + k, !I.active && hyp(P.x, P.z + 240) < 7, [s, I.active && I.room.id, L.slice()]]);
      } }
      for (const [n, x, z, tx, tz] of [['湖心上岸', -116, 0, -80, 24], ['鎮上水道上岸', 0, -290, 0, -262], ['楓谷裡下山回鎮上', 140, -96, -4, -284]]) { XX.setState('play'); XX.teleport(x, z, 0); st(60); const s = P.swim; L.length = 0; A.walkTo({ x: tx, z: tz }, { text: '' }); await run(60 * 200, () => { XX.player.invuln = 9; return A.walking; }); XX.player.invuln = 0      /* 遇襲會停下，那是另一條規矩 */; out.push([n, !P.swim && hyp(P.x - tx, P.z - tz) < 7, [s, [P.x, P.y, P.z].map(v => +v.toFixed(1)), L.slice()]]); }
    } finally { A.stopWalk(''); XX.ui.toast = T0; XX.setState('play'); } return out;
  },
  // 近處的找路（自動戰鬥、採集用）：一個點、附近 6～60 m 的站得住的地方，量每次花多少
  near(name, n) {
    const N = XX.nav;
    const s = spot(START[name] || name), out = []; XX.teleport(s[0], s[1], 0); XX.debug.step(3, 1 / 30); let sd = 7; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    for (let k = 0; k < n; k++) { const a = R() * 6.283, d = 6 + R() * 54, x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; const j = N.find({ x, z }, { r: 1.5, max: 9000 }); let f = 0, m = 0; while (j.state === 'run' && f++ < 3000) { const q = __PERF.realNow(); N.tick(); m = Math.max(m, __PERF.realNow() - q); } out.push({ d, st: j.state, why: j.why, ms: j.ms, f, m }); }
    const ok = out.filter(o => o.st === 'ok'), q = (L, p) => { const v = L.map(o => o.ms).sort((a, b) => a - b); return v.length ? +v[Math.min(v.length - 1, Math.floor(v.length * p))].toFixed(2) : 0; }; return { n, ok: ok.length, med: q(ok, .5), p90: q(ok, .9), max: q(ok, 1), failMed: q(out.filter(o => o.st !== 'ok'), .5), framesMax: Math.max(...out.map(o => o.f)), msFrameMax: +Math.max(...out.map(o => o.m)).toFixed(2) };
  }
};
window.NAVT = T; XX.nav.now = __PERF.realNow; T.pass = !!window.WALLS;
})();
