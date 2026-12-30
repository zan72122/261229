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

const demoDuration=3600;
const moveDuration=400,awayDuration=900,closerDuration=500;
// win() の990ms後にパーツへ遷移するため、手渡しと3口をその間に収める。
const feastDuration=950;

function mazeSpec(lv,st){
 const n=lv===12?6:[3,4,4,5,6][st-1];
 return {lv,st,n,nc:[2,3,3,4,4][st-1],min:[3,5,6,8,10][st-1],
  max:[5,6,8,10,36][st-1],dead:[0,0,1,0,3][st-1],
  same:lv===2,ordered:[3,7,11,13].includes(lv),changes:[4,15].includes(lv),
  gather:[5,7,11,14].includes(lv),rocks:[6,11].includes(lv),two:[8,13,18].includes(lv),
  once:[9,14].includes(lv),signs:lv===19?2:[10,12,15].includes(lv)?1:0,
  parity:lv===16,backwards:lv===17,branch:lv===18,shortest:lv===20}
}

function neighbors(n,i){
 const a=[];
 if(i>=n)a.push(i-n);
 if(i%n)a.push(i-1);
 if(i%n<n-1)a.push(i+1);
 if(i+n<n*n)a.push(i+n);
 return a
}

function initial(){
 return {at:0,fruit:0,sign:0,flips:0,visited:1,steps:0}
}
const visited=(s,i)=>Math.floor(s.visited/2**i)%2===1;
const isSame=(t,s)=>t.cfg.same||s.sign%2===1;
const nextColor=(t,c)=>t.order[(t.order.indexOf(c)+1)%t.order.length];
function colorAt(t,s,i){
 const c=t.board[i],j=t.changers.indexOf(i);
 return j>=0&&(s.flips&(1<<j))?nextColor(t,c):c
}
function accepts(t,s,c){
 const here=colorAt(t,s,s.at);
 return t.cfg.ordered?c===nextColor(t,here):isSame(t,s)===(c===here)
}
function canStep(t,s,i){
 return !t.rocks.includes(i)&&!(t.cfg.once&&visited(s,i))&&accepts(t,s,colorAt(t,s,i))
}
function canFinish(t,s,i){
 if(!t.goals.includes(i))return true;
 if(s.sign<t.signs.length)return false;
 if(t.limit&&s.steps+1!==t.limit)return false;
 if(t.cfg.branch)return s.fruit===1<<t.goals.indexOf(i);
 return s.fruit===(1<<t.fruits.length)-1
}
function moves(t,s){
 if(t.limit&&s.steps>=t.limit)return [];
 return neighbors(t.cfg.n,s.at).filter(i=>canStep(t,s,i)&&canFinish(t,s,i))
}

function step(t,s,i){
 const j=t.fruits.indexOf(i),k=t.changers.indexOf(i);
 let fruit=s.fruit;
 if(j>=0&&(!t.cfg.branch||!fruit))fruit|=1<<j;
 return {at:i,fruit,sign:s.sign+Number(i===t.signs[s.sign]),
  flips:k<0?s.flips:s.flips^(1<<k),visited:t.cfg.once?s.visited+2**i:0,steps:s.steps+1}
}

// 動く色・実・看板も位置とともに探索する。L14では通過済みの集合も区別する。
// L9は出発時点で踏んだ丸を除けば、幅優先探索の最短路自体が単純路になる。
function connected(t,s){
 const open=[s.at],seen=new Set(open);
 for(const pos of open){
  for(const i of neighbors(t.cfg.n,pos)){
   if(!visited(s,i)&&!seen.has(i)&&t.board[pos]!==t.board[i]){
    seen.add(i);
    if(!t.goals.includes(i))open.push(i)
   }
  }
 }
 return seen.has(t.goals[0])&&t.fruits.every((i,j)=>s.fruit&(1<<j)||seen.has(i))
}
function search(t,start,inspect=false){
 const seen=new Set(),dead=new Set(),routes=[];
 const queue=[{s:start,prev:null}];
 for(let j=0;j<queue.length;j++){
  const node=queue[j],{s,prev}=node;
  const key=[s.at,s.fruit,s.sign,s.flips,t.cfg.once&&t.cfg.gather?s.visited:0,t.limit?s.steps:0].join('/');
  if(seen.has(key))continue;
  seen.add(key);
  if(t.goals.includes(s.at)){
   if(!routes.some(r=>r.at(-1)===s.at)){
    const route=[];
    for(let p=node;p;p=p.prev)route.push(p.s.at);
    routes.push(route.reverse())
   }
   if(!inspect||t.cfg.once||(!t.cfg.two&&dead.size>=t.cfg.dead))break;
   continue
  }
  if(!inspect&&t.cfg.once&&t.cfg.gather&&!connected(t,s))continue;
  const next=moves(t,s);
  if(prev&&s.at!==0&&next.every(i=>i===prev.s.at))dead.add(s.at);
  for(const i of next)queue.push({s:step(t,s,i),prev:node})
 }
 return {routes,dead:dead.size}
}

function exitsBackwards(t){
 const n=t.cfg.n,goal=t.goals[0];
 let at=goal,last=-1;
 for(let j=0;j<2;j++){
  const exits=neighbors(n,at).filter(i=>i!==last&&t.board[i]!==t.board[at]);
  if(exits.length!==1)return false;
  last=at;at=exits[0]
 }
 return moves(t,initial()).length===2
}

// 最短路から2手長い別の道があるかを、同じ丸を踏まずに調べる。
function longer(t,at,remaining,used){
 const n=t.cfg.n;
 if(t.goals.includes(at))return remaining===0;
 if(2*(n-1)-at%n-Math.floor(at/n)>remaining)return false;
 return neighbors(n,at).some(i=>t.board[i]!==t.board[at]&&!used.has(i)&&
  longer(t,i,remaining-1,new Set([...used,i])))
}

function makeRoute(cfg,upper,{pick,shuffle}){
 const {n,st}=cfg;
 if(upper){
  const depth=[1,1,2,2,3][st-1];
  return [...seq(depth+1,i=>i*n),...seq(n-1,i=>depth*n+1+i),...seq(depth,i=>(depth-i)*n-1)]
 }
 const route=[0],down=cfg.lv===12?[0,1,2,3,5][st-1]:n-1;
 // 市松模様では奇数手のゴールも出す。
 const across=n-1-(cfg.parity&&[1,2].includes(st)&&pick([true,false])?1:0);
 const directions=cfg.branch?[...copiesOf(n,down),...copiesOf(1,across)]:
  shuffle([...copiesOf(n,down),...copiesOf(1,across)]);
 for(const d of directions)route.push(route.at(-1)+d);
 if(st>=3&&!cfg.branch&&cfg.lv!==12&&!cfg.shortest&&pick([false,true])){
  // 一辺をコの字で置き換える。色で近道ができる場合も最短距離を再計算する。
  for(const i of shuffle(range(1,route.length-1))){
   const a=route[i-1],b=route[i];
   const d=pick([-1,1])*(b-a===1?n:1);
   if(!neighbors(n,a).includes(a+d)||!neighbors(n,b).includes(b+d))continue;
   if(route.includes(a+d)||route.includes(b+d))continue;
   route.splice(i,0,a+d,b+d);break
  }
 }
 return route
}
const copiesOf=(x,n)=>Array(n).fill(x);

function candidate(cfg,order,upper,rng){
 const {pick,shuffle}=rng;
 const {n,st}=cfg,route=makeRoute(cfg,upper,rng),goal=route.at(-1);
 const inside=route.slice(1,-1),other=upper?n*n-1:n-1;
 const goals=cfg.two?[goal,other]:[goal];
 const signs=seq(cfg.signs,i=>route[Math.floor((i+1)*route.length/(cfg.signs+1))]);
 const changers=cfg.changes?shuffle(inside.filter(i=>!signs.includes(i))).slice(0,Math.ceil(st/2)):[];
 const fruits=cfg.branch?shuffle(range(n*(n-1),n*n-2)).slice(0,2):
  cfg.gather?shuffle(inside).slice(0,Math.ceil(st/2)):[];
 const spare=shuffle(range(1,n*n-1).filter(i=>!route.includes(i)));
 const rocks=cfg.rocks?spare.slice(0,st+1):[];
 const board=seq(n*n,()=>pick(order));
 const t={cfg,board,order,rocks,fruits,signs,changers,goals,limit:0};
 // あらかじめ道を一本通し、通過直後の色・看板に合わせて次の丸を塗る。
 board[0]=order[0];
 let s=initial();
 for(const i of route.slice(1)){
  board[i]=pick(order.filter(c=>accepts(t,s,c)));
  s=step(t,s,i)
 }
 if(!cfg.backwards&&!cfg.shortest&&!cfg.branch){
  const side=route[1]===1?n:1;
  board[side]=cfg.same?order[1]:order[0]
 }
 if(cfg.two&&!cfg.branch){
  if(route.includes(other))return null;
  // 別のゴールには色の条件だけで入れないよう、隣接色を照合。
  const blocked=order.filter(c=>neighbors(n,other).every(i=>cfg.ordered?nextColor(t,board[i])!==c:board[i]===c));
  if(!blocked.length)return null;
  board[other]=pick(blocked)
 }
 if(cfg.backwards&&!exitsBackwards(t))return null;
 if(new Set(board.filter((_,i)=>!rocks.includes(i))).size!==order.length)return null;
 const {routes,dead}=search(t,initial(),true);
 if(!routes.length||routes.length!==(cfg.branch?2:1))return null;
 const solution=routes[0],steps=solution.length-1;
 if(steps<cfg.min||steps>cfg.max)return null;
 if(cfg.changes&&!solution.some(i=>changers.includes(i)))return null;
 if(cfg.shortest&&!longer(t,0,steps+2,new Set([0])))return null;
 if(cfg.shortest||cfg.parity)t.limit=steps;
 return {...t,solution,dead}
}

// 乱数が偏り続けたときは検証済みの決定的な順で候補を作り、同じ探索にかける。
function backupRandom(){
 let seed=1;
 function index(n){
  seed=seed*16807%2147483647;
  return Math.floor(seed/2147483647*n)
 }
 return {pick:a=>a[index(a.length)],shuffle(a){
  const b=a.slice();
  for(let i=b.length-1;i>0;i--){const j=index(i+1);[b[i],b[j]]=[b[j],b[i]]}
  return b
 }}
}
function makeMaze(cfg,src){
 const palette=cfg.nc===4?[0,2,1,3]:cfg.nc===3?[0,2,1]:shuffle([0,2,1,3]).slice(0,2);
 const starts=sessionParts().map(p=>p.colors[0]);
 const order=shuffle(palette);
 const first=order.find(c=>!starts.includes(c)&&c!==src?.colors?.[0])??order.find(c=>c!==src?.colors?.[0]);
 order.splice(order.indexOf(first),1);order.unshift(first);
 const upper=cfg.two&&!cfg.branch&&pick([true,false]);
 let rng={pick,shuffle};
 for(let i=0;i<4096;i++){
  if(i===96)rng=backupRandom();
  const t=candidate(cfg,order,upper&&i<64,rng);
  if(t&&t.dead>=cfg.dead)return beginMaze(t)
 }
 throw Error('色迷路の候補が上限に達しました')
}

function beginMaze(t){
 const tutorial=!sessionParts().length;
 return {...t,history:[initial()],colors:[t.board[0]],fruitKinds:shuffle([0,1,2]),
  tutorial,guides:tutorial,phase:tutorial&&!seenDemo()?'demo':'play'}
}

const palette=[
  { name: "あか", top: "#ff897c", mid: "#ff4859", bottom: "#ef244e", edge: "#cc2147" },
  { name: "きいろ", top: "#fff683", mid: "#ffdc36", bottom: "#ffba16", edge: "#e99314" },
  { name: "あお", top: "#71d9ff", mid: "#329ffc", bottom: "#2277ef", edge: "#205ccc" },
  { name: "みどり", top: "#99f590", mid: "#37d883", bottom: "#12ae70", edge: "#128a54" }
];

const styles = `
  <style>
    .cm-cell, .cm-replay { cursor: pointer; outline: none; }
    .cm-cell:focus-visible .cm-hit, .cm-replay:focus-visible .cm-hit { stroke: #6741b9; stroke-width: 4; }
    .cm-press, .cm-disc, .cm-demo-banana, .cm-cross, .cm-sparks, .cm-next, .cm-pair, .cm-back,
    .cm-banana, .cm-banana use, .cm-body, .cm-tail, .cm-arm, .cm-eyes, .cm-smile,
    .cm-mouth, .cm-cheek, .cm-ear, .cm-drop, .cm-hearts {
      transform-box: fill-box;
      transform-origin: center;
    }
    .cm-press { pointer-events: none; }
    .cm-cell:active .cm-press, .cm-replay:active .cm-press { transform: scale(.95); }
    .cm-mark { opacity: 0; }
    .cm-visited .cm-mark { opacity: 1; }
    .cm-here .cm-mark { opacity: 0; }
    .cm-miss .cm-disc { animation: cm-shake .32s ease-in-out; }
  
    .cm-demo-banana { animation: cm-flight ${demoDuration}ms ease-in-out both; }
    .cm-demo-miss .cm-disc { animation: cm-shake .32s ease-in-out 1.15s; }
    .cm-cross { animation: cm-block .92s ease-out 1.15s both; }
    .cm-trail { animation: cm-fade 1.32s ease-in-out 2.18s both; }
    .cm-sparks { animation: cm-flash 1.04s ease-out 2.48s both; }
    .cm-next { animation: cm-pulse 1.65s ease-in-out infinite; }
    .cm-pair { animation: cm-compare 1.1s ease-in-out both; }
    .cm-back { animation: cm-beacon 1.1s ease-in-out infinite; }
    .cm-arrow { animation: cm-fade 1.6s ease-in-out both; }
    @keyframes cm-flight {
      0% { transform: scale(.35); opacity: 0; }
      12%, 18%, 55%, 61% { transform: none; opacity: 1; }
      32%, 43% { transform: var(--cm-stop); }
      80%, 88% { transform: var(--cm-go); opacity: 1; }
      100% { transform: var(--cm-go) scale(.6); opacity: 0; }
    }
    @keyframes cm-block {
      0%, 100% { transform: scale(.6); opacity: 0; }
      18% { transform: scale(1.2); opacity: 1; }
      34%, 75% { transform: scale(1); opacity: 1; }
    }
    @keyframes cm-fade {
      0%, 100% { opacity: 0; }
      12%, 68% { opacity: 1; }
    }
    @keyframes cm-pulse {
      0% { transform: scale(.95); opacity: .35; }
      35% { opacity: 1; }
      100% { transform: scale(1.12); opacity: 0; }
    }
    @keyframes cm-compare {
      0%, 100% { opacity: 0; }
      16%, 62% { opacity: 1; transform: scale(1.08); }
      39% { opacity: .4; transform: scale(.94); }
    }
    @keyframes cm-beacon {
      0%, 100% { opacity: 1; }
      50% { opacity: .3; transform: scale(1.06); }
    }
    @keyframes cm-shake {
      16%, 50% { transform: translateX(-9px); }
      33%, 67% { transform: translateX(9px); }
      84% { transform: translateX(-4px); }
    }
    @keyframes cm-flash {
      0% { transform: scale(.45) rotate(-20deg); opacity: 0; }
      35%, 65% { opacity: 1; }
      100% { transform: scale(1.16) rotate(10deg); opacity: 0; }
    }

    .cm-body { transform-origin: center bottom; }
    .cm-tail { transform-origin: left bottom; }
    .cm-eyes { animation: cm-blink 4.2s ease-in-out infinite; }
    .cm-arm { transform-origin: left top; transform: rotate(42deg) scale(.76); }
    .cm-mouth, .cm-happy, .cm-hearts { opacity: 0; }
    .cm-exc-0 .cm-tail { animation: cm-swish 3s ease-in-out infinite; }
    .cm-exc-0 .cm-smile { transform: scale(.72, .58); }
    .cm-exc-1 .cm-right, .cm-exc-2 .cm-arm { animation: cm-wave .78s ease-in-out infinite; }
    .cm-exc-2 .cm-left { animation-delay: -.2s; }
    .cm-exc-2 .cm-smile { transform: scale(1.32, 1.4); }
    .cm-exc-2 .cm-body { animation: cm-sway .93s ease-in-out infinite; }
    .cm-exc-3 .cm-arm { transform: rotate(-88deg) scale(1.2); }
    .cm-exc-3 .cm-body { animation: cm-jump .52s ease-in-out infinite; }
    .cm-exc-3 .cm-smile, .cm-feast .cm-smile { opacity: 0; }
    .cm-exc-3 .cm-mouth, .cm-feast .cm-mouth { opacity: 1; }
    @keyframes cm-swish {
      0%, 100% { transform: rotate(-6deg); }
      50% { transform: rotate(7deg); }
    }
    @keyframes cm-blink {
      0%, 84%, 90%, 100% { transform: scaleY(1); }
      87% { transform: scaleY(.08); }
    }
    @keyframes cm-wave {
      0%, 100% { transform: rotate(-52deg) scale(1.08); }
      50% { transform: rotate(-92deg) scale(1.18); }
    }
    @keyframes cm-sway {
      0%, 100% { transform: rotate(-4deg) scaleY(.96); }
      50% { transform: rotate(4deg) scaleY(1.02); }
    }
    @keyframes cm-jump {
      0%, 100% { transform: scale(1.04, .96); }
      46% { transform: translateY(-8px); }
    }

    /* 残り手数の変化に合わせ、一時的に喜びの動きを上書きする。 */
    .cm-away .cm-body { animation: cm-sink ${awayDuration}ms ease-in-out; }
    .cm-away .cm-arm { animation: cm-lower ${awayDuration}ms ease-in-out; }
    .cm-away .cm-ear { animation: cm-droop ${awayDuration}ms ease-in-out; }
    .cm-away .cm-smile { transform: scale(.85, -.7); }
    .cm-drop { opacity: 0; }
    .cm-away .cm-drop { animation: cm-drip ${awayDuration}ms ease-out; }
    .cm-closer .cm-body { animation: cm-hop ${closerDuration}ms ease-in-out; }
    .cm-closer .cm-ear { animation: cm-perk ${closerDuration}ms ease-in-out; }
    @keyframes cm-sink {
      26%, 76% { transform: translateY(3px) scaleY(.86); }
    }
    @keyframes cm-lower {
      0% { transform: rotate(16deg) scale(.9); }
      24%, 78% { transform: rotate(51deg) scale(1.06); }
    }
    @keyframes cm-droop {
      28%, 76% { transform: translateY(10px) scale(.92, 1.08); }
    }
    @keyframes cm-drip {
      8% { transform: translateY(-6px) scale(.3); opacity: 0; }
      27%, 55% { opacity: 1; }
      80% { transform: translateY(17px); opacity: 0; }
    }
    @keyframes cm-hop {
      16%, 82% { transform: scale(1.03, .95); }
      48% { transform: translateY(-10px); }
    }
    @keyframes cm-perk {
      42% { transform: translateY(-8px) scale(1.08); }
    }

    /* 手渡し、3回のかじり動作、両手を上げてジャンプ。 */
    .cm-feast ~ .cm-banana use { animation: cm-bites ${feastDuration}ms ease-in-out both; }
    .cm-feast .cm-arm { animation: cm-catch ${feastDuration}ms ease-in-out both; }
    .cm-feast .cm-left { --cm-grip: translate(2px, 16px) rotate(-113deg) scale(.46); }
    .cm-feast .cm-right { --cm-grip: translate(2px, 5px) rotate(-124deg) scale(.53); }
    .cm-feast .cm-cheek { animation: cm-puff .17s ease-in-out .18s 3; }
    .cm-feast .cm-mouth { animation: cm-chew .17s ease-in-out .18s 3; }
    .cm-feast .cm-eyes { opacity: 0; }
    .cm-feast .cm-happy { opacity: 1; }
    .cm-feast .cm-hearts { animation: cm-burst .51s ease-out .42s both; }
    .cm-feast .cm-body { animation: cm-delight .31s ease-in-out .63s both; }
    @keyframes cm-bites {
      0% { transform: none; }
      19%, 26% { transform: translate(46px, -28px) scale(.56); }
      30%, 44% { transform: translate(46px, -32px) scale(.39); }
      48%, 62% { transform: translate(46px, -35px) scale(.23); }
      66%, 100% { transform: translate(46px, -39px) scale(0); }
    }
    @keyframes cm-catch {
      0%, 77%, 100% { transform: rotate(-88deg) scale(1.2); }
      19%, 26% { transform: var(--cm-grip); }
      66% { transform: translateY(4px) rotate(-154deg) scale(.52); }
    }
    @keyframes cm-chew {
      55% { transform: scale(1.13, .18); }
    }
    @keyframes cm-puff {
      55% { transform: scale(1.64); }
    }
    @keyframes cm-burst {
      0% { transform: scale(.78); opacity: 0; }
      24%, 72% { opacity: 1; }
      100% { transform: translateY(-26px) scale(1.2); opacity: 0; }
    }
    @keyframes cm-delight {
      0%, 100% { transform: none; }
      14%, 87% { transform: scale(1.07, .91); }
      49% { transform: translateY(-18px) scale(.98, 1.03); }
    }
  </style>`;
const defs = `
  <defs>
    ${palette.map((color, i) => `
      <linearGradient id="cm-paint-${i}" x2="0" y2="1">
        <stop stop-color="${color.top}"/>
        <stop offset=".53" stop-color="${color.mid}"/>
        <stop offset="1" stop-color="${color.bottom}"/>
      </linearGradient>`).join("")}
    <linearGradient id="cm-gold" x2="0" y2="1">
      <stop stop-color="#fff79b"/><stop offset=".6" stop-color="#ffdd35"/>
      <stop offset="1" stop-color="#ffb71e"/>
    </linearGradient>
    <radialGradient id="cm-halo">
      <stop stop-color="white"/><stop offset=".46" stop-color="#fffbaa"/>
      <stop offset="1" stop-color="#ffed69" stop-opacity="0"/>
    </radialGradient>
    <path id="cm-twinkle" d="M0 -18 Q2 -2 14 0 Q2 2 0 18 Q-2 2 -14 0 Q-2 -2 0 -18Z"/>
    <path id="cm-peel" d="M-37 10 C-18 17 12 4 19 -17 Q21 -22 18 -28 L27 -32
      L31 -21 C48 7 22 34 -7 31 Q-28 29 -37 16Z"/>
    <g id="cm-fruit" stroke-linejoin="round" stroke-linecap="round">
      <use href="#cm-peel" fill="white" stroke="white" stroke-width="9"/>
      <use href="#cm-peel" fill="url(#cm-gold)" stroke="#85431d" stroke-width="4"/>
      <path d="M-29 20 Q12 37 33 -7 C37 21 -5 44 -29 20" fill="#f79814"/>
      <path d="M-20 16 Q11 16 23 -11" fill="none" stroke="#fffbc1" stroke-width="4"/>
      <path d="M-38 10 L-31 12 -33 20 -38 16Z M17 -28 L27 -33 29 -28 19 -24Z"
            fill="#713c25" stroke="#713c25" stroke-width="2"/>
    </g>
    <linearGradient id="cm-leaf" x2=".12" y2="1">
      <stop stop-color="#b9ed57"/><stop offset="1" stop-color="#32bd78"/>
    </linearGradient>
    <linearGradient id="cm-fur" x2="0" y2="1">
      <stop stop-color="#c87941"/><stop offset="1" stop-color="#934625"/>
    </linearGradient>
    <path id="cm-heart" d="M0 10 C-25 -6 -8 -18 0 -8 C8 -18 25 -6 0 10Z"
          fill="#ff5380" stroke="white" stroke-width="2.5"/>
  </defs>`;
function mazeBackground(){
 return belowBar(`<linearGradient id="cm-lilac" x2="0" y2="1">
   <stop stop-color="#c3b1fc"/><stop offset="1" stop-color="#ebd7ff"/></linearGradient>
   <radialGradient id="cm-glow"><stop stop-color="#f7efff"/><stop offset="1" stop-color="#f7efff" stop-opacity="0"/></radialGradient>`+
  box(0,0,1180,764,0,'url(#cm-lilac)')+box(0,0,1180,764,0,'url(#cm-glow)')+
  g(59,0,`
  <g aria-hidden="true" fill="white" pointer-events="none">
    <path opacity=".32" d="M-600 213H45 C110 213 112 152 68 150 Q53 86 -28 93 H-600Z
      M1600 360H940 C879 360 877 307 917 299 Q931 229 1014 242 H1600Z"/>
    <path opacity=".37" d="M-600 465H-40 Q67 413 114 501 Q180 482 199 559
      Q275 571 278 721H-600Z M1600 453H1068 Q969 394 912 493 Q816 480 797 593
      Q732 615 727 721H1600Z"/>
    <path opacity=".63" d="M-600 554H-50 Q45 503 75 602 Q174 575 206 675 Q275 643 319 721
      H-600Z M1600 522H1078 Q994 473 957 572 Q884 544 854 633 Q766 618 733 721H1600Z"/>
    <g opacity=".9">
      <use href="#cm-twinkle" transform="translate(112 84) scale(1.1)"/>
      <use href="#cm-twinkle" transform="translate(157 313) scale(.78)"/>
      <use href="#cm-twinkle" transform="translate(58 398) scale(1.2)"/>
      <use href="#cm-twinkle" transform="translate(887 112) scale(1.33)"/>
      <use href="#cm-twinkle" transform="translate(826 247) scale(.7)"/>
      <use href="#cm-twinkle" transform="translate(881 429)"/>
      <circle cx="154" cy="115" r="4"/><circle cx="69" cy="278" r="5"/>
      <circle cx="133" cy="448" r="4"/><circle cx="934" cy="79" r="5"/>
      <circle cx="852" cy="166" r="4"/><circle cx="956" cy="401" r="4"/>
    </g>
  </g>`,1.062))
}

const tree = `
  <g class="cm-tree" aria-hidden="true" pointer-events="none" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="132" cy="201" rx="63" ry="10" fill="#7856b3" opacity=".18"/>
    <path d="M111 197 Q139 147 136 72 L159 72 Q150 145 154 197 Q129 206 111 197Z"
          fill="#ffbf57" stroke="#a45e32" stroke-width="4"/>
    <path d="M114 196 Q141 139 137 83 L147 86 Q150 134 126 199Z" fill="#ffe48b"/>
    <path d="M132 128 Q141 138 152 137 M124 158 Q137 171 152 169 M136 99 Q143 107 154 106"
          fill="none" stroke="#cf8237" stroke-width="4"/>
    <g fill="url(#cm-leaf)" stroke="#18865a" stroke-width="3.5">
      <path d="M132 200 Q87 207 73 178 Q91 173 107 186 Q95 174 99 163 Q118 166 132 200Z"/>
      <path d="M139 200 Q148 170 176 165 Q174 177 163 185 Q177 177 192 182 Q179 205 139 200Z"/>
      <path d="M145 78 C110 61 94 29 100 13 Q142 11 149 62 Q164 9 212 15 Q208 48 145 78Z"/>
      <path d="M147 78 Q79 94 30 55 Q45 30 78 31 L87 40 85 32 Q124 32 147 78Z"/>
      <path d="M148 75 C180 14 256 31 286 65 Q253 78 222 75 L216 64 213 74 Q170 66 148 75Z"/>
      <path d="M148 75 C111 58 55 82 60 150 Q80 146 96 127 L92 113 101 121 Q119 87 148 75Z"/>
      <path d="M148 75 Q206 43 234 109 Q210 112 189 100 L188 91 182 96Z"/>
    </g>
    <path d="M48 55 Q94 46 147 76 Q204 46 264 61 M71 133 Q97 85 143 76 M148 76 Q132 41 111 26"
          fill="none" stroke="#208d55" stroke-width="4"/>
    <path d="M146 76 Q179 72 181 111" fill="none" stroke="#217d46" stroke-width="9"/>
    <g transform="translate(181 107)" fill="url(#cm-gold)" stroke="#98501d" stroke-width="2.5">
      ${[-1, 1].map(sign => `
        <g transform="scale(${sign} 1)">
          <path d="M0 9 Q11 33 30 30 Q25 49 7 43 Q-8 38 0 9Z"/>
          <path d="M0 -5 Q12 14 32 8 Q30 25 13 24 Q-5 24 0 -5Z"/>
          <path d="M0 -5 Q1 16 17 26 Q1 34 -5 19 Q-9 7 0 -5Z"/>
          <path d="M30 10 L32 8 M28 31 L30 29" stroke="#743d1f" stroke-width="4"/>
        </g>`).join("")}
      <path d="M-6 -3 Q0 -10 6 -3 L3 2 H-3Z" fill="#8ec741"/>
    </g>
  </g>`;

// 左右を鏡写しにして、それぞれの肩 (0, 0) を回転の支点にする。
function arm(sideName, sign) {
  return `
    <g transform="translate(${sign * 18} -28) scale(${sign} 1)">
      <g class="cm-arm cm-${sideName}">
        <path d="M0 0 Q9 17 29 19" fill="none" stroke-width="16"/>
        <path d="M0 0 Q9 17 29 19" fill="none" stroke="#ac592f" stroke-width="10"/>
        <path d="M23 15 C17 7 25 6 28 11 C42 6 43 30 28 27 Q21 26 23 15Z" fill="#ffcd94"/>
      </g>
    </g>`;
}

function monkey(x,y,cls){
 return `
  <g class="cm-monkey ${cls}" transform="translate(${x} ${y})" pointer-events="none" aria-hidden="true">
    <g transform="translate(46 6)" stroke="#67331f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cy="5" rx="33" ry="7" fill="#59347d" opacity=".23" stroke="none"/>
      <g class="cm-body">
        <g class="cm-tail" fill="none">
          <path d="M14 -7 C68 9 93 -43 69 -48 C50 -52 49 -25 64 -31" stroke-width="15"/>
          <path d="M14 -7 C68 9 93 -43 69 -48 C50 -52 49 -25 64 -31" stroke="#b86634" stroke-width="9"/>
        </g>
        <ellipse cy="-19" rx="23" ry="24" fill="url(#cm-fur)"/>
        <ellipse cy="-16" rx="14" ry="16" fill="#ffce91" stroke="none"/>
        ${[-1, 1].map(sign => `
          <g transform="scale(${sign} 1)">
            <ellipse cx="18" cy="-5" rx="12" ry="10" fill="#99502b"/>
            <ellipse cx="14" cy="1" rx="10" ry="8" fill="#ffcc93"/>
            <g class="cm-ear">
              <circle cx="32" cy="-56" r="13" fill="#bb6a35"/>
              <circle cx="33" cy="-56" r="8" fill="#ffaf85" stroke="none"/>
            </g>
          </g>`).join("")}
        <path d="M-34 -59 Q-33 -83 -10 -88 Q-17 -92 -15 -96 Q-5 -95 0 -91 Q6 -97 13 -95
                 L9 -88 Q33 -83 34 -59 C37 -17 -37 -17 -34 -59Z" fill="url(#cm-fur)"/>
        <path d="M0 -72 C-15 -85 -32 -71 -26 -56 C-36 -28 3 -23 21 -34
                 Q33 -42 26 -56 C32 -71 15 -85 0 -72Z" fill="#ffda9f" stroke="none"/>
        <g stroke="none">
          ${[-1, 1].map(sign => `
            <g class="cm-cheek">
              <ellipse cx="${sign * 20}" cy="-46" rx="8" ry="7" fill="#ffda9f"/>
              <ellipse cx="${sign * 20}" cy="-46" rx="6" ry="4" fill="#ff9476"/>
            </g>`).join("")}
          <g class="cm-eyes" fill="#431f19">
            <ellipse cx="-12" cy="-57" rx="4.8" ry="6"/>
            <ellipse cx="12" cy="-57" rx="4.8" ry="6"/>
            <circle cx="-13" cy="-59" r="1.7" fill="white"/>
            <circle cx="11" cy="-59" r="1.7" fill="white"/>
          </g>
          <ellipse cy="-50" rx="3.4" ry="2.5" fill="#70341c"/>
        </g>
        <path class="cm-happy" d="M-17 -55 Q-12 -64 -7 -55 M7 -55 Q12 -64 17 -55" fill="none" stroke-width="4"/>
        <path class="cm-smile" d="M-7 -43 Q0 -36 7 -43" fill="none"/>
        <g class="cm-mouth" stroke="none">
          <path d="M-10 -45 Q0 -43 10 -45 C10 -30 -10 -30 -10 -45Z" fill="#602327"/>
          <path d="M-7 -37 Q0 -42 7 -37 Q0 -30 -7 -37Z" fill="#ff7e80"/>
        </g>
        ${arm("left", -1)}${arm("right", 1)}
      </g>
      <g class="cm-drop" stroke="#2466aa" fill="#68ddff">
        <path d="M52 -91 C51 -85 44 -80 44 -74 A8 8 0 0 0 60 -74 C60 -80 53 -85 52 -91Z"/>
        <path d="M49 -76 L49 -74" stroke="white"/>
      </g>
      <g class="cm-hearts" fill="#ffea5c" stroke="white" stroke-width="2">
        <use href="#cm-heart" transform="translate(-57 -76) rotate(-18)"/>
        <use href="#cm-heart" transform="translate(36 -107) rotate(15) scale(.87)"/>
        <use href="#cm-heart" transform="translate(80 -61) rotate(24) scale(1.1)"/>
        <use href="#cm-twinkle" transform="translate(-70 -28) scale(.7)"/>
        <use href="#cm-twinkle" transform="translate(-17 -106) scale(.66)"/>
        <use href="#cm-twinkle" transform="translate(70 -93) scale(.6)"/>
      </g>
    </g>
  </g>`;
}
function direction(from, to) {
  if (to === from + 1) return 0;
  if (to === from - 1) return 180;
  return to > from ? 90 : -90;
}
function disc(color,index){
 return `    <circle cy="7" r="55" fill="#7151b5" opacity=".2"/>
    <circle cy="2" r="55" fill="${palette[color].edge}"/>
    <circle cy="-2" r="52" fill="url(#cm-paint-${color})"/>
    <path d="M-47 -8 A48 48 0 0 1 47 -8 A49 49 0 0 0 -47 -8" fill="white" opacity=".36"/>
    <path d="M-36 -24 Q-29 -36 -14 -40" fill="none" stroke="white" stroke-width="8"
          opacity=".82" stroke-linecap="round"/>
    <circle cx="-41" cy="-12" r="3.5" fill="white" opacity=".77"/>
    <circle class="cm-mark" cy="${index === 0 ? 26 : 0}" r="10" fill="white" fill-opacity=".68"
            stroke="#562e82" stroke-opacity=".21" stroke-width="2.5"/>`
}
function flight([sx,sy],[bx,by],[ox,oy],open){
  const cross = "M-21 -21 21 21 M-21 21 21 -21";
 return `  <g transform="translate(${bx} ${by})">
    <g class="cm-cross" stroke-linecap="round">
      <path d="${cross}" stroke="white" stroke-width="23"/>
      <path d="${cross}" stroke="#59358c" stroke-width="13"/>
    </g>
  </g>
  <g class="cm-trail" transform="translate(${sx} ${sy}) rotate(${direction(0, open)})" stroke-linecap="round">
    <path d="M68 0H95" stroke="#fff79b" stroke-width="25" opacity=".6"/>
    <path d="M68 0H95" stroke="#ffba19" stroke-width="15"/>
    <path d="M68 0H95" stroke="#fff9b1" stroke-width="6"/>
  </g>
  <g transform="translate(${ox} ${oy})">
    <g class="cm-sparks" fill="#fffbc1" stroke="#ffba19" stroke-width="3">
      ${Array.from({ length: 8 }, (_, i) =>
        `<use href="#cm-twinkle" transform="rotate(${i * 45 + 22.5}) translate(0 -72) scale(.8)"/>`).join("")}
    </g>
  </g>
  <g transform="translate(${sx} ${sy})">
    <g class="cm-demo-banana" style="--cm-stop: translate(${(bx - sx) / 2}px, ${(by - sy) / 2}px);
                                     --cm-go: translate(${ox - sx}px, ${oy - sy}px)">
      <circle r="55" fill="url(#cm-halo)"/>
      <use href="#cm-fruit"/>
    </g>
  </g>`;
}

const mazeScale=t=>Math.min(1.26,4.6/t.cfg.n);
function position(t,i){
 const n=t.cfg.n,m=(n-1)/2;
 return [(i%n-m)*150,(Math.floor(i/n)-m)*150]
}
function rank(d){return d>=5?0:d>=3?1:d===2?2:3}
function distances(t,s){
 const {routes}=search(t,s,t.cfg.two);
 return t.goals.map(i=>{
  const route=routes.find(r=>r.at(-1)===i);
  return route?route.length-1:Infinity
 })
}
function prize(t,i){
 const kind=t.fruitKinds[i];
 const grapes=path('M0 -21Q-8 -54 37 -46Q32 -17 0 -21Z','#81cc53','#499954',4)+
  [[-19,-11],[19,-11],[-11,14],[12,14],[0,34],[0,-5]].map(([x,y])=>
   g(x,y,dot(0,0,16,'#9652da','#6526a5',3)+dot(-4,-6,5,'#fbdcff'))).join('');
 return dot(0,0,36,sky)+g(0,0,kind===0?apple(0,true):kind===1?orange(0,true):grapes,.64)
}

const purple='#6741ad',backArrow='M-21 -8H4A15 15 0 1 1 4 22H-7M-7 -22L-22 -8 -7 6';
const bead=(c,x=0,y=0,r=18)=>dot(x,y,r,`url(#cm-paint-${c})`,palette[c].edge,2);
function sign(same){
 const marks=line('M-15 -6H15M-15 6H15',purple,5)+(same?'':line('M-8 16L8 -16',purple,5));
 return box(-5,4,10,33,4,'#d68b48','#a7552c',3)+box(-32,-26,64,51,9,'#ffe578','#834227',4)+marks
}

function cell(t,s,i,demoMiss){
 const c=colorAt(t,s,i),f=t.fruits.indexOf(i),j=t.signs.indexOf(i),here=s.at===i;
 const past=!here&&t.history.some(p=>p.at===i);
 const rock=t.rocks.includes(i),closed=t.cfg.once&&past;
 const label=i===0?'バナナのき、':t.goals.includes(i)?'おさるさん、':'';
 let icon='';
 if(rock)icon=path('M-52 24L-42 -12 -13 -45 26 -39 51 -4 55 25 34 40 -31 40Z','#9182ad','#645584',5)+
  path('M-42 -12L-13 -45 26 -39 7 -11 -22 14Z','#d7c9eb')+path('M7 -11L26 -39 51 -4 34 25Z','#b7a5d4');
 if(closed)icon=line('M-16 -16L16 16M-16 16L16 -16',sky,10);
 if(f>=0&&!(s.fruit&(1<<f))&&(!t.cfg.branch||!s.fruit))icon=prize(t,f);
 if(j>=s.sign)icon=g(0,0,sign(j%2===0),1,0,j>s.sign?'opacity=".53"':'');
 if(t.changers.includes(i)){
  const other=s.flips&(1<<t.changers.indexOf(i))?t.board[i]:nextColor(t,c);
  icon=g(34,-33,dot(0,0,24,sky)+bead(other,0,0,18)+line('M-15 8A16 16 0 0 1 9 -13L13 -19M9 -13L1 -12',sky,4))
 }
 const cls='cm-cell'+(past?' cm-visited':'')+(here?' cm-here':'')+(i===demoMiss?' cm-demo-miss':'');
 return g(...position(t,i),action('cm-'+i,dot(0,0,72,'transparent')+
  group('cm-press',group('cm-disc',(rock?'':group('',disc(c,i),closed?'opacity=".36"':''))+icon)),
  label+(rock?'いわ':palette[c].name),`class="${cls}" data-color="${c}" ${here?'aria-current="location"':''}`))
}

function mazeLines(t){
 const n=t.cfg.n,r=(n-1)*75;
 return (t.cfg.parity?repeat(n*n,i=>g(...position(t,i),box(-75,-75,150,150,6,
  (i%n+Math.floor(i/n))%2?'#aa8ce0':'#fbf7ff'))):'')+
  repeat(n,i=>{
   const v=i*150-r;
   return line(`M${-r} ${v}H${r}M${v} ${-r}V${r}`,'#aa91dc99',8)
  })
}

function mazeButton(x,y,id,label,art,light=false){
 const button=dot(0,5,42,'#8865c5')+dot(0,0,42,light?'#fff099':sky,'#a38ae7',3)+art;
 return g(x,y,action(id,dot(0,0,49,'transparent')+group(light?'cm-press cm-back':'cm-press',button),
  label,'class="cm-replay"'))
}

function rules(t,s){
 const current=colorAt(t,s,s.at);
 let art='';
 // 現在色と次の色。看板に着くと、見本もその場で切り替わる。
 if(t.cfg.ordered){
  const order=t.order.slice(),start=order.indexOf(current);
  const row=repeat(order.length,i=>g((i-(order.length-1)/2)*52,0,
   (i===1?dot(0,0,23,'#ffe663','#ea9b21',3):'')+bead(order[(i+start)%order.length],0,0,16)+
   (i?line('M-29 -5L-24 0 -29 5',purple,3):'')));
  art=g(132,413,pad(220,76,sky,'#b290e8')+row)
 }else if(t.cfg.same||t.signs.length){
  const same=isSame(t,s);
  art=g(132,413,pad(189,80,sky,'#b290e8')+bead(current,-59)+g(0,0,sign(same),.76)+
   (same?bead(current,59):repeat(t.order.length-1,i=>bead(t.order.filter(c=>c!==current)[i],59+(i-(t.order.length-2)/2)*15,0,14))))
 }
 if(t.signs.length)art+=g(132,510,repeat(t.signs.length,i=>g((i-(t.signs.length-1)/2)*83,0,
  sign(i%2===0)+(i<s.sign?line('M-15 0L-3 12 18 -16','#12ad7b',9):''))));
 if(t.fruits.length){
  art+=g(132,526,pad(207,82,sky,'#b290e8')+repeat(t.fruits.length,i=>
   g((i-(t.fruits.length-1)/2)*63,0,prize(t,i)+
    (s.fruit&(1<<i)?line('M10 17L20 28 39 3','#159765',8):''),.86,0,
    s.fruit&(1<<i)?'':'opacity=".38"')))
 }
 if(t.limit){
  const left=t.limit-s.steps;
  const tiles=t.cfg.parity?repeat(left,i=>box(-85+(i%6)*29,40+Math.floor(i/6)*29,25,25,5,
   (i+s.steps)%2?'#fbf7ff':'#aa8ce0','#7c59b5',2)):'';
  const feet=oval(-9,-7,8,14,purple)+oval(-9,13,6,4,purple)+oval(10,-14,8,14,purple)+oval(10,6,6,4,purple);
  art+=g(132,426,pad(190,t.cfg.parity?184:108,sky,'#b290e8')+
   g(0,t.cfg.parity?-32:0,g(-46,0,feet)+numeral(left,25,0,1.62,purple)+tiles))
 }
 return art
}

function needsBack(t,s,ds){
 const prev=t.history.at(-2)?.at;
 return prev!=null&&(ds.every(d=>!isFinite(d))||moves(t,s).every(i=>i===prev))
}

function guides(t,s,back){
 const next=moves(t,s),prev=t.history.at(-2)?.at;
 let art=t.guides?next.map(i=>g(...position(t,i),group('cm-next',
  dot(0,0,64,'none','#fff9bb',11)+dot(0,0,64,'none','url(#cm-gold)',7)))).join(''):'';
 if(back){
  const curve='M36 -33 Q75 -86 114 -33 M91 -36 L114 -33 116 -56';
  art+=g(...position(t,prev),group('cm-back',dot(0,0,60,'none',sky,7)))+
   g(...position(t,s.at),group('cm-arrow',line(curve,purple,16)+line(curve,sky,8)),1,direction(s.at,prev))
 }
 return group('cm-guides',art,'pointer-events="none"')
}

function mazeBoard(t,s,ds,demoMiss){
 const [x,y]=position(t,0);
 // 盤が広がっても一番上の葉をヘッダーの下に置く。
 const top=Math.max(y-135,(HEADER+4-CY)/mazeScale(t));
 let board=g(x-275,top,tree)+mazeLines(t)+repeat(t.board.length,i=>cell(t,s,i,demoMiss));
 if(t.cfg.branch){
  board+=t.goals.map((i,j)=>{
   const [gx,gy]=position(t,i);
   return g(gx+173,gy-52,prize(t,j),1,0,'pointer-events="none"')
  }).join('')
 }
 if(t.phase==='play')board+=guides(t,s,needsBack(t,s,ds));
 return board
}

function mazeTools(t,s,ds){
 if(t.phase!=='play')return '';
 const prev=t.history.at(-2)?.at;
 const back=needsBack(t,s,ds);
 const light=dot(0,0,15,t.guides?sun:'#c9b6ed',purple,3)+repeat(8,i=>g(0,0,line('M0 -23V-28',purple,5),1,i*45));
 return rules(t,s)+mazeButton(1098,260,'cmHelp','ひかるガイド',light)+
  (prev!=null?mazeButton(1098,396,'cmBack','もどる',line(backArrow,purple,8),back):
   t.tutorial?mazeButton(1098,136,'cmReplay','おてほん',path('M-10 -17L18 0 -10 17Z',purple,purple,6)):'')
}


function seenDemo(){
 return !!state.flags.mazeDemo
}

function demoArt(t){
 const n=t.cfg.n;
 const blocked=neighbors(n,0).find(i=>t.board[i]===t.board[0]&&!t.rocks.includes(i));
 const open=t.solution[1];
 if(blocked!=null&&t.board[open]!==t.board[0]){
  return {blocked,art:flight(position(t,0),position(t,blocked),position(t,open),open)}
 }
 // 同色ルールなど、実際の盤面で基本の対比を示せないときだけ見本盤を重ねる。
 const [a,b]=t.order;
 const sample=box(-196,-186,392,372,36,'#e8dafa',sky,8)+line('M-75 75V-75H75','#ac91d5',9)+
  g(-75,-75,disc(a,0))+g(75,-75,group('cm-demo-miss',group('cm-disc',disc(a,1))))+
  g(-75,75,disc(b,2))+flight([-75,-75],[75,-75],[-75,75],2);
 return {art:box(-820,-520,1640,1040,0,'#41207488')+g(0,0,sample,1.36)}
}

function mazeArt(t){
 const s=t.history.at(-1),ds=distances(t,s),demo=t.phase==='demo'?demoArt(t):null;
 const friends=t.goals.map((goal,j)=>monkey(...position(t,goal),
  s.at===goal?'cm-feast':'cm-exc-'+rank(ds[j]))).join('');
 const fruit=demo?demo.art:g(...position(t,s.at),'<use href="#cm-fruit"/>',1,0,'class="cm-banana" pointer-events="none"');
 const board=group('cm-board',mazeBoard(t,s,ds,demo?.blocked));
 const shield=box(0,HEADER,1180,820-HEADER,0,'transparent',null,0,
  `id="cmShield" ${demo?'data-act="cmSkip"':t.phase==='move'?'':'display="none"'}`);
 return styles+defs+g(CX,CY,board+friends+fruit,mazeScale(t))+
  group('cm-tools',mazeTools(t,s,ds))+group('cm-message','','pointer-events="none"')+shield
}

function finishDemo(){
 if(q.phase!=='demo')return;
 clearTimeout(timers.reset);
 state.flags.mazeDemo=true;
 q.phase='play';save();drawPuzzle()
}

function bounce(i){
 const cell=scene.querySelector(`[data-act="cm-${i}"]`);
 cell.classList.remove('cm-miss');cell.getBoundingClientRect();cell.classList.add('cm-miss');
 const s=q.history.at(-1);
 if(q.guides&&neighbors(q.cfg.n,s.at).includes(i)&&!q.rocks.includes(i)){
  $('.cm-message').innerHTML=g(1098,521,group('cm-pair',
   bead(colorAt(q,s,s.at),-28,0,23)+bead(colorAt(q,s,i),28,0,23)))
 }
}

function chooseCell(i,undo=false){
 if(locked||q.phase!=='play')return;
 const s=q.history.at(-1);
 if(i===s.at||q.board[i]==null)return;
 state.session.touched=true;
 if(!undo){
  if(!neighbors(q.cfg.n,s.at).includes(i)||!canStep(q,s,i)){bounce(i);return}
  // 色が合っている隣のゴールに届けようとした時だけ、受け取り条件を採点する。
  if(!canFinish(q,s,i)){firstAnswer(false);bounce(i);return}
  if(q.limit&&s.steps>=q.limit){bounce(i);return}
 }
 q.phase='move';q.to=i;q.undo=undo;save();runIdle()
}

function mazeIdle(){
 const t=q;
 if(t.phase==='demo'){
  timers.reset=setTimeout(finishDemo,demoDuration);
  return
 }
 if(t.phase!=='move')return;
 const from=t.history.at(-1),to=t.undo?t.history.at(-2):step(t,from,t.to);
 const before=distances(t,from),ds=distances(t,to);
 const [sx,sy]=position(t,from.at),[ex,ey]=position(t,to.at);
 const banana=$('.cm-banana'),shield=$('#cmShield');
 shield.removeAttribute('display');
 $('.cm-guides')?.remove();
 const friends=scene.querySelectorAll('.cm-monkey');
 if(!t.goals.includes(to.at)){
  let delay=closerDuration;
  friends.forEach((node,j)=>{
   const level=rank(ds[j]),away=ds[j]>before[j];
   node.setAttribute('class','cm-monkey cm-exc-'+level);
   if(!away&&(ds[j]===before[j]||level!==rank(before[j])))return;
   if(away)delay=awayDuration;
   node.getBoundingClientRect();
   node.classList.add(away?'cm-away':'cm-closer')
  });
  timers.reset=setTimeout(()=>friends.forEach(node=>node.classList.remove('cm-away','cm-closer')),delay)
 }
 tween(moveDuration,u=>{
  const k=(1-Math.cos(pi*u))/2;
  banana.setAttribute('transform',`translate(${sx+(ex-sx)*k} ${sy+(ey-sy)*k})`)
 },()=>{
  if(t.undo){t.history.pop();t.colors.pop()}
  else{t.history.push(to);t.colors.push(colorAt(t,from,to.at))}
  delete t.to;delete t.undo;
  if(t.goals.includes(to.at)){
   t.phase='done';win();return
  }
  t.phase='play';save();
  // お猿さんは差し替えず、移動開始からの反応を最後まで見せる。
  $('.cm-board').innerHTML=mazeBoard(t,to,ds);
  $('.cm-tools').innerHTML=mazeTools(t,to,ds);
  shield.setAttribute('display','none')
 });
 return stopMotion
}

function mazeAction(act){
 if(!act.startsWith('cm'))return false;
 if(act==='cmSkip'){finishDemo();return true}
 if(q.phase!=='play')return true;
 if(act.startsWith('cm-'))chooseCell(+act.slice(3));
 if(act==='cmBack'&&q.history.length>1)chooseCell(q.history.at(-2).at,true);
 if(act==='cmHelp'){q.guides=!q.guides;save();drawPuzzle()}
 if(act==='cmReplay'&&q.history.length===1){q.phase='demo';drawPuzzle();runIdle()}
 return true
}

function mazePreview(){
 return styles+defs+g(-38,158,g(-214,-129,tree,.77)+line('M0 0H150V150H0Z','#ad93df',9)+
  [0,2,0,1].map((c,i)=>g(i%2*150,Math.floor(i/2)*150,disc(c,i))).join('')+
  monkey(150,150,'cm-exc-2')+'<use href="#cm-fruit"/>',.75)
}

function mazeBridge(t){
 if(!t?.cfg?.n||!t.history?.length||!t.goals?.length||!t.order?.length||
  ![t.history,t.board,t.goals,t.order,t.changers,t.rocks,t.fruits,t.signs,t.fruitKinds].every(Array.isArray)||
  t.board.length!==t.cfg.n**2||!t.board.every(c=>palette[c])||!t.order.every(c=>palette[c])||
  !t.history.every(p=>p&&palette[t.board[p.at]]))return '';
 const s=t.history.at(-1),arrived=t.goals.includes(s.at);
 // 案内と操作を外し、色が変わった丸も盤面は到着後、光は踏んだ時の色にする。
 const board=mazeBoard({...t,phase:'done'},s).replace(/<g role="button" [^>]*?(class="cm-cell[^"]*")[^>]*>/g,'<g $1>');
 const gap=Math.min(130,790/Math.max(1,t.history.length-1));
 const trail=t.history.map(({at},i)=>{
  const color=t.colors?.[i]??colorAt(t,s,at);
  const glow=dot(0,0,67,'url(#cm-halo)',sky,10)+dot(0,0,67,'none',palette[color]?.mid,5)+spark(-39,-34,23);
  return g(...position(t,at),group('bridgeFlash',glow,`style="--delay:${Math.round(i*gap)}ms"`))
 }).join('');
 const banana=group('cm-banana','<use href="#cm-fruit"/>');
 const friends=t.goals.map((goal,j)=>{
  const happy=arrived?s.at===goal:j===0;
  const body=monkey(0,0,happy?'cm-feast':'');
  if(!happy)return g(...position(t,goal),body);
  // バナナを猿と同じ階層に置くと、本編の手渡しと三口の動きがそのまま使える。
  const stars=[[-83,-35],[-59,-107],[17,-115],[93,-69],[84,10]].map(([dx,dy],i)=>
   g(46,-43,group('burst',path(starShape(i%2?14:19),sun,'#ed8d18',2.5),
    `style="--dx:${dx}px;--dy:${dy}px;animation-delay:.62s"`))).join('');
  return g(...position(t,goal),group('beat',body+(arrived?banana:''),
   'style="animation-delay:.9s"')+stars)
 }).join('');
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+styles+defs+
  g(CX,CY,group('bridgeMaze',board+trail+(arrived?'':g(...position(t,s.at),banana))+friends),mazeScale(t)))
}

registerType('maze',{
 title:'いろをかえてわたるめいろ',name:'色を変えて渡る迷路',preview:mazePreview,
 spec:mazeSpec,generate:makeMaze,draw:mazeArt,bridge:mazeBridge,answer:i=>chooseCell(i),action:mazeAction,
 field:'#d4c4fe',background:mazeBackground,bar:'#6741ad',idle:mazeIdle,
 points:t=>{const [x,y]=position(t,t.history.at(-1).at),k=mazeScale(t);return [[CX+x*k,CY+y*k]]},
 describe:t=>({part:'strand',colors:t.colors.slice(),number:t.colors.length,color:t.colors[0]})
});
