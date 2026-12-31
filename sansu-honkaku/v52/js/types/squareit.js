import {registerType,legacyLevel,pick,shuffle,repeat,g,dot,box,path,line,group,mirror,eyes,spark,
 question,keyCap,page,q,state,locked,timers,nextMove,wrong,win} from '../core.js';
import {transform} from './tsunagu.js';
import {indices,button,operate,color} from '../puzzle.js';

const modes=['unit','large','diagonal','random','defend','slant','block','mixed','edge','six',
 'shared','race','fork','perfect','choose','pair','restore','responses','map','extreme'];
function spec(lv,st){
 const n=lv===1||lv===4?4:lv===10||lv>=14&&lv!==17&&lv!==20?6:lv===20?7:5;
 const tsume=[1,2,3,6,11,17].includes(lv)||lv===8&&st%2===1;
 return {lv,st,n,tsume,mode:modes[lv-1],optimal:lv===4?0:lv===7?.45:1,legacy:legacyLevel(lv)}
}
const cache=new Map();
function squares(n){
 if(cache.has(n))return cache.get(n);
 const out=[];
 // 最上点から右向きの辺を決め、直角に回す。斜めも含めて各形を一度だけ列挙。
 for(let dx=1;dx<n;dx++)for(let dy=0;dy+dx<n;dy++)
 for(let x=dy;x+dx<n;x++)for(let y=0;y+dx+dy<n;y++){
  const i=x+n*y,a=dx+dy*n,b=dx*n-dy;
  out.push([i,i+a,i+a+b,i+b])
 }
 cache.set(n,out);return out
}
const made=(sq,a,side)=>sq.filter(p=>p.every(i=>a[i]===side));
function reach(sq,a,side){
 const points=new Set();
 for(const p of sq){
  let gap=-1,k=0;
  for(const j of p)if(a[j]===side)k++;else if(!a[j])gap=j;
  if(k===3&&gap>=0)points.add(gap)
 }
 return [...points]
}
// 完全読み。即勝ちがなく相手がリーチなら阻止以外は全て次の手で負け。
// 大盤ではこの強制応手が両取りまで続く原図を使い、探索深さを制限しない。
export function solve({n,initial,tsume,lv},allowDraw=false){
 const sq=squares(n),a=initial.slice(),ids=indices(a.length),memo=new Map();
 if(lv===17){
  const shapes=made(sq,a,1);
  return shapes.length>=2?ids.filter(i=>shapes.every(p=>p.includes(i))):[]
 }
 if(made(sq,a,1).length||made(sq,a,2).length)return [];
 const wins=reach(sq,a,1);
 if(tsume||wins.length)return wins;
 function best(side,root=false){
  const key=a.join('');
  if(!root&&memo.has(key))return memo.get(key);
  if(reach(sq,a,side).length)return 1;
  const threats=reach(sq,a,3-side);
  if(threats.length>1)return root?[]:-1;
  const moves=threats.length?threats:ids.filter(i=>!a[i]),good=[],draws=[];
  let score=moves.length?-1:0;
  for(const i of moves){
   a[i]=side;
   const value=-best(3-side);
   a[i]=0;
   score=Math.max(score,value);
   if(value===1){if(!root)break;good.push(i)}
   if(root&&value===0)draws.push(i)
  }
  memo.set(key,score);
  if(!root)return score;
  return good.length||!allowDraw?good:draws
 }
 return best(1,true)
}
// 0 空点、1 お姫様、2 きつね。手数や混み具合の異なる途中局面（解は含めない）。
const diagrams={
 unit:['2000000000012211','2202201100010100','0221021000111202'],
 large:['1010200000120000020000000','0210100220000010010020000','0201001001020000002200211'],
 diagonal:['0020002000021000100000100','0120200100010020000002010','0212000012100000020002110'],
 slant:['0000000102120200000001000','0010000202000120100021000','0000000200022111000200112'],
 shared:['0100210000120002010210212','2102100202000020012101121'],
 race:['0100111000000200002200002','0001001202020010102200010','0002010022210210200010101'],
 random:['0010020102010020','0001220020012110','2100100220201100'],
 defend:['0000002020100210200100010','0020001100020200100000021','2010010020200001002112012'],
 fork:['1120000200222001210001001','0120220101100010202010020','0002110201020011001022122'],
 six:['002010000000001011022000000000002120','211000100220002000100121020002100000','010020221020000210000001220001010001'],
 choose:['000000101020022200000120200000110010','000110102000102000200220010120200010','010022010000010212000101012120000202'],
 perfect:['200020000000020100010001212000000001','020000010100120201120001002000200000','120001012000000001020010000010020202'],
 responses:['010000120000100020000120002001002120','000000002202000100111000020001010220','121200021100000201200002001020010201'],
 extreme:['0000000000010001020000020011220002001000200000001','0102001210000000000000010002000010020022001000000','0000020000011002000000000001012100200210000000002','2100000001210200000110220200200000210010100012000']
};
function generate(cfg){
 const {lv,n,st,mode,tsume}=cfg,sq=squares(n);
 const key=({block:'defend',mixed:tsume?pick(['large','diagonal','slant']):'fork',edge:'fork',
  restore:'shared',pair:'perfect',map:'responses'})[mode]||mode;
 const list=diagrams[key],start=Math.round((st-1)*(list.length-1)/4);
 for(const code of [list[start],...shuffle(list)]){
  const at=transform(n),initial=[];
  [...code].forEach((v,i)=>initial[at(i)]=+v);
  if(initial.length!==n*n||made(sq,initial,2).length||made(sq,initial,1).length)continue;
  if(lv===17){
   const gaps=reach(sq,initial,1);
   if(gaps.length!==1)continue;
   initial[gaps[0]]=1
  }
  const moves=solve({...cfg,initial});
  if(moves.length!==1)continue;
  const target=moves[0],test=initial.slice();test[target]=1;
  const shapes=made(sq,test,1);
  if(tsume&&!shapes.length||lv===11&&shapes.length<2||lv===12&&reach(sq,initial,2).length!==2)continue;
  // 後手を選んだ場合は直前の局面から開始。きつねにとって唯一の阻止手で元の局面に戻る。
  const opening=lv===15?initial.findIndex((v,i)=>{
   if(v!==2)return false;
   const prev=initial.slice();prev[i]=0;
   const block=reach(sq,prev,1);
   return block.length===1&&block[0]===i&&!reach(sq,prev,2).length
  }):-1;
  if(lv===15&&opening<0)continue;
  return {...cfg,initial,grid:initial.slice(),target,opening,turn:lv===15?'choose':'girl',last:-1,
   shapes:[],sample:shapes[0]||sq.find(p=>p.includes(target)&&p.every(i=>test[i]!==2)&&p.filter(i=>test[i]).length===3),color:color()}
 }
 throw Error('正方形の必勝手を確認できません')
}
function foxMove(t){
 const {grid:a,n,lv,optimal}=t,sq=squares(n),free=indices(a.length).filter(i=>!a[i]);
 if(!optimal)return pick(free);
 const wins=reach(sq,a,2);
 if(wins.length)return pick(wins);
 const blocks=reach(sq,a,1);
 if(blocks.length&&Math.random()<optimal){
  // 両取りを避けられないときでも、次に勝てる点を残す方を選ぶ。
  return blocks.find(i=>{const b=a.slice();b[i]=2;return reach(sq,b,2).length})??pick(blocks)
 }
 if(lv>=14){
  const moves=solve({...t,initial:a.map(v=>v?3-v:0)},true);
  if(moves.length)return pick(moves)
 }
 return pick(free)
}
function schedule(){
 if(q.turn!=='fox'||locked)return;
 const t=q;
 clearTimeout(timers.idle);
 timers.idle=setTimeout(()=>{
  if(page==='play'&&q===t&&!locked&&t.turn==='fox')move(foxMove(t),2)
 },750)
}
function move(i,side){
 q.grid[i]=side;q.last=i;q.hint=null;
 q.shapes=made(squares(q.n),q.grid,side);
 if(q.shapes.length){
  if(side===1){q.turn='won';return win()}
  q.turn='lost';return wrong('lost')
 }
 q.turn=q.grid.includes(0)?side===1?'fox':'girl':'draw';
 nextMove();schedule()
}
function answer(k){
 if(locked||q.turn==='fox'||q.turn==='won')return;
 state.session.touched=true;
 if(q.turn==='lost'||q.turn==='draw'){
  if(k!=='retry')return;
  q.grid=q.initial.slice();q.turn=q.lv===15?'choose':'girl';q.shapes=[];q.last=-1;q.hint=null;
  return nextMove()
 }
 if(q.turn==='choose'){
  if(k!=='girl'&&k!=='fox')return;
  if(k==='fox')q.grid[q.opening]=0;
  q.turn=k;nextMove();schedule();return
 }
 const i=Number(k);
 if(!Number.isInteger(i)||q.grid[i]!==+(q.lv===17))return;
 if(q.tsume&&i!==q.target)return wrong(i);
 move(i,1)
}

const field='#fceada',bar='#784469',pink='#df3879',blue='#2683bb',gold='#ffb635';
const coord=(i,n)=>[i%n*100+50,Math.floor(i/n)*100+50];
function marble(side,r=30){
 const c=side===1?pink:blue;
 return g(0,0,dot(0,3,31,c,'white',4)+dot(0,-2,28,side===1?'#ff76a9':'#60c6f4')+
  dot(-9,-12,8,'#ffffffd9')+spark(12,7,8),r/30)
}
function avatar(fox){
 const head=fox?path('M-48 0L-43 -49L-16 -31Q0 -38 16 -31L43 -49L48 0Q0 68 -48 0Z','#ff9c32','#ae5325',4)+
  mirror(path('M0 18Q14 0 43 1Q26 28 0 31Z','white'))+eyes(0,-4,1,0,18,null,false)+dot(0,13,6,'#4c3245'):
  path('M-51 27Q-61 -40 0 -42Q61 -40 51 27Z','#ad4d34',bar,4)+dot(0,0,39,'#ffe3c3','#a85436',3)+eyes(0,2,1.08)+
  path('M-39 -4Q-34 -48 0 -42Q36 -41 39 -6Q10 -11 2 -25Q-16 -4 -39 -4Z','#dc7736')+
  path('M-21 -33L-28 -59L-10 -49L0 -68L10 -49L28 -59L21 -33Z','#ffda41','#c97a22',3)+dot(0,-46,5,pink);
 return head+g(0,51,marble(fox?2:1,21))
}
function board(t,finish=false){
 const {grid,n,turn,lv,shapes}=t,side=n*100,scale=638/side;
 const reverse=lv===17,show=reverse&&!shapes.length?made(squares(n),grid,1):shapes;
 let art=box(-10,-10,side+20,side+20,26,'#fffcf7','#be7544',8),front='';
 art+=repeat(n,i=>line('M50 '+(50+i*100)+'h'+(side-100)+'M'+(50+i*100)+' 50v'+(side-100),'#f1d5b1',3));
 if(!show.length&&[9,16,19].includes(lv)&&t.last<0){
  // L9・16 は実際に辺となる2点、L19 は同じ点を共有する候補の組を見せる。
  const pairs=squares(n).filter(p=>p.every(i=>grid[i]!==2)&&p.filter(i=>grid[i]).length===2&&
   (lv===19||p.some((i,k)=>grid[i]&&grid[p[(k+1)%4]])));
  const shared=pairs.flat().find(i=>grid[i]&&pairs.filter(p=>p.includes(i)).length>1);
  pairs.sort((a,b)=>lv===19?+b.includes(shared)-a.includes(shared):+b.includes(t.target)-a.includes(t.target));
  for(const p of pairs.slice(0,6-t.st))art+=line('M'+p.filter(i=>grid[i]).map(i=>coord(i,n)).join('L'),pink,4,'stroke-dasharray="6 9"')
 }
 for(const p of show){
  const d='M'+p.map(i=>coord(i,n)).join('L')+'Z',ink=turn==='lost'?blue:pink;
  art+=path(d,ink+'22',gold,16);
  art+=line(d,ink,8,finish?'class="bridgeStroke" pathLength="1" style="--delay:0s;animation-duration:.76s"':'')
 }
 const vertices=[...new Set(show.flat())];
 grid.forEach((v,i)=>{
  const k=vertices.indexOf(i),active=turn==='girl'&&v===+reverse&&!finish;
  let face=v?marble(v):dot(0,1,15,'#dbc2b5','#b48a7b',3)+dot(0,3,11,'#fff5e9');
  if(t.last===i&&k<0)face+=dot(0,0,38,'none',gold,5);
  if(t.hint===i)face=group('zuRetry',face+dot(0,0,36,'none','#ee5353',6));
  if(finish&&k>=0)face=group('bridgeHop',face+spark(26,-21,15,gold),'style="--hop:-22px;--delay:'+(.17+k*.11)+'s"');
  const unit=g(...coord(i,n),active?button('squareit',i,box(-49,-49,98,98,0,'transparent')+face,'てんを とる'):face);
  if(k>=0)front+=unit;else art+=unit
 });
 return g(271,finish?91:114,art+front,scale)
}
function draw(t){
 const {turn,lv}=t,choose=turn==='choose',done=turn==='lost'||turn==='draw';
 let art=board(t);
 for(const [i,name] of ['girl','fox'].entries()){
  const x=i?1045:135,c=i?blue:pink,active=choose||turn===name||turn===(i?'lost':'won');
  const face=dot(0,5,96,active?'#fff8c5':'#fff8f1',active?c:'white',7)+g(0,0,avatar(i),1.22);
  art+=g(x,335,choose?button('squareit',name,face,i?'きつねが さき':'おひめさまが さき'):face);
  if(choose)art+=question(x,508,.86,c);
  else if(active&&!done){
   const angle=lv===3?45:lv===6?26.565:0;
   const demo=line('M-48 -48H48V48H-48Z',c,7)+repeat(4,j=>g(j%2?48:-48,j<2?-48:48,
    j===3&&t.tsume?dot(0,0,24,field)+question(0,0,.54,c):marble(i+1,19)));
   art+=g(x,561,demo,1,angle)
  }
 }
 if(done)art+=button('squareit','retry',keyCap(1045,575,156,120,
  line('M-28 -11A32 32 0 1 1 -29 13M-31 -36V-10H-6','white',9),false,bar,'#522d52'),'もういちど');
 return art
}
function bridge(t){return t?.shapes?.length?group('bridgeTrack',box(0,0,1180,820,0,field)+board(t,true)):''}
function preview(){
 return g(0,208,line('M0 -141L141 0L0 141L-141 0Z',pink,12)+
  [[0,-141],[141,0],[0,141],[-141,0]].map(p=>g(...p,marble(1,34))).join('')+g(0,0,avatar(false),1.15))
}
function describe(t){
 const p=t.shapes[0]||t.sample;
 const pts=p.map(i=>coord(i,t.n)),center=pts[0].map((x,k)=>(x+pts[2][k])/2);
 const size=Math.max(...pts.flatMap(a=>a.map((x,k)=>Math.abs(x-center[k]))));
 const cut=[pts.map(a=>a.map((x,k)=>Math.round((x-center[k])*126/size)))];
 return {part:'shape',kind:'square',number:1,cut,colors:[t.color],color:t.color}
}
registerType('squareit',{
 title:'しかくを つくろう',name:'しかくを つくろう',field,bar,preview,spec,generate,draw,bridge,answer,idle:schedule,
 action:a=>operate('squareit',answer,a),hint:(t,bad)=>bad,describe
});
