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

// のこるふうせん（p13）
{
// 無地、1、2、3。ボタンにも同じ絵を使用する。
const palette=[
  ['#ffdc38','#ffa921','#df8617','#fff7a4'],
  ['#ff4a71','#ea2656','#bf204b','#ff99aa'],
  ['#299bff','#1578e3','#1154ae','#84d9ff'],
  ['#18c981','#05a76d','#077f59','#83f8bc']
];
const digits=['','M-8-8L1-15V15','M-9-8C-7-19 10-17 9-6Q9-1 1 5L-9 15H10',
  'M-9-11Q-6-15 0-15C12-15 12-2 2-1H-2H2C14-1 12 15 0 15Q-6 15-10 10'];
function balloonFace(n,small=false) {
  const [face,shade,edge,light]=palette[n];
  return line(small?'M0 63Q6 70 0 79':'M0 62C15 75-12 79-1 96','#5188a3',3.5)+
    path('M0 51L-9 67Q-1 70 9 67Z',shade,edge,3)+
    path('M0 59C-24 59-55 28-55-6C-55-77 55-77 55-6C55 28 24 59 0 59Z',shade,edge,4)+
    path('M-52-6C-52-70 43-75 51-14C51 13 30 41 5 44C-21 48-52 24-52-6',face)+
    line('M-40-18Q-34-43-9-47',light,10)+
    line('M-36-28Q-32-36-22-40','white',7)+dot(-41,-14,4,'white')+
    box(-6,55,12,6,3,edge)+
    (n>3?numeral(n,0,0,1.78,sky,6.8):n?g(0,0,line(digits[n],shade,9)+line(digits[n],'white',6.8),1.82):'');
}
function bomb() {
  return line('M14-40C21-85 58-78 58-52','#794033',9)+
    line('M14-40C21-85 58-78 58-52','#ffb134',4)+
    g(58,-51,path('M0-26L6-12L18-18L13-5L26 0L12 6L18 19L5 13L0 25L-6 12L-18 18L-12 6L-26 0L-12-6L-17-18L-6-12Z','#ffb21a','#ff7e17',2)+spark(0,0,19,'#fff995'))+
    g(11,-44,box(-16,-10,32,21,4,'#675485','#302853',4)+line('M-9-4H4','#b4a1cd',4),1,16)+
    dot(0,0,45,'#47377b','#2b215c',4)+oval(-4,-7,39,34,'#7255b6')+
    line('M-31-11Q-27-26-14-29','#b599f3',11)+
    line('M-29-17Q-24-25-17-27','white',6)+dot(-33,-6,3,'white');
}
function dart() {
  // ローカル座標の原点が矢先。右向きの絵を速度と同じ角度に回転する。
  return path('M-78 0L-101-22H-142L-123 0L-142 22H-101Z','#ffcf25','#ca561d',4)+
    path('M-95 0L-115-21H-128L-110 0L-128 21H-115Z','#ff7324')+
    box(-124,-8,99,16,6,'#ff4b37','#b73238',4)+line('M-117-3H-43','#ffb58b',4)+
    path('M0 0L-50-27L-42 0L-50 27Z','#f8ffff','#29456c',5)+
    path('M-6 0L-46 22L-39 0Z','#71aaca')+line('M-38 0H-8','#41688e',3);
}
// palette の黄・赤・青・緑を図鑑の swatches へ対応させる。
palette.push(['#af71ff','#9651d3','#7233af','#ebc2ff'],['#ff9833','#e06819','#bc5112','#ffdb93']);
const balloonColors=[1,0,2,3,4,5];
const blastRadius=176, popRadius=101, bombRadius=45, balloonRadius=55;
const position=(d,t)=>({x:d.x+t*d.dx,y:d.y+t*d.dy});
function projection(d,p) {
  const along=(p.x-d.x)*d.dx+(p.y-d.y)*d.dy;
  return {along,across:dist(p,position(d,along))};
}

// 矢と円の最初の接点を求め、破裂の波が隣に届く時刻も含めて順に解く。
// 出題・アニメーションでこの同じ時系列を使う。
function trace(objects,darts,k=1) {
  const events=[];
  darts.forEach((d,i)=>{
    for (const p of objects) {
      const radius=(p.bomb?bombRadius:balloonRadius)*k;
      const {along,across}=projection(d,p);
      if (across>radius || along<0) continue;
      const travel=along-Math.sqrt(radius*radius-across*across);
      if (travel<=d.length) events.push({id:p.id,ms:d.wait+travel/d.speed,by:'dart'+i});
    }
  });
  const hits=new Map();
  // 各物体は最初の命中時に一度だけ他の物体へ伝播する。
  const limit=events.length+objects.length**2;
  for (let i=0;i<limit&&events.length;i++) {
    events.sort((a,b)=>a.ms-b.ms);
    const event=events.shift();
    if (hits.has(event.id)) continue;
    hits.set(event.id,event);
    const p=objects[event.id];
    for (const q of objects) {
      if (p.bomb===q.bomb || hits.has(q.id)) continue;
      const reach=(p.bomb?blastRadius:popRadius)*k;
      // 爆風は円内に中心がある風船を割り、破裂の波は爆弾の縁で着火する。
      const gap=dist(p,q)-(p.bomb?0:bombRadius*k);
      if (gap<=reach) events.push({id:q.id,ms:event.ms+Math.max(0,gap)/reach*(p.bomb?225:150),by:p.id});
    }
  }
  if(events.length)throw Error('風船の連鎖が上限に達しました');
  return [...hits.values()];
}

const balloonSpec=logicTable([
 ['open',   {bombs:1,total:[3,3,4,4,5],size:[3,3,4,4,4]}],
 ['crowd',  {bombs:1,total:[6,6,7,7,8],size:[3,4,4,5,5]}],
 ['double', {bombs:2,total:[6,7,7,8,9],size:[3,3,4,4,5]}],
 ['hidden', {bombs:2,total:[6,7,7,8,9],size:[3,3,4,4,5],hide:true}],
 ['chain',  {bombs:2,total:[6,7,8,9,10],size:[3,4,4,5,5],predict:true}],
 ['overlap',{bombs:2,total:[7,8,9,10,11],size:[3,4,4,5,5],overlap:true}],
 ['target', {bombs:2,total:[7,8,9,10,11],size:[3,4,4,5,5],target:true}],
 ['relay',  {bombs:3,total:[9,10,11,12,13],size:[3,4,4,5,5],predict:true}],
 ['decoy',  {bombs:3,total:[9,10,11,12,13],size:[3,4,4,5,5],dummy:true}],
 ['complex',{bombs:3,total:[9,10,11,12,13],size:[3,4,4,5,5],target:true,predict:true,hide:true,dummy:true}],
 ['relayMix',{bombs:3,total:[10,11,12,13,14],size:[4,4,4,5,5],predict:true,dummy:true,overlap:true}],
 ['many',   {bombs:3,total:[10,11,12,13,14],size:5,predict:true}],
 ['twoKeys',{bombs:3,total:[9,10,11,12,13],size:5,target:true}],
 ['blind',  {bombs:3,total:[10,11,12,13,14],size:5,predict:true,hide:true}],
 ['branch', {bombs:3,total:[10,11,12,13,14],size:5}],
 ['safe',   {bombs:3,total:[11,12,13,14,15],size:5}],
 ['origin', {bombs:3,total:[11,12,13,14,15]}],
 ['near',   {bombs:3,total:[9,10,11,12,13],margin:[18,15,12,9,6]}],
 ['assign', {bombs:3,total:[9,10,11,12,13]}],
 ['edge',   {bombs:3,total:[9,10,11,12,13]}]
]);
// 図鑑には追加分だけ仕掛けも保存する。旧データは従来の条件で照合する。
const extendedModes=new Set(range(11,20).map(l=>balloonSpec(l,1).mode));
function balloonLevel(lv,src){
 if(!src)return lv;
 return nearestLevel(lv,l=>{
  const a=balloonSpec(l,1),b=balloonSpec(l,5);
  if(src.mode)return a.mode===src.mode;
  return l<=10&&a.bombs===Math.max(1,src.bombs)&&(!src.total||
   a.total<=src.total&&b.total>=src.total&&!!a.target===!!src.target&&b.size>=src.number)
 })
}
function makePuzzle(cfg,src){
 if(cfg.lv>=15)return blastPuzzle(cfg,src);
 const {mode,bombs,predict,target,dummy,overlap,st}=cfg;
 const total=src?.total??cfg.total,size=Math.min(total,Math.max(cfg.size,src?.number||0));
 const choices=seq(size,i=>i+1),answer=src?.number??unusedNumber(choices);
 const firstSide=src?1-src.firstSide:pick([0,1]),flip=firstSide?-1:1;
 const chain=predict||target||dummy;
 const k=chain?.60:bombs===2?.77:total>5?.82:.97;
 const center=chain?pick([544,574]):bombs===2?pick([390,436]):pick([552,605]);
 const up=pick([1,-1]),y0=chain?303:pick([282,297,310]);
 const at=([x,y])=>({x:firstSide?1180-center-x*k:center+x*k,y:y0+y*k*up});
 const objects=[];
 const add=(pos,bomb=false)=>objects.push({...at(pos),id:objects.length,bomb,n:0});
 add([0,0],true);
 if(bombs>1)add(chain?[190,-180]:[overlap?278:430,0],true);
 if(bombs>2)add([445,-180],true);
 // 同じ縮尺で爆風・風船・着火の距離を扱う。中継の風船は両方の円内に置く。
 if(chain)add([95,-90]);
 if(bombs>2)add([318,-180]);
 if(overlap&&!chain)add([139,68]);
 const start=firstSide?1060:120;
 // 軌道は爆弾を原点とした傾きと切片。上下・左右の反転は風船と共通。
 const paths=target?[[.35,180],[-.125,-32],[-.32,-34]]:[[0,0]];
 const darts=paths.map(([slope,offset])=>{
  const unit=Math.hypot(1,slope);
  return {x:start,y:y0+up*(k*offset-(center-120)*slope),dx:flip/unit,dy:up*slope/unit,length:1060*unit,speed:.63,wait:0}
 });
 const tracks=darts.map(d=>[d]);
 const solution=target?pick(seq(darts.length,i=>i)):0;
 if(target){
  // 各軌道は手前の3個のうち異なる2個を割る。1本目は4個目を介して着火する。
  add([-520,0]);add([-365,94]);add([-218,0]);add([0,145])
 }
 const slots=chain?
  [[147,44],[-34,-143],[176,-317],[50,-237],...(!target?[[-144,0],[0,145],[-324,0],[-515,0]]:[]),
   ...(bombs===3?[[445,-318],[600,-180],[500,-46]]:[[318,-180],[282,-64]])]:
  [[-298,0],[-147,0],[0,151],[0,-151],[145,0],
   ...(bombs===1?[[285,0],[430,0]]:overlap?[[278,151],[278,-151],[424,0],[562,0],[701,0]]:
   [[286,0],[430,151],[430,-151],[576,0],[702,0]])];
 // 重なりのときは中央の風船を先に確保済み。
 const pool=shuffle(slots.filter(([x])=>!(overlap&&x===145)));
 const need=total+bombs-objects.length-(target?0:1);
 if(mode==='open'){
  const side=pick([-151,151]);add([0,side]);
  pool.splice(pool.findIndex(([x,y])=>!x&&y===side),1)
 }
 pool.slice(0,need-(mode==='open'?1:0)).forEach(pos=>add(pos));
 if(!target){
  const safe=[];
  for(let x=110;x<=1070;x+=48)for(let y=120;y<=456;y+=42){
   const p={x,y};
   if(objects.every(o=>dist(p,o)>k*(o.bomb?213:167))&&projection(darts[0],p).across>97*k&&dist(darts[0],p)>165) safe.push(p)
  }
  objects.push({...pick(safe),bomb:false,id:objects.length,n:0})
 }
 const trials=tracks.map(shot=>{
  const hits=trace(objects,shot,k),left=objects.filter(p=>!hits.some(e=>e.id===p.id));
  if(left.length!==1||left[0].bomb||objects.length!==total+bombs)throw Error('風船の配置を確認してください');
  return {hits,survivor:left[0]}
 });
 const {hits,survivor}=trials[solution];
 survivor.n=answer;
 const numbered=shuffle(objects.filter(o=>!o.bomb&&o!==survivor));
 if(target){
  // どの矢を試しても、残る風船には互いに異なる番号を付ける。
  const survivors=new Set(trials.map(t=>t.survivor));
  numbered.sort((a,b)=>Number(survivors.has(b))-Number(survivors.has(a)))
 }
 shuffle(choices.filter(n=>n!==answer)).forEach((n,i)=>numbered[i].n=n);
 if(mode==='twoKeys'){
  // 3本の矢がそれぞれ残す3個。2個は番号だけ、または色だけが条件に一致。
  const labels=[answer,...shuffle(choices.filter(n=>n!==answer))],inks=shuffle(range(1,5));
  const others=trials.map(t=>t.survivor).filter(p=>p!==survivor);
  for(const p of numbered)p.n=0;
  survivor.n=inks[0];survivor.label=labels[0];
  others[0].n=inks[1];others[0].label=labels[0];
  others[1].n=inks[0];others[1].label=labels[1]
 }
 const sequence=predict?hits.filter(h=>objects[h.id].bomb).map(h=>h.id):[];
 // ダミーが常に正解の番号を通ると手がかりになってしまう。
 const decoy=dummy?pick(objects.filter(o=>!o.bomb&&Math.abs(o.y-y0)>50)):null;
 const ghost=decoy?{x:1180-start,y:decoy.y,dx:-flip,dy:0,length:1060}:null;
 return {mode,objects,k,darts,hits,trials,sequence,marked:[],survivor,answer,choices,firstSide,
  target,solution,ghost,cover:cfg.hide?100+st*41:0,blastRadius:blastRadius*k,popRadius:popRadius*k,
  phase:'present',selected:null,revealed:false}
}
// 上級の配置も trace だけで破裂を判定する。座標と距離を同じ倍率で縮小。
function blastPuzzle(cfg,src){
 const {mode,total,margin}=cfg,k=.72;
 const firstSide=src?1-src.firstSide:pick([0,1]),sign=firstSide?-1:1;
 const objects=[],darts=[];
 function add([x,y],bomb=false){
  const p={x:CX+x*k*sign,y:308+y*k,id:objects.length,bomb,n:0};
  objects.push(p);return p
 }
 function ignite(id,wait=0){
  darts.push({x:objects[id].x,y:490,dx:0,dy:-1,length:474,speed:.63,wait})
 }
 const branch=mode==='branch',near=mode==='near',assign=mode==='assign';
 const centers=branch?[[0,0],[-255,-124],[255,-124]]:near?[[-300,0],[0,0],[260,0]]:
  assign?[[-260,0],[0,0],[260,0]]:[[-480,0],[0,0],[480,0]];
 centers.forEach(p=>add(p,true));
 let pool=[];
 if(branch){
  // 中央から等距離の2本は同時。左右どちらを先にタップしてもよい。
  for(const side of [-1,1]){
   add([side*127,-62]);
   for(const [x,y] of [[385,-46],[255,30],[395,-190],[264,-264],[97,124]])pool.push([side*x,y])
  }
  pool.push([0,-159]);
  add([pick([-615,615]),100]);ignite(0)
 }else if(near||assign){
  // 中継点から次の爆弾の中心までの着火限界は 101 + 45。
  const d=near?popRadius+bombRadius+pick([-margin,margin]):130;
  add([-d,0]);add([130,0]);
  for(const [x] of centers)pool.push([x-73,-131],[x+73,-131],[x+73,131],[x-73,131]);
  pool.push([centers[0][0]-145,0],[405,0]);
  ignite(0)
 }else{
  for(const [x] of centers){
   add([x,146]);
   pool.push([x-144,0],[x+144,0],[x-78,-129],[x+78,-129])
  }
  if(mode==='safe')add([pick([-240,240]),pick([-165,165])]);
  if(mode==='edge'){
   for(const x of [-690,-240,240,690])add([x,pick([-192,192])])
  }
  const order=shuffle([0,1,2]);
  order.slice(0,mode==='origin'?1:3).forEach((id,i)=>ignite(id,240*i))
 }
 shuffle(pool).slice(0,total+3-objects.length).forEach(p=>add(p));
 const hits=trace(objects,darts,k),hit=id=>hits.some(h=>h.id===id);
 const balloons=objects.slice(3),left=balloons.filter(p=>!hit(p.id));
 const common={mode,objects,k,darts,hits,firstSide,blastRadius:blastRadius*k,popRadius:popRadius*k,
  marked:[],sequence:[],phase:'present',selected:null,revealed:false};
 if(branch||mode==='safe'){
  const choices=range(1,cfg.size),answer=src?.number??unusedNumber(choices);
  const survivor=left[0],rest=shuffle(balloons.filter(p=>p!==survivor));
  survivor.n=answer;
  choices.filter(n=>n!==answer).forEach((n,i)=>rest[i].n=n);
  return {...common,choices,answer,survivor,sequence:branch?[0,1,2]:[]}
 }
 // 逆算・境界・対応・端からの照合では、残りが1個とは限らない。
 balloons.forEach(p=>{p.tint=pick([0,1,2,3,4,5])});
 const tasks=[];
 if(mode==='origin')tasks.push({answer:hits.find(h=>objects[h.id].bomb).id,choices:[0,1,2]});
 if(near)tasks.push({answer:+hit(1),choices:[0,1]});
 if(assign){
  const taken=new Set();
  for(const b of objects.slice(0,3)){
   const ids=balloons.filter(p=>!taken.has(p.id)&&dist(p,b)<=common.blastRadius).map(p=>p.id);
   ids.forEach(id=>taken.add(id));
   tasks.push({bomb:b.id,ids})
  }
 }
 if(mode==='edge'){
  balloons.sort((a,b)=>a.x-b.x||a.y-b.y);
  for(const p of balloons)tasks.push({id:p.id,answer:+hit(p.id),choices:[0,1]})
 }
 return {...common,tasks,step:0,survivor:left[0]??objects[0]}
}
function balloonPicture(p,small=false){
 if(p.label==null&&p.tint==null)return balloonFace(p.n,small);
 const color=p.tint??p.n;
 let art=balloonFace(0,small);
 palette[0].forEach((c,i)=>{art=art.replaceAll(c,palette[color][i])});
 return art+(p.label?numeral(p.label,0,0,1.55,sky):'')
}
function balloonBridge(t){
 const p=t.survivor,y=HEADER+p.y,k=t.level>10?t.k:1;
 // 上級で全て割れたときは survivor が爆弾を指す。風船の代わりに星を飛ばす。
 const art=p.bomb?path(starShape(52),sun,sky,5)+spark(-51,-33,22)+spark(47,30,17):balloonPicture(p);
 return g(p.x,y,group('bridgeRise',group('bridgeDrift',g(0,0,art,k)),
  `style="--to:${-y-82*k}px"`))
}
function blastArt(t){
 const {objects,k,mode,marked,step,tasks}=t;
 const task=tasks[Math.min(step,tasks.length-1)],origin=mode==='origin',assign=mode==='assign';
 const titles={origin:'われた あとだよ ・ どの ばくだんから？',near:'しろい わが とどくと つくよ ・ つぎも つく？',
  assign:'ひかる まるの なかを ひとつずつ さわろう',edge:'はしから じゅんに ・ ひかる ふうせんは？'};
 let art=words(CX,46,titles[mode],32);
 const hit=id=>t.hits.some(h=>h.id===id);
 for(const b of objects.slice(0,3)){
  const active=b.id===task.bomb;
  art+=dot(b.x,b.y,t.blastRadius,active?'#fff08a':'#fff8ce',active?'#ff8528':'#cf933e',active?7:3,
   'fill-opacity=".55" stroke-dasharray="9 7"')
 }
 if(mode==='near')art+=dot(objects[3].x,objects[3].y,t.popRadius,'none',sky,5);
 if(!origin)art+=t.darts.map(d=>g(d.x,d.y,dart(),.57,-90)).join('');
 for(const p of objects){
  const done=marked.includes(p.id);
  const target=p.id===task.id||t.hint===2&&(assign?task.ids.includes(p.id):origin&&task.answer===p.id);
  let body=(target&&!done?dot(0,0,75,'#ffef88','#ff8216',7):'')+
   (p.bomb?bomb():balloonPicture(p));
  if(!p.bomb&&(origin||locked||done)){
   body+=hit(p.id)?line('M-36-36L36 36M36-36L-36 36','#983437',14)+
    line('M-36-36L36 36M36-36L-36 36',sky,6):dot(0,0,67,'none','#04965b',9)
  }
  if(p.bomb&&(origin||assign))body+=numeral(p.id+1,0,0,1.13,sky);
  if(origin&&p.bomb||assign&&!p.bomb&&!done)body=action('blast-'+p.id,body,p.bomb?'ばくだん':'ふうせん');
  art+=g(p.x,p.y,body,k)
 }
 if(origin||assign){
  const label=origin?'× が われた ふうせんだよ':'のこり '+task.ids.filter(id=>!marked.includes(id)).length+' こ ・ かさなっても １かい';
  art+=promptBar(label,661)
 }else{
  const labels=mode==='near'?['つかない','つく']:['のこる','われる'];
  art+=labels.map((s,i)=>action('blast-'+i,keyCap(CX+(i-.5)*365,668,321,119,words(0,0,s,35),
   (locked||t.hint===2)&&i===task.answer),s)).join('')
 }
 return belowBar(art)
}
function solveBlast(id){
 const task=q.tasks[q.step];
 state.session.touched=true;
 if(task.ids){
  if(!task.ids.includes(id)){wrong(id);return}
  if(q.marked.includes(id))return;
  q.marked.push(id);
  if(task.ids.some(i=>!q.marked.includes(i))){nextMove();return}
 }else{
  if(id!==task.answer){wrong(id);return}
  if(task.id!=null)q.marked.push(task.id)
 }
 q.hint=null;
 if(++q.step===q.tasks.length)win();else nextMove()
}
function balloonOption(t,n){
 const selected=t.selected===n,hint=t.hint===2&&t.answer===n;
 const key=box(-93,-78,186,186,24,'#79c7e5')+
  box(-90,-86,180,186,21,'#e79a21')+
  box(-90,-90,180,181,21,selected?'#ffae1d':'#ffd339',selected?'white':null,6)+
  box(-79,-79,158,159,12,'#fffefa')+g(0,-9,balloonFace(n,true),.99)+
  (hint?group('pulse',box(-94,-94,188,189,25,'none','white',9)):'');
 return g(CX+(t.choices.indexOf(n)-(t.choices.length-1)/2)*221,650,action('number-'+n,group('balloonKey',key),n+'のふうせん',
  `class="choice" data-number="${n}" data-value="${n}" aria-pressed="${selected}"`))
}
const angle=d=>Math.atan2(d.dy,d.dx)*180/pi;
function skyArt({objects,darts,phase,hits}){
  const guides=objects.filter(p=>p.bomb).map(p=>
    `<circle id="range${p.id}" cx="${p.x}" cy="${p.y}" r="${blastRadius}" fill="#fff2ae" fill-opacity=".38" stroke="#f7ae45" stroke-width="3.5" stroke-dasharray="9 11"/>`
  ).join('')+darts.map(d=>{
    const end=position(d,d.length-12);
    return `<path d="M${d.x} ${d.y}L${end.x} ${end.y}" fill="none" stroke="#559cca" stroke-dasharray="3 18" stroke-width="7"/>`;
  }).join('');
  const items=objects.map(p=>{
    const art=p.bomb?group('bomb',bomb(),`transform="scale(${objects[p.id+1].x>p.x?-1:1} 1)"`):
      group(phase==='result'?'':'sway',balloonFace(p.n),`style="--offset:${-p.id*.69}s"`);
    return g(p.x,p.y,art,1,0,`id="item${p.id}"`)
  }).join('');
  const flight=darts.map((d,i)=>g(d.x,d.y,dart(),1,angle(d),`id="dart${i}"`)).join('');
  const flashes=phase==='result'?hits.map(h=>flash(objects[h.id])).join(''):'';
  return group('guides',guides,`id="guides" opacity="${phase==='result'?.48:1}"`)+items+
    '<clipPath id="dartSky"><rect width="1180" height="549"/></clipPath>'+
    group('flight',flashes+flight,'clip-path="url(#dartSky)" pointer-events="none"')
}
const predicting=t=>t.marked.length<t.sequence.length;
const arrowColor=i=>['#0878bd','#993caa','#bc421e'][i];
function arrowBadge(i){
 return dot(0,0,26,arrowColor(i),sky,4)+numeral(i+1,0,0,.94,sky)
}
function predictionArt(t){
 const {objects,darts,k,phase,marked,target,selected}=t;
 const flying=phase==='result',ask=predicting(t),ready=phase==='answer';
 const visible=!t.cover||flying||t.hint;
 let art=objects.filter(o=>o.bomb).map(o=>
  dot(o.x,o.y,t.blastRadius,'#fff2ae','#ec952e',3.5,`id="range${o.id}" fill-opacity=".47" stroke-dasharray="9 10"`)
 ).join('');
 function trail(d,color,hidden){
  const mid=d.length*.46;
  const spans=hidden?[[0,mid-t.cover/2],[mid+t.cover/2,d.length-15]]:[[0,d.dx===0?d.y-72:d.length-15]];
  return spans.map(([a,b])=>{
   const p=position(d,a),end=position(d,b);
   return line(`M${p.x} ${p.y}L${end.x} ${end.y}`,color,6,'stroke-dasharray="3 16"')
  }).join('')
 }
 if(t.ghost&&!t.hint&&!flying)art+=trail(t.ghost,'#829ab6',false);
 darts.forEach((d,i)=>{
  if(!flying||!target||selected===i)art+=trail(d,arrowColor(i),!visible)
 });
 art+=objects.map(p=>{
  const rank=marked.indexOf(p.id);
  const guide=t.hint===2&&ask&&p.id===t.sequence[marked.length];
  let body=p.bomb?bomb():balloonPicture(p);
  if(p.bomb&&rank>=0)body+=numeral(t.mode==='branch'&&rank?2:rank+1,0,0,1.35,sky);
  if(p.bomb&&ask&&rank<0){
   const frame=dot(0,0,62,'transparent',guide?'#ff9119':sky,guide?11:5);
   body=(guide?group('pulse',frame):frame)+body;
   if(ready)body=action('fuse-'+p.id,body,'ばくだんをえらぶ',`data-bomb="${p.id}"`)
  }
  return g(p.x,p.y,body,k,0,`id="item${p.id}"`)
 }).join('');
 if(flying)art+=t.hits.map(h=>flash(objects[h.id])).join('');
 darts.forEach((d,i)=>{
  if(flying&&target&&selected!==i)return;
  const body=g(d.x,d.y,g(0,0,dart(),d.dx===0?.40:.76),1,angle(d),`id="dart${i}"`)+
   (target&&!flying?g(d.x+(t.firstSide?56:-56),d.y-42,arrowBadge(i)):'');
  art+=target&&ready&&!ask?action('shot-'+i,body,'やじるし '+(i+1)):body
 });
 if(ask){
  art+=words(CX,35,t.mode==='branch'?'じゅんに タッチ ・ どうじなら どっちからでも いいよ':'はじける じゅんに ばくだんを タッチ',32);
  art+=g(CX,650,box(-401,-63,802,126,36,'#fffdf0')+words(0,0,'ふうせんが われると となりに ひが つくよ',29))
 }else if(target){
  if(t.mode==='twoKeys')art+=g(391,44,balloonPicture(t.survivor,true),.53)+words(652,41,'この いろと ばんごうを のこそう',30);
  else art+=words(CX,36,t.answer+' ばんを のこすには どの や？',32);
  if(ready)art+=darts.map((d,i)=>{
   const hint=t.hint===2&&t.solution===i;
   const button=pad(252,146)+g(-75,0,arrowBadge(i))+g(t.firstSide?-36:99,0,dart(),.87,angle(d));
   return g(CX+(i-(darts.length-1)/2)*300,649,action('shot-'+i,(hint?group('pulse',box(-135,-82,270,168,32,'none','#fa9b15',10)):'')+button,
    'やじるし '+(i+1),`data-shot="${i}"`))
  }).join('')
 }else{
  art+=words(CX,35,t.mode==='safe'?'ぜんぶ はじけても のこるのは？':t.ghost?'やが ある みちだけ！ のこるのは？':'のこる ふうせんは どれ？',32);
  if(ready)art+=t.choices.map(n=>balloonOption(t,n)).join('')
 }
 return belowBar(art)
}
function balloonArt(t){
 if(t.tasks)return blastArt(t);
 if(t.k&&!t.revealed)return predictionArt(t);
 const p=t.survivor,art=t.revealed?
  g(p.x,p.y,group('beat',balloonPicture(p)),t.level>10?t.k:1,0,`id="item${p.id}"`):skyArt(t);
 const keys=locked||t.phase==='present'?'':t.choices.map(n=>balloonOption(t,n)).join('');
 return belowBar(art+keys)
}
function flash(p){
 const col=p.bomb?'#ff9b21':palette[p.n][0];
 const wave=dot(0,0,1,p.bomb?'#ffe857':'none',p.bomb?'#ffae22':'white',.07,'fill-opacity=".38"');
 const rays=repeat(10,i=>g(0,0,i%2?line('M0 45V66',col,10):
  spark(0,-67,17,p.bomb?'#fff263':'white'),1,i*36));
 return g(p.x,p.y,group('wave',wave)+group('rays',rays),1,0,`id="flash${p.id}" opacity="0"`)
}
function fly(){
 const {objects,darts,hits}=q;
 const duration=Math.max(...darts.map(d=>d.wait+d.length/d.speed+255),...hits.map(h=>h.ms+530));
 const nodes=darts.map((_,i)=>$('#dart'+i));
 const effects=hits.map(({id,ms})=>({p:objects[id],ms,flash:$('#flash'+id),shown:false}));
 tween(duration,t=>{
  const ms=t*duration;
  darts.forEach((d,i)=>{
   if(!nodes[i])return;
   const here=position(d,Math.max(0,ms-d.wait)*d.speed);
   nodes[i].setAttribute('transform',`translate(${here.x} ${here.y}) rotate(${angle(d)})`)
  });
  for(const f of effects){
   const age=ms-f.ms,p=f.p;
   if(age<0)continue;
   if(!f.shown){
    f.shown=true;
    $('#item'+p.id).setAttribute('visibility','hidden');
    if(p.bomb)$('#range'+p.id).setAttribute('visibility','hidden')
   }
   const radius=(p.bomb?q.blastRadius:q.popRadius)*Math.min(1,age/(p.bomb?225:150));
   f.flash.setAttribute('opacity',Math.min(1,Math.max(0,(460-age)/220)));
   f.flash.firstElementChild.setAttribute('transform',`scale(${radius})`);
   f.flash.lastElementChild.setAttribute('transform',`scale(${radius/68})`)
  }
 },()=>{
  q.phase='answer';
  const n=q.selected;q.selected=null;
  if(q.target){
   q.hits=q.trials[q.solution].hits;
   if(n===q.solution){q.revealed=true;win()}
   else wrong(n);
   return
  }
  q.revealed=true;
  if(n===q.answer)win();else retryBalloon(n,Math.min(2,q.errors))
 })
}
// 残った風船をそのまま見て選び直せる。見直し中は誤答数を増やさない。
function retryBalloon(n,stage){
 if(q.hint!==stage){
  q.hint=game().hint(q,n,stage);
  questionEvent('hint',{stage,attempt:stage});
  if(stage===1)firstMissVoice();else playVoice('encourage')
 }
 drawPuzzle();
 scene.querySelector(`[data-number="${n}"] .balloonKey`).classList.add('zuRetry')
}
function balloonAction(act){
 if(!q.k)return takeNumber(act);
 if(q.phase!=='answer')return false;
 if(q.tasks){
  if(!act.startsWith('blast-'))return false;
  solveBlast(+act.slice(6));return true
 }
 if(predicting(q)){
  if(!act.startsWith('fuse-'))return false;
  const id=+act.slice(5);
  state.session.touched=true;
  if(q.mode==='branch'&&q.marked.length===1&&id===2)q.sequence=[0,2,1];
  if(id!==q.sequence[q.marked.length])wrong(id);
  else{q.marked.push(id);q.hint=null;tone(730);save();drawPuzzle()}
  return true
 }
 if(!q.target)return takeNumber(act);
 if(!act.startsWith('shot-'))return false;
 const i=+act.slice(5);
 state.session.touched=true;q.hits=q.trials[i].hits;q.selected=i;q.phase='result';
 firstAnswer(i===q.solution);save();drawPuzzle();fly();return true
}
function chooseBalloon(n){
 if(q.revealed){
  if(n===q.answer)win();else retryBalloon(n,2);
  return
 }
 q.selected=n;q.phase='result';
 if(n!==q.answer)q.errors++;
 firstAnswer(n===q.answer);
 drawPuzzle();fly()
}
function balloonIdle(){
 if(q.phase==='result')fly();else showChoices(850);
 return stopMotion
}
function balloonPreview(){
 return line('M-82 104L146 332','#559cca',6,'stroke-dasharray="3 16"')+
  g(-84,102,dart(),.75,45)+g(-29,157,balloonFace(1),1.08)+
  g(116,92,balloonFace(2),1.03)+g(-110,300,balloonFace(3),1.03)+g(82,274,bomb(),1.08)
}
registerType('balloon',{
 title:'のこるふうせん',name:'残る風船',preview:balloonPreview,
 field:'#b6edff',bar:'#178ac2',spec:balloonSpec,generate:makePuzzle,levelFor:balloonLevel,
 draw:balloonArt,bridge:balloonBridge,hint:hintStage,idle:balloonIdle,action:balloonAction,answer:chooseBalloon,
 points:t=>[[t.survivor.x,HEADER+t.survivor.y]],
 describe(t){
  const colors=t.objects.filter(p=>!p.bomb).map(p=>balloonColors[p.tint??p.n]);
  const color=balloonColors[t.mode==='twoKeys'?t.survivor.n:t.answer]??colors[0];
  return {part:'strand',number:t.answer??colors.length,colors,color,firstSide:t.firstSide,
   ...(extendedModes.has(t.mode)?{mode:t.mode}:{}),
   total:t.k?colors.length:undefined,target:t.target,darts:t.darts.length,bombs:t.objects.filter(p=>p.bomb).length}
 }
});
}
