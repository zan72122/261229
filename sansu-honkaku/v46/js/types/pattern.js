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

function clockTower(tiny=false){
  const red='#f9584c',brown='#954730';
  const windowColor='#673748';
  const shell=path('M-62 98 V-39 L0 -96 L62 -39 V98Z','#ffca68',brown,4)+
    rect(-74,89,148,17,6,red,brown,4)+
    mirror(path('M48 -51 V88 H58 V-47Z','#f5a540'))+
    path('M-75 -40 L0 -109 L75 -40',red,brown,17)+line('M-75 -40 L0 -109 L75 -40',red,11)+
    line('M-66 -49 L-35 -78','#ffb991',3.5)+
    dot(0,-108,9,sun,brown,3);
  const window=path('M-22 -23 V-46 A22 22 0 0 1 22 -46 V-23Z',windowColor,brown,3)+
    mirrorShutters()+group('towerBird',g(0,-37,bird(false),.66))+rect(-30,-26,60,8,3,red,brown,2.5);
  function mirrorShutters(){
    const panel=path('M-21 -24 V-46 A21 21 0 0 1 0 -67 V-24Z','#43b6c1',brown,2)+line('M-12 -54 V-30','#ffffff61',3)+dot(-5,-36,2.3,'#fffabf');
    return group('shutter left',panel)+`<g transform="scale(-1 1)">${group('shutter right',panel)}</g>`;
  }
  const hands=line('M-18 -14 L0 0 L21 -22',ink,5.6)+
    `<g class="hand" style="transform:rotate(108deg)">${line('M0 7 V-32','#f44e5a',3.4)}</g>`+dot(0,0,5.5,'#ed4760');
  const face=dot(0,0,48,brown)+dot(0,0,44,sky)+
    many(12,i=>g(0,0,line('M0 -39 V'+(i%3?-35:-32),i%3?'#8d8e98':ink,i%3?2.8:4.5),1,i*30))+hands;
  return (tiny?'':rect(-80,-120,160,230,15,'transparent'))+shell+window+g(0,35,face);
}

function rhythm(q){
 bgmDuck(5,q.row.length*.155+.3);
 stopTones(); // Automatic puzzle transitions let the previous praise finish.
 q.row.forEach((item,i)=>tone([523,587,659,784,880,988][item.note],i*.155,.17,.06));
 const nodes=scene.querySelectorAll('[data-beat]');
 nodes.forEach(n=>{n.classList.add('beat');n.style.animationDelay=n.dataset.beat*.155+'s'})
}

const patternSpec=logicTable([
 ['color',   {period:5,n:[10,10,11,11,12],size:[3,3,3,4,4],forms:1,colors:[3,4,5,5,5]}],
 ['shape',   {period:5,n:[10,11,12,12,13],size:[3,3,3,4,4],colors:1}],
 ['both',    {period:5,n:[10,11,12,12,13],size:[3,3,3,4,4]}],
 ['middle',  {period:5,n:[11,12,13,13,14],size:[3,3,3,4,4]}],
 ['six',     {period:6,n:[12,13,14,14,15],size:[3,3,3,4,4]}],
 ['grow',    {period:6,n:[10,11,12,12,13],size:[3,3,3,4,4],forms:1,colors:1}],
 ['dual',    {period:6,n:[12,13,14,14,15],size:[3,3,3,4,4],forms:3,colors:2}],
 ['reverse', {period:6,n:[12,13,14,14,15],size:[3,3,3,4,4],reverse:true}],
 ['double',  {period:6,n:[12,13,14,14,15],size:[3,3,3,4,4]}],
 ['compound',{period:[6,6,7,7,7],n:[14,15,16,16,17],size:[3,3,3,4,4],reverse:true}],
 ['woven',  {period:12,n:[15,16,17,18,19],size:[4,4,4,5,5]}],
 ['steps',  {n:[11,12,13,14,15],size:[3,4,4,5,5]}],
 ['backfill',{period:7,n:[15,16,17,18,19],reverse:true,size:[4,4,4,5,5]}],
 ['eight',  {period:8,n:[16,17,18,19,20],size:[4,4,4,5,5]}],
 ['tripleBeat',{period:6,n:[15,16,17,18,19],size:[4,4,4,5,5]}],
 ['far',    {period:5,n:13,skip:[12,19,26,33,41],size:[4,4,4,5,5]}],
 ['alternateBeats',{period:12,n:[15,16,17,18,19],size:[4,4,4,5,5]}],
 ['either', {n:[11,12,13,14,15],size:[3,4,4,5,5]}],
 ['rewind', {period:6,n:[14,15,16,17,18],reverse:true,size:[4,4,4,5,5]}],
 ['partners',{n:[11,12,13,14,15],links:[4,5,6,7,8],size:[4,4,4,5,5]}]
]);
const same=(a,b)=>a.form===b.form&&a.c===b.c&&a.amount===b.amount&&a.small===b.small;
function patternLevel(lv,src){
 if(!src)return lv;
 const mode=({AB:'both',ABC:'six',AAB:'middle',alternate:'color',triple:'six'})[src.mode]||src.mode;
 return nearestLevel(lv,l=>patternSpec(l,1).mode===mode)
}
// 上段との対応や遠い位置は、表示する列と答えを同じ規則から作る。
function extendedPattern(cfg,src){
 const {mode,n,size,reverse,skip=0,links}=cfg;
 const forms=shuffle(range(0,3)),colors=shuffle(range(0,4));
 const deck=shuffle(forms.flatMap(form=>colors.map(c=>({form,c,note:c}))));
 let period=cfg.period,base=deck.slice(0,period),above,rules;
 let row,gaps=[reverse?0:n-1];
 if(mode==='woven'){
  base=seq(12,i=>({form:forms[i%3],c:colors[i%4],note:i%6}));
  gaps.unshift(pick(range(2,n-4).filter(i=>i%3!==(n-1)%3&&i%4!==(n-1)%4)))
 }
 if(mode==='steps'){
  const start=pick(range(1,5));
  row=seq(n,i=>({...deck[0],amount:start+i*(i+1)/2,note:i%6}))
 }
 if(mode==='backfill')gaps.unshift(pick(range(2,n-3).filter(i=>i%period)));
 if(mode==='tripleBeat'){
  base=seq(6,i=>({form:forms[i%2],c:colors[i%3],small:i>=3,note:i}))
 }
 if(mode==='far')base=colors.map((c,i)=>({c,form:forms[0],note:i}));
 if(mode==='alternateBeats')base=seq(12,i=>i%2?deck[3+(i>>1)%2]:deck[(i>>1)%3]);
 if(mode==='either'){
  // 同じ3拍で始まり、最後の空欄では必ず答えの分かれる2周期。
  const alt=pick([4,5,6].filter(p=>(n-1)%p!==(n-1)%3));
  rules=shuffle([deck.slice(0,3),deck.slice(0,alt)]);
  base=pick(rules);period=base.length
 }
 if(mode==='rewind'){
  base=seq(6,i=>({form:forms[i%3],c:colors[i%2],note:i}));
  gaps=[1,0]
 }
 if(mode==='partners'){
  const keys=range(0,links-1);
  const ids=[...shuffle(keys),...seq(n-links,()=>pick(keys))];
  above=ids.map(i=>deck[i]);
  row=ids.map(i=>deck[links+i])
 }
 if(!row)row=seq(n,i=>base[(i+(i===n-1?skip:0))%period]);
 if(reverse)row.reverse();
 const choices=[];
 function add(item){
  if(choices.length<size&&!choices.some(v=>same(v,item)))choices.push(item)
 }
 gaps.forEach(i=>add(row[i]));
 const goal=choices[0];
 if(rules)rules.forEach(r=>add(r[(n-1)%r.length]));
 if(mode==='steps'){
  shuffle([-1,1,-2,2]).forEach(d=>add({...goal,amount:goal.amount+d}))
 }else{
  if(mode==='tripleBeat'){
   add({...goal,small:!goal.small});
   add({...goal,form:forms.find(f=>f!==goal.form)})
  }
  if(above)shuffle(row).forEach(add);
  colors.forEach((c,i)=>{
   add({...goal,c});
   if(i<forms.length&&mode!=='far')add({...goal,form:forms[i]})
  })
 }
 const options=shuffle(choices);
 if(options.findIndex(v=>same(v,goal))===src?.position)options.push(options.shift());
 return {mode,row,period,reverse,gaps,choices:options,filled:[],active:gaps[0],skip,above,rules}
}
function makePattern(cfg,src){
 if(cfg.lv>10)return extendedPattern(cfg,src);
 const {lv,mode,period,size,reverse}=cfg;
 // 図鑑の提示数が新しい段階の範囲に収まるときだけ引き継ぐ。
 const n=src&&src.number>=patternSpec(lv,1).n&&src.number<=patternSpec(lv,5).n?src.number:cfg.n;
 const forms=shuffle([0,1,2,3]),cs=shuffle([0,1,2,3,4]);
 // 形と色を1周期ぶん組み合わせる。dual は形が3拍、色が2拍。
 function cycle(values,count,previous){
  const ids=seq(period,i=>i%count),order=mode==='dual'?ids:shuffle(ids);
  const first=reverse?(n-1)%period:0;
  if(values[order[first]]===previous)values.push(values.shift());
  return order.map(i=>values[i])
 }
 const shapes=cycle(forms,cfg.forms??forms.length,src?.form);
 const colors=cycle(cs,cfg.colors??cs.length,src?.first);
 const base=seq(period,i=>({form:shapes[i],c:colors[i],note:i%6}));
 // grow はリズムだけを繰り返し、個数は周期をまたいで増やす。
 const row=seq(n,i=>mode==='grow'?{...base[i%period],amount:i+1}:base[i%period]);
 if(reverse)row.reverse();
 const end=reverse?0:n-1,gaps=[end];
 if(mode==='middle')gaps[0]=pick(seq(n-4,i=>i+2).filter(i=>String(i)!==src?.gaps));
 if(mode==='double'||mode==='compound'){
  // 2つの空欄は色も形も異なる位置にし、別の周期にそれぞれの見本を残す。
  const inside=seq(n-4,i=>i+2).filter(i=>row[i].form!==row[end].form&&row[i].c!==row[end].c);
  gaps.unshift(pick(inside))
 }
 const choices=gaps.map(i=>row[i]),goal=choices[0];
 function add(item){
  if(choices.length<size&&!choices.some(v=>same(v,item)))choices.push(item)
 }
 if(mode==='grow'){
  shuffle([-1,1,-2,2]).forEach(offset=>add({...goal,amount:n+offset}))
 }else if(gaps.length===2){
  const other=choices[1];
  shuffle([{...goal,c:other.c},{...goal,form:other.form}]).forEach(add)
 }else{
  const nearColors=cs.filter(c=>c!==goal.c),nearForms=forms.filter(f=>f!==goal.form);
  for(let i=0;i<3;i++){
   if(mode!=='shape')add({...goal,c:nearColors[i]});
   if(mode!=='color')add({...goal,form:nearForms[i]})
  }
 }
 const options=shuffle(choices);
 if(src&&options.findIndex(x=>same(x,goal))===src.position)options.push(options.shift());
 return {row,mode,period,reverse,gaps,choices:options,filled:[],active:gaps[0]}
}

function hill(w,h){
 return path(`M0 ${h*.68}q${w*.125} -110 ${w*.28} -14t${w*.37} 8Q${w*.85} ${h*.68-122} ${w} ${h*.68-15}V${h}H0Z`,'#a2e979')+
  path(`M0 ${h*.68-14}q${w*.2} 90 ${w*.46} 29t${w*.54} -16V${h}H0Z`,'#88d75a')
}

function patternExtras(){
 return control(177,'rhythm',icons.rhythm,'もういちど聴く')+
  g(0,160,group('skyBird',group('bob',bird()),'style="--from:-80px;--to:1260px"'))+
  g(1054,q.above?144:188,clockTower(),q.above?.60:.91,0,'id="tower"')
}

function symbol(item,k=1,i=0){
 const [c,edge,hi]=swatches[item.c];
 let body;
 if(item.form===0)body=dot(0,0,40,edge)+dot(-1,-3,38,c)+line('M-29 -13 Q-25 -22 -16 -26',hi,5)+dot(-9,-28,2.2,sky);
 if(item.form===1)body=g(0,3,path(starShape(49),edge,edge,2))+path(starShape(48),c)+line('M-12 -11 L-22 -10',hi,4);
 if(item.form===2)body=box(-37,-38,74,76,12,edge)+box(-37,-38,74,70,12,c)+line('M-28 -17V-22Q-28 -29 -18 -29H-11',hi,5);
 if(item.form===3){
  const d='M-42 21L-8 -39Q0 -51 8 -39L42 21Q50 35 34 35H-34Q-50 35 -42 21Z';
  body=g(0,4,path(d,edge))+path(d,c)+line('M-17 -8L-7 -25',hi,5)
 }
 return g(0,0,body+eyes(0,[3,-1,1,11][item.form],item.form===1?.88:1,i,13,'#ff9b8e'),k)
}
function blank(k,selected=true){
 return g(0,0,box(-71,-71,142,142,25,'#ffffff65',selected?'#24759d':'#ffffffcf',5,'stroke-dasharray="12 14"')+question(0,1,1.12,selected?'#22759e':'#65aecc'),k)
}
function patternPreview(){
 const set=[0,1,0,1].map(i=>({form:i,c:i}));
 return g(-193,0,hill(386,430))+
  repeat(4,i=>g((i-1.5)*91,153,i===3?blank(.51):group('sway',symbol(set[i],.9,i),phase(i))))+
  repeat(3,i=>g((i-1)*108,318,pad(89,85,sky,'#c2edeb',14)+symbol({form:i,c:i},.74,i)))
}
function rowPoint(i){return {x:CX+(i-(q.row.length-1)/2)*Math.min(178,1096/q.row.length),y:392}}
function patternToken(item,k,i){
 if(!item.amount)return symbol(item,item.small?k*.59:k,i);
 if(q.mode==='steps')return g(0,0,box(-45,-45,90,90,16,'#fffdeb','#327d9b',4)+
  numeral(item.amount,0,0,item.amount>99?.96:1.33,'#244d78'),k);
 const n=item.amount,step=n>12?12:17,r=n>12?5:7.3;
 return g(0,0,box(-43,-46,86,93,15,'#fffde8','#397aa7',3)+
  repeat(n,j=>dot(((j%4)-(Math.min(n-4*Math.floor(j/4),4)-1)/2)*19,-33+Math.floor(j/4)*step,r,swatches[item.c][0],swatches[item.c][1],1.6))+
  numeral(n,0,26,.79,'#244d78'),k)
}
function patternClues(k){
 const titles={woven:'いろと かたちの くりかえし',steps:'いくつずつ ふえている？',backfill:'みぎから たどろう',
  eight:'くりかえしを みつけよう',tripleBeat:'いろ・かたち・おおきさ',far:'ずっと さきは なにいろ？',
  alternateBeats:'ひとつ おきに みてみよう',either:'どちらの くりかえし？',rewind:'みぎから ふたつ もどろう',
  partners:'うえと したの ペアを さがそう'};
 if(!titles[q.mode])return '';
 let art=promptBar(titles[q.mode],135,650);
 if(q.above)art+=q.above.map((v,i)=>g(rowPoint(i).x,274,
  symbol(v,k,i)+line('M0 49V68M-7 61L0 68L7 61','#2381a1',4))).join('');
 if(q.rules)art+=q.rules.map((r,j)=>g(294+j*461,258,pad(413,93)+
  r.map((v,i)=>g((i-(r.length-1)/2)*64,0,symbol(v,.6,i))).join(''))).join('');
 if(q.skip)art+=q.row.map((_,i)=>{
  const last=i===q.row.length-1;
  return g(rowPoint(i).x,466,numeral(i+1+(last?q.skip:0),0,0,.76,'#23446d')+
   (last?repeat(3,j=>dot(-51+j*9,-69,3.3,'#23446d')):''))
 }).join('');
 return art
}
function patternArt(){
 const k=Math.min(1.72,10.48/q.row.length);
 let art=patternClues(k);
 if(q.reverse){
  const arrow=path('M-186-6H151V-20L189 0L151 20V6H-186Z','#23769d','#fff',3);
  // 旧版で中断した折り返しの問題だけ、左右から中央へ向かう矢印を使う。
  art+=q.period?g(CX,307,arrow,1,180):
   g(322,307,arrow)+g(858,307,arrow,1,180)+line('M590 273V480','#fff',5,'stroke-dasharray="9 12"')
 }
 q.row.forEach((item,i)=>{
  const {x,y}=rowPoint(i),empty=q.gaps.includes(i)&&!q.filled.includes(i),selected=i===q.active;
  if(empty){
   const guide=selected&&q.hint!=null;
   const goal=guide&&q.errors>=2?box(-45*k,-45*k,90*k,90*k,14*k,'#ffffff75','#ffab15',5,'stroke-dasharray="9 9"')+
    g(0,0,patternToken(item,k,i+1),1,0,'opacity=".57"'):blank(.63*k,selected);
   art+=g(x,y,action('gap'+i,guide?group('pulse',goal):goal,'空いているところ'))
  }else{
   art+=g(x,y,oval(0,58*k,29*k,4*k,'#288ba734')+
    group('token',count(group('sway',patternToken(item,k,i+1),phase(i)),i),`data-beat="${i}"`))
  }
 });
 q.choices.forEach((item,i)=>{
  const {x}=tray(i,q.choices.length);
  art+=piece(i,x,TY,pad(184,175)+patternToken(item,1.48,i),184,175)
 });
 return art
}
function dropSymbol(i,p,moved){
 let index=q.active;
 if(moved){
  index=q.gaps.filter(j=>!q.filled.includes(j)).sort((a,b)=>dist(p,rowPoint(a))-dist(p,rowPoint(b)))[0];
  if(dist(p,rowPoint(index))>110)return;
  q.active=index
 }
 if(!same(q.choices[i],q.row[index])){wrong(index);return}
 q.filled.push(index);q.hint=null;
 if(q.filled.length===q.gaps.length){win();return}
 guideLast(q.gaps.length-q.filled.length);
 tone(659);q.active=q.gaps.find(j=>!q.filled.includes(j));save();drawPuzzle()
}

function patternIdle(){
  let degrees=108;
  const hand=$('.hand'),el=$('.skyBird');
  timers.tick=setInterval(()=>{degrees+=6;hand.style.transform=`rotate(${degrees}deg)`},1000);
  function cross(){
   el.classList.add('flying');
   timers.reset=setTimeout(()=>el.classList.remove('flying'),6100);
   timers.idle=setTimeout(cross,32000)
  }
  timers.idle=setTimeout(cross,28000)
}

function patternBridge(t){
 if(!Array.isArray(t?.row)||!t.row.length)return '';
 const n=t.row.length,k=Math.min(1.72,10.48/n),gap=880/Math.max(1,n-1);
 const art=t.row.map((item,i)=>{
  if(!item||!swatches[item.c])return '';
  const {x,y}=t===q?rowPoint(i):{x:CX+(i-(n-1)/2)*Math.min(178,1096/n),y:392};
  let token;
  if(!item.amount)token=patternToken(item,k,i+1);
  else{
   // grow の点は元の位置に残し、数字だけの steps は同じ個数の点を十個ずつ並べる。
   const [fill,edge]=swatches[item.c],amount=item.amount;
   if(t.mode==='steps'){
    const rows=Math.ceil(amount/10);
    token=g(0,0,box(-45,-45,90,90,16,'#fffdeb','#327d9b',4)+repeat(amount,j=>
     dot((j%10-4.5)*7.7,(Math.floor(j/10)-(rows-1)/2)*7,2.9,fill,edge,.7)),k)
   }else{
    const step=amount>12?12:17,r=amount>12?5:7.3;
    token=g(0,0,box(-43,-46,86,93,15,'#fffde8','#397aa7',3)+repeat(amount,j=>{
     const row=Math.floor(j/4),width=Math.min(amount-4*row,4);
     return dot((j%4-(width-1)/2)*19,-33+row*step,r,fill,edge,1.6)
    }),k)
   }
  }
  const pair=t.above?.[i];
  const above=pair&&swatches[pair.c]?g(0,274-y,symbol(pair,k,i)):'';
  const light=t.gaps?.includes(i)?g(0,-78*k,group('bridgeFlash',spark(0,0,24))):'';
  return g(x,y,oval(0,58*k,29*k,4*k,'#288ba734')+
   group('bridgeHop',above+token,`style="--delay:${Math.round(i*gap)}ms"`)+light)
 }).join('');
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+group('solved',art))
}

registerType('pattern',{
 title:'つぎはなあに',name:'系列の続き',preview:patternPreview,
 spec:patternSpec,generate:makePattern,levelFor:patternLevel,draw:patternArt,bridge:patternBridge,answer:dropSymbol,hint:(t,index)=>index,
 tray:(i,n)=>({x:CX+(i-(n-1)/2)*233,y:TY}),moving:i=>patternToken(q.choices[i],1.48,i),
 background:()=>g(0,HEADER,hill(1180,820-HEADER)),extras:patternExtras,idle:patternIdle,onShow:rhythm,
 points:[[190,392],[CX,392],[990,392]],celebrate:()=>$('#tower').classList.add('calling'),
 action(act){
  if(act==='rhythm'){stopVoice();drawPuzzle();rhythm(q);return true}
  if(act.startsWith('gap')){q.active=Number(act.slice(3));save();drawPuzzle();return true}
 },
 describe:t=>({part:'strand',number:t.row.length,first:t.row[0].c,form:t.row[0].form,mode:t.mode,
  colors:t.row.map(x=>x.c),color:t.row[0].c,gaps:t.gaps.join(),position:t.choices.findIndex(x=>same(x,t.row[t.gaps[0]]))})
});
