import {registerType,legacyLevel,pick,shuffle,repeat,g,dot,box,line,group,question,spark} from '../core.js';
import {transform} from './tsunagu.js';
import {indices,same,cell,frame,gridLines,button,passive,warn,panel,boardState,edit,play,hint,operate} from '../puzzle.js';

const modes=['count','none','separate','five','far','ends','many','standard','overlap','single',
 'six','between','reverse','empty','order','degree','restore','branch','rays','minimal'];
function spec(lv,st){
 const n=lv<=2?4:lv<11?5:lv===20?7:6;
 const count=[11,9,8,8,7,7,6,6,5,4,6,5,3,0,0,0,0,0,0,0][lv-1];
 return {lv,st,n,count:count?Math.max(1,count-st+1):0,mode:modes[lv-1],legacy:legacyLevel(lv)}
}
// 上右下左が各1ビット。操作は 空→黒→縦→横→曲がり4種→空。
const cycle=[0,-1,5,10,3,6,12,9],dirs=[[0,-1],[1,0],[0,1],[-1,0]];
const uses=dirs.map((_,d)=>cycle.reduce((m,v,k)=>v>0&&v&(1<<d)?m|1<<k:m,0));
const bit=v=>1<<cycle.indexOf(v);
function graph(n){
 return indices(n*n).map(i=>{
  const x=i%n,y=Math.floor(i/n);
  return dirs.map(([dx,dy],d)=>{
   const ray=[];
   for(let a=x+dx,b=y+dy;a>=0&&a<n&&b>=0&&b<n;a+=dx,b+=dy)ray.push(b*n+a);
   return {ray,j:ray[0],on:uses[d],back:uses[(d+2)%4]}
  })
 })
}
function walk(net,a){
 const first=a.findIndex(v=>v>0),order=[];
 if(first<0)return order;
 let prev=-1,i=first;
 do{
  order.push(i);
  const e=net[i].find(({j,on})=>j!=null&&j!==prev&&(on&bit(a[i])));
  if(!e)return [];
  prev=i;i=e.j
 }while(i!==first&&order.length<net.length);
 return i===first?order:[]
}
// 候補集合のビットは cycle の添字。矢印の0と未入力を区別し、線の向きまで含めて数える。
function search(net,{arrows,clues,initial},relax='',budget=Infinity){
 const answers=[],rays=[];
 const domains=net.map((neighbors,i)=>{
  if(arrows[i]>=0){
   if(clues[i]>=0)rays.push([neighbors[arrows[i]].ray,clues[i]]);
   return 1
  }
  let m=initial[i]?bit(initial[i]):254;
  for(const e of neighbors)if(e.j==null)m&=~e.on;
  return m
 });
 function visit(a){
  if(--budget<0)return;
  let change=true;
  while(change){
   change=false;
   for(let i=0;i<a.length;i++){
    let m=a[i];
    for(const {j,on,back} of net[i])if(j!=null){
     if(a[j]===2&&relax!=='touch')m&=~2;
     if(!(a[j]&back))m&=~on;
     if(!(a[j]&~back))m&=on
    }
    if(!m)return;
    if(m!==a[i]){a[i]=m;change=true}
   }
   for(const [cells,count] of rays){
    let need=count,free=0;
    for(const j of cells)if(a[j]===2)need--;else if(a[j]&2)free++;
    if(need<0||need>free)return;
    if(free&&(need===0||need===free)){
     for(const j of cells)if(a[j]!==2&&a[j]&2)a[j]=need?2:a[j]&~2;
     change=true
    }
   }
  }
  let best=-1,size=8;
  for(let i=0;i<a.length;i++){
   if(!(a[i]&(a[i]-1)))continue;
   let count=0;
   for(let m=a[i];m;m&=m-1)count++;
   if(count<size){size=count;best=i}
  }
  if(best<0){
   const cells=a.map(m=>cycle[31-Math.clz32(m)]),used=cells.filter(v=>v>0).length;
   if(used&&(relax==='split'||walk(net,cells).length===used))answers.push(cells);
   return
  }
  const list=[];
  for(let m=a[best];m;m&=m-1)list.push(m&-m);
  for(const v of list){
   const copy=a.slice();copy[best]=v;visit(copy);
   if(answers.length>=2||budget<0)return
  }
 }
 visit(domains);return budget<0?null:answers
}
export function solve(t,relax=''){return search(graph(t.n),t,relax)}
export function conflict({n,arrows,clues,initial,grid:a}){
 const net=graph(n),bad=new Set();
 a.forEach((v,i)=>{
  if(arrows[i]>=0){
   const ray=net[i][arrows[i]].ray;
   if(v!==0||ray.filter(j=>a[j]===-1).length!==clues[i])bad.add(i)
  }else if(initial[i]&&initial[i]!==v||!v||!cycle.includes(v))bad.add(i);
  else if(v===-1){
   if(net[i].some(e=>a[e.j]===-1))bad.add(i)
  }else if(net[i].some(e=>!!(bit(v)&e.on)!==!!(e.j!=null&&bit(a[e.j])&e.back)))bad.add(i)
 });
 if(!bad.size){
  const loop=walk(net,a);
  if(!loop.length)return [0];
  a.forEach((v,i)=>{if(v>0&&!loop.includes(i))bad.add(i)})
 }
 return [...bad]
}

// 輪の各マスを上下左右の接続で符号化。x は黒の候補、英大文字は矢印の原向き。
// 矢印の個数は記録しない。輪の回転・鏡映後に黒の配置から毎回数え直す。
const designs={
 first:['6aac5Rx55xL53aa9'],
 zero:['6acL5x3c56a939Rx','xL6c6a953cx5R3a9','R6ac69x53ac5xL39'],
 five:['xD6cx6a95U5Rx5x5xL3c3aaa9','6acDx5R3ac56cx5553a939RxL','6cxDx53aac3aac5xRx55RxU39','6cDxD556ac539L55Rx693aa9x'],
 many:['xD6cx6a95U5Rx5x5xL3c3aaa9','x6acLD5x3cx5U69U5x3cx3aa9','6cxDx53aac5Rx693cU5xx3a9U'],
 loop:['xLx6c6cD5553a955RxL53aaa9','6acDx5R3ac56cx5553a939RxL','6cxDx53aac3aac5xRx55RxU39','6cDxD556ac539L55Rx693aa9x'],
 six:['6ac6cx5x395D5UDx3c5RxDx53c6aa9R39xUx','6aaacD3aac3cxDD5L5Dx69x5xU5x69Ux3a9x',
  'x6cxDxR53aac69xRx53acxU5Rx3ac5xLxU39','xD6acLRx5x5L6a969x5Rx3ac3cUxL5x3aaa9','x6cD6cD55R55D53a95x3cLx5R69xU5x3aaa9'],
 sparse:['x6cxLx693aac3c6ac5x55D55U55U55x39x39','x6cxLx693aac3acx69xR5U3c6a9xL53aaaa9',
  'Dx6aac6a96a95Rx3cx5x6c5L3a953cxUx3a9','x6aaacR3cxD56c3cx553a9693ac69xxR39xL','6aaacx3aac3cRx69x5R69xD569xUx53aaaa9'],
 final:['x6cxL6c693cx553cx3a95x3aacD5UxL69x56aa9U693aaaa9x',
  '6aac6cx3cx393cD5Ux6c5x56a939695UxLx3c3aacUx3aaa9x',
  '6aaaaac5Rx6aa956c3cRx393c3acxLR5Dx56aa9x693aaaa9x',
  '6ac6acx3c39x3cx3cxUL56a96c6956a955U55D693c39x3aa9',
  '6acx6ac3c3a9x5x5xL6a9696a9Ux5x5xL6c3c3aa95x3aaaa9']
};
function construct(n,net,code,vary){
 const at=transform(n),ids=indices(n*n),solution=ids.map(()=>0),arrows=ids.map(()=>-1);
 const rotate=net[0].map((_,d)=>net[at(n+1)].findIndex(e=>e.j===at(net[n+1][d].j)));
 const outside=[];
 [...code].forEach((c,i)=>{
  const j=at(i),dir='URDL'.indexOf(c);
  if(dir>=0||c==='x'){
   outside.push(j);
   if(dir>=0)arrows[j]=rotate[dir];
   return
  }
  const mask=parseInt(c,16);
  for(let d=0;d<4;d++)if(mask&(1<<d))solution[j]|=1<<rotate[d]
 });
 if(vary){
  // 輪の外で、矢印と黒マスを入れ替えられる場所を試す。
  const old=pick(outside.filter(i=>arrows[i]<0));
  const next=pick(outside.filter(i=>arrows[i]>=0&&net[i].every(e=>e.j===old||!outside.includes(e.j)||arrows[e.j]>=0)));
  if(next!=null){
   arrows[old]=pick(indices(4).filter(d=>net[old][d].ray.length));
   arrows[next]=-1
  }
 }
 for(const i of outside)if(arrows[i]<0)solution[i]=-1;
 const clues=arrows.map((d,i)=>d<0?-1:net[i][d].ray.filter(j=>solution[j]===-1).length);
 return {solution,arrows,clues}
}
function generate(cfg){
 const {lv,n,st,count}=cfg,net=graph(n),ids=indices(n*n);
 const bank=lv===1?'first':lv===2?'zero':lv===7?'many':lv===10?'loop':lv<11?'five':lv<=13?'six':lv===20?'final':'sparse';
 const list=designs[bank],start=Math.floor((st-1)*list.length/5);
 for(let pass=0;pass<12+list.length;pass++){
  const code=pass>=12?list[pass-12]:pass<3?list[start]:pick(list);
  const vary=pass===0&&[4,6,8,11,13,14,15,16,17,18,19].includes(lv);
  const data=construct(n,net,code,vary),{solution,arrows,clues}=data;
  const initial=ids.map(()=>0),loop=walk(net,solution);
  if(!loop.length||conflict({...data,initial,n,grid:solution}).length)continue;
  const rays=ids.filter(i=>arrows[i]>=0).map(i=>({i,d:arrows[i],ray:net[i][arrows[i]].ray}));
  if(lv===2&&!clues.includes(0)||lv===5&&!rays.some(e=>e.ray.length>=3&&solution[e.ray.at(-1)]<0))continue;
  if(lv===7&&!rays.some(e=>e.ray.length===3&&clues[e.i]===2))continue;
  if((lv===9||lv===12)&&!rays.some(a=>rays.some(b=>a!==b&&(lv!==12||a.d===(b.d+2)%4)&&
   a.ray.some(j=>b.ray.includes(j)&&solution[j]===-1))))continue;
  const fixed=shuffle(loop);
  const relax=lv===3?'touch':lv===10?'split':'';
  if(relax){
   const alt=search(net,{arrows,clues,initial},relax).find(a=>!same(a,solution));
   if(!alt)continue;
   // 与える線は緩和した別解でも共通な場所に置き、着目する規則を残す。
   fixed.sort((i,j)=>+(solution[j]===alt[j])-+(solution[i]===alt[i]))
  }
  if(bank==='many'&&code!==list[0]){
   // この2原図は固定線が1マス以上必要。解を再確認しながら残す位置を探す。
   const first=fixed.find(i=>{
    initial[i]=solution[i];
    const unique=search(net,{arrows,clues,initial})?.length===1;
    initial[i]=0;return unique
   });
   if(first!=null)fixed.unshift(...fixed.splice(fixed.indexOf(first),1))
  }
  for(const i of fixed.slice(0,count))initial[i]=solution[i];
  const t={...cfg,...data,type:'yajilin',marked:-1,options:[],branch:-1,initial};
  if(relax&&search(net,t,relax).length<2)continue;
  if(lv===17){
   initial.splice(0,initial.length,...solution);
   const target=pick(rays.filter(e=>e.ray.length>=3));
   if(!target)continue;
   t.marked=target.i;t.missing=clues[target.i];clues[target.i]=-1;
   t.options=shuffle(indices(Math.ceil(target.ray.length/2)+1))
  }
  if(lv===18){
   const pair=rays.filter(e=>clues[e.i]===1&&e.ray.filter(j=>arrows[j]<0).length===2);
   if(!pair.length)continue;
   t.branch=pick(pair).i
  }
  const answers=search(net,t,'',5000);
  if(answers?.length!==1||!same(answers[0],solution))continue;
  return boardState(t,initial)
 }
 throw Error('矢印と輪を確認できません')
}

const field='#ddf5f1',bar='#185c6f',ink='#222b43',blue='#177bb5',gold='#ffca45';
function arrow(d,v){
 const marks=v<0?question(-23,0,.48,ink):repeat(v,k=>dot(-26,23*(k-(v-1)/2),9,ink));
 return g(0,0,marks+g(v?16:0,0,line('M-18 0H20M3 -17L20 0L3 17',bar,9),v?1:1.24),1,90*(d-1))
}
function stone(){
 return box(-36,-33,72,72,10,'#101932')+box(-36,-37,72,70,10,ink)+line('M-26 -10V-22Q-26 -27 -19 -27H4','#475775',5)
}
function track(v,links,a,color){
 const [i,j]=indices(4).filter(k=>v&(1<<k));
 const point=(d,r)=>dirs[d].map(x=>x*r).join(' ');
 const end=d=>point(d,links&&links[d].j!=null&&bit(a[links[d].j])&links[d].back?50:38);
 const path='M'+end(i)+(j-i===2?'':'L'+point(i,21)+'Q0 0 '+point(j,21))+'L'+end(j);
 return line(path,color,16)+line(path,'#98edee',4)
}
function board(t,finish=false){
 const {n,arrows,clues,grid,initial,lv,focus}=t,net=graph(n),reverse=lv===17;
 const visible=focus>=0?focus:t.branch;
 const ray=!finish&&visible>=0?net[visible][arrows[visible]].ray:[];
 let art='',marks='';
 grid.forEach((v,i)=>{
  const clue=arrows[i]>=0,fixed=!!initial[i],lit=ray.includes(i);
  const match=clue&&lv===19&&t.last>=0&&grid[t.last]===-1&&net[i][arrows[i]].ray.includes(t.last);
  const bg=clue?i===visible||match?gold:'#ffe9af':lit?'#fff3c5':fixed&&!reverse?'#cceee3':'#fffef9';
  const face=box(-50,-50,100,100,0,bg);
  art+=cell(i,n,finish||fixed||reverse?face:button('yajilin',i,face,clue?'やじるしの さき':'くろ・せん・けす'));
  let mark=clue?arrow(arrows[i],clues[i]):v===-1?stone():v?track(v,net[i],grid,fixed&&!reverse?bar:blue):dot(0,0,5,'#c1d4d8');
  if(!reverse&&t.hint?.includes(i))mark+=warn();
  if(!finish&&t.last===i)mark+=box(-45,-45,90,90,9,'none','#ecad3b',4);
  marks+=cell(i,n,mark)
 });
 if(finish){
  const order=walk(net,grid);
  if(order.length){
   // 与えられた線も含め、実際の入力をたどる。角は盤面と同じ曲率で丸める。
   const at=i=>[i%n*100+50,Math.floor(i/n)*100+50];
   const toward=(p,q)=>p.map((x,k)=>x+(q[k]-x)*.21);
   const route='M'+toward(at(order[0]),at(order[order.length-1]))+order.map((i,k)=>{
    const p=at(i),next=at(order[(k+1)%order.length]);
    return 'Q'+p+' '+toward(p,next)+'L'+toward(next,p)
   }).join('')+'Z';
   marks+=line(route,gold,8,'pathLength="1" class="bridgeStroke" style="--delay:0s;animation-duration:1.15s;animation-timing-function:linear"')+
    group('bridgeTrain',dot(0,0,27,'#ffe86799')+dot(0,0,14,'#ffb02e','white',4)+spark(0,0,11),
     `style="offset-path:path('${route}');animation-duration:1.15s"`)
  }
 }
 return frame(n,art+gridLines(n)+passive(marks),bar,finish)
}
function diagram(t){
 const focus=t.focus>=0?t.focus:t.branch;
 let art=box(-147,-173,294,346,35,'white');
 if(focus>=0){
  const d=t.arrows[focus],v=t.clues[focus],count=graph(t.n)[focus][d].ray.filter(i=>t.grid[i]===-1).length;
  return art+g(0,-80,arrow(d,v),1.55)+line('M-115 0H115','#bcdedc',4)+g(0,82,arrow(d,count),1.55)
 }
 return art+cycle.map((v,k)=>{
  const right=k<4,x=(right?k:7-k)*68-102,y=right?-74:74;
  const symbol=v===-1?stone():v?track(v,null,null,blue):dot(0,0,8,'#97b6c6');
  return g(x,y,box(-31,-31,62,62,9,k===1?'#fff0bc':'#e5f7f6')+g(0,0,symbol,.62))
 }).join('')+line('M-101 -135H90M76 -148L90 -135L76 -122M101 -30V30M89 16L101 30L113 16M100 135H-93M-78 122L-93 135L-78 148M-102 30V-30M-114 -16L-102 -30L-90 -16',bar,6)
}
function draw(t){return board(t)+panel(t,bar,diagram(t),v=>g(0,0,arrow(t.arrows[t.marked],v),1.12))}
function answer(k){
 play(k,conflict,(t,key)=>{
  const i=+key;
  if(t.grid[i]==null||t.initial[i])return;
  if(t.arrows[i]>=0){t.focus=t.focus===i?-1:i;return}
  edit(t,i,cycle[(cycle.indexOf(t.grid[i])+1)%cycle.length])
 })
}
function bridge(t){return t?.grid?.length?group('bridgeTrack',box(0,0,1180,820,0,field)+board(t,true)):''}
function preview(){
 return g(-157,57,box(-6,-6,412,412,20,bar)+box(0,0,400,400,16,'white')+
  gridLines(4)+cell(5,4,arrow(1,1))+cell(10,4,arrow(3,1))+cell(6,4,stone())+cell(9,4,stone())+
  line('M80 50H320Q350 50 350 80V320Q350 350 320 350H80Q50 350 50 320V80Q50 50 80 50Z',blue,18),.78)
}
function describe({n,solution,color}){
 const order=walk(graph(n),solution),d=256/(n-1);
 const cut=order.map((i,k)=>{
  const j=order[(k+1)%order.length],x=i%n,y=Math.floor(i/n),u=j%n,v=Math.floor(j/n);
  const l=Math.round(Math.min(x,u)*d-128)-8,h=Math.round(Math.min(y,v)*d-128)-8;
  const r=Math.round(Math.max(x,u)*d-128)+8,b=Math.round(Math.max(y,v)*d-128)+8;
  return [[l,h],[r,h],[r,b],[l,b]]
 });
 return {part:'shape',kind:'square',number:cut.length,cut,colors:order.map((_,i)=>(color+i%2)%6),color}
}
registerType('yajilin',{
 title:'やじるしと わ',name:'やじるしと わ',field,bar,preview,spec,generate,draw,bridge,answer,
 action:a=>operate('yajilin',answer,a),hint,describe
});
