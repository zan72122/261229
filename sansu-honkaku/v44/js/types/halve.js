import {registerType,seq,many,pick,shuffle,q,locked,state,wrong,win,nextMove,action,
 g as at,rect,dot,oval,line,path,group,question} from '../core.js';

// 種モックの絵を共通バー下の 1000×720 座標に置く。
const frame=art=>at(590,56,at(-500,0,art),764/720);
const use=(id,fill,stroke='none',sw=0)=>`<use href="#halve-${id}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const glint=(x,y,s=1,color='white')=>at(x,y,`<g class="pulse">${use('glint',color)}</g>`,s);
const star=(x,y,s=1)=>at(x,y,use('star','url(#halve-gold)','#dc8422',4)+path('M-13 -17L-5 -32','none','#fffbc2',6),s);
const grad=(id,...stops)=>`<linearGradient id="halve-${id}" x2="0" y2="1">${stops.map((c,i)=>`<stop offset="${i/(stops.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const defs=`<defs>
<linearGradient id="halve-gold" x2="0" y2="1"><stop stop-color="#fff78c"/><stop offset=".47" stop-color="#ffdb3b"/><stop offset="1" stop-color="#ffad22"/></linearGradient>
<path id="halve-star" d="M-7 -42Q0 -56 8 -42L18 -22 40 -19Q56 -17 44 -4L28 11 32 34Q34 50 19 42L0 32 -20 42Q-35 50 -32 34L-28 11 -44 -4Q-56 -17 -40 -19L-18 -22Z"/>
<path id="halve-glint" d="M0 -21Q3 -3 17 0Q3 3 0 21Q-3 3 -17 0Q-3 -3 0 -21Z"/>
`+grad('mat','#b2efde','#d9f8e8')+grad('sheet','#ffe57d','#ffc158')+
 grad('silver','#ffffff','#afd4e3')+grad('aqua','#a1f3ed','#49c9c4')+
 `<pattern id="halve-checks" patternUnits="userSpaceOnUse" width="44" height="44">
   ${path('M0 44V0H44','none','#ffffff8f',3)}
 </pattern>`;
function scissors(){
  const blade=path('M-32 35L-9 -7L32 -87Q44 -94 42 -76L10 4L-22 48Z','url(#halve-silver)','#5e8194',4)+
    path('M13 -35L32 -75','none','#fff',5)+
    oval(-34,48,20,24,'none','#ae3d50',18)+oval(-34,47,20,24,'none','#fc7481',12)+
    path('M-48 38Q-44 28 -36 28','none','#ffc6bd',4);
  return `<g transform="rotate(32)">${blade}<g transform="scale(-1 1)">${blade}</g>${dot(0,0,11,'url(#halve-gold)','#a25b32',4)}${dot(-2,-3,3,'white')}</g>`;
}
function craft(){
  return rect(-800,-200,2600,1300,0,'url(#halve-mat)')+
    rect(-800,-200,2600,1300,0,'url(#halve-checks)')+
    rect(16,16,968,688,34,'none','#66bfad',3,'stroke-dasharray="8 12"')+
    at(104,114,scissors(),.86)+
    at(892,95,path('M-27 -15L19 -32L38 24L-7 8Z','#85d2f0','#4ca7c9',3)+path('M4 -24L19 -32L38 24Z','#b0e9ff'))+
    at(94,563,path('M-23 -24L24 -15L15 26L-32 18Z','#ff9aa3','#de657d',3)+path('M-32 18L-23 -24L-7 -21Z','#ffd3b4'))+
    at(171,631,path('M-17 22L-8 -16L18 9Z','#ffdf6b','#eca745',3))+
    glint(171,222,.9)+glint(925,409,.95)+glint(772,78,.84)+glint(293,619,.74);
}
const background=()=>frame(defs+'</defs>'+craft());
function tap(t,id,art,label){
 return action('halve-'+id,group(t.hint===id?'zuRetry':'',art),label)
}
function handle(act){
 if(!act.startsWith('halve-'))return false;
 answer(act.slice(6));return true
}
function controls(t,active){
  const undo=path('M-22 -3Q6 -26 23 3Q27 9 25 20Q15 -1 -11 6L-22 11Z','white')+path('M-27 4L-7 -17V23Z','white');
  const reset=path('M-19 -11A22 22 0 1 1 -20 10','none','white',8)+path('M-29 -4L-29 -27L-5 -8Z','white');
  return `<g opacity="${active?1:.65}">`+['undo','reset'].map((id,i)=>{
    const dark=i?'#c3593d':'#3563aa',light=i?'#fc895a':'#568bde';
    return at(825+108*i,650,tap(t,id,
      dot(0,6,44,dark)+`<g >${dot(0,0,44,light,'white',4)}${path('M-31 -17Q-25 -28 -16 -31','none','#ffffff80',5)}${i?reset:undo}</g>`,i?'はじめから':'ひとつ もどす'));
  }).join('')+'</g>';
}
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const edgeKey=(a,b)=>[String(a),String(b)].sort().join('|');
const center=vertices=>[0,1].map(i=>vertices.reduce((s,v)=>s+v[i],0)/vertices.length);

// Split the rectangular board into triangular units so both diagonals are exact.
function mesh(p){
  const units=[],sides=new Map(),border=new Set(),points=new Map(),links=new Map();
  function add(poly){
    const i=units.push({poly,c:center(poly).map(x=>Math.round(x*6))})-1;
    poly.forEach((a,k)=>{
      const b=poly[(k+1)%poly.length],key=edgeKey(a,b);
      if(!sides.has(key))sides.set(key,{a,b,ids:[]});
      sides.get(key).ids.push(i);
    });
  }
  for(const [x,y] of p.cells){
    const q=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]];
    if(!p.diagonals)add(q);
    else q.forEach((a,i)=>add([a,q[(i+1)%4],[x+.5,y+.5]]));
  }
  for(const {a,b,ids} of sides.values()){
    if(ids.length===1){
      border.add(String(a));border.add(String(b));
      continue;
    }
    let u=a,v=b;
    if(!Number.isInteger(u[0]))[u,v]=[v,u];
    if(!Number.isInteger(v[0]))v=[2*v[0]-u[0],2*v[1]-u[1]];
    const key=edgeKey(u,v);
    if(!links.has(key))links.set(key,{a:u,b:v,blocks:[]});
    links.get(key).blocks.push(ids);
    points.set(String(u),u);points.set(String(v),v);
  }
  return {units,links,border,points};
}
function legal(m,line,v){
  if(!m.points.has(String(v))||line.some(a=>same(a,v)))return false;
  if(!line.length)return true;
  const u=line.at(-1);
  if(!m.links.has(edgeKey(u,v)))return false;
  if(u[0]!==v[0]&&u[1]!==v[1]&&line.some((b,i)=>i&&same(center([b,line[i-1]]),center([u,v]))))return false;
  return true;
}
function separate(m,line){
  const adj=m.units.map(()=>[]),cut=new Set(line.slice(1).map((b,i)=>edgeKey(line[i],b)));
  for(const [key,link] of m.links)if(!cut.has(key)){
    for(const [a,b] of link.blocks){adj[a].push(b);adj[b].push(a)}
  }
  const parts=[],seen=new Set();
  m.units.forEach((_,i)=>{
    if(seen.has(i))return;
    const q=[i];seen.add(i);
    for(const j of q)for(const k of adj[j])if(!seen.has(k)){seen.add(k);q.push(k)}
    parts.push(q.map(j=>m.units[j]));
  });
  return parts;
}
function orient([x,y],turn,flip){
  if(flip)x=-x;
  return [[x,y],[-y,x],[-x,-y],[y,-x]][turn];
}
// One vote per coincident pair. Keep the best partial fit for a failed cut.
function fit(p,A,B){
  let best={count:0};
  for(const flip of [false,true])for(const turn of (p.diagonals?[0,2]:[0,2,1,3])){
    const votes=new Map();
    for(const a of A){
      const [u,v]=orient(a.c,turn,flip);
      for(const b of B){
        const dx=b.c[0]-u,dy=b.c[1]-v,key=dx+','+dy;
        if(dx%6||dy%6)continue;
        const count=(votes.get(key)||0)+1;
        votes.set(key,count);
        if(count>best.count)best={count,dx,dy,turn,flip};
      }
    }
    if(best.count===A.length&&A.length===B.length)break;
  }
  best.ok=best.count===A.length&&best.count===B.length;
  return best;
}

function sheet(p,m,sw,sh,position){
  const w=p.grid[0].length*sw,h=p.grid.length*sh;
  const shapes=p.cells.map(([x,y])=>`M${x*sw} ${y*sh}h${sw}v${sh}h-${sw}Z`).join('');
  const crease=[...m.links.values()].filter(({a,b})=>a[0]===b[0]||a[1]===b[1]).map(({a,b})=>`M${position(a)}L${position(b)}`).join('');
  const diagonal=p.diagonals?path(`M0 0L${w} ${h}M0 ${h}L${w} 0`,'none','#cd782f',4,'stroke-dasharray="4 10"'):'';
  return at(0,12,path(shapes,'#5498863b','#54988630',18))+
    at(0,6,path(shapes,'#ca7625','#b8662b',12))+
    path(shapes,'#fff1a4','#c5792d',12)+path(shapes,'#fff1a4','#fff4af',4)+
    p.cells.map(([x,y])=>rect(x*sw+3,y*sh+3,sw-6,sh-6,7,'url(#halve-sheet)')).join('')+
    path(crease,'none','#dc892d',3.7,'stroke-dasharray="8 9"')+diagonal;
}

const turns=a=>a.slice(2).filter(([x,y],i)=>x+a[i][0]!==2*a[i+1][0]||y+a[i][1]!==2*a[i+1][1]).length;
const cutKey=a=>a.slice(1).map((v,i)=>edgeKey(a[i],v)).sort().join(';');
const fromGrid=grid=>grid.flatMap((row,y)=>[...row].flatMap((c,x)=>c==='#'?[[x,y]]:[]));
// 外周から内部の共有辺だけをたどる。別の外周点に触れたらそこで必ず判定する。
function search(t,accept,maxTurns=Infinity){
 const m=mesh(t),neighbors=new Map();
 for(const v of m.points.values())neighbors.set(String(v),[]);
 for(const {a,b} of m.links.values()){
  neighbors.get(String(a)).push(b);neighbors.get(String(b)).push(a)
 }
 function visit(a){
  const v=a.at(-1);
  if(a.length>1&&m.border.has(String(v))){
   if(String(v)<String(a[0]))return false;
   const pieces=separate(m,a);
   if(pieces.length!==2||pieces[0].length!==pieces[1].length)return false;
   return accept(a,fit(t,...pieces),pieces)
  }
  for(const b of neighbors.get(String(v))){
   if(!legal(m,a,b))continue;
   const next=a.concat([b]);
   if(turns(next)<=maxTurns&&visit(next))return true
  }
  return false
 }
 for(const v of m.points.values())if(m.border.has(String(v))&&visit([v]))return true;
 return false
}


const modes=['straight','diagonal','heart','stairs','twoCuts','notch','corner','rotate','equalArea','large',
 'reflect','continue','select','zigzag','twice','overlap','original','test','vertices','complex'];
const steps=['.#../###./.###/..#.','..##/.###/###./##..','..###/..###/.###./.###./###../###..'];
const corner=['###../####./..###','..###/.####/.####/###..','###.../###.../######/######'];
const zigzag=['###../#####/.####','..#./###./.##./.##./####','.#.##/.####/####./.###.','.###/###./###./###./##..','###../####./####./.####/..###'];
const difficult=['.##../.###./####./..###','.##../.###./####./####./.###.','..###/####./.####/.####/###..','..###/.####/.####/####./.###.'];
const bad={8:'####/###./..#.',10:'.##./####/###./..#.',12:'#####/.###./.####',14:'.##./####/####/###./..#.'};
const rectangle=(w,h)=>Array(h).fill('#'.repeat(w)).join('/');
function spec(lv,st){
 const i=st-1,n=[2,4,4,6,6][i];
 const bank=[
  [rectangle([2,3,4,4,6][i],[2,2,2,4,4][i])],[rectangle(n,n)],
  ['#..#/####/####/.##.','##..##/######/.####./..##..','.#..#./######/######/.####./..##..'],
  steps, [steps[0],steps[1],'..##/.##./.##./##..'],['###/###/#../#..',corner[2]],
  corner,['#..##/#####/#####/##..#','.###/####/###.','###./####/####/.###'],
  zigzag,['.####./#####./.#####/.####.','#####./######/######/.#####',rectangle(6,4)],
  zigzag,[...zigzag,...difficult],[steps[0],steps[1],...zigzag.slice(0,4)],zigzag,
  ['.####/####./####.','###../#####/#####/..###','.###../#####./.#####/..###.',rectangle(4,4)],
  [...corner,...zigzag],zigzag.slice(0,4),[...zigzag,...difficult],zigzag,difficult
 ][lv-1];
 return {lv,st,mode:modes[lv-1],guide:5-st,bank,diagonals:lv===2,cellAspect:lv===2?1.3:1}
}
function shape(source,turn,flip){
 const a=fromGrid(source.split('/')).map(v=>orient(v,turn,flip));
 const min=k=>Math.min(...a.map(v=>v[k]));
 const x0=min(0),y0=min(1);
 const cells=a.map(([x,y])=>[x-x0,y-y0]);
 const size=k=>1+Math.max(...cells.map(v=>v[k]));
 const grid=seq(size(1),y=>many(size(0),x=>cells.some(c=>same(c,[x,y]))?'#':'.'));
 return {grid,cells}
}
function inspect(t){
 const {lv}=t,solutions=[];
 let trap;
 // 対角線も含め、実際のタップで切れる経路を再探索する。解答判定はこの例に限定しない。
 const limit=[1,2,3,4,5,10].includes(lv)?0:[6,7].includes(lv)?1:[8,11,13,14,15,17,19].includes(lv)?2:6;
 search(t,(a,f)=>{
  const n=turns(a);
  if(!f.ok){trap??=a}
  else if(lv===2?Math.abs(a.at(-1)[0]-a[0][0])===t.grid.length&&Math.abs(a.at(-1)[1]-a[0][1])===t.grid.length:
    lv===7?n===1:lv===8?f.turn===2:lv===11?f.flip:lv===14?n===2:lv===20?n>=4:true)solutions.push(a);
  return solutions.length>=([5,15].includes(lv)?2:1)&&(![9,18].includes(lv)||!!trap)
 },limit);
 if(!solutions.length||[5,15].includes(lv)&&solutions.length<2||[9,18].includes(lv)&&!trap)return false;
 t.solutions=solutions;t.trap=trap;
 return true
}
function generate(cfg){
 const {lv,bank,st}=cfg;
 for(const source of shuffle(bank)){
  const t={...cfg,...shape(source,pick([0,1,2,3]),pick([true,false])),history:[],line:[],prefix:[],found:[]};
  delete t.bank;
  if(!inspect(t))continue;
  const route=t.solutions[0],pieces=separate(mesh(t),route);
  if(lv===12)t.line=t.prefix=route.slice(0,2);
  if(lv===13||lv===17){
   const other=shape(bad[t.cells.length],pick([0,1,2,3]),pick([true,false]));
   if(search(other,(a,f)=>f.ok))continue;
   t.options=shuffle([t.cells,other.cells]);
   if(lv===17)t.half=pieces[0].map(u=>u.poly[0])
  }
  if(lv===18)t.options=shuffle([route,t.trap]);
  if(lv===19)t.pins=matchingCorners(t,pieces);
  return t
 }
 throw Error('合同分割を確認してください '+lv+'-'+st)
}
const mapPoint=(p,f)=>{
 const [x,y]=orient(p,f.turn,f.flip);return [x+f.dx/6,y+f.dy/6]
};
function matchingCorners(t,pieces){
 const f=fit(t,...pieces),m=mesh(t);
 const vertices=pieces[0].flatMap(u=>u.poly);
 return shuffle(vertices.filter(v=>vertices.filter(w=>same(v,w)).length===1&&
  m.border.has(String(v))&&m.border.has(String(mapPoint(v,f)))&&!same(v,mapPoint(v,f))))
  .slice(0,2).map(v=>[v,mapPoint(v,f)])
}
function answer(id){
 if(locked)return;
 state.session.touched=true;q.hint=null;delete q.failed;
 if(q.options){
  const choice=q.options[+id.slice(1)];
  if(q.lv===18){
   if(!fit(q,...separate(mesh(q),choice)).ok){q.failed=choice;return wrong(id)}
  }else if(String(choice)!==String(q.cells))return wrong(id);
  delete q.options;return nextMove()
 }
 if(id==='reset'){q.line=q.prefix.slice();q.history=[];return nextMove()}
 if(id==='undo'){q.line=q.history.pop()||q.prefix.slice();return nextMove()}
 const m=mesh(q),v=m.points.get(id);
 if(!v)return wrong(id);
 if(q.line.length>=2&&same(v,q.line.at(-2))&&q.history.length){
  q.line=q.history.pop();return nextMove()
 }
 if(!legal(m,q.line,v))return wrong(id);
 const a=q.line.concat([v]);
 if(a.length>1&&m.border.has(id)){
  if(m.border.has(String(a[0]))){
   const pieces=separate(m,a);
   if(pieces.length!==2)return wrong(id);
   q.line=q.prefix.slice();q.history=[];
   if(!fit(q,...pieces).ok){q.failed=a;return wrong(id)}
   if(q.found.some(l=>cutKey(l)===cutKey(a)))return wrong('repeat');
   q.found.push(a);
   if(q.lv===15&&q.found.length===1)return nextMove();
   q.line=a;return win()
  }
  a.reverse()
 }
 q.history.push(q.line);q.line=a;return nextMove()
}
function sample(cells,x,y,w,h,a){
 const lo=k=>Math.min(...cells.map(v=>v[k])),size=k=>1+Math.max(...cells.map(v=>v[k]))-lo(k);
 const d=Math.min(w/size(0),h/size(1));
 const pos=([u,v])=>[(u-lo(0)-size(0)/2)*d,(v-lo(1)-size(1)/2)*d];
 return at(x,y,cells.map(p=>rect(...pos(p),d,d,3,'#ffcf57','#c17d34',2)).join('')+
  (a?line('M'+a.map(pos).join('L'),'#c82d69',8):''))
}
function select(t){
 let art=t.half?sample(t.half,500,134,290,172):at(500,131,scissors(),.85);
 art+=question(500,267,.82,'#16867a');
 return art+t.options.map((a,i)=>at(262+i*476,474,tap(t,'a'+i,
  rect(-213,-156,426,312,31,'#fffff6','#329f97',6)+
  (t.lv===18?sample(t.cells,0,0,350,259,a):sample(a,0,0,350,259)),'かたち '+(i+1)))).join('')
}
// 合同判定で得た変換をそのまま描画に使い、不一致部分を赤で残す。
function overlay(t,m,a,sw,sh,pos){
 const [A,B]=separate(m,a),f=fit(t,A,B);
 const bc=new Set(B.map(u=>String(u.c)));
 const mapped=A.map(u=>mapPoint(u.c.map(v=>v/6),f).map(v=>Math.round(6*v)).join());
 function piece(units,first){
  return units.map(({poly,c},i)=>{
   const miss=first?!bc.has(mapped[i]):!mapped.includes(String(c));
   return path('M'+poly.map(pos).join('L')+'Z',miss?'#fc5882':first?'#ffd260':'#4cd4ca',miss?'#cc375c':first?'#ba7526':'#098f8c',3)
  }).join('')
 }
 const transform=(type,values)=>`<animateTransform attributeName="transform" type="${type}" values="${values}" dur=".67s" fill="freeze"/>`;
 const angle=(f.turn===3?-1:f.turn)*90;
 const [x,y]=center(A.map(u=>pos(u.c.map(v=>v/6))));
 const [u,v]=pos(mapPoint([x/sw,y/sh],f));
 const moving=group('',transform('translate',`${x} ${y};${u} ${v}`)+group('',transform('rotate','0;'+angle)+
  group('',transform('scale',f.flip?'1 1;-1 1':'1 1;1 1')+at(-x,-y,piece(A,true)))),'opacity=".72"');
 return group('',piece(B,false)+moving+(f.ok?'':'<animate attributeName="opacity" values="1;1;0" keyTimes="0;.8;1" dur="1.42s" fill="freeze"/>'),'pointer-events="none"')
}
function draw(t){
 if(t.options){
  if(!t.failed)return frame(select(t));
  const d=240/Math.max(t.grid.length,t.grid[0].length);
  const mismatch=at(500-t.grid[0].length*d/2,13,overlay(t,mesh(t),t.failed,d,d,([x,y])=>[x*d,y*d]));
  return frame(select(t)+mismatch)
 }
 const m=mesh(t),w=t.grid[0].length,h=t.grid.length;
 const sh=Math.floor(Math.min(488/h,655/(w*t.cellAspect))),sw=sh*t.cellAspect;
 const pos=([x,y])=>[x*sw,y*sh],a=t.line,end=a.at(-1);
 const x=500-sw*w/2,y=330-sh*h/2;
 let art=sheet(t,m,sw,sh,pos);
 const guide=t.solutions.find(l=>!t.found.some(b=>cutKey(b)===cutKey(l)));
 if(guide&&t.guide&&a.length<guide.length){
  const k=Math.ceil(t.guide*(guide.length-1)/(t.lv>=11?8:5));
  art+=line('M'+guide.slice(0,k+1).map(pos).join('L'),'#cd4365',9,
   `opacity="${t.guide*.19}" stroke-dasharray="8 14"`)
 }
 if(t.lv===9&&t.trap&&!a.length)art+=line('M'+t.trap.map(pos).join('L'),'#a16b45',5,'stroke-dasharray="6 12"');
 if(t.pins)art+=t.pins.map((pair,i)=>pair.map(v=>at(...pos(v),dot(0,0,23,i?'#9b83f7':'#42cdd5','white',4))).join('')).join('');
 if(a.length>1){
  const d='M'+a.map(pos).join('L');
  art+=line(d,'white',18)+line(d,'#bd3c68',12)+line(d,'#ff7697',6)
 }
 art+=[...m.points].map(([id,p])=>{
  const active=end&&same(end,p),past=a.some(v=>same(p,v)),edge=m.border.has(id);
  const r=past?15:edge?13:10;
  return at(...pos(p),tap(t,id,dot(0,0,Math.min(sh/2,41),'transparent')+
   (active?group('pulse',dot(0,0,24,'#ffffff8a','#e95276',4)):'')+
   dot(0,0,r,past?'#fa5f86':'#fffdf2',past?'#a33461':edge?'#bb6929':'#d48337',4)+
   (past?dot(-3,-4,4,'white'):dot(0,0,4,edge?'#f4aa4a':'#f6c476')),'てん '+id))
 }).join('');
 if(locked||t.failed)art=(locked?'':art)+overlay(t,m,t.failed||a,sw,sh,pos);
 let aside=controls(t,t.history.length);
 if(t.lv===15)aside+=group(t.hint==='repeat'?'zuRetry':'',rect(23,258,132,151,18,'#fff','#389b91',4)+
  (t.found.length?sample(t.cells,89,334,103,122,t.found[0]):question(89,334,.86,'#389b91'))+
  many(2,i=>dot(57+i*64,451,20,t.found[i]?'#ffd060':'white','#329f97',4)));
 return frame(at(x,y,art)+aside)
}
function halveBridge(t){
 if(!t?.grid?.[0]?.length||!t.cells?.length||!(t.cellAspect>0))return '';
 const m=mesh(t),w=t.grid[0].length,h=t.grid.length;
 const sh=Math.floor(Math.min(488/h,655/(w*t.cellAspect))),sw=sh*t.cellAspect;
 const pos=([x,y])=>[x*sw,y*sh],cut=t.line||[],parts=separate(m,cut);
 let art;
 if(parts.length===2){
  // overlay と同じ単位多角形を、重ね合わせる前の位置に戻す。斜めの切断もそのまま扱う。
  const [a,b]=parts.map(part=>center(part.map(u=>pos(u.c.map(v=>v/6)))));
  // 折れた切り口で隣のマスにぶつかる方向にはずらさない。
  const other=new Set(parts[1].map(u=>String(u.poly[0])));
  const free=(x,y)=>t.diagonals||!parts[0].some(({poly:[[u,v]]})=>other.has(String([u+x,v+y])));
  let dx=a[0]-b[0],dy=a[1]-b[1];
  if(!free(Math.sign(dx),0))dx=0;
  if(!free(0,Math.sign(dy)))dy=0;
  const distance=Math.hypot(dx,dy);
  art=parts.map((part,i)=>{
   const shape=part.map(({poly})=>path('M'+poly.map(pos).join('L')+'Z',
    i?'#4cd4ca':'#ffd260',i?'#098f8c':'#ba7526',3)).join('');
   // 縦横ともかみ合う切り方では、片方を少し浮かせてはめる。
   if(!distance)return i?group('bridgeJoin',shape,'style="--dx:0px;--dy:-28px;--shade:drop-shadow(0 17px 6px #68391766)"'):shape;
   const k=(i?-1:1)*Math.min(52,sh*.46)/distance;
   return group('bridgeJoin',shape,`style="--dx:${dx*k}px;--dy:${dy*k}px"`)
  }).join('');
  const n=Math.min(3,cut.length-1);
  art+=many(n,i=>{
   const j=Math.floor((i+.5)*(cut.length-1)/n),p=center([cut[j],cut[j+1]]);
   return at(...pos(p),group('bridgeFlash',star(0,0,.65),`style="--delay:${620+i*130}ms"`))
  })
 }else{
  art=group('bridgePop',sheet(t,m,sw,sh,pos),'style="--start:.84"')+
   group('bridgeFlash',star(0,0,.72)+star(sw*w,sh*h,.62))
 }
 return group('bridgeTrack',rect(0,0,1180,820,0,'#ffefacc4')+defs+'</defs>'+
  frame(at(500-sw*w/2,330-sh*h/2,art)))
}
function preview(){
 return at(0,203,defs+'</defs>'+sample(fromGrid(['####','####','####','####']),0,0,244,244,[[1,0],[1,2],[3,2],[3,4]])+
  at(-82,-96,scissors(),.84))
}
registerType('halve',{
 title:'はんぶんに きる',name:'半分に切る',field:'#d7f7ed',bar:'#21a398',background,spec,generate,preview,draw,bridge:halveBridge,answer,
 action:handle,hint:(t,id)=>id,describe:t=>{
  const number=t.cells.length,colors=seq(number,i=>i<number/2?5:0);
  return {part:'shape',kind:'crown',number,colors,color:colors[0]}
 }
});

