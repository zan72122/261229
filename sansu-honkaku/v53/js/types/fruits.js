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

const basketX=178, basketY=211;
const coords=i=>[390+244*(i%3),158+206*Math.floor(i/3)];
function orchardApple() {
  return line('M-2-34Q-3-55 7-64','#773825',8)+
    path('M2-48Q11-74 41-64Q31-41 2-48','#9ee933','#2e922b',3.5)+
    path('M0-36C-60-63-77 8-40 47Q-24 64 0 55Q27 64 40 46C74 6 62-63 0-36Z','#ff3335','#cd1823',4.5)+
    path('M-52 4C-50 36-24 45-8 41Q35 46 48-20C65 4 49 65 0 53C-38 64-51 23-52 4','#e91b29')+
    line('M-38-7Q-36-22-22-24','#ffb1a6',10)+dot(-39,8,4,'#fff3d7')+
    line('M-12-34Q0-28 11-34','#d51b24',5);
}
function tree() {
  const crown='M73 311Q42 244 107 186Q90 103 180 98Q215 40 287 71Q343-4 436 25Q496-14 576 15Q648-18 722 23Q803-10 866 50Q944 26 983 98Q1066 90 1063 180Q1149 217 1102 301Q1166 363 1104 425Q1142 514 1066 543Q1072 622 991 630Q960 708 877 675Q813 723 749 697Q691 744 613 713Q547 755 463 709Q363 742 315 684Q225 710 204 648Q115 647 120 569Q37 541 79 464Q7 402 73 311Z';
  const leaf=path('M0 0Q-29 1-29-25Q-4-24 0 0M5-2Q9-33 34-32Q32-7 5-2','#00bd71');
  const leafs=[[151,341,-10],[253,462,24],[157,541,-25],[282,616,8],[484,691,7],
    [755,65,-10],[508,243,6],[761,479,19],[1007,255,-22],[1051,406,9],[964,656,-13],[665,689,-30],[312,57,0]];
  return path('M508 640Q548 755 487 885H709Q636 750 672 640Z','#cc743d','#a15b2f',6)+
    line('M556 691Q565 768 549 817M626 667L617 771','#ec9751',16)+
    g(0,11,path(crown,'#04bd71'))+path(crown,'#03d982')+
    leafs.map(([x,y,r],i)=>g(x,y,leaf,i%2?.76:.62,r)).join('')+
    [[255,74],[183,407],[316,282],[391,675],[500,107],[530,464],[618,38],[774,275],[959,75],[993,501],[722,636],[255,563]]
      .map(([x,y],i)=>dot(x,y,5+i%3,['#ffdc52','#8affdb','#99e5ff','#ffadc8'][i%4] )).join('');
}
function basketBird(picked) {
  const wing=path('M-34 7C-48-3-74-34-82-19Q-87-11-75 1Q-95-3-85 13Q-99 24-74 31Q-55 40-32 24','#228dde','#087bbc',4)+
    line('M-74 5L-62 11M-74 19L-63 21','#52c7ff',5);
  const eyes=group('blink',[-18,18].map(x=>
    oval(x,2,7,10,'#173558')+dot(x-2,0,2.5,'white')).join(''));
  const head=mirror(wing)+
    path('M-7-36Q-24-68-3-60L6-47Q26-68 25-50L16-33','#22bfe8','#0697d3',4)+
    oval(0,6,46,46,'#19cbee','#0697d3',4)+oval(0,24,34,25,'#f3ffff')+
    group('open',eyes)+group('happy',line('M-27 5Q-19-9-11 5M11 5Q19-9 27 5','#163a55',5))+
    oval(-32,12,8,5,'#ff9fa5')+oval(32,12,8,5,'#ff9fa5')+
    path('M-12 14Q0 1 12 14Q0 30-12 14','#ffb827','#ea8919',2.5);
  const handle='M-74 10C-71-90 71-90 74 10';
  const basket=line(handle,'#ad6121',14)+line(handle,'#ffcd5e',7)+
    oval(0,12,87,16,'#a95523')+picked+
    path('M-85 14L-76 68Q-73 86-53 86H53Q73 86 76 68L85 14Z','#ffbf3d','#a75c21',5)+
    repeat(7,i=>line(`M${(i-3)*21} 19L${(i-3)*18} 77`,'#e99928',7))+
    repeat(3,i=>line(`M${-73+i*3} ${34+17*i}H${73-i*3}`,'#ffe783',8))+
    box(-91,6,182,19,10,'#ffdc6d','#ae6522',4)+line('M-79 12H64','#fff2ac',4);
  return basket+g(0,-112,head)+
    [-19,19].map(x=>oval(x,-63,11,7,'#ffbd33','#e1851f',3)).join('')+
    box(-97,-180,194,272,26,'transparent');
}

function appleSlot() {
  const bush='M-65-69Q-37-94-7-78Q27-97 59-77Q101-74 95-36Q126-3 100 30Q104 63 66 67Q41 94 7 80Q-19 100-56 75Q-99 79-96 41Q-124 14-104-22Q-111-61-65-69Z';
  const recess=path(bush,'#02b16a')+g(0,1,path(bush,'#04935c'),.94)+
    oval(0,3,74,71,'#007c51')+oval(0,8,71,66,'#20b977');
  const light=dot(0,0,88,'#ffec46','#ffffce',6)+dot(0,0,75,'#ffffb3');
  const sparks=spark(69,-48,36)+spark(-76,20,30)+spark(-60,-59,19,'#fff56a')+spark(60,62,17);
  return recess+group('flash',light)+group('orchardFruit',orchardApple())+group('flash',sparks)+
    box(-105,-92,210,184,40,'transparent');
}

function basketPlace(i,n){
 const k=n<=3?.46:n===4?.35:n===5?.28:.23;
 return {x:(i-(n-1)/2)*(n<=3?51:144/n),y:n<=3?-12:-7,k}
}
function fruitsArt(t){
 const slots=repeat(9,i=>{
  const taken=t.selected.includes(i),label=`${Math.floor(i/3)+1}行${i%3+1}列のりんご`;
  const attrs=`class="slot${taken?' taken':''}" data-index="${i}" data-slot="${i}" data-value="${i}" aria-pressed="${taken}"`;
  return g(...coords(i),action('slot-'+i,appleSlot(),label,attrs))
 });
 const picked=t.selected.map((id,i)=>{
  const {x,y,k}=basketPlace(i,t.answer.length);
  return g(x,y,pickedArt(id,count(orchardApple(),i)),k)
 }).join('');
 const bird=action('remind',basketBird(group('picked',picked,'id="picked"')),'光るりんごをもう一度見る','id="replay"');
 return belowBar(slots+g(basketX,basketY,bird))
}
function fruitLight(i){
 for(const el of scene.querySelectorAll('.slot.lit'))el.classList.remove('lit','guide');
 q.lit=i==null?[]:[i];
 if(i!=null){
  const slot=scene.querySelector(`[data-slot="${i}"]`);
  slot.classList.add('lit');
  if(q.hint===2)slot.classList.add('guide')
 }
}
function remindFruits(){
 clearTimeout(timers.idle);
 if(q.hint===2)fruitLight(q.answer.find(i=>!q.selected.includes(i)));
 else timers.idle=setTimeout(showFruits,6800)
}
// 最初の提示が終われば順不同で集められる。鳥の再提示中も操作可。
function showFruits(){
 clearTimeout(timers.idle);
 const remaining=q.answer.filter(i=>!q.selected.includes(i));
 function next(){
  fruitLight(remaining.shift());
  if(!q.lit.length){q.phase='answer';remindFruits();return}
  tone(960,0,.32,.042);
  timers.idle=setTimeout(next,920)
 }
 next()
}

function pickApple(i){
 if(q.selected.includes(i))return;
 state.session.touched=true;
 clearTimeout(timers.idle);fruitLight(null);
 if(!q.answer.includes(i)){
  wrong(i);
  if(q.hint===1)showFruits();else remindFruits();
  return
 }
 q.selected.push(i);
 guideLast(q.answer.length-q.selected.length);
 const {x,y,k}=basketPlace(q.selected.length-1,q.answer.length);
 flyToPicked(i,orchardApple(),coords(i),basketX+x,basketY+y,k);
 if(q.selected.length===q.answer.length)win();
 else{tone(637,0,.22,.065);save();drawPuzzle();remindFruits()}
}
function fruitsPreview(){
 return g(0,0,g(-87,211,basketBird(''),.86)+repeat(3,i=>g(90,89+127*i,appleSlot(),.64)))
}
function harvest(items){
 const n=items.length,rows=Math.ceil(n/9),cols=Math.ceil(n/rows),pitch=Math.min(68,272/cols);
 // 最大27個。少数なら90ms間隔、多いときも最後の実に600ms以上を残す。
 const gap=Math.min(90,900/Math.max(1,n-1)),flight=1500-gap*(n-1);
 const handle='M-122 0C-120-159 120-159 122 0';
 const back=oval(0,82,151,12,'#b981342e')+line(handle,'#a75c21',20)+line(handle,'#ffcb58',10)+
  oval(0,0,146,24,'#a85527','#863f1a',5);
 const front=path('M-146 0L-128 62Q-124 82-101 82H101Q124 82 128 62L146 0Z','#ffbb39','#a75c21',6)+
  repeat(9,i=>line(`M${(i-4)*30} 12L${(i-4)*26} 74`,'#df8726',10))+
  line('M-129 34H129M-122 57H122','#ffe483',10)+
  box(-155,-7,310,26,13,'#ffcc51','#a75c21',5)+line('M-139 1H121','#fff3ac',6);
 const fruit=items.map(([x,y,art,k,diameter=90],j)=>{
  const row=Math.floor(j/cols),width=Math.min(cols,n-row*cols);
  const dx=CX+(j%cols-(width-1)/2)*pitch-x;
  // 小さい実も大きい実も、縁から顔がのぞく高さにそろえる。
  const dy=703-(.28+(rows-1-row)*.86)*pitch-y;
  const rise=Math.min(y-76,110+Math.abs(dx)*.15);
  const style=`style="--delay:${j*gap}ms;--flight:${flight}ms;--dx:${dx}px;--rise:${-rise}px;--dy:${dy}px;--size:${pitch/(diameter*k)}"`;
  return g(x,y,group('bridgeFruitX',group('bridgeFruitY',g(0,0,art,k)),style))
 }).join('');
 // 後ろの取っ手と手前の縁の間に実を入れる。
 return g(CX,712,back)+fruit+g(CX,712,front)
}
savedBoard('fruits',{
 title:'フルーツあつめ',name:'フルーツあつめ',preview:fruitsPreview,
 field:'#fffb76',bar:'#109c70',background:()=>belowBar(tree()),
 draw:fruitsArt,answer:pickApple,hint:hintStage,
 bridge:t=>harvest(t.selected.map(i=>{
  const [x,y]=coords(i);
  return [x,y+HEADER,orchardApple(),1,120]
 })),
 idle(){
  q.lit=[];
  if(q.hint===2)remindFruits();else timers.idle=setTimeout(showFruits,510)
 },
 action(act){
  if(act!=='remind'&&!act.startsWith('slot-'))return false;
  if(q.phase==='answer'){
   if(act==='remind')showFruits();else game().answer(Number(act.slice(5)))
  }
  return true
 },
 points:[[258,317]],
 describe:t=>({...gemPart(t.answer.length,t.answer[0]),positions:t.answer.slice().sort((a,b)=>a-b).join()})
});

// フルーツあつめ。地形を決めてから解を1本引き、その途中にだけ実を置く。
{
// . は通路、o は穴、- は地形の外。行ごとに空白で区切る。
const maps=(a,b=a,c=b)=>[a,a,b,b,c];
const lessons=[
 ['center',   [4,4,5,5,6],{start:'center',goal:'edge',extra:0,branches:0,
  maps:maps('..... ..... .....')}],
 ['holesbent',[5,5,6,6,7],{start:'edge',goal:'edge',extra:0,branches:0,
  maps:maps('..-- ..-- .... ....','..... .o... ..... .....','-...- ..... .o... ..... -...-')}],
 ['spurs',    [6,6,7,7,8],{start:'edge',goal:'edge',extra:0,branches:3,
  maps:maps('-.-- .... .... ....','.---. ..... ..... .....','.-.-. ..... ..... ..... .....')}],
 ['compound', [8,9,10,11,12],{start:'center',goal:'edge',extra:1,branches:0,
  maps:maps('.---- ....- ..... .o... .....','.---. ..... ..... .o... ...--','.---. ..... ..... .o.o. .....')}],
 // st5 は解19マスと枝3マスを確保するため、上辺中央も通路にする。
 ['grand',    [9,10,11,12,13],{start:'center',goal:'inner',extra:2,branches:3,
  maps:maps('.---. ..... .o.o. ..... .....','..... .o... ..... ...o. .....','..... .o.o. ..... .o... .....')}],
 ['wide',     [10,11,12,13,14],{start:'edge',goal:'edge',extra:3,branches:3,
  maps:maps('...... ...... .o.... ...... ......','...... .o.... ...... ....o. ......','...... .o..o. ...... ...... ....--')}],
 ['inner',    [11,12,13,14,15],{start:'inner',goal:'inner',extra:3,branches:0,
  maps:maps('...... ...... ...... ...... ......','...... .o.... ...... ....o. ......','...... .o.... ..oo.. ...... ......')}],
 ['maze',     [12,13,14,15,16],{start:'edge',goal:'edge',extra:4,branches:3,
  maps:maps('...... ...... .oo... ...... ...... ......','..--.. ...... .o.... ...... ....o. ......','...... .o..o. ...... ..oo.. ...... ......')}],
 // st5 は中央から端まで26マス以上通れるよう、上辺の切り欠きを1列ずらす。
 ['dense',    [13,14,15,16,17],{start:'center',goal:'edge',extra:5,branches:0,
  maps:maps('...... .o..o. ...... .o..o. ...... ......','...... .o.... .o..o. ...... .o.... ......','...--. .o..o. ...... ..oo.. .o.... ......')}],
 ['max',      [14,15,16,17,18],{start:'inner',goal:'inner',extra:6,branches:3,
  maps:maps('....... ....... .o..... ....... .....o. .......','....... .o..... ....... ..o.o.. ....... .......','....... .o..o.. ....... ..o.o.. .o..... .......')}],
 // S,G は両端、* は必ず置く実。min は両端を含む道の長さ。
 ['bentDeep',[15,16,17,18,19],{min:30,map:'..----. ....o.. .o...o. ....... -Go.... .S..o.. ...--..'}],
 ['inland',[16,17,18,19,20],{min:31,map:'--..... -o....- -.G.... -.Soo.. ....... .o.o..- .......'}],
 ['forks',[17,18,19,20,21],{min:31,map:'--...... .o....o. ........ .S.o.... ..G..o.- ..o.o... .--.----'}],
 ['corners',[18,19,20,21,22],{min:33,map:'*..---.* .o.oG... ...o.oo. .o.ooo.. ........ .So..... *.--...*'}],
 ['orchard',[20,21,22,23,24],{min:35,map:'.....--- ......o- .o.o.... .ooo..o- .ooG.... .o..o.S. ..o..o.. -.......'}],
 ['checker',[20,21,22,23,24],{min:35,map:'-.....- -.o...- ..o.... .o.G... .o...o- .o.ooS. .......'}],
 ['colorBias',[21,22,23,24,25],{min:36,map:'....... ....o.. .ooS..- ..o...- -.o.... -....G. --..-..'}],
 ['either',[21,22,23,24,25],{min:35,map:'---*.--- .S...... -oooooo. ........ .oooooo- ........ -oooooo. .G...... -.------'}],
 ['backwards',[22,23,24,25,26],{min:35,map:'*....... .o...... .oo....- ..oo..o- -Gooo... .o...... ....S..- .-------'}],
 ['shortest',[23,24,25,26,27],{min:37,map:'.....-.. .So....- ..ooo.o- ..o..... -oo...o. -o..oG.. -....... ....-..-'}]
];
const spec=lessonTable(lessons);
const replayLevel=replayRange(lessons.map(([,amount])=>[amount[0],amount.at(-1)]));
// 旧図鑑の部品から新しい問題を作るときは、現行の最小個数を下限にする。
const replayCount=src=>Math.max(lessons[0][1][0],src.number);
const levelFor=(lv,src)=>replayLevel(lv,src&&{number:replayCount(src)});
function terrain(mode,map,flip){
 let grid=map.split(' ');
 if(flip&1)grid.reverse();
 if(flip&2)grid=grid.map(row=>[...row].reverse().join(''));
 const cols=grid[0].length,rows=grid.length,mask=grid.join('');
 const indices=seq(mask.length,i=>i);
 return {mode,cols,rows,cells:indices.filter(i=>mask[i]==='.'),holes:indices.filter(i=>mask[i]==='o')}
}
function adjacent({cols},i,j){
 return Math.abs(i%cols-j%cols)+Math.abs(Math.floor(i/cols)-Math.floor(j/cols))===1
}
const neighbors=(t,i)=>t.cells.filter(j=>adjacent(t,i,j));
const remaining=(t,route=t.path)=>t.fruits.filter(i=>!route.includes(i)).length;
const solved=(t,route=t.path)=>route.at(-1)===t.goal&&!remaining(t,route)&&(!t.shortest||route.length===t.shortest);

// 生成時は枝先を始点・終点に使わない。ヒントでは今の道を残したまま延ばせるか調べる。
function findRoute(t,prefixes,finish,maxLength=t.cells.length,order=shuffle){
 const links=[];
 for(const i of t.cells)links[i]=order(neighbors(t,i));
 // すべての始点で訪問上限を共有し、ヒント時の探索も打ち切る。
 let budget=10000;
 function extend(route){
  if(!budget)return false;
  budget--;
  const last=route.at(-1);
  if(finish(route))return true;
  if(last===t.goal||route.length>=maxLength)return false;
  for(const i of links[last]){
   if(route.includes(i))continue;
   route.push(i);
   if(extend(route))return true;
   route.pop();
   if(!budget)return false
  }
  return false
 }
 return prefixes.find(extend)
}
function tryBoard(cfg,total,map,flip,extra,order=shuffle){
 const t=terrain(cfg.mode,map,flip),{cells,cols,rows}=t;
 const min=total+2+extra,max=cells.length-cfg.branches;
 if(min>max)return;
 const edge=i=>i<cols||i>=cols*(rows-1)||i%cols===0||i%cols===cols-1;
 const ends=cells.filter(i=>neighbors(t,i).length>1);
 // 偶数幅・偶数高さでも中央に最も近い通路を選ぶ。同距離なら番号が小さい方。
 const distance=i=>(i%cols-(cols-1)/2)**2+(Math.floor(i/cols)-(rows-1)/2)**2;
 const starts=cfg.start==='center'?[ends.reduce((a,b)=>distance(a)<=distance(b)?a:b)]:
  order(ends.filter(i=>edge(i)===(cfg.start==='edge')));
 const goals=ends.filter(i=>edge(i)===(cfg.goal==='edge'));
 const solution=findRoute(t,starts.map(i=>[i]),route=>route.length>=min&&goals.includes(route.at(-1)),max,order);
 if(!solution)return;
 const start=solution[0],goal=solution.at(-1),fruits=shuffle(solution.slice(1,-1)).slice(0,total);
 Object.assign(t,{start,goal,solution,fruits,path:[start]});
 // 配置後に、実の個数・通路・隣接・重複・ゴール到達・道の外に残る枝を確認する。
 if(fruits.length!==total||new Set(fruits).size!==total||new Set(solution).size!==solution.length||
    cells.length-solution.length<cfg.branches||
    !solution.every((i,k)=>cells.includes(i)&&(!k||adjacent(t,solution[k-1],i)))||!solved(t,solution))
  return;
 return t
}
// 固定地形だけを初回に全探索する。反転や転置で道の長さ・分岐は変わらない。
const routeCache=new Map();
const colorOf=(t,i)=>(i%t.cols+Math.floor(i/t.cols))%2;
function routesFor(cfg){
 if(routeCache.has(cfg.map))return routeCache.get(cfg.map);
 const mask=cfg.map.replaceAll(' ',''),base=terrain(cfg.mode,cfg.map.replace(/[SG*]/g,'.'),0);
 const start=mask.indexOf('S'),goal=mask.indexOf('G'),must=base.cells.filter(i=>mask[i]==='*');
 const edges=new Map(base.cells.map(i=>[i,neighbors(base,i)]));
 const routes=[],route=[start];
 function walk(i){
  if(i===goal){routes.push(route.slice());return}
  for(const j of edges.get(i)){
   if(route.includes(j))continue;
   route.push(j);walk(j);route.pop()
  }
 }
 walk(start);
 // L16 は両端が同色、L17 は異色。開始色を全部通すと、他色を飛ばせるのは1マスだけ。
 const checker=['checker','colorBias'].includes(cfg.mode);
 if(checker)must.push(...base.cells.filter(i=>i!==start&&i!==goal&&colorOf(base,i)===colorOf(base,start)));
 const best=cfg.mode==='shortest';
 const candidates=routes.filter(r=>r.length>=cfg.min&&must.every(i=>r.includes(i))&&
  (!best||routes.some(other=>other.length>r.length&&r.every(i=>other.includes(i)))));
 const data={base,routes,candidates,must,checker};
 routeCache.set(cfg.map,data);return data
}
function orchardBoard(cfg,total){
 const {base,routes,candidates,must,checker}=routesFor(cfg);
 let route=pick(candidates);
 const slots=shuffle(route.slice(1,-1).filter(i=>!must.includes(i)));
 if(cfg.mode==='corners'){
  const near=i=>Math.min(i%base.cols,base.cols-1-i%base.cols)+
   Math.min(Math.floor(i/base.cols),base.rows-1-Math.floor(i/base.cols));
  slots.sort((a,b)=>near(a)-near(b))
 }
 const chosen=shuffle(must.concat(slots.slice(0,total-must.length)));
 // より長い迂回路のある道から実を選び、全回収路の最短長を確定する。同長の別解も可。
 const optimal=cfg.mode==='shortest';
 if(optimal)for(const r of routes)if(r.length<route.length&&chosen.every(i=>r.includes(i)))route=r;
 const flip=pick(range(0,7)),swap=flip&4,cols=swap?base.rows:base.cols,rows=swap?base.cols:base.rows;
 function turn(i){
  const x=i%base.cols,y=Math.floor(i/base.cols);
  const col=flip&1?base.cols-1-x:x,row=flip&2?base.rows-1-y:y;
  return swap?col*cols+row:row*cols+col
 }
 const solution=route.map(turn),start=solution[0];
 return {mode:cfg.mode,cols,rows,cells:base.cells.map(turn),holes:base.holes.map(turn),checker,
  fruits:chosen.map(turn),solution,start,goal:solution.at(-1),path:[start],shortest:optimal?route.length:0}
}
function generate(cfg,src){
 const total=src?replayCount(src):cfg.n;
 if(cfg.map)return orchardBoard(cfg,total);
 const flip=(pick([true,false])?1:0)|(pick([true,false])?2:0);
 const extra=cfg.extra+Math.floor((cfg.st-1+pick([0,1]))/2);
 const candidates=[...new Set([cfg.maps[cfg.st-1],...cfg.maps])];
 // 指定地図の上下・左右反転、同レベルの別地図を試してから空きマスを1つずつ減らす。
 for(let gap=extra;gap>=0;gap--){
  for(const map of candidates){
   for(let turn=0;turn<4;turn++){
    const t=tryBoard(cfg,total,map,flip^turn,gap);
    if(t)return t
   }
  }
 }
 // 最後は通路が最少の地図で、全レベルの最大個数まで確認済みの固定順で探索する。
 const size=map=>map.match(/\./g).length;
 const smallest=candidates.reduce((a,b)=>size(a)<=size(b)?a:b);
 return tryBoard(cfg,total,smallest,0,0,a=>a)
}
function nextCell(t){
 if(t.path.every((i,k)=>i===t.solution[k]))return t.solution[t.path.length];
 const other=findRoute(t,[t.path.slice()],route=>solved(t,route),t.shortest||t.cells.length);
 return other?.[t.path.length]??t.path.at(-2)
}
const cellSize=t=>Math.min(212,766/t.cols,676/t.rows);
function locationOf(t,i){
 const pitch=cellSize(t);
 return [750+(i%t.cols-(t.cols-1)/2)*pitch,CY+(Math.floor(i/t.cols)-(t.rows-1)/2)*pitch]
}
function fruitBridge(t){
 const scale=cellSize(t)/140;
 return harvest(t.path.filter(i=>t.fruits.includes(i)).map(i=>{
  const [x,y]=locationOf(t,i);
  return [x,y+4*scale,t.fruits.indexOf(i)%2?orange(i):apple(i),.97*scale]
 }))
}
function controlsFor(t,back){
 const left=remaining(t),canUndo=t.path.length>1;
 const message=back?'ひとつ もどろう':t.shortest?(t.path.length-1)+' ／ '+(t.shortest-1)+' ほ':left?'となりを タップ':solved(t)?'できた！':'ゴールへ いこう';
 const card=pad(298,348,cream,'#e8b953',34)+
  words(0,-125,'ぜんぶ あつめて',31)+words(0,-80,t.shortest?'いちばん みじかく':'ゴールへ いこう',t.shortest?27:31)+
  box(-126,-37,252,93,28,'#d4f5e6')+words(-76,10,'あと',29,'#126552')+
  numeral(left,13,10,1.65,'#086653')+words(92,10,'こ',29,'#126552')+
  words(0,94,'とおるのは １かい',25)+words(0,137,message,28,'#086653');
 const undo=line('M-21-11H5Q22-11 22 5T5 21H-8M-8-24L-22-11L-8 2',sky,8);
 const bulb=path('M-10 10Q-10 6-16 0A21 21 0 1 1 16 0Q10 6 10 10Z','#fffac2','#82441e',4)+
  line('M-8 18H8M-4 25H4','#82441e',5)+line('M-10-12Q-9-18-2-19',sky,5);
 const button=keyCap(0,0,267,96,g(-82,0,undo)+words(28,0,'もどす',35,sky),back,
  canUndo?'#1681c6':'#90b4bc',canUndo?'#12528e':'#678e9b');
 const hint=keyCap(0,0,267,96,g(-82,0,bulb)+words(28,0,'ヒント',35,'#793e19'),false,'#ffda47','#bf741d');
 return g(185,285,card)+g(185,554,canUndo?action('undo',button,'１マス もどす'):button)+
  g(185,694,action('hint',hint,'つぎの １マスの ヒント'))
}
function draw(t){
 // 変更前のv5で中断した問題だけ、再開時に新しい盤面を用意する。v4は専用のdrawを使う。
 if(!t.path){
  const s=state.session,src=s.sources?.[s.done.length],level=levelFor(t.level,src);
  Object.assign(t,generate(spec(level,t.st),src),{level,hint:0});save()
 }
 const here=t.path.at(-1),prev=t.path.at(-2),won=solved(t);
 const stuck=!won&&(here===t.goal||t.shortest&&t.path.length>=t.shortest||neighbors(t,here).every(i=>t.path.includes(i)));
 const guide=t.hint&&!won?nextCell(t):null,back=stuck||guide===prev;
 const pos=i=>locationOf(t,i),scale=cellSize(t)/140;
 const flag=line('M-22 10V-45','#77412d',7)+path('M-20-45L31-28L-20-10Z','#ff5051','#c63940',4)+
  dot(-22,-47,6,sun,'#ac6522',2)+line('M-34 12H-9','#77412d',6);
 const holes=t.holes.map(i=>g(...pos(i),box(-63,-62,126,126,26,'#077556','#00af6c',6)+
  box(-54,-49,108,101,21,'#109469')+line('M-27-16L-20-11M14 21L24 13','#087f5d',8),scale)).join('');
 let tiles='',marks='';
 for(const i of t.cells){
  const taken=t.path.includes(i),start=i===t.start,goal=i===t.goal,k=t.fruits.indexOf(i);
  const label=start?'スタート':goal?'ゴール':'';
  const fill=t.checker?(colorOf(t,i)?'#a5e3fc':'#fff1bf'):goal?'#ffdf71':start?'#a5efff':taken?'#bbf1ef':'#fffbed';
  const tile=box(-66,-60,132,132,21,'#078367')+box(-66,-66,132,132,21,fill,'#159a76',3);
  const name=label||(!taken&&k>=0?(k%2?'みかん':'りんご'):'マス');
  const desc=`${Math.floor(i/t.cols)+1}行${i%t.cols+1}列 ${name}${i===here?' いまここ':i===prev?' もどす':''}`;
  tiles+=g(...pos(i),action('cell-'+i,tile,desc,`aria-pressed="${taken}"`),scale);
  let art='';
  if(i===here){
   art=g(0,label?-15:0,dot(0,0,45,sky,'#158acb',5)+g(2,10,bird(false),.75))
  }else if(goal)art=flag;
  else if(taken)art=k<0?dot(0,0,8,sky):path(starShape(18),sun,sky,3);
  else if(k>=0)art=g(0,4,k%2?orange(i):apple(i),.97);
  else art=dot(0,0,8,'#d8d7b7');
  if(label)art+=box(-56,22,112,36,16,start?'#146aa3':'#a84522')+words(0,40,label,23,sky);
  if(i===guide)art+=group('pulse',box(-61,-61,122,122,18,'none','#ff8c12',10));
  marks+=g(...pos(i),art,scale)
 }
 const d=t.path.map((i,j)=>(j?'L':'M')+pos(i).join(' ')).join('');
 const trail=line(d,'#1179b1',29*scale)+line(d,'#2bbdf0',19*scale);
 return controlsFor(t,back)+holes+tiles+group('trail',trail+marks,'pointer-events="none"')
}
function step(i){
 const here=q.path.at(-1);
 if(q.path.length>1&&i===q.path.at(-2)){
  q.path.pop();tone(523)
 }else{
  if(here===q.goal||!q.cells.includes(i)||q.path.includes(i)||!adjacent(q,here,i))return;
  q.path.push(i);
  const picked=q.fruits.includes(i);
  if(picked)guideLast(remaining(q));
  tone(picked?880:659)
 }
 q.hint=0;touchSave()
}
function check(){
 clearTimeout(timers.stable);
 if(locked||drag||document.hidden||page!=='play'||!solved(q))return;
 const current=q;
 timers.stable=setTimeout(()=>{
  if(q===current&&!drag&&!document.hidden&&solved(q))win()
 },800)
}
registerKazu('fruits',{spec,generate,levelFor,draw,bridge:fruitBridge,answer:step,afterDraw:check,
 action(act){
  if(act==='hint'){
   if(!q.hint&&!solved(q)){state.session.touched=true;wrong(act)}
   return true
  }
  if(act==='undo')step(q.path.at(-2));
  else if(act.startsWith('cell-'))step(Number(act.slice(5)));
  else return false;
  return true
 },
 points:t=>[locationOf(t,t.goal)],
 describe:t=>({...gemPart(t.fruits.length,t.start),positions:t.fruits.join(),start:t.start,goal:t.goal})
})
}
