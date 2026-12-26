#!/usr/bin/env node
// 四大場地與整個遊戲的接合測試：劇情每一步、秘境任務、傳送與飛舟、妖怪站位、礦石、租爐、舊存檔、三種輸入、連線同伴。
//
//   node tools/test-rsite-join.mjs --file built.html [--only story,rent] [--patience 5] [--out result.json]
//
// 每一段是一個在頁面裡跑的函式，回傳 { bad: [不過的], … }。後面各段要用 reach 算好的可走範圍（自動先跑）。連線那段把 fetch、WebSocket 換成假的，不連外。
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), A = {}; for (let v = process.argv.slice(2), i = 0; i < v.length; i += 2) A[v[i].replace(/^--/, '')] = v[i + 1];
const PARTS = [
['reach', '四處場地走得到的範圍、地名', async () => {
const P=S.player,Q=XX.qingzhou,hyp=Math.hypot;window.JT={};
JT.flood=(ox,oz,box,step)=>{step=step||.7;const N=Math.ceil(box*2/step),seen=new Uint8Array(N*N),ys=new Float32Array(N*N),x0=ox-box,z0=oz-box,q=[];const ix=(x,z)=>[Math.round((x-x0)/step),Math.round((z-z0)/step)];
 const gy=(x,z,y)=>XX.solid.heroGround(x,z,y+.6);const[i,j]=ix(ox,oz);seen[j*N+i]=1;ys[j*N+i]=gy(ox,oz,hAt(ox,oz)+.4);q.push(i,j);let h=0;
 while(h<q.length){const a=q[h++],b=q[h++],y=ys[b*N+a];for(const[d,e]of[[1,0],[-1,0],[0,1],[0,-1]]){const c=a+d,f=b+e;if(c<0||f<0||c>=N||f>=N||seen[f*N+c])continue;const x=x0+c*step,z=z0+f*step,g=gy(x,z,y);if(g-y>.75||y-g>1.6)continue;const w=waterH(x,z);if(w>g+1.1)continue;if(XX.solid.blocked(x,z,g+.05,.3))continue;const mx=x-d*step/2,mz=z-e*step/2;if(XX.solid.blocked(mx,mz,Math.max(g,y)+.05,.3))continue;seen[f*N+c]=1;ys[f*N+c]=g;q.push(c,f)}}
 return{n:q.length/2,y:(x,z)=>{const[i,j]=ix(x,z);for(let r=0;r<2;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){const k=(j+b)*N+i+a;if(i+a>=0&&i+a<N&&j+b>=0&&j+b<N&&seen[k])return ys[k]}return null}}};
JT.F={};const o={};for(const id of['qz_danxia','qz_mine','qz_lake','qz_forest']){const r=Q.region(id),t=performance.now();const f=JT.F[id]=JT.flood(r.arrive.x,r.arrive.z,190);o[id]={c:[r.x,r.z,r.rb],a:[r.arrive.x,r.arrive.z],n:f.n,ms:Math.round(performance.now()-t)};}
JT.reach=(x,z)=>{for(const k in JT.F){const y=JT.F[k].y(x,z);if(y!=null)return[k,y]}return null};
const pl={};for(const n of['pit','sheds','furnace','minegate','mineroad','mine_hall','mine_crystal','mine_rift','mine_deep','mine_gate','dan_furnace','dan_gate','moon_gate','root_gate','redshrine','forest_edge','forest_deep','forest_mid','forest_s','lake_pier','lake_pav','lake_east','lake_south','lake_west','qz_mine','qz_danxia','qz_lake','qz_forest','qz_danxia:6,4','qz_danxia:8,3','qz_danxia:-7,-6','qz_danxia:-12,8']){const p=XX.saga.place(n),r=JT.reach(p.x,p.z);pl[n]=r?+(r[1]-p.y).toFixed(1):'NO '+[p.x,p.y,p.z].map(v=>v.toFixed(1))}
const bad = Object.entries(pl).filter(([k, v]) => typeof v === 'string' && !/^mine_/.test(k)).map(q => q.join(' ')); return { bad, o, pl };
}],
['quests', '全部任務在場地裡的位置、人物、採集點都走得到', async () => {
const G=XX.saga,I=G._int,z=G.state,hyp=Math.hypot,P=S.player;
JT.ry=(p,y)=>{let b=null,bd=1e9;for(const k in JT.F){const q=JT.F[k].y(p.x,p.z);if(q!=null&&Math.abs(q-y)<bd){bd=Math.abs(q-y);b=q}}return b==null?null:bd};
const C={dan:[1030,-95,110],mine:[862,40,150],lake:[1070,470,120],forest:[800,540,160]},inC=p=>{for(const k in C)if(hyp(p.x-C[k][0],p.z-C[k][1])<C[k][2])return k;return null};JT.inC=inC;
const KEEP=JSON.stringify(z),bad=[],used={},cnt={};let n=0;z.m=G.main.length-1;
for(const id in G.quests){const q=G.quests[id];for(let i=0;i<q.steps.length;i++){for(const k in z.on)delete z.on[k];z.on[id]={s:i,k:0,v:[],rev:q.rev||1};z.track=null;const st=q.steps[i];let pts=[];
 try{I.rebuild()}catch(e){bad.push([id,i,'rebuild '+e.message])}
 for(const nd of G.nodes)if(nd.key[0]!=='r'&&nd.key!=='p:'+(st.npc||'')+'x')pts.push([nd.key,nd]);
 if(st.npc&&st.k!=='escort'&&st.k!=='chase'){const w=G.who(st.npc);if(w.pos)pts.push(['npc:'+st.npc,w.pos])}
 for(const s of st.path||[]){const p=G.place(Array.isArray(s)&&typeof s[0]==='string'?s[0]:s);pts.push(['path:'+JSON.stringify(s),p])}
 if(st.at&&st.at!=='*'){pts.push(['at:'+st.at,G.place(st.at)])}
 let hit=0;for(const[k,p]of pts){const c=inC(p);if(!c)continue;hit=1;used[c]=(used[c]||0)+1;n++;const y=hAt(p.x,p.z),d=JT.ry(p,y);if(d==null||d>1.5)bad.push([id,i,st.k,k,c,[p.x,p.z,y].map(v=>+v.toFixed(1)),d==null?null:+d.toFixed(1)])}
 if(hit)cnt[id]=(cnt[id]||0)+1}}
for(const k in z)delete z[k];Object.assign(z,JSON.parse(KEEP));I.rebuild();JT.quests=cnt;
return {n,used,q:Object.keys(cnt).length,steps:Object.values(cnt).reduce((a,b)=>a+b,0),bad:bad.slice(0,40)};
}],
['zones', '妖怪出沒的點', async () => {
const G=XX.saga,I=G._int,o={},bad=[],ES=XX.enemySys,W=XX.world;let n=0;
const chk=(k,x,z)=>{n++;const y=hAt(x,z),d=JT.ry({x,z},y);if(d==null||d>2.5)bad.push([k,+(1200-x).toFixed(1),+(z-300).toFixed(1),d&&+d.toFixed(1)])};
for(const id of['qz_danxia','qz_mine','qz_mine_cave','qz_lake','qz_forest']){const m=bad.length;let c=0;for(let i=0;i<150;i++){const p=W.randomPoint(id);if(p){c++;chk('zone:'+id,p.x,p.z)}}o[id]=[c,bad.length-m]}
return {n,o,bad:bad.length>4?bad.slice(0,30):[],few:bad,z:W.zones.filter(z=>/^qz_(danxia|mine|lake|forest)/.test(z.id)).map(z=>[z.id,z.x,z.z,z.r,z.safe])};
}],
['story', '二、三章與支線每一步：箭頭、互動、戰鬥、護送、追逐', async () => {
const G=XX.saga,I=G._int,z=G.state,P=S.player,PL=XX.player,hyp=Math.hypot,KEEP=JSON.stringify(z),o=[],F=XX.playerFx;let steps=0,acts=0,esc=[];const fg=()=>typeof G.fight==='function'?G.fight():G.fight,rn=()=>typeof G.run==='function'?G.run():G.run;const wait=()=>new Promise(r=>setTimeout(r,0)),say=(...a)=>o.push(a.join(' '));
const stands=(n,r)=>{const o=[];for(let q=0;q<=1;q++)for(let k=0;k<12;k++){const d=Math.min(r*.6,1.6)*(q?1.3:1),a=k*Math.PI/6,x=n.x+Math.sin(a)*d,zz=n.z+Math.cos(a)*d,y=n.y;const b=XX.solid.heroGround(x,zz,y+1);if(Math.abs(b-y)>1.4||XX.solid.blocked(x,zz,b+.05,.3)||waterH(x,zz)>b+1)continue;o.push([x,zz,b,a+Math.PI])}return o},stand=(n,r)=>stands(n,r)[0];
const shut=()=>{try{XX.ui.closeTalk&&XX.ui.closeTalk()}catch(e){}if(XX.state!=='play')XX.setState('play')};
z.m=G.main.length-1;const only=window.ONLY||Object.keys(JT.quests);
for(const id of only){const q=G.quests[id];for(let i=0;i<q.steps.length;i++){const st=q.steps[i];for(const k in z.on)delete z.on[k];z.on[id]={s:i,k:0,v:[],rev:q.rev||1};z.track=id;I.rebuild();
 let c=null;try{c=st.at&&st.at!=='*'?G.place(st.at):st.path&&st.k!=='fly'?G.place(st.path[0]):st.k==='mj'?XX.mijing.gate(st.id):st.npc?G.who(st.npc).pos:st.spots?G.place(st.spots[0][0]):null}catch(e){say(id,i,'place',e.message)}
 if(!c||!JT.inC(c))continue;steps++;const T=G.target&&G.target();if(!T)say(id,i,st.k,'no arrow');else if(st.k!=='gather'&&st.k!=='seq'&&st.k!=='kill'&&hyp(T.x-c.x,T.z-c.z)>9&&!(st.k==='look'))say(id,i,st.k,'arrow off',hyp(T.x-c.x,T.z-c.z).toFixed(0));
 if(st.k==='kill'){continue}
 if(st.k==='mj'){for(let g=0;g<400&&XX.fight&&XX.fight.on;g++)XX.debug.step(1,1/10);const s=stand(c,3);if(!s){say(id,i,'mj nostand');continue}XX.teleport(s[0],s[1],s[3],s[2]+.05);XX.debug.step(4,1/30);const u=F.currentInteractable();const l=u&&(typeof u.label==='function'?u.label():u.label);if(!u||!/窟|石門|月門|垂根|爐/.test(l))say(id,i,'mj cur',l);acts++;continue}
 XX.teleport(c.x,c.z,0,c.y+.05);XX.debug.step(3,1/30);const N=G.nodes.filter(n=>n.key[0]!=='r'&&(n.key.slice(2).startsWith(id)||n.key[0]==='p'&&JT.inC(n)&&st.npc&&n.key==='p:'+st.npc));
 let list=N.length?N:null;if(!list){const w=st.npc&&G.who(st.npc);if(w&&w.pos)list=[{key:'folk:'+st.npc,x:w.pos.x,y:w.pos.y,z:w.pos.z,o:null}]}
 if(!list){if(st.k==='go')continue;say(id,i,st.k,'no node');continue}
 for(const n of list){const SS=stands(n,n.o?n.o.r:3),s=SS[0];if(!s){say(id,i,st.k,n.key,'nostand',(1200-n.x).toFixed(1),(n.z-300).toFixed(1));continue}
  for(let g=0;g<400&&XX.fight&&XX.fight.on;g++)XX.debug.step(1,1/10);let l='',good=0,dd=0;acts++;for(const s of SS.slice(0,14)){XX.teleport(s[0],s[1],s[3],s[2]+.05);XX.debug.step(4,1/30);const u=F.currentInteractable();const m=u&&(typeof u.label==='function'?u.label():u.label);if(n.o?u===n.o:m&&m.includes(st.npc.split('@')[0])){good=1;break}l=m||l;dd=hyp(P.x-n.x,P.z-n.z)}
  if(good&&st.k==='seq'){n.act();XX.debug.step(4,1/30)}
  if(!good)say(id,i,st.k,n.key,'cur=',l,'d',dd.toFixed(1),SS.length,(1200-n.x).toFixed(1),(n.z-300).toFixed(1),n.o&&typeof n.o.label==='function'?n.o.label():'')}
 const n=list[0],a=z.on[id];if(!a||a.s!==i){if(st.k!=='seq'&&st.k!=='go')say(id,i,'moved');continue}if(['wave','boss','hold','escort','duel'].includes(st.k)){XX.teleport(c.x,c.z,0,c.y+.05);let g=0;const ok=n.act&&n.act();if(!fg())say(id,i,st.k,'nofight');const t0=fg();
  while(fg()&&fg()===t0&&g<9000){g++;PL.hp=PL.hpMax;PL.invuln=1e9;const f=fg().fig;if(f&&g%10===0)XX.teleport(f.x+1.5,f.z,0,f.y+.1);if(g%15===0)G.debugWin();XX.debug.step(1,1/15);if(g%60===0)await wait()}
  if(z.on[id]&&z.on[id].s===i)say(id,i,st.k,'not won',g);if(st.k==='escort')esc.push(id+':'+Math.round(g/15)+'s')}
 else if(st.k==='chase'){n.act();XX.debug.step(5,1/15);if(!rn())say(id,i,'no run');I.endRun(true)}
 shut();if(fg())I.endFight();await wait()}}
for(const k in z)delete z[k];Object.assign(z,JSON.parse(KEEP));I.rebuild();PL.invuln=0;return {steps,acts,esc,bad:o};
}],
['realm', '秘境任務：箭頭、門、三重、採藥、推進', async () => {
const G=XX.saga,I=G._int,z=G.state,M=XX.mijing,R=XX.rsite,P=S.player,PL=XX.player,o={},bad=[],hyp=Math.hypot,step=n=>XX.debug.step(n,1/30),KEEP=JSON.stringify(z);if(XX.state!=='play')XX.setState('play');z.m=G.main.length-1;for(let g=0;g<400&&XX.fight&&XX.fight.on;g++)XX.debug.step(1,.1);
for(const id in G.quests)for(let i=0;i<G.quests[id].steps.length;i++){const st=G.quests[id].steps[i];if(st.k!=='mj')continue;for(const k in z.on)delete z.on[k];z.on[id]={s:i,k:0,v:[],rev:G.quests[id].rev||1};z.track=id;const g=R.gate(st.id),t=G.target(id).t,far=t?hyp(t.x-g.x,t.z-g.z):99,L=[id,i,st.id,st.tier,'arrow',far.toFixed(1)];if(far>1)bad.push(L.join(' '));
 if(id==='c2_10'){try{XX.ui.talkClose()}catch(e){}if(XX.state!=='play')XX.setState('play');XX.teleport(g.x,g.z,0,g.y+.1);step(4);if(!R.enter(st.id,()=>M.stage(st.id,st.tier)))bad.push(id+i+' enter');for(let n=0;n<200&&!M.run;n++)step(1);let n=0;while(M.run&&M.run.stage<3&&n++<5000){PL.hp=PL.hpMax;if(n%10===0)M.debugWin();if(M.run.stage===1&&n%60===0)M.debugSkip();step(1);if(n%40===0)await new Promise(r=>setTimeout(r,0))}step(20);if(M.run){const h=XX.playerFx.interactables.find(q=>q.id==='mj_node'&&/採取/.test(q.label()));if(!h)bad.push(id+i+' no herb');else{XX.teleport(h.x+1.2,h.z,0,hAt(h.x+1.2,h.z)+.1);step(8);const u=XX.playerFx.currentInteractable();if(u!==h)bad.push(id+i+' herb not offered');h.onInteract()}step(10)}const a=z.on[id];L.push('after',a?a.s:'done');if(a&&a.s!==i+1)bad.push(L.join(' '));if(M.run)M.leave();step(60);L.push('out',hyp(P.x-g.x,P.z-g.z).toFixed(1))}
 else{XX.emit('mijingClear',st.id,st.tier);const a=z.on[id];if(a&&a.s!==i+1)bad.push(L.join(' ')+' no advance')}o[id+':'+i]=L.slice(2).join(' ')}
for(const k in z)delete z[k];Object.assign(z,JSON.parse(KEEP));I.rebuild();return {bad,o};
}],
['hunt', '野外妖怪的位置與計數；丹單、天階考核', async () => {
const R=XX.rsite,P=S.player,PL=XX.player,ES=XX.enemySys,o={},bad=[],hyp=Math.hypot,step=n=>XX.debug.step(n,1/30),w=()=>new Promise(r=>setTimeout(r,1));if(XX.state!=='play')XX.setState('play');
// hunts: natural spawns around the hero; do they stand on ground one can reach, and does a kill count
const c0=ES.tune.spawner;ES.tune.spawner=true;const G=XX.saga,z=G.state,KEEP=JSON.stringify(z);z.m=G.main.length-1;o.hunt={};
for(const [n,u,v,reg] of[['danfront',170,-330,'qz_danxia'],['yard',338,-200,'qz_mine'],['hallA',338,-264,'qz_mine'],['hallC',340,-306,'qz_mine'],['lake',120,160,'qz_lake'],['forest',310,190,'qz_forest']]){XX.teleport(1200-u,300+v,0);const id=Object.keys(G.quests).find(q=>G.quests[q].steps.some(s=>s.k==='kill'&&s.at===reg)),si=G.quests[id].steps.findIndex(s=>s.k==='kill'&&s.at===reg);for(const k in z.on)delete z.on[k];z.on[id]={s:si,k:0,v:[],rev:G.quests[id].rev||1};
 let tot=new Set(),off=0,wall=0;for(let i=0;i<60;i++){PL.hp=PL.hpMax;PL.invuln=1e9;XX.debug.step(8,1/15);if(i%4===0)await w();for(const e of ES.list)if(e.alive&&!e.mundane&&hyp(e.x-P.x,e.z-P.z)<70){if(!tot.has(e.id)){tot.add(e.id);const d=JT.ry(e,hAt(e.x,e.z));if(d==null||d>2.5)off++}if(R.wall(e.x,e.z,-.4)&&!(e.T.hover))wall++}}
 const L=ES.list.filter(e=>e.alive&&!e.mundane&&hyp(e.x-P.x,e.z-P.z)<70&&!e.saga&&!e.rd),k0=z.on[id]&&z.on[id].k|0;if(L[0])XX.combat.damageEnemy(L[0],1e12,{raw:true});step(3);const k1=z.on[id]?z.on[id].k|0:99;o.hunt[n]=[tot.size,'off',off,'inwall',wall,'count',k1-k0];if(off>1||wall||k1-k0<1)bad.push([n,o.hunt[n]])}
ES.tune.spawner=c0;for(const e of ES.list.slice())try{ES.remove(e)}catch(x){}for(const k in z)delete z[k];Object.assign(z,JSON.parse(KEEP));G._int.rebuild();PL.invuln=0;
// orders + exam at the elder, brewing in a rented room
const D=XX.dan,V=D.venues.zong,SV=D.state,TL=XX.townLife,CR=XX.craft;for(let g=0;g<400&&XX.fight&&XX.fight.on;g++)XX.debug.step(1,.1);
XX.teleport(1022,-88,0);step(4);o.here=D.here();const od=D.orders('zong')||[];if(od[0]){TL.give(od[0].p,od[0].n);const r0=SV.rep;o.order=[od[0].p,od[0].n,D.order('zong',0),SV.rep-r0];if(!o.order[2])bad.push('order')}else bad.push('no order');
D.debugSet({b:4,rep:60});CR.addXp('alchemy',1e6);if(CR._set)CR._set({alchemy:Object.assign(CR.state().alchemy,{lv:20,fire:{lv:9,xp:0},furnaceLv:5})});o.why=D.examWhy(5);o.start=D.startExam(5);for(let i=0;i<3&&D.quiz;i++){const q=D.quiz.list[D.quiz.i];D.answer(q.o.indexOf(q.a))}o.ex=SV.ex&&SV.ex.g;const rec=CR.recipes.find(r=>r.type==='alchemy'&&CR.gradeOf(r.id)===5);PL.stones=5000;for(const[m,n]of rec.mats)TL.give(m,n+n);o.noroom=CR.craft(rec.id,{forceRoll:0}).reason;
const B=R.dan.bays.find(b=>b.g===5&&!b.busy),a=R.dan.at(B.a,28.5);XX.teleport(1030+a[0],-95+a[1],0);step(4);R.rent.take(B.i);const cr=CR.craft(rec.id,{forceRoll:0});step(2);o.brew=[cr.success,cr.reason,D.here(),SV.b];if(o.start!==true||o.ex!==5||SV.b!==5)bad.push('exam');if(D.isOpen())D.close();
return {bad,o};
}],
['ore', '礦石、冷卻、換存檔、來源用途', async () => {
const R=XX.rsite,P=S.player,F=XX.playerFx,bad=[],o={},TL=XX.townLife,step=n=>XX.debug.step(n,1/30);if(XX.state!=='play')XX.setState('play');for(let g=0;g<400&&XX.fight&&XX.fight.on;g++)XX.debug.step(1,.1);
XX.player.stones=5000;let n=0,q=0;for(const k of R.ores){let ok=0;for(const r of[1.6,2.1,2.4,1.3])for(let a=0;a<12&&!ok;a++){const x=k.x+Math.sin(a*Math.PI/6)*r,z=k.z+Math.cos(a*Math.PI/6)*r,b=XX.solid.heroGround(x,z,k.y+1);if(Math.abs(b-k.y)>1.6||XX.solid.blocked(x,z,b+.05,.3)||JT.ry({x,z},b)==null)continue;XX.teleport(x,z,0,b+.05);step(5);if(F.currentInteractable()===k.it)ok=1}n++;if(!ok)bad.push([k.id,'no stand'])}
const have=id=>TL.count?TL.count(id):(TL.inv&&TL.inv[id])|0;const kinds={};for(const k of R.ores){if(kinds[k.sort])continue;const inv0=JSON.stringify(XX.save.get('town',{})).length;const r=k.it.onInteract();const r2=R.digOre(k);kinds[k.sort]=[r&&r.ok,r&&r.drop,r&&r.qty,r2&&r2.reason,k.it.off,k.fig.hide]}
o.kinds=kinds;const sv=JSON.parse(JSON.stringify(XX.save.get('mineOre')));o.saved=[Object.keys(sv.t).length,sv.star];
const D0=XX.save.data;XX.save.data={};step(40);o.otherSave=R.ores.filter(k=>k.it.off).length;XX.save.data=D0;step(40);o.back=R.ores.filter(k=>k.it.off).length;
const IP=XX.itemPage,ids=[...new Set(R.ores.map(k=>k.drop).concat(['it_51','tr_23']))];o.items={};for(const id of ids){const s=IP.sources(id),u=IP.uses(id);const ic=IP.icon?String(IP.icon(id)||'').length:null;o.items[id]=[(XX.DB.items&&XX.DB.items[id]||{}).name,(s.find(x=>x[0]==='採集')||[])[1],u.map(x=>x[0]).join('/'),ic]}
return {n,bad,o,ip:Object.keys(IP)};
}],
['rent', '租房：不夠錢、銘牌、品階、離開', async () => {
const R=XX.rsite,P=S.player,F=XX.playerFx,o={},RT=R.rent,D=R.dan,PL=XX.player,CR=XX.craft,TL=XX.townLife,bad=[],step=n=>XX.debug.step(n,1/30),w=()=>new Promise(r=>setTimeout(r,90)),ck=(n,c,x)=>{if(!c)bad.push([n,x])};if(XX.state!=='play')XX.setState('play');
const shut=()=>{try{XX.ui.talkClose()}catch(e){}if(CR.isOpen())CR.close();if(XX.dan.isOpen())XX.dan.close();if(XX.state!=='play')XX.setState('play')};shut();
for(let g=0;g<400&&XX.fight&&XX.fight.on;g++)XX.debug.step(1,.1);
const st0=PL.stones,spot=B=>{const it=F.interactables.find(i=>i.id==='dan_room_'+B.i);for(let r=.5;r<2.5;r+=.5)for(let a=0;a<12;a++){const x=it.x+Math.sin(a*.5236)*r,z=it.z+Math.cos(a*.5236)*r,b=XX.solid.heroGround(x,z,D.CY+1);if(Math.abs(b-D.CY)>1||XX.solid.blocked(x,z,b+.05,.3)||JT.ry({x,z},b)==null)continue;XX.teleport(x,z,0,b+.05);step(5);if(F.currentInteractable()===it)return it}return null};
const rec=[];for(let g=1;g<=5;g++)rec[g]=CR.recipes.find(r=>r.type==='alchemy'&&CR.gradeOf(r.id)===g);o.rec=rec.map(r=>r&&r.id+r.name+r.reqLv+' '+r.stones);
const choice=t=>[...document.querySelectorAll('button,[role=button]')].filter(b=>b.offsetParent&&b.textContent.includes(t))[0];
for(const B of D.bays)if(B.g){shut();const it=spot(B);ck('stand '+B.i,!!it,[XX.state,PL.dead,XX.fight&&XX.fight.on,P.x-1030,P.y+92,P.z+95].join());if(!it)continue;PL.stones=0;it.onInteract();step(1);let b=choice(B.busy?'退出去':'租下');ck('dlg '+B.i,!!b,document.body.innerText.slice(0,0));if(!B.busy){ck('poor '+B.i,b&&(b.disabled||b.getAttribute('aria-disabled')==='true'||/dis|off/.test(b.className)),b&&b.outerHTML.slice(0,160));if(b)b.click();await w();ck('no rent when poor',!RT.room(),B.i);ck('no open',!CR.isOpen());shut();step(3);PL.stones=5000;it.onInteract();step(1);b=choice('租下');if(b)b.click();await w();ck('rented '+B.i,RT.room()===B,RT.room()&&RT.room().i);ck('opened '+B.i,CR.isOpen())}shut()}
// fee
CR.resetForTest&&0;const s0=CR.stats('alchemy');o.lv0=s0.lv;CR.addXp('alchemy',1e6);if(CR._set)CR._set({alchemy:Object.assign(CR.state().alchemy,{lv:20,fire:{lv:9,xp:0},furnaceLv:5})});o.lv=CR.stats('alchemy').lv;o.fee=[];
for(const badge of[0,3,5]){XX.dan.debugSet&&XX.dan.debugSet({b:badge});o['badge'+badge]=[XX.dan.badge&&(typeof XX.dan.badge==='function'?XX.dan.badge():XX.dan.badge),[1,2,3,4,5].map(RT.price)];
 for(const [rg,g] of[[0,1],[0,3],[2,2],[2,3],[4,4],[5,5],[5,2]]){shut();if(rg){const B=D.bays.find(b=>b.g===rg&&!b.busy);spot(B);RT.take(B.i)}else{XX.teleport(1030,-79,0);step(3);RT.leave()}const r=rec[g];if(!r)continue;for(const [m,n] of r.mats)TL.give(m,n+1);PL.stones=5000;const q=CR.craft(r.id,{forceRoll:0});const d=5000-PL.stones;PL.stones=RT.price(rg||1)+r.stones-1;for(const [m,n] of r.mats)TL.give(m,n);const q2=rg?CR.craft(r.id,{forceRoll:0}):null;o.fee.push([badge,'room',rg,'pill',g,r.stones,'paid',d,q&&(q.reason||q.success),q2&&(q2.reason||q2.success)].join(' '))}}
for(const l of o.fee){const m=/^(\d) room (\d) pill (\d) (\d+) paid (\d+)/.exec(l).slice(1).map(Number),want=m[1]?m[2]<=m[1]:m[2]<=1;ck('fee '+l,want===(m[4]>0)&&(!want||m[4]>=m[3]+(m[1]?o['badge'+m[0]][1][m[1]-1]:0)))}
shut();const B=D.bays.find(b=>b.g===4&&!b.busy);spot(B);RT.take(B.i);CR.open('alchemy');o.bar=(document.querySelector('#xxCraftBar')||{}).innerText;shut();XX.teleport(1030,-79,0);step(5);ck('leave',!RT.room());o.end=[XX.state,PL.dead,PL.hp];
o.talk=XX.dan.whereText(rec[4].id);const f=F.interactables.filter(i=>/竹九齡/.test(typeof i.label==='function'?i.label():i.label||''))[0];o.zhu=f?[1200-f.x,f.z-300]:null;
XX.teleport(1022,-90,0);XX.dan.open('zong','exam');o.exam=(document.querySelector('#xxDan,.dan-panel,#xdDan')||document.body).innerText.slice(0,600);shut();PL.stones=st0;return {bad,o};
}],
['input', '鍵盤、觸控、手把', async () => {
const R=XX.rsite,P=S.player,F=XX.playerFx,PL=XX.player,CR=XX.craft,bad=[],o={},hyp=Math.hypot,step=n=>XX.debug.step(n,1/30),w=ms=>new Promise(r=>setTimeout(r,ms||5));let n=0;PL.stones=9000;
const lab=u=>u?(typeof u.label==='function'?u.label():u.label):'';const shut=()=>{try{XX.ui.talkClose()}catch(e){}if(CR.isOpen())CR.close();if(XX.dan.isOpen())XX.dan.close();if(XX.ch2World&&XX.ch2World.close)try{XX.ch2World.close()}catch(e){}if(XX.state!=='play')XX.setState('play')};shut();
const g={index:0,id:'Xbox (STANDARD GAMEPAD Vendor: 045e Product: 0b13)',mapping:'standard',connected:true,timestamp:0,buttons:Array.from({length:17},()=>({pressed:false,touched:false,value:0})),axes:[0,0,0,0],vibrationActuator:{playEffect:()=>Promise.resolve('complete')}};
const LST=[null,null,null,null];navigator.getGamepads=()=>LST;const T=ms=>{for(let t=0;t<ms;t+=16){__PERF.clock+=16;XX.pad.step(__PERF.clock)}};
const press={key(){dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF',key:'f',bubbles:true,cancelable:true}));step(1);dispatchEvent(new KeyboardEvent('keyup',{code:'KeyF',key:'f',bubbles:true}))},
 touch(){const e=document.getElementById('xpPrompt');e.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',pointerId:7,bubbles:true,cancelable:true}));e.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch',pointerId:7,bubbles:true}))},
 pad(){T(64);g.buttons[3]={pressed:true,touched:true,value:1};T(48);g.buttons[3]={pressed:false,touched:false,value:0};T(48)}};
const ore=R.ores.filter(k=>!k.it.off).slice(0,3);
const IT=[['room','dan_room_8'],['board','dan_rent_board'],['huo',null,'huo'],['shi',null,'shi'],['shui',null,'shui'],['mu',null,'mu'],['ore0',ore[0].id],['ore1',ore[1].id],['ore2',ore[2].id],['gate',(F.interactables.find(i=>/^qz_gate_qz_danxia/.test(i.id||''))||{}).id]];
const dev=Object.keys(press);for(const [nm,id,mj] of IT){const c=mj?R.gate(mj):F.interactables.find(i=>i.id===id);if(!c){bad.push([nm,'none',id]);continue}
 let st=null;const cy=c.y!=null?c.y:hAt(c.x,c.z),ok=u=>u&&(mj?/秘境|爐|石門|月門|垂根/.test(lab(u)):u.id===id);for(let r=.4;r<3.2&&!st;r+=.4)for(let a=0;a<12&&!st;a++){const x=c.x+Math.sin(a*.5236)*r,z=c.z+Math.cos(a*.5236)*r,b=XX.solid.heroGround(x,z,cy+1);if(Math.abs(b-cy)>1.5||XX.solid.blocked(x,z,b+.05,.3)||JT.ry({x,z},b)==null)continue;XX.teleport(x,z,0,b+.05);step(5);if(ok(F.currentInteractable()))st=[x,z,b]}
 if(!st){bad.push([nm,'no stand']);continue}
 (o[nm]=[lab(F.currentInteractable())]);for(const d of dev.slice(nm[0]==='o'&&nm!=='ore'?dev.findIndex((q,i)=>'ore'+i===nm):0,/^ore/.test(nm)?+nm[3]+1:9)){shut();if(d==='pad'){if(!LST[0]){LST[0]=g;const e=new Event('gamepadconnected');e.gamepad=g;dispatchEvent(e);T(200)}}
  XX.teleport(st[0],st[1],0,st[2]+.05);step(6);const u=F.currentInteractable();if(!ok(u)){bad.push([nm,d,'cur',lab(u)]);continue}F._dbg;XX.debug.step(1,1/30);await w(240);n++;press[d]();step(1);await w(30);
  const talk=XX.ui.talkOpen&&XX.ui.talkOpen();const res=/^ore/.test(nm)?u.off===true:!!talk||CR.isOpen()||XX.state!=='play'||XX.mijing.isOpen&&XX.mijing.isOpen()||!!document.querySelector('.open [data-n],.open canvas,.open button');o[nm].push(d+':'+res+(XX.state!=='play'?'/'+XX.state:''));if(!res)bad.push([nm,d,'nothing',XX.state]);
  if(d==='pad'&&!/^ore/.test(nm)){T(300);const L=XX.pad.list?XX.pad.list():[];o[nm].push('ring '+L.length);if(!L.length)bad.push([nm,'pad no ring'])}}shut();T(60)}
LST[0]=null;{const e=new Event('gamepaddisconnected');e.gamepad=g;dispatchEvent(e)}g.connected=false;return {n,bad,o};
}],
['saves', '舊存檔站在牆裡', async () => {
const R=XX.rsite,P=S.player,o=[],W=(u,v)=>[1200-u,300+v];if(XX.state!=='play')XX.setState('play');const wait=()=>new Promise(r=>setTimeout(r,0));let bad=0,n=0;XX.enemySys.tune.spawner=false;XX.enemySys.clear();
const L=[];const add=(k,u,v,dy)=>L.push([k,...W(u,v),dy||0]);
for(let i=0;i<20;i++){const a=i*Math.PI/10;add('wall35',170+Math.sin(a)*35.2,-395+Math.cos(a)*35.2);add('bay29',170+Math.sin(a)*29,-395+Math.cos(a)*29);add('gal24',170+Math.sin(a)*24,-395+Math.cos(a)*24)}
add('furnace',170,-395);for(let a=0;a<6;a++)add('furn',170+4.5*Math.sin(a),-395+4.5*Math.cos(a));
for(let a=0;a<14;a++){add('tree',432+(a%2?3:6)*Math.sin(a*.9),316+(a%2?3:6)*Math.cos(a*.9));add('isle',137+(a%3)*3*Math.sin(a*.9),214+(a%3)*3*Math.cos(a*.9));}
for(let u=292;u<400;u+=9)for(let v=-328;v<-240;v+=9)add('cave',u,v);
for(let u=318;u<360;u+=5)for(let v=-236;v<-180;v+=6)add('yard',u,v);
add('gate',340,-327.5);add('moon',146,214);add('root',432,305);
const H=new Map();for(const[k,x,z,dy]of L){n++;XX.debug.step(1,1/30);const y=hAt(x,z)+.05+dy;XX.setState('title');XX.teleport(x,z,0,y);P.air=P.fly=false;XX.setState('play');let i=0;for(;i<150;i++){XX.debug.step(2,1/30);if(i===40){}}
 const d=JT.ry(P,P.y),gy=XX.solid.heroGround(P.x,P.z,P.y+.6),ok=P.swim||d!=null&&d<2.2&&!XX.solid.blocked(P.x,P.z,P.y+.05,.2);const c=H.get(k)||[0,0,0];c[0]++;if(!ok){c[1]++;bad++;if(o.length<40)o.push([k,(1200-x).toFixed(1),(z-300).toFixed(1),'end',(1200-P.x).toFixed(1),(P.z-300).toFixed(1),'dy',(P.y-hAt(P.x,P.z)).toFixed(1),d==null?'null':d.toFixed(1)].join(' '))}if(Math.hypot(P.x-x,P.z-z)>.5)c[2]++;H.set(k,c);if(n%5===0)await wait()}
return {n,bad:bad>6?o:[],left:bad,by:Object.fromEntries(H),o,resc:XX.solid.stats.rescues};
}],
['travel', '傳送與飛舟', async () => {
const R=XX.rsite,P=S.player,PL=XX.player,o={},bad=[],hyp=Math.hypot,step=n=>XX.debug.step(n,1/30),w=()=>new Promise(r=>setTimeout(r,2)),B=XX.boat;if(XX.state!=='play')XX.setState('play');for(let g=0;g<400&&XX.fight&&XX.fight.on;g++)XX.debug.step(1,.1);
// travel
o.go={};for(const id of['qz_danxia','qz_mine','qz_lake','qz_forest']){XX.qingzhou.go('qz_market');step(5);XX.qingzhou.go(id);step(20);const d=JT.ry(P,P.y);o.go[id]=[+(1200-P.x).toFixed(1),+(P.z-300).toFixed(1),+(P.y-hAt(P.x,P.z)).toFixed(2),d];if(d==null||d>1)bad.push(['go',id])}
// map
const ML=XX.qingming.mapLayer();o.ml=Object.keys(ML);
// boat
o.boat=[B.have,Object.keys(B).slice(0,60).join()];const h0=B.s.have,sp0=JSON.stringify(B.s);B.s.have=true;B.s.seen.quick=0;o.trip={};for(const id of['qz_danxia','qz_mine','qz_lake','qz_forest']){XX.qingzhou.go('qz_market');step(5);B.s.enc.last=Date.now();const t=B.trip(id);let n=0;for(;n<2400;n++){XX.debug.step(1,1/30);if(n>30&&!B.film&&!P.onRaft&&P.y<100)break;if(n%30===0)await w()}step(30);const d=JT.ry(P,P.y),F=B.mode;const q=B.at||B.pos||(B.fly&&B.fly);o.trip[id]=[t,n,+(1200-P.x).toFixed(1),+(P.z-300).toFixed(1),+(P.y-hAt(P.x,P.z)).toFixed(2),d,F,JSON.stringify(B.s.spot)];if(d==null||d>1)bad.push(['boat',id])}
return {bad,o};
}],
['peers', '同伴：場地裡看得到、祕境裡分開', async () => {
const R=XX.rsite,P=S.player,o={},bad=[],step=n=>XX.debug.step(n,1/30),w=ms=>new Promise(r=>setTimeout(r,ms||5));if(XX.state!=='play')XX.setState('play');
const F0=window.fetch,W0=window.WebSocket,m0=XX.save.mode,sent=[];let sock=null;window.fetch=async()=>new Response(JSON.stringify({ok:true,token:'t',id:'tester',name:'tester',room:'lobby'}),{status:200,headers:{'content-type':'application/json'}});
window.WebSocket=class{constructor(){sock=this;this.readyState=1;setTimeout(()=>this.onopen&&this.onopen(),5)}send(s){sent.push(s)}close(){this.onclose&&this.onclose()}};WebSocket.OPEN=1;
const md=Object.getOwnPropertyDescriptor(XX.save,'mode');Object.defineProperty(XX.save,'mode',{get:()=>'mmog',configurable:true});XX.mp.resume({id:'tester',name:'tester',room:'global'});o.mode=XX.save.mode;XX.save.frozen=false;try{o.on=await XX.mp.goOnline(false)}catch(e){o.err=String(e)}await w(40);o.st=XX.mp.state();
if(sock){const pts={room:[1030+31*Math.sin(XX.rsite.dan.bays[8].a),-95+31*Math.cos(XX.rsite.dan.bays[8].a)],court:[1034,-76],hallA:[862,36],hallC:[860,-13],lake:[1054,514],yard:[768,597]};let i=0;const L=[];for(const k in pts){const[x,z]=pts[k];L.push({id:'peer'+i++,name:k,x,z,y:XX.solid.heroGround(x,z,hAt(x,z)+.6),yaw:1,sp:'',state:'idle',lv:30,hp:10,hpMax:10,look:'woman,young,teal,topknot,sword'})}
 const push=()=>{for(const p of L)sock.onmessage({data:JSON.stringify({t:'pos',p})})};sock.onmessage({data:JSON.stringify({t:'welcome',peers:L})});
 for(const p of L){XX.teleport(p.x+1.6,p.z,0,p.y+.1);for(let n=0;n<6;n++){push();__PERF.clock+=200;step(6);await w()}const q=[...XX.mp.live().values()].find(q=>q.id===p.id),f=q&&q.fig;o[p.name]=q?[+(q.y-p.y).toFixed(2),f&&!f.hide,XX.mp.samePlace(q)]:'none';if(!q||Math.abs(q.y-p.y)>.3||!f||f.hide)bad.push([p.name,o[p.name]])}
 XX.mijing.stage('huo',1);for(let i=0;i<120&&!XX.mijing.run;i++)step(1);push();step(6);o.solo=[XX.mp.space(),[...XX.mp.live().values()].some(q=>q.fig&&!q.fig.hide)];if(o.solo[1]||!/^solo/.test(o.solo[0]))bad.push(['solo',o.solo]);XX.mijing.leave();step(90);o.after=XX.mp.space();if(o.after!=='')bad.push(['after',o.after]);XX.mp.disconnect()}else bad.push('no socket');
window.fetch=F0;window.WebSocket=W0;Object.defineProperty(XX.save,'mode',md||{value:m0,writable:true,configurable:true});return {bad,o};
}],
];
const sleep = ms => new Promise(r => setTimeout(r, ms)), PT = +(A.patience || 1); let file = A.file ? path.resolve(A.file) : null, tmp = null, slot = null;
if (!file) { tmp = file = path.join(os.tmpdir(), `sky-rjoin-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
const SL = path.join(os.tmpdir(), 'sky-look-slots'); fs.mkdirSync(SL, { recursive: true }); const alive = p => { try { process.kill(p, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
while (!slot) { for (let i = 0; i < +(process.env.LOOK_SLOTS || 2) && !slot; i++) { const f = path.join(SL, 's' + i); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; } catch (e) { try { const p = +fs.readFileSync(f, 'utf8'); if (p && !alive(p)) fs.unlinkSync(f); } catch (e2) { /* 別人剛拿走 */ } } } if (!slot) await sleep(1500); }
const free = () => { try { if (slot) fs.unlinkSync(slot); if (tmp) fs.unlinkSync(tmp); } catch (e) { /* */ } slot = tmp = null; }; process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { free(); process.exit(1); });
const { chromium } = require('playwright'), t0 = Date.now(), log = s => console.log(`[join ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`), errs = [], out = {}; let bad = 0;
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
try {
  const page = await br.newPage({ viewport: { width: 960, height: 540 } }); page.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 500)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::ERR|fonts|palette full/.test(m.text())) errs.push(m.text().slice(0, 500)); });      // palette full：一次把全部人物叫出來才會滿
  await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') }); await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 });
  const until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(f)) return; if (Date.now() - t > ms * PT) throw new Error(m); await sleep(300); } };
  await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 180000, 'boot');
  await page.evaluate(() => { const b = document.querySelector('[data-a=new]'); if (b) b.click(); const k = document.querySelector('#xhNewG [data-a=skip]'); if (k) k.click(); });
  await until(() => { try { if (XX.creator && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 120000, 'play');
  await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000, 'loop');
  await page.evaluate(() => { __PERF.armClock(); window.autoQuality = function () { }; XX.setQuality('low'); XX.setState('play'); XX.debug.setLevel(30); XX.qingming.go('qz_mine'); XX.debug.step(5, 1 / 30); __PERF.frame(); });
  await page.evaluate(async () => { for (let i = 0; i < 3000 && !(XX.qzKit && XX.qzKit.on); i++) { XX.debug.step(1, 1 / 30); if (i % 10 === 0) await new Promise(r => setTimeout(r, 5)); } XX.debug.step(5, 1 / 30); }); log('青州已建好');
  const only = A.only ? A.only.split(',').concat('reach', 'quests') : null;
  for (const [n, t, f] of PARTS) { if (only && !only.includes(n)) continue; let r; try { const q = await page.evaluate(() => { const PL = XX.player, was = [XX.state, !!PL.dead, Math.round(PL.hp)]; try { XX.ui.talkClose(); } catch (e) { } if (PL.dead) { try { XX.combat.respawn(); } catch (e) { } PL.dead = false; } PL.hp = PL.hpMax; PL.statuses.length = 0; if (XX.mijing.run) XX.mijing.leave(); if (XX.state !== 'play') XX.setState('play'); XX.debug.step(5, 1 / 30); return was; }); if (q[0] !== 'play' || q[1]) log('（前一段留下 ' + q.join(' ') + '）'); r = await page.evaluate(f); } catch (e) { r = { bad: ['ERR ' + String(e.stack || e).slice(0, 700)] }; } out[n] = r; const b = r.bad || []; if (b.length) bad++;
    log((b.length ? '不過 ' : '過   ') + n.padEnd(7) + t + (b.length ? '\n      ' + b.slice(0, 20).map(q => typeof q === 'string' ? q : JSON.stringify(q)).join('\n      ') : '')); }
} catch (e) { bad++; console.error(String(e.stack || e).slice(0, 1500)); }
if (A.out) fs.writeFileSync(A.out, JSON.stringify(out, null, 1)); if (errs.length) { bad++; console.log('頁面錯誤：\n ' + [...new Set(errs)].slice(0, 14).join('\n ')); }
await Promise.race([br.close().catch(() => { }), sleep(8000)]); free(); log(bad ? '有 ' + bad + ' 項不過' : '全部通過'); process.exit(bad ? 1 : 0);
