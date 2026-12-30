import {registerType,legacyLevel,seq,range,g,box,dot,oval as ellipse,line,path,group as layer,action,spark,starShape,
 keyCap,locked,q,state,nextMove,wrong,win} from '../core.js';
import {pick,shuffle} from './frac.js';
import {picture} from './tsukuru.js';

const modes=['straight','swap','trace','reverse','four','hidden','two','standard','add','choose',
 'restore','five','repair','order','limit','parity','inverse','branch','equivalent','minimum'];
function spec(lv,st){
 const n=lv<=4?3+(st>3):lv===9?3:lv<12?4:lv===20||lv>=15&&st>3?6:5;
 const count=[0,1,2+(st>2),2+st,2+st,3+st,3+st,5+Math.floor(st/2),1+st,2+st,3+st,5+st,
  2+Math.floor(st/2),2+Math.floor(st/2),2,1+Math.floor(st/3),4+st,3,3+st,0][lv-1];
 const need=[6,9,10,11].includes(lv)?1:lv===13?2:lv===20?3+Math.floor(st/2):
  [14,15,16,18].includes(lv)?2+Math.floor(st/2):0;
 const limit=need+(lv===16?1:0);
 return {lv,st,n,count,need,limit,mode:modes[lv-1],legacy:legacyLevel(lv)}
}
// 横棒に当たったら必ず隣の列へ。経路表示・一意性検査・採点は同じ置換を使う。
export function walk(start,rungs,reverse=false){
 const steps=[];
 let col=start;
 for(const [row,left] of rungs.slice().sort((a,b)=>reverse?b[0]-a[0]:a[0]-b[0])){
  if(col!==left&&col!==left+1)continue;
  const next=left+(col===left?1:0);
  steps.push([row,col,next]);col=next
 }
 return {col,steps}
}
const permutation=(n,rungs)=>seq(n,i=>walk(i,rungs).col);
function ladder(n,count){
 const rungs=[];
 for(let r=0;r<count;r++){
  const options=range(0,n-2).filter(k=>k!==rungs.at(-1)?.[1]);
  rungs.push([r,pick(options)])
 }
 return rungs
}
function inversions(perm){
 return perm.reduce((total,v,i)=>total+perm.slice(i+1).filter(w=>w<v).length,0)
}
// 置ける点線の全組合せを数える。制限より少ない本数で達成できる場合も別解。
function candidates(n,rungs,slots,limit,asks){
 const map=new Map();
 function check(start,ids){
  const dest=permutation(n,[...rungs,...ids.map(k=>slots[k])]),key=asks.map(i=>dest[i]).join();
  if(map.has(key))map.set(key,null);
  else map.set(key,{ids,dest});
  if(ids.length===limit)return;
  for(let k=start;k<slots.length;k++){
   const [r,c]=slots[k];
   if(!ids.some(i=>slots[i][0]===r&&Math.abs(slots[i][1]-c)<=1))check(k+1,[...ids,k])
  }
 }
 check(0,[]);return [...map.values()].filter(Boolean)
}
function repair(cfg,safe){
 const {n,lv,st,count,limit,need}=cfg,all=range(0,n-1);
 let slots=[],rungs=ladder(n,count);
 if(safe){
  // 最後の左端から右へ続く鎖。先頭の動物を一番遠い列へ運ぶには全て必要。
  slots=seq(n-1,k=>[count+k,k])
 }else if(need===1){
  const gap=pick(range(0,count));
  for(const bar of rungs)if(bar[0]>=gap)bar[0]++;
  for(let r=0;r<=count;r++)for(let c=0;c<n-1;c++)
   if(!rungs.some(([y,x])=>r===y&&Math.abs(x-c)<=1))slots.push([r,c])
 }else{
  const size=need+2+Math.floor(st/2);
  const rows=shuffle(range(0,count+size-1)).slice(0,size).sort((a,b)=>a-b);
  if(lv===18)rows[0]=0;
  const used=range(0,count+size-1).filter(r=>!rows.includes(r));
  slots=rows.map(r=>[r,pick(range(0,n-2))]);
  rungs=rungs.map(([,c],k)=>[used[k],c])
 }
 const before=permutation(n,rungs);
 const asks=safe?all.slice().sort((a,b)=>before[a]-before[b]):shuffle(all);
 if(lv===9||lv===10)asks.length=1;
 if(lv===13)asks.length=2;
 const possible=candidates(n,rungs,slots,limit,asks).filter(({ids,dest})=>
  ids.length===need&&(lv!==20||inversions(dest)===need)&&
  (asks.length>2||asks.every(i=>dest[i]!==before[i]))&&(!safe||dest[asks[0]]===need));
 if(!possible.length)return;
 const {ids:solution,dest}=pick(possible);
 return {rungs,slots,asks,dest,solution,added:[],rows:Math.max(...[...rungs,...slots].map(b=>b[0]))+1}
}
function equivalent(cfg){
 const {n,count}=cfg,rungs=ladder(n,count),dest=permutation(n,rungs);
 const extra=shuffle(range(0,n-2)),pos=pick(range(0,count));
 const choices=shuffle(extra.slice(0,3)).map(c=>{
  const bars=rungs.map(b=>b[1]);bars.splice(pos,0,extra[0],c);
  return bars.map((x,i)=>[i,x])
 });
 return {rungs,rows:count,dest,asks:range(0,n-1),choices,
  solution:choices.findIndex(b=>permutation(n,b).join()===dest.join())}
}
function generate(cfg){
 const {n,count,lv,st,need}=cfg;
 const tops=shuffle(range(0,Math.max(3,n-1))).slice(0,n),bottoms=shuffle(tops);
 const t={...cfg,tops,bottoms,color:pick(range(0,5)),selected:false,done:[],last:null};
 if(lv===19)return {...t,...equivalent(cfg)};
 if(need){
  let game;
  for(let i=0;i<12&&!game;i++)game=repair(cfg,false);
  game??=repair(cfg,true);
  game.dest.forEach((j,i)=>bottoms[j]=tops[i]);
  return {...t,...game}
 }
 const rungs=ladder(n,count),rows=count,dest=permutation(n,rungs),reverse=lv===4||lv===17;
 const num=lv===7?2:lv===17?n:lv===12?1+Math.floor(st/2):lv<=2&&st>3?2:1;
 const asks=shuffle(range(0,n-1)).sort((a,b)=>walk(b,rungs).steps.length-walk(a,rungs).steps.length).slice(0,num);
 return {...t,rungs,rows,reverse,asks,dest,solution:asks.map(i=>reverse?i:dest[i])}
}

// 公開モックの手描きの動物と食べ物。
const repeat=(n,fn)=>seq(n,fn).join('');
const group=(art,x=0,y=0,k=1,a=0)=>g(x,y,art,k,a);
const oval=(x,y,r,fill,h=r)=>ellipse(x,y,r,h,fill);
const stroke=line;
const ink='#673922', eye='#492a24', cream='#fffdf3';
const heart=path('M0 7C-22 -6 -5 -14 0 -6C6 -14 21 -5 0 7','#ff7375','#df5152',1.3);
const foods = {
 apple:g(50,50,picture(4),.94),grape:g(50,48,picture(3),.94),
 carrot:
  path('M54 37Q43 4 58 5Q66 5 65 24Q76 -3 85 8Q93 16 75 28Q99 20 95 34Q94 44 66 44','#76c63e','#48802b',4)+
  stroke('M68 32L78 17M81 34L87 32','#b6e656',4)+
  path('M9 86C13 60 26 35 39 29C55 20 86 43 71 61C59 75 31 90 16 93Q8 95 9 86Z','#ff8a22','#a34d20',4.2)+
  path('M13 89Q51 68 68 48Q75 61 47 75Q26 88 13 89','#f36a18')+
  stroke('M32 39L42 48M22 58L31 65M60 68L51 59M40 81L35 76','#cc531b',4)+
  stroke('M43 35Q50 31 57 37M25 49L27 46','#ffe482',5),
 fish:
  path('M26 35Q30 13 54 14Q62 15 56 32M35 68Q39 91 61 82L54 65M70 49C101 17 98 31 92 51C101 79 89 77 70 56','#4badda','#285580',4)+
  path('M5 51C9 24 42 13 75 46Q80 51 74 58C48 85 9 78 5 51Z','#62c9fa','#285580',4.4)+
  path('M9 55Q30 66 71 56C47 78 18 75 9 55Z','#cef5ff')+
  stroke('M38 32Q49 50 38 68M54 42Q63 47 55 52M62 49Q70 54 62 58','#3079a9',3.3)+
  stroke('M17 39Q22 34 28 33','#ccf7ff',5)+oval(25,49,5,'#20394d',5.9)+oval(23.8,47.2,1.7,'#fff')+
  stroke('M10 55Q13 58 17 55','#285580',3.2),
 honey:
  group(stroke('M0 0V41','#884719',8)+stroke('M0 0V41','#da8737',3.5)+
   repeat(4,i=>path(`M-9 ${i*5}H9`,'none','#8f481e',8)+stroke(`M-9 ${i*5}H9`,'#ffb645',4)),78,7,1,34)+
  path('M25 32H75Q97 59 77 85Q72 92 50 92T23 85Q3 59 25 32','#e9802c','#904420',4.5)+
  path('M21 39Q13 56 20 74Q35 89 76 78Q86 59 76 42','#ffab27')+
  path('M17 52Q48 61 83 52L82 72Q50 85 18 72Z','#fff0b8','#9b5226',2.8)+group(heart,50,68,1.05)+
  path('M20 28Q22 20 50 20Q80 20 80 29L78 38H23Z','#f9a921','#934320',4.4)+
  path('M23 26Q50 34 77 26Q85 29 81 40Q79 45 71 43Q66 41 65 49Q64 58 58 57Q51 57 51 45Q50 39 43 42Q35 53 29 43Q16 44 18 33Q18 29 23 26Z','#ffdc29','#a85419',3.5)+
  stroke('M27 33L40 35M58 40V45','#fff893',4),
 bamboo:
  path('M22 91L72 11L86 20L36 96Z','#9fcd38','#3a783d',4)+
  stroke('M30 77L45 85M51 44L64 52M66 19L78 27','#3a783d',4.2)+
  path('M48 61Q12 61 8 17Q44 21 48 61ZM51 68Q69 40 95 52Q84 89 51 68ZM52 45Q29 25 47 6Q66 19 52 45Z','#59bf5b','#287746',3.8)+
  stroke('M22 34L46 60M56 66L78 59M49 20L52 41','#aeed69',4)
};
function pet(id,happy=false){
 if(id==='frog')return g(50,51,picture(2),1.07);
 if(id==='koala')return repeat(2,i=>oval(16+i*68,46,15,'#94b8cf')+oval(16+i*68,46,10,'#f9d1c8'))+
  oval(50,63,39,'#7595b4',34)+oval(50,66,36,'#a0c6dc',29)+oval(50,78,20,cream,12)+
  oval(50,66,9,ink,12)+oval(29,60,4,ink)+oval(71,60,4,ink)+stroke('M44 81Q50 88 56 81',ink,3);
 const bunny=id==='rabbit', bear=id==='bear', cat=id==='cat', panda=id==='panda';
 const black='#39333b', fur=bear?'#ce8347':cat?'#ffae42':cream;
 const shadow=bear?'#b76938':cat?'#ee842f':'#f1dfcf', paw=panda?black:cat?cream:fur;
 const tip=bunny?'#ff969a':bear?'#ed995b':'#ff937c';
 let ears;
 if(bunny){
   ears=path('M32 51C21 31 20 5 33 5Q45 4 45 44H55Q55 4 67 5C80 5 79 31 68 51',fur,ink,2.9)+
     path('M33 42Q24 12 33 12Q39 12 39 42M61 42Q61 12 67 12Q76 12 67 42',tip);
 }else if(cat){
   ears=path('M11 63L13 30Q14 21 21 25L42 38H58L79 25Q86 21 87 30L89 63',fur,ink,2.9)+
     path('M18 47L19 32L32 39M82 47L81 32L68 39',tip,'#b96333',1.5);
 }else{
   ears=repeat(2,i=>group(oval(0,0,14.4,ink)+oval(0,0,11.9,panda?black:fur)+
     (panda?'':oval(0,1,7.2,'#945027')+oval(0,2,5.7,'#f8aa75')),22+56*i,40));
 }
 const head='M10 64C10 47 26 34 50 34S90 47 90 64C90 82 72 88 50 88S10 82 10 64Z';
 let markings='';
 if(bear) markings=oval(50,71,17.3,'#ffe3aa',12.5)+stroke('M25 51L29 48M33 46L34 45','#eaa05e',2.8);
 if(cat) markings=path('M13 66Q25 69 36 60C49 51 51 51 64 60Q75 69 87 66C84 82 66 86 50 86C34 86 16 82 13 66Z',cream)+
   path('M35 38Q40 55 43 36M46 36Q50 58 54 36M57 36Q60 55 65 38','#dd6e29')+
   stroke('M16 66L4 64M16 71L5 74M84 66L96 64M84 71L95 74',ink,2.1);
 const eyes=repeat(2,i=>{
   const sign=i?1:-1;
   const x=50+sign*(panda?18:16);
   return (panda?group(oval(0,0,9.3,black,11.6),x,61,1,sign*-33):'')+
    (happy?stroke(`M${x-5} 62q5 -9 10 0`,panda?'white':eye,2.8):
     oval(x,60,4,panda?'#171419':eye,5.1)+oval(x-1.25,58,1.48,'#fff'))+
    oval(50+sign*25,69,5.9,bear?'#fa9078':'#ffa59e',3.5);
 });
 const smile=oval(50,65,bear?5.2:3.5,bunny?'#e7837a':eye,bear?3.8:2.6)+
   (happy?path('M44 70Q50 73 56 70Q55 79 50 79T44 70','#ff9b92',eye,2):
   stroke('M50 67V69M43 70Q46 75 50 69Q54 75 57 70',eye,2.1));
 const chest=path('M20 93Q20 73 50 73T80 93',fur,ink,2.6)+
   path('M30 83L50 95 70 83',bunny?'#f98473':bear?'#56bf99':cat?'#60bbe2':'#f2b444',ink,2.2);
 const bar=path('M19 89H81Q86 89 86 94Q86 99 81 99H19Q14 99 14 94Q14 89 19 89','#e49c4b','#915424',2.3)+
   stroke('M19 92H80','#ffcf83',2.7);
 const paws=repeat(2,i=>group(path('M-9 0C-9 -11 9 -11 9 0Q9 7 0 7T-9 0',paw,ink,2.3)+
  stroke('M-2.5 6V3M3 6V3',panda?'#75626a':'#b7835b',1.2),28+44*i,90));
 return chest+ears+path(head,fur,ink,3)+path('M12 65Q20 83 50 83T88 65Q86 87 50 86Q14 87 12 65',shadow)+
   markings+eyes+smile+bar+paws;
}
function plate(food){
 return oval(50,53,48,'#b77632')+oval(50,51,47.5,'#f6c376')+oval(50,48,48,'#b97938')+
  oval(50,48,45.8,'#fffdf6')+oval(50,48,39,'#ffda96')+oval(50,49,37,'#fff3cf')+
  oval(50,50,35.5,'#fff7df')+oval(50,78,23,'#efb36b55',4)+group(foods[food],11.5,8.5,.77);
}
function bubble(food){
 return path('M18 71C-7 45 12 4 53 4C112 4 111 84 53 84L40 83Q27 93 11 93Q20 82 18 71','#fffefa','#986443',3.8)+
   group(foods[food],22,13,.62)+group(heart,15,21,1.28,-16);
}

const pets=['rabbit','cat','bear','panda','frog','koala'],food=['carrot','fish','honey','bamboo','apple','grape'];
const tint='#e8f8df',wood='#9a5d2c',teal='#078d79',gold='#f9aa18';
const button=(a,art,label)=>action('amida-'+a,art,label);
const beam=(d,on=false)=>line(d,on?'#086754':wood,18)+line(d,on?'#50d9bc':'#efac57',12)+
 line(d,on?'#a8ffe2':'#ffcf82',4);
function trail(t,rails,start,x,y,top,bottom,delay,finish){
 const {reverse}=t,{steps,col}=walk(start,rails,reverse);
 const d='M'+x(start)+' '+(reverse?bottom:top)+steps.map(([r,,j])=>'V'+y(r)+'H'+x(j)).join('')+
  'V'+(reverse?top:bottom);
 const attrs='class="bridgeStroke" pathLength="1" style="--delay:'+delay+'s;animation-duration:'+(finish?.78:.68)+'s;animation-timing-function:linear"';
 return layer('',line(d,'#ff8706',17,attrs)+line(d,'#fff374',10,attrs)+
  layer('bridgeFlash',spark(x(col),reverse?top:bottom,31,'white'),'style="--delay:'+(delay+.46)+'s"'),
  'pointer-events="none"')
}
function miniature(n,rungs,w,h){
 const dx=w/(n-1);
 return seq(n,i=>line('M'+i*dx+' 0v'+h,wood,8)+dot(i*dx,0,10,teal)+dot(i*dx,h,10,gold)).join('')+
  rungs.map(([r,c])=>line('M'+c*dx+' '+((r+1)*h/(rungs.length+1))+'h'+dx,wood,8)).join('')
}
function matching(t){
 let art=g(396,104,miniature(t.n,t.rungs,388,253));
 return art+t.choices.map((bars,i)=>button('m'+i,g(225+365*i,602,
  layer(t.hint===i?'zuRetry':'',box(-162,-175,324,350,26,'white',t.hint===i?'#e45452':teal,6)+
   g(-128,-142,miniature(t.n,bars,256,284)))),'おなじ あみだ')).join('')
}
function board(t,finish=false){
 if(t.choices&&!finish)return matching(t);
 const {n,rows,asks,done,reverse,dest,need,added=[],slots=[],rungs,tops,bottoms}=t;
 const extra=added.map(i=>slots[i]),rails=[...rungs,...extra];
 const add=!!need,top=207,bottom=658,dx=Math.min(260,(add&&!finish?780:929)/(n-1));
 const gap=(bottom-top)/(rows+1),x=i=>(add&&!finish?493:590)+dx*(i-(n-1)/2),y=r=>top+(r+1)*gap;
 const ask=asks[done.length],from=reverse?dest[ask]:ask;
 let art=seq(n,i=>beam('M'+x(i)+' '+top+'V'+bottom)).join('');
 rails.forEach(([r,c],k)=>{
  const left=x(c),cy=y(r),on=k>=rungs.length;
  art+=beam('M'+left+' '+cy+'h'+dx,on)+[left,left+dx].map(a=>dot(a,cy,5.3,'#fff2bd',on?teal:wood,3)).join('')
 });
 if(!finish&&add){
  slots.forEach(([r,c],k)=>{
   const on=added.includes(k),warn=t.hint?.includes(k),width=dx-26,h=Math.min(68,gap*.96);
   let tile=box(-width/2,-h/2,width,h,10,'transparent');
   if(!on)tile+=line('M'+(-width/2)+' 0h'+width,teal,5,'stroke-dasharray="9 10"')+
    g(0,0,dot(0,0,20,'white',teal,4)+line('M-10 0H10M0 -10V10',teal,5),Math.min(1,h/48));
   if(warn)tile+=box(-width/2,-h/2,width,h,10,'none','#e45452',5);
   art+=button('r'+k,g(x(c+.5),y(r),layer(warn?'zuRetry':'',tile)),on?'よこぼうを とる':'よこぼうを おく')
  });
  art+=g(1047,365,seq(t.limit,i=>g(0,(i-(t.limit-1)/2)*46,
   i<added.length?line('M-43 0H43','#96b6a7',10,'stroke-dasharray="6 12"'):beam('M-43 0H43',true))).join(''));
  art+=button('check',keyCap(1047,571,169,111,path(starShape(43),'#fff48e','white',5),false,teal,'#076454'),'できた')
 }
 if(finish){
  asks.forEach((i,k)=>{art+=trail(t,rails,reverse?dest[i]:i,x,y,top,bottom,k*.36/asks.length,true)})
 }else if(t.last!=null)art+=trail(t,rails,t.last,x,y,top,bottom,0,false);
 for(const down of [false,true]){
  for(let i=0;i<n;i++){
   const origin=down===!!reverse,focus=add?asks.some(a=>(down?dest[a]:a)===i):origin&&i===from;
   const marked=done.some(a=>(down?dest[a]:a)===i),guess=!origin&&!add&&t.hint===i;
   const cx=x(i),cy=down?720:144,selected=focus&&(t.selected||add),scale=n>=5?1.08:1.26;
   const id=down?bottoms[i]:tops[i];
   let face=down?g(-50,-50,plate(food[id])):g(-50,-50,pet(pets[id],finish||marked));
   if(!down&&(add||!reverse))face+=g(25,-62,bubble(food[id]),n>=5?.53:.64);
   if(finish)face=layer('bridgeHop',face,'style="--delay:.75s;--hop:-19px"');
   let frame=dot(0,0,54,'transparent');
   if(!finish&&(focus||guess||t.selected&&!origin)){
    frame+=layer(focus&&!selected?'pulse':'',dot(0,0,54,focus?'#fff5c4':'#ffffff55',guess?'#e45855':selected||!origin?teal:gold,6))
   }
   if(marked)frame+=dot(-39,30,16,teal)+line('M-47 30l6 6 11 -13','white',5);
   if(focus&&!add&&!finish)frame+=g(-50,-34,path('M-11 -16H11V0H22L0 24L-22 0H-11Z',gold,'white',3),1,reverse?145:-39);
   const cell=g(cx,cy,layer(guess?'zuRetry':'',frame+face),scale);
   art+=finish||add||origin&&!focus?cell:button((down?'d':'u')+i,cell,down?'たべもの':'どうぶつ')
  }
 }
 return art
}
function answer(k){
 if(locked)return;
 state.session.touched=true;q.hint=null;q.last=null;
 const i=Number(k.slice(1));
 if(q.choices){
  if(!q.choices[i])return;
  if(permutation(q.n,q.choices[i]).join()!==q.dest.join())return wrong(i);
  return win()
 }
 if(q.need){
  const {added,slots,limit}=q;
  if(k==='check'){
   const rails=[...q.rungs,...added.map(j=>slots[j])];
   const miss=q.asks.find(a=>q.bottoms[walk(a,rails).col]!==q.tops[a]);
   if(miss==null)return win();
   q.last=miss;return wrong(added.slice())
  }
  if(!slots[i])return;
  const [row,col]=slots[i],remove=added.includes(i);
  q.added=added.filter(j=>slots[j][0]!==row||Math.abs(slots[j][1]-col)>1);
  if(!remove){
   if(q.added.length>=limit)q.added.shift();
   q.added.push(i)
  }
  return nextMove()
 }
 const a=q.asks[q.done.length],start=q.reverse?q.dest[a]:a;
 if(k.startsWith(q.reverse?'d':'u')){
  if(i===start){q.selected=true;nextMove()}
  return
 }
 if(!q.selected)return;
 q.last=start;
 if(walk(start,q.rungs,q.reverse).col!==i)return wrong(i);
 q.done.push(a);q.selected=false;
 if(q.done.length===q.asks.length)return win();
 nextMove()
}
function preview(){
 return g(-125,112,miniature(3,[[0,0],[1,1],[2,0]],250,190)+
  [0,1,2].map(i=>g(125*i-48,-96,pet(pets[i]),.96)+g(125*i-46,194,plate(food[2-i]),.92)).join(''))
}
function bridge(t){
 if(!t?.rungs)return '';
 return layer('bridgeTrack',box(0,0,1180,820,0,tint)+board(t,true))
}
registerType('amida',{
 title:'あみだ',name:'あみだ',field:tint,bar:teal,preview,spec,generate,draw:t=>board(t),bridge,answer,
 action:a=>{if(!a.startsWith('amida-'))return false;answer(a.slice(6));return true},
 hint:(t,miss,stage)=>t.need&&stage>=2?t.solution.filter(i=>!t.added.includes(i)):miss,
 describe:t=>({part:'gem',number:t.asks.length,color:t.color})
});
