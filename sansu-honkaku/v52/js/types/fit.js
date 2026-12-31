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

// かたちはめる（p16）。
{
const tones=['#2d9afa','#ff5670','#55c636','#ae77ff'];
const mid=590,boardY=226,turnSize=150;
const grouped=['twoSizes','spare','twoTurns','peaks','pair','trial','symmetry','corners'];
const spec=zukeiTable([
 ['one',     {total:1,width:[2,3,3,4,4],max:2}],
 ['several', {total:[2,2,2,3,3],width:[2,3,4,4,4]}],
 ['turn',    {total:[2,2,3,3,3]}],
 ['near',    {total:[2,2,3,3,4]}],
 ['many',    {total:[4,4,4,5,5]}],
 ['flip',    {total:[3,3,4,4,5],mirror:true}],
 ['hidden',  {total:[3,3,4,4,5],mask:[.38,.48,.59,.7,.82]}],
 ['scale',   {total:[3,3,4,4,5],sizes:true}],
 ['six',     {total:[6,6,7,7,8],max:4}],
 ['compound',{total:[6,6,7,7,8],mirror:true,sizes:true,mask:[.4,.5,.6,.7,.8],max:4}],
 ['nearFlip',{total:[6,7,8,9,10],max:4,mirror:true}],
 ['covered',{total:[6,7,8,9,10],mask:[.85,.95,1.05,1.15,1.25],max:4}],
 ['twoSizes',{total:[4,4,6,6,8],sizes:true,max:4,ratio:[.56,.64,.72,.8,.88]}],
 ['spare',{total:[3,3,6,6,9],max:4,width:5,turns:[0,1,2,3,4]}],
 ['twoTurns',{total:[4,4,6,6,8],max:4,turns:[0,1,2,3,4]}],
 ['peaks',{total:[6,7,8,9,10],max:4,width:5}],
 ['pair',{total:[5,6,7,8,9],max:4,width:5}],
 ['trial',{total:[4,5,6,7,8],max:4,width:4}],
 ['symmetry',{total:[6,7,8,9,10],mirror:true,max:4}],
 ['corners',{total:[3,3,6,6,9],max:4,width:5,turns:[0,1,2,3,3]}]
].map(([mode,params],i)=>[mode,{spin:i>=2,width:[3,4,4,4,5],max:3,size:[3,3,4,4,4],...params}]));
// ブロックの原点は左下。回転後に下が空く形も、列の高さに丸めずに比較する。
const cells=h=>h.flatMap((n,x)=>seq(n,y=>[x,y]));
function transform(h,turn,flip){
 let a=cells(h);
 for(let i=0;i<turn;i++){
  const x=blockWidth(a)-1;
  a=a.map(([c,r])=>[r,x-c])
 }
 const x=blockWidth(a)-1;
 return flip?a.map(([c,r])=>[x-c,r]):a
}
const signature=a=>a.map(([x,y])=>10*x+y).sort((a,b)=>a-b).join();
const symmetric=h=>h.every((v,i)=>v===h[h.length-1-i]);
function levelFor(lv,src){
 if(!src)return lv;
 return nearestLevel(lv,l=>{
  const a=spec(l,1),b=spec(l,5),n=src.targets?.length;
  const list=src.targets||[src.target];
  // 組になる穴と共通トレイは、対応のあるレシピだけを受け入れる。
  if(grouped.includes(a.mode)&&src.fitMode!==a.mode)return false;
  return (!n||a.total<=n&&n<=b.total)&&list.every(h=>Math.max(...h)<=a.max&&h.length<=b.width)
 })
}
function makeHole(cfg,src,prior,index){
 const {width,max,spin,mirror,sizes,size}=cfg;
 const saved=src?.targets?.[index]??(index===0?src?.target:null);
 const used=[...sessionParts().flatMap(p=>p.targets||[p.target]),...prior.map(p=>p.target)];
 // 回転問題には、縦横を入れ替えても下に隙間がない階段形を使う。
 const stairs=spin&&!mirror&&(index%3===0||cfg.mode==='covered');
 const twin=!stairs&&(!mirror||index%3===2)&&(index+sessionParts().length)%3!==1;
 function chooseTarget(){
  const pool=seq(max**width,k=>seq(width,i=>1+Math.floor(k/max**i)%max));
  const rectangle=!stairs&&!mirror&&Math.random()<.26;
  const balanced=twin||rectangle||!mirror&&Math.random()<.58;
  const list=pool.filter(h=>stairs?h[0]!==h.at(-1)&&h.every((v,i)=>!i||v<=h[i-1]):
   rectangle?h.every(v=>v===h[0]):symmetric(h)===balanced);
  const fresh=list.filter(h=>!used.some(a=>a?.join()===h.join()));
  return pick(fresh.length?fresh:list)
 }
 const target=saved||chooseTarget();
 // 予め回転させず、候補ごとの向きは常に0から始める。
 const base=stairs&&target[0]!==target.at(-1)&&target.every((v,i)=>!i||v<=target[i-1])?
  seq(target[0],i=>target.filter(y=>y>i).length).reverse():target;
 const units=[1,.81,.62,.43].map(f=>Math.floor(f*turnSize/Math.max(target.length,...target)));
 const unit=sizes?pick(units):Math.floor(Math.min(294/(Math.max(...target)+2),680/(target.length+4)));
 const answer={heights:base,unit},others=[];
 // 鏡像が一致する問題では色の違う正解をもう一つ残す。
 if(twin&&symmetric(target))others.push({heights:base.slice().reverse(),unit});
 const variants=new Set();
 for(const k of spin?[0,1,2,3]:[0])for(const flip of mirror?[false,true]:[false])
  variants.add(signature(transform(target,k,flip)));
 const near=[];
 for(let i=0;i<base.length;i++)for(const d of [-1,1,-2,2]){
  const h=base.slice();h[i]+=d;
  if(h[i]<1||h[i]>Math.max(max,...base)||variants.has(signature(cells(h))))continue;
  near.push({heights:h,unit,d:Math.abs(d)})
 }
 const wrong=shuffle(near).sort((a,b)=>a.d-b.d);
 const reverse=base.slice().reverse();
 if(!variants.has(signature(cells(reverse))))wrong.unshift({heights:reverse,unit});
 if(sizes){
  const similar=wrong.find(c=>Math.max(c.heights.length,...c.heights)*unit<=turnSize);
  if(similar&&cfg.mode==='compound')others.push(similar);
  others.push(...shuffle(units.filter(u=>u!==unit)).map(u=>({heights:base,unit:u})))
 }else others.push(...wrong);
 const choices=zukeiChoices(answer,others.slice(0,size-1),index?null:src);
 return {target,unit,baseline:255+Math.max(...target)*unit/2,selected:null,flip:!!mirror,
  answer:'abcd'[choices.indexOf(answer)],
  choices:choices.map(({heights,unit},i)=>({heights,unit,i,id:'abcd'[i],turn:0}))}
}
// 正面の外周の角の数。高さが変わる境界ごとに角が2つ増える。
const corners=h=>4+2*h.filter((v,i)=>i&&v!==h[i-1]).length;
function rackRound(target,list,src){
 const unit=48;
 const choices=zukeiChoices(target,list.filter(h=>h!==target),src);
 return {target,unit,baseline:255+Math.max(...target)*unit/2,selected:null,flip:false,
  answer:'abcd'[choices.indexOf(target)],choices:choices.map((heights,i)=>({heights,unit,i,id:'abcd'[i],turn:0}))}
}
function fitSeries(cfg,src,total){
 const {mode,turns}=cfg,rounds=[];
 const saved=src?.targets;
 const stairs=()=>pick([[4,3,2,1],[4,3,1,1],[4,4,3,2],[3,2,2,1]]);
 for(let i=0;i<total;i++){
  const first=i===0?src:null;
  if(mode==='spare'||mode==='corners'){
   // 3つの穴でトレイを共有。角の数と凹凸を変え、回転しても別の穴に入らないようにする。
   const pool=shuffle([[1,3,1,4,1],[4,1,4,2,1],[2,4,1,3,2]]);
   const order=[pool[0],pick([[1,2,3,3,1],[2,3,3,1,2]]),pick([[1,2,2,2,1],[2,2,3,3,2]])];
   const group=mode==='corners'?order.sort((a,b)=>corners(b)-corners(a)):shuffle(order);
   const goals=saved?saved.slice(i,i+3):group;
   const rack=mode==='spare'?[...goals,pick([[1,3,3,3,1],[2,2,4,4,2]])]:goals;
   goals.forEach((h,j)=>{
    const round=rackRound(h,rack.slice(j),j?null:first);
    for(const c of shuffle(round.choices).slice(0,turns))c.turn=pick([1,2,3]);
    if(mode==='corners')round.holes=shuffle(goals.slice(j));
    rounds.push(round)
   });
   i+=2;continue
  }
  if(mode==='trial'){
   const a=saved?.[i]||[pick([1,2,3]),pick([1,3,4]),pick([1,2]),pick([1,2,3,4])];
   const b=[...a.slice(0,-1),a[3]===4?3:a[3]+1];
   const round=rackRound(a,[a,b],first);
   rounds.push({...round,second:b,trial:null});continue
  }
  let goal=saved?.[i],previous=rounds.at(-1);
  if(!goal){
   if(mode==='twoSizes')goal=i%2?previous.target:pick([[1,3,2],[3,1,3],[1,2,4],[4,2,3]].filter(h=>h.join()!==previous?.target.join()));
   if(mode==='twoTurns')goal=i%2?seq(previous.target[0],j=>previous.target.filter(h=>h>j).length).reverse():stairs();
   if(mode==='peaks')goal=pick([[3,1,4,1,2],[2,4,1,3,1],[2,1,3,1,4],[1,3,1,4,1]]);
   if(mode==='pair')goal=pick([[2,4,1,3,1],[3,1,4,2,2],[1,3,2,1,4],[3,4,2,3,1]]);
   if(mode==='symmetry')goal=pick(i%2?[[1,3,1],[3,2,2,3],[2,4,1,4,2]]:[[1,4,2],[3,1,2,4],[2,4,2,1,3]])
  }
  const round=makeHole({...cfg,width:goal.length,mirror:!!cfg.mirror}, {target:goal,position:first?.position},rounds,0);
  if(mode==='twoSizes'){
   const unit=Math.floor(turnSize/Math.max(...goal,goal.length));
   const small=Math.floor(unit*cfg.ratio),want=i%2?small:unit;
   round.unit=want;round.baseline=255+Math.max(...goal)*want/2;
   const other=pick([[1,4,2],[2,3,1],[2,1,2]].filter(a=>sum(a)!==sum(goal)&&Math.max(...a)*unit<=150));
   const list=[[goal,want],[goal,i%2?unit:small],[other,want],[other,i%2?small:unit]];
   const choices=zukeiChoices(list[0],list.slice(1),first);
   round.choices=choices.map(([heights,unit],i)=>({heights,unit,i,id:'abcd'[i],turn:0}));
   round.answer='abcd'[choices.indexOf(list[0])]
  }
  if(mode==='twoTurns')for(const c of shuffle(round.choices).slice(0,turns))c.turn=pick([1,2,3]);
  if(mode==='twoTurns'&&i%2){
   round.choices.find(c=>c.id===round.answer).heights=previous.target;
  }
  rounds.push(round)
 }
 return rounds
}
function makeFit(cfg,src){
 const total=src?.targets?.length??cfg.total;
 let rounds=[];
 if(cfg.lv>=13)rounds=fitSeries(cfg,src,total);
 else for(let i=0;i<total;i++)rounds.push(makeHole(cfg,src,rounds,i));
 const {mode,spin,mirror,mask,sizes}=cfg;
 return {mode,rounds,step:0,spin,mirror,mask,sizes,...rounds[0],fitting:null,returning:false,phase:'present'}
}
function fitMatch(t,c){
 return (c.unit??t.unit)===t.unit&&
  signature(transform(c.heights,c.turn??t.turn??0,t.flip))===signature(cells(t.target))
}
function pieceImage(t,c,k){
 const span=Math.max(...t.choices.map(a=>Math.max(a.heights.length,...a.heights)));
 const small=t.sizes?c.unit:Math.min(68,(t.level>=3?turnSize:208)/span);
 const u=small*(1-k)+(c.unit??t.unit)*k;
 let face=path(outline(c.heights,u),tones[c.i]);
 if(t.mode==='pair'&&k===0){
  const h=c.heights,left=h.slice(0,2),right=h.slice(2),base=Math.max(...h)*u/2;
  face=g(-right.length*u/2-6,base-Math.max(...left)*u/2,path(outline(left,u),tones[0]))+
   g(left.length*u/2+6,base-Math.max(...right)*u/2,path(outline(right,u),tones[1]))
 }
 const piece=g(0,0,face,1,90*(c.turn??t.turn??0));
 return t.flip?`<g transform="scale(-1 1)">${piece}</g>`:piece
}
function fitTools(t){
 const n=t.rounds.length;
 const progress=n===1?'':repeat(n,i=>g(CX+(i-(n-1)/2)*91,42,
  dot(0,0,26,i<t.step||locked?'#0b9489':i===t.step?'#ffe453':'#a2f4e0',sky,4)+
  (i<t.step||locked?line('M-12 0L-3 9L13-9',sky,6):numeral(i+1,0,0,.81,'#21556b'))));
 const mask=t.mask&&!locked&&!t.fitting&&!t.hint?g(CX,t.baseline-t.unit,
  box(-t.target.length*t.unit*.57,-t.unit*t.mask/2,t.target.length*t.unit*1.14,
   t.unit*t.mask,10,'#98f5ec','#279aa6',3)+repeat(3,i=>spark((i-1)*t.unit,0,t.unit*.16,sky))):'';
 const flip=t.mirror&&t.phase==='answer'&&!locked?action('flip',keyCap(120,245,153,150,
  g(0,-22,flipIcon(),2.2)+words(0,43,'うらがえす',23),t.hint===2&&t.flip,sky,'#137f98'),'うらがえす'):'';
 const instruction={nearFlip:'うらがえして ぴったりの かたちを さがそう',
  covered:'かくれた あなに まわして あわせよう',twoSizes:'かたちと おおきさを あわせよう',
  spare:'３つの あなで ひとつ あまるよ',twoTurns:'おなじ かたちを まわして いれよう',
  peaks:'でっぱりを かぞえて あわせよう',pair:'この かたちを つくった ふたつは どれ？',
  trial:'ひだりに ひとつ おこう　みぎも あうかな？',symmetry:'さゆう おなじかな？　うらがえす？',
  corners:'かどが いちばん おおい かたちから いれよう'}[t.mode]??(t.level<3?'あなに ぴったりの かたちは どれ？':
  (t.sizes?'おおきさも あわせよう　':'')+'タッチで まわして 「これにする」');
 return progress+mask+flip+words(CX,449,instruction,29,'#0b435e')
}
function fitAction(act){
 if(q.mode==='trial'&&q.phase==='answer'){
  if(act.startsWith('fit-')){
   q.trial=act.slice(4);nextMove();return true
  }
  if(act==='check-pair'&&q.trial){
   if(q.trial!==q.answer){wrong(q.trial);return true}
   if(q.step===q.rounds.length-1)win();
   else{Object.assign(q,q.rounds[++q.step]);q.hint=null;nextMove()}
   return true
  }
 }
 if(act==='flip'&&q.mirror){
  if(q.phase==='answer'&&!q.fitting){q.flip=!q.flip;nextMove()}
  return true
 }
 const [,op,id]=/^(fit|decide)-([abcd])$/.exec(act)||[];
 if(!op)return false;
 const c=q.choices.find(c=>c.id===id);
 if(!c||q.phase!=='answer'||q.fitting)return true;
 if(q.level>=3&&op==='fit'){
  // 左右反転の後も画面上で時計回りに90度。
  c.turn=((c.turn??q.turn??0)+(q.flip?3:1))%4;
  q.selected=id;nextMove()
 }else if(q.level<3?op==='fit':q.selected===id)game().answer(c);
 return true
}
// 正面の外周を一筆で描き、目標・トレイ・移動中で同じ輪郭を使う。
function outline(heights,u){
 const bottom=Math.max(...heights)*u/2;
 return `M${-u*heights.length/2} ${bottom}`+heights.map(h=>`V${bottom-h*u}h${u}`).join('')+`V${bottom}Z`
}
function board({target,unit,baseline},hint){
 const w=unit*(target.length+4),h=unit*(Math.max(...target)+2);
 const hole=outline(target,unit);
 return g(mid,baseline-Math.max(...target)*unit/2,
  box(-w/2-12,-h/2-3,w+24,h+27,26,'#1da59f')+
  box(-w/2-12,-h/2-6,w+24,h+27,25,'#ee8c26','#b35d1b',4)+
  box(-w/2-12,-h/2-12,w+24,h+24,24,'#ffce49','#bb6921',4)+
  box(-w/2-6,-h/2-6,w+12,h+12,19,'#ffed89')+
  box(-w/2,-h/2,w,h,14,'#ffd25a')+path(hole,'#253450')+
  (hint?group('pulse',line(hole,sky,7)):'')+spark(-w/2+13,-h/2+9,19))
}
const keyY=614;
const keyX=(t,i)=>mid+(i-(t.choices.length-1)/2)*(t.choices.length===4?284:368);
const faceY=t=>t.level>=3?-40:-5;
function fitKey(t,c){
 const half=t.choices.length===4?127:163;
 const spin=t.level>=3&&t.mode!=='trial',active=spin&&t.selected===c.id,h=spin?190:260;
 const ring=t.hint===2&&c.id===t.answer?group('pulse',box(-half-5,-140,half*2+10,h+16,26,'none','white',11)):'';
 const art=box(-half-2,-125,half*2+4,h+8,24,'#26aca6')+
  box(-half,-132,half*2,h+5,23,'#ef9b23')+box(-half,-135,half*2,h,23,active?'#ff9e27':'#ffda44')+
  box(-half+11,-124,half*2-22,h-22,14,'#fffefa')+ring+
  (c.id===t.fitting?'':g(0,faceY(t),pieceImage(t,c,0)))+
  (spin?g(-half+33,-102,icons.rotate,.89):'');
 // 回転を連打しても決定しないよう、カードの外に独立したボタンを出す。
 const decide=active&&!t.fitting?action('decide-'+c.id,keyCap(0,104,half*2-38,52,
  words(0,0,'これにする',25,sky),false,'#11887f','#09645f'),`${c.i+1}ばんで決定`):'';
 return g(keyX(t,c.i),keyY,action('fit-'+c.id,art,`${c.i+1}ばんのピース${spin?'を右に90度回す':''}`,
  `class="choice" data-value="${c.id}"`)+decide)
}
function fitPiece(t,c,progress){
 const k=progress*progress*(3-2*progress);
 const topY=t.baseline-Math.max(...t.target)*t.unit/2;
 const x=keyX(t,c.i)*(1-k)+mid*k,y=(keyY+faceY(t))*(1-k)+topY*k;
 return g(x,y,pieceImage(t,c,k))
}
function trialArt(t){
 const pieces=t.choices.map(c=>c.heights);
 const selected=t.choices.findIndex(c=>c.id===t.trial);
 const holes=[t.target,t.second].map((h,i)=>{
  const chosen=t.trial&&pieces[i?1-selected:selected];
  const silhouette=v=>g(0,-Math.max(...v)*30,path(outline(v,60),'#243452'));
  return g(i?839:341,380,box(-191,-278,382,304,24,'#ffd65b','#d4931f',5)+silhouette(h)+
   (!i&&!locked&&!t.hint?box(60,-255,70,270,8,'#a2f4e0','#11887f',4):'')+
   (chosen?g(0,-Math.max(...chosen)*30,path(outline(chosen,60),tones[pieces.indexOf(chosen)],sky,3),1,0,'opacity=".77"'):''))
 }).join('');
 const keys=t.phase==='answer'&&!locked?t.choices.map(c=>fitKey(t,c)).join(''):'';
 const submit=t.trial&&!locked?action('check-pair',keyCap(1034,622,206,98,words(0,0,'これでいい',28)),'これでいい'):'';
 return belowBar(holes+fitTools(t)+keys+submit)
}
function fitArt(t){
 if(t.mode==='trial')return trialArt(t);
 const keys=t.phase==='present'||locked?'':t.choices.map(c=>fitKey(t,c)).join('');
 const fitted=locked?fitPiece(t,t.choices.find(c=>c.id===t.answer),1):'';
 const holes=t.holes&&!locked&&!t.fitting?t.holes.map((h,i)=>
  g(CX+(i-(t.holes.length-1)/2)*342,252,box(-155,-132,310,264,22,'#ffda50','#db8c26',6)+
   path(outline(h,t.unit),'#253450',t.hint&&h.join()===t.target.join()?sky:null,7))).join(''):board(t,t.hint&&!locked);
 return belowBar(holes+(t.rounds?fitTools(t):'')+keys+group('fitMotion',fitted,'id="fitMotion" pointer-events="none"'))
}
let frameId=0;
function tryShape(c){
 const match=fitMatch(q,c),reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 function tween(duration,returning,finish){
  const begin=performance.now(),moving=$('#fitMotion');
  function step(now){
   const k=Math.min(1,Math.max(0,(now-begin)/duration));
   moving.innerHTML=fitPiece(q,c,returning?1-k:k);
   if(k<1)frameId=requestAnimationFrame(step);
   else{frameId=0;finish()}
  }
  step(begin)
 }
 // 誤答の判定後は穴と重ねてから戻す。中断後はこの区間だけを再現する。
 function returnPiece(){
  $('#fitMotion').innerHTML=group('zuRetry',fitPiece(q,c,1));
  timers.reset=setTimeout(()=>tween(reduced?120:480,true,()=>{
   q.fitting=null;q.returning=false;save();drawPuzzle()
  }),800)
 }
 if(q.returning)return returnPiece();
 q.fitting=c.id;state.session.touched=true;
 if(!match||!q.rounds||q.step===q.rounds.length-1)firstAnswer(match);
 save();drawPuzzle();
 tone(659,0,.15,.045);
 tween(reduced?120:670,false,()=>{
  if(match){
   q.fitting=null;q.answer=c.id;
   if(!q.rounds||q.step===q.rounds.length-1)return win();
   Object.assign(q,q.rounds[++q.step]);q.hint=null;
   guideLast(q.rounds.length-q.step);save();drawPuzzle();return
  }
  q.returning=true;wrong(c.id);returnPiece()
 })
}
function fitIdle(){
 if(q.phase==='present')timers.reset=setTimeout(()=>{q.phase='choices';drawPuzzle()},580);
 showChoices(920);
 // 移動途中で中断したら、次の入室時に選んだピースの動きを再現する。
 if(q.fitting)tryShape(q.choices.find(c=>c.id===q.fitting));
 return ()=>{if(frameId)cancelAnimationFrame(frameId);frameId=0}
}
function fitBridge(t){
 if(!t?.target?.length||!Array.isArray(t.choices)||!t.choices.every(c=>c?.heights?.length))return '';
 const hop=(piece,i)=>group('bridgeHop',piece,`style="--hop:-17px;--delay:${250+i*370}ms"`);
 let art,stars;
 if(t.mode==='trial'){
  const selected=t.choices.findIndex(c=>c.id===t.trial);
  if(selected<0||!t.second?.length)return '';
  // 左に置いたピースと右に残ったピース。trialArt の穴は下辺が原点。
  art=[t.target,t.second].map((h,i)=>{
   const c=t.choices[i?1-selected:selected];
   if(!c||!tones[c.i])return '';
   const silhouette=g(0,-Math.max(...h)*30,path(outline(h,60),'#243452'));
   const piece=g(0,-Math.max(...c.heights)*30,path(outline(c.heights,60),tones[c.i],sky,3),1,0,'opacity=".77"');
   return g(i?839:341,380,box(-191,-278,382,304,24,'#ffd65b','#d4931f',5)+silhouette+hop(piece,i))
  }).join('');
  stars=mirror(spark(373,-119,31)+spark(118,122,24))
 }else{
  // 通常盤で位置と色が残るのは最後の穴。別解でも確定時の answer を使う。
  const c=t.choices.find(c=>c.id===t.answer);
  if(!c||!tones[c.i]||!Number.isFinite(t.baseline)||!(t.unit>0)||!fitMatch(t,c))return '';
  art=board(t,false)+hop(fitPiece(t,c,1),0);
  const dx=t.unit*(t.target.length+2)/2,dy=t.unit*Math.max(...t.target)/2;
  stars=mirror(spark(dx,-dy,31)+spark(dx+12,dy,23))
 }
 if(!art)return '';
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+
  belowBar(group('bridgePop',art,'style="--start:.84"')+g(mid,255,group('bridgeFlash',stars))))
}
function fitPreview(){
 const t={target:[1,2,1],unit:96,baseline:boardY+96};
 return g(-mid*.48,8,board(t),.48)+g(0,317,path(outline(t.target,78),tones[0]))
}
registerType('fit',{
 title:'かたちはめる',name:'形合わせ（ブロック）',preview:fitPreview,
 field:'#4dd1c6',bar:'#0d918c',spec,generate:makeFit,levelFor,
 draw:fitArt,bridge:fitBridge,hint:hintStage,idle:fitIdle,answer:tryShape,action:fitAction,
 points:[[mid,HEADER+boardY]],
 describe(t){
  const colors=t.target.map(h=>h-1);
  // 図鑑では総数ぶんの区画に列の色を下から順に割り当てる。
  const placed=t.target.flatMap((h,i)=>Array(h).fill(colors[i]));
  return {part:'shape',kind:'dress',number:sum(t.target),colors,color:colors[0],placed,
   ...(grouped.includes(t.mode)?{fitMode:t.mode}:{}),
   target:t.target,targets:t.rounds?.map(r=>r.target),position:t.choices.findIndex(c=>c.id===t.answer)}
 }
});
}
