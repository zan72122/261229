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

// おなじものさがし（p07）
const angles=[0,45,90,135,180,225,270,315];
const expressions=['smile','laugh','surprise'];
const rabbitFaces={smile:'にっこり',laugh:'目を閉じて大笑い',surprise:'びっくり'};
function rabbit({angle,face}) {
  const fur='#ffbbc3', edge='#ed8699', inner='#ff5e74', ink='#633944';
  const ears=path('M-37-5Q-50-85-23-84C-6-84-10-44-7-7Z',fur,edge,3.8)+
    path('M-30-13Q-39-74-24-73Q-17-73-17-18Z',inner)+
    path('M6-6Q2-61 16-71Q34-82 46-57L48-32L34-26L34-9Z',fur,edge,3.8)+
    path('M14-11Q14-49 23-52Q33-54 30-12Z',inner)+
    path('M17-65C30-81 55-57 53-32C51-12 24-18 28-42Q30-58 17-65Z','#ffced2',edge,3.5)+
    line('M36-57Q42-52 42-43','#fff1ec',5);
  const eyes=[-1,1].map(k=>g(24*k,26,
    face==='laugh'?line('M-10 4Q0-15 10 4',ink,6):
      oval(0,0,face==='surprise'?8.5:6.2,face==='surprise'?11:8.4,ink)+dot(-2.1,-3.6,2.6,'#fff'))).join('');
  const mouth=face==='surprise'?oval(0,55,9,11,ink)+oval(0,60,5,3.5,'#ff7880'):
    face==='laugh'?path('M-15 42Q0 47 15 42C12 72-12 72-15 42',ink,ink,3)+
      path('M-10 56Q0 49 10 56Q0 69-10 56','#ff7a83'):
    line('M-12 46Q-6 55 0 45Q6 55 12 46M0 45V39',ink,4.5);
  const head=path('M0-16C-40-16-62 9-62 40C-62 71-35 82 0 82C35 82 62 71 62 40C62 9 40-16 0-16Z',fur,edge,4)+
    path('M-53 57Q-35 74 0 73Q39 73 56 54Q46 80 0 80Q-41 80-53 57','#ffa6b5')+
    oval(-40,42,11,7,'#ff8599')+oval(40,42,11,7,'#ff8599')+
    oval(0,48,24,20,'#fff1ed')+eyes+mouth+
    path('M-6 36Q0 33 6 36Q0 46-6 36',ink,ink,2.6);
  return g(0,0,ears+head,.94,angle);
}
function landscape() {
  const tree=box(-5,-58,10,65,4,'#95652e')+oval(0,-65,25,56,'#14ac68')+
    oval(-6,-74,18,40,'#65d34a')+line('M1-17V-77M1-46L11-58','#1d9d53',6);
  return g(27,732,tree,.88)+g(1153,732,tree,1.05)+
    repeat(86,i=>dot((i-24)*32,746,22+(i*13)%18,'#13b367'))+
    track(-1400,3980,1000);
}
function track(x,w,h){
  return box(x,733,w,h,0,'#a36438')+
    repeat(Math.ceil(w/49),i=>box(x+i*49,746,37,31,4,'#de9352'))+
    box(x,735,w,14,0,'#705148')+box(x,733,w,6,0,'#ffe0a4');
}
function trainWheel(x,r=22,rolling=false) {
  const spokes=rolling?group('bridgeWheel',line('M-15 0H15M0-15V15','#ffcf63',5)+
    dot(12,0,4,'#fff'),`style="--radius:${r/22}"`):'';
  return g(x,735-r,dot(0,0,r,'#804730','#59392e',4)+dot(0,0,r*.68,'#e08435')+
    spokes+dot(0,0,r*.38,'#ffec9c')+dot(0,0,r*.17,'#fff'));
}
const trainYellow='#ffec35', trainRim='#ee981c';
function engine(driver) {
  const cabin=driver?
    box(-9,-122,108,195,9,trainYellow,trainRim,5)+box(-18,-129,126,17,7,'#ff8430','#df6225',4)+
    box(-3,-108,96,99,12,'#ddfaff',trainRim,4)+g(45,-59,driver,.54):
    box(10,-73,79,146,6,trainYellow,trainRim,5)+box(0,-80,99,16,6,'#ff9a16')+
    box(22,-55,24,42,4,'#a2edff',trainRim,4)+box(55,-55,23,42,4,'#a2edff',trainRim,4);
  return box(-88,-22,36,90,6,'#ffb120',trainRim,5)+
    path('M-70-8L-78-82H-43L-50-8Z','#ffa126','#e27d18',4)+
    box(-85,-92,50,19,4,'#ff6934','#eb7624',4)+cabin+
    box(-80,-10,138,81,8,trainYellow,trainRim,4)+box(21,-6,64,72,0,trainYellow)+
    line('M-69 1H8','#fff79d',7)+
    box(-98,57,190,20,6,'#fb8630','#ea7527',4)+
    path('M-68 67L-99 102H-54Z','#fa5137','#d9642b',4)+
    g(0,-623,trainWheel(-48,23,!!driver)+trainWheel(54,32,!!driver));
}
function caboose(rolling=false) {
  const glass=rolling?[-37,37].map(x=>g(x,0,box(-28,-24,56,51,6,'#8ce8ff','#e28520',4)+
    line('M-16 2L-5-10M-3 8L11-7','#e8fcff',6))).join(''):
    box(-65,-24,56,51,5,'#ffb022')+box(9,-24,56,51,5,'#ffb022')+
    line('M-58-17H-16M16-17H58','#ffc944',6);
  return box(-83,-48,166,119,6,trainYellow,trainRim,5)+
    box(-92,-58,184,16,7,'#ff9b22')+glass+
    box(-91,60,182,16,4,'#ff9126')+g(0,-623,trainWheel(-51,22,rolling)+trainWheel(51,22,rolling));
}
const cabinY=598;

function cargo(model,k) {
  const board=box(-94,-90,188,180,9,model?'#fff':'#91542b',model?'#ffae23':'#713d23',7);
  const symbol=model?rabbit(model):
    line('M-22-19C-23-48 23-48 23-20C23-4 0-4 0 12','#e0a05a',14)+dot(0,35,8,'#e0a05a');
  return g(0,0,board+symbol,k);
}
const matchSpec=logicTable([
 ['exact',  {pairs:1,n:[3,3,4,4,5],rows:1}],
 ['more',   {pairs:1,n:[6,7,8,9,10],rows:2}],
 ['color',  {pairs:1,n:[6,7,8,9,10],rows:2,color:true}],
 ['angle',  {pairs:1,n:[7,8,9,10,11],rows:2,color:true,turn:true}],
 ['pairs',  {pairs:2,n:[8,9,10,11,12],rows:2,color:true,turn:true}],
 ['scale',  {pairs:2,n:[8,9,10,11,12],rows:2,color:true,turn:true,scale:true}],
 ['detail', {pairs:2,n:[9,10,11,12,13],rows:2,color:true,turn:true,detail:true}],
 ['grid',   {pairs:2,n:[14,15,16,17,18],rows:3,color:true,turn:true,detail:true}],
 ['three',  {pairs:3,n:[15,16,17,18,19],rows:3,color:true,turn:true,detail:true}],
 ['complex',{pairs:3,n:[17,18,19,20,21],rows:3,color:true,turn:true,detail:true,scale:true}],
 ['traps', {pairs:3,n:[20,21,22,23,24],rows:3,color:true,turn:true,detail:true}],
 ['sized', {pairs:3,n:[20,21,22,23,24],rows:3,color:true,turn:true,detail:true,scale:true}],
 ['quartet',{pairs:4,n:[20,21,22,23,24],rows:3}],
 ['memory',{pairs:4,n:[16,17,18,19,20],rows:3}],
 ['noTint',{pairs:4,n:[18,19,20,21,22],rows:3}],
 ['eliminate',{pairs:4,n:[15,16,17,18,19],rows:3}],
 ['odd',   {pairs:1,n:[13,15,17,19,21],rows:3}],
 ['linked',{pairs:4,n:[16,17,18,19,20],rows:3}],
 ['switch',{pairs:4,n:[15,16,17,18,19],rows:3}],
 ['rare',  {pairs:4,n:[19,20,21,22,23],rows:3}]
]);
// 図鑑には追加分だけ仕掛けも保存する。旧データは従来の条件で照合する。
const extendedModes=new Set(range(11,20).map(l=>matchSpec(l,1).mode));
function matchLevel(lv,src){
 if(!src)return lv;
 return nearestLevel(lv,l=>src.mode?matchSpec(l,1).mode===src.mode:l<=10&&matchSpec(l,1).pairs===(src.pairs??src.number))
}
const furs=[
 ['#ffbbc3','#ed8699','#ffced2','#ffa6b5'],
 ['#83deff','#309ecd','#bcefff','#5fc5f9'],
 ['#ffde6d','#df9e22','#fff5b0','#f6bd53'],
 ['#82edbd','#37af84','#ccffe4','#56d39c'],
 ['#d5b6ff','#9570dd','#efddff','#bb92f0']
];
const cardKey=c=>[c.face,c.tint,c.angle,c.pin].join('/');
// 4組以上では表情を重複可とし、各レベルの照合条件で候補を作り分ける。
function matchSet({mode,n,rows,pairs,st},src){
 const colors=shuffle(range(0,4)),faces=shuffle(expressions);
 const deck=shuffle(faces.flatMap(face=>colors.flatMap(tint=>angles.flatMap(angle=>
  [1,2].map(pin=>({face,tint,angle,pin}))))));
 let samples=deck.slice(0,pairs),targets=samples,rules=[];
 let others=deck.slice(pairs),ordered=false;
 if(mode==='odd'){
  const twins=others.slice(0,(n-1)/2);
  others=twins.concat(twins)
 }
 if(mode==='noTint'){
  const shapes=deck.filter(c=>c.tint===colors[0]);
  samples=shapes.slice(0,pairs).map((c,i)=>({...c,tint:colors[i]}));
  targets=samples.map((c,i)=>({...c,tint:colors[i+1]}));
  others=shapes.slice(pairs).map(c=>({...c,tint:pick(colors)}))
 }
 if(mode==='eliminate'||mode==='linked'){
  // 同じ向き・表情の中で、先に確定したカードだけを外すと次が一意になる。
  ordered=true;
  const base=deck[0],linked=mode==='linked';
  targets=[[0,1],[0,2],[1,2],[1,1]].map(([i,pin])=>({...base,tint:colors[i],pin}));
  rules=linked?['exact','tint','exact','tint']:['exact','tint','pin','tint'];
  samples=targets.map((c,i)=>rules[i]==='pin'?{...c,tint:colors[0]}:rules[i]==='tint'?{...c,pin:3-c.pin}:c);
  others=deck.filter(c=>c.face!==base.face||c.angle!==base.angle)
 }
 if(mode==='switch'){
  ordered=true;
  rules=['color','color','face','face'];
  targets=seq(4,i=>({...deck[i],tint:colors[i],face:faces[i<2?2:i-2]}));
  samples=targets.map((c,i)=>({...c,angle:(c.angle+90)%360,
   ...(i<2?{face:faces[i]}:{tint:colors[0]})}));
  others=deck.filter(c=>colors.indexOf(c.tint)>=2&&c.face===faces[2])
 }
 if(mode==='rare'){
  // 色だけで候補が1枚、2枚、3枚に絞れる順に見本を並べる。
  const byColor=colors.map(tint=>deck.filter(c=>c.tint===tint));
  samples=targets=byColor.slice(0,4).map(group=>group[0]);
  others=[byColor[1][1],...byColor[2].slice(1,3),...shuffle([...byColor[3].slice(1),...byColor[4]])]
 }
 const cards=shuffle([...targets,...others.slice(0,n-pairs)]);
 const positions=()=>targets.map(c=>cards.indexOf(c));
 if(positions().join()===src?.positions)cards.push(cards.shift());
 return {mode,samples,sample:samples[0],cards,rows,cols:Math.ceil(n/rows),answer:positions(),
  rules,ordered,selected:[],phase:mode==='odd'?'answer':'present',previewMs:5200-460*st}
}
function makeMatch(cfg,src){
 if(cfg.lv>=13)return matchSet(cfg,src);
 const {mode,n,rows,pairs,turn,detail,scale,st}=cfg;
 const faces=shuffle(expressions),colors=shuffle(seq(5,i=>i));
 const samples=seq(pairs,i=>({face:faces[i],tint:colors[i],angle:turn?pick(angles):0,pin:detail?pick([1,2]):0}));
 const cards=samples.map(c=>({...c,k:mode==='sized'?pick([.62,.8]):scale?.62:1}));
 const seen=new Set(samples.map(cardKey));
 function add(card){
  if(cards.length>=n||seen.has(cardKey(card)))return;
  seen.add(cardKey(card));cards.push({...card,k:scale?pick([.62,.8,1]):1})
 }
 for(const c of samples){
  if(cfg.color)add({...c,tint:(c.tint+1)%5});
  if(turn)add({...c,angle:(c.angle+[135,90,67.5,45,22.5][st-1])%360});
  if(detail)add({...c,pin:3-c.pin});
  add({...c,face:pick(expressions.filter(f=>f!==c.face))})
 }
 const others=[];
 for(const face of expressions)for(const tint of colors){
  if(!cfg.color&&face===samples[0].face)continue;
  for(const angle of turn?angles:[0])others.push({face,tint,angle,pin:detail?pick([1,2]):0})
 }
 shuffle(others).forEach(add);
 const grid=shuffle(cards);
 const positions=()=>samples.map(c=>grid.findIndex(v=>cardKey(v)===cardKey(c)));
 if(positions().join()===src?.positions)grid.push(grid.shift());
 return {mode,samples,sample:samples[0],cards:grid,rows,cols:Math.ceil(n/rows),scale,answer:positions(),
  selected:[],phase:'present',previewMs:1800+pairs*420-210*st}
}
function bunny(c){
 const [fur,edge,tip,shade]=furs[c.tint];
 const art=rabbit(c).replaceAll('#ffbbc3',fur).replaceAll('#ed8699',edge)
  .replaceAll('#ffced2',tip).replaceAll('#ffa6b5',shade);
 const pin=c.pin?g(0,0,g(-25,-29,c.pin===1?path(starShape(20),'#ffbf05','#a8530c',3):
  dot(0,0,16,'#fc465d','#963149',3)+spark(-4,-4,7)),1,c.angle):'';
 return g(0,0,art+pin,c.k||1)
}
function matchBridge(t){
 const driver=t.samples?bunny(t.sample):rabbit(t.sample);
 const steam=g(-60,-104,repeat(3,i=>group('bridgePuff',dot(0,0,15,sky),`style="animation-delay:${i*150}ms"`)));
 const train=box(-150,65,400,15,6,'#985532')+g(-200,0,steam+engine(driver))+
  caboose(true)+g(194,0,caboose(true));
 return group('bridgeExpress',g(0,505,train,.84))
}
function pairCell(t,i){
 const row=Math.floor(i/t.cols),width=Math.min(250,1154/t.cols),height=404/t.rows;
 const n=Math.min(t.cols,t.cards.length-row*t.cols);
 return [CX+(i%t.cols-(n-1)/2)*width,68+height*(row+.5),width,height]
}
function pairSlot(t,j){
 const width=Math.min(210,797/(2*t.samples.length));
 return [CX+(2*j-(t.samples.length-1))*width,604,width/203]
}
function pairGrid(t){
 const {samples,answer,selected}=t;
 const rule=t.rules?.[selected.length];
 const labels={exact:'ぜんぶ おなじ',tint:'ピンは みない',pin:'いろは みない',color:'いろだけ おなじ',face:'かおだけ おなじ'};
 const titles={sized:'むきは おなじ ・ おおきさは ちがっても いいよ',memory:'おぼえた うさぎを さがそう',
  noTint:'いろは ちがっても いいよ',odd:'ペアに ならない １ぴきは？',rare:'めだつ いろから さがそう'};
 const title=rule?'ひだりから じゅんに ・ '+labels[rule]:titles[t.mode]||(t.scale?'おおきさが ちがっても いいよ':samples.length>1?'おなじ うさぎを ひとつずつ':t.mode==='angle'?'むきも おなじ うさぎは？':'おなじ うさぎは どれ？');
 const grid=t.phase==='present'?samples.map((c,j)=>g(CX+(j-(samples.length-1)/2)*Math.min(342,1140/samples.length),267,pad(270,270)+g(0,0,bunny(c),1.48))).join(''):
 t.cards.map((c,i)=>{
  const [x,y,w,h]=pairCell(t,i),chosen=selected.includes(i),goal=t.ordered?i===answer[selected.length]:answer.includes(i);
  const lit=chosen||!locked&&t.hint===2&&goal;
  const b=Math.min(245,h-14);
  const body=box((12-w)/2,-b/2+5,w-12,b,18,'#199acc')+
   box((12-w)/2,-b/2,w-12,b,18,chosen?'#fff3bb':'white',lit?'#ffb11c':'#afefff',lit?7:3)+
   g(0,0,bunny(c),Math.min(b,w-12)/187);
  const attrs=`class="card${chosen?' selected':''}" data-card="${i}" data-value="${i}" aria-pressed="${chosen}"`;
  const fade=t.hint===1&&(!t.ordered||rule==='exact')&&t.mode!=='odd'&&!samples.some(s=>s.face===c.face);
  return g(x,y,action('card-'+i,lit&&!chosen?group('pulse',body):body,
   `${i+1}枚目、${rabbitFaces[c.face]}、${c.angle}度`,attrs),1,0,fade?'opacity=".35"':'')
 }).join('');
 const pitch=pairSlot(t,0)[2]*203,edge=pitch*samples.length;
 if(t.mode==='odd'){
  const art=locked||t.hint===2?bunny(t.sample):question(0,0,1.35,'#a24723');
  return belowBar(words(CX,35,title,33)+grid+g(CX,605,pad(205,207)+art))
 }
 const train=box(CX-edge-62,673,2*edge+124,22,9,'#985532')+
  g(CX-edge-92,623,engine(),.94)+g(CX+edge+92,623,caboose(),.94)+samples.map((c,j)=>{
   const [x,y,k]=pairSlot(t,j),id=answer[j],done=selected.includes(id);
   const active=t.ordered&&j===selected.length;
   const covered=t.mode==='odd'||t.mode==='memory'&&t.phase==='answer'&&!done&&!t.hint;
   const pair=box(-196,-106,392,208,22,['#fc8a41','#b960cc','#159963','#3665c0'][j],active?'#ffff58':null,12)+
    box(-187,-94,174,187,16,'#fff8cd')+(covered?question(-101,0,1,'#975127'):g(-101,0,bunny(c),.94))+
    box(13,-94,174,187,16,done?'#fff':'#85473b')+
    (done?pickedArt(id,g(101,0,bunny(t.cards[id]))):question(101,0,1.05,'#ffc472'));
   return g(x,0,trainWheel(-pitch*.57)+trainWheel(pitch*.57)+
    box(-pitch*.97,675,1.94*pitch,24,6,trainYellow,trainRim,5)+g(0,y,pair,k)+
    (t.ordered?words(0,517,labels[t.rules[j]],22,active?'#7b2d10':'#205078'):''))
  }).join('');
 const again=t.mode==='memory'&&t.phase==='answer'&&!locked?
  g(CX,506,action('remember',pad(190,48)+words(0,0,'もういちど',23),'見本をもう一度見る')):'';
 return belowBar(words(CX,35,title,33)+grid+group('train',train,'id="train"')+again)
}
function cardCenter(t,i){
 const cols=t.cards.length/2;
 return [CX+(i%cols-(cols-1)/2)*1165/cols,124+218*Math.floor(i/cols)]
}
function cardFace(model,w,selected,guide){
 const board=(fill,edge,b)=>box(-w/2,-100,w,200,11,fill,edge,b);
 const shine=board('#fff6bf','#ffbd27',9);
 return box(-w/2,-95,w,202,11,'#31b6ed')+board(sky,'#a0ecff',3)+
  (selected?shine+spark(w/2-25,-71,19,'#ffaf11')+spark(25-w/2,71,19,'#ffaf11'):
   guide?group('pulse',shine):'')+g(0,0,rabbit(model),Math.min(1,(w-12)/168))
}
function matchCard(t,model,i){
 const cols=t.cards.length/2,chosen=t.selected.includes(i),guide=t.hint===2&&t.answer.includes(i);
 const fade=t.hint===1&&model.face!==t.sample.face;
 const label=`${Math.floor(i/cols)+1}行${i%cols+1}列、${model.angle}度、${rabbitFaces[model.face]}`;
 const attrs=`class="card${chosen?' selected':''}" data-index="${i}" data-card="${i}" data-value="${i}" aria-pressed="${chosen}"`;
 return g(...cardCenter(t,i),action('card-'+i,cardFace(model,1165/cols-15,chosen,guide),label,attrs),
  1,0,fade?'opacity=".35"':'')
}
const carPitch=t=>t.answer.length===2?213:184;
const carX=(t,i)=>CX+(i-t.answer.length/2)*carPitch(t);
const carScale=t=>t.answer.length===2?1.05:.92;
function matchTrain(t){
 const n=t.answer.length,pitch=carPitch(t),start=carX(t,0),end=carX(t,n),k=carScale(t);
 const art=box(start-pitch,678,end-start+2*pitch,16,6,'#9c5731')+
  g(start-pitch-9,623,engine())+g(end+pitch+9,623,caboose())+
  repeat(n+1,i=>{
   const base=trainWheel(-pitch*.30)+trainWheel(pitch*.30)+box(-pitch*.48,681,pitch*.96,21,5,'#ffbc12',trainRim,4);
   const id=t.selected[i-1];
   // 先頭はお手本の席。「？」は探す枚数だけ表示する。
   let board='';
   if(i)board=id==null?cargo(null,k):pickedArt(id,count(cargo(t.sample,k),i-1));
   else if(t.phase==='answer'){
    const edge=t.hint===1&&!locked?group('pulse',box(-94*k,-90*k,188*k,180*k,9,'none',sun,9)):'';
    board=group('sample',cargo(t.sample,k)+edge,'id="sample"')
   }
   return g(carX(t,i),0,base+g(0,cabinY,board))
  });
 return group('train',art,'id="train"')
}
function matchArt(t){
 const grid=t.phase==='present'?g(CX,233,cargo(t.sample,1.95*carScale(t)),1,0,'id="sample"'):
  t.cards.map((model,i)=>matchCard(t,model,i)).join('');
 return belowBar(matchTrain(t)+grid)
}
function matchPreview(){
 const sample={angle:0,face:'smile'};
 const cards=[sample,{angle:90,face:'smile'},{angle:0,face:'laugh'},{angle:315,face:'surprise'},sample,{angle:180,face:'laugh'}];
 const grid=cards.map((model,i)=>g((i%3-1)*121,77+119*Math.floor(i/3),cardFace(model,218),.52)).join('');
 const train=matchTrain({answer:[0,4],selected:[],sample,phase:'answer'});
 return grid+g(-CX*.35,135,track(30,1120,140)+train,.35)
}
registerType('match',{
 title:'おなじものさがし',name:'おなじものさがし',preview:matchPreview,
 field:'#66d9ff',bar:'#1499c7',background:()=>belowBar(landscape()),
 spec:matchSpec,generate:makeMatch,levelFor:matchLevel,bridge:matchBridge,
 draw:t=>t.samples?pairGrid(t):matchArt(t),hint:hintStage,idle:()=>showChoices(q.previewMs??1240),
 action(act){
  if(act==='remember'&&q.mode==='memory'&&q.phase==='answer'){
   q.phase='present';drawPuzzle();runIdle();return true
  }
  if(!act.startsWith('card-'))return false;
  if(q.phase==='answer')game().answer(Number(act.slice(5)));
  return true
 },
 answer(i){
  if(q.selected.includes(i))return;
  state.session.touched=true;
  if(q.ordered?i!==q.answer[q.selected.length]:!q.answer.includes(i)){wrong(i);return}
  q.selected.push(i);
  const car=q.selected.length;
  guideLast(q.answer.length-car);
  if(q.samples&&q.mode!=='odd'){
   const [x,y,k]=pairSlot(q,q.answer.indexOf(i));
   flyToPicked(i,bunny(q.cards[i]),pairCell(q,i),x+101*k,y,k)
  }else if(!q.samples)flyToPicked(i,cargo(q.sample,carScale(q)),cardCenter(q,i),carX(q,car),cabinY);
  if(car===q.answer.length)win();
  else{tone(565+car*95,0,.24,.05);save();drawPuzzle()}
 },
 points:[[CX,HEADER+480]],
 describe(t){
  // 上段左から下段右まで、カード枠の青と選んだ枠の黄をそのまま珠にする。
  const colors=t.cards.map((_,i)=>t.answer.includes(i)?1:2);
  return {part:'strand',number:t.answer.length,pairs:t.samples?.length,colors,color:t.answer[0]%6,...t.sample,positions:t.answer.join(),...(extendedModes.has(t.mode)?{mode:t.mode}:{})}
 }
});
