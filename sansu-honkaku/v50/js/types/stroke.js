import {registerType,seq,many,pick,shuffle,range,q,locked,state,wrong,win,nextMove,action,
 g as at,rect,dot,line,path,group,numeral} from '../core.js';

// 種モックの絵を共通バー下の 1000×720 座標に置く。
const frame=art=>at(590,56,at(-500,0,art),764/720);
const use=(id,fill,stroke='none',sw=0)=>`<use href="#stroke-${id}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const glint=(x,y,s=1,color='white')=>at(x,y,`<g class="pulse">${use('glint',color)}</g>`,s);
const star=(x,y,s=1)=>at(x,y,use('star','url(#stroke-gold)','#dc8422',4)+path('M-13 -17L-5 -32','none','#fffbc2',6),s);
const grad=(id,...stops)=>`<linearGradient id="stroke-${id}" x2="0" y2="1">${stops.map((c,i)=>`<stop offset="${i/(stops.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const defs=`<defs>
<linearGradient id="stroke-gold" x2="0" y2="1"><stop stop-color="#fff78c"/><stop offset=".47" stop-color="#ffdb3b"/><stop offset="1" stop-color="#ffad22"/></linearGradient>
<path id="stroke-star" d="M-7 -42Q0 -56 8 -42L18 -22 40 -19Q56 -17 44 -4L28 11 32 34Q34 50 19 42L0 32 -20 42Q-35 50 -32 34L-28 11 -44 -4Q-56 -17 -40 -19L-18 -22Z"/>
<path id="stroke-glint" d="M0 -21Q3 -3 17 0Q3 3 0 21Q-3 3 -17 0Q-3 -3 0 -21Z"/>
`+grad('blue','#94d9ff','#d7f8fc','#fff4cf')+
  grad('pearl','#f5fdff','#afddff')+grad('bead','#ffd1dd','#ff6388');
function sky(){
  const cloud=(x,y,s)=>at(x,y,path('M-160 54Q-155 8 -94 9Q-66 -63 -8 -9Q46 -40 81 13Q144 -11 160 54Z','#ffffffad'),s);
  return rect(-800,-300,2600,1300,0,'url(#stroke-blue)')+
    cloud(42,63,1.17)+cloud(1022,111,1.32)+cloud(805,43,.61)+
    many(42,i=>dot(-65+(i*237)%1151,(i*79)%680,1.4+i%3,'#ffffff92'))+
    path('M-450 681Q-322 568 -176 637Q-55 544 16 611Q111 545 185 628Q259 614 313 665Q419 615 502 671Q642 587 765 657Q878 540 1002 607Q1065 533 1255 624L1450 901H-450Z','#fff9f1')+
    path('M-250 712Q-42 628 50 675Q103 600 202 677Q299 629 404 707Q476 663 544 696Q622 632 710 693Q799 607 897 654Q1004 610 1180 701V930H-250Z','#ffdfda')+
    [[69,239,1],[166,68,.7],[775,126,.75],[949,392,.82],[351,565,.7],[717,647,.75],[574,60,.7],[100,562,.9]].map(([x,y,s])=>glint(x,y,s)).join('');
}
const background=()=>frame(defs+'</defs>'+sky());
function tap(t,id,art,label){
 return action('stroke-'+id,group(t.hint===id?'zuRetry':'',art),label)
}
function handle(act){
 if(!act.startsWith('stroke-'))return false;
 answer(act.slice(7));return true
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
function link(p,a,b){
  return p.edges.findIndex(([u,v])=>(a===u&&b===v)||(a===v&&b===u));
}
function follow(p,walk,v){
  if(!p.points[v])return false;
  if(walk.length){
    const u=walk.at(-1);
    if(link(p,u,v)<0||walk.some((b,i)=>i>0&&((walk[i-1]===u&&b===v)||(walk[i-1]===v&&b===u))))return false;
  }
  walk.push(v);
  return true;
}
function complete(p,walk){
  if(walk.length!==p.edges.length+1)return false;
  const used=new Set(walk.slice(1).map((b,i)=>link(p,walk[i],b)));
  return !used.has(-1)&&used.size===p.edges.length;
}

const modes=['trail','loop','petals','starts','branch','bridge','house','possible','star','twoBridges',
 'resume','repair','network','endpoints','lookAhead','parity','record','fork','visits','sevenBridges'];
function spec(lv,st){
 return {lv,st,mode:modes[lv-1],extra:st-1,judge:[8,16,20].includes(lv)}
}
const degrees=t=>t.points.map((_,v)=>t.edges.filter(e=>e.includes(v)).length);
// 奇数次数・連結性を先に検査し、実際に全辺を消費するオイラー路も求める。
export function solve(t){
 const degree=degrees(t),odd=degree.flatMap((n,i)=>n%2?[i]:[]);
 const start=t.start??odd[0]??degree.findIndex(Boolean);
 if(!degree[start]||odd.length&&(!odd.includes(start)||odd.length!==2))return null;
 const adj=t.points.map(()=>[]);
 t.edges.forEach(([a,b],i)=>{adj[a].push([b,i]);adj[b].push([a,i])});
 const seen=new Set([start]);
 for(const i of seen)for(const [j] of adj[i])seen.add(j);
 if(degree.some((d,i)=>d&&!seen.has(i)))return null;
 const stack=[start],used=new Set(),walk=[];
 while(stack.length){
  const next=adj[stack.at(-1)].pop();
  if(!next)walk.push(stack.pop());
  else if(!used.has(next[1])){used.add(next[1]);stack.push(next[0])}
 }
 walk.reverse();
 return complete(t,walk)?walk:null
}
const chain=a=>a.slice(1).map((b,i)=>[a[i],b]);
const cycle=(n,i=0)=>chain([...range(i,i+n-1),i]);
function polygon(n,cx=500,cy=322,rx=339,ry=244,angle=0){
 return seq(n,i=>{
  const a=angle+i*2*Math.PI/n;
  return [Math.round(cx+rx*Math.cos(a)),Math.round(cy+ry*Math.sin(a))]
 })
}
function graph({lv,st,extra},impossible){
 let points,edges;
 if(lv===1){
  points=seq(4+extra,i=>[102+i*796/(3+extra),i%2?pick([148,210]):pick([426,514])]);
  return {points,edges:chain(range(0,points.length-1))}
 }
 if(lv===2){
  points=polygon(4+extra,500,336,349,246,pick([0,.42]));
  return {points,edges:cycle(points.length)}
 }
 if(lv===3){
  const n=st+1;
  points=[[500,325],...polygon(n*2,500,325,352,248,Math.PI/n/2)];
  edges=seq(n,i=>chain([0,i*2+1,i*2+2,0])).flat();
  return {points,edges}
 }
 if([4,5,8,12,16,17].includes(lv)){
  points=polygon(8,500,319,349,246,Math.PI/8);
  edges=cycle(8);
  if(lv===5)edges.push([0,2],[2,5],[5,0]);
  else if(lv===12)edges.push([0,2],[4,6],[2,4]);
  else if(lv!==16||impossible||pick([true,false]))edges.push([0,pick([2,3,4])]);
  if(impossible)edges.push([5,7])
 }else if([6,15,18].includes(lv)){
  points=[...polygon(5,268,325,179,212),...polygon(5,732,325,179,212,Math.PI)];
  edges=[...cycle(5),[0,5],...cycle(5,5)];
  if(lv===15){
   points.push([278,277],[722,373]);
   edges.push(...chain([0,10,2,0]),...chain([5,11,7,5]))
  }
  if(lv===18){
   points.push([449,90],[551,560]);
   edges.push([10,0],[11,5])
  }
 }else if(lv===7||lv===11||lv===14||lv===19){
  points=[[261,554],[261,257],[500,75],[739,257],[739,554],[500,405]];
  edges=[...cycle(5),[1,3],[1,5],[5,4],[3,5],[5,0]];
  if(lv===19){
   points.push([98,320],[98,508],[902,320],[902,508]);
   edges.push(...chain([1,6,7,1]),...chain([3,8,9,3]))
  }
 }else if(lv===9){
  const n=4+extra;
  points=polygon(n*2,500,328,349,264,-Math.PI/2).map(([x,y],i)=>i%2?[500+(x-500)*.51,328+(y-328)*.51]:[x,y]);
  edges=[...cycle(n*2),...seq(n,i=>[2*i+1,(2*i+3)%(2*n)])];
  return {points,edges}
 }else if(lv===10||lv===13){
  points=[...polygon(5,186,333,123,164),...polygon(4,500,333,111,215),...polygon(5,814,333,123,164,Math.PI)];
  edges=[...cycle(5),...cycle(4,5),...cycle(5,9),[0,7],[7,5],[5,9]];
  if(lv===13){
   points[8][1]=152;points[6][1]=504;
   points.push([500,53],[374,83],[500,597],[626,568]);
   edges.push(...chain([8,14,15,8]),...chain([6,16,17,6]))
  }
 }else{
  // 七橋の平行な道に中継点を置き、同じ2点を押して別の橋を選ぶ曖昧さをなくす。
  points=[[385,325],[402,86],[402,564],[845,325],[152,190],[523,245],[152,460],[523,405]];
  edges=[...chain([1,4,0,5,1]),...chain([2,6,0,7,2]),[0,3],[1,3],[2,3]];
  if(!impossible){points.push([721,109]);edges.push([1,8],[8,3])}
 }
 // 線上に点を増やしても両端の次数は不変。修復候補は分割しない。
 for(let i=0;i<extra;i++){
  const length=([a,b])=>Math.hypot(points[a][0]-points[b][0],points[a][1]-points[b][1]);
  const long=edges.filter(([a,b],j)=>{
   if(lv===12&&j>=8&&j<=10)return false;
   const [x,y]=points[a].map((v,k)=>(v+points[b][k])/2);
   if(!points.every(([u,v])=>Math.hypot(x-u,y-v)>=79))return false;
   // 新しい点が別の線の上に見えないようにする。
   return edges.every(([u,v],k)=>{
    if(j===k)return true;
    const [ox,oy]=points[u],dx=points[v][0]-ox,dy=points[v][1]-oy;
    const r=Math.max(0,Math.min(1,((x-ox)*dx+(y-oy)*dy)/(dx*dx+dy*dy)));
    return Math.hypot(x-ox-r*dx,y-oy-r*dy)>44
   })
  }).sort((a,b)=>length(b)-length(a));
  const e=pick(long.filter(e=>length(e)>=length(long[0])*.92));
  const [a,b]=e,v=points.length;
  points.push(points[a].map((x,k)=>(x+points[b][k])/2));
  edges[edges.indexOf(e)]=[a,v];edges.push([v,b])
 }
 return {points,edges}
}
function generate(cfg){
 for(let i=0;i<10;i++){
  const {lv,st}=cfg,impossible=cfg.judge&&pick([true,false]);
  const t={...cfg,...graph(cfg,impossible),impossible,walk:[],prefix:[]};
  const flip=pick([true,false]),up=lv!==7&&pick([true,false]);
  t.points=t.points.map(([x,y])=>[flip?1000-x:x,up?650-y:y]);
  if(new Set(t.edges.map(([a,b])=>[Math.min(a,b),Math.max(a,b)].join())).size!==t.edges.length)continue;
  const odd=degrees(t).flatMap((d,v)=>d%2?[v]:[]);
  if([14,18].includes(lv))t.start=pick(odd);
  const walk=solve(t);
  if(impossible?walk||odd.length<4:!walk)continue;
  if(lv===11){
   t.prefix=walk.slice(0,4);t.walk=t.prefix.slice()
  }
  if(lv===12){
   const base=t.edges.filter((_,j)=>j!==10);
   if(solve({...t,edges:base})||solve({...t,edges:base.concat([[2,5]])}))continue;
   t.additions=shuffle([[2,4],[2,5]])
  }
  if(lv===14)t.end=walk.at(-1);
  if(lv===17){
   t.record=walk;
   const trap=t.edges.map((e,j)=>j===8?[1,5]:e);
   const shows=a=>complete({...t,edges:a},walk);
   if(shows(trap))continue;
   t.choices=shuffle([trap,t.edges])
  }
  if(lv===1||lv===4)t.glow=lv===1?odd:odd.concat(shuffle(range(1,7).filter(v=>!odd.includes(v))).slice(0,st));
  return t
 }
 throw Error('ひとふでの経路を確認してください')
}
function answer(id){
 if(locked)return;
 q.hint=null;state.session.touched=true;
 if(q.choices){
  if(!complete({...q,edges:q.choices[+id.slice(1)]},q.record))return wrong(id);
  delete q.choices;return nextMove()
 }
 if(q.additions){
  const edge=q.additions[+id.slice(1)];
  if(String(edge)!==String(q.edges[10]))return wrong(id);
  delete q.additions;return nextMove()
 }
 if(id==='no')return q.impossible?win():wrong(id);
 if(id==='reset'||id==='undo'){
  if(id==='reset')q.walk=q.prefix.slice();
  else if(q.walk.length>q.prefix.length)q.walk.pop();
  return nextMove()
 }
 const v=+id.slice(1);
 if(!q.walk.length&&q.start!=null&&q.start!==v||!follow(q,q.walk,v))return wrong(id);
 if(complete(q,q.walk)&&(q.end==null||v===q.end))return win();
 nextMove()
}
function picture(t,edges=t.edges,small=false){
 const {points,walk,lv}=t;
 const used=new Set(walk.slice(1).map((v,i)=>link(t,walk[i],v)));
 let art=edges.map(([a,b],i)=>{
  if(t.additions&&i===10)return '';
  const d='M'+points[a]+'L'+points[b],done=used.has(i);
  return line(d,'white',done?28:20)+line(d,done?'#cc4f6d':'#548fc4',done?21:12)+
   line(d,done?'#ff8294':'#97cff0',done?14:6)+(done?line(d,'#fff4a1',4):'')
 }).join('');
 if(t.additions)art+=t.additions.map(([a,b],i)=>{
  const x=(points[a][0]+points[b][0])/2,y=(points[a][1]+points[b][1])/2;
  return tap(t,'a'+i,line('M'+points[a]+'L'+points[b],'#b47139',9,'stroke-dasharray="10 13"')+
   dot(x,y,37,'#ffab38','#fff',5)+line(`M${x-15} ${y}h30M${x} ${y-15}v30`,'white',9),'せんを たす')
 }).join('');
 const ds=degrees(t);
 art+=points.map(([x,y],i)=>{
  const live=walk.at(-1)===i,done=walk.includes(i),glow=!walk.length&&(i===t.start||t.glow?.includes(i));
  const ring=live?'#f09d29':done?'#b9486b':'#316aa2';
  const ball=live?'url(#stroke-gold)':done?'url(#stroke-bead)':'url(#stroke-pearl)';
  const inner=t.record?numeral(i+1,0,0,small?1.5:.89,'#214e80'):live||done?star(0,0,.37):dot(0,1,11,'#508bca','#346fa7',2);
  let node=dot(0,0,39,'transparent')+((live||glow)?group('pulse',dot(0,0,39,'#fff58b','#ffb135',4)):'')+
   dot(0,4,small?42:28,ring,'white',5)+dot(0,0,small?41:27,ball,ring,4)+inner+line('M-18 -9Q-13 -17 -6 -18','white',4);
  if(i===t.end)node+=dot(0,0,36,'none','#ef647c',6,'stroke-dasharray="6 7"');
  if(lv===19||lv===16)node+=many(ds[i],j=>at(0,0,dot(0,-32,6,lv===19&&t.edges.filter((e,k)=>used.has(k)&&e.includes(i)).length>j?'#fa658a':'#fff6a5','#4c77a7',2),1,j*360/ds[i]));
  return at(x,y,small||t.additions?node:tap(t,'p'+i,node,'てん '+(i+1)))
 }).join('');
 return art
}
function draw(t){
 if(t.choices){
  const row=t.record.map((v,i)=>at(500+(i-(t.record.length-1)/2)*64,117,dot(0,0,29,'#fff','#4c77a7',4)+numeral(v+1,0,0,.88,'#214e80'))).join('');
  return frame(row+t.choices.map((e,i)=>at(252+i*496,419,tap(t,'a'+i,rect(-233,-194,466,388,39,'#f8fcff','#508bca',6)+
   at(-252,-162,picture(t,e,true),.5),'え '+(i+1)))).join(''))
 }
 const judge=t.judge?at(85,644,tap(t,'no',dot(0,6,47,'#aa405d')+dot(0,0,47,'#fb7490','white',5)+
  line('M-17 -17L17 17M17 -17L-17 17','white',12),'できない')):'';
 return frame(picture(t)+(t.additions?'':judge+controls(t,t.walk.length>t.prefix.length))+
  (t.impossible&&locked?many(t.points.length,i=>degrees(t)[i]%2?at(...t.points[i],group('mark',dot(0,0,36,'none','#fff159',7))):''):''))
}
function preview(){
 const points=[[0,198],[-145,92],[-145,290],[145,92],[145,290]];
 return line('M0 198L-145 92V290L145 92V290Z','#4389c6',23)+
  line('M0 198L-145 92V290L0 198','#ff7398',16)+points.map(([x,y],i)=>dot(x,y,30,i===0?'#ffc340':'white','#3472b5',6)).join('')
}
function bridge(t){
 if(!Array.isArray(t?.points)||!Array.isArray(t.edges)||!t.edges.length||
  !t.edges.every(e=>Array.isArray(e)&&e.length===2&&e.every(v=>t.points[v]?.length===2)))return '';
 const {points,edges}=t,walk=Array.isArray(t.walk)&&complete(t,t.walk)?t.walk:[];
 // 一筆で通れない問題では、辺の間を結ばずに各辺を順に照らす。
 const route=walk.length?chain(walk):edges,first=new Map();
 let length=0;
 const segments=route.map(([a,b])=>{
  const [x,y]=points[a],[u,v]=points[b],start=length,distance=Math.hypot(u-x,v-y);
  if(!first.has(a))first.set(a,start);
  length+=distance;
  if(!first.has(b))first.set(b,length);
  return {d:'M'+points[a]+'L'+points[b],start,distance}
 });
 if(!length)return '';
 const base=edges.map(([a,b])=>{
  const edge='M'+points[a]+'L'+points[b];
  return line(edge,'white',20)+line(edge,'#548fc4',12)+line(edge,'#97cff0',6)
 }).join('');
 const d='M'+walk.map(i=>points[i]).join('L');
 const trace=(c,w)=>line(d,c,w,'pathLength="1" class="bridgeStroke" style="--delay:0s"');
 const time=v=>Math.round(900*v/length);
 const ink=walk.length?trace('white',28)+trace('#cc4f6d',21)+trace('#ff8294',14)+trace('#fff4a1',4):
  segments.map(({d,start,distance})=>line(d,'#fff4a1',7,
   `pathLength="1" class="bridgeStroke" style="--delay:${time(start)}ms;--duration:${time(distance)}ms"`)).join('');
 // picture に頂点だけを描かせ、初めて通る距離に合わせて現す。記録問題の番号は付けない。
 const dots=picture({...t,walk,record:null,additions:null,hint:null},[]).replace(
  /<g role="button" [^>]*data-act="stroke-p(\d+)"[^>]*>/g,(_,v)=>{
   return `<g class="bridgePop" style="--delay:${time(first.get(+v)??0)}ms">`
  });
 const [x,y]=points[route.at(-1)[1]];
 const light=at(x,Math.max(-6,y-74),group('bridgeFlash',star(0,0,.67)));
 return group('bridgeTrack',rect(0,0,1180,820,0,'#ffefacc4')+defs+'</defs>'+
  frame(group('bridgePen',base+ink+dots+light)))
}
registerType('stroke',{
 title:'ひとふでがき',name:'一筆書き',field:'#deefff',bar:'#318ac1',background,spec,generate,preview,draw,bridge,answer,
 action:handle,hint:(t,id)=>id,describe:t=>{
  const used=new Set(t.walk.slice(1).map((v,i)=>link(t,t.walk[i],v)));
  const colors=t.edges.map((_,i)=>used.has(i)?2:3);
  colors.push(...t.points.map((_,i)=>i===t.walk.at(-1)?5:t.walk.includes(i)?2:3));
  return {part:'shape',kind:'crown',number:t.edges.length,colors,color:colors[0]}
 }
});

