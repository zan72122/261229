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

function trainSpec(lv,st){
 const [lo,hi]=[[4,6],[6,8],[7,10],[10,14],[14,20]][st-1],size=st+1;
 // L4 の3本は S1 でも固定。全探索は長い列車でも全解を表示できる本数・色数にする。
 const exact=lv===4?3:[11,13].includes(lv)||lv===15&&st>1?size:lv===8&&st>=4?3:null;
 const colors=lv===1?1:lv===2||lv===15&&st>1?2:size;
 return {lv,st,lo,hi,size,limit:exact||size,exact,colors,distinct:lv===10,
  all:lv===8||lv===15,banned:lv===5||lv===11,gaps:lv===14?2:lv===6||lv===18?1:0}
}

const carColor=[null,3,0,1,5,2,4];
const sorted=a=>a.slice().sort((a,b)=>a-b);
const carKey=a=>sorted(a).join();
function palettes(size,first=1){
 if(!size)return [[]];
 return range(first,7-size).flatMap(n=>palettes(size-1,n+1).map(a=>[n,...a]))
}

// 小さい棒から列挙して、順番だけ違う作り方は1通りと数える。
function trainSums(cfg,palette){
 const targets=new Map();
 function add(row,total,first){
  if(total>=cfg.lo&&(!cfg.exact||row.length===cfg.exact)){
   if(!targets.has(total))targets.set(total,[]);
   targets.get(total).push(row)
  }
  if(row.length===cfg.limit)return;
  for(let i=first;i<palette.length;i++){
   const v=palette[i];
   if(total+v>cfg.hi)break;
   if(!row.includes(v)&&new Set(row).size===cfg.colors)continue;
   add([...row,v],total+v,i+Number(cfg.distinct))
  }
 }
 add([],0,0);
 return targets
}

const trainPools=new Map();
function trainPool(cfg){
 const {lv,st,size,all}=cfg,key=lv+'-'+st;
 if(trainPools.has(key))return trainPools.get(key);
 const pool=[];
 for(const palette of palettes(size)){
  if(lv===2&&st===3&&palette.at(-1)!==4)continue;
  for(const ban of cfg.banned?palette:[null]){
   const usable=palette.filter(v=>v!==ban);
   for(const [target,ways] of trainSums(cfg,usable)){
    if(all&&(ways.length<2||ways.length>6))continue;
    let candidates=ways.filter(row=>row.length>=2);
    if(lv===2)candidates=candidates.filter(a=>new Set(a).size===2&&(st!==3||a.length<=3));
    if(lv===14&&st>1)candidates=candidates.filter(a=>a.length>=3);
    if(lv===16)candidates=candidates.filter(a=>new Set(a).size>1);
    if(lv===20){
     // 同じ条件で全探索した最小本数と、長い順に取る方法の一致を確認。
     const min=Math.min(...ways.map(a=>a.length));
     let left=target;
     const greedy=[];
     for(let i=0;i<target&&left;i++){
      const v=usable.findLast(v=>v<=left);
      if(!v)break;
      greedy.push(v);left-=v
     }
     if(left||greedy.length!==min||min<2||greedy[0]!==usable.at(-1))continue;
     candidates=[greedy]
    }
    if(st===4)candidates=candidates.filter(a=>usable.some(v=>!a.includes(v)&&a.some(x=>Math.abs(x-v)===1)));
    if(candidates.length)pool.push({palette,ban,target,ways,candidates})
   }
  }
 }
 trainPools.set(key,pool);
 return pool
}

function makeTrain(cfg,src){
 const {lv,st,gaps,all}=cfg,pool=trainPool(cfg);
 const same=src?pool.filter(p=>p.target===src.number):[];
 const {palette,ban,target,ways,candidates}=pick(same.length?same:pool);
 const rods=pick(candidates),route=lv===20?rods.slice():shuffle(rods);
 const fixed=Array(route.length).fill(null);
 if(gaps){
  const holes=gaps===1?[route.length-1]:[0,route.length-1];
  route.forEach((v,i)=>{if(!holes.includes(i))fixed[i]=v})
 }
 // 見本は手持ちの棒の制限を受けない。長さ合わせでは別の分割も正解。
 const model=lv===16||lv===19||lv===17||lv===2?route.slice():
  splitTotal(target,Math.max(2,Math.ceil(target/4))).flatMap(n=>n>6?[6,n-6]:[n]);
 const limit=lv===20?route.length:cfg.limit;
 let solution=route;
 if(lv===16){
  const j=route.findIndex(v=>v!==route[0]);
  solution=route.slice(j).concat(route.slice(0,j))
 }
 const solutions=all?ways.map(a=>a.slice()):[solution];
 const pair=lv===18?[route.at(-1),pick(palette.filter(n=>n!==route.at(-1)))]:null;
 const choices=lv===17?shuffledKeys([target-1,target,target+1],target,src):null;
 return {...cfg,limit,palette,ban,target,model,solutions,pair,choices,fixed,
  lanes:seq(lv===7?2:1,()=>gaps?fixed.slice():lv===17?route.slice():[]),
  active:0,found:[],phase:lv===3?'present':'answer'}
}

function axle(x,y,r){
 return g(x,y,dot(0,0,r,'#314861')+dot(0,0,r*.64,'#6a869c')+dot(0,0,r*.29,'#dcf8fe'))
}
function engine(steam=dot(-105,-118,8,'#fff9')+dot(-85,-135,12,'#fffc')){
 return line('M-25 -23H1','#34506a',10)+
  steam+
  box(-115,-96,23,42,4,'#236493',navy,3)+box(-121,-99,35,12,5,'#3b8bbc',navy,3)+
  box(-84,-85,18,27,8,gold,'#d48715',3)+box(-128,-70,103,51,15,'#2da9ed',navy,4)+
  line('M-115 -58H-66',glass,5)+box(-64,-94,54,73,6,'#218cd9',navy,4)+
  box(-72,-102,69,15,6,'#3766a4',navy,3)+box(-53,-83,32,32,6,glass,navy,3)+
  line('M-46 -66L-37 -75',sky,5)+dot(-130,-46,10,sun,'#b27122',3)+
  path('M-120 -24L-142 -5H-109L-105 -24Z','#f96850','#a04037',3)+
  box(-135,-36,131,13,6,gold,'#a35c28',3)+axle(-104,-14,14)+axle(-75,-14,14)+
  dot(-34,-22,21,'#2670a0',navy,4)+line('M-34 -37V-7M-49 -22H-19',glass,4)+dot(-34,-22,7,gold)
}
function wagon(n,u,plain=false){
 const [c,e,h]=plain?['#fff9dd','#6d8795',sky]:paints[carColor[n]];
 const w=n*u,r=Math.min(11,w*.21),d=Math.min(19,u*.25),a=Math.min(32,u*.62);
 return box(5,-31,w-10,16,6,navy)+axle(d,-r,r)+axle(w-d,-r,r)+
  box(0,-83,w,63,9,e)+box(3,-80,w-6,55,7,c)+line('M8 -74H'+(w-8),h,4)+
  repeat(n,j=>g((j+.5)*u,-51,box(-a/2,-14,a,28,6,'#39627a')+
   box(-a/2+3,-11,a-6,21,4,'#b9f0ff')+line(`M${-a*.24} -1l${a*.23} -6`,sky,3)))
}
function trainLine(rods,u){
 let x=0;
 return rods.map(n=>{
  const car=g(x,0,wagon(n,u));x+=n*u;return car
 }).join('')
}
function trainPreview(){
 return g(0,0,box(-192,212,384,216,0,'#bce996')+
  repeat(2,i=>g(-78,166+i*156,box(-150,0,510,19,8,'#637989')+
   engine()+trainLine(i?[3,2]:[2,4,2],46),.68))+
  line('M172 177V329','#1b927b',5,'stroke-dasharray="8 11"')+question(128,280,.71,navy))
}

function meadow(){
 const tree=box(-7,-59,14,66,7,'#ae7b4e')+oval(0,-70,30,51,'#65c48c')+line('M-18 -77Q-14 -101 -5 -104','#a0ed9b',6);
 return g(0,0,oval(167,125,96,14,'#fffa')+oval(165,113,56,27,'#fffa')+
  oval(953,143,79,15,'#fffa')+oval(930,129,39,23,'#fffa')+
  path('M0 203Q144 105 348 199Q482 135 677 199Q938 81 1180 184V400H0Z','#96dcab')+
  g(45,217,tree,.79)+g(1111,224,tree,1.07)+g(1161,212,tree,.68)+
  path('M0 184Q180 237 381 201T768 213T1180 185V820H0Z','#cbefa0')+
  path('M0 605Q581 550 1180 605V820H0Z','#a8e487'))
}
function layout(t){
 const u=Math.min(99,931/(t.target+Math.max(...t.palette)-1));
 const x=Math.min(1160-u*(t.target+Math.max(...t.palette)-1),CX+66-u*t.target/2);
 return {u,x,end:x+t.target*u}
}
function rail(t,y,unknown=false){
 const {u,x}=t.insight?insightLayout(t):layout(t);
 return g(x,y,box(-x,9,1180,24,8,'#4e8b6044')+
  repeat(Math.ceil(1180/u)+1,i=>box(i*u-x-13,-3,26,33,4,'#c98951','#976333',2))+
  box(-x,0,1180,21,0,'#3c5769')+box(-x,3,1180,13,0,'#86a4b5')+line('M'+(-x)+' 4h1180','#c4d5df',3)+
  repeat(Math.floor((1180-x)/u)+1,i=>{
   const border=i===0||i===t.target&&!unknown;
   return dot(u*i,10,border?9:4.5,border?gold:cream,border?sky:navy,2)
  }))
}
function trainSlots(t){
 const row=t.lanes[t.active],special=t.exact||t.lv===20;
 const n=t.limit,w=52*n;
 const marks=repeat(n,i=>{
  const v=row[i],[fill,edge]=v?paints[carColor[v]]:[special?'#ffdf81':'#d7eef4',special?'#e49b29':'#91b8c9'];
  return g((i-(n-1)/2)*52,0,box(-20,-13,40,24,6,fill,edge,3)+axle(-10,15,5)+axle(10,15,5))
 });
 let rule='';
 if(t.colors<t.size||t.distinct){
  const samples=t.distinct?t.palette:seq(t.colors,i=>[...new Set(row)][i]);
  rule=repeat(samples.length,i=>dot((i-(samples.length-1)/2)*29,0,13,
   samples[i]?paints[carColor[samples[i]]][0]:'#c1d7e1',navy,2));
  if(t.distinct)rule+=line('M-14 21H14M-14 30H14M-10 35L10 16',navy,3)
 }
 if(t.lv===16)rule=line('M-32 -10H30L20 -20M32 10H-30L-20 20',navy,6);
 if(t.lv===20)rule=path('M-30 -17L-11 -4L0 -24L12 -4L30 -17L22 17H-22Z',gold,'#c9801a',4);
 if(t.lv===17)return '';
 const extra=rule?Math.max(86,t.distinct?t.size*31+15:90):0;
 const slots=box(-w/2-37,-31,w+74,62,19,'#ffffffee',special?'#f4b743':'#71bcca',3)+
  g(-w/2-15,0,line(special?'M-9 -4H9M-9 4H9':'M9 -12L-9 -3L9 5M-9 13H9',navy,4))+g(10,0,marks);
 return g(CX+(t.all?-239:0),106,g(-extra/2,0,slots)+(rule?g(w/2+43,0,rule):''))
}
function solutionsBar(t){
 return repeat(t.solutions.length,i=>{
  const a=t.found[i],w=Math.min(124,510/t.solutions.length);
  let offset=-w*.41;
  const mini=a?a.map(n=>{
   const width=n/t.target*w*.82,x=offset;
   offset+=width;
   return box(x,-12,width,24,4,...paints[carColor[n]].slice(0,2),2)
  }).join(''):question(0,0,.45,'#7ba4b8');
  return g(858+(i-(t.solutions.length-1)/2)*w,107,box(-w/2+4,-26,w-8,52,12,sky,a?'#25a686':'#86b4c8',3)+mini)
 })
}
function remaining(t,n){
 return t.model.filter(v=>v===n).length-t.lanes[0].filter(v=>v===n).length
}
function paletteArt(t){
 const {u}=layout(t),k=Math.min(u,(1110-53*t.size)/sum(t.palette));
 let x=CX-(sum(t.palette)*k+53*t.size)/2;
 return t.palette.map(n=>{
  const w=n*k+39,cx=x+(w+14)/2;
  x+=w+14;
  const available=t.lv!==16||remaining(t,n)>0;
  const disabled=t.ban===n||t.pair&&!t.pair.includes(n)||!available;
  const tick=t.lv===16?repeat(remaining(t,n),i=>dot((i-(remaining(t,n)-1)/2)*11,-56,4,navy)):'';
  const slash=t.ban===n?line('M-35 41L35 -41',sky,17)+line('M-35 41L35 -41','#e65240',11):'';
  const button=g(cx,TY,pad(w,145,cream,'#d69348',21)+tick+g(-n*k/2,42,wagon(n,k))+slash);
  if(disabled)return g(0,0,button,1,0,t.ban===n?'opacity=".8"':'opacity=".32"');
  return action('add-'+n,t.hint===n&&!locked?group('zuRetry',button):button,'長さ'+n+'をつなぐ',`data-length="${n}"`)
 }).join('')
}

function modelArt(t){
 const {x,u,end}=layout(t);
 const hide=t.lv===3&&t.phase==='answer'&&!locked;
 if(hide)return rail(t,271,true)+g(x,271,engine())+
  action('remember',keyCap(CX,219,163,94,g(0,0,icons.rotate,1.8)),'もう一度見る');
 if([9,13].includes(t.lv)){
  const cut=Math.ceil(t.model.length/2),a=t.model.slice(0,cut),b=t.model.slice(cut),join=x+sum(a)*u;
  return rail(t,237,true)+rail(t,370)+g(x,237,engine()+trainLine(a,u))+
   g(join,370,trainLine(b,u))+line(`M${join} 243V375`,'#319577',4,'stroke-dasharray="7 10"')+
   g(x-57,319,dot(0,0,28,sky)+line('M-14 0H14M0 -14V14','#319577',7))
 }
 const y=t.lv===7?237:271;
 const art=trainLine(t.model,u);
 const sample=t.lv===12?g(x,y,art)+g(end,y,`<g transform="scale(-1 1)">${engine()}</g>`):g(x,y,engine()+art);
 return rail(t,y)+sample
}

function guideLine(x,top,bottom,ok){
 return line(`M${x} ${top}V${bottom}`,ok?'#ff9522':'#409d77',ok?7:4,ok?'':'stroke-dasharray="8 10"')
}
function playerArt(t,lane,y){
 const {x,u,end}=layout(t),row=t.lanes[lane],selected=lane===t.active;
 const hidden=t.phase==='answer'&&t.lv===3&&!locked,done=sum(row)===t.target;
 const start=[9,13].includes(t.lv)?370:t.lv===7?237:271;
 let art=rail(t,y,hidden)+g(x,y,engine());
 if(!hidden){
  art+=guideLine(x,start+10,y+10,locked)+guideLine(end,start+10,y+10,locked);
  if(!t.gaps)art+=box(x,y-83,t.target*u,63,10,'#ffffed78',selected?'#52ab88':'#7bb490',3,'stroke-dasharray="11 9"')
 }
 if(t.lv===7){
  const lamp=dot(0,0,28,done?'#20bc81':selected?gold:'#91acb9',sky,5)+
   (done?line('M-13 -1L-3 10L14 -12',sky,6):g(-1,0,icons.play,.48));
  art+=action('lane-'+lane,box(x-168,y-91,t.target*u+175,109,20,'transparent')+g(x-190,y-40,lamp),'列車を選ぶ')
 }
 if(t.lv===19){
  let cursor=x;
  for(const n of t.model){
   cursor+=n*u;
   art+=guideLine(cursor,start+10,y+10,locked)
  }
 }
 let cursor=x;
 for(let i=0;i<row.length;i++){
  const n=row[i],w=(n||t.solutions[0][i])*u;
  if(!n){
   const active=i===row.indexOf(null);
   art+=g(cursor,y,box(1,-85,w-2,68,10,active?cream:'#ffffff90',active?'#ec951b':'#58ae88',4,'stroke-dasharray="10 8"')+
    question(w/2,-51,Math.min(.7,w/67),active?'#ee982e':'#75ac96'))
  }else{
   const fixed=t.gaps&&t.fixed[i]!=null;
   const car=g(cursor,y,wagon(n,u)+box(0,-92,w,96,7,'transparent'));
   art+=fixed?car:action('cut-'+lane+'-'+i,car,'ここからもどす')
  }
  cursor+=w
 }
 if(selected&&t.hint!=null&&!locked){
  const n=t.hint,offset=t.gaps?sum(t.solutions[0].slice(0,row.indexOf(null))):sum(row);
  art+=g(x+offset*u,y,group('zuRetry',group('zuReturn',wagon(n,u))),1,0,'pointer-events="none"')
 }
 if(done)art+=g(end,y+9,path(starShape(29),sun,sky,4));
 return art
}

function guessModel(t){
 const {x,u,end}=layout(t);
 const train=rail(t,715,!locked)+g(x,715,engine()+trainLine(t.model,u));
 if(locked)return train+rail(t,286)+g(x,286,engine()+trainLine(t.model,u))+
  guideLine(x,296,725,true)+guideLine(end,296,725,true);
 return train+t.choices.map((n,i)=>{
  const y=184+i*148;
  const card=box(x-62,y-102,(t.target+1)*u+89,129,23,cream,'#edb543',4)+
   question(x-33,y-47,.6,navy)+g(x,y,wagon(n,u,true));
  return action('guess-'+n,n===t.hint?group('zuRetry',card):card,'見本の長さ'+n)
 }).join('')
}

const laneHeights=t=>t.lv===7?[391,550]:t.lv===17?[715]:[507];
function trainArt(t){
 if(t.lv===17)return guessModel(t);
 const lanes=laneHeights(t);
 return trainSlots(t)+(t.all?solutionsBar(t):'')+modelArt(t)+
  lanes.map((y,i)=>playerArt(t,i,y)).join('')+
  (t.phase==='answer'?paletteArt(t):'')
}

function trainBridge(t){
 const {x,u,end}=t.insight?insightLayout(t):layout(t);
 // 上級は右端の機関車から順に連結。通常の客車は左からの並びを保つ。
 const rows=t.insight?[t.placed.slice().reverse()]:t.lanes;
 const heights=t.insight?[286]:laneHeights(t);
 const steam=g(-104,-110,repeat(3,i=>group('bridgePuff',
  dot(0,0,15+i*4,sky)+dot(13,0,10+i*3,sky),`style="animation-delay:${i*150}ms"`)));
 const front=`<g transform="scale(-1 1)">${engine(steam)}</g>`;
 return rows.map((row,i)=>{
  const y=heights[i],cars=g(x-144,y,trainLine(row,u))+g(end-144,y,front);
  return group('bridgeTrack',rail(t,y,true))+
   group('bridgeDepart',cars,`style="--to:${1180-x+150}px"`)
 }).join('')
}

function addCar(n){
 const t=q,row=t.lanes[t.active],next=row.slice();
 if(t.phase!=='answer'||!t.palette.includes(n)||n===t.ban||t.pair&&!t.pair.includes(n))return;
 if(t.lv===16&&!remaining(t,n))return;
 if(t.gaps)next[next.indexOf(null)]=n;
 else next.push(n);
 const total=sum(next),done=total===t.target;
 const tooMany=new Set(next).size>t.colors||t.distinct&&row.includes(n);
 const wrongGap=t.gaps&&t.solutions[0][row.indexOf(null)]!==n;
 const mismatch=t.lv===19&&t.model[row.length]!==n;
 const sameOrder=t.lv===16&&done&&next.join()===t.model.join();
 const known=t.all&&done&&t.found.some(a=>carKey(a)===carKey(next));
 if(total>t.target||tooMany||wrongGap||mismatch||sameOrder||known||
    !done&&!t.gaps&&next.length>=t.limit||done&&t.exact&&next.length!==t.exact){
  wrong(n);return
 }
 t.hint=null;t.lanes[t.active]=next;
 if(!done){nextMove();return}
 if(t.all){
  t.found.push(next);
  if(t.found.length<t.solutions.length){t.lanes[0]=[];nextMove();return}
 }
 if(t.lv===7&&sum(t.lanes[1-t.active])!==t.target){
  t.active=1-t.active;nextMove();return
 }
 win()
}

function trainAction(act){
 if(act==='remember'){
  q.phase='present';q.hint=null;touchSave();runIdle();return true
 }
 if(q.phase!=='answer'||locked)return false;
 const [what,a,b]=act.split('-');
 if(!['cut','lane','guess','add'].includes(what))return false;
 state.session.touched=true;
 const v=Number(a);
 if(what==='guess'){
  if(v===q.target)win();else wrong(v)
 }else if(what==='add')addCar(v);
 else{
  if(what==='cut'){
   const row=q.lanes[v];
   if(q.gaps)for(let i=Number(b);i<row.length;i++)row[i]=q.fixed[i];
   else row.splice(Number(b))
  }
  if(sum(q.lanes[v])<q.target)q.active=v;
  q.hint=null;nextMove()
 }
 return true
}
function trainIdle(){
 if(q.phase==='present')timers.idle=setTimeout(()=>{q.phase='answer';save();drawPuzzle()},2200-170*q.st)
}

// Lv16～。順列を除いた全解と、残りに入る最長の車両を選ぶ手順を別々に調べる。
let insightCount=0,pairedRoute=null;
// 候補に対応するペアは確定時だけ採用する。Symbol は保存 JSON に含まれない。
const routePair=Symbol('routePair');
function insightRoutes(maxCars){
 const pairs=[];
 for(const palette of palettes(3)){
  if(palette.at(-1)>5)continue;
  const sums=trainSums({lo:4,hi:9,limit:maxCars,colors:3,distinct:false},palette);
  const routes=[];
  for(const [target,solutions] of sums){
   if(target<=palette.at(-1))continue;
   let left=target;
   for(let i=0;i<maxCars&&left;i++){
    const next=palette.findLast(n=>n<=left);
    if(!next)break;
    left-=next
   }
   routes.push({palette,target,maxCars,solutions,greedyOk:left===0})
  }
  for(const normal of routes.filter(r=>r.greedyOk&&r.solutions.length)){
   for(const trap of routes.filter(r=>!r.greedyOk&&r.solutions.length===1)){
    if(Math.abs(normal.target-trap.target)<=2)pairs.push({normal,trap})
   }
  }
 }
 return pairs
}
function generateInsightTrain(lv,st){
 const maxCars=st>=4?3:2,kind=insightCount%2?'trap':'normal';
 let pair=pairedRoute;
 if(kind==='normal'||pair?.trap.maxCars!==maxCars){
  const pairs=insightRoutes(maxCars);
  if(!insightCount&&maxCars===2){
   pair=pairs.find(({normal,trap})=>normal.palette.join()==='1,3,4'&&normal.target===7&&trap.target===6);
   if(!pair)throw Error('れっしゃの典型例を検証できません')
  }else pair=pick(pairs)
 }
 const route=pair[kind];
 return {insight:true,kind,lv,st,...route,palette:route.palette.slice(),placed:[],failed:null,phase:'answer',[routePair]:pair}
}
function onShow(t,{replay,resumed}={}){
 if(!t.insight||replay||resumed)return;
 if(t.kind==='normal')pairedRoute=t[routePair];
 insightCount++;
}
(window.__V12__??={}).trains={generate:generateInsightTrain};

// 最大長をつないで行き過ぎても、車止めまで画面内に収める。
function insightLayout(t){
 const longest=t.maxCars*t.palette.at(-1);
 const u=Math.floor(Math.min(85,942/sum(t.palette),942/longest));
 const x=Math.min(1130-longest*u,CX-t.target*u/2);
 return {x,u,end:x+t.target*u}
}
function station(){
 return box(23,-117,146,117,7,'#ffdf94',brown,4)+box(23,-28,146,25,0,'#f19861')+
  path('M10 -112L35 -155H157L182 -112Z','#1aaba7','#147787',4)+
  line('M31 -120L47 -146M160 -120L146 -146','#8de8cc',6)+box(9,-117,174,14,7,'#20c6bc','#147787',4)+
  dot(96,-133,30,cream,navy,5)+line('M96 -151V-133L109 -126',navy,5)+dot(96,-133,4,navy)+
  doorway(96,0,2.08)+windowPane(47,-64,16)+windowPane(145,-64,16)+
  line('M0 43V-189',navy,8)+line('M0 43V-189',sky,2)+
  path('M3 -188Q19 -201 35 -189T66 -189V-148Q51 -136 35 -148T3 -148Z','#ff5e5b','#b53c53',3)+
  g(28,-171,path(starShape(14),sun,cream,2))+dot(0,-194,8,gold,brown,3)
}
function insightTrainArt(t){
 const {x,u,end}=insightLayout(t),ran=t.failed||locked,total=ran?sum(t.placed):0,stop=x+total*u;
 const railY=286;
 const track=repeat(29,i=>box(42*i-10,railY-3,23,34,4,'#c98951','#976333',2))+
  box(0,railY,1180,22,0,navy)+box(0,railY+4,1180,14,0,'#91adbf')+line('M0 290H1180','#d5edf9',3);
 const units=repeat(Math.max(t.target,total),i=>{
  const gap=t.failed&&i>=Math.min(t.target,total);
  return g(x+i*u,330,box(2,0,u-4,55,9,cream,'#ae7845',3)+
   (gap?group('pulse',box(2,0,u-4,55,9,'#fff45e','#fc812b',6)):''))
 });
 let offset=0;
 const coupled=ran?t.placed.map((n,i)=>{
  offset+=n*u;
  return action('detach-'+i,g(-144-offset,0,wagon(n,u)+box(0,-90,n*u,94,4,'transparent')),'はずす')
 }).join(''):'';
 const train=g(stop,railY,group('departure',coupled+'<g transform="translate(-144 0) scale(-1 1)">'+engine()+'</g>'));
 const bumper=t.failed==='over'?g(stop,railY,
  path('M4 0V-44L36 0Z',gold,navy,4)+box(0,-68,14,63,5,'#ff5a52',brown,3)+
  line('M-7 -92L-22 -114M6 -98V-129M21 -92L38 -113','#ff8325',8)):'';
 const width=t.maxCars===2?454:344;
 const slots=repeat(t.maxCars,i=>{
  const n=t.placed[i],cx=CX+((t.maxCars-1)/2-i)*(width+24);
  const frame=box(-width/2,-59,width,118,21,'#edfff4','#589b89',4,'stroke-dasharray="11 9"');
  const art=n?action('detach-'+i,frame+g(-n*u/2,42,wagon(n,u)),'はずす','data-car="'+i+'"'):
   frame+line('M-61 11H61M-14 -19H14M0 -33V-5','#9bcbbd',9)+dot(-39,26,10,'#9bcbbd')+dot(39,26,10,'#9bcbbd');
  return g(cx,472,art)
 });
 let cursor=CX-(sum(t.palette)*u+3*40+2*24)/2;
 const palette=t.palette.map(n=>{
  const w=n*u+40,cx=cursor+w/2;
  cursor+=w+24;
  return action('add-'+n,keyCap(cx,615,w,114,g(-n*u/2,42,wagon(n,u)),false,sky,'#509d92'),
   n+'ます','data-length="'+n+'"')
 }).join('');
 const run=keyCap(CX,743,302,80,g(-106,0,icons.play,.57)+words(19,0,'しゅっぱつ',36,sky),false,'#147f88','#135c72');
 return g(end,railY,station())+track+units+train+bumper+slots+palette+
  (t.placed.length?action('depart',run,'しゅっぱつ'):g(0,0,run,1,0,'opacity=".58"'))
}
function insightTrainAction(act){
 const [what,value]=act.split('-'),n=Number(value);
 if(what==='depart'){
  if(!q.placed.length)return true;
  const total=sum(q.placed),distance=total*insightLayout(q).u;
  if(total===q.target)win();
  else{
   q.failed=total<q.target?'short':'over';
   firstAnswer(false);touchSave()
  }
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   $('#puzzle .departure').animate([{transform:'translateX(-'+distance+'px)'},{transform:'none'}],
    {duration:550,easing:q.failed==='over'?'ease-in':'ease-in-out'})
  }
  return true
 }
 if(what==='add'){
  if(!q.palette.includes(n)||q.placed.length>=q.maxCars)return true;
  q.placed.push(n)
 }else if(what==='detach')q.placed.splice(n,1);
 else return false;
 q.failed=null;touchSave();return true
}

registerType('trains',{
 title:'おなじながさのれっしゃ',name:'同じ長さの列車',preview:trainPreview,
 spec:trainSpec,onShow,generate:(cfg,src)=>cfg.lv>=16?generateInsightTrain(cfg.lv,cfg.st):makeTrain(cfg,src),
 draw:t=>t.insight?insightTrainArt(t):trainArt(t),bridge:trainBridge,
 action:act=>q.insight?insightTrainAction(act):trainAction(act),
 answer:n=>q.insight?insightTrainAction('add-'+n):addCar(n),idle:trainIdle,
 field:'#b0e9f6',bar:'#207493',background:meadow,hint:(t,i)=>i,
 points:t=>t.insight?[[insightLayout(t).end,193],[CX,462]]:[[layout(t).end,t.lv===17?715:507],[layout(t).x,272]],
 describe(t){
  if(t.insight)return gemPart(t.target);
  const rods=t.lanes.flat().filter(Boolean);
  return {part:'gem',number:t.target,color:carColor[rods[0]||t.solutions[0][0]],
   colors:rods.map(n=>carColor[n]),position:t.choices?.indexOf(t.target)}
 }
});
