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

// おなじばしょ（p15）
{
const centerY=376,scrollX=191,labels=['おうち','やま','いわ'];
const columnX=(n,i)=>n===4?774+(i-1.5)*175:556+219*i;
const mapX=(n,i)=>775+(i-(n-1)/2)*Math.min(229,700/n);
// 青い岩、原型の灰色の岩、山に近い緑の岩、家に近い赤い岩。
const rockPalettes=[
 ['#3088f3','#1754a8','#a8ebff','#62c6ff','#1b83ec','#1262cf','#499fff','#abeaff','#2874e1','#3997ff','#acf0ff'],
 ['#909eae','#47566e','#e2ecf5','#b9c6d0','#7e889e','#68768d','#a6b2c2','#e1ebf4','#707f95','#93a3b4','#e2e7ed'],
 ['#27ac7a','#087455','#a2f6ce','#65d79f','#28ad83','#09876d','#3bbe86','#acf7cd','#269f73','#31ba86','#acf3ce'],
 ['#ee694c','#a43a28','#ffd698','#ff9d62','#f3553a','#d64729','#ff7753','#ffc68a','#e34b33','#ff8857','#ffd391']
];
const rockColors=[2,2,3,0];
const placeSpec=logicTable([
 ['pair',  {rows:2,kinds:2,n:[3,3,4,4,4]}],
 ['stack', {rows:3,kinds:2,n:[3,3,4,4,4]}],
 ['varied',{rows:3,kinds:3,n:[3,3,4,4,4]}],
 ['swap',  {rows:3,kinds:3,n:[3,3,4,4,4],swap:true}],
 ['brief', {rows:2,kinds:3,n:[3,3,3,4,4],ms:[3500,3050,2600,2150,1700]}],
 ['recall',{rows:3,kinds:3,n:[3,3,3,4,4],ms:[4300,3800,3300,2800,2300]}],
 ['colors',{rows:3,kinds:4,n:[3,3,3,4,4],ms:[4800,4300,3800,3300,2800]}],
 ['veil',  {rows:3,kinds:4,n:[3,3,4,4,4],ms:[4100,3600,3100,2600,2100],veil:true}],
 ['four',  {rows:4,kinds:4,n:[3,3,4,4,4],ms:[5500,4900,4300,3700,3100]}],
 ['complex',{rows:4,kinds:4,n:[3,4,4,4,4],ms:[5900,5300,4700,4100,3500],veil:true,swap:true}],
 ['hiddenSwap',{rows:4,kinds:4,n:4,ms:[4700,4300,3900,3500,3100],veil:true,swap:true}],
 ['twice', {rows:4,kinds:4,n:4,ms:[4900,4400,3900,3400,2900],swap:true}],
 ['quick', {rows:5,kinds:6,n:4,ms:[4200,3800,3400,3000,2600]}],
 ['grid',  {rows:2,kinds:4,n:[3,3,4,4,4],ms:[6200,5600,5000,4400,3800]}],
 ['rotate',{rows:2,kinds:4,n:[3,3,4,4,4],ms:[6800,6200,5600,5000,4400]}],
 ['address',{rows:3,kinds:6,n:[3,4,4,5,6],ms:[8200,7600,7000,6400,5800]}],
 ['undo',  {rows:2,kinds:4,n:[3,3,4,4,4],ms:[7200,6600,6000,5400,4800]}],
 ['changed',{rows:3,kinds:6,n:2,ms:[8100,7500,6900,6300,5700]}],
 ['counts',{rows:2,kinds:4,n:[3,3,4,4,4],ms:[7300,6700,6100,5500,4900]}],
 ['corners',{rows:3,kinds:6,n:2,changes:[2,3,4,5,6],ms:[9500,8800,8100,7400,6700]}]
]);
// 図鑑には追加分だけ仕掛けも保存する。旧データは従来の条件で照合する。
const extendedModes=new Set(range(11,20).map(l=>placeSpec(l,1).mode));
function placeLevel(lv,src){
 if(!src)return lv;
 return nearestLevel(lv,l=>{
  const a=placeSpec(l,1);
  if(src.mode)return a.mode===src.mode;
  return l<=10&&a.rows===src.number&&(!src.kinds||a.kinds===src.kinds)&&a.kinds>Math.max(...src.sequence.slice(0,src.number))
 })
}
function swapCells(values,a,b){
 const next=values.slice();
 [next[a],next[b]]=[next[b],next[a]];
 return next
}
function makeGrid({mode,rows,kinds,n,ms,changes},src){
 const pool=range(0,kinds-1),ids=range(0,rows*3-1);
 const sample=src?.sequence?.slice()??shuffle([...pool,...shuffle(pool).slice(0,ids.length-kinds)]);
 const theme=src?.theme??pick([0,1]),otherTheme=src?.otherTheme??pick([2,3]);
 const t={mode,rows,kinds,theme,otherTheme,ms,sequence:sample,sample,grid:true,phase:'present',selected:[]};
 const a=pick(ids),b=pick(ids.filter(i=>sample[i]!==sample[a]));
 if(mode==='address'){
  const choices=[sample[a],...shuffle(pool.filter(id=>id!==sample[a])).slice(0,n-1)];
  const columns=shuffledKeys(choices,sample[a],src);
  return {...t,at:a,columns,answer:columns.indexOf(sample[a])}
 }
 if(mode==='changed')return {...t,answer:[a,b],compare:swapCells(sample,a,b)};
 if(mode==='corners'){
  const corners=[0,2,6,8],others=ids.filter(i=>!corners.includes(i));
  const answer=[...shuffle(corners).slice(0,Math.ceil(changes/2)),...shuffle(others).slice(0,Math.floor(changes/2))];
  const compare=sample.map((v,i)=>answer.includes(i)?pick(pool.filter(x=>x!==v)):v);
  return {...t,corners,answer,compare}
 }
 let goal=sample.slice();
 if(mode==='rotate')goal.reverse();
 if(mode==='undo'){
  t.swap=[a,b];
  goal=swapCells(sample,a,b)
 }
 if(mode==='counts')goal=shuffle(sample);
 if(mode==='counts'&&goal.join()===sample.join())goal=swapCells(sample,a,b);
 // 1マス変更した候補は個数が必ず変わる。回転前や交換後の配置もおとりに含める。
 const choices=[goal];
 if((mode==='rotate'||mode==='undo')&&sample.join()!==goal.join())choices.push(sample);
 // 個数を比べるときは、減らす種類を毎回変えて候補の重複を防ぐ。
 const changesAt=mode==='counts'?shuffle(pool).map(id=>goal.indexOf(id)):shuffle(ids);
 for(const i of changesAt){
  if(choices.length>=n)break;
  const v=goal.slice();v[i]=pick(pool.filter(id=>id!==v[i]));
  choices.push(mode==='counts'?shuffle(v):v)
 }
 const columns=shuffledKeys(choices,goal,src);
 return {...t,columns,answer:columns.indexOf(goal)}
}
function makePlace(cfg,src){
 if(cfg.lv>=14)return makeGrid(cfg,src);
 const {mode,rows,kinds,n,swap,veil,ms,st}=cfg;
 const pool=seq(kinds,i=>i);
 const theme=src?.theme??pick([0,1]),otherTheme=src?.otherTheme??pick([2,3].filter(i=>i!==theme));
 const seen=sessionParts();
 let sample;
 for(let tries=0;tries<10;tries++){
  sample=src?src.sequence.slice(0,rows):mode==='quick'?shuffle(pool).slice(0,rows):shuffle((kinds===4?[2,3,...shuffle([0,1])]:shuffle(pool).concat(pick(pool))).slice(0,rows));
  if(src||!seen.some(p=>p.sequence.join()===sample.join()))break
 }
 const sequence=sample.slice(),before=sample.slice();
 const indicesOfRows=seq(rows,i=>i);
 const a=veil?sample.indexOf(2):pick(indicesOfRows);
 const b=pick(indicesOfRows.filter(i=>sample[i]!==sample[a]));
 if(swap)[before[a],before[b]]=[before[b],before[a]];
 let middle,firstSwap;
 if(mode==='twice'){
  middle=before.slice();
  const c=pick(indicesOfRows.filter(i=>i!==a&&i!==b));
  firstSwap=[a,c];
  [before[a],before[c]]=[before[c],before[a]]
 }
 // 色だけが違う列と区別するには、隠れる前の岩を覚える必要がある。
 const mask=veil?(st>=4?[a,b]:[a]):[];
 const columns=[];
 function add(c){
  if(columns.length<n-1&&c.join()!==sample.join()&&!columns.some(v=>v.join()===c.join()))columns.push(c)
 }
 if(kinds===4){
  const c=sample.slice(),i=c.indexOf(2);c[i]=3;add(c)
 }
 if(swap)add(before);
 if(middle)add(middle);
 // 1か所だけ違う候補と、複数箇所が違う候補。見本と完全一致する列は1つ。
 const variants=mode==='quick'?indicesOfRows.map(i=>{
  const v=sample.slice();v[i]=pick(pool.filter(id=>id!==sample[i]));return v
 }):seq(kinds**rows,index=>seq(rows,i=>Math.floor(index/kinds**i)%kinds));
 const distance=v=>v.filter((id,i)=>id!==sample[i]).length;
 const preferred=st<=2?2:1;
 shuffle(variants).sort((v,w)=>Math.abs(distance(v)-preferred)-Math.abs(distance(w)-preferred)).forEach(add);
 const indices=seq(n,i=>i).filter(i=>i!==src?.position);
 const fresh=indices.filter(i=>!seen.some(p=>p.position===i));
 const answer=pick(fresh.length?fresh:indices);
 const options=shuffle(columns);options.splice(answer,0,sample.slice());
 return {mode,rows,kinds,sequence,sample,before,...(middle?{middle,firstSwap}:{}),swap:swap?[a,b]:null,mask,theme,otherTheme,columns:options,answer,
  ms:ms??0,clue:ms?0:(5-st)*.19,phase:'present'}
}
function house() {
  const dark='#a64626';
  return box(-59,-19,118,83,5,'#ffda52','#bd6523',4)+
    box(-58,-22,116,24,2,'#ffaa32')+
    box(-61,52,122,13,4,'#ffac30','#bc6722',3)+
    box(28,-74,21,43,3,'#ef8439',dark,4)+
    box(24,-77,29,10,3,'#fff3c4',dark,3.5)+
    path('M-75-13L-5-73Q0-77 5-73L75-13Z','#ff603c','#ab3e21',4)+
    path('M-74-13L0-73L74-13Z','#ff5039')+
    line('M-56-23L-3-66','#ff9d65',6)+
    box(-78,-20,156,17,7,'#e83728','#b13624',4)+
    line('M-69-15H66','#ff7256',4)+
    dot(0,-36,12,'#fff4b3','#c03720',3)+dot(0,-36,6,'#56cbf8')+
    [-39,39].map(x=>g(x,23,box(-14,-15,28,31,4,'#75dcff','#c06c1c',3)+
      line('M0-13V13M-12 0H12','#fffcee',4))).join('')+
    path('M-16 62V28A16 16 0 0 1 16 28V62Z','#16a49f','#127574',4)+
    dot(7,42,3.5,'#fff46d')+box(-22,61,44,8,3,'#fff8c8','#cf8733',2);
}
function mountain() {
  // 山頂の雪と低い稜線は、巻物と地図で向きも大きさも共通。
  return path('M-74 60Q-84 60-76 43L-45-15Q-36-27-28-15L15 60Z','#3fbd78','#128352',4)+
    path('M-49 60Q-59 60-54 46L-4-62Q8-85 22-62L78 45Q86 60 75 60Z','#00ae7a','#057b5d',4)+
    path('M11-67L76 45Q83 58 70 58H26Z','#069572')+
    path('M-51 48L-10-40L-3-19L-25 29Q-28 40-51 48Z','#3fd486')+
    path('M-18-31L-4-62Q8-85 22-62L41-26L24-32L15-20L2-35L-10-23Z','#fffefa','#057b5d',3.5)+
    path('M12-68Q17-68 21-59L36-30L23-35L16-25Z','#b1eaf8')+
    path('M-78 57Q-65 35-45 45Q-28 21-7 45Q11 32 24 48Q39 26 55 45Q72 39 81 59Z','#5ad100','#289643',3.5);
}
function rock(colors) {
  return path('M-69 45L-61-14L-32-48L10-58L38-38L53 23L42 57L-41 61Z',colors[0],colors[1],4)+
    path('M-59-14L-31-46L8-55L-5-24L-42-5Z',colors[2])+
    path('M-42-5L-5-24L14 13L-12 49L-47 44Z',colors[3])+
    path('M-5-24L11-55L36-37L47 9L14 13Z',colors[4])+
    path('M-65 44L-41 34L-11 45L12 11L48 6L40 54L-40 59Z',colors[5])+
    line('M-46-24L-30-40L-17-43','#fff',5)+
    path('M6 55L17 16L45-6L71 11L80 47L63 62H26Z',colors[6],colors[1],4)+
    path('M18 17L45-3L68 12L53 24Z',colors[7])+
    path('M53 24L68 13L78 46L62 60L45 60Z',colors[8])+
    path('M-80 54L-72 36L-52 28L-36 40L-31 57L-40 65H-69Z',colors[9],colors[1],3.5)+
    path('M-70 37L-52 30L-39 40L-57 45Z',colors[10]);
}
function landmark(n,theme){
 return oval(0,62,81,12,'#80bd36')+(n===0?house():n===1?mountain():rock(rockPalettes[theme]))
}
function scroll(t) {
  const roll=box(-149,-32,298,64,29,'#ffca56','#b96a26',5)+
    box(-145,-29,288,41,21,'#ffe799')+
    line('M-120-19H110','#fff6c9',8)+
    oval(117,0,31,32,'#ffcd58','#b96a26',4)+
    oval(119,0,20,21,'#e49934','#bf7421',3)+
    line('M112 7C123 17 133-1 122-7C118-9 115-6 116-3','#ffe798',5);
  return g(scrollX,centerY,
    box(-132,-262,264,553,15,'#268fcc')+
    path('M-132-248H132V-116L121-103L132-97V115L125 124L132 135V248H-132V79L-122 65L-132 57V-148L-120-157L-132-168Z','#ffeaac','#ba7229',5)+
    box(-126,-247,252,27,1,'#ffce69')+
    box(-126,221,252,27,1,'#ffce69')+
    g(0,-253,roll)+group("roll",roll,'transform="translate(0 253) scale(-1 1)"')+
    (t.rows?mapStack(t,t.phase==='present'?t.before:t.phase==='middle'?t.middle:t.sample,-1):pair(t,t.sample,-1)))
}
function island() {
  const coast='M410 176Q410 103 474 103H572Q587 103 600 88Q612 75 629 75H825Q849 75 861 94H1061Q1137 94 1137 165V238Q1137 255 1152 266Q1166 279 1166 299V462Q1166 477 1150 490Q1137 501 1137 520V596Q1137 645 1086 645H969Q949 645 940 662Q930 679 908 679H717Q695 679 679 665Q665 652 645 652H485Q408 652 408 585V486Q408 465 395 453Q382 441 382 423V300Q382 281 396 268Q410 257 410 237Z';
  const ripples=[[89,44],[334,694],[516,741],[1061,45],[735,32],[1094,712],[17,515],[394,140]];
  const grass=[[485,151],[672,121],[917,142],[1089,607],[540,620],[844,638],[417,355],[1129,419]];
  return ripples.map(([x,y])=>g(x,y,line('M-30-4Q-20 7-10-4Q0 7 10-4Q20 7 30-4','#83d9ff',6))).join('')+
    g(0,29,path(coast,'#2a9cdb','#2a9cdb',9))+
    g(0,22,path(coast,'#b86a30','#996134',5))+
    g(0,10,path(coast,'#e79c42'))+
    path(coast,'#b4e84b','#80bb36',5)+
    grass.map(([x,y])=>g(x,y,path('M-10 5L-18-7L-5-2L-4-15L4-2L16-9L9 5Z','#91d236'))).join('');
}
function pair(t,values,col){
 const model=col<0,correct=model||col===t.answer,found=locked&&correct;
 const hint=!locked&&correct&&(model?t.hint:t.hint===2);
 const rim=box(-105,-213,210,426,21,model?'#d29837':'#69ae38',null,0,'class="rim"');
 const ring=hint?group('pulse',box(-104,-212,208,424,21,'none','#fff890',10)):'';
 const cells=values.map((n,row)=>{
  const art=box(-99,-99,198,198,15,'#b9ed68',null,0,'class="tile"')+
   line('M-85-91H85','#d9fa88',5)+g(0,-2,landmark(n,t.theme),1.06);
  return g(0,row?106:-106,model||col==null?art:action('place-'+col,art,`${col+1}列目、${row?'した':'うえ'}の${labels[n]}`,
   `class="choice cell${found?' correct':''}" data-col="${col}" data-row="${row}" data-value="${col}"`))
 }).join('');
 const cls=model?'model':'column placeColumn';
 return group(cls+(found?' placeFound beat':''),rim+cells+ring)
}
function mapStack(t,values,col){
 const model=col<0,correct=model||col===t.answer,found=locked&&correct;
 const height=420/t.rows,w=model?208:Math.min(207,700/t.columns.length-10);
 const hidden=model&&t.ms&&t.phase==='answer'&&!locked&&t.hint!==2;
 const hint=!locked&&correct&&(model?t.hint:t.hint===2);
 const frame=box(-w/2,-212,w,424,20,model?'#cf9237':'#64ac35',null,0,'class="rim"');
 const tiles=values.map((n,i)=>{
  const covered=hidden&&(!t.mask.length||t.mask.includes(i));
  const clue=!model&&n===t.sample[i]&&t.clue;
  const face=covered?question(0,0,.92,'#fff3b0'):mapIcon(t,n);
  const art=box(5-w/2,5-height/2,w-10,height-10,13,covered?'#8cb64b':'#c6f780',null,0,'class="tile"')+
   (clue?box(6-w/2,6-height/2,w-12,height-12,12,'#fff594',null,0,`opacity="${clue}"`):'')+
   g(0,0,face,Math.min(w-21,height-18)/171);
  return g(0,(i-(t.rows-1)/2)*height,art,1,0,model?`data-slot="${i}"`:'')
 }).join('');
 const ring=hint?group('pulse',box(-w/2,-212,w,424,21,'none','#fffb90',10)):'';
 const body=frame+tiles+ring;
 if(model)return group('model',body);
 return action('place-'+col,body,`${col+1}列目`,`class="placeColumn choice${found?' placeFound beat correct':''}" data-col="${col}" data-value="${col}"`)
}
function mapIcon(t,n){
 return landmark(n,t.kinds===6?n-2:n===3?t.otherTheme:t.theme)
}
function gridArt(t){
 const answering=t.phase==='answer',pair=!!t.compare,coords=t.mode==='address';
 const outside=t.corners&&t.answer.some(i=>t.corners.includes(i)&&!t.selected.includes(i));
 const labels={grid:'おなじ ならびは どれ？',rotate:'はんかいてん すると どれ？',address:'ひかる だんと れつの ところは？',
  undo:'わくの ２つを もどすと どれ？',changed:'いれかわった ２つを さわろう',counts:'ならびは べつでも かずが おなじ ものは？',
  corners:outside?'まず すみの ちがいを みつけよう':'つぎは すみ いがいの ちがいを さがそう'};
 let art=words(CX,43,answering||t.swap?labels[t.mode]:'よく おぼえてね',32,'#114377');
 function board(values,x,y,d,index=-1){
  const model=index<0;
  const hidden=model&&answering&&!locked&&t.hint!==2;
  const lit=!model&&!pair&&index===t.answer&&(locked||t.hint===2);
  let body=box(-1.5*d-7,-t.rows*d/2-7,3*d+14,t.rows*d+14,19,
   model?'#be7529':'#539632',lit?'#ffcf1e':sky,lit?9:4);
  body+=values.map((v,i)=>{
   const r=Math.floor(i/3),c=i%3;
   const address=coords&&answering&&(Math.floor(t.at/3)===r||t.at%3===c);
   const mark=pair&&!model&&t.selected.includes(i);
   const guide=pair&&!model&&t.hint===2&&t.answer.includes(i)&&(!outside||t.corners.includes(i));
   const rim=mark||guide||t.swap&&model&&t.swap.includes(i)||coords&&answering&&i===t.at;
   const corner=t.corners?.includes(i)&&outside;
   const fill=mark?'#9ef4d1':address||corner?'#ffea8a':model?'#ffedc4':'#dafea3';
   const tile=box(-d/2+4,-d/2+4,d-8,d-8,11,fill,rim?'#f4592b':null,6)+
    g(0,0,hidden?question(0,0,1.45,'#ac782e'):mapIcon(t,v),(d-21)/166);
   return g((c-1)*d,(r-(t.rows-1)/2)*d,pair&&!model?action('cell-'+i,tile,(r+1)+'だん '+(c+1)+'れつ'):tile)
  }).join('');
  if(coords&&model){
   body+=repeat(3,i=>numeral(i+1,(i-1)*d,-d*1.5-33,.84,'#17476f')+numeral(i+1,-d*1.5-34,(i-1)*d,.84,'#17476f'))
  }
  if(!model&&!pair)body=action('place-'+index,body,(index+1)+'ばん','class="placeColumn"');
  return g(x,y,body)
 }
 const x=pair?306:CX;
 art+=board(t.sample,x,pair?365:coords?292:235,pair?156:coords?112:137);
 if(answering){
  if(pair)art+=board(t.compare,876,365,156,0);
  else{
   const n=t.columns.length;
   art+=t.columns.map((v,i)=>{
    const x=CX+(i-(n-1)/2)*Math.min(354,1156/n);
    if(coords)return g(x,637,action('place-'+i,keyCap(0,0,161,158,g(0,0,mapIcon(t,v),.78),
     (t.hint===2||locked)&&i===t.answer),(i+1)+'ばん','class="placeColumn"'));
    return board(v,x,586,n===4?86:105,i)
   }).join('')
  }
  if(!locked)art+=g(x,pair?681:coords?507:414,action('remember',pad(223,54)+words(0,0,'もういちど',26),'見本をもう一度見る'))
 }
 return belowBar(art)
}
function mapArt(t){
 if(t.grid)return gridArt(t);
 const answering=t.phase==='answer';
 const columns=answering?t.columns.map((values,i)=>g(mapX(t.columns.length,i),centerY,mapStack(t,values,i))).join(''):'';
 const label=answering?'おなじ ならびは どれ？':t.phase==='present'&&t.swap?'いれかわるよ！':'よく おぼえてね';
 const button=answering&&t.ms&&!locked?g(scrollX,715,action('remember',pad(239,60)+words(0,0,'もういちど',28),'見本をもう一度見る')):'';
 return belowBar(scroll(t)+spark(86,117,22)+words(CX,44,label,34,'#134c80')+group('map',columns,'id="map"')+button)
}
function mapIdle(){
 if(q.phase==='answer')return;
 if(q.grid||!q.swap||q.phase==='changed'){showChoices(q.ms||750);return}
 timers.reset=setTimeout(()=>{
  const first=q.firstSwap&&q.phase==='present';
  const [a,b]=first?q.firstSwap:q.swap,h=420/q.rows;
  const nodes=[a,b].map(i=>scene.querySelector(`[data-slot="${i}"]`));
  tween(720,f=>{
   nodes.forEach((node,i)=>{
    const row=i?b:a,x=(i?-1:1)*103*Math.sin(pi*f);
    const y=(row-(q.rows-1)/2+(i?a-b:b-a)*f)*h;
    node.setAttribute('transform',`translate(${x} ${y})`)
   })
  },()=>{
   if(first){q.phase='middle';drawPuzzle();mapIdle();return}
   q.phase='changed';drawPuzzle();showChoices(q.ms||950)
  })
 },1450);
 return stopMotion
}
function placeArt(t){
 const n=t.columns.length;
 const columns=t.phase==='present'?'':t.columns.map((values,i)=>
  g(columnX(n,i),centerY,group(t.phase==='choices'?'ronriIn':'',pair(t,values,i)),n===4?.79:1)).join('');
 return belowBar(scroll(t)+spark(86,117,22)+group('map',columns,'id="map"'))
}
function placeIdle(){
 if(q.phase==='present')timers.reset=setTimeout(()=>{q.phase='choices';drawPuzzle()},390);
 showChoices(760)
}
function placePreview(){
 const t={theme:1,sample:[0,1],answer:1};
 return g(-178,34,scroll(t),.49)+g(97,218,pair(t,[0,2],null),.76)
}
registerType('place',{
 title:'おなじばしょ',name:'同じ場所',preview:placePreview,
 field:'#51b9f4',bar:'#137ead',background:()=>belowBar(island()),
 spec:placeSpec,generate:makePlace,levelFor:placeLevel,draw:t=>t.rows?mapArt(t):placeArt(t),
 hint:hintStage,idle:()=>q.rows?mapIdle():placeIdle(),
 action(act){
  if(act==='remember'&&q.phase==='answer'&&q.ms){
   q.phase='present';drawPuzzle();runIdle();return true
  }
  if(act.startsWith('cell-')&&q.phase==='answer'){
   const i=+act.slice(5);
   if(q.selected.includes(i))return true;
   const outside=q.corners&&q.answer.some(j=>q.corners.includes(j)&&!q.selected.includes(j));
   state.session.touched=true;
   if(!q.answer.includes(i)||outside&&!q.corners.includes(i))wrong(i);
   else{
    q.selected.push(i);q.hint=null;
    if(q.selected.length===q.answer.length)win();else nextMove()
   }
   return true
  }
  if(!act.startsWith('place-'))return false;
  const i=Number(act.slice(6));
  if(q.phase==='answer'&&q.columns[i]!=null)game().answer(i);
  return true
 },
 answer(i){
  state.session.touched=true;
  if(i===q.answer)return win();
  wrong(i);
  scene.querySelectorAll('.placeColumn')[i].classList.add('zuRetry')
 },
 points:t=>t.grid?[[t.compare?876:CX,HEADER+(t.compare?365:586)]]:[[(t.rows?mapX:columnX)(t.columns.length,t.answer),HEADER+centerY]],
 describe(t){
  const palette=t.kinds===6?[0,3,...rockColors]:[0,3,rockColors[t.theme],rockColors[t.otherTheme]],colors=t.sample.map(i=>palette[i]);
  return {part:'strand',number:t.sample.length,colors,color:colors[0],sequence:t.sequence,theme:t.theme,
   otherTheme:t.otherTheme,kinds:t.kinds,position:t.answer,...(extendedModes.has(t.mode)?{mode:t.mode}:{})}
 }
});
}
