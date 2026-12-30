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

// かたちのふくしゃ（p10）。見本・回答とも [始点の行, 列, 終点の行, 列] で保存。
{
const rand=n=>Math.floor(Math.random()*n);
// ひと筆で写せる原型。連続する頂点の間に別の格子点はない。
const paths=[
  [[0,0],[1,0],[2,0],[2,1],[2,2]],                 // L
  [[0,1],[1,2],[2,1],[1,0],[0,1]],                 // ひし形
  [[0,1],[1,2],[2,2],[2,1],[2,0],[1,0],[0,1]],     // 家
  [[0,0],[1,0],[2,0],[2,1],[2,2],[1,2],[0,2]],     // コ
  [[0,0],[1,0],[1,1],[2,1],[2,2],[3,2]],           // 階段
  [[2,0],[1,1],[0,2],[1,2],[2,2],[2,1],[2,0]],     // 三角形
  [[0,0],[0,1],[0,2],[1,2],[1,1],[1,0],[0,0]],     // 長方形
  [[0,0],[1,0],[2,1],[1,2],[0,2]],                 // V
  [[0,0],[0,1],[0,2],[1,1],[2,0],[2,1],[2,2]]      // Z
];
const row=i=>Math.floor(i/4), col=i=>i%4;
const id=(r,c)=>4*r+c;
const key=(a,b)=>Math.min(a,b)+'-'+Math.max(a,b);
const coords=([a,b])=>[row(a),col(a),row(b),col(b)];
const px=i=>(col(i)-1.5)*120, py=i=>(row(i)-1.5)*120;
const ink='#23385f', blue='#2456a5', gold='#ffcf23';
function makePath(source) {
  const turns=rand(4), flip=rand(2);
  const points=source.map(([r,c])=>{
    if (flip) c=-c;
    for (let i=0;i<turns;i++) [r,c]=[c,-r];
    return [r,c];
  });
  const offsets=[0,1].map(axis=>{
    const a=points.map(p=>p[axis]);
    return rand(4-Math.max(...a)+Math.min(...a))-Math.min(...a);
  });
  const ids=points.map(([r,c])=>id(r+offsets[0],c+offsets[1]));
  if (rand(2)) ids.reverse();
  return ids.slice(1).map((v,i)=>[ids[i],v]);
}
function board() {
  return box(-244,-231,488,488,29,'#26aada')+
    box(-244,-244,488,490,29,'#b9eeff')+
    box(-235,-235,470,472,21,'#ffffff');
}
const edgeIds=([r,c,y,x])=>[id(r,c),id(y,x)];
const edgeKey=e=>key(...edgeIds(e))+(e.length>4?'-'+e[4]+'-'+e[5]:'');
const patternKey=edges=>edges.map(edgeKey).sort().join();
const spec=zukeiTable([
 ['straight',{count:[3,4,5,6,7]}],
 ['round',   {count:[3,4,5,6,7],circles:[1,1,1,2,2]}],
 ['grid',    {count:[4,5,6,7,8]}],
 ['scale',   {count:[4,5,6,7,8]}],
 ['rotate',  {count:[4,5,6,7,8]}],
 ['color',   {count:[4,5,6,7,8],inks:[2,2,3,3,4]}],
 ['pair',    {count:[6,7,8,9,10]}],
 ['mirror',  {count:[4,5,6,7,8]}],
 ['memory',  {count:[4,5,6,7,8],ms:[8500,7800,7100,6400,5700]}],
 ['compound',{count:[6,7,8,9,10],inks:[2,2,3,3,4],ms:[13000,12000,11000,10000,9000]}],
 ['turnScale',{count:[7,8,9,10,11]}],
 ['reflectColor',{count:[7,8,9,10,11],inks:[2,3,3,4,4]}],
 ['gridPair',{count:[8,9,10,11,12],inks:2}],
 ['turnMemory',{count:[7,8,9,10,11],ms:[13000,12000,11000,10000,9000]}],
 ['complete',{count:[6,8,10,12,14]}],
 ['similar',{count:[7,8,9,10,11]}],
 ['repair',{count:[8,9,10,11,12],inks:[2,3,3,4,4]}],
 ['sameImage',{count:[6,8,10,12,14]}],
 ['vertices',{count:[6,7,8,9,10]}],
 ['longest',{count:[6,7,8,9,10]}]
]);
const paints=['#2167ca','#eb3556','#0d9c61','#913ac6'];
const isPair=lv=>lv===7||lv===10||lv===13;
function levelFor(lv,src){
 if(!src)return lv;
 return nearestLevel(lv,l=>isPair(l)===!!src.pair&&
  (![15,18].includes(l)||src.number%2===0)&&
  (l!==1||[0,3,4,6].includes(src.template))&&spec(l,1).count<=src.number&&spec(l,5).count>=src.number)
}
// 組み合わせは上下で頂点を共有しない2つの閉路。各形の辺数を増やす。
function twoPaths(n){
 const loops={3:[0,1,4],4:[0,1,5,4],5:[0,1,6,5,4],6:[0,1,2,6,5,4]};
 const rotate=rand(4),flip=rand(2);
 const pieces=[Math.floor(n/2),Math.ceil(n/2)];
 if(rand(2))pieces.reverse();
 return pieces.flatMap((size,i)=>{
  const points=loops[size].map(p=>{
   let x=col(p),y=row(p);
   if(i){x=3-x;y=3-y}
   if(flip)x=3-x;
   for(let k=0;k<rotate;k++)[x,y]=[3-y,x];
   return id(y,x)
  });
  return points.map((p,j)=>[p,points[(j+1)%size]])
 })
}
function strokesFor(template,count,axis){
 const edges=makePath(paths[template]).slice(0,count);
 // 仕様上は最大14本。伸ばせない場合は既存の再試行と固定経路へ戻す。
 for(let i=0;i<14&&edges.length<count;i++){
  const a=edges.at(-1)[1],near=shuffle(seq(16,i=>i)).filter(b=>{
   const dx=Math.abs(col(b)-col(a)),dy=Math.abs(row(b)-row(a));
   return dx+dy>0&&Math.max(dx,dy)===1&&(!axis||!dx||!dy)&&!edges.some(e=>key(...e)===key(a,b))
  });
  if(!near.length)return null;
  const fresh=near.find(b=>!edges.flat().includes(b));
  edges.push([a,fresh??near[0]])
 }
 return edges.length===count?edges:null
}
// 上半分の折れ線とその鏡像。左右反転と半回転は同じ答えになる。
function symmetricEdges(count){
 const path=pick([[4,0,1,5,6,2,3,7],[0,4,5,1,2,6,7,3],[4,1,0,5,2,3,6,7]]);
 const top=path.slice(1,1+count/2).map((p,i)=>[path[i],p]);
 return top.concat(top.map(e=>e.map(p=>id(3-row(p),col(p)))))
}
// 中間の格子点を通らない長い基準辺と、それより短い辺の列。
function referenceEdges(count){
 const path=pick([[0,14,15,11,7,3,2,1,0,4,8,12],[0,11,15,14,13,12,8,4,0,1,2,3]]);
 const flip=rand(2),turn=rand(4);
 const points=path.map(p=>{
  if(flip)p=id(row(p),3-col(p));
  for(let i=0;i<turn;i++)p=id(col(p),3-row(p));
  return p
 });
 return points.slice(1,count+1).map((p,i)=>[points[i],p])
}
function makeCopy(cfg,src){
 const {lv,mode,inks=0,circles=0,ms}=cfg,axis=lv===1,pair=isPair(lv);
 const count=src?.number??cfg.count;
 if(!Number.isInteger(count)||count<1||count>14)throw Error('ふくしゃの辺数を確認してください');
 const pool=axis?[0,3,4,6]:circles?[0,2,3,4,6,8]:seq(paths.length,i=>i);
 const unused=pool.filter(k=>!sessionParts().some(p=>p.template===k));
 const template=src?.template??pick(unused.length?unused:pool);
 const mirror=[8,10,12,18].includes(lv),rotate=[5,11,14,16,19].includes(lv);
 const change=p=>rotate?id(col(p),3-row(p)):mirror?id(row(p),3-col(p)):p;
 let edges;
 for(let i=0;i<32;i++){
  const trial=pair?twoPaths(count):[15,18].includes(lv)?symmetricEdges(count):
   [16,20].includes(lv)?referenceEdges(count):strokesFor(template,count,axis);
  if(!trial)continue;
  if(circles&&trial.filter(([a,b])=>[1,4].includes(Math.abs(a-b))).length<circles)continue;
  const order=patternKey(trial.map(coords));
  if(lv!==18&&(rotate||mirror)&&order===patternKey(trial.map(e=>coords(e.map(change)))))continue;
  edges=trial;
  if(order!==src?.order&&!sessionParts().some(p=>p.order===order))break
 }
 // 伸ばせない経路や対称な原型が続いた場合にも、指定の本数を確保する。
 if(!edges){
  const path=lv>10?[0,1,2,6,5,4,8,9,13,14,10,11,15]:[0,1,2,6,5,4,8,9,13];
  edges=path.slice(1,count+1).map((p,i)=>[path[i],p])
 }
 const rounds=shuffle(edges.filter(([a,b])=>Math.abs(a-b)===1||Math.abs(a-b)===4)).slice(0,circles);
 const palette=shuffle(seq(inks,i=>i));
 const decorate=(e,i,convert)=>[...coords(e.map(convert)),inks?palette[Math.floor(i*inks/count)]:0,+rounds.includes(e)];
 const sample=edges.map((e,i)=>decorate(e,i,p=>p)),answer=edges.map((e,i)=>decorate(e,i,change));
 const enlarge=pick([false,true]);
 const scale=lv===4||lv===11;
 const sampleScale=scale&&enlarge||lv===16||lv===20 ? .66 : 1,drawScale=scale&&!enlarge ? .74 : 1;
 const initial=[],extra={};
 if(lv===17){
  initial.push(...answer.map(e=>e.slice()));
  const bad=pick(initial);bad[4]=(bad[4]+1)%inks
 }
 if(lv===19){
  extra.vertices=shuffle([...new Set(answer.flatMap(edgeIds))]);extra.matched=0
 }
 if(lv===20)initial.push(answer[0]);
 const instruction={straight:'てんを つないで うつそう',round:'せんと まるを えらんで うつそう',
  grid:'ますめに あわせて うつそう',scale:enlarge?'おおきく うつそう':'ちいさく うつそう',
  rotate:'みぎに 90° まわして うつそう',color:'いろも おなじに しよう',
  pair:'ふたつの かたちを うつそう',mirror:'みぎと ひだりを はんたいに',
  memory:'かたちを おぼえて うつそう',compound:'いろも おぼえて さゆう はんたいに',
  turnScale:'みぎに 90° まわして '+(enlarge?'おおきく':'ちいさく')+' うつそう',
  reflectColor:'いろは そのまま　さゆう はんたいに',gridPair:'ますめに ふたつの かたちを うつそう',
  turnMemory:'おぼえて みぎに 90° まわそう',complete:'したは うえの かがみうつし　ぜんぶ かこう',
  similar:'かどと ながさの ひに ちゅうい　みぎに 90°',repair:'いろが ちがう せんを １ぽん なおそう',
  sameImage:'さゆう はんたい　180° まわしても おなじだよ',
  vertices:'みぎに 90° まわして せんを つなごう',longest:'いちばん ながい せんに あわせて うつそう'}[mode];
 return {mode,template,pair,sample,answer,grid:lv>=3,mirror,rotate,sampleScale,drawScale,ms,
  inks,pen:0,circles,round:0,instruction,lines:initial,...extra,selected:null,phase:'present'}
}
function copyTools(t){
 const button=(x,act,art,label,on)=>action(act,keyCap(x,682,96,84,art,false,on?'#fff3af':sky,on?'#ef9a20':'#1999c5'),label,
  `aria-pressed="${on}"`);
 let tools=resetIcon();
 if(t.circles)tools+=repeat(2,i=>button(581+i*121,'tool-'+i,
  i?dot(0,0,24,'none',blue,9):line('M-26 14L26-14',blue,9),i?'まる':'せん',t.round===i));
 if(t.inks)tools+=repeat(t.inks,i=>button(701-(t.inks-1-i)*116,'pen-'+i,
  dot(0,0,27,paints[i])+(t.pen===i?line('M-13 0L-3 10L14-11',sky,6):''),
  ['あお','あか','みどり','むらさき'][i],t.pen===i));
 if(t.ms)tools+=action('again',keyCap(145,682,195,76,words(0,0,'もういちど',25)),'見本をもう一度');
 return tools
}
function copyScene(t,editable,missing,extra,arrow){
 const hidden=t.ms&&editable,anchor=t.selected?id(...t.selected):null;
 const matching=t.matched<t.vertices?.length,point=matching?t.vertices[t.matched]:null;
 const source=matching?id(3-col(point),row(point)):null;
 const mark=p=>dot(px(p),py(p),32,'none','#ff8c19',9,'pointer-events="none"');
 let sample=hidden?board()+question(0,0,2.6,'#60c0de'):
  copyBoard(t.sample,false,null,t.hint,t.sample[t.answer.indexOf(missing)],null,t.grid);
 if(t.mode==='complete'&&!locked&&!t.hint)sample+=box(-228,0,456,228,20,'#caeeff')+
  line('M-222 0H222','#269aca',5,'stroke-dasharray="14 9"')+question(0,107,1.5,blue);
 if(matching)sample+=group('pulse',mark(source));
 const marked=t.vertices?.slice(0,t.matched).map(p=>dot(px(p),py(p),14,gold)).join('')||'';
 const dots=matching?group('',marked+(t.hint?mark(point):''),'pointer-events="none"'):'';
 const instruction=matching?'みぎに 90°　ひかる てんは どこ？　'+(t.matched+1)+' / '+t.vertices.length:t.instruction;
 const icon=t.mirror?flipIcon():t.rotate?icons.rotate:arrow;
 const guide=t.mirror||t.rotate?dot(0,0,46,sky)+g(0,0,icon,2):icon;
 return belowBar(words(CX,35,instruction,31,'#103f72')+
  g(292,339,sample,t.sampleScale,0,'id="example"')+g(CX,339,guide)+
  g(888,339,copyBoard(t.lines,editable,anchor,t.hint,missing,extra,t.grid)+dots,t.drawScale,0,'id="copyGrid"')+
  (editable&&!matching?copyTools(t):''))
}
function copyPoint(i,used,active,editable){
 const art=(active?dot(0,0,34,'#ffed98','#ffac1d',5):'')+dot(0,0,23,ink)+
  (active||used?dot(0,0,13,gold):'')+(editable?dot(0,0,39,'transparent'):'');
 return g(px(i),py(i),editable?action('point-'+i,art,`${row(i)+1}行${col(i)+1}列の点`,
  `class="dot" data-r="${row(i)}" data-c="${col(i)}" aria-pressed="${active}"`):art)
}
function copyBoard(edges,editable=false,anchor=null,hint=0,missing=null,extra=null,grid=false){
 const used=new Set(edges.flatMap(edgeIds));
 const segment=(e,color,width,attr='')=>{
  const [a,b]=edgeIds(e);
  if(e[5]){
   const dx=px(b)-px(a),dy=py(b)-py(a);
   return dot(px(a)+dx/2,py(a)+dy/2,Math.hypot(dx,dy)/2,'none',color,width,attr)
  }
  return line(`M${px(a)} ${py(a)}L${px(b)} ${py(b)}`,color,width,attr)
 };
 const strokes=edges.map(e=>{
  const k=edgeKey(e),mark=hint&&e===extra;
  const art=segment(e,hint&&e===missing&&e.length===4?'#ff961c':paints[e[4]]||blue,17);
  if(!editable)return art;
  return action('erase-'+k,(mark?segment(e,'#ffb833',31,'class="pulse"'):'')+art+
   segment(e,'transparent',46),'線を消す',`class="edge" data-edge="${k}"`)
 }).join('');
 const guide=editable&&hint===2&&missing?
  segment(missing,paints[missing[4]]||'#ffac26',13,'stroke-dasharray="11 18" class="pulse" pointer-events="none"'):'';
 const net=grid?repeat(4,i=>line(`M${px(i)} -204v408M-204 ${px(i)}h408`,'#b6ddec',3,'pointer-events="none"')):'';
 return (editable?action('deselect',board(),'始点を選び直す'):board())+net+strokes+guide+
  repeat(16,i=>copyPoint(i,used.has(i),i===anchor,editable))
}
function resetIcon(){
 return g(888,687,action('reset',dot(0,7,51,'#269aca')+dot(0,0,51,'white','#b9eeff',5)+
  line('M-27 6A27 27 0 1 0-20-18','#197ccb',10)+
  path('M-28-31L-28-8L-5-8Z','#197ccb','#197ccb',4),'線を全部消す','id="reset"'))
}
function copyArt(t){
 const editable=t.phase==='answer'&&!locked;
 const missing=t.answer.find(e=>!t.lines.some(v=>edgeKey(v)===edgeKey(e)));
 const extra=t.lines.find(e=>!t.answer.some(v=>edgeKey(v)===edgeKey(e)));
 const arrow=path('M-33-10H-5V-29L33 0L-5 29V10H-33Z','white','white',6);
 if(t.sample)return copyScene(t,editable,missing,extra,arrow);
 return belowBar(g(292,342,copyBoard(t.answer,false,null,t.hint,missing),1,0,'id="example"')+
  g(590,342,arrow)+g(888,342,copyBoard(t.lines,editable,t.selected?id(...t.selected):null,
   t.hint,missing,extra),1,0,'id="copyGrid"')+(editable?resetIcon():'')+spark(508,113,20))
}
function copyAction(act){
 if(act==='again'&&q.ms){showAgain();return true}
 if(act.startsWith('tool-')||act.startsWith('pen-')){
  if(act.startsWith('tool-'))q.round=Number(act.slice(5));
  else q.pen=Number(act.slice(4));
  touchSave();return true
 }
 const point=act.startsWith('point-'),erase=act.startsWith('erase-');
 if(!point&&!erase&&act!=='reset'&&act!=='deselect')return false;
 if(q.phase!=='answer')return true;
 if(q.matched<q.vertices?.length){
  if(point){
   const p=Number(act.slice(6));
   if(p!==q.vertices[q.matched])wrong(p);
   else{q.matched++;q.hint=null;nextMove()}
  }
  return true
 }
 const target=new Set(q.answer.map(edgeKey));
 const before=q.lines.length;
 let bad=null;
 if(point){
  const next=Number(act.slice(6)),anchor=q.selected?id(...q.selected):null;
  if(next===anchor){if(q.sample){q.selected=null;save();drawPuzzle()}return true}
  if(anchor!==null){
   // 途中の点を通過したらそこで区切る。逆向きにたどった線も重複させない。
   const dr=row(next)-row(anchor),dc=col(next)-col(anchor);
   const n=!q.round&&(!dr||!dc||Math.abs(dr)===Math.abs(dc))?Math.max(Math.abs(dr),Math.abs(dc)):1;
   const step=(next-anchor)/n;
   for(let j=0;j<n;j++){
    const a=anchor+j*step,b=a+step,edge=coords([a,b]);
    if(q.sample)edge.push(q.pen,q.round);
    const k=edgeKey(edge);
    if(q.lines.some(e=>edgeKey(e)===k))continue;
    if(q.sample)q.lines=q.lines.filter(e=>key(...edgeIds(e))!==key(a,b));
    q.lines.push(edge);
    if(!target.has(k))bad=k
   }
  }
  q.selected=[row(next),col(next)]
 }else{
  if(erase)q.lines=q.lines.filter(e=>edgeKey(e)!==act.slice(6));
  if(act==='reset')q.lines=q.mode==='longest'?[q.answer[0]]:[];
  q.selected=null
 }
 state.session.touched=true;
 if(bad){
  wrong(bad);
  scene.querySelector(`[data-edge="${bad}"]`).classList.add('zuRetry');
  return true
 }
 if(q.lines.length!==before||act==='reset')q.hint=null;
 if(q.lines.every(e=>target.has(edgeKey(e)))){
  const remaining=target.size-q.lines.length;
  if(!remaining){q.selected=null;win();return true}
  if(q.lines.length!==before)guideLast(remaining)
 }
 if(point)tone(q.lines.length>before?659:523,0,.15,.05);
 save();drawPuzzle();return true
}
function copyBridge(t){
 if(!Array.isArray(t?.lines)||!t.lines.length||!t.lines.every(e=>Array.isArray(e)&&e.length>=4))return '';
 const vertices=[...new Set(t.lines.flatMap(edgeIds))];
 const gap=690/Math.max(1,t.lines.length-1);
 let index=0;
 // copyBoard の線と円だけに共通の長さを設定し、実際に描いた順にたどる。
 let art=copyBoard(t.lines,false,null,0,null,null,t.grid).replace(/stroke-width="17"/g,attr=>
  `${attr} pathLength="1" class="bridgeStroke" style="--delay:${Math.round(index++*gap)}ms"`);
 vertices.forEach((p,i)=>{
  const point=copyPoint(p,true,false,false),delay=Math.round(800*i/Math.max(1,vertices.length-1));
  art=art.replace(point,group('bridgePop',point,`style="--delay:${delay}ms"`))
 });
 const light=group('bridgeFlash',spark(-208,-205,32,gold)+spark(207,208,25,gold));
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+
  belowBar(g(888,t.sample?339:342,group('bridgeCopy',art)+light,t.drawScale??1)))
}
function copyPreview(){
 const edges=paths[2].slice(1).map(([r,c],i)=>[...paths[2][i],r,c]);
 return g(0,212,copyBoard(edges),.71)
}
registerType('copy',{
 title:'かたちのふくしゃ',name:'形の複写',preview:copyPreview,
 field:'#6bd6f8',bar:'#188ab7',spec,generate:makeCopy,levelFor,
 draw:copyArt,bridge:copyBridge,action:copyAction,hint:hintStage,idle:()=>showChoices(q.ms||760),points:[[888,HEADER+342]],
 describe(t){
  const colors=t.answer.map(e=>{const [a,b]=edgeIds(e);return t.inks?[3,2,0,4][e[4]]:(2*a+b)%6});
  return {part:'shape',kind:'crown',number:t.answer.length,colors,color:colors[0],
   template:t.template,pair:t.pair,order:patternKey(t.answer)}
 }
});
}
