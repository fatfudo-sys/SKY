// overlap checker, runs in the page: returns a list of problems
window.__chk=function(){const out=[];const vis=e=>{if(!e)return false;const r=e.getBoundingClientRect();if(r.width<2||r.height<2)return false;let o=1;for(let n=e;n&&n.nodeType===1;n=n.parentElement){const c=getComputedStyle(n);if(c.display==='none')return false;o*=+c.opacity}return getComputedStyle(e).visibility==='visible'&&o>.02};
 const q=s=>[...document.querySelectorAll(s)].filter(vis);
 const C=q('#hmGo,#xt .xt-b,#xhMapW,#xhQuest,#xtWay,#vbtns .vbtn,.xh-sl,#xpPrompt.on,#xhPrompt.on,#mjBar button,#xxBondStop,#xhHint .sk,#xtMenu button').map(e=>({e,c:1}));
 const R=q('#xhClock,#xhPF,#xhTg.on,#xhBoss.on,#xhStep.on,.xh-bf.on,#xtStack>*,#xtFeed .xh-toast,#xtChat>div,#xxPartyHud,#vjHint').map(e=>({e,c:0}));
 const menu=document.body.classList.contains('xh-menu');
 const A=C.concat(R).map(o=>{let r=o.e.getBoundingClientRect();const k=o.e.closest('#xtStack,#xhBuffs');if(k&&k!==o.e){const q=k.getBoundingClientRect();r=new DOMRect(Math.max(r.x,q.x),Math.max(r.y,q.y),Math.max(0,Math.min(r.right,q.right)-Math.max(r.x,q.x)),Math.max(0,Math.min(r.bottom,q.bottom)-Math.max(r.y,q.y)))}const cs=getComputedStyle(o.e),ic=o.e.querySelector(':scope>.ic');const round=Math.abs(r.width-r.height)<3&&(cs.borderRadius==='50%'||!!ic||o.e.id==='xhMapW');return{...o,r,round,n:o.e.id||o.e.dataset.s||o.e.dataset.k||o.e.dataset.qm||o.e.className||o.e.tagName}}).filter(a=>a.r.width>0&&a.r.height>0);
 const gap=(a,b)=>{const ra=a.r,rb=b.r;if(a.round&&b.round)return Math.hypot((ra.x+ra.width/2)-(rb.x+rb.width/2),(ra.y+ra.height/2)-(rb.y+rb.height/2))-ra.width/2-rb.width/2;
  if(a.round||b.round){const c=a.round?ra:rb,k=a.round?rb:ra,x=c.x+c.width/2,y=c.y+c.height/2;const dx=Math.max(k.left-x,0,x-k.right),dy=Math.max(k.top-y,0,y-k.bottom);return Math.hypot(dx,dy)-c.width/2}
  const dx=Math.max(ra.left-rb.right,rb.left-ra.right),dy=Math.max(ra.top-rb.bottom,rb.top-ra.bottom);return Math.max(dx,dy)<0?Math.max(dx,dy):Math.hypot(Math.max(dx,0),Math.max(dy,0))};
 for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const a=A[i],b=A[j];if(a.e.contains(b.e)||b.e.contains(a.e))continue;if(menu&&!(a.e.closest('#xtMenu')&&b.e.closest('#xtMenu')))continue;const g=gap(a,b),m=a.c&&b.c?(menu?5.5:7.9):0;if(g<m)out.push(a.n+' × '+b.n+' gap '+g.toFixed(1))}
 for(const a of A){const r=a.r;const scr=a.e.closest('#xhQuickMenu');if(!scr&&(r.left<0||r.top<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5))out.push(a.n+' off screen '+[r.left,r.top,r.right,r.bottom].map(Math.round));
  if(a.c&&!(scr&&r.bottom>innerHeight)){if(a.e.id!=='xtWay'&&!a.e.matches('#xhQuest,.sk,#mjBar button,#xxBondStop')&&Math.min(r.width,r.height)<40)out.push(a.n+' small '+r.width.toFixed(0)+'x'+r.height.toFixed(0));
   for(const[u,v]of[[.5,.5],[.2,.5],[.8,.5],[.5,.2],[.5,.8]]){const x=r.x+r.width*u,y=r.y+r.height*v,t=document.elementFromPoint(x,y);if(!t||!(a.e===t||a.e.contains(t)))out.push(a.n+' covered by '+(t&&(t.id||t.className||t.tagName))+' at '+u+','+v)}}}
 // text that must not be cut
 for(const s of['#xhTg .t','#xhBoss .nm'])for(const e of q(s))if(e.closest('.on')&&e.scrollWidth>e.clientWidth+1)out.push('cut '+s+' '+e.scrollWidth+'>'+e.clientWidth);
 return{n:A.length,out}};
