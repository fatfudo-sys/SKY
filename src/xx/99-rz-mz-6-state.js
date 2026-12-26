// 99-rz-mz-6-state.js — 城寨的天色與空氣：紅黑夜、紅月、低霧、烏鴉、遠看的紅光、灰燼、風聲與遠鼓；第三章之後壇心轉靜。
//   · 天色接在 XX_light 最後：依鏡頭離城寨的距離混進去（100 公尺內全到，260 公尺外沒有），走進走出都是漸變。共用時鐘不動，紅月是另畫的圓盤，真月依同一比例淡出。
//   · 紅月低處看得高、高處看得低（壇心抬頭約 25 度，半空約 7 度），兩張截圖的位置都看得見；月光的方向固定，不隨鏡頭。
//   · 霧、烏鴉、紅光共用一支小程式，各一次繪製。開發時整檔可重跑一次（掛鉤只裝一次）。
(() => {
  'use strict';
  const XX = window.XX, Z = XX && XX.mz, K = XX && XX.qzKit; if (!Z || !K) return;
  const sin = Math.sin, cos = Math.cos, hyp = Math.hypot, PI = Math.PI, sst = Z.sst, lerp = Z.lerp, clamp = Z.clamp, A = Z.air || (Z.air = { k: 0, q: 1, calm: 0 }); A.thin = .72;
  const MC = [750, -100], R0 = 100, R1 = 260, AC0 = Z.W(0, 0);
  // 夜、昏、晝三組：zen 天頂、hor 地平、hs 紅月（日）那一側的地平、amb 環境光、mist 低霧、cl 雲光、fog 霧濃倍率。sun：夜＝紅月的光；昏、晝＝乘在日光上
  const P3 = A.pal = {
    n: { zen: [.060, .040, .064], hor: [.215, .098, .116], hs: [.70, .185, .125], sun: [1.02, .74, .72], amb: [.38, .36, .46], mist: [.285, .195, .24], cl: [.50, .19, .165], fog: 2.5, sat: 1.0, mk: 2.0 },
    d: { zen: [.150, .110, .165], hor: [.23, .13, .155], hs: [.88, .38, .22], sun: [1.10, 1.05, 1.12], amb: [.40, .40, .58], mist: [.20, .145, .20], cl: [.80, .33, .19], fog: .8, sat: .94, mk: .30 },
    y: { zen: [.30, .295, .335], hor: [.60, .53, .52], hs: [.84, .68, .58], sun: [1.05, .98, .96], amb: [.385, .385, .435], mist: [.62, .54, .53], cl: [.86, .74, .70], fog: 1.1, sat: .96, mk: .6 }
  };
  const LOW = [.72, .80, .84];   // 低畫質的地面沒有裂紋與影層次，紅月照上去會泛粉：壓暗、少一點紅
  const T = { zen: [0, 0, 0], hor: [0, 0, 0], hs: [0, 0, 0], sun: [0, 0, 0], amb: [0, 0, 0], mist: [0, 0, 0], cl: [0, 0, 0] }, KEY = Object.keys(T), O = { amb: [0, 0, 0], sun: [0, 0, 0] }, SD = [0, 0, 0], MD = [0, 1, 0];
  const YAW = A.yaw = 195 * PI / 180, LYAW = 118 * PI / 180, LEL = .66, LDIR = [sin(LYAW) * cos(LEL), sin(LEL), cos(LYAW) * cos(LEL)];
  A.light = l => {
    A.k = A.moon = 0; K.poolK = 1; const e = S.cam && S.cam.pos; if (!e || !l.amb || !l.sun || !l.hor || XX.interior && XX.interior.active) return; const d = A.dist = hyp(e[0] - MC[0], e[2] - MC[1]); A.night = 1 - sst(-10, -4, l.alt);
    // 飛舟、御劍從外面來：半空的霧減薄，三、四百公尺外就看得見黑城（只在離地高處，地上的人看到的不變）
    { const w = sst(-90, -66, e[1]) * (1 - sst(-24, -8, e[1])) * (1 - sst(430, 760, d)) * sst(60, R1, d); if (w > 0) { l.fogK = (l.fogK == null ? 1 : l.fogK) * (1 - A.thin * w); if (l.xa) l.xa[1] *= 1 - A.thin * w; } }
    if (d > R1) return;
    const near = 1 - sst(26, 66, hyp(e[0] - AC0[0], e[2] - AC0[1])), k = A.k = (1 - sst(R0, R1, d)) * (1 - sst(-30, -12, e[1])) * (1 - .15 * A.calm * near); A.q = 1 - .6 * A.calm * near; if (k < .002) return; K.poolK = 1 - .52 * k;   // 光池是按「中灰的面」算的，照在黑石上會變粉：城寨裡減半
    const n = A.night, y = sst(3, 13, l.alt), u = 1 - n - y; let fg = 0, sa = 0, mk = 0; for (const [p, w] of [[P3.n, n], [P3.d, u], [P3.y, y]]) { fg += p.fog * w; sa += p.sat * w; mk += p.mk * w; } for (const q of KEY) for (let i = 0; i < 3; i++) T[q][i] = P3.n[q][i] * n + P3.d[q][i] * u + P3.y[q][i] * y;
    const mix = (a, b) => { for (let i = 0; i < 3; i++) a[i] += (b[i] - a[i]) * k; }, pal = XX.atmo && XX.atmo.palette; for (let i = 0; i < 3; i++) O.amb[i] = l.amb[i]; if (K.tier() === 0) for (let i = 0; i < 3; i++) T.amb[i] = lerp(T.amb[i], T.amb[i] * [.74, .76, .74][i], n); mix(O.amb, T.amb); l.amb = O.amb; mix(l.zen, T.zen); mix(l.hor, T.hor); mix(l.horSun, T.hs); mix(l.mist, T.mist); if (pal) { mix(pal.cl, T.cl); pal.sat = lerp(pal.sat, sa, k); }
    // 夜裡主光換成紅月：換方向的那一刻（k = .5）亮度是 0，不會跳
    const nt = l.keySun ? 0 : 1 - sst(-8.5, -5.2, l.alt); if (nt > 0) { const w = Math.abs(2 * k - 1), r = k > .5; for (let i = 0; i < 3; i++) O.sun[i] = (r ? P3.n.sun[i] * nt * (.6 + .4 * A.q) * (K.tier() ? 1 : LOW[i]) : l.sun[i]) * w; l.sun = O.sun; if (r) l.dir = LDIR; } else { for (let i = 0; i < 3; i++) O.sun[i] = l.sun[i] * lerp(1, l.keySun ? T.sun[i] : 1, k); l.sun = O.sun; for (let i = 0; i < 3; i++) l.disk[i] *= 1 - .45 * k; }
    if (l.cs0) l.cs0[3] *= 1 - k; l.fogK = (l.fogK == null ? 1 : l.fogK) * lerp(1, fg, k); if (l.xa) { l.xa[0] = lerp(l.xa[0], Z.L.altar.h + Z.OY - 9, k); l.xa[1] *= lerp(1, mk * (.5 + .5 * A.q), k); }
    // 地平線的紅光挪到紅月底下（夜裡看不見太陽，天、霧、水都跟著這個方向）
    const s = l.sunDir, a0 = Math.atan2(s[0], s[2]); let da = YAW - a0; da -= Math.round(da / (2 * PI)) * 2 * PI; const a = a0 + da * k * n, h = hyp(s[0], s[2]); SD[0] = sin(a) * h; SD[1] = s[1]; SD[2] = cos(a) * h; l.sunDir = SD; l.moonUp *= 1 - k; l.morn *= 1 - k;
    const el = lerp(.44, .105, sst(-93, -57, e[1])); MD[0] = sin(YAW) * cos(el); MD[1] = sin(el); MD[2] = cos(YAW) * cos(el); A.moon = k * n * lerp(1, .75, A.calm * near);
  };

  // ---- 紅月（天空畫完之後、雲霧之前）----
  const MV = `layout(location=0) in vec2 aQ;uniform vec3 xD;uniform float xR;out vec2 vQ;void main(){vQ=aQ*7.;vec4 p=uVP*vec4(uCam+xD*900.,1.);p.xy+=aQ*7.*xR*1.12*vec2(length(vec3(uVP[0][0],uVP[1][0],uVP[2][0])),length(vec3(uVP[0][1],uVP[1][1],uVP[2][1])))*p.w;gl_Position=vec4(p.xy,p.w*.99999,p.w);}`;
  const MF = `in vec2 vQ;out vec4 o;uniform float xA;uniform sampler2D xN;
void main(){float r=length(vQ),aa=fwidth(vQ.x)*1.2,m=1.-smoothstep(1.-aa,1.+aa*.5,r);
 vec2 t=vQ/(1.6+.5*sqrt(max(1.-r*r,0.)));float a=textureLod(xN,t*.16+.31,1.).g,b=textureLod(xN,t*.55+.7,0.).g,c=textureLod(xN,t*.42+.2,0.).a;
 float mar=smoothstep(.40,.62,a*.68+b*.32);vec3 col=mix(vec3(.98,.25,.15),vec3(.52,.085,.06),mar)*(.88+.30*(c-.4))*(1.-.34*r*r*r);
 vec2 q=vQ*vec2(.045,.21)+vec2(uTime*.0011,.13);float s=textureLod(xN,q,1.).g*.62+textureLod(xN,q*vec2(2.7,2.1)+.4,0.).g*.38;s=smoothstep(.47,.66,s);   // 橫過月面的細雲
 float g=exp(-max(r-1.,0.)*1.5)*.34+exp(-max(r-1.,0.)*.55)*.20;g*=(1.-smoothstep(4.,7.,r))*(1.-.45*s);
 vec3 h=vec3(.92,.20,.10)*g*(1.-m);float k=m*xA;col=mix(col,vec3(.17,.045,.05),s*.58);o=vec4(col*k+h*xA,k);}`;
  // ---- 霧片、烏鴉、遠看的紅光 ----
  const SV = `layout(location=0) in vec2 aQ;layout(location=1) in vec4 aI;layout(location=2) in vec4 aJ;uniform int xK;uniform float xA;out vec2 vQ;out vec3 vW;out vec4 vC;
void main(){vQ=aQ;vec3 c=aI.xyz,p;vec3 f=normalize(uCam-c),r=normalize(cross(vec3(0.,1.,0.),f)),u=cross(f,r);float t=uTime,al=xA;
 if(xK==0){float w=aI.w,h=w*aJ.z;c+=vec3(sin(t*.021+aJ.x*40.)*w*.22,sin(t*.05+aJ.x*20.)*h*.08,cos(t*.017+aJ.x*30.)*w*.22);
  p=c+r*aQ.x*w+vec3(0.,1.,0.)*aQ.y*h;al*=aJ.y*smoothstep(w*.30,w*1.05,distance(uCam,c));vC=vec4(aJ.w,0.,aJ.x,al);}
 else if(xK==1){float a=t*aJ.y+aJ.x;p=c+vec3(cos(a),0.,sin(a)*.8)*aI.w+vec3(0.,sin(t*.31+aJ.x*5.)*2.4+aJ.z,0.);float d=distance(uCam,p),s=aJ.w*max(1.,d/150.);f=normalize(uCam-p);r=normalize(cross(vec3(0.,1.,0.),f));u=cross(f,r);p+=(r*aQ.x+u*aQ.y)*s;float g=sin(t*.23+aJ.x*9.);vC=vec4(sin(t*(7.+aJ.x*.3)+aJ.x*40.)*smoothstep(-.2,.3,g)+.55*(1.-smoothstep(-.2,.3,g)),0.,0.,al*smoothstep(14.,30.,d));}
 else{p=c+(r*aQ.x+u*aQ.y*aJ.x)*aI.w;vC=vec4(0.,0.,0.,al);}
 vW=p;gl_Position=uVP*vec4(p,1.);}`;
  const SF_ = `in vec2 vQ;in vec3 vW;in vec4 vC;out vec4 o;uniform int xK;uniform highp sampler2D uSceneD;
float lz(float d){return 800./(5000.08-(d*2.-1.)*4999.92);}
void main(){float sd=texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r,r2=dot(vQ,vQ);
 if(xK==1){if(gl_FragCoord.z>sd)discard;float x=abs(vQ.x),y=vQ.y-(x*(.62*vC.x)-.16*x*x*vC.x+.04),w=mix(.20,.05,x)*(1.-smoothstep(.8,1.,x));float a=(1.-smoothstep(w*.6,w,abs(y)));a=max(a,1.-smoothstep(.10,.16,length(vec2(vQ.x*1.25,vQ.y-.02))));a*=vC.a;if(a<.03)discard;o=vec4(fog(vec3(.035,.025,.03),vW)*a,a);return;}
 if(r2>=1.)discard;float z=lz(gl_FragCoord.z),e=lz(sd);
 if(xK==2){float g=1.-r2,q=length(vQ*vec2(2.6,2.2)),m=(g*g*g*.20+exp(-q*q*1.6)*.30)*g*(.86+.28*vnoise(vQ*vec2(5.,9.)+uTime*.02))*vC.a*step(z,e);o=vec4(vec3(.76,.105,.055)*m,m*.1);return;}
 vec2 q=vec2(vQ.x*1.5,vQ.y*1.1)+vC.z*37.;float n=vnoise(q*1.3+uTime*.035)*.6+vnoise(q*3.1-uTime*.05)*.4;
 float a=(1.-r2)*(1.-r2)*smoothstep(.10,.62,n)*clamp((e-z)/(3.+z*.02),0.,1.)*vC.a;if(a<.004)discard;
 vec3 c=mix(uXAMist,uHor,.25)*(1.02+.36*vQ.y)+uHorSun*vC.x*(.6-.4*vQ.y);o=vec4(fog(c,vW)*a,a);}`;
  // [d, s, h, 半寬, 濃, 高寬比, 火光]；前面的先畫，低畫質只取前 8
  const MIST = [[86, -34, 104, 34, .60, .36, .10], [86, 34, 106, 34, .60, .36, .10], [120, 4, 104, 74, .70, .30, .05], [34, -50, 86, 22, .55, .32, .12], [26, 46, 87, 20, .50, .32, .12], [112, -66, 92, 70, .75, .30, .05], [100, 78, 108, 56, .60, .34, .05], [-32, -26, 80, 26, .40, .20, .08],
    [8, -52, 82, 24, .5, .26, .06], [64, 54, 102, 24, .5, .36, .10], [-26, 38, 82, 24, .4, .24, .06], [56, -40, 88, 16, .55, .4, .22], [150, -30, 96, 90, .7, .30, .04], [-6, 58, 92, 24, .45, .3, .06], [38, 34, 92, 9, .5, .7, .2], [36, -34, 90, 9, .5, .7, .2], [76, -14, 124, 20, .32, .34, .22], [78, 20, 126, 20, .32, .34, .22], [24, 58, 98, 18, .55, .40, .08], [4, 60, 106, 20, .45, .34, .06], [44, 58, 112, 20, .5, .36, .06], [160, 60, 104, 90, .7, .30, .04], [-44, 4, 80, 28, .35, .18, .05]];
  const CROW = []; for (let i = 0; i < 11; i++) { const g = i < 5 ? [66, 2, 141, 21] : i < 8 ? [35, -34, 126, 13] : [44, 40, 130, 17], q = g[3] * (.7 + .5 * Z.h2(i, 5)); CROW.push([g[0], g[1], g[2], q, i * 1.37 + (i % 3) * .3, (i & 1 ? 1 : -1) * (5.4 / q), (Z.h2(i, 8) - .5) * 9, .50 + .18 * Z.h2(i, 11)]); }
  const inst = a => { const o = new Float32Array(a.length * 8); a.forEach((q, i) => { const w = Z.W(q[0], q[1]); o.set([w[0], q[2] + Z.OY, w[1], q[3], q[4], q[5], q[6], q[7]], i * 8); }); return o; }, quad = [-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1];
  A.init = () => {
    A.pM = program(MV, MF, 'mzMoon'); A.pS = program(SV, SF_, 'mzAir'); const mk = d => { const v = gl.createVertexArray(); gl.bindVertexArray(v); attr(0, buf(new Float32Array(quad)), 2, 8, 0); if (d) { const b = buf(d); attr(1, b, 4, 32, 0, 1); attr(2, b, 4, 32, 16, 1); } gl.bindVertexArray(null); return v; };
    A.vM = mk(); A.vF = mk(inst(MIST.map((q, i) => [q[0], q[1], q[2], q[3], Z.h2(i, 21), q[4], q[5], q[6]]))); A.vC = mk(inst(CROW)); A.vG = mk(inst([[70, 0, 108, 300, .52, 0, 0, 0]]));
  };
  A.sky = () => { if (!(A.moon > .003) || !A.pM) return; const p = A.pM; gl.useProgram(p); setCommon(p); gl.uniform3fv(p.u('xD'), MD); gl.uniform1f(p.u('xR'), .056); gl.uniform1f(p.u('xA'), A.moon); gl.uniform1i(p.u('xN'), 21); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.bindVertexArray(A.vM); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.disable(gl.BLEND); stats.draws++; };
  A.fx = () => {
    if (!A.pS || !WO.low || XX.interior && XX.interior.active || !(A.dist < 950)) return; const p = A.pS, q = K.tier(), gw = A.night * sst(130, 300, A.dist) * (1 - sst(700, 950, A.dist)); if (A.k < .01 && gw < .01) return; gl.useProgram(p); setCommon(p); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    const go = (kind, v, n, a) => { gl.uniform1i(p.u('xK'), kind); gl.uniform1f(p.u('xA'), a); gl.bindVertexArray(v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n); stats.draws++; };
    if (gw > .01) go(2, A.vG, 1, gw); if (A.k > .01) { go(1, A.vC, CROW.length, A.k); go(0, A.vF, [8, 14, MIST.length][Math.min(q, 2)], A.k * (.55 + .45 * A.q)); } gl.disable(gl.BLEND); gl.bindVertexArray(null);
  };
  // 花瓣換成灰，螢火換成火星
  const ASH = A.ash = { a: [.36, .33, .34], b: [.20, .185, .19], ma: [1.0, .36, .12], mb: [1.0, .22, .08], motes: .42, petals: .62 }; A.tint = () => { ASH.motes = .42 * A.q; ASH.petals = .62 * (.4 + .6 * A.q); return A.k > .45 ? ASH : null; };

  // ---- 每幀：雲量、第三章之後、聲音 ----
  let chk = 0, src = null, gn = null, nz = null, nxt = 0;
  const calmSet = v => { if (A.calm === v) return; A.calm = v; for (const l of K.lamps) if (l.ck === 7 && hyp(l.x - AC0[0], l.z - AC0[1]) < 29) { if (l.k0 === undefined) l.k0 = l.k; l.k = l.k0 * (v ? .5 : 1); } };
  A.tick = dt => {
    if (A.k > 0) S.cloud = lerp(S.cloud, .80, A.k); chk -= dt || 0; if (chk <= 0) { chk = 2; let z = null; try { z = XX.saga && XX.saga.state; } catch (e) { z = null; } calmSet(A.force != null ? A.force : z && (z.done && z.done.c3_19 || z.m >= 39) ? 1 : 0); }
    const v = S.sfx && XX.state === 'play' ? A.k : 0; if (!v && !src) return; try {   // 風：低頻雜訊；鼓：遠處一長一短，夜裡才敲
      if (v && !src) { AC = AC || new AudioContext(); if (!nz) { nz = AC.createBuffer(1, AC.sampleRate * 4, AC.sampleRate); const c = nz.getChannelData(0), n = c.length, w = AC.sampleRate / 4 | 0; let l = 0; for (let i = 0; i < n; i++) { l = l * .985 + (Math.random() * 2 - 1) * .015; c[i] = l * 6 * (.7 + .3 * sin(i / n * 2 * PI)); } for (let i = 0; i < w; i++) c[i] = lerp(c[n - w + i], c[i], i / w); } src = AC.createBufferSource(); src.buffer = nz; src.loop = true; src.loopEnd = 3.75; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 330; f.Q.value = .8; gn = AC.createGain(); gn.gain.value = 0; src.connect(f); f.connect(gn); gn.connect(AC.destination); src.start(); }   // eslint-disable-line no-global-assign
      const t = AC.currentTime; gn.gain.setTargetAtTime(v * .16 * (.75 + .25 * sin(t * .37)), t, .8); if (!v) { const s = src; src = null; s.stop(t + 2.5); return; }
      if (t > nxt) { nxt = t + 6.4; if (A.night > .5) for (const [q, g0] of [[0, 1], [.62, .55], [3.2, .8]]) { const o = AC.createOscillator(), g = AC.createGain(), s = t + q + .02; o.type = 'sine'; o.frequency.setValueAtTime(74, s); o.frequency.exponentialRampToValueAtTime(36, s + .5); g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(.085 * v * g0 * A.q, s + .012); g.gain.exponentialRampToValueAtTime(.0001, s + 1.1); o.connect(g); g.connect(AC.destination); o.start(s); o.stop(s + 1.2); } }
    } catch (e) { /* 沒有聲音裝置 */ }
  };

  if (A.hooked) { A.init(); return; } A.hooked = 1;
  { const prev = window.XX_light; window.XX_light = function mzLight(l) { if (typeof prev === 'function') prev(l); A.light(l); }; }
  { const prev = window.XX_sky; window.XX_sky = function (w, h) { const r = prev ? prev(w, h) : false; if (r) A.sky(); return r; }; }
  if (XX.atmo) XX.atmo.tintAt = () => A.tint();
  XX.tick.push(Object.assign(dt => A.tick(dt), { label: 'demon:air' }));
  XX.onReady(() => { try { A.init(); const f = () => A.fx(); f.label = 'demon:air'; XX.drawFxLate.push(f); } catch (e) { XX.logErr('demon:air', e); A.pM = A.pS = null; } }, 'demon:air');
})();
