// tools/saga_time.mjs — play-time ESTIMATE of 第二章 / 第三章 / 第四章 (main line and side quests). It is a model, not a recording of a player.
//   node tools/saga_time.mjs [--file index.html] [--json]
// Model (all constants below; the fight seconds were measured with an auto-attacking test character in ordinary gear):
//   reading 6 characters / s · travel: straight distance × 1.35 at RUN m/s, or region fast travel (FAST s + a last walk) when that is quicker
//   wave 5 s per foe + 6 s per wave · field kills 8 s each · boss 110 s · duel 95 s · hold its seconds + 15 · retries and wandering are NOT counted
import { spawnSync } from 'child_process';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const A = process.argv.slice(2), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = A.includes('--file') ? A[A.indexOf('--file') + 1] : path.join(root, 'index.html');
const body = `
const RUN=8.5,FAST=14,CPS=6,DETOUR=1.35,G=XX.saga;XX.setState('play');XX.route.life.debugStage('done');G.begin();
const CHS=s=>typeof s.ch==='function'?s.ch({},{done:{}}):s.ch;const str=v=>{if(v==null)return '';if(typeof v==='function'){try{v=v({})}catch(e){return ''}}return Array.isArray(v)?v.map(str).join(''):String(v)};
const pos=k=>{try{return G.place(k)}catch(e){return null}};
const legs=pts=>{let s=0;for(let i=1;i<pts.length;i++)s+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z);return s};
const walk=(a,b)=>{if(!a||!b)return 0;const d=Math.hypot(a.x-b.x,a.z-b.z)*DETOUR;return Math.min(d/RUN,FAST+70/RUN)};
function est(q,at){const o={read:0,travel:0,fight:0,act:0};let p=at;const go=n=>{if(n){o.travel+=walk(p,n);p=n}};
 o.read+=(str(q.offer).length+str(q.sum).length)/CPS;
 if(q.giver){const w=G.who(q.giver);go(w&&w.pos)}
 for(const s of q.steps){o.read+=str(s.t).length/CPS;
  if(s.k==='talk'||s.k==='hand'||s.k==='quiz'){const w=G.who(s.npc);go(w&&w.pos);let n=str(s.say).length+str(s.go).length;if(s.ch)n+=CHS(s).reduce((a,c)=>a+str(c[0]).length,0)+CHS(s).reduce((a,c)=>a+str(c[1]).length,0)/CHS(s).length;if(s.rounds)n+=s.rounds.reduce((a,r)=>a+str(r[0]).length+str(r[1]).length+str(r[3]).length,0);o.read+=n/CPS;o.act+=2+(s.rounds?s.rounds.length*2:0);if(s.k==='hand')o.act+=40}
  else if(s.k==='look'){for(const c of s.spots){go(pos(c[0]));o.act+=3;o.read+=(str(c[1]).length+str(c[2]).length)/CPS}}
  else if(s.k==='kill'){go(pos(s.at));o.fight+=s.n*8}
  else if(s.k==='ext'){go(pos(s.at));for(const c of (s.o&&s.o.clues)||[]){go(pos(c.at));o.act+=4;o.read+=str(c.text).length/CPS}o.act+=s.o&&s.o.clues?180:15}
  else if(s.k==='gather'){go(pos(s.at));o.act+=s.n*7}
  else if(s.k==='seq'){go(pos(s.at));o.act+=s.order.length*5+8}
  else if(s.k==='go')go(pos(s.at));
  else if(s.k==='realm')o.act+=60;
  else if(s.k==='mj'){go(XX.mijing.gate(s.id));o.fight+=150;o.act+=40}
  else if(s.k==='craft')o.act+=s.n*15;
  else if(s.k==='dan'){const w=G.who(s.npc);go(w&&w.pos);o.act+=40;o.read+=20}
  else if(s.k==='wave'){go(pos(s.at));o.fight+=s.waves*(s.n*5+6)}
  else if(s.k==='boss'){go(pos(s.at));o.fight+=110}
  else if(s.k==='duel'){go(pos(s.at));o.fight+=95}
  else if(s.k==='hold'){go(pos(s.at));o.fight+=s.sec+15}
  else if(s.k==='escort'){const t=s.path.map(pos);go(t[0]);o.fight+=legs(t)/2.6+(s.amb||0)*18;p=t[t.length-1]}
  else if(s.k==='chase'){const t=s.path.map(pos);go(t[0]);o.act+=legs(t)/7+6;p=t[t.length-1]}
  else if(s.k==='fly'){const t=s.path.map(c=>pos(c[0]));go(t[0]);o.act+=legs(t)/22+10;p=t[t.length-1]}}
 return [o,p]}
const add=(a,b)=>{for(const k in b)a[k]=(a[k]||0)+b[k];return a},home=pos('plaza');const out={ch:{},q:[]};let p=home;
for(const c of [2,3,4]){const t={read:0,travel:0,fight:0,act:0};for(const q of G.chapters[c]){const r=est(q,p);p=r[1];add(t,r[0]);out.q.push([q.id,q.name,r[0]])}out.ch[c]=t}
const t={read:0,travel:0,fight:0,act:0};for(const q of G.sides){const r=est(q,home);add(t,r[0]);out.q.push([q.id,q.name,r[0]])}out.ch.side=t;out.n=[G.chapters[2].length,G.chapters[3].length,G.sides.length,G.chapters[4].length];return JSON.stringify(out);`;
const tmp = path.join(os.tmpdir(), 'saga_time_' + process.pid + '.json'); fs.writeFileSync(tmp, JSON.stringify([{ eval: body, after: 20 }]));
const r = spawnSync('node', [path.join(root, 'tools/shot.mjs'), '--file', file, '--w', '320', '--h', '200', '--wait', '6000', '--no-shot', '--steps', tmp], { encoding: 'utf8', maxBuffer: 1 << 26 }); fs.unlinkSync(tmp);
const m = /result: (".*")\s*$/m.exec(r.stdout || ''); if (!m) { console.error((r.stdout || '') + (r.stderr || '')); process.exit(1); }
const d = JSON.parse(JSON.parse(m[1])); if (A.includes('--json')) { console.log(JSON.stringify(d)); process.exit(0); }
const f = o => { const s = o.read + o.travel + o.fight + o.act; return (s / 3600).toFixed(2) + ' h  (reading ' + (o.read / 60 | 0) + ' min, travel ' + (o.travel / 60 | 0) + ', fights ' + (o.fight / 60 | 0) + ', other ' + (o.act / 60 | 0) + ')'; };
console.log('第二章主線 ' + d.n[0] + ' 回: ' + f(d.ch[2])); console.log('第三章主線 ' + d.n[1] + ' 回: ' + f(d.ch[3])); console.log('第四章主線 ' + d.n[3] + ' 回（目前寫到的）: ' + f(d.ch[4])); console.log('支線 ' + d.n[2] + ' 條: ' + f(d.ch.side));
