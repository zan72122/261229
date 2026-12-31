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

const vegetables=['pepper','tomato'];
const labels={pepper:'ピーマン',tomato:'トマト'};
function pepper() {
  const fruit='M-33-39Q-21-48-9-43L15-44Q34-48 43-34C58-18 43 2 42 25Q39 55 20 50Q1 65-17 52Q-39 56-42 26C-42 5-63-28-33-39Z';
  const stem='M-22-40Q-2-43-9-62L5-65Q10-51 8-47Q25-49 31-34L16-36L6-29L-6-36L-25-29Z';
  return path(fruit,'white','white',17)+path(stem,'white','white',15)+
    path(fruit,'#64c71b','#33940e',4.5)+
    path('M-47-19Q-36-38-18-33Q-30 42-10 48Q-33 60-38 27Q-38 5-47-19','#49b41a')+
    path('M22-35C40-40 49-25 43-4Q38 8 38 27Q37 52 17 48Q32 19 22-35','#49ad12')+
    path('M-13-36C-30-13-24 49-9 53Q10 62 19 44Q28 12 17-33Q1-47-13-36','#80d223')+
    line('M-19-19Q-27-11-20 35M23-21Q27 0 20 36','#48ad12',4.5)+
    path(stem,'#50a90e','#38940d',3)+
    line('M-34-17Q-37-11-34-4M-6-17Q-9-10-8-4','#c4ef65',7)+dot(-7,7,3.5,'#d8fa8b');
}
function tomato() {
  const fruit='M0-38C33-47 60-28 60 5C60 39 34 53 0 53C-36 53-60 36-60 6C-60-27-31-46 0-38Z';
  const calyx='M-4-41L-7-54L4-56L6-42Q20-49 36-39L19-35L31-25L9-29L0-19L-8-30L-32-24L-21-35L-35-39Q-20-47-4-41Z';
  return path(fruit,'white','white',17)+path(calyx,'white','white',15)+
    path(fruit,'#ff3c4e','#d7203b',4)+
    path('M-55 15Q-37 43 0 39Q41 37 54-14C69 25 38 51 0 51Q-46 50-55 15','#eb2441')+
    line('M-42-5Q-40-16-31-19','#ffb7af',10)+dot(-42,10,5,'#fff3c8')+
    path(calyx,'#64ac16','#438c17',3.5)+line('M-2-51L0-41','#a0d543',3);
}
const vegArt=id=>id==='pepper'?pepper():tomato();
function grass() {
  const hill='M-1500 702H150Q239 609 344 681Q391 701 461 740Q534 762 605 735Q683 764 766 724Q931 605 1046 676L1300 702H2700V2400H-1500Z';
  const tufts=[[151,692],[203,664],[243,664],[278,648],[312,654],[356,683],[391,703],
    [425,719],[498,746],[543,739],[576,742],[636,739],[713,742],[790,708],[827,686],
    [864,669],[903,657],[930,645],[965,650],[1002,665],[1042,678]];
  const sprig=path('M0 0L-14-14Q-17-24-5-17L2-10Q18-43 11-10L22-13Q26-9 12 0Z','#83b442');
  return path(hill,'#609638')+
    tufts.map(([x,y],i)=>dot(x,y,19+i%4*4,'#609638')).join('')+
    [[29,749],[292,718],[379,755],[573,772],[808,747],[934,702],[1152,756]]
      .map(([x,y],i)=>g(x,y,sprig,.7+i%3*.17)).join('');
}
function monster(side) {
  const body=side?'#f66b36':'#5ec42e';
  const rim=side?'#c34220':'#318824';
  const shade=side?'#df4e2a':'#42ad29';
  const dark=side?'#91392a':'#256d2c';
  const gaze=side?-4:4;
  const spikes=path('M-76 35L-99 18L-77 9L-98-11L-74-13L-88-42L-60-38L-66-65L-39-54L-40-84L-14-67L-5-95L11-69L33-86L36-61L58-65L55-40Z',dark,dark,6);
  const eyes=[-25,25].map(x=>g(x,-14,oval(0,0,20,23,'#fff','#00000012',3)+
    oval(gaze,-3,10,13,'#30344d')+dot(gaze-3,-7,3.6,'white'))).join('');
  const mouth=path('M-26 15Q0 24 26 15Q25 42 0 42Q-24 42-26 15Z','#683233','#683233',4)+
    path('M-16 35Q0 23 16 35Q0 46-16 35','#ff8e86')+
    path('M-19 18L-8 20L-14 29ZM19 18L8 20L14 29Z','white','white',2);
  const face=g(side?-5:5,0,
    group('open',group('blink',eyes,phase(2*side)))+
    group('happy',line('M-40-9Q-27-36-12-9M12-9Q27-36 40-9','#282d44',7))+
    oval(-46,10,12,7,'#ff9884')+oval(46,10,12,7,'#ff9884')+mouth);
  const creature=group('',spikes,`transform="scale(${side?-1:1} 1)"`)+
    path('M-80 63V2C-80-88 67-97 78-9Q82 26 80 64Z',body,rim,5)+
    path('M-77 7Q-65 57 3 50Q61 49 77 14V63H-77Z',shade)+face;
  return g(0,-160,group('monster',group('sway',creature,phase(side))))+
    [-1,1].map(k=>g(k*65,-104,oval(0,0,19,15,body,rim,4)+line('M-5 6V12M6 6V12',rim,3))).join('');
}
const signX=[123,1057],signY=608;

// p08 の正解は「少ない方」の看板。上位では余りも上下の２列に分ける。
function vegetableRows(counts,level){
 const row=(id,n)=>seq(5,i=>i<n?id:null);
 const fixed=[...row('pepper',5),...row('tomato',5)];
 const a=row('pepper',counts.pepper-5),b=row('tomato',counts.tomato-5);
 if(level===1)return fixed.concat(a.map((id,i)=>id||b[4-i]));
 const extra=a.concat(b);
 if(level===2)return fixed.concat(extra);
 return level===3?fixed.concat(shuffle(extra)):shuffle(fixed.concat(extra))
}
function vegetableSign(t,id,side){
 const stick=box(-13,79,26,1240,6,'#9a5525','#69391c',5)+line('M-4 105V203','#c38143',5);
 const correct=t.answer===id;
 const light=box(-97,-97,194,188,8,'#fff9bf','#ffcb20',10);
 const board=box(-104,-101,208,206,12,'#834421','#693721',5)+
  box(-100,-100,200,193,8,sky,'#b17741',7)+
  (correct&&locked?light:correct&&t.hint===2?group('pulse',light+box(-110,-107,220,218,14,'none',sun,9)):'')+
  g(0,0,vegArt(id),1.15);
 const attrs=`class="choice sign${locked&&correct?' correct':''}" data-veg="${id}" data-value="${id}"`;
 return g(signX[side],signY,stick+action('veg-'+id,board+monster(side),labels[id]+'の看板',attrs))
}
function compareArt(t){
 const guided=t.hint&&!locked;
 const layout=guided?vegetableRows(t.counts,2):t.layout;
 let matched=0;
 const rows=layout.map((id,i)=>{
  if(!id)return '';
  const x=308+i%5*141,y=(layout.length===15?151:104)+Math.floor(i/5)*150;
  let art=vegArt(id);
  if(guided){
   const paired=i<10||i%5<t.counts[t.answer]-5;
   if(paired)art=group('paired',art,'opacity=".52"')
  }
  if(id===t.answer)art=count((locked?dot(0,0,70,'#ffe348'):'')+art,matched++);
  return g(x,y,art,1,0,`data-kind="${id}"`)
 }).join('');
 const signs=t.phase==='answer'?vegetables.map((id,i)=>vegetableSign(t,id,i)).join(''):'';
 return belowBar(rows+signs)
}
function comparePreview(){
 return g(0,0,repeat(3,i=>g((i-1)*115,129,pepper(),.87))+repeat(2,i=>g((i-1)*115,265,tomato(),.87)))
}
function vegetableBridge(t){
 const side=vegetables.indexOf(t?.answer);
 if(side<0)return glitter(CX,CY);
 // 口・舌・歯をまとめて動かす。看板の monster 自体は変えない。
 const body=monster(side).replace(/<path [^>]*fill="#683233".*?(?=<\/g>)/,mouth=>group('jaw',mouth));
 const bite=g(side?-5:5,-101,group('bridgeBite',g(0,0,vegArt(t.answer),.72)));
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+g(CX,765,group('bridgeMonster',body+bite),2.1)+
  g(CX+(side?-212:212),264,group('bridgeFlash',path(starShape(51),sun,'#ed8d18',5)+spark(-8,-8,13))))
}
savedBoard('compare',{
 title:'かずくらべ',name:'かずくらべ',preview:comparePreview,
 field:'#fbf6e5',bar:'#689649',background:()=>belowBar(grass()),
 draw:compareArt,hint:hintStage,idle:()=>showChoices(1160),bridge:vegetableBridge,
 action(act){
  if(!act.startsWith('veg-'))return false;
  if(q.phase==='answer'){state.session.touched=true;game().answer(act.slice(4))}
  return true
 },
 answer(id){if(q.answer===id)win();else wrong(id)},
 points:t=>[[t.answer==='pepper'?198:982,551]],
 describe:t=>({...gemPart(t.counts[t.answer],vegetables.indexOf(t.answer)),answer:t.answer,big:Math.max(...Object.values(t.counts))})
});

// かずくらべ。数・長さ・重さ・時間で「小さい順」を共有する。
{
const spec=lessonTable([
 ['count',[2,3,4,5,6]],['close',[5,6,7,8,9]],['length',[3,4,5,6,7]],
 ['mass',[4,5,6,7,8]],['rank',[4,5,6,7,8]],['equal',[5,6,7,8,9]],
 ['gap',[6,7,8,9,10]],['size',[6,7,8,9,10]],['time',[2,3,4,5,6]],['compound',[4,5,6,7,8]],
 ['mixedRank',[6,7,8,9,10]],['covered',[6,7,8,9,10]],['metrics',[5,6,7,8,9]],
 ['twoPairs',[6,7,8,9,10]],['four',[6,7,8,9,10]],['transitive',[5,6,7,8,9]],
 ['restore',[5,6,7,8,9]],['middle',[5,6,7,8,9]],['opposite',[5,6,7,8,9]],['leaders',[6,7,8,9,10]]
]);
const levelFor=replayRange([[1,6],[4,9],[2,7],[3,8],[3,8],[4,9],[5,10],[5,10],[1,6],[3,8],
 [5,10],[5,10],[4,9],[5,10],[5,10],[4,9],[4,9],[4,9],[4,9],[5,10]]);
function laterCompare(cfg,src){
 const {mode,n,st,gap}=cfg,small=src?.number??unusedNumber([n-1,n]);
 const length=mode==='covered'?2:mode==='middle'?5:['twoPairs','four','opposite'].includes(mode)?4:3;
 const delta=mode==='covered'?pick(range(2,st+3)):Math.ceil(gap/2);
 const steps=seq(length,i=>small+(mode==='twoPairs'?i%2:i)*delta);
 const values=shuffle(steps);
 if(values.indexOf(small)===src?.placement)values.push(values.shift());
 const order=seq(length,i=>i).sort((a,b)=>values[a]-values[b]);
 const big=Math.max(...values),masses=values.slice();
 let sequence=order.slice(),answer=order[0],options=seq(length,i=>i),relations=[],groups=[];
 if(mode==='covered'){
  answer=big-small;options=null;sequence=[]
 }else if(mode==='metrics'){
  const offset=pick([1,2]);
  for(const [j,i] of order.entries())masses[i]=steps[(j+offset)%3]
 }else if(mode==='transitive'){
  relations=shuffle([order.slice(0,2),order.slice(1)]);
  sequence=[order[0]];options=[order[0],order[2]]
 }else if(mode==='restore'){
  sequence=[];answer=steps[1];options=[steps[0]-1,steps[1],big+1];
  if(cfg.size===4)options.push(big+2)
 }else if(mode==='opposite'){
  // 片方の端だけを逆にし、もう片方を同率の正解にしない。
  const reverse=pick([true,false]),ranks=reverse?[3,0,1,2]:[1,2,3,0];
  for(const [j,i] of order.entries())masses[i]=steps[ranks[j]];
  answer=order[reverse?0:3];sequence=[answer]
 }else if(mode==='leaders'){
  groups=values.map(v=>shuffle([v,...shuffle(range(1,v-1)).slice(0,2+Math.floor(st/2))]))
 }
 return {...quiz(answer,cfg,src,options),small,big,values,masses,groups,relations,sequence,order,picked:[],
  cover:mode==='covered'?pick([0,1]):-1,byMass:false,copies:st,showGap:!sequence.length}
}
function generate(cfg,src){
 if(cfg.lv>10)return laterCompare(cfg,src);
 const {mode,n,st}=cfg,small=src?.number??unusedNumber([n-1,n]);
 const time=mode==='time'||mode==='compound',rank=mode==='rank'||mode==='compound';
 const distance=mode==='close'?1:mode==='count'?pick([2,3]):mode==='gap'?pick(range(2,st+2)):
  time?Math.min(10-small,Math.ceil(cfg.gap/2)):Math.ceil(cfg.gap/2);
 const steps=rank?[small,small+1,small+1+distance]:[small,small+distance];
 if(mode==='equal')steps.push(pick(steps));
 // 最小のカードを選ぶ問題では、最小値との差を保ち、より大きい候補を足す。
 else if(!rank&&mode!=='gap'){
  for(let i=steps.length;i<cfg.size;i++)steps.push(steps.at(-1)+1)
 }
 const values=shuffle(steps),big=Math.max(...values);
 if(values.indexOf(small)===src?.placement)values.push(values.shift());
 const starts=values.map(v=>pick(range(1,Math.max(1,12-v))));
 const order=values.map((v,i)=>i).sort((a,b)=>values[a]-values[b]);
 const sequence=mode==='equal'?order.filter(i=>values[i]===steps[2]):rank?order:[order[0]];
 const answer=mode==='gap'||mode==='compound'?big-small:sequence[0];
 return {...quiz(answer,cfg,src),small,big,values,time,starts,sequence,picked:[],showGap:mode==='gap'}
}
const vegetable=i=>i===3?watermelon():i===2?g(0,0,orange(0,true),1.27):vegArt(vegetables[i]);
function picture(t,i,w){
 const {mode,small,big,values,starts}=t,v=values[i],img=vegetable(i);
 if(t.time){
  const start=starts[i],end=start+v;
  const x=values.length===4?34:0;
  return g(x,-68,clockFace(start),.41)+g(x,102,clockFace(end),.41)+
   g(x,16,path('M-10 -7H10L0 5Z','#15866b'))+
   words(x-112,-64,start+'じ',26)+words(x-112,104,end+'じ',26)
 }
 if(mode==='length'){
  const unit=Math.min(37,(w-80)/big),length=v*unit;
  return g(24-w/2,27,box(0,-29,length,58,16,i?'#fa7354':'#70c743',i?'#c74327':'#338920',4)+
   repeat(v,j=>line('M'+(j*unit+1)+' -18v36',sky,3))+g(length,0,img,.66)+
   line('M0-100V96','#a7794e',5,'stroke-dasharray="8 14"'))
 }
 if(mode==='mass'){
  const tray=Math.min(246,w-24);
  return g(0,-60,img,1.24)+box(-tray/2,14,tray,21,10,'#1d9488')+box(-106,28,212,130,26,'#6fd5bc','#188075',5)+
   box(-86,54,172,76,15,cream)+words(0,94,v*10+' g',39)
 }
 const cols=values.length===2?5:4,rows=Math.ceil(v/cols);
 const dx=Math.min((w-32)/cols,100),dy=Math.min(279/rows,108);
 const scale=Math.min(dx/137,dy/140)*(mode==='size'&&v===big?.56:1);
 return repeat(v,j=>g(...gridPoint(j,v,cols,0,14,dx,dy),count(img,j),scale))
}
// 同じ組はどちらからでも、中央を探すときは基準の同じ側なら順不同。
function eligible(t,i){
 const {mode,picked,sequence,values,order}=t;
 if(picked.includes(i))return false;
 if(mode==='twoPairs')return picked.length%2===0||values[picked.at(-1)]===values[i];
 if(mode==='middle')return (picked.length<2?order.slice(0,2):picked.length<4?order.slice(3):[order[2]]).includes(i);
 return sequence[picked.length]===i
}
const product=i=>i===4?apple(0,true):vegetable(i);
function laterArt(t){
 const {mode,values,order,picked,big,small,byMass,hint}=t;
 const ref=values[order[2]],step=picked.length;
 const titles={mixedRank:'かずの すくない じゅんに えらぼう',covered:'あわせて '+(big+small)+'こ　ふたつの さは？',
  metrics:byMass?'つぎは かるい じゅんに':'みじかい じゅんに えらぼう',twoPairs:'おなじ かずを ２まいずつ えらぼう',
  four:'すくない じゅんに ４まい えらぼう',transitive:'ふたつの うち ちいさいのは どっち？',
  restore:'まんなかの ながさは どれ？',middle:step<2?ref+'より みじかい ふたつ':step<4?ref+'より ながい ふたつ':'まんなかは どれ？',
  opposite:'ながさと おもさで　１ばんと さいごが ぎゃくなのは？',leaders:'いちばん ながい ぼうで くらべて　みじかい じゅんに'};
 let art=promptBar(titles[mode],114,1024);
 if(mode==='transitive'){
  const bunch=i=>repeat(t.copies,j=>g(...gridPoint(j,t.copies,2,0,0,95,76),product(i),t.copies===1?1.17:t.copies>4?.5:.64));
  art+=t.relations.map(([a,b],i)=>g(314+552*i,350,pad(498,258,cream)+g(-138,0,bunch(a))+
   words(0,0,'＜',71)+g(138,0,bunch(b)))).join('');
  return art+quizKeys(t,i=>g(0,0,product(i),.84),222)
 }
 if(mode==='restore'){
  return art+order.map((i,j)=>g(245+345*j,371,pad(286,341,j===1?'#fff4bc':sky)+
   words(0,-120,['いちばん みじかい','まんなか','いちばん ながい'][j],26)+g(0,-15,product(i),1.03)+
   (j===1&&!locked&&hint!==2?question(0,96,1,navy):numeral(values[i],0,96,1.68,navy)))).join('')+quizKeys(t)
 }
 const width=Math.min(464,1100/values.length-20);
 const bars=(v,y,selected=false)=>{
  const unit=(width-54)/big;
  return g(-width/2+26,y,box(0,-17,unit*v,34,10,selected?'#ffb323':'#1cb5a5')+
   repeat(v-1,j=>line('M'+unit*(j+1)+' -10v20',sky,2)),1,0,'data-length="'+v+'"')
 };
 art+=values.map((v,i)=>{
  const x=CX+(i-(values.length-1)/2)*(width+20),j=picked.indexOf(i),chosen=j>=0;
  const guide=hint===2&&!t.showGap&&eligible(t,i);
  const tag=mode==='twoPairs'?Math.floor(j/2)+1+'くみ':mode==='middle'?(j<2?'みじかい':j<4?'ながい':'まんなか'):j+1+'ばん';
  let body='';
  if(mode==='leaders'){
   const parts=t.groups[i];
   body=g(0,-149,product(i),.65)+parts.map((n,p)=>bars(n,-63+p*52,(hint||chosen)&&n===v)).join('')
  }else if(['middle','metrics','opposite'].includes(mode)){
   body=g(0,-128,product(i),.87)+bars(v,-20)+words(0,43,v+' cm',33);
   if(mode!=='middle')body+=g(0,125,box(-92,-39,184,78,16,byMass?'#bff4df':'#def4ff')+words(0,0,t.masses[i]*10+' g',32))
  }else if(i===t.cover&&!locked&&hint!==2)body=box(-134,-120,268,240,34,'#8852b1')+question(0,0,1.6,sky);
  else{
   const cols=4,dx=(width-26)/cols,dy=332/Math.ceil(v/cols);
   const k=Math.min(dx/147,dy/152)*(mode==='mixedRank'?1-.23*order.indexOf(i):1);
   body=repeat(v,p=>g(...gridPoint(p,v,cols,0,-5,dx,dy),count(product(i),p),k));
   if(hint)body+=words(0,182,v+'こ',26)
  }
  const card=keyCap(x,383,width,411,body,guide,chosen?'#fffbcc':sky,chosen?'#ffa528':'#9ecb68');
  if(t.showGap)return card;
  const foot=keyCap(x,688,Math.min(width-10,193),102,chosen?words(0,0,tag,29,sky):g(0,0,product(i),.65),
   guide,chosen?'#149473':sky,chosen?'#07615b':'#e19a2e');
  return chosen?card+foot:action('compare-'+i,card+foot,(i+1)+'まいめ','data-compare="'+i+'"')
 }).join('');
 return art+(t.showGap?quizKeys(t):'')
}
function draw(t){
 if(t.masses)return laterArt(t);
 const {mode,sequence,picked,values,showGap,time}=t,rank=sequence.length>1;
 const prompt=showGap?(time?'いちばん ながいのと みじかいのは なんじかん ちがう？':'おおい ほうは いくつ おおい？'):
  ({length:'いちばん みじかいのは どれ？',mass:'いちばん かるいのは どれ？',rank:'すくない じゅんに えらぼう',
    equal:'おなじ かずの ふたつを えらぼう',time:'じかんが いちばん みじかいのは どれ？',
    compound:'じかんの みじかい じゅんに えらぼう'}[mode]||'かずが いちばん すくないのは どれ？');
 const width=values.length===2?488:values.length===3?338:252;
 let art=promptBar(prompt,116,time?1000:780);
 art+=values.map((v,i)=>{
  const x=CX+(i-(values.length-1)/2)*(width+32),j=picked.indexOf(i),chosen=j>=0;
  const guide=t.hint===2&&!showGap&&!chosen&&(mode==='equal'?sequence.includes(i):i===sequence[picked.length]);
  const selected=chosen||guide;
  const top=words(0,-161,chosen?(mode==='equal'?'おなじ':rank?j+1+'ばん':'○'):t.hint?(mode==='mass'?v*10+' g':v+(time?'じかん':'')):'',29,'#126555');
  const body=keyCap(x,380,width,398,picture(t,i,width)+top,guide,selected?'#fff9bd':sky,selected?'#ffae1b':'#abd174');
  if(showGap||chosen)return body;
  const label=time?(i+1)+'まいめの とけい':(labels[vegetables[i]]||['みかん','すいか'][i-2])+'のカード';
  const tag=g(x,685,monster(i%2),.41)+keyCap(x,697,172,103,time?words(0,0,'えらぶ',28):g(0,0,vegetable(i),.64),guide);
  return action('compare-'+i,body+tag,label,'data-compare="'+i+'"')
 }).join('');
 if(showGap)return art+quizKeys(t);
 return art+picked.map(i=>{
  const x=CX+(i-(values.length-1)/2)*(width+32);
  return keyCap(x,683,172,103,words(0,0,'✓',53,sky),false,'#23b788','#178572')
 }).join('')
}
function compareBridge(t){
 if(vegetables.includes(t?.answer))return vegetableBridge(t);
 const valid=i=>Number.isInteger(i)&&Number.isFinite(t?.values?.[i])&&(!t.time||Number.isFinite(t.starts?.[i]))&&
  (t.mode!=='length'||t.big>0);
 const picked=Array.isArray(t?.picked)?t.picked.filter(valid):[];
 // 差や長さを答えたときの数値はカード番号ではない。
 const single=!picked.length;
 if(single){
  if(t?.showGap||!valid(t?.answer))return glitter(CX,CY);
  picked.push(t.answer)
 }
 const n=picked.length,cols=t.values.length;
 const w=t.masses?Math.min(464,1100/cols-20):cols===2?488:cols===3?338:252;
 const step=w+(t.masses?20:32);
 function card(i){
  const v=t.values[i];
  // 長さを比べる上級盤では、5枚目のりんごも元のカードのまま使う。
  if(['middle','metrics','opposite','leaders'].includes(t.mode)){
   const bars=t.mode==='leaders'?t.groups?.[i]:[v],unit=(w-54)/t.big;
   if(!bars?.length||!Number.isFinite(unit))return product(i);
   const leaders=t.mode==='leaders';
   return g(0,leaders?-149:-40,product(i),leaders?.65:.87)+bars.map((a,j)=>g(-w/2+26,leaders?-63+j*52:68,
    box(0,-17,unit*a,34,10,a===v&&bars.length>1?'#ffb323':'#1cb5a5')+
    repeat(a-1,p=>line('M'+unit*(p+1)+' -10v20',sky,2)))).join('')
  }
  if(t.mode==='transitive')return product(i);
  if(t.mode==='mixedRank'&&Array.isArray(t.order)){
   const dx=(w-26)/4,dy=332/Math.ceil(v/4);
   const k=Math.min(dx/147,dy/152)*(1-.23*t.order.indexOf(i));
   return repeat(v,j=>g(...gridPoint(j,v,4,0,-5,dx,dy),product(i),k))
  }
  // 時刻・重さの説明と、文字盤のパスで描かれた数字だけを除く。
  const art=picture(t,i,w).replace(/<text\b[^>]*>[^<]*<\/text>/g,'');
  return t.time?art.replace(/<path d="([^"]*)"[^>]*\/>/g,(tag,d)=>glyphs.includes(d)?'':tag):art
 }
 const cards=picked.map((index,i)=>{
  const x=CX+(i-(n-1)/2)*step;
  const face=t.masses?keyCap(0,0,w,411,card(index),false,'#fffbcc','#ffa528'):
   keyCap(0,0,w,398,card(index),false,'#fff9bd','#ffae1b');
  return g(x,t.masses?383:380,group(single?'bridgePop':'bridgeHop',face,`style="--delay:${i*130}ms"`))
 }).join('');
 const star=g(CX+(n-1)*step/2,116,group('bridgeFlash',path(starShape(43),sun,'#ed8d18',4)+spark(-8,-8,12)));
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+cards+star)
}
registerKazu('compare',{spec,generate,levelFor,draw,bridge:compareBridge,
 action(act){
  if(!act.startsWith('compare-'))return takeNumber(act);
  const i=+act.slice(8);
  if(q.showGap||q.picked.includes(i))return true;
  state.session.touched=true;
  const ok=q.masses?eligible(q,i):q.mode==='equal'?q.sequence.includes(i):q.sequence[q.picked.length]===i;
  if(!ok){wrong(i);return true}
  q.picked.push(i);
  if(q.picked.length<q.sequence.length)nextMove();
  else if(q.mode==='metrics'&&!q.byMass){
   q.byMass=true;q.sequence=q.order.slice().sort((a,b)=>q.masses[a]-q.masses[b]);
   q.picked=[];q.hint=0;nextMove()
  }
  else if(q.mode==='compound'){q.showGap=true;q.hint=0;nextMove()}
  else win();
  return true
 },
 describe:t=>({...gemPart(t.small,t.values.indexOf(t.small)),placement:t.values.indexOf(t.small),big:t.big,
  answer:t.answer,position:t.choices.indexOf(t.answer)})
})
}
