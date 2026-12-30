import {registerType,seq,repeat,pick,shuffle,q,state,locked,wrong,win,nextMove,action,
 g,box,dot,words,line,group} from '../core.js';

function graph({w,h,edges}){
 const adj=seq(w*h,()=>[]);
 for(const [a,b] of edges){adj[a].push(b);adj[b].push(a)}
 return adj
}
// 同じ層から来た経路は全て数え、点線用の親は一本だけ残す。
function bfs(adj,s,end,skip=-1){
 const dist=adj.map(()=>Infinity),count=adj.map(()=>0),prev=[],queue=[s];
 dist[s]=0;count[s]=1;
 for(const a of queue)for(const b of adj[a]){
  if(b===skip)continue;
  if(dist[b]===Infinity){
   dist[b]=dist[a]+1;prev[b]=a;queue.push(b)
  }
  if(dist[b]===dist[a]+1)count[b]+=count[a]
 }
 const path=[];
 if(count[end])for(let i=end;i!=null;i=prev[i])path.unshift(i);
 return {steps:dist[end],ways:count[end],path}
}
export function solve(t){
 const adj=graph(t);
 if(t.via!=null){
  const a=bfs(adj,t.start,t.via),b=bfs(adj,t.via,t.goals[0]);
  return {steps:a.steps+b.steps,ways:a.ways*b.ways,path:a.path.concat(b.path.slice(1))}
 }
 const results=t.goals.map(end=>bfs(adj,t.start,end)).sort((a,b)=>a.steps-b.steps);
 const [best,other]=results;
 if(other&&other.steps===best.steps)best.ways+=other.ways;
 return best
}
const edge=(a,b)=>a<b?[a,b]:[b,a];
const segments=p=>p.slice(1).map((b,i)=>edge(p[i],b));
const manhattan=(a,b,w)=>Math.abs(a%w-b%w)+Math.abs(Math.floor(a/w)-Math.floor(b/w));
function validate(t){
 const {lv,w,start,goals}=t,adj=graph(t),{steps,ways,path}=solve(t);
 if(!steps||!Number.isFinite(steps)||ways!==(lv===6?2:1))return;
 const end=path.at(-1);
 const turns=p=>p.slice(2).filter((v,i)=>v-p[i+1]!==p[i+1]-p[i]).length;
 if(lv===1&&Math.abs(t.routes[0].length-t.routes[1].length)<4)return;
 if(lv===3&&turns(path)<=turns(t.routes.find(p=>p.length!==path.length)))return;
 if(lv===4&&adj[start].length!==3)return;
 if(lv===5||lv===16){
  const common=t.routes[0].filter((x,i)=>t.routes[1][i]===x);
  if(common.length<(lv===5?2:4))return
 }
 if(lv===8||lv===20){
  const d=manhattan(start,end,w);
  if(manhattan(path[1],end,w)<=d)return;
  if(!adj[start].some(i=>manhattan(i,end,w)<d&&Number.isFinite(bfs(adj,i,end,start).steps)))return
 }
 if(lv===9||lv===15){
  const open=graph({...t,edges:t.edges.concat(t.blocked)});
  if(!t.blocked.length||bfs(open,start,end).steps>=steps)return
 }
 if(lv===11&&(path.slice(0,-1).includes(end)||steps<=bfs(adj,start,end).steps||new Set(path).size<path.length))return;
 if(lv===12&&goals.some(i=>!Number.isFinite(bfs(adj,start,i).steps)))return;
 if(lv>=10&&steps<6)return;
 const forks=path.filter(i=>adj[i].length>=3).length;
 if([7,13,14,15,17,18,20].includes(lv)&&forks<(lv===18?4:2))return;
 if(lv===17&&adj[end].length<2||lv===18&&adj[start].length<2)return;
 // 行き止まりを分岐として水増ししない。通った頂点を取り除いても
 // 別の一歩から目的地まで到達できる場所を数える。
 if([10,13,14,17,18].includes(lv)){
  const rest=adj.map(a=>a.slice());
  let choices=0;
  for(const [j,a] of path.slice(0,-1).entries()){
   const next=rest[a];
   for(const b of next)rest[b]=rest[b].filter(i=>i!==a);
   rest[a]=[];
   if(next.some(b=>b!==path[j+1]&&bfs(rest,b,end).ways))choices++
  }
  if(choices<(lv===18?3:lv===13?2:1))return;
  if(lv===14&&steps<manhattan(start,end,w)+2)return
 }
 return {...t,shortest:steps,ways,solution:path,walk:[start],reverse:lv===17?[end]:null}
}
// 導入は道の形を組み立て、同じ格子辺は一度だけ登録する。
function paths(lv,st){
 const k=[3,15].includes(lv)?2+Math.floor(st/2):1+st,h=st>3?3:2;
 const R=n=>'R'.repeat(n),U=n=>'U'.repeat(n),D=n=>'D'.repeat(n);
 const top=(n,a)=>U(a)+R(n)+D(a),bottom=(n,a)=>D(a)+R(n)+U(a);
 let lines=[R(k),top(k,lv===1?h:1)],block=[];
 switch(lv){
  case 3:lines=['RU'.repeat(k),U(k+1)+R(k)+'D'];break;
  case 4:lines=[R(k+1),top(k+1,h),bottom(k+1,1)];break;
  case 5:lines=['U'+R(k)+'R','U'+top(k,1)+'R'];break;
  case 6:lines=[R(k)+U(h),U(h)+R(k)];break;
  case 7:lines=[R(k+3),top(k,1)+R(3),R(k+1)+bottom(2,h)];break;
  case 8:lines=[top(k+2,1),'R'+bottom(k,h)+'R'];break;
  case 9:lines=[top(k+1,1),bottom(k+1,h),R(k+1)];block=[[2,1]];break;
  case 15:lines=['RR'+top(k,1)+'RR','RR'+bottom(k,h)+'RR',R(k+4),bottom(2,1)+R(k+2),R(k+2)+bottom(2,1)];block=[[2,3]];break;
  case 16:lines=['URR'+top(k,1)+'RD','URR'+bottom(k,h)+'RD'];break;
  case 19:lines=['UR'+top(k+1,1)+'R','UR'+bottom(k+1,2)+'R'];break
 }
 const coords=lines.map(s=>{
  let x=0,y=0;
  return [[0,0],...[...s].map(c=>[x+=+(c==='R'),y+=(c==='D')-(c==='U')])]
 });
 const w=1+Math.max(...coords.flat().map(p=>p[0])),ys=coords.flat().map(p=>p[1]);
 const low=Math.min(...ys),height=Math.max(...ys)-low+1;
 const routes=coords.map(p=>p.map(([x,y])=>(y-low)*w+x));
 const blocked=block.map(([i,j])=>segments(routes[i])[j]);
 const all=new Map(routes.flatMap(segments).map(pair=>[pair.join(),pair]));
 for(const pair of blocked)all.delete(pair.join());
 return {w,h:height,routes,edges:[...all.values()],blocked,start:routes[0][0],goals:[routes[0].at(-1)]}
}
// 大きな地図では格子辺を間引き、家から届かない小島を除く。
export function randomMap(lv,st,seed){
 const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const w=6+Math.floor(st/2),h=st<=2?5:st===5?7:6;
 const start=lv===20?(h-2)*w+1:w*(h-1),end=lv===20?2*w-2:w-1;
 const goals=lv===12?[end,w*h-1]:[end];
 const t={lv,st,w,h,start,goals,blocked:[],edges:[]};
 if(lv===11)t.via=(1+Math.floor(rnd()*(h-2)))*w+1+Math.floor(rnd()*(w-2));
 for(let i=0;i<w*h;i++){
  if(i%w<w-1&&rnd()<.66)t.edges.push([i,i+1]);
  if(i+w<w*h&&rnd()<.66)t.edges.push([i,i+w])
 }
 const adj=graph(t),seen=new Set([start]);
 for(const i of seen)for(const j of adj[i])seen.add(j);
 if(seen.size<w*h*.68)return;
 t.edges=t.edges.filter(([i])=>seen.has(i));
 return validate(t)
}
const backup={
 10:[[13,36,79,101,113],[2,15,36,64,90],[15,36,64,76,83],[32,48,76,106,187],[21,29,76,115,218]],
 11:[[76,175,648,821,913],[586,1055,1241,1317,1413],[86,95,237,305,366],[63,162,395,428,484],[32,932,1170,1747,1833]],
 12:[[10,11,13,23,27],[2,9,10,13,23],[3,12,14,15,27],[19,20,22,25,27],[12,19,22,27,29]],
 13:[[13,36,79,101,113],[2,15,36,64,125],[15,36,64,76,101],[32,48,76,106,187],[21,29,76,115,218]],
 14:[[178,235,307,323,459],[2,125,211,219,344],[101,210,296,365,714],[187,266,361,387,388],[29,465,484,500,501]],
 17:[[145,178,235,281,360],[15,90,219,230,323],[15,101,190,219,233],[106,221,230,242,361],[313,388,484,495,500]],
 18:[[101,145,323,381,431],[15,64,309,344,382],[64,185,210,219,233],[221,354,361,388,389],[115,218,373,495,500]],
 20:[[755,1244,1631,1699,1712],[201,464,564,816,890],[564,1434,2306,2466,2982],[558,835,951,1048,1084],[217,395,414,1093,1190]],
};
function spec(lv,st){return {lv,st}}
function generate({lv,st}){
 const seeds=backup[lv]?.[st-1];
 for(let i=0;i<=16;i++){
  let t;
  if(seeds){
   const seed=i<15?Math.floor(Math.random()*4294967296):i===15?pick(seeds):seeds[0];
   t=randomMap(lv,st,seed)
  }else t=paths(lv,st);
  if(!t)continue;
  const {w,h}=t,lr=pick([true,false]),ud=pick([true,false]);
  function flip(i){
   const col=i%w,row=Math.floor(i/w);
   return (ud?h-1-row:row)*w+(lr?w-1-col:col)
  }
  const transform=p=>p.map(flip);
  const board=validate({lv,st,w,h,edges:t.edges.map(transform),blocked:t.blocked.map(transform),
   start:flip(t.start),goals:transform(t.goals),via:t.via==null?null:flip(t.via),
   routes:t.routes?shuffle(t.routes.map(transform)):null});
  if(board)return {...board,color:pick([0,1,2,3,4,5])}
 }
 throw Error('道の長さと本数を確認してください')
}
function answer(a,i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 const path=q.reverse||q.walk;
 if(a==='undo'){
  if(q.lv===1)q.walk=[q.start];
  else if(path.length>1)path.pop();
  return nextMove()
 }
 if(a==='choose'&&q.lv===1)q.walk=q.routes[i].slice();
 else{
  if(!graph(q)[path.at(-1)].includes(i))return;
  path.push(i)
 }
 const p=q.reverse||q.walk,end=p.at(-1);
 if(q.reverse?end===q.start:q.goals.includes(end)){
  if(q.via!=null&&!p.includes(q.via))return wrong('via');
  if(p.length-1!==q.shortest)return wrong('long');
  if(!q.reverse)return win();
  q.plan=q.reverse.slice().reverse();q.reverse=null
 }
 nextMove()
}
const grass='#d9f5cf',sand='#f7e8b0',rim='#cbb26a',orange='#ff9f2e';
function draw(t){
 const {start,goals,w,h,shortest,walk,reverse,hint,via}=t;
 const path=reverse||walk,pos=path.at(-1),adj=graph(t),n=path.length-1;
 const d=Math.min(930/(w-1),515/(h-1),254);
 const xy=i=>[590+(i%w-(w-1)/2)*d,488+(Math.floor(i/w)-(h-1)/2)*d];
 const lanes=pairs=>pairs.map(([a,b])=>'M'+xy(a).join(' ')+'L'+xy(b).join(' ')).join('');
 const map=lanes(t.edges),route=lanes(segments(path)),intro=t.lv===1;
 let art=line(map,sand,37)+line(map,'#fffbe8',24);
 if(intro){
  t.routes.forEach((p,i)=>{
   const shape=lanes(segments(p));
   art+=action('routes-choose-'+i,line(shape,i?'#db93cc':'#6fc9df',13)+line(shape,'transparent',77),'みち '+(i+1))
  })
 }
 for(const [a,b] of t.blocked){
  const [x,y]=xy(a),[u,v]=xy(b);
  art+=words((x+u)/2,(y+v)/2,'🚧',44)
 }
 if(t.lv===19){
  const scale=['#ee7491','#45b5c8','#8f7ed7','#eb9535','#59bb68'];
  t.routes.forEach(p=>segments(p).forEach(([a,b],i)=>{
   const [x,y]=xy(a),[u,v]=xy(b);
   art+=dot((x+u)/2,(y+v)/2,9,scale[i%5],'#fff',2)
  }))
 }
 if(route)art+=line(route,orange,12);
 if(hint||t.plan&&!locked)art+=line(lanes(segments(t.solution)),'#388ed7',9,'stroke-dasharray="5 15"');
 const circles=[],buttons=[];
 adj.forEach((neighbors,i)=>{
  if(!neighbors.length)return;
  const [x,y]=xy(i),next=adj[pos].includes(i);
  const item=i===start?'🏠':goals.includes(i)?'🏰':i===via?walk.includes(i)?'✅':'📮':null;
  // 端点の絵で道や工事中の印を隠さない。上に道があれば格子のすき間に置く。
  const above=neighbors.includes(i-w)||t.blocked.some(e=>e.includes(i)&&e.includes(i-w));
  const mx=above?(i%w<w/2?-1:1)*Math.min(48,d/2):0,my=above?-Math.min(44,d/2):-51;
  const mark=item?words(mx,my,item,Math.min(51,d*.43)):'';
  const near=next&&!intro?dot(0,0,27,'none',orange,5):'';
  circles.push(g(x,y,dot(0,0,15,'white',rim,3)+near+mark));
  if(next&&!intro){
   buttons.push(g(x,y,action('routes-step-'+i,dot(0,0,Math.min(48,d*.46),'transparent')+
    (item?dot(mx,my,29,'transparent'):''),item||'つぎの こうさてん')))
  }
 });
 art+=group('',circles.join('')+g(...xy(pos),group(hint?'zuRetry':n?'ronriIn':'',words(0,0,'👸',56))),'pointer-events="none"')+buttons.join('');
 const total=Math.max(shortest,n),gap=Math.min(31,685/total);
 art+=g(590,113,box(-363,-37,726,74,37,'#fffdf5','#f4dda4',4)+repeat(total,i=>{
  const x=(i-(total-1)/2)*gap;
  return dot(x,0,Math.min(gap*.37,11),i>=n?'none':i<shortest?orange:'#ee3333',
   t.lv===14&&i%3===2?'#349e8f':'#b98a2e',3)
 }));
 if(n)art+=g(107,113,action('routes-undo-0',box(-93,-42,186,84,42,'white',rim,4)+words(0,0,'↩ もどる',31,'#805120'),'もどる'));
 const label=hint==='via'?'📮 さきに':reverse?'🏰 → 🏠':via!=null?'📮 → 🏰':
  t.goals.length===2?'ちかい 🏰':intro?'みちを えらぶ':'🏠 → 🏰';
 art+=words(1061,112,label,intro?26:32,'#297348');
 return art
}
function preview(){
 const d='M-116 290V95H116V290M-116 290H116';
 return line(d,sand,42)+line(d,'#fffbe8',26)+line('M-116 290H116',orange,12)+
  dot(-116,95,14,'white',rim,3)+dot(116,95,14,'white',rim,3)+words(-112,292,'🏠',94)+words(115,292,'🏰',95)+words(0,98,'👸',78)
}
function bridge(t){
 if(!t?.w||!t.h||![t.walk,t.edges,t.goals].every(Array.isArray)||t.walk.length<2||
  t.walk[0]!==t.start||!t.goals.includes(t.walk.at(-1))||t.walk.length!==t.shortest+1||
  t.via!=null&&!t.walk.includes(t.via)||
  (t.lv===1||t.lv===19)&&(!Array.isArray(t.routes)||!t.routes.every(Array.isArray)))return '';
 const {w,h,edges,walk}=t,d=Math.min(930/(w-1),515/(h-1),254);
 if(!edges.every(e=>Array.isArray(e)&&e.length===2&&e.every(i=>Number.isInteger(i)&&i>=0&&i<w*h)))return '';
 const xy=i=>[590+(i%w-(w-1)/2)*d,488+(Math.floor(i/w)-(h-1)/2)*d];
 const adj=graph(t);
 if(!walk.every((v,i)=>!i||adj[walk[i-1]]?.includes(v)))return '';
 const lanes=pairs=>pairs.map(([a,b])=>'M'+xy(a)+'L'+xy(b)).join('');
 const map=lanes(edges);
 let art=line(map,sand,37)+line(map,'#fffbe8',24);
 if(t.lv===1)art+=t.routes.map((p,i)=>line(lanes(segments(p)),i?'#db93cc':'#6fc9df',13)).join('');
 if(t.lv===19){
  const scale=['#ee7491','#45b5c8','#8f7ed7','#eb9535','#59bb68'];
  for(const p of t.routes)segments(p).forEach(([a,b],i)=>{
   const [x,y]=xy(a),[u,v]=xy(b);
   art+=dot((x+u)/2,(y+v)/2,9,scale[i%5],'#fff',2)
  })
 }
 // segments は辺の両端を番号順にするので、光の進む向きには歩いた順をそのまま使う。
 const route='M'+walk.map(xy).join('L');
 const trace=(color,width)=>line(route,color,width,'class="bridgeStroke" pathLength="1"');
 art+=line(route,orange,12)+group('bridgePen',trace(orange,21)+trace('#fff68a',11),
  'style="--delay:0s;--duration:.9s"');
 art+=adj.map((neighbors,i)=>{
  if(!neighbors.length)return '';
  const j=walk.indexOf(i);
  const light=j<0?'':group('bridgeLamp',dot(0,0,15,'#ffef56',orange,4)+dot(-4,-4,5,'white'),
   `style="--delay:${Math.round(900*j/t.shortest)}ms"`);
  return g(...xy(i),dot(0,0,15,'white',rim,3)+light)
 }).join('');
 const star=box(-53,-53,106,106,0,'#e78022',null,0,'class="bridgeStar"')+
  box(-45,-45,90,90,0,'#ffdc39',null,0,'class="bridgeStar"')+dot(-9,-8,6,'#fff8c5');
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+art+g(...xy(walk.at(-1)),group('bridgeFlash',star)))
}
registerType('routes',{
 title:'いちばん ちかい みち',name:'いちばん近い道',field:grass,bar:'#408a54',preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('routes-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,s)=>s,describe:t=>({part:'gem',number:t.shortest,color:t.color})
});
