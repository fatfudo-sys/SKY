// 61-dummy.js — the training dummy 木人樁 of 60-combat.js (dummies / drawDummies): a turned trunk with straw matting and rope, three arms and a bent leg
// through mortises, cross sleepers with wedges. About 1.8 m tall; the hit volume (r .5, h 1.8) stays in 60-combat.js.
// API: XX.dummyModel() → { vs, fs, vao, n }; uniforms xdM (matrix), xdF (hit flash 0..1), xdZ (frozen 0..1)
const XX = window.XX; if (!XX || !XX.game || !window.XM_GLSL) return;
const TAU = Math.PI * 2;
const VS = `layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aDir; layout(location=3) in vec4 aUv; uniform mat4 xdM; out vec3 vW; out vec3 vN; out vec3 vG; out vec4 vU;
void main(){vec4 w=xdM*vec4(aPos,1.); vW=w.xyz; mat3 R=mat3(xdM); vN=R*aNor; vG=R*aDir; vU=aUv; gl_Position=uVP*w;}`;
const FS = `${window.XM_GLSL}
in vec3 vW; in vec3 vN; in vec3 vG; in vec4 vU; out vec4 o; uniform float xdF; uniform float xdZ;
void main(){ if(vW.y<uClipY)discard; vec3 V=normalize(uCam-vW),N=normalize(vN),B=normalize(vG-N*dot(vG,N)),T=cross(B,N); float d=distance(uCam,vW),ao=vU.w; xmEye=V;
 bool rope=vU.z>.5; int L=rope?THATCH:WOOD_BEAM; XMat m=xmUV(L,vU.xy/XM_SD[L].x,N,T,B,d);
 float n=vnoise(vU.xy*vec2(9.,2.3)+vU.z*7.),wr=smoothstep(.35,.75,n)*(1.-abs(vU.z));                                  // hands have polished the wood unevenly
 vec3 c=rope?vec3(.47,.39,.25):mix(vec3(.30,.225,.158),vec3(.41,.315,.225),wr);
 m.alb=xmTint(m,L,c); float ck=abs(vnoise(vec2(vU.x*13.,vU.y*.9+3.))-.5),cr=rope?0.:smoothstep(.035,.008,ck)*step(.5,vnoise(vU.xy*vec2(3.,1.4)+11.)); m.alb*=1.-.62*cr; m.ao*=1.-.5*cr; m.rough=mix(m.rough,.52,wr*.6);
 m.alb*=mix(.62,1.,smoothstep(.0,.35,vU.w)); vec3 q=mix(m.alb,vec3(.60,.75,.86)*(.7+.4*m.h),xdZ*.8);
 vec3 k=xmLight(q,m.n,V,vW,mix(m.rough,.25,xdZ*.7),0.,m.ao*ao,treeSh(vW,N)); k=mix(k,vec3(1.,.95,.9),xdF); o=vec4(fog(k,vW),1.);}`;
XX.dummyModel = () => {
  const v = [], P = (p, n, g, u, w, m, ao) => v.push(p[0], p[1], p[2], n[0], n[1], n[2], g[0], g[1], g[2], u, w, m, ao);
  // turned piece along a → b; pr: [t metres from a, radius, material, ao]
  const lathe = (a, b, pr, seg) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l], h = Math.abs(g[1]) > .8 ? [1, 0, 0] : [0, 1, 0];
    let ux = h[1] * g[2] - h[2] * g[1], uy = h[2] * g[0] - h[0] * g[2], uz = h[0] * g[1] - h[1] * g[0]; const q = Math.hypot(ux, uy, uz); ux /= q; uy /= q; uz /= q; const w = [g[1] * uz - g[2] * uy, g[2] * ux - g[0] * uz, g[0] * uy - g[1] * ux];
    const at = (k, i, r, nr, nt) => { const c = Math.cos(i / seg * TAU), s = Math.sin(i / seg * TAU), e = [ux * c + w[0] * s, uy * c + w[1] * s, uz * c + w[2] * s]; P([a[0] + g[0] * k[0] + e[0] * r, a[1] + g[1] * k[0] + e[1] * r, a[2] + g[2] * k[0] + e[2] * r], [e[0] * nr + g[0] * nt, e[1] * nr + g[1] * nt, e[2] * nr + g[2] * nt], g, i / seg * TAU * Math.max(pr[1][1], .05), k[0], k[2] || 0, k[3] == null ? 1 : k[3]); };
    const N = []; for (let j = 0; j < pr.length - 1; j++) { const dt = pr[j + 1][0] - pr[j][0], dr = pr[j + 1][1] - pr[j][1], n = Math.hypot(dt, dr) || 1; N.push([dt / n, -dr / n]); }
    const nm = (j, k) => { const a = N[j], b = N[k]; if (!b || a[0] * b[0] + a[1] * b[1] < .72) return a; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };      // soft where the profile bends gently
    for (let j = 0; j < pr.length - 1; j++) { const A = pr[j], B = pr[j + 1]; if (A[1] + B[1] < 1e-4) continue; const p = nm(j, j - 1), q = nm(j, j + 1);
      for (let i = 0; i < seg; i++) { at(A, i, A[1], p[0], p[1]); at(A, i + 1, A[1], p[0], p[1]); at(B, i + 1, B[1], q[0], q[1]); at(A, i, A[1], p[0], p[1]); at(B, i + 1, B[1], q[0], q[1]); at(B, i, B[1], q[0], q[1]); } }
  };
  const box = (cx, y, cz, w, h, d, yaw) => { const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0), e = .012, X = w / 2, Z = d / 2, W = p => [cx + p[0] * c + p[2] * s, y + p[1], cz - p[0] * s + p[2] * c], D = n => [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c], g = D(w > d ? [1, 0, 0] : [0, 0, 1]);
    const f = (q, n) => { const m = q.map(W), nn = D(n), U = p => w > d ? [n[1] ? p[2] : p[1], p[0]] : [n[1] ? p[0] : p[1], p[2]]; for (const i of [0, 1, 2, 0, 2, 3]) { const t = U(q[i]); P(m[i], nn, g, t[0], t[1], 0, .35 + .65 * Math.min(1, q[i][1] / h)); } }, r = Math.SQRT1_2;
    f([[-X, 0, Z], [X, 0, Z], [X, h - e, Z], [-X, h - e, Z]], [0, 0, 1]); f([[X, 0, -Z], [-X, 0, -Z], [-X, h - e, -Z], [X, h - e, -Z]], [0, 0, -1]); f([[X, 0, Z], [X, 0, -Z], [X, h - e, -Z], [X, h - e, Z]], [1, 0, 0]); f([[-X, 0, -Z], [-X, 0, Z], [-X, h - e, Z], [-X, h - e, -Z]], [-1, 0, 0]);
    f([[-X + e, h, Z - e], [X - e, h, Z - e], [X - e, h, -Z + e], [-X + e, h, -Z + e]], [0, 1, 0]); f([[-X, h - e, Z], [X, h - e, Z], [X - e, h, Z - e], [-X + e, h, Z - e]], [0, r, r]); f([[X, h - e, -Z], [-X, h - e, -Z], [-X + e, h, -Z + e], [X - e, h, -Z + e]], [0, r, -r]); f([[X, h - e, Z], [X, h - e, -Z], [X - e, h, -Z + e], [X - e, h, Z - e]], [r, r, 0]); f([[-X, h - e, -Z], [-X, h - e, Z], [-X + e, h, Z - e], [-X + e, h, -Z + e]], [-r, r, 0]); };
  const trunk = [[0, .150, 0, .4], [.14, .150, 0, .5], [.20, .146], [.52, .142, 0, .95], [.555, .142, 0, .6]];
  for (let i = 0; i < 9; i++) { const y = .56 + i * .030; trunk.push([y, .150, 1, .45], [y + .009, .166, 1, 1], [y + .021, .166, 1, 1], [y + .030, .150, 1, .45]); }                                  // rope round the belly
  trunk.push([.835, .142, 0, .6], [.90, .141], [1.22, .139, 0, .9], [1.235, .139, 0, .5]); for (let i = 0; i < 4; i++) { const y = 1.24 + i * .028; trunk.push([y, .147, 1, .45], [y + .008, .160, 1, 1], [y + .020, .160, 1, 1], [y + .028, .147, 1, .45]); }
  trunk.push([1.36, .138, 0, .6], [1.42, .137], [1.50, .136, 0, .8], [1.525, .112, 0, .5], [1.555, .110, 0, .5], [1.585, .138, 0, .85], [1.65, .150], [1.72, .140], [1.775, .105], [1.80, .05], [1.805, 0]);     // neck and head
  lathe([0, 0, 0], [0, 1.8, 0], trunk, 22);
  const arm = (a, b, r) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); lathe(a, b, [[0, r * .95, 0, .4], [.12, r, 0, .45], [.17, r * 1.02, 0, .9], [l * .62, r * .90], [l - .02, r * .66], [l - .004, r * .5], [l, 0]], 12); };
  arm([.035, 1.335, 0], [.21, 1.36, .50], .036); arm([-.035, 1.375, 0], [-.21, 1.40, .50], .036); arm([0, .985, -.02], [.02, .985, .50], .036);
  for (const [x, y] of [[.035, 1.335], [-.035, 1.375], [0, .985]]) lathe([x, y, 0], [x * .2, y, -.21], [[0, .03], [.12, .03, 0, .5], [.205, .027], [.21, 0]], 8);                                             // tenon ends at the back
  arm([0, .60, 0], [0, .47, .34], .048); lathe([0, .485, .325], [0, .06, .43], [[-.03, 0, 0, .8], [-.022, .034], [.0, .047], [.25, .041], [.42, .036, 0, .6], [.43, 0]], 12);                                 // the leg
  box(0, .05, 0, .92, .11, .14, 0); box(0, .045, 0, .14, .11, .92, 0); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; lathe([Math.sin(a) * .36, .09, Math.cos(a) * .36], [Math.sin(a) * .13, .40, Math.cos(a) * .13], [[0, .032, 0, .6], [.20, .032], [.386, .030, 0, .55]], 8); }     // sleepers and struts
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const vb = buf(new Float32Array(v)); attr(0, vb, 3, 52, 0); attr(1, vb, 3, 52, 12); attr(2, vb, 3, 52, 24); attr(3, vb, 4, 52, 36); gl.bindVertexArray(null);
  return { vs: VS, fs: FS, vao, n: v.length / 13 };
};
