import {registerType,seq,repeat as all,pick,range,q,locked,state,wrong,win,nextMove,action,
 g as at,box,dot,line,path,group,sky,shuffle,question,keyCap} from '../core.js';
import {animal} from './share.js';

// 種モックと同じ 1000×720 の座標で、共通バーの下に収める。
const frame=art=>at(590,56,at(-500,0,art),764/720);
const use=(id,x=0,y=0,s=1,more='')=>`<use href="#towers-${id}" transform="translate(${x} ${y}) scale(${s})" ${more}/>`;
const grad=(id,...colors)=>`<linearGradient id="towers-${id}" x2="0" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const paint=[null,['#ffb093','#ff876f','#de6352','#b74442'],['#8debd2','#44c9b3','#28a692','#157e74'],['#b1bfff','#818df5','#6973e0','#5055b0'],['#ffe999','#ffbb38','#ea8d22','#b96527'],['#ffafd9','#f57dbb','#d04692','#a9317b']];
const background=()=>frame(`<defs>
<linearGradient id="towers-gold" x2="0" y2="1"><stop stop-color="#fff88a"/><stop offset=".53" stop-color="#ffda39"/><stop offset="1" stop-color="#ffa825"/></linearGradient>
<path id="towers-star" d="M-8 -40 Q0 -57 8 -40 L17 -21 39 -18 Q57 -16 43 -2 L28 12 32 34 Q35 51 19 43 L0 33 -19 43 Q-35 51 -32 34 L-28 12 -43 -2 Q-57 -16 -39 -18 L-17 -21Z"/>
<path id="towers-gleam" d="M0 -16Q2 -2 13 0Q2 2 0 16Q-2 2 -13 0Q-2 -2 0 -16Z"/>
`+
grad('sky','#abe5ff','#e1f9ff','#fff6d4')+
  grad('grass','#c4ecab','#9adf99')+grad('tile','#fffff5','#e6faf1')+grad('tray','#fffbdb','#ffde96')+
  paint.slice(1).map(([a,b],i)=>grad('facade'+(i+1),a,b)).join('')+`
  <g id="towers-tree"><path d="M0 -13V30" stroke="#ae7643" stroke-width="11"/>
    <path d="M0 2C-55 7 -53 -39 -31 -50C-37 -103 32 -109 31 -53C60 -27 45 8 0 2" fill="#61cb92" stroke="#43a580" stroke-width="4"/>
    <path d="M-16 -57Q-12 -77 5 -75" fill="none" stroke="#abed9c" stroke-width="8"/></g>
  <g id="towers-fluff"><path d="M-83 19C-106 3 -85 -30 -59 -23C-49 -68 7 -67 20 -36Q59 -41 59 -14Q96 -16 86 19Z" fill="white"/></g>`+`</defs>`+
`<rect x="-1500" y="-900" width="4000" height="1600" fill="#abe5ff"/>
 <rect x="-1500" width="4000" height="524" fill="url(#towers-sky)"/>
 <g opacity=".79">${use('fluff',75,95,1.2)}${use('fluff',731,118,.8)}${use('fluff',949,69,1.4)}${use('fluff',370,65,.69)}</g>
 ${all(28,i=>at(i*86-675,485,`<rect x="-49" y="-146" width="96" height="146" rx="7" fill="${['#a0d5e6','#bde2e8','#b2def3'][i%3]}"/>
   ${all(6,j=>`<rect x="${j%2?5:-26}" y="${-123+Math.floor(j/2)*37}" width="20" height="23" rx="3" fill="white" opacity=".4"/>`)}`,1+i%4*.15))}
 <rect x="-1500" y="459" width="4000" height="1520" fill="#9adf99"/>
 <rect x="-1500" y="460" width="4000" height="260" fill="url(#towers-grass)"/>
 <path d="M-1400 461H2400" stroke="#89c897" stroke-width="6"/>
 ${use('tree',18,447,1.54)}${use('tree',87,456,.88)}${use('tree',917,454,1.09)}${use('tree',994,431,1.74)}
 ${all(20,i=>at((i*277)%1091-30,483+i*173%249,'<path d="M-9 -6L0 0L7 -8" fill="none" stroke="#7ac791" stroke-width="5"/>'))}`);
function building(v,s=1){
  const height=27+30*v,[light,face,side,edge]=paint[v];
  return `<g transform="scale(${s})">
    <ellipse rx="48" ry="9" fill="#44777c" opacity=".22"/>
    <g stroke="${edge}" stroke-width="3.8">
    <path d="M18 0L39 -10V${-height-7}H18Z" fill="${side}"/>
    <rect x="-38" y="${-height}" width="61" height="${height}" rx="4" fill="url(#towers-facade${v})"/>
    <path d="M-42 ${-height}l16 -9H42L26 ${-height}Z" fill="${light}"/>
    <path d="M26 ${-height}l16 -9v10l-16 9Z" fill="${side}"/>
    <rect x="-42" y="${-height-2}" width="68" height="11" rx="4" fill="${light}"/>
    <path d="M-32 ${-height+2}H15" stroke="white" opacity=".77" stroke-width="3.5"/>
    ${all(v,j=>[-27,0].map(x=>`<rect x="${x}" y="${-height+16+j*29}" width="14" height="17" rx="3" fill="#fff9ce" stroke-width="2.7"/><path d="M30 ${-height+17+j*29}v11" stroke="${light}" stroke-width="4"/>`).join(''))}
    <path d="M-17 0V-12Q-17 -19 -10 -19H-5Q2 -19 2 -12V0" fill="${side}" stroke-width="3"/>
    </g></g>`;
}
function marker(n){
  return all(n,i=>at((i-(n-1)/2)*27,0,`
    <rect x="-10" y="-16" width="20" height="34" rx="2.5" fill="#ffce58" stroke="#b97826" stroke-width="3"/>
    <path d="M-10 -16H10" stroke="#b97826" stroke-width="5"/>
    <path d="M-4 -8v3m8 -3v3m-8 5v3m8 -3v3" stroke="#fff" stroke-width="4"/>
    <path d="M-2 16V11H2V16" stroke="#ae7028" stroke-width="3" fill="none"/>`));
}

const sides=['left','top','right','bottom'];
function sight(values){
 let max=0;
 return values.filter(v=>{if(v<=max)return false;max=v;return true})
}
function view(grid,side,i){
 const a=side==='left'||side==='right'?grid[i]:grid.map(r=>r[i]);
 return side==='bottom'||side==='right'?a.slice().reverse():a
}
const arrangements=new Map();
function permutations(n){
 if(!arrangements.has(n)){
  const rows=[];
  function visit(p){
   if(p.length===n)rows.push({p,a:sight(p).length,b:sight(p.slice().reverse()).length});
   else for(let v=1;v<=n;v++)if(!p.includes(v))visit([...p,v])
  }
  visit([]);arrangements.set(n,rows)
 }
 return arrangements.get(n)
}
// 列の目印・固定マスに合う順列の先頭部分だけを残し、行を上から確定。2解で打ち切る。
export function solve({n,rows,fixed,hints}){
 const choices=(side,back,i)=>{
  const a=hints[side]?.[i],b=hints[back]?.[i],given=view(fixed,side,i);
  return permutations(n).filter(r=>(!a||a===r.a)&&(!b||b===r.b)&&
   given.every((v,j)=>!v||r.p[j]===v)).map(r=>r.p)
 };
 const options=seq(rows,i=>choices('left','right',i));
 const prefixes=seq(n,c=>{
  const set=new Set();
  if(rows>1)for(const p of choices('top','bottom',c)){
   let code=0;for(const h of p)set.add(code=code*6+h)
  }
  return set
 });
 const solutions=[],grid=[];
 function search(r,cols){
  if(r===rows){solutions.push(grid.map(row=>row.slice()));return}
  for(const p of options[r]){
   const next=[];
   for(let c=0;c<n;c++){
    const code=cols[c]*6+p[c];
    if(rows>1&&!prefixes[c].has(code))break;
    next.push(code)
   }
   if(next.length!==n)continue;
   grid[r]=p;search(r+1,next);
   if(solutions.length===2)return
  }
 }
 search(0,Array(n).fill(0));
 return solutions
}
function latin(n,rows){
 const order=shuffle(range(0,n-1)),cols=shuffle(order),values=shuffle(range(1,n));
 return seq(rows,r=>cols.map(c=>values[(order[r]+c)%n]))
}
function clues(solution,directions){
 return Object.fromEntries(directions.map(side=>[side,solution.map((_,i)=>sight(view(solution,side,i)).length)]))
}
function visibleHints(t){
 return Object.entries(t.hints).flatMap(([side,values])=>values.flatMap((v,i)=>v?[[side,i]]:[]))
}

// 5×5 のラテン方格から、1つでも目印を外すと複数解になるまで削った原型。
// 左・上・右・下を各5桁（0は目印なし）。回転・反転後の盤を毎回解き直す。
const minimal=[
 ["22004200003030032000","00220002000330023003","10030004303200030002","00310220000310201000"],
 ["30030300020403400000","40403003000300300040","34202400000000200020","03003200200001003200"],
 ["00400001023000000210","00330000004000020430","00020030000021003400","03200000050300033000"],
 ["40000000030040000051","00000400300404000300","00500000204004003000","00003000003501005000"],
 ["54013000000000000000","00000000000400040304","00002000000000040305","04004000050000020000"]
];
function sparse(st){
 let a=pick(minimal[st-1]).match(/.{5}/g).map(s=>[...s].map(Number));
 const rev=x=>x.slice().reverse();
 for(let r=pick(range(0,3));r>0;r--)a=[a[3],rev(a[0]),a[1],rev(a[2])];
 if(pick([true,false]))a=[a[2],rev(a[1]),a[0],rev(a[3])];
 return Object.fromEntries(sides.map((s,i)=>[s,a[i]]))
}
const modes=['pair','line','both','square','side','corner','partial','four','inspect','twoSides',
 'threeSides','five','extra','stock','hidden','highest','read','pairColumn','cross','contest'];
function spec(lv,st){
 const n=lv===1||lv===4?2:lv<=7?3:lv<=11?4:5,rows=lv<4?1:n;
 const directions=lv===4||lv===9?[]:lv===3?['left','right']:
  [1,2,5,8].includes(lv)?['left']:[6,7,10,14,15,19].includes(lv)?['left','top']:
  [11,12,16].includes(lv)?['left','top','right']:sides;
 const given=[0,0,0,0,3,3,4,6,0,5,4,7,0,19,16,7,25,9,6,0][lv-1];
 return {lv,st,mode:modes[lv-1],n,rows,directions,given:lv===17?25:Math.max(0,given-st+1),guide:5-st}
}
const cell=(a,n,i)=>a[Math.floor(i/n)][i%n];
function put(a,n,i,value){a[Math.floor(i/n)][i%n]=value}
function generate(cfg){
 const {n,rows,lv,st,given,directions}=cfg,ids=range(0,n*rows-1);
 for(let attempt=0;attempt<12;attempt++){
  const fixed=seq(rows,()=>Array(n).fill(0)),t={...cfg,fixed,selected:null};
  if(lv===13||lv===20){
   t.hints=sparse(st);
   if(lv===13){
    const goal=solve(t)[0];
    if(!goal)continue;
    t.extra=pick(visibleHints(t));
    const [side,i]=t.extra,v=t.hints[side][i];
    t.hints[side][i]=0;
    // 追加の動物を除いた別解と共通するビルなら、先に建てても視点の役割が残る。
    const other=solve(t).find(a=>a.flat().join()!==goal.flat().join());
    if(!other)continue;
    const common=ids.filter(k=>cell(goal,n,k)===cell(other,n,k));
    for(const k of shuffle(common).slice(0,10-st))put(fixed,n,k,cell(goal,n,k));
    if(solve(t).length!==2)continue;
    t.hints[side][i]=v
   }
  }else{
   const solution=latin(n,rows);
   if(lv===16){
    // 目印1の列を必ず残し、いちばん高いビルは固定しない。
    const r=solution.findIndex(row=>row[0]===n);
    t.high=r*n
   }
   t.hints=clues(solution,directions);
   if(lv===7)for(const side of directions)t.hints[side][pick(range(0,n-1))]=0;
   if(lv===18){
    const c=pick(range(0,n-1));
    t.hints.top[c]=t.hints.bottom[c]=0;
    const column=shuffle(seq(n,r=>r*n+c));
    t.pair=column.slice(0,2);
    for(const i of column.slice(2))put(fixed,n,i,cell(solution,n,i))
   }
   if(lv===19)t.cross=pick(ids);
   if(lv===15){
    const hidden=ids.filter(i=>{
     const r=Math.floor(i/n),c=i%n;
     return !sight(solution[r]).includes(solution[r][c])&&!sight(view(solution,'top',c)).includes(solution[r][c])
    });
    if(!hidden.length)continue;
    t.hidden=pick(hidden)
   }
   const allowed=shuffle(ids).filter(i=>!t.pair?.includes(i)&&i!==t.hidden&&i!==t.cross&&
    (lv!==16||cell(solution,n,i)!==n));
   for(const i of allowed){
    if(fixed.flat().filter(Boolean).length>=given)break;
    put(fixed,n,i,cell(solution,n,i))
   }
   // 片側だけの目印などで別解が残る場合は、その別解と違うマスだけ固定する。
   if(directions.length){
    let answers=solve(t);
    // 1列では、固定を足すとしても残り2本の前後を自分で決められるようにする。
    if(rows===1&&answers.length===2){
     for(const i of allowed){
      put(fixed,n,i,cell(solution,n,i));
      answers=solve(t);
      if(answers.length===1)break;
      put(fixed,n,i,0)
     }
    }
    // マスを固定する回数は候補数以下。解が絞れなければ末尾の検算で再試行。
    for(let tries=0;tries<allowed.length&&answers.length===2;tries++){
     const i=allowed.find(k=>answers.some(a=>cell(a,n,k)!==cell(solution,n,k)));
     if(i==null)break;
     put(fixed,n,i,cell(solution,n,i));answers=solve(t)
    }
   }
  }
  const answers=solve(t);
  if(!answers.length||directions.length&&answers.length!==1)continue;
  t.solution=answers[0];t.cells=fixed.map(a=>a.slice());
  if(lv===17)t.ask=shuffle(visibleHints(t)).slice(0,st+3);
  else if(t.cells.flat().every(Boolean))continue;
  t.ghosts=lv<=3?shuffle(ids.filter(i=>!cell(fixed,n,i))).slice(0,1):[];
  return t
 }
 throw Error('ビルの解を確認してください '+lv)
}
const stock=(t,v)=>t.rows-t.cells.flat().filter(h=>h===v).length;
function clash(t,i){
 const {n,cells}=t,v=cell(cells,n,i);
 return v&&[cells[Math.floor(i/n)],view(cells,'top',i%n)].some(a=>a.filter(h=>h===v).length>1)
}
function complete(t){
 return !t.ask?.length&&t.cells.flat().every((v,i)=>v&&!clash(t,i))&&
  visibleHints(t).every(([side,i])=>sight(view(t.cells,side,i)).length===t.hints[side][i])
}
function answer(id){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 const {cells,n,selected:src}=q,i=+id.slice(1);
 if(q.ask?.length){
  const [side,k]=q.ask[0];
  if(i!==q.hints[side][k])return wrong(id);
  q.ask.shift();
  return complete(q)?win():nextMove()
 }
 const board=id[0]==='c',fromBoard=src?.[0]==='c';
 if(board&&cell(q.fixed,n,i))return;
 if(src===id){q.selected=null;return nextMove()}
 if(!src||!fromBoard&&!board){
  if(board?!cell(cells,n,i):!stock(q,i))return;
  q.selected=id;return nextMove()
 }
 const j=+src.slice(1),v=fromBoard?cell(cells,n,j):j;
 if(fromBoard)put(cells,n,j,board?cell(cells,n,i):0);
 if(board)put(cells,n,i,v);
 q.selected=null;q.last=board?i:j;
 if(complete(q))return win();
 if(board&&(clash(q,i)||fromBoard&&clash(q,j)||cells.flat().every(Boolean)))return wrong(id);
 nextMove()
}

function geometry(t){
 const {n,rows,hints}=t,one=rows===1;
 const w=one?n===2?252:191:Math.min(222,629/n);
 const top=hints.top?110:32,bottom=hints.bottom?476:546;
 const h=one?273:Math.min(211,(bottom-top)/rows);
 const cx=500+((hints.left||t.lv===9)&&!hints.right?95:0);
 return {x:cx-w*n/2,y:one?134:(top+bottom-h*rows)/2,w,h}
}
function viewer(t,geom,side,i,v){
 const {x,y,w,h}=geom,values=view(t.cells,side,i),visible=sight(values);
 const ask=t.ask?.findIndex(([s,j])=>side===s&&i===j)??-1;
 const ok=values.every(Boolean)&&new Set(values).size===t.n&&visible.length===v&&ask<0;
 const special=t.extra?.[0]===side&&t.extra[1]===i;
 const edge=ok?'#169a70':ask===0||special?'#f7991b':'#618eb3';
 const face=animal((sides.indexOf(side)+i+1)%6,ok);
 const arrow=line('M-7 -11L6 0L-7 11',edge,7);
 const bubble=box(-62,-27,124,54,19,ask===0?'#fff4a5':sky,edge,4)+
  (ask<0?at(0,0,marker(v),v===5?.82:1):question(0,0,.55,edge))+
  (special?use('star',-56,-22,.44,'fill="url(#towers-gold)" stroke="#da7b31" stroke-width="4"'):'');
 const seen=box(-62,-28,124,56,16,ok?'#ddffde':'#d4f6ff',edge,4)+line('M-51 18H51','#86cf99',6)+
  visible.map((a,j)=>at((j-(visible.length-1)/2)*Math.min(32,111/t.n),19,building(a,41/(t.n*30+36)))).join('');
 const horizontal=side==='left'||side==='right',sign=side==='left'||side==='top'?1:-1;
 const index=horizontal?y+h*(i+.5):x+w*(i+.5);
 if(t.rows===1){
  const u=(sign>0?x:x+w*t.n)-sign*141;
  return at(u,index,at(0,-153,bubble,1.29)+at(0,13,face,1.06)+at(0,157,seen,1.32)+at(sign*104,0,arrow,1.3,sign>0?0:180))
 }
 if(horizontal){
  const s=Math.min(1.03,h/131,(x-31)/243);
  return at((sign>0?x:x+w*t.n)-sign*38,index,
   at(-sign*188*s,5,face,s*.58)+at(-sign*74*s,t.ask?0:-30*s,bubble,s)+
   (t.ask?'':at(-sign*74*s,32*s,seen,s))+at(0,0,arrow,.72,sign>0?0:180))
 }
 const u=sign>0?y-31:y+t.rows*h+32;
 return at(index,u,at(-39,-sign*35,face,.31)+at(22,-sign*(t.ask?31:48),bubble,.61)+
  (t.ask?'':at(22,-sign*13,seen,.60))+at(-35,0,arrow,.58,sign*90))
}
function depot(t){
 const {n,rows,selected}=t,step=Math.min(183,900/n),w=step*n+28;
 if(t.ask?.length)return at(500,637,all(n,i=>action('towers-a'+(i+1),
  group(t.hint==='a'+(i+1)?'zuRetry':'',keyCap((i-(n-1)/2)*step,0,step-18,102,marker(i+1))),(i+1)+'ほん')));
 return at(500,636,box(-w/2,-52,w,127,45,'#d8924c','#b7713e',5)+
  box(-w/2,-59,w,119,45,'url(#towers-tray)','#c88543',5)+all(n,i=>{
   const v=i+1,amount=stock(t,v),id='b'+v,hot=selected===id;
   const card=box(-step/2+4,-51,step-8,102,29,hot?'#fff699':'#ffffff70',hot?'#ed951e':'#e8ad55',hot?5:2);
   const s=94/(n*30+40);
   const icon=at(rows>1?-23:0,43,group(hot?'pulse':'',building(v,s)),1,0,amount?'':'opacity=".19"');
   const count=rows===1?'':at(36,0,all(rows,j=>dot(0,(j-(rows-1)/2)*17,6.8,
    j<amount?paint[v][1]:sky,paint[v][3],1.9)));
   return at((i-(n-1)/2)*step,0,action('towers-'+id,card+icon+count,
    v+'かいの ビル のこり '+amount+'ほん'))
  }))
}
function draw(t){
 const {rows,n,cells,selected,guide}=t,geom=geometry(t),{x,y,w,h}=geom;
 const W=w*n,H=h*rows,s=Math.min((h-17)/(n*30+42),w/122);
 const full=cells.flat().every(Boolean);
 let art=box(x-11,y-4,W+22,H+24,30,'#4bb6b1','#368999',6)+box(x-11,y-12,W+22,H+24,30,'#91dad0','#368999',6);
 art+=all(n*rows,i=>{
  const id='c'+i,r=Math.floor(i/n),c=i%n,v=cells[r][c],fixed=t.fixed[r][c];
  const hot=selected===id,bad=clash(t,i),cross=t.cross!=null&&(c===t.cross%n||r===Math.floor(t.cross/n));
  const key=t.ask?.[0],axis=key&&(key[0]==='left'||key[0]==='right'?r:c)===key[1];
  const focus=t.pair?.includes(i)||i===t.high||t.hidden===i;
  const fill=bad?'#ffdfd6':hot||axis?'#fff6af':cross?'#fff8d8':fixed?'#d9edf3':'url(#towers-tile)';
  const edge=bad?'#ee6a64':hot||axis?'#ffb321':focus?'#9960cf':'#63b6b2';
  const tile=box(-w/2+4,-h/2+4,w-8,h-8,Math.min(22,h*.18),fill,edge,hot||bad||focus?5:3);
  const ghost=!v&&t.ghosts.includes(i)&&guide;
  let piece=v||ghost?at(0,(n*30+34)*s/2,
   group(t.hint===id?'zuRetry':locked?'beat':t.last===i?'ronriIn':'',building(v||t.solution[r][c],s)),
   n>=4?'1.45 1':1,0,'opacity="'+(v?1:guide*.105)+'"'):
   focus?question(0,0,.53,'#9461ba'):box(-35*s,-15*s,70*s,30*s,9*s,'#dff4e8','#98d5c6',3,'stroke-dasharray="7 8"');
  if(fixed&&!t.ask)piece+=at(w/2-20,-h/2+19,dot(0,0,10,'#387e98',sky,2)+line('M-4 0L-1 4L5 -4',sky,3));
  if(!v&&!focus&&rows>1&&guide>0)piece+=at(0,h*.27,all(n,j=>{
   const a=j+1,allowed=!cells[r].includes(a)&&!cells.some(row=>row[c]===a);
   return allowed?dot((j-(n-1)/2)*13,0,4.9,paint[a][1],paint[a][3],1.4):''
  }),1,0,'opacity="'+(guide/4)+'"');
  const label=(r+1)+'ぎょう '+(c+1)+'れつ '+(v?v+'かい':'あき');
  return at(x+w*(c+.5),y+h*(r+.5),fixed?tile+piece:action('towers-'+id,
   tile+piece+box(-w/2,-h/2,w,h,14,'transparent'),label))
 });
 for(const [side,i] of visibleHints(t))art+=viewer(t,geom,side,i,t.hints[side][i]);
 if(t.lv===9&&full)art+=all(rows,i=>viewer(t,geom,'left',i,sight(cells[i]).length));
 return frame(art+depot(t))
}
function preview(){
 return at(0,330,box(-175,-8,350,45,18,'#56b795','#388d87',5)+all(3,i=>at((i-1)*105,0,
  box(-41,-111-65*i,82,111+65*i,8,paint[i+1][1],paint[i+1][3],5)+
  all(2+i*2,j=>box(j%2?6:-26,-88-65*i+Math.floor(j/2)*59,21,36,3,'#fff7c5')))))
}
function describe(t){
 const colors=(complete(t)?t.cells:t.solution).flat().map(v=>[2,0,4,5,1][v-1]);
 const part={part:'shape',kind:'crown',number:colors.length,colors,color:colors[0]};
 // 標準の王冠は3片から。1列2本だけは左右に二分した輪郭を使う。
 if(colors.length===2)part.cut=[-1,1].map(k=>[[0,-142],[62*k,-19],[162*k,-97],[121*k,107],[0,107]]);
 return part
}
function bridge(t){
 if(!(t?.n>=2)||!t.rows||!t.hints||!Array.isArray(t.cells)||t.cells.length!==t.rows||
  !t.cells.every(row=>Array.isArray(row)&&row.length===t.n&&row.every(v=>paint[v])))return '';
 const {n,rows,cells}=t,{x,y,w,h}=geometry(t),s=Math.min((h-17)/(n*30+42),w/122);
 const W=w*n,H=h*rows;
 const board=box(x-11,y-4,W+22,H+24,30,'#4bb6b1','#368999',6)+box(x-11,y-12,W+22,H+24,30,'#91dad0','#368999',6);
 const city=all(n*rows,i=>{
  const r=Math.floor(i/n),c=i%n,v=cells[r][c],fixed=t.fixed?.[r]?.[c];
  const cross=t.cross!=null&&(c===t.cross%n||r===Math.floor(t.cross/n));
  const focus=t.pair?.includes(i)||i===t.high||t.hidden===i;
  const tile=box(-w/2+4,-h/2+4,w-8,h-8,Math.min(22,h*.18),cross?'#fff8d8':fixed?'#d9edf3':'url(#towers-tile)',
   focus?'#9960cf':'#63b6b2',focus?5:3);
  const pin=fixed&&!t.ask?at(w/2-20,19-h/2,dot(0,0,10,'#387e98',sky,2)+line('M-4 0L-1 4L5 -4',sky,3)):'';
  const delay=Math.round(620*c/(n-1));
  const windows=all(v,j=>box((i+j)%2?-27:0,-11-30*v+29*j,14,17,3,'#ffdf26',sky,2));
  const light=at(0,0,group('bridgeRay bridgeGlow',windows,`style="--delay:${delay+160}ms"`),s);
  const tower=group('bridgeHop',building(v,s)+light,`style="--hop:-${Math.min(20,h*.12)}px;--delay:${delay}ms"`);
  return at(x+w*(c+.5),y+h*(r+.5),tile+pin+at(0,(n*30+34)*s/2,tower,n>=4?'1.45 1':1))
 });
 const dust=all(n,c=>at(x+w*(c+.5),y,group('bridgeFlash',
  use('star',0,-18,.63,'fill="url(#towers-gold)" stroke="#da7b31" stroke-width="5"')+
  use('gleam',-39,3,1,'fill="white"')+use('gleam',37,-39,.81,'fill="#ffb129"'),
  `style="--delay:${740+c*40}ms"`)));
 const defs=background().match(/<defs>[\s\S]*?<\/defs>/)[0];
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+defs+frame(board+city+dust))
}
registerType('towers',{
 title:'ビルを たてる',name:'ビルを建てる',field:'#def5fa',bar:'#448dd3',background,spec,generate,preview,draw,bridge,answer,
 action:a=>{if(!a.startsWith('towers-'))return false;answer(a.slice(7));return true},
 hint:(t,id)=>id,describe
});
