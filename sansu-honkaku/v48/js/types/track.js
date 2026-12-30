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

// せんろつなぎ（p14）
{
const pitch=190, half=pitch/2, left=210, topY=102;
const cx=c=>left+half+pitch*c, cy=r=>topY+half+pitch*r;
const vectors=[[0,-1],[1,0],[0,1],[-1,0]]; // 上、右、下、左
const startX=109, endX=1068;
const direction=(from,to)=>vectors.findIndex(([x,y])=>from.c+x===to.c && from.r+y===to.r);
const ports=p=>[(1+p.turn)%4,((p.bend?2:3)+p.turn)%4];
const remaining=p=>p.spare||p.fixed?0:(p.limited||p.branch!=null)?(p.turn%4===p.goal?0:1):(p.goal-p.turn%4+4)%(p.bend?4:2);
const solution=pieces=>pieces.map(p=>({id:p.id,taps:remaining(p)}));
const trackSpec=logicTable([
 ['short',  {plan:'short',move:[1,2,2,3,4],extra:[0,0,1,1,1]}],
 ['long',   {plan:'long',move:[2,3,4,5,6]}],
 ['cross',  {plan:'cross',move:[3,4,5,6,7]}],
 ['spares', {plan:'cross',move:[3,4,5,6,7],spares:[1,1,2,2,2]}],
 ['stations',{plan:'fork',move:[3,4,5,6,7],stops:2,spares:2}],
 ['tunnel', {plan:'fork',move:[2,3,4,5,6],tunnel:true,spares:2}],
 ['visit',  {plan:'fork',move:[3,4,5,6,7],star:true,spares:[2,2,3,3,4]}],
 ['journey',{plan:'journey',move:[5,6,7,8,9],spares:[1,2,2,3,3]}],
 ['limits', {plan:'journey',move:[5,6,7,8,9],limited:[1,2,2,3,3],spares:2}],
 ['complex',{plan:'complex',move:[6,7,8,9,10],limited:[1,2,2,3,3],spares:[2,2,3,3,4],tunnel:true,star:true,stops:2}],
 ['crossVisit',{plan:'complex',move:[7,8,9,10,11],limited:[2,2,3,3,4],star:true,spares:4}],
 ['underground',{plan:'complex',move:[7,8,9,10,11],stops:2,tunnel:true,spares:4}],
 ['twoCross',{plan:'weave',move:[7,8,9,10,11],spares:[4,5,6,7,8]}],
 ['twoStars',{plan:'complex',move:[7,8,9,10,11],star:true,spares:4}],
 ['twin',   {plan:'twin',move:[8,9,10,11,12]}],
 ['ports',  {plan:'hills',move:[8,9,10,11,12]}],
 ['back',   {plan:'hills',move:[8,9,10,11,12]}],
 ['junction',{plan:'fork',move:[3,4,5,6,7],star:true,spares:2}],
 ['squares',{plan:'hills',move:[8,9,10,11,12]}],
 ['forced', {plan:'snake',move:[10,11,12,13,14]}]
]);
// 左の入口からたどる順。縦横の二度通るマスは直進専用の十字にする。
const plans={
 weave:[6,4,1,['URRDDLURRRDDLURR','RURRDDLURRRDDLUR','DDRRUULDRRRUULDRR','RRRDDLURRRUULDR']],
 twin:[6,4,0,['RDRURDRR','DRRURRDR','DRURDRURR','RRDRURDR']],
 hills:[6,4,0,['DRRURDDLLLDRRRRR','DDDRUURDDRURURD','RRRRRDLLLLLDRRRRR']],
 snake:[6,4,0,['RRRRRDLLLLLDRRRRR','DRRURDDLLLDRRRRR']],
 short:[3,2,0,['RDR','DRR','RRD']],
 long:[4,3,0,['RDRDR','RDDRR','DRRDR','RRDDR','DRDRR','RRDRD']],
 cross:[4,3,1,['RRULDDRR','RRRULLDDRR','RRRULDDR']],
 fork:[5,3,1,['RURDRR','RRURDR']],
 journey:[6,4,0,['DRRRULLDDRRRDR','DRRULDDRRRDR','DRRRRULLDDRRDR']],
 complex:[6,4,0,['DRRULDDRRDRUR','DRRULDDRRDRURD']]
};
// 図鑑には追加分だけ仕掛けも保存する。旧データは従来の条件で照合する。
const extendedModes=new Set(range(11,20).map(l=>trackSpec(l,1).mode));
function trackLevel(lv,src){
 if(!src)return lv;
 return nearestLevel(lv,l=>{
  const a=trackSpec(l,1);
  if(src.mode)return a.mode===src.mode;
  return l<=10&&a.plan===(src.plan||'long')&&a.move<=src.turns.length&&trackSpec(l,5).move>=src.turns.length
 })
}
function makeTrack(cfg,src){
 const {mode,plan,st,tunnel,star,stops,limited=0,spares=0}=cfg;
 const [cols,rows,start,paths]=plans[plan],done=sessionParts();
 const unused=paths.filter(path=>!done.some(s=>s.path===path));
 let path=src?.path??pick(unused.length?unused:paths);
 if(src?.drops){
  path='';
  for(let c=0;c<4;c++)path+='D'.repeat(src.drops.filter(x=>x===c).length)+(c<3?'R':'')
 }
 const mirror=src?.mirror??pick([true,false]),startRow=mirror?rows-1-start:start;
 function cells(path,startRow){
  const route=[{c:-1,r:startRow},{c:0,r:startRow}];
  for(const step of path+'R'){
   const {c,r}=route.at(-1),[x,y]=vectors['URDL'.indexOf(step)];
   route.push({c:c+x,r:r+(mirror?-y:y)})
  }
  return route
 }
 const route=cells(path,startRow),endRow=route.at(-1).r,pieces=[];
 const find=(c,r)=>pieces.find(p=>p.c===c&&p.r===r);
 function lay(route){
  for(const [i,cell] of route.slice(1,-1).entries()){
   const incoming=direction(cell,route[i]),outgoing=direction(cell,route[i+2]);
   const bend=(incoming+2)%4!==outgoing,old=find(cell.c,cell.r);
   if(old){old.cross=true;old.fixed=true;continue}
   const goal=seq(bend?4:2,i=>i).find(turn=>{
    const sides=ports({turn,bend});
    return sides.includes(incoming)&&sides.includes(outgoing)
   });
   pieces.push({...cell,id:'rail'+pieces.length,bend,goal,turn:goal})
  }
 }
 lay(route);
 let second;
 if(mode==='twin'){
  const start=startRow+(mirror?-2:2),other=src?.second?.path??pick(paths.filter(p=>p!==path));
  const next=cells(other,start);
  second={startRow:start,endRow:next.at(-1).r,path:other};
  lay(next)
 }
 const main=pieces.slice(),marks=[];
 const addSpare=(c,r,bend)=>{
  const turn=pick(bend?[0,1,2,3]:[0,1]);
  pieces.push({c,r,bend,goal:turn,turn,id:'rail'+pieces.length,spare:true})
 };
 // 分岐の反対側にも曲線を2枚置く。経路だけがつながっても指定駅や星を飛ばせない。
 if(plan==='fork'||plan==='complex'){
  const turn=plan==='fork'?path.indexOf('U'):3;
  const row=plan==='fork'?(mirror?2:0):(mirror?0:3),other=plan==='fork'?2-row:3-row;
  for(let i=0;i<2;i++){
   marks.push(find(turn+i,row));
   addSpare(turn+i,other,true)
  }
 }
 if(mode==='twoStars'){
  pick(main.slice(1,6).filter(p=>!p.fixed)).star=true;
  pick(marks).star=true
 }else if(star)pick(marks).star=true;
 if(mode==='junction'){
  // 2つの分岐器は上回りと下回りだけ。どちらもつながるが星を通るのは片方。
  for(const m of marks){
   const p=find(m.c,1),other=find(m.c,2-m.r);
   other.turn=other.goal=3-m.goal;
   other.fixed=true;
   p.branch=3-p.goal
  }
 }
 if(stops){
  const stations=star?[main[1],main.at(-1)]:marks;
  stations.forEach((p,i)=>p.station=i+1)
 }
 if(tunnel){
  const p=pick(main.slice(1,-1).filter(p=>!p.fixed&&!p.star&&!p.station&&!marks.includes(p)));
  p.tunnel=true;p.fixed=true
 }
 const empty=shuffle(seq(rows*cols,i=>[i%cols,Math.floor(i/cols)]).filter(([c,r])=>!find(c,r)));
 empty.slice(0,spares-(pieces.length-main.length)).forEach(([c,r])=>addSpare(c,r,pick([true,false])));
 const available=main.filter(p=>!p.fixed);
 shuffle(available.filter(p=>p.bend)).slice(0,limited).forEach(p=>p.limited=true);
 const amount=src?.turns.length??cfg.move;
 // 入口と制限ピースは必ず動かす。保存された回転箇所と同じなら並べ直す。
 const required=available.filter(p=>p===main[0]||p.limited||p.branch!=null||
  second&&p.c===0&&p.r===second.startRow);
 if(cfg.extra&&!required[0].bend)required.push(pick(available.filter(p=>p.bend)));
 let moved;
 for(let i=0;i<6;i++){
  moved=required.concat(shuffle(available.filter(p=>!required.includes(p)))).slice(0,amount);
  if(!src||!moved.every(p=>src.turns.includes(main.indexOf(p))))break
 }
 if(mode==='back')moved=available.slice(-amount);
 if(mode==='squares')moved=available.slice(0,amount);
 if(['back','squares','forced'].includes(mode)){
  for(const p of available)if(!moved.includes(p))p.fixed=true
 }
 const extra=shuffle(moved.filter(p=>p.bend&&!p.limited)).slice(0,cfg.extra??Math.floor(st/2));
 for(const p of moved){
  const delta=p.limited?2:extra.includes(p)?(st>3?3:2):1;
  p.turn=p.branch??(p.goal+4-delta)%4
 }
 const turns=moved.map(p=>main.indexOf(p));
 return {mode,plan,path,mirror,cols,rows,startRow,endRow,pieces,turns,...(second?{second}:{}),answer:solution(pieces),phase:'present',running:false}
}
function connectedRoute(t){
 const route=traceRail(t);
 if(route&&t.mode==='ports'&&route.length!==t.pieces.length)return null;
 if(route&&t.mode==='underground'&&!route.some(s=>s.p.tunnel))return null;
 if(route&&['forced','squares','back'].includes(t.mode)&&t.pieces.some(p=>!p.fixed))return null;
 if(route&&t.second){
  const other=traceRail({...t,...t.second});
  if(!other||other.some(s=>route.some(a=>a.p===s.p)))return null;
  route.other=other
 }
 return route
}
function traceRail(t){
 const {pieces,cols=4,startRow=0,endRow=2}=t,route=[];
 let c=0,r=startRow,entry=3;
 for(let i=0;i<2*pieces.length&&c!==cols;i++){
  const p=pieces.find(p=>p.c===c&&p.r===r);
  if(!p||route.some(s=>s.p===p&&(!p.cross||s.entry%2===entry%2)))return null;
  const sides=ports(p);
  if(!p.cross&&!sides.includes(entry))return null;
  const exit=p.cross?(entry+2)%4:sides.find(dir=>dir!==entry);
  route.push({p,entry,exit});
  c+=vectors[exit][0];r+=vectors[exit][1];entry=(exit+2)%4
 }
 if(c!==cols||r!==endRow||pieces.some(p=>(p.station||p.star)&&!route.some(s=>s.p===p)))return null;
 return route
}

function rail(bend=false) {
  // 基本のカーブは右端と下端を結ぶ1/4円。枕木とレールは同心円上に置く。
  const curve=offset=>bend?
    `M95 ${-offset}A${95+offset} ${95+offset} 0 0 0 ${-offset} 95`:
    `M-95 ${offset}H95`;
  const stroke=(offset,color,width)=>`<path d="${curve(offset)}" stroke="${color}" stroke-width="${width}" stroke-linecap="butt" fill="none"/>`;
  const tie=box(-12,-48,24,96,4,'#e69125','#bd6719',2.8)+
    box(-11,-47,22,90,4,'#ffcb3b')+line('M-6-40V40','#ffea85',4);
  const ties=bend?g(95,95,repeat(4,i=>g(0,0,g(0,-95,tie),1,-(i+.5)*22.5))):
    repeat(5,i=>g((i-2)*38,0,tie));
  return stroke(0,'#ffe799',67)+ties+[-30,30].map(o=>
    stroke(o,'#10548e',17)+stroke(o,'#168adb',11)+stroke(o+3,'#70d7ff',3)).join('');
}
function engine() {
  const ink='#243658', gold='#ffcc32';
  function wheel(x,y,r) {
    const spokes=repeat(4,i=>g(0,0,line(`M0-${r*.64}V${r*.64}`,'#c63832',4),1,i*45));
    return g(x,y,dot(0,0,r,ink)+dot(0,0,r*.75,'#f85d45','#ffe29b',3)+
      group('spokes',spokes)+dot(0,0,r*.32,gold,ink,3));
  }
  return line('M-78 10H-89',ink,10)+
    box(-78,-66,68,79,7,'#ef423d','#a42834',4)+
    box(-67,-55,46,44,7,'#fff3b0')+box(-62,-50,36,34,5,'#92e9ff',ink,3)+
    path('M-60-31L-43-48H-34L-60-22Z','#e3fcff')+
    box(-85,-76,83,16,7,'#1778ba',ink,4)+line('M-76-71H-12','#50c8fc',4)+
    box(1,-51,22,31,10,gold,'#af4e20',3)+
    path('M39-29L32-64H61L55-28Z',ink,ink,4)+
    box(28,-68,38,12,4,'#e74b3f',ink,3)+box(36,-51,22,7,1,gold)+
    box(-13,-36,81,54,15,'#147ac6',ink,4)+
    box(-9,-34,73,30,11,'#209df1')+line('M-3-26H46','#79dcff',5)+
    box(3,-37,9,51,3,gold)+box(43,-37,9,51,3,gold)+
    box(57,-32,16,45,7,'#e93934','#9c2834',3)+
    dot(70,-24,10,'#fff8a5','#f0831c',4)+spark(73,-25,17)+
    path('M56 8H77L89 34H61Z','#ed4d38',ink,4)+
    line('M73 17L78 29M64 17L69 29',gold,4)+
    box(-83,4,162,13,4,'#f85741',ink,4)+line('M-74 9H68',gold,4)+
    wheel(-48,18,25)+wheel(1,21,20)+wheel(43,21,20)+
    line('M-48 18L1 21H43',ink,9)+line('M-48 18L1 21H43','#ffd753',5)+
    dot(-48,18,4,'#fff7bb')+dot(43,21,4,'#fff7bb');
}
function station() {
  const wall=box(-71,-105,142,100,5,'#ffdc5d','#ab5825',4)+
    box(-71,-99,142,19,1,'#ffab35')+
    [-48,48].map(x=>g(x,-52,box(-15,-22,30,45,4,'#76dbff','#ac5225',4)+
      line('M0-19V19M-12 0H12','#fff6b5',4))).join('')+
    path('M-23-12V-47A23 23 0 0 1 23-47V-12','#694142','#b55e2a',5)+
    line('M0-63V-17','#4d3b47',4)+dot(-8,-36,3,'#ffc951')+dot(8,-36,3,'#ffc951');
  const roof=path('M-86-99L-64-145Q-62-151-53-151H53Q62-151 64-145L86-99Z','#128c97','#17607b',4)+
    repeat(7,i=>line(`M${(i-3)*16}-143L${(i-3)*23}-108`,'#26bcc0',6))+
    box(-89,-105,178,12,5,'#36bcb4','#17607b',4)+
    path('M-46-100L0-146L46-100Z','#fff2ac','#b85a20',4)+
    line('M-48-100L0-147L48-100','#f44b32',11)+
    dot(0,-100,23,'#fffdeb','#df6f24',5)+
    line('M0-114V-100L12-95','#303759',5)+dot(0,-100,4,'#303759')+
    line('M0-154V-190','#7b4929',5)+
    path('M0-190L39-179L0-166Z','#ff4951','#c62e41',3)+spark(-34,-128,15);
  return wall+roof+box(-83,-17,166,14,4,'#efa047','#9b583a',3)+
    box(-92,-9,184,16,5,'#ffedb4','#99694a',4);
}

// 固定レール・外周・空きマスとの接続だけを使って候補を数える。
function possibleTurns(t,p){
 return range(0,p.bend?3:1).filter(turn=>{
  const sides=ports({turn,bend:p.bend});
  return vectors.every(([dx,dy],dir)=>{
   const c=p.c+dx,r=p.r+dy;
   const other=t.pieces.find(v=>v.c===c&&v.r===r);
   if(other&&!other.fixed)return true;
   const needed=other?ports(other).includes((dir+2)%4):
    c===-1&&r===t.startRow||c===t.cols&&r===t.endRow;
   return sides.includes(dir)===needed
  })
 })
}
function canTurn(t,p){
 if(t.mode==='forced')return possibleTurns(t,p).length===1;
 if(t.mode==='back')return p===t.pieces.findLast(v=>!v.fixed);
 if(t.mode==='squares'){
  const first=t.pieces.find(v=>!v.fixed);
  return (p.r+p.c)%2===(first.r+first.c)%2
 }
 return true
}
function portMarks(t,p){
 return ports(p).map(dir=>{
  const [dx,dy]=vectors[dir],c=p.c+dx,r=p.r+dy;
  const other=t.pieces.find(v=>v.c===c&&v.r===r);
  const joined=other?ports(other).includes((dir+2)%4):
   c===-1&&r===t.startRow||c===t.cols&&r===t.endRow;
  return dot(78*dx,78*dy,12,joined?'#0d9860':'#f84938',sky,4)
 }).join('')
}
function square(t,c,r){
 const p=t.pieces.find(tile=>tile.c===c&&tile.r===r);
 const tile=box(-92,-92,184,184,19,t.mode==='squares'?((c+r)%2?'#96c1ed':'#fff5c2'):p?'#c1ed78':'#9fe576',null,0,'class="turf"');
 if(!p){
  const tuft=path('M-15 3L-21-12L-8-5L-4-21L3-6L17-16L11 3Z','#79cf61');
  return g(cx(c),cy(r),tile+g((c%2?1:-1)*31,31-r*24,tuft,.85))
 }
 const rails=p.cross?rail()+g(0,0,rail(),1,90):rail(p.bend);
 const turn=group('railTurn',rails,`transform="rotate(${90*p.turn})"`);
 const feature=p.tunnel?box(-76,-76,152,152,42,'#708898','#526779',7)+
  box(-55,-55,110,110,32,'#465772')+line('M-38-28Q0-59 38-28','#a1bccc',9):
  p.star?dot(0,0,45,'#fff6ce','#ed8625',4)+path(starShape(40),'#ffca16','#e87520',4):
  p.station?g(0,28,station(),.51)+dot(0,46,25,'#1978b0',sky,4)+numeral(p.station,0,46,.89,sky):
  '';
 const status=t.mode==='ports'?portMarks(t,p):p.branch!=null?
  g(0,0,dot(0,0,30,'#0d6478',sky,3)+line('M0-18V18M-10-8L0-18L10-8M-10 8L0 18L10 8',sky,5)):
  p.fixed&&['back','squares','forced'].includes(t.mode)?dot(-63,-62,15,'#128962',sky,4):'';
 const limit=p.limited?g(-58,-57,dot(0,0,29,'#5d4190',sky,3)+numeral(180,0,0,.49,sky)):'';
 if(p.fixed)return g(cx(c),cy(r),tile+turn+feature+status);
 const guide=box(-88,-88,176,176,18,'none','#fff57a',11,'class="railGuide pulse" visibility="hidden"');
 const body=tile+turn+feature+limit+status+guide+box(-95,-95,190,190,5,'transparent');
 return g(cx(c),cy(r),action('turn-'+p.id,body,`${r+1}行${c+1}列の${p.bend?'カーブ':'直線'}を回す`,
  `class="railTile" data-id="${p.id}" data-value="${p.id}"`))
}
const railEnd=t=>t.cols?left+t.cols*pitch+99:endX;
function railLayout(t){
 const k=Math.min(1.17,1160/(t.cols*pitch+405),620/(t.rows*pitch));
 return {k,x:CX-k*(left+t.cols*half),y:420-k*(topY+t.rows*half)}
}
function trackArt(t){
 if(t.plan){
  const {cols,rows,startRow,endRow,mode}=t,{x,y,k}=railLayout(t),end=railEnd(t);
  const next=t.pieces.find(v=>!v.fixed);
  const prompts={crossVisit:'ほしを とおろう ・ むらさきは はんかいてん',underground:'２つの えきと トンネルを とおろう',
   twoCross:'じゅうじが ２つ ・ つかわない せんろも あるよ',twoStars:'２つの ほしを とおってね',
   twin:'２だいの みちを どちらも つなごう',ports:'あかい はしを つないで みどりに しよう',
   back:'えきから ぎゃくに つなごう',junction:'やじるしで みちを きりかえて ほしへ',
   squares:'きいろと あおを こうごに'+(next?' ・ つぎは '+((next.r+next.c)%2?'あお':'きいろ'):''),
   forced:'むきが １つに きまる ところから ・ みどりは こてい',
   cross:'じゅうじは まっすぐ すすむよ',spares:'つかわない せんろも あるよ',
   stations:'ふたつの えきを とおろう',tunnel:'トンネルの なかも つながるよ',visit:'ほしを とおってね',
   limits:'むらさきの しるしは はんかいてん',complex:'えきと ほしを とおろう ・ むらさきは はんかいてん'};
  const other=t.second;
  const twin=other?g(left-half,cy(other.startRow),rail())+g(left+cols*pitch+half,cy(other.endRow),rail())+
   g(end,cy(other.endRow)-48,station(),.68)+
   g(locked?end:startX,cy(locked?other.endRow:other.startRow),engine(),1,0,'id="train2" pointer-events="none"'):'';
  const board=box(left-6,topY-6,pitch*cols+12,pitch*rows+12,25,'#6bc763')+
   repeat(rows*cols,i=>square(t,i%cols,Math.floor(i/cols)))+
   twin+g(left-half,cy(startRow),rail())+g(left+cols*pitch+half,cy(endRow),rail())+
   g(end,cy(endRow)-48,group(locked?'beat':'',station()),endRow===0?.68:1,0,'id="station" pointer-events="none"')+
   g(locked?end:startX,cy(locked?endRow:startRow),engine(),1,0,'id="train" pointer-events="none"');
  const title=prompts[mode]||'せんろを まわして つなごう';
  return belowBar(words(CX,49,title,32,'#13513e')+g(x,y,board,k))
 }
 const board=box(left-6,topY-6,pitch*4+12,pitch*3+12,25,'#6bc763')+
  repeat(12,i=>square(t,i%4,Math.floor(i/4)))+
  g(left-half,cy(0),rail())+g(left+4*pitch+half,cy(2),rail());
 return belowBar(board+
  g(endX,cy(2)-56,group(locked?'beat':'',station()),1,0,'id="station" pointer-events="none"')+
  g(locked?endX:startX,cy(locked?2:0),engine(),1,0,'id="train" pointer-events="none"'))
}
// 折れ点を1/4円で結び、実際につながったレールの中心線上を等距離で走らせる。
function journey(route,track=q) {
  const sections=[];
  function straight(x,y,dx,dy,length) {
    sections.push({length,point:t=>[x+t*dx,y+t*dy,Math.atan2(dy,dx)]});
  }
  const startRow=track.startRow??0,endRow=track.endRow??2,end=railEnd(q);
  straight(startX,cy(startRow),left-startX,0,left-startX);
  for (const {p,entry,exit} of route) {
    const [a,b]=vectors[entry], [u,v]=vectors[exit];
    const x=cx(p.c)+half*a, y=cy(p.r)+half*b;
    if (!p.bend) straight(x,y,u*pitch,v*pitch,pitch);
    else {
      const start=Math.atan2(-v,-u), sign=u*b-v*a;
      sections.push({length:half*Math.PI/2,point:t=>{
        const theta=start+sign*t*Math.PI/2;
        return [x+half*(u+Math.cos(theta)),y+half*(v+Math.sin(theta)),theta+sign*Math.PI/2];
      }});
    }
  }
  const edge=left+(q.cols??4)*pitch;
  straight(edge,cy(endRow),end-edge,0,end-edge);
  const total=sections.reduce((sum,s)=>sum+s.length,0);
  return fraction=>{
    let d=fraction*total;
    for (const s of sections) {
      if (d<=s.length) return s.point(d/s.length);
      d-=s.length;
    }
    return [end,cy(endRow),0];
  };
}
function drive(route){
 const trains=[{point:journey(route),train:$('#train')}];
 if(route.other)trains.push({point:journey(route.other,q.second),train:$('#train2')});
 trains.forEach(t=>{t.wheels=t.train.querySelectorAll('.spokes')});
 timers.reset=setTimeout(()=>tween(2480,t=>{
  const progress=t-Math.sin(2*t*pi)*.075;
  for(const {point,train,wheels} of trains){
   const [x,y,angle]=point(progress);
   const scale=1-.16*Math.min(1,t*9,(1-t)*9);
   train.setAttribute('transform',`translate(${x} ${y}) rotate(${angle*180/pi}) scale(${scale})`);
   wheels.forEach(w=>w.setAttribute('transform',`rotate(${progress*2800})`))
  }
 },()=>{q.running=false;win()}),245)
}
function railHints(){
 const open=q.pieces.filter(p=>remaining(p)&&canTurn(q,p));
 for(const p of q.pieces){
  if(p.fixed)continue;
  const light=!locked&&q.hint&&(q.hint===2?open.includes(p):p===open[0]);
  scene.querySelector(`[data-id="${p.id}"] .railGuide`).setAttribute('visibility',light?'visible':'hidden')
 }
}
function turnRail(p){
 if(p.fixed)return;
 state.session.touched=true;
 // すでに通れる向きから外した場合だけ誤答。複数回必要な途中の回転も受け付ける。
 if(!canTurn(q,p)){wrong(p.id);railHints();return}
 const aligned=remaining(p)===0;
 if(aligned)wrong(p.id);
 if(p.branch!=null)p.turn=aligned?p.branch:p.goal;
 else p.turn+=p.limited?2:1;
 const redraw=['ports','forced','back','squares'].includes(q.mode);
 if(redraw&&q.mode!=='ports'&&!remaining(p))p.fixed=true;
 q.answer=solution(q.pieces);
 if(redraw)drawPuzzle();
 else scene.querySelector(`[data-id="${p.id}"] .railTurn`).setAttribute('transform',`rotate(${p.turn*90})`);
 railHints();
 const route=connectedRoute(q);
 if(route){
  q.running=true;q.phase='result';firstAnswer(true);save();
  drive(route);return
 }
 if(!aligned&&!remaining(p))guideLast(q.answer.filter(a=>a.taps).length);
 save()
}
function trackIdle(){
 railHints();
 if(q.running)drive(connectedRoute(q));else showChoices(680);
 return stopMotion
}
function trackPreview(){
 return g(-99,128,rail())+g(91,128,rail(true),1,90)+
  g(91,318,rail(true),1,180)+g(-99,318,rail(),1,0)+g(-71,127,engine(),1.22)
}
function bridge(t){
 if(!Array.isArray(t?.pieces)||!t.pieces.length||
  t.plan&&(!t.cols||!t.rows||!Number.isInteger(t.startRow)||!Number.isInteger(t.endRow))||
  t.second&&(!Number.isInteger(t.second.startRow)||!Number.isInteger(t.second.endRow))||
  !t.pieces.every(p=>Number.isInteger(p?.turn)&&Number.isInteger(p.c)&&Number.isInteger(p.r)))return '';
 const {cols=4,rows=3,startRow=0,endRow=2,second,pieces}=t,end=railEnd(t),edge=left+cols*pitch;
 const {x,y,k}=t.plan?railLayout(t):{x:0,y:0,k:1};
 // 操作用の枠と数字の札を外し、途中駅は建物だけを元の位置に戻す。
 const model={...t,pieces:pieces.map(p=>({...p,fixed:true,station:null}))};
 const board=box(left-6,topY-6,pitch*cols+12,pitch*rows+12,25,'#6bc763')+
  repeat(rows*cols,i=>square(model,i%cols,Math.floor(i/cols)))+
  pieces.map(p=>p.station?g(cx(p.c),cy(p.r)+28,station(),.51):'').join('');
 const route=connectedRoute(t);
 function run(steps,start,goal,twin){
  const ends=g(left-half,cy(start),rail())+g(edge+half,cy(goal),rail())+
   g(end,cy(goal)-(t.plan?48:56),station(),(twin||t.plan&&goal===0)?.68:1);
  if(!steps)return ends+g(startX,cy(start),engine(),.76);
  // 直線と半径 half の四分円を通過順に連結。十字は進入した方向に直進する。
  let d=`M${startX} ${cy(start)}H${left}`;
  for(const {p,entry,exit} of steps){
   const [a,b]=vectors[entry],[u,v]=vectors[exit];
   const turn=u*b-v*a;
   d+=(turn?`A${half} ${half} 0 0 ${+(turn>0)} `:'L')+(cx(p.c)+half*u)+' '+(cy(p.r)+half*v)
  }
  d+='H'+end;
  const train=group('bridgeTrain',g(0,0,engine(),.74),`style="offset-path:path('${d}')"`);
  return ends+train+g(end,cy(goal)-46,group('bridgeFlash',spark(0,0,33)+spark(37,-23,16,sun)))
 }
 let art=board+run(route,startRow,endRow,false);
 if(second)art+=run(route?.other,second.startRow,second.endRow,true);
 if(!route){
  const glow=bend=>line(bend?'M95 0A95 95 0 0 0 0 95':'M-95 0H95','#fffbd2',16,
   'class="bridgeStroke" pathLength="1"');
  art+=pieces.map(p=>g(cx(p.c),cy(p.r),group('bridgeRay bridgeGlow',
   p.cross?glow(false)+g(0,0,glow(false),1,90):glow(p.bend),
   `style="--delay:${Math.round(800*p.c/cols)}ms"`),1,90*p.turn)).join('')
 }
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+belowBar(g(x,y,art,k)))
}
registerType('track',{
 title:'せんろつなぎ',name:'線路つなぎ',preview:trackPreview,
 field:'#94de73',bar:'#198961',spec:trackSpec,generate:makeTrack,levelFor:trackLevel,
 draw:trackArt,bridge,hint:hintStage,idle:trackIdle,answer:turnRail,
 action(act){
  if(!act.startsWith('turn-'))return false;
  const p=q.pieces.find(p=>p.id===act.slice(5));
  if(p&&q.phase==='answer'&&!q.running)game().answer(p);
  return true
 },
 points:t=>{
  if(!t.plan)return [[endX,HEADER+cy(2)-63]];
  const {x,y,k}=railLayout(t);
  return [[x+k*railEnd(t),HEADER+y+k*(cy(t.endRow)-63)]]
 },
 describe(t){
  const colors=t.pieces.filter(p=>!p.spare).map(p=>p.r);
  return {part:'strand',number:colors.length,colors,color:colors[0],drops:t.drops,turns:t.turns,
   plan:t.plan,path:t.path,mirror:t.mirror,...(extendedModes.has(t.mode)?{mode:t.mode,second:t.second}:{})}
 }
});
}
