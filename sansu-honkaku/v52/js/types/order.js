import {
  seq, repeat, pick, shuffle, dist, g, path, oval, dot, box, group, line, sky, spark,
  starShape, registerType, nearestLevel, q, locked, timers, save, wrong, tone, guideLast, CX, HEADER,
  action, pad, drawPuzzle, belowBar, sessionParts, hintStage, range, words, logicTable, numeral,
  runIdle, win
} from '../core.js';

// ろんりのへや。ちゅうもんおぼえ（p01）
const menu={
  curry:'カレー', sandwich:'サンドイッチ', pudding:'プリン',
  ramen:'ラーメン', salad:'サラダ', pancakes:'パンケーキ'
};
const dishCream='#fff4cf';
function cherry(x,y,k=1) {
  return g(x,y,line('M0-3Q-2-24 16-30','#755131',3)+
    dot(0,0,13,'#df1d37','#ae2332',2)+dot(-2,-3,10,'#ff3a49')+oval(-5,-5,3,2.5,'#fff1e8'),k);
}
function leaf(x,y,a,k=1) {
  return g(x,y,path('M0 29Q-22 18-20-1Q-31-15-14-19Q-12-35 0-27Q17-34 17-17Q35-10 20 3Q21 20 0 29','#85cf3f','#499137',3)+
    line('M0 22V-15M0 8L-11-4M0 0L11-9','#d5f75b',3),k,a);
}
function dish(id) {
  if(!id)return '';
  switch (id) {
  case 'curry': {
    const rice=repeat(14,i=>dot(-21+35*Math.sin(i*.45),-6+51*Math.cos(i*.45),16,'#fffdf0'));
    return oval(0,0,80,73,'#dda965')+oval(-21,-6,41,54,'#fffdf0')+rice+
      line('M-47-32l4-3M-27-40l2 4M-16-17l4-5M-54 4l1 4M-33-12l4-1M-39 31l3-4M-23 48l5 2','#efdcba',4)+
      path('M6-69C-23-66 7-34-16-21C-41-6-8 14-19 31C-32 53-12 72 11 72C99 63 104-58 6-69Z','#ce6323','#b9571b',3)+
      path('M6-69C-23-66 7-34-16-21C-41-6-8 14-19 31C-24 51-10 62 9 62C97 56 98-57 6-69Z','#f59a1d')+
      [[21,-47,0],[47,3,1],[1,21,0],[31,43,2],[41,-28,2],[12,-7,1]].map(([x,y,c],i)=>
        g(x,y,box(-11,-10,22,22,5,['#f66625','#ffcc43','#ae4922'][c],'#cd6622',2)+
        line('M-6-3V-5H5',['#ff9f35','#ffed95','#da7831'][c],4),1,i*33-12)).join('')+
      [[-7,-15],[15,39],[32,-6],[57,19],[8,-28]].map(([x,y])=>dot(x,y,5.6,'#5b9e23')+dot(x-1,y-2,3,'#a7da32')).join('');
  }
  case 'sandwich': {
    function wedge(x,y) {
      return g(x,y,
        path('M-52 4L5 40L60-7V8L5 55L-52 20Z','#ffcd77','#b96e31',3)+
        path('M-53-5L3 30L61-14L60 0L4 47L-52 12Z','#fff2bf','#dc8d34',2)+
        path('M-55-16L3 20L60-23L57-10L5 39L-56 4Z','#fa6050','#c43130',2)+
        path('M-54-20L5 12L59-30L65-18Q69-7 55-6Q58 4 41 7Q44 16 28 17Q28 28 13 27Q5 39-8 27Q-22 28-26 17Q-40 19-43 7Q-63 6-56-3Z','#88cf31','#4d9f28',3)+
        path('M-54-31L59-37V-25L5 20L-54-16Z','#ffcf66','#cc7531',3)+
        path('M-55-30Q-57-35-50-36L54-40Q65-40 57-33L10 6Q5 11 0 7Z','#fff2c4','#f6ae4c',5)+
        line('M-35-29L28-32','#fffbe4',5),1,-16);
    }
    return wedge(-21,-18)+wedge(14,24);
  }
  case 'pudding':
    return oval(0,39,72,27,'#d6742a')+oval(0,35,70,24,'#f5a029')+
      path('M-46-27L-59 30C-66 68 65 68 59 30L46-27Z','#f6ac20','#be6521',3)+
      path('M-46-27L-55 26C-54 54 38 60 48 30L42-29Z','#ffda46')+
      line('M-33-3L-37 18','#fff3a1',9)+
      path('M-47-27C-50-51 48-53 47-26L48-11Q43-4 34-4Q26-5 26 5Q24 14 18 11Q13 10 13 0C-4-1-33 0-48-14Z','#ab451f','#a3441a',2)+
      oval(0,-27,46,16,'#dc6320')+oval(-19,-28,14,4,'#ffad44')+
      path('M-22-32Q-33-41-19-46Q-23-55-7-58Q14-64 9-71Q27-64 18-54Q33-49 23-41Q35-31 15-27Q-5-22-22-32',dishCream,'#e6bb7c',2)+
      line('M-16-43Q6-40 15-49','#fff',6)+cherry(17,-56,1.1);
  case 'ramen':
    return dot(0,2,78,'#be2930')+dot(0,-3,76,'#fffbef','#e94436',4)+
      repeat(22,i=>g(0,-3,line('M-4-69v3h7v-3','#df3c34',3),1,i*360/22))+
      dot(0,-3,62,'#cb6a23')+dot(0,-3,58,'#ee9d37')+
      repeat(8,i=>g(-39+11*i,0,line('M0-32C-15-16 17-9 2 9S11 29 3 37','#ffe58a',6),.95,15))+
      g(-26,-25,box(-16,-29,32,55,3,'#2b5141','#184436',2)+line('M-10-22L-10 15M4-15V12','#477058',3),1,-27)+
      dot(-24,14,23,'#ffbd82','#b3512f',3)+line('M-27 12q7-6 9 2q-2 12-14 6q-13-13 3-20q14-6 20 10','#db7946',5)+
      g(25,-17,oval(0,0,21,26,'#fffeec','#df913a',2)+dot(0,2,13,'#ff9416')+dot(-2,-1,9,'#ffbf1a'),1,32)+
      [[10,21],[22,30],[35,20],[13,41],[-5,37],[-4,-42],[8,-35]].map(([x,y])=>dot(x,y,5,'#bbf044','#42942f',3)).join('');
  case 'salad':
    return dot(0,3,75,'#3b9a3c')+
      repeat(11,i=>g(48*Math.sin(i*.57),48*Math.cos(i*.57),leaf(0,0,180-i*33,1.12)))+
      leaf(-11,-5,-54,1.3)+leaf(22,2,10,1.4)+
      [[-32,-38],[37,8],[-12,38]].map(([x,y])=>dot(x,y,18,'#ec2931','#bb2d21',2)+dot(x-3,y-3,14,'#ff4639')+oval(x-5,y-7,5,3,'#ffccc0')).join('')+
      [[10,-30],[-33,6],[24,43]].map(([x,y])=>g(x,y,oval(0,0,20,16,'#bded66','#269255',5)+repeat(5,i=>g(0,0,oval(0,-6,1.8,4,dishCream),1,72*i)),1,-40)).join('')+
      [[5,8],[-4,-8],[13,19],[46,-22],[-43,32],[-15,12]].map(([x,y],i)=>g(x,y,box(-6,-5,13,10,4,'#ffdd1e','#eaaa18'),1,i*41)).join('');
  case 'pancakes':
    return repeat(3,i=>g(0,24-i*22,oval(0,5,70,36,'#db7330','#b35c25',3)+
      oval(0,0,69,35,'#ffe494')+oval(0,-6,64,29,'#f9a53e')+
      line('M-49-11Q-39-23-22-24','#ffca62',5)))+
      path('M-40-13C-52-40 39-49 52-26Q59-14 48-10Q32-7 37 7C39 26 21 29 21 12Q21-1 10-1Q-36-1-40-13','#b8491b')+
      oval(5,-23,43,17,'#d9691c')+
      g(0,-26,box(-19,-12,38,27,4,'#ffd34d','#c87422')+box(-19,-17,38,25,4,'#fff19a'),1,-14)+
      cherry(-44,-36,.94)+cherry(47,43,.9);
  }
}
function plate(id,k=1) {
  return g(0,0,dot(0,7,103,'#e3ccba','#873a2a',4)+dot(0,0,103,'#fffef7','#f6ebe0',3)+
    dot(0,1,87,'#f1f0e6','#eadbcd',2)+dot(0,5,84,'#fffaf0')+dish(id),k);
}

function lamp(x) {
  return g(x,0,line('M0 0V32','#591f22',7)+
    box(-13,20,26,24,7,'#ae3030','#651d20',4)+
    oval(0,75,59,18,'#771920')+dot(0,80,24,'#ffb655')+dot(0,79,19,'#fff9b4')+
    path('M-55 74C-47 10 47 10 55 74Z','#ec4340','#751a22',5)+
    path('M-50 70Q-35 23 9 31Q-38 39-24 72','#fa5947')+
    line('M-29 48Q-24 42-16 40','#ff8b70',6)+
    box(-59,68,118,13,6,'#cd2e2e','#741d1f',4)+line('M-48 72H44','#ff5e48',3));
}
function guest() {
  const ink='#351b26', skin='#ffd69e';
  const face=oval(-55,-41,12,15,skin,ink,4)+oval(55,-41,12,15,skin,ink,4)+
    path('M-54-65Q-61-110 0-111Q60-110 54-65L52-43Q52-5 0-3Q-52-5-52-43Z',skin,ink,4)+
    path('M-53-51Q-61-65-58-83L-71-92Q-56-97-49-94Q-64-110-57-121Q-46-108-27-108Q-40-116-34-134Q-18-115-1-117Q14-119 25-136Q30-117 21-108Q42-109 56-125Q59-109 48-99L69-102Q65-89 56-85Q65-68 53-51L45-53L38-79Q11-73-10-84L-6-75Q-27-76-37-84L-45-52Z','#40212b','#291521',5)+
    path('M-48-98Q-25-103-26-114Q-13-100 3-103Q16-106 18-114Q15-100 11-99L35-103Q25-87-11-92Q-33-95-44-88','#66313b')+
    oval(-36,-32,10,5,'#ffa27d')+oval(36,-32,10,5,'#ffa27d')+
    group('open',group('blink',[-25,25].map(x=>oval(x,-48,6,9,ink)+dot(x+1,-51,2.4,'white')).join(''))+
      line('M-10-30Q0-19 10-30',ink,4))+
    group('happy',line('M-34-46Q-26-60-17-46M17-46Q26-60 34-46',ink,5)+
      path('M-14-31Q0-28 14-31Q11-13 0-14Q-11-14-14-31','#ed5553',ink,3));
  return g(CX,506,
    path('M-45 4Q-43-45 0-44Q43-45 45 4','#253243',ink,5)+
    path('M-24-30L0-3L24-30','white')+path('M-16-24L16-10V-25L-16-10Z','#ef5140',ink,2)+
    g(0,-28,group('sway',face))+
    [-43,43].map(x=>oval(x,-3,15,10,skin,ink,4)).join(''),.82);
}
const dishColors={curry:5,ramen:0,sandwich:0,salad:3,pudding:1,pancakes:5};
const orderKey=a=>a.slice().sort().join();
const dishPositions=t=>t.choices.flatMap((id,i)=>t.answer.includes(id)?[i]:[]).join();
const orderSpec=logicTable([
 ['two',    {n:2,size:[3,4,4,5,6],ms:[8500,8000,7500,7000,6500]}],
 ['three',  {n:3,size:[4,4,5,5,6],ms:[8000,7500,7000,6500,6000]}],
 ['memory', {n:3,size:[4,4,5,5,6],ms:[5100,4700,4300,3900,3500]}],
 ['four',   {n:4,size:[5,5,6,6,6],ms:[6200,5700,5200,4700,4200]}],
 ['ordered',{n:4,size:[5,5,6,6,6],ms:[7200,6700,6200,5700,5200],ordered:true}],
 ['garnish',{n:4,size:[5,6,6,6,7],ms:[7800,7200,6600,6000,5400],ordered:true,similar:true}],
 ['five',   {n:5,size:[6,6,6,7,7],ms:[9100,8500,7900,7300,6700],ordered:true,similar:true}],
 ['portion',{n:5,size:[5,5,6,6,7],ms:[9800,9200,8600,8000,7400],ordered:true,similar:true,quantity:true}],
 ['guests', {n:6,size:6,ms:[11400,10700,10000,9300,8600],ordered:true,guests:2}],
 ['feast',  {n:7,size:[6,6,7,7,7],ms:[13200,12400,11600,10800,10000],ordered:true,guests:2,similar:true,quantity:true}],
 ['banquet',{n:8,size:[7,7,7,8,8],ms:[13000,12200,11400,10600,9800],ordered:true,guests:2,quantity:true,similar:true}],
 ['fivePortions',{n:5,size:[6,6,7,7,7],ms:[7000,6400,5800,5200,4600],ordered:true,quantity:true,similar:true}],
 ['extra', {n:8,size:8,ms:[5900,5400,4900,4400,3900]}],
 ['change',{n:7,size:8,ms:[9900,9200,8500,7800,7100]}],
 ['trio',  {n:9,size:8,ms:[15900,14900,13900,12900,11900]}],
 ['check', {n:[5,6,7,8,9],size:8,ms:[9400,8900,8400,7900,7400]}],
 ['recipe',{n:[4,5,6,7,8],size:8,ms:[7000,6600,6200,5800,5400]}],
 ['spot',  {n:8,size:8,ms:[11200,10400,9600,8800,8000]}],
 ['totals',{n:[6,7,8,9,10],size:8,ms:[10000,9600,9200,8800,8400]}],
 ['chunks',{n:[8,8,10,10,10],size:8,ms:[13400,12400,11400,10400,9400]}]
]);
// 図鑑には追加分だけ仕掛けも保存する。旧データは従来の条件で照合する。
const extendedModes=new Set(range(11,20).map(l=>orderSpec(l,1).mode));
function orderLevel(lv,src){
 if(!src)return lv;
 const count=Math.max(2,src.number);
 return nearestLevel(lv,l=>{
  const a=orderSpec(l,1);
  return src.mode?a.mode===src.mode:l<=10&&a.n===count
 })
}
const baseDish=id=>id.split('_')[0];
function extendedOrder({mode,n,ms,size}){
 const menuIds=shuffle(Object.keys(menu));
 const choices=shuffle([...menuIds,...menuIds.slice(0,size-6).map(id=>id+'_star')]);
 // 各段を同じ在庫から作る。変更前の注文も在庫の範囲内。
 const draw=n=>shuffle(choices).slice(0,n);
 let answer=draw(n);
 if(n>size)answer.push(...draw(n-size));
 const order={mode,choices,guests:1,ordered:true,split:n,selected:[],phase:'present',presentMs:ms};
 if(mode==='extra'||mode==='change'){
  order.pause=mode==='extra'?4:3;
  if(mode==='change'){
   order.changed=pick(range(order.pause,n-1));
   order.before=answer.slice();
   order.before[order.changed]=pick(choices.filter(v=>!answer.includes(v)))
  }
 }
 if(mode==='trio')order.guests=3;
 if(mode==='spot'){
  const first=answer.slice(0,n/2),second=first.slice();
  second[pick(range(0,n/2-1))]=pick(choices.filter(v=>!first.includes(v)));
  answer=first.concat(second)
 }
 if(mode==='check'){
  // 後半のうち1皿が変わる。変更後の置き場所まで覚える。
  order.pause=Math.floor(n/2);
  order.changed=pick(range(order.pause,n-1));
  order.before=answer.slice();
  order.before[order.changed]=pick(choices.filter(v=>v!==answer[order.changed]))
 }
 if(mode==='totals'){
  answer=shuffle([...draw(n-2),...draw(2)]);
  // 1種類以上は必ず複数皿にする。
  answer[0]=answer.at(-1);
  order.ordered=false
 }
 if(mode==='chunks'){
  const stock=draw(6);
  const sets=[stock.slice(0,2),stock.slice(2,4),stock.slice(4,6)];
  answer=shuffle([...sets,...shuffle(sets).slice(0,n/2-3)]).flat()
 }
 return {...order,answer}
}
function recipe(cfg,src){
 if(cfg.lv>=13)return extendedOrder(cfg);
 const {mode,n,ms,size,quantity,similar,ordered=false,guests=1}=cfg;
 const menuIds=Object.keys(menu),unique=n-(quantity?1:0)-(guests-1);
 let answer;
 for(let tries=0;tries<12;tries++){
  answer=shuffle(menuIds).slice(0,unique);
  if(guests===2)answer.splice(4,0,pick(answer.slice(0,2)));
  if(quantity){
   const i=pick(guests===2?[0,1,3,4]:[0,1,2,3]);
   answer.splice(i,0,answer[i])
  }
  if(answer.join()!==src?.recipe&&!sessionParts().some(p=>p.order===orderKey(answer))&&orderKey(answer)!==src?.order)break
 }
 const split=guests===2?(quantity&&answer.slice(0,3).some((id,i)=>id===answer[i+1])?4:3):n;
 const stock=[...new Set(answer)];
 const decoys=shuffle(menuIds.filter(id=>!stock.includes(id)));
 // 同じ料理にトッピングを付けたお皿を対にする。どちらが注文かは毎回変わる。
 const similarCount=similar?Math.min(size-stock.length,cfg.st>=4?2:1):0;
 const doubles=shuffle(stock).slice(0,similarCount);
 for(const id of doubles){
  const variant=id+'_star';
  if(pick([true,false]))answer=answer.map(v=>v===id?variant:v);
  stock.push(variant)
 }
 const choices=shuffle(stock.concat(decoys).slice(0,size));
 if(src&&dishPositions({choices,answer})===src.positions)choices.push(choices.shift());
 return {mode,answer,choices,ordered,guests,split,quantity,selected:[],phase:ms?'present':'answer',
  presentMs:ms,glow:ms?0:(5-cfg.st)*.22}
}
function serving(id,k=1){
 const extra=id.includes('_')?g(55,-50,path(starShape(40),'#52f184','#15764b',5)+spark(-4,-7,12)):'';
 return g(0,0,plate(baseDish(id))+extra,k)
}
const portionCount=(a,id)=>a.filter(v=>v===id).length;

function initPositions(t){
 // 旧版の途中回答は、同じ料理の未使用の皿に1つずつ対応させる。
 if(t.placed)return;
 t.placed=t.answer.map(()=>null);
 for(const id of t.selected){
  const at=t.answer.findIndex((v,i)=>v===id&&!t.placed[i]);
  if(at>=0)t.placed[at]=id
 }
 if(!t.presentMs)t.presentMs=orderSpec(t.level,t.st).ms;
 if(t.phase==='compare')t.phase='present'
}
function makeOrder(cfg,src){
 const t=recipe(cfg,src);
 initPositions(t);return t
}
function platePosition(t,i){
 const n=t.answer.length;
 if(t.mode==='trio'||t.mode==='chunks'){
  const size=t.mode==='trio'?3:2,groups=n/size;
  return {x:CX+(Math.floor(i/size)-(groups-1)/2)*(1050/groups),
   y:HEADER+302+(i%size-(size-1)/2)*(354/size),k:size===3?.51:.74}
 }
 const cols=t.guests===2?t.split:n>5?Math.ceil(n/2):n;
 const second=i>=cols,len=second?n-cols:cols;
 const step=Math.min(224,1060/len),k=Math.min(n>cols?.74:.91,(step-20)/216);
 return {x:CX+((second?i-cols:i)-(len-1)/2)*step,y:HEADER+(n===cols?240:second?396:216),k}
}
const firstRound=t=>!!t.pause&&t.selected.length<t.pause;
const activePlate=(t,i)=>!t.placed[i]&&(!firstRound(t)||i<t.pause);
const trayScale=t=>Math.min(.9,1100/t.choices.length/240);
function orderBoard(t){
 const showing=t.phase==='present',first=firstRound(t);
 const list=first&&t.before?t.before:t.answer;
 const guide=t.hint===2?t.answer.findIndex((_,i)=>activePlate(t,i)):-1;
 const title=showing?(first&&t.mode==='extra'?'まずは うえの おさらを おぼえよう':
  !first&&t.changed!=null?'ちゅうもんが かわったよ！':t.mode==='chunks'?'ふたさらずつ おぼえよう':
  t.mode==='spot'?'ちがう おさらに ちゅうい！':'おさらの ばしょを おぼえよう'):'おさらまで はこんでね';
 let art=g(CX,HEADER+44,box(-289,-29,578,58,29,'#682029')+words(0,0,title,30,'#fff8dd'));
 if(showing){
  art+=g(CX,HEADER+94,box(-256,-12,512,24,12,'#671e1e','#ffdf92',3)+
   box(-250,-7,500,14,7,'#ffe044',null,0,`id="orderCountdown" style="animation:drain ${t.presentMs}ms linear forwards"`))
 }else if(!locked){
  art+=g(972,HEADER+44,action('remind',pad(164,56,'#fff4c0','#d99533')+words(0,0,'もういちど',23,'#7d351e'),'注文をもう一度見る'))
 }
 const single=t.answer.length<=5;
 if(single)art+=belowBar(guest());
 const board=box(42,single?HEADER+125:HEADER+115,1096,single?230:377,34,'#ffcf5a','#702a26',6);
 art+=board+list.map((id,i)=>{
  const {x,y,k}=platePosition(t,i),done=t.placed[i],later=first&&i>=t.pause;
  const show=done||showing&&(!later||t.before);
  const highlight=guide===i||showing&&!first&&t.changed===i;
  const ring=highlight?group('pulse',dot(0,0,113,'none','#209baf',10)):'';
  const tick=done?g(75,-68,dot(0,0,22,'#15a865','white',4)+line('M-10 0L-3 8L12-9',sky,6)):'';
  const empty=plate(null)+dot(0,0,75,'none','#e3c6a5',5,'stroke-dasharray="8 13"');
  return g(x,y,ring+(show?serving(id):empty)+tick,k,0,
   `data-plate="${i}" aria-label="${i+1}まいめ" opacity="${later&&!show?.45:1}"`)
 }).join('');
 if(showing)return art;
 const n=t.choices.length,k=trayScale(t),step=Math.min(260,1120/n);
 art+=g(CX,HEADER+628,box(-567,-117,1134,242,40,'#812e29','#6a2524',5)+box(-556,-107,1112,217,33,'#aa4335'));
 return art+t.choices.map((id,i)=>{
  const needed=portionCount(t.answer,id),left=needed-portionCount(t.placed,id);
  const used=needed>0&&left===0;
  const light=guide>=0&&t.answer[guide]===id?group('pulse',dot(0,0,114,'none','#ffee77',10)):'';
  const badge=left>1?dot(-75,-66,29,'#176a9d',sky,4)+numeral(left,-75,-66,1,sky):'';
  const pic=used?dot(0,0,97,'#8e342c','#d47854',4,'stroke-dasharray="8 13"'):light+serving(id)+badge;
  const label=(id.includes('_')?'星付きの':'')+menu[baseDish(id)];
  return g(CX+(i-(n-1)/2)*step,HEADER+628,pic,k,0,used?'':`role="button" aria-label="${label}" data-piece="${i}" data-dish="${id}"`)
 }).join('')
}
function orderIdle(){
 if(q.phase!=='present')return;
 timers.idle=setTimeout(()=>{q.phase='answer';save();drawPuzzle()},q.presentMs)
}
function dropDish(i,point,moved){
 if(!moved||q.phase!=='answer')return;
 const at=q.answer.findIndex((_,j)=>{
  const p=platePosition(q,j);
  return activePlate(q,j)&&dist(point,p)<=p.k*106
 });
 if(at<0){drawPuzzle();return}
 const id=q.choices[i];
 if(q.answer[at]!==id){wrong(at);return}
 q.placed[at]=id;q.selected.push(id);q.hint=null;
 if(q.placed.every(Boolean))return win();
 tone(880);guideLast(q.answer.length-q.selected.length);
 if(q.pause===q.selected.length)q.phase='present';
 save();drawPuzzle();runIdle()
}
function counter(preview=false){
 const x=preview?230:-2000,w=1180-2*x,h=preview?320:2000;
 return (preview?lamp(CX):g(0,0,lamp(100)+lamp(1375),.8))+
  box(x,498,w,h,0,'#762223')+box(x,506,w,h,0,'#c55f47')+box(x,506,w,9,0,'#e37a53')
}
function orderPreview(){
 const order=g(CX,230,box(-120,-110,240,215,32,'#ffdf3c','#fffef5',16)+plate('pudding',.84));
 const dishes=['salad','pudding','curry'].map((id,i)=>g(CX+(i-1)*222,637,plate(id))).join('');
 return g(-CX*.55,-9,counter(true)+guest()+order+dishes,.55)
}
function orderBridge(t){
 if(!Array.isArray(t?.answer)||!t.answer.length||!t.answer.every(id=>typeof id==='string'&&menu[baseDish(id)]))return '';
 const n=t.answer.length,gap=Math.min(170,900/Math.max(1,n-1));
 const board=box(42,HEADER+(n<=5?125:115),1096,n<=5?230:377,34,'#ffcf5a','#702a26',6);
 const dishes=t.answer.map((id,i)=>{
  const {x,y,k}=platePosition(t,i);
  return g(x,y,group('bridgePop',serving(id,k),`style="--delay:${Math.round(i*gap)}ms"`))
 }).join('');
 const last=platePosition(t,n-1);
 const stars=g(last.x,last.y,group('bridgeFlash',spark(-76,-71,26)+spark(85,52,19)),last.k);
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+board+dishes+stars)
}
registerType('order',{
 title:'ちゅうもんおぼえ',name:'ちゅうもんおぼえ',preview:orderPreview,
 field:'#932e2e',bar:'#731f25',background:()=>belowBar(counter()),
 spec:orderSpec,generate:makeOrder,levelFor:orderLevel,
 resume:initPositions,draw:orderBoard,bridge:orderBridge,hint:hintStage,idle:orderIdle,
 action(act){
  if(act!=='remind'||q.phase!=='answer')return false;
  q.phase='present';drawPuzzle();runIdle();return true
 },
 moving:i=>serving(q.choices[i],trayScale(q)),answer:dropDish,
 points:[[CX,HEADER+230]],
 describe(t){
  const colors=seq(Math.max(6,t.answer.length),i=>dishColors[baseDish(t.answer[i%t.answer.length])]);
  return {part:'strand',number:t.answer.length,colors,color:colors[0],order:orderKey(t.answer),
   recipe:t.answer.join(),positions:dishPositions(t),...(extendedModes.has(t.mode)?{mode:t.mode}:{})}
 }
});
