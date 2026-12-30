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

function clockCloud(x,y,k) {
  return g(x,y,path('M-102 25Q-103-7-64-6Q-54-46-12-29C11-73 73-43 71-7Q103-8 105 25Z','#dcf6ff'),k);
}
function clockFir(x,y,k) {
  return g(x,y,
    box(-6,-50,12,57,3,'#186e51')+
    repeat(3,i=>g(0,-110+i*29,path('M0-28Q-13 3-48 28Q-25 37 0 23Q25 37 48 28Q13 3 0-28','#047b45'),.75+i*.13)),k);
}
function clockLandscape(pole=true) {
  return g(856,98,dot(0,0,86,'#88d6dc')+dot(0,0,73,'#c6e59a')+
      dot(0,0,61,'#fff172')+dot(0,0,55,'#ffec45')+spark(40,-39,17))+
    clockCloud(176,153,.94)+clockCloud(1049,283,.61)+clockCloud(307,290,.41)+
    path('M-1800 430H-124Q-20 318 52 391Q114 365 160 427Q221 399 267 458Q329 359 411 411Q418 343 532 395L763 387Q830 330 917 401Q987 338 1056 386Q1142 319 1246 412H3000V946H-1800Z','#a5e2ff')+
    path('M-1500 539H-98Q75 335 290 493Q459 291 587 552Q733 284 900 493Q1080 310 1319 516H2900V1740H-1500Z','#4bca76')+
    path('M-1900 518H-44Q177 149 394 554Q465 686 590 604Q704 677 801 534Q1025 174 1232 518H3010V1850H-1900Z','#11b258')+
    path('M-1800 640L-121 640Q115 552 347 653T810 660Q1084 570 1280 628H2900V1800H-1800Z','#0aa552')+
    [[-61,715,1.15],[49,805,1.2],[154,773,.92],[233,796,1.32],[304,795,1.12],[982,812,1.29],[1044,780,.85],[1136,797,1.28],[1246,748,1.18]].map(p=>clockFir(...p)).join('')+
    (pole?box(573,245,34,1600,0,'#a54c18','#71341a',5)+box(580,245,7,1600,0,'#db8125'):'');
}
function clockCabin() {
  const wood='#722926';
  const branch=path('M-53 106Q-80 64-106 86Q-135 83-141 120Q-110 108-81 128Z','#079c51','#057c46',4)+
    line('M-122 104Q-107 94-92 99','#6fd238',6);
  const bird=path('M-12-8Q-25-33-8-35L-4-22Q0-41 9-34Q15-29 5-14','#ffd031','#995323',3)+
    path('M-20 13Q-31 1-43 5Q-53 15-23 25M20 13Q31 1 43 5Q53 15 23 25','#ffbb19','#995323',3)+
    oval(0,7,28,29,'#ffdf36','#995323',3)+
    oval(0,27,18,10,'#fff3bc')+
    group('blink',dot(-12,2,3.7,'#4d3024')+dot(12,2,3.7,'#4d3024'))+
    path('M-9 10L0 5L9 10L0 19Z','#ff6928','#bd5b25',2);
  return mirror(branch)+
    path('M-49 52L0 15L49 52V120H-49Z','#d7832e',wood,6)+
    path('M-37 56L0 27L37 56V104H-37Z','#ffac35')+
    path('M-27 101V75A27 27 0 0 1 27 75V101Z','#552638',wood,5)+
    group('open',path('M-24 98V75A24 24 0 0 1 24 75V98Z','#ffe34a')+
      line('M0 52V96M-24 76H24','#d98525',5))+
    path('M-60 49L-7 8Q0 2 7 8L60 49Q68 62 54 65L0 26L-54 65Q-68 62-60 49Z','#cf3827',wood,6)+
    line('M-48 46L0 11L41 42','#ff6950',4)+
    g(0,67,group('happy',group('beat',bird)))+
    box(-57,95,114,15,5,'#a44a1e',wood,4);
}

function clockTile(t,hour,i){
 const x=CX+(i-(t.choices.length-1)/2)*(t.choices.length===2?474:334);
 const correct=hour===t.answer;
 const ring=correct&&t.hint===2&&!locked?group('pulse',box(-136,-136,272,275,24,'none',sun,10)):'';
 const tile=box(-134,-129,268,268,23,'#075952')+
  box(-134,-134,268,268,23,'#fffdf4','#148b8a',4)+
  box(-122,-122,244,244,14,'#5bcaff','#99e7ff',3)+g(0,-1,clockFace(hour),.616)+ring;
 return g(x,620,action('number-'+hour,group('clockTile',tile),hour+'時',
  `class="choice${correct&&locked?' correct':''}" data-hour="${hour}" data-number="${hour}" data-value="${hour}"`),.92)
}
function clockArt(t){
 const tiles=t.phase==='answer'?t.choices.map((h,i)=>clockTile(t,h,i)).join(''):'';
 return belowBar(g(CX,12,clockCabin()+g(0,287,clockFace(t.answer,t)),.97)+tiles)
}
function clockPreview(){
 return g(0,16,clockCabin()+g(0,287,clockFace(4)),.83)
}
savedBoard('clock',{
 title:'とけい',name:'とけい',preview:clockPreview,
 field:'#50c1ff',bar:'#168fca',background:()=>belowBar(clockLandscape()),
 draw:clockArt,bridge:t=>modules.clock.bridge(t),hint:hintStage,action:takeNumber,answer:checkNumber,
 idle(){
  showChoices(1200);
  timers.tick=setInterval(()=>{
   q.second=(q.second+1)%60;
   $('#second').setAttribute('transform',`rotate(${q.second*6})`)
  },1000)
 },
 points:[[CX,HEADER+248]],
 describe(t){
  const part=numberPart(t);
  return {...part,color:(t.answer+part.position)%6}
 }
});

// とけい。時刻は12時間をひと回りとする分数、経過時間は正の分数で扱う。
{
const spec=lessonTable([
 ['hour',[4,6,8,10,12]],['half',[4,6,8,10,12]],['five',[3,5,7,9,11]],
 ['minute',[11,23,34,46,59]],['set',[2,4,6,8,10]],['shift',[2,4,6,8,11]],
 ['elapsed',[5,8,11,14,18]],['short',[2,3,4,5,6]],['ampm',[1,3,5,7,11]],['compound',[12,16,20,24,30]],
 ['noon',[12,16,20,24,30]],['setLater',[3,5,7,9,11]],['intervals',[6,9,12,15,18]],
 ['sceneHand',[2,3,4,5,6]],['timeline',[3,5,7,9,11]],['turns',[1,2,3,4,5]],
 ['begin',[6,10,14,18,22]],['between',[40,45,50,55,59]],['matchScene',[2,4,6,8,11]],['narrow',[15,10,5,3,1]]
]);
const wrap=m=>(m+1440)%720,hour=m=>Math.floor(wrap(m)/60)||12;
const minutes=n=>n+([2,5,7,9].includes(n%10)?'ふん':'ぷん');
const label=m=>hour(m)+'じ'+(m%60?' '+minutes(m%60):'');
const dial=(m,one=false)=>clockFace(hour(m),null,m%60,one);
// 図鑑の「時」を起点に使える範囲。正午をまたぐ問題と場面絵だけ時間帯を絞る。
const hoursFor={9:[6,9],11:[9,11],14:[6,9],15:[1,9],19:[6,8]};
const levelFor=(lv,src)=>!src?lv:nearestLevel(lv,l=>{
 const [lo,hi]=hoursFor[l]||[1,12];
 return src.number>=lo&&src.number<=hi
});
function laterClock(cfg,src){
 const {mode,n,lv,st,size,gap}=cfg;
 const h=src?.number??unusedNumber(range(...(hoursFor[lv]||[1,12])));
 const minute=mode==='between'?pick([n-1,n]):mode==='sceneHand'?10*pick(range(0,n-1)):
  mode==='narrow'?pick(range(1,59)):5*pick(range(1,mode==='matchScene'?n:11));
 const start=wrap(h*60+minute),pm=mode==='sceneHand'&&pick([true,false]);
 let answer=start,delta=0,end=start,options,clocks=[],sequence=[];
 if(mode==='noon'){
  // この日の午前から午後まで。12時間表示を引き算する前に正午の境目を戻す。
  end=5*pick(range(n-5,n));delta=5*pick([st,st+1])*pick([-1,1]);
  answer=720+end+delta-start
 }else if(mode==='setLater'){
  delta=5*pick([n-1,n]);answer=wrap(start+delta)
 }else if(mode==='intervals'){
  const a=5*pick([n-1,n]),b=a+5*gap*(a>5*gap?pick([-1,1]):1),other=wrap(start+pick([80,170,265]));
  clocks=[start,wrap(start+a),other,wrap(other+b)];
  answer=a>b?1:2;options=[1,2]
 }else if(mode==='timeline'||mode==='matchScene'){
  // 3枚は同じ半日内。または朝・昼・夜で文字盤の時も重ならない組を作る。
  const times=mode==='timeline'?[start,start+5*gap,start+10*gap+5*pick(range(1,n))]:
   [start,pick([12,13,14])*60+minute,pick([21,22,23])*60+5*pick(range(1,n))];
  clocks=shuffle(times);sequence=times.map(m=>clocks.indexOf(m));
  answer=sequence[0];options=[0,1,2]
 }else if(mode==='turns'){
  delta=60*n;answer=wrap(start+delta)
 }else if(mode==='begin'){
  delta=5*pick([n-1,n]);answer=wrap(end-delta)
 }else if(mode==='sceneHand'){
  answer+=pm?720:0
 }else if(mode==='narrow'){
  options=[answer,wrap(answer+pick([-n,n]))]
 }
 if(!options){
  const duration=mode==='noon',scene=mode==='sceneHand';
  options=[answer];
  if(scene)options.push((answer+720)%1440);
  if(mode==='between')options.push(wrap(answer+60));
  const diff=mode==='turns'?60:mode==='between'?gap:scene?10:gap*5;
  for(const d of shuffle([diff,-diff,2*diff,-2*diff,3*diff,-3*diff])){
   if(options.length===size)break;
   const v=duration?answer+d:wrap(answer+d)+(pm?720:0);
   if(v>=0&&!options.includes(v))options.push(v)
  }
 }
 return {...quiz(answer,cfg,src,options),start,end,delta,pm,clocks,sequence,picked:[],setting:start,two:true}
}
function generate(cfg,src){
 if(cfg.lv>10)return laterClock(cfg,src);
 const {mode,n,st,size}=cfg,period=mode==='ampm',two=['elapsed','compound'].includes(mode);
 const h=src?.number??unusedNumber(period?[6,7,8,9]:range(1,mode==='hour'||mode==='half'?n:12));
 const minute=mode==='hour'?0:mode==='half'?30:mode==='minute'?pick(range(1,n).filter(v=>v%5)):
  mode==='short'?pick(range(0,n-1))*10:5*pick(range(1,Math.min(11,n)));
 const start=wrap(60*h+minute),pm=period&&pick([true,false]);
 const elapsed=two?5*pick(range(n-4,n)):0;
 const delta=mode==='compound'?5*pick(range(1,st+1))*pick([-1,1]):mode==='shift'?5*pick([n-1,n])*pick([-1,1]):0;
 const answer=two?elapsed+delta:wrap(start+delta)+(pm?720:0);
 const increment=mode==='minute'?1:mode==='short'?10:['hour','half'].includes(mode)?60:5;
 const unit=increment*Math.ceil(cfg.gap/2);
 const pool=shuffle([...new Set([unit,-unit,unit+increment,-unit-increment,2*unit,-2*unit])]);
 const options=[answer];
 if(period)options.push((answer+720)%1440);
 for(const offset of pool){
  if(options.length>=size)break;
  const v=two?answer+offset:wrap(answer+offset)+(pm?720:0);
  if((!two||v>0)&&!options.includes(v))options.push(v)
 }
 const setting=wrap(start+60*pick([-1,1])*Math.ceil(st/2)+5*Math.ceil(n/2));
 return {...quiz(answer,cfg,src,options),start,end:wrap(start+elapsed),two,pm,delta,setting}
}
function settingArt(t){
 const btn=(x,y,key,text,color)=>action(key,keyCap(x,y,118,84,words(0,0,text,46,sky),false,color,navy),
  (key.endsWith('60')?'1じかん':'5ふん')+(key.startsWith('add')?' すすめる':' もどす'));
 const step=(x,color,text,i)=>btn(x,274,'add-'+i,'＋',color)+btn(x,497,'sub-'+i,'−',color)+
  g(x,388,box(-80,-39,160,78,26,cream)+words(0,0,text,31,color));
 const hint=t.hint?g(CX,388,group('pulse',line('M0 0V-76','#ec4746',14,'transform="rotate('+t.answer*.5+')"')+
  line('M0 0V-96','#2969dc',10,'transform="rotate('+t.answer*6+')"')),.99):'';
 const prompt=t.mode==='setLater'?label(t.start)+' の '+minutes(t.delta)+' あとに あわせよう':label(t.answer)+' に あわせよう';
 return promptBar(prompt)+g(CX,386,dial(t.setting),1.08)+hint+
  step(216,'#c53334','じ',60)+step(964,'#1779c8','5ふん',5)+
  action('submit',keyCap(CX,695,320,104,words(0,0,'できた！',38,sky),t.hint===2&&t.setting===t.answer,'#139575','#085b56'),'できた')
}
function scenePicture(i){
 const night=i===2,y=i===0?8:-16;
 const light=night?dot(0,-10,36,'#ffed8e')+dot(16,-20,32,'#203960')+spark(-54,-22,14):
  g(0,y,repeat(10,j=>g(0,0,line('M0-29V-36',sun,5),1,j*36))+dot(0,0,24,'#ffcb28'));
 return box(-83,-58,166,116,25,night?'#203960':i?'#6dd9ff':'#ffcea2',sky,4)+light+
  path('M-80 18Q-39-1 0 22Q35-9 80 12V29Q80 55 56 55H-56Q-80 55-80 29Z',night?'#1d7666':'#57b959')+
  words(0,32,['あさ','ひる','よる'][i],23,sky)
}
function laterArt(t){
 const {mode,delta,start,end,clocks,picked,hint}=t;
 if(mode==='setLater')return settingArt(t);
 const shift=minutes(Math.abs(delta))+(delta<0?' まえ':' あと');
 const titles={noon:'ひだりから みぎの '+shift+'まで なんぷん？',intervals:'ながい じかんは どっち？',
  sceneHand:'みじかい はりと そらを みて よもう',timeline:'はやい じゅんに タップしよう',
  turns:'ながい はりが '+delta/60+'しゅう すると なんじ？',begin:'この とけいの '+minutes(delta)+' まえは？',
  between:'みじかい はりは どの あいだ？　いま なんじ？',matchScene:'えに あう とけいを えらぼう',
  narrow:'はりを よくみて　いま なんじ？'};
 let art=promptBar(titles[mode],114,990);
 if(t.pm)art=box(0,HEADER,1180,552,0,'#142954ee')+
  repeat(11,i=>spark(95+((147*i)%990),209+((81*i)%320),15))+art;
 const face=(x,y,m,k,hide=false)=>g(x,y,dial(m,hide&&!locked&&hint!==2)+
  (hint||locked?box(-113,144,226,66,24,cream)+words(0,177,label(m),30):''),k);
 if(t.sequence.length){
  const scene=mode==='matchScene';
  if(scene)art+=g(CX,244,scenePicture(Math.min(2,picked.length)),1.16);
  return art+clocks.map((m,i)=>{
   const x=230+360*i,j=picked.indexOf(i),guide=hint===2&&i===t.sequence[picked.length];
   const tag=j<0?question(0,0,.66,navy):scene?g(0,0,scenePicture(j),.76):words(0,0,j+1+'ばん',35);
   const card=face(x,484,m,.81)+keyCap(x,705,218,98,tag,guide,j<0?sky:'#fef4a6');
   return j<0?action('clock-'+i,card,(i+1)+'まいめの とけい'):card
  }).join('')
 }
 if(mode==='intervals'){
  art+=repeat(2,i=>{
   const x=315+i*550;
   return g(x,385,pad(522,348,cream)+words(0,-132,(i+1)+'ばん',35)+words(0,20,'→',43))+
    face(x-133,411,clocks[2*i],.59)+face(x+133,411,clocks[2*i+1],.59)
  })
 }else if(mode==='noon'){
  art+=face(318,357,start,.94)+face(862,357,end,.94)+words(CX,372,'→',70,sky)+
   [318,862].map((x,i)=>g(x,588,pad(205,54,cream)+words(0,0,i?'ごご':'ごぜん',30))).join('')
 }else{
  art+=face(CX,377,start,1.06,mode==='sceneHand');
  if(mode==='sceneHand')art+=g(212,373,scenePicture(t.pm?2:0),1.53);
  if(mode==='begin')art+=g(215,362,pad(240,237,cream)+
   path('M-49-94H49Q49-43 0-27Q49-7 49 37H-49Q-49-7 0-27Q-49-43-49-94Z','#b1eafa',navy,5)+
   path('M-37-71H37L0-28L42 30H-42L0-28Z','#faac2c')+words(0,77,minutes(delta),30))
 }
 return art+quizKeys(t,m=>{
  const text=mode==='intervals'?m+'ばん':mode==='noon'?minutes(m):
   (mode==='sceneHand'?(m>=720?'ごご ':'ごぜん '):'')+label(m);
  return words(0,0,text,Math.min(37,225/text.length))
 },251)
}
function draw(t){
 if(t.clocks)return laterArt(t);
 const {mode,delta,two,start,end,pm}=t;
 if(mode==='set')return settingArt(t);
 const shift=minutes(Math.abs(delta))+(delta<0?' まえ':' あと');
 const title={shift:shift+'は なんじ？',elapsed:'ひだりから みぎまで なんぷん？',
  compound:'ひだりから みぎの '+shift+'まで なんぷん？',short:'みじかい はりで よもう',ampm:'ごぜん？　ごご？'};
 let art=promptBar(title[mode]||'いま なんじ？',114,mode==='compound'?928:764);
 if(mode==='ampm'){
  const night=box(0,HEADER,1180,550,0,'#11264cd9')+g(237,334,dot(0,0,71,'#ffef96')+dot(28,-17,63,'#203960'))+
   repeat(11,i=>spark(96+(i*173)%1000,104+(i*61)%294,10));
  const day=g(229,335,repeat(12,i=>g(0,0,line('M0-94V-116',sun,13),1,30*i))+dot(0,0,73,sun,sky,6)+eyes(0,0,1.7,1));
  art=(pm?night:day)+g(970,417,clockCabin(),.45)+art
 }
 const clock=(x,m)=>{
  const hide=mode==='short'&&!locked&&t.hint!==2;
  const hint=t.hint?g(0,170,box(-104,-27,208,54,19,cream)+words(0,0,label(m),27)):'';
  return g(x,384,dial(m,hide)+hint,1.05)
 };
 art+=two?clock(305,start)+clock(875,end)+words(CX,382,'→',72,sky):clock(CX,start);
 return art+quizKeys(t,m=>{
  const text=two?minutes(m):mode==='ampm'?(m>=720?'ごご ':'ごぜん ')+label(m):label(m);
  return words(0,0,text,Math.min(37,225/text.length))
 },251)
}
function clockBridge(t){
 if(!t)return '';
 const {mode,start,end,clocks,answer}=t;
 function face(x,y,m,k,delay=0,lit=true){
  if(!Number.isFinite(m))return '';
  const clock=dial(m).replace(/<path d="([^"]*)"[^>]*\/>/g,(tag,d)=>glyphs.includes(d)?'':tag);
  const stars=lit?mirror(g(161,-139,group('bridgePop',path(starShape(39),sun,'#ed8d18',4)+
   spark(-7,-9,11),`style="--delay:${630+delay}ms"`))):'';
  return g(x,y,group('bridgeDial',clock,`style="--turn:${delay}ms"`)+stars,k)
 }
 let art;
 if(mode==='set'||mode==='setLater')art=face(CX,386,t.setting,1.08);
 else if(mode==='intervals'&&clocks?.length===4){
  art=clocks.map((m,i)=>face(315+Math.floor(i/2)*550+(i%2?133:-133),411,m,.59,
   i*80,Math.floor(i/2)===answer-1)).join('')
 }else if(t.sequence?.length&&clocks?.length===3){
  art=clocks.map((m,i)=>face(230+i*360,484,m,.81,Math.max(0,t.picked?.indexOf(i)??0)*130)).join('')
 }else if(mode==='noon')art=face(318,357,start,.94)+face(862,357,end,.94,190);
 else if(mode==='elapsed'||mode==='compound')art=face(305,384,start,1.05)+face(875,384,end,1.05,190);
 else if(t.format==='v4')art=belowBar(g(CX,12,group('solved',clockCabin())+face(0,287,answer*60,1),.97));
 else art=face(CX,clocks?377:384,answer??start,clocks?1.06:1.05);
 if(!art)art=face(CX,CY,start??answer,1);
 return art?group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+art):''
}
registerKazu('clock',{spec,generate,draw,bridge:clockBridge,background:()=>belowBar(clockLandscape(!q.two)),levelFor,
 action(act){
  if(act.startsWith('clock-')){
   const i=+act.slice(6);
   state.session.touched=true;
   if(i!==q.sequence[q.picked.length])wrong(i);
   else{q.picked.push(i);q.hint=0;if(q.picked.length===3)win();else nextMove()}
   return true
  }
  if(act==='submit'){state.session.touched=true;checkNumber(q.setting);return true}
  if(!/^(add|sub)-/.test(act))return takeNumber(act);
  const [op,n]=act.split('-'),d=op==='add'?+n:-n;
  q.setting=wrap(q.setting+d);nextMove();return true
 },
 describe:t=>({...numberPart(t),...gemPart(hour(t.start),t.start%60),minute:t.start%60})
})
}
