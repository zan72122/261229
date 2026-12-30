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

// しかくわけ（p12）。マスの範囲は両端を含む。
{
const X=286,Y=78, S=152, N=4, size=N*S;
const atCell=(r,c)=>1<<(r*N+c);
const area=q=>(q.r2-q.r1+1)*(q.c2-q.c1+1);
const bounds=({r1,c1,r2,c2})=>({r1,c1,r2,c2});
function rectangle(r1,c1,r2,c2) {
  const q={r1:Math.min(r1,r2),c1:Math.min(c1,c2),r2:Math.max(r1,r2),c2:Math.max(c1,c2),mask:0};
  for (let r=q.r1;r<=q.r2;r++) for (let c=q.c1;c<=q.c2;c++) q.mask|=atCell(r,c);
  return q;
}
// 16ビットで使用マスを表し、左上の空きマスを含む四角から順に敷き詰める。
const shapes=[],layouts=[];
for (let r=0;r<N;r++) for (let c=0;c<N;c++) {
  for (let y=r;y<N;y++) for (let x=c;x<N;x++) {
    const q=rectangle(r,c,y,x);
    if (area(q)>=2 && area(q)<=6) shapes.push(q);
  }
}
function tile(used,parts) {
  if (used===0xffff) {
    if (parts.length>=4 && parts.some(q=>q.r2>q.r1 && q.c2>q.c1)) layouts.push(parts);
    return;
  }
  if (parts.length===5) return;
  const first=(used+1)&~used;
  for (const q of shapes) {
    if ((q.mask&first) && !(q.mask&used)) tile(used|q.mask,[...parts,q]);
  }
}
tile(0,[]);

const colors=[
  ['#a5e3ff','#178bd7'], ['#ffb8c8','#f35076'], ['#b0efa2','#35ae58'],
  ['#d8c0ff','#9162dc'], ['#ffe292','#f5a01c'], ['#a0ede1','#07847e']
];
function layoutLevel(parts){
 const areas=parts.map(area);
 return parts.length===4?(areas.includes(2)?2:1):(Math.max(...areas)>=5?3:4)
}
const layoutPools=[null,[],[],[],[]];
layouts.forEach((parts,i)=>layoutPools[layoutLevel(parts)].push(i));
// 各面積構成を保ったまま段階化。後半は印とピースの向きも判定に使う。
const spec=zukeiTable([
 ['large',{pool:1}],['small',{pool:2}],['five',{pool:3}],['fine',{pool:4}],
 ['equal',{pool:5,star:true}],['color',{color:true}],['two',{color:true,star:true}],
 ['hard',{hard:true}],['piece',{piece:true,turns:[1,2,3,4,5]}],
 ['compound',{piece:true,color:true,star:true,hard:true,turns:[2,3,4,5,5]}],
 ['complex',{pool:4,color:true,star:true,hard:true,piece:true,turns:[3,4,4,5,5]}],
 ['six',{pool:6,color:true,hard:true}],
 ['areaTurn',{pool:6,piece:true,star:true,turns:[2,3,4,5,6]}],
 ['distinct',{pool:7,star:true}],
 ['replace',{pool:4,hard:true}],
 ['total',{pool:6,hard:true}],
 ['checker',{pool:8,hard:true}],
 ['biggest',{pool:3,hard:true}],
 ['judge',{pool:6}],
 ['fewest',{pool:6,hard:true}]
].map(([name,row])=>[name,{...row,aids:[4,3,2,1,0],extra:[0,1,2,3,4]}]));
const equal=layoutPools[1].filter(i=>layouts[i].every(p=>area(p)===4));
// 旧レイアウトの番号を保つため、6分割は末尾に追加する。
layoutPools[6]=[];
const sixKeys=new Set();
for(const i of layoutPools[4]){
 const parts=layouts[i];
 for(const p of parts.filter(p=>area(p)===4)){
  for(const a of shapes.filter(a=>area(a)===2&&(a.mask&p.mask)===a.mask)){
   const b=shapes.find(b=>b.mask===(p.mask^a.mask));
   if(!b)continue;
   const set=[...parts.filter(v=>v!==p),a,b],key=set.map(v=>v.mask).sort().join();
   if(sixKeys.has(key))continue;
   sixKeys.add(key);layoutPools[6].push(layouts.push(set)-1)
  }
 }
}
layoutPools[7]=equal.filter(i=>layouts[i].some(p=>p.c2-p.c1===1)&&layouts[i].some(p=>p.c2-p.c1!==1));
// 奇数面積の四角があると、黒と白の多い側が手がかりになる。
layoutPools[8]=layoutPools[6].filter(i=>layouts[i].some(p=>area(p)%2));
function pools(cfg){
 if(cfg.pool===5)return equal;
 if(cfg.pool)return layoutPools[cfg.pool];
 return [...layoutPools[3],...layoutPools[4],...layoutPools[1],...layoutPools[2]]
}
function levelFor(lv,src){
 return src?nearestLevel(lv,l=>pools(spec(l,1)).includes(src.layout)):lv
}
function cellsOf(p){
 return range(p.r1,p.r2).flatMap(r=>range(p.c1,p.c2).map(c=>({r,c})))
}
function candidates(hints){
 const marked=hints.reduce((m,h)=>m|atCell(h.r,h.c),0);
 return sum(hints.map(h=>shapes.filter(p=>(marked&p.mask)===atCell(h.r,h.c)&&area(p)===h.value).length))
}
// 別の置き方が少なくとも一つある四角を選び、他の数字がそこに入らないようにする。
function ambiguous(parts,largest){
 const ordered=shuffle(parts).sort((a,b)=>largest?area(b)-area(a):0);
 for(const p of ordered){
  if(largest&&area(p)!==area(ordered[0]))break;
  const other=pick(shapes.filter(a=>a.mask!==p.mask&&area(a)===area(p)&&(a.mask&p.mask)&&
   parts.every(v=>v===p||(v.mask&~a.mask))));
  if(!other)continue;
  const clues=parts.map(v=>({...pick(cellsOf(v).filter(h=>inside(h,other)===(p===v))),value:area(v)}));
  return {clues,other}
 }
}
function makeShikaku(cfg,src){
 const {mode,color,star,hard,piece,aids,extra,turns}=cfg;
 let pool=pools(cfg);
 // 通常のLv1は大小の違いを残し、Lv5の「全部同じ」と明確に区別する。
 if(cfg.pool===1&&!src)pool=pool.filter(i=>!equal.includes(i));
 const unused=pool.filter(i=>!sessionParts().some(p=>p.layout===i));
 if(unused.length)pool=unused;
 if(!cfg.pool&&pool.some(i=>layouts[i].length===5))pool=pool.filter(i=>layouts[i].length===5);
 if(src)pool=[src.layout];
 const samples=[];
 // 最初の段階では候補の少ない数字を使い、難問では重なる候補の多い配置を選ぶ。
 for(const layout of shuffle(pool).slice(0,hard?16:5)){
  const parts=layouts[layout];
  for(let j=0;j<(hard?18:8);j++){
   const trial=mode==='replace'||mode==='biggest'?ambiguous(parts,mode==='biggest'):null;
   if(!trial&&['replace','biggest'].includes(mode))break;
   const clues=trial?.clues??parts.map(p=>({...pick(cellsOf(p)),value:area(p)}));
   const score=candidates(clues)-clues.length;
   const distance=hard?-score:Math.abs(score-extra);
   samples.push({layout,clues,score,distance,other:trial?.other})
  }
 }
 const {layout,clues,score,other}=samples.sort((a,b)=>a.distance-b.distance)[0];
 const parts=layouts[layout],order=shuffle(seq(parts.length,i=>i));
 const starArea=star?(mode==='equal'?4:pick(clues).value):null;
 const links=[];
 const pieces=parts.map((p,i)=>{
  const h=clues[i];
  if(color)h.mate=pick(cellsOf(p).filter(a=>a.r!==h.r||a.c!==h.c));
  if(star&&h.value===starArea)h.star=true;
  for(const {r,c} of cellsOf(p)){
   if(c<p.c2)links.push([c+1,r+.5]);
   if(r<p.r2)links.push([c+.5,r+1])
  }
  const rank=order.indexOf(i),change=rank<turns;
  return {w:p.c2-p.c1+1,h:p.r2-p.r1+1,turn:change?pick([1,3]):0,
   flip:change&&(rank===0||rank%2===1)}
 });
 const placed=[],special={};
 if(mode==='distinct'){
  const square=pick(parts.filter(p=>p.r2-p.r1===1)),bar=pick(parts.filter(p=>p.r2-p.r1!==1));
  placed.push(...parts.filter(p=>p!==square&&p!==bar));
  special.fixed=placed.map(p=>p.mask);
  for(let i=links.length-1;i>=0;i--){
   const [x,y]=links[i];
   if(placed.some(p=>p.c1<x&&x<p.c2+1&&p.r1<y&&y<p.r2+1))links.splice(i,1)
  }
 }
 if(mode==='replace')placed.push(other);
 if(mode==='total')pick(clues).missing=true;
 if(mode==='judge'){
  placed.push(...parts);
  special.correct=pick([true,false]);
  if(!special.correct){
   const a=pick(clues),b=pick(clues.filter(h=>h.value!==a.value));
   [a.value,b.value]=[b.value,a.value]
  }
 }
 if(mode==='checker')parts.forEach((p,i)=>clues[i].dark=darkCount(p));
 const instruction={large:'すうじの かずだけ かこもう',small:'すうじの かずだけ かこもう',
  five:'すうじを ひとつずつ かこもう',fine:'すうじを ひとつずつ かこもう',
  equal:'★ は みんな 4ます',color:'おなじ いろの しるしを いっしょに かこもう',
  two:'★ は '+starArea+'ます　おなじ いろを いっしょに',hard:'すうじの かずだけ かこもう',
  piece:'はたの むきを あわせて かこもう',compound:'★ は '+starArea+'ます　いろと はたの むきも あわせよう',
  complex:'★ は '+starArea+'ます　いろと はたも あわせよう',six:'おなじ いろを かこんで ６つに わけよう',
  areaTurn:'★ は '+starArea+'ます　はたの むきも あわせよう',distinct:'のこりは ４ますずつ　ちがう かたちに しよう',
  replace:'まちがった しかくを タッチで はずして なおそう',total:'ぜんぶで 16ます　？は なんますかな',
  checker:'くろと しろの かずを あわせて かこもう',biggest:'いちばん おおきい しかくから ためそう',
  judge:'どの しかくも すうじと ひろさが おなじかな？',fewest:'おける ばしょが すくない すうじから かこもう'}[mode];
 return {mode,layout,clues,score,pieces:piece?pieces:null,links:shuffle(links).slice(0,aids),
  instruction,starArea,answer:parts.map(bounds),placed,...special,phase:'present'}
}
function aligned(piece,p){
 return !piece||(!piece.flip&&piece.turn===0&&piece.w===p.c2-p.c1+1&&piece.h===p.r2-p.r1+1)
}
function flag(x,y,turn=0,flip=false){
 return g(x,y,`<g transform="scale(${flip?-1:1} 1)">`+
  line('M-10 17V-16','#184270',5)+path('M-9 -16L15 -9L-9 0Z','#ff5545','#a31d42',2)+'</g>',1,turn*90)
}
function rectTools(t,editable,guide){
 if(!t.pieces)return '';
 return t.pieces.map((p,i)=>{
  const h=t.clues[i],left=i%2===0,x=left?130:1050;
  const count=left?Math.ceil(t.pieces.length/2):Math.floor(t.pieces.length/2);
  const y=365+(Math.floor(i/2)-(count-1)/2)*222;
  const placed=t.placed.some(v=>inside(h,v)),[body,rim]=colors[i];
  const w=p.turn%2?p.h:p.w,d=p.turn%2?p.w:p.h;
  const s=Math.min(42,99/d,164/w);
  const art=repeat(w*d,j=>box((j%w-w/2)*s,(Math.floor(j/w)-d/2)*s,s,s,3,body,rim,3))+
   dot(0,0,21,sky)+flag(0,0,p.turn,p.flip);
  const controls=editable&&!placed?['spin','flip'].map((op,k)=>
   action(op+'-'+i, keyCap(k?51:-51,68,86,59,g(0,0,k?flipIcon():icons.rotate,1.15),
    t.hint===2&&guide&&inside(h,guide)&&(k?p.flip:p.turn!==0),sky,'#147598'),k?'うらがえす':'まわす')).join(''):'';
  return g(x,y,g(0,-20,art)+controls,1,0,`opacity="${placed?.36:1}"`)
 }).join('')
}
function rectAction(act){
 if(q.mode==='judge'&&act.startsWith('judge-')){
  if(q.phase==='answer'){
   if(act==='judge-'+q.correct)win();else wrong(act)
  }
  return true
 }
 if(!q.pieces||!(/^(spin|flip)-/.test(act)))return false;
 const [op,id]=act.split('-'),p=q.pieces[id];
 if(q.phase!=='answer'||q.placed.some(v=>inside(q.clues[id],v)))return true;
 if(op==='spin')p.turn=(p.turn+1)%4;
 else{p.flip=!p.flip;p.turn=(4-p.turn)%4}
 nextMove();return true
}
function rectClue(t,h,i,guide){
 const [body,rim]=colors[i],marked=t.pieces||h.mate;
 const circle=marked?dot(0,0,53,body,rim,6):'';
 const value=h.missing&&!locked&&!t.hint?question(0,0,1.12,'#314169'):
  h.dark!=null?box(-59,-32,118,64,16,'#6686a6')+
   dot(-29,0,26,'#243652')+numeral(h.dark,-29,0,1,sky)+dot(29,0,26,sky)+numeral(h.value-h.dark,29,0,1,'#243652'):
  h.star?path(starShape(34),'#365386'):numeral(h.value,0,0,marked?1.84:2.34,'#283951',6.8);
 const mate=h.mate?dot(X+(h.mate.c+.5)*S,Y+(h.mate.r+.5)*S,24,body,rim,7):'';
 const light=guide&&inside(h,guide)?group('pulse',dot(0,0,62,'#fff7af','#ffae27',8)):'';
 const badge=t.pieces?dot(38,-36,23,sky,rim,3)+flag(38,-36):'';
 return mate+g(X+(h.c+.5)*S,Y+(h.r+.5)*S,light+circle+value+badge,1,0,
  `class="clue" data-value="${h.value}"`)
}
const between=(a,b)=>rectangle(a.r,a.c,b.r,b.c);
const inside=(h,p)=>!!(atCell(h.r,h.c)&p.mask);
const darkCount=p=>cellsOf(p).filter(({r,c})=>(r+c)%2===0).length;
function priority(t){
 const open=t.clues.filter(h=>!t.placed.some(p=>inside(h,p)));
 if(t.mode==='biggest'&&!t.placed.length)return open.filter(h=>h.value===Math.max(...open.map(v=>v.value)));
 if(t.mode!=='fewest')return open;
 const counts=open.map(h=>shapes.filter(p=>area(p)===h.value&&inside(h,p)&&
  !t.placed.some(a=>a.mask&p.mask)&&open.every(v=>v===h||!inside(v,p))).length);
 return open.filter((h,i)=>counts[i]===Math.min(...counts))
}
function valid(p){
 if(q.placed.some(v=>v.mask&p.mask))return false;
 const hints=q.clues.filter(h=>inside(h,p));
 if(hints.length!==1)return false;
 const h=hints[0],i=q.clues.indexOf(h);
 if(h.dark!=null&&darkCount(p)!==h.dark)return false;
 if(q.fixed&&q.placed.some(v=>!q.fixed.includes(v.mask)&&
  Math.abs(v.r2-v.r1-(v.c2-v.c1))===Math.abs(p.r2-p.r1-(p.c2-p.c1))))return false;
 if(['biggest','fewest'].includes(q.mode)&&!priority(q).includes(h))return false;
 if(area(p)!==(h.star?q.starArea:h.value)||!aligned(q.pieces?.[i],p))return false;
 return q.clues.every(a=>!a.mate||inside(a.mate,p)===(a===h))
}
function color(t,p){
 return colors[t.clues.findIndex(h=>inside(h,p))]
}
function outline(p,[fill,stroke],fixed){
 return box(X+p.c1*S+8,Y+p.r1*S+8,(p.c2-p.c1+1)*S-16,(p.r2-p.r1+1)*S-16,
  11,fill,stroke,8,`class="${fixed?'rect':'draft'}" fill-opacity="${fixed ? .78 : .48}"`)
}
// 数字と面積が合う別の四角も置ける。先へ進めないときはまず外す四角を示す。
function shikakuGuide(t){
 const parts=layouts[t.layout];
 const blocked=t.placed.find(p=>!parts.some(v=>v.mask===p.mask));
 if(!blocked&&['biggest','fewest'].includes(t.mode))return parts.find(p=>priority(t).some(h=>inside(h,p)));
 return blocked||parts.find(p=>!t.placed.some(v=>v.mask===p.mask))
}
function shikakuBoard(t,editable=false){
 const frame=box(X-26,Y-12,size+52,size+52,27,'#0a9c93')+
  box(X-26,Y-24,size+52,size+54,26,'#ed9822','#cc791b',5)+
  box(X-25,Y-26,size+50,size+47,25,'#ffce37')+
  line(`M${X-15} ${Y+13}V${Y-3}Q${X-15} ${Y-16} ${X} ${Y-16}H${X+size}`,'#fff39a',6)+
  box(X-3,Y-3,size+6,size+6,7,'#fffdf5','#cd871e',6);
 const checker=t.mode==='checker'?repeat(16,i=>(i%4+Math.floor(i/4))%2?'':box(X+i%4*S,Y+Math.floor(i/4)*S,S,S,0,'#35445e')):'';
 const grid=repeat(3,i=>{
  const v=(i+1)*S;
  return line(`M${X+v} ${Y}v${size}M${X} ${Y+v}h${size}`,'#b7c7c3',3.2)
 });
 const placed=t.placed.map(p=>outline(p,color(t,p),true)).join('');
 const guide=editable&&t.hint?shikakuGuide(t):null;
 const mark=guide&&t.hint===2?group('pulse',outline(guide,['none','#ff8d19'],false),'stroke-dasharray="18 15"'):'';
 const numbers=t.clues.map((h,i)=>rectClue(t,h,i,guide)).join('');
 let tools=rectTools(t,editable,guide);
 if(t.mode==='judge'&&(editable||locked))tools+=[true,false].map(ok=>action('judge-'+ok,
  keyCap(ok?1038:142,378,180,155,ok?dot(0,0,43,'none','#139a75',14):
   line('M-40-40L40 40M-40 40L40-40','#e44456',14),(locked||t.hint===2)&&ok===t.correct),
  ok?'あっている':'ちがう')).join('');
 const help=(t.links||[]).map(([x,y])=>dot(X+x*S,Y+y*S,10,'#42bdb7',sky,3)).join('');
 const label=t.instruction?words(CX,26,t.instruction,28,'#063e55'):'';
 const cells=editable&&t.mode!=='judge'?repeat(16,i=>{
  const r=Math.floor(i/N),c=i%N,h=t.clues.find(h=>h.r===r&&h.c===c);
  const filled=t.placed.some(p=>p.mask&(1<<i));
  return box(X+c*S,Y+r*S,S,S,0,'transparent',null,0,
   `class="cell${filled?' filled':''}" data-r="${r}" data-c="${c}" role="button" tabindex="0" aria-pressed="${filled}" aria-label="${r+1}行${c+1}列${h?'、'+h.value:''}"`)
 }):'';
 return label+tools+frame+checker+grid+(t.mode==='judge'?placed+help:help+placed)+mark+'<g id="returning"></g><g id="preview"></g>'+numbers+cells+spark(X+size+9,Y-12,20)
}
function shikakuPreview(){
 const parts=layouts[layoutPools[4][0]];
 const clues=parts.map(p=>({r:p.r1,c:p.c1,value:area(p)}));
 return g(-CX*.52,11,shikakuBoard({clues,placed:parts.slice(0,3)}),.52)
}
function preview(p){
 $('#preview').innerHTML=outline(p,valid(p)?color(q,p):['#ffe88a','#ffb420'],false)
}
function remove(p){
 if(q.fixed?.includes(p.mask))return;
 q.placed=q.placed.filter(v=>v!==p);
 q.hint=null;tone(523,0,.14,.04);save();drawPuzzle()
}
function submit(p){
 state.session.touched=true;
 if(!valid(p)){
  wrong(bounds(p));
  $('#returning').innerHTML=group('zuReturn',group('zuRetry',outline(p,['#ffe7a3','#ffb533'],false)));
  clearTimeout(timers.reset);
  timers.reset=setTimeout(()=>{$('#returning').innerHTML=''},490);
  return
 }
 q.placed.push(p);q.hint=null;
 if(q.placed.reduce((m,v)=>m|v.mask,0)===0xffff)return win();
 if(!q.placed.includes(shikakuGuide(q)))guideLast(q.clues.length-q.placed.length);
 tone(659,0,.2);save();drawPuzzle()
}
function position(e){
 const pt=coord(e),x=pt.x-X,y=pt.y-HEADER-Y;
 const index=v=>Math.min(N-1,Math.max(0,Math.floor(v/S)));
 return {x,y,r:index(y),c:index(x),outside:x<0||x>size||y<0||y>size}
}
// 盤面だけで捕捉する。共通バーや他の型のドラッグには参加しない。
function shikakuIdle(){
 showChoices(680);
 let stroke=null,firstCorner=null;
 const existingAt=a=>q.placed.find(p=>p.mask&atCell(a.r,a.c));
 function clearInput(){
  stroke=firstCorner=null;
  const node=$('#preview');if(node)node.innerHTML=''
 }
 function down(e){
  if(locked||q.phase!=='answer'||stroke||drag||e.button!==0||e.isPrimary===false||!e.target.closest('.cell'))return;
  e.preventDefault();clearInput();
  const a=position(e);
  stroke={id:e.pointerId,a,existing:existingAt(a),moved:false};
  world.setPointerCapture(e.pointerId);
  if(!stroke.existing)preview(between(a,a))
 }
 function move(e){
  if(stroke?.id!==e.pointerId)return;
  const {a,existing}=stroke,b=position(e);
  if(dist(a,b)>22)stroke.moved=true;
  if(existing)return;
  if(b.outside)$('#preview').innerHTML='';
  else preview(between(a,b))
 }
 function up(e){
  if(stroke?.id!==e.pointerId)return;
  const {a,existing,moved}=stroke,b=position(e);
  clearInput();
  if(b.outside)return;
  if(existing){
   if(!moved&&dist(a,b)<=22)remove(existing)
  }else submit(between(a,b))
 }
 function release(e){if(stroke?.id===e.pointerId)clearInput()}
 function keyboard(e){
  const el=e.target.closest('.cell');
  if(!el||stroke||locked||q.phase!=='answer')return;
  if(e.type==='keydown'){
   if(e.repeat||!['Enter',' '].includes(e.key))return;
   e.preventDefault()
  }else if(e.detail!==0)return;
  const b={r:+el.dataset.r,c:+el.dataset.c},a=firstCorner;
  clearInput();
  if(a)submit(between(a,b));
  else if(existingAt(b))remove(existingAt(b));
  else{firstCorner=b;preview(between(b,b))}
  if(!locked)scene.querySelector(`.cell[data-r="${b.r}"][data-c="${b.c}"]`)?.focus()
 }
 const events={pointerdown:down,pointermove:move,pointerup:up,pointercancel:release,
  lostpointercapture:release,click:keyboard,keydown:keyboard};
 for(const [type,fn] of Object.entries(events))world.addEventListener(type,fn);
 window.addEventListener('blur',clearInput);
 return ()=>{
  clearInput();
  for(const [type,fn] of Object.entries(events))world.removeEventListener(type,fn);
  window.removeEventListener('blur',clearInput)
 }
}
function shikakuBridge(t){
 if(!Array.isArray(t?.placed)||!t.placed.length||!Array.isArray(t.clues))return '';
 // 枠と市松模様だけを残し、別解も実際に囲んだ順と色で重ねる。
 const board=shikakuBoard({mode:t.mode==='checker'?'checker':null,clues:[],placed:[]});
 const gap=Math.min(195,780/Math.max(1,t.placed.length-1));
 const parts=t.placed.map((p,i)=>{
  const piece=p.mask?p:rectangle(p.r1,p.c1,p.r2,p.c2),paint=color(t,piece);
  return paint?group('bridgePop',outline(piece,paint,true),`style="--start:.82;--delay:${Math.round(i*gap)}ms"`):''
 }).join('');
 const stars=[[.32,.42],[3.68,.72],[1.44,1.65],[2.54,2.45],[.46,3.48],[3.61,3.71]].map(([x,y],i)=>
  g(X+x*S,Y+y*S,group('bridgeFlash',spark(0,0,i%2?32:25)+spark(27,-20,11,sun),
   `style="--delay:${700+i*40}ms"`))).join('');
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+belowBar(board+parts+stars))
}

registerType('shikaku',{
 title:'しかくわけ',name:'四角分け',preview:shikakuPreview,
 field:'#23c2b5',bar:'#078f91',spec,generate:makeShikaku,levelFor,action:rectAction,
 draw:t=>belowBar(shikakuBoard(t,t.phase==='answer'&&!locked)),bridge:shikakuBridge,answer:submit,
 hint:hintStage,idle:shikakuIdle,points:[[CX,HEADER+382]],
 describe(t){
  // サンプルの青・桃・緑・紫・黄に対応する図鑑の tiles の色番号。
  const colors=[3,2,0,4,5,1].slice(0,t.clues.length);
  return {part:'shape',kind:'star',number:t.clues.length,colors,color:colors[0],layout:t.layout}
 }
});
}
