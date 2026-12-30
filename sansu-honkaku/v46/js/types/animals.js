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

const chips=[
  {face:'#269de4',edge:'#1477b9',shine:'#71ccff'},
  {face:'#ef3972',edge:'#c82959',shine:'#ff85a4'},
  {face:'#ffde31',edge:'#efa124',shine:'#fff494'}
];
const birdInk='#263149';
function fence() {
  // 柵を画面の端まで延ばす。
  const bolt=dot(0,1,8,'#cc8734')+dot(0,-2,7,'#fffcdf')+dot(-1,0,4,'#ffe8b8');
  return box(-1700,379,4580,2000,0,'#608775')+
    box(-1700,384,4580,18,0,'#406e5a')+
    repeat(31,i=>g(50+108*(i-10),0,
      box(-19,135,38,246,12,'#dfa447','#cd8935',3)+
      box(-16,135,32,34,9,'#ffedbf')+line('M-12 141H12','white',4)))+
    box(-1700,158,4580,214,2,'#d19436')+
    box(-1700,165,4580,188,2,'#f8c25c')+
    box(-1700,164,4580,14,0,'#ffe09a')+
    box(-1700,305,4580,54,0,'#f7d48b')+
    box(-1700,300,4580,7,0,'#e6a03c')+
    repeat(15,i=>g((i-5)*254,0,
      line('M-19 199Q26 194 54 198T114 199M144 286Q191 280 209 285M78 345Q137 350 151 345','#e9ad4e',5)+
      line('M-15 324Q42 327 60 324M175 196Q198 192 210 194','#ffe4a2',5)))+
    repeat(31,i=>g(50+108*(i-10),0,g(0,174,bolt)+g(0,349,bolt)))+
    box(-1700,378,4580,9,0,'#f5f4d5');
}
function animal(isChick,i,icon=false) {
  const body=isChick?'#ffeb40':'#4bbdff';
  const edge=isChick?'#ec9f16':'#1683c6';
  const wing=isChick?'#ffce25':'#229ce8';
  const belly=isChick?'#fff9af':'#d8f6ff';
  const crest=isChick?
    path('M-10-35Q-20-62-5-52L1-44Q6-63 14-51L11-35',body,edge,3):
    path('M-19-34Q-25-58-7-46Q-7-64 9-50L17-33',wing,edge,3);
  const eyes=[-15,15].map(x=>oval(x,-5,5.5,8,birdInk)+dot(x-1,-8,2,'white')).join('');
  const beak=isChick?
    path('M-10 5Q0-6 10 5Q0 21-10 5','#ff9024','#de7213',2):
    path('M-10 5Q0-3 10 5Q0 17-10 5','#ffb51a','#de771c',2);
  const art=[-1,1].map(k=>g(15*k,0,
    line('M0 35V47M-7 48H7','#e88221',6))).join('')+crest+
    (isChick?oval(0,1,43,43,body,edge,3.5):
      path('M-40-6C-40-54 39-57 40-8C49 24 31 43 0 43C-34 43-48 23-40-6Z',body,edge,3.5))+
    oval(0,25,26,16,belly)+
    [-1,1].map(k=>g(38*k,16,oval(0,0,10,17,wing,edge,2.8),1,32*k)).join('')+
    oval(-28,6,7,4,'#ff9e87')+oval(28,6,7,4,'#ff9e87')+
    group('open',icon?eyes:group('blink',eyes,`style="--offset:${-i*.53}s"`))+
    group('happy',line('M-21-2Q-15-14-9-2M9-2Q15-14 21-2',birdInk,4))+beak;
  if(icon)return art;
  return oval(0,51,40,7,'#dd993d')+
    group('birdLight',oval(0,0,54,62,'#fff793','white',5)+spark(43,-44,18)+spark(-48,32,15))+
    group('birdBody',group('sway',art,phase(i)))+
    box(-54,-62,108,124,23,'transparent');
}
function chip(n,color,k=1) {
  const face=box(-49,-44,98,98,13,color.edge)+box(-49,-50,98,98,13,color.face)+
    line('M-36-43H35',color.shine,5);
  const glyph=n===undefined?g(0,0,animal(color===chips[1],0,true),.67):n===null?
    line('M-18-14C-18-37 19-37 19-15C19-3 0-3 0 10',birdInk,12)+dot(0,29,7.5,birdInk):
    numeral(n,0,1,n===10?1.53:1.83,color===chips[2]?birdInk:'white',7);
  return g(0,0,face+glyph,k);
}

function animalLabel(t,side){
 return t.hint||locked||!t.hidden.includes(side)
}
function animalRow(t){
 const step=Math.min(150,1070/t.answer),gap=60,first=CX-(step*(t.answer-1)+gap)/2;
 return t.counts.map((n,side)=>{
  const start=side*t.counts[0],left=first+side*gap+step*start;
  const label=side?'ひよこ':'青い鳥';
  const chipArt=animalLabel(t,side)?g(left+(n-1)*step/2,74,chip(n,chips[side],.97)):'';
  return chipArt+repeat(n,i=>{
   const index=start+i,lit=t.lit.includes(index);
   const attrs=`class="animal${lit?' lit':''}" data-animal="${index}" aria-pressed="${lit}"`;
   return g(left+step*i,239,action('animal-'+index,count(animal(side,index),index),label+(i+1)+'羽目',attrs))
  })
 }).join('')
}
function equation(t){
 // 数字を伏せるときも、同じ鳥の絵で２つの群との対応を残す。
 const term=side=>chip(animalLabel(t,side)?t.counts[side]:undefined,chips[side],1.09);
 const terms=g(310,0,term(0))+line('M414 0H464M439-25V25','#fffef5',13)+g(568,0,term(1));
 return g(0,492,(t.hint&&!locked?group('pulse',terms):terms)+
  g(863,0,chip(locked?t.answer:null,chips[2],1.13),1,0,'id="sum"'))
}
function animalsArt(t){
 const keys=numberKeys(t,(n,i,hint)=>{
  const key=box(-73,-59,146,142,15,'#427460')+box(-70,-62,140,138,14,'#d89823')+
   box(-70,-69,140,136,14,'#ffda44')+box(-60,-59,120,114,8,'#fffeff')+
   numeral(n,0,-3,n===10?2.05:2.27,birdInk,6.8);
  const ring=hint?group('pulse',box(-76,-75,152,158,19,'none','#fff8a6',10)):'';
  return g(CX+(i-(t.choices.length-1)/2)*184,662,key+ring)
 });
 return belowBar(animalRow(t)+group('formula',t.phase==='answer'?equation(t):'','id="formula"')+
  group('sumKeys',keys))
}
function animalPreview(){
 return g(0,184,g(-119,0,animal(0,0))+g(-16,0,animal(0,1))+g(112,0,animal(1,2))+
  g(-90,126,chip(2,chips[0],.77))+line('M-22 126H22M0 104V148','#397f76',10)+
  g(90,126,chip(1,chips[1],.77)),1.08)
}
savedBoard('animals',{
 title:'どうぶつあわせ',name:'どうぶつあわせ',preview:animalPreview,
 field:'#d3eff4',bar:'#397f76',background:()=>belowBar(fence()),
 draw:animalsArt,bridge:t=>modules.animals.bridge(t),answer:checkNumber,hint:hintStage,
 idle(){
  if(q.phase==='present')timers.reset=setTimeout(()=>{$('#formula').innerHTML=equation(q)},500);
  showChoices(1290)
 },
 action(act){
  if(!act.startsWith('animal-'))return takeNumber(act);
  const i=Number(act.slice(7)),el=scene.querySelector(`[data-animal="${i}"]`);
  const lit=el.classList.toggle('lit');el.setAttribute('aria-pressed',lit);
  q.lit=lit?[...q.lit,i]:q.lit.filter(v=>v!==i);
  state.session.touched=true;save();tone(430+26*q.lit.length,0,.26,.048);
  const body=el.querySelector('.birdBody');
  body.classList.remove('beat');body.getBoundingClientRect();body.classList.add('beat');
  return true
 },
 points:[[863,544]],describe:t=>({...numberPart(t),left:t.counts[0],hidden:t.hidden})
});

// どうぶつあわせ。取り分け問題はどの鳥を残しても、種類ごとの数で判定する。
{
const spec=lessonTable([
 ['five',[3,3,4,5,5]],['ten',[6,7,8,9,10]],['pairs',[6,7,8,9,10]],
 ['three',[7,8,10,11,12]],['more',[5,6,7,8,9]],['twenty',[12,14,16,18,20]],
 ['leave',[5,6,7,8,9]],['two',[6,7,8,9,10]],['hut',[8,10,12,14,16]],['compound',[10,12,14,16,18]],
 ['threeHut',[12,14,16,18,20]],['twoLeave',[10,12,14,16,18]],['stages',[12,15,18,21,24]],
 ['thirty',[22,24,26,28,30]],['twoWays',[12,14,16,18,20]],['transfer',[12,14,16,18,20]],
 ['build',[13,15,17,19,21]],['bundles',[14,16,18,20,22]],['even',[12,14,16,18,20]],['largest',[16,18,20,22,24]]
]);
const levelFor=replayRange([[2,5],[5,10],[5,10],[6,12],[2,9],[11,20],[4,9],[5,10],[7,16],[9,18],
 [11,20],[9,18],[11,24],[21,30],[11,20],[11,20],[12,21],[13,22],[11,20],[15,24]]);
// かたまりは丸ごと選ぶ。全組み合わせを列挙し、どの解でも受け付ける。
function bundleTask(cfg,src,total){
 const {mode,st}=cfg;
 let packs;
 if(mode==='twoWays'){
  const [a,b]=shuffle(range(1,Math.floor((total-1)/2))).slice(0,2);
  packs=[a,b,total-a,total-b]
 }else if(mode==='largest'){
  const a=4+Math.floor(st/2);
  packs=[total-a-3,a,3,2,1]
 }else if(mode==='even'){
  const a=pick(range(2,Math.floor(total/2)));
  packs=[a,a+2,a+1,total-a,total-a-1]
 }else{
  const parts=splitTotal(total,3);
  packs=parts.concat(shuffle(range(2,Math.max(...parts)+2).filter(n=>!parts.includes(n))).slice(0,2))
 }
 packs=shuffle(packs);
 const solutions=[];
 for(let mask=1;mask<1<<packs.length;mask++){
  const ids=packs.map((_,i)=>i).filter(i=>mask>>i&1),n=sum(ids.map(i=>packs[i]));
  if(mode==='even'?ids.length===2&&n%2===0:n===total)solutions.push(ids)
 }
 return {...quiz(total,cfg,src),total,packs,solutions,counts:packs,goals:[total],lit:[]}
}
function generate(cfg,src){
 const {mode,n,st}=cfg;
 const total=src?.number??unusedNumber(range(Math.max(2,n-1),n));
 if(['twoWays','bundles','even','largest'].includes(mode))return bundleTask(cfg,src,total);
 if(cfg.lv>10){
  const dual=mode==='twoLeave',select=dual||mode==='build';
  const goals=dual?splitTotal(total,2):[total];
  const inside=goals.map(v=>select?pick(range(2,Math.min(v-1,st+3))):0);
  const extra=goals.map(()=>pick([st,st+1]));
  const counts=select?goals.map((v,j)=>v-inside[j]+extra[j]):splitTotal(total,mode==='transfer'?2:3);
  const birds=counts.map((v,j)=>seq(v,()=>j%2));
  const answer=mode==='stages'?total-counts[0]:total;
  const second=mode==='stages'?quiz(counts[2],cfg,src):null;
  return {...quiz(answer,cfg,src),total,goals,inside,counts,birds,select,dual,lit:[],second,
   hidden:mode==='threeHut'?pick([0,1,2]):-1,extra,original:counts.slice(),moved:false}
 }
 const select=['leave','two','compound'].includes(mode),dual=select&&mode!=='leave';
 const goals=dual?splitTotal(total,2):[total],inside=mode==='compound'?goals.map(v=>pick(range(1,v-1))):goals.map(()=>0);
 const need=goals.map((v,i)=>v-inside[i]);
 const extra=1+Math.floor(st/2);
 const counts=select?need.map(v=>v+extra):mode==='more'?[pick(range(1,total-1))]:splitTotal(total,mode==='three'?3:2);
 const birds=counts.map((v,j)=>seq(v,i=>mode==='pairs'||mode==='three'?(i+j)%2:j%2));
 const answer=mode==='more'?total-counts[0]:total;
 return {...quiz(answer,cfg,src),select,dual,goals,inside,counts,birds,lit:[],total,
  labels:['five','ten'].includes(mode)&&st<5||mode==='twenty'&&st<=2,hidden:mode==='hut'?pick([0,1]):-1}
}
function tally(t,j){return t.lit.filter(id=>Math.floor(id/100)===j).length+t.inside[j]}
function hut(n){
 return box(-72,-48,144,121,11,'#f4ae47','#9c5a30',5)+path('M-91-43L0-107L91-43Z','#e85b48','#a73c2d',6)+
  box(-49,-23,98,80,20,cream)+numeral(n,0,17,1.35,navy)
}
function packArt(t){
 const even=t.mode==='even',picked=t.lit,n=sum(picked.map(i=>t.packs[i]));
 const prompt=even?'ふたつ えらんで　２わずつ ペアに しよう':
  t.total+'わに なるように えらぼう'+(t.mode==='twoWays'?'　こたえは ２とおり':'');
 const guide=t.solutions.find(a=>picked.every(i=>a.includes(i)));
 const cards=t.packs.map((v,i)=>{
  const width=1080/t.packs.length,x=CX+width*(i-(t.packs.length-1)/2);
  const chosen=picked.includes(i),cols=Math.ceil(Math.sqrt(v)),pitch=Math.min(84,(width-34)/cols,218/Math.ceil(v/cols));
  const birds=repeat(v,j=>g(...gridPoint(j,v,cols,0,-26,pitch,pitch),count(animal(i%2,j),j),pitch/120));
  const help=t.hint===2&&(guide?!chosen&&guide.includes(i):chosen);
  return action('pack-'+i,keyCap(x,344,width-15,310,birds+words(0,118,v+' わ',31),help,
   chosen?'#bcffe0':cream,chosen?'#008264':'#cb822e'),v+'わの かたまり','aria-pressed="'+chosen+'"')
 }).join('');
 const dots=repeat(n,i=>g((Math.floor(i/2)-(Math.ceil(n/2)-1)/2)*34,0,
  dot(0,i%2?11:-11,9,i%2?'#0b9ad0':'#ec9032')));
 const status=even?(n?dots:words(0,0,'２くみ えらぼう',28)):words(0,0,n+' ／ '+t.total+' わ',36);
 return promptBar(prompt,114,945)+cards+g(CX,570,pad(658,78,cream)+status)+
  action('submit',keyCap(CX,703,280,107,words(0,0,'できた！',38,sky),t.hint===2&&guide?.length===picked.length,'#149473','#07615b'),'できた')
}
function draw(t){
 if(t.packs)return packArt(t);
 const {mode,select,dual,counts,inside,goals}=t;
 const title={leave:t.total+'わ だけ えらんで あとは のこそう',two:'いろごとに えらぼう',
  compound:'おうちの とりも いれて あわせよう',hut:'おうちの なかも たすと？',more:t.total+'わに するには あと なんわ？'};
 if(mode==='stages')title.stages=t.second?'ひだりだけ いるよ　あと なんわ？':'まんなかも きたよ　あと なんわ？';
 if(mode==='transfer')title.transfer=t.moved?'１わ うつったよ　あわせて なんわ？':'１わ みぎに うごかそう';
 if(mode==='build')title.build='おうちと あわせて '+t.total+'わ　のこりを えらぼう';
 if(mode==='twoLeave')title.twoLeave='おうちと あわせて　いろごとに えらぼう';
 let art=promptBar(title[mode]||'あわせて なんわ？',114,mode==='twoLeave'?960:730);
 const width=1080/counts.length;
 counts.forEach((n,j)=>{
  const x=CX+(j-(counts.length-1)/2)*width,hide=t.hidden===j&&!locked;
  let groupArt=box(-width/2+7,-132,width-14,264,27,'#fff7dd','#efb75e',5);
  if(mode==='stages'&&j>=(t.second?1:2)&&!locked)groupArt+=question(0,0,1.4,'#bd8837');
  else if(hide)groupArt+=g(0,5,hut(n),.97);
  else{
   const cols=Math.min(n,Math.ceil(n/2)+(n<4?1:0)),dx=Math.min(132,(width-38)/cols);
   groupArt+=repeat(n,i=>{
    const id=j*100+i,lit=t.lit.includes(id),kind=t.birds[j][i];
    const [px,py]=gridPoint(i,n,cols,0,0,dx,118);
    const help=select&&t.hint&&!lit&&tally(t,j)<goals[j]?group('pulse',dot(0,0,55,'#ffec70')):'';
    const attrs=`class="animal${lit?' lit':''}" data-animal="${id}" aria-pressed="${lit}"`;
    return g(px,py,action('animal-'+id,help+count(animal(kind,id),id),kind?'ひよこ':'あおいとり',attrs),Math.min(.92,dx/110))
   })
  }
  art+=g(x,325,groupArt);
  if(mode==='twoLeave')art+=g(x,627,box(-153,-23,306,46,21,cream)+words(0,0,t.extra[j]+'わ のこそう',25));
  if(mode==='transfer'&&!t.moved)art+=g(x,533,pad(194,74,cream)+words(0,0,n+'わ',35));
  if(select){
   const done=tally(t,j)===goals[j];
   const head=(inside[j]?g(-165,4,hut(inside[j]),.49):'')+g(-78,0,animal(mode==='build'?0:j,0,true),.7)+
    words(50,1,tally(t,j)+' ／ '+goals[j]+' わ',35);
   art+=g(x,535,box(-224,-58,448,116,25,done?'#bbffd7':cream)+head)
  }
 });
 if(mode==='stages'){
  const text=t.second?t.total+'わ − '+counts[0]+'わ ＝ ？':(t.total-counts[0])+'わ − '+counts[1]+'わ ＝ ？';
  return art+g(CX,538,pad(586,96,cream)+words(0,0,text,37))+quizKeys(t)
 }
 if(mode==='transfer'){
  if(!t.moved)return art+action('transfer',keyCap(CX,690,334,114,words(0,0,'１わ　→',41)),'１わ うごかす');
  return art+g(CX,535,pad(640,90,cream)+words(0,0,'はじめは　'+t.original.join(' わ と ')+' わ',32))+quizKeys(t)
 }
 if(select){
  const done=goals.every((v,j)=>tally(t,j)===v);
  return art+action('submit',keyCap(CX,mode==='twoLeave'?722:696,280,108,words(0,0,'できた！',38,sky),done,'#149473','#07615b'),'できた')
 }
 const labels=t.labels||locked||t.hint;
 const terms=counts.map((n,j)=>labels||t.hidden===j?numeral(n,0,0,1.5,sky):
  mode==='pairs'||mode==='three'?g(-17,0,animal(0,0,true),.49)+g(17,0,animal(1,0,true),.49):g(0,0,animal(t.original?t.birds[j][0]:j,0,true),.65));
 const missing=locked?numeral(t.answer,0,0,1.6,sun):question(0,0,.8,sun);
 if(mode==='more')terms.push(missing);
 terms.push(mode==='more'?numeral(t.total,0,0,1.6,sky):missing);
 art+=terms.map((term,i)=>g(CX+(i-(terms.length-1)/2)*207,538,term+
  (i?words(-104,0,i===terms.length-1?'＝':'＋',44,sky):''))).join('');
 return art+quizKeys(t)
}
function animalsBridge(t){
 if(!Array.isArray(t?.counts)||!t.counts.length||!Array.isArray(t.lit))return '';
 if(t.select&&!Array.isArray(t.inside)||t.format==='v4'&&!t.answer)return '';
 const {counts,lit,packs,select}=t,width=1080/counts.length;
 const total=packs?sum(lit.map(i=>packs[i])):select?lit.length+sum(t.inside):sum(counts);
 if(!total)return '';
 const gap=Math.min(125,680/Math.max(1,total-1));
 let index=0;
 function hop(kind,id,k){
  return group('bridgeHop',g(0,0,animal(kind,id,true),k),
   `style="--hop:${-26*k}px;--delay:${200+Math.round(index++*gap)}ms"`)
 }
 const art=counts.map((n,j)=>{
  const x=CX+(j-(counts.length-1)/2)*width;
  if(t.format==='v4'){
   const step=Math.min(150,1070/t.answer),start=j*counts[0],left=CX-(step*(t.answer-1)+60)/2+j*60;
   return repeat(n,i=>g(left+step*(start+i),HEADER+239,hop(j,start+i,1)))+
    g(x,HEADER+144,group('bridgeFlash',spark(0,0,29,gold)+spark(62,43,18)))
  }
  if(!n||(packs?!lit.includes(j):!t.birds?.[j]))return '';
  // かたまりはカード番号、個別の選択は群番号×100＋鳥の番号を保存している。
  const inside=t.inside?.[j]||0;
  const cols=packs?Math.ceil(Math.sqrt(n)):Math.min(n,Math.ceil(n/2)+(n<4?1:0));
  const dx=packs?Math.min(84,(width-34)/cols,218/Math.ceil(n/cols)):Math.min(132,(width-38)/cols);
  const cy=packs?344-26:325,dy=packs?dx:118,size=packs?dx/120:Math.min(.92,dx/110);
  const birds=repeat(n,i=>{
   const id=j*100+i;
   if(select&&!lit.includes(id))return '';
   return g(...gridPoint(i,n,cols,0,0,dx,dy),hop(packs?j%2:t.birds[j][i],id,size))
  });
  // 盤面の並びのまま窓に寄せる。先に小屋にいた鳥の分は窓の下に空けておく。
  const house=hut(inside).replace(numeral(inside,0,17,1.35,navy),'');
  const k=Math.min(inside?2.6:2.32,(width-15)/190),pitch=Math.min(23,90/Math.max(1,inside));
  const row=repeat(inside,i=>g((i-(inside-1)/2)*pitch,42,hop(j%2,i,pitch/114)));
  const w=(cols-1)*dx+size*106,h=(Math.ceil(n/cols)-1)*dy+size*110;
  const scale=Math.min(1,96*k/w,(inside?48:80)*k/h);
  const light=group('bridgeFlash',spark(-73,-78,12,gold)+spark(56,-96,15,gold)+spark(78,48,11));
  return g(x,cy-(inside?2:17)*k,house+(row?group('bridgePop',row,'style="--delay:.23s"'):'')+light,k)+
   g(x,cy,group('bridgeNest',birds,`style="--nest:${scale}"`))
 }).join('');
 if(!index)return '';
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+group('solved',art))
}
registerKazu('animals',{spec,levelFor,generate,draw,bridge:animalsBridge,
 answer(n){
  if(n===q.answer&&q.second){
   Object.assign(q,q.second,{second:null,hint:0});nextMove()
  }else checkNumber(n)
 },
 action(act){
  if(act==='transfer'){
   q.moved=true;q.counts[0]--;q.counts[1]++;q.birds[1].push(q.birds[0].pop());q.lit=[];
   nextMove();return true
  }
  if(act.startsWith('pack-')){
   const i=+act.slice(5);
   if(q.lit.includes(i))q.lit=q.lit.filter(j=>j!==i);
   else if(q.mode!=='even'||q.lit.length<2)q.lit.push(i);
   nextMove();return true
  }
  if(act==='submit'&&q.packs){
   state.session.touched=true;
   if(q.solutions.some(a=>a.length===q.lit.length&&a.every(i=>q.lit.includes(i))))win();else wrong(act);
   return true
  }
  if(act==='submit'){
   state.session.touched=true;
   if(q.goals.every((v,j)=>tally(q,j)===v))win();else wrong(act);
   return true
  }
  if(!act.startsWith('animal-'))return takeNumber(act);
  const id=+act.slice(7),j=Math.floor(id/100);
  if(q.lit.includes(id))q.lit=q.lit.filter(i=>i!==id);
  else if(q.select&&tally(q,j)>=q.goals[j]){tone(392);return true}
  else q.lit.push(id);
  tone(430+25*q.lit.length);touchSave();return true
 },
 describe:t=>({...numberPart(t),number:t.total,left:t.counts[0],goals:t.goals})
})
}
