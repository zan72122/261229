import {registerType,legacyLevel,seq,range,g,group,dot,box,path,line,question,
 action,keyCap,q,locked,state,nextMove,touchSave,wrong,win} from '../core.js';
import {pick,shuffle} from './frac.js';
import {house,tree} from './takara.js';

const modes=['walk','three','light','merge','fill','block','square','flag','missing','large',
 'barriers','exits','findBlock','mirror','partial','recurrence','reverse','branch','sequence','extreme'];
function spec(lv,st){
 const [w,h]=[[1,1],[2,1],[2,2],[2,2],[3,2],[3,2],[3,3],[2+(st>=3),2+(st===5)],[3,3],[4,3],
  [4,3],[3,3],[3,3],[3,3],[4,3],[4,3],[3,3],[3,2],[2+(st>=3),2],[5,5]][lv-1];
 return {lv,st,w,h,mode:modes[lv-1],legacy:legacyLevel(lv),gap:6-st}
}
const col=(t,i)=>i%(t.w+1),row=(t,i)=>Math.floor(i/(t.w+1));
const rank=(t,i)=>col(t,i)+row(t,i);
const cells=t=>range(0,(t.w+1)*(t.h+1)-1);
const incoming=(t,i)=>[col(t,i)?i-1:-1,row(t,i)?i-t.w-1:-1].filter(j=>j>=0);
function outgoing(t,i){
 return [col(t,i)<t.w?i+1:-1,row(t,i)<t.h?i+t.w+1:-1].filter(j=>j>=0)
}
// 旗を通る道は、同じ斜めの列では旗の角だけを通る。
export function counts(t,blocked=t.blocked,first=0){
 const ways=[];
 for(const i of cells(t)){
  const closed=blocked.includes(i)||t.flag&&i!==t.flag&&rank(t,i)===rank(t,t.flag);
  ways[i]=closed||first&&rank(t,i)===1&&i!==first?0:i===0?1:incoming(t,i).reduce((s,j)=>s+ways[j],0)
 }
 return ways
}
export function routes(t){
 const paths=[];
 function visit(list){
  const last=list.at(-1);
  if(t.blocked.includes(last))return;
  if(t.exits.includes(last)){
   if(!t.flag||list.includes(t.flag))paths.push(list);
   return
  }
  for(const i of outgoing(t,last))visit([...list,i])
 }
 visit([0]);return paths
}
const total=(t,ways)=>t.exits.reduce((s,i)=>s+ways[i],0);
function choices(t,n){
 const gap=Math.min(t.gap,Math.max(1,Math.floor(n/2)));
 const opts=shuffle(range(1,35).filter(v=>v!==n)).sort((a,b)=>
  Math.abs(Math.abs(a-n)-gap)-Math.abs(Math.abs(b-n)-gap));
 return shuffle([n,...opts.slice(0,2)])
}
function generate(cfg){
 const {lv,st}=cfg;
 const t={...cfg,blocked:[],flag:0,at:0,walk:[0],found:[],color:pick(range(0,5))};
 if(lv===2&&pick([true,false]))[t.w,t.h]=[t.h,t.w];
 const {w,h}=t,id=(x,y)=>x+y*(w+1),last=id(w,h);
 t.exits=lv===12?incoming(t,last):[last];
 const inner=cells(t).filter(i=>col(t,i)&&row(t,i)&&col(t,i)<w&&row(t,i)<h);
 if(lv===8)t.flag=pick(inner);
 if(lv===6)t.blocked=[pick(inner)];
 if(lv===17)t.blocked=[pick(inner.filter(i=>col(t,i)!==row(t,i)))];
 if(lv===11){
  for(const i of shuffle(cells(t).slice(1,-1))){
   if(counts(t,[...t.blocked,i])[last]>=2)t.blocked.push(i);
   if(t.blocked.length===2+Math.floor(st/2))break
  }
 }
 if(lv===13){
  // 通行止めの候補ごとに総数を再計算。合計だけでも区別できる3か所を選ぶ。
  const distinct=new Map();
  for(const i of shuffle(cells(t).slice(1,-1)))distinct.set(counts(t,[i])[last],i);
  t.suspects=shuffle([...distinct.values()]).slice(0,3);t.blocked=[pick(t.suspects)]
 }
 if(lv===20){
  // 斜めの列を2か所だけ開け、上下を反転。残りの閉鎖は通路が残る場合に限る。
  const openings=pick([[0,1],[4,5],[1,5],[0,4]]);
  t.blocked=cells(t).filter(i=>rank(t,i)===5&&!openings.includes(col(t,i)));
  for(const i of shuffle(cells(t).slice(1,-1))){
   if(t.blocked.includes(i))continue;
   const n=counts(t,[...t.blocked,i])[last];
   if(n>=3&&n<counts(t)[last])t.blocked.push(i);
   if(t.blocked.length>=5+st)break
  }
 }
 t.ways=counts(t);t.total=total(t,t.ways);
 const paths=routes(t);
 if(!t.total||t.total>35||paths.length!==t.total)throw Error('道の数を確認');
 t.route=pick(paths);
 if(lv<=3||lv===8)t.paths=paths;
 const tasks=[];
 const add=(i,n=t.ways[i],kind='corner')=>tasks.push({kind,i,n,options:choices(t,n)});
 if([4,5,9,14,15,16,20].includes(lv)){
  let targets=inner.filter(i=>t.ways[i]>1&&paths.some(p=>p.includes(i)));
  if(lv===14)targets=targets.filter(i=>col(t,i)<row(t,i));
  if(lv===15)targets=incoming(t,last);
  if(lv===16)targets=cells(t).filter(i=>i!==last&&incoming(t,i).length===2);
  const n=lv===4?1:lv===5?2:1+Math.floor(st/2);
  shuffle(targets).slice(0,n).sort((a,b)=>rank(t,a)-rank(t,b)).forEach(i=>add(i))
 }
 if(lv===17)add(pick(incoming(t,last)));
 else if(lv===13)tasks.push({i:last,n:t.blocked[0],kind:'block',options:t.suspects});
 else{
  if(lv===18)for(const first of outgoing(t,0))add(first,counts(t,[],first)[last],'branch');
  if(lv===19){
   const key=p=>p.slice(1).map((i,k)=>i-p[k]===1?0:1).join('');
   tasks.push({kind:'sequence',i:last,n:key(t.route),options:shuffle([key(t.route),...shuffle(paths.filter(p=>p!==t.route)).slice(0,2).map(key)])})
  }
  if(lv!==9&&lv!==14)add(last,t.total,'total')
 }
 t.tasks=tasks;
 return t
}
const navy='#245070',blue='#237ebd',green='#287e68',red='#ed5656',gold='#d79736';
function castle(){
 const tower=box(-11,-15,22,49,3,'#fffad9','#955238',3)+path('M-15 -15L0 -41L15 -15Z','#ef6689','#ac4362',3)+box(-3,-8,6,13,3,blue);
 return g(-27,0,tower)+g(27,0,tower)+g(0,-12,tower,1.2)+box(-19,2,38,34,3,'#ffe79f','#955238',3)+
  path('M-8 36V24A8 8 0 0 1 8 24V36Z','#a35742')+line('M0 -56V-72',navy,3)+path('M0 -72L26 -65L0 -58Z','#f55766')
}
const flag=()=>line('M0 8V-47',navy,6)+path('M0 -46Q17 -58 42 -44L42 -14Q16 -24 0 -14Z','#ff4f77','white',4);
const stop=()=>dot(0,0,29,red,'white',5)+line('M-15 0H15','white',9);
const arrow=k=>g(0,0,path('M-16 -5H0V-14L17 0L0 14V5H-16Z',green),1,k?-90:0);
function dots(n,w,h,c=blue){
 if(!n)return '';
 const cols=Math.min(5,n),rows=Math.ceil(n/cols),d=Math.min(w/cols,h/rows,w>150?49:30);
 return seq(n,i=>dot((i%cols-(cols-1)/2)*d,(Math.floor(i/cols)-(rows-1)/2)*d,d*.365,c)).join('')
}
function board(t,bridge=false){
 const {w,h,lv,ways,exits,flag:f,tasks,at,route,blocked}=t;
 const end=at===tasks.length,task=tasks[Math.min(at,tasks.length-1)],last=cells(t).at(-1);
 const d=Math.min(241,610/w,502/h),point=i=>[(col(t,i)-w/2)*d,(h/2-row(t,i))*d];
 const all=cells(t).filter(i=>lv!==12||i!==last);
 const secret=lv===13&&!end,closed=i=>!secret&&blocked.includes(i);
 const traced=t.paths&&!end&&t.walk.length>1?t.walk:bridge||task.kind==='sequence'?route:[];
 const pathD=p=>'M'+p.map(point).join('L');
 const r=Math.min(39,d*.355);
 let art=box(-w*d/2-73,-h*d/2-81,w*d+146,h*d+163,42,'#89ce75','#5cb077',6);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const [u,v]=point(x+y*(w+1));
  art+=g(u+d/2,v-d/2,tree(),Math.min(d/182,1.07),0,'opacity=".83"')
 }
 for(const i of all)for(const j of outgoing(t,i)){
  if(!all.includes(j))continue;
  const [x,y]=point(i),[u,v]=point(j),p='M'+[x,y]+'L'+[u,v],off=closed(i)||closed(j);
  const active=task.kind==='branch'&&i===0&&j===task.i;
  art+=line(p,'#baab63',32)+line(p,off?'#ded9b8':active?'#ffcb48':'#fff6d5',24)+
   g((x+u)/2,(y+v)/2,off?line('M-8 -7L-1 7M3 -7L10 7','#c8856a',5):arrow(j-i>1),.7)
 }
 const trace=p=>line(pathD(p),'#eb8b2e',18)+line(pathD(p),'#fff678',10);
 if(t.paths&&!bridge)t.found.forEach(j=>{art+=group('',trace(t.paths[j]),'opacity=".38"')});
 if(traced.length>1)art+=trace(traced);
 if(lv===14)art+=line(pathD([0,last]),'white',4,'stroke-dasharray="8 13"');
 const next=outgoing(t,t.walk.at(-1)).filter(i=>t.paths?.some(p=>p[t.walk.length]===i&&t.walk.every((v,j)=>v===p[j])));
 for(const i of all){
  const [x,y]=point(i),exit=exits.includes(i),target=!end&&task.kind==='corner'&&task.i===i;
  const future=tasks.slice(at+1).some(a=>a.kind==='corner'&&a.i===i);
  const branch=lv===18&&rank(t,i)===1?tasks.find(a=>a.i===i):null;
  const show=lv>=4&&lv!==8&&lv!==19&&(!exit||end||lv===12||lv===13||lv===17)&&
   (lv!==17||end||rank(t,i)>=w+h-1)&&
   (!branch||tasks.indexOf(branch)<at)&&(![15,20].includes(lv)||end||rank(t,i)<=2||tasks.slice(0,at).some(a=>a.i===i));
  const hint=t.hint&&(t.errors>=2&&secret&&blocked.includes(i)||incoming(t,task.i).includes(i));
  let cell=dot(0,0,15,'#fff9e0',gold,4);
  if(closed(i))cell=g(0,0,stop(),r/35);
  else if(i===0)cell=g(0,0,house(),r/35);
  else if(secret&&t.suspects.includes(i)||target||future){
   cell=dot(0,0,r,target||hint?'#fff483':'#fffef9',target||hint?'#f28120':gold,5)+question(0,0,r/57,navy)
  }else if(show&&ways[i]){
   cell=box(-r,-r,r*2,r*2,15,'#fffef8',hint?'#ff9629':green,hint?6:3)+dots(branch?branch.n:ways[i],1.78*r,1.8*r)
  }else if(exit)cell=g(0,0,castle(),r/39);
  else if(!ways[i]&&!secret&&!f)cell=dot(0,0,13,'#d9d3b9','#aa946c',3);
  if(exit&&show)cell+=g(r*.98,-r-13,castle(),.45);
  if(f&&i===f)cell+=g(0,-4,flag(),1.16);
  if(target&&(lv===4||lv===16||t.hint&&lv!==17)){
   cell+='<style>@keyframes pathMerge{from{transform:translate(var(--dx),var(--dy))}75%{opacity:1}to{transform:none;opacity:0}}</style>';
   for(const j of incoming(t,i)){
    const [u,v]=point(j);
    cell+=group('',dot(0,0,11,'#ffbb27','white',3),
     'style="--dx:'+(u-x)+'px;--dy:'+(v-y)+'px;animation:pathMerge 1.1s ease-in-out 2 both"')
   }
  }
  if(t.paths&&!bridge&&next.includes(i)&&(t.st<=3||t.hint))cell+=dot(0,0,r+4,'none','#fff249',6);
  if(bridge&&route.includes(i)&&i){
   const delay=route.indexOf(i)*1000/(route.length-1);
   cell+=group('bridgePop',dot(0,0,r,'#fff5ad',gold,4)+dots(ways[i],r*1.62,r*1.62,navy),'style="--delay:'+delay+'ms"')
  }
  if(!bridge&&(t.paths||secret&&t.suspects.includes(i)))cell=action('paths-cell-'+i,cell+dot(0,0,r+10,'transparent'),'道の角');
  art+=g(x,y,cell)
 }
 if(bridge){
  const frames=route.map((i,k)=>100*k/(route.length-1)+'%{transform:translate('+point(i)[0]+'px,'+point(i)[1]+'px)}').join('');
  art+='<style>@keyframes pathLight{'+frames+'}</style>'+group('',dot(0,0,26,'#fff88c88')+dot(0,0,15,'#fff777','white',5),'style="animation:pathLight 1s linear both"')
 }
 return art
}
function draw(t){
 const {tasks,at,paths,found}=t,task=tasks[Math.min(at,tasks.length-1)],{kind,options}=task;
 let art=g(413,432,board(t));
 if(kind==='block')return art+g(967,360,stop(),2.1)+g(967,502,dots(t.total,204,116));
 const symbol=kind==='corner'?question(0,0,1,navy):kind==='branch'?g(0,0,arrow(task.i===1?0:1),2):
  kind==='sequence'?g(0,0,arrow(0),1.7)+g(54,0,arrow(1),1.7):g(0,0,castle(),.82);
 if(paths){
  art+=action('paths-next-0',keyCap(860,154,88,81,path('M-12 -22L21 0L-12 22Z',green),false,'#fffdec',green),'次の道を光らせる')+
   g(1030,156,found.length?dots(found.length,172,102):t.flag?g(0,0,flag(),1.22):symbol,1);
 }else art+=g(969,167,symbol)+(t.lv===12?g(1051,167,castle(),.82):'');
 if(t.lv===1&&!found.length)return art;
 return art+options.map((v,j)=>{
  const correct=task.n===v;
  const body=kind==='sequence'?v.split('').map((k,i)=>g((i-(v.length-1)/2)*53,0,arrow(+k),1.27)).join(''):dots(v,227,117);
  return action('paths-pick-'+j,keyCap(968,320+j*166,302,137,body,correct&&(locked||t.hint&&t.errors>=2),'#fffef9',t.hint===j+1?red:gold),'えらぶ')
 }).join('')
}
function answer(k,i){
 if(locked)return;
 const {tasks,at,paths,walk,found}=q,task=tasks[at];
 state.session.touched=true;
 if(paths&&k!=='pick'){
  if(k==='next'){
   const j=paths.findIndex((p,j)=>!found.includes(j));
   if(j<0){q.walk=[0];q.found=[]}
   else{q.walk=paths[j].slice();found.push(j)}
  }else{
   if(q.exits.includes(walk.at(-1))||!i)q.walk=[0];
   const test=[...q.walk,i],j=paths.findIndex(p=>test.every((a,b)=>p[b]===a));
   if(j!==-1){
    q.walk=test;
    if(paths[j].length===test.length&&!found.includes(j))found.push(j)
   }else if(i)q.walk=[0]
  }
  q.hint=null;return touchSave()
 }
 if((k==='cell'?i:task.options[i])!==task.n)return wrong(i);
 q.hint=null;
 if(++q.at===tasks.length)return win();
 nextMove()
}
function preview(){
 const p='M-116 115H116V-110H-116V115M0 115V-110M-116 0H116';
 return g(0,216,box(-165,-164,330,328,30,'#a4dc86')+line(p,green,24)+line(p,'#fff8d0',17)+
  line('M-116 115H0V0H116V-110','#ffa538',12)+g(-116,115,house(),1.22)+g(116,-110,castle(),1.12)+dot(0,0,18,'#fff998',gold,5))
}
function bridge(t){
 if(!t?.route)return '';
 return group('bridgeTrack',box(0,0,1180,820,0,'#d6fce9ee')+g(590,425,board(t,true),1.04))
}
registerType('paths',{
 title:'みちの かず',name:'道の数',field:'#cff4de',bar:green,preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('paths-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,i)=>i+1,describe:t=>({part:'gem',number:t.total,color:t.color})
});
