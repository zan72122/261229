import {registerType,legacyLevel,pick,shuffle,g,box,dot,line,group,spark,question} from '../core.js';
import {transform} from './tsunagu.js';
import {indices,same,reduceClues,cell,frame,gridLines,panel,button,passive,warn,flash,boardState,edit,play,hint,operate} from '../puzzle.js';

const modes=['white','black','five','besideWhite','besideBlack','six','few','standard','neighbors','corner',
 'chain','continue','seven','single','plan','straight','restore','branch','shape','minimal'];
function spec(lv,st){
 const n=lv<=2?4:lv<=5?5:lv<=12?6:7;
 const count=[8,7,10,9,9,14,10,12,11,12,12,10,16,11,14,13,0,12,11,0][lv-1];
 return {lv,st,n,count:Math.max(0,count-st+1),mode:modes[lv-1],legacy:legacyLevel(lv)}
}
// マスの上下左右の線を4ビットで表す。候補集合には線の形ごとに1ビットを割り当てる。
const pieces=[0,10,5,6,12,9,3],straight=d=>d===5||d===10;
const directions=[[1,4,0,-1],[2,8,1,0],[4,1,0,1],[8,2,-1,0]];
const mask=ds=>ds.reduce((b,d)=>b|(1<<d),0);
const all=mask(pieces),straights=mask([5,10]),turns=all^straights^1;
const use=d=>mask(pieces.filter(v=>v&d)),piece=bit=>31-Math.clz32(bit);
function graph(n){
 return indices(n*n).map(i=>directions.flatMap(([d,back,dx,dy])=>{
  const x=i%n+dx,y=Math.floor(i/n)+dy;
  return x>=0&&x<n&&y>=0&&y<n?[{j:y*n+x,d,back,dx,dy,on:use(d),opposite:use(back)}]:[]
 }))
}
function choices(links,pearl){
 const valid=links.reduce((m,e)=>m|e.d,0);
 return pieces.filter(d=>!(d&~valid)&&(!d||!pearl||straight(d)===(pearl==='W')))
}
function pearlAt(net,grid,i){
 if(!grid[i])return 0;
 const both=net[i].every(({j,d})=>!(grid[i]&d)||straight(grid[j]));
 return straight(grid[i])?(both?0:'W'):(both?'B':0)
}
function walk(net,grid){
 const first=grid.findIndex(Boolean),order=[];
 let prev=-1,i=first;
 if(i<0)return order;
 do{
  order.push(i);
  const edge=net[i].find(e=>e.j!==prev&&(e.d&grid[i]));
  if(!edge)return [];
  prev=i;i=edge.j
 }while(i!==first&&order.length<net.length);
 return i===first?order:[]
}
// 直線・曲がり・空白の候補を、隣のマスとの辺の一致で絞り込む。
// 黒丸の両隣は直線。白丸から出る辺のうち少なくとも一本には曲がりが必要。
function search(net,clues,initial,relax='',budget=Infinity){
 const answers=[];
 const domains=net.map((links,i)=>{
  let set=mask(choices(links,clues[i]));
  if(initial[i])set&=1<<initial[i];
  if(clues[i])set&=~1;
  if(relax!=='B')for(const {j,on} of links)if(clues[j]==='B')set&=~(on&turns);
  return set
 });
 function visit(a){
  if(--budget<0)return;
  let changed=true;
  while(changed){
   changed=false;
   for(let i=0;i<a.length;i++){
    let keep=a[i],bend=0;
    for(const {j,on,opposite} of net[i]){
     const b=a[j];
     if(!(b&opposite))keep&=~on;
     if(!(b&~opposite))keep&=on;
     if(b&turns&opposite)bend|=on
    }
    if(clues[i]==='W'&&relax!=='W')keep&=bend;
    if(!keep)return;
    if(keep!==a[i]){a[i]=keep;changed=true}
   }
  }
  let best=-1,count=8;
  for(let i=0;i<a.length;i++){
   let m=a[i],n=0;
   if(!(m&(m-1)))continue;
   for(;m;m&=m-1)n++;
   if(n<count){count=n;best=i}
  }
  if(best<0){
   const cells=a.map(piece),used=cells.filter(Boolean).length;
   if(used&&(relax==='split'||walk(net,cells).length===used))answers.push(cells);
   return
  }
  // 既に閉じた輪があれば、その外には一本も線を引けない。
  // 部分的に確定しているだけの道は端までたどって保留する。
  if(relax!=='split'){
   const visited=new Set();
   for(let i=0;i<a.length;i++){
    if(a[i]===1||a[i]&(a[i]-1)||visited.has(i))continue;
    let j=i,prev=-1;
    const loop=[];
    while(!visited.has(j)&&!(a[j]&(a[j]-1))){
     visited.add(j);loop.push(j);
     const next=net[j].find(e=>e.j!==prev&&(a[j]&e.on));
     if(!next)break;
     prev=j;j=next.j
    }
    if(j!==i)continue;
    if(a.some((m,k)=>!(m&1)&&!loop.includes(k)))return;
    const closed=a.map(m=>m&1?1:m);
    visit(closed);return
   }
  }
  for(let m=a[best];m;m&=m-1){
   const child=a.slice();child[best]=m&-m;visit(child);
   if(answers.length>=2||budget<0)return
  }
 }
 visit(domains);
 // 探索を打ち切った候補を一意解と見なさない。
 return budget<0?null:answers
}
export function solve({n,clues,initial},relax=''){
 return search(graph(n),clues,initial,relax)
}
function polygon(n,corners){
 const grid=Array(n*n).fill(0);
 corners.forEach((from,k)=>{
  const to=corners[(k+1)%corners.length],dx=Math.sign(to%n-from%n),dy=Math.sign(Math.floor(to/n)-Math.floor(from/n));
  const [d,back]=directions.find(e=>e[2]===dx&&e[3]===dy);
  for(let i=from;i!==to;i+=dx+dy*n){
   grid[i]|=d;grid[i+dx+dy*n]|=back
  }
 });
 return grid
}
export function conflict({n,grid,clues,initial}){
 const net=graph(n),bad=[];
 grid.forEach((d,i)=>{
  if(initial[i]&&initial[i]!==d||!choices(net[i],clues[i]).includes(d)||net[i].some(e=>!!(e.d&d)!==!!(grid[e.j]&e.back))||
    clues[i]&&clues[i]!==pearlAt(net,grid,i))bad.push(i)
 });
 if(bad.length)return bad;
 const loop=walk(net,grid);
 if(!loop.length)return [0];
 return indices(n*n).filter(i=>grid[i]&&!loop.includes(i))
}

// 輪の曲がり角を順に記した原図。直線部分をつなぎ、印を置ける位置は毎回計算する。
const designs={
 4:[[0,3,15,12],[0,2,10,8],[0,3,11,8],[0,3,15,14,10,8]],
 5:[[0,4,14,13,23,21,16,15],[5,9,24,20],[1,3,18,19,24,21],
    [0,4,14,13,23,22,7,6,16,15],[11,13,23,21,16,15,0,3,8,6],[11,13,8,9,24,21],[6,9,24,20,15,16]],
 6:[[1,4,16,17,35,33,15,14,32,30,18,19],[0,2,14,13,19,22,10,11,29,28,34,30],
    [0,5,29,26,32,31,19,20,8,6],[16,10,11,35,31,25,28,22,19,13],
    [5,35,30,24,28,22,18,12,16,10,7,1],[5,23,22,28,29,35,30,24,27,21,19,13,16,10,7,1],
    [21,22,10,8,2,5,35,30,24,27],[5,35,30,24,28,22,18,12,16,10,6,0],
    [14,2,3,21,22,10,11,35,32,20,19,31,30,12],[0,1,19,21,27,28,16,17,35,32,26,25,31,30]],
 7:[[14,16,9,7,0,3,10,12,26,25,18,17,38,40,33,34,48,44,37,36,43,42,28,30,23,21],
    [7,8,36,37,16,17,31,33,19,20,48,47,40,38,45,42],
    [18,11,9,2,5,19,20,48,47,33,32,25,21,0,1,15],
    [23,16,14,0,1,8,10,24,25,39,40,26,27,48,43,36,38,31,28,21],
    [1,4,11,10,17,19,33,34,41,39,25,24,45,44,30,29,43,42,21,23,16,14,7,8],
    [6,34,33,12,11,39,40,47,44,37,38,31,28,21,24,10,9,16,15,1],
    [11,9,2,5,12,13,48,44,37,40,33,30,23,21,14,17,24,26,19,18],
    [6,48,47,40,37,30,33,26,22,15,19,12,7,0],
    [23,22,29,28,14,16,2,3,31,32,11,13,20,19,33,34,48,46,39,38,45,42,35,37],
    [0,6,13,11,18,20,41,40,26,25,32,31,10,8,15,16,30,29,36,39,46,42]]
};
function generate(cfg){
 const {lv,st,n,count}=cfg,net=graph(n),ids=indices(n*n);
 for(let pass=0;pass<=6;pass++){
  const at=transform(n),fallback=pass===6;
  const design=lv===1||fallback?designs[n][0]:pick(designs[n]);
  const solution=polygon(n,design.map(at)),loop=walk(net,solution);
  if(!loop.length||loop.length!==solution.filter(Boolean).length)continue;
  const clues=ids.map(i=>pearlAt(net,solution,i)),initial=ids.map(()=>0);
  let marked=-1,missing,options=[],branch=-1,keep=[];
  const candidates=v=>ids.filter(i=>clues[i]===v);
  if(lv===1)for(const i of candidates('B'))clues[i]=0;
  if(lv===2||lv===15||lv===16)keep=[pick(candidates('B'))];
  if(lv===9||lv===11){
   const len=lv===9?2:3;
   const runs=loop.map((_,i)=>indices(len).map(k=>loop[(i+k)%loop.length])).filter(a=>a.every(j=>clues[j]));
   if(!runs.length)continue;
   keep=pick(runs)
  }
  if(lv===10){
   const corner=pick([0,n-1,n*n-n,n*n-1].filter(i=>clues[i]));
   if(corner==null)continue;
   keep=[corner]
  }
  if(lv===12){
   const start=pick(indices(loop.length));
   for(let k=0;k<10-st;k++){
    const i=loop[(start+k)%loop.length];initial[i]=solution[i]
   }
  }
  if(lv===17){
   for(const i of ids)initial[i]=solution[i];
   marked=pick(loop.filter(i=>clues[i]));missing=clues[marked];clues[marked]=0;options=shuffle(['W','B'])
  }
  if(lv===18){
   branch=pick(candidates('W').filter(i=>net[i].length===4));
   if(branch==null)continue;
   keep=[branch]
  }
  if(fallback&&[4,5,14].includes(lv)){
   const selected=(lv===14?[1,2,8,12,22,24,28,38,45,48]:[1,3,4,9,10,22,23]).map(at);
   for(const i of ids)if(!selected.includes(i))clues[i]=0
  }else if(lv!==17){
   let incomplete=false;
   reduceClues(clues,0,count,()=>{
    const results=search(net,clues,initial,'',fallback?Infinity:3000);
    if(!results)incomplete=true;
    return results?.length===1
   },keep);
   if(lv===20&&incomplete)continue
  }
  const relax={4:'W',5:'B',14:'split'}[lv];
  if(relax&&search(net,clues,initial,relax,3000)?.length!==2)continue;
  const answers=search(net,clues,initial,'',6000);
  if(answers?.length!==1||!same(answers[0],solution))continue;
  return boardState({...cfg,type:'masyu',clues,solution,marked,missing,options,branch},initial)
 }
 throw Error('ましゅの輪を確認できません')
}

const field='#def1fa',bar='#275a83',blue='#148fba',dark='#1d2737';
function pearl(v){
 return dot(0,2,24,'#799aad70')+dot(0,0,23,v==='W'?'white':dark,v==='W'?'#627c95':dark,3.5)
}
function track(links,d,grid,ink){
 if(!d)return '';
 const [a,b]=links.filter(e=>d&e.d);
 const point=(e,r)=>[e.dx*r,e.dy*r].join(' ');
 const end=e=>point(e,grid[e.j]&e.back?50:38);
 const stroke='M'+end(a)+(straight(d)?'':'L'+point(a,13)+'Q0 0 '+point(b,13))+'L'+end(b);
 return line(stroke,ink,13)+line(stroke,'#95f2ee',3)
}
function board(t,finish=false){
 const {n,clues,grid,initial,lv,last}=t,net=graph(n);
 const loop=finish?walk(net,grid):[];
 let faces='',marks='',lines='';
 const near=last<0?[]:net[last].filter(e=>grid[last]&e.d).map(e=>e.j);
 grid.forEach((v,i)=>{
  const fixed=initial[i]!==0,reverse=lv===17,guide=i===t.branch||lv===15&&t.history.length<5-t.st&&i===clues.findIndex((p,j)=>p==='B'&&!grid[j]);
  const bg=fixed&&!reverse?'#d8efe7':guide?'#ffedba':i===last&&!finish?'#e1f6fd':'#fffefa';
  const face=box(-50,-50,100,100,0,bg);
  faces+=cell(i,n,finish||reverse||fixed?face:button('masyu',i,face,(clues[i]==='B'?'くろまる':clues[i]?'しろまる':'ます')+'の せん'));
  let mark=clues[i]?pearl(clues[i]):'';
  if(!reverse&&t.hint?.includes(i))mark+=warn();
  if(!finish&&near.includes(i)&&(lv===16||lv===19||lv<=5&&t.st<4))mark+=flash(box(-42,-42,84,84,10,'none','#ffae28',7),.03);
  if(!finish&&lv===19&&clues[i]&&v&&pearlAt(net,grid,i)===clues[i])mark+=dot(0,0,33,'none','#43b789',4);
  marks+=cell(i,n,mark);
  lines+=cell(i,n,track(net[i],v,grid,fixed&&!reverse?'#19816e':blue));
  if(reverse&&i===t.marked&&!clues[i])lines+=cell(i,n,dot(0,0,33,'#ffdf81',bar,3)+question(0,0,.63,bar))
 });
 if(loop.length){
  const route='M'+loop.map(i=>[100*(i%n)+50,100*Math.floor(i/n)+50].join(' ')).join('L')+'Z';
  lines+=line(route,'#ffc740',9,'pathLength="1" class="bridgeStroke" style="--delay:0s;animation-duration:1.16s;animation-timing-function:linear"')+
   group('bridgeTrain',dot(0,0,29,'#fff7b4a6')+dot(0,0,15,'#ffbd20','white',4)+spark(0,0,12),
    `style="offset-path:path('${route}');animation-duration:1.16s"`)
 }
 return frame(n,faces+gridLines(n)+passive(marks+lines),bar,finish)
}
function diagram(){
 const sample=(v,d)=>pearl(v)+line(d,blue,12)+line(d,'#a6f7f1',3);
 const bend='M-102 0H58Q72 0 72 14V65';
 const straight='M-101 0H-13Q0 0 0 -13V-100';
 return box(-140,-174,280,348,32,'white')+g(0,-107,sample('W',bend))+
  line('M-112 -12H112','#c6e4ed',3)+g(34,124,sample('B',straight),1.03)+
  dot(-29,124,6,bar)+dot(34,61,6,bar)
}
function draw(t){return board(t)+panel(t,bar,diagram(),v=>g(0,0,pearl(v),1.8))}
function answer(k){
 play(k,conflict,(t,key)=>{
  const i=+key;
  if(t.grid[i]==null||t.initial[i])return;
  const a=choices(graph(t.n)[i],t.clues[i]);
  edit(t,i,a[(a.indexOf(t.grid[i])+1)%a.length])
 })
}
function bridge(t){
 return t?.grid?.length?group('bridgeTrack',box(0,0,1180,820,0,field)+board(t,true)):''
}
function preview(){
 const path='M-117 -116H117V116H-117Z';
 return g(0,211,box(-160,-160,320,320,24,'white',bar,6)+
  g(-117,-116,pearl('B'),1.5)+g(117,116,pearl('B'),1.5)+g(0,-116,pearl('W'),1.5)+
  g(-117,0,pearl('W'),1.5)+line(path,blue,16)+line(path,'#a6f7f1',4))
}
function describe({n,solution,color}){
 const order=walk(graph(n),solution),d=260/(n-1);
 // 輪を構成する各辺を細長い四角形にして図鑑にも同じ形を残す。
 const cut=order.map((i,k)=>{
  const j=order[(k+1)%order.length],x=i%n,y=Math.floor(i/n),u=j%n,v=Math.floor(j/n);
  const l=Math.round(Math.min(x,u)*d-130),h=Math.round(Math.min(y,v)*d-130);
  const r=Math.round(Math.max(x,u)*d-130),b=Math.round(Math.max(y,v)*d-130);
  return [[l-8,h-8],[r+8,h-8],[r+8,b+8],[l-8,b+8]]
 });
 return {part:'shape',kind:'square',number:cut.length,cut,colors:order.map(i=>(color+Number(straight(solution[i])))%6),color}
}
registerType('masyu',{
 title:'ましゅ',name:'ましゅ',field,bar,preview,spec,generate,draw,bridge,answer,
 action:a=>operate('masyu',answer,a),hint,describe
});
