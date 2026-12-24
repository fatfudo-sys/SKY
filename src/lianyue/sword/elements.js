// 五行與奇屬：名稱、顏色、相生相剋，以及劍身紋路的 GLSL。k 為著色器裡的代號（0 無相 1 金 2 木 3 水 4 火 5 土；6 冰 7 風 8 雷 9 禪 10 毒）。
export const ELEMENTS = {
  metal: { k: 1, name: '金', c: '#fff0c6', d: '#b3a068', ui: '#f1dfa6' },
  wood: { k: 2, name: '木', c: '#6dfb93', d: '#128a4c', ui: '#7fd99a' },
  water: { k: 3, name: '水', c: '#4db9ff', d: '#0f55c4', ui: '#6db8f2' },
  fire: { k: 4, name: '火', c: '#ff5a1e', d: '#c3140c', ui: '#f2734a' },
  earth: { k: 5, name: '土', c: '#d2841e', d: '#6b370c', ui: '#c9924a' },
  // 奇屬：各有自己的刻紋（PATTERN）；劍氣與光點借五行的動法（KM），只換顏色與節奏，著色器不必再長一倍
  ice: { k: 6, name: '冰', c: '#b9f1ff', d: '#3a8fc0', ui: '#a8e4f4' },
  wind: { k: 7, name: '風', c: '#8ff5cd', d: '#1f8f78', ui: '#9ee8c8' },
  lightning: { k: 8, name: '雷', c: '#b48cff', d: '#5a2bd0', ui: '#b99cf2' },
  holy_zen: { k: 9, name: '禪', c: '#ffe28a', d: '#c98a1e', ui: '#f4e3a0' },
  poison_yin: { k: 10, name: '毒', c: '#b6f03e', d: '#4c7a12', ui: '#9ed873' },
};
export const VOID = { k: 0, name: '無', c: '#c3c0ff', d: '#5a62b8', ui: '#d5d4f5' };
/** 雙屬性：相生（紋路交融流轉）或相剋（正面相抗，交界迸出電光） */
export const PAIRS = {
  'metal+water': ['霜刃', '生'], 'water+wood': ['蒼霖', '生'], 'fire+wood': ['燎原', '生'], 'earth+fire': ['熔岩', '生'], 'earth+metal': ['玄金', '生'],
  'metal+wood': ['斷林', '剋'], 'earth+wood': ['裂根', '剋'], 'earth+water': ['潮崩', '剋'], 'fire+water': ['蒸雲', '剋'], 'fire+metal': ['鎔鋒', '剋'],
  'fire+ice': ['冰火兩儀', '剋'], 'fire+lightning': ['天火', '生'], 'lightning+wind': ['風雷', '生'], 'holy_zen+poison_yin': ['善惡', '剋'],
};
/** 奇屬歸到哪一行（推算沒有專名的雙屬性是相生還是相剋） */
const KIN = { ice: 'water', wind: 'wood', lightning: 'fire', holy_zen: 'earth', poison_yin: 'wood' };
function pairOf(a, b) { const at = (x, y) => PAIRS[[x, y].sort().join('+')]; const p = at(a, b); if (p) return p; const x = KIN[a] || a, y = KIN[b] || b, q = x === y ? null : at(x, y); return [ELEMENTS[a].name + ELEMENTS[b].name, q ? q[1] : '生']; }
/** 清理屬性清單：去掉不存在與重複的，最多兩個 */
export const cleanElements = (a) => [...new Set((Array.isArray(a) ? a : a ? [a] : []).filter((e) => typeof e === 'string' && Object.hasOwn(ELEMENTS, e)))].slice(0, 2);
export function affinity(els) {
  const [a, b] = cleanElements(els); if (!a) return { name: '無相', kind: '無屬性' }; if (!b) return { name: ELEMENTS[a].name + '行', kind: '單屬性' };
  const [name, r] = pairOf(a, b); return { name, kind: r === '生' ? '雙屬性，相生' : '雙屬性，相剋', clash: r === '剋' };
}
export const NOISE = /* glsl */`
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h2(vec2 p){ return vec2(h1(p),h1(p+17.3)); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return ns(p)*.55+ns(p*2.03+7.1)*.29+ns(p*4.1+3.7)*.16; }`;
/** 紋路：p 為公尺（x 由中線起算，y 沿劍身），u 為 -1..1 的橫向位置，w 為半寬。回傳 0..1 的發光遮罩 */
export const PATTERN = /* glsl */`
float ln(float d, float w){ float a=fwidth(d)+1e-6; return smoothstep(w+a, w-a*.3, abs(d))*min(1., w*2.2/a); }
float leaf(vec2 q, float L, float W){ float t=clamp(q.x/L,0.,1.); return abs(q.y)-W*sin(3.1416*pow(t,.75))+step(q.x,0.)+step(L,q.x); }
float PREF=.028; // 這把刃的基準半寬
float pat(float k, vec2 p, float u, float w, float t){
  float s=PREF/.028, y=p.y/s, x=p.x/s, ed=smoothstep(.98,.82,abs(u));
  if(k<.5){ // 無相：流雲卷草。一莖左右擺盪，每個彎口捲出一朵雲頭，外側點一瓣小葉
    const float P=.034, A=.0092, R=.0074; float c=floor(y/P), sd=mod(c,2.)<.5?1.:-1.; vec2 q=vec2(x*sd-(A-R),y-(c+.5)*P); float st=x-A*sin(3.1416*y/P), a=fract(atan(q.y,q.x)/6.2832), r=length(q), m=ln(st*.80,.00060);
    float d=min(abs(r-R*(1.-a*.52)),abs(r-R*(.48-a*.36))); m=max(m,ln(d,.00056)); m=max(m,smoothstep(.0013,.0008,r)); vec2 e=vec2(-x*sd-.0062,q.y+.0010); m=max(m,ln(leaf(vec2(e.y+.0065,e.x+.0018*sin(e.y*200.)),.013,.0021),.00045)*.9); return m*ed; }
  if(k<1.5){ // 金：鋒鏑疊紋與菱晶
    float q=y*17.-abs(x)*24.; float c=fract(q)-.5; float a=ln(c*.06,.0036)*step(.12,abs(u)); float d=abs(x)*1.7+abs(fract(y*8.5)-.5)/8.5; return (a*(.84+.16*step(.5,fract(q*.5)))+ln(d-.017,.0011)+smoothstep(.0075,.005,d))*ed; }
  if(k<2.5){ // 木：藤蔓與葉
    float st=.0075*sin(y*24.); float m=ln(x-st,.0012); for(int i=0;i<2;i++){ float sd=i==0?1.:-1.; float yy=y*11.+(i==0?0.:.5); float c=floor(yy); float y0=(c+.12-(i==0?0.:.5))/11.; vec2 q=vec2(x-.0075*sin(y0*24.),y-y0); q.x*=sd; vec2 r=vec2(q.x*.62+q.y*.78,-q.x*.78+q.y*.62); float L=.052+.012*h1(vec2(c,sd)); float d=leaf(r,L,.0085); m=max(m,max(ln(d,.0011),smoothstep(.0,-.004,d)*.14)); m=max(m,ln(r.y,.0006)*step(0.,r.x)*step(r.x,L*.85)*.8); } return m*ed; }
  if(k<3.5){ // 水：迴流與漣漪
    float m=0.; for(int i=0;i<4;i++){ float f=float(i); float c=.017*sin(y*(15.+f*2.3)-t*(1.1+f*.25)+f*1.7)*(1.-.12*f); m=max(m,ln(x-c,.0013-.0002*f)*(1.-.07*f)); } float cy=(floor(y*6.)+.5)/6.; float r=length(vec2(x,y-cy)); float ph=fract(t*.32+h1(vec2(cy,1.))); m=max(m,ln(r-.003-ph*.013,.0007)*(1.-ph)*.8); return m*ed; }
  if(k<4.5){ // 火：焰舌
    float m=0.; for(int i=0;i<3;i++){ float f=float(i), P=.115+.03*f, yy=y+f*.041-t*(.030+.012*f), c=floor(yy/P), v=fract(yy/P); float rn=h1(vec2(c,f+2.)); float cx=(rn-.5)*.030+.010*sin(v*5.+rn*6.+t*1.3)*v*(rn>.5?1.:-1.); float wd=(.0125-.002*f)*pow(max(0.,sin(3.1416*pow(v,.55))),.9)*(1.-v*.35); float d=abs(x-cx)-wd; float in1=smoothstep(.001,-.006,d); m=max(m,max(ln(d,.0012)*step(.02,v)*step(v,.985),in1*(.08+.24*smoothstep(.75,.1,v)))*(1.-.18*f)); } return m*ed; }
  if(k>5.5){ float m=0.;
    if(k<6.5){ float q=fract(y*30.+abs(x)*34.)-.5; m=max(ln(x,.0009),ln(q/46.,.0008)*step(abs(x),.0165)); float r=abs(fract(y*7.5)-.5)/7.5+abs(x)*.6; m=max(m,smoothstep(.0085,.006,r)); } // 冰：霜枝，一莖兩側逆向的冰針，節上結晶
    else if(k<7.5){ for(int i=0;i<3;i++){ float f=float(i); m=max(m,ln(x-(.004+.007*f)*sin(y*(12.+7.*f)-t*(2.6+f)+f*2.1),.0012-.0003*f)*smoothstep(-.35,.3,sin(y*(17.-4.*f)-t*(3.4+f)+f*2.6))); } } // 風：長短不一、一陣一陣掠過的風絲
    else if(k<8.5){ for(int i=0;i<2;i++){ float f=float(i), s=floor(t*(5.+3.*f))*7.3+f*31., q=y*(38.+26.*f), n=mix(h1(vec2(floor(q),s)),h1(vec2(floor(q)+1.,s)),fract(q))-.5; m=max(m,ln(x-n*(.036-.008*f),.0013-.0005*f)*(1.-.35*f)); } } // 雷：折線電紋，隔一會兒換一條路
    else if(k<9.5){ for(int i=0;i<2;i++){ float yy=y*26.+.5*float(i); vec2 q=vec2(x,(fract(yy)-.32)/26.); float r=length(q); m=max(m,max(ln(r-.0165,.0010),ln(r-.0105,.0007)*.7)*step(0.,q.y+.004)); } } // 禪：層層相疊的蓮瓣
    else { float a=sin((x*1.25+y)*150.), b=sin((x*1.25-y)*150.); m=max(ln(a*b*.012,.0011),smoothstep(.72,.95,a*b)*(.45+.55*sin(t*1.7+y*21.))*.8); } // 毒：蛇鱗，鱗心一明一滅
    return m*ed; }
  vec2 g=vec2(x*46.,y*27.); vec2 ic=floor(g), fc=fract(g); float a=9.,b=9.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 o=vec2(i,j); vec2 r=o+h2(ic+o)*.86-fc; float d=dot(r,r); if(d<a){ b=a; a=d; } else if(d<b) b=d; } // 土：龜裂
  float e=sqrt(b)-sqrt(a); float aa=fwidth(e)+1e-4; return (smoothstep(.10+aa,.03-aa,e)+smoothstep(.34,.0,e)*.16)*ed;
}`;

/** 奇屬的光點借用五行的動法與形狀：冰＝木的飄落、風＝水的迴旋、雷＝金的迸現、禪＝無相的繞行、毒＝水的升泡 */
export const KM = 'float km(float k){ return k<5.5?k:k<6.5?2.:k<7.5?3.:k<8.5?1.:k<9.5?0.:3.; }';
