// 32-stones.js — boulders with an eroded surface, loose stones on paths, banks and at the foot of cliffs, and the plants that live on
// the ledges of the cliff skin (31-cliff.js). Shapes only: position, size and collision of every engine rock stay as they are. docs/modules/terra.md
const XX = window.XX, XT = window.XT_SRC;
if (!XX || !XT || !XX.cliff) return;
const C = XX.cliff, on = () => C.live(), qs = () => qName === 'low' ? 'med' : qName;      // 物件材質 decides whether (31-cliff.js), 畫質 how far
const prg = {}; const prog = (k, v, f) => prg[k] || (prg[k] = program(v, f, 'xt-' + k));

// ------------------------------------------------------------------ boulders (engine drawRocks asks XT_rocks once per call)
const RK_FS = `${XT.LIB}
in vec3 vPos;in vec3 vN;in vec3 vCol;in vec2 vK;in float vSeed;in float vC;out vec4 o;
@CRACK@
void main(){vec3 P=vPos,N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=normalize(uCam-P);float d=distance(P,uCam);vec3 gm=grassBase(P.xz,.5,.4);
 float gh=P.y-hgt(P.xz);float cav=clamp(-vC*.9,0.,1.)*.62;
 XMat m=xtRock(P,N,d,vec4(cav,smoothstep(.5,.9,vK.x)*.35,fract(vSeed*7.3)*.8,.4),vSeed,gm);
 float flash=max(vCol.r/(.66+vSeed*.08),1.);
 float dirt=1.-smoothstep(.02,.30,gh+(vnoise(P.xz*4.)-.5)*.16);m.alb=mix(m.alb,vec3(.33,.28,.21)*(.5+.8*m.h),dirt*.75);m.rough=mix(m.rough,.95,dirt);
 float damp=1.-smoothstep(.0,.35,P.y-uWO.y-(vnoise(P.xz*.9)-.5)*.2);damp*=step(P.y-uWO.y,1.);m.alb*=1.-.42*damp;m.rough=mix(m.rough,.35,damp*.8);
 {float cr;float ck=crackAt(P,N,cr);m.alb=mix(m.alb,m.alb*1.15+vec3(.05),cr*.7);m.alb*=1.-ck*.62;}
 m.ao*=mix(.45,1.,smoothstep(-.05,.45,gh))*(1.-.35*cav)*(.72+.28*smoothstep(-.7,.3,N.y));
 vec3 c=xmLight(m.alb*flash,m.n,V,P,m.rough,0.,m.ao,treeSh(P,N));o=vec4(fog(c,P),1.);}`;
let big = null, bigFor = null;
function erode(V, kind, seed) {   // unit space; only inward by up to 8 %, outward by up to 3 %, almost nothing on top (grass and feet stand there)
  const r = treeRng(seed ^ 0x5a17), o = [r() * 50, r() * 50, r() * 50], tilt = [(r() - .5) * .5, (r() - .5) * .5], nb = kind === 1 ? 5.5 : 3.6 + r() * 1.6;
  for (const p of V) {
    const l = Math.hypot(p[0], p[2]) || 1, L = Math.hypot(p[0], p[1], p[2]) || 1, a = Math.atan2(p[2], p[0]), side = clamp(l / L * 1.5 - .45, 0, 1), y = p[1] + p[0] * tilt[0] + p[2] * tilt[1];
    const wob = perlin(p[0] * 2.1 + o[0], p[2] * 2.1 + p[1] * 1.2 + o[1]), f = y * nb + wob * .55 + o[2], q = f - Math.floor(f), ledge = q < .16 ? 1 - q / .16 : q > .84 ? (q - .84) / .16 : 0;
    const fl = Math.abs(perlin(Math.cos(a) * 3.4 + o[1], Math.sin(a) * 3.4 + p[1] * .45 + o[0])), run = sstep(.16, .0, fl), pit = sstep(.18, .5, perlin(p[0] * 5.2 + o[2] + p[1] * 3., p[2] * 5.2 - p[1] * 4.1 + o[0]));
    let k = -(.055 * ledge * ledge * (.5 + .5 * sstep(-.3, .3, wob + .1)) + .062 * run * sstep(-.3, .1, p[1]) + .035 * pit) * side - .012 * pit + .028 * wob * side; k += .012 * perlin(p[0] * 9 + o[0], p[2] * 9 + p[1] * 8 + o[2]);
    p[0] += p[0] / L * k; p[1] += p[1] / L * k * .5; p[2] += p[2] / L * k;
  }
}
window.XT_rocks = function () {
  if (!on() || !ROCK.vars.length) return null;
  if (bigFor !== ROCK.vars) {   // near LOD with four times the triangles; the far LOD is the engine's own
    if (big) for (const v of big) { gl.deleteVertexArray(v.vao); for (const b of v.own) gl.deleteBuffer(b); }
    const nC = S.rkCuts; big = ROCK.vars.map((v, i) => {
      const m = buildRockVariant(v.kind, 1301 + i * 7919, nC + (i % 3) - 1, S.rkBev, 180, 4, erode), vao = gl.createVertexArray(); gl.bindVertexArray(vao); const own = [m.pos, m.nrm, m.kk, m.curv].map(a => buf(new Float32Array(a)));
      attr(0, own[0], 3); attr(1, own[1], 3); attr(2, own[2], 2); attr(6, own[3], 1); attr(3, v.inst, 4, 44, 0, 1); attr(4, v.inst, 4, 44, 16, 1); attr(5, v.inst, 3, 44, 32, 1); gl.bindVertexArray(null);
      return { vao, inst: v.inst, count: m.count, kind: v.kind, lo: v.lo, own };
    }); bigFor = ROCK.vars;
  }
  return { vars: big, prog: prog('rock', SRC.rockVS, rockFS()) };
};
const rockFS = () => RK_FS.replace('@CRACK@', () => SRC.rockFS.slice(SRC.rockFS.indexOf('uniform vec4 uHits'), SRC.rockFS.indexOf('uniform float uRkG4')));
C.late.push(() => [SRC.rockVS, rockFS()], () => [ST_VS, ST_FS], () => [PL_VS, PL_FS]);

// ------------------------------------------------------------------ loose stones
// One unit mesh per kind, instanced. Cells of 2 m decide once what lies in them (seeded by position), so nothing moves when the camera returns.
const ST_VS = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 iA;layout(location=3) in vec4 iB;uniform float uFar;out vec3 vPos;out vec3 vN;out vec2 vS;
void main(){float c=cos(iB.w),s=sin(iB.w);mat2 R=mat2(c,-s,s,c);float g=1.-smoothstep(uFar*.78,uFar,distance(iA.xz,uCam.xz)+iB.y*8.*.0);vec3 p=aP*vec3(iA.w,iB.x,iB.y)*g;p.xz=R*p.xz;vec3 n=aN/vec3(iA.w,iB.x,iB.y);n.xz=R*n.xz;
 float t=iB.z*6.-3.;vPos=iA.xyz+p;vN=normalize(n);vS=vec2(iB.z,aP.y);gl_Position=uVP*vec4(vPos,1.);}`;
const ST_FS = `${XT.LIB}
in vec3 vPos;in vec3 vN;in vec2 vS;out vec4 o;
void main(){vec3 P=vPos,N=normalize(vN),V=normalize(uCam-P);float d=distance(P,uCam),h=fract(vS.x*17.3);
 XMat m=xmTri(ROCK_KARST,P*vec3(1.)+vS.x*31.,N,.8,d);vec3 b=mix(vec3(.40,.405,.40),vec3(.60,.575,.52),fract(vS.x*7.7));b=mix(b,vec3(.50,.40,.30),step(.84,h)*.7);m.alb=b*clamp(m.alb/vec3(.447),.35,1.6);
 float g=1.-smoothstep(-.25,.25,vS.y+(vnoise(P.xz*19.)-.5)*.35);m.alb=mix(m.alb,vec3(.34,.285,.215),g*.7);m.alb=mix(m.alb,vec3(.23,.27,.12)*(.5+m.h),smoothstep(.5,.75,vnoise(P.xz*5.+vS.x*9.))*max(N.y,0.)*step(h,.4)*.8);
 {float mz=xwMoz(P.xz);m.alb=mix(m.alb,vec3(dot(m.alb,vec3(.3,.5,.2)))*vec3(.50,.48,.53),mz);}m.ao*=mix(.42,1.,smoothstep(-.35,.45,vS.y));float wy=P.y-uWO.y,wet=1.-smoothstep(.0,.22,wy);m.alb*=1.-.4*wet;m.rough=mix(m.rough,.3,wet*.8);
 o=vec4(fog(xmLight(m.alb,m.n,V,P,m.rough,0.,m.ao,treeSh1(P,N)),P),1.);}`;
const LS = { far: { med: 20, high: 36, ultra: 84 }, cap: 3000, max: 9000, kinds: null, cells: new Map(), n: [0, 0, 0], cx: 1e9, cz: 1e9, low: null };
C.stones = LS;
function stoneMesh(seed, sub, flat) {   // small water-worn / broken stone
  const ic = icosphere(sub), r = treeRng(seed), o = [r() * 9, r() * 9, r() * 9], P = [], pl = []; for (let i = 0; i < 5; i++) { const a = r() * 6.28, y = r() * 1.6 - .6; pl.push([...V3.norm([Math.cos(a), y, Math.sin(a)]), .62 + r() * .22]); }
  const V = ic.v.map(v => { const k = 1 + .22 * perlin(v[0] * 1.3 + o[0], v[1] * 1.3 + v[2] * .9 + o[1]) + .08 * perlin(v[2] * 3.1 + o[2], v[0] * 3.1 - v[1] * 2.1); const p = [v[0] * k, v[1] * k, v[2] * k]; for (const n of pl) { const e = p[0] * n[0] + p[1] * n[1] + p[2] * n[2] - n[3]; if (e > 0) for (let q = 0; q < 3; q++) p[q] -= n[q] * e * flat; } return p; });
  const Nn = V.map(() => [0, 0, 0]), I = []; for (const f of ic.f) { const a = V[f[0]], b = V[f[1]], c = V[f[2]], n = V3.cross(V3.sub(b, a), V3.sub(c, a)); for (const k of f) for (let q = 0; q < 3; q++) Nn[k][q] += n[q]; I.push(...f); }
  V.forEach((p, i) => { P.push(...p, ...V3.norm(Nn[i])); }); const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = buf(new Float32Array(P)); attr(0, b, 3, 24, 0); attr(1, b, 3, 24, 12); const data = new Float32Array(LS.max * 8), ib = buf(data, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); attr(2, ib, 4, 32, 0, 1); attr(3, ib, 4, 32, 16, 1); buf(new Uint16Array(I), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return { vao, ib, data, count: I.length };
}
const hs = (a, b, c) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function cell(i, j, low) {
  const out = [], x0 = i * 2, z0 = j * 2, Q = XX.qingming, W = XX.world, x = x0 + 1, z = z0 + 1; const y = hAt(x, z), wy = low ? WO.y : 0; if (!isFinite(y) || y < wy - 1.2 || (!low && y < XW_CY + 6)) return out;
  let waste = false; if (low) { const k = (Math.max(0, Math.min(N - 1, Math.round((z - WO.z + HALF) / 2))) * N + Math.max(0, Math.min(N - 1, Math.round((x - WO.x + HALF) / 2)))) * 4, P = WO.P; waste = !!P && WO.M[k + 3] < 107 && P[k + 3] > 150 && Math.max(P[k], P[k + 1], P[k + 2]) - Math.min(P[k], P[k + 1], P[k + 2]) < P[k + 3] * .11; }   // grey paint: the quarry
  if (!low && (x < -366 || x > 366) && XX.rsite && XX.rsite.realmAt) { const D = XX.rsite.realmAt(x, z); if (D && D.bare) return out; }   // 祕境裡鋪了石板的場地
  if (low && XX.mz && XX.mz.paved && XX.mz.paved(x, z)) return out;   // 魔宗城寨鋪了石板的路與場地：階上不散石子
  if (low && XX.qzFortL && XX.qzFortL.near(x, z) < 1) return out;   // 鎮河水寨：掃過的院子、石階、台地
  if (low && !waste && Q.occupied(x, z)) return out; const inT = !low && W.town && W.town.isTown && W.town.isTown(x, z);
  const sl = (a, b) => { const gx = (hAt(a + 1, b) - hAt(a - 1, b)) / 2, gz = (hAt(a, b + 1) - hAt(a, b - 1)) / 2; return Math.hypot(gx, gz); }, g = sl(x, z);
  const zf = low && XX.ziyunFoot && XX.ziyunFoot.mask(WO.x - x, z - WO.z) > .1; if (zf && g > .95) return out;   // [ziyunfoot] cut walls without a skin: nothing may cling to them
  let rd = 99, tr = 1; if (low) { const v = Q.road ? Q.road(x, z) : 99; rd = (v == null ? 99 : v) + RHW; } else { const v = roadFG(x, z); rd = v[0]; tr = v[1] > 1.0004 ? 1 : 0; }
  // how many and how large
  const bank = y - wy < 1. && (low || W.isWater(x, z) || W.isWater(x + 3, z) || W.isWater(x - 3, z) || W.isWater(x, z + 3) || W.isWater(x, z - 3)) ? 1 : 0; let foot = 0, rim = 0; if (g < 1.3) for (const [a, b] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) { const h = hAt(x + a, z + b); if (h > y + 4.5) foot = 1; else if (h < y - 4.5) rim = 1; }
  const p1 = hs(i, j, 5); let n = 0, s0 = .03, s1 = .09;
  if (inT) return out; if (waste) { if (g < .1 || g > 1.6) return out; const q = hs(i >> 1, j >> 1, 3); n = q < .3 ? 16 : q < .65 ? 6 : 1; s0 = .035; s1 = q < .3 ? .40 : q < .65 ? .16 : .75; } else if (foot) { n = 9; s0 = .05; s1 = .24; } else if (rim && !low && rd > RHW + 1.5) { n = 5; s0 = .05; s1 = .42; } else if (bank) { n = 7; s0 = .05; s1 = .20; } else if (rd < RHW + 1.5 && rd > RHW - .5) { n = tr ? 6 : 3; s0 = .03; s1 = .11; } else if (rd <= RHW - .5) { if (!tr) return out; n = p1 < .55 ? 3 : 1; s0 = .025; s1 = .06; } else if (g > .55) { n = p1 < .5 ? 4 : 1; s0 = .06; s1 = g > 1.7 ? .5 : .22; } else if (p1 < .10) { n = 3; s0 = .05; s1 = .2; }
  for (let k = 0; k < n; k++) {
    const a = hs(i, j, k * 7 + 11), b = hs(j, i, k * 7 + 13), c = hs(i + k * 31, j, 17), px = x0 + a * 2, pz = z0 + b * 2; if (!low && rd < RHW + 1.4 && !tr && roadFG(px, pz)[0] < RHW + .1) continue; const s = s0 + (s1 - s0) * c * c * c * (waste ? c * c : 1), py = hAt(px, pz), gl2 = sl(px, pz); if (gl2 > (zf ? 1.1 : 3)) continue;
    const sy = Math.min(s * (.45 + .4 * hs(k, i, j + 3)), .25); let sd = hs(i, k, j + 9); if (waste) sd = (Math.floor(sd * 17) + .45 + .35 * a) / 17.3;   // freshly broken: no moss, no brown ones
    out.push(px, py + sy * (s < .07 ? .05 : .22) - gl2 * s * .3, pz, s, sy, s * (.7 + .3 * a), sd, c * 40 % 6.28);
  } return out;
}
function stones(refl) {
  if (refl || !on()) return; const far = LS.far[qs()] || 36, low = WO.low, c = S.cam.pos; if (!low && c[1] < XW_CY) return;
  if (!LS.kinds) LS.kinds = [stoneMesh(71, 0, .5), stoneMesh(913, 1, .8), stoneMesh(4401, 2, .9)];   // far or tiny, middle, near and large
  if (LS.low !== low) { LS.cells.clear(); LS.low = low; LS.cx = 1e9; }
  if (Math.hypot(c[0] - LS.cx, c[2] - LS.cz) > 2.5) {
    LS.cx = c[0]; LS.cz = c[2]; LS.n = [0, 0, 0]; const R = Math.ceil(far / 2), ci = Math.floor(c[0] / 2), cj = Math.floor(c[2] / 2); let made = 0, miss = false; const ul = XX.ultra(), cap = ul ? LS.max : LS.cap, d0 = ul ? 640 : 260, d1 = ul ? 190 : 75;
    for (let j = cj - R; j <= cj + R; j++) for (let i = ci - R; i <= ci + R; i++) {
      if ((i - ci) * (i - ci) + (j - cj) * (j - cj) > R * R) continue; const k = i + ',' + j; let e = LS.cells.get(k); if (!e) { if (made > 700) { miss = true; continue; } made++; LS.cells.set(k, e = cell(i, j, low)); }
      for (let q = 0; q < e.length; q += 8) { const D = Math.hypot(e[q] - c[0], e[q + 2] - c[2]) / Math.max(e[q + 3], .03), v = D > d0 ? 0 : D > d1 ? 1 : 2, M = LS.kinds[v]; if (LS.n[v] >= cap) continue; const o = LS.n[v]++ * 8; for (let t = 0; t < 8; t++) M.data[o + t] = e[q + t]; }
    }
    if (miss) LS.cx = 1e9; if (LS.cells.size > (ul ? 16000 : 9000)) { LS.cells.clear(); }
    LS.kinds.forEach((M, v) => { if (!LS.n[v]) return; gl.bindBuffer(gl.ARRAY_BUFFER, M.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, M.data, 0, LS.n[v] * 8); });
  }
  const p = prog('stone', ST_VS, ST_FS); gl.useProgram(p); setCommon(p); gl.uniform1f(p.u('uFar'), far); gl.enable(gl.CULL_FACE);
  LS.kinds.forEach((M, v) => { if (!LS.n[v]) return; gl.bindVertexArray(M.vao); gl.drawElementsInstanced(gl.TRIANGLES, M.count, gl.UNSIGNED_SHORT, 0, LS.n[v]); stats.draws++; }); gl.disable(gl.CULL_FACE);
}
stones.label = 'terra:stones';
let sdp = null;
XX.drawShadow.push(function stoneShadow(c) { if (c.low || c.i > 0 || !on() || qs() === 'med' || !LS.kinds) return; sdp = sdp || XX.depthProg(ST_VS, 'stoneShadow'); gl.useProgram(sdp); setCommon(sdp); gl.uniform1f(sdp.u('uFar'), LS.far[qs()] || 36); for (const v of [2]) if (LS.n[v]) { gl.bindVertexArray(LS.kinds[v].vao); gl.drawElementsInstanced(gl.TRIANGLES, LS.kinds[v].count, gl.UNSIGNED_SHORT, 0, LS.n[v]); stats.draws++; } });

// ------------------------------------------------------------------ plants on the ledges
// Real leaves, no alpha: one mesh of clumps ordered so that a prefix of the index buffer is a sparser plant. The instances of a chunk are static.
const PL_VS = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aC;layout(location=3) in vec4 iA;layout(location=4) in vec4 iB;uniform float uK;out vec3 vPos;out vec3 vN;out vec3 vC;out float vS;
void main(){float t=iB.w,s=(.55+.95*fract(t*13.7))*(t>1.?1.:1.);float c=cos(t*41.),z=sin(t*41.);mat2 R=mat2(c,-z,z,c);vec3 q=aC+(aP-aC)*uK;vec3 p=q*s;p.xz=R*p.xz;vec3 n=aN;n.xz=R*n.xz;p+=iB.xyz*(p.y*.35);
 float w=sin(uTime*1.7+iA.x*.7+iA.z*.5+aP.y*2.)*.035*p.y;p.xz+=uWind.xy*w;vPos=iA.xyz+p-iB.xyz*.12;vN=normalize(n+iB.xyz*.5);vC=vec3(aP.y,fract(t*7.3),length(aC));vS=t;gl_Position=uVP*vec4(vPos,1.);}`;
const PL_FS = `${XT.LIB}
in vec3 vPos;in vec3 vN;in vec3 vC;in float vS;out vec4 o;
void main(){vec3 P=vPos,N=normalize(vN),V=normalize(uCam-P);if(dot(N,V)<0.)N=normalize(N-1.4*V*dot(N,V));vec3 a=mix(vec3(.17,.265,.12),vec3(.30,.37,.165),vC.y);a=mix(a,vec3(.40,.385,.20),step(.86,vC.y)*.6);a*=.80+.35*clamp(vC.x,0.,1.);
 float ao=.42+.58*smoothstep(.0,.75,vC.x);vec3 c=xmLightT(a,N,V,P,.62,ao,treeSh1(P,N),a*vec3(.95,1.05,.5));c=fog(c,P);if(!LOWW)c=mix(c,uXAMist,smoothstep(XW_CY+7.,XW_CY-10.,P.y));o=vec4(c,1.);}`;
let plant = null;
function plantMesh() {   // low shrub with arching grass round its foot
  const r = treeRng(5511), P = [], I = []; const leaf = (c, d, up, L, w, n) => { const s = V3.norm(V3.cross(d, up)), b = P.length / 9, m = [0, 1, 2].map(k => c[k] + d[k] * L * .45 + up[k] * L * .06), e = [0, 1, 2].map(k => c[k] + d[k] * L); const pt = (p, nn) => P.push(...p, ...nn, ...c); pt(c, n); pt(m.map((v, k) => v + s[k] * w), n); pt(m.map((v, k) => v - s[k] * w), n); pt(e, n); I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); };
  const sets = []; for (let i = 0; i < 150; i++) sets.push(i);
  for (const i of sets) {
    if (i % 3 === 0) { const a = r() * 6.283, el = .5 + r() * .7, d = V3.norm([Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]), c = [Math.cos(a) * .12 * r(), 0, Math.sin(a) * .12 * r()], L = .35 + .4 * r(); leaf(c, d, [0, 1, 0], L, .018 + .012 * r(), V3.norm([d[0] * .3, 1, d[2] * .3])); }
    else { const a = r() * 6.283, y = r() * 1.7 - .55, q = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y))), rr = .32 + .16 * r(), c = [Math.cos(a) * q * rr * 1.25, .38 + y * .33, Math.sin(a) * q * rr * 1.25], n = V3.norm([c[0], (c[1] - .25) * 1.2, c[2]]), a2 = r() * 6.283, d = V3.norm([n[0] * .8 + Math.cos(a2) * .8, n[1] * .6 + r() * .7 - .3, n[2] * .8 + Math.sin(a2) * .8]); leaf(c, d, n, .15 + .1 * r(), .045 + .025 * r(), n); }
  }
  const vb = buf(new Float32Array(P)), ib = buf(new Uint16Array(I), gl.ELEMENT_ARRAY_BUFFER); return { vb, ib, n: I.length };
}
function plantVao(c) { const v = gl.createVertexArray(); gl.bindVertexArray(v); attr(0, plant.vb, 3, 36, 0); attr(1, plant.vb, 3, 36, 12); attr(2, plant.vb, 3, 36, 24); const n = c.pl.length / 7, d = new Float32Array(n * 8); for (let i = 0; i < n; i++) { const o = i * 8, q = i * 7; d[o] = c.pl[q]; d[o + 1] = c.pl[q + 1]; d[o + 2] = c.pl[q + 2]; d[o + 4] = c.pl[q + 3]; d[o + 5] = c.pl[q + 4]; d[o + 6] = c.pl[q + 5]; d[o + 7] = Math.min(c.pl[q + 6], .999); } c.pb = buf(d); attr(3, c.pb, 4, 32, 0, 1); attr(4, c.pb, 4, 32, 16, 1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, plant.ib); gl.bindVertexArray(null); c.pv = v; c.pn = n; }
function plants(refl) {
  if (refl || !on() || !C.plants || !C.skin) return; const w = C.worlds[WO.low ? 1 : 0]; if (!w) return; if (!plant) plant = plantMesh(); const gq = GQ.q('grass'); if (gq === 'low') return; const k = gq === 'med' ? .6 : gq === 'ultra' ? 2.6 : 1, D = [17 * k, 44 * k, 190 * k]; let p = null; C.stats.plants = 0;
  for (const c of w.map.values()) {
    if (c.l !== 2 || c.st !== 3 || !c.pl) continue; const cp = S.cam.pos, dx = Math.max(c.x0 - cp[0], 0, cp[0] - c.x0 - c.s), dz = Math.max(c.z0 - cp[2], 0, cp[2] - c.z0 - c.s), dy = Math.max(c.y0 - cp[1], 0, cp[1] - c.y1), d = Math.hypot(dx, dy, dz); if (d > D[2] || !boxVisible(c.x0 - 1, c.y0 - 1, c.z0 - 1, c.x0 + c.s + 1, c.y1 + 1, c.z0 + c.s + 1)) continue;
    if (!p) { p = prog('plant', PL_VS, PL_FS); gl.useProgram(p); setCommon(p); } if (!c.pv) { if (WO.low && XX.mz) XX.mz.thin(c); plantVao(c); } const f = d < D[0] ? 1 : d < D[1] ? .24 : .06; gl.uniform1f(p.u('uK'), f === 1 ? 1 : f > .2 ? 1.85 : 3.6); gl.bindVertexArray(c.pv); gl.drawElementsInstanced(gl.TRIANGLES, Math.floor(plant.n * f / 6) * 6, gl.UNSIGNED_SHORT, 0, c.pn); stats.draws++; C.stats.plants += c.pn;
  }
}
plants.label = 'terra:plants';
C.dropPlants = c => { if (c.pv) { gl.deleteVertexArray(c.pv); gl.deleteBuffer(c.pb); c.pv = null; } };
XX.draw.push(stones, plants);
