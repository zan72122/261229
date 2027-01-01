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

// 各段の紙は一辺400の正方形と同じ座標系。折って残る側の輪郭と、
// その段で動く面を反対側に戻す鏡映行列 [a,b,c,d,e,f] を持つ。
const square=[[-200,-200],[200,-200],[200,200],[-200,200]];
const folds={
 V:{axis:[[0,-200],[0,200]],matrix:[-1,0,0,1,0,0]},
 H:{axis:[[0,0],[200,0]],matrix:[1,0,0,-1,0,0]},
 X:{axis:[[100,0],[100,200]],matrix:[-1,0,0,1,200,0]},
 D:{axis:[[-200,-200],[200,200]],matrix:[0,1,1,0,0,0]},
 A:{axis:[[0,0],[200,-200]],matrix:[0,-1,-1,0,0,0]}
};
const triangle=[[0,0],[200,0],[200,200]];
const outlines={
 '':square,V:[[0,-200],[200,-200],[200,200],[0,200]],
 VH:[[0,0],[200,0],[200,200],[0,200]],VHX:[[100,0],[200,0],[200,200],[100,200]],
 D:[[-200,-200],[200,-200],[200,200]],DA:[[0,0],[200,-200],[200,200]],
 DAH:triangle,VHD:triangle
};
function reflect([x,y],key){
 const [a,b,c,d,e,f]=folds[key].matrix;
 return [a*x+c*y+e,b*x+d*y+f]
}
function reflected(h,key){
 const [x,y]=reflect([h.x,h.y],key);
 // 星と半月の対称軸も鏡映する。角度0は上向き。
 const offset={V:0,H:180,X:0,D:270,A:90}[key];
 return {...h,x,y,angle:h.form==='round'?0:(offset-h.angle+360)%360}
}
function unfold(holes,plan){
 let result=holes;
 for(const key of [...plan].reverse()){
  const other=result.map(h=>reflected(h,key));
  // 折り目上の丸穴は両側で同じ中心を持つ。交点でも1回だけ残す。
  result=result.concat(other.filter((h,i)=>h.x!==result[i].x||h.y!==result[i].y))
 }
 return result
}
function patternKey(holes,turn=0){
 return holes.map(h=>{
  let {x,y}=h;
  for(let n=0;n<turn;n++)[x,y]=[-y,x];
  const period=h.form==='round'?1:h.form==='star'?72:360;
  return [x,y,h.form,(h.angle+turn*90)%period].join(',')
 }).sort().join('|')
}

// 量の表を基本に、四つ折り・途中開きなどに必要な回数を下限とする。
const paperSpec=zukeiTable([
 ['half',{}],
 ['crease',{}],
 ['quarters',{depth:[2,2,2,2,3]}],
 ['two',{n:2}],
 ['triangle',{}],
 ['shapes',{n:[1,1,1,2,3]}],
 ['directions',{}],
 ['make',{}],
 ['compound',{depth:[2,2,2,2,3],n:[1,1,1,2,3]}],
 ['once',{depth:[2,2,2,2,3],open:1}],
 ['mixed',{depth:2,n:2}],
 ['three',{depth:3,n:1}],
 ['diagonal',{depth:3}],
 ['twice',{depth:3,open:2}],
 ['makeThree',{n:3}],
 ['pairs',{depth:1,n:[2,3,3,3,4]}],
 ['inverse',{depth:[1,1,1,2,2]}],
 ['cases',{depth:[1,1,1,2,2]}],
 ['count',{depth:[1,2,2,3,3],n:[1,1,2,2,3]}],
 ['center',{depth:[2,2,2,2,3],n:[1,1,1,2,3]}]
].map(([mode,params])=>[mode,{
 depth:[1,1,1,2,3],n:[1,1,1,2,2],size:[2,3,3,3,4],...params
}]));

// 各領域に余白を取った打ち抜き位置。どの組合せでも端や隣の穴と重ならない。
function slots(plan,near){
 const grid=(xs,ys)=>xs.flatMap(x=>ys.map(y=>[x,y]));
 switch(plan){
  case 'V':return grid([near?36:62,118,165],[-157,-80,0,80,157]);
  case 'VH':return grid([near?28:44,100,161],[36,100,164]);
  case 'VHX':return grid([124,176],[24,74,126,176]);
  case 'D':return [[-106,-166],[-23,-166],[62,-166],[155,-166],[-22,-82],
   [62,-82],[155,-82],[62,0],[155,0],[155,85]];
  case 'DA':return [[53,0],[116,0],[172,0],[118,-70],[118,70],[172,-125],[172,125]];
  default:return [[66,20],[120,20],[120,74],[178,20],[178,74],[178,130]]
 }
}
function radius(plan){
 return plan.length===3?17:plan.length===2?22:plan==='D'?25:29
}
const hole=(x,y,form='round',r=29)=>({x,y,form,r,angle:0});
function punchSet(cfg,plan,seam){
 const {mode,n,st}=cfg,r=radius(plan);
 if(mode==='pairs'){
  const rows=n===2?[-118,118]:n===3?[-136,0,136]:[-150,-50,50,150];
  return shuffle(rows.map(y=>hole(pick([st===3?40:65,117,157]),y,'round',27)))
 }
 const pool=shuffle(slots(plan,st>=3));
 const forms=mode==='makeThree'?['round','star','moon']:
  ['shapes','compound','mixed'].includes(mode)?shuffle(['star','moon']):['round'];
 const result=[];
 if(mode==='center')result.push(hole(0,0,'round',plan==='VHD'?55:45));
 else if(seam){
  const [,y]=pool[0];
  result.push(plan==='VHX'?hole(100,y,'round',r):hole(0,y,'round',r))
 }
 if(st===3&&!result.length){
  const gap=([x,y])=>plan==='D'?x-y:plan==='VHX'?x-100:plan==='VHD'?x-y:x;
  pool.sort((a,b)=>gap(a)-gap(b))
 }
 for(const [x,y] of pool){
  if(result.length===n)break;
  const h=hole(x,y,forms[result.length%forms.length],r);
  if(h.form!=='round'&&plan==='V')h.angle=90;
  if(result.every(p=>dist(p,h)>p.r+r+4))result.push(h)
 }
 return result
}

// 作る側では候補を実際に開いて比較する。途中で打った穴は次の選択にも残す。
function makeOptions(t,cfg,index,src){
 const {plan,turn,punches,mode}=t;
 const active=punches[index];
 const goal=mode==='makeThree'?punches.slice(0,index+1):punches;
 const right={plan,turn,holes:goal},others=[];
 const seen=new Set([patternKey(unfold(goal,plan),turn)]);
 function add(p,k,holes){
  const key=patternKey(unfold(holes,p),k);
  if(seen.has(key)||others.length>=cfg.size-1)return;
  seen.add(key);others.push({plan:p,turn:k,holes})
 }
 if(mode==='inverse'){
  // 見本の折り線は伏せる。折り方が違う候補と、位置が違う候補を混ぜる。
  const other=plan==='V'?'D':plan==='D'?'V':plan==='VH'?'DA':'VH';
  add(other,turn,punchSet(cfg,other,false))
 }
 const points=shuffle(slots(plan,cfg.st>=3));
 if(cfg.st>=3)points.sort(([x,y],[u,v])=>dist({x,y},active)-dist({x:u,y:v},active));
 for(const [x,y] of points){
  const replacement={...active,x,y},holes=goal.slice();
  holes[index]=replacement;
  if(holes.every(h=>h===replacement||dist(h,replacement)>h.r+replacement.r+4))add(plan,turn,holes)
 }
 return zukeiChoices(right,others,src).map(c=>({...c,correct:c===right}))
}

function predictions(t,cfg,src){
 const {plan,punches,remain,mode,opened}=t;
 const target=unfold(punches,plan.slice(remain));
 let right={holes:target},others=[];
 if(mode==='count'){
  const n=opened.length;
  right={number:n};
  others=shuffle([...new Set([n/2,n*2,n-1,n+1,n+2])]).slice(0,cfg.size-1).map(number=>({number}))
 }else if(mode==='pairs'){
  right={pair:0};
  others=range(1,punches.length-1).map(pair=>({pair}))
 }else{
  const seen=new Set([patternKey(target)]);
  function add(holes){
   if(holes.some((p,i)=>holes.slice(i+1).some(h=>dist(p,h)<p.r+h.r+4)))return;
   const key=patternKey(holes);
   if(seen.has(key)||others.length>=cfg.size-1)return;
   seen.add(key);others.push({holes})
  }
  const first=punches[0],rest=punches.slice(1),key=plan.at(-1);
  const changed=h=>unfold([h,...rest],plan.slice(remain));
  if(mode==='center'){
   // 交点を少し外すと、片方の折り目なら2穴、両方なら4穴以上に分かれる。
   const r=radius(plan),p=plan==='VHD'?61:cfg.st===3?29:52;
   add(changed(hole(p,0,'round',r)));
   add(changed(hole(0,p,'round',r)));
   add(changed(hole(p,p,'round',r)));
   if(plan==='VHD')add(changed(hole(74,30,'round',r)))
  }else if(mode==='crease'||mode==='cases'){
   const edge=key==='X'?100:0;
   const x=first.x===edge?edge+first.r+10:edge;
   add(changed({...first,x}));
   if(!others.length)for(const [,y] of slots(plan,true))add(changed({...first,x,y}))
  }
  if(mode==='shapes'||mode==='mixed'||mode==='compound'){
   add(target.map((h,i)=>({...h,angle:punches[i%punches.length].angle})));
   add(target.map(h=>({...h,form:'round'})))
  }
  // 後半は穴数だけで決まらないよう、近い位置にずらした対称な候補も混ぜる。
  const points=shuffle(slots(plan,cfg.st>=3));
  if(cfg.st>=3){
   points.sort(([x,y],[u,v])=>dist({x,y},first)-dist({x:u,y:v},first));
   for(const [x,y] of points){
    if(others.length)break;
    add(changed({...first,x,y,r:radius(plan)}))
   }
  }
  if(cfg.st<3)add(punches);
  if(plan==='V'&&punches.length===1&&first.y!==0&&first.x!==0){
   add([first,{...first,y:-first.y}]);
   add([first,{...first,x:-first.x,y:-first.y}])
  }
  if(target.length>1)add(target.slice(0,-1));
  for(const [x,y] of points){
   if(others.length===cfg.size-1)break;
   add(changed({...first,x,y,r:radius(plan)}))
  }
 }
 return zukeiChoices(right,others,src).map(c=>({...c,correct:c===right}))
}

function makePaper(cfg,src){
 const {mode,depth,open}=cfg;
 const last=sessionParts().at(-1);
 const diagonal=mode==='triangle'||mode==='inverse'&&pick([true,false]);
 const plan=mode==='diagonal'||mode==='center'&&depth===3?'VHD':(diagonal?'DAH':'VHX').slice(0,depth);
 const turns=[0,1,2,3].filter(k=>k!==src?.turn&&k!==last?.turn);
 const turn=mode==='directions'&&last?.turn!=null?pick(turns.filter(k=>k%2!==last.turn%2)):pick(turns);
 const seam=mode==='crease'||mode==='cases'&&(last?.mode==='cases'?!last.seam:pick([true,false]));
 const punches=punchSet(cfg,plan,seam),opened=unfold(punches,plan);
 const make=['make','makeThree','inverse'].includes(mode);
 const t={mode,plan,turn,punches,opened,seam,make,remain:open?depth-open:0,
  phase:mode==='inverse'?'answer':'fold',step:0,selected:null};
 const options=seq(mode==='makeThree'?3:1,i=>{
  const choices=make?makeOptions(t,cfg,i,src):predictions(t,cfg,src);
  return {choices,answer:choices.findIndex(c=>c.correct)}
 });
 return {...t,options,...options[0]}
}

const edge='#bb7955',pink='#e85386';
const contour=points=>'M'+points.join('L')+'Z';
const gradient=(id,top,bottom)=>`<linearGradient id="pf-${id}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;
function paperBackground(){
 const plane=path('M-53 -22L59 -32L-13 6Z',sky)+path('M-13 6L59 -32L-9 39Z','#bd679a')+
  path('M-9 39L-2 14L59 -32Z','#994578')+path('M-2 14L59 -32L33 46Z','#ff7caa');
 return '<defs>'+gradient('field','#ffeaf0','#ffbfd6')+gradient('sheet','#fff','#fff6d9')+
  gradient('hole','#ce487a','#ffb3cd')+gradient('key','#d6f9ff','#83dafe')+
  Object.entries(outlines).map(([id,pts])=>`<clipPath id="pf-clip${id}">${path(contour(pts),sky)}</clipPath>`).join('')+
  '</defs>'+box(0,HEADER,1180,820-HEADER,0,'url(#pf-field)')+
  line('M-45 423Q144 312 83 250C50 218 21 283 68 266Q110 254 133 192M1202 117C1030 146 1158 236 1161 173Q1162 112 1076 159',sky,5,'stroke-dasharray="9 14"')+
  g(78,121,plane,.81,-9)+g(1033,172,plane,.83,172)+
  spark(305,378,19)+spark(885,232,16)+spark(1094,448,21)+spark(123,491,15)+spark(333,126,12)
}
function punchTool(){
 return box(-25,-50,50,61,10,'#cfdeef','#625f8f',4)+line('M-12 -23V0',sky,7)+
  path('M-43 -76H43V-44C43 -6 -43 -6 -43 -44Z','#20cfe5','#147ba9',4)+
  path('M-43 -59C-43 -26 43 -26 43 -59V-46C43 -12 -43 -12 -43 -46Z',sun,'#eb9335',3)+
  oval(0,-76,43,25,'#7df3fa','#147ba9',4)+line('M-26 -76Q-20 -88 0 -88',sky,7)
}
function cutout(h){
 const fill='url(#pf-hole)',rim='#ad4671',w=Math.max(2.5,h.r*.13);
 const d=h.form==='star'?starShape(h.r*1.12):'M-1 .35A1 1 0 0 1 1 .35Z';
 const mark=h.form==='round'?dot(0,0,h.r,fill,rim,w):h.form==='moon'?
  g(0,0,path(d,fill,rim,w/h.r),h.r):path(d,fill,rim,w);
 return g(h.x,h.y,mark,1,h.angle)
}

// 一段開くごとに、それまでの折り線も反対側に映す。
function creases(plan,depth){
 let lines=[];
 for(let j=plan.length-1;j>=depth;j--){
  const key=plan[j];
  lines.push(...lines.map(seg=>seg.map(p=>reflect(p,key))));
  lines.push(plan.slice(0,j+1)==='VHD'?[[0,0],[200,200]]:folds[key].axis)
 }
 return lines.map(seg=>line('M'+seg.join('L'),'#dea779',3.6,'stroke-dasharray="10 10"')).join('')
}
function sheet(prefix,holes,inside='',shade=false){
 const pts=outlines[prefix],d=contour(pts);
 const rim=pts.map((a,i)=>{
  const b=pts[(i+1)%pts.length];
  const onFold=[...prefix].some(key=>reflect(a,key).join()===a.join()&&reflect(b,key).join()===b.join());
  return onFold?line('M'+a+'L'+b,'#de944f',7,'stroke-dasharray="11 8"'):''
 }).join('');
 return path(d,'url(#pf-sheet)',edge,4)+rim+
  `<g clip-path="url(#pf-clip${prefix})">${inside}${holes.map(cutout).join('')}</g>`+
  (shade?path(d,'#c77b34',null,0,'id="pfShade" opacity="0"'):'')
}
function view(prefix,turn){
 const pts=outlines[prefix],xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
 const x=Math.min(...xs),y=Math.min(...ys),w=200-x,h=200-y;
 const k=Math.min(506/(turn%2?h:w),416/(turn%2?w:h));
 return {x:-(x+w/2)*k,y:-(y+h/2)*k,k}
}
const placement=({x,y,k})=>`translate(${x} ${y}) scale(${k})`;
function centerPaper(prefix,turn,body){
 return g(CX,296,`<g id="pfView" transform="${placement(view(prefix,turn))}">${body}</g>`,1,90*turn,
  'style="filter:drop-shadow(0 7px 0 #b667793b) drop-shadow(0 8px 10px #b5566d26)"')
}
function paired(t,i){
 const a=t.punches[0],b=reflected(t.punches[i??0],'V');
 const ring=h=>dot(h.x,h.y,h.r+10,'none','#138bc9',8);
 return (i==null?'':line(`M${a.x} ${a.y}L${b.x} ${b.y}`,'#198fc9',9)+ring(b))+ring(a)
}
function display(t){
 const c=t.choices[t.selected];
 return t.make&&c?{plan:c.plan,turn:c.turn,punches:c.holes}:t
}
function stillPaper(t){
 const {plan,turn,punches}=display(t);
 const revealed=t.phase==='confirm'||locked,pair=t.mode==='pairs';
 const inverse=t.mode==='inverse'&&!revealed;
 if(inverse)return centerPaper('',turn,sheet('',t.opened));
 const depth=revealed?t.remain:pair?0:plan.length;
 const holes=revealed||pair?unfold(punches,plan.slice(depth)):t.make?punches.slice(0,t.step):punches;
 const link=pair?paired(t,revealed?0:null):'';
 return centerPaper(plan.slice(0,depth),turn,sheet(plan.slice(0,depth),holes,creases(plan,depth))+link)
}
function thumbnail(plan,turn,holes=[]){
 const ghost=box(-200,-200,400,400,3,'#fff9','#bb83a0',6,'stroke-dasharray="14 15"');
 return g(0,0,ghost+sheet(plan,holes),1,90*turn)
}
function clues(t){
 const {plan,turn}=t;
 if(t.mode==='inverse'&&t.selected==null)return '';
 if(t.make){
  const goal=pad(278,278,'#fff6b4','#edac52')+g(0,0,sheet('',t.opened),.6,90*turn);
  const tool=t.phase==='answer'?g(940,339,punchTool(),.9)+question(1012,298,.92,'#ac447b'):'';
  return g(183,310,goal)+tool
 }
 const steps=plan.length;
 const trail=repeat(steps,i=>g(188,306+(i-(steps-1)/2)*133,
  g(0,0,thumbnail(plan.slice(0,i+1),turn),.265)));
 if(t.phase==='confirm'||locked)return trail+(t.mode==='count'?numeral(t.opened.length,948,296,2.1,navy):'');
 const cue=t.remain?g(963,313,thumbnail(plan.slice(0,t.remain),turn),.47)+
  g(840,313,path('M-24 -8H0V-23L28 0L0 23V8H-24Z','#b36393'))+
  question(963,313,1.14,'#803665'):question(953,313,1.6,'#b85986');
 return trail+cue
}
function choiceArt(t,c){
 if(c.number!=null)return numeral(c.number,0,0,2.35,navy,7);
 if(t.make)return g(0,0,thumbnail(c.plan,c.turn,c.holes),.49);
 if(t.mode==='pairs')return g(0,0,sheet('',t.opened,creases(t.plan,0))+paired(t,c.pair),.49,90*t.turn);
 const prefix=t.plan.slice(0,t.remain),pos=view(prefix,t.turn);
 return g(0,0,`<g transform="${placement(pos)}">${sheet(prefix,c.holes,creases(t.plan,t.remain))}</g>`,
  prefix&&t.turn%2?.39:.47,90*t.turn)
}
function card(t,c,i){
 const ready=t.phase==='answer'&&!locked,selected=t.selected===i;
 const reveal=t.phase==='confirm'||locked;
 const correct=i===t.answer,lit=correct&&reveal;
 const w=c.number?180:242,h=c.number?162:234;
 const color=lit?'#ffe767':selected?'#e7d5ff':'url(#pf-key)';
 const stroke=lit?'#ffa220':selected?'#9060da':'#37afe5';
 const face=pad(w,h,color,stroke,30)+box(-w/2,-h/2,w,h,30,'none',stroke,5)+
  box(6-w/2,6-h/2,w-12,h-12,25,'none','#ffffffaa',3)+choiceArt(t,c);
 const shine=ready&&t.errors>=2&&correct?group('pulse',box(-w/2-4,-h/2-4,w+8,h+8,34,'none',gold,8)):'';
 const button=group(lit?'beat':reveal&&selected?'zuRetry':'pfButton',face+shine);
 const x=CX+(i-(t.choices.length-1)/2)*(c.number?234:277);
 return g(x,TY-15,ready?action('paper-'+i,button,'左から'+(i+1)+'ばんめ'):button,
  selected&&!reveal?1.04:1,0,`class="choice${lit?' correct':''}" data-card="${i}"`)
}
function paperArt(t){
 const present=t.phase==='fold',ready=t.phase==='answer';
 const main=present?'':stillPaper(t);
 const again=ready&&!t.make&&t.mode!=='pairs'?action('pfAgain',g(1074,483,pad(103,83,'#fff5fa','#cb7295')+
  g(0,0,icons.rotate,1.6)),'もういちど見る'):'';
 return `<g id="pfStage">${main}</g>`+(present?'':clues(t)+again+t.choices.map((c,i)=>card(t,c,i)).join(''))
}
function paperPreview(){
 const body=box(-130,-130,260,260,5,cream,edge,4)+line('M0 -128V128','#cf935b',4,'stroke-dasharray="9 10"')+
  repeat(2,i=>g(i?68:-68,-45,dot(0,0,23,'#ffa4c1','#b6547e',4)+g(0,105,path(starShape(28),pink,'#b6547e',3))));
 return g(-7,240,body,1,-9)+g(77,123,group('bob',punchTool()),.95,12)+
  spark(-139,84,19)+spark(153,330,16)+spark(-95,58,10,sun)
}

// 折った側と同形の面を重ね、法線方向の倍率を cos(πu) で 1 → -1 にする。
// 選んだ後は、正誤を問わず同じ折り線を逆順にたどる。
function paperIdle(){
 const t=q,{plan,turn,punches}=display(t),stage=$('#pfStage'),depth=plan.length;
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const pair=t.mode==='pairs',checking=t.phase==='reveal';
 function animate(ms,frame,done){
  tween(reduced?125:ms,u=>frame(reduced?+(u>=.5):u),done)
 }
 function flip(j,opening,cut,done){
  const prefix=plan.slice(0,j),prev=prefix.slice(0,-1),key=prefix.at(-1);
  const [a,b,c,d,e,f]=folds[key].matrix;
  const holes=cut?unfold(punches,plan.slice(j)):[];
  const marks=cut?creases(plan,j):'';
  const fixed=sheet(prefix,holes,marks),flap=sheet(prefix,holes,marks,true);
  stage.innerHTML=centerPaper(prefix,turn,fixed+'<g id="pfFlap">'+flap+'</g>');
  const face=$('#pfFlap'),frame=$('#pfView'),shade=$('#pfShade');
  const small=view(prefix,turn),large=view(prev,turn);
  animate(opening?770:610,u=>{
   const v=opening?u:1-u,zoom=Math.min(1,v*4);
   const angle=pi*Math.max(0,(v-.22)/.78),lift=Math.sin(angle),k=(1-Math.cos(angle))/2;
   const mix=prop=>small[prop]+(large[prop]-small[prop])*zoom;
   frame.setAttribute('transform',placement({x:mix('x'),y:mix('y'),k:mix('k')}));
   face.setAttribute('transform',`matrix(${1+k*(a-1)} ${k*b} ${k*c} ${1+k*(d-1)} ${k*e} ${k*f})`);
   shade.setAttribute('opacity',lift*.36)
  },done)
 }
 function fold(j,done){
  if(j>depth)return done();
  flip(j,false,pair&&checking,()=>fold(j+1,done))
 }
 function open(j,done){
  if(j===t.remain)return done();
  flip(j,true,true,()=>open(j-1,done))
 }
 function punch(i,done){
  if(i===punches.length)return done();
  const h=punches[i],pos=view(plan,turn);
  const card=sheet(plan,punches.slice(0,i))+group('pfNew',sheet(plan,punches.slice(0,i+1)),'opacity="0"');
  const dy=[pos.y+h.y*pos.k,pos.x+h.x*pos.k,-pos.y-h.y*pos.k,-pos.x-h.x*pos.k][turn];
  const tool=g(h.x,h.y,'<g id="pfTool">'+punchTool()+'</g>',.89/pos.k,(dy<-80?180:0)-90*turn);
  stage.innerHTML=centerPaper(plan,turn,card+tool);
  const mark=$('.pfNew'),press=$('#pfTool');
  let cut=false;
  animate(590,u=>{
   const delta=1-Math.min(1,u/.49,(1-u)/.36);
   press.setAttribute('transform',`translate(0 ${-85*delta}) scale(${1-.1*delta})`);
   press.setAttribute('opacity',1-delta);
   if(!cut&&u>=.49){
    mark.setAttribute('opacity',1);cut=true;tone(480,0,.1,.045)
   }
  },()=>punch(i+1,done))
 }
 function ready(){
  t.phase='answer';t.selected=null;save();drawPuzzle()
 }
 function retry(){
  timers.reset=setTimeout(ready,1600)
 }
 function confirm(){
  t.phase='confirm';
  if(t.selected===t.answer){win();return}
  wrong(t.selected);retry()
 }
 function check(){
  if(t.selected===t.answer&&t.step+1<t.options.length){
   Object.assign(t,t.options[++t.step]);t.hint=null;tone(740);ready();return
  }
  open(depth,confirm)
 }
 if(t.phase==='fold'){
  fold(1,()=>{
   if(t.make)ready();
   else punch(0,()=>pair?open(depth,ready):ready())
  })
 }else if(checking){
  if(t.mode==='inverse')fold(1,()=>punch(0,check));
  else if(t.make)punch(t.step,check);
  else if(pair)fold(1,check);
  else check()
 }else if(t.phase==='confirm')retry();
 return stopMotion
}
function choosePaper(i){
 if(locked||q.phase!=='answer'||!q.choices[i])return;
 q.selected=i;q.phase='reveal';state.session.touched=true;
 if(i!==q.answer||q.step+1===q.options.length)firstAnswer(i===q.answer);
 tone(660,0,.12,.045);save();drawPuzzle();runIdle()
}
function paperAction(act){
 if(act==='pfAgain'&&q.phase==='answer'){
  q.phase='fold';save();drawPuzzle();runIdle();return true
 }
 if(!act.startsWith('paper-'))return false;
 choosePaper(+act.slice(6));return true
}

// ornament の cut は任意の多角形。紙と各穴を実際に開いた位置・向きで縮小する。
function paperPart(t){
 const colors=[5],cut=[square.map(([x,y])=>[x*.72,y*.72])];
 for(const h of t.opened){
  const star=h.form==='star',moon=h.form==='moon';
  const n=star?10:moon?9:12;
  const turn=t.turn*pi/2,angle=turn+h.angle*pi/180;
  const x=h.x*Math.cos(turn)-h.y*Math.sin(turn),y=h.x*Math.sin(turn)+h.y*Math.cos(turn);
  cut.push(seq(n,i=>{
   const a=moon?(i/8-.5)*pi:i*2*pi/n;
   const r=h.r*(star&&i%2?.56:1);
   const shift=moon?.35*r:0;
   return [Math.round(.72*(x+r*Math.sin(a+angle)-shift*Math.sin(angle))),
    Math.round(.72*(y-r*Math.cos(a+angle)+shift*Math.cos(angle)))]
  }));
  colors.push(star?4:moon?3:2)
 }
 return {part:'shape',kind:'paperfold',number:t.opened.length,cut,colors,color:(t.turn+t.opened.length)%6,
  turn:t.turn,mode:t.mode,seam:t.seam,position:t.options[0].answer}
}

function paperBridge(t){
 if(!Array.isArray(t?.opened)||!t.opened.length||!outlines[t.plan]||!Number.isInteger(t.turn))return '';
 // opened は途中まで開いて答える問題でも、折り目の重複を除いた全展開図。
 const gap=Math.min(160,780/Math.max(1,t.opened.length-1));
 const holes=t.opened.map((h,i)=>group('bridgePop',cutout(h),`style="--delay:${Math.round(i*gap)}ms"`)).join('');
 const paper=centerPaper('',t.turn,sheet('',[],creases(t.plan,0)+holes));
 const defs=paperBackground().match(/<defs>[\s\S]*?<\/defs>/)[0];
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+defs+
  group('beat',paper,'style="animation-delay:.86s"'))
}

registerType('paperfold',{
 title:'かみをおってあなあけ',name:'紙を折って穴あけ',preview:paperPreview,
 spec:paperSpec,generate:makePaper,draw:paperArt,bridge:paperBridge,answer:choosePaper,action:paperAction,
 field:'#ffd7e6',bar:'#ac457a',background:paperBackground,
 idle:paperIdle,hint:hintStage,points:[[399,259],[781,343]],describe:paperPart
});
