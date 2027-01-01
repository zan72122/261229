import {registerType,seq,repeat,pick,shuffle,range,sum,q,locked,state,wrong,win,nextMove,action,
 g,box,dot,oval,line,path,group,starShape,spark,question,keyCap} from '../core.js';

function spec(lv,st){
 const n=lv===1?[2,2,3,4,5][st-1]:lv<4||lv===4&&st<=2?2:lv<9?3:lv<12?4:lv===12?3:lv<15?4:5;
 return {lv,st,n,two:lv>=12}
}
const orders=new Map();
function permutations(n){
 if(!orders.has(n)){
  const list=[];
  function walk(a){
   if(a.length===n){list.push(a);return}
   for(let i=0;i<n;i++)if(!a.includes(i))walk([...a,i])
  }
  walk([]);orders.set(n,list)
 }
 return orders.get(n)
}
// a は動物（pair だけは食べ物）、f は右の品物。帽子の位置も動物順に持つ。
function agrees({kind,a,f,ok},foods,hats){
 if(kind==='pair')return (hats[foods.indexOf(a)]===f)===ok;
 if(kind==='next')return Math.abs(foods.indexOf(f)-a)===1;
 if(kind==='edge')return foods[0]===f||foods.at(-1)===f;
 return ((kind==='hat'?hats:foods)[a]===f)===ok
}
export function solve({n,two,fixed,clues}){
 const all=permutations(n),out=[];
 const food=clues.filter(c=>!['hat','pair'].includes(c.kind));
 const other=clues.filter(c=>c.kind==='hat'||c.kind==='pair');
 for(const a of all){
  if(!fixed.every((v,i)=>v<0||a[i]===v)||!food.every(c=>agrees(c,a)))continue;
  for(const b of two?all:[[]]){
   if(other.every(c=>agrees(c,a,b)))out.push([a,b]);
   if(out.length===2)return out
  }
 }
 return out
}
function build(cfg,safe){
 const {n,lv,st,two}=cfg,ids=range(0,n-1);
 // 上限到達時は、対応・消去順・隣の向きを固定した構成に戻す。
 const orderOf=safe?values=>values.slice():shuffle;
 const solution=orderOf(ids),hats=two?orderOf(ids):[],fixed=ids.map(()=>-1),clues=[];
 const add=(kind,a,f,ok)=>clues.push({kind,a,f,ok});
 const order=orderOf(ids),[first,second]=order;
 if(lv===1)for(const i of order.slice(1))fixed[i]=solution[i];
 else if(lv<=3)add('food',first,solution[lv===2?first:second],lv===2);
 else if(lv===4&&n===2){
  add('food',first,solution[second],false);
  add('food',second,solution[first],false)
 }else if(lv===8){
  // 中央の皿が端の動物の隣。端の食べ物をどちらに置くかは×で決まる。
  const end=safe?0:pick([0,2]);
  add('next',end,solution[1],true);
  add('food',end,solution[2-end],false);
  if(st<3)add('edge',0,solution[end],true)
 }else{
  // 確定順に三角形を作る。行からの消去と、食べ物側からの消去を反転できる。
  function chain(kind,values,order,positive,byColumn=false){
   order.slice(0,-1).forEach((i,k)=>{
    const left=j=>kind==='pair'?solution[j]:j;
    if(k<positive){add(kind,left(i),values[i],true);return}
    for(const j of order.slice(k+1))
     add(kind,left(byColumn?j:i),values[byColumn?i:j],false)
   })
  }
  const positives=lv<=6||lv===11?0:lv===7?1:lv===9?+(st<4):lv===10?1:
   lv===12?1:lv===16?0:lv===20?2:st<3?2:1;
  chain('food',solution,order,positives,lv===5||!safe&&lv>8&&pick([true,false]));
  if(lv===6){
   // 最後の一枚だけ食べ物側の否定に変え、確定後に次の動物へ読み替える。
   clues[2]={kind:'food',a:order[2],f:solution[order[1]],ok:false}
  }
  if(two){
   const other=orderOf(ids);
   if(lv===12)chain('hat',hats,other,st<3?2:1);
   else{
    const count=lv===13?n-1:lv===16?3:lv===20?1:st<=2?2:1;
    chain('pair',hats,other,count,lv===14||lv===19);
    // 後半の否定は動物と帽子のカードに分散し、両方の表を突き合わせる。
    if(lv>=14)for(const c of clues.filter(c=>c.kind==='pair'&&!c.ok).filter((_,i)=>i%2===0)){
     c.kind='hat';c.a=solution.indexOf(c.a)
    }
   }
  }
 }
 const t={...cfg,solution,hats,fixed,clues};
 const answers=solve(t);
 if(answers.length!==1||answers[0][0].join()!==solution.join()||answers[0][1].join()!==hats.join())return null;
 // 最小条件は各カードを一枚ずつ抜いて確認。逆向きでは余分なカードと必須カードを一枚ずつ選ぶ。
 if([10,17,18,20].includes(lv)){
  for(let i=clues.length-1;i>=0;i--)if(solve({...t,clues:clues.filter((_,j)=>j!==i)}).length===1)clues.splice(i,1)
 }
 if(lv===17){
  const extra={kind:'food',a:first,f:solution[first],ok:true};
  if(clues.some(c=>c.kind==='food'&&c.a===first&&c.ok))extra.a=order.at(-1);
  extra.f=solution[extra.a];
  clues.push(extra);
  const key=clues.find((c,i)=>c.kind!=='food'&&solve({...t,clues:clues.filter((_,j)=>j!==i)}).length>1);
  if(!key)return null;
  t.quiz=shuffle([key,extra]);t.key=t.quiz.indexOf(key)
 }
 if(lv===18){
  const j=order.at(-1),k=order.at(-2);
  t.branch={target:j,options:shuffle([solution[j],solution[k]])}
 }
 // 正答以外の配置が残らないことを、最終的に表示するカード集合で再確認。
 // 導入は同じ絵のカードを寄せ、後半は自分で探す。
 t.clues=safe||st<=2?clues:shuffle(clues);
 t.guide=st===5?0:5-st;
 if(solve(t).length!==1)return null;
 return t
}
function generate(cfg){
 for(let attempt=0;attempt<=6;attempt++){
  const t=build(cfg,attempt===6);
  if(!t)continue;
  const animals=shuffle(['bunny','cat','bear','panda','pup']).slice(0,t.n);
  const foods=shuffle(['carrot','fish','apple','berry','banana']).slice(0,t.n);
  return {...t,animals,foods,plates:t.fixed.slice(),caps:t.hats.map(()=>-1),chosen:-1,color:pick(range(0,5))}
 }
 throw Error('対応の組み合わせを確認してください')
}
// モックの1000×720座標を共通ヘッダー下に収める。部屋のプレビューでも塗りのIDを区別する。
const at=g,rot=(a,art)=>g(0,0,art,1,a),glint=spark;
const star=(x,y,r,c='#ffdf43',s='#efa52c',t=3)=>g(x,y,path(starShape(r),c,s,t));
const frame=art=>g(60,56,art,1.06);
const button=(a,i,label,art)=>action('elim-'+a+'-'+i,art,label);
const hit=(w,h=w)=>box(-w/2,-h/2,w,h,0,'transparent');
const grad = (id,top,bottom) => `<linearGradient id="elim-${id}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;
const defs=()=>`<defs>${paints}</defs>`;
const background=()=>defs()+frame(meadow());

const names={panda:'ぱんだ',pup:'いぬ',banana:'ばなな',bunny:'うさぎ',cat:'ねこ',bear:'くま',berry:'いちご',apple:'りんご',fish:'さかな',carrot:'にんじん'};
const foodPaints=grad('apple','#ff7262','#ec384b')+grad('berry','#ff8382','#f3325e')+
  grad('fish','#8cdfff','#3a9edf')+grad('carrot','#ffc049','#ff7927');
const paints=grad('panda','#fff','#ede9ee')+grad('pup','#f5eece','#efc689')+grad('sky','#a8e9ff','#fffce2')+grad('grass','#bfec79','#76cf76')+
  grad('bear','#ffce89','#efa951')+grad('cat','#ffc779','#ffa358')+grad('bunny','#ffffff','#fff2e6')+
  grad('tray','#fff6bf','#ffdf92')+grad('china','#d9f0f8','#fffefa')+foodPaints+
  `<pattern id="elim-checks" width="64" height="64" patternUnits="userSpaceOnUse">
     <rect width="64" height="64" fill="#fff6e6"/>
     <path d="M0 16H64M16 0V64" stroke="#ff7772" stroke-opacity=".24" stroke-width="32"/>
   </pattern>`;

function meadow(){
  const cloud=path('M-89 0C-109 -19 -91 -52 -60 -46C-52 -105 38 -107 42 -49C95 -62 108 -1 74 1Z','white');
  const flower=repeat(5,i=>rot(i*72,oval(0,-10,6.3,10,'#fffef5')))+dot(0,0,6.5,'#ffbf30');
  return box(-1000,-600,3000,940,0,'url(#elim-sky)')+at(76,123,cloud,1.08)+at(560,92,cloud,.52)+at(943,155,cloud,1.4)+
    path('M-1000 224 Q-250 75 205 214T742 210T2000 205V370H-1000Z','#8cdaa3')+
    path('M-1000 280 Q-200 108 260 247 Q415 170 642 235 Q856 172 1100 239L2000 152V360H-1000Z','url(#elim-grass)')+
    repeat(35,i=>at(i*45-270,278+(i%3)*5,oval(0,0,32,26+i%4*8,i%2?'#8bd363':'#a3dc69')))+
    repeat(15,i=>at(8+i*76,235+i*23%52,flower,.58+(i%3)*.22))+
    box(-1000,312,3000,1100,0,'url(#elim-checks)')+path('M-1000 312 H2000','none','#e28468',6)+path('M-1000 318 H2000','none','#fff9e9',6);
}
function animal(kind,small=false) {
  const bunny=kind==='bunny', bear=kind==='bear'||kind==='panda';
  const edge=bunny?'#c18a78':bear?'#995525':'#ae5c33',fur=`url(#elim-${kind})`;
  const both=fn=>[-1,1].map(fn).join('');
  let ears=both(s=>bunny?
    at(s*38,-76,rot(13*s,oval(0,0,24,72,fur,edge,5)+oval(0,0,12,57,'#ffadc3'))):
    bear?at(s*66,-56,dot(0,0,33,fur,edge,5)+dot(0,0,19,'#e38550')):
    `<g transform="scale(${s} 1)">${path('M24 -53 Q58 -90 75 -89 Q86 -84 80 -19Z','#ffb465',edge,5)+path('M43 -50 Q61 -72 68 -73 L70 -32Z','#ff8d86')}</g>`);
  if(kind==='panda')ears=both(s=>dot(s*64,-54,34,'#42404d'));
  if(kind==='pup')ears=both(s=>at(s*80,3,rot(-19*s,oval(0,0,30,68,'#a46944','#7f4426',5))));
  let head=path('M-90 7 C-90 -40 -58 -68 0 -68 S90 -40 90 7 Q93 67 0 68 Q-93 67 -90 7Z',fur,edge,5);
  if(kind==='cat') head+=path('M-85 24Q-43 18 -21 -9 Q0 -37 21 -9 Q42 18 85 24 Q73 65 0 65 Q-72 65 -85 24','#fffaed')+
    path('M-21 -59l5 17M0 -62v25M21 -59l-5 17','none','#da743a',8)+
    both(s=>`<g transform="scale(${s} 1)">${path('M72 12l26 -7M72 24l25 6','none',edge,4)}</g>`);
  if(kind==='panda')head+=both(s=>at(s*39,0,rot(-28*s,oval(0,0,23,28,'#494355')+oval(0,0,12,15,'#fffdf2'))));
  if(kind==='pup')head+=oval(-40,-9,28,37,'#b57143')+oval(0,23,35,28,'white');
  if(bear) head+=oval(0,23,34,26,'#ffeace');
  const eyes=both(s=>at(s*39,1,oval(0,0,8,12,'#372636')+dot(-2,-4,3.2,'white')+oval(s*20,21,14,8,'#ff92a2')));
  const muzzle=path('M0 20 V24 M-15 26 Q-11 38 0 26 Q11 38 15 26','none','#613935',3.8)+
    oval(0,16,bear?9:6.5,bear?6:4.8,bunny?'#ea8090':'#5d3831');
  const gleam=path('M-64 -32 Q-54 -45 -38 -49','none','#ffffffab',6);
  if(small) return ears+head+gleam+eyes+muzzle;
  const bow=bunny?'#ef6386':bear?'#1eb8a5':'#588de7';
  return oval(0,91,65,43,fur,edge,5)+
    group('head',ears+head+gleam+eyes+muzzle)+
    path('M0 74 Q-37 45 -31 82 T0 83 Q37 110 31 74 T0 74',bow,'#985659',2.5)+dot(0,78,10,bow,'#fff9e3',2.5)+
    both(s=>at(s*68,96,oval(0,0,22,17,fur,edge,4)+path('M-7 8V14 M4 9V15','none',edge,2.5)));
}
function food(kind){
  if(kind==='banana')return rot(-23,path('M-61 -22Q-2 39 47 -39L50 -62L65 -58Q75 54 -11 55Q-59 52 -69 -13Z','#ffde43','#bf812c',5)+line('M-44 3Q5 46 50 -13','#fff6a4',8)+line('M52 -58L62 -56','#744630',9));
  if(kind==='carrot') return rot(39,
    path('M-9 -24Q-53 -59 -33 -62Q-24 -65 -12 -51 Q-17 -87 0 -86 Q16 -86 12 -51 Q27 -69 37 -59 Q48 -48 10 -24Z','#60c441','#368f3a',5)+
    path('M0 -31 V-65 M-6 -31L-28 -52 M6 -31L28 -51','none','#95e35a',4)+
    path('M-36 -4 Q-39 -38 0 -38 T36 -4 Q29 36 9 77 Q0 90 -10 77 Q-30 38 -36 -4Z','url(#elim-carrot)','#d75b1e',5)+
    path('M-32 -4H-13 M32 8H18 M-23 27H-6 M15 49H5','none','#df681e',4.5)+
    path('M-22 -17 Q-18 -26 -7 -26','none','#fff1a8',7));
  if(kind==='fish')return rot(-11,
    path('M32 0Q79 -54 75 -25 L68 1 Q92 68 32 14Z M-30 -22Q-8 -72 23 -26 M-21 23Q0 68 25 20','#4ebfee','#276fb1',5)+
    path('M-75 0 Q-34 -66 44 -13 Q61 0 44 13 Q-31 65 -75 0Z','url(#elim-fish)','#276fb1',5)+
    path('M-62 5 Q-31 38 42 10 Q-9 46 -45 22Z','#bff5ff')+path('M-27 -26Q-13 0 -27 26 M-1 -15q14 7 0 14 M17 -4q14 7 0 14 M-1 4q14 7 0 14','none','#277dbf',4)+
    dot(-45,-4,9,'#2c4170','white',4)+dot(-48,-6,2.8,'white')+path('M-16 -23L3 -20','none','#c8faff',6));
  if(kind==='apple')return path('M0 -20Q-6 -59 9 -69','none','#874328',9)+
    path('M3 -45 Q15 -79 52 -63 Q37 -30 3 -45','#8ed949','#489635',4.5)+
    path('M0 -29C-73 -66 -69 30 -37 55Q-19 67 0 57 Q20 67 38 53C71 15 67 -65 0 -29Z','url(#elim-apple)','#ca3040',5)+
    path('M-16 -24Q-3 -18 12 -24','none','#c03239',4)+path('M-39 3Q-38 -14 -24 -16','none','#ffcbc1',9)+dot(-36,18,4,'#ffbeb5');
  return path('M0 -39C-81 -62 -61 26 -12 62 Q0 71 12 62 C61 26 81 -62 0 -39Z','url(#elim-berry)','#cc2d52',5)+
    path('M0 -26Q-13 -10 -31 -12L-20 -32 -56 -36Q-45 -55 -15 -52L-20 -69 1 -53 16 -71 17 -53 Q43 -55 51 -39 L23 -35 31 -16 Q18 -16 0 -26Z','#82d752','#489737',4.5)+
    [[-33,2],[-10,-4],[15,-4],[36,1],[-19,22],[6,19],[23,22],[0,42]].map(([x,y])=>oval(x,y,3.7,6,'#ffe793')).join('');
}

const hatNames=['ぼうし','おうかん','にっとぼう','さんかくぼう','むぎわらぼう'];
function hat(i){
 const trim='#614571';
 return [
  box(-46,-59,92,91,12,'#966adb',trim,5)+box(-46,0,92,24,4,'#f59cda')+box(-71,21,142,23,11,'#966adb',trim,5),
  path('M-55 42L-71 -38L-29 -6L0 -58L29 -6L71 -38L55 42Z','#ffda43','#d7872f',6)+dot(0,9,14,'#f9656d')+line('M-48 25H48','#fff3a2',6),
  path('M-53 18Q-56 -49 0 -49T53 18Z','#4fafe8','#337ac4',5)+dot(0,-52,16,'white','#337ac4',4)+box(-62,9,124,36,14,'#77cfff','#337ac4',5),
  path('M-61 47L0 -65L61 47Z','#ef6a77','#ae4459',5)+dot(0,-58,12,'#ffdf65')+star(0,14,24),
  oval(0,24,79,26,'#ffdc8a','#b67337',5)+path('M-48 15L-37 -36Q0 -60 37 -36L48 15Z','#ffe8a8','#b67337',5)+box(-46,-4,92,23,6,'#32b988')
 ][i]
}
function card(t,c){
 const {kind,a,f,ok}=c;
 const sign=ok?dot(0,0,19,'none','#10b38a',10):line('M-16 -16L16 16M-16 16L16 -16','#ed4d58',10);
 let left=kind==='pair'?at(-73,0,food(t.foods[a]),.62):
  at(-72,t.animals[a]==='bunny'?15:4,animal(t.animals[a],true),.46);
 let link=sign;
 if(kind==='next')link=line('M-22 0H22M-9 -13L-22 0L-9 13 M9 -13L22 0L9 13','#1a98c0',7);
 if(kind==='edge'){
  left=repeat(3,j=>dot(-97+j*28,0,11,j===1?'#ddd':'#ff9c16','#b67a44',2))
 }
 const item=['hat','pair'].includes(kind)?hat(f):food(t.foods[f]);
 return box(-127,-64,254,140,24,'#d79264','#b57049',4)+box(-127,-71,254,139,24,'#fffdf1','#c87943',4)+
  box(-119,-63,238,123,17,'none','#ffe2a5',3)+left+link+at(70,1,item,.59)
}
function draw(t){
 const {n,two,chosen,clues,plates,caps,animals,foods}=t;
 const columns=clues.length>6?2:clues.length?1:0,rows=Math.ceil(clues.length/(columns||1));
 const width=[994,742,606][columns],mid=width/2-17,gap=Math.min(393,width/n);
 const pos=i=>mid+(i-(n-1)/2)*gap,scale=Math.min(1.16,gap/218),size=Math.min(1.14,gap/240);
 const bad=t.hint?.bad||[],show=t.ask;
 let diners='',bank='';
 for(let i=0;i<n;i++){
  const x=pos(i),f=plates[i],cap=caps[i],fixed=t.fixed[i]>=0;
  const ready=chosen>=0&&chosen<n&&f<0;
  const helped=chosen>=0&&t.guide>0&&clues.slice(0,t.guide).some(c=>
   (c.kind==='food'&&c.f===chosen||c.kind==='hat'&&c.f+n===chosen)&&c.a===i);
  const focus=helped?oval(0,241,gap*.47,118,'#fffcbb80','#ffe773',6):'';
  const plate=at(0,two?370:395,oval(0,15,113,52,'#b8554133')+oval(0,8,112,56,'#acd7ed','#659ab8',4)+
   oval(0,0,113,56,'#fffefd',ready?'#ffa41d':'#77b8d8',ready?8:4)+oval(0,1,93,40,'url(#elim-china)','#a4d9e9',3)+
   (f<0?'':at(0,-14,food(foods[f]),.89)),size);
  const headY=310-96*scale;
  const body=at(0,headY,animal(animals[i]).replace('class="head"',bad.includes(i)?'class="head zuRetry"':'class="head"'),scale);
  const top=two?at(0,headY-(animals[i]==='bunny'?112:82)*scale,
   cap>=0?hat(cap):oval(0,0,59,39,'#ffffffc9',chosen>=n?'#ffa41d':'#67aace',6,'stroke-dasharray="10 9"'),scale*.93):'';
  const branches=t.branch&&i===t.branch.target?question(0,370,.6,'#dc9212'):'';
  const art=focus+body+plate+top+branches;
  diners+=at(x,0,show||fixed?art:button('plate',i,names[animals[i]],at(0,235,hit(gap-2,433))+art));
  for(let k=0;k<(two?2:1);k++){
   const j=i+k*n,used=(k?caps:plates).includes(i),active=chosen===j;
   if(used||t.branch&&!t.branch.options.includes(j))continue;
   const icon=k?hat(i):food(foods[i]),s=Math.min(two?.75:1.06,gap/178);
   const key=oval(0,5,79,62,active?'#fffbd4':'#ffedbb',active?'#ff971f':'#edb658',active?8:3)+
    at(0,active?-15:-5,icon,.88);
   bank+=at(x,two?506+131*k:589,button('item',j,k?hatNames[i]:names[foods[i]],hit(gap-3,two?128:180)+at(0,0,key,s)))
  }
 }
 const tray=at(mid,two?568:587,box(5-width/2,two?-132:-94,width-10,two?278:193,54,'url(#elim-tray)','#c47b42',5));
 const step=Math.min(179,678/rows),k=Math.min(step/161,columns===2?.767:1.03);
 const cards=clues.map((c,i)=>{
  const match=chosen>=0&&(c.kind==='pair'?c.a===chosen||c.f+n===chosen:c.f+(c.kind==='hat'?n:0)===chosen);
  const glow=match&&i<t.guide?box(-132,-77,264,156,26,'none','#ffef57',12):'';
  return at(columns===2?696+213*(i%2):868,356+(Math.floor(i/columns)-(rows-1)/2)*step,glow+card(t,c),k)
 }).join('');
 const quiz=show?t.quiz.map((c,i)=>at(mid+(i-.5)*289,578,button('pick',i,'ひつような てがかり',
  group(t.hint===i?'zuRetry':'',card(t,c))))).join('')+question(mid,461,.63,'#b56d36'):'';
 return frame(diners+tray+(show?quiz:bank)+cards)
}
function answer(a,i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(a==='pick')return i===q.key?win():wrong(i);
 if(a==='item')q.chosen=q.chosen===i?-1:i;
 else{
  if(q.fixed[i]>=0||q.branch&&q.branch.target!==i)return;
  const j=q.chosen,n=q.n;
  const slots=(j>=n||j<0&&q.caps[i]>=0)?q.caps:q.plates;
  slots[i]=j<0?-1:j%n;q.chosen=-1;
  if(j>=0)delete q.branch;
  if(!q.plates.includes(-1)&&!q.caps.includes(-1)){
   const bad=q.plates.flatMap((v,k)=>v!==q.solution[k]||q.caps[k]!==q.hats[k]?[k]:[]);
   if(bad.length)return wrong({bad});
   if(!q.quiz)return win();
   q.ask=true
  }
 }
 nextMove()
}
function preview(){
 return defs()+at(0,185,at(-65,0,animal('bunny'),.93)+at(83,2,food('carrot'),.94)+
  at(0,143,card({animals:['cat'],foods:['apple']},{kind:'food',a:0,f:0,ok:false}),.96))
}
function bridge(t){
 if(!t?.n||!Array.isArray(t.plates)||t.plates.length!==t.n||!Array.isArray(t.clues)||
  !t.plates.every((f,i)=>t.animals?.[i]&&t.foods?.[f]&&(!t.two||hatNames[t.caps?.[i]])))return '';
 const {n,clues,plates,caps,animals,foods,two}=t;
 const width=clues.length>6?606:clues.length?742:994,mid=width/2-17,gap=Math.min(393,width/n);
 const scale=Math.min(1.16,gap/218),size=Math.min(1.14,gap/240),headY=310-96*scale;
 const diners=plates.map((f,i)=>{
  const x=mid+(i-(n-1)/2)*gap;
  const body=at(0,headY,animal(animals[i]),scale);
  const top=two?at(0,headY-(animals[i]==='bunny'?112:82)*scale,hat(caps[i]),scale*.93):'';
  const plate=at(0,two?370:395,oval(0,15,113,52,'#b8554133')+oval(0,8,112,56,'#acd7ed','#659ab8',4)+
   oval(0,0,113,56,'#fffefd','#77b8d8',4)+oval(0,1,93,40,'url(#elim-china)','#a4d9e9',3)+
   at(0,-14,food(foods[f]),.89),size);
  const hop=group('bridgeHop',body+plate+top,`style="--hop:-18px;--delay:${i*170}ms"`);
  const light=at(81*scale,headY-98*scale,group('bridgeFlash',star(0,0,32)+glint(-6,-8,8)),scale);
  return at(x,0,hop+light)
 }).join('');
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+defs()+frame(diners))
}
registerType('elim',{
 title:'だれの たべもの？',name:'誰の食べ物？',field:'#ffe4c8',bar:'#d77750',background,preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('elim-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,i)=>i,describe:t=>({part:'gem',number:t.n*(t.two?2:1),color:t.color})
});
