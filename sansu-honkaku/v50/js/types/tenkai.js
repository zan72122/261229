
// ラウンド2のモックの SVG 部品。参照先の ID は型ごとに分ける。
const background=()=>g(590,56,g(-500,0,`
<linearGradient id="tk-skies" x2="0" y2="1"><stop stop-color="#83dcfb"/><stop offset=".6" stop-color="#b4f1fc"/><stop offset="1" stop-color="#e1ffef"/></linearGradient><rect width="1180" height="720" x="-90" fill="url(#tk-skies)"/>
<defs>
    <linearGradient id="tk-gold" x2=".24" y2="1">
      <stop stop-color="#ffff99"/><stop offset=".52" stop-color="#ffe741"/><stop offset="1" stop-color="#ffb62b"/>
    </linearGradient>
    <linearGradient id="tk-moonlight" x2=".2" y2="1">
      <stop stop-color="#ffffd2"/><stop offset=".5" stop-color="#fff37d"/><stop offset="1" stop-color="#ffcb37"/>
    </linearGradient>
    <linearGradient id="tk-sunlight" x2=".1" y2="1">
      <stop stop-color="#ffd23a"/><stop offset=".56" stop-color="#ff942e"/><stop offset="1" stop-color="#ff692e"/>
    </linearGradient>
    <linearGradient id="tk-petal" x2=".16" y2="1">
      <stop stop-color="#ffe1f1"/><stop offset=".42" stop-color="#ff96c4"/><stop offset="1" stop-color="#ff5b93"/>
    </linearGradient>
    <linearGradient id="tk-sea" x2=".12" y2="1">
      <stop stop-color="#a1fff1"/><stop offset=".48" stop-color="#41e2fc"/><stop offset="1" stop-color="#2c9ef9"/>
    </linearGradient>
    <linearGradient id="tk-puff" x2="0" y2="1">
      <stop stop-color="#fff"/><stop offset=".64" stop-color="#f9ffff"/><stop offset="1" stop-color="#a0dfff"/>
    </linearGradient>
    <linearGradient id="tk-cloudbank" x2="0" y2="1">
      <stop stop-color="#fff"/><stop offset="1" stop-color="#d2f4ff"/>
    </linearGradient>
    <linearGradient id="tk-keyBlue" x2=".05" y2="1">
      <stop stop-color="#36d4ed"/><stop offset=".51" stop-color="#12b3e3"/><stop offset="1" stop-color="#1689df"/>
    </linearGradient>
    <radialGradient id="tk-aura">
      <stop stop-color="#fffed3"/><stop offset=".5" stop-color="#ffffae" stop-opacity=".8"/>
      <stop offset="1" stop-color="#fffe9a" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="tk-shadow">
      <stop stop-color="#2897b9" stop-opacity=".36"/><stop offset="1" stop-color="#22acbd" stop-opacity="0"/>
    </radialGradient>
    <path id="tk-glint" d="M0-15Q2-2 12 0Q2 2 0 15Q-2 2-12 0Q-2-2 0-15Z"/>
    <g id="tk-lights">
      <use href="#tk-glint" transform="translate(10 12) scale(.82)" fill="#ffed68"/>
      <use href="#tk-glint" transform="translate(24 22) scale(.49)" fill="#fff"/>
    </g>

    <!-- 白いふちの絵シール。六つの絵は展開図、立方体、問いの図で共用する。 -->
    <path id="tk-starShape" d="M-10-53Q0-74 10-53L23-28Q24-25 29-25L55-21Q78-18 61-1L41 18Q38 21 39 25L43 52Q46 73 26 63L4 51Q0 49-4 51L-26 63Q-46 73-43 52L-39 25Q-38 21-41 18L-61-1Q-78-18-55-21L-29-25Q-24-25-23-28Z"/>
    <g id="tk-star" transform="translate(0 -3)">
      <use href="#tk-starShape" y="2" fill="#fb9722" stroke="#fff" stroke-width="15"/>
      <use href="#tk-starShape" y="1" fill="url(#tk-gold)" stroke="#e98812" stroke-width="5"/>
      <path d="M-37 31L-39 50Q-41 65-28 58L-4 45Q0 43 4 45L28 58Q41 65 39 50L37 31Q35 55 25 46L6 35Q0 32-6 35L-26 46Q-37 52-37 31" fill="#ffad25"/>
      <path d="M-13-32L-3-51Q0-57 3-51M-51-10L-31-13" fill="none" stroke="#ffffe3" stroke-width="7"/>
      <circle cx="-23" cy="-14" r="3" fill="#ffffef"/>
    </g>
    <path id="tk-moonShape" d="M-4-64C-87-52-82 69 6 65Q50 62 65 20Q68 10 58 14C4 34-29-15 1-55Q9-65-4-64Z"/>
    <g id="tk-moon" transform="translate(-3 1)">
      <use href="#tk-moonShape" fill="#fff" stroke="#fff" stroke-width="15"/>
      <use href="#tk-moonShape" fill="url(#tk-moonlight)" stroke="#eda22c" stroke-width="5"/>
      <path d="M-47 28Q-14 74 40 45Q-13 84-47 28" fill="#ffb335"/>
      <path d="M-45-18Q-38-39-21-45M-47-6V-3" fill="none" stroke="#fff" stroke-width="7"/>
      <use href="#tk-glint" transform="translate(34 -32) scale(1.47)" fill="url(#tk-gold)" stroke="white" stroke-width="3"/>
      <use href="#tk-glint" x="64" y="-56" fill="white"/>
    </g>
    <path id="tk-flowerShape" d="M-25-43C-21-79 21-79 25-43C58-57 79-21 50 0C79 21 58 57 25 43C21 79-21 79-25 43C-58 57-79 21-50 0C-79-21-58-57-25-43Z"/>
    <g id="tk-flower">
      <use href="#tk-flowerShape" fill="white" stroke="white" stroke-width="16"/>
      <use href="#tk-flowerShape" fill="url(#tk-petal)" stroke="#da3974" stroke-width="5"/>
      <path d="M-25-43Q-24-39-20-34M25-43Q24-38 20-34M50 0H40M25 43L20 34M-25 43L-20 34M-50 0H-40" fill="none" stroke="#da3974" stroke-width="5"/>
      <path d="M-14-47Q-11-58 0-58M-51-25Q-48-34-38-34M-51 18Q-51 25-46 28" fill="none" stroke="#fff1f9" stroke-width="7"/>
      <circle cy="4" r="28" fill="#e2497d"/>
      <circle r="26" fill="url(#tk-gold)" stroke="#ec871d" stroke-width="4.5"/>
      <path d="M-15-5Q-12-14-3-15" stroke="#fffddd" stroke-width="6" fill="none"/>
    </g>
    <path id="tk-ray" d="M-8-54L-4-67Q0-74 4-67L8-54Q10-47 3-47H-3Q-10-47-8-54Z"/>
    <g id="tk-sunRays">
      <use href="#tk-ray"/><use href="#tk-ray" transform="rotate(45)"/>
      <use href="#tk-ray" transform="rotate(90)"/><use href="#tk-ray" transform="rotate(135)"/>
      <use href="#tk-ray" transform="rotate(180)"/><use href="#tk-ray" transform="rotate(225)"/>
      <use href="#tk-ray" transform="rotate(270)"/><use href="#tk-ray" transform="rotate(315)"/>
    </g>
    <g id="tk-sun">
      <use href="#tk-sunRays" fill="white" stroke="white" stroke-width="12"/>
      <circle r="45" fill="#fff"/>
      <use href="#tk-sunRays" fill="#ff852b" stroke="#eb5e24" stroke-width="4"/>
      <circle r="38.5" fill="url(#tk-sunlight)" stroke="#eb5e24" stroke-width="5"/>
      <path d="M-26-8Q-21-24-5-26" fill="none" stroke="#fff2bb" stroke-width="7"/>
      <circle cx="-27" cy="2" r="3.2" fill="#fff6c2"/>
    </g>
    <path id="tk-cloudShape" d="M-42 42C-83 41-83-17-43-18C-31-66 34-62 41-19C82-20 85 41 44 42Z"/>
    <g id="tk-cloud" transform="translate(0 4)">
      <use href="#tk-cloudShape" fill="white" stroke="white" stroke-width="16"/>
      <use href="#tk-cloudShape" fill="url(#tk-puff)" stroke="#6172cb" stroke-width="5"/>
      <path d="M-43-18Q-37-18-31-15M41-19Q34-19 30-16" fill="none" stroke="#6172cb" stroke-width="5"/>
      <path d="M-56 14Q-57 24-42 27H12M24 27H28" stroke="#b4e7ff" stroke-width="7" fill="none"/>
      <path d="M-29-22Q-20-40-4-40" fill="none" stroke="#d7f4ff" stroke-width="7"/>
    </g>
    <path id="tk-fishShape" d="M-68 1Q-65-21-37-32Q-32-52-7-52Q8-53 12-34Q28-27 40-11Q53-25 68-28Q79-30 74-18Q67 0 74 18Q79 30 68 28Q53 25 40 11Q27 29 6 35Q-5 54-25 48Q-30 46-30 35Q-61 28-68 8Z"/>
    <g id="tk-fish" transform="rotate(-8)">
      <use href="#tk-fishShape" fill="white" stroke="white" stroke-width="15"/>
      <use href="#tk-fishShape" fill="url(#tk-sea)" stroke="#136da9" stroke-width="5"/>
      <path d="M-37-32Q-8-41 12-34M-30 35Q-15 39 6 35M40-11Q37-1 40 11" stroke="#136da9" stroke-width="4" fill="none"/>
      <path d="M-21-30Q-5 2-21 32" fill="none" stroke="#e2fffc" stroke-width="8"/>
      <path d="M-6 0Q6-16 19-11Q27-6 16 1Q24 10 13 13Q1 13-6 0Z" fill="#90f8ef" stroke="#157fbd" stroke-width="4"/>
      <circle cx="-40" cy="-4" r="5.7" fill="#144c7e"/>
      <path d="M-51-18L-43-22" stroke="white" stroke-width="5"/>
    </g>

    <filter id="tk-soft"><feGaussianBlur stdDeviation="7"/></filter>
    <g id="tk-paperShape"></g>
    <g id="tk-glow" fill="none">
      <rect x="-105" y="-105" width="210" height="210" rx="34" stroke="#fff374" stroke-width="33" opacity=".38"/>
      <rect x="-104" y="-104" width="208" height="208" rx="32" stroke="#ffff98" stroke-width="21" opacity=".8"/>
    </g>
    <g id="tk-focus">
      <rect x="-102" y="-102" width="204" height="204" rx="31" stroke="#fff" stroke-width="13" fill="none"/>
      <rect x="-102" y="-102" width="204" height="204" rx="31" stroke="#ffdc20" stroke-width="8" fill="none"/>
    </g>
    <g id="tk-foldedFocus" fill="none">
      <rect x="-94" y="-94" width="188" height="188" rx="24" stroke="white" stroke-width="10"/>
      <rect x="-94" y="-94" width="188" height="188" rx="24" stroke="#ffdf20" stroke-width="6"/>
    </g>
    <g id="tk-sparkles" fill="#fff" stroke="#ffcf12" stroke-width="3">
      <g transform="translate(-88 -88) scale(1.38)">
        <use class="motion twinkle" href="#tk-glint"/>
      </g>
      <g transform="translate(89 85) scale(1.45)">
        <use class="motion twinkle late" href="#tk-glint"/>
      </g>
      <g transform="translate(71 65) scale(.73)">
        <use class="motion twinkle" href="#tk-glint"/>
      </g>
      <g transform="translate(91 -89) scale(.82)">
        <use class="motion twinkle late" href="#tk-glint"/>
      </g>
      <g transform="translate(-90 89) scale(.75)">
        <use class="motion twinkle" href="#tk-glint"/>
      </g>
    </g>
    <g id="tk-surface" fill="none">
      <rect x="-93" y="-94" width="186" height="181" rx="23" stroke="white" opacity=".39" stroke-width="3"/>
      <path d="M-85-61V-68Q-85-85-67-85H-32" stroke="#fff" opacity=".8" stroke-width="8"/>
      <circle cx="-17" cy="-85" r="4" fill="white" opacity=".78"/>
      <path d="M60 77H69Q83 77 83 61" stroke="#fff" stroke-width="6" opacity=".25"/>
    </g>
    <g id="tk-plane" stroke="#479ddd" stroke-width="3.4">
      <path d="M-24 3L-14 41L11 15L67-45Z" fill="#6cc4ff"/>
      <path d="M-14 41L-5 10L67-45Z" fill="#4fa2e8"/>
      <path d="M-63-15L67-45L-24 3Z" fill="white"/>
      <path d="M-5 10L67-45L34 29Z" fill="url(#tk-cloudbank)"/>
      <path d="M9 9L46-21" fill="none" stroke="white" stroke-width="5"/>
    </g>
    <path id="tk-littleCloud" d="M-68 16C-97 15-88-19-62-17Q-48-47-19-34C6-70 60-49 60-15C90-19 98 16 71 16Z" fill="url(#tk-cloudbank)"/>
    <g id="tk-arrow" fill="none">
      <path d="M-30 0H30M-17-13L-31 0L-17 13M17-13L31 0L17 13"/>
    </g>
  </defs>

  <!-- 紙ひこうきの空 -->
  <g id="tk-sky" aria-hidden="true">
    <g opacity=".75">
      <use href="#tk-littleCloud" transform="translate(1 77) scale(1.33)"/>
      <use href="#tk-littleCloud" transform="translate(1006 208) scale(1.03)"/>
      <use href="#tk-littleCloud" transform="translate(-190 404) scale(1.45)"/>
      <use href="#tk-littleCloud" transform="translate(1190 89) scale(1.7)"/>
    </g>
    <path fill="#f7ffff" opacity=".56" d="M-1400 453H-120Q-46 437 6 493Q62 475 100 530Q166 536 178 596Q245 569 301 657Q409 609 493 682Q546 600 625 626Q661 558 730 587Q739 514 810 520Q849 450 927 487Q956 432 1068 449H2400V950H-1400Z"/>
    <path fill="url(#tk-cloudbank)" stroke="#fff" stroke-width="8" d="M-1400 542H-65Q5 517 31 578Q105 569 119 647Q193 600 252 678Q283 665 322 702Q404 657 453 714Q536 654 615 699Q653 643 709 656Q743 574 821 597Q884 528 944 574Q962 503 1055 524H2400V980H-1400Z"/>
    <g fill="white" opacity=".83">
      <use href="#tk-glint" transform="translate(221 95) scale(.95)"/>
      <use href="#tk-glint" transform="translate(59 246) scale(.7)"/>
      <use href="#tk-glint" transform="translate(949 73) scale(.85)"/>
      <use href="#tk-glint" transform="translate(964 400) scale(.75)"/>
      <use href="#tk-glint" transform="translate(188 552) scale(1.14)"/>
      <use href="#tk-glint" transform="translate(630 569) scale(.84)"/>
      <use href="#tk-glint" transform="translate(740 506) scale(.5)"/>
      <circle cx="40" cy="144" r="4"/><circle cx="205" cy="215" r="5"/>
      <circle cx="525" cy="62" r="5"/><circle cx="559" cy="197" r="4"/>
      <circle cx="934" cy="121" r="4"/><circle cx="951" cy="315" r="5"/>
      <circle cx="69" cy="503" r="5"/><circle cx="148" cy="583" r="4"/>
      <circle cx="600" cy="512" r="5"/><circle cx="839" cy="494" r="4"/>
    </g>
    <g transform="translate(110 105) scale(.73)">
      <path d="M-281 78C-164 49-114 100-96 57C-82 23-140 23-131 55C-124 81-91 68-44 29"
        fill="none" stroke="white" stroke-width="4.4" stroke-dasharray="10 11"/>
      <use href="#tk-plane" transform="rotate(-5) scale(.88)"/>
    </g>
  </g>
`),764/720);
const use=(id,attrs="")=>`<use href="#tk-${id}" ${attrs}/>`;
import {registerType,seq,repeat,range,shuffle,pick,locked,q,state,wrong,nextMove,win,action,
 g,box,dot,group,line,path,question,keyCap,sky,sun,apple,orange,spark,tween,$} from '../core.js';

// 各2桁が行・列。右の6桁は各面の向かいの添字。先頭は F U D L R Bk、次は A B C D E G。
export const nets=[
 ['110121101213','521430'],['000111122223','345012'],
 ['000102112131','240513'],['000102121314','240513'],['000111121321','354021'],
 ['000111121322','354021'],['000111121323','354021'],['000111122131','345012'],
 ['000111212231','435102'],['000111213132','534120'],['011011121322','534120']
];
const ids=range(0,5),neg=a=>a.map(x=>-x);
const add=(a,b,s=1)=>a.map((v,i)=>v+s*b[i]);
const mul=(a,s)=>a.map(x=>x*s);
const product=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const right=[1,0,0],down=[0,1,0],front=[0,0,1];
const same=(a,b)=>product(a,b)>.999;
function normalise(cells){
 const minX=Math.min(...cells.map(a=>a[0])),minY=Math.min(...cells.map(a=>a[1]));
 return cells.map(([x,y])=>[x-minX,y-minY])
}
function layout(index,turn){
 const [code,key]=nets[index];
 let cells=ids.map(i=>[+code[2*i+1],+code[2*i]]);
 for(let j=0;j<turn;j++)cells=normalise(cells.map(([x,y])=>[-y,x]));
 const root=ids.find(i=>cells.filter(([x,y])=>Math.abs(cells[i][0]-x)+Math.abs(cells[i][1]-y)===1).length>=2);
 const tree=[{i:root}];
 for(const p of tree){
  for(const i of ids){
   const dx=cells[i][0]-cells[p.i][0],dy=cells[i][1]-cells[p.i][1];
   if(Math.abs(dx)+Math.abs(dy)===1&&!tree.some(v=>v.i===i))tree.push({i,parent:p.i,dx,dy})
  }
 }
 const net={index,cells,tree};
 const frames=fold(net);
 const opposite=frames.map(a=>frames.findIndex(b=>same(neg(a.n),b.n)));
 if(tree.length!==6||opposite.join('')!==key)throw Error('展開図の向かいを確認してください');
 return {...net,opposite,frames}
}
// 各ヒンジを親のローカル座標で回す。端点を共有するので途中の角度でも紙は切れない。
export function fold(net,amount=1,partial=false){
 const frames=[];
 const leaves=partial?net.tree.filter(p=>!net.tree.some(v=>v.parent===p.i)).slice(-2):[];
 net.tree.forEach(({i,parent,dx,dy},j)=>{
  if(!j){frames[i]={o:[0,0,0],u:right,v:down,n:front};return}
  const {o,u,v,n}=frames[parent];
  const turn=partial?(leaves.includes(net.tree[j])?.4:0):amount;
  const c=turn===1?0:Math.cos(Math.PI*turn/2),s=Math.sin(Math.PI*turn/2);
  const axis=add(mul(u,dx),v,dy),bent=add(mul(axis,c),n,-s);
  frames[i]={o:add(o,add(axis,bent),.5),u:dx?add(mul(u,c),n,-dx*s):u,
   v:dy?add(mul(v,c),n,-dy*s):v,n:add(mul(n,c),axis,s)}
 });
 return frames
}
const directions=({u,v})=>[neg(v),u,v,neg(u)];
const modes=['cross','rotate','stairs','similar','double','hidden','direction','same','back','strip',
 'compare','neighbor','up','half','bottom','match','reverse','adjacent','invariant','all'];
function spec(lv,st){
 return {lv,st,mode:modes[lv-1],types:lv<=2?1:lv<=5?2:lv<=9?5:11,
  dim:5-st,variants:lv<=3?6:lv<10?7:8,compare:[8,11,17].includes(lv),
  count:lv===16?6:lv===20?3:lv===5||lv===12?2:1}
}
// 2枚が同じ立方体を作るかを、反転を含まない24通りの回転で絵の上方向まで照合する。
function rotations(){
 const axes=[right,down,front,...[right,down,front].map(neg)],out=[];
 for(const a of axes)for(const b of axes)if(!product(a,b)){
  const c=cross(a,b);
  out.push(([x,y,z])=>add(add(mul(a,x),b,y),c,z))
 }
 return out
}
const turns=rotations();
function up(net,i){return directions(net.frames[i])[net.spin[i]]}
function repaint(src,dst){
 const rotate=pick(turns);
 dst.pic=[];dst.spin=[];dst.oriented=src.oriented;
 for(const i of ids){
  const j=dst.frames.findIndex(f=>same(f.n,rotate(src.frames[i].n)));
  dst.pic[j]=src.pic[i];
  dst.spin[j]=directions(dst.frames[j]).findIndex(a=>same(a,rotate(up(src,i))))
 }
 return dst
}
function equivalent(a,b,visible=ids){
 return turns.some(rot=>visible.every(i=>{
  const j=b.pic.indexOf(a.pic[i]);
  return same(rot(a.frames[i].n),b.frames[j].n)&&same(rot(up(a,i)),up(b,j))
 }))
}
function pairs(net){
 return ids.filter(i=>i<net.opposite[i]).map(i=>[i,net.opposite[i]])
}
function cubeCorner(net,i){
 const {n,u,v}=net.frames[i],lookup=a=>net.frames.findIndex(f=>same(f.n,a));
 // 天面・手前・右側面。天面から見て手前は下方向。
 return [i,lookup(v),lookup(u)]
}
function generate(cfg){
 const {lv,st,types,count}=cfg;
 // 4面の帯に上下1面ずつを付ける。9番は帯の両端の付け足し同士が5辺離れる。
 const index=lv<=2?0:lv===3?1:lv===10?pick([2,9,10]):lv===20?9:pick(range(0,types-1));
 const turn=lv===1?0:lv===2?pick([1,2,3]):lv===3&&st===1?0:pick([0,1,2,3]);
 const net=layout(index,turn);
 net.pic=lv<=3?ids.slice():shuffle(range(0,cfg.variants-1)).slice(0,6);
 net.spin=ids.map(()=>lv>=7?pick(range(0,3)):0);
 net.oriented=lv>=7;
 const t={...cfg,net,step:0,color:pick(ids)};
 let ask=shuffle(pairs(net)).map(a=>pick(a));
 if(lv===10||lv===20){
  const distance=i=>net.cells[i].reduce((s,x,j)=>s+Math.abs(x-net.cells[net.opposite[i]][j]),0);
  ask.sort((a,b)=>distance(b)-distance(a))
 }
 if(lv===16)ask=shuffle(ids);
 t.asks=ask.slice(0,count);
 t.answers=t.asks.map(i=>lv===16?i:net.opposite[i]);
 const first=t.asks[0],opposite=net.opposite[first];
 if(lv===4){
  net.tints=[];
  pairs(net).forEach(([i,j],k)=>{net.tints[i]=k*2;net.tints[j]=k*2+1})
 }
 if(lv===6)t.hidden=shuffle(ids.filter(i=>i!==first&&i!==opposite)).slice(0,1+Math.floor(st/2));
 if(lv===7||lv===13){
  // 後ろへ回り、手前の面の上辺を上のまま保つ。
  const {u,v}=net.frames[first];
  t.orientation=[neg(v),neg(u),v,u].findIndex(a=>same(a,up(net,opposite)));
  t.arrows=shuffle([t.orientation,...shuffle(range(0,3).filter(i=>i!==t.orientation)).slice(0,lv===7?1+Math.floor((st-1)/2):3)])
 }
 if(lv===12){
  t.asks[1]=first;
  t.answers[1]=cubeCorner(net,first)[1]
 }
 if(cfg.compare){
  t.corner=cubeCorner(net,first);
  const shape=pick(range(0,types-1).filter(i=>i!==index));
  const correct=repaint(net,layout(shape,pick(range(0,3))));
  const other=structuredClone(correct);
  const a=other.pic.indexOf(net.pic[first]),b=lv===8?pick(ids.filter(i=>i!==a&&i!==other.opposite[a])):other.opposite[a];
  [other.pic[a],other.pic[b]]=[other.pic[b],other.pic[a]];
  t.boards=shuffle([correct,other]);
  const matches=t.boards.map(v=>equivalent(net,v,lv===17?t.corner:ids));
  if(matches.filter(Boolean).length!==1)throw Error('立方体の照合を確認してください');
  t.answers=[matches.indexOf(true)]
 }
 if(lv===18||lv===19){
  const ref=t.ref=repaint(net,layout(lv===18?index:pick(ids.filter(i=>i!==index)),pick(range(0,3))));
  t.given=ref.pic.indexOf(net.pic[first]);
  if(lv===18){
   // 同じ紙の折り方だけでは隣接は変化しない。絵の配置が違う2例を比較。
   const j=ref.opposite[t.given],k=pick(ids.filter(i=>i!==t.given&&i!==j));
   [ref.pic[j],ref.pic[k]]=[ref.pic[k],ref.pic[j]];
   t.answers=[opposite]
  }
 }
 t.hints=t.answers.map((correct,j)=>shuffle(ids.filter(i=>i!==correct&&i!==t.asks[j])).slice(0,t.dim));
 return t
}
const names=['ほし','つき','はな','たいよう','くも','さかな','りんご','みかん'];
const icons=['star','moon','flower','sun','cloud','fish'];
const hues=['#fa585c','#258ffa','#21cc76','#ffce2f','#ac67ee','#ff8b37','#71daca','#fc8bbc'];
const similar=['#fb809b','#ff687d','#6fb4ff','#80c6ff','#91d16a','#a3ea7b'];
function tile(net,i,lit=false,hidden=false,angle=null){
 const id=net.pic[i],paint=net.tints?similar[net.tints[i]]:hues[id];
 const icon=id<6?use(icons[id]):g(0,0,id===6?apple(0,true):orange(0,true),1.4);
 const face=box(-100,-100,200,200,25,'#26548e',sky,10)+box(-98,-98,196,189,24,hidden?'#ecffff':paint,'#274e904d',5);
 const picture=hidden?question(0,0,1.65,'#4288ac'):use('surface')+
  g(0,0,icon+(net.oriented?path('M-13 -77L0 -94L13 -77Z','#354271',sky,4):''),.92,(angle??net.spin[i])*90);
 return face+picture+(lit?use('focus')+group('pulse',use('sparkles')):'')
}
// 折る途中も奥行きで描画順を並べ、共有辺がずれないように面ごとに正射影する。
function project(net,amount,sizeX,sizeY,partial=false){
 const frames=fold(net,amount,partial),yaw=-.64*amount,tilt=-.48*amount;
 function view([x,y,z]){
  const a=x*Math.cos(yaw)+z*Math.sin(yaw),b=z*Math.cos(yaw)-x*Math.sin(yaw);
  return [a,y*Math.cos(tilt)-b*Math.sin(tilt),b*Math.cos(tilt)+y*Math.sin(tilt)]
 }
 const bounds=[Infinity,Infinity,-Infinity,-Infinity];
 const faces=frames.map(({o,u,v,n},i)=>{
  const [x,y,z]=view(o),[a,b]=view(u),[c,d]=view(v);
  const w=(Math.abs(a)+Math.abs(c))/2,h=(Math.abs(b)+Math.abs(d))/2;
  bounds[0]=Math.min(bounds[0],x-w);bounds[1]=Math.min(bounds[1],y-h);
  bounds[2]=Math.max(bounds[2],x+w);bounds[3]=Math.max(bounds[3],y+h);
  return {i,x,y,z,a,b,c,d,front:view(n)[2]}
 });
 const [x,y,w,h]=bounds,k=Math.min(sizeX/(w-x),sizeY/(h-y),220+72*amount),s=k/210;
 return faces.sort((a,b)=>a.z-b.z).map(f=>{
  const {a,b,c,d,x:u,y:v}=f;
  return {...f,matrix:`matrix(${[s*a,s*b,s*c,s*d,k*(u-(w+x)/2),k*(v-(h+y)/2)].join(' ')})`}
 })
}
function drawNet(net,x,y,w,h,t,interactive=false,ref=false){
 const j=Math.min(t.step,t.asks.length-1),ask=t.asks[j];
 const outlined=!t.compare&&![15,16].includes(t.lv);
 const partial=t.lv===14&&!locked;
 const faces=project(net,partial?.26:0,w,h,partial);
 const tiles=faces.map(({i,matrix})=>{
  const prompt=ref?i===t.given:outlined&&i===ask;
  const solved=t.compare?i===ask||i===net.opposite[ask]:t.answers.includes(i);
  const lit=prompt||locked&&solved||t.lv===5&&t.asks.includes(i);
  const dim=interactive&&!locked&&!prompt&&t.hints[j]?.includes(i)&&!lit;
  const hidden=interactive&&!locked&&t.hidden?.includes(i);
  let a=tile(net,i,lit,hidden);
  if(t.lv===5&&i===ask)a+=g(0,-77,path('M-23 -13H23L0 15Z','#f99b17',sky,6));
  if(dim)a+=box(-94,-94,188,188,24,'#ecffff70');
  if(t.lv===18&&ref&&i===net.opposite[t.given])a+=use('focus');
  if(interactive&&(!prompt||t.lv===16)&&!locked&&!t.chooseAngle){
   a=action('tk-'+i,group(t.hint===i?'zuRetry':'',a)+box(-103,-103,206,206,20,'transparent'),
    hidden?'かくれた めん':names[net.pic[i]])
  }
  return `<g transform="${matrix}" data-face="${i}">${a}</g>`
 }).join('');
 return g(x,y,tiles,1,0,interactive?'id="tk-live"':'')
}
function cube(net,i,hidden=-1){
 const [top,f,r]=cubeCorner(net,i);
 const {u,v,n}=net.frames[top];
 function plane(j,axes,matrix){
  const angle=axes.findIndex(a=>same(a,up(net,j)));
  return `<g transform="matrix(${matrix})">${tile(net,j,false,j===hidden,angle)}</g>`
 }
 return plane(top,[neg(v),u,v,neg(u)],'.73 .36 -.53 .48 0 -83')+
  plane(f,[n,u,neg(n),neg(u)],'.73 .36 0 .90 -53 55')+
  plane(r,[n,neg(v),neg(n),v],'.53 -.48 0 .90 73 43')
}
function diagram(t,j){
 const i=t.asks[j],net=t.net;
 const showAnswer=locked||t.chooseAngle;
 const first=tile(net,i),op=tile(net,net.opposite[i],false,!showAnswer);
 const ask=t.lv===9?`<g transform="scale(-1 1)">${first}</g>`:first;
 return g(0,0,box(-155,-83,310,166,32,'#f2ffffa8',sky,4)+
  g(-88,0,ask,.52)+g(88,0,op,.52)+use('arrow','stroke="#287fb2" stroke-width="8"'))
}
function draw(t){
 const {net,asks,lv,step}=t,j=Math.min(step,asks.length-1),ask=asks[j];
 const progress=asks.length>1?repeat(asks.length,i=>dot(590+(i-(asks.length-1)/2)*28,776,9,i<step?'#21b990':i===step?sun:sky,'#2485aa',2)):'';
 if(t.compare&&!locked){
  const source=lv===17?g(590,235,cube(net,ask),.87):drawNet(net,590,231,610,308,t);
  const pickers=t.boards.map((b,i)=>{
   const art=keyCap(0,0,509,333,drawNet(b,0,0,450,282,t),false,'#ffffffcf','#5db5df');
   return g(311+i*558,602,action('tk-'+i,group(i===t.hint?'zuRetry':'',art),'てんかいず '+(i+1)))
  }).join('');
  // 初期ステップでは照合する絵の順に補助を置く。回転しても位置は絵に追従する。
  const refs=lv===17?t.corner:ids;
  const help=repeat(Math.min(t.dim,refs.length),k=>g(108,140+k*70,tile(net,refs[k]),.27));
  return source+help+g(590,406,line('M-19 -8L0 9L19 -8','#127ea5',9))+pickers
 }
 if(t.chooseAngle&&!locked){
  return drawNet(net,590,280,650,397,t)+g(150,290,diagram(t,j),.8)+
   g(966,286,use('arrow','stroke="#277e9d" stroke-width="8"'),1.2,90)+
   t.arrows.map((v,i)=>g(590+(i-(t.arrows.length-1)/2)*231,645,action('tk-'+i,
    group(t.hint===i?'zuRetry':'',tile(net,t.answers[j],false,false,v)),'もようの むき '+(i+1)),.91)).join('')
 }
 let side='';
 if(lv===15||lv===16||lv===12&&j===1){
  const hidden=lv===16?ask:lv===12?t.answers[j]:-1;
  side=g(202,378,cube(net,ask,locked?-1:hidden),1.06);
  if(lv===15)side+=g(205,626,question(0,0,.82,'#1c7cb3')+line('M-42 -41L0 -23L42 -41','#2588af',6))
 }else if(t.ref){
  side=drawNet(t.ref,218,327,378,410,t,false,true)+g(213,613,diagram(t,j),.91)
 }else side=g(203,389,diagram(t,j),1.03);
 if(t.lv===7||t.lv===13)side+=g(199,515,line('M0 23V-19M-15 -3L0 -19L15 -3','#247eaf',8));
 const main=drawNet(net,781,414,730,631,t,true);
 return progress+side+main
}
function celebrate(){
 const live=$('#tk-live');
 if(!live)return;
 const nodes=Array.from(live.children).sort((a,b)=>+a.dataset.face- +b.dataset.face);
 const update=f=>{
  const amount=f*f*(3-2*f);
  for(const {i,matrix,front} of project(q.net,amount,730,631)){
   const node=nodes[i];
   node.setAttribute('transform',matrix);
   node.setAttribute('visibility',front<.006?'hidden':'visible');
   live.appendChild(node)
  }
 };
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)update(1);
 else tween(715,update,()=>{})
}
function answer(i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(q.chooseAngle){
  if(q.arrows[i]!==q.orientation)return wrong(i);
  q.chooseAngle=false
 }else{
  if(i!==q.answers[q.step])return wrong(i);
  if(q.arrows){q.chooseAngle=true;nextMove();return}
 }
 if(++q.step===q.answers.length)return win();
 nextMove()
}
function preview(){
 return g(0,215,repeat(6,i=>{
  const x=+nets[0][0][2*i+1],y=+nets[0][0][2*i];
  return g((x-1.5)*86,(y-1)*86,box(-41,-41,82,82,14,hues[i],sky,4)+
   (i===0?path('M-15 -8H-6L0 -21L7 -8H20L10 3L13 18L0 11L-14 18L-10 3Z',sun,sky,4):spark(0,0,24)))
 }))
}
function bridge(t){
 // 照合問題では、正解として選んだ方の紙の形・絵・向きを引き継ぐ。
 const net=t?.compare?t.boards?.[t.answers?.[0]]:t?.net;
 if(net?.tree?.length!==6||net.pic?.length!==6||net.spin?.length!==6||
  !ids.every(i=>net.tree[i]&&hues[net.pic[i]]&&Number.isInteger(net.spin[i])))return '';
 // 本編と同じヒンジで折る。投影行列は原点基準、各面のポップはその内側で行う。
 const frames=seq(9,j=>{
  const f=j/8,amount=f*f*(3-2*f);
  return project(net,amount,730,631).map(({i,matrix,front})=>{
   const values=matrix.slice(7,-1).split(' ').map(Number);
   values[4]+=(781-590)*(1-amount);
   return {i,values,front}
  })
 });
 const faces=frames.at(-1).map(({i})=>{
  const order=net.tree.findIndex(p=>p.i===i);
  const motion=frames.map((list,j)=>{
   const {values,front}=list.find(f=>f.i===i);
   return `--f${j}:${values.join(',')};--v${j}:${+(front>=.006)}`
  }).join(';');
  return group('bridgeFold',group('bridgePop',tile(net,i),`style="--delay:${order*65}ms"`),`style="${motion}"`)
 }).join('');
 const shine=g(787,270,group('bridgeFlash',spark(0,0,49)+spark(36,-37,19,sun)));
 const defs=background().match(/<defs>[\s\S]*?<\/defs>/)[0];
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+defs+g(590,414,group('bridgeCopy',faces))+shine)
}
registerType('tenkai',{
 title:'てんかいず',name:'展開図',spec,generate,preview,draw,bridge,answer,background,field:'#9ce7fb',bar:'#1499d1',
 action:a=>{if(!a.startsWith('tk-'))return false;answer(+a.slice(3));return true},
 hint:(t,i)=>i,celebrate,points:[[481,429],[1050,368]],describe:t=>({part:'gem',number:3,color:t.color})
});
