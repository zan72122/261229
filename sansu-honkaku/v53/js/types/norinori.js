import {registerType,seq,shuffle,pick,q,locked,state,wrong,win,nextMove,action,
 g,group,box,dot,line,question,words,keyCap} from '../core.js';

function neighbors(n){
 return seq(n*n,i=>[i-n,i+n,i%n?i-1:-1,i%n<n-1?i+1:-1].filter(j=>j>=0&&j<n*n))
}
const rooms=ids=>seq(Math.max(...ids)+1,k=>ids.flatMap((v,i)=>v===k?[i]:[]));

// 0 未定、1 黒、-1 白。部屋の定数と「黒の隣は黒が一つ」を交互に伝播。
// 探索を打ち切った場合は、解が一つ見つかっていても採用しない。
export function solve({n,regions}){
 const adj=neighbors(n),areas=rooms(regions).sort((a,b)=>a.length-b.length);
 const solutions=[];
 let nodes=0,forced,rounds=0;
 function search(cells){
  if(++nodes>6000)return;
  for(let pass=0;pass<=n*n;pass++){
   let changed=false;
   function exact(ids,total){
    let free=0;
    for(const i of ids){
     if(!cells[i])free++;
     if(cells[i]===1)total--
    }
    if(total<0||total>free)return false;
    if(free&&(total===0||total===free)){
     for(const i of ids)if(!cells[i])cells[i]=total?1:-1;
     changed=true
    }
    return true
   }
   for(const r of areas)if(!exact(r,2))return;
   for(let i=0;i<cells.length;i++){
    if(cells[i]===1&&!exact(adj[i],1))return;
    if(!cells[i]&&(adj[i].every(j=>cells[j]===-1)||adj[i].filter(j=>cells[j]===1).length>1)){
     cells[i]=-1;changed=true
    }
   }
   if(!changed)break;
   if(nodes===1)rounds++
  }
  if(nodes===1)forced=cells.slice();
  if(!cells.includes(0)){solutions.push(cells.map(x=>+(x===1)));return}
  const i=areas.find(r=>r.some(j=>!cells[j])).find(j=>!cells[j]);
  for(const v of [1,-1]){
   const branch=cells.slice();branch[i]=v;search(branch);
   if(solutions.length===2||nodes>6000)return
  }
 }
 search(Array(n*n).fill(0));
 return {solutions,forced,nodes,rounds,complete:nodes<=6000}
}

// 同じ乱数種で同じ盤を再構成できるようにし、難度別に予備の種を持つ。
export function grow(n,count,cross,seed){
 const adj=neighbors(n);
 const random=a=>{
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  return a[Math.floor(a.length*seed/4294967296)]
 };
 const regions=Array(n*n).fill(-1),solution=Array(n*n).fill(0),pairs=[];
 let edges=adj.flatMap((a,i)=>a.filter(j=>j>i).map(j=>[i,j]));
 for(let r=0;r<count;r++){
  if(!edges.length)return;
  const pair=random(edges);
  pairs.push(pair);
  for(const i of pair){regions[i]=r;solution[i]=1}
  edges=edges.filter(e=>e.every(i=>!solution[i]&&!adj[i].some(j=>solution[j])))
 }
 // 境界をまたぐときは、二組のドミノの端を交換。白マスを通る
 // 互いに重ならない二本の橋で結び、各部屋の黒を二つに保つ。
 for(let k=0;k<cross;k++){
  const options=[];
  for(let r=0;r<count;r++)for(let s=0;s<r;s++){
   const [a,b]=pairs[r];
   if(regions[b]!==r||regions[pairs[s][0]]!==s||regions[pairs[s][1]]!==s)continue;
   for(const c of pairs[s]){
    const d=pairs[s].find(i=>i!==c);
    for(const x of adj[a])if(regions[x]<0&&adj[x].includes(c)){
     for(const y of adj[b])if(x!==y&&regions[y]<0&&adj[y].includes(d))options.push({r,s,b,c,x,y})
    }
   }
  }
  if(!options.length)return;
  const {r,s,b,c,x,y}=random(options);
  regions[c]=regions[x]=r;regions[b]=regions[y]=s
 }
 for(let left=regions.filter(x=>x<0).length;left>0;left--){
  const frontier=[];
  for(let i=0;i<n*n;i++)if(regions[i]<0){
   for(const j of adj[i])if(regions[j]>=0)frontier.push([i,regions[j]])
  }
  if(!frontier.length)return;
  const growable=frontier.filter(([,r])=>r>=Math.floor(count*0.55));
  const [i,r]=random(growable.length?growable:frontier);
  regions[i]=r
 }
 const board={n,regions,solution,pairs};
 // 別解の黒で正解の白であるマスを移す。元の領域も連結な場合に限る。
 for(let repair=0;repair<30;repair++){
  const {solutions,complete}=solve(board);
  if(!complete||!solutions.length)return;
  if(solutions.length===1)return board;
  const alt=solutions.find(a=>a.some((v,i)=>v&&!solution[i]));
  const options=[];
  for(let i=0;i<n*n;i++)if(alt[i]&&!solution[i]){
   const r=regions[i],others=adj[i].filter(j=>regions[j]===r);
   const seen=new Set([others[0]]);
   for(const j of seen)for(const k of adj[j])if(k!==i&&regions[k]===r)seen.add(k);
   if(others.every(j=>seen.has(j))){
    for(const j of adj[i])if(regions[j]!==r)options.push([i,regions[j]])
   }
  }
  if(!options.length)return;
  const [i,r]=random(options);
  regions[i]=r
 }
}

// 盤幅、端の交換回数、伝播回数や分岐で選別した種。回転・鏡映の後に再検証。
const pools=[
 [4,0,[13,323,773,1051,1203,1453,1687,919,179,47]], // L1
 [4,0,[91,861,1039,1399,179,707,1127,1254,161,1294]], // L2
 [4,1,[259,41,1871,931,1333,1909,2117,1561,935,1389]], // L3
 [4,1,[1193,729,967,941,1497,2055,1475,113,357,1105]], // L4
 [4,0,[135,245,357,729,1061,1215,1246,1312,161,570]], // L5
 [5,0,[6791,3271,5837,5169,2977,1635,6135,3693,1475,201]], // L6
 [5,1,[59,5339,6307,1711,6679,5331,5317,1281,6925,3577]], // L7
 [5,1,[1309,7323,7551,7792,4982,5097,3223,4579,2092,1925]], // L8
 [5,1,[4829,1303,1195,1393,1713,313,7249,7893,3079,6823]], // L9
 [6,0,[3995,12813,2108,3500,8887,11153,8387,13191,2065,5113]], // L10
 [6,1,[2801,13163,3698,13115,12636,11958,1159,10207,2520,8699]], // L11
 [6,2,[2207,9509,6521,9515,1426,9790,6565,7513,13307,7265]], // L12
 [6,1,[3699,7225,4567,2608,8057,8473,4935,393,857,5321]], // L13
 [7,1,[9925,55,11987,12861,11925,8117,11779,12671,10079,6743]], // L14
 [5,1,[943,3063,3585,4619,313,655,2955,3525,3083,6823]], // L15
 [6,2,[2207,9509,6521,9515,1426,9790,6565,7513,13307,7265]], // L16
 [6,1,[11931,2801,2766,844,12911,7225,2608,8473,3569,6003]], // L17
 [6,1,[4975,10237,7225,7537,11933,3489,6987]], // L18
 [7,2,[7831,13207,73,391,11648,310,973,2353,3220,5613]], // L19
 [7,1,[9077,3253,4748,10495,9371,6201,11438,10884,4269,8927]], // L20
];
function spec(lv,st){return {lv,st}}
function generate({lv,st}){
 const [n,cross,seeds]=pools[lv-1],mid=Math.round((seeds.length-1)*(st-1)/4);
 const adj=neighbors(n);
 for(const seed of [...shuffle(seeds.slice(Math.max(0,mid-2),mid+3)),seeds[0]]){
  const raw=grow(n,Math.floor(n*n*.19)+seed%2,cross,seed);
  if(!raw)continue;
  const flip=pick([true,false]),turn=pick([0,1,2,3]);
  function map(i){
   let x=i%n,y=Math.floor(i/n);
   if(flip)x=n-1-x;
   for(let j=0;j<turn;j++)[x,y]=[y,n-1-x];
   return y*n+x
  }
  const regions=[],solution=[],pairs=raw.pairs.map(p=>p.map(map));
  raw.regions.forEach((v,i)=>{regions[map(i)]=v;solution[map(i)]=raw.solution[i]});
  const areas=rooms(regions),exits=pairs.filter(([a,b])=>regions[a]!==regions[b]);
  if(exits.length!==2*cross||areas.some(r=>r.filter(i=>solution[i]).length!==2))continue;
  const {complete,solutions,forced,rounds}=solve({n,regions});
  if(!complete||solutions.length!==1||String(solutions[0])!==String(solution))continue;
  if(lv===15&&!forced.includes(0)||lv===20&&(forced.includes(0)||rounds<4))continue;
  const cells=solution.map(()=>0),t={lv,st,n,regions,pairs,solution,cells,color:pick([0,1,2,3,4,5])};
  const small=areas.filter(r=>r.length===2);
  if(lv===1){
   if(!small.length)continue;
   solution.forEach((v,i)=>{if(areas[regions[i]].length>2)cells[i]=v})
  }
  if(lv===2)for(const i of pick(small))cells[i]=1;
  if(lv===16||lv===19){
   // 同じ部屋の相棒を見せたときは外へ出る組がゼロ、境界を越えたときは二組。
   const [a,b]=lv===16?pick(pairs):pick(exits);
   t.focus=regions[a];
   if(lv===16){
    cells[a]=cells[b]=1;
    t.quiz=shuffle([0,1,2]);t.key=exits.filter(p=>p.some(i=>regions[i]===t.focus)).length
   }else{
    for(const p of exits)if(p.some(i=>regions[i]===t.focus))cells[p.find(i=>regions[i]!==t.focus)]=1
   }
  }
  if(lv===17){
   // 一組につき片方だけ隠す。金枠の相棒を順番に完成させる。
   t.missing=shuffle(pairs).slice(0,st).map(shuffle);
   for(const [i,v] of solution.entries())cells[i]=v;
   for(const [,b] of t.missing)cells[b]=0;
   [t.anchor,t.mate]=t.missing.shift()
  }
  if(lv===18){
   const marks=forced.flatMap((v,i)=>v===1&&!adj[i].some(j=>forced[j]===1)&&adj[i].filter(j=>!forced[j]).length===2?[i]:[]);
   if(!marks.length)continue;
   t.anchor=pick(marks);cells[t.anchor]=1;
   t.branch=adj[t.anchor].filter(i=>!forced[i])
  }
  const guide=solution.flatMap((v,i)=>!cells[i]&&forced[i]&&(!t.branch||!t.branch.includes(i))?[i]:[]);
  t.guide=lv===17?[]:shuffle(guide).slice(0,5-st);
  return t
 }
 throw Error('のりのりの別解を確認してください')
}
function check(t){
 const adj=neighbors(t.n),counts=rooms(t.regions).map(r=>r.filter(i=>t.cells[i]).length);
 const bad=t.cells.flatMap((v,i)=>v&&(counts[t.regions[i]]>2||adj[i].filter(j=>t.cells[j]).length!==1)?[i]:[]);
 return {bad,full:counts.every(c=>c===2),counts}
}
function answer(a,i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(q.quiz){
  if(q.quiz[i]!==q.key)return wrong(i);
  delete q.quiz;return nextMove()
 }
 if(q.mate!=null&&q.mate!==i)return wrong(i);
 if(q.branch){
  if(!q.branch.includes(i))return;
  delete q.branch
 }
 q.cells[i]^=1;q.last=i;
 if(q.missing?.length){
  [q.anchor,q.mate]=q.missing.shift();
  return nextMove()
 }
 const {full,bad}=check(q);
 if(full)return bad.length?wrong(bad):win();
 nextMove()
}
const colors=['#ffe3ec','#d8f3dc','#dbeafe','#fef3c7','#ede9fe','#ffedd5','#e0f2fe','#fce7f3','#ecfccb','#f3e8ff'];
const ink='#3b3480',edge='#4a3a9e';
function tile(d){
 return box(-d*.4,-d*.4,d*.8,d*.8,d*.13,ink)+dot(0,0,d*.087,'#ffffffdf')
}
function draw(t){
 const {n,regions,cells,quiz}=t,d=658/n,h=d/2,areas=rooms(regions);
 const {counts}=check(t);
 let grid='',borders='',marks='';
 regions.forEach((r,i)=>{
  const row=Math.floor(i/n),col=i%n,x=(col+.5)*d,y=(row+.5)*d;
  const focus=t.focus===r,paint=cells[i],guided=t.guide.includes(i);
  const bad=t.hint===i&&!quiz||Array.isArray(t.hint)&&t.hint.includes(i)||counts[r]>2&&paint;
  const mark=paint?tile(d):guided?(t.solution[i]?dot(0,0,9,'#7367c480'):line('M-8 -8L8 8M-8 8L8 -8','#a4a0cf',4)):'';
  const lit=t.anchor===i||t.branch?.includes(i)||focus;
  const art=box(-h,-h,d,d,0,'transparent')+box(2-h,2-h,d-4,d-4,10,focus?'#ffefa0':colors[r%colors.length])+
   group(bad?'zuRetry':t.last===i?'ronriIn':'',mark)+
   (lit||bad?box(6-h,6-h,d-12,d-12,10,'none',bad?'#f45d68':'#ffad20',5):'');
  grid+=g(x,y,quiz?art:action('norinori-cell-'+i,art,'ます '+(i+1)+(paint?' ぬり':'')));
  if(areas[r][0]===i)marks+=g(x-h+10,y-h+10,box(-3,-3,42,24,12,'#ffffffeb')+
   [0,1].map(j=>dot(9+18*j,9,6,j<counts[r]?ink:'#fff',edge,2.5)).join(''));
  if(!row||regions[i-n]!==r)borders+='M'+(x-h)+' '+(y-h)+'h'+d;
  if(!col||regions[i-1]!==r)borders+='M'+(x-h)+' '+(y-h)+'v'+d
 });
 const board=box(-15,-15,688,688,25,'white','#d7cef5',7)+grid+
  group('',box(0,0,658,658,2,'none',edge,7)+line(borders,edge,7)+marks,'pointer-events="none"');
 const label=quiz?'わくを こえる ペアは？':t.mate!=null?'あいぼうは？':t.branch?'どっちが あいぼう？':t.lv===19?'きいろの へやの ふたりは？':'';
 const legend=g(974,203,box(-150,-84,300,168,30,'#fff','#ddd3f7',4)+
  g(-40,-5,tile(87))+g(40,-5,tile(87))+dot(109,29,15,'none','#1bb998',7))+
  g(974,403,box(-150,-85,300,170,30,'#fff','#ddd3f7',4)+
  g(-68,-6,tile(74))+g(0,-6,tile(74))+g(68,-6,tile(74))+line('M92 14l30 30M122 14l-30 30','#ef5b65',8));
 const side=quiz?quiz.map((v,i)=>g(960,284+i*152,action('norinori-pick-'+i,
  group(t.hint===i?'zuRetry':'',keyCap(0,0,258,118,words(0,0,v+' くみ',37,ink),false,'white','#9d89db')),v+'くみ'))).join(''):legend;
 return g(84,109,board)+side+(label?words(964,quiz?147:586,label,26,ink):'')
}
function preview(){
 return g(-144,65,seq(9,i=>g(i%3*96,Math.floor(i/3)*96,box(1,1,94,94,9,colors[Math.floor(i/3)])+
  ([0,1,7,8].includes(i)?g(48,48,tile(96)):''))).join('')+
  box(0,0,288,288,8,'none',edge,9)+line('M0 96H288M0 192H288',edge,9))
}
function bridge(t){
 if(!t?.n||![t.cells,t.regions].every(a=>Array.isArray(a)&&a.length===t.n*t.n)||
  !t.regions.every(r=>Number.isInteger(r)&&r>=0&&r<t.cells.length))return '';
 const {n,regions,cells}=t,{full,bad}=check(t);
 if(!full||bad.length)return '';
 const d=658/n,h=d/2,areas=rooms(regions),adj=neighbors(n);
 const xy=i=>[(i%n+.5)*d,(Math.floor(i/n)+.5)*d];
 // ペアは部屋の境をまたぐことがある。塗ったマスの隣同士を一度だけ組にする。
 const pairs=cells.flatMap((v,i)=>v?adj[i].filter(j=>j>i&&cells[j]).map(j=>[i,j]):[]);
 const gap=Math.min(175,660/Math.max(1,pairs.length-1));
 let grid='',borders='',marks='';
 regions.forEach((r,i)=>{
  const [x,y]=xy(i),focus=t.focus===r;
  const guide=!cells[i]&&t.guide?.includes(i)?line('M-8 -8L8 8M-8 8L8 -8','#a4a0cf',4):'';
  const lit=t.anchor===i||focus;
  grid+=g(x,y,box(2-h,2-h,d-4,d-4,10,focus?'#ffefa0':colors[r%colors.length])+guide+
   (lit?box(6-h,6-h,d-12,d-12,10,'none','#ffad20',5):''));
  if(areas[r][0]===i)marks+=g(x-h+10,y-h+10,box(-3,-3,42,24,12,'#ffffffeb')+
   [0,1].map(j=>dot(9+18*j,9,6,ink,edge,2.5)).join(''));
  if(i<n||regions[i-n]!==r)borders+='M'+(x-h)+' '+(y-h)+'h'+d;
  if(i%n===0||regions[i-1]!==r)borders+='M'+(x-h)+' '+(y-h)+'v'+d
 });
 const arrivals=areas.map(()=>0);
 const tiles=pairs.map((pair,k)=>{
  const delay=Math.round(k*gap);
  const art=pair.map(i=>{
   arrivals[regions[i]]=delay;
   return g(...xy(i),tile(d)+group('bridgeRay bridgeGlow',dot(0,0,d*.14,'#ffed75'),
    `style="--delay:${delay+190}ms"`))
  }).join('');
  return group('bridgePop',art,`style="--delay:${delay}ms"`)
 }).join('');
 const dust=areas.map((room,r)=>room.filter(i=>cells[i]).map((i,j)=>
  g(...xy(i),group('burst',box(-15,-15,30,30,0,'#ffcf28',null,0,'class="bridgeStar"')+dot(15,9,4,'white'),
   `style="animation-delay:${Math.min(900,arrivals[r]+330)}ms;animation-duration:.58s;--dx:${j?43:-43}px;--dy:-57px"`),d/113)
 ).join('')).join('');
 const board=box(-15,-15,688,688,25,'white','#d7cef5',7)+grid+tiles+
  box(0,0,658,658,2,'none',edge,7)+line(borders,edge,7)+marks+dust;
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+g(84,109,board))
}
registerType('norinori',{
 title:'のりのり',name:'のりのり',field:'#f6f2ff',bar:'#6555bb',preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('norinori-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,i)=>i,describe:t=>{
  const d=270/t.n;
  const cut=t.pairs.map(([a,b])=>{
   const x=Math.min(a,b)%t.n*d-135,y=Math.floor(Math.min(a,b)/t.n)*d-135;
   const w=a%t.n===b%t.n?d:d*2,h=w===d?2*d:d;
   return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]]
  });
  return {part:'shape',kind:'star',number:cut.length,cut,colors:cut.map(()=>t.color),color:t.color}
 }
});
