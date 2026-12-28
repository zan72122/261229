import {
  VARIANT, KEY, $, world, scene, bg, fx, panel, seq, repeat, pick, sum, shuffle, pi, dist, g,
  paint, path, oval, dot, box, group, mirror, line, rect, many, sky, ink, sun, phase, spark,
  starShape, question, eyes, apple, orange, bird, VOICE_CLIPS, lastVoiceIndex, RECORDINGS, ctx,
  master, voicePlayer, voiceId, unlocked, soundNodes, BGM_DATA, BGM_XF, BGM_TRACKS, bgmBuffers,
  bgmSources, bgmDucks, bgmFilter, bgmBus, bgmInput, jingleInput, bgmCurrent, bgmPending,
  bgmResume, bgmVolume, bgmDuckLevel, bgmVoiceEnd, bgmPartKey, bgmBeforeAward, bgmJinglePending,
  bgmBuffer, bgmInit, bgmRamp, bgmSetVolume, bgmDuck, bgmVoiceStart, bgmWatchVoice, bgmSource,
  bgmStop, bgmLoop, bgmPlayJingle, bgmPlayKey, bgmPreparePart, bgmScene, bgmSync, unlock,
  cancelClip, stopVoice, stopTones, quiet, waitMs, playVoice, playVoiceQueue, guideLast, tone,
  fanfare, ROOMS, roomIds, TYPES, roomOf, modules, byType, registerType, playable, legacyLevel,
  nearestLevel, formatFor, game, initialDiff, sessionKey, fresh, state, storageOK, page, room, q,
  locked, drag, hold, visit, lastPage, focusType, assembly, timers, save, day, log, questionEvent,
  progress, descriptor, questionSpec, newQuestion, park, nextItem, start, advance, firstAnswer,
  firstMissVoice, wrong, CX, CY, TY, HEADER, icons, action, soundIcon, control, controls, bar,
  pad, drawField, caption, homeArt, lockedArt, roomArt, openRoom, playArt, tray, piece, count,
  drawPuzzle, savedKazu, savedBoard, registerKazu, belowBar, gemPart, sessionParts, unusedNumber,
  numberLevel, numberPart, numberKeys, takeNumber, checkNumber, showChoices, hintStage, range,
  lessonTable, replayRange, shuffledKeys, quiz, words, promptBar, keyCap, quizKeys, touchSave,
  nextMove, gridPoint, splitTotal, zukeiTable, zukeiChoices, logicTable, blockColors, tiles,
  swatches, dissection, flipIcon, silhouetteOutline, blockWidth, showAgain, pieceLight,
  shapeFeedback, glyphs, numeral, pickedArt, flyToPicked, clockFace, watermelon, frameId,
  stopMotion, tween, paints, cream, brown, navy, glass, gold, windowPane, doorway, wheel,
  products, gem, ornament, strand, treasure, starRow, badgeTier, badgeArt, levelSeal, albumArt,
  progressBadge, collection, showBadge, partArt, breakArt, collect, replaySource, guideToItem,
  endIdle, stopIdle, runIdle, shapeIdle, glitter, celebrate, win, closeVisit, show, draw, totals,
  difficultyOptions, changeLevel, parents, activate, coord, cancel, moving, getState, boot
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
    [-43,43].map(x=>oval(x,-3,15,10,skin,ink,4)).join(''),.89);
}
const dishColors={curry:5,ramen:0,sandwich:0,salad:3,pudding:1,pancakes:5};
const orderKey=a=>a.slice().sort().join();
const dishPositions=t=>t.choices.flatMap((id,i)=>t.answer.includes(id)?[i]:[]).join();
const orderSpec=logicTable([
 ['two',    {n:2,size:[3,4,4,5,6],ms:0}],
 ['three',  {n:3,size:[4,4,5,5,6],ms:0}],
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
 ['check', {n:[5,6,7,8,9],size:8,ms:0}],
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
function extendedOrder({mode,n,ms,size},src){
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
 if(mode==='spot'||mode==='check'){
  const len=mode==='spot'?n/2:n;
  order.different=pick(range(0,len-1));
  const second=answer.slice(0,len),id=second[order.different];
  second[order.different]=pick(choices.filter(v=>mode==='spot'?!second.includes(v):v!==id));
  order.compare=[answer.slice(0,len),second];
  if(mode==='spot')answer=order.compare.flat();
  order.phase='compare'
 }
 if(mode==='recipe'){
  // 1か所ずつ別の品にした注文票と、完成品の並びそのもの。
  const tickets=shuffle(range(0,n-1)).slice(0,3).map(i=>{
   const ticket=answer.slice();
   ticket[i]=pick(choices.filter(v=>v!==answer[i]));
   return ticket
  });
  order.tickets=shuffledKeys([...tickets,answer],answer,src);
  order.ticket=order.tickets.indexOf(answer)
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
function makeOrder(cfg,src){
 if(cfg.lv>=13)return extendedOrder(cfg,src);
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
function ticket(t,start,end,x,w,person){
 const visible=!t.presentMs||t.phase==='present'||t.hint===2||locked;
 const active=t.selected.length>=start&&t.selected.length<end;
 const groups=[];
 for(let i=start;i<end;i++){
  const id=t.answer[i];
  if(groups.at(-1)?.id===id)groups.at(-1).count++;
  else groups.push({id,i,count:1})
 }
 const step=Math.min((w-22)/groups.length,205);
 const edge=active?'#fffde7':'#ffbd6e';
 const bubble=box(-w/2,-97,w,196,31,'#641d23')+box(-w/2,-106,w,196,31,active?'#ffe260':'#ffcb5a',edge,9)+
  path('M-22 87L0 114L22 87',active?'#ffe260':'#ffcb5a',edge,7);
 const cells=groups.map(({id,i,count:amount},j)=>{
  const got=t.ordered?Math.max(0,Math.min(amount,t.selected.length-i)):+t.selected.includes(id);
  const current=t.ordered&&active&&i+got===t.selected.length&&got<amount;
  const one=Math.min(.75,(step-16)/220);
  const pictures=repeat(amount,b=>{
   const art=visible||b<got?serving(id):question(0,0,1.5,'#9e4523');
   return g((b-(amount-1)/2)*110,amount>1?(b?36:-36):0,count(art,i+b),amount>1?.62:1)
  });
  const badge=t.ordered?dot(0,65,20,current?'#126dbe':'#99471f','white',3)+numeral(j+1,0,65,.72,sky):'';
  const tick=got===amount?g(50,-60,dot(0,0,22,'#15a865','white',4)+line('M-10 0L-3 8L12-9',sky,6)):'';
  return g((j-(groups.length-1)/2)*step,-22,g(0,0,pictures,one)+badge+tick+
   (current?line('M-36 91H36','#1368b0',8):''))
 }).join('');
 const personArt=g(x-CX,0,guest())+(t.guests>=2?g(x-82,436,dot(0,0,27,person===1?'#148ace':'#ba40a0',sky,4)+numeral(person,0,0,.94,sky)):'');
 const art=g(x,215,bubble+cells);
 return personArt+(t.phase==='answer'&&t.presentMs?action('remind',art,'注文をもう一度見る'):art)
}
function inspectOrders(t){
 const comparing=t.phase==='compare',asking=t.phase==='answer',len=comparing?t.compare[0].length:t.answer.length;
 const step=Math.min(185,1040/len),k=Math.min(comparing?.93:.57,(step-10)/220);
 const title=comparing?'うえと ちがう おさらを さわろう':asking?'どの ちゅうもん だったかな？':'できた おさらを おぼえよう';
 function strip(list,y,row){
  const goal=t.hint===2&&t.ticket===row&&asking;
  const art=box(-548,-69,1096,138,22,goal?'#ffe566':'#fff0c6','#c97e39',4)+list.map((id,i)=>
   g((i-(len-1)/2)*step,0,serving(id,k))).join('');
  return g(CX,y,asking?action('ticket-'+row,art,(row+1)+'ばんの ちゅうもん'):art)
 }
 let art=promptBar(title,52);
 if(comparing){
  art+=t.compare.map((list,j)=>list.map((id,i)=>{
   const goal=i===t.different&&(locked||t.hint===2);
   const plate=pad(step-8,235,goal?'#ffeb64':'#fff2d1','#db8329')+serving(id,k);
   return g(CX+(i-(len-1)/2)*step,258+292*j,j?action('diff-'+i,plate,(i+1)+'まいめ'):plate)
  }).join('')).join('')
 }else if(asking){
  art+=t.tickets.map((v,j)=>strip(v,172+j*150,j)).join('')+
   g(CX,723,action('remind',pad(240,57)+words(0,0,'もういちど',27),'完成品をもう一度見る'))
 }else art+=strip(t.answer,330);
 return belowBar(art)
}
function specialLists(t){
 const n=t.answer.length,done=t.selected.length;
 if(t.mode==='extra'){
  const start=done<t.pause?0:t.pause;
  return ticket(t,start,start+t.pause,CX,904,1)
 }
 if(t.mode==='trio'||t.mode==='chunks'){
  const len=t.mode==='trio'?3:2,num=n/len,w=1140/num;
  return repeat(num,i=>ticket(t,i*len,(i+1)*len,CX+(i-(num-1)/2)*w,w-12,i+1))
 }
 if(t.mode==='totals'){
  const visible=t.phase==='present'||locked||t.hint===2;
  const laid=byDish(t.selected,t.choices);
  return [t.answer,laid].map((list,j)=>g(CX,185+j*150,
   box(-552,-69,1104,138,25,j?'#fff6d3':'#ffdb64')+repeat(n,i=>
    g((i-(n-1)/2)*106,0,list[i]&&(visible||j)?serving(list[i],.46):question(0,0,.75,'#c27230'))))).join('')
 }
}
function byDish(list,choices){
 return choices.flatMap(id=>list.filter(v=>v===id))
}
function orderBoard(t){
 if(t.phase==='compare'||t.tickets)return inspectOrders(t);
 const two=t.guests===2||t.mode==='spot',answering=t.phase==='answer';
 const split=t.mode==='spot'?4:t.split;
 const first=t.before&&t.selected.length<t.pause;
 const lists=specialLists(t)||(two?ticket(t,0,split,307,526,1)+ticket(t,split,t.answer.length,873,526,2):
  ticket(first?{...t,answer:t.before}:t,0,split,CX,Math.min(1070,212*t.answer.length+40),1));
 const n=t.choices.length;
 const dishes=answering?t.choices.map((id,i)=>{
  const needed=portionCount(t.answer,id),got=portionCount(t.selected,id);
  const chosen=got>0&&got===needed,guide=t.hint===2&&(t.ordered?t.answer[t.selected.length]===id:needed&&!chosen);
  const ring=dot(0,0,113,'none','#ffdf38',9);
  const light=chosen?ring:guide?group('pulse',ring):t.glow&&needed?group('',ring,`opacity="${t.glow}"`):'';
  const art=oval(0,11,110,110,'#a74533')+light+serving(id);
  const attrs=`class="choice${chosen?' correct':''}" data-dish="${id}" data-value="${id}" aria-pressed="${chosen}"`;
  return g(CX+(i-(n-1)/2)*Math.min(267,1160/n),632,action('dish-'+id,art,(id.includes('_')?'星付きの':'')+menu[baseDish(id)],attrs),Math.min(1,1160/n/242))
 }).join(''):'';
 const titles={extra:t.selected.length<t.pause?'まずは この ちゅうもん':'ついかの ちゅうもんだよ',
  change:first?'ひだりから じゅんばんに':(t.changed+1)+'まいめが かわったよ',
  chunks:'ふたさらずつ おぼえよう',totals:'じゅんばんは じゆう ・ かずを あわせよう'};
 const title=titles[t.mode]||(t.ordered?(two?'ひだりの こから じゅんばんに':'ひだりから じゅんばんに'):'おなじ おさらを えらぼう');
 const highButton=t.mode==='chunks'||t.mode==='trio'||t.mode==='totals';
 const remind=answering&&t.presentMs&&!locked?g(two?CX:1005,highButton?48:422,action('remind',pad(223,68,'#fff4c0','#d99533')+words(0,0,'もういちど',29,'#7d351e'),'注文をもう一度見る')):'';
 return belowBar(lists+dishes+remind+g(CX,52,box(-273,-32,546,64,32,'#682029')+words(0,0,title,32,'#fff8dd')))
}
function counter(preview=false){
 const x=preview?230:-2000,w=1180-2*x,h=preview?320:2000;
 return (preview?[CX]:[181,CX,999]).map(lamp).join('')+
  box(x,498,w,h,0,'#762223')+box(x,506,w,h,0,'#c55f47')+box(x,506,w,9,0,'#e37a53')
}
function balloon(t){
 const w=118+105*(t.answer.length-1);
 const d=`M${-w+22}-108H${w-22}Q${w}-108 ${w}-86V83Q${w} 105 ${w-22} 105H19L0 128L-19 105H${-w+22}Q${-w} 105 ${-w} 83V-86Q${-w}-108 ${-w+22}-108Z`;
 const ask=line('M-34-36C-29-83 39-77 36-35C35-9 0-10 0 19','#412128',24)+dot(0,57,14,'#412128');
 const art=g(0,5,path(d,'#6a1b20','#6a1b20',26))+path(d,'#ffdf3c','#fffef5',16)+
  t.answer.map((id,i)=>{
   const reveal=t.phase==='present'||t.hint===2||t.selected.includes(id);
   return g((i-(t.answer.length-1)/2)*210,-3,reveal?count(plate(id,.84),i):ask)
  }).join('');
 return g(CX,230,t.phase==='answer'?action('remind',art,'注文をもう一度見る','id="replay"'):art)
}
function orderArt(t){
 const n=t.choices.length;
 const dishes=t.phase==='answer'?t.choices.map((id,i)=>{
  const chosen=t.selected.includes(id),guide=t.hint===2&&!chosen&&t.answer.includes(id);
  const ring=dot(0,0,113,'none','#ffdf38',8);
  const art=oval(0,11,110,110,'#a74533')+(chosen?ring:guide?group('pulse',ring):'')+plate(id);
  const attrs=`class="choice${chosen?' correct':''}" data-dish="${id}" data-value="${id}" aria-pressed="${chosen}"`;
  return g(CX+(i-(n-1)/2)*(1170/n),637,action('dish-'+id,art,menu[id],attrs),n===5?.94:1)
 }).join(''):'';
 return belowBar(guest()+balloon(t)+dishes)
}
function orderPreview(){
 const order=balloon({answer:['pudding'],phase:'present'});
 const dishes=['salad','pudding','curry'].map((id,i)=>g(CX+(i-1)*222,637,plate(id))).join('');
 return g(-CX*.55,-9,counter(true)+guest()+order+dishes,.55)
}
registerType('order',{
 title:'ちゅうもんおぼえ',name:'ちゅうもんおぼえ',preview:orderPreview,
 field:'#932e2e',bar:'#731f25',background:()=>belowBar(counter()),
 spec:orderSpec,generate:makeOrder,levelFor:orderLevel,
 draw:t=>t.guests?orderBoard(t):orderArt(t),hint:hintStage,idle:()=>{if(q.phase!=='compare')showChoices(q.presentMs)},
 action(act){
  if(q.phase==='compare'&&act.startsWith('diff-')){
   const i=+act.slice(5);
   state.session.touched=true;
   if(i!==q.different)wrong(i);
   else if(q.mode==='check')win();
   else{q.phase='present';q.hint=null;nextMove();showChoices(q.presentMs)}
   return true
  }
  if(q.tickets&&q.phase==='answer'&&act.startsWith('ticket-')){
   const i=+act.slice(7);
   state.session.touched=true;
   if(i===q.ticket)win();else wrong(i);
   return true
  }
  if(act!=='remind'&&!act.startsWith('dish-'))return false;
  if(q.phase==='answer'){
   if(act==='remind'){q.phase='present';drawPuzzle();showChoices(q.presentMs)}
   else game().answer(act.slice(5))
  }
  return true
 },
 answer(id){
  if(q.selected.includes(id)&&portionCount(q.selected,id)>=portionCount(q.answer,id))return;
  state.session.touched=true;
  if(q.ordered?q.answer[q.selected.length]!==id:!q.answer.includes(id)){
   // 初回は注文を再提示。２回目以降はお皿と見比べられるよう残す。
   if(!q.errors&&q.presentMs)q.phase='present';
   wrong(id);showChoices(q.presentMs);return
  }
  q.selected.push(id);
  if(q.pause===q.selected.length){
   q.phase='present';q.hint=null;nextMove();showChoices(q.presentMs);return
  }
  guideLast(q.answer.length-q.selected.length);
  if(q.selected.length===q.answer.length)win();
  else{tone(880);save();drawPuzzle()}
 },
 points:[[CX,HEADER+230]],
 describe(t){
  const colors=seq(Math.max(6,t.answer.length),i=>dishColors[baseDish(t.answer[i%t.answer.length])]);
  return {part:'strand',number:t.answer.length,colors,color:colors[0],order:orderKey(t.answer),
   recipe:t.answer.join(),positions:dishPositions(t),...(extendedModes.has(t.mode)?{mode:t.mode,position:t.ticket}:{})}
 }
});
