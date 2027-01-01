import {registerType,legacyLevel,seq,range,sum,g,box,dot,words,group,keyCap,action,
 q,locked,page,state,drawPuzzle,nextMove,wrong,win} from '../core.js';
import {random,pick,shuffle} from './frac.js';

const modes=['glance','compare','flash','ten','five','far','near','size','density','frames',
 'total','hidden','bounds','scatter','boxes','spread','build','combine','units','bias'];
const spec=(lv,st)=>({lv,st,mode:modes[lv-1],legacy:legacyLevel(lv)});
const duration=2600; // どの問題も同じ時間。何度でも見直せる。
const compare=lv=>[2,8,9].includes(lv);
const framed=lv=>[10,12,15].includes(lv);
const gapAt=(lv,st)=>lv===6?10:lv===7?2:lv===15?10:lv===13?12-st:
 lv<=3?1:lv===14||lv===20?12-st:8-st;

// 各点の半径に余白を加えて判定。散布に失敗したら全体を千鳥格子に置き直す。
export function disjoint(a){
 return a.every((p,i)=>a.slice(0,i).every(b=>Math.hypot(p.x-b.x,p.y-b.y)>=p.r+b.r+3))
}
function scatter(n,cx,cy,w,h,r,safe){
 const a=[];
 if(!safe)for(let i=0;i<n;i++){
  for(let trial=0;trial<50;trial++){
   const p={x:cx+(random()-.5)*(w-2*r),y:cy+(random()-.5)*(h-2*r),r};
   if(a.every(b=>Math.hypot(p.x-b.x,p.y-b.y)>=2*r+6)){a.push(p);break}
  }
  if(a.length<=i)break
 }
 if(a.length===n)return a;
 const cols=Math.ceil(Math.sqrt(n*w/h)),rows=Math.ceil(n/cols),dx=w/(cols+.5),dy=h/rows;
 return shuffle(seq(cols*rows,i=>({x:cx+(i%cols-cols/2+.5+(Math.floor(i/cols)%2-.5)*.45)*dx,
  y:cy+(Math.floor(i/cols)-(rows-1)/2)*dy,r:Math.min(r,Math.min(dx,dy)*.4)}))).slice(0,n)
}
function frames(n){
 const d=Math.min(51,925/(Math.ceil(n/10)*5.7));
 return seq(Math.ceil(n/10),i=>({x:590+(i-(Math.ceil(n/10)-1)/2)*d*5.7,y:394,d}))
}
const slots=({x,y,d})=>seq(10,j=>({x:x+(j%5-2)*d,y:y+(Math.floor(j/5)-.5)*d,r:d*.38}));
export function solve(t){
 const ns=t.groups.map(a=>a.length),actual=compare(t.lv)?Math.max(...ns):sum(ns);
 return t.options.flatMap((v,i)=>Math.abs(v-actual)<=t.tolerance?[i]:[])
}
function candidate(cfg,safe){
 const {lv,st}=cfg,gap=gapAt(lv,st),t={...cfg,tolerance:Math.floor((gap-1)/2),color:pick(range(0,5)),phase:'look'};
 let n=pick(range(10,15))+st*2,counts,options;
 if(lv===1||lv===3){
  const base=lv===1?1:5;
  n=pick(range(base,base+Math.min(3,st+1)));
  options=[n,...shuffle(range(base,base+3).filter(v=>v!==n)).slice(0,1+Math.floor(st/2))]
 }else if(compare(lv)){
  n=lv===2?9+st:14+st;
  counts=shuffle([n,n-(lv===2?7:10-st)]);options=counts.slice()
 }else if(lv===4){
  const delta=8-st;
  options=[10-delta,10+delta];n=pick(options)
 }else if(lv===6||lv===7){
  options=lv===6?[10,20,30]:[18,20,22];n=pick(options)
 }else if(lv===10)n=20+pick(range(1,3+st));
 else if(lv===12)n=10+pick(range(3,8))+10*(st>2);
 else if(lv===14)n=pick(range(30+2*st,40+2*st));
 else if(lv===15){options=seq(st<3?3:4,i=>(i+1+Number(st>=4))*10);n=pick(options)}
 else if(lv===17)n=pick([15,20,25])+st;
 else if(lv===19)n=pick([10,15,20])+5+st;
 else if(lv===20)n=25+st*3+pick([0,1,2,3]);
 if(!options){
  const pos=pick([0,1,2].filter(i=>n-i*gap>(lv===13?t.tolerance:0)));
  options=seq(3,i=>n+(i-pos)*gap)
 }
 t.options=compare(lv)||lv===4?options:shuffle(options);
 if(lv===11||lv===18||lv===20){
  const first=lv===20?n-(7-st):Math.floor(n/2)+pick([-2,0,2]);
  counts=[first,n-first]
 }
 if(framed(lv)){
  t.frames=frames(n);
  t.groups=[t.frames.flatMap(slots).slice(0,n)]
 }else if(counts){
  t.groups=counts.map((k,i)=>{
   const small=lv===8&&k===n,thick=lv===9&&k===n;
   const width=thick?268:lv===20?i?250:590:402;
   const r=lv===8?small?14:24+st:thick?15:lv===2?24:lv===20?14:16;
   return scatter(k,lv===20?i?943:438:341+i*498,397,width,thick?215:286,r,safe)
  })
 }else{
  const r=lv===1?42:lv===3?30:n>25?15:19;
  t.groups=[scatter(n,590,394,lv===16?423:lv===1?330+st*45:770+st*24,295,r,safe)]
 }
 if(lv===16)t.spread=t.groups[0].map(p=>({...p,x:590+(p.x-590)*2.1}));
 if(lv===17)t.build=t.options.map(k=>scatter(k,0,0,313,158,10,safe));
 const answers=solve(t);
 if(answers.length!==1||t.options[answers[0]]!==n||!disjoint(t.groups.flat())||
  t.spread&&!disjoint(t.spread)||t.build&&!t.build.every(disjoint))return;
 t.correct=answers[0];t.total=n;
 return t
}
function generate(cfg){
 for(let i=0;i<4;i++){
  const t=candidate(cfg,false);
  if(t)return t
 }
 return candidate(cfg,true)
}

const teal='#146364',gold='#f0a02c',red='#cf4d45';
function berry({x,y,r},blue=false){
 return g(x,y,dot(0,0,19,blue?'#5bbce5':'#ff7562',blue?'#3077a7':red,2)+dot(-6,-7,4.7,'#fff9dc'),r/20)
}
function sample(n,x,y){
 return g(x,y,box(-137,-36,274,72,22,'#fffce6','#edc883',3)+
  words(-83,0,n+'こ',28,teal)+slots({x:36,y:n===5?13:0,d:26}).slice(0,n).map(p=>berry(p,true)).join(''))
}
function prompt(t){
 const {lv,total}=t;
 if(compare(lv))return 'おおいのは どっち？';
 return ({4:'みほんの 10こと くらべよう',5:'５こを めやすに みてね',10:'１わくに 10こ。ぜんぶで いくつ？',
  11:'ふたつ あわせて いくつ？',12:'かくれた はこは 10こ。ぜんぶで いくつ？',13:'どの はんいに はいるかな？',
  15:'はこ １つで 10こ。ぜんぶで いくつ？',16:'ひろげても かずは おなじ。いくつ？',
  17:'だいたい '+total+'こ なのは どれ？',18:'かくれる まえの ふたつを あわせよう',
  19:'５こと 10こを めやすに みよう',20:'かたまって いても ぜんぶで いくつ？'})[lv]||'だいたい いくつ？'
}
function curtain(x,y,w,h,label){
 return box(x-w/2,y-h/2,w,h,26,'#97d5ce','#438b85',4)+words(x,y,label,33,teal)
}
function arranged(t){
 if(compare(t.lv))return t.groups.map((points,k)=>{
  const cx=341+k*498;
  return points.map((p,i)=>{
   const x=cx+(i%5-2)*53,y=293+Math.floor(i/5)*61;
   return (i%5?'':box(cx-133,y-26,266,52,22,'#fff2ce'))+
    group('estMove',berry({x,y,r:20}),'data-x="'+(p.x-x)+'" data-y="'+(p.y-y)+'"')
  }).join('')+words(cx,550,['Ａ','Ｂ'][k]+'　'+points.length+'こ',34,teal)
 }).join('');
 const points=t.spread||t.groups.flat(),rows=Math.ceil(points.length/5);
 return points.map((p,i)=>{
  const row=Math.floor(i/5),x=590+(i%5-2)*53+(rows>5?(row<5?-190:190):0);
  const y=393+(row%5-(Math.min(5,rows)-1)/2)*61;
  return (i%5?'':box(x-27,y-26,266,52,22,'#fff2ce'))+
   group('estMove',berry({x,y,r:20}),'data-x="'+(p.x-x)+'" data-y="'+(p.y-y)+'"')
 }).join('')+words(590,571,t.total+'こ',35,teal)
}
function draw(t){
 const {lv,phase,groups,options}=t,look=phase==='look',done=locked||phase==='review';
 let a=words(590,103,prompt(t),35,teal)+box(72,151,1036,451,39,'#ffffffee','#a3dace',4);
 if([4,5,19,20].includes(lv)){
  if(lv===19)a+=sample(5,430,197)+sample(10,750,197);
  else a+=sample(lv===5?5:10,590,197)
 }
 if(done)a+=arranged(t);
 else if(look){
  if(t.frames)a+=t.frames.map(({x,y,d})=>box(x-d*2.6,y-d*1.1,d*5.2,d*2.2,15,'#fff6d8',gold,3)+
   slots({x,y,d}).map(p=>dot(p.x,p.y,p.r,'#efdfbd')).join('')).join('');
  a+=groups.map((points,i)=>{
   let art=points.map((p,j)=>{
    if(!t.spread)return berry(p);
    const b=t.spread[j];
    return group('estSpread',berry(b),'data-x="'+(p.x-b.x)+'" data-y="'+(p.y-b.y)+'"')
   }).join('');
   if(lv===12){const {x,y,d}=t.frames[0];art+=curtain(x,y,5.24*d,2.3*d,'10こ')}
   if(lv===18&&i)art+=group('estHide',curtain(839,397,455,313,'？'));
   if(compare(lv))art+=words(341+i*498,203,['Ａ','Ｂ'][i],38,teal);
   if(groups.length===2&&lv!==20)art=box(112+i*498,232,458,332,26,'#e8faf8')+art;
   return art
  }).join('')
 }else a+=curtain(590,403,944,312,'？');
 if(look)return a+group('estLook',words(590,695,'よく みてね',34,teal));
 const width=lv===17?358:Math.min(315,1070/options.length-20);
 a+=options.map((v,i)=>{
  const x=590+(i-(options.length-1)/2)*(width+20),ok=done&&i===t.correct;
  const label=compare(lv)?['Ａ','Ｂ'][i]:lv===4?v>10?'10より おおい':'10より すくない':
   lv===13?(v-t.tolerance)+' 〜 '+(v+t.tolerance):v+'こ';
  const inside=t.build?t.build[i].map(p=>berry(p)).join(''):words(0,0,label,lv===4?29:37,teal);
  return action('estimate-pick-'+i,group(t.hint===i?'zuRetry':'',keyCap(x,lv===17?707:683,width,lv===17?172:102,
   inside,false,ok?'#fff2a4':'white',ok?teal:gold)),t.build?(i+1)+'ばん':label)
 }).join('');
 if(lv!==17)a+=action('estimate-again',keyCap(590,771,241,53,words(0,0,'もういちど',24,teal),false,'white','#78b9ae'),'もういちど');
 else a+=action('estimate-again',keyCap(590,195,235,54,words(0,0,'もういちど',24,teal),false,'white','#78b9ae'),'もういちど');
 return a
}
function afterDraw(){
 const t=q,look=document.querySelector('.estLook:not([data-seen])');
 if(look){
  look.dataset.seen=1;
  setTimeout(()=>{
   if(q!==t||page!=='play'||locked||!look.isConnected||t.phase!=='look')return;
   if(document.hidden){delete look.dataset.seen;return}
   t.phase='ask';drawPuzzle()
  },duration)
 }
 for(const el of document.querySelectorAll('.estSpread:not([data-seen]),.estMove:not([data-seen]),.estHide:not([data-seen])')){
  el.dataset.seen=1;
  const hide=el.classList.contains('estHide'),move=el.classList.contains('estMove');
  el.animate(hide?[{opacity:0},{opacity:1}]:[{transform:'translate('+el.dataset.x+'px,'+el.dataset.y+'px)'},{transform:'none'}],
   {duration:hide?200:move?500:850,delay:move?0:hide?1300:720,fill:'both',easing:'ease-in-out'})
 }
}
function answer(k,i){
 if(locked||q.phase==='look')return;
 state.session.touched=true;q.hint=null;
 if(k==='again'){q.phase='look';return nextMove()}
 if(i===q.correct)return win();
 q.phase='review';wrong(i)
}
function preview(){
 return g(0,201,box(-171,-135,342,270,33,'white','#79bfaf',5)+
  [[-106,-68],[7,-81],[92,-32],[-38,-16],[-102,48],[14,77],[98,68]].map(([x,y])=>berry({x,y,r:29})).join(''))
}
function bridge(t){
 if(!Array.isArray(t?.groups)||!t.groups.length||!t.groups.every(a=>Array.isArray(a)&&a.length))return '';
 const {lv,frames,build,correct}=t;
 let points=t.spread||t.groups.flat();
 const valid=p=>p?.r>0&&Number.isFinite(p.x)&&Number.isFinite(p.y);
 if(!Array.isArray(points)||!points.length||!points.every(valid)||compare(lv)&&!t.groups[correct]||
  frames&&(!Array.isArray(frames)||!frames.every(f=>f?.d>0)))return '';
 if(build){
  if(!Array.isArray(build[correct])||build[correct].length!==points.length||!build[correct].every(valid))return '';
  const cx=590+(correct-(build.length-1)/2)*378;
  points=build[correct].map(p=>({...p,x:cx+p.x,y:707+p.y}))
 }
 let art=box(72,151,1036,451,39,'#ffffffee','#a3dace',4);
 if(frames){
  const trays=frames.map(({x,y,d})=>box(x-d*2.6,y-d*1.1,d*5.2,d*2.2,15,'#fff6d8',gold,3)+
   slots({x,y,d}).map(p=>dot(p.x,p.y,p.r,'#efdfbd')).join('')).join('');
  art+=group('bridgeLamp',trays,'style="--delay:.47s;animation-direction:reverse"')
 }
 // arranged の移動量を使い、出題時の半径から整列後の半径へ戻す。
 let i=0;
 const move=/<g class="estMove" data-x="([^"]+)" data-y="([^"]+)">(<g [^>]*>.*?<\/g>)<\/g>/g;
 art+=arranged(build?{...t,groups:[points]}:t).replace(/<text\b[^>]*>[^<]*<\/text>/g,'')
  .replace(/<rect [^>]*\/>/g,row=>group('bridgeLamp',row,'style="--delay:.65s"'))
  .replace(move,(_,dx,dy,fruit)=>{
   const delay=Math.round(420*i/Math.max(1,points.length-1)),scale=points[i++].r/20;
   const pop=group('bridgePop',fruit,`style="--delay:${delay}ms"`);
   return group('bridgeGather',pop,`style="--dx:${dx}px;--dy:${dy}px;--size:${scale};--delay:${385+delay/2}ms"`)
  });
 const x=compare(lv)?341+correct*498:590;
 const star=box(-37,-37,74,74,0,'#ed8627',null,0,'class="bridgeStar"')+
  box(-30,-30,60,60,0,'#ffdf38',null,0,'class="bridgeStar"')+dot(-6,-5,5,'white');
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+art+g(x,204,group('bridgeFlash',star,'style="--delay:.81s"')))
}
registerType('estimate',{
 title:'だいたい いくつ',name:'だいたいいくつ',field:'#dff6ef',bar:teal,preview,spec,generate,draw,bridge,afterDraw,answer,
 action:a=>{if(!a.startsWith('estimate-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,i)=>i,describe:t=>({part:'gem',number:t.groups.length,color:t.color})
});
