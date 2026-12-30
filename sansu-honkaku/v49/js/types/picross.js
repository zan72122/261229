import {registerType,seq,repeat,pick,shuffle,range,sum,q,locked,state,wrong,win,nextMove,action,
 g,box,dot,oval,line,path,group,starShape,spark,question,keyCap} from '../core.js';

// 各行をビット列で保持。列候補が一つも残らない枝を切って第2解まで全探索する。
const lines=new Map();
function candidates(n,hints){
 const key=n+':'+hints.join();
 if(!lines.has(key)){
  const out=[];
  function place(k,x,row){
   if(k===hints.length){out.push(row);return}
   const size=hints[k];
   for(let j=x;j+size<=n;j++)place(k+1,j+size+1,row|((1<<size)-1)<<j)
  }
  place(0,0,0);lines.set(key,out)
 }
 return lines.get(key)
}
export function solve({w:n,rowHints,colHints}){
 const rows=rowHints.map(h=>candidates(n,h)),cols=colHints.map(h=>candidates(n,h));
 const stack=[],out=[];
 function visit(r,possible){
  if(r===n){out.push(stack.flatMap(v=>seq(n,i=>v>>i&1)));return}
  for(const mask of rows[r]){
   const next=[];
   for(let x=0;x<n;x++){
    const a=possible[x].filter(v=>(v>>r&1)===(mask>>x&1));
    if(!a.length)break;
    next.push(a)
   }
   if(next.length<n)continue;
   stack.push(mask);visit(r+1,next);stack.pop();
   if(out.length===2)return
  }
 }
 visit(0,cols);return out
}
// 別の検査。仮置きなしで全候補の共通部分だけを伝播する。
export function deduce({w:n,rowHints,colHints}){
 const cells=Array(n*n).fill(-1),steps=[];
 const groups=[...rowHints,...colHints].map((h,j)=>({
  ids:seq(n,i=>j<n?j*n+i:i*n+j-n),options:candidates(n,h)
 }));
 for(let round=0;round<n*n;round++){
  const changed=[];
  for(const line of groups){
   const {ids}=line;
   line.options=line.options.filter(v=>ids.every((i,j)=>cells[i]<0||cells[i]===(v>>j&1)));
   if(!line.options.length)return null;
   ids.forEach((i,j)=>{
    const value=line.options[0]>>j&1;
    if(cells[i]<0&&line.options.every(v=>(v>>j&1)===value)){
     changed.push(i);cells[i]=value
    }
   })
  }
  if(!changed.length)return null;
  steps.push(changed);
  if(!cells.includes(-1))return {steps,cells}
 }
 return null
}
function hints(solution,n){
 const rows=seq(n,r=>seq(n,c=>r*n+c)),cols=seq(n,c=>rows.map(row=>row[c]));
 const group=ids=>runs(ids.map(i=>solution[i]));
 return {rowHints:rows.map(group),colHints:cols.map(group)}
}
// 左から右、上から下。小さい導入図形と、段数ごとの絵の原画。
const pictures={
 blossom8:'..##..../..###.#./######../.#.###../..##..##/...#.###/...####./...#....',
 shuttle9:'....#..../...###.../..#####../..##.##../..#####../.#######./.##.#.##./##..#..##/#...#...#',
 bear10:'.##....##./####..####/.########./##..##..##/##..##..##/##########/.###..###./..#.##.#../...####.../..........',
 cone10:'...####.../..######../.########./.##.#####./###....###/.########./..######../...####.../....##..../....##....',
 kitten10:'#........#/##......##/###....###/##########/###.##.###/#.######.#/.##....##./..######../...#..#.../..##..##..',
 bars:'...../#####/...../#####/.....',
 stripe:'...../#####/#####/#####/.....',
 steps:'...../...../#####/#####/#####',
 flag:'#####/#####/...../...../.....',
 plus:'..#../..#../#####/..#../..#..',
 gem:'..#../.###./#####/.###./..#..',
 triangle:'..#../..#../.###./.###./#####',
 arrow:'..#../.###./#####/..#../..#..',
 tree:'..#../.###./.###./#####/..#..',
 mushroom:'.###./#####/#####/..#../..#..',
 tee:'#####/#####/..#../..#../..#..',
 sail:'..#../.##../###../..#../#####',
 cup:'#####/#####/.###./..#../.###.',
 heart:'.#.#./#####/#####/.###./..#..',
 note:'..###/..#../..#../###../##...',
 house:'..#../.###./#####/##.##/##.##',
 paw:'.#.#./#####/.###./#####/.###.',
 ring:'.###./##.##/#...#/##.##/.###.',
 boots:'#..#./#..#./#..#./#####/#####',
 bow:'#...#/##.##/#####/##.##/#...#',
 boat6:'...#../..##../.###../...#../######/.####.',
 music6:'..####/..#..#/..#..#/###..#/###.##/.#..##',
 flower6:'..##../######/######/..##../..#.#./..##..',
 star7:'...#.../..###../#######/.#####./..###../.##.##./.#...#.',
 fish7:'...##../..####./#.#####/####.##/#.#####/..####./...##..',
 bell7:'...#.../..###../.#####./.#####./.#####./#######/...#...',
 rocket7:'...#.../..###../..#.#../..###../.#####./##.#.##/...#...',
 crown7:'#..#..#/##.#.##/#######/#######/.#####./.#####./.......',
 smile7:'.#####./#######/##.#.##/#######/#.###.#/.#...#./..###..',
 duck7:'..###../..#.###/..###../#.##.../#####../######./.####..',
 tree7:'...#.../..###../.#####./..###../.#####./#######/...#...',
 apple8:'....##../...##.../.######./########/##.#####/########/.######./..##.##.',
 fish8:'...###../..#####./#.###.##/########/########/#.######/..#####./...###..',
 house8:'...##.../..####../.######./########/.######./.##..##./.##..##./.##..##.',
 flower8:'..##..../.####.../######../.####.../..##..##/...#.###/...####./...#....',
 whale8:'..####../.######./##.####./#######./########/.#####.#/..####../...##...',
 key8:'.###..../##.##.../#...#.../##.#####/.###.#.#/.....#.#/.......#/........',
 bunny8:'.##..##./.##..##./.##..##./########/##.##.##/########/.######./..####..',
 cup8:'......../######../########/######.#/########/.####.../......../########',
 heart8:'.##..##./########/########/########/.######./..####../...##.../........',
 robot9:'....#..../..#####../.#######./.#.###.#./.#######./..#...#../#########/..#####../..##.##..',
 crown9:'#...#...#/##.###.##/#########/#########/.#######./.#.###.#./.#######./.#######./.........',
 turtle9:'...###.../..#####../.#######./.#######./#########/##.###.##/...###.../..##.##../..#...#..',
 rocket9:'....#..../...###.../..#####../..##.##../..#####../.#######./###.#.###/##..#..##/....#....',
 heart9:'.###.###./#########/#########/#########/.#######./..#####../...###.../....#..../.........',
 face9:'..#####../.#######./#########/##..#..##/#########/##.###.##/.##...##./..#####../...###...',
 fish10:'....###.../...#####../..#######./#.####.###/##########/##########/#.########/..#######./...#####../....###...',
 house10:'....##..../...####.../..######../.########./##########/.########./.##.##.##./.########./.###..###./.###..###.',
 panda10:'.##....##./####..####/##########/##..##..##/##..##..##/##########/.###..###./..######../...####.../..........',
 star10:'....##..../....##..../...####.../##########/.########./..######../..######../..##..##../.##....##./.#......#.',
 crab10:'##......##/#.##..##.#/####..####/.########./..#.##.#../.########./##########/#.######.#/.##....##./.#......#.',
 ice10:'...####.../..######../.########./.##.#####./##########/.########./..######../...####.../....##..../....##....',
 cat10:'#........#/##......##/###....###/##########/###.##.###/##########/.###..###./..######../...#..#.../..##..##..',
 sail10:'.....#..../....##..../...###.#../..####.##./.#####.###/######.###/.....#..../##########/.########./..######..'
};
// モックの1000×720座標を共通ヘッダー下に収める。部屋のプレビューでも塗りのIDを区別する。
const at=g,rot=(a,art)=>g(0,0,art,1,a),glint=spark;
const star=(x,y,r,c='#ffdf43',s='#efa52c',t=3)=>g(x,y,path(starShape(r),c,s,t));
const frame=art=>g(60,56,art,1.06);
const button=(a,i,label,art)=>action('picross-'+a+'-'+i,art,label);
const hit=(w,h=w)=>box(-w/2,-h/2,w,h,0,'transparent');
const grad = (id,top,bottom) => `<linearGradient id="picross-${id}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;
const defs=()=>`<defs>${paints}</defs>`;
const background=()=>defs()+frame(paper());

const colors=[
  ['#ff997b','#f05e4e','#c8473f'],['#63dcf1','#289edc','#2174bd'],
  ['#c492ff','#9566dd','#7649bc'],['#ff91ba','#f4447d','#d42a64'],
  ['#75e8c7','#20b896','#0f9184'],['#ffe666','#ffb322','#d8841a']
];
const paints=grad('rim','#8ebbf3','#6094e8')+
  grad('inset','#c0daf3','#e3efff')+
  `<pattern id="picross-graph" width="48" height="48" patternUnits="userSpaceOnUse">
    <rect width="48" height="48" fill="#e0f5ff"/>
    <path d="M0 48V0H48" fill="none" stroke="#c7e8fa" stroke-width="4"/>
   </pattern>`+
  colors.map(([a,b],i)=>grad('ink'+i,a,b)).join('');
function pencil(i){
  const [light,c,dark]=colors[i];
  return box(-23,-72,46,172,10,c,dark,4)+
    box(-18,-67,11,158,5,light)+box(9,-68,10,164,5,dark)+
    box(-23,73,46,35,10,'#ff9598','#df736e',4)+
    box(-24,58,48,24,4,'#c5d6ee','#809eca',4)+
    path('M-13 64V75','none','white',6)+
    path('M-23 -67L0 -135 23 -67 Q13 -78 7 -67 Q0 -78 -7 -67 Q-15 -78 -23 -67','#ffe4ad','#bd905c',4)+
    path('M-7 -111L0 -135 7 -111 Q0 -106 -7 -111',c,dark,4);
}
function paper(){
  const dash=path('M-16 0L-4 10 10 -11 21 0','none','#8ed2ef',6);
  const kite=rot(18,star(0,0,32,'none','#8ed2ef',6));
  return box(-1100,-500,3200,1600,0,'url(#picross-graph)')+
    at(58,109,kite)+at(935,630,kite,.85)+at(103,494,dash)+at(956,205,dash)+
    at(64,663,rot(-19,pencil(2)),1.25)+at(911,53,rot(165,pencil(5)),1.22)+
    at(16,326,rot(16,pencil(3)),1.18)+at(976,390,rot(-18,pencil(4)),1.1);
}
function runs(line){
  const a=[];
  let count=0;
  for(const x of line){
    if(x===1) count++;
    else if(count){a.push(count);count=0}
  }
  if(count) a.push(count);
  return a;
}
const pools=[
 'flag steps stripe bars','plus triangle gem tee','arrow gem tree mushroom','tee triangle arrow note',
 'plus note tree gem','arrow mushroom note tree gem','house paw boots ring bow cup',
 'sail heart','boat6 flower6 music6 star7 fish7 bell7','rocket7 crown7 smile7 duck7 tree7',
 'star7 duck7 fish7 rocket7','smile7 crown7 duck7 rocket7','apple8 fish8 house8 flower8 whale8',
 'bunny8 key8 heart8 cup8 apple8','apple8 heart8 key8 flower8 blossom8',
 'robot9 heart9 crown9 turtle9','face9 rocket9 crown9 turtle9','bunny8 apple8 house8 whale8 crown9 turtle9',
 'rocket9 shuttle9 fish10 house10 panda10 crab10 cat10 ice10 sail10','bear10 star10 cone10 kitten10'
];
function spec(lv,st){
 const names=pools[lv-1].split(' ');
 const index=Math.round((names.length-1)*(st-1)/4);
 return {lv,st,pool:names.slice(Math.max(0,index-1),index+2),fallback:names[index]}
}
function generate({lv,st,pool,fallback}){
 for(const name of [...shuffle(pool),fallback]){
  const rows=pictures[name].split('/'),n=rows.length;
  if(rows.some(s=>s.length!==n))continue;
  const flip=pick([true,false]),solution=rows.flatMap(s=>{
   const line=[...s].map(c=>+(c==='#'));
   return flip?line.reverse():line
  });
  const t={lv,st,w:n,h:n,solution,...hints(solution,n)};
  const proof=deduce(t);
  if(!proof||proof.cells.join()!==solution.join())continue;
  const solutions=solve(t);
  if(solutions.length!==1||solutions[0].join()!==solution.join())continue;
  const cells=Array(n*n).fill(0),color=pick(range(0,5));
  // 早い段階では、最初の推論で分かるマスの一部に小さな下描きを置く。
  const first=proof.steps[0],start=lv===5||lv===14?first.filter(i=>!solution[i]):first;
  const guide=shuffle(start).slice(0,5-st);
  if(lv===16){
   const total=sum(t.rowHints.map(sum));
   t.quiz=shuffle([total,total-1,total+1]);t.correct=total
  }
  if(lv===17||lv===18){
   const lines=t.rowHints.concat(t.colHints);
   const eligible=lines.flatMap((h,i)=>(lv===17?h.length>=2:candidates(n,h).length===2)?[i]:[]);
   if(!eligible.length)continue;
   const target=pick(eligible),h=lines[target];
   t.indices=seq(n,j=>target<n?target*n+j:j*n+target-n);
   t.target=target;
   if(lv===17){
    const wrongOrder=h.slice().reverse();
    const distractor=String(wrongOrder)!==String(h)?wrongOrder:[sum(h)-1];
    t.quiz=shuffle([h,[sum(h)],distractor]);t.correct=h;
   }else{
    t.pair=shuffle(candidates(n,h));guide.length=0
   }
  }
  if(lv===19)t.focus=pick(proof.steps.at(-1));
  return {...t,steps:proof.steps.length,cells,guide,color}
 }
 throw Error('絵の手がかりを確認してください')
}
function answer(a,i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(a==='choice'){
  if(q.quiz){
   if(String(q.quiz[i])!==String(q.correct))return wrong(i);
   delete q.quiz
  }else{
   q.indices.forEach((j,k)=>q.cells[j]=(q.pair[i]>>k&1)?1:2);
   delete q.pair
  }
  return nextMove()
 }
 q.cells[i]=(q.cells[i]+1)%3;q.last=i;
 if(q.cells.every((v,j)=>(v===1)===(q.solution[j]===1)))return win();
 if(!q.cells.includes(0))return wrong(i);
 nextMove()
}
// 左から右へ描いた枠を列では時計回りに回す。10マスでも手がかり欄からはみ出さない。
function strip(t,indices,hints,unit){
 const values=indices.map(i=>t.cells[i]),level=t.color;
 const match=hints.length?runs(values).join()===hints.join():values.every(x=>x===2);
 const groups=hints.length?hints:[0],gap=6;
 unit=Math.min(unit,(138-10*groups.length-gap*(groups.length-1))/Math.max(1,sum(groups)));
 const widths=groups.map(n=>Math.max(n,1)*unit+10);
 let x=-sum(widths)-gap*(groups.length-1);
 return groups.map((count,i)=>{
  const w=widths[i];
  const shape=box(x,-unit*.87,w,unit*1.74,unit*.64,
   match?'#c6f6df':'#fdfdff',match?'#36b996':'#82a8d9',2.5)+
   repeat(count,j=>dot(x+5+unit*(j+.5),0,unit*.35,`url(#picross-ink${level})`,colors[level][2],1.5));
  x+=w+gap;return shape
 }).join('')
}
function draw(t){
 const n=t.w,level=t.color,side=490,cell=side/n,unit=125/n,x=328,y=185;
 const {cells,rowHints,colHints,quiz,pair}=t;
 const rows=seq(n,r=>seq(n,c=>r*n+c)),cols=seq(n,c=>rows.map(row=>row[c]));
  const [highlight,paint,edge]=colors[level];
  const panel=box(162,30,676,676,43,'#5082ce','#3b6aba',5)+
    box(162,16,676,678,43,'url(#picross-rim)','#3b6aba',5)+
    box(169,22,662,665,37,'none','#cbe5ff',5)+
    box(179,37,643,642,24,'#e3f1ff','#447ac0',4);
  const swatch=dot(251,109,51,'white','#bad8f3',4)+dot(219,133,10,paint)+dot(232,124,13,paint)+
    at(257,99,rot(38,path('M-8 6 Q-19 -66 0 -67 Q19 -66 8 6Z','#ffbf46','#d68735',3)+
    path('M-4 -18V-46','none','#ffe593',4)+
    path('M0 17 Q30 29 1 50 L-13 59 Q-11 52 -15 42 Q-24 24 0 17',`url(#picross-ink${level})`,edge,3.5)+
    path('M-7 33Q-10 40 -6 45','none',highlight,4)+
    box(-13,-3,26,24,5,'#bbd2ed','#708fb8',3)+path('M-5 3V13','none','white',4)));
 const reverse=quiz&&t.lv===17;
 const hints=rows.concat(cols).map((ids,j)=>{
  const row=j<n,k=j%n,highlight=(reverse||pair)&&t.target===j;
  const art=reverse&&highlight?question(-60,0,.59,'#418cd5'):strip(t,ids,row?rowHints[k]:colHints[k],unit);
  return row?at(x-11,y+(k+.5)*cell,art):at(x+(k+.5)*cell,y-11,rot(90,art))
 }).join('');
 const grid=box(x-2,y-2,side+4,side+4,11,'#8dadcf','#628bc5',4)+cells.map((v,i)=>{
  const d=cell/2-1.5,guide=t.guide.includes(i),highlight=(reverse||pair)&&t.indices.includes(i);
  const active=t.focus!=null&&(i%n===t.focus%n||Math.floor(i/n)===Math.floor(t.focus/n));
  const fill=reverse?t.solution[i]:v;
  const square=box(-d,-d,2*d,2*d,5,highlight?'#fff39a':active?'#e2f9ff':'#fffefa');
  const mark=fill===1?
   box(1-d,1-d,2*d-2,2*d-2,8,`url(#picross-ink${level})`,edge,3)+
     line(`M${10-d} ${17-d}q0 -7 7 -7h${d*.67}`,'#ffffff8a',4):
   fill===2&&!locked?line('M-13 -13L13 13M-13 13L13 -13','#809bb8',6):
   guide&&!locked&&!reverse?(t.solution[i]?dot(0,0,8,paint):line('M-6 -6L6 6M-6 6L6 -6','#c0cfe3',4)):'';
  const art=square+group(t.hint===i?'zuRetry':i===t.last?'ronriIn':'',mark);
  return at(x+(i%n+.5)*cell,y+(Math.floor(i/n)+.5)*cell,quiz||pair?art:
    button('cell',i,`ます ${i+1} ${['','ぬり','ばつ'][v]}`,hit(cell)+art))
 }).join('');
 const countIcon=quiz&&t.lv===16?at(251,109,dot(0,0,56,'white','#bad8f3',4)+
  repeat(4,i=>box((i%2)*26-38,Math.floor(i/2)*26-25,23,23,4,paint))+question(27,0,.53,'#477bc3')):swatch;
 const scene=panel+countIcon+hints+grid;
 if(!quiz&&!pair)return frame(scene);
 const options=quiz||pair;
 const keys=options.map((v,i)=>{
  const stripArt=pair?repeat(n,j=>box((j-n/2)*30,-16,29,32,4,v>>j&1?paint:'#e3ebff','#7ca4d1',2)):
   reverse?at(76,0,strip(t,[],v,18),1.17):
   repeat(v,j=>dot((j%10-4.5)*21,(Math.floor(j/10)-(Math.ceil(v/10)-1)/2)*19,7,paint,edge,1.5));
  return button('choice',i,'てがかり '+(i+1),keyCap(868,352+(i-(options.length-1)/2)*185,309,147,stripArt,t.hint===i))
 }).join('');
 return frame(at(-145,0,scene)+keys)
}
function preview(){
 const s=pictures.heart.replaceAll('/','');
 return defs()+at(0,210,box(-181,-181,362,362,23,'url(#picross-rim)','#477fc8',4)+
  repeat(25,i=>box(-160+i%5*64,-160+Math.floor(i/5)*64,60,60,6,s[i]==='#'?'url(#picross-ink3)':'white')))
}
function bridge(t){
 if(!t?.w||!colors[t.color]||!Array.isArray(t.cells)||t.cells.length!==t.w*t.w||
  !t.cells.some(v=>v===1))return '';
 const {w:n,color,cells,focus}=t,side=490,cell=side/n,d=cell/2-1.5,x=328,y=185;
 const gap=Math.min(120,720/Math.max(1,cells.filter(v=>v===1).length-1));
 const ink=box(1-d,1-d,2*d-2,2*d-2,8,`url(#picross-ink${color})`,colors[color][2],3)+
  line(`M${10-d} ${17-d}q0 -7 7 -7h${d*.67}`,'#ffffff8a',4);
 let index=0;
 const grid=box(x-2,y-2,side+4,side+4,11,'#8dadcf','#628bc5',4)+cells.map((v,i)=>{
  const r=Math.floor(i/n),c=i%n,active=focus!=null&&(c===focus%n||r===Math.floor(focus/n));
  const square=box(-d,-d,2*d,2*d,5,active?'#e2f9ff':'#fffefa');
  const mark=v===1?group('bridgePop',ink,`style="--delay:${Math.round(index++*gap)}ms"`):'';
  return at(x+(c+.5)*cell,y+(r+.5)*cell,square+mark)
 }).join('');
 const flash=at(x+side,y,group('bridgeFlash',glint(0,0,42)+glint(-38,35,21,'#ffdc42')));
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+defs()+frame(group('bridgeCopy',grid)+flash))
}
registerType('picross',{
 title:'ピクロス',name:'ピクロス',field:'#e0f5ff',bar:'#477bc3',background,preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('picross-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,i)=>i,describe:t=>{
  const cut=t.solution.flatMap((v,i)=>{
   if(!v)return [];
   const side=268/t.w,x=i%t.w*side-134,y=Math.floor(i/t.w)*side-134;
   return [[[x,y],[x+side,y],[x+side,y+side],[x,y+side]]]
  });
  return {part:'shape',kind:'star',number:cut.length,cut,colors:cut.map(()=>t.color),color:t.color}
 }
});
