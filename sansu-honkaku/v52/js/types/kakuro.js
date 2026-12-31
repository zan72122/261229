import {registerType,legacyLevel,range,pick,shuffle,sum,repeat,g,dot,box,line,path,group,question,keyCap} from '../core.js';
import {indices,same,button,cell,passive,panel,warn,flash,boardState,edit,play,hint,operate} from '../puzzle.js';

const modes=['one','pair','distinct','cross','three','common','wide','standard','length','chain',
 'seventeen','remove','multiple','many','order','sets','restore','branch','meet','extreme'];
// 白マスの骨格。上端・左端のヒント欄は別に足す。単独マスにはその方向の合計を付けない。
const plans=['11','11','11','11/10','111/100','11/11','111/101','111/101','111/110',
 '011/111/110','011/111/110','110/111/011','1100/1111/0111','1100/1110/0111/0011',
 '0110/1111/1111/0110','1111/1100/0111/0011','0110/1111/1111/0110',
 '1100/1110/0111/0011','0110/1111/1111/0110','11000/11110/01111/00111/00011'];
function spec(lv,st){
 const cap=[7,4,8,6,7,8,13,10,10,12,17,17,18,19,20,21,20,22,23,24][lv-1];
 return {lv,st,cap,plan:plans[lv-1],mode:modes[lv-1],legacy:legacyLevel(lv)}
}
function layout(plan,transpose){
 const rows=plan.split('/'),w=(transpose?rows.length:rows[0].length)+1,h=(transpose?rows[0].length:rows.length)+1;
 const runs=[],links=indices(w*h).map(()=>[]),white=[];
 for(let y=1;y<h;y++)for(let x=1;x<w;x++){
  if((transpose?rows[x-1][y-1]:rows[y-1][x-1])==='1')white.push(y*w+x)
 }
 for(const i of white)for(const d of [1,w]){
  if(white.includes(i-d)||!white.includes(i+d))continue;
  const cells=[];
  for(let j=i;white.includes(j);j+=d){links[j].push(runs.length);cells.push(j)}
  runs.push({cells,head:i-d,right:d===1})
 }
 return {w,h,runs,links,white}
}
// 合計と項数を満たす順列を記憶。順序が異なる場合は別の解として扱う。
const tuples=new Map(),digits=range(1,9);
function choices(length,total){
 const key=length*100+total;
 if(tuples.has(key))return tuples.get(key);
 const rows=[];
 function add(a,left){
  if(a.length===length){if(!left)rows.push(a);return}
  for(const d of digits)if(d<=left&&!a.includes(d))add([...a,d],left-d)
 }
 add([],total);tuples.set(key,rows);return rows
}
export function solve({runs,clues,initial},limit=Infinity){
 const out=[];
 function visit(a,pending){
  if(--limit<0)return;
  if(!pending.length){out.push(a);return}
  let best,options;
  for(const r of pending){
   const cells=runs[r].cells;
   const list=choices(cells.length,clues[r]||sum(cells.map(i=>initial[i]))).filter(row=>cells.every((i,k)=>!a[i]||a[i]===row[k]));
   if(!list.length)return;
   if(!options||options.length>list.length){best=r;options=list}
  }
  const rest=pending.filter(r=>r!==best);
  for(const row of options){
   const copy=a.slice();
   runs[best].cells.forEach((i,k)=>copy[i]=row[k]);
   visit(copy,rest);
   if(limit<0||out.length>=2)return
  }
 }
 visit(initial.slice(),indices(runs.length));return limit<0?null:out
}
function fill({lv,st,w,h,runs,links,white,cap},transpose){
 const a=Array(w*h).fill(0);
 if(lv<=6||lv===9){
  const pair=shuffle([1,pick([2,3])]);
  const start=lv===1?shuffle([1+Math.floor(st/2),2+Math.floor(st/2)]):
   lv===2?pair:lv===3?shuffle([st<3?1:2,st<3?3:4]):lv===4?[1,2,3]:
   lv===5?[1,2,pick([3,4]),3]:lv===6?[1,2,3,pick([1,4,5])]:[1,2,3,2,4];
  const order=transpose?white.slice().sort((i,j)=>i%w-j%w||i-j):white;
  order.forEach((i,k)=>a[i]=start[k]);
  return a
 }
 const max=Math.min(9,lv===8?5:lv<11?6+Math.floor(st/2):9);
 // 即座に決まる和を作ってから、残りを各区間の重複・上限で絞る。
 if(lv===16){
  const r=runs.find(r=>r.cells.length===4);
  const row=shuffle([1,2,3,4]);r.cells.forEach((i,k)=>a[i]=row[k])
 }
 const order=shuffle(white).filter(i=>!a[i]).sort((i,j)=>links[j].length-links[i].length);
 let budget=250;
 function put(k){
  if(k===order.length)return true;
  if(--budget<0)return false;
  const i=order[k];
  for(const v of shuffle(range(1,max))){
   if(links[i].some(r=>{
    const vals=runs[r].cells.map(j=>a[j]);
    return vals.includes(v)||sum(vals)+v+vals.filter(x=>!x).length-1>cap
   }))continue;
   a[i]=v;if(put(k+1))return true;
   a[i]=0
  }
  return false
 }
 return put(0)?a:null
}
function generate(cfg){
 const {lv,st,plan,cap}=cfg;
 for(let pass=0;pass<=6;pass++){
  const transpose=pick([true,false]),layoutData=layout(plan,transpose);
  const {white,runs,links,w,h}=layoutData;
  const t={...cfg,...layoutData,type:'kakuro',marked:-1,options:[]};
  let solution=fill(t,transpose);
  if(!solution&&pass===6){
   solution=indices(w*h).map(i=>white.includes(i)?1+((i%w+Math.floor(i/w))%4):0)
  }
  if(!solution)continue;
  const clues=runs.map(r=>sum(r.cells.map(i=>solution[i])));
  if(Math.max(...clues)>cap||pass<4&&(lv===11&&!clues.includes(17)||lv===20&&Math.max(...clues)<21))continue;
  Object.assign(t,{clues,solution});
  const initial=solution.slice(),check=()=>solve({...t,initial},500);
  const order=shuffle(white).sort((i,j)=>links[j].length-links[i].length);
  const keep=lv<=3?1:lv===4||lv===6?0:lv===5?1:Math.max(0,Math.floor((6-st)*white.length/18));
  for(const i of order){
   if(initial.filter(Boolean).length<=keep)break;
   initial[i]=0;
   if(check()?.length!==1)initial[i]=solution[i]
  }
  const answers=check();
  if(!white.some(i=>!initial[i])||answers?.length!==1||!same(answers[0],solution))continue;
  const open=order.filter(i=>!initial[i]);
  t.branch=-1;
  if(lv===18||lv===19){
   const candidates=i=>digits.filter(v=>links[i].every(r=>{
    const cells=runs[r].cells;
    return choices(cells.length,clues[r]).some(row=>row[cells.indexOf(i)]===v&&cells.every((j,k)=>!initial[j]||initial[j]===row[k]))
   }));
   t.branch=open.find(i=>links[i].length===2&&candidates(i).length===(lv===18?2:1))??-1;
   if(t.branch<0&&pass<4)continue
  }
  if(lv===17){
   t.marked=pick(indices(runs.length));t.missing=clues[t.marked];
   const start=Math.min(22,Math.max(3,t.missing-pick([0,1,2])));
   t.options=shuffle(range(start,start+2));clues[t.marked]=0;
   const reverse=boardState(t,solution.slice());
   if(solve(reverse).length!==1||t.options.filter(v=>v===sum(runs[t.marked].cells.map(i=>solution[i]))).length!==1)continue;
   return reverse
  }
  const board=boardState(t,initial);
  if(lv===15||lv===16)open.sort((i,j)=>{
   const score=x=>Math.min(...links[x].map(r=>choices(runs[r].cells.length,clues[r]).length));
   return score(i)-score(j)
  });
  board.focus=lv===6?white[0]:t.branch>=0?t.branch:open[0];
  return board
 }
 throw Error('合計と交点を確認できません')
}
export function conflict({initial,white,runs,grid,clues}){
 const bad=new Set(white.filter(i=>!digits.includes(grid[i])||initial[i]&&grid[i]!==initial[i]));
 runs.forEach(({cells},r)=>{
  const a=cells.map(i=>grid[i]);
  if(!a.includes(0)&&(new Set(a).size!==a.length||sum(a)!==clues[r]))for(const i of cells)bad.add(i)
 });
 return [...bad]
}

const field='#fff2d9',bar='#284761',teal='#087a70',gold='#ffb02f';
const inks=['#d44357','#d26325','#a27d00','#4e8626','#07856a','#1486ae','#3866c4','#7651b8','#b13e92'];
function dots(n,ink,step){
 const x0=-(Math.min(5,n)-1)/2,y0=-(Math.ceil(n/5)-1)/2;
 return repeat(n,i=>dot((x0+i%5)*step,(y0+Math.floor(i/5))*step*1.13,.38*step,ink))
}
function tile(v){return dots(v,inks[v-1],v<4?25:v===4?21:18)}
const arrow=(x,y,down,c,scale=1)=>g(x,y,line('M-9 0H9M2 -7L9 0L2 7',c,4),scale,down?90:0);
function target(v,right,lit){
 const ink=lit?'#ffdf63':'white',rows=Math.ceil(v/5),step=Math.min(15,81/(4+rows));
 if(!v)return question(right?71:28,right?28:71,.45,ink);
 const x=right?91-step*(Math.min(5,v)-1):9,y=right?9:91-(rows-1)*step;
 return repeat(v,i=>dot(x+i%5*step,y+Math.floor(i/5)*step,step*.378,ink))+
  (right?arrow(83,60,false,ink,.82):arrow(17,39,true,ink,.82))
}
function board(t,finish=false){
 const {w,h,grid,initial,focus,runs,links,clues,lv}=t,reverse=lv===17;
 const active=finish?[]:reverse?[t.marked]:links[focus]||[];
 const d=Math.min(200,(finish?696:560)/h,(finish?830:746)/w);
 let art=box(-6,-6,100*w+12,100*h+12,12,bar,'white',4);
 grid.forEach((v,i)=>{
  let face='';
  if(!links[i].length){
   face=box(-50,-50,100,100,0,bar);
   for(const right of [false,true]){
    const r=runs.findIndex(c=>c.head===i&&c.right===right);
    if(r<0)continue;
    const lit=active.includes(r);
    face+=path(right?'M-50 -50H50V50Z':'M-50 -50V50H50Z',lit?'#176f82':'#20374b')+
     g(-50,-50,target(clues[r],right,lit))
   }
   if(runs.some(r=>r.head===i))face+=line('M-48 -48L48 48','#8fabbd',2)
  }else{
   const selected=focus===i,lit=links[i].some(r=>active.includes(r)),fixed=initial[i]&&!reverse;
   face=box(-50,-50,100,100,0,selected?'#ffda73':lit?'#fff2bc':fixed?'#dbedef':'#fffefa');
   if(v)face+=tile(v);
   if(selected)face+=box(-45,-45,90,90,9,'none',gold,5);
   if(fixed)face+=path('M-46 -46h21l-21 21Z',teal);
   if(!reverse&&t.hint?.includes(i))face+=warn();
   if(finish)for(const r of links[i])face+=flash(box(-47,-47,94,94,8,'#ffca4944',gold,7),r*.89/runs.length);
   if(!finish&&!reverse)face=button('kakuro',i,face,fixed?'あわせた かず':'ますを えらぶ')
  }
  art+=cell(i,w,face+passive(box(-50,-50,100,100,0,'none','#95b0bf',1.6)))
 });
 return g((finish?590:435)-w*d/2,(finish?410:365)-h*d/2,art,d/100)
}
function diagram(t){
 const rows=t.links[t.focus]||t.links[t.last]||t.links[t.white.find(i=>!t.grid[i])]||[];
 let face=box(-140,-177,280,354,32,bar);
 if(!rows.length)return face+line('M-66 0L-19 49L67 -56','white',18);
 rows.forEach((r,i)=>{
  const v=t.clues[r],y=rows.length>1?i*170-85:0;
  face+=arrow(-94,y,!t.runs[r].right,'#ffdc65',1.9)+g(24,y,dots(v,'white',Math.min(34,135/(Math.ceil(v/5)*1.13))))
 });
 if(rows.length>1)face+=line('M-105 0H105','#668899',3);
 return face
}
function draw(t){
 const palette=repeat(9,i=>button('kakuro','v'+(i+1),keyCap(111+81*i,731,74,93,g(0,0,tile(i+1),.79),false,
  'white',inks[i]),'●'.repeat(i+1)));
 return board(t)+panel(t,teal,diagram(t),v=>dots(v,bar,22))+(t.lv===17?'':palette)
}
function answer(k){
 play(k,conflict,(t,key)=>{
  if(key.startsWith('v')){
   const v=+key.slice(1);
   if(digits.includes(v)&&t.focus>=0&&!t.initial[t.focus]){
    edit(t,t.focus,v);t.focus=-1
   }
  }else{
   const i=+key;
   if(!t.links[i]?.length)return;
   t.focus=i;
   if(!t.initial[i]&&t.grid[i])edit(t,i,0)
  }
 })
}
function bridge(t){return t?.grid?.length?group('bridgeTrack',box(0,0,1180,820,0,field)+board(t,true)):''}
function preview(){
 return g(-151,66,box(-5,-5,310,310,12,bar)+box(100,100,200,200,0,'white')+
  line('M100 200H300M200 100V300','#a3bacc',3)+g(0,100,target(3,true,true))+
  g(0,200,target(4,true,false))+g(100,0,target(3,false,false))+g(200,0,target(4,false,true))+
  g(150,150,tile(1))+g(250,150,tile(2))+g(150,250,tile(2)))
}
registerType('kakuro',{
 title:'かっくろ',name:'かっくろ',field,bar,preview,spec,generate,draw,bridge,answer,
 action:a=>operate('kakuro',answer,a),hint,describe:t=>({part:'gem',number:1,color:t.color})
});
