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

const botBlue={shell:'#2254d2',rim:'#152e94',light:'#578cfe',trim:'#399dea',shade:'#1968ae',pale:'#86dbff',panel:'#122c85'};
const botGreen={shell:'#08b591',rim:'#007e70',light:'#41e1aa',trim:'#38ceb2',shade:'#0f9c8e',pale:'#90f8dc',panel:'#00756b'};
const xStack=[282,823], baseY=557, pitch=55;
function factory() {
  const empty=repeat(3,j=>g(420+134*j,0,repeat(10,i=>
    box(-51,baseY-i*pitch-24,102,48,8,'#daf3f7'))));
  return box(-2000,-2000,5200,4000,0,'#e6fbff')+
    box(-2200,-2000,2390,3000,0,'#69c5f6')+
    box(190,-2000,14,3000,0,'#bfebfc')+box(204,-2000,14,3000,0,'#f7ffff')+
    box(894,-2000,15,3000,0,'#f6ffff')+box(909,-2000,13,3000,0,'#c1f5ea')+
    box(922,-2000,2400,3000,0,'#84e4d2')+
    empty+
    box(-2000,663,5200,2000,0,'#88b4bf')+
    box(-2000,674,5200,2000,0,'#a9cbd0')+
    path('M-2000 663H190L-200 2600H-2000Z','#329bd8')+
    path('M922 663H3200V2600H1325Z','#4bcdb8');
}
function robot(i,side,color,lit=false) {
  const ear=x=>box(x-7,-10,14,21,6,color.light,color.rim,3);
  const eyes=group('blink',
    oval(-13,1,4.5,7,'#fffcce')+oval(13,1,4.5,7,'#fffcce'),`style="--offset:${-((i*3+side)%11)*.41}s"`);
  const art=box(-39,14,18,11,4,color.rim)+box(21,14,18,11,4,color.rim)+
    ear(-52)+ear(52)+
    box(-49,-21,98,42,16,color.shell,color.rim,3,'class="shell"')+
    box(-43,-18,86,13,7,color.light,'',0,'class="light"')+
    line('M-34-15H-13','#fff',3)+
    box(-32,-12,64,27,12,'#102856',color.rim,2)+
    eyes+dot(-40,4,3.8,'#ffdb28')+dot(40,4,3.8,'#ffdb28');
  return g(0,baseY-i*pitch,group(lit?'bot lit':'bot',art),1,0,`data-index="${i}"`);
}
function pedestal(color,num) {
  const question=line('M-18-15C-18-37 20-37 20-15C20-2 0-3 0 10','#112950',13)+dot(0,30,7.5,'#112950');
  return oval(0,61,90,12,'#749ba7')+
    box(-72,-69,144,137,12,color.shade)+
    box(-72,-77,144,135,12,color.trim)+
    box(-67,-74,134,122,9,color.pale)+
    box(-55,-63,110,100,8,color.shade)+
    box(-53,-59,106,96,6,num?color.panel:'#ffe03a')+
    g(0,-12,num?numeral(num,0,0,1.95,'#fff',7):question)+
    line('M-52 54H52',color.shade,4);
}

function robotStack(t,side){
 const color=side?botGreen:botBlue,n=t.counts[side];
 const rail=box(-7,0,14,613,4,'#c0e1e8')+box(-2,0,5,601,2,'#f8ffff')+
  box(-12,0,24,19,5,'#729ba9')+box(-17,14,34,8,4,'#5e8996')+box(-19,598,38,24,9,color.shade);
 const bots=repeat(n,i=>{
  const art=robot(side?t.rows[i]:i,side,color,i<t.lit[side]||side&&locked);
  return side?count(art,i):art
 });
 const base=g(0,685,pedestal(color,!side||locked?n:null),1,0,`id="base-${side}"`);
 return g(xStack[side],0,action('stack-'+side,rail+bots+base+box(-77,25,154,735,12,'transparent'),
  side?'右のロボットを数える':'左のロボットを数える',`data-stack="${side}"`))
}
function countArt(t){
 const keys=numberKeys(t,(n,i,hint)=>{
  const key=box(-82,-74,164,164,18,'#008e80')+box(-82,-82,164,161,18,'#d3fff4','#22b39f',5)+
   box(-72,-71,144,143,13,'#82ecd2')+box(-61,-61,122,122,10,'#00594e')+
   box(-59,-55,118,114,8,'#087a65')+numeral(n,0,0,n===10?2.1:2.45,sky,7);
  const ring=hint?group('pulse',box(-86,-86,172,175,20,'none',sun,10)):'';
  return g(1053,(t.choices.length===3?173:100)+i*(t.choices.length===3?196:185),key+ring)
 });
 return belowBar(robotStack(t,0)+robotStack(t,1)+keys)
}
const botTimers=[null,null];
function countUp(side,reset=false){
 clearTimeout(botTimers[side]);
 const bots=scene.querySelectorAll(`[data-stack="${side}"] .bot`);
 if(reset||q.lit[side]===bots.length){
  bots.forEach(el=>el.classList.remove('lit','beat'));q.lit[side]=0
 }
 const i=q.lit[side]++;
 bots[i].classList.add('lit','beat');tone(425+i*36,0,.19,.043);
 botTimers[side]=i+1<bots.length?setTimeout(()=>countUp(side),580):setTimeout(()=>{
  bots.forEach(el=>el.classList.remove('lit','beat'));q.lit[side]=0
 },1450)
}
function countPreview(){
 const column=(x,n,color,side)=>g(x,0,repeat(n,i=>robot(i,side,color))+g(0,685,pedestal(color,side?null:n)));
 return g(0,-92,column(-118,6,botBlue,0)+column(118,4,botGreen,1),.65)
}
savedBoard('count',{
 title:'ロボットかぞえ',name:'ロボットかぞえ',preview:countPreview,
 field:'#e6fbff',bar:'#2489b7',background:()=>belowBar(factory()),
 draw:countArt,hint:hintStage,
 idle(){
  const task=q;showChoices(1100);
  // 再読み込みで点灯だけが保存されていたら、数え始めの状態に戻す。
  if(task.lit.some(Boolean)){
   task.lit=[0,0];scene.querySelectorAll('.bot.lit').forEach(el=>el.classList.remove('lit'))
  }
  if(q.hint)countUp(1,true);
  return ()=>{botTimers.forEach(clearTimeout);task.lit=[0,0]}
 },
 action(act){
  if(act.startsWith('stack-')){state.session.touched=true;countUp(Number(act.slice(6)));return true}
  return takeNumber(act)
 },
 answer(n){
  checkNumber(n);
  if(q.hint&&!locked)countUp(1,true)
 },
 points:t=>[[xStack[1],HEADER+baseY-pitch*t.rows.at(-1)/2]],describe:numberPart
});

// ロボットかぞえ。見えなくなる記憶問題は何度でも同じ配置を見直せる。
{
const spec=lessonTable([
 ['row',[2,3,4,5,6]],['scatter',[4,5,6,7,8]],['overlap',[5,6,7,8,9]],
 ['move',[5,6,7,8,9]],['sort',[4,5,6,7,8]],['remember',[5,6,7,8,9]],
 ['many',[12,14,16,18,20]],['arrive',[7,9,11,13,15]],['both',[9,11,13,15,17]],['speed',[12,14,16,18,20]],
 ['movingSort',[11,13,15,17,19]],['vanish',[12,14,16,18,20]],['missingKind',[8,10,12,14,16]],
 ['array',[12,15,18,21,24]],['recall',[6,7,8,9,10]],['fives',[15,20,25,30,35]],
 ['hiddenPart',[7,9,11,13,15]],['alternating',[10,13,16,19,22]],['shadows',[12,14,16,18,20]],['bounds',[12,14,16,18,20]]
]);
const ranges=[[1,6],[3,8],[4,9],[4,9],[3,8],[4,9],[11,20],[6,15],[8,17],[11,20],
 [10,19],[11,20],[7,16],[12,24],[5,10],[15,35],[6,15],[9,22],[11,20],[5,20]];
const levelFor=(lv,src)=>!src?lv:nearestLevel(lv,l=>{
 const [lo,hi]=ranges[l-1],v=src.number;
 return lo<=v&&v<=hi&&(l!==14||v%3===0)&&(l!==16||v%5===0)&&(l!==20||v!==10)
});
function laterCount(cfg,src){
 const {mode,n,st}=cfg;
 const pool=mode==='bounds'?[pick(range(5,9)),pick(range(11,n))]:['array','fives'].includes(mode)?[n]:[n-1,n];
 const amount=src?.number??unusedNumber(pool),extra=pick([st+3,st+4]);
 const two=['movingSort','missingKind','recall','hiddenPart'].includes(mode);
 const total=amount+(two?extra:0),pairs=mode==='movingSort',parity=mode==='alternating';
 const kinds=seq(total,i=>parity?i%2:i<amount?0:1);
 const bots=(pairs?shuffle(kinds):kinds).map((kind,i)=>({kind,id:i}));
 const answer=parity?amount%2:amount;
 const task=quiz(answer,cfg,src,parity?[0,1]:null);
 if(mode==='bounds'){
  // 二分した後にも少なくとも二択を残す。
  const side=amount>10?range(11,22):range(3,9);
  const near=side.filter(v=>v!==amount).sort((a,b)=>Math.abs(a-amount)-Math.abs(b-amount));
  const other=amount>10?range(5,9):range(11,n);
  task.choices=shuffledKeys([amount,...near.slice(0,cfg.size-2),pick(other)],amount,src)
 }
 return {...task,amount,extra,bots,edge:6-st,marked:[],period:3.6-.4*st,duration:5100-420*st,
  visible:mode==='vanish'?1:total,phase:['vanish','recall'].includes(mode)?'present':'answer',
  second:mode==='recall'?quiz(extra,cfg,src):null,stage:0,split:mode==='bounds'}
}
function generate(cfg,src){
 if(cfg.lv>10)return laterCount(cfg,src);
 const {mode,st,n}=cfg,answer=src?.number??unusedNumber([n-1,n]);
 const distract=mode==='sort'?st+2:0,total=answer+distract;
 const blue=mode==='both'?pick(range(3,answer-3)):distract;
 const kinds=shuffle(seq(total,i=>i<blue?1:0)),overlap=['overlap','speed'].includes(mode);
 const cols=overlap?Math.min(3,Math.ceil(total/2)):Math.min(total,5);
 const pack=overlap?Math.ceil(total/2):total,dx=Math.min(252,890/cols),dy=Math.min(140,365/Math.ceil(pack/cols));
 const scale=Math.min(1.48,dx/151,dy/90,overlap?1.17:2);
 const cells=seq(pack,i=>gridPoint(i,pack,cols,CX,379,dx,dy)),scatter=mode!=='row';
 // ランダム配置では顔同士の重なりを避け、混み合ったときだけ格子に戻す。
 const random=[];
 if(['scatter','remember','sort'].includes(mode)){
  for(let tries=0;tries<250&&random.length<total;tries++){
   const x=pick(range(168,1012)),y=pick(range(225,538));
   if(random.every(a=>Math.abs(x-a.x)>scale*124||Math.abs(y-a.y)>scale*56))random.push({x,y})
  }
 }
 const bots=kinds.map((kind,i)=>{
  if(random.length===total)return {kind,...random[i]};
  const [x,y]=cells[overlap?Math.floor(i/2):i],side=overlap?(i%2?1:-1):0;
  return {kind,x:x+(side?side*(49-st*2)*scale:scatter?pick(range(-19,19)):0),
   y:y+(side?side*12:scatter?pick(range(-10,10)):0)}
 });
 return {...quiz(answer,cfg,src),bots,scale,marked:[],duration:5000-480*st,period:3.6-.4*st,
  visible:mode==='arrive'?1:total,phase:['remember','arrive'].includes(mode)?'present':'answer'}
}
function laterArt(t){
 const {mode,bots,amount,extra,stage,visible,marked,hint}=t;
 const memory=mode==='recall',arrive=mode==='vanish',presenting=t.phase==='present',pairs=mode==='movingSort';
 const parity=mode==='alternating',array=mode==='array',fives=mode==='fives',shadows=mode==='shadows';
 const title={movingSort:'みどりの ロボットは いくつ？',vanish:presenting?'ふえていくよ　かぞえよう':'かくれた ぶんも あわせて いくつ？',
  missingKind:'ぜんぶで '+bots.length+'たい　あおは '+extra+'たい　みどりは？',array:'おなじ かずが ３だん　ぜんぶで いくつ？',
  recall:(stage?'あお':'みどり')+(presenting?'を おぼえよう':'は いくつ いたかな？'),fives:'５たいずつ　ぜんぶで いくつ？',
  hiddenPart:'ぜんぶで '+bots.length+'たい　かくれているのは いくつ？',alternating:'みどりと あおが こうご　２たいずつで あまる？',
  shadows:'かげは １たいに １つ　ロボットは いくつ？',bounds:t.split?'１０たいより おおい？　すくない？':'ぜんぶで いくつ？'};
 let art=promptBar(title[mode],114,990)+box(60,174,1060,420,40,'#f8fdff','#85cded',6);
 const move=(pairs||shadows)&&!hint&&!locked&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const reveal=locked||hint>0;
 const robotAt=(b,x,y,k,canMark=true)=>{
  const {id,kind}=b,lit=marked.includes(id)||reveal&&(!pairs||!kind);
  const face=g(0,-baseY,robot(0,id,kind?botBlue:botGreen,lit));
  const animation=move?'<animateTransform attributeName="transform" type="translate" values="-22 0;0 -10;22 0;0 10;-22 0" begin="-'+Math.floor(id/2)*.37+'s" dur="'+t.period+'s" repeatCount="indefinite"/>':'';
  const body=box(-60,-30,120,60,16,'transparent')+count(face,id);
  return g(x,y,group('traveler',animation+(canMark?action('bot-'+id,body,(kind?'あお':'みどり')+'のロボット'):body)),k)
 };
 const cover=(x,y,w,h)=>g(x,y,box(-w/2,-h/2,w,h,21,'#795db5','#4f4190',4)+question(0,0,.85,sky));
 const again=action('again',keyCap(CX,532,264,68,words(0,0,'もういちど',28),false,sky,'#188cb1'),'もういちど見る');
 if(memory&&!presenting&&!reveal)art+=question(CX,347,1.64,'#088c85')+again;
 else if(parity){
  // 端の色だけを残す。ステップごとに見える範囲を縮める。
  const edge=Math.min(t.edge,Math.floor((amount-1)/2));
  const shown=reveal?bots:[...bots.slice(0,edge),...bots.slice(-edge)];
  art+=shown.map((b,i)=>reveal?robotAt(b,...gridPoint(i,amount,11,CX,371,89,98),.68,false):
   robotAt(b,(i<edge?250:930)+((i%edge)-(edge-1)/2)*Math.min(118,400/edge),375,Math.min(.95,3.29/edge),false)).join('');
  if(!reveal)art+=cover(CX,375,278,144)
 }else if(fives){
  const groups=amount/5;
  art+=repeat(groups,j=>{
   const [x,y]=gridPoint(j,groups,4,CX,381,251,190);
   return box(x-118,y-83,236,166,21,'#d2f5ee','#38bba1',4)+
    repeat(5,i=>robotAt(bots[j*5+i],...gridPoint(i,5,3,x,y,74,68),.57))
  })
 }else if(shadows){
  art+=bots.map((b,i)=>{
   const [x,y]=gridPoint(i,amount,5,CX,382,194,94);
   const dx=(i%3-1)*48;
   return line('M'+(x+dx)+' '+(y-20)+'L'+x+' '+(y+27),'#7ab4c7',3,'stroke-dasharray="4 8"')+
    oval(x,y+28,40,11,marked.includes(i)?'#ffb227':'#62859b')+robotAt(b,x+dx,y-20,.68)
  }).join('')
 }else{
  const hidden=['hiddenPart','missingKind'].includes(mode)&&!reveal;
  const list=memory?bots.filter(b=>b.kind===stage):hidden?bots.slice(amount):bots.slice(0,visible);
  const slots=pairs?Math.ceil(list.length/2):arrive?amount:list.length;
  const cols=array?amount/3:pairs?4:5,dx=Math.min(199,974/cols),dy=Math.min(127,(arrive?274:341)/Math.ceil(slots/cols));
  const k=Math.min(dx/(pairs?236:134),dy/83,1.18);
  art+=list.map((b,i)=>{
   const [x,y]=gridPoint(pairs?Math.floor(i/2):i,slots,cols,CX,hidden||arrive?332:381,dx,dy);
   const sign=pairs?(i%2?1:-1):0;
   if(!reveal&&array&&i>=cols&&i%cols>0&&i%cols<cols-1)return cover(x,y,dx*.83,dy*.76);
   if(!reveal&&arrive&&i<visible-(presenting?4:1)&&i%3===0)return cover(x,y,113,dy*.8);
   return robotAt(b,x+sign*43*k,y+sign*13*k,k)
  }).join('');
  if(hidden)art+=cover(CX,519,316,109);
  if(arrive&&!presenting)art+=again
 }
 if(t.split)return art+[-1,1].map(s=>action('side-'+s,keyCap(CX+s*178,696,310,122,
  words(0,0,s<0?'10 より すくない':'10 より おおい',30),hint===2&&(amount-10)*s>0),s<0?'すくない':'おおい')).join('');
 return art+(parity?quizKeys(t,n=>words(0,0,n?'１たい あまる':'あまらない',31),283):quizKeys(t))
}
function draw(t){
 if(t.amount)return laterArt(t);
 const {mode,visible}=t,hidden=mode==='remember'&&t.phase==='answer'&&!locked&&!t.hint;
 const title={sort:'みどりの ロボットは いくつ？',remember:hidden?'いくつ いたかな？':'かずを おぼえよう',
  arrive:t.phase==='answer'?'ぜんぶで いくつ？':'ふえていくよ　かぞえよう',both:'あおと みどりを あわせると？'};
 const motion=['move','speed'].includes(mode)&&!locked&&!t.hint&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 let art=box(63,175,1054,411,42,'#f8fdff','#85cded',7)+promptBar(title[mode]||'ロボットは いくつ？');
 if(hidden){
  art+=g(CX,357,question(0,0,1.8,'#088c85'))+
   action('again',keyCap(CX,478,270,68,words(0,0,'もういちど',29),false,'#fff','#188cb1'),'もういちど見る')
 }else{
  art+=t.bots.slice(0,visible).map(({x,y,kind},i)=>{
   const counted=mode!=='sort'||!kind,lit=t.marked.includes(i)||counted&&(locked||t.hint);
   const face=g(0,-baseY,robot(0,i,kind?botBlue:botGreen,lit));
   const move=motion?`<animateTransform attributeName="transform" type="translate" values="-28 0;0 -9;28 0;0 9;-28 0" keyTimes="${mode==='speed'?'0;.13;.5;.87;1':'0;.25;.5;.75;1'}" begin="-${Math.floor(i/2)*.37}s" dur="${t.period}s" repeatCount="indefinite"/>`:'';
   const body=box(-60,-35,120,70,20,'transparent')+(counted?count(face,i):face);
   return g(x,y,group('traveler',move+action('bot-'+i,body,(kind?'青':'緑')+'のロボット')),t.scale)
  }).join('')
 }
 return art+quizKeys(t)
}
function present(){
 clearTimeout(timers.idle);
 if(q.phase==='answer')return;
 if(q.mode==='recall'||q.mode==='vanish'){
  const memory=q.mode==='recall';
  timers.idle=setTimeout(()=>{
   if(memory&&q.stage===0)q.stage=1;
   else if(!memory&&q.visible<q.bots.length){q.visible++;tone(440+12*q.visible,0,.14,.03)}
   else{q.phase='answer';q.stage=q.second?0:memory?1:0}
   q.marked=[];drawPuzzle();present()
  },memory?q.duration:240+q.period*65);
  return
 }
 timers.idle=setTimeout(()=>{
  if(q.mode==='arrive'&&++q.visible<q.bots.length){tone(440+12*q.visible,0,.14,.03);drawPuzzle();present();return}
  q.phase='answer';drawPuzzle()
 },q.mode==='arrive'?240+q.period*75:q.duration)
}
function countBridge(t){
 const bots=t?.bots;
 if(!Array.isArray(bots)||!bots.length)return '';
 const n=Math.min(14,bots.length),step=Math.min(208,1120/n);
 const row=repeat(n,i=>{
  const index=Math.floor(i*bots.length/n),bot=bots[index];
  if(!bot)return '';
  const face=g(0,-baseY,robot(0,index,bot.kind?botBlue:botGreen,false));
  return g(i*step,654,group('bridgeStep',face,`style="animation-delay:-${i%4*75}ms"`),step/144)
 });
 return group('bridgeMarch',row,`style="--from:${1180+step/2}px;--to:${-(n-.5)*step}px"`)
}
registerKazu('count',{spec,levelFor,generate,draw,idle:present,bridge:countBridge,
 describe:t=>t.amount?{...numberPart(t),number:t.amount}:numberPart(t),
 answer(n){
  if(q.second&&n===q.answer){
   Object.assign(q,q.second,{stage:1,second:null,marked:[],hint:0});nextMove()
  }else checkNumber(n)
 },
 action(act){
  if(act.startsWith('side-')){
   state.session.touched=true;
   if((q.amount-10)*Number(act.slice(5))<0)wrong(act);
   else{q.split=false;q.hint=0;q.choices=q.choices.filter(v=>(v-10)*(q.amount-10)>0);nextMove()}
   return true
  }
  if(act==='again'&&q.amount){
   q.visible=q.mode==='vanish'?1:q.bots.length;q.stage=0;q.phase='present';q.marked=[];
   touchSave();present();return true
  }
  if(act==='again'){q.phase='present';q.marked=[];touchSave();present();return true}
  if(!act.startsWith('bot-'))return takeNumber(act);
  const i=+act.slice(4);
  q.marked=q.marked.includes(i)?q.marked.filter(v=>v!==i):[...q.marked,i];
  tone(410+q.marked.length*27,0,.17,.045);touchSave(false);
  if(q.amount){drawPuzzle();return true}
  scene.querySelectorAll('.traveler .bot')[i].classList.toggle('lit',q.marked.includes(i)||q.hint&&(!q.bots[i].kind||q.mode!=='sort'));
  return true
 }
})
}
