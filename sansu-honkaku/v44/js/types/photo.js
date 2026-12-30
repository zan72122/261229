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

// しゃしん（p11）。
{
// 列 x は正面から右へ、行 y は手前から奥へ。各要素はその場所にある立方体の数。
const directions=['front','right','left'];
const silhouettes=h=>'h-'+h.join('-');
function projection(grid,side) {
  if (side==='front') return grid[0].map((_,x)=>Math.max(...grid.map(row=>row[x])));
  const sideView=grid.map(row=>Math.max(...row));
  return side==='right'?sideView:sideView.reverse();
}
function turn(grid) {
  return grid[0].map((_,x)=>grid.map(row=>row[x]).reverse());
}
// つながった底面に1～2個積み足し、見えている形だけで考えられる配置を集める。
function buildModels() {
  const models=new Map();
  function stack(grid,left) {
    const flat=grid.flat();
    if (flat.some(h=>h>1)) {
      // 手前の高い塔に奥の列が丸ごと隠れる並びを除く。
      const hidden=grid.some((row,y)=>row.some((h,x)=>h && (grid[y-1]?.[x+1]>h || (row[x+1]>h && grid[y-1]?.[x]>h))));
      if (!hidden) models.set(JSON.stringify(grid),grid);
    }
    if (!left || flat.reduce((s,h)=>s+h,0)>=6) return;
    grid.forEach((row,y)=>row.forEach((h,x)=>{
      if (!h || h>=3) return;
      const taller=grid.map(r=>r.slice());
      taller[y][x]++;
      stack(taller,left-1);
    }));
  }
  for (let grid of [
    [[1,1]], [[1,1,1]], [[1,1],[1,0]], [[1,1],[1,1]],
    [[1,1,1],[1,0,0]], [[1,1,1],[0,1,0]], [[1,1,0],[0,1,1]]
  ]) {
    for (let i=0;i<4;i++) {
      stack(grid,2);
      stack(grid.map(r=>r.slice().reverse()),2);
      grid=turn(grid);
    }
  }
  return [...models.values()];
}
const models=buildModels();
const spec=zukeiTable([
 ['front', {total:[3,3,4,4,5],views:1}],
 ['side',  {total:[3,4,4,5,6],views:1}],
 ['large', {total:[6,7,8,9,10],views:1}],
 ['near',  {total:[5,6,7,8,9],views:1,near:true}],
 ['two',   {total:[5,6,7,8,9],views:2}],
 ['tower', {total:[7,8,9,10,11],views:1,tall:true}],
 ['hidden',{total:[6,7,8,9,10],views:1,hidden:true}],
 ['three', {total:[7,8,9,10,11],views:3}],
 ['color', {total:[7,8,9,10,11],views:1,color:true}],
 ['compound',{total:[9,10,11,12,13],views:3,near:true,color:true,hidden:true}],
 ['triple',{total:[10,11,12,13,14],views:3,near:true,color:true,hidden:true}],
 ['switch',{total:[10,11,12,13,14],views:2,near:true,color:true}],
 ['oneOff',{total:[9,10,11,12,13],views:2,near:true,tall:true}],
 ['top',{total:[9,10,11,12,13],views:1}],
 ['shadow',{total:[10,11,12,13,14],views:3}],
 ['maximum',{total:[9,10,11,12,13],views:2,tall:true}],
 ['inverse',{total:[10,11,12,13,14],views:1}],
 ['lower',{total:[10,11,12,13,14],views:2,hidden:true,near:true}],
 ['match',{total:[10,11,12,13,14],views:1}],
 ['unique',{total:[8,9,10,11,12],views:1}]
].map(([mode,row])=>[mode,{...row,size:mode==='compound'?[3,3,3,4,4]:[3,3,4,4,4],gap:[3,3,2,2,1]}]));
const allowed=mode=>mode==='top'?['top']:['inverse','lower','match','unique'].includes(mode)?['front']:mode==='front'||mode==='hidden'?['front']:mode==='side'?['right','left']:directions;
const modelPools=new Map();
// 正面の左端に、本体の陰になる塔を置く。手前右の塔の投影内に完全に収まる。
function hiddenModels(total){
 const list=[];
 for(const v of [1,2])for(const h of range(v+1,4))
  for(const a of range(1,3))for(const b of range(a,4)){
   const c=total-v-h-a-b;
   if(c>=0&&c<=4&&Math.max(v,b,c)!==Math.max(h,a))list.push([[0,h,a],[v,b,c]])
  }
 return list
}
// 各段の高さを変えた候補も作る。推測を求めない問題では天面が見えない列を除く。
function stacks(total){
 if(modelPools.has(total))return modelPools.get(total);
 const pool=new Map();
 function add(grid){
  if(sum(grid.flat())!==total)return;
  if(grid.some((row,y)=>row.some((h,x)=>h&&(grid[y-1]?.[x+1]>h||
   (row[x+1]>h&&grid[y-1]?.[x]>h)))))return;
  pool.set(JSON.stringify(grid),grid)
 }
 models.forEach(add);
 if(total>=5)for(const base of [
  // 7個で1・2・4段を作れるよう、底面3マスのL字を含める。
  [[1,1],[1,0]],[[1,1],[0,1]],[[1,0],[1,1]],[[0,1],[1,1]],
  [[1,1],[1,1]],[[1,1,1],[1,1,0]],[[1,1,1],[0,1,1]],[[1,1,1],[1,1,1]],
  [[1,1],[1,1],[0,1]],[[0,1,1],[1,1,0]],[[1,1,0],[0,1,1]]
 ]){
  const spots=base.flatMap((r,y)=>r.flatMap((v,x)=>v?[[x,y]]:[]));
  function grow(i,left){
   if(i===spots.length){if(!left)add(base.map(row=>row.slice()));return}
   const [x,y]=spots[i];
   for(let h=1;h<=Math.min(4,left-(spots.length-i-1));h++){
    base[y][x]=h;grow(i+1,left-h)
   }
  }
  grow(0,total)
 }
 const list=[...pool.values()];modelPools.set(total,list);return list
}
function poolFor(cfg){
 const {total,hidden,tall,views,camera}=cfg;
 if(hidden)return hiddenModels(total);
 if(cfg.mode==='unique'){
  // 奥行きを1列に限定すると、各列の高さは正面の写真だけで確定する。
  const rows=[];
  for(const x of range(1,4))for(const y of range(1,4))for(const z of range(1,4)){
   const last=total-x-y-z;
   if(last>=1&&last<=4&&new Set([x,y,z,last]).size>1)rows.push([[x,y,z,last]])
  }
  return rows
 }
 if(cfg.mode==='top')return stacks(total).filter(grid=>grid.flat().includes(0));
 return stacks(total).filter(grid=>{
  const h=grid.flat().filter(Boolean);
  if(tall&&(Math.max(...h)<4||new Set(h).size<3))return false;
  const front=projection(grid,'front'),side=projection(grid,'right');
  if(views>1&&(new Set(front).size<2||side.join()===side.slice().reverse().join()||
   [side.join(),side.slice().reverse().join()].includes(front.join())))return false;
  const view=projection(grid,camera);
  return new Set(view).size>1&&(!tall||Math.max(...view)-Math.min(...view)>=2)
 })
}
function levelFor(lv,src){
 if(!src)return lv;
 return nearestLevel(lv,l=>{
  const a=spec(l,1);
  return a.total<=src.number&&src.number<=spec(l,5).total&&allowed(a.mode).includes(src.camera)
   &&poolFor({...a,total:src.number,camera:src.camera}).length>0
 })
}
const palette=[
 ['#53ce56','#239d57','#a7ef57','#157844'],['#fc6370','#df3b53','#ffabad','#ab2545'],
 ['#36a6fd','#2575e1','#88ddff','#1456a2'],['#ffd340','#ef9721','#fff293','#af6015']
];
// 同じ高さなら、カメラに一番近い面の色が写る。写真は各列の下から順に記録。
function visibleColors(grid,colors,side){
 const shape=projection(grid,side),w=grid[0].length,d=grid.length;
 return shape.flatMap((h,i)=>seq(h,z=>{
  for(let j=0;j<(side==='front'?d:w);j++){
   const x=side==='front'?i:side==='right'?w-1-j:j;
   const y=side==='front'?j:side==='right'?i:d-1-i;
   if(grid[y][x]>z)return colors[y][x]
  }
 }))
}
function options(grid,colors,camera,cfg,src){
 const shape=projection(grid,camera),code=silhouettes(shape);
 const colorsAt=colors?visibleColors(grid,colors,camera):null;
 const answer=code+(colors?'_'+colorsAt.join(''):'');
 const others=[];
 if(colors){
  const alt=colorsAt.slice(),i=pick(seq(alt.length,i=>i));
  alt[i]=(alt[i]+1)%palette.length;
  others.push(code+'_'+alt.join(''))
 }
 // 伏せた列の高さを推測しないと、正面の候補を絞り切れないようにする。
 if(cfg.hidden&&camera==='front'){
  const other=grid.map(r=>r.slice());
  other[1][0]=grid[1][0]===1?2:1;
  others.unshift(silhouettes(projection(other,camera))+
   (colors?'_'+visibleColors(other,colors,camera).join(''):''))
 }
 const variants=[];
 for(let i=0;i<shape.length;i++)for(let n=1;n<=4;n++){
  if(n===shape[i])continue;
  const h=shape.slice();h[i]=n;
  const distance=Math.abs(shape[i]-n);
  let id=silhouettes(h);
  if(colors){
   let k=0;
   const changed=h.flatMap((v,j)=>{
    const pos=k;k+=shape[j];
    return seq(v,z=>colorsAt[pos+Math.min(z,shape[j]-1)])
   });
   id+='_'+changed.join('')
  }
  if(cfg.mode==='maximum'&&Math.max(...h)===Math.max(...shape))continue;
  variants.push({id,distance})
 }
 if(cfg.mode==='maximum'){
  // 最高点が複数ある投影では、1列だけを下げても最高点が残る。
  for(let n=1;n<=4;n++){
   if(n===Math.max(...shape))continue;
   const h=shape.map(v=>Math.min(n,v));
   h[shape.indexOf(Math.max(...shape))]=n;
   const id=silhouettes(h);
   if(!variants.some(a=>a.id===id))variants.push({id,distance:Math.abs(n-Math.max(...shape))})
  }
 }
 const gap=cfg.near?1:cfg.gap;
 const sorted=shuffle(variants).sort((a,b)=>Math.abs(a.distance-gap)-Math.abs(b.distance-gap));
 others.push(...sorted.map(v=>v.id).filter(id=>!others.includes(id)));
 const choices=zukeiChoices(answer,others.slice(0,cfg.size-1),src);
 return {camera,answer,choices}
}
// 平面図は奥から手前の順。空きマスも残して向きを固定する。
const planCode=grid=>'p-'+grid.slice().reverse().map(row=>row.map(h=>+!!h).join('')).join('-');
function planOptions(grid,cfg,src){
 const answer=planCode(grid),others=[];
 grid.forEach((row,y)=>row.forEach((h,x)=>{
  const alt=grid.map(r=>r.slice());alt[y][x]=+!h;
  others.push(planCode(alt))
 }));
 return {camera:'top',answer,choices:zukeiChoices(answer,shuffle(others).slice(0,cfg.size-1),src)}
}
function photoSet(grid,mode){
 const sides=mode==='unique'?['front']:mode==='inverse'?['front','right']:directions;
 return sides.map(d=>projection(grid,d))
}
function modelOptions(grid,pool,cfg,src){
 const views=photoSet(grid,cfg.mode);
 const key=m=>JSON.stringify(photoSet(m,cfg.mode));
 const alternatives=new Map(),correct=key(grid);
 function add(source){
  for(const m of shuffle(source)){
   if(m.length!==grid.length||m[0].length!==grid[0].length)continue;
   const id=key(m);
   if(id!==correct&&!alternatives.has(id))alternatives.set(id,m)
  }
 }
 add(pool);
 if(alternatives.size<cfg.size-1)add(stacks(sum(grid.flat())-1));
 // 同じ高さの合計を保ったまま、手前・横からの写真が異なる候補を優先する。
 const distance=m=>sum(photoSet(m,cfg.mode).flat().map((v,i)=>Math.abs(v-views.flat()[i])));
 const others=[...alternatives.values()].sort((a,b)=>distance(a)-distance(b)).slice(0,cfg.size-1);
 const models=[grid,...others];
 const answer='m0',choices=zukeiChoices(answer,others.map((_,i)=>'m'+(i+1)),src);
 return {camera:'front',views,models,answer,choices}
}
function makePhoto(cfg,src){
 const cameras=allowed(cfg.mode),done=sessionParts();
 const unused=cameras.filter(d=>!done.some(p=>p.camera===d));
 const camera=src?.camera||pick(unused.length?unused:cameras),total=src?.number??cfg.total;
 const pool=poolFor({...cfg,camera,total});
 const fresh=pool.filter(m=>!done.some(p=>p.model===JSON.stringify(m))&&src?.model!==JSON.stringify(m));
 const heights=pick(fresh.length?fresh:pool);
 const shades=shuffle([0,1,2,3]);
 const colors=cfg.color?heights.map((row,y)=>row.map((_,x)=>shades[(x+2*y)%4])):null;
 const sides=[camera,...shuffle(directions.filter(d=>camera!==d))].slice(0,cfg.views);
 const shots=cfg.mode==='top'?[planOptions(heights,cfg,src)]:
  ['inverse','match','unique'].includes(cfg.mode)?[modelOptions(heights,pool,cfg,src)]:
  sides.map((d,i)=>options(heights,colors,d,cfg,i?null:src));
 if(cfg.mode==='lower'){
  const answer=silhouettes([heights[1][0]]);
  const others=range(1,4).map(h=>silhouettes([h])).filter(id=>id!==answer);
  shots.unshift({camera:'front',lower:true,answer,choices:zukeiChoices(answer,others.slice(0,cfg.size-1),src)})
 }
 return {mode:cfg.mode,heights,total,colors,hidden:cfg.hidden,shots,step:0,...shots[0],phase:'present'}
}
function photoInfo(t){
 const side=t.camera==='right'?150:1030;
 const title=t.lower?'？の れつ':{top:'うえ',front:'まえ',right:'みぎ',left:'ひだり'}[t.camera]+' から';
 const n=t.shots.length;
 let art=g(side,74,box(-124,-34,248,69,34,'#fff','#81c9ef',4)+words(0,0,title,31));
 if(n>1)art+=repeat(n,i=>g(side+(i-(n-1)/2)*55,142,
  dot(0,0,20,i<t.step||locked?'#29c384':i===t.step?'#ffb825':'#acdaf2',sky,4)+
   (i<t.step||locked?line('M-9 0L-2 7L11-8',sky,5):numeral(i+1,0,0,.73,'#21457d'))));
 if(t.mode==='maximum')art+=words(side,209,'いちばん たかいのは',24)+words(side,248,'なんだん？',26);
 if(t.lower)art+=words(side,509,'？の だんを かんがえよう',22);
 if(!t.hidden&&!t.colors)return art;
 const w=t.heights[0].length,d=t.heights.length,s=64;
 const map=t.heights.map((r,y)=>r.map((h,x)=>{
  const color=t.colors?palette[t.colors[y][x]][0]:'#b1f3b6';
  const missing=t.hidden&&x===0&&y===1&&!locked;
  return g((x-(w-1)/2)*s,((d-1)/2-y)*s,box(-30,-30,60,60,8,h?color:'#daf1ff',sky,3)+
   (!h?'':missing?question(0,0,.58,'#243454'):numeral(h,0,0,1,'#1d3857')))
 }).join('')).join('');
 return art+g(side,325,box(-130,-147,260,296,25,sky,'#86ccec',4)+
  words(0,-117,t.hidden?'ぜんぶで '+t.total+'こ':'うえから みると',23)+map+
  words(0,119,'↓ まえ',22))
}
const mint='#50d854', rim='#147e49';
// 一辺を1とすると、水平な二軸の投影は (√3/2, ±1/2)。
function sculpture(heights,colors=null,attr='id="model"') {
  const w=heights[0].length,d=heights.length,columns=[];
  heights.forEach((row,y)=>row.forEach((h,x)=>{
    if (!h) return;
    const a=x-(w-1)/2,b=y-(d-1)/2;
    columns.push({u:a+b,v:(a-b)/2,h,color:colors?.[y][x]});
  }));
  columns.sort((a,b)=>a.v-b.v);
  const size=Math.max(3.05,Math.max(w,d)+.68);
  const high=Math.max(size/2,...columns.map(c=>c.h+.5-c.v));
  const unit=Math.min(124,370/size,458/(high+size/2));
  const cy=255+(high-size/2)*unit/2;
  const a=Math.sqrt(3)/2*unit,b=unit/2;
  const X=a*size,Y=b*size;
  const top=`M${-X} 0L0 ${-Y}L${X} 0L0 ${Y}Z`;
  const base=path(`M${-X} 0L0 ${Y}v23L${-X} 23Z`,'#3ba8df')+
    path(`M${X} 0L0 ${Y}v23L${X} 23Z`,'#227fc3')+
    path(top,'#8edffc','#5bc5ef',3)+
    line(`M${-X+2} 0L0 ${Y-1}L${X-2} 0`,'#bbf2ff',4);
  const lid=`M${-a} 0L0 ${-b}L${a} 0L0 ${b}Z`;
  const left=`M${-a} 0L0 ${b}v${unit}L${-a} ${unit}Z`;
  const right=`M${a} 0L0 ${b}v${unit}L${a} ${unit}Z`;
  const cube=path(left,mint,rim,3.7)+path(right,'#21b461',rim,3.7)+path(lid,'#a7ef57',rim,3.7);
  function painted(c){
   if(c.color==null)return cube;
   const [a,b,d,k]=palette[c.color];
   return path(left,a,k,3.7)+path(right,b,k,3.7)+path(lid,d,k,3.7)
  }
  const shade=columns.map(c=>g(c.u*a,c.v*unit+9,path(lid,'#5abedc'))).join('');
  const blocks=columns.map(c=>repeat(c.h,z=>
    g(c.u*a,(c.v-z-1)*unit,painted(c),1,0,'class="cube"'))).join('');
  return g(590,cy,base+shade+blocks,1,0,attr);
}
function cameraArt(camera,hint) {
  const ink='#203958';
  const tripod=line('M0 11V94M0 19L-45 116M0 19L45 116',ink,12)+
    line('M0 19V68M0 19L-31 87M0 19L31 87','#7498b1',8)+
    box(-21,16,42,24,7,ink);
  const lens=oval(23,0,32,36,ink)+box(21,-36,33,72,9,ink)+
    oval(51,0,32,36,'#88acbc',ink,5)+oval(53,0,24,28,'#142a4f')+
    oval(56,0,17,21,'#2974be')+oval(59,3,13,16,'#1b468b')+
    oval(49,-9,6.6,8,'white')+dot(64,6,3.3,'#92ddff');
  const body=box(-62,-53,27,20,6,'#ff6552',ink,4)+
    path('M-18-33L-7-56H24L36-34','#ffe675',ink,5)+
    box(-73,-38,125,81,15,'#ffaf20',ink,5)+
    box(-70,-35,119,60,12,'#ffda32')+
    line('M-56-27H-29','#fff7bc',6)+
    box(-57,-13,29,22,5,'#ffffe5','#e7921c',3)+dot(-41,24,5,ink)+lens+
    spark(62,-16,16)+group('photoFlash',spark(56,0,70));
  const back=camera==='left', flip=camera==='right';
  const arrow=path('M0-12H55V-31L104 0L55 31V12H0Z','#ff6638','white',9)+
    path('M0-12H55V-31L104 0L55 31V12H0Z','#ff6638','#ff6638',1.5);
  const icon=tripod+g(0,0,body,1,back?21:-21)+
    g(105,back?54:-54,hint?group('pulse',arrow):arrow,1,back?30:-30);
  return g(flip?1025:155,back?99:394,
    group('cameraBody',icon,`transform="scale(${flip?-1:1} 1)"`),1,0,
    `id="camera" role="img" aria-label="${{front:'正面',left:'左',right:'右'}[camera]}からのカメラ"`);
}
function viewDrawing(heights,w,h){
 const u=Math.min(w/heights.length,h/Math.max(...heights));
 return g(0,Math.max(...heights)*u/2,heights.map((n,x)=>repeat(n,z=>
  box((x-heights.length/2)*u,-(z+1)*u,u,u,2,mint,rim,Math.min(4,u*.1)))).join(''))
}
function snapshot(t,id,i,image,y=624,h=222){
 const correct=id===t.answer;
 return action('photo-'+id,keyCap(CX+(i-(t.choices.length-1)/2)*289,y,262,h,
  group('photoKey',image),correct&&(locked||t.hint===2),sky,'#db9624'),
  'しゃしん '+(i+1),`class="choice" data-value="${id}"`)
}
function topPhoto(t,id,i){
 const rows=id.slice(2).split('-'),s=49;
 const art=rows.map((row,y)=>[...row].map((v,x)=>
  box((x-row.length/2)*s,(y-rows.length/2)*s-10,s,s,3,+v?mint:'#dfeffa',+v?rim:'#94b7d3',3)).join('')).join('');
 return snapshot(t,id,i,art+words(0,82,'↓ まえ',21))
}
function reversePhoto(t){
 const matching=t.mode==='match',single=t.mode==='unique';
 const title=matching?'この つみきの しゃしん ３まいは どの くみ？':
  single?'おくに つみきは ないよ　まえから みて えらぼう':'ふたつの しゃしんに あう つみきは どれ？';
 const big=matching?g(CX,241,g(-590,-255,sculpture(t.heights)),.67):
  t.views.map((h,i)=>g(CX+(i-(t.views.length-1)/2)*418,250,
   box(-179,-144,358,304,21,sky,'#eda927',7)+viewDrawing(h,286,206)+words(0,128,i?'みぎ':'まえ',29))).join('');
 const cards=t.phase!=='answer'?'':t.choices.map((id,i)=>{
  const grid=t.models[+id.slice(1)];
  const art=matching?photoSet(grid,t.mode).map((view,j)=>g(0,(j-1)*96,
   words(-78,0,['まえ','みぎ','ひだり'][j],21)+g(37,0,viewDrawing(view,131,79)))).join(''):
   g(0,0,g(-590,-255,sculpture(grid,null,'')),.394);
  return snapshot(t,id,i,art,matching?582:586,matching?304:278)
 }).join('');
 return belowBar(words(CX,40,title,32)+big+cards)
}
function photo(t,id,i){
 if(t.camera==='top')return topPhoto(t,id,i);
 const [code,colors]=id.split('_');
 const h=code.slice(2).split('-').map(Number),correct=id===t.answer;
 const unit=t.shots?Math.min(46,150/Math.max(...t.choices.flatMap(v=>v.split('_')[0].slice(2).split('-').map(Number)))):46;
 let j=0;
 const frame=box(-125,-90,250,202,21,'#add9e9')+box(-123,-94,246,198,20,'#e49c23')+
  box(-123,-101,246,197,20,'#ffcf30')+box(-113,-91,226,177,11,'#fff');
 const cells=h.map((n,x)=>repeat(n,z=>{
  const paint=colors?palette[colors[j++]]:null;
  if(t.mode==='shadow')return box((x-h.length/2)*unit,-(z+1)*unit,unit+.5,unit+.5,0,'#23354a');
  return box((x-h.length/2)*unit,-(z+1)*unit,unit,unit,1,paint?.[0]||mint,paint?.[3]||rim,3.4)
 })).join('');
 const guide=t.hint===2&&correct&&!locked?group('pulse',box(-129,-107,258,211,24,'none','#ff9232',9)):'';
 const image=g(0,Math.max(...h)*unit/2-2,cells);
 return g(CX+(i-(t.choices.length-1)/2)*292,643,action('photo-'+id,group(locked&&correct?'beat':'photoKey',frame+image+guide),
  '左から'+h.join('、')+'段',`class="choice${locked&&correct?' correct':''}" data-value="${id}"`))
}
function photoArt(t){
 if(t.models)return reversePhoto(t);
 const options=t.phase==='answer'?t.choices.map((id,i)=>photo(t,id,i)).join(''):'';
 return belowBar(sculpture(t.heights,t.colors)+(t.camera==='top'?g(159,204,icons.play,2,90):cameraArt(t.camera,t.hint&&!locked))+(t.shots?photoInfo(t):'')+options)
}
function photoPreview(){
 return g(23-CX*.62,9,sculpture([[1,1],[2,0]]),.62)+g(-236,111,cameraArt('front'),.56)
}
function photoBridge(t){
 if(!t)return '';
 // 逆問題の正解模型も通常の立体と同じ投影で大きく見せる。
 const grid=t.heights??t.models?.[0];
 const valid=Array.isArray(grid)&&grid[0]?.length&&grid.every(row=>Array.isArray(row)&&row.length===grid[0].length);
 const model=sculpture(valid?grid:[[1,1],[2,0]],valid?t.colors:null,'');
 const light=g(CX+107,172,group('bridgeFlash',spark(0,0,124)+spark(-91,60,28)+spark(84,-53,21),
  'style="--delay:.51s"'));
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+
  belowBar(group('bridgePop',model,'style="--start:.74"')+light))
}

registerType('photo',{
 title:'しゃしん',name:'写真（視点の形）',preview:photoPreview,
 field:'#e2f7ff',bar:'#198aba',spec,generate:makePhoto,levelFor,
 draw:photoArt,bridge:photoBridge,hint:hintStage,idle:()=>showChoices(910),
 action(act){
  if(!act.startsWith('photo-'))return false;
  const id=act.slice(6);
  if(q.phase==='answer'&&q.choices.includes(id)){
   state.session.touched=true;game().answer(id)
  }
  return true
 },
 answer(id){
  if(id===q.answer){
   if(!q.shots||q.step===q.shots.length-1)return win();
   if(q.lower)q.lower=false;
   Object.assign(q,q.shots[++q.step]);q.hint=null;q.phase='present';
   tone(659);save();drawPuzzle();runIdle();return
  }
  wrong(id);
  scene.querySelector(`[data-value="${id}"] .photoKey`).classList.add('zuRetry')
 },
 points:[[CX,HEADER+246]],
 describe(t){
  const first=t.shots?.[0]||t;
  const color=first.camera==='top'?3:directions.indexOf(first.camera),number=sum(t.heights.flat());
  const colors=t.heights.flat().flatMap(h=>seq(h,z=>(color+z)%6));
  return {part:'shape',kind:'crown',number,color,colors,camera:first.camera,model:JSON.stringify(t.heights),
   answer:first.answer,position:first.choices.indexOf(first.answer)}
 }
});
}
