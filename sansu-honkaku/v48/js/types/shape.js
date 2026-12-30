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

function part(points,id,turn,c){
 let x=0,y=0,area=0;
 points.forEach(([u,v],i)=>{let [a,b]=points[(i+1)%points.length],s=u*b-v*a;x+=(u+a)*s;y+=(v+b)*s;area+=s});
 x/=3*area;y/=3*area;
 const poly=points.map(([u,v])=>[u-x,v-y]);
 return {id,x,y,poly,turn,c,slot:null}
}

// 連結した影は中央の帯と上下の突起で構成。左から数えた突起の位置を持つ。
const arms={
 gate:[0,6,0,6],pinwheel:[0,4,2,6],fork:[0,4,0,6],hook:[2,6,0,6],
 tower:[0,6,2,4],crownPair:[2,4,0,6]
};
const advancedStages=[
 ['combine',{}],['overlap',{cover:[108,120,132,144,156]}],
 ['divide',{cover:[70,84,98,112,126]}],['crop',{cover:[86,96,106,116,126]}],
 ['lookalike',{decoys:3}],['tips',{}],['reverse',{}],
 ['corners',{cover:[110,120,130,140,150]}],['landmark',{decoys:3}],['balance',{}]
].map(([mode,opt])=>[mode,{count:[11,12,12,13,14],turns:[6,7,8,9,10],decoys:2,...opt}]);
const shapeStages=zukeiTable([
 ['same',  {count:[3,3,4,4,4]}],
 ['symmetry',{count:[4,4,5,5,6]}],
 ['turn',  {count:[4,5,5,6,6],turns:[1,2,2,3,4]}],
 ['join',  {count:[6,6,7,7,8],turns:[2,3,3,4,5],cover:[0,0,50,72,94]}],
 ['mirrorjoin',{count:[6,7,7,8,8],turns:[3,3,4,4,5],cover:[0,25,50,72,94]}],
 ['deepjoin',{count:[7,8,8,9,9],turns:[3,4,4,5,6],cover:[25,50,72,94,110]}],
 ['decoy', {count:[7,8,8,9,10],turns:[3,4,4,5,6],cover:[25,50,72,94,110],decoys:1}],
 ['mono',  {count:[8,8,9,9,10],turns:[4,4,5,5,6],cover:[50,72,94,110,128],decoys:1}],
 ['grand', {count:[9,9,10,10,11],turns:[4,5,5,6,7],cover:[72,94,110,128,128],decoys:[1,1,1,2,2]}],
 ['master',{count:[10,10,11,11,12],turns:[5,5,6,7,8],cover:[94,110,128,128,146],decoys:2}],
 ...advancedStages
]);

function shapeSpec(lv,st){
 return {...shapeStages(lv,st),format:'silhouette'}
}
function shapeLevel(lv,src){
 if(!src||src.kind==='house')return lv;
 // 旧版の王冠・ドレス・星も、単体と連結の区別を引き継ぐ。
 if(['crown','dress','star'].includes(src.kind))return src.joined?5:Math.min(lv,4);
 if(arms[src.kind])return src.level??nearestLevel(lv,l=>l>=11&&
  (l!==19||['fork','hook'].includes(src.kind))&&(l!==20||!['fork','hook'].includes(src.kind)));
 return src.level
}

// 各辺は方眼の辺か対角線。分割を変えても外周は変わらない。
function shapeCut(kind,n,flip=false){
 const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
 const halves=(x,y,w)=>[[[x,y],[x+w,y],[x,y+w]],[[x+w,y],[x+w,y+w],[x,y+w]]];
 // 反転する問題には、回すだけでは裏表が合わない台形を入れる。
 const slant=(x,y)=>[[[x,y],[x+3,y],[x+1,y+2],[x,y+2]],[[x+3,y],[x+4,y],[x+4,y+2],[x+1,y+2]]];
 function split(x,y,w,h,k){
  if(!Number.isInteger(k)||k<1||w<1||h<1)throw Error('図形の分割数を確認してください');
  if(k===1)return [rect(x,y,w,h)];
  if(k===2&&w===h)return halves(x,y,w);
  if(k<=4&&w>=4&&w%2===0){
   const widths={2:[w/2,w/2],3:[1,w-2,1],4:[1,w/2-1,w/2-1,1]}[k];
   return widths.map(a=>{const p=rect(x,y,a,h);x+=a;return p})
  }
  // 長辺を方眼上で二分し、面積に比例して枚数を割り振る。
  const long=Math.max(w,h),a=Math.floor(long/2),m=Math.round(k*a/long);
  if(m<1||m>=k)throw Error('図形をこれ以上分割できません');
  return w>=h?[...split(x,y,a,h,m),...split(x+a,y,w-a,h,k-m)]:
   [...split(x,y,w,a,m),...split(x,y+a,w,h-a,k-m)]
 }
 if(arms[kind]){
  // 中央に鏡像の台形、左右に三角形。突起の分割で枚数を増やす。
  const cut=[...halves(0,2,2),...slant(2,2),...halves(6,2,2)];
  arms[kind].forEach((x,i)=>{
   const y=i<2?0:4;
   if(i===0){
    // 小さな直角三角形と五角形。中央の三角形と辺の比が同じで、大きさが異なる。
    cut.push([[x,y],[x+1,y],[x,y+1]],[[x+1,y],[x+2,y],[x+2,y+2],[x,y+2],[x,y+1]])
   }else cut.push(...(i<n-10?halves(x,y,2):[rect(x,y,2,2)]))
  });
  return cut
 }
 switch(kind){
  case 'square':return n===2?halves(0,0,4):n>4?split(0,0,4,4,n):
   [rect(0,0,2,4),rect(2,0,2,2),...(n===3?[rect(2,2,2,2)]:halves(2,2,2))];
  case 'rectangle':return n>4?split(0,0,6,4,n):
   [...halves(0,0,4),...(n===3?[rect(4,0,2,4)]:[rect(4,0,1,4),rect(5,0,1,4)])];
  case 'pentagon':return [[[0,2],[2,0],[2,2]],[[2,0],[4,2],[2,2]],...split(0,2,4,3,n-2)];
  case 'trapezoid':return [[[0,3],[3,0],[3,3]],[[7,0],[10,3],[7,3]],...split(3,0,4,3,n-2)];
  case 'cross':return [rect(2,0,2,2),rect(2,4,2,2),
   ...(flip?[...slant(0,2),...split(4,2,2,2,n-4)]:split(0,2,6,2,n-2))];
  case 'wide':case 'narrow':{
   // 2枚の台形は同じ向きの斜辺を持ち、短辺方向には収まらない。
   const w=kind==='wide'?8:6,h=w/2,a=h+1,b=h-1;
   return [[[0,0],[a,0],[b,2],[0,2]],[[a,0],[w,0],[w,2],[b,2]],...split(0,2,w,h-2,n-2)]
  }
  case 'tee':return [...split(0,0,8,2,n-(flip?5:4)),...halves(2,2,2),rect(4,2,2,2),
   ...(flip?slant(2,4):[rect(2,4,4,2)])];
  case 'steps':return [...halves(0,0,2),...(flip?slant(2,0):[rect(2,0,4,2)]),
   ...split(2,2,6,2,n-(flip?5:4)),rect(4,4,2,2)]
 }
}

const polygonLevels={trapezoid:5,parallelogram:5,hexagon:8,octagon:13};
// 中央に相似なピースを残し、対応する辺を結んだ帯を等分する。
// 正多角形の頂点と継ぎ目は、判定を終えるまで丸めない。
function polygonPieces(kind,n,radius){
 const regular=sides=>seq(sides,i=>{
  const a=2*pi*(i+.5)/sides;
  return [Math.sin(a)*5,-Math.cos(a)*5]
 });
 const vertices=kind==='trapezoid'?[[-2.6,-3],[2.6,-3],[5,3],[-5,3]]:
  kind==='parallelogram'?[[-2.8,-3],[5,-3],[2.8,3],[-5,3]]:regular(kind==='hexagon'?6:8);
 const unit=radius/Math.max(...vertices.map(([x,y])=>Math.hypot(x,y)));
 const contour=vertices.map(([x,y])=>[x*unit,y*unit]);
 const inner=([x,y])=>[x*.46,y*.46];
 const polygons=[contour.map(inner)];
 const sides=contour.length;
 contour.forEach((a,i)=>{
  const b=contour[(i+1)%sides],m=Math.floor((n-1)/sides)+Number(i<(n-1)%sides);
  const at=j=>a.map((v,k)=>v+(b[k]-v)*j/m);
  for(let j=0;j<m;j++){
   const u=at(j),v=at(j+1);
   polygons.push([u,v,inner(v),inner(u)])
  }
 });
 return {unit,polygons,contour}
}
function shapePieces(kind,n,flip=false,paired=false,radius=190){
 if(polygonLevels[kind]&&n>=5)return polygonPieces(kind,n,radius);
 const cut=shapeCut(kind,n,flip),pts=cut.flat(),w=Math.max(...pts.map(p=>p[0])),h=Math.max(...pts.map(p=>p[1]));
 const cx=paired?w+1:w/2;
 const unit=Math.floor(radius/Math.max(...pts.map(([x,y])=>Math.hypot(x-cx,y-h/2))));
 const scale=([x,y])=>[(x-cx)*unit,(y-h/2)*unit];
 return {unit,polygons:cut.map(a=>a.map(scale)),contour:silhouetteOutline(cut).map(scale)}
}
function flipTile(p){
 p.poly=p.poly.map(([x,y])=>[-x,y]);p.turn=(8-p.turn)%8
}
function canAlign(p,t,q){
 const turns=q.unit?(q.spin?[0,2,4,6]:[0]):seq(8,i=>i);
 return turns.some(turn=>fits({...p,turn},t)||q.flip&&fits({...p,turn,poly:p.poly.map(([x,y])=>[-x,y])},t))
}
function shapeDecoys(count,goals,unit,color){
 const candidates=[
  [[0,0],[2,0],[2,1],[0,1]],[[0,0],[3,0],[3,1],[0,1]],
  [[0,0],[2,0],[2,2],[0,2]],[[0,0],[2,0],[0,2]],
  [[0,0],[2,0],[1,1],[0,1]],[[0,0],[3,0],[2,1],[0,1]],
  [[0,0],[2,0],[2,1],[1,2],[0,2]],[[0,0],[2,0],[3,1],[1,1]]
 ];
 const decoys=[];
 for(const poly of shuffle(candidates)){
  const p=part(poly.map(([x,y])=>[x*unit,y*unit]),-1-decoys.length,0,color(goals.length+decoys.length));
  if(goals.some(g=>canAlign(p,g,{unit,spin:true,flip:true})))continue;
  decoys.push(p);
  if(decoys.length===count)break
 }
 return decoys
}
function makeShape(cfg,src){
 const {mode,st,cover,decoys=0}=cfg,joined=cfg.lv>=4,flip=cfg.lv>10||mode==='mirrorjoin'||mode==='master',spin=cfg.lv>=3;
 const symmetry=['pentagon','cross'],large=['tee','steps'];
 const original=mode==='balance'?['gate','pinwheel','tower','crownPair']:
  mode==='landmark'?['fork','hook']:mode==='tips'?['gate','pinwheel','fork','hook']:
  cfg.lv>10?Object.keys(arms):{same:['square','rectangle'],symmetry,turn:st<=2?['square',...symmetry]:symmetry,
  mono:[...symmetry,...large],grand:large,master:large}[mode]||[...large,'cross'];
 const additions=Object.keys(polygonLevels).filter(k=>cfg.lv>=polygonLevels[k]&&mode!=='tips'&&
   !(mode==='balance'&&k==='parallelogram'));
 const kinds=[...original,...additions];
 const fresh=kinds.filter(k=>!sessionParts().some(p=>p.kind===k));
 const replay=kinds.includes(src?.kind)||mode==='turn'&&src?.kind==='square';
 const diagonal=mode==='turn'&&st===1&&!sessionParts().some(p=>p.number===2);
 const kind=replay?src.kind:diagonal?'square':pick(fresh.length?fresh:kinds);
 // Lv3 の最初は、直角三角形2枚で作る正方形を2つ並べ、計4枚で埋める。
 const paired=mode==='turn'&&kind==='square'&&cfg.count===4,n=paired?2:cfg.lv>=11&&replay?(src.number??cfg.count):cfg.count;
 const {polygons,unit,contour}=shapePieces(kind,n,flip,paired,cfg.lv>=6?205:190);
 const cs=shuffle([0,1,2,3,4,5]);
 if(cs[0]===src?.colors?.[0])cs.push(cs.shift());
 const color=i=>cs[mode==='mono'?0:i%cs.length];
 const goals=polygons.map((a,i)=>part(a,i,0,color(i)));
 const offset=paired?6*unit:0;
 const second=paired?goals.map(p=>({...p,id:p.id+n,x:p.x+offset,c:color(p.id+n)})):[];
 const parts=goals.concat(second).map(p=>({...p}));
 if(flip){
  const asymmetric=parts.filter(p=>!canAlign({...p,poly:p.poly.map(([x,y])=>[-x,y])},p,{unit,spin}));
  if(asymmetric.length)flipTile(pick(asymmetric))
 }
 if(spin){
  // 90度回して形が変わるものを優先する。
  const movable=shuffle(parts.filter(p=>!fits({...p,turn:2},p)));
  const turns=movable.concat(parts.filter(p=>!movable.includes(p)));
  for(const p of turns.slice(0,cfg.turns))p.turn=pick([2,6])
 }
 const extra={precise:!!polygonLevels[kind]};
 if(mode==='tips'){
  // 位置合わせの目印。合同なピースの交換も、通常どおり許す。
  for(const p of parts)if(Math.abs(p.y)>unit){
   const top=p.y<0?0:2;
   p.tip=1+top+Number(p.x/unit+4>=arms[kind][top+1])
  }
 }
 if(mode==='landmark'){
  // 頂点番号を使えば、回転・反転しても同じ角を追跡できる。
  const p=pick(parts.filter(p=>p.id===2||p.id===3));
  p.mark=0;extra.marked=p.id
 }
 if(decoys){
  const spares=shapeDecoys(decoys,goals,unit,color);
  if(cfg.lv>10){
   if(!extra.precise&&['lookalike','landmark'].includes(mode)){
    const near=part([[0,0],[3,0],[2,1],[0,1]].map(([x,y])=>[x*unit,y*unit]),-1,0,color(n));
    const same=spares.findIndex(p=>canAlign(p,near,{unit,spin,flip}));
    if(same>0){spares[same]=spares[0];spares[same].id=-1-same}
    spares[0]=near;
    if(spares[1].poly.length===4)flipTile(spares[1]);
    flipTile(near)
   }
   spares.forEach(p=>p.turn=pick([2,4,6]));
  }
  if(extra.precise){
   // 見た目の近いおとり。中心ピースとは縦横比が違う。
   const near=part(polygons[0].map(([x,y])=>[x*.84,y]),-1,0,color(n));
   if(!goals.some(t=>canAlign(near,t,{unit,spin,flip})))spares[0]=near
  }
  parts.push(...spares)
 }
 if(mode==='reverse'){
  extra.quiz=shuffle([kind,...shuffle(kinds.filter(k=>k!==kind)).slice(0,st<3?2:3)]);
  extra.reflect=pick([true,false])
 }
 const order=shuffle(parts);
 if(order.map(p=>p.id).join()===src?.order)order.push(order.shift());
 const instruction={combine:'ちがう おおきさを くみあわせよう',overlap:'かさなった かげの したは どんな かたち？',
  divide:'ふたつに みえる かげを つなごう',crop:'かくれた ２かしょを かんがえよう',
  lookalike:'にている おとりに ちゅうい',tips:'でっぱりを ひとつずつ あわせよう',
  reverse:'もとの むきで かげを うめよう',corners:'はしの かどを てがかりに しよう',
  landmark:'★の かどは まわす？　うらがえす？',
  balance:kind==='pinwheel'?'180° まわすと おなじ かげ':'さゆうが かがみうつしの かげ'}[mode]??(flip?'タッチで まわす　ボタンで うらがえす':
  spin?'タッチで まわして あわせよう':'かげに あわせよう');
 return {format:'silhouette',kind,mode,n,parts:order,goals,second,offset,unit,contour,joined,spin,flip,cover,instruction,...extra}
}

// turn は中断データと同じ45度単位。新しい問題は2ずつ進める。
function rotatePoly(poly,turn){
 const a=turn*pi/4;
 return poly.map(([x,y])=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)])
}
function fits(p,t){
 return p.poly.length===t.poly.length&&rotatePoly(p.poly,p.turn).every(([x,y])=>t.poly.some(([a,b])=>Math.hypot(x-a,y-b)<.05))
}
function poly(p,f,k,w,attr=''){return `<polygon points="${p.poly.join(' ')}" ${paint(f,k,w)} ${attr}/>`}

// 1マスを中心から4つの三角形に分け、各領域をビット集合で表す。
// 方眼と対角線だけで切っているので、各三角形は必ず丸ごと内側か外側になる。
// 配置候補は問題ごとに再計算できる。保存するのは配置番号だけ。
const shapeBoards=new WeakMap();
function shapeBoard(t){
 if(shapeBoards.has(t))return shapeBoards.get(t);
 const {unit}=t,goals=t.second?.length?t.goals.concat(t.second):t.goals;
 const points=goals.flatMap(p=>p.poly.map(([x,y])=>[p.x+x,p.y+y]));
 const w=Math.round(2*Math.max(...points.map(p=>p[0]))/unit);
 const h=Math.round(2*Math.max(...points.map(p=>p[1]))/unit);
 function mask(poly){
  let bits=0n;
  const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]);
  for(let y=Math.min(...ys);y<Math.max(...ys);y++)for(let x=Math.min(...xs);x<Math.max(...xs);x++){
   for(const [i,dx,dy] of [[0,.5,.25],[1,.75,.5],[2,.5,.75],[3,.25,.5]]){
    const sides=poly.map(([a,b],j)=>{
     const [c,d]=poly[(j+1)%poly.length];
     return (c-a)*(y+dy-b)-(d-b)*(x+dx-a)
    });
    if(sides.every(s=>s>0)||sides.every(s=>s<0))bits|=1n<<BigInt(4*(y*w+x)+i)
   }
  }
  return bits
 }
 const regions=goals.slice(),masks=goals.map(p=>mask(p.poly.map(([x,y])=>
  [Math.round((x+p.x)/unit+w/2),Math.round((y+p.y)/unit+h/2)])));
 const full=masks.reduce((a,b)=>a|b,0n);
 // 元の分割をまたぐ置き方も列挙する。合同なピースに同じ候補が得られる。
 const options=goals.map(p=>{
  const ids=new Set();
  for(const reflected of t.flip?[false,true]:[false])for(const turn of t.spin?[0,2,4,6]:[0]){
   const pts=rotatePoly(p.poly,turn).map(([x,y])=>[(reflected?-x:x)/unit,y/unit]);
   const x0=Math.min(...pts.map(v=>v[0])),y0=Math.min(...pts.map(v=>v[1]));
   const a=pts.map(([x,y])=>[Math.round(x-x0),Math.round(y-y0)]);
   const dx=Math.max(...a.map(v=>v[0])),dy=Math.max(...a.map(v=>v[1]));
   if(dx>w||dy>h)continue;
   const origin=mask(a);
   for(let r=0;r<=h-dy;r++)for(let c=0;c<=w-dx;c++){
    const bits=origin<<BigInt(4*(r*w+c));
    if(!bits||(bits&full)!==bits)continue;
    let id=masks.indexOf(bits);
    if(id<0){
     id=regions.length;masks.push(bits);
     regions.push(part(a.map(([x,y])=>[(x+c-w/2)*unit,(y+r-h/2)*unit]),id,0,p.c))
    }
    ids.add(id)
   }
  }
  return [...ids]
 });
 // 左上から最初の空き三角形を埋める配置だけを調べる。配置番号は保存時と同じ順序。
 const eligible=Array(masks.length).fill(0),byFirst=new Map();
 options.forEach((ids,i)=>{for(const id of ids)eligible[id]|=1<<i});
 masks.forEach((bits,id)=>{
  const first=bits&-bits;
  if(!byFirst.has(first))byFirst.set(first,[]);
  byFirst.get(first).push(id)
 });
 const board={regions,masks,full,options,eligible,byFirst};
 shapeBoards.set(t,board);return board
}
// 方眼の対角線で表せない辺は、分割した領域の実頂点で合同判定する。
function slots(t=q){return t.unit&&!t.precise?shapeBoard(t).regions:t.goals||t.parts.filter(p=>p.id>=0)}
function covered(t){
 const {masks}=shapeBoard(t);
 return t.parts.reduce((bits,p)=>p.slot===null?bits:bits|masks[p.slot],0n)
}
function openSlots(p,guide=false){
 if(p.id<0)return [];
 const matches=t=>guide?canAlign(p,t,q):fits(p,t);
 if(!q.unit||q.precise)return slots().filter(t=>!q.parts.some(a=>a.slot===t.id)&&matches(t));
 const {regions,masks,full,options,eligible,byFirst}=shapeBoard(q),used=covered(q);
 // 残りのピースで埋め切れる配置だけに吸着し、ヒントも同じ条件で探す。
 let rest=0;
 for(const a of q.parts)if(a.id>=0&&a!==p&&a.slot===null)rest|=1<<a.id;
 const failed=[];
 function fill(left,empty){
  if(!left)return empty===0n;
  const seen=failed[left]??=new Set();
  if(seen.has(empty))return false;
  for(const id of byFirst.get(empty&-empty)||[]){
   const pieces=eligible[id]&left,bits=masks[id];
   // 同じ位置に置けるものは合同なので、どの1枚を使っても残りの解は同じ。
   if(pieces&&(bits&empty)===bits&&fill(left^(pieces&-pieces),empty^bits))return true
  }
  seen.add(empty);return false
 }
 return options[p.id].filter(id=>!(used&masks[id])&&matches(regions[id])&&fill(rest,full^(used|masks[id]))).map(id=>regions[id])
}
const SHAPE_SCALE=1.405;

function target(t){return {x:CX+t.x*SHAPE_SCALE,y:CY+t.y*SHAPE_SCALE}}
function disk(){
 return dot(0,6,305,'#e7c456')+dot(0,0,305,'#fff394')+
  line('M-266 -77 A277 277 0 0 1 -108 -255','#fffcdc',7)+dot(-86,-264,4,'#fffcdc')
}
function shadow(objects,contour){
 if(contour)return path('M'+contour.join('L')+'Z','#151728');
 // 旧版の中断データには外周がないため、全領域を一度に塗る。
 return path(objects.map(t=>'M'+t.poly.map(([x,y])=>[x+t.x,y+t.y]).join('L')+'Z').join(''),'#151728')
}
// In a two-point star piece the centroid can sit right next to the notch.
function tileFace(p){
 const a=p.poly;
 let [cx,cy]=a.length===6?a[0].map(v=>v*.27):[0,0];
 if(a.length===4&&a[0][1]===a[1][1]&&a[0][1]<-60){
  cy=11;
  const atY=(u,v)=>u[0]+(v[0]-u[0])*(cy-u[1])/(v[1]-u[1]);
  cx=(atY(a[0],a[3])+atY(a[1],a[2]))/2
 }
 // Keep both cheeks inside the tapered edges, including after rotation.
 const margin=Math.min(...a.map(([x,y],i)=>{
  const [u,v]=a[(i+1)%a.length],dx=u-x,dy=v-y;
  const t=Math.max(0,Math.min(1,((cx-x)*dx+(cy-y)*dy)/(dx*dx+dy*dy)));
  return Math.hypot(x+t*dx-cx,y+t*dy-cy)
 }));
 return eyes(cx,cy-2,Math.min(1.04,(margin-2)/28),p.id+1,13,'#ff9680')
}

function cornerStar(p){
 const [x,y]=p.poly[0];
 return g(x*.68,y*.68,path(starShape(12),sun,'#9e4820',2))
}
function tile(p,k=1,shineId=null){
 const [fill,edge]=tiles[p.c];
 const light=shineId===null?'':pieceLight(shineId,poly(p,sky));
 const face=(p.tip?g(0,0,dot(0,0,9,sky)+numeral(p.tip,0,0,.41,'#245482'),1,-p.turn*45):tileFace(p))+(p.mark===0?cornerStar(p):'');
 return g(0,0,g(0,3.6,poly(p,edge,edge,4))+poly(p,fill,edge,3.8)+poly(p,'none','#ffffff45',1.8)+face+light,k,p.turn*45)
}
function shapePreview(){
 const {polygons,contour}=shapePieces('square',3);
 const set=polygons.map((pts,i)=>part(pts,i,0,[1,2,0][i]));
 const pos=[[-131,70],[131,71],[138,361]];
 return g(0,212,disk()+g(0,0,shadow(set,contour),1.41),.453)+
  set.map((p,i)=>g(...pos[i],tile(p,.49),1,[-10,7,8][i])).join('')
}
// Each side has its own row height. Centre the rotated bounds, keeping the
// polygon centroid as the drag anchor and the snap point in the disk.
function shapeTray(i,n){
 const left=i%2===0,rows=left?Math.ceil(n/2):Math.floor(n/2),step=Math.min(365,744/rows);
 const cx=left?145:1035,cy=CY+(Math.floor(i/2)-(rows-1)/2)*step;
 const p=q.parts[i],points=rotatePoly(p.poly,p.turn);
 const xs=points.map(t=>t[0]),ys=points.map(t=>t[1]);
 const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const rotate=q.goals?q.spin||q.flip||q.level>=3:q.legacy>1||p.turn!==0;
 // 高レベルでは片側に最大9枚。操作ボタンを横に置いてピースの高さを確保する。
 if(rotate&&n>8){
  const k=Math.min(SHAPE_SCALE,(q.flip?134:202)/(x1-x0+10),(step-18)/(y1-y0+10));
  return {x:cx-(q.flip?17:25)-k*(x1+x0)/2,y:cy-k*(y1+y0)/2,cx,cy,step,k,rotate,compact:true}
 }
 const k=Math.min(SHAPE_SCALE,240/(x1-x0+10),(step-(q.flip?87:rotate?70:24))/(y1-y0+10));
 return {x:cx-k*(x1+x0)/2,y:cy+(q.flip?29:rotate?22:0)-k*(y1+y0)/2,cx,cy,step,k,rotate}
}
function shadowQuiz(t){
 const model=t.goals.map(p=>g(p.x,p.y,poly(p,tiles[p.c][0],sky,2))).join('');
 const prompt=t.reflect?'さゆうを うらがえした かげは どれ？':'みぎに 90° まわした かげは どれ？';
 return words(CX,104,prompt,34,sky)+g(CX,310,model,1.03)+
  t.quiz.map((kind,i)=>{
   const {contour}=shapePieces(kind,t.n,true,false,97);
   const art=t.reflect?group('',shadow([],contour),'transform="scale(-1 1)"'):g(0,0,shadow([],contour),1,90);
   return action('shadow-'+kind,keyCap(CX+(i-(t.quiz.length-1)/2)*277,654,246,230,art,
    t.errors>=2&&kind===t.kind),'かげ '+(i+1))
  }).join('')
}
function shadowClues(t){
 if(locked||t.errors)return '';
 const d=t.cover,u=t.unit*SHAPE_SCALE;
 const hide=(x,y,w,h)=>box(x-w/2,y-h/2,w,h,12,'#dbf6ff','#a9d3e8',3);
 let art='';
 switch(t.mode){
  case 'overlap':art=g(0,-45,shadow([],shapePieces('tee',8,true,false,200).contour),d/130,24,'opacity=".88"');break;
  case 'divide':art=hide(0,0,d,6.1*u);break;
  case 'crop':art=hide(-2*u,-u,d,d*1.4)+hide(2*u,u,d,d*1.4);break;
  case 'corners':art=hide(0,0,8*u+6,d)+hide(0,0,d*1.25,6*u+8);break;
  case 'landmark':{
   const p=t.goals[t.marked];
   art=g(p.x*SHAPE_SCALE,p.y*SHAPE_SCALE,cornerStar(p),SHAPE_SCALE);break
  }
  case 'tips':art=arms[t.kind].map((x,i)=>g((x-3)*u,(i<2?-2:2)*u,
   dot(0,0,18,sky)+numeral(i+1,0,0,.75,'#245482'))).join('');break;
  case 'balance':art=hide(2*u,0,4*u,6*u+4)+(t.kind==='pinwheel'?
   g(0,0,dot(0,0,28,sky)+icons.rotate):line('M0 -182V182','#ff8a25',6,'stroke-dasharray="12 10"'));break
 }
 return g(CX,CY,art,1,0,'pointer-events="none"')
}
function silhouette(){
 if(q.quiz)return shadowQuiz(q);
 const objects=slots();
 const outline=shadow(q.goals||objects,q.contour);
 let art=g(CX,CY,disk()+g(0,0,outline+(q.offset?g(q.offset,0,outline):''),SHAPE_SCALE));
 if(q.goals){
  if(arms[q.kind]||q.precise&&q.level>10)art+=shadowClues(q);
  else if(q.cover&&!locked&&!q.errors)art+=g(CX,CY-57,
   box(-226,-q.cover/2,452,q.cover,28,'#dbf6ff','#a9d3e8',4)+
   repeat(4,i=>spark(-153+102*i,0,13,'#7cbadc')),1,-14,'pointer-events="none"');
  art+=words(CX,92,q.instruction,29,sky)
 }
 const hint=q.hint!=null?q.parts[q.hint]:null;
 const guide=game().guide(q,hint);
 if(guide){
  const t=openSlots(guide,true)[0];
  if(t){
   const pos=target(t);
   art+=g(pos.x,pos.y,group('pulse',poly(t,q.errors>=2?tiles[guide.c][0]:'#fffde2',null,0,`opacity="${q.errors>=2?.79:.42}"`)),SHAPE_SCALE)
  }
 }
 q.parts.forEach((p,i)=>{
  if(p.slot!==null){
   const pos=target(objects.find(t=>t.id===p.slot));
   art+=g(pos.x,pos.y,count(tile(p,SHAPE_SCALE,i),q.unit?p.id:p.slot),1,0,`class="piece placed" data-index="${i}"`)
  }else{
   const a=tray(i,q.parts.length);
   const highlight=guide===p&&(hint===p||q.errors>=2);
   const ring=highlight?group('pulse',g(0,0,poly(p,'none','#ffde3d',9),a.k,p.turn*45)):'';
   const hit=box(a.cx-a.x-135,a.cy-a.y-a.step/2+3,270,a.step-6,20,'transparent');
   const rx=a.compact?(q.flip?-110:107):90,ry=a.compact?0:29-a.step/2;
   const rotate=a.rotate?g(a.cx-a.x+rx,a.cy-a.y+ry,dot(0,0,21,'#ecfaff')+icons.rotate):'';
   art+=g(a.x,a.y,hit+ring+tile(p,a.k,i)+rotate,1,0,`class="piece" data-piece="${i}" data-index="${i}"`)
   if(q.flip)art+=action('flip-'+i,a.compact?
    keyCap(a.cx+93,a.cy-4,80,62,g(0,-12,flipIcon())+words(0,15,'うらがえす',14),false,'#ecfaff','#559ac2'):
    keyCap(a.cx-41,a.cy-a.step/2+29,164,46,
    g(-57,0,flipIcon())+words(18,0,'うらがえす',21),false,'#ecfaff','#559ac2'),'ピースを裏返す')
  }
 });
 return art
}
function shapeAction(act){
 if(q.quiz&&act.startsWith('shadow-')){
  if(act.slice(7)===q.kind){q.quiz=null;q.hint=null;nextMove()}
  else wrong(act);
  return true
 }
 if(!q.flip||!act.startsWith('flip-'))return false;
 const p=q.parts[Number(act.slice(5))];
 if(p?.slot===null){flipTile(p);nextMove()}
 return true
}
function dropTile(i,p,moved){
 const part=q.parts[i];
 if(!moved){
  if(q.level>=3&&q.goals)part.turn=(part.turn+2)%8;
  else if(!q.unit&&(!q.goals||q.spin))part.turn=(part.turn+1)%8;
  else return;
  tone(587,0,.13,.05)
 }
 else{
  const available=openSlots(part).sort((a,b)=>dist(p,target(a))-dist(p,target(b)));
  if(available.length&&dist(p,target(available[0]))<106){
   part.slot=available[0].id;q.hint=null;tone(659);
   const remaining=q.parts.filter(a=>a.id>=0&&a.slot===null).length;
   if(q.unit&&!q.precise?covered(q)===shapeBoard(q).full:slots().every(t=>q.parts.some(a=>a.slot===t.id))){win();return}
   guideLast(remaining)
  }else if(dist(p,{x:CX,y:CY})<305){wrong(i);return}
 }
 save();drawPuzzle()
}

function shapeBridge(t){
 if(t?.format==='blocks')return modules.blocks?.bridge?.(t,true)??'';
 if(!Array.isArray(t?.parts)||!t.parts.some(p=>p?.slot!=null))return '';
 if(t.unit&&!t.precise&&!t.goals?.length)return '';
 const objects=slots(t);
 const pieces=t.parts.flatMap(p=>{
  if(p?.slot==null||!p.poly?.length||!tiles[p.c])return [];
  const slot=objects.find(a=>a.id===p.slot);
  return slot?[{...target(slot),p}]:[]
 });
 if(!pieces.length)return '';
 // 重なり順を変えず、跳ねる順番だけを完成位置から決める。
 const order=pieces.slice().sort((a,b)=>a.x-b.x),gap=630/Math.max(1,pieces.length-1);
 const art=pieces.map(piece=>{
  const {x,y,p}=piece,delay=240+Math.round(order.indexOf(piece)*gap);
  const tileArt=tile(p,SHAPE_SCALE);
  const face=p.tip?tileArt.replace(numeral(p.tip,0,0,.41,'#245482'),spark(0,0,6,'#245482')):tileArt;
  return g(x,y,group('bridgeHop',face,`style="--hop:-17px;--delay:${delay}ms"`))
 }).join('');
 const stars=[[-268,-154],[240,-204],[-222,213],[274,122]].map(([x,y],i)=>
  g(CX+x,CY+y,group('bridgeFlash',spark(0,0,31),`style="--delay:${480+i*140}ms"`))).join('');
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+g(CX,CY,disk())+
  group('bridgePop solved',art,'style="--start:.84"')+stars)
}

registerType('shape',{
 title:'かたちあわせ',name:'シルエットを埋める',preview:shapePreview,
 spec:shapeSpec,generate:makeShape,levelFor:shapeLevel,...shapeFeedback,
 draw:silhouette,bridge:shapeBridge,answer:dropTile,action:shapeAction,tray:shapeTray,moving:i=>tile(q.parts[i],SHAPE_SCALE),
 guide:(t,p)=>p?.id<0?t.parts.find(a=>a.id>=0&&a.slot===null):p,
 describe(t){
  const colors=seq(t.format==='blocks'?t.parts.length:t.n,i=>t.parts.find(p=>p.id===i).c);
  const part={part:'shape',number:t.n,kind:t.kind,order:t.parts.map(a=>a.id).join(),colors,color:colors[0]};
  if(t.format==='blocks'){
   // 別解でも、実際に埋めた色の並びを家の飾りに残す。
   const mosaic=[];
   for(const p of t.parts)if(p.placed)for(const [x,y] of p.cells)
    mosaic[(p.placed.r+y)*t.n+p.placed.c+x]=p.c;
   return {...part,layout:t.layout,mosaic,pieces:t.parts.length}
  }
  if(t.unit){
   const arranged=t.parts.filter(p=>p.slot!==null).sort((a,b)=>a.slot-b.slot);
   const cut=arranged.map(p=>{
    const r=slots(t)[p.slot];return r.poly.map(([x,y])=>[Math.round(x+r.x),Math.round(y+r.y)])
   });
   return {...part,joined:t.joined,placed:arranged.map(p=>p.c),cut}
  }
  return {...part,joined:t.joined,placed:seq(t.n,i=>t.parts.find(p=>p.slot===i)?.c??colors[i])}
 }
});
