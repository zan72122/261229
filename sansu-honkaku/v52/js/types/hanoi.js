import {registerType,seq,repeat as all,pick,range,q,locked,state,wrong,win,nextMove,action,
 g as at,box,dot,oval,line,path,group,sky,shuffle,question} from '../core.js';

// 種モックと同じ 1000×720 の座標で、共通バーの下に収める。
const frame=art=>at(590,56,at(-500,0,art),764/720);
const use=(id,x=0,y=0,s=1,more='')=>`<use href="#hanoi-${id}" transform="translate(${x} ${y}) scale(${s})" ${more}/>`;
const grad=(id,...colors)=>`<linearGradient id="hanoi-${id}" x2="0" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const sparkle=(x,y,s=1,c='#fff')=>use('gleam',x,y,s,`fill="${c}"`);
const colors=[null,['#ffadbf','#ff6285','#e64269','#b43258'],['#fff090','#ffcc40','#f99a28','#cb6b25'],['#94f9d1','#4bdab0','#1bbf9b','#108775'],['#a4e8ff','#63baff','#4888ef','#3564c4'],['#edb8ff','#cd8af8','#a962dc','#7733aa'],['#ffcb86','#ff9356','#ec6633','#b13d1f']];
const background=()=>frame(`<defs>
<linearGradient id="hanoi-gold" x2="0" y2="1"><stop stop-color="#fff88a"/><stop offset=".53" stop-color="#ffda39"/><stop offset="1" stop-color="#ffa825"/></linearGradient>
<path id="hanoi-star" d="M-8 -40 Q0 -57 8 -40 L17 -21 39 -18 Q57 -16 43 -2 L28 12 32 34 Q35 51 19 43 L0 33 -19 43 Q-35 51 -32 34 L-28 12 -43 -2 Q-57 -16 -39 -18 L-17 -21Z"/>
<path id="hanoi-gleam" d="M0 -16Q2 -2 13 0Q2 2 0 16Q-2 2 -13 0Q-2 -2 0 -16Z"/>
`+
grad('sky','#acb6ff','#e4d6ff','#fff1d1')+grad('sand','#fce8df','#f4c4dc')+grad('wood','#fff2b8','#ffd384')+
  colors.slice(1).map(([a,b,c],i)=>grad('side'+(i+1),b,b,c)+grad('top'+(i+1),a,b)).join('')+`
  <linearGradient id="hanoi-stick"><stop stop-color="#d4924f"/><stop offset=".26" stop-color="#fff0a7"/><stop offset=".67" stop-color="#ffd278"/><stop offset="1" stop-color="#e19055"/></linearGradient>
  <g id="hanoi-cloud" fill="#fff"><path d="M-81 19Q-107 -17 -60 -24C-53 -67 8 -74 24 -37Q64 -49 71 -13Q107 -10 85 19Z"/></g>
  <g id="hanoi-bud"><path d="M0 0Q-57 -8 -49 -65Q-22 -65 -14 -29Q-20 -95 0 -99Q25 -91 15 -25Q32 -74 52 -59Q54 -14 0 0" fill="#9898df"/><path d="M-2 -13L0 -62M10 -7L34 -35M-11 -9L-33 -40" stroke="#bfb9f5" stroke-width="6"/></g>`+`</defs>`+
`<rect x="-1500" y="-800" width="4000" height="1500" fill="#acb6ff"/>
 <rect x="-1500" y="0" width="4000" height="510" fill="url(#hanoi-sky)"/>
 <g opacity=".62">${use('cloud',68,158,1.3)}${use('cloud',619,109,.76)}${use('cloud',330,290,1.24)}${use('cloud',933,259,1.3)}</g>
 ${[[83,49],[272,105],[406,54],[687,196],[942,170],[146,262],[355,202],[556,147],[742,57],[43,337]].map(([x,y],i)=>sparkle(x,y,i%3?.81:1.15,i%2?'#fff7b0':'white')).join('')}
 <path d="M-1400 368H-160C140 133 264 576 525 367Q757 188 920 392Q980 312 1121 348H2400V569H-1400" fill="#c7b5ef"/>
 <path d="M-1400 320H-105C136 318 264 499 586 417Q828 372 1098 292H2400V599H-1400" fill="#aca4e7"/>
 ${use('bud',22,465,1.26)}${use('bud',987,465,1.32)}${use('bud',323,475,.94)}${use('bud',687,460,.68)}
 <rect x="-1500" y="459" width="4000" height="2200" fill="#f4c4dc"/>
 <rect x="-1500" y="459" width="4000" height="261" fill="url(#hanoi-sand)"/>
 <path d="M-1500 457H2500" stroke="#fff2da" stroke-width="8"/>
 <ellipse cx="500" cy="609" rx="471" ry="53" fill="#ae75ad" opacity=".28"/>
 <rect x="28" y="502" width="944" height="126" rx="54" fill="#d88654" stroke="#ab5743" stroke-width="6"/>
 <path d="M81 608H916" stroke="#f5af6b" stroke-width="8"/>
 <rect x="28" y="468" width="944" height="112" rx="56" fill="url(#hanoi-wood)" stroke="#b56743" stroke-width="6"/>
 <path d="M46 513Q55 482 91 482H912Q944 482 954 513" stroke="#fff6d2" stroke-width="8" fill="none"/>
 ${all(3,i=>`<ellipse cx="${190+i*310}" cy="520" rx="138" ry="37" fill="#f3b969" stroke="#e7a456" stroke-width="3"/>`)}
 ${[[87,684],[739,665],[364,657],[962,663]].map(([x,y])=>sparkle(x,y,.78)).join('')}`);
function ring(size,count,shade=size,loose=false){
  const [a,b,c,edge]=colors[shade];
  const r=65+size*76/count;
  return `<g stroke="${edge}" stroke-width="5">
    <path d="M${-r} -17Q${-r} -37 0 -37T${r} -17V16C${r} 55 ${-r} 55 ${-r} 16Z" fill="url(#hanoi-side${shade})"/>
    <ellipse cy="-16" rx="${r}" ry="26" fill="url(#hanoi-top${shade})"/>
    <ellipse cy="-16" rx="32" ry="11" fill="${c}" stroke-width="4"/>
    ${loose?'':`<path d="M-19 -47V-16Q0 -6 19 -16V-47" stroke="none" fill="url(#hanoi-stick)"/><path d="M-19 -47V-16Q0 -6 19 -16V-47" fill="none" stroke="#a25c3c" stroke-width="5"/>`}
    <path d="M${-r+18} -18q7 -8 ${Math.round(r*.4)} -11" fill="none" stroke="#fff" opacity=".82" stroke-width="7"/>
    <path d="M${-r+14} 7v8" stroke="#fff" opacity=".46" stroke-width="8"/>
    <path d="M${r-15} 12Q${r-23} 27 17 32" stroke="${c}" fill="none" stroke-width="7"/>
   </g>`;
}

const modes=['next','across','middle','oneLoose','four','spread','five','twoPiles','newFlag','mix',
 'threePiles','closed','waypoint','six','twoFlags','largest','previous','fork','repeat','scatter'];
function spec(lv,st){
 const n=[2,3,3,3,4,4,5,5,4,5,5,5,5,6,5,6,5,5,5,6][lv-1];
 return {lv,st,n,mode:modes[lv-1],guide:5-st}
}
const same=(a,b)=>a.every((v,i)=>v===b[i]);
// 小さい順に棒番号を持つので、どの配置も各棒上で大きい順に一意に積める。
const piles=pos=>seq(3,i=>range(1,pos.length).reverse().filter(r=>pos[r-1]===i));
const positions=stacks=>stacks.flat().sort((a,b)=>a-b).map(r=>stacks.findIndex(a=>a.includes(r)));
function move(pos,i,j,blocked=-1){
 const r=pos.indexOf(i),s=pos.indexOf(j);
 if(i===j||i===blocked||j===blocked||r<0||s>=0&&s<r)return null;
 const a=pos.slice();a[r]=j;
 return a
}
// 禁止棒は最初の1手だけ。解禁前の状態と解禁後の同じ配置を区別する。
function route(start,target,blocked=-1){
 const queue=[{pos:start}],seen=new Set(blocked<0?[start.join()]:[]);
 for(const p of queue){
  if(same(p.pos,target)){
   const result=[];
   for(let v=p;v.step;v=v.prev)result.push(v.step);
   return result.reverse()
  }
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   const pos=move(p.pos,i,j,p.prev?-1:blocked);
   if(!pos||seen.has(pos.join()))continue;
   seen.add(pos.join());queue.push({pos,step:[i,j],prev:p})
  }
 }
 return null
}
export function solve(t){
 let pos=positions(t.piles),result=[],block=t.blocked;
 for(const target of [t.via,t.target]){
  if(!target)continue;
  const moves=route(pos,target,block);
  if(!moves)return null;
  result.push(...moves);pos=target;block=-1
 }
 return result
}
// 通常規則で1本に集める距離。散らばり方の候補を距離順に5帯に分ける。
function distance(pos,n,goal){
 if(!n)return 0;
 return pos[n-1]===goal?distance(pos,n-1,goal):2**(n-1)+distance(pos,n-1,3-goal-pos[n-1])
}
function scatter({n,lv,st},goal){
 const candidates=[];
 for(let code=0;code<3**n;code++){
  const pos=seq(n,i=>Math.floor(code/3**i)%3),sizes=piles(pos).map(p=>p.length);
  if(lv===4&&(!sizes.includes(n-1)||!sizes.includes(1)))continue;
  if(lv===8&&(sizes.filter(Boolean).length!==2||!sizes.includes(2)))continue;
  if(lv===10&&Math.max(...sizes)>3)continue;
  if([6,11,20].includes(lv)&&sizes.includes(0))continue;
  if(lv===20&&sizes.some(v=>v!==2))continue;
  const d=distance(pos,n,goal);
  if(d>=2**(n-1))candidates.push({pos,d})
 }
 candidates.sort((a,b)=>a.d-b.d);
 return pick(candidates.slice(Math.floor((st-1)*candidates.length/5),Math.ceil(st*candidates.length/5))).pos
}
function generate(cfg){
 const {lv,n,st}=cfg;
 for(let attempt=0;attempt<10;attempt++){
  const from=pick([0,2]),goal=lv===3?1:lv===1?pick([1,from]):[2,5,7,14].includes(lv)?2-from:pick([1,2-from]);
  const origin=lv===1&&goal===from?1:from,aux=3-origin-goal;
  const pos=[4,6,8,10,11,20].includes(lv)?scatter(cfg,goal):Array(n).fill(origin);
  const target=Array(n).fill(goal),shade=shuffle(range(1,6)).slice(0,n);
  const t={...cfg,goal,target,shade,blocked:-1,held:-1,last:-1,moves:0};
  if(lv===9){t.firstFlag=aux;t.switchAt=st}
  if(lv===12)t.blocked=pick([goal,aux]);
  if(lv===13||lv===19){
   const k=lv===13?2:n-1;
   t.via=pos.map((v,i)=>i<k?aux:v)
  }
  if(lv===15){
   for(let i=0;i<n;i++){
    if(i%2)target[i]=aux;
    shade[i]=i%2?4:1
   }
  }
  if(lv===16)pos[n-1]=goal;
  if(lv===17){
   const before=target.slice(),trap=target.slice();
   before[0]=origin;trap[pick(range(1,n-1))]=origin;
   t.options=shuffle([before,trap])
  }
  if(lv===18){
   // 最大の輪を動かす直前には小さい山がもう1本の棒にまとまっている。
   pos[0]=aux;
   t.fork=[goal,aux].map(to=>pos.map((_,i)=>i===n-1?to:3-origin-to))
  }
  t.start=piles(pos);t.piles=piles(pos);
  const solution=solve(t);
  if(same(pos,target)||!solution?.length||solution.length<=(t.switchAt||0))continue;
  t.distance=solution.length;
  t.help=solution.slice(0,Math.ceil(solution.length*t.guide/8));
  return t
 }
 throw Error('輪の手順を確認してください '+lv)
}
function answer(id){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 const i=+id.slice(1);
 if(q.options){
  const a=q.options[i],prev=move(a,a[0],q.goal);
  if(!prev||!same(prev,q.target))return wrong(id);
  delete q.options;return nextMove()
 }
 const held=q.held;
 if(i===q.blocked)return wrong(id);
 if(held<0){
  if(!q.piles[i].length||id[0]==='b')return wrong(id);
  q.held=i;q.last=-1;return nextMove()
 }
 q.held=-1;
 if(i===held)return nextMove();
 const pos=move(positions(q.piles),held,i,q.blocked);
 if(!pos)return wrong(id);
 if(q.fork&&q.piles[held].at(-1)===q.n)delete q.fork;
 q.piles=piles(pos);q.last=i;q.moves++;q.blocked=-1;
 if(q.via&&same(q.via,pos))delete q.via;
 if(!q.via&&same(pos,q.target)&&q.moves>=(q.switchAt||0))return win();
 if(q.help.length){
  const [a,b]=q.help.shift();
  if(a!==held||b!==i)q.help=solve(q).slice(0,q.help.length)
 }
 nextMove()
}
const x=i=>190+i*310;
function flag(shade){
 return line('M0 159V42','#a25c3c',18)+line('M0 159V42','#ffc66b',9)+
  path('M4 46C62 22 82 75 142 49L124 88L143 126C78 155 65 100 4 125Z',shade,'#963f64',5)+
  line('M14 55C59 42 74 74 119 67','#ffffff88',6)+
  use('star',61,83,.51,'fill="#fff380" stroke="#fffbe6" stroke-width="4"')+
  dot(0,43,13,'url(#hanoi-gold)','#ad593e',4)
}
function sample(t,pos){
 return box(-193,-71,386,142,25,'#fffdf4','#9973bf',4)+piles(pos).map((pile,i)=>
  at((i-1)*121,44,line('M0 -90V0M-52 0H52','#d89554',8)+pile.map((r,j)=>
   at(0,-9-j*17,ring(r,t.n,t.shade[r-1],true),.32)).join(''))).join('')
}
function draw(t){
 const {n,goal,shade,held,last,blocked,options}=t;
 const change=t.moves<t.switchAt;
 const dest=t.via||t.target;
 const stacks=options?piles(t.target):t.piles;
 let art=stacks.map((pile,i)=>{
  const here=change?i===t.firstFlag:dest.includes(i)&&(!t.via||i!==t.via[n-1]);
  const color=t.lv===15?colors[shade[dest.indexOf(i)]]?.[1]:'#ff5877';
  const key='p'+i,hit=box(-151,30,302,580,40,'transparent');
  let pole=(here?group('pulse',oval(0,519,137,37,'#ffed65','#eda735',5)+
   oval(0,519,122,27,'none',sky,6,'stroke-dasharray="9 15"'))+
   use('star',0,600,.41,'fill="url(#hanoi-gold)" stroke="#b6692e" stroke-width="7"')+flag(color):'')+
   oval(0,521,93,20,'#a8542d44')+box(-19,163,38,361,17,'url(#hanoi-stick)','#a25c3c',5)+
   dot(0,170,30,here?'url(#hanoi-gold)':'url(#hanoi-wood)','#ad603e',5)+oval(-9,159,10,7,'#fffae0');
  if(change&&goal===i)pole+=group('pulse',flag('#9c88ea'));
  if(blocked===i)pole+=dot(0,307,56,sky,'#e75474',10)+line('M-34 273L34 341','#e75474',12);
  pole+=hit;
  let body=options?pole:action('hanoi-'+key,pole,(i+1)+'ばんの ぼう');
  body+=pile.map((r,j)=>{
   const top=j===pile.length-1,up=held===i&&top;
   const dy=Math.min(68,255/(n-1)),y=490-j*dy-(up?47:0);
   const piece=(up?oval(0,-6,142,54,'#fff79ad9'):'')+
    group(locked?'mark':last===i&&top?'ronriIn':'',ring(r,n,shade[r-1]));
   return at(0,y,options?piece:action('hanoi-'+(top?'t'+i:'b'+i),piece,r+'ばんの わっか'))
  }).join('');
  return at(x(i),0,group(t.hint?.slice(1)===String(i)?'zuRetry':'',body))
 }).join('');
 if(options)return frame(art+at(500,615,question(0,0,.83,'#8e62b1')+line('M0 -39V-89M-15 -73L0 -89L15 -73','#8e62b1',8))+
  options.map((a,i)=>at(255+i*490,622,action('hanoi-a'+i,group(t.hint==='a'+i?'zuRetry':'',sample(t,a)),'ひとつ まえの かたち '+(i+1)))).join(''));
 if(t.via||t.lv===15)art+=at(500,654,sample(t,dest),.79);
 if(t.fork)art+=question(500,658,.76,'#8c59ab')+t.fork.map((a,i)=>at(301+i*398,654,sample(t,a),.79)).join('');
 if(change)art+=at(500,665,all(t.switchAt-t.moves,i=>dot((i-(t.switchAt-t.moves-1)/2)*35,0,13,'#ff5877',sky,3))+
  line('M110 0H155M141 -13L155 0L141 13','#9c62bd',8)+at(183,-33,flag('#9c88ea'),.38));
 if(t.help.length){
  const [a,b]=t.help[0],width=Math.abs(x(b)-x(a));
  if(held<0||held===a)art+=at(x(a),221,group('pulse',line(`M42 0H${width-42}m-20 -18l20 18l-20 18`,'#fff8bc',12)+
   line(`M42 0H${width-42}m-20 -18l20 18l-20 18`,'#dd8037',6)),1,a<b?0:180,'pointer-events="none" opacity="'+(.4+.15*t.guide)+'"')
 }
 return frame(art)
}
function hanoiBridge(t){
 if(!Array.isArray(t?.piles)||!Array.isArray(t.target)||!t.shade||!(t.n>1))return '';
 // 2色の旗に分けたときも、各棒のいちばん下の輪から跳ねる。
 const dy=Math.min(68,255/(t.n-1));
 const towers=t.piles.map((pile,i)=>{
  if(!t.target.includes(i)||!Array.isArray(pile)||!pile.length||!pile.every(r=>colors[t.shade[r-1]]))return '';
  const color=t.lv===15?colors[t.shade[pile[0]-1]][1]:'#ff5877';
  const pole=group('bridgeFlag swing',flag(color))+oval(0,521,93,20,'#a8542d44')+
   box(-19,163,38,361,17,'url(#hanoi-stick)','#a25c3c',5)+
   dot(0,170,30,'url(#hanoi-gold)','#ad603e',5)+oval(-9,159,10,7,'#fffae0');
  const rings=pile.map((r,j)=>at(0,490-j*dy,group('bridgeHop',ring(r,t.n,t.shade[r-1]),
   `style="--hop:-16px;--delay:${j*155}ms"`))).join('');
  const lights=group('bridgeFlash',sparkle(-100,139,1.9,'#ffab23')+sparkle(108,203,1.4)+
   sparkle(-129,306,1.3)+sparkle(131,391,1.6,'#ffab23'));
  return at(x(i),0,pole+rings+lights)
 }).join('');
 if(!towers)return '';
 const defs=background().match(/<defs>[\s\S]*?<\/defs>/)[0];
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+defs+frame(towers))
}
function preview(){
 return at(0,334,box(-166,-9,332,43,18,'#ffca76','#b56743',6)+box(-16,-256,32,254,13,'#ffdc80','#b56743',5)+
  all(3,i=>oval(0,-29-55*i,142-29*i,42,colors[3-i][1],colors[3-i][3],6)+oval(0,-42-55*i,125-29*i,22,colors[3-i][0])))
}
registerType('hanoi',{
 title:'わっかの とう',name:'わっかの塔',field:'#ded4ff',bar:'#8272d6',background,spec,generate,preview,draw,bridge:hanoiBridge,answer,
 action:a=>{if(!a.startsWith('hanoi-'))return false;answer(a.slice(6));return true},
 hint:(t,id)=>id,describe:t=>{
  // 共通ビーズの色番号は青が2、緑が3。
  const colors=piles(t.target).flat().map(r=>[null,0,1,3,2,4,5][t.shade[r-1]]);
  return {part:'strand',colors,color:colors[0]}
 }
});
