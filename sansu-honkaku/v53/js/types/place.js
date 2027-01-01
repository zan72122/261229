import {
 $, seq, repeat, pick, shuffle, pi, g, path, oval, dot, box, group, line, sky, sun, spark, starShape,
 apple, orange, registerType, q, locked, timers, save, wrong, CX, action, pad, drawPuzzle, hintStage,
 words, keyCap, nextMove, stopMotion, tween, runIdle, win
} from '../core.js';

// 巻物に並ぶマークは重複させず、1回に1組だけを動かす。
function placeSpec(lv,st){
 const n=lv===1?3:lv===2?(st<4?3:4):lv===3?4:Math.min(9,5+Math.floor((lv-4)/4));
 return {lv,st,mode:'swap',n,swapCount:lv,ms:4100-(lv-1)*77-(st-1)*180,
  swapMs:1020-(lv-1)*17-(st-1)*32}
}
function exchange(a,[i,j]){[a[i],a[j]]=[a[j],a[i]]}
function makePlace({n,swapCount,ms,swapMs},src){
 const before=src?.mode==='swap'&&src.sequence.length===n?src.sequence.slice():shuffle(seq(n,i=>i));
 const answer=before.slice(),swaps=[];
 const pairs=before.flatMap((_,i)=>seq(i,j=>[j,i]));
 for(let k=0;k<swapCount;k++){
  const pair=pick(pairs.filter(p=>{
   if(p===swaps.at(-1))return false;
   if(k+1!==swapCount)return true;
   const after=answer.slice();exchange(after,p);
   return after.some((v,i)=>v!==before[i])
  }));
  swaps.push(pair);exchange(answer,pair)
 }
 const choices=shuffle(before);
 if(choices.join()===answer.join())choices.push(choices.shift());
 return {mode:'swap',before,sequence:before.slice(),swaps,swapIndex:0,answer,choices,selected:[],
  phase:'present',ms,swapMs}
}
// 青い岩、原型の灰色の岩、山に近い緑の岩、家に近い赤い岩。
const rockPalettes=[
 ['#3088f3','#1754a8','#a8ebff','#62c6ff','#1b83ec','#1262cf','#499fff','#abeaff','#2874e1','#3997ff','#acf0ff'],
 ['#909eae','#47566e','#e2ecf5','#b9c6d0','#7e889e','#68768d','#a6b2c2','#e1ebf4','#707f95','#93a3b4','#e2e7ed'],
 ['#27ac7a','#087455','#a2f6ce','#65d79f','#28ad83','#09876d','#3bbe86','#acf7cd','#269f73','#31ba86','#acf3ce'],
 ['#ee694c','#a43a28','#ffd698','#ff9d62','#f3553a','#d64729','#ff7753','#ffc68a','#e34b33','#ff8857','#ffd391']
];
function house() {
  const dark='#a64626';
  return box(-59,-19,118,83,5,'#ffda52','#bd6523',4)+
    box(-58,-22,116,24,2,'#ffaa32')+
    box(-61,52,122,13,4,'#ffac30','#bc6722',3)+
    box(28,-74,21,43,3,'#ef8439',dark,4)+
    box(24,-77,29,10,3,'#fff3c4',dark,3.5)+
    path('M-75-13L-5-73Q0-77 5-73L75-13Z','#ff603c','#ab3e21',4)+
    path('M-74-13L0-73L74-13Z','#ff5039')+
    line('M-56-23L-3-66','#ff9d65',6)+
    box(-78,-20,156,17,7,'#e83728','#b13624',4)+
    line('M-69-15H66','#ff7256',4)+
    dot(0,-36,12,'#fff4b3','#c03720',3)+dot(0,-36,6,'#56cbf8')+
    [-39,39].map(x=>g(x,23,box(-14,-15,28,31,4,'#75dcff','#c06c1c',3)+
      line('M0-13V13M-12 0H12','#fffcee',4))).join('')+
    path('M-16 62V28A16 16 0 0 1 16 28V62Z','#16a49f','#127574',4)+
    dot(7,42,3.5,'#fff46d')+box(-22,61,44,8,3,'#fff8c8','#cf8733',2);
}
function mountain() {
  // 山頂の雪と低い稜線は、巻物と地図で向きも大きさも共通。
  return path('M-74 60Q-84 60-76 43L-45-15Q-36-27-28-15L15 60Z','#3fbd78','#128352',4)+
    path('M-49 60Q-59 60-54 46L-4-62Q8-85 22-62L78 45Q86 60 75 60Z','#00ae7a','#057b5d',4)+
    path('M11-67L76 45Q83 58 70 58H26Z','#069572')+
    path('M-51 48L-10-40L-3-19L-25 29Q-28 40-51 48Z','#3fd486')+
    path('M-18-31L-4-62Q8-85 22-62L41-26L24-32L15-20L2-35L-10-23Z','#fffefa','#057b5d',3.5)+
    path('M12-68Q17-68 21-59L36-30L23-35L16-25Z','#b1eaf8')+
    path('M-78 57Q-65 35-45 45Q-28 21-7 45Q11 32 24 48Q39 26 55 45Q72 39 81 59Z','#5ad100','#289643',3.5);
}
function rock(colors) {
  return path('M-69 45L-61-14L-32-48L10-58L38-38L53 23L42 57L-41 61Z',colors[0],colors[1],4)+
    path('M-59-14L-31-46L8-55L-5-24L-42-5Z',colors[2])+
    path('M-42-5L-5-24L14 13L-12 49L-47 44Z',colors[3])+
    path('M-5-24L11-55L36-37L47 9L14 13Z',colors[4])+
    path('M-65 44L-41 34L-11 45L12 11L48 6L40 54L-40 59Z',colors[5])+
    line('M-46-24L-30-40L-17-43','#fff',5)+
    path('M6 55L17 16L45-6L71 11L80 47L63 62H26Z',colors[6],colors[1],4)+
    path('M18 17L45-3L68 12L53 24Z',colors[7])+
    path('M53 24L68 13L78 46L62 60L45 60Z',colors[8])+
    path('M-80 54L-72 36L-52 28L-36 40L-31 57L-40 65H-69Z',colors[9],colors[1],3.5)+
    path('M-70 37L-52 30L-39 40L-57 45Z',colors[10]);
}

const marks=['おうち','やま','あおい いわ','りんご','ほし','みかん','みどりの いわ','はな','むらさきの たま'];
const palette=[0,3,2,0,1,5,3,4,4];
function mark(id){
 switch(id){
  case 0:return house();
  case 1:return mountain();
  case 2:return rock(rockPalettes[0]);
  case 3:return g(0,0,apple(0,true),1.41);
  case 4:return path(starShape(77),sun,'#d58525',5)+spark(-16,-18,17);
  case 5:return g(0,0,orange(0,true),1.42);
  case 6:return rock(rockPalettes[2]);
  case 7:return repeat(6,i=>g(0,0,oval(0,-42,24,32,'#ff8dbe','#c83778',4),1,60*i))+dot(0,0,31,sun,'#d58525',4);
  case 8:return dot(0,0,63,'#aa72f5','#7542c7',5)+oval(-21,-24,17,14,'#efe1ff')+spark(22,24,18)
 }
}
function scroll(){
 const roll=box(-32,-185,64,370,29,'#ffca56','#ac5825',5)+box(-26,-175,37,330,19,'#ffe799')+
  line('M-16 -154V129','#fff6c9',8)+dot(0,153,32,'#ffcd58','#ac5825',5)+dot(0,153,20,'#e49934','#bf7421',3)+
  line('M-9 160C3 170 17 152 5 146C-1 144-5 147-4 150','#ffe798',5);
 return box(-517,-145,1034,313,16,'#268fcc')+
  box(-517,-153,1034,306,14,'#ffecb7','#ba7229',5)+
  line('M-490 -137H490M-490 137H490','#f4cd73',6)+g(-519,0,roll)+g(519,0,roll)
}
const stepFor=n=>Math.min(209,967/n);
const placeX=(n,i)=>CX+(i-(n-1)/2)*stepFor(n);
const y=337;
// 旧版の「違う場所を複数選ぶ」問題で、選択済みのマスを残して続ける場合だけ使う。
function resumePlace(t){
 if(t.swaps||t.compare&&t.selected?.length)return;
 Object.assign(t,makePlace(placeSpec(t.level,t.st)),{hint:null})
}
const needsCorner=t=>t.corners&&t.answer.some(i=>t.corners.includes(i)&&!t.selected.includes(i));
function savedGrid(t){
 const label=needsCorner(t)?'すみの ちがいを さがそう':'ちがう ところを さがそう';
 return words(CX,113,label,32,'#134c80')+[t.sample,t.compare].map((row,j)=>
  row.map((id,i)=>{
   const active=j&&!t.selected.includes(i),lit=j&&(!active||t.hint===2&&t.answer.includes(i)&&(!needsCorner(t)||t.corners.includes(i)));
   const pic=id<2?mark(id):rock(rockPalettes[id-2]);
   const cell=keyCap((j?864:316)+(i%3-1)*158,432+(Math.floor(i/3)-1)*158,148,148,
    g(0,0,pic,.76),lit,j?'#dbfa95':'#fff2c4');
   return active?action('cell-'+i,cell,(i+1)+'ばん'):cell
  }).join('')).join('')
}
function placeBoard(t){
 if(!t.swaps)return savedGrid(t);
 const n=t.before.length,step=stepFor(n),d=Math.min(167,step-10),k=(d-22)/164;
 const answering=t.phase==='answer',next=t.selected.length;
 const label=answering?'ひだりから じゅんばんに ならべよう':t.phase==='present'?'ならびを おぼえよう':'いれかわるよ！';
 let art=g(CX,y,scroll())+words(CX,110,label,35,'#124779');
 art+=repeat(n,i=>{
  const active=answering&&i===next;
  return g(placeX(n,i),y,box(-d/2,-d/2,d,d,22,active?'#fffef3':'#ffe099',active?'#0788ce':'#ecbe5b',active?7:3)+
   (active?group('pulse',dot(0,0,12,'#0788ce')):''),1,0,`data-slot="${i}"`)
 });
 const row=answering?t.selected:t.sequence;
 art+=row.map((id,i)=>g(placeX(n,i),y,mark(id),k,0,`data-mark="${i}"`)).join('');
 if(!answering){
  return art+g(CX,600,repeat(t.swaps.length,i=>dot((i-(t.swaps.length-1)/2)*34,0,9,i<t.swapIndex?sun:'#1487bc',sky,2)))
 }
 art+=t.choices.map((id,i)=>{
  const used=t.selected.includes(id),hint=t.hint===2&&id===t.answer[next];
  const cell=keyCap(placeX(n,i),612,d,d,used?'':g(0,0,mark(id),k),hint,used?'#42ace1':'#dbfa95',used?'#2795cf':'#5caa36');
  return used?cell:action('place-'+i,cell,marks[id],`class="choice" data-value="${id}"`)
 }).join('');
 if(!locked)art+=g(CX,755,action('remember',pad(244,61)+words(0,0,'もういちど',27),'入れ替わりをもう一度見る'));
 return art
}
function placeIdle(){
 if(q.phase==='answer'||!q.swaps)return;
 const n=q.before.length;
 function swapNext(){
  if(q.swapIndex===q.swaps.length){
   q.phase='answer';save();drawPuzzle();return
  }
  q.phase='swap';drawPuzzle();
  const pair=q.swaps[q.swapIndex],nodes=pair.map(i=>$('[data-mark="'+i+'"]'));
  const base=nodes.map(node=>node.getAttribute('transform'));
  const lift=Math.min(106,stepFor(n)*.64);
  tween(q.swapMs,f=>{
   const u=(1-Math.cos(f*pi))/2;
   nodes.forEach((node,i)=>{
    const dx=(pair[1-i]-pair[i])*stepFor(n)*u,dy=(i?1:-1)*lift*Math.sin(pi*f);
    node.setAttribute('transform',`translate(${dx} ${dy}) ${base[i]}`)
   })
  },()=>{
   exchange(q.sequence,pair);q.swapIndex++;
   drawPuzzle();
   timers.idle=setTimeout(swapNext,q.swapIndex===q.swaps.length?480:160)
  })
 }
 timers.idle=setTimeout(swapNext,q.phase==='present'?q.ms:320);
 return stopMotion
}
function placePreview(){
 return g(0,205,scroll()+[0,1,2].map((id,i)=>g(302*(i-1),0,mark(id),1.42)).join(''),.33)+
  g(0,350,line('M-68 5Q0 -77 68 5','#fff',8)+path('M42 8L75 14L69-19Z',sky))
}
function placeBridge(t){
 const backdrop=box(0,0,1180,820,0,'#ffefacc4');
 // 旧盤では selected は絵の番号ではなく、見つけたマスの番号。
 if(!t?.swaps&&Array.isArray(t?.compare)){
  const cells=t.compare.map((id,i)=>{
   const pic=id<2?mark(id):rockPalettes[id-2]&&rock(rockPalettes[id-2]);
   if(!pic)return '';
   const at=t.selected?.indexOf(i)??-1;
   const art=keyCap(0,0,148,148,g(0,0,pic,.76),false,at<0?'#dbfa95':'#fff384');
   return g(864+(i%3-1)*158,432+(Math.floor(i/3)-1)*158,
    at<0?art:group('bridgeHop',art,`style="--delay:${at*110}ms"`))
  }).join('');
  return group('bridgeTrack',backdrop+cells)
 }
 const row=t?.selected;
 if(!Array.isArray(row)||!row.length)return '';
 const n=t.before?.length||row.length,d=Math.min(167,stepFor(n)-10),k=(d-22)/164;
 const gap=Math.min(150,880/Math.max(1,n-1));
 const art=row.map((id,i)=>{
  const pic=mark(id);
  if(!pic)return '';
  return g(placeX(n,i),y,box(-d/2,-d/2,d,d,22,'#ffe099','#ecbe5b',3)+
   group('bridgeHop',g(0,0,pic,k),`style="--delay:${Math.round(i*gap)}ms"`))
 }).join('');
 const stars=g(CX,y,group('bridgeFlash',spark(-437,-120,29)+spark(438,-116,36)+spark(386,108,20)));
 return group('bridgeTrack',backdrop+g(CX,y,scroll())+art+stars)
}
registerType('place',{
 title:'おなじばしょ',name:'同じ場所',preview:placePreview,
 field:'#51b9f4',bar:'#137ead',
 background:()=>repeat(18,i=>g(41+i%6*217,(i<6?145:i<12?534:787),line('M-30-4Q-20 7-10-4Q0 7 10-4Q20 7 30-4','#83d9ff',6))),
 spec:placeSpec,generate:makePlace,resume:resumePlace,levelFor:(lv,src)=>src?.level??lv,draw:placeBoard,
 hint:hintStage,idle:placeIdle,bridge:placeBridge,
 action(act){
  if(q.phase!=='answer')return false;
  if(!q.swaps&&act.startsWith('cell-')){
   const i=+act.slice(5);
   if(!q.answer.includes(i)||needsCorner(q)&&!q.corners.includes(i))wrong(i);
   else{
    q.selected.push(i);q.hint=null;
    if(q.selected.length===q.answer.length)win();else nextMove()
   }
   return true
  }
  if(act==='remember'){
   q.sequence=q.before.slice();q.phase='present';q.swapIndex=0;q.hint=null;
   save();drawPuzzle();runIdle();return true
  }
  if(!act.startsWith('place-'))return false;
  const id=q.choices[Number(act.slice(6))];
  if(q.selected.includes(id))return true;
  if(id!==q.answer[q.selected.length]){
   wrong(id);$('[data-value="'+id+'"]').classList.add('zuRetry')
  }else{
   q.selected.push(id);q.hint=null;
   if(q.selected.length===q.answer.length)win();else nextMove()
  }
  return true
 },
 points:[[CX,y]],
 describe(t){
  if(!t.swaps){
   const colors=t.sample.map(id=>[0,3,2,2,3,0][id]);
   return {part:'strand',number:colors.length,colors,color:colors[0],sequence:t.sequence,mode:t.mode}
  }
  const colors=t.answer.map(id=>palette[id]);
  return {part:'strand',number:colors.length,colors,color:colors[0],sequence:t.before,mode:'swap'}
 }
});
