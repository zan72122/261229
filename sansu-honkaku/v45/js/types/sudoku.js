import {registerType,seq,repeat,pick,shuffle,range,sum,q,locked,state,wrong,win,nextMove,action,
 g,box,dot,oval,line,path,group,starShape,spark,question,keyCap} from '../core.js';

const holesByLevel=[
 [1,1,1,2,2],[2,2,3,3,4],[2,2,3,3,3],[3,4,4,5,5],[4,4,5,5,6],
 [5,5,6,6,7],[5,6,6,7,7],[4,5,6,7,8],[6,7,8,9,10],[8,8,8,9,9],
 [8,9,9,10,11],[8,9,10,11,12],[9,10,11,11,12],[8,8,10,10,12],[8,9,10,11,12],
 [8,9,10,11,12],[8,9,10,11,12],[8,9,10,11,12],[8,9,10,11,12],[14,15,16,17,18]
];
function spec(lv,st){
 const n=lv===1?2:lv<8?3:lv<20?4:5;
 return {lv,st,n,holes:holesByLevel[lv-1][st-1]}
}
function units(n,zones,i){
 const row=Math.floor(i/n),col=i%n;
 return [row,n+col,...(zones.length?[2*n+zones[i]]:[])]
}
// 固定マスを含めて検査し、候補最少のマスを分岐点にして第2解まで探す。
export function solve({n,givens,zones}){
 const masks=Array(3*n).fill(0),board=givens.slice(),answers=[],empty=[];
 const groups=seq(n*n,i=>units(n,zones,i));
 for(let i=0;i<n*n;i++){
  if(board[i]<0){empty.push(i);continue}
  const b=1<<board[i];
  for(const u of groups[i]){
   if(masks[u]&b)return [];
   masks[u]|=b
  }
 }
 function visit(){
  let best=-1,options=0,min=n+1;
  for(const i of empty){
   if(board[i]>=0)continue;
   let available=(1<<n)-1;
   for(const u of groups[i])available&=~masks[u];
   if(!available)return;
   let count=0;
   for(let v=available;v;v&=v-1)count++;
   if(count<min){min=count;best=i;options=available}
  }
  if(best<0){answers.push(board.slice());return}
  for(let c=0;c<n&&answers.length<2;c++)if(options&1<<c){
   board[best]=c;
   for(const u of groups[best])masks[u]|=1<<c;
   visit();
   for(const u of groups[best])masks[u]^=1<<c;
   board[best]=-1
  }
 }
 visit();return answers
}
function choices({n,zones},board,i){
 const u=units(n,zones,i);
 return seq(n,c=>c).filter(c=>!board.some((v,j)=>v===c&&units(n,zones,j).some(k=>u.includes(k))))
}
function targets(t){
 const {givens,n,lv}=t;
 const options=givens.map((v,i)=>v<0?choices(t,givens,i):[]);
 return seq(n*n,i=>i).filter(i=>{
  const a=options[i];
  if(!a.length)return false;
  const row=Math.floor(i/n),col=i%n;
  const alone=c=>!options.some((b,j)=>i!==j&&Math.floor(j/n)===row&&b.includes(c));
  if(lv===5)return a.length>=2&&a.some(alone);
  if([4,9,19].includes(lv))return a.length===1&&
   givens.filter((v,j)=>v<0&&Math.floor(j/n)===row).length>=2&&
   givens.filter((v,j)=>v<0&&j%n===col).length>=2;
  if([7,11,12,15,18].includes(lv))return a.length===2;
  return true
 })
}
function layout({n,lv}){
 // 5×5 は連結した五マスずつの領域。2×2ブロックは4×4のときだけ用いる。
 const zones=n===5?[...'0001120011222134423344433'].map(Number):lv>=10?
  seq(16,i=>Math.floor(i/8)*2+Math.floor(i%4/2)):[];
 const solution=seq(n*n,i=>{
  const r=Math.floor(i/n);
  return (i%n+(n===5?2*r:lv>=10?2*(r%2)+Math.floor(r/2):r))%n
 });
 return {solution,zones}
}
// 固定マスの予備配置。左上が最上位ビット。回転・反転・絵の交換後にも毎回検算する。
const backup=[
 [7,7,7,6,6],[251,254,335,311,213],[127,127,63,63,63],[311,79,110,57,449],[218,55,269,177,416],
 [330,432,25,13,96],[270,11,138,12,34],[30654,57014,51123,15332,50424],[14687,15239,2003,57746,10008],
 [61455,61680,3855,61453,4064],[3855,4064,18022,2016,1840],[4080,26150,14403,49180,960],
 [3568,61488,1801,24589,24624],[39321,4080,3696,3024,6168],[4080,26210,1805,9734,12354],
 [3855,61454,1968,2864,16992],[4080,3854,9798,9824,18468],[3855,3851,2829,6157,3075],
 [26214,2032,6425,3593,12354],[3377451,579162,18743388,17075459,12980296]
];
function generate(cfg){
 const {n,lv,st,holes}=cfg,base=layout(cfg),ids=range(0,n*n-1);
 const swap=![3,5].includes(lv)&&pick([true,false]),flipX=pick([true,false]),flipY=pick([true,false]);
 const perm=shuffle(range(0,n-1)),map=ids.map(i=>{
  const r=Math.floor(i/n),c=i%n,y=flipY?n-1-r:r,x=flipX?n-1-c:c;
  return swap?x*n+y:y*n+x
 });
 const solution=map.map(i=>perm[base.solution[i]]),zones=base.zones.length?map.map(i=>base.zones[i]):[];
 for(let attempt=0;attempt<=12;attempt++){
  const givens=solution.slice();
  if(lv===1||lv===3||attempt===12){
   const bits=backup[lv-1][st-1];
   for(const i of ids)if(!(bits&1<<(n*n-1-map[i])))givens[i]=-1
  }else{
   let count=0;
   for(const i of shuffle(ids)){
    if(givens[i]<0)continue;
    const j=lv===14?n*n-1-i:i;
    givens[i]=givens[j]=-1;
    if(solve({n,zones,givens}).length===1)count+=i===j?1:2;
    else{givens[i]=solution[i];givens[j]=solution[j]}
    if(count===holes)break
   }
   if(count!==holes)continue
  }
  const t={...cfg,givens,solution,zones},aims=targets(t);
  if(!aims.length||zones.length&&solve({...t,zones:[]}).length<2)continue;
  const answers=solve(t);
  if(answers.length!==1||answers[0].join()!==solution.join())continue;
  const target=pick(aims);
  t.target=target;
  if(lv===15||lv===18)t.branch=choices(t,givens,target);
  if(lv===17){t.phase='look';t.recalled=[]}
  if(lv===16){
   const r=Math.floor(target/n),seen=givens.slice(r*n,r*n+n).filter(v=>v>=0);
   t.row=r;t.missing=perm.filter(v=>!seen.includes(v));t.marked=[]
  }
  return {...t,cards:givens.slice(),chosen:-1,color:pick(range(0,5))}
 }
 throw Error('えあわせの固定マスを確認してください')
}
// モックの1000×720座標を共通ヘッダー下に収める。部屋のプレビューでも塗りのIDを区別する。
const at=g,rot=(a,art)=>g(0,0,art,1,a),glint=spark;
const star=(x,y,r,c='#ffdf43',s='#efa52c',t=3)=>g(x,y,path(starShape(r),c,s,t));
const frame=art=>g(60,56,art,1.06);
const button=(a,i,label,art)=>action('sudoku-'+a+'-'+i,art,label);
const hit=(w,h=w)=>box(-w/2,-h/2,w,h,0,'transparent');
const grad = (id,top,bottom) => `<linearGradient id="sudoku-${id}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;
const defs=()=>`<defs>${paints}</defs>`;
const background=()=>defs()+frame(garden());

const names=['いちご','ぶどう','みかん','なし','さくらんぼ'];
const paints=grad('mint','#c1f2dc','#f0fbd6')+
  grad('frame','#80dcbd','#52bea9')+grad('well','#83cfc0','#bceade')+
  grad('fixed','#fff9dd','#ffefb1')+grad('card','#fff','#fffdf1')+
  grad('leaf','#98dc49','#3ab457')+grad('berry','#ff7a6b','#f4395b')+
  grad('grape','#cc99fa','#8855d5')+grad('orange','#ffce43','#ff912e')+
  grad('pear','#dcf85c','#a3d03d');
function garden(){
  const leaf=path('M0 0Q-54 -25 -23 -88Q35 -65 0 0','#75d7a3')+
    path('M-2 -6L-15 -62','none','#abebae',5);
  const blossom=repeat(5,i=>rot(i*72,oval(0,-14,10,14,'#ffffeb')))+dot(0,0,9,'#ffd474');
  const twig=path('M-140 254Q56 225 74 0','none','#70cc9e',9)+
    repeat(3,i=>at(73-17*i*i,i*63,rot(-33-20*i,leaf)+rot(79-i*23,leaf),1.18))+
    at(65,80,blossom,.89)+at(15,183,blossom,1.22);
  return box(-1100,-20,3200,1200,0,'url(#sudoku-mint)')+
    repeat(55,i=>at(i*91%1093-33,i*133%731,(i%4?dot(0,0,5+i%3*5,'#ffffff52'):blossom),.6+i%5*.12))+
    path('M-500 576 Q-81 404 160 544 T730 570 Q940 461 1400 528V1220H-500Z','#a9e89e')+
    path('M-400 682 Q90 543 378 649 T1024 613L1600 484 V1000H-400Z','#86daa1')+
    at(14,468,twig)+at(1000,431,`<g transform="scale(-1 1)">${twig}</g>`)+
    at(980,220,rot(180,twig),.91)+at(17,186,`<g transform="scale(1 -1)">${twig}</g>`,.86);
}
function fruit(i){
  if(i===4)return line("M-34 14Q2 -16 3 -61Q17 -17 34 14","#488c40",7)+path("M4 -54Q-53 -79 -46 -35Q-9 -27 4 -54","#79cb4a","#438338",4)+[-1,1].map(d=>at(d*32,27-d*6,dot(0,0,32,"#ed3251","#c22d43",5)+oval(-10,-12,9,7,"#ffa3a7"))).join("");
  const stem=path('M-2 -25Q-4 -61 8 -72','none','#8e532d',9);
  const leaf=path('M2 -44Q11 -77 52 -65Q43 -30 2 -44Z','url(#sudoku-leaf)','#348e44',4)+
    path('M5 -44L34 -56','none','#409744',3);
  if(i===0) return rot(9,
    path('M0 -40C-79 -64 -60 22 -13 61Q0 72 13 61C60 22 79 -64 0 -40Z','url(#sudoku-berry)','#cf3052',5)+
    path('M0 -24Q-16 -10 -35 -12L-23 -32L-56 -36Q-46 -52 -16 -51L-21 -67 -2 -59 0 -71 15 -51 Q39 -57 55 -38L24 -35 34 -15Q16 -14 0 -24Z','url(#sudoku-leaf)','#358f44',4)+
    path('M-44 -20Q-49 -10 -45 -4','none','#ffc3b3',6)+
    [[-28,2],[-8,-7],[13,-4],[34,3],[-18,22],[4,17],[23,23],[-2,41]].map(([x,y])=>oval(x,y,3.9,6.3,'#ffe68c')).join(''));
  if(i===1) return rot(-11,stem+leaf+
    path('M-34 -30Q-5 -63 28 -37','none','#4e9b48',7)+
    [[-31,-19],[30,-19],[-16,17],[18,18],[0,45],[0,-21],[-28,6],[29,6],[0,15]].map(([x,y])=>
      at(x,y,dot(0,0,23,'url(#sudoku-grape)','#7240b0',4)+oval(-7,-9,6.5,5.2,'#e8ceff'))).join(''));
  if(i===2) return stem+leaf+
    path('M1 -42C76 -60 89 64 1 64 C-85 64 -79 -60 1 -42','url(#sudoku-orange)','#e17c1e',5)+
    path('M-40 -5Q-38 -20 -23 -24 M-10 -35 Q-2 -31 8 -35','none','#fff5b3',7)+
    [[32,32],[40,18],[16,37],[26,17],[38,2]].map(([x,y])=>dot(x,y,2.9,'#df771e')).join('');
  return rot(11,stem+leaf+path('M-30 -20 C-25 -63 26 -61 30 -20 C33 -1 55 2 55 31 C55 79 -55 79 -55 31 C-55 2 -34 -2 -30 -20','url(#sudoku-pear)','#75a136',5)+
    path('M-16 -18Q-15 -29 -8 -30 M-37 28Q-36 17 -29 12','none','#f7ffb3',8)+
    dot(34,25,3,'#8aba3c')+dot(25,40,3,'#8aba3c')+dot(20,21,3,'#8aba3c'));
}
function tile(size,fixed,selected){
  const s=size/2,edge=fixed?'#d6a252':selected?'#ef941b':'#2a9c8b';
  return box(-s,5-s,size,size,.2*size,edge)+
    box(-s,-s,size,size,.2*size,fixed?'url(#sudoku-fixed)':'url(#sudoku-card)',edge,selected?6:3)+
    box(5-s,5-s,size-10,size-10,.17*size,'none',fixed?'#fffded':selected?'#ffde54':'#dff9eb',3);
}
function draw(t){
 const {n,cards,chosen,phase,zones,target}=t,unit=484/n,s=unit-12;
 const panel=box(240,25,520,518,43,'#299f90','#1b897f',5)+
   box(240,14,520,518,43,'url(#sudoku-frame)','#228e80',5)+
   box(247,21,506,504,38,'none','#aaf5d0',5);
 const pin=line('M-6 0V-5A6 6 0 0 1 6 -5V0','#be8538',3.5)+
  box(-10,-1,20,15,4,'#cb9549')+dot(0,6,2.8,'#fff9cf');
 const grid=cards.map((value,i)=>{
  const fixed=t.givens[i]>=0,visible=phase==='recall'?t.recalled.includes(i):fixed;
  const f=phase?t.solution[i]:value,r=Math.floor(i/n),c=i%n;
  const focus=t.missing?r===t.row:cards[target]<0&&i===target&&(t.branch||[4,9,19].includes(t.lv));
  const well=box(-s/2,-s/2+2,s,s,s*.2,'url(#sudoku-well)','#4db79f',3)+
   box(-s/2+9,11-s/2,s-18,s-18,s*.16,'none',chosen<0?'#f0fff5':'#fff587',4,'stroke-dasharray="9 10"');
  let face=f<0?well:tile(s,visible,false)+at(0,3,fruit(f),s/199)+
    (visible?at(s*.336,-s*.337,pin,Math.min(s/116,1.35)):'');
  if(t.lv===12&&i===target&&f<0)face+=dot(0,0,s*.3,'none','#dec7fb',6,'stroke-dasharray="8 7"');
  if(f<0&&!phase&&!t.missing&&!t.branch&&t.st<=4&&chosen>=0&&
     choices(t,cards,i).includes(chosen)&&!choices(t,cards,i).slice(5-t.st).length)
   face+=dot(0,0,9,'#fff68b');
  if(focus)face+=box(-s/2,-s/2,s,s,s*.2,'none','#ffbf1e',7);
  if(zones.length){
   const h=unit/2;
   if(c&&zones[i-1]!==zones[i])face+=line(`M${-h} ${-h}v${unit}`,'#166477',8);
   if(r&&zones[i-n]!==zones[i])face+=line(`M${-h} ${-h}h${unit}`,'#166477',8)
  }
  if(t.hint===i||Array.isArray(t.hint)&&t.hint.includes(i))face=group('zuRetry',face);
  else if(i===t.last)face=group('ronriIn',face);
  const play=phase==='recall'||!phase&&!fixed&&!t.missing&&(!t.branch||i===target);
  return at(258+(c+.5)*unit,272+(r-(n-1)/2)*unit,play?
   button('cell',i,`ます ${i+1} ${f<0?'':names[f]}`,hit(unit)+face):face)
 }).join('');
 let bank=repeat(n,i=>{
  const picked=i===chosen||t.marked?.includes(i);
  if(t.branch&&!t.branch.includes(i))return '';
  return at(500+(i-(n-1)/2)*(n===2?211:169),631,
   button('card',i,names[i],hit(150,158)+oval(0,69,64,10,'#348b7055')+
    at(0,picked?-11:0,group(t.hint==='set'?'zuRetry':'',tile(126,false,picked)+at(0,0,fruit(i),.76)))))
 });
 if(phase==='look')bank=button('look',0,'おぼえた',keyCap(500,630,180,114,path('M-17 -29L28 0L-17 29Z','#259781')));
 if(phase==='recall')bank=at(460,628,pin,3.4)+question(550,627,1,'#259781');
 const guide=t.lv===19&&cards[target]<0?repeat(2,j=>{
  const missing=seq(n,c=>c).filter(c=>!cards.some((v,i)=>v===c&&(j?i%n===target%n:Math.floor(i/n)===Math.floor(target/n))));
  return at(j?875:125,260,rot(j?90:0,line('M-44 -143H44M24 -163L44 -143L24 -123','#259781',8))+
   missing.map((v,k)=>at(0,(k-(missing.length-1)/2)*87+42,fruit(v),.54)).join(''))
 }):'';
 return frame(panel+grid+guide+bank)
}
function answer(a,i){
 if(locked)return;
 state.session.touched=true;q.hint=null;q.last=-1;
 if(a==='look')q.phase='recall';
 else if(q.phase==='recall'){
  if(q.givens[i]<0)return wrong(i);
  if(!q.recalled.includes(i))q.recalled.push(i);
  if(q.recalled.length===q.cards.length-q.holes)delete q.phase
 }else if(q.missing){
  if(!q.missing.includes(i))return wrong('set');
  if(!q.marked.includes(i))q.marked.push(i);
  if(q.marked.length===q.missing.length){delete q.missing;delete q.marked}
 }else if(a==='card')q.chosen=q.chosen===i?-1:i;
 else{
  if(q.givens[i]>=0||q.branch&&i!==q.target)return;
  q.cards[i]=q.chosen;q.chosen=-1;q.last=i;
  if(q.cards[i]>=0)delete q.branch;
  if(!q.cards.includes(-1)){
   const bad=q.cards.flatMap((v,j)=>v===q.solution[j]?[]:[j]);
   return bad.length?wrong(bad):win()
  }
 }
 nextMove()
}
function preview(){
 return defs()+at(0,211,box(-174,-174,348,348,35,'url(#sudoku-frame)','#228e80',5)+
  repeat(9,i=>at((i%3-1)*109,(Math.floor(i/3)-1)*109,tile(99,i!==4,false)+
   (i===4?question(0,0,.78,'#299d91'):at(0,0,fruit((i+i%3+Math.floor(i/3))%3),.55)))))
}
function bridge(t){
 if(!t?.n||![t.cards,t.givens,t.zones].every(Array.isArray)||t.cards.length!==t.n*t.n||t.givens.length!==t.cards.length||
  !t.cards.every(v=>Number.isInteger(v)&&v>=0&&v<t.n))return '';
 const {n,cards,givens,zones}=t,unit=484/n,s=unit-12,h=unit/2;
 const panel=box(240,25,520,518,43,'#299f90','#1b897f',5)+
  box(240,14,520,518,43,'url(#sudoku-frame)','#228e80',5)+box(247,21,506,504,38,'none','#aaf5d0',5);
 const pin=line('M-6 0V-5A6 6 0 0 1 6 -5V0','#be8538',3.5)+
  box(-10,-1,20,15,4,'#cb9549')+dot(0,6,2.8,'#fff9cf');
 const gap=Math.min(175,620/Math.max(1,givens.filter(v=>v<0).length-1));
 let index=0;
 const grid=cards.map((v,i)=>{
  const fixed=givens[i]>=0,r=Math.floor(i/n),c=i%n;
  const picture=at(0,3,fruit(v),s/199);
  let face=tile(s,fixed,false)+(fixed?picture+at(s*.336,-s*.337,pin,Math.min(s/116,1.35)):
   group('bridgePop',picture,`style="--delay:${Math.round(index++*gap)}ms"`));
  if(c&&zones[i-1]!==zones[i])face+=line(`M${-h} ${-h}v${unit}`,'#166477',8);
  if(r&&zones[i-n]!==zones[i])face+=line(`M${-h} ${-h}h${unit}`,'#166477',8);
  return at(258+(c+.5)*unit,272+(r-(n-1)/2)*unit,face)
 }).join('');
 const board=group('bridgeHop',group('bridgeCopy',panel+grid),'style="--delay:.9s;--hop:-14px"');
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+defs()+frame(board))
}
registerType('sudoku',{
 title:'えあわせ',name:'絵合わせ',field:'#d3f6dc',bar:'#279681',background,preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('sudoku-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,i)=>i,describe:t=>({part:'gem',number:t.holes,color:t.color})
});
