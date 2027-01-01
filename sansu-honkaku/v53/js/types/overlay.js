import {registerType,legacyLevel,seq,range,pick,shuffle,sum,g,box,dot,words,group,keyCap,action,
 world,drag,coord,activate,locked,q,state,nextMove,wrong,win} from '../core.js';

const modes=['join','predict','slide','pair','depth','turn','three','missing','order','complete',
 'color','wide','offset','another','place','area','recover','common','count','impossible'];
const spec=(lv,st)=>({lv,st,mode:modes[lv-1],legacy:legacyLevel(lv)});
const same=(a,b)=>a.join()===b.join();
const indices=a=>a.flatMap((v,i)=>v?[i]:[]);
const combine=sheets=>sheets[0].map((_,i)=>sum(sheets.map(s=>s[i])));
const mask=(n,cells)=>seq(n*n,i=>Number(cells.includes(i)));
const area=(a,n)=>indices(a).map(i=>[i%n,Math.floor(i/n)]);
const paint=(n,points)=>mask(n,points.map(([x,y])=>x+n*y));
const mix=([a,b])=>a.map((v,i)=>v+2*b[i]);
const rotate=(a,n)=>a.map((_,i)=>a[(n-1-i%n)*n+Math.floor(i/n)]);
function shift(a,n,x,y){
 const cells=area(a,n).map(([i,j])=>[i+x,j+y]);
 if(cells.every(([u,v])=>u>=0&&v>=0&&u<n&&v<n))return paint(n,cells)
}
function positions(a,n,turn=false){
 if(turn){
  const out=[a];
  for(let k=1;k<4;k++)out.push(rotate(out[k-1],n));
  return out
 }
 const cells=area(a,n),xs=cells.map(p=>p[0]),ys=cells.map(p=>p[1]);
 return range(-Math.min(...xs),n-1-Math.max(...xs)).flatMap(x=>
  range(-Math.min(...ys),n-1-Math.max(...ys)).map(y=>shift(a,n,x,y)))
}
// 各シートを平行移動できる範囲を総当たり。回転問題は4方向を調べる。
export function placements({n,lv,sheets,target}){
 const [a,b]=sheets,first=lv===15?positions(a,n):[a],second=positions(b,n,lv===6);
 return first.flatMap(x=>second.filter(y=>target.every((v,i)=>v===x[i]+y[i])).map(y=>[x,y]))
}
function offsetSolutions({sheets,n,target,shown}){
 return sheets.flatMap((_,i)=>positions(shown[i],n).filter(p=>
  target.every((v,k)=>v===p[k]+shown[1-i][k])).map(()=>i))
}
function alternatives(base,count,st){
 // 低ステップでは2マス、高ステップでは1マスだけ移す。濃さのヒストグラムは保つ。
 const out=[base],on=shuffle(indices(base)),off=shuffle(indices(base.map(v=>!v)));
 for(let k=0;k<count-1;k++){
  const copy=base.slice(),d=st<3&&on.length>1&&off.length>count?2:1;
  for(let j=0;j<d;j++){
   const a=on[j],b=off[k+j];
   [copy[a],copy[b]]=[copy[b],copy[a]]
  }
  out.push(copy)
 }
 return out
}
function pattern(n,length,origin){
 const cells=[origin];
 for(let k=1;k<length;k++){
  const border=[...new Set(cells.flatMap(i=>[i-n,i+n,i%n?i-1:-1,i%n<n-1?i+1:-1]))]
   .filter(i=>i>=0&&i<n*n&&!cells.includes(i));
  cells.push(pick(border))
 }
 return mask(n,cells)
}
function sheetsFor(lv,st,n,safe){
 const c=Math.floor((n-1)/2)*(n+1),count=[5,7,17,18,19].includes(lv)?3:2;
 if(safe)return [[0,1,n,n+1],[1,n+1,n+2,2*n+2,2*n+1],[1,2,n+2]].slice(0,count).map(ids=>mask(n,ids));
 const size=2+st+(lv===12?5:0);
 return seq(count,i=>pattern(n,size+i,c))
}
function swapParts(a,b){
 const i=a.findIndex((v,k)=>v&&!b[k]),j=b.findIndex((v,k)=>v&&!a[k]);
 if(i<0||j<0)return;
 const x=a.slice(),y=b.slice();
 [x[i],x[j]]=[0,1];[y[i],y[j]]=[1,0];
 if(same(x,b)&&same(y,a))return;
 return [x,y]
}
function changes(t,count){
 const {target,sheets,n,lv}=t,[a,b]=sheets;
 const possible=positions(b,n).map(v=>combine([a,v]));
 if(possible.length<count-1)return;
 const fake=target.slice();
 fake[pick(indices(fake.map(v=>v===1)))]=2;
 if(lv===20)return [fake,...shuffle(possible).slice(0,count-1)];
 const wrong=shuffle(indices(target.map(v=>v===1)));
 if(wrong.length<count-1)return;
 return [target,...wrong.slice(0,count-1).map((k,i)=>{
  const x=target.slice();x[k]=i%2?0:2;return x
 })]
}
export function solutions(t){
 const {lv,n,sheets,target,options,given,mark}=t;
 if(lv===13)return offsetSolutions(t);
 if(lv===1)return [0];
 const possible=lv===20?positions(sheets[1],n).map(v=>combine([sheets[0],v])):[];
 return options.flatMap((o,i)=>{
  let ok;
  switch(lv){
   case 4:case 14:ok=same(combine(o),target);break;
   case 8:case 10:case 17:ok=same(combine([...given,o]),target);break;
   case 11:ok=same(o,mix(sheets));break;
   case 16:ok=sum(o)===sum(sheets.map(sum));break;
   case 18:ok=same(o,target.map(v=>Number(v===sheets.length)));break;
   case 19:ok=o===target[mark];break;
   case 20:ok=!possible.some(p=>same(p,o));break;
   default:ok=same(o,target)
  }
  return ok?[i]:[]
 })
}
function candidate({mode,lv,st},safe){
 const n=lv===12?6:4+Math.floor((st-1)/2),count=st<2?2:st<5?3:4;
 const sheets=sheetsFor(lv,st,n,safe),target=combine(sheets),[a,b]=sheets;
 if(!target.includes(sheets.length)||!target.includes(1)||target.filter(v=>v===0).length<4)return;
 if(lv===2&&!safe&&target.filter(v=>v===2).length>Math.ceil(st/2))return;
 if(lv===5&&!target.includes(2))return;
 const t={lv,st,n,sheets,target,mode,color:pick(range(0,5))};
 const near=x=>alternatives(x,count,st);
 let options;
 if([3,6,15].includes(lv)){
  const [u,v]=sheets.map(s=>positions(s,n,lv===6).filter(p=>!same(p,s)));
  if(!v.length||lv===15&&!u.length||placements(t).length!==1)return;
  t.board=[lv===15?pick(u):a,pick(v)];t.active=1;
  return t
 }
 switch(lv){
  case 1:options=[target];break;
  case 4:case 14:{
   const pair=lv===4?[a,b]:swapParts(a,b);
   if(!pair)return;
   options=near(pair[1]).map(v=>[pair[0],v]);
   if(lv===4)options=options.map((p,i)=>i%2?p.slice().reverse():p);
   break
  }
  case 8:case 10:case 17:{
   const part=sheets.at(-1),missing=lv===10?mask(n,shuffle(indices(part)).slice(0,Math.min(st,sum(part)-1))):part;
   t.given=sheets.slice(0,-1);
   if(lv===10)t.given.push(part.map((v,i)=>v-missing[i]));
   options=near(missing);break
  }
  case 11:options=near(mix(sheets));break;
  case 13:{
   const i=pick([0,1]),moves=positions(sheets[i],n).filter(v=>!same(v,sheets[i]));
   if(!moves.length)return;
   t.shown=sheets.slice();t.shown[i]=pick(moves);
   options=t.shown;break
  }
  case 16:case 20:options=changes(t,count);break;
  case 18:options=near(target.map(v=>Number(v===3)));break;
  case 19:t.mark=pick(indices(target));options=[1,2,3];break;
  default:options=near(target)
 }
 if(!options||new Set(options.map(x=>JSON.stringify(x))).size!==options.length)return;
 t.options=lv===13||lv===19?options:shuffle(options);
 const hits=solutions(t);
 if(hits.length!==1)return;
 t.correct=hits[0];return t
}
function generate(cfg){
 for(let i=0;i<=16;i++){
  const t=candidate(cfg,i===16);
  if(t)return t
 }
 throw Error('シートの組み合わせが一意に決まりません')
}

const blue='#2b5ea7',gold='#ffae21',depth=['#fff','#b3d9f7','#5b9bd5','#235c9d'],multi=['#fff','#80c3ff','#ffa3a1','#9f77c6'];
function grid(a,size,palette=depth,mark=-1,edge=null){
 const n=Math.sqrt(a.length),s=size/n;
 return box(-size/2-4,-size/2-4,size+8,size+8,12,'white','#bad1e7',3)+a.map((v,i)=>{
  const x=(i%n-n/2)*s,y=(Math.floor(i/n)-n/2)*s;
  return box(x+1,y+1,s-2,s-2,Math.min(7,s/6),palette[v],v?'#477295':'#cfd8dc',v?2:1.6)+
   (edge?.[i]?box(x+4,y+4,s-8,s-8,5,'none',gold,4):'')+
   (mark===i?dot(x+s/2,y+s/2,s*.34,'none','#ff7a00',6):'')
 }).join('')
}
const titles=['','シートを かさねよう','かさねると どれ？','シートを ずらして あわせよう',
 'みほんに なる くみは？','こさに きをつけて かさねよう','まわして みほんに あわせよう',
 '３まい かさねると？','あと １まいは どれ？','じゅんばんを ぎゃくに すると？',
 'かけた ところを おぎなおう','２いろを かさねると？','おおきな もようを かさねよう',
 '１まい ずれているよ。どっちを うごかす？','おなじ もように なる べつの くみは？',
 '２まいを うごかして みほんに あわせよう','ぬった マスの かずが あうのは？',
 'もとの ３まいめは どれ？','３まい とも かさなる ところは？',
 'まるの ところは なんまい？','２まいめを ずらしても つくれないのは？'];
const btn=(op,i,s,label)=>action('overlay-'+op+'-'+i,s,label);
function placement(t){
 const {board,active,lv,target}=t;
 let art=words(287,172,'みほん',30,blue)+g(287,404,grid(target,390))+
  words(855,172,'うごかす シート',28,blue);
 const live=grid(combine(board),390,depth,-1,board[active]);
 art+=g(855,404,btn('drag',0,live,'シートを ずらす'));
 if(lv===15)art+=board.map((a,i)=>btn('select',i,keyCap(161+190*i,706,157,138,grid(a,106),false,
  i===active?'#fff0bb':'white',i===active?gold:blue),(i+1)+'まいめ')).join('');
 if(lv===6)art+=btn('turn',0,keyCap(855,704,241,101,words(0,0,'まわす ↻',37,blue),false,'white',gold),'まわす');
 else art+=['←','↑','↓','→'].map((s,i)=>btn('step',i,keyCap(658+131*i,701,113,99,
  words(0,0,s,49,blue),false,'white',gold),s)).join('');
 return art
}
function draw(t){
 const {lv,sheets,target,options,given,mark}=t;
 let art=words(590,103,titles[lv],35,blue);
 if(t.board)return art+placement(t);
 if(lv===1){
  if(locked)return art+g(590,413,group('overlayResult',grid(target,374)))+joinArt(sheets);
  return art+g(306,383,grid(sheets[0],355))+words(590,383,'＋',65,blue)+g(874,383,grid(sheets[1],355))+
   btn('pick',0,keyCap(590,699,340,111,words(0,0,'かさねる',38,blue),false,'white',gold),'かさねる')
 }
 const pair=lv===4||lv===14,inputs=lv===4||lv===13||lv===19?[target]:
  given?[target,...given]:lv===9?[...sheets,target]:sheets;
 const size=inputs.length===1?354:inputs.length===2?264:179;
 art+=inputs.map((a,i)=>{
  const cy=462+(i-(inputs.length-1)/2)*(size+43);
  const label=(given||lv===4||lv===13)&&i===0?'みほん':lv===9&&i===2?'できあがり':
   lv===19?'':lv===10&&i===2?'かけた シート':(i+(given?0:1))+'まいめ';
  const pal=lv===11&&i===1?['white',multi[2]]:lv===11?multi:depth;
  return words(254,cy-size/2-24,label,24,blue)+g(254,cy,grid(a,size,pal,mark))
 }).join('');
 if(lv===19)art+=legend(254,704);
 if(lv===5||lv===16)art+=legend(806,165);
 if(lv===11)art+=words(806,165,'あお ＋ あか ＝ むらさき',28,blue);
 if(lv===9&&locked)art+=g(-28,487,joinArt(sheets.slice().reverse()),.48,0,'pointer-events="none"');
 const columns=options.length===2?2:options.length===3&&!pair?3:2;
 const cols3=columns===3,wide=options.length===2,rows=Math.ceil(options.length/columns);
 return art+options.map((v,i)=>{
  const x=809+((i%columns)-(columns-1)/2)*(cols3?226:333),y=488+(Math.floor(i/columns)-(rows-1)/2)*286;
  const side=cols3?181:wide?263:219;
  const inside=pair?g(-74,0,grid(v[0],128))+words(0,0,'+',21,blue)+g(74,0,grid(v[1],128)):
   lv===19?words(0,0,v+'まい',37,blue):grid(v,side,lv===11?multi:depth);
  const card=keyCap(x,y,cols3?210:312,lv===19?125:pair?200:side+44,inside,false,
   locked&&i===t.correct?'#ffeab0':'white',gold);
  return btn('pick',i,group(t.hint===i?'zuRetry':'',card),'こたえ '+(i+1))
 }).join('')
}
function legend(x,y){
 return g(x,y,[1,2,3].map((v,i)=>g((i-1)*141,0,box(-59,-21,42,42,7,depth[v],blue,2)+words(24,0,v+'まい',22,blue))).join(''))
}
function joinArt(sheets){
 return sheets.map((s,i)=>g(590,413,group('overlayJoin',grid(s,374),'data-start="'+(i?284:-284)+'"'))).join('')
}
function afterDraw(){
 const result=document.querySelector('.overlayResult');
 if(result)result.animate([{opacity:0},{opacity:0,offset:.65},{opacity:1}],{duration:760});
 for(const node of document.querySelectorAll('.overlayJoin')){
  node.animate([{transform:'translate('+node.dataset.start+'px,-30px)',opacity:.96},
   {transform:'translate(0px,0px)',opacity:.64,offset:.8},{opacity:0}],{duration:810,fill:'forwards'})
 }
}
const dirs=[[-1,0],[0,-1],[0,1],[1,0]];
function answer(k,i,dx,dy){
 if(locked||k==='drag')return;
 state.session.touched=true;q.hint=null;
 if(k==='pick')return i===q.correct?win():wrong(i);
 if(k==='select'){q.active=i;return nextMove()}
 const s=q.board[q.active];
 if(k==='step')[dx,dy]=dirs[i];
 const moved=k==='turn'?rotate(s,q.n):shift(s,q.n,dx,dy);
 if(!moved)return;
 q.board[q.active]=moved;
 if(same(combine(q.board),q.target))return win();
 nextMove()
}
// 共通の pointer capture と data-act を維持。指が離れたら移動量をマス単位で確定。
function idle(){
 if(!q.board||q.lv===6)return;
 const update=e=>{
  if(drag?.act!=='overlay-drag-0'||drag.id!==e.pointerId)return;
  const p=coord(e),dx=Math.round((p.x-drag.from.x)*q.n/390),dy=Math.round((p.y-drag.from.y)*q.n/390);
  if(!dx&&!dy||!shift(q.board[q.active],q.n,dx,dy))return reset();
  if(e.type==='pointerup')activate('overlay-drop-'+(dx+30)+'-'+(dy+30));
  else{
   const a=q.board.slice(),s=shift(a[q.active],q.n,dx,dy);
   a[q.active]=s;
   drag.node.innerHTML=grid(combine(a),390,depth,-1,s)
  }
 };
 const reset=()=>{if(drag?.act==='overlay-drag-0')drag.node.innerHTML=grid(combine(q.board),390,depth,-1,q.board[q.active])};
 world.addEventListener('pointermove',update);
 world.addEventListener('pointerup',update,true);
 for(const k of ['pointercancel','lostpointercapture'])world.addEventListener(k,reset,true);
 return ()=>{
  world.removeEventListener('pointermove',update);
  world.removeEventListener('pointerup',update,true);
  for(const k of ['pointercancel','lostpointercapture'])world.removeEventListener(k,reset,true)
 }
}
function describe(t){
 const s=264/t.n,ids=indices(t.target);
 return {part:'shape',kind:'star',number:ids.length,color:t.color,colors:ids.map(i=>[0,3,4,2][t.target[i]]),
  cut:ids.map(i=>{
   const x=i%t.n*s-132,y=Math.floor(i/t.n)*s-132;
   return [[x,y],[x+s,y],[x+s,y+s],[x,y+s]]
  })}
}
function preview(){return g(0,210,grid([1,1,0,0,1,2,2,1,0,2,3,1,0,0,1,1],313))}
function bridge(t){
 if(!Number.isInteger(t?.n)||t.n<1)return '';
 const {lv,n,board,target,given,mark,correct}=t,choice=t.options?.[correct];
 const valid=a=>Array.isArray(a)&&a.length===n*n;
 if(!valid(target)||!board&&choice==null)return '';
 // 別解の組や補った部分も、選んだシートから合成する。
 let layers=board||t.sheets;
 if(lv===4||lv===14)layers=choice;
 if(given){
  if(!Array.isArray(given)||lv===10&&given.length!==2||!given.every(valid)||!valid(choice))return '';
  layers=lv===10?[given[0],combine([given[1],choice])]:[...given,choice]
 }
 if(!Array.isArray(layers)||![2,3].includes(layers.length)||!layers.every(a=>valid(a)&&a.includes(1)))return '';
 if(lv===13&&(!Array.isArray(t.shown)||!layers.every((_,i)=>valid(t.shown[i])&&t.shown[i].includes(1))))return '';
 if(lv===9)layers=layers.slice().reverse();
 const result=combine(layers);
 if(!same(result,target))return '';
 const side=board?390:374,d=side/n,three=layers.length===3,color=lv===11;
 const sheets=layers.map((a,i)=>{
  const palette=color?['white',multi[i+1]]:depth;
  let dx=i?284:-284,dy=-30;
  if(board)dx=i?105:-430;
  if(three){dx=[-281,281,0][i];dy=i===2?-187:93}
  if(lv===13){
   const [x,y]=area(a,n)[0],[u,v]=area(t.shown[i],n)[0];
   dx=(u-x)*d;dy=(v-y)*d
  }
  return group('bridgeJoin bridgeSheet',grid(a,side,palette),`style="--dx:${dx}px;--dy:${dy}px;animation-duration:.5s;animation-delay:${i*155}ms" opacity=".84"`)
 }).join('');
 const final=grid(color?mix(layers):result,side,color?multi:depth,mark,board?.[t.active]);
 const joined=group('bridgeLamp',final,`style="--delay:${three?780:625}ms"`);
 const light=result.map((v,i)=>{
  if(v<(lv===18?3:2))return '';
  const x=(i%n-n/2)*d,y=(Math.floor(i/n)-n/2)*d;
  return box(x+4,y+4,d-8,d-8,6,'#fff69955','#ffbf20',4)
 }).join('');
 const star=box(-26,-26,52,52,0,'#ed8627',null,0,'class="bridgeStar"')+
  box(-21,-21,42,42,0,'#ffdf38',null,0,'class="bridgeStar"')+dot(-4,-4,4,'white');
 const stars=[[-1,-1],[1,1],[1,-1],[-1,1]].map(([x,y],i)=>g(x*side*.45,y*side*.43,
  group('burst',star,`style="animation-delay:${810+i*30}ms;animation-duration:.58s;animation-timing-function:linear;--dx:${x*89}px;--dy:${y*104}px"`),1.25)).join('');
 const art=sheets+joined+group('bridgeRay bridgeGlow',light,'style="--delay:.86s"')+stars;
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+g(board?855:590,board?404:413,art))
}
registerType('overlay',{
 title:'かさねてみる',name:'重ねてみる',field:'#e6f0fb',bar:blue,preview,spec,generate,draw,bridge,afterDraw,idle,answer,
 action:a=>{if(!a.startsWith('overlay-'))return false;const [,op,i,y]=a.split('-');answer(op,+i,+i-30,+y-30);return true},
 hint:(t,i)=>i,describe
});
