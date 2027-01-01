import {registerType,legacyLevel,seq,range,g,box,dot,line,words,group,keyCap,action,
 locked,q,state,nextMove,wrong,win} from '../core.js';
import {pick,shuffle} from './frac.js';

const modes=['close','degree','light','zero','three','side','corner','cross','neighbors','four',
 'twos','extend','five','short','trial','parity','reverse','branch','check','chain'];
const spec=(lv,st)=>({lv,st,mode:modes[lv-1],n:lv<10?3:lv<13?4:lv<20?5:6,legacy:legacyLevel(lv)});
const cache=new Map();
// 横辺を行順に並べ、その後に縦辺。セルと頂点の番号も各々行順。
export function grid(n){
 if(cache.has(n))return cache.get(n);
 const m=n*(n+1),vertices=seq((n+1)**2,()=>[]),near=seq(2*m,()=>[]);
 const edges=seq(2*m,i=>{
  const u=i<m?i+Math.floor(i/n):i-m,v=u+(i<m?1:n+1);
  vertices[u].push(i);vertices[v].push(i);
  return [u,v]
 });
 const cells=seq(n*n,i=>{
  const v=m+i+Math.floor(i/n),a=[i,i+n,v,v+1];
  a.forEach(e=>near[e].push(i));return a
 });
 const neighbors=cells.map((a,i)=>a.flatMap(e=>near[e].filter(j=>i!==j)));
 const board={edges,cells,near,vertices,neighbors};
 cache.set(n,board);return board
}
const count=(a,on)=>a.reduce((s,i)=>s+(on[i]===1),0);
const numbers=(n,on)=>grid(n).cells.map(a=>count(a,on));
function loop(n,on){
 const {edges,vertices}=grid(n);
 const first=on.indexOf(1);
 if(first<0||vertices.some(a=>count(a,on)%2||count(a,on)>2))return false;
 const seen=new Set([first]),stack=[first];
 while(stack.length){
  for(const u of edges[stack.pop()])for(const e of vertices[u]){
   if(on[e]===1&&!seen.has(e)){seen.add(e);stack.push(e)}
  }
 }
 return seen.size===on.filter(v=>v===1).length
}
export function verify({n,given,clues},on){
 const a=numbers(n,on);
 return given.every(e=>on[e]===1)&&clues.every((v,i)=>v==null||a[i]===v)&&loop(n,on)
}

// 制約伝播と二分探索。上限に達した場合は「一意」と区別して null を返す。
export function solve({n,clues,given},limit=1600){
 const {edges,cells,vertices,near}=grid(n),results=[];
 const initial=new Int8Array(edges.length).fill(-1);
 given.forEach(e=>initial[e]=1);
 const constraints=vertices.map(a=>[a,-1]);
 clues.forEach((v,i)=>{if(v!=null)constraints.push([cells[i],v])});
 const score=edges.map((_,e)=>near[e].filter(i=>clues[i]!=null).length);
 function visit(on){
  if(--limit<0)return;
  let branch=-1,change=true;
  while(change){
   change=false;branch=-1;
   let best=-1;
   for(const [a,target] of constraints){
    let yes=0,open=0,last;
    for(const e of a){
     if(on[e]===1)yes++;
     if(on[e]<0){open++;last=e}
    }
    const need=target>=0?target-yes:yes?2-yes:open<2?0:-1;
    if(need>open||target<0&&yes>2||target>=0&&need<0)return;
    if(!open)continue;
    if(need===0||need===open){
     for(const e of a)if(on[e]<0)on[e]=need===0?0:1;
     change=true
    }else{
     const rank=(need===-1?0:10)+4-open+score[last];
     if(rank>best){best=rank;branch=last}
    }
   }
  }
  if(branch<0){
   if(loop(n,on))results.push(Array.from(on));
   return
  }
  for(const v of [1,0]){
   const copy=on.slice();copy[branch]=v;visit(copy);
   if(limit<0||results.length>=2)break
  }
 }
 visit(initial);
 return limit<0?null:results
}
function unique(t){
 const a=solve(t);
 return a?.length===1&&a[0].every((v,i)=>v===t.solution[i])
}
// 内側セルを1つずつ隣接セルまで広げ、共有辺を相殺して境界を取る。
function grow(n,st){
 const {neighbors}=grid(n),inside=new Set([pick(range(0,n*n-1))]);
 const target=Math.floor(n*n*(.38+st*.045))+pick([0,1,2]);
 for(let i=1;i<target;i++){
  const frontier=[...inside].flatMap(j=>neighbors[j].filter(k=>!inside.has(k)));
  if(!frontier.length)break;
  inside.add(pick(frontier))
 }
 return [...inside]
}
function boundary(n,inside){
 const {cells,edges}=grid(n),on=edges.map(()=>0);
 for(const i of inside)for(const e of cells[i])on[e]^=1;
 return on
}
function focus({lv,n,st},all){
 const {neighbors}=grid(n);
 const corners=[0,n-1,n*(n-1),n*n-1],side=neighbors.map((a,i)=>a.length===3?i:-1).filter(i=>i>=0);
 const find=(k,idx=all.map((_,i)=>i))=>idx.filter(i=>all[i]===k);
 const pair=(a,b)=>find(a).flatMap(i=>find(b,neighbors[i]).map(j=>[i,j]));
 if(lv===4)return find(0).slice(0,1);
 if(lv===5)return find(3).slice(0,1);
 if(lv===6)return find(3,st%2?corners:side).slice(0,1);
 if(lv===7)return find(2,corners).slice(0,1);
 if(lv===8)return find(0).slice(0,1);
 if(lv===9)return pair(st%2?3:0,3)[0]||[];
 if(lv===11)return pair(2,2)[0]||[];
 return null
}
// 「コ」の両端を結ぶと小さな輪ができる。そこに接する数字を隠して
// その場の本数だけでは判断できない分岐を作る。離れた所にも線を残す。
function fork(t,all){
 const {n,solution:on}=t,{cells,edges,near,vertices}=grid(n);
 for(const i of shuffle(range(0,all.length-1).filter(i=>all[i]===3))){
  const ring=cells[i],chord=ring.find(e=>!on[e]),ends=edges[chord];
  const exit=vertices[ends[0]].find(e=>on[e]&&!ring.includes(e));
  const distant=on.findIndex((v,e)=>v&&!ring.includes(e)&&!edges[e].some(u=>ends.includes(u)));
  if(exit==null||distant<0)continue;
  t.given=[...ring.filter(e=>on[e]),distant];
  t.clues=all.slice();near[chord].forEach(j=>t.clues[j]=null);
  if(unique(t)){t.branch=shuffle([chord,exit]);return true}
 }
 return false
}
function candidate(cfg,inside,safe=false){
 const {n,lv,st}=cfg,{edges,vertices,cells}=grid(n);
 const solution=boundary(n,inside);
 if(!loop(n,solution))return;
 const all=numbers(n,solution),keep=focus(cfg,all);
 if(keep&&!keep.length)return;
 const ids=range(0,all.length-1),lines=shuffle(range(0,edges.length-1).filter(e=>solution[e]));
 const t={...cfg,solution,clues:all.slice(),given:[],cross:[],tool:'line',color:pick(range(0,5))};
 if(lv<=2){
  t.clues.fill(null);t.given=lines.slice();
  const missing=lv===1?1+Math.floor(st/2):2+st;
  for(const e of lines){
   const given=t.given.filter(j=>j!==e);
   if(unique({...t,given}))t.given=given;
   if(lines.length-t.given.length===missing)break
  }
  if(lines.length===t.given.length||!safe&&lines.length-t.given.length<missing)return
 }else if(lv===17){
  t.given=lines;
  t.targets=shuffle(ids).slice(0,st+1);
  t.targets.forEach(i=>t.clues[i]=null);t.active=0
 }else{
  if(lv===14||lv===18){
   if(!fork(t,all))return
  }else if(lv===12){
   // 角に入る線を固定。もう一方の辺への延長が必須。
   const corner=vertices.find(a=>a.length===2&&count(a,solution)===2);
   if(!corner)return;
   t.given=[pick(corner)]
  }else if(lv<=7)t.given=lines.slice(0,Math.max(0,8-lv-Math.floor(st/2)));
  if(!unique(t))return;
  const remove=Math.ceil(n*n*(.1+st*.046+(lv>=10?.1:0)+(lv>=15?.08:0)));
  for(const i of shuffle(ids)){
   if(keep?.includes(i)||t.clues[i]==null)continue;
   t.clues[i]=null;
   if(!unique(t))t.clues[i]=all[i];
   if(t.clues.filter(v=>v==null).length>=remove)break
  }
  if(!safe&&[15,20].includes(lv)&&solve(t,lv===20?3:1)!==null)return;
  if(!safe&&t.clues.every(v=>v!=null))return
 }
 if(lv===16||lv===20){
  // 縦の境界を横切る横辺。閉路は必ず偶数回横切る。
  const x=pick(range(1,n-2).filter(x=>solution.some((v,e)=>v&&e<n*(n+1)&&e%n===x)));
  if(x==null)return;
  t.cut=seq(n+1,y=>y*n+x)
 }
 if(!verify(t,solution)||!unique(t))return;
 t.on=solution.map((_,e)=>Number(t.given.includes(e)));
 return t
}
// 上限では盤の寸法と主題を保ち、手がかりの間引きや分岐の深さを緩める。
function generate(cfg){
 for(let i=0;i<24;i++){
  const t=candidate(cfg,grow(cfg.n,cfg.st));
  if(t)return t
 }
 const fallback={3:cfg.lv===9?[0,1,2,3,5]:[0,1,2,3],4:[0,1,4,5,6,7,8,9,10,12,13],
  5:[0,2,5,6,7,8,10,11,12,13,14,15,16,17,18,20],6:[0,1,2,3,6,7,8,12,13,14,15,18,19,20,21,24,25,26,27,30,31,32]};
 return candidate(cfg,fallback[cfg.n],true)
}

const navy='#384381',blue='#288cc9',green='#10835c',gold='#efa323',red='#cb4861';
const button=(act,art,text)=>action('wakka-'+act,art,text);
function prompt(t){
 return ['','せんを つないで わっかを とじよう','えだわかれも こうさも しないよ',
  'まわりの せんが かずと あうと ひかるよ','０の まわりに せんは ひかないよ',
  '３の まわりに せんを ３ぼん','はしの ３から かんがえよう','すみの ２から かんがえよう',
  'ひかない ところには × を おけるよ','となりあう かずを よく みよう','わっかを ひとつ つくろう',
  'となりあう ２と ２に ちゅうもく','せんの はしを のばそう','わっかを ひとつ つくろう',
  'ちいさい わっかで とじないように','かりおきで ためして みよう','きいろの せんを よこぎるのは ぐうすう ぼん',
  '？に はいる かずを えらぼう','どちらなら ちいさな わっかに ならない？',
  'せんと × を たしかめよう','かりおきと ぐうすうを つかおう'][t.lv]
}
function draw(t){
 const {n,lv,clues,on,given,targets,tool}=t,{cells,edges,vertices}=grid(n);
 const d=570/n,px=i=>422+(i%(n+1)-n/2)*d,py=i=>457+(Math.floor(i/(n+1))-n/2)*d;
 let a=words(590,105,prompt(t),33,navy)+box(94,139,656,636,37,'#ffffffdf','#b0caed',4);
 const counts=numbers(n,on);
 a+=cells.map((_,i)=>{
  const x=137+(i%n+.5)*d,y=172+(Math.floor(i/n)+.5)*d;
  const v=clues[i],active=targets?.[t.active]===i,missing=targets?.includes(i)&&v==null;
  const ok=v!=null&&v===counts[i],over=v!=null&&v<counts[i];
  const shade=active?'#ffeaa0':ok?'#bef4bf':over?'#ffe1e0':'#eff4ff';
  const tile=box(x-d*.42,y-d*.42,d*.84,d*.84,d*.11,shade,active?gold:'none',4);
  const digit=v==null&&!missing?'':words(x,y,missing?'？':v,Math.min(62,d*.47),ok?green:over?red:navy);
  const marks=lv===3&&v?seq(v,k=>dot(x+(k-(v-1)/2)*23,y+48,8,k<counts[i]?green:'white',green,2)).join(''):'';
  const cell=tile+digit+marks;
  return targets?.includes(i)?button('cell-'+i,cell,'かずを えらびなおす'):cell
 }).join('');
 if(t.cut){
  const x=137+(t.cut[0]+.22)*d;
  a+=line('M'+x+' 151V763',gold,6,'stroke-dasharray="9 13" pointer-events="none"')
 }
 a+=edges.map(([u,v],e)=>{
  const fixed=given.includes(e),x=(px(u)+px(v))/2,y=(py(u)+py(v))/2;
  const stroke=on[e]?fixed?navy:t.trial&&!t.trial.on[e]?red:blue:'#b4c8dc';
  const branch=lv===18&&t.branch.includes(e),cross=t.cross.includes(e)||locked&&lv===19&&!on[e];
  const art=(branch?box(-d*.35,-18,d*.7,36,15,'#ffe5a0'):'')+
   line('M'+(-d/2)+' 0h'+d,stroke,on[e]?12:4,on[e]?'':'stroke-dasharray="6 8"')+
   (cross?line('M-11 -11L11 11M11 -11L-11 11',red,7):'');
  const hit=box(-d*.37,-Math.min(30,d*.23),d*.74,Math.min(60,d*.46),12,'transparent');
  return g(x,y,fixed||targets?art:button('edge-'+e,art+hit,'へん '+(e+1)),1,v-u===1?0:90)
 }).join('');
 a+=vertices.map((es,i)=>dot(px(i),py(i),10,count(es,on)>2?red:navy,'white',2)).join('');
 const key=(k,y,text,active=false,w=283,x=945,h=77)=>button(k,keyCap(x,y,w,h,words(0,0,text,28,navy),
  false,active?'#ffe887':'white',active?gold:'#88afe0'),text);
 if(targets){
  a+=words(945,216,'？の まわりは',28,navy)+words(945,263,'なんぼん？',28,navy)+
   seq(4,i=>key('num-'+i,353+Math.floor(i/2)*111,''+i,false,113,880+i%2*130,89)).join('')
 }else{
  a+=words(945,187,'わっかは １つ',30,navy)+words(945,227,'てんから てんへ',24,navy);
  if(lv>=8)a+=key('line',307,'せん',tool==='line',137,870)+key('cross',307,'×',tool==='cross',137,1020);
  else a+=words(945,313,'タッチで ひく・けす',24,navy);
  if([15,20].includes(lv)){
   a+=key('trial',412,t.trial?'ここで きめる':'かりおき',!!t.trial);
   if(t.trial)a+=key('back',504,'もとに もどす')
  }else a+=key('reset',418,'やりなおす');
  if(t.cut)a+=words(945,588,'よこぎる せん　'+count(t.cut,on)+'ほん',24,navy);
  if(lv===19)a+=words(945,541,locked?'ぜんぶ ぴったり！':'のこり '+(edges.length-on.filter(Boolean).length-t.cross.length)+'ほん',25,navy)
 }
 if(t.hint)a+=words(945,633,t.hint,23,red);
 a+=button('check',group(t.hint?'zuRetry':'',keyCap(945,710,298,94,words(0,0,'かんせい',34,'white'),false,green,'#086043')),'かんせい');
 return a
}
function answer(k,i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 const {on,given,clues,targets,cross,tool}=q;
 if(k==='check'){
  if(targets?.some(j=>clues[j]==null))return wrong('？を うめよう');
  if(verify(q,on))return win();
  const a=numbers(q.n,on);
  return wrong(clues.some((v,j)=>v!=null&&a[j]!==v)?'かずを みなおそう':'わっかは １つかな？')
 }
 if(targets){
  if(k==='cell'&&targets.includes(i))q.active=targets.indexOf(i);
  else if(k==='num'&&i>=0&&i<=3){
   clues[targets[q.active]]=i;
   const j=targets.findIndex(c=>clues[c]==null);q.active=j<0?(q.active+1)%targets.length:j
  }else return
 }else if(k==='edge'&&i>=0&&i<on.length&&!given.includes(i)){
  const pos=cross.indexOf(i);
  if(pos>=0)cross.splice(pos,1);
  if(tool==='line')on[i]=1-on[i];
  else{on[i]=0;if(pos<0)cross.push(i)}
 }else if(k==='line'||k==='cross')q.tool=k;
 else if(k==='trial')q.trial=q.trial?null:{on:on.slice(),cross:cross.slice()};
 else if(k==='back'&&q.trial){q.on=q.trial.on;q.cross=q.trial.cross;q.trial=null}
 else if(k==='reset'){q.on=on.map((_,j)=>Number(given.includes(j)));q.cross=[];q.tool='line'}
 else return;
 nextMove()
}
function preview(){
 return g(0,205,box(-164,-164,328,328,38,'white')+
  line('M-124 -124H124V124H0V0H-124Z',blue,14)+
  seq(9,i=>dot((i%3-1)*124,(Math.floor(i/3)-1)*124,12,navy)).join('')+
  words(-62,-62,3,50,green)+words(62,62,3,50,green))
}
function bridge(t){
 if(!Number.isInteger(t?.n)||t.n<1||!Array.isArray(t.on)||t.on.length!==2*t.n*(t.n+1)||
  !Array.isArray(t.given)||!Array.isArray(t.clues)||t.clues.length!==t.n*t.n||
  t.cross&&!Array.isArray(t.cross)||t.trial&&!Array.isArray(t.trial.on)||!verify(t,t.on))return '';
 const {n,on,given,clues,lv}=t,{cells,edges,vertices}=grid(n);
 const d=570/n,px=i=>422+(i%(n+1)-n/2)*d,py=i=>457+(Math.floor(i/(n+1))-n/2)*d;
 const point=i=>[px(i),py(i)];
 let art=box(94,139,656,636,37,'#ffffffdf','#b0caed',4);
 // 左辺を横切るたびに内外が入れ替わる。凹んだ輪でも星を内側に置く。
 const inside=[];
 let within=false;
 cells.forEach((es,i)=>{
  if(i%n===0)within=false;
  if(on[es[2]])within=!within;
  const x=137+(i%n+.5)*d,y=172+(Math.floor(i/n)+.5)*d;
  if(within)inside.push([x,y]);
  const active=t.targets?.[t.active]===i;
  art+=box(x-d*.42,y-d*.42,d*.84,d*.84,d*.11,active?'#ffeaa0':clues[i]==null?'#eff4ff':'#bef4bf',active?gold:'none',4)
 });
 if(t.cut?.length)art+=line('M'+(137+(t.cut[0]+.22)*d)+' 151V763',gold,6,'stroke-dasharray="9 13"');
 edges.forEach(([u,v],e)=>{
  if(on[e])return;
  const cross=t.cross?.includes(e)||lv===19;
  const guide=line('M'+(-d/2)+' 0h'+d,'#b4c8dc',4,'stroke-dasharray="6 8"')+
   (cross?line('M-11 -11L11 11M11 -11L-11 11',red,7):'');
  art+=g((px(u)+px(v))/2,(py(u)+py(v))/2,guide,1,v-u===1?0:90)
 });
 // on の最初の辺から、各頂点でもう一方の辺に進む。固定線・仮置きの色も残す。
 const length=on.filter(v=>v===1).length;
 let e=on.indexOf(1),u=edges[e][0],outline='M'+point(u),trace='';
 for(let i=0;i<length;i++){
  const v=edges[e][0]===u?edges[e][1]:edges[e][0];
  const stroke=given.includes(e)?navy:t.trial&&!t.trial.on[e]?red:blue;
  const delay=Math.round(850*i/length),duration=Math.round(850*(i+1)/length)-delay;
  trace+=line('M'+point(u)+'L'+point(v),stroke,12,
   `pathLength="1" class="bridgeStroke" style="--delay:${delay}ms;--duration:${duration}ms"`);
  outline+='L'+point(v);
  e=vertices[v].find(j=>on[j]===1&&j!==e);u=v
 }
 art+=group('bridgeRay bridgeGlow',`<path d="${outline}Z" fill="#ffec77"/>`,'style="--delay:.85s"')+
  group('bridgePen',trace)+vertices.map((_,i)=>dot(px(i),py(i),10,navy,'white',2)).join('');
 const star=box(-35,-35,70,70,0,'#ed8627',null,0,'class="bridgeStar"')+
  box(-29,-29,58,58,0,'#ffdf38',null,0,'class="bridgeStar"')+dot(-5,-5,5,'white');
 const count=Math.min(3,inside.length);
 art+=seq(count,i=>g(...inside[Math.floor((i+.5)*inside.length/count)],
  group('bridgeFlash',star,`style="--delay:${850+i*25}ms"`),Math.min(1.4,d/110))).join('');
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+art)
}
registerType('wakka',{
 title:'わっか',name:'輪',field:'#e3efff',bar:navy,preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('wakka-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,message)=>message,describe:t=>({part:'gem',number:1,color:t.color})
});
