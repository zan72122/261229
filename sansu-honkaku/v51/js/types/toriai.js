import {registerType,legacyLevel,seq,range,pick,shuffle,repeat,g,box,dot,oval,path,line,group,eyes,mirror,
 words,keyCap,question,starShape,spark,locked,page,q,state,timers,nextMove,wrong,win} from '../core.js';
import {house,tree} from './takara.js';
import {pips,button,operate,flash} from '../puzzle.js';

const modes=['small','seven','three','second','ten','weak','four','standard','eighteen','period',
 'five','rewind','long','optimal','choose','marks','predict','responses','pairs','large'];
function spec(lv,st){
 const [target,k]=[[5,2],[7,2],[9,3],[10,4],[10,3],[9+st,3],[12,4],[15,4],[18,4],[20,3],
  [15+st,5],[16+st,4],[25,4],[20+st,5],[19+st,4],[21+st,5],[22+st,4],[20,4],[24,5],[30+st,6]][lv-1];
 return {lv,st,k,target,mode:modes[lv-1],optimal:lv<6?0:lv<8?.5:1,legacy:legacyLevel(lv)}
}
// 終点から逆算。相手に勝ち手のない局面を渡す手だけを残す。
export function solve({target,k}){
 const moves=seq(target+1,()=>[]);
 for(let p=target-1;p>=0;p--)for(let d=1;d<=k&&p+d<=target;d++){
  if(!moves[p+d].length)moves[p].push(d)
 }
 return moves
}
function generate(cfg){
 const {lv,k,target,st}=cfg;
 const options=lv===17?shuffle(range(3,target-2*k)): [0];
 for(const start of options){
  const moves=solve(cfg),starter=moves[start].length?'girl':'fox';
  // どのきつねの手にも唯一の勝ち手で返して、必ずお城に着けるかを検査。
  const safe=Array(target+1).fill(false);safe[target]=true;
  for(let i=target-1;i>=start;i--){
   if(moves[i].length)safe[i]=moves[i].length===1&&safe[i+moves[i][0]];
   else safe[i]=range(1,Math.min(k,target-i)).every(v=>safe[i+v])
  }
  if(!safe[start]||lv===4&&starter!=='fox'||lv===18&&starter!=='fox')continue;
  // とげに着くと負ける回。星の次にとげがあるので、星に止まれば相手はとげに進むしかない。
  const thorn=lv===20&&(st===3||st===5);
  const turn=lv===15||thorn?'choose':lv===17?'predict':lv===18?'plan':starter;
  return {...cfg,starter,start,turn,total:start,thorn,moves,steps:[],plans:lv===18?shuffle(range(1,k)):[],
   guide:5-st,color:2}
 }
 throw Error('とりあいの必勝手を確認できません')
}
function cpu(t){
 const v=t.moves[t.total][0];
 return v&&Math.random()<t.optimal?v:pick(range(1,Math.min(t.k,t.target-t.total)))
}
// core の idle を使い、説明・中断中はきつねを止める。復帰時には同じ手番から再開する。
function schedule(){
 if(q.turn!=='fox'||locked)return;
 const t=q;
 clearTimeout(timers.idle);
 timers.idle=setTimeout(()=>{
  if(page==='play'&&q===t&&!locked&&q.turn==='fox')move(cpu(t))
 },820)
}
function move(v){
 const from=q.total,side=q.turn;
 q.steps.push({from,side,v});q.total+=v;q.hint=null;
 if(q.total===q.target){
  if(side==='girl'){q.turn='won';return win()}
  q.turn='lost';return wrong('lost')
 }
 q.turn=side==='girl'?'fox':'girl';nextMove();schedule()
}
function retry(){
 if(q.lv===12){
  // 最後に、勝てる場所から勝ち手を逃したところまで戻す。
  let i=q.steps.length-1;
  while(i>0){
   const {from,v,side}=q.steps[i];
   if(side==='girl'&&q.moves[from].length&&q.moves[from][0]!==v)break;
   i--
  }
  q.total=q.steps[i].from;q.turn=q.steps[i].side;q.steps.length=i
 }else{
  q.steps=[];q.total=q.start;
  q.turn=q.lv===15||q.thorn?'choose':q.lv===17?'predict':q.starter
 }
 q.hint=null;nextMove();schedule()
}
function answer(k){
 if(locked||q.turn==='fox'||q.turn==='won')return;
 state.session.touched=true;
 if(q.turn==='lost')return k==='retry'?retry():undefined;
 if(q.turn==='choose'||q.turn==='predict'){
  if(k!=='girl'&&k!=='fox')return;
  // お姫様から始めて勝つのは誰か。きつねが勝つ局面なら実戦では後手に回る。
  if(k!==q.starter)return wrong(k);
  q.hint=null;q.turn=q.starter;nextMove();schedule();return
 }
 const v=Number(k);
 if(!Number.isInteger(v)||v<1||v>q.k||q.total+v>q.target)return;
 if(q.turn==='plan'){
  if(v!==q.moves[q.plans[0]][0])return wrong(v);
  q.plans.shift();q.hint=null;
  if(!q.plans.length)q.turn=q.starter;
  nextMove();schedule();return
 }
 move(v)
}

const field='#cfefff',bar='#327456',pink='#cd3979',orange='#c5551d',gold='#ffb222';
function princess(){
 return path('M-34 25Q-28 3 -31 -16Q-15 -47 13 -37Q35 -35 31 -8L36 25Z','#a64d34','#76392d',3)+
  path('M-11 7Q-15 24 -32 39Q0 53 32 39Q16 25 11 7Z','#fa72a3','#b42f67',3)+
  dot(0,-6,26,'#ffe3c7','#9a4d31',3)+eyes(0,-4,.72)+
  path('M-28 -8Q-33 -40 0 -35Q32 -39 28 -8Q9 -11 1 -25Q-8 -12 -28 -8Z','#d87438','#904329',3)+
  path('M-16 -31L-21 -49L-8 -42L0 -56L9 -42L21 -49L16 -31Z','#ffdf4a','#c67519',3)+dot(0,-41,4,pink)+spark(0,30,10)
}
function fox(){
 return path('M10 41Q42 52 48 13Q26 6 22 23Z','#f38a28','#a64e1f',3)+
  path('M45 15L31 16L38 29Z','white')+
  oval(0,23,19,22,'#ff9028','#aa4a1b',3)+oval(0,26,11,16,'#fff5e0')+
  path('M-32 -7L-32 -45L-11 -29Q0 -32 11 -29L32 -45L32 -7L37 1Q0 43 -37 1Z','#ff922c','#a64921',3)+
  mirror(path('M16 -26L28 -36L27 -20Z','#a74d32')+dot(14,-4,4,'#472e31')+
   path('M0 9Q15 -2 32 1Q16 18 0 19Z','#fff9e2'))+oval(0,7,5,4,'#472e31')
}
function castle(){
 const tower=box(-15,-17,30,56,4,'#fff5da','#975366',3)+path('M-20 -17L0 -49L20 -17Z','#f45f89','#a84060',3)+
  box(-5,-8,10,17,5,'#699ace');
 return g(-31,0,tower)+g(31,0,tower)+g(0,-12,tower,1.26)+box(-24,4,48,35,4,'#ffe5b1','#98556d',3)+
  path('M-11 39V26A11 11 0 0 1 11 26V39Z','#925477')
}
function landscape(){
 return box(0,56,1180,764,0,field)+dot(1058,142,56,'#ffe167')+oval(208,143,101,28,'white')+
  oval(159,130,40,30,'white')+oval(236,122,52,40,'white')+
  path('M0 290Q186 162 380 250Q571 324 800 213Q972 136 1180 229V730H0Z','#a2d980')+
  path('M0 330Q325 225 615 289T1180 259V820H0Z','#bfeb8f')+
  g(34,322,tree(),1.38)+g(1148,291,tree(),1.14)+
  repeat(17,i=>g(32+i*70,580+(i*41%35),line('M-6 -6L0 1L5 -9','#78b565',4)+
   (i%4===0?dot(5,-12,7,'#fff9e3')+dot(5,-12,3,gold):'')))
}
// 長い道は折り返す。先頭の家の石は加算に含めない。
function road(t,finish=false){
 const {target,total,steps,start,lv,guide}=t;
 const end=target+(t.thorn?1:0),rows=Math.ceil((end+1)/13),cols=Math.ceil((end+1)/rows);
 const gap=920/(cols-1),stone=Math.min(50,gap*.4),dy=rows===2?192:143;
 const at=i=>{
  const row=Math.floor(i/cols),x=i%cols;
  return [130+gap*(row%2?cols-1-x:x),rows===1?407:rows===2?314+dy*row:264+dy*row]
 };
 const pts=seq(end+1,at),[gx,gy]=at(target),[hx,hy]=at(0),hide=t.thorn&&t.turn==='choose';
 const track='M'+pts.map(p=>p.join(' ')).join('L');
 let art=line(track,'#daaa67',stone*2.33)+line(track,'#ffe7a8',stone*2.04)+
  g(hx,hy-91,house(),1.1)+(hide?'':g(gx,gy-(rows===3?73:80),castle(),rows===3?.68:1.02));
 const owners=[];
 for(const {from,side,v} of steps)for(let i=1;i<=v;i++)owners[from+i]=side;
 for(const [i,[x,y]] of pts.entries()){
  const c=owners[i]==='girl'?pink:owners[i]==='fox'?orange:i<=start?'#669879':'#ad8960';
  const current=i===total,fill=i<=start?'#aff0bb':i>total?'#fffce5':owners[i]==='girl'?'#ffabcc':'#ffb958';
  const mark=lv===16&&!t.moves[i].length&&target-i<=(guide+1)*(t.k+1);
  let face=oval(0,6,stone,stone*.83,c)+oval(0,0,stone,stone*.82,fill,current?'white':c,current?6:3);
  if(mark)face+=dot(0,0,stone*.52,'none',bar,4,'stroke-dasharray="6 5"');
  if(!finish&&i>total&&i<=total+t.k&&steps.length<guide)face+=dot(0,0,stone*.21,bar);
  if(i===target&&!hide)face+=path(starShape(stone*.98),'#ffda1b','#cf7d14',3);
  if(i>target)face+=path('M-24 13L-18 -13L-8 4L0 -19L9 4L19 -13L24 13Z','#ee5245','#a82c31',3);
  if(current&&total>start&&total<target)face+=dot(0,0,stone*.44,'white');
  if(!finish&&lv===12&&t.errors&&t.moves[total][0]===i-total)face+=spark(0,0,20,'#ec5b34');
  art+=g(x,y,face)
 }
 const last=steps.at(-1);
 if(finish&&last){
  // 最後に自分で選んだ山の分だけ、実際の石を順番に跳ぶ。
  const points=pts.slice(last.from,total+1);
  const route='M'+points[0].join(' ')+points.slice(1).map(([x,y],i)=>{
   const [a,b]=points[i];return 'Q'+[(a+x)/2,(b+y)/2-78,x,y].join(' ')
  }).join('');
  art+=group('bridgeTrain',g(0,-44,princess(),1.18),
   `style="offset-path:path('${route}');animation-duration:1.04s"`)+
   g(gx,gy-95,flash(path(starShape(72),'#ffde34','white',6)+spark(0,0,42),.87))
 }else{
  const [x,y]=at(total),small=rows===3?.78:1;
  if(!last)art+=g(x-24,y-23,princess(),.67)+g(x+23,y-23,fox(),.67);
  else art+=g(x,y-40,group('bridgeHop',last.side==='girl'?princess():fox(),'style="--hop:-23px"'),small)
 }
 return art
}
function draw(t){
 const {turn,steps,k,total,target,hint,lv}=t,last=steps.at(-1),lost=turn==='lost';
 const choose=turn==='choose'||turn==='predict',plan=turn==='plan';
 const side=turn==='fox'||lost?'fox':'girl',ink=side==='fox'?orange:pink;
 const message=({choose:t.thorn?'とげを ふむと まけ。さきは だれ？':'さきに すすむのは？',predict:'おひめさまから はじめたら かつのは？',
  plan:'きつねが こうなら？',won:'おひめさまの かち！',lost:'きつねの かち！',
  girl:'おひめさまの ばん',fox:'きつねの ばん'})[turn];
 let art=landscape()+road(t);
 const paired=lv===19&&side==='girl'&&last?.side==='fox';
 const pair=plan||paired;
 const title=choose?words(0,0,message,30,bar):g(pair?-291:-195,0,plan||side==='fox'?fox():princess(),.79)+
  words(pair?-90:35,0,message,31,ink)+(pair?g(142,0,pips(plan?t.plans[0]:last.v,orange,25))+
  line('M208 0H245M231 -13L245 0L231 13',bar,6)+question(282,0,.75,pink):'');
 const w=choose?676:pair?712:538;
 art+=g(590,125,box(-w/2,-49,w,98,49,'#fffffff2',choose?bar:ink,4)+title);
 if(lv===19&&last?.side==='girl'&&steps.length>1){
  const v=steps.at(-2).v,count=v+last.v,gap=Math.min(38,260/count);
  art+=g(590,593,box(-147,-33,294,66,33,'white')+
   repeat(count,i=>dot((i-(count-1)/2)*gap,0,gap*.37,i<v?orange:pink)))
 }
 if(choose)return art+['girl','fox'].map((id,i)=>button('toriai',id,keyCap(420+i*340,696,262,142,
  group(hint===id?'zuRetry':'',g(0,2,i?fox():princess(),1.22)),false,hint===id?'#ffd8ca':'white',i?orange:pink),i?'きつね':'おひめさま')).join('');
 if(lost)return art+button('toriai','retry',keyCap(590,698,401,117,
  line('M-118 -19H-141A20 20 0 1 0 -141 21H-112M-132 -32L-116 -19L-132 -6','white',6)+
  words(34,0,lv===12?'もどって もういちど':'もういちど',31,'white'),false,bar,'#1f583e'),'もういちど');
 const gap=Math.min(190,1010/k);
 return art+range(1,k).map(v=>{
  const active=(turn==='girl'||plan)&&total+v<=target;
  const selected=turn==='fox'&&last?.v===v;
  const cap=keyCap(590+(v-(k+1)/2)*gap,703,142,131,
   group(hint===v?'zuRetry':'',pips(v,pink,37)),false,selected||hint===v?'#ffdeb4':'white',pink);
  return active?button('toriai',v,cap,'●'.repeat(v)+' すすむ'):group('',cap,selected?'':'opacity=".37"')
 }).join('')
}
function preview(){
 return g(-107,250,line('M0 0H214','#ffebbd',77)+
  repeat(3,i=>oval(i*107,3,45,34,'#fffbe6','#bc8a54',4))+
  g(0,-64,princess(),1.56)+g(107,-52,fox(),1.13)+g(214,0,path(starShape(50),'#ffdb20','#d78419',4))+
  g(103,88,pips(3,pink,45)))
}
function bridge(t){
 return t?.steps?.length?group('bridgeTrack',box(0,0,1180,820,0,field)+landscape()+road(t,true)):''
}
registerType('toriai',{
 title:'とりあい ゲーム',name:'とりあい ゲーム',field,bar,preview,spec,generate,draw,bridge,answer,idle:schedule,
 action:a=>operate('toriai',answer,a),hint:(t,bad)=>bad,describe:t=>({part:'gem',number:t.target,color:t.color})
});
