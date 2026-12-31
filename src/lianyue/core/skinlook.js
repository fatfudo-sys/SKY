// 主角、其他玩家與精緻人物的肌膚、頭髮、眼睛：半寫實柔光。光的算式在 core/skinlight.js，這裡是臉上的凹處與亮面（lkMap）、頭髮、眼睛。
// 臉、頸的 hook（parts/head.js、parts/head_kit.js）算出 lk* 這幾個量，toon.js 的 KIND_SKIN／KIND_HAIR 再用它們上色。說明見 docs/modules/skinlook.md。
// uLook 1 是現在的畫法；0 是以前的卡通著色，只留給 XX.skinLook('old') 拍對照圖。LK_LITE（低畫質）少查一次陰影。
import { SKIN_GLSL } from './skinlight.js';
import { DETAIL } from './detail.js';
/** 填進 //LITE 的一行，建立材質時照當時的畫質決定 */
export const lookLite = () => (DETAIL.on && DETAIL.tap === 1 ? '#define LK_LITE' : '');
export const LOOK_GLSL = /* glsl */`
//LITE
uniform float uLook, uLkMark; float lkFace = 0., lkAO = 1., lkHair = 1., lkSpec = 0., lkT = 0., lkA = -1., lkRim = 1., lkSd = 1., lkSun = 1.; vec4 lkOver = vec4(0.);
float lkG(float d, float s){ return exp(-d*d/(2.*s*s)); }
/*<SL*/${SKIN_GLSL}
/** 這個人站在日光裡還是別人的影子裡：沿著光往外半公尺再查，自己的頭髮與臉不算 */
float lkScene(vec3 p){ return mix(1., smoothstep(.15,.85, hostShadow(p + uLightDir*.55, uLightDir)), uShadowOn); }
/** 頭髮與身體用的：低畫質不再查，直接用手上的陰影 */
float lkBody(vec3 p, float raw){
 #ifdef LK_LITE
  return raw;
 #else
  return lkScene(p);
 #endif
}
/** 臉上每一點的凹處、亮面。p 頭部座標（眼高 1.525）；side 向光側；T、ang 受光門檻角與光的角度；F 眼 x(mm)、口裂 y、鼻尖 y、鼻翼 x(mm)；lip 嘴半寬、上唇、下唇(mm)；hs 離髮際(m) */
void lkMap(vec3 p, float side, vec3 lh, float T, float ang, vec4 F, vec3 lip, float hs, float vf, float hair){
  float x = p.x*1000., ax = abs(x), sx = x*side, y = (p.y-1.525)*1000., ny = (p.y-F.z)*1000., my = (p.y-F.y)*1000., ex = ax-F.x, a = 0.;
  lkFace = clamp(vf,0.,1.); lkSd = side; lkA = ang; lkT = T - max(ang, .20*smoothstep(0.,.22,abs(lh.x))); lkHair = hair;
  if (vf < -.5) { a = .66*smoothstep(-132.,-86.,y)*smoothstep(-52.,-70.,y)*smoothstep(-.050,.0,p.z); lkAO = 1.-a; return; }   // 下顎底下的頸
  a += .22*lkG(ex+16.,7.)*lkG(y-9.,8.) + .13*lkG(ex+1.,15.)*lkG(y-17.,4.5);                                // 眼窩內側、眉骨下
  a += .42*smoothstep(1.,.15,length(vec2(ax/12.5,(ny+14.5)/(ny > -14.5 ? 4.5 : 9.))));                       // 鼻底
  a += .26*lkG(ax-F.w-1.2,2.4)*lkG(ny+6.,5.5);                                                             // 鼻翼溝
  a += .30*lkG(my+lip.z+3.8,2.3)*smoothstep(16.,4.,ax) + .20*lkG(ax-lip.x-.5,2.6)*lkG(my,2.4);             // 唇下、嘴角
  a += .20*smoothstep(-26.,0.,hs*1000.) + .22*smoothstep(-9.,0.,hs*1000.);                                                                 // 髮根
  lkAO = 1.-min(a,.62)*lkFace;
  lkSpec = lkFace*(1.0*lkG(sx-1.3,2.6)*lkG(ny+.5,3.2) + .26*lkG(sx-1.2,2.4)*smoothstep(3.,10.,ny)*smoothstep(33.,20.,ny) + .85*lkG(sx-1.6,4.6)*lkG(my+lip.z*.52,1.1) + .30*lkG(ax-F.x-3.,10.)*lkG(y+13.,6.));
}
/** 肌膚：base 膚色（含妝），sh 陰影貼圖 */
vec3 lkSkin(vec3 base, vec3 N, vec3 V, vec3 L, float sh){
  float fk = lkFace, d = mix(dot(N,L), clamp(lkT*1.9,-1.,1.), fk*.62), bk = max(smoothstep(.40,.60,lkA)*fk, 1.-lkSun);
  float F = dot(N, normalize(uHeadF*.80 + vec3(0.,.62,0.) + uHeadR*(lkSd*.42)));   // 背光或站在影子裡：改由前上方的天光塑形
  // 凹處同時少收日光：下巴的影、鼻底、髮根才壓得住
  return skinLit(base, N, V, L, d - (1.-lkAO)*.8, mix(sh, lkHair, fk)*lkSun, lkAO, lkSpec, (.80 + .30*F)*(1. + .16*bk));
}
/** 頭髮：天光去掉給皮膚的那層暖色，銀髮才是銀的；ex 是髮型自己畫的高光，化開成柔的一片 */
vec3 lkHairC(vec3 base, vec3 N, vec3 V, vec3 L, vec3 T, float ao, float ndv, inout vec3 ex){
  float h = dot(N,L); vec3 am = mix(uLkGnd*.7, uLkSky, smoothstep(-.9,.9,N.y))*vec3(.90,1.01,1.09), k = uLkKey*lkSun;
  float th = dot(T, normalize(L+V+vec3(0.,.35,0.))), an = sqrt(max(0.,1.-th*th)), oc = smoothstep(.10,.85,ao);
  ex = ex*.38*mix(uLkSky*1.4,vec3(1.),.4) + (k*.10*smoothstep(-.1,.7,h)+uLkSky*.030)*vec3(.86,.95,1.12)*pow(an,42.)*oc + uLkSky*.05*pow(1.-ndv,3.)*oc;
  return base*(am*mix(.55,1.,oc) + k*smoothstep(-.45,.75,h)*mix(.6,1.,oc));
}
/** 眼睛與眉睫受的光（眼睛是另一種材質，直接給倍率）：lid 上瞼投下的影 0..1 */
vec3 lkEyeL(vec3 L, float lid){
  float f = smoothstep(-.30,.40, dot(L,uHeadF)+.12);
  return (mix(uLkGnd,uLkSky,.68)*mix(1.,.62,lid) + uLkKey*(f*lkSun*mix(.92,.28,lid))) * mix(vec3(1.),vec3(.96,.93,.95),lid);
}
/*SL>*/`;
/** 臉的 hook 最後接這一段。F、LIP 由兩種頭各自給 */
export const lookFace = (P, F, LIP) => `
  if (uLook > .5) { lkSun = lkScene(vW); float fz = smoothstep(1.524,1.540,${P}.y)*(1.-isS); vec2 fr = fk*fz > .01 ? mix(vec2(1.,0.), lkFringe(${P}, lh), fz) : vec2(1.,0.); lkMap(${P}, side, lh, faceT(fp), ang, ${F}, ${LIP}, hs, vFace, fr.x); lkAO *= 1.-.20*fr.y;
    if (vFace > 1.5) lkOver = vec4(lkEyeL(L, .6), 1.); }`;
/** 眼睛、眉睫的 hook 最後接這一段；lid 是上瞼影的式子 */
export const lookEye = (lid, more = '') => ` if (uLook > .5) { lkSun = lkScene(vW); lkOver = vec4(lkEyeL(L, ${lid}), 1.); ${more} }`;
