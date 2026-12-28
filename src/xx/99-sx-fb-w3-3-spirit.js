// 99-sx-fb-w3-3-spirit.js — 萬魂幡靈：打不死，也不用打。血傀散開之後，洞頂垂下一面破幡，幡上全是人臉。
//   · 沒有血條。黑的地方會有手伸下來抓（先亮圈，1.2 秒）；站在點著的燈旁邊 TU.safe 公尺內抓不到。
//   · 每隔一陣哭一聲，冷風先纏住一盞燈，2.6 秒後把它吹熄；站在那盞燈旁邊護著，它就不會滅。
//   · 八盞燈都亮了，還有最後幾聲：風挑離你近的燈吹，護住了就算過一聲；滅了就再點起來，過了的不用重來。
//   · 最後一聲過去，八盞燈還一起亮著就結束：哭聲停了，「……天亮了嗎？」，整個洞變暖，臉一張一張散成螢火，往洞頂的縫飄上去。
//   · 前面兩層點過的燈每三盞先替你亮一盞（最多六盞）；在這裡倒下三次以後，兩聲哭之間隔得更久。
//   另外負責：三位首領的聲音（全部現算，沒有音檔）、地上的鞭圈／拳影／落石記號、螢火。說明：docs/modules/fuben-boss.md
const XX = window.XX, MD = XX && XX.modi, O = XX && XX.wbBoss, FI = MD && MD.fires; if (!O || !FI) return;
const P = S.player, C = XX.combat, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, rnd = Math.random, { fx, burst, toast, snd, shake, mote, hint, clamp, lerp, COLD } = O.kit, sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const TU = Object.assign(O.tune, { safe: 5.2, last: [2, 3, 3], lastGap: 1.1, lastR: 10.5, guard: 3.4, cry: [13, 11, 9.5], cryWind: 2.6, grab: [3.8, 3.2, 2.8], grabWind: 1.2, grabR: 1.9, ease: 1.6, easeAt: 3, gather: 4.2, dawn: 8.6 });
const IDS = [...'abcdefgh'].map(c => 'b5' + c), FIRST = [0, 4, 2, 6, 1, 5], AX = 0, AZ = 40, TOP = 11;
const lampsOn = () => IDS.reduce((n, id) => n + (FI.is(id) ? 1 : 0), 0); O.lampsOn = lampsOn; O.gift = () => min(6, FI.count() / 3 | 0);
const CRY = ['「好冷……」', '「有人嗎……」', '「我想回家。」', '「娘，這裡好黑啊。」', '「我想回家看看，門口的桃花。」'], CALM = ['「……是燈嗎？」', '「看得見了。」', '「原來你也在這裡。」', '「我記得我叫什麼了。」', '「灶上還溫著粥吧。」', '「桃花……該開了。」', '「不冷了。」', '「……」'];

// ================= 這一段的進行 =================
let Q = null; O.spirit = () => Q; const wantStage = T => T && T.F.dun.id === 'wangu' && T.F.f === 2 && T.done.has('b5') && !T.won;
const K = T => T.keep.wb = T.keep.wb && typeof T.keep.wb === 'object' ? T.keep.wb : { n: 0 };
function start(T) { const n = O.gift(); Q = { st: 'gather', t: 0, cry: null, cT: 3.2, gT: 4, last: -1, hands: [], n0: n, was: 0, m: 0, line: 0, fade: 0, seen: false }; snd('wail', T.s.x, T.s.z + AZ, 1); XX.ui.banner && XX.ui.banner('萬魂幡靈', '牠們不是來打你的，只是太黑了'); }
const lampAt = id => FI.get(id), near = (x, z, r) => IDS.some(id => { const f = lampAt(id); return f && FI.is(id) && hyp(f.x - x, f.z - z) < r; });
function stop() { if (Q) for (const h of Q.hands) h.dead = true; Q = null; }
function tick(dt, T) {
  if (T.won) { if (!T.wbLit) { T.wbLit = 1; for (const id of IDS) if (!FI.is(id)) FI.set(id, true, { quick: true }); if (!Q) Q = { st: 'gone', t: 0, hands: [], m: 1, fade: 1, was: 8 }; } if (Q) Q.t += dt; return; }
  if (!wantStage(T) || T.dead) { if (Q) stop(); return; } const x = P.x - T.s.x, z = P.z - T.s.z; if (!Q) { if (hyp(x - AX, z - AZ) < 14.4 && (T.wbWait = (T.wbWait || 0) + dt) > 2.4) { T.wbWait = 0; start(T); } return; }
  const cx = T.s.x + AX, cz = T.s.z + AZ, dif = T.dif, n = lampsOn(); Q.t += dt; Q.m += (n / 8 * .75 - Q.m) * min(1, dt * .8);
  if (Q.st === 'gather') { Q.fade = sst(0, 3.4, Q.t); Q.gifts = Q.gifts || 0; if (Q.gifts < Q.n0 && Q.t > 1.4 + Q.gifts * .38) { FI.set(IDS[FIRST[Q.gifts++]], true); if (Q.gifts === 1) toast('一路上點的燈，照到這裡來了。'); } if (Q.t > TU.gather && Q.gifts >= Q.n0) { Q.st = 'cry'; Q.t = 0; hint('spirit', '別打。把祭壇一圈的八盞燈都點起來。'); } return; }
  if (Q.st === 'cry') {
    if (n !== Q.was) { if (n >= 8) Q.cT = min(Q.cT, 1.6); if (n > Q.was && Q.seen) { toast(CALM[clamp(n - 1, 0, 7)]); snd('calm', cx, cz, .5 + n * .06); } Q.was = n; } Q.seen = true;
    if (n >= 8 && Q.last < 0) { Q.last = K(T).n >= TU.easeAt ? 1 : TU.last[dif]; Q.cT = min(Q.cT, 1.6); toast('八盞都亮了。牠們還要再哭幾聲，別讓燈滅。'); }
    if (n >= 8 && Q.last === 0 && !Q.cry) { Q.st = 'dawn'; Q.t = 0; if (Q.cry) Q.cry = null; for (const h of Q.hands) h.back = .001; FI.warmTo(1, 7); snd('dawn', cx, cz); shake(.12, cx, cz); return; }
    // 一聲哭，滅一盞燈
    const ease = K(T).n >= TU.easeAt ? TU.ease : 1; if (!Q.cry) { if ((Q.cT -= dt) <= 0 && n > 0) { const L = IDS.filter(id => FI.is(id)), far = L.filter(id => { const f = lampAt(id), d = hyp(f.x - P.x, f.z - P.z); return d > TU.guard && (n < 8 || d < TU.lastR); }), id = (far.length ? far : L)[rnd() * (far.length || L.length) | 0], f = lampAt(id); Q.cry = { id, f, t: 0 }; toast(CRY[Q.line++ % CRY.length]); snd('wail', f.x, f.z, 1.05 - n * .09); hint('cry', '冷風纏住了一盞燈。站到它旁邊，就護得住。'); } else if (Q.cT <= 0) Q.cT = 1; }
    else { const c = Q.cry; c.t += dt; if (rnd() < dt * 24) mote(c.f.x + (rnd() - .5) * 1.4, c.f.y + rnd() * 1.2, c.f.z + (rnd() - .5) * 1.4, 0, .9, 0, [.45, .82, 1], .05, 5, .8); if (!FI.is(c.id)) { Q.cry = null; Q.cT = 4; } else if (c.t >= TU.cryWind) { if (hyp(c.f.x - P.x, c.f.z - P.z) <= TU.guard && Math.abs(P.y - T.s.y) < 40) { toast('你擋在風前面。燈晃了一下，沒有滅。'); burst(c.f.x, c.f.y, c.f.z, .9, 'fire', .7); snd('hold', c.f.x, c.f.z); O.stat.held++; if (n >= 8 && Q.last > 0) Q.last--; } else { FI.set(c.id, false); snd('puff', c.f.x, c.f.z); O.stat.out++; } Q.cry = null; Q.cT = Q.last > 0 && lampsOn() >= 8 ? TU.lastGap : TU.cry[dif] * ease * (.9 + rnd() * .2); } }
    // 黑的地方伸手來抓
    if ((Q.gT -= dt) <= 0) { Q.gT = TU.grab[dif] * (K(T).n >= TU.easeAt ? 1.25 : 1) * (.9 + rnd() * .25); if (!near(P.x, P.z, TU.safe)) { const N = 1 + (dif > 0 && n > 3 ? 1 : 0); for (let i = 0; i < N; i++) { const a = rnd() * TAU, r = i ? 3 + rnd() * 1.5 : 0; reach(T, P.x + sin(a) * r, P.z + cos(a) * r); } } }
  }
  if (Q.st === 'dawn') { Q.m = min(1, Q.m + dt * .35); if (Q.t > 3 && !Q.said) { Q.said = 1; XX.ui.banner && XX.ui.banner('「……天亮了嗎？」', ''); snd('ask', cx, cz); } Q.fade = 1; if (Q.t > TU.dawn) { Q.st = 'gone'; Q.t = 0; T.wbLit = 1; MD.finish(null); } }
}
function reach(T, x, z) { const y = MD.ground(x, z), w = max(TU.grabWind, MD.DIF[T.dif].warn), h = { x, y, z, t: 0, w, back: 0, a: rnd() * TAU, s: rnd() }; Q.hands.push(h); h.tel = fx('telegraph', { shape: 'circle', x, z, y, r: TU.grabR, dur: w, element: 'ice' }); snd('reach', x, z); O.stat.grabs++; hint('grab', '手只從黑的地方伸下來。站在點著的燈旁邊，牠們就不碰你。'); }
function hands(dt, T) { if (!Q) return; for (let i = Q.hands.length - 1; i >= 0; i--) { const h = Q.hands[i]; h.t += dt; if (h.back) { h.back += dt * 1.4; if (h.back > 1) Q.hands.splice(i, 1); continue; } if (h.t >= h.w) { h.back = .001; if (T.dead || Q.st !== 'cry') continue; const hit = hyp(P.x - h.x, P.z - h.z) < TU.grabR + .25 && Math.abs(P.y - h.y) < 3; if (hit && !near(P.x, P.z, TU.safe)) { O.stat.caught++; C.enemyStrike({ shape: 'circle', x: P.x, z: P.z, y: P.y, r: 1.1, delay: .01, quiet: true, element: 'ice', dmg: MD.bigDmg(0, 'ice'), kb: 0, from: { x: h.x, z: h.z } }); snd('grip', h.x, h.z); } else if (hit) for (let j = 0; j < 8; j++) mote(h.x + (rnd() - .5), h.y + 1 + rnd(), h.z + (rnd() - .5), 0, 1.2, 0, [1, .8, .5], .05, 5, 1); } } }
O.stat = { grabs: 0, caught: 0, out: 0, held: 0 };

// ================= 畫 =================
const COM = `float h1(float n){return fract(sin(n*127.1)*43758.5453);}
`;
const SVS = `layout(location=0) in vec2 aQ;layout(location=1) in vec4 aI;layout(location=2) in vec4 aK;out vec2 vQ;flat out vec4 vK;out vec3 vW;flat out float vS;
void main(){vec3 c=aI.xyz,p;vQ=aQ;vK=aK;vS=aI.w;if(aK.x>1.5&&aK.x<6.5){p=c+vec3(aQ.x,0.,aQ.y)*aI.w;p+=normalize(uCam-p)*.03;}else{vec3 d=normalize(uCam-c);vec3 r=normalize(vec3(d.z,0.,-d.x)+1e-5),u=cross(d,r);p=c+(r*aQ.x-0.*u)*aI.w+u*aQ.y*aI.w*(aK.x<.5?1.32:1.);}vW=p;gl_Position=uVP*vec4(p,1.);}`;
// 臉：只有輪廓、眉眼與嘴。b 從 0（哭著）到 1（睡著一樣平靜）
const SFS = COM + `in vec2 vQ;flat in vec4 vK;in vec3 vW;flat in float vS;out vec4 o;
float el(vec2 p,vec2 r){return (length(p/r)-1.)*min(r.x,r.y);}
vec4 face(vec2 q,float a,float m,float s){q.y*=1.32;float k=h1(s),old=step(.62,k),kid=step(k,.22),w=mix(.60,.70,kid)+.05*h1(s+3.),aa=fwidth(q.x)*1.5+.004;vec2 p=q;p.x*=1.+.16*smoothstep(0.,-1.,p.y)*(1.-kid);
 float hd=el(p-vec2(0.,.02),vec2(w,mix(.92,.80,kid))),hair=el(q-vec2(0.,.20),vec2(w+.17,mix(.98,.84,kid))-.02*sin(q.x*30.)*step(.3,q.y));float bun=min(el(q-vec2(0.,1.12),vec2(.20,.17)),1.);if(k>.40&&k<.62)hair=min(hair,bun);if(kid>.5)hair=min(hair,min(el(q-vec2(.42,.92),vec2(.17)),el(q-vec2(-.42,.92),vec2(.17))));
 float line=smoothstep(.0,.10,-hd+.0)*smoothstep(-.05,.35,p.y-.44-.10*cos(p.x*4.));float fc=1.-smoothstep(-aa,aa,hd),hr=1.-smoothstep(-aa,aa+.05,hair);
 float ay=abs(q.x),es=mix(.255,.265,kid),lid=.09+(1.-m)*(.05-.16*(ay-es));vec2 e=vec2(ay-es,q.y-lid);float open=mix(.062,.012,smoothstep(.15,.75,m)),eye=1.-smoothstep(0.,aa*1.4,el(e+vec2(0.,mix(0.,-.05,m)*(e.x*e.x*30.-.3)),vec2(.135,open)));
 float sock=exp(-dot(e/vec2(.23,.20),e/vec2(.23,.20))*1.6),brow=1.-smoothstep(.018,.018+aa*1.5,abs(q.y-.30-(1.-m)*(.10-.42*(ay-.16))+.9*(ay-.26)*(ay-.26))+.10*step(.40,ay)+.10*step(ay,.12));
 float mo=el(q-vec2(0.,-.43-1.6*q.x*q.x*(1.-m)),vec2(mix(.10,.15,m),mix(.050,.012,smoothstep(.1,.7,m))+.022*sin(uTime*1.3+s*40.)*(1.-m))),mb=q.x*q.x*mix(-1.2,1.1,m);float mouth=1.-smoothstep(0.,aa*1.4,m>.55?abs(q.y+.42-mb)-.012+step(.16,ay):mo);
 float nose=exp(-pow((q.x-.05)*13.,2.))*smoothstep(-.20,-.10,q.y)*smoothstep(.18,-.10,q.y),chk=exp(-pow((ay-.36)*5.,2.)-pow((q.y+.18)*4.,2.));
 float beard=old*(1.-smoothstep(-aa,.06,el(q-vec2(0.,-.74),vec2(.42-.30*smoothstep(-.62,-1.2,q.y),.46))))*smoothstep(-.40,-.56,q.y-.9*q.x*q.x+.03*sin(q.x*40.+s*9.));
 vec3 cold=vec3(.40,.50,.56),warm=vec3(1.02,.74,.47),sk=mix(cold,warm,m);float sh=.62+.38*smoothstep(-.9,.7,q.y+q.x*.45)-.42*sock*(1.-.6*m)+.12*chk*m;vec3 c=sk*sh;c*=1.-.40*nose;c=mix(c,sk*.10,max(eye*(1.-.35*m),mouth*.9));c=mix(c,sk*.28,brow*.8);
 float tear=(1.-m)*exp(-pow((ay-es-.03)*26.,2.))*smoothstep(-.45,.02,q.y)*step(q.y,.04)*(.5+.5*sin(q.y*22.+uTime*3.+s*20.));c+=cold*tear*.7;
 c=mix(c,mix(vec3(.10,.12,.15),vec3(.22,.13,.08),m),line*fc);c=mix(c,mix(vec3(.30,.37,.41),vec3(.80,.63,.44),m)*(.78+.22*sin(q.x*70.+q.y*9.)*smoothstep(-.5,-.7,q.y)),beard*.9);float al=max(fc,beard);c=mix(mix(vec3(.055,.068,.085),vec3(.16,.095,.06),m)*(1.+.9*sin(q.x*38.+q.y*6.)*.5)+.42*sk*smoothstep(.075,.0,abs(hair)),c,al);al=max(al,hr*.92);
 float dn=vnoise(q*2.3+vec2(s*17.,-uTime*.25));al*=smoothstep(-1.12,-.80+.3*dn,q.y+.12*(1.-abs(q.x)));return vec4(c,al*a);}
void main(){vec2 q=vQ;float k=vK.x,a=vK.y,b=vK.z,s=vK.w,r=length(q);o=vec4(0.);
 if(k<.5){vec4 f=face(q,1.,b,s);float d=smoothstep(a*1.25-.25,a*1.25,vnoise(q*3.1+s*11.)*.7+.3*(q.y*.5+.5));f.a*=1.-d;vec3 g=mix(vec3(.10,.17,.21),vec3(.42,.24,.10),b)*exp(-r*r*2.4)*.55*a;o=vec4(f.rgb*f.a*1.15+g*(1.-f.a),f.a);}
 else if(k<1.5){float g=exp(-r*r*7.)*(1.-smoothstep(.8,1.,r)),c=1.-smoothstep(.05,.16,r);vec3 h=mix(vec3(.75,1.,.52),vec3(1.,.72,.34),b);o=vec4(h*(g*.75+c*2.4)*a,0.);}
 else if(k<2.5){float in0=b,w=.10/vS*2.,e1=1.-smoothstep(0.,w,abs(r-1.+w)),e0=1.-smoothstep(0.,w*.8,abs(r-in0)),band=step(in0,r)*step(r,1.),f=in0+(1.-in0)*a,fl=band*step(r,f),sp=.5+.5*sin(atan(q.y,q.x)*14.-r*9.-uTime*5.);vec3 c=vec3(1.,.44,.16)*(band*.16+fl*(.22+.16*sp)+e1*1.1)+vec3(.55,1.,.82)*(e0*1.0+(1.-step(in0,r))*.07);o=vec4(c*(.75+.25*smoothstep(0.,.1,a)),band*.35);}
 else if(k<3.5){float f=1.-smoothstep(.55,1.,r);o=vec4(vec3(1.,.42,.14)*(1.-smoothstep(0.,.045,abs(r-.94)))*.9*b,f*.78*a);}
 else if(k<4.5){float n=vnoise(q*4.+vec2(s*9.,uTime*.4)),f=(1.-smoothstep(.5,1.,r+n*.25));o=vec4(vec3(.62,.54,.40)*f*(.10+.35*a)+vec3(1.,.42,.14)*(1.-smoothstep(0.,.05,abs(r-.95)))*.8,f*.35*a);}
 else if(k<5.5){float e=1.-smoothstep(0.,.035,abs(r-.965)),d=.55+.45*step(.35,fract(atan(q.y,q.x)*8./3.14159+uTime*.05));o=vec4(vec3(1.,.62,.26)*(e*.55*d+.055*(1.-smoothstep(.2,1.,r)))*a,0.);}
 else if(k<6.5){float p=fract(uTime*.8),e=(1.-smoothstep(0.,.08,abs(r-1.+p*.8)))*(1.-p)+(1.-smoothstep(0.,.05,abs(r-.94)));o=vec4(vec3(.35,.78,1.)*e*a*.9,0.);}
 if(max(o.a,max(o.r,max(o.g,o.b)))<.003)discard;}`;
// 布與手：一條從 A 到 B 的帶子，寬 w，朝著鏡頭。kind 0 幡面 1 手臂 2 飄帶 3 冷風
const RVS = `layout(location=0) in vec2 aQ;layout(location=1) in vec4 aA;layout(location=2) in vec4 aB;layout(location=3) in vec4 aK;out vec2 vQ;flat out vec4 vK;flat out float vL;
void main(){float v=aQ.y,s=aK.y,k=aK.x;vec3 d=aB.xyz-aA.xyz;float L=length(d);vec3 p=aA.xyz+d*v;vec3 sd=normalize(vec3(sin(s*9.),0.,cos(s*7.))+1e-4);float t=uTime;
 if(k<.5)p+=vec3(sin(t*.55+v*2.6)*.35*v,0.,cos(t*.47+v*2.1)*.35*v)*v;else if(k<1.5)p+=sd*sin(v*3.14159)*(.9+.35*sin(t*.9+s*20.))*L*.09+sd.zyx*sin(v*6.3+t*1.3+s*9.)*.12*(1.-v);else if(k<2.5)p+=sd*(sin(v*4.2+t*.8+s*17.)*.55*v+sin(v*8.+t*1.5+s*5.)*.16*v)+vec3(0.,-.9*sin(v*3.14159),0.);else p+=sd*sin(v*5.-t*4.+s*11.)*.35*sin(v*3.14159);
 vec3 e=normalize(uCam-p),r=normalize(cross(normalize(d+vec3(0.,.001,0.)),e));if(k<.5)r=normalize(vec3(uCam.z-aA.z,0.,-(uCam.x-aA.x))+1e-5);p+=r*aQ.x*aA.w;vQ=aQ;vK=aK;vL=L/aA.w;gl_Position=uVP*vec4(p,1.);}`;
const RFS = COM + `in vec2 vQ;flat in vec4 vK;flat in float vL;out vec4 o;
float sg(vec2 p,vec2 a,vec2 b,float r0,float r1){vec2 d=b-a;float h=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*h)-mix(r0,r1,h);}
void main(){float k=vK.x,s=vK.y,a=vK.z,m=vK.w;vec2 q=vQ;o=vec4(0.);
 if(k<.5){float fo=sin(q.x*13.+sin(q.y*3.+uTime*.6)*1.3+uTime*.3)*.5+.5,hang=.80+.16*vnoise(vec2(q.x*4.+3.,2.))+.10*vnoise(vec2(q.x*17.,5.)),al=(1.-smoothstep(hang-.03,hang,q.y))*smoothstep(1.,.985-.05*vnoise(vec2(q.y*9.,s)),abs(q.x));float slit=smoothstep(.55,.62,q.y)*(1.-smoothstep(.0,.035,abs(abs(q.x)-.36-.03*sin(q.y*20.))));al*=1.-slit;
  float hole=smoothstep(.71,.76,vnoise(vec2(q.x*5.,q.y*9.)+s*7.))*smoothstep(.25,.5,q.y);al*=1.-hole;vec3 c=mix(vec3(.070,.088,.105),vec3(.30,.185,.10),m)*(.55+.9*fo);float bd=(1.-smoothstep(.0,.012,abs(abs(q.x)-.90)))+(1.-smoothstep(0.,.006,abs(q.y-.075)));c+=mix(vec3(.16,.27,.30),vec3(.62,.40,.18),m)*clamp(bd,0.,1.)*.8;
  float rim=(1.-smoothstep(0.,.03,hang-q.y))+(1.-smoothstep(0.,.03,1.-abs(q.x)));c+=mix(vec3(.12,.22,.26),vec3(.6,.36,.16),m)*rim*.8;
  float bar=1.-smoothstep(.013,.017,abs(q.y-.022)+.004*sin(q.x*40.));c=mix(c,mix(vec3(.46,.47,.44),vec3(.95,.72,.46),m)*(1.2-abs(q.y-.018)*40.),bar);al=max(al,bar);al*=smoothstep(q.y*.8,q.y*.8+.2,a*1.05);o=vec4(c*al,al*.94);}
 else if(k<1.5){float y=(1.-q.y)*vL;vec2 p=vec2(q.x,y);float hv=2.35,ar=(abs(q.x)-mix(.17,.26,smoothstep(hv,vL,y)))*1.;ar=max(ar,1.15-y);float d=min(ar,sg(p,vec2(0.,1.75),vec2(0.,1.12),.27,.33));float cu=.10*sin(uTime*2.+s*30.);for(int i=0;i<4;i++){float f=float(i)-1.5;vec2 b=vec2(f*.20,1.10-.03*f*f),j=b+vec2(f*.10,-.46),t=j+vec2(f*.02-cu*f*.4,-.46+.06*abs(f));d=min(d,min(sg(p,b,j,.088,.072),sg(p,j,t,.070,.030)));}vec2 tb=vec2(.26,1.42),tj=vec2(.60,1.08);d=min(d,min(sg(p,tb,tj,.10,.075),sg(p,tj,vec2(.66,.72),.072,.03)));
  float aa=fwidth(d)+.01,al=1.-smoothstep(-aa,aa,d),fd=smoothstep(0.,.42,q.y);vec3 c=mix(vec3(.030,.042,.056),vec3(.20,.12,.07),m),rm=mix(vec3(.30,.55,.62),vec3(1.,.62,.28),m);c+=rm*smoothstep(-.10,-.01,d)*.85*(.35+.65*smoothstep(4.5,1.,y));float gl0=exp(-max(d,0.)*9.)*(1.-al)*.16;al*=fd*a;o=vec4(c*al+rm*gl0*fd*a,al*.95);}
 else if(k<2.5){float w=mix(.95,.35+.5*vnoise(vec2(q.y*5.,s*9.)),q.y),al=(1.-smoothstep(w-.12,w,abs(q.x)))*(1.-smoothstep(.86,1.,q.y))*smoothstep(0.,.06,q.y),fo=.5+.5*sin(q.x*5.+q.y*9.+uTime*.7+s*20.);vec3 c=mix(vec3(.075,.100,.120),vec3(.42,.26,.13),m)*(.5+fo)+mix(vec3(.10,.19,.22),vec3(.5,.3,.12),m)*smoothstep(w-.35,w-.08,abs(q.x))*.7;al*=a*.82;o=vec4(c*al,al);}
 else{float n=vnoise(vec2(q.x*2.+s*9.,q.y*7.-uTime*3.6)),e=exp(-q.x*q.x*4.5)*smoothstep(.25,.85,n)*smoothstep(0.,.1,q.y);o=vec4(vec3(.26,.62,.82)*e*a*1.1,e*a*.15);}
 if(max(o.a,max(o.r,max(o.g,o.b)))<.003)discard;}`;
(XX.warm = XX.warm || []).push(() => [[SVS, SFS], [RVS, RFS]]);
const NS = 260, NR = 48, IS = new Float32Array(NS * 8), IR = new Float32Array(NR * 12), SEGS = 18; let ps = null, pr = null, bs, br, vs, vr, bad = false, ns = 0, nr = 0;
const sp = (x, y, z, r, k, a, b, s) => { if (ns >= NS || !(a > .004)) return; const o = ns++ * 8; IS[o] = x; IS[o + 1] = y; IS[o + 2] = z; IS[o + 3] = r; IS[o + 4] = k; IS[o + 5] = a; IS[o + 6] = b; IS[o + 7] = s; };
const rb = (ax, ay, az, w, bx, by, bz, k, s, a, m) => { if (nr >= NR || !(a > .004)) return; const o = nr++ * 12; IR.set([ax, ay, az, w, bx, by, bz, 0, k, s, a, m], o); };
const H = i => { const v = sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
function init() { ps = program(SVS, SFS, 'wbSoul'); pr = program(RVS, RFS, 'wbCloth'); const q = buf(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1])), G = []; for (let i = 0; i < SEGS; i++) { const a = i / SEGS, b = (i + 1) / SEGS; G.push(-1, a, 1, a, 1, b, -1, a, 1, b, -1, b); } const g = buf(new Float32Array(G)); bs = buf(IS, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); br = buf(IR, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
  vs = gl.createVertexArray(); gl.bindVertexArray(vs); attr(0, q, 2, 8, 0); attr(1, bs, 4, 32, 0, 1); attr(2, bs, 4, 32, 16, 1); vr = gl.createVertexArray(); gl.bindVertexArray(vr); attr(0, g, 2, 8, 0); for (let i = 0; i < 3; i++) attr(1 + i, br, 4, 48, i * 16, 1); gl.bindVertexArray(null); }
function decals(now) { const D = O.show.decals; for (let i = D.length - 1; i >= 0; i--) { const d = D[i], u = clamp((now - d.t0) / (d.t1 - d.t0), 0, 1); if (d.dead || now > d.t1 + .06) { D.splice(i, 1); continue; }
  if (d.kind === 'ring') sp(d.x, d.y + .08, d.z, d.r1, 2, max(.02, u), d.r0 / d.r1, 0); else if (d.kind === 'shadow') { const k = u * u * (3 - 2 * u); sp(lerp(d.x, d.x1, k), d.y + .07, lerp(d.z, d.z1, k), d.r * (.55 + .45 * u), 3, .35 + .65 * u, u, 0); } else sp(d.x, d.y + .07, d.z, d.r, 4, .25 + .75 * u, 0, i); } }
function flies(s, k, now, q) { const n = q ? 70 : 180; for (let i = 0; i < n; i++) { const a = H(i) * TAU + now * (.03 + .05 * H(i + 7)), R = 1.5 + 13 * Math.sqrt(H(i + 40)), u = (H(i + 80) + now * (.018 + .02 * H(i + 90))) % 1, y = .4 + u * 17, w = R * (1 - .65 * sst(.55, 1, u)); sp(s.x + AX + sin(a) * w + sin(now * .7 + i) * .4, s.y - 5.6 + y, s.z + AZ + cos(a) * w + cos(now * .6 + i * 2) * .4, .15 + .13 * H(i + 5), 1, 1.5 * k * sst(0, .08, u) * (1 - sst(.85, 1, u)) * (.45 + .55 * sin(now * (1.2 + H(i)) + i * 9) ** 2), .25 + .75 * H(i + 60), 0); } }
function fill() {
  ns = nr = 0; const s = MD.live, T = MD.run; if (!s || !T || T.s !== s) return; const now = XX.enemySys.net.now(), q = S.q === 'low'; decals(now); if (!Q) return; const gx = s.x + AX, gz = s.z + AZ, gy = s.y - 5.6, cam = S.cam.pos, dawn = Q.st === 'dawn' ? sst(3.6, TU.dawn + .4, Q.t) : Q.st === 'gone' ? 1 : 0, m = Q.st === 'dawn' ? max(Q.m, sst(0, 2.6, Q.t)) : Q.m, A = Q.fade * (1 - dawn), t = now;
  if (dawn > 0) flies(s, dawn, now, q);
  // 點著的燈：地上一圈，圈裡抓不到
  if (Q.st === 'cry' || Q.st === 'gather') for (const id of IDS) { const f = lampAt(id); if (f && f.k > .05) sp(f.x, MD.ground(f.x, f.z) + .06, f.z, TU.safe, 5, f.k, 0, 0); } if (Q.cry) { const f = Q.cry.f; sp(f.x, MD.ground(f.x, f.z) + .07, f.z, TU.guard, 6, 1, 0, 0); }
  if (A > .004) {
    const ax = gx, az = gz + 1.5, ty = gy + TOP, dx = cam[0] - ax, dz = cam[2] - az, l = hyp(dx, dz) || 1, rx = dz / l, rz = -dx / l, fx0 = dx / l, fz0 = dz / l;
    rb(ax, ty, az, 3.5, ax, ty - 9.4, az, 0, .3, A, m);      // 幡面
    for (let i = 0; i < (q ? 6 : 12); i++) { const k = (i % 2 ? 1 : -1), u = H(i + 3), w = 3.3 + u * .4; rb(ax + rx * k * w * (i < 4 ? 1 : u), ty - (i < 4 ? 0 : .1), az + rz * k * w * (i < 4 ? 1 : u), .22 + .22 * H(i), ax + rx * k * (4 + 5.5 * H(i + 20)) + fx0 * (H(i + 9) - .5) * 6, ty - 3.6 - 5.4 * H(i + 30), az + rz * k * (4 + 5.5 * H(i + 20)) + fz0 * (H(i + 9) - .5) * 6, 2, H(i + 50), A, m); }
    // 洞頂垂下來的手：平時只是伸著，不碰人
    const nh = q ? 5 : 10; for (let i = 0; i < nh; i++) { const a = i / nh * TAU + .4 + t * .015, R = 6.5 + 5.5 * H(i + 13), ln = (3.4 + 3.2 * H(i + 21)) * (.86 + .14 * sin(t * .5 + i * 2)) * (1 - .75 * m); rb(gx + sin(a) * R * .8, gy + 16.5, gz + cos(a) * R * .8, .62, gx + sin(a) * R, gy + 13.2 - ln, gz + cos(a) * R, 1, H(i + 31), A * .9 * (1 - m * .6), m); }
    // 幡上的臉，與繞著幡飄的臉
    const big = 1.30 + .03 * sin(t * .6); sp(ax + fx0 * .35, ty - 2.75 + .1 * sin(t * .5), az + fz0 * .35, big, 0, A, m, .92); for (let i = 0; i < (q ? 12 : 22); i++) { const col = i % 4 - 1.5, row = i / 4 | 0, u = H(i + 200), x = col * 1.62 + (u - .5) * .7, y = 4.75 + row * .88 + (H(i + 210) - .5) * .5; sp(ax + rx * x + fx0 * .45, ty - y + .08 * sin(t * .8 + i), az + rz * x + fz0 * .45, .40 + .16 * H(i + 220), 0, A * sst(0, 1, (Q.fade * 2.2 - H(i + 230))) * (.80 + .2 * sin(t * .4 + i * 1.7)), clamp(m * 1.3 - .3 * H(i + 240), 0, 1), H(i + 250)); }
    const no = q ? 22 : 64; for (let i = 0; i < no; i++) { const a = H(i + 300) * TAU + t * (.05 + .05 * H(i + 310)) * (i % 2 ? 1 : -1), R = 5.2 + 6.6 * H(i + 320), y = 4.9 + 8.2 * H(i + 330) + .35 * sin(t * .4 + i); sp(gx + sin(a) * R, gy + y, gz + cos(a) * R, .32 + .34 * H(i + 340) ** 2, 0, A * sst(0, 1, Q.fade * 2 - H(i + 350)) * .85, clamp(m * 1.35 - .35 * H(i + 360), 0, 1), H(i + 370)); }
    if (Q.cry) { const f = Q.cry.f, k = min(1, Q.cry.t * 1.6); for (let i = 0; i < 3; i++) rb(ax, ty - 3.6, az, .7 + .4 * i, lerp(ax, f.x, k), lerp(ty - 3.6, f.y + .2, k), lerp(az, f.z, k), 3, .2 + i * .27, 1.1, 0); }
  }
  for (const h of Q.hands) { const u = h.back ? 1 - h.back : sst(0, h.w, h.t) * .82 + .18 * sst(h.w * .86, h.w, h.t), y0 = gy + 17, y1 = lerp(y0 - 2, h.y + .55, u); rb(h.x + sin(h.a) * 3.4, y0, h.z + cos(h.a) * 3.4, .92, h.x, y1, h.z, 1, h.s, min(1, h.t * 4) * (h.back ? 1 - h.back : 1), 0); }
}
function draw() {
  if (bad || !MD.live || !MD.run || MD.run.F.dun.id !== 'wangu' || !Q && !O.show.decals.length) return; try { if (!ps) init(); fill(); } catch (e) { bad = true; XX.logErr && XX.logErr('wbBoss.draw', e); return; } if (!ns && !nr) return;
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE);
  if (nr) { gl.bindBuffer(gl.ARRAY_BUFFER, br); gl.bufferSubData(gl.ARRAY_BUFFER, 0, IR, 0, nr * 12); gl.useProgram(pr); setCommon(pr); gl.bindVertexArray(vr); gl.drawArraysInstanced(gl.TRIANGLES, 0, SEGS * 6, nr); stats.draws++; if (stats.tris != null) stats.tris += nr * SEGS * 2; }
  if (ns) { gl.bindBuffer(gl.ARRAY_BUFFER, bs); gl.bufferSubData(gl.ARRAY_BUFFER, 0, IS, 0, ns * 8); gl.useProgram(ps); setCommon(ps); gl.bindVertexArray(vs); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, ns); stats.draws++; if (stats.tris != null) stats.tris += ns * 2; }
  gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
}
draw.label = 'wbBoss:draw'; draw.modi = true;

// ================= 聲音 =================
const NB = {}, noise = sec => { const k = sec + '@' + AC.sampleRate; if (NB[k]) return NB[k]; const b = AC.createBuffer(1, AC.sampleRate * sec | 0, AC.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = rnd() * 2 - 1; return NB[k] = b; };
const env = (g, t, a, p, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
const tone = (t, o, f0, f1, a, p, d, ty, vib) => { const s = AC.createOscillator(), g = AC.createGain(); s.type = ty || 'sine'; s.frequency.setValueAtTime(f0, t); if (f1 !== f0) s.frequency.exponentialRampToValueAtTime(f1, t + a + d); if (vib) { const l = AC.createOscillator(), h = AC.createGain(); l.frequency.value = 5.2; h.gain.value = f0 * vib; l.connect(h); h.connect(s.frequency); l.start(t); l.stop(t + a + d + .05); } env(g, t, a, p, d); s.connect(g); g.connect(o); s.start(t); s.stop(t + a + d + .05); };
const hiss = (t, o, f0, f1, q, a, p, d, ty) => { const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noise(2); s.loop = true; b.type = ty || 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, t, a, p, d); s.connect(b); b.connect(g); g.connect(o); s.start(t, rnd()); s.stop(t + a + d + .05); };
const clack = (t, o, p, k) => { for (const f of [620, 1130, 1890]) tone(t + rnd() * .006, o, f * k * (1 + rnd() * .06), f * k * .9, .002, p * .4, .05 + rnd() * .05, 'triangle'); hiss(t, o, 1500 * k, 700 * k, 2, .002, p * .5, .05); };
const flute = (t, o, f, p, d) => { tone(t, o, f * .97, f, .12, p, d, 'sine', .008); tone(t, o, f * 2, f * 2, .16, p * .22, d * .8, 'sine', .008); hiss(t, o, f * 2.1, f * 2, 9, .1, p * .5, d * .8); }, voice = (t, o, f, p, d) => { tone(t, o, f, f * .74, d * .25, p, d * .75, 'triangle', .022); tone(t, o, f * 2.02, f * 1.48, d * .3, p * .28, d * .6, 'sine', .03); hiss(t, o, f * 3, f * 2, 5, d * .3, p * .35, d * .6); };
const VOICE = {
  flute: [.8, 70, (t, o) => { flute(t, o, 523, .30, 1.0); flute(t + 1.05, o, 392, .32, 2.0); }], drip: [.5, 40, (t, o) => { const f = 900 + rnd() * 700; tone(t, o, f, f * 1.7, .003, .4, .07); tone(t + .11, o, f * .8, f * 1.3, .003, .14, .09); }],
  whirl: [.6, 45, (t, o) => { for (let i = 0; i < 4; i++) hiss(t + i * .3, o, 300 + i * 60, 900 + i * 140, 2.2, .12, .32 + i * .06, .18); }], crack: [.8, 50, (t, o) => { hiss(t, o, 700, 3400, 1.4, .05, .4, .09); hiss(t + .10, o, 4200, 1500, .8, .001, .8, .10); for (let i = 0; i < 4; i++) clack(t + .04 + i * .03, o, .16, 1.2); }],
  creak: [.7, 45, (t, o) => { for (let i = 0; i < 6; i++) clack(t + i * .12 + rnd() * .04, o, .14, .35 + rnd() * .15); tone(t, o, 62, 78, .3, .22, .6, 'sawtooth'); }], lift: [.6, 40, (t, o) => { hiss(t, o, 160, 420, 1.4, .5, .4, .5, 'lowpass'); clack(t + .2, o, .2, .6); }],
  heavy: [.9, 50, (t, o) => { hiss(t, o, 900, 160, .8, .02, .6, .35, 'lowpass'); tone(t, o, 88, 40, .01, .6, .4); }], split: [1, 55, (t, o) => { tone(t, o, 92, 28, .004, .9, .6); hiss(t, o, 1600, 140, .7, .004, .7, .7, 'lowpass'); for (let i = 0; i < 6; i++) clack(t + .06 + i * .05, o, .2, .5 + rnd() * .4); }],
  slam: [1, 60, (t, o) => { tone(t, o, 74, 25, .005, 1, .8); hiss(t, o, 700, 90, .7, .005, .7, .8, 'lowpass'); for (let i = 0; i < 6; i++) clack(t + .1 + i * .08 + rnd() * .04, o, .16, .35 + rnd() * .4); }], stone: [.8, 50, (t, o) => { tone(t, o, 120, 42, .004, .6, .3); for (let i = 0; i < 4; i++) clack(t + i * .05, o, .26, .45 + rnd() * .5); }],
  knee: [1, 60, (t, o) => { for (let i = 0; i < 10; i++) clack(t + i * .028, o, .30, .5 + rnd() * .7); tone(t, o, 150, 38, .003, .7, .5); }], rise: [.9, 70, (t, o) => { hiss(t, o, 90, 330, .8, 1.6, .6, 1.6, 'lowpass'); for (let i = 0; i < 22; i++) clack(t + .2 + i * .13 + rnd() * .05, o, .10 + i * .006, .3 + rnd() * .5); tone(t, o, 41, 55, 1.6, .5, 1.4); }],
  roar: [1, 80, (t, o) => { for (const f of [55, 82.5, 98]) tone(t, o, f, f * .8, .5, .32, 1.7, 'sawtooth', .02); hiss(t, o, 260, 110, 1.1, .4, .7, 1.6); }], snap: [.7, 45, (t, o) => { flute(t, o, 784, .16, .2); clack(t + .05, o, .2, 1); }],
  wail: [1, 90, (t, o) => { for (const [i, f] of [392, 311, 466, 349].entries()) voice(t + i * .22, o, f * (1 + rnd() * .03), .15, 2.0 + i * .2); hiss(t, o, 380, 240, 1.2, .9, .35, 1.8); }], puff: [.8, 50, (t, o) => { hiss(t, o, 1400, 220, .8, .02, .6, .5, 'lowpass'); voice(t + .1, o, 294, .08, 1.2); }], hold: [.8, 45, (t, o) => { tone(t, o, 392, 392, .02, .22, .8); tone(t + .12, o, 587, 587, .02, .18, 1); }],
  reach: [.6, 45, (t, o) => { hiss(t, o, 180, 620, 1.6, .9, .36, .4); voice(t, o, 220, .06, 1.2); }], grip: [.8, 40, (t, o) => { hiss(t, o, 900, 150, 1, .01, .6, .4, 'lowpass'); tone(t, o, 130, 60, .01, .5, .4); }], calm: [.8, 70, (t, o) => { flute(t, o, 392, .16, .7); flute(t + .5, o, 523, .16, 1.3); }],
  dawn: [1, 90, (t, o) => { hiss(t, o, 200, 520, .5, 2.4, .5, 4.6, 'lowpass'); for (const [i, f] of [196, 294, 392, 494, 587].entries()) tone(t + .8 + i * .55, o, f, f, 1.1, .10, 4 - i * .3, 'sine', .004); }], ask: [1, 80, (t, o) => { voice(t, o, 330, .08, 1.4); flute(t + 1.2, o, 392, .22, 1.0); flute(t + 2.2, o, 523, .24, 2.6); }], wind: [.5, 200, (t, o) => { hiss(t, o, 160, 420, .6, 2.6, .5, 3.4, 'lowpass'); }], sob: [.5, 120, (t, o) => { voice(t, o, 262 + rnd() * 120, .10, 2.4); if (rnd() < .5) voice(t + .8, o, 220 + rnd() * 90, .07, 2); }]
};
O.plays = {}; O.voices = VOICE; O.sound = (k, x, z, v) => { const q = VOICE[k]; O.plays[k] = (O.plays[k] || 0) + 1; if (!q || !S.sfx) return; const d = hyp(x - P.x, z - P.z), g = q[0] * (v == null ? 1 : v) * (d > q[1] ? 0 : (1 - d / q[1]) ** 1.5) * .5; if (!(g > .004)) return; try { AC = AC || new AudioContext(); if (AC.state !== 'running') return; const o = AC.createGain(); o.gain.value = g; o.connect(AC.destination); q[2](AC.currentTime + .01, o); setTimeout(() => { try { o.disconnect(); } catch (e) { /* 已經斷開 */ } }, 9000); } catch (e) { /* 沒有聲音裝置 */ } };      // eslint-disable-line no-global-assign
// 洞裡的底聲：水滴、骨笛兩個音、遠遠的哭聲；燈越多哭聲越少，走完只剩風
let aT = 3, fT = 9; function ambient(dt, T) { const w = T.won || Q && Q.st === 'dawn'; if ((aT -= dt) <= 0) { aT = w ? 5 : 2.2 + rnd() * 3.5; const a = rnd() * TAU, r = 5 + rnd() * 9; O.sound(w ? 'wind' : 'drip', P.x + sin(a) * r, P.z + cos(a) * r, w ? .8 : .5 + rnd() * .4); } if (w || (fT -= dt) > 0) return; const n = Q ? lampsOn() : 0; fT = Q ? 3.4 + n * 1.5 : 15 + rnd() * 14; const x = T.s.x + AX, z = T.s.z + AZ; if (Q || rnd() < .55 && T.done.has('b4')) O.sound('sob', x, z, Q ? .9 - n * .1 : .5); else if (!T.bossOn) O.sound('flute', x, z, .45); }

// ================= 掛上樓層 =================
XX.onReady(() => {
  XX.drawFx.push(draw); const F = MD.floor('wangu', 2), F0 = F.fire || {}, can0 = F0.can, st0 = F.status; let lastDeath = 0;
  MD.floor('wangu', 2, {
    fire: Object.assign({}, F0, { can: (f, T) => IDS.includes(f.id) ? !!(Q && Q.st === 'cry') : !can0 || can0(f, T) }),
    status: T => Q && (Q.st === 'cry' || Q.st === 'gather') ? lampsOn() >= 8 ? Q.cry ? '風來了，去護那盞燈' : '守住八盞燈' : '點起八盞燈・亮著 ' + lampsOn() + ' 盞' + (Q.cry ? '，有一盞快熄了' : '') : Q && Q.st === 'dawn' ? '天亮了' : wantStage(T) ? '回到祭壇去' : T.bossOn && T.bossOn.type === 'wb_titan' ? T.bossOn.knT > 0 ? '他跪下了，打胸口' : '打碎兩邊的膝盤' : T.bossOn && T.bossOn.type === 'wb_whip' ? '把兩個人拉開來打' : st0 ? st0(T) : '',
    tick: (dt, T) => { hands(dt, T); tick(dt, T); ambient(dt, T); }, enter: () => { stop(); O.stat = { grabs: 0, caught: 0, out: 0, held: 0 }; }, leave: stop, bossDown: (e, T) => { if (T.won && !Q) T.wbLit = 0; },
    fall: (T, why) => { if (why !== 'dead') return; if (Q && Q.st !== 'gone' && T.t !== lastDeath) { lastDeath = T.t; const k = K(T); k.n = Math.min(99, (k.n | 0) + 1); if (k.n === TU.easeAt) toast('哭聲好像也累了，隔得久了一些。'); } stop(); for (const id of IDS) if (FI.is(id)) FI.set(id, false, { quick: true }); T.wbWait = 0; }
  });
}, 'wbSpirit');
