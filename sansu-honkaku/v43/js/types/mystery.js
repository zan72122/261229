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

const modes=['plusOne','plusTwo','minusOne','color','shape','large','double','colorCount',
 'reverse','series','seriesColor','close','switch','twiceThen','twoKinds','order','undoTwo',
 'cases','pairs','complement'];

function boxSpec(lv,st){
 const mode=modes[lv-1];
 return {lv,st,mode,max:[3,5,5,8,10][st-1],
  examples:lv===12?1:lv===18?2:[3,3,2,2,1][st-1],
  size:lv===12?4:[2,3,3,4,4][st-1],predictions:st===5?3:1}
}

const copies=(kind,n)=>Array(n).fill(kind);
const recolor={blue:'pink',pink:'blue',blueCube:'pinkCube',pinkCube:'blueCube'};
const reshape={star:'yellow',yellow:'star',redStar:'redBall',redBall:'redStar'};
const twins=items=>items.flatMap(x=>[x,x]);

// 各箱の直後の並びも保持し、例と答え合わせで同じ中間結果を使う。
function through(rule,input){
 let now=input;
 const stages=[now];
 for(const op of rule.ops){
  if(typeof op==='number')now=copies(now[0],now.length+op);
  if(op==='double')now=twins(now);
  if(op==='color')now=now.map(x=>recolor[x]);
  if(op==='shape')now=now.map(x=>reshape[x]);
  if(op==='twoKinds')now=now.flatMap(x=>x==='apple'?[x,x]:[recolor[x]]);
  if(op==='pairs')now=now.map(x=>rule.map[x]);
  if(op==='complement')now=copies(rule.kind,rule.max-now.length);
  stages.push(now)
 }
 return stages
}

function boxRule({mode,max},round){
 const [a,b]=shuffle(['blue','pink']);
 // 数と色を交互に出す組では、3問目・5問目とも最初の数の規則を使う。
 const delta=(mode==='switch'&&round>0&&round%2===0&&sessionParts()[0]?.delta)||pick([-1,1]);
 const ops={
  plusOne:[1],plusTwo:[2],minusOne:[-1],color:['color'],shape:['shape'],
  large:[round%2?-2:3],double:['double'],colorCount:[delta,'color'],
  reverse:[pick([-1,1,2])],series:[1,'double'],seriesColor:[2,'color'],close:[pick([1,2,3])],
  switch:round%2?['color']:[delta],twiceThen:['double',delta],twoKinds:['twoKinds'],
  order:['double'],undoTwo:['double',delta],cases:[pick([2,'double'])],pairs:['pairs'],complement:['complement']
 }[mode];
 const kinds=ops.includes('color')?[a,a+'Cube']:ops.includes('shape')?pick([['star','redStar'],['yellow','redBall']]):
  shuffle(['apple','star','blue','pink']);
 return {ops,kinds,kind:kinds[0],map:{apple:a,star:b},max,
  reverse:mode==='reverse'||mode==='undoTwo',serial:['series','seriesColor','twiceThen','undoTwo'].includes(mode)}
}

function inputs(cfg,r){
 const {mode,max,examples,predictions}=cfg;
 const count=examples+predictions;
 if(mode==='cases'){
  // 2→4 は +2 と ×2 の両方に合う。2組目で区別する。
  return [2,...shuffle(range(1,max).filter(n=>n!==2)).slice(0,count-1)].map(n=>copies(r.kind,n))
 }
 if(mode==='complement'){
  const ends=shuffle([0,max]),middle=shuffle(range(1,max-1));
  return [...ends.slice(0,examples),...middle.slice(0,count-Math.min(2,examples))].map(n=>copies(r.kind,n))
 }
 if(['twoKinds','order','pairs'].includes(mode)){
  const other=mode==='twoKinds'?'blue':'star';
  const groups=shuffle(range(2,max).flatMap(n=>range(1,n-1).map(k=>[...copies('apple',k),...copies(other,n-k)])));
  const chosen=groups.slice(0,count).map(xs=>mode==='twoKinds'?xs:shuffle(xs));
  if(chosen.length<count)chosen.push(chosen[0].slice().reverse());
  return chosen
 }
 // 個数の幅より出題数が多い場合、同数の入力には別の絵を使う。
 const min=r.ops[0]<0?-r.ops[0]:1;
 const ns=shuffle(range(min,max));
 const kinds=r.kinds;
 const rows=seq(count,i=>copies(kinds[Math.floor(i/ns.length)%kinds.length],ns[i%ns.length]));
 return shuffle(rows)
}

function prediction(cfg,rule,input,src){
 const stages=through(rule,input),target=rule.reverse?input:stages.at(-1);
 const {mode,size}=cfg,n=target.length;
 const options=[target],kind=target[0]||input[0]||rule.kind;
 function add(xs){
  if(options.length<size&&!options.some(v=>v.join()===xs.join()))options.push(xs)
 }
 if(mode==='cases')add(copies(kind,rule.ops[0]===2?input.length*2:input.length+2));
 if(rule.ops.includes('color')||rule.ops.includes('shape'))add(copies(input[0],n));
 if(mode==='order'||mode==='pairs'){
  add(target.slice().reverse());
  add([...target.slice(1),target[0]]);
  add([...target.slice(-1),...target.slice(0,-1)]);
  const swap=target.slice(),i=swap.findIndex(x=>x!==swap[0]);
  [swap[0],swap[i]]=[swap[i],swap[0]];add(swap)
 }
 if(mode==='twoKinds'){
  add(input.map(x=>x==='apple'?x:'pink'));add(twins(input));add(target.map(x=>x==='pink'?'blue':x))
 }
 for(const d of [-1,1,-2,2,3,-3]){
  if(n+d<0||mode==='complement'&&n+d>cfg.max)continue;
  add(d<0?target.slice(0,d):target.concat(copies(kind,d)))
 }
 const choices=shuffle(options);
 if(src?.position===choices.indexOf(target))choices.push(choices.shift());
 return {stages,choices,answer:choices.indexOf(target)}
}

function makeBox(cfg,src){
 const round=sessionParts().length,rule=boxRule(cfg,round);
 const rows=inputs(cfg,rule),examples=rows.splice(0,cfg.examples).map(xs=>through(rule,xs));
 const tasks=rows.map(xs=>prediction(cfg,rule,xs,src));
 return {mode:cfg.mode,rule,examples,tasks,index:0,phase:'examples',misses:[],...tasks[0]}
}

function gradient(name, top, bottom) {
  return `<linearGradient id="mb-${name}" x2="0" y2="1">
    <stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/>
  </linearGradient>`;
}

function ball(kind, edge) {
  return `<g id="mb-${kind}">
    <circle r="28" fill="url(#mb-${kind}-paint)" stroke="${edge}" stroke-width="2.5"/>
    <path d="M-27 3 Q-7 13 16 -22 Q21 -19 24 -13 Q3 18 -23 15Z" fill="#fff" opacity=".9"/>
    <path d="M-18 -10 Q-15 -17 -7 -19" stroke="white" stroke-width="5" stroke-linecap="round" fill="none" opacity=".84"/>
    <path d="M-11 23 Q15 26 25 -5 Q26 12 11 22 Q0 27 -11 23" fill="${edge}" opacity=".45"/>
  </g>`;
}

const artwork = `
  <defs>
    ${gradient("red", "#ff6460", "#ed244b")}
    ${gradient("yellowPaint", "#ffed68", "#ffbd17")}
    ${gradient("blue-paint", "#51cfff", "#275ce8")}
    ${gradient("pink-paint", "#ff97d7", "#f32d86")}
    ${gradient("purple", "#b28aff", "#8156e6")}
    ${gradient("lid-paint", "#ccabff", "#9464ee")}
    ${gradient("gold", "#fff294", "#ffb739")}
    ${gradient("light", "#fffce5", "#ffdf56")}
    <g id="mb-apple" stroke-linejoin="round" stroke-linecap="round">
      <path d="M0 -17 C-25 -29 -34 -4 -24 16 Q-16 33 0 27 Q16 33 24 16 C34 -4 25 -29 0 -17Z"
            fill="url(#mb-red)" stroke="#c72d46" stroke-width="2.5"/>
      <path d="M-19 18 Q6 32 25 4 C22 22 13 30 0 25 Q-11 29 -19 18" fill="#ce1e41" opacity=".55"/>
      <path d="M-7 -15 Q0 -10 7 -15" fill="none" stroke="#c72d46" stroke-width="3"/>
      <path d="M0 -15 Q0 -24 -5 -29" fill="none" stroke="#85472f" stroke-width="4.5"/>
      <path d="M0 -21 Q3 -34 19 -29 Q14 -17 0 -21Z" fill="#72ce4c" stroke="#34894b" stroke-width="2"/>
      <path d="M-19 0 Q-19 -7 -13 -10" fill="none" stroke="#ffdfce" stroke-width="5"/>
    </g>
    <g id="mb-star" stroke-linejoin="round">
      <path d="M-4 -26 Q0 -33 4 -26 L11 -12 26 -10 Q34 -9 28 -2 L17 9 20 24 Q21 31 14 28 L0 21 -14 28 Q-21 31 -20 24 L-17 9 -28 -2 Q-34 -9 -26 -10 L-11 -12Z"
            fill="url(#mb-yellowPaint)" stroke="#e39118" stroke-width="2.6"/>
      <path d="M-18 6 -15 8 -17 24 0 15 17 24 15 8 28 -5 16 9 18 26 0 18 -18 26Z" fill="#ffa21e"/>
      <path d="M-17 -5 -8 -7 -2 -19" stroke="#fffbd0" stroke-width="4.5" fill="none" stroke-linecap="round"/>
    </g>
    ${ball("blue", "#2457be")}
    ${ball("pink", "#cb286d")}
    <path id="mb-spark" d="M0 -21 Q3 -3 16 0 Q3 3 0 21 Q-3 3 -16 0 Q-3 -3 0 -21Z"/>
    <path id="mb-arrow" d="M-19 0 H16 M4 -13 18 0 4 13" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    ${['blue','pink'].map(c=>`<g id="mb-${c}Cube">${box(-26,-26,52,52,10,`url(#mb-${c}-paint)`,c==='blue'?'#2457be':'#cb286d',3)+line('M-17 -10V-15H4',sky,5)}</g>`).join('')}
    <g id="mb-yellow">${dot(0,0,28,'url(#mb-yellowPaint)','#e39118',3)+dot(-10,-10,6,sky)}</g>
    <g id="mb-redStar">${path(starShape(34),'url(#mb-red)','#c72d46',3)}</g>
    <g id="mb-redBall">${dot(0,0,28,'url(#mb-red)','#c72d46',3)+dot(-10,-10,6,sky)}</g>
  </defs>
  <style>
    .mb-choice, .mb-box, .mb-lid {transform-box:fill-box;transform-origin:center}
    .mb-choice.pressed {transform:translateY(4px) scale(.96)}
  </style>`;

function boxBackground(){
 return gradient('sky','#ade6ff','#def7ff')+box(0,HEADER,1180,764,0,'url(#mb-sky)')+
  g(90,86,`
  <g fill="white" opacity=".62">
    <path d="M-300 720 V450 Q-38 356 64 448 Q125 407 187 482 Q281 454 330 542 Q462 498 540 588 Q663 490 769 521 Q827 432 907 458 Q974 366 1300 429 V720Z"/>
    <use href="#mb-spark" x="351" y="51"/><use href="#mb-spark" x="616" y="449"/>
    <circle cx="657" cy="65" r="6"/><circle cx="305" cy="290" r="5"/>
    <circle cx="693" cy="158" r="6"/><circle cx="387" cy="442" r="5"/>
  </g>
  <g fill="#ffca3e">
    <use href="#mb-spark" transform="translate(622 42) scale(.82)"/>
    <use href="#mb-spark" transform="translate(309 163) scale(.9)"/>
    <use href="#mb-spark" transform="translate(691 315) scale(.8)"/>
  </g>`,1.03)
}
function chest(i=0){
 return `
  <g transform="translate(0 -240)" stroke-linejoin="round">
    <ellipse cy="413" rx="153" ry="20" fill="#4aa5de" opacity=".23"/>
    <g class="mb-box" stroke="#54369e" stroke-width="5">
      <rect x="-147" y="110" width="294" height="145" rx="22" fill="url(#mb-light)"/>
      <rect x="-148" y="181" width="296" height="224" rx="30" fill="#6941c4"/>
      <rect x="-148" y="175" width="296" height="215" rx="28" fill="url(#mb-purple)"/>
      <rect x="-133" y="199" width="266" height="171" rx="16" fill="#7140cd" stroke="#c19cff" stroke-width="4"/>
      <rect x="-128" y="205" width="256" height="159" rx="13" fill="url(#mb-purple)" stroke="none"/>
      <g id="mb-strap${i}" stroke="#935234" stroke-width="3.5">
        <rect x="84" y="184" width="35" height="219" rx="8" fill="url(#mb-gold)"/>
        <rect x="89" y="200" width="7" height="178" rx="3" fill="#fff4aa" stroke="none"/>
        <circle cx="102" cy="229" r="6" fill="#e99825"/>
        <circle cx="102" cy="363" r="6" fill="#e99825"/>
      </g>
      <use href="#mb-strap${i}" transform="scale(-1 1)"/>
      <path fill="#5735a0" stroke="none" opacity=".4" d="M-146 188 H146 V208 H-146Z"/>
      <g stroke="none" fill="#dfc5ff">
        <use href="#mb-spark" x="-49" y="308"/>
        <use href="#mb-spark" transform="translate(54 325) scale(.72)"/>
        <circle cx="-23" cy="339" r="5"/><circle cx="65" cy="293" r="4"/>
      </g>
      <g class="mb-lid">
        <path fill="url(#mb-lid-paint)" d="M-153 173 V143 Q-153 75 -87 75 H87 Q153 75 153 143 V173Z"/>
        <path d="M-134 129 Q-126 89 -83 89 H77" fill="none" stroke="#e3ceff" stroke-width="10" stroke-linecap="round"/>
        <g id="mb-buckle${i}" stroke="#935234" stroke-width="3.5">
          <path fill="url(#mb-gold)" d="M54 75 Q85 85 85 145 V167 H120 V145 Q120 89 83 75Z"/>
          <path d="M83 88 Q101 99 102 131" fill="none" stroke="#fffbc1" stroke-width="7" stroke-linecap="round"/>
        </g>
        <use href="#mb-buckle${i}" transform="scale(-1 1)"/>
        <rect x="-160" y="149" width="320" height="46" rx="15" fill="#ec952c"/>
        <rect x="-160" y="149" width="320" height="36" rx="14" fill="url(#mb-gold)" stroke-width="4"/>
        <path d="M-143 158 H137" fill="none" stroke="#fff9b7" stroke-width="6" stroke-linecap="round"/>
        <circle cx="-102" cy="168" r="6" fill="#e99825" stroke="#935234" stroke-width="3"/>
        <circle cx="102" cy="168" r="6" fill="#e99825" stroke="#935234" stroke-width="3"/>
        <circle cy="211" r="58" fill="#5736a2" opacity=".35" stroke="none"/>
        <circle cy="203" r="57" fill="#f19e29"/>
        <circle cy="197" r="53" fill="url(#mb-gold)" stroke="#c7791b" stroke-width="3"/>
        <circle cy="197" r="44" fill="none" stroke="#fff6a6" stroke-width="5"/>
        <path d="M-8 200 A17 17 0 1 1 8 200 L14 223 H-14Z" fill="#513081" stroke="#a75a31" stroke-width="3"/>
      </g>
    </g>
  </g>`;

}

function items(xs,w,h,slots=0){
 const n=slots||xs.length;
 if(!n)return numeral(0,0,0,1.6,'#42789f');
 // 並び方を変えず、行数を調整して絵を大きくする。
 let gap=0,cols;
 for(let rows=1;rows<=4;rows++){
  const m=Math.ceil(n/rows),size=Math.min(w/m,h/rows,84);
  if(size>gap){cols=m;gap=size}
 }
 return repeat(n,i=>{
  const row=Math.floor(i/cols),width=Math.min(n-row*cols,cols);
  const icon=xs[i]?`<use href="#mb-${xs[i]}"/>`:dot(0,0,28,'#e1f1fd','#92c2db',3,'stroke-dasharray="7 7"');
  return g((i%cols-(width-1)/2)*gap,(row-(Math.ceil(n/cols)-1)/2)*gap,icon,gap/70)
 })
}

function boxLayout(t){
 const two=t.rule.serial,h=500/(t.examples.length+1);
 return {x:two?[145,590,1035]:[206,974],w:two?232:300,h:Math.min(184,h-14),
  y:i=>72+(i+.5)*h,boxes:two?[367.5,812.5]:[CX],cy:t.mode==='pairs'?227:310,k:two?.46:t.mode==='pairs'?.68:1}
}

function boxRow(t,stages,i){
 const {x,w,h,y,boxes}=boxLayout(t),test=i===t.examples.length;
 const slot=t.rule.reverse?0:x.length-1;
 const showing=t.phase==='examples',asking=t.phase==='answer',giving=t.phase==='reveal';
 const cards=x.map((cx,j)=>{
  const hidden=test&&asking&&(j===slot||j===1&&x.length===3);
  const wait=showing&&j>0||test&&giving&&(j!==0||t.rule.reverse);
  const border=hidden?'#288aca':test&&j===slot?'#20bd91':test?'#55b9ef':sky;
  const tile=box(-w/2,-h/2,w,h,24,hidden?'#ffffff70':test?sky:'#ffffffcc',border,4,hidden?'stroke-dasharray="12 9"':'');
  const content=hidden?(j===slot?question(0,0,1.1,'#248cbf'):repeat(3,k=>dot(22*(k-1),0,6,'#77bddf'))):
   items(stages[j===1&&x.length===2?stages.length-1:j],w-18,h-14,t.mode==='complement'?t.rule.max:0);
  return g(cx,0,tile+group('mb-items',content,wait?'opacity="0"':''))
 }).join('');
 const arrows=boxes.map(bx=>[-1,1].map(s=>{
  const dx=x.length===2?193:92;
  return g(bx+dx*s,0,'<use href="#mb-arrow"/>',x.length===2?.94:.61)
 }).join('')).join('');
 return g(0,y(i),cards+arrows,1,0,`class="mb-row" color="${test?'#1489c7':'#5ab0d7'}" opacity="${showing?0:1}"`)
}

function boxChoices(t){
 const n=t.choices.length,w=n===4?256:300;
 return t.choices.map((xs,i)=>{
  const miss=t.misses.includes(i),hit=i===t.answer,solved=t.phase!=='answer';
  const color=hit&&solved?'#59e4b1':'#ffda53';
  const face=pad(w,190,color,hit&&solved?'#17a985':'#e99923',32)+
   box(9-w/2,-86,w-18,172,24,'#fffef9')+items(xs,w-36,150,t.mode==='complement'?t.rule.max:0);
  const hint=hit&&t.hint===2?group('pulse',box(-w/2,-95,w,190,32,'none','#20bd91',8)):'';
  const attrs=`class="mb-choice${hit&&solved?' beat':''}" data-index="${i}" opacity="${miss||solved&&!hit?.36:1}"`;
  return g(CX+(i-(n-1)/2)*(w+26),TY,
   miss||solved?`<g ${attrs}>${face}</g>`:action('mb-'+i,face+hint,`${i+1}ばん`,attrs))
 }).join('')
}

// 見本にある二種類の対応を、自分で線にしてから本問へ進む。
function linkPanel(t){
 const linking=t.phase==='link',left=['apple','star'],right=['blue','pink'];
 let art=pad(284,164,sky,'#8ac4ec');
 const py=i=>i?40:-40;
 left.forEach((a,i)=>{
  if(linking&&i>=t.links)return;
  const k=right.indexOf(t.rule.map[a]);
  art+=line(`M-58 ${py(i)}L58 ${py(k)}`,i?'#e5a224':'#e86179',6)
 });
 for(let i=0;i<2;i++){
  const active=linking&&i===t.links,connected=!linking||left.findIndex(a=>t.rule.map[a]===right[i])<t.links;
  const frame=dot(0,0,35,'#e5f5ff','#8ac4ec',3);
  art+=g(-95,py(i),(active?group('pulse',dot(0,0,36,'#fffbd2','#ffb727',6)):frame)+items([left[i]],58,58));
  const token=frame+items([right[i]],60,60);
  art+=g(95,py(i),connected?token:action('mbLink'+i,token,`${i+1}ばん`))
 }
 return g(CX,478,art)
}

function boxArt(t){
 const {boxes,cy,k}=boxLayout(t);
 let art=artwork+boxes.map((bx,j)=>g(bx,cy,chest(j),k)).join('');
 art+=t.examples.map((stages,i)=>boxRow(t,stages,i)).join('');
 if(t.phase==='examples')return art;
 if(t.mode==='pairs')art+=linkPanel(t);
 if(t.phase==='link')return art;
 art+=boxRow(t,t.stages,t.examples.length)+boxChoices(t);
 if(t.tasks.length>1)art+=repeat(t.tasks.length,i=>dot(CX+35*(i-1),t.mode==='pairs'?368:544,11,
   i<t.index||i===t.index&&t.phase!=='answer'?'#1bbe88':i===t.index?'#ffbd24':'#9bd7ed',sky,4));
 return art
}

// 箱に吸い込まれてからふたが動き、隣の皿へ飛び出す。絵の原本は皿に残す。
function boxIdle(){
 const t=q,showing=t.phase==='examples';
 if(!showing&&t.phase!=='reveal')return;
 const {x,boxes,cy,y,k}=boxLayout(t),rows=scene.querySelectorAll('.mb-row');
 const chests=scene.querySelectorAll('.mb-box'),lids=scene.querySelectorAll('.mb-lid');
 function ready(){t.phase='answer';save();drawPuzzle()}
 function play(i,j){
  const row=rows[i],nodes=row.querySelectorAll('.mb-items'),from=nodes[j],to=nodes[j+1];
  row.setAttribute('opacity',1);
  from.setAttribute('opacity',1);
  const incoming=from.cloneNode(true);
  from.parentNode.appendChild(incoming);
  const dy=cy-y(i),dx=boxes[j]-x[j];
  const clamp=v=>Math.max(0,Math.min(1,v));
  tween(showing?1280:1470,u=>{
   const a=clamp((u-.11)/.31)**2,b=1-(1-clamp((u-.59)/.35))**2;
   const bump=clamp((u-.41)/.29);
   incoming.setAttribute('transform',`translate(${a*dx} ${a*dy}) scale(${1-.74*a})`);
   incoming.setAttribute('opacity',clamp((1-a)*4));
   from.setAttribute('opacity',1-.72*Math.sin(a*pi));
   chests[j].style.transform=`rotate(${5*Math.sin(bump*4*pi)}deg)`;
   const lift=Math.sin(pi*clamp((u-.45)/.53));
   lids[j].style.transform=`translateY(${-64*lift}px) rotate(${-5*lift}deg)`;
   to.setAttribute('opacity',clamp(b*5));
   to.setAttribute('transform',`translate(${-dx*(1-b)} ${(dy-58*k)*(1-b)-26*Math.sin(pi*b)}) scale(${.18+.82*b})`)
  },()=>{
   incoming.remove();
   if(j+1<boxes.length)return play(i,j+1);
   if(showing){
    if(i+1<rows.length)return play(i+1,0);
    if(t.mode==='pairs'){t.phase='link';t.links=0;save();drawPuzzle();return}
    return ready()
   }
   if(t.index+1===t.tasks.length){t.phase='done';win();return}
   Object.assign(t,t.tasks[++t.index]);t.hint=null;t.misses=[];ready()
  })
 }
 play(showing?0:rows.length-1,0);
 return stopMotion
}

function chooseBox(i){
 if(locked||q.phase!=='answer'||!q.choices[i]||q.misses.includes(i))return;
 state.session.touched=true;
 if(i!==q.answer){
  q.misses.push(i);wrong(i);
  scene.querySelector(`.mb-choice[data-index="${i}"]`).classList.add('zuRetry');return
 }
 q.phase='reveal';tone(660,0,.12,.045);save();drawPuzzle();runIdle()
}

function boxPreview(){
 return artwork+g(0,190,chest(),.63)+g(0,361,pad(310,94)+items(copies('apple',3),260,78))+
  g(0,44,items(copies('apple',2),190,70))+spark(-130,122,19,sun)+spark(128,228,24)
}

function boxBridge(t){
 if(!t)return '';
 const stages=t.tasks?.at(-1)?.stages??t.stages,backdrop=box(0,0,1180,820,0,'#ffefacc4');
 const shaking=i=>group('sway',chest(i),'style="animation-duration:.7s;animation-iteration-count:2"');
 if(!t.rule||!Array.isArray(stages)||stages.length<(t.rule.serial?3:2)||!stages.every(Array.isArray)){
  return group('bridgeTrack',backdrop+artwork+g(CX,CY,shaking(0))+
   g(869,CY,group('bridgePop',items([t.rule?.kind||'apple'],100,100),'style="--delay:.38s"')))
 }
 // 最後の一行を残す。逆算でも左から右へ、直列の箱は中間結果から順に見せる。
 const row={...t,phase:'done',examples:[]},{boxes,x,y,k,w,h}=boxLayout(row);
 const chests=boxes.map((x,i)=>g(x,y(0),shaking(i),k)).join('');
 const output=t.rule.serial?stages[1].length+stages[2].length:stages.at(-1).length;
 const gap=Math.min(155,700/Math.max(1,output-1));
 let index=-stages[0].length;
 const cards=boxRow(row,stages,0).replaceAll(numeral(0,0,0,1.6,'#42789f'),'')
  .replace(/<use href="#mb-(?!arrow")[^"]+"\/>/g,icon=>{
   const i=index++;
   return i<0?icon:group('bridgePop',icon,`style="--delay:${180+Math.round(i*gap)}ms"`)
  });
 const empty=stages.at(-1).length?'':g(x.at(-1),y(0),group('bridgeGlow',box(-w/2,-h/2,w,h,24,'none',sun,8)));
 return group('bridgeTrack',backdrop+artwork+chests+cards+empty)
}

registerType('mystery',{
 title:'ふしぎなはこ',name:'ふしぎな箱',preview:boxPreview,
 spec:boxSpec,generate:makeBox,draw:boxArt,bridge:boxBridge,answer:chooseBox,
 action(act){
  if(act.startsWith('mbLink')&&q.phase==='link'){
   const i=+act.slice(-1);
   state.session.touched=true;
   if(q.rule.map[['apple','star'][q.links]]!==['blue','pink'][i]){
    wrong(i);scene.querySelector(`[data-act="${act}"]`).classList.add('zuRetry')
   }else{
    tone(660,0,.12,.045);
    if(++q.links===2){q.phase='answer';q.hint=null}
    save();drawPuzzle()
   }
   return true
  }
  if(!act.startsWith('mb-'))return false;
  chooseBox(+act.slice(3));return true
 },
 field:'#b4eaff',background:boxBackground,idle:boxIdle,hint:hintStage,
 points:t=>{const {x,y}=boxLayout(t);return [[t.rule.reverse?x[0]:x.at(-1),y(t.examples.length)]]},
 describe(t){
  const last=t.tasks.at(-1),n=last.stages.at(-1).length;
  return {...gemPart(Math.max(1,n),modes.indexOf(t.mode)),mode:t.mode,position:t.tasks[0].answer,
   delta:t.mode==='switch'&&typeof t.rule.ops[0]==='number'?t.rule.ops[0]:undefined}
 }
});
