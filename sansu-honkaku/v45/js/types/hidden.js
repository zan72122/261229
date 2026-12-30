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

// 最初の個数、出入りの回数、変化量の上限、選択肢数。
function hiddenSpec(lv,st){
 const [lo,hi,min,max,amount,size]=[
  [3,5,1,1,1,3],[4,6,2,2,1,3],[5,7,2,2,2,3],[6,10,3,4,3,4],[8,12,5,5,3,4]
 ][st-1];
 const required=lv===10?3:[4,7,12,13,14,16,17].includes(lv)?2:1;
 return {lv,st,lo,hi,min:lv===11?4:Math.max(required,min),max:lv===11?4:Math.max(required,max),
  amount,size,mixed:[7,10,11].includes(lv),reverse:lv===8||lv===17,again:st<5&&lv<6}
}

// 種類ごとに残数を更新し、空になる取り出しは候補にしない。
function boxRun(cfg,n,start){
 const {lv,amount,mixed}=cfg;
 const split=mixed?pick(range(1,start-1)):0;
 const initial=mixed?[split,start-split]:[start],end=initial.slice();
 const order=mixed?shuffle([0,1]):[0];
 const moves=seq(n,i=>{
  const kind=order[i%order.length],now=end[kind];
  const max=pick(range(1,amount));
  let d=now>1&&pick([true,false])?-Math.min(now-1,max):max;
  if(lv===1)d=1;
  if(lv===2)d=2;
  if(lv===3&&!i)d=-max;
  if(lv===4&&i%2===1&&now>1)d=-Math.min(now-1,max);
  if(lv===5)d=Math.max(2-now,d);
  if(lv===5&&!d)d=1;
  if(lv===13&&i<2)d=i===0?2:-3;
  if(lv===16&&i<2)d=i===0?1:-1;
  if(lv===18)d=now>=3&&pick([true,false])?-2:2;
  if(lv===20&&i===n-1&&now+d===10)d=now===9?-1:1;
  end[kind]+=d;
  return {kind,d}
 });
 return {initial,moves,end}
}

function hiddenOptions(answer,cfg,src){
 const {st,size,lv}=cfg;
 const options=[answer];
 function add(v){if(v>0&&!options.includes(v)&&options.length<size)options.push(v)}
 // 先に絞る問題でも、絞った後に少なくとも2つの候補を残す。
 if(lv===20){
  add(answer<10?11:9);
  add(answer===9?8:answer+1)
 }
 if(lv===18)add(answer+2);
 if(st===3){add(answer-1);add(answer+1)}
 const gap=st===1?3:2;
 shuffle([-1,1,-gap,gap]).forEach(d=>add(answer+d));
 for(let i=1;options.length<size;i++)add(answer+i);
 return shuffledKeys(options,answer,src)
}

function makeHidden(cfg,src){
 const {lv,st,lo,hi,mixed,reverse,again}=cfg;
 const n=pick(range(cfg.min,cfg.max));
 // 再出題では同じおもちゃを使い、可能なら前回と同じ着地数になる別の出入りを探す。
 const toy=src?.color??pick([0,1,2,3,4,5]);
 const toys=[toy,(toy+1)%6];
 function runs(){
  const a=boxRun(cfg,n,pick(range(lo,hi)));
  if(lv===15)return [a,boxRun(cfg,n,pick(range(lo,hi)))];
  if(lv!==16)return [a];
  // +1,−1 の順だけを交換しても、初期値は3以上、2手目以降の残数は全く同じ。
  const [first,second,...rest]=a.moves;
  return [a,{...a,moves:[second,first,...rest]}]
 }
 const total=rs=>sum(rs[0].end)+(lv===15?sum(rs[1].end):0);
 let boxes=runs();
 for(let i=0;src&&i<12&&total(boxes)!==src.number;i++)boxes=runs();
 const final=total(boxes),gap=pick(range(1,st+1));
 const answers=reverse?boxes[0].initial:lv===9?[gap]:lv===15?boxes.map(b=>b.end[0]):boxes[0].end;
 const options=answers.map(a=>hiddenOptions(a,cfg,src));
 return {lv,st,toys,boxes,mixed,reverse,again,n,final,goal:lv===9?final+gap:null,
  answers,options,answer:answers[0],choices:options[0],index:0,phase:'start',step:0,paired:0,
  filter:lv===18?answers[0]%2:lv===20?Number(answers[0]>10):null}
}

function toyArt(id){
 const [c,e,hi]=paints[id];
 return id%2===0?
  dot(0,0,25,c,e,2.5)+path('M-21 5Q-5 26 20 7Q2 35 -21 5',e)+
   line('M-16 -7Q-13 -15 -6 -16',sky,5)+dot(2,-17,2.7,hi):
  box(-23,-23,46,47,9,e,e,2)+box(-23,-23,46,41,9,c,e,2)+
   line('M-15 -8V-12Q-15 -16 -11 -16H4',hi,5)+dot(12,-16,2.5,sky)
}

// 箱の中・選択肢・最初のマットは同じ数え方で並べる。
function toyGrid(items,w,h,maxPitch=68,cols=5){
 const rows=Math.ceil(items.length/cols),pitch=Math.min(maxPitch,w/Math.min(items.length,cols),h/rows);
 return items.map((id,i)=>{
  const [x,y]=gridPoint(i,items.length,cols,0,0,pitch,pitch);
  return g(x,y,toyArt(id),pitch/63)
 }).join('')
}
function contents(t,b,at){
 const run=t.boxes[b],nums=run.initial.slice();
 run.moves.slice(0,at).forEach(({d,kind})=>nums[kind]+=d);
 return nums.flatMap((n,i)=>Array(n).fill(t.toys[t.lv===15?b:i]))
}
function chest(inner,front,open,b=0){
 const face=b?'#a184f6':'#32d3ca',edge=b?'#634ab3':'#137990',shade=b?'#8360da':'#10a5b6';
 const lid=box(-211,-20,422,58,18,face,edge,6)+box(-200,-13,400,20,9,'#ffffff62')+
  line('M-180 26H180',shade,6);
 const back=box(-197,-147,394,153,24,shade,edge,6)+box(-182,-133,364,122,15,edge);
 const badge=path(starShape(68),'#ffcf30','#fff3a7',7)+path(starShape(68),'none','#ed9824',3);
 return oval(0,178,221,23,'#a060302f')+
  group('hnBack',back,`transform="scale(1 ${open?1:0})"`)+
  box(-194,-13,388,65,18,'#18516b',edge,6)+inner+
  mirror(box(122,144,52,40,10,shade,edge,5))+
  box(-193,19,386,150,24,face,edge,6)+line('M-176 48V127Q-176 152 -150 152H150Q176 152 176 127V48',shade,7)+
  mirror(path('M140 169Q140 122 193 122V144Q193 169 167 169Z',gold,'#c88027',4))+
  group('hnLid',lid,`transform="scale(1 ${open?0:1})"`)+g(0,92,front||badge)
}
function hiddenPreview(){
 return g(0,246,chest('',question(0,0,1.1,sky),true),.81)+
  g(-83,113,toyArt(0),1.26)+g(2,69,toyArt(0),1.26)+g(80,146,toyArt(0),1.26)+
  spark(-125,53,18)+spark(131,102,21)
}
function boxX(t,b){return t.boxes.length===1?CX:b?804:376}
function trayOffset(t,b,incoming){
 return t.boxes.length===2?(b?263:-263):incoming?-410:410
}
function baseScale(t){return t.boxes.length===1?1:.78}
function recordX(t,b,i){
 return (t.boxes.length===1?CX:b?884:296)+(i-(t.n-1)/2)*(t.boxes.length===1?174:107)
}
function sign(d,k=1){
 return g(0,0,dot(0,0,22,d>0?'#109d79':'#ef663f')+line('M-11 0H11'+(d>0?'M0 -11V11':''),sky,6),k)
}
function records(t,b,at){
 const twin=t.boxes.length>1,w=twin?100:158;
 return t.boxes[b].moves.slice(0,at).map(({kind,d},i)=>{
  const id=t.toys[t.lv===15?b:kind];
  const active=t.phase==='pair'&&i===t.paired;
  const art=box(-w/2,-35,w,70,17,t.lv===12&&!i?'#ecd7a5':'#fffdf5',active?'#0a82c8':b?'#9873e0':'#d79940',active?6:3)+
   g(-w*.34,0,sign(d,twin?.59:.82))+g(w*.13,0,toyGrid(Array(Math.abs(d)).fill(id),w*.68,58,47));
  return g(recordX(t,b,i),112,active?action('pair',group('pulse',art),'ひとつずつ合わせる'):art)
 }).join('')
}
function arrowArt(incoming){
 const d=incoming?'M-76 39Q-38 -26 73 -22M41 -51L73 -22L42 9':'M-73 -22Q38 -26 76 39M39 28L76 39L83 0';
 return line(d,sky,24)+line(d,incoming?'#12ae83':'#eb7142',14)
}
function hiddenBox(t,b){
 const run=t.boxes[b],x=boxX(t,b),k=baseScale(t),twin=k!==1;
 const at=t.lv===15?Math.floor((t.step+1-b)/2):t.step;
 const packing=t.phase==='start'&&!t.reverse&&t.lv!==12;
 const move=t.phase==='move'&&(t.lv!==15||b===t.step%2)?run.moves[at]:null;
 const show=t.phase==='peek'||locked||t.reverse&&t.phase==='answer';
 const items=contents(t,b,at);
 const id=t.toys[t.lv===15?b:t.index];
 let art=records(t,b,at),inside='',front='',over='';
 if(t.lv===4)art+=repeat(Math.floor(at/2),j=>g(recordX(t,b,j*2)+87,155,line('M-163 0V10H163V0','#d79940',4)));
 if(t.lv===12&&at>0)art+=line('M'+(recordX(t,b,0)+87)+' 75V148',navy,3,'stroke-dasharray="5 8"');
 if(show)inside=g(0,-68,group('ronriIn',toyGrid(items,355,152,65,Math.max(5,Math.ceil(items.length/3)))));
 if(packing){
  const width=twin?360:860;
  art+=g(x,666,box(-width/2-23,-98,width+46,196,53,'#fff7c9','#f4bf53',5));
  over=g(x,666,toyGrid(items,width,189,81,twin?6:items.length>10?6:items.length),1,0,`id="mat${b}"`);
  inside=group('hnDrop','','id="drop'+b+'"')
 }
 if(move){
  const {d,kind}=move,plus=d>0,dx=trayOffset(t,b,plus);
  const toys=toyGrid(Array(Math.abs(d)).fill(t.toys[t.lv===15?b:kind]),197,80,67);
  art+=g(x+dx,441,oval(0,19,107,26,sky,plus?'#17b690':'#f47b59',5)+
   g(0,-124,plus===(dx<0)?arrowArt(plus):`<g transform="scale(-1 1)">${arrowArt(plus)}</g>`,.9)+g(0,61,sign(d,.91))+
   (plus?g(0,-17,toys,1,0,'opacity=".29"'):''));
  inside=g(plus?dx/k:0,(plus?84:56)/k,toys,1/k,0,`id="flight${b}"`)
 }
 if(t.lv===5&&!packing&&!locked){
  front=box(-117,-38,234,76,19,'#125675','#f6fbdb',5)+
   g(-28,0,toyGrid(items.slice(0,Math.min(3,items.length-1)),158,64,51))+question(83,0,.64,sky)
 }else if(t.phase==='answer'||t.phase==='filter'||t.reverse&&t.phase==='start'||t.lv===12&&t.phase==='start'){
  const answered=t.lv===15&&b<t.index;
  const ask=t.lv!==15||t.index===b;
  if(answered)front=numeral(run.end[0],0,0,1.9,sky);
  else if(ask&&!locked&&!t.reverse&&!t.goal)front=(t.mixed?g(-43,0,toyArt(id),1.25):'')+question(t.mixed?31:0,0,1.15,sky);
  else if(!show&&t.phase==='start')front=question(0,0,1.15,sky)
 }
 if(t.lv===15&&t.phase==='answer'&&b===t.index&&!locked)art+=g(x,228,group('bob',path('M-31 -15H31L0 21Z',gold,sky,5)));
 return art+g(x,340,chest(inside,front,packing||show,b),k,0,`id="chest${b}"`)+over
}

// L19 の各記録を順にタップすると、入った物を追加し、出た物には斜線を引く。
function matching(t){
 const run=t.boxes[0],slots=run.initial[0]+sum(run.moves.map(m=>Math.max(0,m.d)));
 const step=Math.min(68,1050/slots),x=i=>CX+(i-(slots-1)/2)*step;
 const removed=new Set(),live=range(0,run.initial[0]-1);
 let count=live.length,links='';
 run.moves.slice(0,t.paired).forEach(({d},i)=>{
  for(let j=0;j<Math.abs(d);j++){
   const index=d>0?count++:live.pop();
   if(d>0)live.push(index);else removed.add(index);
   links+=line(`M${recordX(t,0,i)+22+(j-(Math.abs(d)-1)/2)*34} 148 L${x(index)} 362`,d>0?'#0ca582':'#e77251',4)
  }
 });
 return links+repeat(count,i=>g(x(i),393,toyArt(t.toys[0])+(removed.has(i)?line('M-23 23L23 -23',sky,11)+line('M-23 23L23 -23','#e45536',6):''),step/62))
}
function retry(t,i,art){
 return !locked&&t.hint===i?group('zuRetry',art):art
}
function hiddenKeys(t){
 const answer=t.answer,id=t.toys[t.index],options=t.choices,w=options.length===4?247:286;
 const pitch=w+27;
 return options.map((a,i)=>{
  const yes=locked&&a===answer;
  const face=keyCap(CX+(i-(options.length-1)/2)*pitch,TY,w,184,
   toyGrid(Array(a).fill(id),w-22,164,60,Math.min(6,Math.max(3,Math.ceil(a/3)))),
   false,yes?'#d9ffe5':sky,yes?'#19a478':'#e5a239');
  return action('number-'+a,retry(t,a,face),String(a),`data-value="${a}" class="choice${yes?' correct':''}"`)
 }).join('')
}
function filterKeys(t){
 const pool=t.choices.map((a,i)=>g(CX+(i-(t.choices.length-1)/2)*101,229,
  box(-43,-33,86,66,16,cream,'#edb453',3)+numeral(a,0,0,1.1,navy))).join('');
 return pool+repeat(2,i=>{
  const symbol=i?'M-20 -25L20 0L-20 25':'M20 -25L-20 0L20 25';
  const face=t.lv===20?
   question(-87,0,.82,navy)+line(symbol,navy,10)+numeral(10,85,0,1.8,navy):
   repeat(2,j=>g((j-.5)*134,0,box(-61,-40,122,80,30,'#e4f6ff','#6daace',4)+
    toyGrid(Array(i&&j?1:2).fill(t.toys[0]),114,71)));
  return action('filter-'+i,retry(t,i,keyCap(CX+(i-.5)*397,TY,348,146,face)),t.lv===20?(i?'10より多い':'10より少ない'):(i?'あまりがある':'ふたりずつ'))
 })
}
function hiddenArt(t){
 if(t.phase==='pair')return records(t,0,t.n)+matching(t);
 let art=t.boxes.map((_,b)=>hiddenBox(t,b)).join('');
 if(t.lv===16)art+=line('M565 373H615M565 396H615',navy,9);
 if(t.phase==='wait'){
  const eye=path('M-49 0Q0 -62 49 0Q0 62 -49 0Z',sky,navy,5)+dot(0,0,21,navy)+dot(-6,-7,7,sky);
  return art+action('peek',keyCap(446,TY,196,128,eye+numeral(1,73,0,.84,navy)),'一度だけのぞく')+
   action('next',keyCap(734,TY,196,128,icons.play,false,'#21bc8f','#158b74'),'つぎへ')
 }
 if(t.phase==='filter')return art+filterKeys(t);
 if(t.phase!=='answer')return art;
 if(t.reverse){
  art+=g(196,380,pad(218,178,cream,'#e6ad49')+(locked?toyGrid(contents(t,0,0),193,150):question(0,0,1.5,navy)))+
   g(343,378,path('M-32 -8H4V-24L34 0L4 24V8H-32Z',navy))
 }
 if(t.goal){
  art+=g(197,395,sign(1,1.45)+(locked?numeral(t.answer,74,0,1.6,navy):question(74,0,1.1,navy)))+line('M838 385H895M838 409H895',navy,9)+
   g(1026,395,pad(218,178,cream,'#e6ad49')+toyGrid(Array(t.goal).fill(t.toys[0]),199,157,60,6))
 }
 if(t.again&&!locked)art+=action('again',keyCap(1052,311,111,96,g(0,0,icons.rotate,1.8)),'もう一度見る');
 return art+hiddenKeys(t)
}

function hiddenIdle(){
 const t=q;
 function enter(phase){
  t.phase=phase;save();drawPuzzle();play()
 }
 function later(ms,f){timers.idle=setTimeout(f,ms)}
 function lid(b,f){
  const root=$('#chest'+b);
  root.querySelector('.hnLid').setAttribute('transform',`scale(1 ${Math.max(0,1-f*2)})`);
  root.querySelector('.hnBack').setAttribute('transform',`scale(1 ${Math.max(0,f*2-1)})`)
 }
 function pack(){
  const mats=t.boxes.map((_,b)=>$('#mat'+b));
  tween(1120,u=>{
   mats.forEach((mat,b)=>{
    const p=Math.min(1,u*1.35),k=1-.66*p;
    mat.setAttribute('transform',`translate(${boxX(t,b)} ${666-270*p-287*Math.sin(pi*p)}) scale(${k})`);
    // 飛び上がったら箱の前板の後ろへ回す。
    if(p>.52&&mat.parentNode!==$('#drop'+b)){
     const s=baseScale(t);
     $('#drop'+b).setAttribute('transform',`scale(${1/s}) translate(${-boxX(t,b)} -340)`);
     $('#drop'+b).append(mat)
    }
    lid(b,Math.min(1,(1-u)*3.8))
   })
  },()=>enter('move'))
 }
 function fly(){
  const active=t.boxes.map((_,b)=>$('#flight'+b));
  const k=baseScale(t),i=t.lv===15?Math.floor(t.step/2):t.step;
  tween(1480,u=>{
   active.forEach((el,b)=>{
    if(!el)return;
    const incoming=t.boxes[b].moves[i].d>0;
    const dx=trayOffset(t,b,incoming);
    const v=Math.max(0,Math.min(1,(u-.18)/.63)),p=incoming?v:1-v;
    const x=dx*(1-p*p*(3-2*p)),y=84-28*p-206*Math.sin(pi*p);
    el.setAttribute('transform',`translate(${x/k} ${y/k}) scale(${1/k})`);
    lid(b,Math.min(.85,u*5,(1-u)*5))
   })
  },()=>{
   t.step++;
   if(t.step===t.n*(t.lv===15?2:1))enter(t.filter!=null?'filter':t.lv===19?'pair':'answer');
   else if(t.lv===12&&t.step===1)enter('peek');
   else if(t.lv===14&&!t.used)enter('wait');
   else enter('move')
  })
 }
 function play(){
  if(t.phase==='start'){
   if(t.reverse||t.lv===12)later(950,()=>enter('move'));
   else later(1390+Math.max(...t.boxes.map(b=>sum(b.initial)))*70,pack)
  }
  if(t.phase==='move')later(310,fly);
  if(t.phase==='pair'&&t.paired===t.n)later(1350,()=>enter('answer'));
  if(t.phase==='peek')later(2050,()=>enter('move'))
 }
 play();
 return stopMotion
}

function hiddenAction(act){
 if(act.startsWith('number-'))return takeNumber(act);
 if(act==='again'&&q.again&&q.phase==='answer'){
  q.hint=null;q.step=0;q.phase='start';touchSave();runIdle()
 }else if(q.phase==='wait'&&(act==='peek'||act==='next')){
  if(act==='peek')q.used=true;
  q.phase=act==='peek'?'peek':'move';touchSave();runIdle()
 }else if(act==='pair'&&q.phase==='pair'){
  q.paired++;nextMove();runIdle()
 }else if(act.startsWith('filter-')&&q.phase==='filter'){
  const f=+act.slice(7);
  state.session.touched=true;
  if(f!==q.filter)wrong(f);
  else{
   q.choices=q.choices.filter(a=>q.lv===18?a%2===f:f?a>10:a<10);
   q.phase='answer';q.hint=null;nextMove()
  }
 }else return false;
 return true
}
function hiddenAnswer(a){
 if(q.phase!=='answer'||locked)return;
 if(a!==q.answer){wrong(a);return}
 if(q.index+1===q.answers.length){win();return}
 q.index++;q.answer=q.answers[q.index];q.choices=q.options[q.index];q.hint=null;nextMove()
}

function hiddenBridge(t){
 if(!Array.isArray(t?.boxes)||!t.boxes.length||!Array.isArray(t.toys))return '';
 const boxes=t.boxes.map((run,b)=>{
  if(!Array.isArray(run?.initial)||!Array.isArray(run.moves))return '';
  const items=contents(t,b,run.moves.length),n=items.length;
  if(!n||!items.every(id=>paints[id]))return '';
  // hiddenBox の開いた箱と同じ、最大3段の toyGrid。
  const cols=Math.max(5,Math.ceil(n/3)),pitch=Math.min(65,355/Math.min(n,cols),152/Math.ceil(n/cols));
  const open=b*220,gap=Math.min(125,(660-open)/Math.max(1,n-1));
  const toys=items.map((id,i)=>{
   const delay=open+190+Math.round(i*gap);
   return g(...gridPoint(i,n,cols,0,-68,pitch,pitch),
    group('bridgeHop',group('bridgePop',toyArt(id)),`style="--hop:-24px;--delay:${delay}ms"`),pitch/63)
  }).join('');
  const light=group('bridgeFlash',spark(-178,-169,25,gold)+spark(156,-185,36,gold)+spark(209,-75,21));
  return g(boxX(t,b),340,group('bridgeChest',chest(toys,'',true,b),`style="--open:${open}ms"`)+light,baseScale(t))
 }).join('');
 return boxes?group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+boxes):''
}
registerType('hidden',{
 title:'かくれたかずをもどす',name:'隠れた数を戻す',preview:hiddenPreview,
 spec:hiddenSpec,generate:makeHidden,draw:hiddenArt,bridge:hiddenBridge,idle:hiddenIdle,action:hiddenAction,answer:hiddenAnswer,
 field:'#ffefb6',bar:'#127d87',hint:(t,i)=>i,
 background:()=>path('M0 417Q590 362 1180 417V820H0Z','#ffda85','#fff6da',10)+
  spark(87,205,22)+spark(1096,265,20)+spark(965,192,13,gold)+spark(243,280,16,gold),
 points:t=>t.boxes.map((_,b)=>[boxX(t,b),345]),
 describe:t=>({part:'gem',number:t.final,color:t.toys[0],position:t.choices.indexOf(t.answer)})
});
