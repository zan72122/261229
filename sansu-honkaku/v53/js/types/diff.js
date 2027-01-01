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

// かずのさ（p09）。大きい組を上段に置き、同じ列の果物をペアにする。

function melon() {
  const mesh=mirror(
    line('M-43 11Q-20-8-9-42M-35 29Q1 3 10-43M-20 41Q18 13 29-33M1 45Q29 27 43-11M21 40Q35 30 43 14','#fff7ac',3.7)
  );
  return line('M1-40Q3-49 0-55M-17-57Q-1-52 17-57','#567d15',7)+
    line('M-16-58Q-1-54 16-58','#a8cc32',3)+
    oval(0,2,45,44,'#cfdf35')+
    path('M-42 16C-18 47 39 24 38-20C58 16 30 47 0 46Q-31 46-42 16Z','#a9c326')+
    mesh+oval(0,2,45,44,'none','#829715',3.7)+
    line('M-31-11Q-28-21-19-26','#ffffe2',6.5)+dot(-33,-2,3.6,'#fffff2');
}
function diffLayout(t){
 const pitch=Math.min(192,1100/t.counts[0]);
 const xAt=col=>CX+(col-(t.counts[0]-1)/2)*pitch;
 return {pitch,scale:pitch/121,xAt,markX:(xAt(t.small)+xAt(t.counts[0]-1))/2}
}
function diffFruit(t,row,col,layout){
 const kind=t.rows[row],name=kind==='watermelon'?'すいか':'メロン';
 const lit=t.lit[row][col],extra=col>=t.small;
 const halo=group('diffGlow',dot(0,0,54,'#ffde31','#ffb525',2.5));
 const rays=group('diffGlow',spark(39,-31,14)+spark(-37,33,11));
 const hint=extra&&t.hint&&!locked?group('pulse',dot(0,0,56,'none','#fa6251',5)):'';
 const art=group('diffPicture',group('sway',`<use href="#${kind}"/>`+rays,phase(col+row)));
 const body=oval(0,49,37,6,'#ebd9a0')+dot(0,1,51,sky)+halo+hint+
  (extra?count(art,col-t.small):art)+box(-53,-62,106,118,24,'transparent');
 const attrs=`class="fruit diffFruit${lit?' lit':''}" data-fruit="${kind}" data-row="${row}" data-col="${col}" aria-pressed="${lit}"`;
 return g(layout.xAt(col),row?397:155,action(`fruit-${row}-${col}`,body,name+(col+1)+'個目',attrs),layout.scale)
}
function diffPair(t,col,layout){
 if(!t.lit[0][col]||!t.lit[1][col])return '';
 const x=layout.xAt(col);
 return `<line class="pair diffPair" id="pair-${col}" x1="${x}" y1="155" x2="${x}" y2="397" stroke="#1eb79b" stroke-width="13" pathLength="1"/>`
}
function toggleDiffFruit(row,col){
 const el=scene.querySelector(`[data-fruit][data-row="${row}"][data-col="${col}"]`);
 const lit=q.lit[row][col]=!q.lit[row][col];
 el.classList.toggle('lit',lit);el.setAttribute('aria-pressed',lit);
 const picture=el.querySelector('.diffPicture');
 picture.classList.remove('beat');picture.getBoundingClientRect();picture.classList.add('beat');
 if(lit)$('#pairs').insertAdjacentHTML('beforeend',diffPair(q,col,diffLayout(q)));
 else $('#pair-'+col)?.remove();
 state.session.touched=true;save()
}
function diffMark(t,layout){
 const w=layout.pitch*(t.answer-.24)/2;
 const d=`M${-w} 0v12q0 11 11 11H${w-11}q11 0 11-11V0M0 23V46`;
 const badge=dot(0,0,44,'#fa6251')+(locked?numeral(t.answer,0,0,1.59,sky,6.8):question(0,0,.88,sky));
 return g(layout.markX,285,line(d,'#fa6251',9)+g(0,89,badge,1,0,'id="diffBadge"'))
}
function diffKey(n,i,hint){
 const key=box(-79,-68,158,158,18,'#ebd39a')+box(-76,-70,152,152,17,'#e59e23')+
  box(-76,-76,152,148,17,'#ffcf30')+box(-65,-65,130,126,9,sky)+numeral(n,0,-3,2.5,'#263149',6.8);
 const ring=hint?group('pulse',box(-80,-80,160,166,20,'none','#fa6251',9)):'';
 return g(CX+(i-1)*196,655,key+ring)
}
function diffArt(t){
 const layout=diffLayout(t);
 const defs=`<defs><g id="watermelon">${watermelon()}</g><g id="melon">${melon()}</g></defs>`;
 const pairs=repeat(t.small,c=>diffPair(t,c,layout));
 const rows=t.counts.map((n,r)=>repeat(n,c=>diffFruit(t,r,c,layout))).join('');
 const mark=t.phase==='answer'?diffMark(t,layout):'';
 return belowBar(defs+group('',pairs,'id="pairs" pointer-events="none"')+rows+
  group('',mark,'id="extra" pointer-events="none"')+numberKeys(t,diffKey))
}
function diffPreview(){
 return repeat(3,i=>g((i-1)*119,145,watermelon(),1.07))+
  repeat(2,i=>g((i-1)*119,288,melon(),1.07))+
  g(119,288,dot(0,0,43,'#fa6251')+question(0,0,.88,sky))
}
savedBoard('diff',{
 title:'かずのさ',name:'かずのさ',preview:diffPreview,
 field:'#fff5d6',bar:'#13956e',draw:diffArt,bridge:t=>modules.diff.bridge(t),hint:hintStage,
 idle(){
  if(q.phase==='present')timers.reset=setTimeout(()=>{$('#extra').innerHTML=diffMark(q,diffLayout(q))},420);
  showChoices(840)
 },
 action(act){
  if(!act.startsWith('fruit-'))return takeNumber(act);
  const [,row,col]=act.split('-');
  toggleDiffFruit(+row,+col);return true
 },
 answer(n){
  if(n===q.answer)q.lit.forEach(row=>row.fill(true));
  checkNumber(n)
 },
 points:t=>[[diffLayout(t).markX,HEADER+374]],
 describe:t=>({...numberPart(t),small:t.small,color:(t.answer+t.small)%6})
});

// かずのさ。基準の小さい群と差を図鑑へ保存して再現する。
{
const spec=lessonTable([
 ['pair',[3,4,5,6,7]],['near',[6,7,8,9,10]],['choose',[6,7,8,9,10]],
 ['fill',[6,7,8,9,10]],['cover',[7,8,9,10,11]],['large',[12,14,16,18,20]],
 ['gaps',[8,9,10,11,12]],['reverse',[8,10,12,14,16]],['rank',[8,9,10,11,12]],['compound',[10,11,12,13,14]],
 ['coveredRank',[12,14,16,18,20]],['secretGap',[11,13,15,17,19]],['chain',[12,14,16,18,20]],
 ['bothFill',[9,11,13,15,17]],['thirty',[22,24,26,28,30]],['sameAdd',[12,14,16,18,20]],
 ['parity',[11,13,15,17,19]],['sumGap',[12,14,16,18,20]],['match',[10,12,14,16,18]],['bounds',[16,19,22,25,28]]
]);
const levelFor=(lv,src)=>!src?lv:nearestLevel(lv,l=>{
 const v=src.small+src.number;
 if(l>10)return v<=[20,19,20,17,30,20,19,20,18,28][l-11]&&src.small>=2&&
  (l!==15||v>20)&&(l!==20||src.number!==10);
 return v<=[7,10,10,10,11,20,12,16,12,14][l-1]&&(l!==2||src.number<=2)&&(l!==6||v>10)
});
function laterDiff(cfg,src){
 const {mode,n,st}=cfg;
 const pool=mode==='bounds'?[pick(range(5,9)),pick(range(11,10+st+1))]:range(2,st+4);
 const gap=src?.number??unusedNumber(pool),small=src?.small??n-gap,big=small+gap;
 const extra=pick(range(1,Math.min(big-1,st+4)).filter(v=>v!==gap));
 let counts=[big,small],answer=gap,order=[],second=null,options=null;
 if(mode==='coveredRank'){
  counts=shuffle([big,small,big+extra]);
  order=[0,1,2].sort((a,b)=>counts[a]-counts[b]);answer=gap+extra
 }else if(mode==='secretGap'){
  counts.push(big+extra,big);answer=Math.abs(gap-extra)
 }else if(mode==='chain'){
  counts=[small,big,big+extra];answer=big;second=quiz(big+extra,cfg,src)
 }else if(mode==='bothFill')counts.push(big-extra);
 else if(mode==='sumGap'){answer=small;second=quiz(big,cfg,src)}
 else if(mode==='parity'){answer=gap%2;options=[0,1]}
 else if(mode==='bounds'){
  const side=gap>10?range(11,Math.max(gap+2,18)):range(1,9);
  const near=side.filter(v=>v!==gap).sort((a,b)=>Math.abs(a-gap)-Math.abs(b-gap));
  options=[gap,...near.slice(0,cfg.size-2),pick(gap>10?range(5,9):range(11,15))]
 }
 return {...quiz(answer,cfg,src,options),small,gap,counts,order,picked:[],extra,second,
  split:mode==='bounds',fills:[0,0,0],cover:Math.min(st+1,small-1),plus:st+1,
  lit:counts.map(v=>Array(v).fill(mode==='parity'))}
}
function generate(cfg,src){
 if(cfg.lv>10)return laterDiff(cfg,src);
 const {mode,n,st}=cfg;
 const gap=src?.number??unusedNumber(range(1,mode==='near'?2:Math.min(n-1,st+2,mode==='pair'?3:6)));
 const small=src?.small??n-gap,big=small+gap;
 let counts=[big,small],answer=gap,order=[];
 if(mode==='choose'||mode==='rank'||mode==='compound'){
  const extra=pick(range(1,Math.min(5,1+st)).filter(v=>v!==gap));
  counts=shuffle([big,small,big+extra]);
  order=counts.map((v,i)=>i).sort((a,b)=>counts[a]-counts[b]);
  if(mode==='choose')order=order.slice(0,2);
  else answer=mode==='rank'?gap+extra:Math.abs(gap-extra)
 }else if(mode==='gaps'){
  const other=pick(range(1,st+2).filter(v=>v!==gap)),base=pick(range(2,Math.max(3,n-other)));
  counts.push(base+other,base);answer=Math.abs(gap-other)
 }else if(mode==='reverse')answer=big;
 const rows=shuffle(['watermelon','melon']);
 return {...quiz(answer,cfg,src),small,gap,counts,rows,order,picked:[],added:0,
  cover:Math.min(small-1,st+1),lit:counts.map(v=>Array(v).fill(false))}
}
const names=['すいか','メロン','りんご','みかん'];
const icons=[watermelon,melon,()=>apple(0,true),()=>orange(0,true)];
function matchArt(t){
 const {counts,small,lit,hint}=t,parity=t.mode==='parity',paired=lit[1].every(Boolean);
 const title=parity?'あまりを ２こずつに すると？':paired?'ペアに ならないのは いくつ？':'おなじ たての れつを タップして つなごう';
 const pitch=Math.min(1100/counts[0],98),x=j=>CX+(j-(counts[0]-1)/2)*pitch;
 let art=promptBar(title,114,960)+g(CX,384,pad(1130,391,sky));
 art+=repeat(small,j=>lit[1][j]?line('M'+x(j)+' 286V480','#39c3ae',9):'');
 art+=counts.map((n,i)=>repeat(n,j=>{
  const tile=g(x(j),282+i*201,(j>=small&&(paired||hint)?dot(0,0,58,'#ffed96'):'')+
   count(icons[i](),j)+box(-59,-63,118,126,16,'transparent'),pitch/122);
  return parity||j>=small?tile:action('link-'+j,tile,(j+1)+'れつめを つなぐ')
 })).join('');
 if(parity){
  art+=repeat(Math.floor(t.gap/2),j=>line('M'+x(small+j*2)+' 339v15h'+pitch+'v-15','#f78d28',6));
  return art+quizKeys(t,n=>words(0,0,n?'１こ あまる':'あまらない',33),282)
 }
 return art+(paired?quizKeys(t):'')
}
function reverseArt(t){
 const {mode,counts,second,gap,extra}=t,chain=mode==='chain';
 const prompt=chain?(second?'メロンは すいかより '+gap+'こ おおいよ　メロンは？':
  'りんごは メロンより '+extra+'こ おおいよ　りんごは？'):
  'あわせて '+sum(counts)+'こ　すいかが '+gap+'こ おおいよ　'+(second?'メロン':'すいか')+'は？';
 const cards=counts.map((v,i)=>{
  const known=chain?i===0||i===1&&!second:i===1&&!second;
  const value=known||locked||t.hint===2?numeral(v,0,83,2,navy):question(0,83,1.17,navy);
  const active=chain?i===(second?1:2):i===(second?1:0);
  return g(CX+(i-(counts.length-1)/2)*357,377,pad(306,321,active?'#fff29d':sky)+g(0,-53,icons[i](),1.18)+value)
 }).join('');
 return promptBar(prompt,114,1030)+cards+quizKeys(t)
}
function fillArt(t){
 const [goal]=t.counts;
 let art=promptBar('ふたつとも すいかと おなじ かずに しよう',114,960);
 art+=t.counts.map((v,i)=>{
  const n=v+t.fills[i],step=Math.min(78,660/(goal+2));
  const controls=['minus','plus'].map((op,j)=>{
   const sign=j?1:-1,id=op+'-'+i;
   return action(id,keyCap(836+204*j,0,103,91,words(0,0,j?'＋':'−',41),t.hint===2&&sign*(goal-n)>0),names[i]+(j?'を たす':'を へらす'))
  }).join('');
  return g(0,238+144*i,box(66,-63,1050,126,23,sky,'#ffcb76',4)+repeat(n,j=>g(95+step*(j+.5),0,
   (j>=v?dot(0,0,57,'#ffdb68'):'')+icons[i](),step/119))+
   (i?controls+numeral(t.fills[i],938,0,1.2,navy):words(936,0,goal+' こ',34)))
 }).join('');
 return art+action('submit',keyCap(CX,704,300,110,words(0,0,'できた！',35,sky),false,'#149473','#07615b'),'できた')
}
function draw(t){
 if(['parity','match'].includes(t.mode))return matchArt(t);
 if(['chain','sumGap'].includes(t.mode))return reverseArt(t);
 if(t.mode==='bothFill')return fillArt(t);
 const {mode,small,counts,picked,order,gap}=t;
 if(['pair','near','large'].includes(mode)){
  const layout=diffLayout(t);
  const defs='<defs><g id="watermelon">'+watermelon()+'</g><g id="melon">'+melon()+'</g></defs>';
  const pairs=repeat(small,c=>diffPair(t,c,layout));
  const rows=counts.map((n,r)=>repeat(n,c=>diffFruit(t,r,c,layout))).join('');
  return belowBar(defs+group('',pairs,'id="pairs" pointer-events="none"')+rows+g(0,layout.pitch<85?-64:0,diffMark(t,layout)))+quizKeys(t)
 }
 const choosing=order.length>picked.length,fill=mode==='fill',covered=mode==='cover'||mode==='compound'||mode==='coveredRank';
 const title={choose:choosing?order.map(id=>names[id]).join('と')+'を えらぼう':'えらんだ ふたつの さは？',
  fill:'メロンを たして おなじ かずに しよう',cover:'はこの なかも いれて さは いくつ？',
  gaps:'うえの ふたつの さと したの ふたつの さは いくつ ちがう？',reverse:'すいかは メロンより '+gap+'こ おおいよ　すいかは いくつ？',
  rank:choosing?'すくない じゅんに えらぼう':'いちばん おおいのと すくないのの さは？',
  compound:choosing?'はこの なかも いれて すくない じゅんに':'1ばんと2ばんの さと 2ばんと3ばんの さは いくつ ちがう？'};
 title.coveredRank=choosing?'はこの なかも いれて すくない じゅんに':title.rank;
 title.secretGap='かくれた みかんは すいかと おなじ かず　うえと したの さの さは？';
 title.thirty='すいかと メロンの さは いくつ？';
 title.sameAdd='どちらも '+t.plus+'こずつ ふえたよ　さは いくつ？';
 title.bounds=t.split?'さは １０より おおきい？　ちいさい？':'さは いくつ？';
 let art=promptBar(title[mode],116,1056);
 const dy=420/counts.length,spacing=Math.min(115,862/(Math.max(...counts,fill?small+t.added:0)+(mode==='sameAdd'?t.plus:0)));
 counts.forEach((v,i)=>{
  const y=381+(i-(counts.length-1)/2)*dy,selected=picked.includes(i),hide=(mode==='reverse'&&!i||mode==='secretGap'&&i===3)&&!locked&&t.hint!==2;
  const bag=covered&&v===small&&!locked&&t.hint!==2?t.cover:0;
  const n=fill&&i?v+t.added:mode==='sameAdd'?v+t.plus:v,rank=picked.indexOf(i)+1;
  const hint=choosing&&t.hint===2&&(mode==='choose'?order.includes(i)&&!selected:order[picked.length]===i);
  const k=Math.min(spacing/110,(dy-22)/126);
  let row=box(-521,-dy/2+7,1042,dy-14,22,selected?'#c9f9cb':sky,hint?'#ffaa27':'#fcd990',hint?9:4);
  if(selected)row+=words(-478,0,mode==='choose'?'○':rank+'',35);
  if(hide)row+=g(0,0,box(-158,-55,316,110,19,'#ef9360')+question(0,0,1,sky),mode==='secretGap'?.7:1);
  else{
   row+=repeat(n-bag,j=>{
    const added=(fill&&i||mode==='sameAdd')&&j>=v;
    const body=(added?dot(0,0,52,'#ffdd67'):'')+count(icons[i](),j);
    return g(-431+spacing*(j+.5),0,body,k)
   });
   if(bag)row+=g(-431+spacing*(v-bag+.5),0,box(-50,-49,100,98,16,'#cf8241')+
    box(-57,-51,114,18,6,'#f7b952')+numeral(bag,0,5,1.23,sky),k);
   if(t.hint||locked)row+=numeral(n,473,0,1.22,navy)
  }
  if(choosing&&!selected)row=action('row-'+i,row,names[i],'data-row="'+i+'"');
  art+=g(CX,y,row)
 });
 if(t.split)return art+[-1,1].map(s=>action('side-'+s,keyCap(CX+s*174,696,308,121,
  words(0,0,s<0?'10 より ちいさい':'10 より おおきい',30),t.hint===2&&(gap-10)*s>0),s<0?'ちいさい':'おおきい')).join('');
 if(mode==='gaps'||mode==='secretGap')art+=line('M65 381H1115','#db994b',6);
 if(fill){
  const ctrl=(x,id,text)=>action(id,keyCap(x,698,150,109,words(0,0,text,51),t.hint===2&&(t.added<gap?id==='plus':t.added>gap&&id==='minus')),text);
  return art+ctrl(302,'minus','−')+g(470,699,melon(),.87)+numeral(t.added,563,699,1.65,ink)+ctrl(718,'plus','＋')+
   action('submit',keyCap(958,698,232,109,words(0,0,'できた！',33,sky),t.hint&&t.added===gap,'#1ba681','#13816a'),'できた')
 }
 return art+(choosing?'':quizKeys(t))
}
function diffBridge(t){
 if(!Array.isArray(t?.counts)||!t.counts.length||t.counts.length>icons.length)return '';
 const {mode,counts,small,lit,picked=[]}=t,items=[];
 let board='';
 if(t.format==='v4'||['pair','near','large'].includes(mode)){
  if(!t.rows||!lit?.[0]||!lit[1]||!Number.isInteger(small))return '';
  const layout=diffLayout(t);
  board=belowBar(repeat(small,j=>diffPair(t,j,layout)));
  counts.forEach((n,i)=>{
   const fruit=t.rows[i]==='watermelon'?watermelon():melon();
   for(let j=0;j<n;j++){
    const light=lit[i][j]?dot(0,0,54,'#ffde31','#ffb525',2.5)+spark(39,-31,14)+spark(-37,33,11):'';
    items.push({x:layout.xAt(j),y:HEADER+(i?397:155),k:layout.scale,fruit,extra:j>=small,
     base:oval(0,49,37,6,'#ebd9a0')+dot(0,1,51,sky)+light})
   }
  })
 }else if(mode==='match'||mode==='parity'){
  const pitch=Math.min(1100/counts[0],98),x=j=>CX+(j-(counts[0]-1)/2)*pitch;
  board=g(CX,384,pad(1130,391,sky))+repeat(small,j=>lit?.[1]?.[j]?line('M'+x(j)+' 286V480','#39c3ae',9):'');
  counts.forEach((n,i)=>{
   for(let j=0;j<n;j++)items.push({x:x(j),y:282+i*201,k:pitch/122,fruit:icons[i](),
    extra:j>=small,base:j>=small?dot(0,0,58,'#ffed96'):''})
  })
 }else if(mode==='chain'||mode==='sumGap'){
  // 逆算のカードには個々の差の位置がないので、カードの果物を順に跳ねさせる。
  counts.forEach((_,i)=>{
   const x=CX+(i-(counts.length-1)/2)*357;
   board+=g(x,377,pad(306,321,i===(mode==='chain'?2:0)?'#fff29d':sky));
   items.push({x,y:377-53,k:1.18,fruit:icons[i](),extra:true})
  })
 }else if(mode==='bothFill'){
  const step=Math.min(78,660/(counts[0]+2));
  counts.forEach((v,i)=>{
   const y=238+144*i;
   board+=box(66,y-63,1050,126,23,sky,'#ffcb76',4);
   for(let j=0;j<v+(t.fills?.[i]||0);j++)items.push({x:95+step*(j+.5),y,k:step/119,
    fruit:icons[i](),extra:j>=v,base:j>=v?dot(0,0,57,'#ffdb68'):''})
  })
 }else{
  const fill=mode==='fill',plus=mode==='sameAdd'?t.plus:0,dy=420/counts.length;
  const spacing=Math.min(115,862/(Math.max(...counts,fill?small+t.added:0)+plus));
  const k=Math.min(spacing/110,(dy-22)/126);
  counts.forEach((v,i)=>{
   const y=381+(i-(counts.length-1)/2)*dy,n=fill&&i?v+t.added:v+plus;
   board+=g(CX,y,box(-521,-dy/2+7,1042,dy-14,22,picked.includes(i)?'#c9f9cb':sky,'#fcd990',4));
   // 比べた行だけを対象に、2組の差はそれぞれの短い行から数える。
   let from=small+plus;
   if(fill)from=v;
   if(counts.length===4)from=counts[i^1];
   if(mode==='choose'&&!picked.includes(i))from=n;
   if(['rank','coveredRank'].includes(mode)&&v!==Math.max(...counts))from=n;
   if(mode==='compound'&&t.order?.length)from=counts[t.order[Math.max(0,t.order.indexOf(i)-1)]];
   for(let j=0;j<n;j++)items.push({x:CX-431+spacing*(j+.5),y,k,fruit:icons[i](),extra:j>=from,
    base:j>=v?dot(0,0,52,'#ffdd67'):''})
  })
 }
 if(!items.length)return '';
 const found=items.filter(p=>p.extra),wave=found.length?found:items;
 const gap=Math.min(165,780/Math.max(1,wave.length-1));
 const art=items.map(p=>{
  const {x,y,k,base='',fruit}=p,i=wave.indexOf(p);
  if(i<0)return g(x,y,base+fruit,k);
  const delay=Math.round(i*gap),hop=group('bridgeHop',fruit,`style="--hop:-19px;--delay:${delay}ms"`);
  const star=group('bridgeFlash',path(starShape(27),sun,'#e9841a',3)+spark(-5,-5,8),`style="--delay:${delay+95}ms"`);
  return g(x,y,base+hop+g(0,-92,star),k)
 }).join('');
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+board+art)
}
registerKazu('diff',{spec,generate,levelFor,draw,bridge:diffBridge,
 action(act){
  if(act.startsWith('side-')){
   state.session.touched=true;
   if((q.gap-10)*Number(act.slice(5))<0)wrong(act);
   else{q.split=false;q.hint=0;q.choices=q.choices.filter(v=>(v-10)*(q.gap-10)>0);nextMove()}
   return true
  }
  if(act.startsWith('link-')){
   const i=+act.slice(5);
   q.lit[0][i]=q.lit[1][i]=!q.lit[1][i];nextMove();return true
  }
  if(q.mode==='bothFill'){
   if(act==='submit'){
    state.session.touched=true;
    if(q.counts.every((v,i)=>v+q.fills[i]===q.counts[0]))win();else wrong(act);
    return true
   }
   if(!/^(plus|minus)-/.test(act))return false;
   const [op,id]=act.split('-');
   q.fills[id]=Math.min(q.counts[0]+2-q.counts[id],Math.max(0,q.fills[id]+(op==='plus'?1:-1)));
   nextMove();return true
  }
  if(act.startsWith('fruit-'))return savedKazu.diff.action(act);
  if(act.startsWith('row-')){
   const i=+act.slice(4);
   state.session.touched=true;
   if(q.mode==='choose'?!q.order.includes(i):q.order[q.picked.length]!==i)wrong(i);
   else{q.picked.push(i);nextMove()}
   return true
  }
  if(act==='submit'){state.session.touched=true;checkNumber(q.added);return true}
  if(act!=='plus'&&act!=='minus')return takeNumber(act);
  q.added=Math.min(q.counts[0],Math.max(0,q.added+(act==='plus'?1:-1)));
  nextMove();return true
 },
 answer(n){
  if(n===q.answer&&q.second){
   Object.assign(q,q.second,{second:null,hint:0});nextMove();return
  }
  if(n===q.answer)q.lit.forEach(row=>row.fill(true));
  checkNumber(n)
 },
 describe:t=>({...numberPart(t),number:t.gap,small:t.small,color:(t.gap+t.small)%6})
})
}
