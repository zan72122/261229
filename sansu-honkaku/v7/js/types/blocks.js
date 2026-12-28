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

const houseStages=[
 ['rowColors',{}],['symmetry',{}],['turnRecall',{ms:[9500,8500,7500,6500,5500]}],
 ['outline',{}],['twoPlans',{}],['turnPlan',{}],['source',{}],['either',{}],['above',{}],['minimum',{}]
].map(([mode,params])=>[mode,{side:5,count:[14,15,16,17,18],turns:[4,5,6,7,8],...params}]);
const blockStages=zukeiTable([
 ['model', {count:[2,2,3,3,3],side:3,turns:[0,1,1,2,3]}],
 ['shadow',{count:[4,4,4,5,5],side:4,turns:[0,1,2,2,3]}],
 ['paint', {count:[6,6,7,7,8],side:4,turns:[1,2,2,3,4]}],
 ['rule',  {count:[9,10,11,12,13],side:5,turns:[1,2,3,4,6]}],
 ['recall',{count:[9,10,11,12,13],side:5,turns:[1,2,2,3,4],ms:[10000,9000,8000,7000,6000]}],
 ['paintrule',{count:[10,11,12,13,14],side:5,turns:[2,3,3,4,5]}],
 ['shadow',{count:[10,11,12,13,14],side:5,turns:[3,3,4,5,6]}],
 ['recall',{count:[11,12,13,14,15],side:5,turns:[2,3,3,4,5],ms:[8000,7000,6000,5000,4500]}],
 ['rule',  {count:[12,13,14,15,16],side:5,turns:[3,4,4,5,6]}],
 ['compound',{count:[13,14,15,16,17],side:5,turns:[4,4,5,6,7],ms:[9000,8000,7000,6000,5000]}],
 ...houseStages
]);

function blockSpec(lv,st){
 return {...blockStages(lv,st),format:'blocks'}
}
function blockLevel(lv,src){
 if(src?.kind!=='house')return lv;
 const n=src.pieces??src.number;
 return nearestLevel(lv,l=>{
  const a=blockSpec(l,1),b=blockSpec(l,5);
  return a.side===src.number&&a.count<=n&&n<=b.count
 })
}

// おうちブロック (p04)。文字ごとに辺でつながる領域を1つ切り出す。
const blockLayouts={
 3:[
  ['AAB','ACB','CCB'],['AAB','AAB','CCC'],['AAA','BAC','BBC'],
  ['AAB','ACB','ACB'],['AAB','ABB','CCC'],['AAB','ABB','CCB']
 ],
 4:[
  ['AABB','AABB','ACDD','CCDD'],['ABBB','AAAB','CCDD','CCDD'],
  ['AABB','AAAB','CCDB','CCDD'],['ABBB','AAAC','DDCC','DDCC'],
  ['ABBB','ABBC','ADCC','DDCC'],['AABB','CABD','CCDD','CCDD'],
  ['AAAB','CABB','CDBB','CDDD'],['ABBB','AABC','ADDC','DDCC']
 ]
};

const blockHeight=cells=>1+Math.max(...cells.map(([,y])=>y));
function turnCells(cells,turns=1){
 for(let i=0;i<turns;i++){
  const last=blockHeight(cells)-1;
  cells=cells.map(([x,y])=>[last-y,x])
 }
 return cells
}
// 大きい領域から順に、両側が辺でつながる位置を選んで分割する。
function splitRooms(regions,count){
 function connected(cells){
  const seen=new Set([cells[0]]);
  for(const [x,y] of seen)for(const p of cells)if(Math.abs(x-p[0])+Math.abs(y-p[1])===1)seen.add(p);
  return seen.size===cells.length
 }
 while(regions.length<count){
  regions.sort((a,b)=>b.length-a.length);
  let split=false;
  for(const [i,a] of regions.entries()){
   if(a.length<2)break;
   const pairs=[];
   for(const side of [0,1])for(let j=1;j<5;j++){
    const lo=a.filter(p=>p[side]<j),hi=a.filter(p=>p[side]>=j);
    if(lo.length&&hi.length&&connected(lo)&&connected(hi))pairs.push([lo,hi])
   }
   if(!pairs.length)continue;
   const pair=shuffle(pairs).sort(([b],[c])=>Math.abs(a.length-2*b.length)-Math.abs(a.length-2*c.length))[0];
   regions.splice(i,1);regions.push(...pair);
   split=true;break
  }
  if(!split)break
 }
 return regions
}
// 各段を中央にそろえ、上級の個数でも必ず分割できる19～23マスを使う。
const houses=[
 ['..A..','.BBB.','CCCDD','EEFFF','GGHHH'],
 ['.AAA.','.BBB.','CCCDD','EEFFF','GGHHH'],
 ['..A..','BBBCC','DDDEE','FFGGG','HHIII'],
 ['.AAA.','BBBCC','DDDEE','FFGGG','HHIII']
];
function houseChallenge(mode,pattern,answer,count){
 if(!['source','above','minimum'].includes(mode))return {};
 const plan=pattern.slice();
 const options=[plan];
 if(mode==='minimum'){
  // ピース境界を表示するため、同色でも別のピースは別の番号にする。
  for(const a of answer)for(const [x,y] of a.cells)plan[y*5+x]=a.id;
  for(const more of [1,2]){
   const regions=splitRooms(answer.map(a=>a.cells),count+more);
   const alt=plan.slice();
   regions.forEach((cells,i)=>cells.forEach(([x,y])=>alt[y*5+x]=i));
   options.push(alt)
  }
 }else{
  // 色を2か所入れ替える。ブロック数と色ごとの総数は変えない。
  const [a,b,c]=shuffle([...new Set(plan.filter(v=>v>=0))]).map(v=>plan.indexOf(v));
  for(const j of [b,c]){
   const alt=plan.slice();[alt[a],alt[j]]=[alt[j],alt[a]];options.push(alt)
  }
 }
 const choices=shuffle(options);
 return {challenge:{choices,correct:choices.indexOf(plan)}}
}
function makeBlocks(cfg,src){
 const {mode,side:n,ms,st}=cfg,count=src?.kind==='house'?src.pieces??src.number:cfg.count;
 const advanced=cfg.lv>10;
 const rule=['rule','paintrule','compound'].includes(mode)||advanced&&mode!=='outline',memory=mode==='recall'||mode==='compound'||mode==='turnRecall';
 const colored=mode==='paint'||mode==='paintrule'||memory||advanced&&!['symmetry','outline','minimum'].includes(mode);
 const cellSize=[0,0,0,108,94,77][n],half=n*cellSize/2;
 const grid={x:CX-half,y:448-half,cellSize,cols:n,rows:n};
 const templates=advanced?houses:rule?[
  ['..A..','.AAA.','BBCCC','BBDDE','FFEEE'],
  ['..A..','.AAB.','.CCB.','DDDBE','FFEEE'],
  ['..A..','.AAA.','BBCCC','.DDD.','EEFFF'],
  ['.AAA.','.BAC.','BBACC','DDEEF','DGGFF'],
  ['.ABC.','AABCC','DDBEE','.DBE.','FFGGG']
 ]:n===5?[
  ['AABBC','AABBC','DDEEC','DDEFF','GGGFF'],
  ['AABBB','AACCD','EECCD','EFFDD','GGFHH'],
  ['AAABB','ACCBB','DDEEE','DFFEG','HHFGG']
 ]:n===4&&mode==='shadow'?[
  ['.AA.','BACC','BBDC','DDDD'],['.AB.','AABB','CCDD','CCDD'],['.AA.','BBAC','DBCC','DDD.']
 ]:count===2?[['AAA','ABB','BBB'],['AAB','AAB','ABB'],['AAA','BBB','BBB']]:blockLayouts[n];
 const ids=seq(templates.length,i=>i).filter(i=>mode!=='minimum'||i!==0||count<18),fresh=ids.filter(i=>i!==src?.layout&&
  !sessionParts().some(p=>p.kind==='house'&&p.layout===i&&p.number===n));
 const layout=pick(fresh.length?fresh:ids.filter(i=>i!==src?.layout));
 const mirror=pick([true,false]),regions={};
 templates[layout].forEach((row,y)=>[...row].forEach((id,x)=>{
  if(id!=='.')(regions[id]??=[]).push([mirror?n-1-x:x,y])
 }));
 if(mode==='either'){
  // 片方だけに1マスを足す。左右のどちらに置いても残りの形は同じ。
  if(layout===0||layout===2)regions.tip=[[1,0]];
  else regions.tip=[[0,0]]
 }
 const groups=splitRooms(Object.values(regions),count);
 const order=shuffle(seq(groups.length,i=>i)),cs=shuffle(seq(blockColors.length,i=>i));
 if(order.join()===src?.order)order.push(order.shift());
 if(cs[0]===src?.colors?.[0])cs.push(cs.shift());
 const answer=[],pattern=Array(n*n).fill(-1);
 let turns=cfg.turns;
 const parts=order.map((id,index)=>{
  const cells=groups[id],c=cs[mode==='rowColors'?cells[0][1]:id%cs.length],pieceId=blockColors[c][0]+'-'+id;
  for(const [x,y] of cells)pattern[y*n+x]=c;
  const anchorCol=Math.min(...cells.map(p=>p[0])),anchorRow=Math.min(...cells.map(p=>p[1]));
  const local=cells.map(([x,y])=>[x-anchorCol,y-anchorRow]);
  const rotate=turns>0&&blockMask(n,local,0,0)!==blockMask(n,turnCells(local),0,0);
  const rotation=rotate?1:0;
  if(rotate)turns--;
  answer.push({index,id,pieceId,anchorCol,anchorRow,rotation,cells});
  return {id,pieceId,c,cells:turnCells(local,4-rotation),rotation:0,placed:null}
 });
 const rows=templates[layout].map(row=>row.replaceAll('.','').length);
 const extra={};
 if(mode==='either'){
  const a=rows[0]===1?1:0;
  extra.either=[a,4-a];pattern[4-a]=pattern[a]
 }
 const instruction=advanced?{
  rowColors:'まんなかに　いろと かずを あわせよう',
  symmetry:'さゆう おなじに　うえから '+rows.join('・')+' こ',
  turnRecall:'いろを おぼえて みぎに 90° まわそう',outline:'かげの かたちに ぴったり はめよう',
  twoPlans:'ふたつの みほんを あわせよう',turnPlan:'みほんを みぎに 90° まわそう',
  source:'えらんだ みほんと おなじ いろに',either:'ふたつの ★ は どちらか ひとつ',
  above:'うえから みた いろに あわせよう',minimum:'すくない ピースで かげを うめよう'
 }[mode]:rule?'まんなかに うえから '+rows.join('・')+' こ':{
  model:'みほんの かたちに しよう',shadow:'くろい かげを うめよう',paint:'いろも あわせよう',
  recall:'いろと ばしょを おぼえよう'}[mode];
 return {format:'blocks',kind:'house',mode,n,grid,layout,parts,answer,pattern,selected:null,
  colored,rule,memory,ms,instruction,...extra,...houseChallenge(mode,pattern,answer,count),phase:memory?'present':'answer',contrast:1-st*.06}
}
function houseIdle(){
 if(q.memory&&q.phase==='present'){
  timers.idle=setTimeout(()=>{q.phase='answer';save();drawPuzzle();shapeIdle()},q.ms)
 }else shapeIdle()
}

function blockAllowed(t,i,mask){
 if(!t.pattern)return true;
 if(t.either){
  const used=t.parts.reduce((bits,p,j)=>i===j?bits:bits|placedMask(t,p),mask);
  if(t.either.every(j=>used&(1<<j)))return false
 }
 return t.pattern.every((color,j)=>!(mask&(1<<j))||color>=0&&(!t.colored||color===t.parts[i].c))
}
function blockRack(i){
 const s=q.grid.cellSize,side=i%2,index=Math.floor(i/2);
 const count=Math.floor((q.parts.length+1-side)/2),cols=count>3?2:1,rows=Math.ceil(count/cols);
 const [x,y]=gridPoint(index,count,cols,side?1000:180,431,166,Math.min(316,710/rows));
 const cells=q.parts[i].cells,w=blockWidth(cells),h=blockHeight(cells);
 const k=Math.min(1,(cols===1?278:139)/(w*s),Math.min(274,710/rows-30)/(h*s));
 return {x:x-w*s*k/2,y:y-h*s*k/2,k}
}
function housePrompt(t){
 const recalling=t.memory&&t.phase==='answer';
 return g(CX,92,box(-260,-29,520,58,29,'#fffdf2','#ffcc44',5)+
  words(0,0,recalling?(t.mode==='turnRecall'?'みぎに 90° まわした いろに':'おぼえた いろに もどそう'):t.instruction,t.rule?24:28))+
  (recalling&&!locked?action('again',keyCap(407,748,180,66,words(0,0,'もういちど',25)),'見本をもう一度'):'')
}
// shadow の塗りはひと続きにして、入力用の透明なマスだけを重ねる。
function blockShadow(cells,s,color){
 const outline=silhouetteOutline(cells.map(([x,y])=>[[x,y],[x+1,y],[x+1,y+1],[x,y+1]]));
 return path('M'+outline.map(([x,y])=>[x*s,y*s]).join('L')+'Z',color)
}
function houseGrid(t,guide){
 const {x,y,cellSize:s}=t.grid,n=t.n;
 const model=t.mode==='model',shown=model||t.mode==='paint'||t.mode==='paintrule'||t.phase==='present';
 const shadow=['shadow','outline','minimum'].includes(t.mode);
 const visible=['either','above','source'].includes(t.mode);
 const rotated=t.mode==='turnRecall'&&t.phase==='present';
 let art=shadow?box(0,0,n*s,n*s,0,'#ffd648')+
  blockShadow(t.pattern.flatMap((v,i)=>v<0?[]:[[i%n,Math.floor(i/n)]]),s,'#211e30'):'';
 art+=t.pattern.map((color,i)=>{
  const c=i%n,r=Math.floor(i/n);
  if(rotated)color=t.pattern[c*n+n-1-r];
  const on=color>=0;
  const surface=t.rule&&!shown&&!visible?'#65422e':!on?'#ffd648':shown||visible?blockColors[color][2]:'#211e30';
  return g(c*s,r*s,box(0,0,s,s,0,'transparent')+
   (shadow?'':box(2,2,s-4,s-4,6,surface,'#473347',2,shown?`fill-opacity="${t.contrast}"`:''))+
   (t.either?.includes(i)?g(s/2,s/2,path(starShape(23),sun,'#925313',3)):'')+
   (t.mode==='rowColors'&&c===2?dot(s/2,s/2,26,blockColors[color][2],sky,3)+
    numeral(t.pattern.slice(r*n,r*n+n).filter(v=>v>=0).length,s/2,s/2,1,'#24314c'):'')+
   (t.mode==='symmetry'&&c===2?line('M'+s/2+' 0v'+s,'#ffdc76',4,'stroke-dasharray="9 8"'):''),
   1,0,t.phase==='answer'?`class="cell" data-act="cell-${c}-${r}" data-col="${c}" data-row="${r}"`:'')
 }).join('');
 if(model){
  const cells=t.pattern;
  art+=line(cells.map((v,i)=>{
   const x=i%n*s,y=Math.floor(i/n)*s;
   return (x&&v!==cells[i-1]?`M${x} ${y}v${s}`:'')+(y&&v!==cells[i-n]?`M${x} ${y}h${s}`:'')
  }).join(''),'#fffbca',7,'pointer-events="none"')
 }
 if(guide?.cells){
  const color=t.errors>=2?blockColors[t.parts[guide.index].c][2]:'#ffed88';
  art+=group('pulse',shadow?blockShadow(guide.cells,s,color):guide.cells.map(([c,r])=>box(c*s+6,r*s+6,s-12,s-12,6,color,'#fffad4',5)).join(''),'pointer-events="none"')
 }
 const plans=t.mode==='twoPlans'?[0,1]:t.mode==='turnPlan'?[0]:[];
 return g(x,y,art)+plans.map(i=>g(i?747:433,733,
  planArt(t.pattern.map((c,j)=>t.mode==='twoPlans'&&j%2!==i?-1:c),false),.58,t.mode==='turnPlan'?-90:0)).join('')
}

// 5×5までの盤面。枠と色の条件を満たす別解も受け入れる。
function blockMask(n,cells,c,r){
 let mask=0;
 for(const [dx,dy] of cells){
  const x=c+dx,y=r+dy;
  if(x<0||y<0||x>=n||y>=n)return 0;
  mask|=1<<(y*n+x)
 }
 return mask
}
function placedMask(t,p){
 return p.placed?blockMask(t.n,p.cells,p.placed.c,p.placed.r):0
}
function canPlaceBlock(i,c,r){
 const mask=blockMask(q.n,q.parts[i].cells,c,r);
 return mask&&blockAllowed(q,i,mask)&&!q.parts.some((p,j)=>i!==j&&(placedMask(q,p)&mask))
}
function blockGuide(t){
 if(t.hint==null)return null;
 const masks=t.parts.map(p=>placedMask(t,p));
 const occupied=masks.reduce((a,b)=>a|b,0),free=t.answer.filter(a=>!masks[a.index]);
 if(!free.length)return null;
 // 既に置いたピースを尊重し、見本を優先して残りの敷き詰めを探す。
 const options=free.map(a=>{
  const p=t.parts[a.index],list=[],seen=new Set();
  function add(cells,c,r){
   const mask=blockMask(t.n,cells,c,r);
   if(!mask||(mask&occupied)||seen.has(mask)||!blockAllowed(t,a.index,mask))return;
   seen.add(mask);
   list.push({index:a.index,mask,cells:cells.map(([x,y])=>[x+c,y+r]),
    rotate:blockMask(t.n,p.cells,c,r)!==mask})
  }
  add(a.cells.map(([x,y])=>[x-a.anchorCol,y-a.anchorRow]),a.anchorCol,a.anchorRow);
  let cells=p.cells;
  for(let k=0;k<4;k++){
   const w=blockWidth(cells),h=blockHeight(cells);
   for(let r=0;r<=t.n-h;r++)for(let c=0;c<=t.n-w;c++)add(cells,c,r);
   cells=turnCells(cells)
  }
  return list
 }).sort((a,b)=>a.length-b.length);
 const plan=[],failed=new Set();
 function fill(at,used){
  // 使用マス数から深さが決まる。行き止まりだった同じ配置の順列を省く。
  if(failed.has(used))return false;
  failed.add(used);
  if(at===options.length)return true;
  return options[at].some(move=>{
   if(move.mask&used||t.either?.every(j=>(used|move.mask)&(1<<j)))return false;
   plan[at]=move;
   return fill(at+1,used|move.mask)
  })
 }
 if(fill(0,occupied))return plan.find(a=>a.index===(t.selected??t.hint))||plan[0];
 // 行き止まりのときは、まず外せるピースを光らせる。外したら再探索。
 const lift=t.answer.find(a=>masks[a.index]&&masks[a.index]!==blockMask(t.n,a.cells,0,0));
 return {index:lift.index,lift:true}
}
function blockPos(i){
 const p=q.parts[i],{x,y,cellSize:s}=q.grid;
 if(p.placed)return {x:x+p.placed.c*s,y:y+p.placed.r*s};
 if(q.pattern)return blockRack(i);
 const cx=i<2?176:1004,cy=i===2&&q.n===3?428:i%2?598:257;
 return {x:cx-blockWidth(p.cells)*s/2,y:cy-blockHeight(p.cells)*s/2}
}
function blockDrag(i,pt,from){
 const pos=blockPos(i),grid=q.grid,s=grid.cellSize;
 const k=pos.k||1,x=pt.x-(from.x-pos.x)/k,y=pt.y-(from.y-pos.y)/k;
 const c=Math.round((x-grid.x)/s),r=Math.round((y-grid.y)/s);
 const outside=pt.x<grid.x-35||pt.x>grid.x+q.n*s+35||pt.y<grid.y-35||pt.y>grid.y+q.n*s+35;
 return {x,y,c,r,outside,fits:canPlaceBlock(i,c,r)}
}
function blockDragPreview(i,pt,from){
 const target=blockDrag(i,pt,from);
 const {x,y,cellSize:s}=q.grid;
 if(target.fits&&['shadow','outline','minimum'].includes(q.mode)){
  $('#snap').innerHTML=g(x+target.c*s,y+target.r*s,blockShadow(q.parts[i].cells,s,'#edd769'))
 }else $('#snap').innerHTML=target.fits?q.parts[i].cells.map(([dx,dy])=>
  box(x+(target.c+dx)*s+4,y+(target.r+dy)*s+4,s-8,s-8,6,'#edd769','#fff6ae',5)).join(''):'';
 return target
}
function putBlock(i,c,r){
 q.parts[i].placed={c,r};q.selected=q.hint=null;
 if(q.parts.every(p=>p.placed))return win();
 tone(659);save();drawPuzzle()
}
function dropBlock(i,pt,moved,from){
 const p=q.parts[i];
 if(moved){
  const target=blockDrag(i,pt,from);
  if(target.fits)return putBlock(i,target.c,target.r);
  q.selected=p.placed?null:i;
  if(!target.outside)return wrong(i)
 }
 if(p.placed){p.placed=null;q.selected=i}
 else if(!moved)q.selected=q.selected===i?null:i;
 save();drawPuzzle()
}
function blockAction(act){
 if(q.challenge&&act.startsWith('plan-')){
  if(+act.slice(5)===q.challenge.correct){q.challenge=null;q.hint=null;nextMove()}
  else wrong(act);
  return true
 }
 if(act==='again'&&q.memory){showAgain();return true}
 const i=q.selected;
 if(i==null)return act.startsWith('cell-');
 const p=q.parts[i];
 if(act==='rotate'){
  p.cells=turnCells(p.cells);p.rotation=(p.rotation+1)%4;tone(587,0,.13,.05)
 }else if(act.startsWith('cell-')){
  const [,c,r]=act.split('-').map(Number);
  // 左上のアンカーを優先し、端では指先のマスを含む最寄りの位置に吸着。
  const offsets=[[0,0],...p.cells].sort(([x,y],[u,v])=>x*x+y*y-u*u-v*v);
  for(const [x,y] of offsets){
   if(canPlaceBlock(i,c-x,r-y)){putBlock(i,c-x,r-y);return true}
  }
  wrong(i);return true
 }else if(act==='unselect')q.selected=null;
 else return false;
 save();drawPuzzle();return true
}

// p04 の家とブロック。枠の中央を固定し、マス数に合わせて家全体を縮尺する。
function blockEyes(x,y,index=0){
 return g(x,y,group('blink',mirror(oval(11,0,10,14,sky,'#34274d',2))+
  [-11,11].map(dx=>oval(dx+2,2,5,8,'#272344')+dot(dx+3,-2,2,sky)).join(''),phase(index)))
}
function blockFrame(grid){
 const wall=box(366,158,448,486,21,'#098d90')+
  box(366,150,448,478,20,'#ffb51d','#c47221',5)+
  box(369,155,442,460,17,'#ffdb27')+
  line('M377 211V591Q377 607 392 607H787','#ffef62',6)+
  box(390,192,400,400,13,'#fff26d')+
  box(390,188,400,402,12,'#2b1b28','#c07d17',4);
 const roof=path('M356 147L394 76Q399 67 412 67H768Q781 67 786 76L824 147V163Q824 171 816 171H364Q356 171 356 163Z','#0c81da','#1262ad',5)+
  path('M359 145L397 77Q400 70 411 70H769Q780 70 783 77L821 145Z','#219fff')+
  line('M384 116L405 80H775','#66d7ff',7)+line('M365 147H815','#55c4ff',5)+
  g(590,112,blockEyes(0,-7)+group('open',line('M-9 13Q0 21 9 13','#23325b',4))+
   group('happy',path('M-12 11H12Q10 26 0 26Q-10 26-12 11','#ff7555','#263155',3)),1.26);
 return g(grid.x,grid.y,g(-402,-204,wall+roof),grid.cols*grid.cellSize/376)
}
function blockGrid(t,guide){
 if(t.pattern)return houseGrid(t,guide);
 const {x,y,cellSize:s}=t.grid,n=t.n;
 let art=repeat(n*n,i=>{
  const c=i%n,r=Math.floor(i/n);
  return g(c*s,r*s,box(0,0,s,s,0,'transparent')+box(2,2,s-4,s-4,5,'#5b3827','#422735',2),1,0,
   `class="cell" data-act="cell-${c}-${r}" data-col="${c}" data-row="${r}"`)
 });
 if(guide?.cells){
  const color=t.errors>=2?blockColors[t.parts[guide.index].c][2]:'#ffed88';
  art+=group('pulse',guide.cells.map(([c,r])=>
   box(c*s+5,r*s+5,s-10,s-10,6,color,'#fffad4',5)).join(''),'pointer-events="none"')
 }
 if(t.legacy===3){
  const ids=[];
  for(const a of t.answer)for(const [c,r] of a.cells)ids[r*n+c]=a.id;
  const seams=ids.map((id,i)=>{
   const c=i%n,r=Math.floor(i/n),x=c*s,y=r*s;
   return (c&&ids[i-1]!==id?`M${x} ${y}v${s}`:'')+(r&&ids[i-n]!==id?`M${x} ${y}h${s}`:'')
  }).join('');
  art+=line(seams,'#fff5a5',7,'class="seams" pointer-events="none"')
 }
 return g(x,y,art)
}
function blockFaces(cells,color){
 const [,,face,rim,light,dark]=blockColors[color];
 return cells.map(([c,r])=>g(c*94,r*94,
  box(1,1,92,92,10,dark,rim,3)+box(4,4,86,74,7,face)+
  path('M5 11Q5 5 11 5H83Q89 5 89 11L78 18H16L5 29Z',light)+
  path('M5 26L16 17V68L5 80Z',light)+path('M89 12L78 21V68L89 78Z',dark)+
  line('M12 11H39',sky,4)+line('M10 83H80',rim,3))).join('')
}
function blocksPreview(){
 const house=box(-119,89,238,196,13,'#078f91')+
  box(-119,81,238,196,13,'#ffdb27','#c47221',4)+
  box(-96,88,192,165,7,'#231e30','#ef9c16',4)+
  path('M-142 101L-113 32Q-110 24-99 24H99Q110 24 113 32L142 101Z','#219fff','#1262ad',5)+
  line('M-121 81L-102 36H100','#79e4ff',6)+
  mirror(oval(16,61,7,10,sky)+dot(17,63,4,ink))+line('M-7 75Q0 83 7 75',ink,4);
 return house+spark(-155,179,16)+spark(154,58,20,sun)+
  g(-94,111,blockFaces([[0,1],[0,2],[1,2]],0)+blockFaces([[2,2],[3,1],[3,2]],4),.5)+
  g(-172,321,blockFaces([[0,0],[1,0],[2,0],[1,1]],2),.5,-9)+
  g(57,289,blockFaces([[0,0],[1,0],[0,1]],3),.55,12)
}
function blockArt(i,active,guide=null,moving=false){
 const p=q.parts[i],cells=p.cells;
 const outline=(pad,color)=>cells.map(([c,r])=>box(c*94-pad,r*94-pad,94+2*pad,94+2*pad,10+pad,color)).join('');
 const blocks=blockFaces(cells,p.c);
 const w=blockWidth(cells),h=blockHeight(cells);
 const distance=([x,y])=>Math.hypot(2*x+1-w,2*y+1-h);
 const [cx,cy]=cells.slice().sort((a,b)=>distance(a)-distance(b))[0];
 const x=(cx+.5)*94,y=(cy+.5)*94;
 const glint=moving?'':g(x,y,pieceLight(i,g(-x,-y,outline(0,sky)),17,-24));
 const glow=guide?.index===i?group('pulse',outline(8,'#ffde3d'),'pointer-events="none"'):'';
 const art=glow+(active?outline(5,'#fffdd1'):'')+blocks+blockEyes(x,y,i+1)+glint;
 return g(0,0,art,q.grid.cellSize/94)
}
function planArt(pattern,seams){
 const s=41;
 return box(-111,-111,222,222,15,'#244063')+pattern.map((v,i)=>{
  const x=i%5,y=Math.floor(i/5);
  if(v<0)return '';
  const fill=seams?'#ffe597':blockColors[v][2];
  const edge=seams?'#244063':sky;
  return g((x-2.5)*s,(y-2.5)*s,box(0,0,s,s,0,fill,fill,1)+
   (x===0||pattern[i-1]!==v?line('M0 0V41',edge,4):'')+
   (y===0||pattern[i-5]!==v?line('M0 0H41',edge,4):'')+
   (x===4||pattern[i+1]!==v?line('M41 0V41',edge,4):'')+
   (y===4||pattern[i+5]!==v?line('M0 41H41',edge,4):''))
 }).join('')
}
function houseQuiz(t){
 const seams=t.mode==='minimum',above=t.mode==='above';
 const title=seams?'おなじ かたちで　ピースが いちばん すくないのは？':
  above?'うえから みると どれ？':'この おうちを つくった みほんは どれ？';
 const complete=t.mode==='source'?g(-117.5,-117.5,t.pattern.map((v,i)=>v<0?'':blockFaces([[i%5,Math.floor(i/5)]],v)).join(''),.5):'';
 const model=above?t.pattern.map((v,i)=>{
  if(v<0)return '';
  const [,,f,r,light,dark]=blockColors[v],x=i%5,y=Math.floor(i/5);
  return g((x-y)*45,(x+y-4)*21,path('M-45 0L0 21V62L-45 41Z',f,r,2)+
   path('M45 0L0 21V62L45 41Z',dark,r,2)+path('M-45 0L0 -21L45 0L0 21Z',light,r,2))
 }).join(''):complete||planArt(t.pattern.map(c=>Math.min(c,0)),seams);
 return words(CX,106,title,34,sky)+g(CX,above?266:290,model,above?1:1.22)+
  t.challenge.choices.map((plan,i)=>action('plan-'+i,
   keyCap(CX+(i-1)*349,614,294,278,planArt(plan,seams),t.errors>=2&&i===t.challenge.correct),
   'みほん '+(i+1))).join('')
}
function blockPuzzle(t){
 if(t.challenge)return houseQuiz(t);
 const guide=blockGuide(t);
 const frame=blockFrame(t.grid);
 if(t.pattern&&t.phase==='present')return frame+houseGrid(t,null)+housePrompt(t);
 let art=t.selected==null?frame:action('unselect',box(0,HEADER,1180,820-HEADER,0,'transparent')+frame,'選択を外す');
 art+=blockGrid(t,guide);
 art+=t.parts.map((p,i)=>{
  const {x,y,k=1}=blockPos(i),s=t.grid.cellSize,active=t.selected===i;
  const hit=p.placed?'':box(0,0,blockWidth(p.cells)*s,blockHeight(p.cells)*s,0,'transparent');
  const body=blockArt(i,active,guide);
  return g(x,y,hit+(p.placed?count(body,i):body),k,0,
   `class="piece block${p.placed?' placed':''}" data-piece="${i}" data-index="${i}" data-piece-id="${p.pieceId}" `+
   `data-rotation="${p.rotation}" role="button" aria-label="${blockColors[p.c][1]}のピース" aria-pressed="${active}"`)
 }).join('');
 if(t.selected!=null){
  const ring=guide?.index===t.selected&&guide.rotate&&t.errors>=2?group('pulse',dot(0,0,56,sun)):'';
  art+=g(CX,752,action('rotate',dot(0,6,49,'#067578')+ring+dot(0,0,49,'#fffef6','#0c7e87',4)+
   line('M26 10A27 27 0 1 1 18-20','#147de0',10)+path('M27-33L29-6L2-10Z','#147de0','#147de0',3),
   '右に90度回す','id="rotate"'))
 }
 return art+(t.pattern?housePrompt(t):'')
}

registerType('blocks',{
 title:'おうちブロック',name:'ブロックのおうち',preview:blocksPreview,
 spec:blockSpec,generate:makeBlocks,levelFor:blockLevel,...shapeFeedback,idle:houseIdle,
 field:'#14bcb6',bar:'#078f91',
 background:()=>repeat(105,i=>dot(-334+(i%15)*141+(Math.floor(i/15)%2)*66,2+Math.floor(i/15)*149,4,'#0baba7')),
 draw:blockPuzzle,answer:dropBlock,action:blockAction,dragAt:blockDragPreview,
 moving:i=>group('movingBlock',blockArt(i,true,null,true),'opacity=".9"'),
 describe:modules.shape.describe
});
