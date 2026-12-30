import {registerType,legacyLevel,seq,range,sum,g,group,dot,oval,box,path,line,spark,starShape,question,
 action,keyCap,gridPoint,icons,q,locked,state,nextMove,touchSave,wrong,win} from '../core.js';
import {pick,shuffle} from './frac.js';

const modes=['heavy','light','four','five','six','thirds','nine','unknown','planOnce','twelve',
 'continue','repair','both','many','design','partition','restore','branches','patterns','classic'];
function spec(lv,st){
 const n=[3,3,4,5,6,7+(st>=3),9,3,3,12,9,9,4+Math.floor(st/2),13+Math.floor(st/2),
  7+(st>=3)+(st===5),9,5+st-1,9,5+st-1,12][lv-1];
 return {lv,st,n,mode:modes[lv-1],legacy:legacyLevel(lv),limit:n===3&&lv!==8?1:n<=9&&lv!==13?2:3,
  unknown:[8,13,20].includes(lv),design:[9,12,15,16,18].includes(lv),guide:5-st}
}
// 列は1個の玉の計量履歴（左=1、右=-1、外=0）。行和は0、符号を反転しても列は重ならない。
const twelve=[[0,0,1],[0,1,-1],[0,1,0],[0,1,1],[1,-1,0],[-1,1,-1],[1,0,-1],[1,0,0],
 [1,0,1],[-1,-1,1],[-1,-1,0],[-1,-1,-1]];
function columns({unknown,n,limit}){
 if(unknown){
  if(n===3)return [[1,1],[-1,0],[0,-1]];
  if(n===12)return twelve;
  return ({4:[1,2,4,9],5:[3,4,5,6,9],6:[0,2,4,5,6,9]})[n].map(i=>twelve[i])
 }
 if(limit===1)return [[1],[-1],[0]];
 if(limit===2){
  const k=n===4?1:n===5?2:3;
  const group=(j,m)=>seq(m,i=>[j,m===1||i===2?0:i===0?1:-1]);
  return [...group(1,k),...group(-1,k),...group(0,n-2*k)]
 }
 // 正負を対にして、どの計量も左右を同数にする。
 const cols=shuffle(twelve).slice(0,n>>1).flatMap(v=>[v,v.map(a=>-a)]);
 if(n%2)cols.push([0,0,0]);
 return cols
}
export const result=(sides,i,weight)=>Math.sign(3*sum(sides)+sides[i]*weight);
export function candidates(t,records=t.records){
 return range(0,t.n-1).flatMap(i=>(t.unknown?[1,-1]:[t.weight]).flatMap(w=>
  records.every(r=>result(r.sides,i,w)===r.tilt)?[[i,w]]:[]))
}
const record=(t,sides)=>({sides:sides.slice(),tilt:result(sides,t.fake,t.weight)});
const empty=n=>seq(n,()=>0);
function generate(cfg){
 const {n,lv,limit,unknown}=cfg;
 const cols=shuffle(columns(cfg)),plan=seq(limit,k=>cols.map(v=>v[k]));
 const t={...cfg,plan,weight:unknown?pick([1,-1]):lv===2?-1:1,
  fake:pick(range(0,n-1)),color:pick(range(0,5)),preset:[],sides:empty(n),answerMode:false};
 // L8 の最初の記録では天秤を傾け、軽い側の玉と重い側の玉の両方を候補に残す。
 if(lv===8)t.fake=pick(range(0,n-1).filter(i=>plan[0][i]));
 const full=plan.map(s=>record(t,s));
 if(lv===8||lv===11)t.preset=full.slice(0,1);
 if(lv===17||lv===19)t.preset=full;
 if(lv===12)t.bad=shuffle([1,-1,...empty(n-2)]);
 if(lv===17){
  // 正体が分かった後の記録。候補3組ではその玉を左右・外に1回ずつ置く。
  const sides=plan[0];
  t.options=shuffle([-1,0,1].map(side=>{
   const a=sides.slice(),j=a.indexOf(side);
   [a[j],a[t.fake]]=[a[t.fake],a[j]];return a
  }))
 }
 t.records=t.preset.slice();t.answerMode=lv===19;
 if(t.preset.length&&lv!==17){t.sides=t.preset.at(-1).sides.slice();t.measured=true}
 return t
}
const navy='#324970',left='#268bd0',right='#ed6956',gold='#e49a30',green='#208362';
const sideColor=v=>v>0?left:v<0?right:'#bfcae0';
function ball(){
 return dot(0,0,35,'#8050ce','#573492',3)+dot(-3,-4,30,'#ae84ff')+oval(-11,-14,12,8,'#e9dcff')+
  dot(6,-18,4,'white')+line('M7 23Q21 20 23 8','#975fe2',5)
}
function star(){return path(starShape(32),'#ffdb48','#be741e',4)+spark(-5,-7,10)}
function arrow(v){
 return g(0,0,path('M-5 -14H5V1H12L0 15L-12 1H-5Z','white'),1,v===1?90:v===-1?-90:0)
}
function beam(v){
 return g(0,0,line('M0 0V23M-18 24H18',navy,7)+line('M-37 0H37',navy,7,'transform="rotate('+(-v*19)+')"')+
  dot(-35,v*12,11,left)+dot(35,-v*12,11,right)+dot(0,0,7,'#ffdb55',navy,2))
}
function scale(sides,v,animate=false,fall=false){
 const beamAngle=-v*10,drop=v*37;
 const anim=(from,to,body)=>animate?group('',body,'style="--ns-from:'+from+';--ns-to:'+to+
  ';animation:nsTilt .42s cubic-bezier(.2,1.4,.6,1) '+(fall ? .43 : 0)+'s both"'):body;
 const pan=side=>{
  const count=sides.filter(s=>s===side).length;
  const size=Math.min(54,194/Math.min(Math.max(count,1),5),114/Math.ceil(count/5)||54),cols=Math.min(count,5);
  const balls=seq(count,i=>{
   const n=Math.min(cols,count-Math.floor(i/5)*5);
   const a=g((i%5-(n-1)/2)*size,150-(Math.floor(i/5)+.5)*size,ball(),size/74);
   return fall===side?group('',a,'style="animation:nsDrop .47s ease-in both"'):a
  }).join('');
  const y=side*drop;
  return g(-side*211,y,anim('translateY('+(-y)+'px)','translateY(0px)',
   line('M-108 151L0 0L108 151','#945835',7)+dot(0,0,12,'#ffdb6e','#98531c',4)+balls+
   path('M-116 151H116Q111 198 47 198H-47Q-111 198 -116 151',sideColor(side),navy,4)+
   box(-120,143,240,14,7,'#fff7d2',navy,4)+g(0,177,arrow(side))+
   (fall===side?group('bridgeRay bridgeGlow',dot(0,121,39,'#fff977b5')+spark(30,91,25),'style="--delay:.77s"'):''))
  )
 };
 return '<style>@keyframes nsTilt{from{transform:var(--ns-from)}to{transform:var(--ns-to)}}'+
  '@keyframes nsDrop{from{transform:translateY(-260px)}to{transform:none}}</style>'+
  oval(0,227,120,15,'#2c4a7620')+path('M-15 0H15L32 202H-32Z','#ffcb69','#a96030',6)+
  box(-95,201,190,30,14,'#ffb647','#98512a',6)+
  g(0,0,anim('rotate('+(-beamAngle)+'deg)','rotate(0deg)',box(-225,-13,450,26,12,'#ffc05b','#9b5d26',5)),1,beamAngle)+
  pan(1)+pan(-1)+dot(0,0,31,'#ffdf6b','#a46525',5)+dot(0,0,13,'#fff5cd')
}
function strip(sides){
 const d=Math.min(34,268/sides.length);
 return sides.map((v,i)=>g((i-(sides.length-1)/2)*d,0,dot(0,0,15,sideColor(v))+ (v?arrow(v):dot(0,0,6,'white')),d/34)).join('')
}
function buckets(t,sides){
 const list=candidates(t);
 return [1,0,-1].map(v=>list.filter(([i,w])=>result(sides,i,w)===v))
}
function draw(t){
 const {lv,st,n,limit,records,sides,measured,answerMode}=t,back=lv===17,remain=limit-records.length;
 const tilt=measured?records.at(-1).tilt:0,correct=locked;
 let art=g(403,181,scale(sides,tilt,measured),.99);
 // 上向き=軽い、下向き=重い。両方を併記する問題では結果を見るまで正体を明かさない。
 const direction=w=>g(0,0,arrow(0),1.25,w<0?180:0);
 art+=g(111,122,box(-66,-36,132,72,21,navy)+g(-31,0,ball(),.61)+
  (t.unknown?g(10,0,direction(1))+g(41,0,direction(-1)):g(27,0,direction(t.weight))));
 art+=seq(limit,i=>dot(403+(i-(limit-1)/2)*49,107,15,i<remain?'#ffcc3f':'white',gold,4)).join('');
 let history=box(-190,-152,380,304,30,'#ffffffd9','#aac4e2',4);
 records.forEach((r,j)=>{
  history+=g(0,-93+92*j,g(-44,0,back&&!j?question(0,0,.73,navy):strip(r.sides))+g(136,0,beam(r.tilt)))
 });
 if(t.bad&&!records.length)history+=g(0,-90,strip(t.bad)+line('M-149 26L149 -26',right,7));
 if(!records.length&&!t.bad)history+=g(0,-88,strip(sides));
 if(t.design&&remain){
  const groups=buckets(t,sides);
  const slots=3**(remain-1);
  const split=groups.map((list,i)=>{
   const capacity=lv===18||t.hint?seq(slots,k=>dot((k-(slots-1)/2)*16,18,7,'white',green,2)).join(''):'';
   const dots=list.map((_,k)=>dot((k%5-(Math.min(5,Math.max(capacity?slots:0,list.length))-1)/2)*16,
    18+Math.floor(k/5)*16,6,k>=slots?right:'#8455bd')).join('');
   return g((i-1)*116,0,g(0,-20,beam(1-i),.76)+capacity+(st<5||lv===16||t.hint?dots:''))
  }).join('');
  history+=g(0,89,t.hint===-1?group('pulse',split):split)
 }
 art+=g(945,251,history);
 if(back){
  art+=t.options.map((a,i)=>action('nisemono-restore-'+i,keyCap(224+367*i,693,342,124,strip(a),
   (t.hint&&t.errors>=2||correct)&&result(a,t.fake,t.weight)===records[0].tilt),'最初の計量')).join('')
 }else{
  const enabled=remain&&sides.includes(1)&&sides.includes(-1)&&!answerMode&&!measured;
  const button=(k,x,w,s,on,label)=>action('nisemono-'+k+'-0',keyCap(x,708,w,101,s,false,on?'#fff7ba':'white',on?gold:navy),label);
  art+=button('reset',251,121,g(0,0,icons.rotate,1.23),false,'計量をやり直す')+
   group('',button('weigh',541,325,g(0,0,beam(0),1.37),enabled,'量る'),enabled?'':'opacity=".46"')+
   button('star',871,252,g(0,0,star(),1.07)+(answerMode?line('M53 1L63 11L80 -12',green,8):''),answerMode||!remain,'答えを選ぶ')
 }
 const possible=st<=2&&records.length?candidates(t).map(a=>a[0]):null;
 // 途中で別の作戦を選んだ場合は、見本の続きを表示しない。
 const follows=records.every((r,j)=>r.sides.every((v,i)=>v===t.plan[j][i]));
 const suggested=remain&&!answerMode&&!back&&!t.design&&follows&&records.length===t.preset.length?
  t.plan[records.length]:null;
 const cols=Math.min(n,lv===19||back?9:8),pitch=Math.min(154,1060/cols),r=n>8?37:n>6?43:53;
 for(let i=0;i<n;i++){
  const [x,y]=gridPoint(i,n,cols,590,lv===19?557:n>8?542:535,pitch,93);
  const v=sides[i],chosen=(correct||back||t.hint>0&&t.errors>=2)&&i===t.fake;
  const edge=chosen?'#f7b820':answerMode?'#efb241':v?sideColor(v):'#a3bddb';
  let face=dot(0,5,r,edge)+dot(0,0,r,chosen?'#fff295':'white',edge,5)+g(0,0,ball(),r/45);
  if(v&&!back)face+=g(r*.78,r*.57,dot(0,0,18,sideColor(v),'white',3)+arrow(v));
  if(suggested&&!v&&suggested[i]&&i<Math.ceil(n*t.guide/4)){
   const side=suggested[i];
   face+=g(-r*.7,-r*.58,dot(0,0,19,'white',sideColor(side),3,'stroke-dasharray="4 4"')+
    g(0,0,path('M-11 -4H1V-10L12 0L1 10V4H-11Z',sideColor(side)),1,side>0?180:0))
  }
  if(chosen)face+=g(-r*.69,-r*.72,star(),.67);
  else if(t.hint===i+1)face+=line('M-14 -14L14 14M14 -14L-14 14',right,7);
  if(lv===19)face+=g(0,-78,records.map((rec,j)=>g((j-.5)*51,0,beam(rec.sides[i]),.49)).join(''));
  const button=g(x,y,face,1,0,possible&&!possible.includes(i)&&!back&&lv!==19?'opacity=".55"':'');
  art+=back?button:action('nisemono-ball-'+i,button,'玉をえらぶ')
 }
 return art
}
function answer(k,i){
 if(locked)return;
 const t=q,{lv,records,sides,limit}=t;
 state.session.touched=true;t.hint=null;
 if(lv===17){
  if(k!=='restore')return;
  if(result(t.options[i],t.fake,t.weight)!==records[0].tilt)return wrong(i);
  t.sides=t.options[i];return win()
 }
 if(k==='reset'){
  t.records=t.preset.slice();t.sides=empty(t.n);t.measured=false;t.answerMode=lv===19
 }else if(k==='star'){
  if(t.design&&!t.answerMode&&candidates(t).length>1){
   t.hint=-1;return touchSave()
  }
  t.answerMode=!t.answerMode
 }
 else if(k==='ball'){
  if(t.answerMode)return i===t.fake?win():wrong(i);
  if(records.length>=limit)return;
  t.measured=false;
  sides[i]=sides[i]===0?1:sides[i]===1?-1:0
 }else if(k==='weigh'){
  if(t.answerMode||t.measured||records.length>=limit||!sides.includes(1)||!sides.includes(-1))return;
  // 作戦の問題では、どの結果でも残りで区別できる組数かを確認してから量る。
  if(t.design&&buckets(t,sides).some(a=>a.length>3**(limit-records.length-1)))return wrong(-1);
  records.push(record(t,sides));t.measured=true;
  return nextMove()
 }
 touchSave()
}
function preview(){return g(0,133,scale([1,-1,1,-1],1),.53)+g(0,331,ball(),1.33)+g(49,301,star(),.8)}
function bridge(t){
 if(!t?.n)return '';
 const side=t.sides[t.fake]||1;
 return group('bridgeTrack',box(0,0,1180,820,0,'#d3f1ffed')+g(590,288,scale([side,-side],side*t.weight,true,side),1.39))
}
registerType('nisemono',{
 title:'にせものを さがす',name:'にせものを探す',field:'#deefff',bar:navy,preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('nisemono-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,i)=>i+1||-1,describe:t=>({part:'gem',number:1,color:t.color})
});
