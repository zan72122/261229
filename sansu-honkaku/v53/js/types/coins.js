import {registerType,seq,many,pick,shuffle,range,q,locked,state,wrong,win,nextMove,action,
 g as at,rect,dot,oval,line,path,group,question,numeral,gridPoint,sum} from '../core.js';

// 種モックの絵を共通バー下の 1000×720 座標に置く。
const frame=art=>at(590,56,at(-500,0,art),764/720);
const use=(id,fill,stroke='none',sw=0)=>`<use href="#coins-${id}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const glint=(x,y,s=1,color='white')=>at(x,y,`<g class="pulse">${use('glint',color)}</g>`,s);
const star=(x,y,s=1)=>at(x,y,use('star','url(#coins-gold)','#dc8422',4)+path('M-13 -17L-5 -32','none','#fffbc2',6),s);
const grad=(id,...stops)=>`<linearGradient id="coins-${id}" x2="0" y2="1">${stops.map((c,i)=>`<stop offset="${i/(stops.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const metals={
  1:['#fafcff','#e4ecf2','#a7bac6','#71879a'],
  5:['#fff49e','#ecd05d','#c89b30','#966815'],
  10:['#ffc08a','#e89057','#c96a3a','#934527'],
  50:['#f6ffff','#c5d5dc','#94acba','#516778'],
  500:['#fffbce','#ffdb66','#c0973a','#816022'],
  100:['#faffff','#d9e6ee','#98afc6','#52687d']
};
const defs=`<defs>
<linearGradient id="coins-gold" x2="0" y2="1"><stop stop-color="#fff78c"/><stop offset=".47" stop-color="#ffdb3b"/><stop offset="1" stop-color="#ffad22"/></linearGradient>
<path id="coins-star" d="M-7 -42Q0 -56 8 -42L18 -22 40 -19Q56 -17 44 -4L28 11 32 34Q34 50 19 42L0 32 -20 42Q-35 50 -32 34L-28 11 -44 -4Q-56 -17 -40 -19L-18 -22Z"/>
<path id="coins-glint" d="M0 -21Q3 -3 17 0Q3 3 0 21Q-3 3 -17 0Q-3 -3 0 -21Z"/>
`+grad('sky','#a4e8f4','#e4fff1')+grad('machine','#7de7d9','#25b3a0')+
 grad('leather','#ffab78','#f57453')+grad('plate','#ffefae','#efb345')+
 Object.entries(metals).map(([v,colors])=>grad('coin'+v,...colors.slice(0,3))).join('');
function coin(v,ghost=false){
  const [light,,mid,dark]=metals[v],hole=v===5||v===50;
  const y=hole?45:20, size=v>=100?47:hole?38:v===1?74:62;
  const num=(fill,dy=0)=>`<text x="0" y="${y+dy}" text-anchor="middle" font-size="${size}" font-weight="900" font-family="Arial,sans-serif" letter-spacing="-2" fill="${fill}">${v}</text>`;
  if(ghost)return dot(0,0,63,'#ecdeb9','#b9a47d',3,'stroke-dasharray="7 7"')+dot(0,0,53,'none','#d2bd94',2)+
    (hole?dot(0,0,13,'#fff7db','#c1ac84',2):'')+num('#b6a079');
  const ring='M0 -63a63 63 0 1 0 0 126a63 63 0 1 0 0 -126Z'+(hole?'M0 -13a13 13 0 1 0 0 26a13 13 0 1 0 0 -26Z':'');
  return dot(0,0,64,'transparent')+at(0,4,path(ring,dark,dark,4,'fill-rule="evenodd"'))+
    path(ring,'url(#coins-coin'+v+')',dark,3.5,'fill-rule="evenodd"')+
    dot(0,0,57,'none',light,2.5)+dot(0,0,53,'none',dark,1.6,'opacity=".58"')+
    (hole?dot(0,1,14,'none',dark,3)+path('M-12 7Q0 23 12 7','none',light,2.6):'')+
    (v>=50?dot(0,0,60,'none',mid,2,'stroke-dasharray="1 5"'):'')+
    (v!==1?[-1,1].map(s=>`<g transform="scale(${s} 1)">${path(hole?'M19 -15Q32 -18 36 -35':'M0 44Q26 44 40 25','none',dark,2.3)}${
       many(hole?4:5,i=>`<g transform="rotate(${hole?i*12+7:i*11+2})">${oval(hole?-5:4,hole?-42:40,3.1,5.3,mid,dark,1.4)}</g>`)}</g>`).join(''):'')+
    num(light,2.5)+num(dark)+path('M-46 -36Q-34 -51 -17 -55M-8 -57L0 -58','none',light,4.5);
}
function market(){
  const cloud=(x,y,s)=>at(x,y,path('M-85 8Q-88 -20 -54 -21C-45 -78 26 -72 30 -29Q68 -40 73 -9Q105 -7 96 14Q91 24 69 24H-67Q-85 24 -85 8','white'),s);
  const awning=many(17,i=>at(-95+75*i,0,
    path('M0 -20H75V44Q74 79 37 79Q1 79 0 44Z','#94694522')+
    path('M0 -20H75V38Q74 72 37 72Q1 72 0 38Z',i%2?'#fff9df':'#fa796e',i%2?'#f4d6a0':'#d75d54',2)+
    path('M7 38Q9 62 33 63','none','#ffffff73',5)));
  const pouch=rect(26,201,278,404,57,'#c7523b')+rect(26,190,278,404,57,'url(#coins-leather)','#be543d',5)+
    rect(37,202,256,379,47,'none','#ffe7b1',3,'stroke-dasharray="7 9"')+
    rect(49,220,232,346,38,'#cf5d3b')+rect(49,226,232,340,38,'#ffe1b6','#ba5236',4)+
    path('M41 230Q46 182 98 182H232Q281 182 290 230','none','#b55133',20)+
    path('M41 227Q46 179 98 179H232Q281 179 290 227','none','url(#coins-gold)',12)+
    dot(150,169,15,'url(#coins-gold)','#bb6b24',4)+dot(181,169,15,'url(#coins-gold)','#bb6b24',4)+dot(146,164,5,'#fffbd2')+dot(177,164,5,'#fffbd2');
  const tray=rect(695,193,278,414,41,'#c18a45')+rect(695,182,278,414,41,'url(#coins-plate)','#b97b34',5)+
    rect(710,201,248,378,28,'#fff8de','#db9d4b',4)+rect(718,210,232,359,22,'none','#ebcd93',2.5,'stroke-dasharray="5 8"')+
    rect(788,156,92,48,22,'url(#coins-gold)','#bc7932',4)+star(834,177,.4);
  const machine=rect(340,266,320,350,40,'#116e68')+rect(340,253,320,350,36,'url(#coins-machine)','#136b67',6)+
    rect(352,265,296,315,29,'none','#a3f7dc',4)+
    rect(365,196,270,216,20,'#eafff1','#157d77',6)+rect(377,218,246,177,14,'#c6f8e5')+
    path('M390 338L477 230H508L421 338ZM433 338L520 230H536L449 338Z','#ffffff80')+
    path('M340 192L481 111Q500 100 519 111L660 192Q672 203 661 219H339Q328 203 340 192Z','url(#coins-machine)','#136b67',6)+
    path('M355 194L489 119Q500 113 511 119L645 194','none','#b6fff1',5)+
    dot(500,171,40,'#158579','#83ebd2',4)+star(500,170,.65)+
    rect(331,206,338,29,13,'url(#coins-plate)','#b47632',4)+
    rect(330,362,340,41,16,'url(#coins-plate)','#a5652e',5)+rect(343,368,314,7,3,'#fff8c9')+
    oval(500,364,116,9,'#875333')+
    rect(371,446,258,125,24,'#14786e','#96f4d7',4)+rect(381,456,238,104,17,'#115d59')+
    rect(378,539,244,22,11,'#62d4ba','#0e7469',3)+
    many(3,i=>dot(469+i*31,425,7,'#ffeb72','#13786d',2));
  return rect(-900,-100,2800,630,0,'url(#coins-sky)')+cloud(18,151,.93)+cloud(974,120,1.07)+cloud(687,97,.47)+
    rect(-900,420,2800,600,0,'#ffdb97')+rect(-900,420,2800,10,0,'#fff1be')+
    many(4,i=>path('M-900 '+(479+i*83)+'h2800','none','#efb66d',3))+
    many(3,i=>oval(165+335*i,606,159,23,'#b1753830'))+awning+pouch+tray+machine+
    glint(314,133,.75)+glint(716,137,1.12)+glint(76,650,.76,'#fff7cc')+glint(909,642,1.1,'#fff7cc');
}
const background=()=>frame(defs+'</defs>'+market());
function tap(t,id,art,label){
 return action('coins-'+id,group(t.hint===id?'zuRetry':'',art),label)
}
function handle(act){
 if(!act.startsWith('coins-'))return false;
 answer(act.slice(6));return true
}

const modes=['ten','five','fifty','bundle','mix','pay','hundred','restricted','count','fiveHundred',
 'shortfall','stock','fork','twoWays','large','conserve','before','cases','match','limit'];
function spec(lv,st){
 return {lv,st,mode:modes[lv-1],guide:5-st}
}
const copies=(v,n)=>Array(n).fill(v);
const key=a=>a.slice().sort((x,y)=>y-x).join();
const split=(v,w)=>({from:[v],to:copies(w,v/w)});
const reverse=({from,to})=>({from:to,to:from});
function exchange(t,hand,r){
 const a=hand.slice();
 for(const v of r.from){
  const i=a.indexOf(v);
  if(i<0)return null;
  a.splice(i,1)
 }
 a.push(...r.to);
 if(a.length>12||a.includes(t.banned)||t.stock&&a.filter(v=>v===50).length>t.stock)return null;
 return a
}
// 金種の重複度を状態にし、手持ち全体の一致まで交換を幅優先でたどる。
function route(t,start,target){
 if(sum(start)!==sum(target))return null;
 const seen=new Set([key(start)]),queue=[{hand:start,path:[]}],goal=key(target);
 for(const cur of queue){
  if(key(cur.hand)===goal)return cur.path;
  for(const r of t.rules){
   const hand=exchange(t,cur.hand,r);
   if(!hand||seen.has(key(hand)))continue;
   seen.add(key(hand));queue.push({hand,path:cur.path.concat(r)})
  }
 }
 return null
}
export function solve(t){
 const first=route(t,t.start,t.via||t.target);
 if(!t.via)return first;
 const last=route(t,t.via,t.target);
 return first?.length&&last?.length?first.concat(last):null
}
function prices(coins){
 const totals=new Set([0]);
 for(const v of coins)for(const a of [...totals])totals.add(a+v);
 return [...totals].filter(Boolean)
}
function puzzle(cfg){
 const {lv,st}=cfg,d=st-1;
 const one=split(5,1),ten=split(10,5),fifty=split(50,10),hundred=split(100,50),big=split(500,100);
 let start,target,rules,extra=copies(10,d);
 const t={...cfg,color:pick(range(0,5)),table:[],quizzes:[]};
 if(lv<=4){
  const r=[ten,one,fifty,reverse(ten)][lv-1];
  const n=lv===1||lv===4?st:1+Math.floor(d/3),keep=lv===2||lv===3?copies(r.to[0],d%3):[];
  start=[...copies(r.from[0],n*r.from.length),...keep];
  target=[...copies(r.to[0],n*r.to.length),...keep];rules=[r]
 }else if(lv===5||lv===6){
  start=[50,...extra];target=[...copies(10,4+d),5,5];rules=[fifty,ten];
  if(lv===6)t.price=5+10*pick(range(1,3+d))
 }else if(lv===7||lv===8){
  start=[100,...extra];target=[50,...copies(10,5+d)];rules=[hundred,fifty];
  if(lv===8){t.banned=5;rules.push(ten,reverse(fifty),reverse(hundred))}
 }else if(lv===9){
  start=copies(10,2+d);target=[...copies(10,1+d),5,5];rules=[ten,reverse(ten)]
 }else if(lv===10){
  start=[500,...extra];target=[...copies(100,5),...extra];rules=[big]
 }else if(lv===11){
  start=[100,...extra];target=[50,...copies(10,4+d),5,5];rules=[hundred,fifty,ten];
  t.paid=[pick([5,10,50])];t.price=sum(t.paid)+5+10*pick(range(2,4+d))
 }else if(lv===12){
  start=[100,100,...extra];target=[100,50,...copies(10,5+d)];rules=[hundred,reverse(hundred),fifty,reverse(fifty)];
  t.stock=2
 }else if(lv===13){
  const other={from:[100],to:[50,...copies(10,5)]};
  start=[100,...extra];target=[...pick([other,hundred]).to,...extra];rules=[hundred,other]
 }else if(lv===14||lv===15){
  start=[500,...extra];rules=[big,hundred,reverse(hundred),reverse(big)];
  const k=lv===14?2:3;
  target=[...copies(100,5-k),...copies(50,2*k),...extra];
  if(lv===14)t.via=[...copies(100,4),50,50,...extra]
 }else{
  extra=seq(d+1,()=>pick([5,10,50,100]));
  start=[100,...extra];target=[50,50,...extra];rules=[hundred];
  const total=sum(start),gap=[50,20,10,5,1][d];
  if(lv===16)t.quizzes.push({show:start,choices:shuffle([total-gap,total,total+gap]),correct:total});
  if(lv===17){
   const trap=[50,...extra,10,10,10,10,10];
   t.quizzes.push({show:target,before:true,choices:shuffle([start,trap]),correct:start})
  }
  if(lv===18){
   const other={from:[100],to:[50,...copies(10,5)]};
   rules.push(other);
   const ways=rules.map(r=>[...r.to,...extra]);
   target=pick(ways);t.quizzes.push({show:start,count:target.length,choices:shuffle(ways),correct:target})
  }
  if(lv===19){
   const sets=shuffle([start,[50,...extra],[100,10,...extra]]),amounts=shuffle(sets.map(sum));
   t.matched=[];
   for(const show of sets)t.quizzes.push({show,choices:amounts,correct:sum(show)})
  }
  if(lv===20){
   const can=prices(start),unit=start.includes(5)?5:10;
   const gaps=range(1,total/unit).map(i=>i*unit).filter(v=>!can.includes(v));
   const correct=pick(gaps)??total-5;
   const near=shuffle(can).sort((a,b)=>Math.abs(correct-a)-Math.abs(correct-b)).slice(0,2);
   t.quizzes.push({show:start,limit:true,choices:shuffle([correct,...near]),correct})
  }
 }
 return {...t,start:shuffle(start),target,rules}
}
function generate(cfg){
 for(let i=0;i<12;i++){
  const t=puzzle(cfg),moves=solve(t);
  if(!moves?.length||t.rules.some(r=>sum(r.from)!==sum(r.to)))continue;
  if(t.price&&!prices(t.target).includes(t.price-sum(t.paid||[])))continue;
  if(t.quizzes.some(a=>a.choices.filter(v=>String(v)===String(a.correct)).length!==1||
   a.limit&&a.choices.some(v=>prices(a.show).includes(v)===(v===a.correct))))continue;
  t.hand=t.start.slice();t.moves=0;t.distance=moves.length;
  return t
 }
 throw Error('両替の経路を確認してください')
}
function available(t,table){
 return t.rules.filter(r=>table.length<=r.from.length&&table.every(v=>v===r.from[0])&&
  exchange(t,t.hand.concat(t.table),r))
}
function issue(r){
 if(!r||key(r.from)!==key(q.table))return wrong('return');
 q.table=[];q.hand.push(...r.to);q.arrived=r.to.length;q.moves++;
 if(q.via&&key(q.hand)===key(q.via))delete q.via;
 if(!q.via&&key(q.hand)===key(q.target)){
  if(!q.price)return win();
  q.paying=true;q.paid??=[];q.deposit=q.paid.length
 }
 nextMove()
}
function answer(id){
 if(locked)return;
 state.session.touched=true;q.hint=null;q.arrived=0;
 const i=+id.slice(1),quiz=q.quizzes[0];
 if(quiz){
  if(String(quiz.choices[i])!==String(quiz.correct))return wrong(id);
  q.matched?.push(quiz.correct);
  q.quizzes.shift();return nextMove()
 }
 if(id==='reset'){
  if(q.paying){q.hand=q.target.slice();q.paid.length=q.deposit}
  else{q.hand=q.start.slice();q.table=[];q.moves=0}
  return nextMove()
 }
 if(id==='return'){q.hand.push(...q.table);q.table=[];return nextMove()}
 if(q.paying){
  const value=q.hand[i],total=sum(q.paid)+value;
  if(total>q.price)return wrong(id);
  q.paid.push(...q.hand.splice(i,1));
  return total===q.price?win():nextMove()
 }
 if(id[0]==='r')return issue(available(q,q.table).filter(r=>r.from.length===q.table.length)[i]);
 const opts=available(q,q.table.concat(q.hand[i]));
 if(!opts.length)return wrong(id);
 q.table.push(...q.hand.splice(i,1));
 if(opts.length===1&&q.table.length===opts[0].from.length)return issue(opts[0]);
 nextMove()
}
function row(coins,x,y,width,size=65,ghost=false){
 const d=Math.min(size,width/coins.length);
 return coins.map((v,i)=>at(x+(i-(coins.length-1)/2)*d,y,coin(v,ghost),d/141)).join('')
}
function quizArt(t,a){
 const sign=a.limit?dot(0,0,41,'#fff','#e65466',10)+line('M-28 28L28 -28','#e65466',9):question(0,0,1.1,'#b96e2c');
 let art=rect(37,113,926,510,45,'#fff7d9','#de9340',6)+row(a.show,500,235,815,125)+at(500,360,sign);
 if(a.before)art+=line('M409 397V327m-17 18l17 -18 17 18','#159a91',10)+
  row([100],617,356,68)+line('M660 356H713m-12 -12l12 12 -12 12','#159a91',7)+row([50,50],805,356,139);
 if(a.count)art+=dot(646,357,31,'#ebd09c','#ae8450',4)+line('M699 345l22 24m0 -24l-22 24','#9c5c23',6)+numeral(a.count,769,357,1.3,'#9c5c23');
 if(a.limit)art+=question(405,360,.88,'#b96e2c');
 const w=880/a.choices.length;
 return art+a.choices.map((v,i)=>{
  const done=t.matched?.includes(v);
  let card=rect(10-w/2,-70,w-20,140,22,done?'#cbf8df':'#fff','#1da493',5);
  if(!Array.isArray(v))card+=numeral(v,0,0,1.9,'#8e4b2c');
  else if(v.length<=6)card+=row(v,0,0,w-35,74);
  else{
   const half=Math.ceil(v.length/2);
   card+=row(v.slice(0,half),0,-33,w-35,64)+row(v.slice(half),0,33,w-35,64)
  }
  return at(500+w*(i-(a.choices.length-1)/2),504,done?card+at(w/2-37,-47,star(0,0,.48)):
   tap(t,'a'+i,card,'こたえ '+(i+1)))
 }).join('')
}
function draw(t){
 if(t.quizzes.length)return frame(quizArt(t,t.quizzes[0]));
 const target=t.via||t.target,goal=t.paying?t.paid:target;
 const opts=available(t,t.table),ready=opts.filter(r=>r.from.length===t.table.length);
 const r=opts[0]||t.rules[0],help=t.moves<t.guide&&!t.paying&&route(t,t.hand.concat(t.table),target)?.[0];
 function tray(coins,x,hand){
  const n=coins.length,cols=n<=2?1:n<=6?2:3,d=Math.min(226/cols,327/Math.ceil(n/cols),170);
  return coins.map((v,i)=>{
   const [cx,cy]=gridPoint(i,n,cols,x,393,d,d),light=hand&&help&&v===help.from[0];
   const ghost=!hand&&!locked&&!t.paying;
   let art=ghost&&t.lv===9?dot(0,0,62,'#f4e9c6','#c7a985',4,'stroke-dasharray="8 6"'):coin(v,ghost);
   if(light)art=group('pulse',dot(0,0,69,'#ffff83','#ffba19',6),`opacity="${.3+.17*t.guide}"`)+art;
   if(hand&&t.arrived&&i>=n-t.arrived){
    const k=138/d;
    art=group('',`<animateTransform attributeName="transform" type="translate" values="${(500-cx)*k} ${(505-cy)*k};${(337-cx)*k} ${(370-cy)*k};0 0" dur=".52s"/>`+art)
   }
   return at(cx,cy,hand?tap(t,'h'+i,dot(0,0,68,'transparent')+group('',art,'pointer-events="none"'),v+'えん'):group(locked?'mark':'',art),d/138)
  }).join('')
 }
 let art=tray(t.hand,165,true)+tray(goal,834,false);
 if(t.paying){
  art+=numeral(t.price,500,298,1.6,'#a45124')+numeral(sum(t.paid),500,505,1.5,'#fff')+
   line('M309 157H380m-17 -18l17 18 -17 18M620 157H688m-17 -18l17 18 -17 18','#d76b43',9)
 }else{
  const input=t.table.length?opts.at(-1).from:r.from;
  const pitch=Math.min(99,235/input.length);
  art+=tap(t,'return',input.map((v,i)=>at(500+pitch*(i-(input.length-1)/2),303,
   coin(v,i>=t.table.length),pitch/141)).join('')+rect(380,241,240,113,14,'transparent'),'もどす');
  if(ready.length){
   art+=ready.map((o,i)=>at(500,ready.length>1?450+i*103:502,tap(t,'r'+i,
    rect(-148,-45,296,90,18,'#edfff6','#196b68',4)+row(o.to,0,0,275,75),'こうかん '+(i+1)))).join('')
  }else{
   const out=t.arrived?t.hand.slice(-t.arrived):r.to;
   art+=group(t.arrived?'beat':'',row(out,500,504,220,74));
   if(!t.arrived&&opts.length>1)art+=question(630,505,.69,'#fffcab')
   if(t.lv===1&&t.arrived)art+=group('',`<animateTransform attributeName="transform" type="translate" values="-335 85;0 0;0 69" dur=".45s"/><animate attributeName="opacity" values="1;1;0" dur=".45s" fill="freeze"/>`+at(500,303,coin(10),.65),'pointer-events="none"')
  }
  if(t.price)art+=numeral(t.price,833,651,1.3,'#9a4e23');
  if(t.banned)art+=at(501,665,coin(t.banned)+line('M-53 52L53 -52','#ed3857',14),.61);
  if(t.stock)art+=row(copies(50,t.stock-t.hand.concat(t.table).filter(v=>v===50).length),500,664,210);
  if(t.lv===14)art+=many(2,i=>dot(472+56*i,662,20,i===0&&!t.via||locked?'#17baa0':'#fff','#c48235',4))
 }
 if(t.lv>=5)art+=at(936,657,tap(t,'reset',dot(0,0,41,'#f3784e','white',4)+
  line('M-17 -11A20 20 0 1 1 -17 10','white',7)+path('M-26 -3L-26 -25L-4 -8Z','white'),'はじめから'));
 return frame(art)
}
function preview(){
 return at(0,210,[-1,1].map((s,i)=>at(s*78,i*82-39,dot(0,7,81,'#9a5529')+
  dot(0,0,81,i?'#ffe16b':'#ffac70','#9a5529',6)+dot(0,0,71,'none','#fff2bb',5)+
  numeral(i?5:10,0,0,2,'#954d25'))).join(''))
}
function bridge(t){
 if(!Array.isArray(t?.hand))return '';
 // 支払いまで進んだときは、手元と支払い皿の硬貨をそれぞれの順で並べる。
 const rows=(t.paying?[t.hand,t.paid]:[t.hand]).filter(a=>Array.isArray(a)&&a.length);
 const coins=rows.flat(),n=coins.length;
 if(!n||!coins.every(v=>metals[v]))return '';
 const gap=Math.min(165,810/Math.max(1,n-1));
 let index=0;
 const art=rows.map((row,j)=>{
  const d=Math.min(125,815/row.length),y=365+(j-(rows.length-1)/2)*207;
  return row.map((v,i)=>{
   const x=500+(i-(row.length-1)/2)*d;
   const face=coin(v).replace(/<text\b[^>]*>[^<]*<\/text>/g,'');
   const hop=group('bridgeHop',face,`style="--delay:${Math.round(index++*gap)}ms;--hop:-20px"`);
   const light=index===n?at(0,-119,group('bridgeFlash',star(0,0,.8)+use('glint','white'))):'';
   return at(x,y,hop+light,d/141)
  }).join('')
 }).join('');
 return group('bridgeTrack',rect(0,0,1180,820,0,'#ffefacc4')+defs+'</defs>'+frame(art))
}
registerType('coins',{
 title:'りょうがえやさん',name:'両替屋さん',field:'#bdeff2',bar:'#16a993',background,spec,generate,preview,draw,bridge,answer,
 action:handle,hint:(t,id)=>id,describe:t=>({part:'gem',number:t.target.length,color:t.color})
});

