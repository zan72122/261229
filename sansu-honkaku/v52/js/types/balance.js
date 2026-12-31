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

function subsets(values){
 const all=[[]];values.forEach(v=>all.push(...all.map(a=>a.concat(v))));return all.slice(1)
}

const PAN=445,ARM=318,PIVOT=215,scaleEdge='#99572e';
// 旧盤面も含め、1ピースに同じ種類の果物を n 個、下の段から並べる。
const fruitCols=n=>n===1?1:n<=4?2:3;
function fruit(n,kind,w=132,h=132){
 const cols=fruitCols(n),step=Math.min(w/cols,h/Math.ceil(n/cols));
 let art=kind===1?orange(0,true):apple(0,true);
 if(kind===2)art=art.replace('#e32643','#8153cf').replace('#bc2c39','#6438ae').replace('#ff4247','#a574ed').replace('#ffb9ac','#eaceff');
 return repeat(n,i=>{
  const [x,y]=gridPoint(i,n,cols,0,step*.035,step,-step);
  return g(x,y,group('sway',art+eyes(0,7,.88,i,15,'#ff9c8f'),phase(i)),step/112,0,'class="balanceFruit"')
 })
}
// 同じ種類のかたまりも、ピースごとの枠で区切る。
function fruitSlot(x,y,w,h){
 return {x,y,w,h,frame:box(-w/2,-h/2,w,h,14,'#fffbee','#ffdd99',3)}
}
// 皿の幅を列数に応じて配分する。
function fruitSlots(values,k=1){
 if(!values.length)return [];
 const cols=values.map(fruitCols),rows=values.map((v,i)=>Math.ceil(v/cols[i]));
 const gap=10*k,pad=8*k,space=gap*(values.length-1)+pad*values.length;
 const step=Math.min(108*k,142/Math.max(...rows),(348*k-space)/sum(cols));
 let x=-(sum(cols)*step+space)/2;
 return cols.map((c,i)=>{
  const w=c*step+pad,h=rows[i]*step+pad;
  const slot=fruitSlot(x+w/2,-15-h/2,w,h);
  x+=w+gap;return slot
 })
}
function stem(height,small=false){
 const base='#127990',edge='#0d556b',k=small?.65:1;
 return oval(0,height+21,155*k,21*k,'#03684938')+
  g(0,0,path(`M-31 1H31L53 ${height/k}H-53Z`,base,edge,5)+line(`M-17 38L-29 ${height/k-29}`,'#39baca',9),k)+
  g(0,height,box(-66,-44,132,29,12,'#ffb348',scaleEdge,5)+
   path('M-112 0Q-103 -30 -75 -30H75Q103 -30 112 0Z',base,edge,5)+box(-122,-6,244,24,12,base,edge,5),k)
}
function hub(s=1){
 return g(0,0,dot(0,0,53,'#ffb348',scaleEdge,5)+dot(0,0,42,'#ffdc56')+dot(0,0,23,'#137994','#0d556b',5)+dot(-6,-7,7,'#58c8d2'),s)
}
function pan(h,k=1,hint=false){
 const rope=`M${-171*k} ${h}L0 9L${171*k} ${h}`;
 const dish=path('M-183 0Q-161 66 -54 68H54Q161 66 183 0Z','#ffb835',scaleEdge,5)+
  path('M-176 6Q-144 53 -52 54H52Q144 53 176 6Z','#ffda58')+
  box(-192,-10,384,26,13,'#ffcb44',scaleEdge,5)+line('M-173 -3H170','#fff28a',6)+line('M-141 29L-129 36M-117 40L-114 41','#fff5aa',6);
 return line(rope,scaleEdge,12*k)+line(rope,'#ffe0a0',6*k)+
  g(0,0,dot(0,0,24,'#ffb348',scaleEdge,5)+dot(0,0,10,scaleEdge),k)+g(0,h,hint?group('pulse',dish):dish,k)
}
function balancePreview(){
 const left=g(-104,18,pan(137,.44)+g(-29,108,group('sway',apple(1),phase(1)),.6)+
  g(29,108,group('sway',apple(2),phase(2)),.6)+g(0,56,group('sway',apple(3),phase(3)),.6));
 const right=g(104,-18,pan(137,.44)+g(0,108,group('sway',apple(4),phase(4)),.6));
 return g(0,111,stem(216,true)+g(0,0,box(-106,-10,212,20,10,'#ffb348',scaleEdge,3)+line('M-94 -4H94','#ffe893',3),1,-9.82)+left+right+hub(.63),.94)
}
function panY(){return PAN-Math.min(55,(q.target-sum(q.on.map(i=>q.order[i])))*26)}
function balanceArt(){
 const y=panY(),l=2*PAN-y,R=CX+ARM,L=CX-ARM,h=PAN-PIVOT;
 const angle=Math.atan2(y-PAN,ARM)*180/pi,length=Math.hypot(ARM,y-PAN);
 const beam=box(-length,-19,2*length,38,18,'#ffb348',scaleEdge,5)+line(`M${18-length} -9H${length-18}`,'#ffe893',6);
 let art=g(CX,PIVOT,stem(324)+g(0,0,beam,1,angle,'id="beam"')+hub())+
  g(L,l-h,pan(h),1,0,'id="leftPan"')+g(R,y-h,pan(h,1,q.hint!=null),1,0,'id="rightPan"');
 fruitSlots(q.left).forEach(({x,y,w,h,frame},i)=>{
  art+=g(L+x,l+y,frame+count(fruit(q.left[i],(q.fruit+i)%3,w-8,h-8),i))
 });
 const next=game().guide(q),guide=next!=null;
 const values=q.on.map(i=>q.order[i]);
 if(guide)values.push(next);
 const slots=fruitSlots(values);
 if(!q.on.length&&!guide)art+=question(R,y-83,1.42,'#fffee1');
 const w=Math.min(275,1090/q.order.length-28);
 q.order.forEach((n,i)=>{
  const pos=tray(i,q.order.length),placed=q.on.indexOf(i),hint=guide&&n===next;
  if(placed>=0){
   const p=slots[placed];
   art+=g(pos.x,TY,box(-w/2,-84,w,168,26,'#ffffff39'))+
    piece(i,R+p.x,y+p.y,p.frame+count(fruit(n,q.fruit,p.w-8,p.h-8),q.left.length+placed),p.w,p.h)
  }else{
   let padArt=pad(w,169);
   if(hint){
    padArt+=group('pulse',box(-w/2,-84,w,168,26,'none','#ffb024',7));
    const p=slots.at(-1);
    art+=g(R+p.x,y+p.y,p.frame+fruit(n,q.fruit,p.w-8,p.h-8),1,0,'opacity=".42" pointer-events="none"')
   }
   art+=piece(i,pos.x,TY,padArt+fruit(n,q.fruit,w-20,144),w,169)
  }
 });
 return art
}

function checkBalance(){
 clearTimeout(timers.stable);
 if(page==='play'&&!locked&&q.type==='balance'&&panY()===PAN&&!drag&&!document.hidden){
  const now=q;
  timers.stable=setTimeout(()=>{if(q===now&&!drag&&page==='play'&&!document.hidden)win()},1000)
 }
}
function dropFruit(i,p,moved){
 const on=q.on.includes(i);
 if(!moved&&!on)return;
 if(on)q.on=q.on.filter(j=>j!==i);
 if(moved&&Math.abs(p.x-CX-ARM)<200&&p.y>panY()-227&&p.y<panY()+91){
  const set=[...q.on,i];
  if(!q.solutions.some(a=>set.every(j=>a.includes(q.order[j])))){wrong(i);return}
  q.on=set;q.hint=null;tone(659)
 }
 save();drawPuzzle()
}

savedBoard('balance',{
 title:'てんびんあそび',name:'天秤つりあい',preview:balancePreview,
 draw:balanceArt,bridge:t=>modules.balance.bridge(t),answer:dropFruit,afterDraw:checkBalance,
 tray:(i,n)=>({x:CX+(i-(n-1)/2)*Math.min(315,1090/n),y:TY}),
 moving:i=>fruit(q.order[i],q.fruit),hint:(t,i)=>i,
 guide:t=>t.errors>=2&&t.hint!=null?t.solutions.find(a=>t.on.every(i=>a.includes(t.order[i])))?.find(n=>!t.on.includes(t.order.indexOf(n))):null,
 points:[[CX-ARM,373],[CX+ARM,373]],
 describe:t=>({part:'gem',number:t.target,set:t.choices.join(),left:t.left.join(),order:t.order.join(),
  solution:t.on.map(i=>t.order[i]).sort((a,b)=>a-b).join(),fruit:t.fruit,color:(t.target+t.fruit*2)%6})
});

// 天秤。皿ごとの和だけでなく、残りの手持ちで全皿を満たせるかも調べる。
{
const spec=lessonTable([
 ['single',[2,3,4,5,6]],['mix',[3,4,5,6,7]],['preload',[4,5,6,7,8]],
 ['weight',[4,5,6,7,8]],['double',[5,6,7,8,9]],['unknown',[5,6,7,8,9]],
 ['limit',[6,7,8,9,10]],['triple',[7,8,9,10,11]],['inverse',[6,7,8,9,10]],
 ['compound',[9,10,11,12,13]],
 ['linked',[10,11,12,13,14]],['fixedLimit',[11,12,13,14,15]],['threeLoads',[10,11,12,13,14]],
 ['twoHidden',[10,11,12,13,14]],['twoBags',[12,13,14,15,16]],['cancel',[12,13,14,15,16]],
 ['tilt',[8,9,10,11,12]],['cases',[8,9,10,11,12]],['ordering',[9,10,11,12,13]],['knockout',[10,11,12,13,14]]
]);
const levelFor=replayRange([[1,6],[2,8],[2,10],[3,12],[3,12],[4,11],[4,12],[4,13],[3,13],[6,13],
 [9,14],[10,15],[9,14],[9,14],[11,16],[11,16],[7,12],[7,12],[8,13],[9,14]]);
const unit=(w,kind)=>({w,kind});
const weight=items=>sum(items.map(a=>a.w));
// 傾きから推理する問題。重さは種類ごとに固定し、同じおもりを左右に足す。
function tiltTask(cfg,target,fruit){
 const {mode,st}=cfg,eliminate=mode==='knockout',trial=mode==='cases';
 const n=eliminate?3+Math.ceil(st/2):mode==='ordering'?3:2;
 const kinds=shuffle(seq(n,i=>i)),order=shuffle(kinds.map((kind,i)=>unit(target-i,kind)));
 const byWeight=seq(n,i=>i).sort((a,b)=>order[a].w-order[b].w);
 let matches=[shuffle([0,1])],sequence=[byWeight.at(-1)],choices=seq(n,i=>i);
 if(trial){
  // ふくろは基準より1重いか1軽いか。どちらか一方だけが傾きと合う。
  order[0]=unit(target+pick([-1,1]),3);order[1]=unit(target,0);
  sequence=[order[0].w];choices=[target-1,target+1]
 }else if(eliminate){
  matches=[];sequence=[];
  let best=0;
  for(let i=1;i<n;i++){
   matches.push(shuffle([best,i]));
   const heavier=order[best].w>order[i].w;
   sequence.push(heavier?i:best);if(!heavier)best=i
  }
  sequence.push(best)
 }else if(n===3){
  matches=shuffle([[0,1],[1,2],[2,0]].map(shuffle));sequence=byWeight
 }
 return {...quiz(sequence[0],cfg,null,choices),target,fruit,targets:[target],order,sequence,matches,
  picked:[],common:st}
}
function advancedBalance(cfg,src){
 const {mode,n,st}=cfg,target=src?.number??unusedNumber([n-1,n]),fruit=src?(src.fruit+1)%3:pick([0,1,2]);
 if(cfg.lv>=17)return tiltTask(cfg,target,fruit);
 const linked=mode==='linked',hidden=mode==='twoHidden',triple=mode==='threeLoads',bags=mode==='twoBags';
 const dual=linked||hidden,offset=hidden?pick([st,st+1]):0;
 const targets=triple?[target,target]:dual?[target,target+pick([1,2,3])]:[target];
 const limit=mode==='fixedLimit'?(st<4?3:4):0;
 const a=pick([2,3]),b=a+pick([1,2]),common=st+2;
 const loads=targets.map(v=>splitTotal(v,2).map((w,i)=>unit(w,i)));
 const preset=targets.map(()=>[]);
 if(linked){
  preset[0]=[unit(target-a,1),unit(a,2)];
  loads[1]=[unit(a,2),unit(targets[1]-a,0)]
 }else if(triple){
  preset[0]=[unit(a,0)];preset[1]=[unit(b,1)]
 }else if(limit)preset[0]=[unit(common-1,1)];
 else if(mode==='cancel'){
  loads[0]=[unit(common,2),unit(target-common,0)];preset[0]=[unit(common,2)]
 }
 const needs=targets.map((v,j)=>v-weight(preset[j]));
 const stock=bags?[unit(a,2),unit(b,3),unit(target-a-b,0)]:
  needs.flatMap(v=>v?splitTotal(v,limit||2).map((w,i)=>unit(w,i%2)):[]);
 const extras=shuffle(range(1,9).filter(w=>!stock.some(f=>f.w===w)));
 stock.push(...extras.slice(0,Math.ceil(st/2)).map(w=>unit(w,1)));
 const order=shuffle(stock),combos=subsets(seq(order.length,i=>i));
 const valid=needs.map(v=>!v?[[]]:combos.filter(ids=>{
  if(limit?ids.length!==limit:ids.length>3)return false;
  const parts=ids.map(i=>order[i]);
  return weight(parts)===v&&(!bags||[2,3].every(k=>parts.some(f=>f.kind===k)))
 }));
 const solutions=targets.length===1?valid[0].map(s=>[s]):
  valid[0].flatMap(s=>valid[1].filter(r=>r.every(i=>!s.includes(i))).map(r=>[s,r]));
 return {mode,target,fruit,targets,loads,preset,order,solutions,limit,mystery:linked||bags?a:0,
  secondBag:bags?b:0,offset,dual,triple,on:targets.map(()=>[])}
}
function generate(cfg,src){
 if(cfg.lv>=16)return generateInsightBalance(cfg.lv,cfg.st);
 if(cfg.lv>10)return advancedBalance(cfg,src);
 const {mode,n,st}=cfg,dual=mode==='double'||mode==='triple',limited=['limit','compound'].includes(mode);
 const inverse=['inverse','compound'].includes(mode),unknown=mode==='unknown',sizes=mode==='weight';
 const target=src?.number??unusedNumber([n-1,n]),fruit=src?(src.fruit+1)%3:pick([0,1,2]);
 const targets=dual?[target,mode==='double'?target+pick([-1,1]):target]:[target];
 const loads=targets.map((v,j)=>sizes?seq(v,i=>unit(1,i%2)):
  splitTotal(v,mode==='single'?1:2).map((w,i)=>unit(w,unknown?i%2:(fruit+i+j)%3)));
 const preset=targets.map((v,j)=>mode==='preload'?[unit(pick(range(1,Math.min(v-1,Math.ceil(v/2)))),1)]:[]);
 const needs=targets.map((v,j)=>v-weight(preset[j]));
 const limit=limited?Math.min(target,(mode==='compound'?3:2)+(st>=4?1:0)):0;
 const mystery=unknown?pick([2,3,4].filter(v=>v<target&&target-v<=8)):0;
 const stock=needs.flatMap((v,j)=>{
  if(unknown)return [unit(mystery,2),unit(v-mystery,0)];
  if(sizes){
   // 片方だけでも目標数に届くようにし、もう片方を必ず使う条件を残す。
   const kind=pick([0,1]);
   return seq(v+2,i=>unit(1,i<v?kind:1-kind))
  }
  const pieces=limit||(mode==='single'?1:mode==='preload'&&v<=3?1:2);
  return splitTotal(v,pieces).map((w,i)=>unit(w,(fruit+j+i)%3))
 });
 const extra=sizes?0:mode==='single'?1+Math.floor(st/2):Math.min(8-stock.length,Math.ceil(st/2));
 for(let i=0;i<extra;i++){
  const pool=range(1,8).filter(w=>!stock.some(a=>a.w===w));
  const w=pick(pool.filter(v=>Math.abs(v-stock[0].w)<=cfg.gap))??pick(pool);
  stock.push(unit(w,0))
 }
 const order=shuffle(stock);
 const required=sizes?target:limit;
 const combos=subsets(order.map((_,i)=>i)).filter(a=>required?a.length===required:a.length<=3);
 const valid=needs.map(v=>combos.filter(ids=>{
  const parts=ids.map(i=>order[i]);
  if(unknown&&!parts.some(f=>f.kind===2))return false;
  if(sizes&&new Set(parts.map(f=>f.kind)).size<2)return false;
  return weight(parts)===v
 }));
 const solutions=dual?valid[0].flatMap(a=>valid[1].filter(b=>!b.some(i=>a.includes(i))).map(b=>[a,b])):valid[0].map(a=>[a]);
 return {mode,target,targets,fruit,loads,preset,order,solutions,limit,mystery,offset:inverse?pick(range(1,st+1)):0,
  on:targets.map(()=>[])}
}
const panItems=(t,j)=>t.preset[j].concat(t.on[j].map(i=>t.order[i]));
const fitsAll=(a,on)=>on.every((ids,j)=>ids.every(i=>a[j].includes(i)));
function nextPiece(t){
 const solution=t.solutions.find(a=>fitsAll(a,t.on));
 for(let j=0;j<t.on.length;j++){
  const i=solution[j].find(i=>!t.on[j].includes(i));if(i!=null)return {i,j}
 }
}
const isBag=(t,a)=>t.mystery&&a.kind===2||t.secondBag&&a.kind===3;
function fruitArt(t,a,w=132,h=132){
 if(isBag(t,a)){
  const cloth=path('M-15 -28L-25 -46Q-25 -54 -9 -49Q0 -56 9 -49Q25 -54 25 -46L15 -28C29 -19 50 4 45 27Q42 50 0 49Q-42 50 -45 27C-50 4 -29 -19 -15 -28Z',a.kind===3?'#149a95':'#9967d6',a.kind===3?'#125b62':'#593995',4);
  const tie=box(-21,-32,42,10,5,'#ffcb40','#945320',3)+line('M13 -26Q33 -27 34 -11M13 -26Q23 -25 22 -8','#ffcb40',5);
  return g(0,0,cloth+line('M-32 8Q-30 -3 -21 -10','#dcbaff',6)+tie+question(0,12,.74,sky),Math.min(w,h)/112,0,'class="balanceBag"')
 }
 const scale=t.mode==='weight'&&a.kind===0 ? .62 : 1;
 return fruit(a.w,a.kind,w*scale,h*scale)
}
function hintArt(t){
 if(t.mode==='linked')return promptBar('ひだりの ふくろを ヒントに　みぎを あわせよう',114,978);
 if(t.mode==='fixedLimit')return promptBar('あと '+t.limit+'かたまりで つりあわせよう');
 if(t.mode==='threeLoads')return promptBar('３つの おさらに おなじ かずを のせよう',114,953);
 if(t.mode==='twoHidden')return g(CX,119,pad(1036,85,cream)+words(-258,0,'① ＋ '+t.offset+' ＝ '+(t.target+t.offset),35)+
  words(246,0,'① ＋ '+(t.targets[1]-t.target)+' ＝ ②',35));
 if(t.mode==='cancel')return promptBar('おなじ ぶんを のぞいて つりあわせよう',114,961);
 if(t.secondBag){
  const bag=k=>fruitArt(t,unit(0,k),72,72);
  return g(CX,120,pad(1068,94,cream)+g(-456,0,bag(2))+words(-310,0,'＋ 1 ＝ '+(t.mystery+1),32)+
   g(-124,0,bag(3))+words(-58,0,'＝')+g(4,0,bag(2))+words(100,0,'＋ '+(t.secondBag-t.mystery),32)+
   words(335,0,'ふくろは ふたつとも',28))
 }
 if(t.offset){
  const label=t.limit?'かたまりを ちょうど '+t.limit+'こ':'かくれた かずは？';
  return g(CX,119,box(-418,-40,836,81,32,cream)+
   g(-349,0,box(-36,-30,72,60,13,'#8865be')+question(0,0,.6,sky))+
   words(-280,0,'＋')+g(-208,0,fruit(t.offset,0,106,67))+words(-132,0,'＝')+
   numeral(t.target+t.offset,-56,0,1.2,ink)+words(187,0,label,29))
 }
 if(t.mystery)return g(CX,120,box(-408,-47,816,91,37,cream)+words(-222,0,'ふくろも のせよう',32)+g(0,0,fruitArt(t,unit(t.mystery,2),82,82))+
   words(82,0,'＝')+repeat(t.mystery,i=>g(146+i*62,0,fruit(1,0,60,60))));
 const title={single:'おなじ かずを のせよう',mix:'くだものの かずを あわせよう',preload:'あと どれを のせる？',
  weight:'おおきくても ちいさくても １こ。りょうほう のせよう',double:'ふたつとも つりあわせよう',triple:'まんなかと おなじに しよう',
  limit:'かたまりを ちょうど '+t.limit+'こ のせよう'};
 return promptBar(title[t.mode],114,t.mode==='weight'?970:730)
}
function balancesAt(t){
 const triple=t.triple||t.mode==='triple',dual=t.dual||t.mode==='double';
 return t.targets.map((v,j)=>{
  const cx=dual?310+j*560:CX,arm=dual?155:triple?(j?362:-362):314;
  const d=Math.max(-42,Math.min(42,(v-weight(panItems(t,j)))*14));
  return {cx,x:cx+arm,y:470-d,lx:triple?CX:cx-arm,ly:triple?470:470+d,k:dual?.67:triple?.83:1}
 })
}
function plateSlots(t,items,k){
 if(t.mode==='weight'&&items.every(f=>f.w===1)){
  // 両皿のマスを同じ大きさにし、再プレイの12個も2段に収める。
  const cols=t.target<=4?t.target:Math.ceil(t.target/2),step=Math.min(348/cols,80);
  const cy=-12-Math.ceil(items.length/cols)*step/2;
  return items.map((_,i)=>{
   const [x,y]=gridPoint(i,items.length,cols,0,cy,step,-step);
   return fruitSlot(x,y,step-8,step-8)
  })
 }
 // 袋は中身の数を形から推測できないよう、常に2列×2段分を使う。
 return fruitSlots(items.map(f=>isBag(t,f)?4:f.w),k)
}
function tiltArt(t){
 const {mode,order,picked,matches,common}=t,round=picked.length,eliminate=mode==='knockout',trial=mode==='cases';
 const final=eliminate&&round>=matches.length;
 const title={tilt:'おもいのは どっち？',cases:'ふくろの おもさは どっち？',ordering:'かるい じゅんに ３つ えらぼう',
  knockout:final?'いちばん おもいのを えらぼう':'てんびんの かるい ほうを はずそう'};
 const item=i=>{
  const f=order[i];
  if(trial&&i===1)return box(-56,-47,112,94,16,'#416492')+numeral(t.target,0,0,1.42,sky);
  if(f.kind===3||f.kind===4)return fruitArt({mystery:1,secondBag:1},unit(1,f.kind-1),130,130);
  return f.kind===5?watermelon():fruit(1,f.kind,139,139)
 };
 const boards=eliminate?[matches[Math.min(round,matches.length-1)]]:matches;
 let art=promptBar(title[mode],114,950);
 art+=boards.map(([a,b],i)=>{
  const d=order[a].w>order[b].w?58:-58;
  const side=(x,y,id)=>g(x,y,pan(219,.87)+g(0,113,item(id),1.02)+
   repeat(common,j=>g((j-(common-1)/2)*45,184,box(-18,-18,36,36,8,'#3183ab','#176289',3))));
  const beam=line('M-217 '+d+'L217 '+(-d),scaleEdge,29)+line('M-217 '+d+'L217 '+(-d),sun,19);
  return g(CX+(i-(boards.length-1)/2)*378,boards.length===1?241:302,
   stem(295,true)+beam+hub(.68)+side(-217,d,a)+side(217,-d,b),boards.length===1?.95:.48)
 }).join('');
 const choices=t.choices.map((v,i)=>{
  const x=CX+(i-(t.choices.length-1)/2)*Math.min(230,1080/t.choices.length);
  const j=picked.indexOf(v),done=j>=0,lit=(locked||t.hint===2)&&v===t.answer;
  const out=eliminate&&j<matches.length;
  const mark=done?g(51,-47,dot(0,0,25,out?'#d04839':'#138473')+words(0,0,out?'×':eliminate?'○':j+1,28,sky)):'';
  const key=keyCap(x,694,156,135,(trial?numeral(v,0,0,1.7,ink):g(0,0,item(v),.85))+mark,
   lit,done?'#d6eae7':sky,done?'#6fa49b':'#159a84');
  return done?key:action('number-'+v,key,trial?String(v):'くだもの'+(i+1),'data-number="'+v+'"')
 }).join('');
 return art+choices
}
function draw(t){
 if(t.insight)return insightBalanceArt(t);
 if(t.matches)return tiltArt(t);
 const guide=t.hint===2?nextPiece(t):null,boards=balancesAt(t),triple=t.triple||t.mode==='triple';
 let art=hintArt(t)+(triple?g(CX,254,stem(299,true)):'');
 function plate(x,y,k,items,j,hide){
  const right=j!=null,n=items.length;
  let a=pan(216,k,right&&!!t.hint&&(!guide||guide.j===j));
  if(hide&&!locked&&t.hint!==2)a+=g(0,142,box(-95,-63,190,121,20,'#896bc2','#523e88',5)+
   (t.mode==='twoHidden'?words(0,0,items===t.loads[0]?'①':'②',54,sky):question(0,0,1.08,sky)));
  else if(!n)a+=question(0,143,.94*k,cream);
  else{
   const slots=plateSlots(t,items,k);
   a+=items.map((f,p)=>{
    const i=right?t.on[j][p-t.preset[j].length]:null;
    const {x,y,w,h,frame}=slots[p],pad=t.mode==='weight'?2:8*k;
    const body=fruitArt(t,f,w-pad,h-pad);
    return i==null?g(x,216+y,frame+body):piece(i,x,216+y,frame+count(body,p),w,h)
   }).join('')
  }
  return g(x,y-216,a,1,0,right?'data-pan="'+j+'"':'')
 }
 boards.forEach(({cx,x,y,lx,ly,k},j)=>{
  const length=Math.hypot(x-lx,y-ly),angle=Math.atan((y-ly)/(x-lx))*180/pi;
  if(!triple)art+=g(cx,254,stem(288,true));
  art+=g((x+lx)/2,(y+ly)/2-216,box(-length/2,-15,length,30,15,'#ffbd43',scaleEdge,5),1,angle);
  if(!triple)art+=g(cx,254,hub(.72*k))
 });
 if(triple)art+=g(CX,254,hub(.67));
 boards.forEach(({x,y,lx,ly,k},j)=>{
  if(!triple||!j)art+=plate(lx,ly,k,t.loads[j],null,t.offset);
  art+=plate(x,y,k,panItems(t,j),j)
 });
 const w=Math.min(208,1070/t.order.length-12);
 return art+t.order.map((f,i)=>{
  const x=CX+(i-(t.order.length-1)/2)*(w+16);
  if(t.on.some(a=>a.includes(i)))return g(x,TY,box(-w/2,-78,w,156,22,'#ffffff40'));
  return piece(i,x,TY,keyCap(0,0,w,150,fruitArt(t,f,w-14,132),guide?.i===i,sky,'#7ddfd3'),w,156)
 }).join('')
}
function check(){
 if(q.insight)return;
 clearTimeout(timers.stable);
 if(q.matches||locked||drag||document.hidden||page!=='play'||q.targets.some((v,j)=>weight(panItems(q,j))!==v))return;
 if(q.mode==='weight'&&!q.solutions.some(a=>fitsAll(a,q.on)))return;
 const current=q;
 timers.stable=setTimeout(()=>{if(q===current&&!drag&&!document.hidden)win()},1000)
}
function put(i,p,moved){
 if(q.insight)return true;
 if(q.matches){
  if(i!==q.answer){wrong(i);return}
  q.picked.push(i);
  if(q.picked.length===q.sequence.length)win();
  else{q.answer=q.sequence[q.picked.length];q.hint=0;nextMove()}
  return
 }
 const from=q.on.findIndex(a=>a.includes(i));
 if(from>=0)q.on[from]=q.on[from].filter(v=>v!==i);
 let j=balancesAt(q).findIndex(a=>Math.abs(a.x-p.x)<194*a.k+14&&p.y>a.y-230&&p.y<a.y+95);
 if(!moved){
  j=from>=0?-1:q.targets.findIndex((v,k)=>weight(panItems(q,k))<v&&q.solutions.some(a=>fitsAll(a,q.on)&&a[k].includes(i)));
  if(from<0&&j<0){wrong(i);return}
 }
 if(j===1&&q.mode==='twoHidden'&&weight(panItems(q,0))<q.target){wrong(i);return}
 if(j>=0){
  q.on[j].push(i);
  if(!q.solutions.some(a=>fitsAll(a,q.on))){q.on[j].pop();wrong(i);return}
  tone(659)
 }
 q.hint=0;touchSave()
}
// Lv16～。普通の箱は重さ2、重い箱は3。正なら左が下がる。
let insightCount=0;
const boxIds=range(0,7);
function compareBoxes(heavy,left,right){
 const load=pan=>2*pan.length+Number(pan.includes(heavy));
 return Math.sign(load(left)-load(right))
}
function candidates(heavy,n){
 const left=boxIds.slice(0,n),right=boxIds.slice(n,2*n);
 const first=compareBoxes(heavy,left,right);
 const group=first>0?left:first<0?right:boxIds.slice(2*n);
 const second=compareBoxes(heavy,[group[0]],[group[1]]);
 return second>0?[group[0]]:second<0?[group[1]]:group.slice(2)
}
function generateInsightBalance(lv,st){
 const pool={normal:[],trap:[]};
 for(const id of boxIds){
  const smart=candidates(id,3),simple=candidates(id,4);
  if(smart.length!==1||smart[0]!==id||!simple.includes(id))throw Error('重い箱の候補が一致しません');
  pool[simple.length===1?'normal':'trap'].push(id)
 }
 const kind=insightCount%2?'trap':'normal',heavy=pick(pool[kind]);
 return {insight:true,kind,lv,st,heavy,left:[],right:[],selected:null,weighs:[],tilt:null,answering:false,
  phase:'answer',target:heavy+1,fruit:0,order:boxIds.slice(),choices:range(1,8)}
}
(window.__V12__??={}).balance={generate:generateInsightBalance};

function chest(t,id,x,y,k){
 const edge='#913e43',trim='#ffce46',selected=t.selected===id;
 const body=box(-51,-45,102,44,6,'#e84850',edge,3)+line('M-48 -17H48','#bd384a',3)+
  mirror(line('M45 -41V-8',trim,10))+box(-53,-11,106,11,4,trim,scaleEdge,3)+
  path('M-54 -39V-55Q-54 -80 -31 -80H31Q54 -80 54 -55V-39Z','#ff7063',edge,3)+
  mirror(line('M46 -46V-57Q46 -73 36 -75',trim,10))+line('M-27 -70H11','#ffbca3',5)+
  box(-55,-51,110,14,4,trim,scaleEdge,3)+box(-14,-54,28,30,6,sun,scaleEdge,3)+
  path('M-3 -39A5 5 0 1 1 3 -39L5 -31H-5Z',ink)+
  dot(0,-84,22,navy,sky,4)+numeral(id+1,0,-84,.78,sky)+box(-57,-107,114,111,7,'transparent');
 return action('chest-'+id,g(x,y-(selected?14:0),group('chest',body),k),id+1+'ばん',
  'data-box="'+id+'" aria-pressed="'+selected+'"')
}
function boxPan(t,side,angle){
 const items=t[side],arm=side==='left'?-ARM:ARM,a=angle*pi/180;
 const tag='pan-'+side,label=side==='left'?'ひだりの さら':'みぎの さら';
 const plus=items.length?'':dot(0,118,32,'#ffffffbb')+line('M-14 118H14M0 104V132','#518e96',8);
 const plate=pan(190)+plus+action(tag,box(-200,17,400,158,9,'transparent'),label)+
  action(tag,box(-200,175,400,88,12,'transparent'),label,'data-pan="'+side+'"');
 const boxes=items.map((id,i)=>{
  const count=Math.min(4,items.length-4*Math.floor(i/4));
  return chest(t,id,((i%4)-(count-1)/2)*94,i<4?181:92,.8)
 }).join('');
 return g(arm*Math.cos(a),arm*Math.sin(a),plate+boxes,1,0,'id="'+side+'Pan"')
}
function weighingToken(color){
 return line('M0 -18V17M-12 17H12M-22 -11H22',color,4)+dot(0,-11,4,color)+
  mirror(line('M19 -11L10 7H28Z',color,2.5)+path('M10 7Q19 21 28 7Z',color,color,2))
}
function weighingHistory({left,right,outcome},i){
 const d=outcome*9;
 function dish(ids,x,y){
  const scale=Math.min(1,5/ids.length);
  return g(x,y,line('M-61 36L0 0L61 36',navy,3)+
   path('M-63 34H63Q56 47 38 47H-38Q-56 47 -63 34Z',sun,scaleEdge,3)+
   g(0,19,ids.map((id,j)=>g((j-(ids.length-1)/2)*25,0,dot(0,0,12,navy)+numeral(id+1,0,0,.46,sky))).join(''),scale))
 }
 return g(i?976:204,108,box(-164,-43,328,89,22,'#ffffffcb')+
  line('M0 -23V31M-15 31H15',navy,6)+g(0,-18,line('M-78 '+d+'L78 '+(-d),navy,6)+dot(0,0,8,sun,scaleEdge,3)+
   dish(left,-78,d)+dish(right,78,-d)),1,0,'data-weigh="'+i+'"')
}
function insightBalanceArt(t){
 const remaining=2-t.weighs.length,on=t.left.concat(t.right),angle=-8*(t.tilt||0);
 const tokens=g(CX,119,box(-89,-32,178,64,32,'#10746d','#85ebbf',3)+
  repeat(2,i=>g(i*78-39,0,weighingToken(i<remaining?'#ffeb74':'#529c8c'))),1,0,'aria-label="あと'+remaining+'かい"');
 const beam=box(-ARM,-14,ARM*2,28,14,'#ffbd43',scaleEdge,5)+line('M-297 -6H297','#fff4a3',5);
 const machine=g(CX,235,stem(254)+g(0,0,beam,1,angle,'id="beam"')+hub(.84)+
  boxPan(t,'left',angle)+boxPan(t,'right',angle));
 const shelf=g(CX,619,pad(1086,138,'#fffdf1','#67c4af',31)+repeat(8,i=>{
  const x=(i-3.5)*133;
  return oval(x,51,55,11,'#43798235')+(on.includes(i)?'':chest(t,i,x,52,1))
 }));
 const weigh=keyCap(431,751,257,78,g(-81,0,weighingToken(sky),.82)+words(23,0,'はかる',35,sky),false,'#5863cd','#40488f');
 const answer=keyCap(749,751,257,78,words(0,0,'こたえ',35,sky)+
  (t.answering?box(-122,-33,244,66,17,'none',sky,5):''),false,'#fa7944','#c45438');
 return tokens+t.weighs.map(weighingHistory).join('')+machine+shelf+
  (remaining&&!t.answering&&on.length?action('weigh',weigh,'はかる'):g(0,0,weigh,1,0,'opacity=".48"'))+
  action('answer',answer,'こたえ','aria-pressed="'+t.answering+'"')
}
// 皿は水平のまま梁の端に合わせて動かす。保存するのは計量結果のみ。
function swingBalance(from,to){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const angles=[-8*(from||0),to?-9*to:4,to?-7*to:-2,-8*to];
 const timing={duration:580,easing:'ease-in-out'};
 $('#beam').animate(angles.map(a=>({transform:'rotate('+a+'deg)'})),timing);
 for(const arm of [-ARM,ARM]){
  const frames=angles.map(a=>({transform:'translate('+arm*Math.cos(a*pi/180)+'px,'+arm*Math.sin(a*pi/180)+'px)'}));
  $(arm<0?'#leftPan':'#rightPan').animate(frames,timing)
 }
}
function insightBalanceAction(act){
 const [what,value]=act.split('-');
 if(what==='answer'){
  q.selected=null;q.answering=!q.answering
 }else if(what==='chest'){
  const id=Number(value);
  if(!boxIds.includes(id))return true;
  if(q.answering){
   if(id===q.heavy){win();return true}
   q.answering=false;firstAnswer(false);touchSave();
   $('[data-box="'+id+'"] .chest').classList.add('zuRetry');
   return true
  }
  const side=[q.left,q.right].find(a=>a.includes(id));
  if(side){
   side.splice(side.indexOf(id),1);q.selected=q.tilt=null
  }else q.selected=q.selected===id?null:id
 }else if(what==='pan'){
  if(q.answering||q.selected===null||!['left','right'].includes(value))return true;
  q[value].push(q.selected);q.selected=q.tilt=null
 }else if(what==='weigh'){
  if(q.answering||q.weighs.length>=2||!(q.left.length+q.right.length))return true;
  const from=q.tilt,outcome=compareBoxes(q.heavy,q.left,q.right);
  q.weighs.push({left:q.left.slice(),right:q.right.slice(),outcome});
  q.selected=null;q.tilt=outcome;
  touchSave();swingBalance(from,outcome);return true
 }else return false;
 touchSave();return true
}

function balanceBridge(t){
 if(!Array.isArray(t?.order))return '';
 const backdrop=box(0,0,1180,820,0,'#ffefacc4');
 const flash=()=>group('bridgeFlash',path(starShape(43),sun,'#ed8d18',4)+spark(-8,-8,12));
 const hop=(body,delay)=>group('bridgeHop',body,`style="--hop:-16px;--delay:${delay}ms"`);
 const beam=box(-ARM,-19,2*ARM,38,18,'#ffb348',scaleEdge,5)+line(`M${18-ARM} -9H${ARM-18}`,'#ffe893',6);
 if(t.insight){
  if(!Array.isArray(t.left)||!Array.isArray(t.right))return '';
  // 計量後の箱を皿と棚の両方に残す。番号札と操作用の属性は外す。
  const on=t.left.concat(t.right);
  function treasureBox(id,x,y,k,delay){
   const badge=dot(0,-84,22,navy,sky,4)+numeral(id+1,0,-84,.78,sky);
   const art=chest(t,id,0,0,k).replace(/^<g [^>]*>/,'<g>').replace(badge,'');
   return g(x,y,hop(art,delay)+(id===t.heavy?g(0,-48,flash(),.6):''))
  }
  const pans=[t.left,t.right].map((items,j)=>g(j?ARM:-ARM,0,pan(190)+items.map((id,i)=>{
   const n=Math.min(4,items.length-4*Math.floor(i/4));
   return treasureBox(id,((i%4)-(n-1)/2)*94,i<4?181:92,.8,110+(i+(j?t.left.length:0))*85)
  }).join(''))).join('');
  const shelf=g(CX,619,pad(1086,138,'#fffdf1','#67c4af',31)+repeat(8,i=>{
   const x=(i-3.5)*133;
   return oval(x,51,55,11,'#43798235')+(on.includes(i)?'':treasureBox(i,x,52,1,120+i*96))
  }));
  return group('bridgeTrack',backdrop+g(CX,235,stem(254)+group('bridgeSettle',beam+pans+hub(.84))+flash())+shelf)
 }
 if(!Array.isArray(t.on))return '';
 const h=PAN-PIVOT,triple=t.triple||t.mode==='triple',dual=t.dual||t.mode==='double';
 const machines=[];
 if(t.loads){
  // 現行盤の j は左右ではなく天秤の番号。三皿の中央は一度だけ描く。
  if(!Array.isArray(t.targets)||!t.targets.length||!t.targets.every((_,j)=>
   Array.isArray(t.loads[j])&&Array.isArray(t.preset?.[j])&&Array.isArray(t.on[j])&&t.on[j].every(i=>t.order[i])))return '';
  balancesAt(t).forEach(({cx,x,lx,k},j)=>{
   if(!triple||!j)machines.push({cx,k,arm:dual||triple?Math.abs(x-cx):ARM,
    plates:[{dx:triple?0:dual?lx-cx:-ARM,items:t.loads[j]}]});
   machines.at(-1).plates.push({dx:dual||triple?x-cx:ARM,items:panItems(t,j)})
  })
 }else if(Array.isArray(t.left)&&t.left.every(Number.isFinite)&&t.on.every(i=>Number.isFinite(t.order[i]))){
  const left=t.left.map((v,i)=>unit(v,(t.fruit+i)%3)),right=t.on.map(i=>unit(t.order[i],t.fruit));
  machines.push({cx:CX,k:1,arm:ARM,plates:[{dx:-ARM,items:left},{dx:ARM,items:right}]})
 }else return '';
 const total=sum(machines.flatMap(m=>m.plates.map(p=>p.items.length)));
 let index=0;
 const art=machines.map(({cx,k,arm,plates})=>{
  const bar=arm===ARM?beam:box(-arm,-15,arm*2,30,15,'#ffbd43',scaleEdge,5);
  const dishes=plates.sort((a,b)=>a.dx-b.dx).map(({dx,items})=>{
   const slots=plateSlots(t,items,k),pad=t.mode==='weight'?2:8*k;
   return g(dx,0,pan(h,k)+items.map((item,i)=>{
    const {x,y,w,h:height,frame}=slots[i];
    const body=fruitArt(t,item,w-pad,height-pad).replace(question(0,12,.74,sky),spark(0,10,14));
    const delay=100+Math.round(index++*740/Math.max(1,total-1));
    return g(x,h+y,frame+hop(body,delay))
   }).join(''))
  }).join('');
  return g(cx,PIVOT,stem(324,dual||triple)+group('bridgeSettle solved',bar+dishes+hub(dual?.72*k:triple?.67:1))+flash())
 }).join('');
 return group('bridgeTrack',backdrop+art)
}

registerKazu('balance',{spec,generate,levelFor:(lv,src)=>lv>=16&&src?.level>=16?lv:levelFor(lv,src),draw,bridge:balanceBridge,answer:put,afterDraw:check,
 onShow(t,{replay,resumed}={}){if(t.insight&&!replay&&!resumed)insightCount++},
 action:act=>q.insight?insightBalanceAction(act):q.matches?takeNumber(act):false,
 moving:i=>fruitArt(q,q.order[i]),points:t=>t.insight?[[CX-ARM,390],[CX+ARM,390]]:t.matches?[[CX,405]]:balancesAt(t).map(p=>[p.x,p.y-68]),
 describe:t=>t.insight?{...gemPart(t.heavy+1),fruit:t.fruit}:
  ({...gemPart(t.target,t.fruit),fruit:t.fruit,order:t.order.map(f=>f.w).join(),targets:t.targets})})
}
