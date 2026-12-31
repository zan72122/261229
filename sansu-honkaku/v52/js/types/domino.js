import {registerType,legacyLevel,seq,range,g,box,dot,line,group,action,words,keyCap,spark,question,
 locked,q,page,state,nextMove,drawPuzzle,wrong,win} from '../core.js';
import {pick,shuffle,random} from './frac.js';

const modes=['small','hole','turn','last','checker','possible','two','standard','count','notch',
 'choose','ways','three','large','continue','parity','reverse','corner','partners','chess'];
function spec(lv,st){
 const [w,h]=lv===1?[3+(st>=4),2]:lv===2?[3,st<=3?3:5]:lv<=4?[4,st<3?3:4]:
  lv===12?[st<3?3:4,2]:lv===14||lv===20||lv>=15&&st>=3?[6,6]:lv>=10?[6,4]:[4,st===5?5:4];
 const gaps=lv===1?0:lv===2?1:lv===5||lv===4?0:lv===10?4:lv===12?0:
  lv===7||lv===20?2:lv<10?st>=4?4:2:st<3?4:st<5?6:8;
 return {lv,st,mode:modes[lv-1],w,h,gaps,legacy:legacyLevel(lv)}
}
const parity=(w,i)=>(i%w+Math.floor(i/w))%2;
const near=(w,i,j)=>Math.abs(i%w-j%w)+Math.abs(Math.floor(i/w)-Math.floor(j/w))===1;
const ids=t=>range(0,t.w*t.h-1);
const open=t=>ids(t).filter(i=>!t.holes.includes(i));
const pair=(i,j)=>i<j?[i,j]:[j,i];
// 市松の二部グラフで増加路を探す。指定した一辺を禁止した再探索で別の完全被覆も検出。
export function matching(t,fixed=[],omit=null){
 const used=fixed.flat(),free=open(t).filter(i=>!used.includes(i)),{w}=t;
 const right=new Map();
 function add(i,seen){
  for(const j of [i-w,i+1,i+w,i-1]){
   if(!free.includes(j)||!near(w,i,j)||seen.has(j)||omit?.includes(i)&&omit.includes(j))continue;
   seen.add(j);
   if(!right.has(j)||add(right.get(j),seen)){right.set(j,i);return true}
  }
  return false
 }
 for(const i of free)if(!parity(w,i))add(i,new Set());
 return [...right].map(([j,i])=>pair(i,j))
}
const full=(t,a)=>2*a.length===t.w*t.h-t.holes.length;
function counts(t){
 return [0,1].map(k=>open(t).filter(i=>parity(t.w,i)===k).length)
}
// 小盤だけで使う。最初の空きマスの相手で分け、同じ被覆を二度数えない。
function ways(t,cells=open(t)){
 if(!cells.length)return 1;
 const a=cells[0];
 return cells.reduce((s,b)=>near(t.w,a,b)?s+ways(t,cells.filter(i=>i!==a&&i!==b)):s,0)
}
function layout(cfg,solvable){
 const {w,h,gaps,lv}=cfg,last=w*h-1;
 for(let attempt=0;attempt<=36;attempt++){
  let holes;
  if(lv===20)holes=pick(solvable?[[0,w-1],[0,last-w+1],[w-1,last],[last-w+1,last]]:[[0,last],[w-1,last-w+1]]);
  else if(lv===10){
   const flip=pick([true,false]),turn=pick([true,false]);
   holes=[0,1,w,solvable?2:3].map(i=>(flip?w-1-i%w:i%w)+w*(turn?h-1-Math.floor(i/w):Math.floor(i/w)))
  }else if(attempt===36){
   holes=ids(cfg).slice(0,gaps||2);
   if(!solvable)holes[1]=last-parity(w,last)
  }else{
   const count=lv===12&&!solvable?2:gaps;
   holes=shuffle(ids(cfg)).slice(0,count)
  }
  const t={...cfg,holes},[a,b]=counts(t);
  if((a===b)!==solvable)continue;
  const solution=matching(t);
  if(full(t,solution)!==solvable)continue;
  return {...t,solvable,solution:shuffle(solution)}
 }
}
function generate(cfg){
 const {lv,st}=cfg,solvable=lv<=5||random()>=(lv===6?.22:lv===7?.38:.5);
 const t=layout(cfg,solvable),{solution,holes}=t;
 let given=[];
 // 全て固定した一意な状態から、駒を一つずつ外す。別解が新たに生じるなら、
 // その解は今外した辺を使わない。禁止しても被覆できるときだけ固定を残す。
 if(solvable){
  given=solution.slice();
  for(const e of solution){
   const other=given.filter(p=>p!==e);
   if(!full(t,[...other,...matching(t,other,e)]))given=other
  }
 }else given=solution.slice(0,Math.max(0,Math.floor(solution.length*.28)-Math.floor(st/3)));
 const target=lv===4?solution.length-1:lv===15?Math.max(1,solution.length-st-1):
  lv===20?9-st:lv===10?5-st:0;
 for(const e of solution)if(given.length<target&&!given.includes(e))given.push(e);
 const options=[];
 if(lv===11||lv===17){
  const a=pick(holes);
  // L11 は可ならもう一方で必ず色数が崩れ、不可なら両候補とも色数が同じだけずれる。
  // L17 の比較対象は右の見本で現にドミノの下にあるマス。
  const choices=open(t).filter(b=>!given.flat().includes(b)&&
   (lv===17?solution.flat().includes(b):(parity(t.w,b)===parity(t.w,a))!==solvable));
  const b=pick(choices);
  options.push(...shuffle([a,b]))
 }
 return {...t,given,pieces:[],selected:null,options,choosing:!!options.length,
  ways:lv===12?ways(t):null,counting:lv===12,hue:0,color:pick(range(0,5))}
}
const tint='#e1f2ff',navy='#254977',sun='#ffd469',ice='#76c9f7',gold='#ea9822';
const fills=[['#49bdf2','#2588c4'],['#ffb74e','#d77b23'],['#4ecfab','#248a78'],['#fc88a0','#d65774'],['#ab8aef','#7e5bbf']];
const button=(a,art,label)=>action('domino-'+a,art,label);
function tile(d,c,fixed=false){
 const [face,edge]=fixed?['#87abc1','#547996']:fills[c];
 return box(-d*.95,-d*.45,1.9*d,.92*d,d*.15,edge)+box(-d*.95,-d*.47,1.9*d,.88*d,d*.15,face,edge,3)+
  line('M0 '+(-d*.35)+'v'+d*.68,edge,d*.032)+[-1,1].map(s=>dot(s*d/2,-d*.025,d*.12,'white',edge,3)).join('')+
  (fixed?g(0,0,dot(0,0,16,edge)+box(-8,-3,16,13,3,'white')+line('M-5 -3V-8A5 5 0 0 1 5 -8V-3','white',3),d/128):'')
}
function proof(t,finish){
 const n=counts(t),min=Math.min(...n),d=Math.min(53,602/Math.max(...n));
 let art=g(959,146,tile(65,2)+dot(-32,0,18,sun,'white',3)+dot(32,0,18,ice,'white',3));
 n.forEach((count,k)=>{
  for(let j=0;j<count;j++){
   const delay=finish?.025*j:.23+1.1*j/Math.max(...n);
   const square=box(-d*.42,-d*.42,d*.84,d*.84,d*.18,k?ice:sun,j>=min?'#ed5b4f':'white',3);
   art+=g(959+(k-.5)*d,216+(j+.5)*d,group('bridgePop',square,'style="--delay:'+delay+'s"')+
    (j>=min?group('bridgeFlash',spark(0,0,d*.57,'#fffef1'),'style="--delay:'+(finish?.64:1.35)+'s"'):''))
  }
 });
 return art
}
let showing=null;
function board(t,finish=false){
 const {w,h,lv,pieces,holes,selected,given,choosing,options,counting}=t;
 const reveal=showing===t||finish&&!t.solvable;
 const d=Math.min(166,665/w,639/h),x0=431-w*d/2,y0=432-h*d/2;
 const point=i=>[x0+(i%w+.5)*d,y0+(Math.floor(i/w)+.5)*d];
 const occupied=[...given,...pieces.map(p=>p.ends)].flat();
 const checker=[5,9,16].includes(lv)||reveal;
 let art=box(x0-15,y0-15,d*w+30,d*h+30,32,'#87afcd','white',8),hits='';
 for(const i of ids(t)){
  const [x,y]=point(i),opt=choosing&&options.includes(i),hole=!opt&&holes.includes(i);
  const free=!hole&&!occupied.includes(i);
  const cue=free&&selected!=null&&near(w,i,selected);
  const mark=free&&!pieces.length&&(lv===18&&[0,w-1,w*(h-1),w*h-1].includes(i)||
   lv===1&&t.st<=3&&t.solution.find(e=>!given.flat().includes(e[0])).includes(i));
  const fill=hole?'#507695':opt?'#fff4b6':checker?parity(w,i)?ice:sun:
   lv===13?['#f9d2db','#fff2b8','#c1ebf4'][(i%w+Math.floor(i/w))%3]:'white';
  const cell=box(4-d/2,4-d/2,d-8,d-8,d*.12,fill,i===selected||opt?gold:cue?'#1fa873':'none',6,
   cue?'stroke-dasharray="10 10"':'');
  art+=g(x,y,(reveal&&!hole?group('bridgePop',cell,'style="--delay:'+(i*.006)+'s"'):cell)+
   (opt?question(0,0,d/142,navy):mark||i===selected||cue?dot(0,0,d*.1,cue?'#1fa873':gold):
    free&&!reveal?dot(0,0,d*.045,'#5e91b449'):''));
  if(!counting&&!reveal&&!finish&&(opt||!choosing&&!hole&&!given.flat().includes(i)))
   hits+=button(i,box(x-d/2,y-d/2,d,d,0,'transparent'),opt?'あな':free?'おく':'はずす')
 }
 if(!counting&&!reveal){
  const blocks=[...given.map(ends=>({ends,fixed:true})),...pieces];
  blocks.forEach(({ends:[a,b],fixed,c},i)=>{
   const [x,y]=point(a),[u,v]=point(b);
   const glow=finish?group('bridgeFlash',box(-d*.91,-d*.43,d*1.82,d*.83,d*.14,'#ffe659b0')+
    spark(-d/2,0,d*.25)+spark(d/2,0,d*.25),'style="--delay:'+(.84*(1-(i+1)/blocks.length))+'s"'):'';
   art+=g((x+u)/2,(y+v)/2,tile(d,c,fixed)+glow,1,b-a===1?0:90)
  })
 }
 if(reveal)return art+proof(t,finish);
 if(finish)return art;
 if(counting){
  return art+seq(6,k=>button('ways-'+k,keyCap(971,151+k*110,276,79,
   k?seq(k,j=>dot((j-(k-1)/2)*42,0,15,navy)).join(''):words(0,0,'できない',29,navy),false,'white',gold),'おきかた')).join('')
 }
 const cannot=()=>button('cannot',group(t.hint?'zuRetry':'',keyCap(969,622,290,105,words(0,0,'できない',36,navy),false,'white',gold)),'できない');
 if(choosing){
  let sample=box(-110,-110,220,220,23,'white');
  if(lv===17){
   const u=186/w;
   sample+=t.solution.map(([a,b],j)=>g(((a%w+b%w)/2-(w-1)/2)*u,
    ((Math.floor(a/w)+Math.floor(b/w))/2-(h-1)/2)*u,tile(u,j%5),1,b-a===1?0:90)).join('')
  }else sample+=box(-45,-45,90,90,12,'#507695');
  return art+g(968,406,group(t.hint?'zuRetry':'',sample))+(lv===11?cannot():'')+hits
 }
 art+=g(969,280,tile(107,0),1,lv===3&&selected!=null?90:0);
 if(lv===19||lv===16)art+=g(969,280,dot(-54,0,24,sun,'white',4)+dot(54,0,24,ice,'white',4));
 if(lv>=6)art+=cannot();
 return art+hits
}
function showProof(){
 const t=q;
 showing=t;drawPuzzle();
 setTimeout(()=>{
  if(showing!==t)return;
  if(q===t&&page==='play')win();
  showing=null
 },2190)
}
function answer(k,i){
 if(locked||showing===q)return;
 state.session.touched=true;q.hint=null;
 const {pieces,given,holes,w,selected}=q;
 if(q.counting){
  if(k!=='ways')return;
  if(i!==q.ways)return wrong(true);
  q.counting=false;
  if(!q.solvable)return showProof();
  return nextMove()
 }
 if(q.choosing){
  if(q.lv===11&&k==='cannot'){
   if(q.solvable)return wrong(true);
   q.choosing=false;return showProof()
  }
  if(!q.options.includes(+k))return;
  if(!holes.includes(+k)||q.lv===11&&!q.solvable)return wrong(true);
  q.choosing=false;return nextMove()
 }
 if(k==='cannot')return q.solvable?wrong(true):showProof();
 const j=+k;
 if(!ids(q).includes(j)||holes.includes(j)||given.flat().includes(j))return;
 const index=pieces.findIndex(p=>p.ends.includes(j));
 if(index>=0){pieces.splice(index,1);q.selected=null}
 else if(selected===j)q.selected=null;
 else if(selected==null||!near(w,selected,j))q.selected=j;
 else{
  pieces.push({ends:pair(selected,j),c:q.hue++%fills.length});q.selected=null;
  if(full(q,[...given,...pieces]))return win()
 }
 nextMove()
}
function preview(){
 return g(0,205,box(-173,-173,346,346,30,'white')+g(-52,-105,tile(105,0))+g(105,-52,tile(105,1),1,90)+
  g(-105,52,tile(105,2),1,90)+g(52,105,tile(105,3))+box(-48,-48,96,96,12,'#507695'))
}
function bridge(t){
 if(!t?.pieces||!t.w||!t.h)return '';
 return group('bridgeTrack',box(0,0,1180,820,0,tint)+g(t.solvable?159:0,0,board(t,true)))
}
registerType('domino',{
 title:'ドミノで うめよう',name:'ドミノで埋めよう',field:tint,bar:navy,preview,spec,generate,draw:t=>board(t),bridge,answer,
 action:a=>{if(!a.startsWith('domino-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:()=>true,describe:t=>({part:'shape',kind:'crown',number:3,colors:[t.color,1,3],color:t.color})
});
