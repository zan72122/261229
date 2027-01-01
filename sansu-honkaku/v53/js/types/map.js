import {registerType,seq,repeat as all,pick,range,q,locked,state,wrong,win,nextMove,action,
 g as at,box,dot,line,path,group,sky,shuffle,keyCap,question,numeral,starShape} from '../core.js';

// 種モックと同じ 1000×720 の座標で、共通バーの下に収める。
const frame=art=>at(590,56,at(-500,0,art),764/720);
const use=(id,x=0,y=0,s=1,more='')=>`<use href="#map-${id}" transform="translate(${x} ${y}) scale(${s})" ${more}/>`;
const grad=(id,...colors)=>`<linearGradient id="map-${id}" x2="0" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const sparkle=(x,y,s=1,c='#fff')=>use('gleam',x,y,s,`fill="${c}"`);
const palette=[['#ff9489','#fa626e','#be4558'],['#75caff','#409bf8','#2372c0'],['#ffe87c','#ffca39','#db9122'],['#a0ed8a','#5ad587','#249e76']];
const background=()=>frame(`<defs>
<linearGradient id="map-gold" x2="0" y2="1"><stop stop-color="#fff88a"/><stop offset=".53" stop-color="#ffda39"/><stop offset="1" stop-color="#ffa825"/></linearGradient>
<path id="map-star" d="M-8 -40 Q0 -57 8 -40 L17 -21 39 -18 Q57 -16 43 -2 L28 12 32 34 Q35 51 19 43 L0 33 -19 43 Q-35 51 -32 34 L-28 12 -43 -2 Q-57 -16 -39 -18 L-17 -21Z"/>
<path id="map-gleam" d="M0 -16Q2 -2 13 0Q2 2 0 16Q-2 2 -13 0Q-2 -2 0 -16Z"/>
`+
grad('sea','#a6eff5','#77dfe8','#66d1e9')+
  grad('land','#ffffff','#fff9e5')+palette.map(([a,b],i)=>grad('paint'+i,a,b)).join('')+`
  <pattern id="map-waves" patternUnits="userSpaceOnUse" width="158" height="114">
    <path d="M16 26q9 9 18 0q9 9 18 0 M99 93q8 8 16 0q8 8 16 0" stroke="#fff" stroke-width="4.5" opacity=".46" fill="none"/>
    <path d="M100 38h21m-50 28h9" stroke="#2cbbc9" stroke-width="5" opacity=".23"/>
  </pattern>
  <g id="map-pine"><path d="M0 12V28" stroke="#a26742" stroke-width="7"/><path d="M-21 15L-9 -4H-16L-4 -27Q0 -33 4 -27L16 -4H9L21 15Z" fill="#54c797" stroke="#308968" stroke-width="3.5"/><path d="M-6 -9L-1 -19" stroke="#a5ecaf" stroke-width="5"/></g>
  <g id="map-oak"><path d="M0 10V30" stroke="#966045" stroke-width="8"/><path d="M-3 15C-27 19 -33 -4 -19 -13C-18 -35 12 -40 17 -17C35 -8 26 22 -3 15" fill="#92dc69" stroke="#549250" stroke-width="3"/><path d="M-11 -13Q-10 -22 0 -22" fill="none" stroke="#e2ffa2" stroke-width="5"/></g>
  <g id="map-cottage" stroke="#966047" stroke-width="3.5"><rect x="-23" y="-8" width="46" height="36" fill="#fff1b8" rx="5"/><path d="M-28 -5L-2 -30Q0 -32 3 -30L29 -5Z" fill="#fa8565" stroke="#bf5544"/><rect x="-15" y="7" width="12" height="20" fill="#d98b53" rx="3"/><rect x="5" y="5" width="11" height="11" fill="#9ce6ff" rx="2"/></g>
  <g id="map-peak"><path d="M-35 25L-5 -27Q0 -34 5 -27L35 25Z" fill="#98b0d0" stroke="#6983a3" stroke-width="4"/><path d="M-16 -4L0 -29L16 -4L7 -8L0 0L-7 -8Z" fill="white" stroke="#6983a3" stroke-width="3"/></g>
  <g id="map-castle" stroke="#9a7455" stroke-width="3.2">
    <path d="M-12 5V-22H12V5M0 -28V-45L17 -39L0 -34" fill="#ffdf95"/>
    <path d="M-14 -20L0 -37L14 -20Z" fill="#fa7976" stroke="#bf5057"/>
    <path d="M-29 28V-6H-12V4H12V-6H29V28Z" fill="#ffe5ac"/>
    <path d="M-33 -6L-21 -23L-9 -6ZM9 -6L21 -23L33 -6Z" fill="#fa7976" stroke="#bf5057"/>
    <path d="M-7 28V19a7 7 0 0 1 14 0V28Z" fill="#ce8855"/><path d="M-21 3v5M21 3v5M0 -12v5" stroke="#78523e" stroke-width="4"/>
  </g>`+`</defs>`+
`<rect x="-1500" y="-900" width="4000" height="2800" fill="url(#map-sea)"/>
  <rect x="-1500" y="-900" width="4000" height="2800" fill="url(#map-waves)"/>
  ${[[47,130],[185,551],[814,586],[329,44],[677,539],[959,351],[62,390],[850,78],[954,640]].map(([x,y])=>sparkle(x,y,.9)).join('')}
  ${at(106,582,`<ellipse cy="31" rx="56" ry="9" fill="#23b4ca" opacity=".6"/><g class="bob">
    <path d="M-2 -62V9" stroke="#956046" stroke-width="6"/><path d="M-3 -62L-31 -54L-3 -46Z" fill="#ff8a64" stroke="#c55744" stroke-width="3"/>
    <path d="M5 -47Q30 -34 42 0H5Z" fill="white" stroke="#4e9cb6" stroke-width="3"/><path d="M-10 -35L-37 0H-10Z" fill="#ffe361" stroke="#d99931" stroke-width="3"/>
    <path d="M-46 7H48L31 29H-27Z" fill="#fa866b" stroke="#b75d49" stroke-width="4"/><path d="M-38 13H38" stroke="#ffe4b3" stroke-width="5"/></g>
    <path d="M-62 34q14 8 29 0t28 0t28 0t29 0" stroke="white" stroke-width="6" fill="none"/>`)}
  ${at(913,82,`<circle r="41" fill="#ddfaf7" stroke="#459db5" stroke-width="4"/>
    <circle r="33" fill="none" stroke="#8fd8d8" stroke-width="4" stroke-dasharray="2 10.96"/>
    <g transform="rotate(20)"><path d="M0 -48L13 0L0 48L-13 0Z" fill="#4f98ba" stroke="#3f88ac" stroke-width="3"/><path d="M0 -48L13 0H-13Z" fill="#ff8b71" stroke="#cb695c" stroke-width="3"/><circle r="7" fill="white" stroke="#4581a1" stroke-width="3"/></g>`)}
  <path d="M65 67q12 -6 21 6q3 -15 20 -13M122 92q9 -5 15 4q3 -12 14 -10" stroke="#fff" stroke-width="6" fill="none"/>`);
function landmark(i){
  const icons=[
    use('pine',-18,3,.83)+use('oak',11,-3,1.12),
    use('oak',22,6,.76)+use('cottage',-9),
    use('castle'),
    use('peak',14,4,.8)+use('peak',-10,-6,1.14),
    use('oak',-19,6,.74)+use('pine',12,-3,1.1),
    use('cottage',0,0,1.06)
  ];
  return `<ellipse cy="28" rx="40" ry="8" fill="#688b7a" opacity=".24"/>${icons[i%icons.length]}`;
}

const modes=['chain','branches','even','odd','triangle','hub','corners','four','given','large',
 'fourGiven','islands','enclave','forced','unlock','parity','read','fork','touch','world'];
function spec(lv,st){
 const d=st-1,n=[5+d,7+d,6+2*d,5+2*d,5+d,7+2*d,6+d,10+d,9+d,12+d,
  12+d,10+2*d,10+d,11+d,11+d,7+2*d,12+d,12+d,12+d,15+d][lv-1];
 const colors=[1,2,3,7,19].includes(lv)?2:[8,11,15,20].includes(lv)?4:3;
 return {lv,st,n,colors,mode:modes[lv-1]}
}
// 共有する頂点には必ず同じ番号を使う。点の共有だけでは隣接しない。
function geography(t){
 const {n,lv}=t,points=[],regions=[],icons=[],lookup=new Map();
 const vertex=(x,y,jitter=0)=>{
  const key=x+','+y;
  if(!lookup.has(key)){
   lookup.set(key,points.length);
   points.push([x,y].map(v=>Math.round(v+jitter*(Math.random()-.5))))
  }
  return lookup.get(key)
 };
 function add(ids,icon){
  regions.push(ids);icons.push(icon||[0,1].map(k=>ids.reduce((s,i)=>s+points[i][k],0)/ids.length))
 }
 // 海岸はゆるく波打たせ、れんが状の段違いの辺も半マスごとに共有する。
 function grid(count,cols,x0,width,brick){
  let rows=0,left=count;
  for(;rows<count&&left>0;rows++)left-=cols+(brick&&rows%2?1:0);
  if(left>0)throw Error('地図の行数を確認してください');
  const w=width/(2*cols),h=434/rows;
  const v=(x,y)=>vertex(x0+x*w,56+y*h,Math.min(34,w*.39));
  let made=0;
  for(let y=0;y<rows;y++){
   for(let x=brick&&y%2?-1:0;x<2*cols&&made<count;x+=2){
    const span=range(Math.max(0,x),Math.min(cols*2,x+2));
    add([...span.map(j=>v(j,y)),...span.reverse().map(j=>v(j,y+1))]);made++
   }
  }
 }
 if(lv===1||lv===2){
  const m=lv===1?n:n-3,step=865/m;
  const v=(x,y)=>vertex(66+x*step,lv===1?116+y*322:205+y*144,lv===1?69:31);
  for(let i=0;i<m;i++)add([v(i,0),v(i+1,0),v(i+1,1),v(i,1)]);
  if(lv===2)for(const [i,y] of [[0,0],[m-1,0],[Math.floor(m/2),2]]){
   const z=y===0?-1:1;add([v(i,y),v(i+1,y),v(i+1,z),v(i,z)])
  }
 }else if([3,4,6,8,11,15,16,20].includes(lv)){
  // 4色の核は中央の三角形とその三辺を囲む、互いにも接する3地域。
  const four=t.colors===4,hub=lv===6;
  const m=n-(four?4:hub?1:0),angle=pick([-.34,-.14,.12,.33]);
  const polar=(i,r)=>[500+445*r*Math.cos(angle+2*Math.PI*i/m),271+239*r*Math.sin(angle+2*Math.PI*i/m)];
  const rim=seq(m,i=>vertex(...polar(i,1),29));
  const inner=seq(m,i=>vertex(...polar(i,four?.61:hub?.42:.28),10));
  for(let i=0;i<m;i++){
   const j=(i+1)%m;
   add([inner[i],rim[i],vertex(...polar(i+.5,1.035),12),rim[j],inner[j]],polar(i+.5,four?.81:hub?.72:.65))
  }
  if(hub)add(inner,[500,271]);
  if(four){
   const cuts=seq(4,i=>Math.round(i*m/3)),tri=cuts.slice(0,3).map(i=>vertex(...polar(i,.32)));
   add(tri,[500,271]);
   for(let i=0;i<3;i++)add([tri[i],...range(cuts[i],cuts[i+1]).map(j=>inner[j%m]),tri[(i+1)%3]],
    polar((cuts[i]+cuts[i+1])/2,.39))
  }
 }else if(lv===12){
  grid(n/2,2,48,405,true);grid(n/2,2,548,405,true)
 }else grid(n+(lv===13?1:0),n<=9?3:4,62,876,lv!==7&&lv!==19);
 if(pick([false,true]))for(const p of [...points,...icons])p[0]=1000-p[0];
 return {points,regions,icons}
}
function borders(t){
 const owners=new Map(),edges=[];
 t.regions.forEach((ids,i)=>ids.forEach((a,k)=>{
  const b=ids[(k+1)%ids.length],key=[Math.min(a,b),Math.max(a,b)].join();
  if(owners.has(key))edges.push([a,b,owners.get(key),i]);
  else owners.set(key,i)
 }));
 return edges
}
function neighbors(t){
 const adj=seq(t.n,()=>new Set());
 for(const [a,b,i,j] of t.edges){
  const u=t.country[i],v=t.country[j];adj[u].add(v);adj[v].add(u)
 }
 return adj.map(s=>[...s])
}
const clashes=(t,p)=>t.edges.filter(([a,b,i,j])=>p[t.country[i]]>=0&&p[t.country[i]]===p[t.country[j]]);
const colored=(t,p)=>p.length===t.n&&p.every(c=>c>=0&&c<t.colors)&&!clashes(t,p).length;
export function solve(t,given=t.fixed){
 const p=given.slice(),order=range(0,t.n-1).sort((a,b)=>t.adj[b].length-t.adj[a].length);
 if(clashes(t,p).length)return null;
 function visit(k){
  if(k===order.length)return colored(t,p);
  const i=order[k];
  if(p[i]>=0)return visit(k+1);
  for(let c=0;c<t.colors;c++){
   if(t.adj[i].some(j=>p[j]===c))continue;
   p[i]=c;
   if(visit(k+1))return true;
   p[i]=-1
  }
  return false
 }
 return visit(0)?p:null
}
function generate(cfg){
 for(let attempt=0;attempt<16;attempt++){
  const {lv,st}=cfg,t={...cfg,selected:0,limit:lv===15?3:cfg.colors};
  if(lv===16&&pick([false,true])){t.n++;t.colors=t.limit=2}
  const {n,colors}=t;
  Object.assign(t,geography(t));t.edges=borders(t);
  t.country=seq(t.regions.length,i=>i);
  if(lv===13){
   // 先に飛び地を別々に試し塗りし、同じ色の遠い2区画を1国にまとめる。
   const u={...t,n:n+1};u.adj=neighbors(u);
   const p=solve(u,Array(n+1).fill(-1));
   if(!p)continue;
   t.link=p.findIndex((c,i)=>i<n&&c===p[n]&&!u.adj[n].includes(i));
   if(t.link<0)continue;
   t.country[n]=t.link
  }
  t.adj=neighbors(t);t.fixed=Array(n).fill(-1);
  const solution=solve(t);
  if(!solution)continue;
  const paletteOrder=shuffle(range(0,colors-1)),paint=solution.map(c=>paletteOrder[c]);
  const ids=shuffle(range(0,n-1));
  if(lv===9||lv===11)for(const i of ids.slice(0,6-st))t.fixed[i]=paint[i];
  if(lv===14){
   t.focus=ids.find(i=>t.adj[i].length>=3&&new Set(t.adj[i].map(j=>paint[j])).size===colors-1);
   if(t.focus==null)continue;
   for(const i of t.adj[t.focus])t.fixed[i]=paint[i]
  }
  if(lv===17||lv===19){
   t.focus=ids.find(i=>t.adj[i].length>=3);t.fixed[t.focus]=paint[t.focus];
   if(lv===17){t.read=[];t.sample=paint}
   else{
    const degree=t.adj[t.focus].length;
    t.choices=shuffle([degree-1,degree,degree+pick([1,2])])
   }
  }
  if(lv===18){
   // 焦点の直接の隣は1色だけ。別の辺まで読むと2択が1色に絞れる。
   t.focus=ids.find(i=>t.adj[i].length>=3);
   const near=t.adj[t.focus],a=pick(near);
   t.fixed[a]=paint[a];
   for(const j of ids)if(j!==t.focus&&!near.includes(j))t.fixed[j]=paint[j];
   t.pair=range(0,2).filter(c=>c!==paint[a]);
   const other=t.pair.find(c=>c!==paint[t.focus]);
   const test=()=>solve(t,t.fixed.map((c,i)=>i===t.focus?other:c));
   if(test())continue;
   for(const j of ids)if(t.fixed[j]>=0&&j!==a){
    t.fixed[j]=-1;if(test())t.fixed[j]=paint[j]
   }
  }
  t.paint=t.fixed.slice();
  t.solution=solve(t);
  if(t.solution&&colored(t,t.solution)&&!colored(t,t.paint))return t
 }
 throw Error('地図の彩色を確認してください '+cfg.lv)
}
function answer(id){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 const i=+id.slice(1);
 if(q.read){
  if(!q.adj[q.focus].includes(i))return wrong(id);
  if(!q.read.includes(i))q.read.push(i);
  if(q.read.length===q.adj[q.focus].length)delete q.read;
  return nextMove()
 }
 if(q.choices){
  if(i!==q.adj[q.focus].length)return wrong(id);
  delete q.choices;return nextMove()
 }
 if(id[0]==='s'){
  if(i<q.limit)q.selected=i;
  return nextMove()
 }
 if(q.fixed[i]>=0||q.paint[i]===q.selected)return;
 q.paint[i]=q.selected;q.last=i;
 if(q.lv===15&&q.paint.filter(c=>c>=0).length>=3)q.limit=q.colors;
 if(colored(q,q.paint))return win();
 if(q.adj[i].some(j=>q.paint[j]===q.selected))return wrong(id);
 nextMove()
}
// 両側から全く同じ曲線を逆向きにたどる。
function curve(t,a,b){
 const [x,y]=t.points[a],[u,v]=t.points[b],dx=u-x,dy=v-y;
 const bend=Math.min(.115,23/Math.hypot(dx,dy));
 return `C${x+dx*.34-dy*bend} ${y+dy*.34+dx*bend} ${u-dx*.34+dy*bend} ${v-dy*.34-dx*bend} ${u} ${v}`
}
const check=()=>dot(0,0,18,'#256e85',sky,3)+line('M-9 0L-3 6L10 -6',sky,5);
function contactGuide(){
 const tile=(x,y,c)=>box(x,y,45,45,4,c,'#427f96',3);
 return at(0,620,at(234,0,tile(-45,-23,'#ffdd66')+tile(0,-23,sky)+
  line('M0 -21V20','#ed7940',7)+at(48,20,check()))+
  at(839,0,tile(-45,-45,'#ffdd66')+tile(0,0,sky)+dot(0,0,6,'#ed7940')+
   dot(49,-19,17,'#dc5274',sky,3)+line('M42 -26L56 -12M42 -12L56 -26',sky,4)))
}
function draw(t){
 const {points,regions,country,icons,paint,read,focus}=t;
 const paths=regions.map(ids=>'M'+points[ids[0]].join(' ')+ids.map((a,j)=>curve(t,a,ids[(j+1)%ids.length])).join('')+'Z');
 const outline=paths.join(' '),colors=read?t.sample:paint;
 let art=[[11,49,'#a3f5e7'],[9,34,'#fffde8'],[12,23,'#ca975d'],[8,22,'#ffcf7e'],[0,17,'#ffeeb2']].map(
  ([y,w,c])=>at(0,y,path(outline,c,c,w))).join('');
 art+=paths.map((d,i)=>{
  const k=country[i],value=colors[k],fixed=t.fixed[k]>=0;
  const fill='url(#map-'+(value<0?'land':'paint'+value)+')';
  const area=path(d,fill,'#477f88',6)+(k===focus&&(read||t.choices||value<0)?group('pulse',line(d,'#ffbb2b',10)):'');
  return fixed||t.choices?area:action('map-c'+k,area,(k+1)+'ばんの くに')
 }).join('');
 let marks=icons.map(([x,y],i)=>{
  const k=country[i],lit=read?.includes(k)||t.fixed[k]>=0;
  let icon=k===t.link?path(starShape(38),'#ae75ff',sky,5):landmark(i);
  if(focus===k&&(read||t.choices||paint[k]<0)){
   icon=t.pair?t.pair.map((c,j)=>dot((j-.5)*43,0,22,palette[c][1],sky,4)).join(''):
    dot(0,0,40,'#ffffffcc')+question(0,0,.85,'#5e5697')
  }else if(lit)icon+=at(31,-25,check());
  const size=Math.min(1,8/t.n+.20,t.colors===4?.70:1);
  return at(x,y,group(t.hint==='c'+k?'zuRetry':locked?'mark':k===t.last?'beat':'',icon),size)
 }).join('');
 marks+=clashes(t,colors).map(([a,b])=>{
  const d='M'+points[a].join(' ')+curve(t,a,b);
  return line(d,'#ff355a',14)+group('pulse',line(d,'#fff46d',8))
 }).join('');
 art+=group('',marks,'pointer-events="none"');
 if(read||t.choices)art+=contactGuide();
 if(t.choices)return frame(art+t.choices.map((v,i)=>action('map-a'+v,
  group(t.hint==='a'+v?'zuRetry':'',keyCap(364+i*136,621,115,115,numeral(v,0,0,2,'#23718f'))),v+'こ')).join(''));
 if(read)return frame(art+at(500,619,all(t.adj[focus].length,j=>at((j-(t.adj[focus].length-1)/2)*69,0,
  j<read.length?check():dot(0,0,21,'#fffbdd','#4891a7',4)))));
 const w=t.colors*128+26;
 art+=at(500,627,box(-w/2,-60,w,132,66,'#559fb4','#398bab',5)+box(-w/2,-64,w,130,65,'#fffdf3','#418fa8',4)+
  all(t.colors,i=>{
   const swatch=dot(0,0,52,i===t.selected?'#305878':'#def1ef')+dot(0,0,46,sky)+
    dot(0,3,41,palette[i][2])+dot(0,-2,40,'url(#map-paint'+i+')',palette[i][2],3)+
    line('M-29 -13Q-25 -24 -10 -30',sky,7)+(i===t.selected?line('M-16 0L-3 13L20 -12',sky,10):'');
   return at((i-(t.colors-1)/2)*128,0,i>=t.limit?group('pulse',dot(0,0,43,'#d6eee6')+
    line('M-17 0H17M0 -17V17','#38997c',8)):action('map-s'+i,swatch+dot(0,0,59,'transparent'),['あか','あお','きいろ','みどり'][i]))
  }));
 return frame(art)
}
function preview(){
 return at(0,205,['M-156 66Q-194 -79 -82 -105L0 0L-41 143Z','M-82 -105Q121 -196 161 -51L0 0Z',
  'M0 0L161 -51Q166 126 -41 143Z'].map((d,i)=>path(d,palette[i][1],sky,9)).join('')+path(starShape(42),sky))
}
function bridge(t){
 if(!t?.n||![t.regions,t.points,t.country,t.icons,t.paint,t.fixed].every(Array.isArray)||
  !t.paint.some(v=>palette[v])||!t.regions.every((ids,i)=>ids?.length&&ids.every(v=>t.points[v])&&t.icons[i]))return '';
 // geography は再抽選せず、共有頂点と曲線をそのまま使う。飛び地も同じ国と同時に跳ねる。
 const {points,regions,country,icons,paint}=t;
 const paths=regions.map(ids=>'M'+points[ids[0]].join(' ')+ids.map((a,j)=>curve(t,a,ids[(j+1)%ids.length])).join('')+'Z');
 const outline=paths.join(' '),shore=[[11,49,'#a3f5e7'],[9,34,'#fffde8'],[12,23,'#ca975d'],[8,22,'#ffcf7e'],[0,17,'#ffeeb2']]
  .map(([y,w,c])=>at(0,y,path(outline,c,c,w))).join('');
 const order=range(0,t.n-1).sort((a,b)=>icons[a][0]-icons[b][0]);
 const gap=730/Math.max(1,order.length-1),size=Math.min(1,8/t.n+.20,t.colors===4?.70:1);
 let land='',marks='';
 paths.forEach((d,i)=>{
  const k=country[i],value=paint[k],delay=Math.round(order.indexOf(k)*gap);
  const hop=art=>group('bridgeHop',art,`style="--hop:-12px;--delay:${delay}ms"`);
  const fill='url(#map-'+(value<0?'land':'paint'+value)+')';
  land+=hop(path(d,fill,'#477f88',6));
  const icon=k===t.link?path(starShape(38),'#ae75ff',sky,5):landmark(i);
  const star=at(0,-66,group('bridgeFlash',use('star',0,0,.5,'fill="url(#map-gold)" stroke="#dc8422" stroke-width="5"')+
   sparkle(-6,-7,.6),`style="--delay:${delay+170}ms"`));
  marks+=hop(at(...icons[i],icon+(t.fixed[k]>=0?at(31,-25,check()):'')+star,size))
 });
 const defs=background().match(/<defs>[\s\S]*?<\/defs>/)[0];
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+defs+frame(shore+land+marks))
}
registerType('map',{
 title:'ちずを ぬる',name:'地図を塗る',field:'#82dbeb',bar:'#24a79b',background,spec,generate,preview,draw,bridge,answer,
 action:a=>{if(!a.startsWith('map-'))return false;answer(a.slice(4));return true},
 hint:(t,id)=>id,describe:t=>{
  const colors=(colored(t,t.paint)?t.paint:t.solution).slice();
  return {part:'shape',kind:'crown',number:t.n,colors,color:colors[0]}
 }
});
