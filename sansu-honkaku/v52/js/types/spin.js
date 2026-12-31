import {registerType,legacyLevel,seq,range,pick,shuffle,g,box,dot,line,path,words,group,
 action,locked,q,state,nextMove,wrong,win} from '../core.js';

const spec=(lv,st)=>({lv,st,legacy:legacyLevel(lv)});
const colors=['#fff','#ef6461','#4f9dde','#ffda44'];
const indices=a=>a.map((_,i)=>i).filter(i=>a[i]);
const same=(a,b)=>a.every((v,i)=>v===b[i]);
const xy=(i,n)=>[i%n,Math.floor(i/n)];
function map(i,n,center,op='half'){
 const [x,y]=xy(i,n),[u,v]=xy(center,n),dx=x-u,dy=y-v;
 const [a,b]=op==='mirror'?[-dx,dy]:op==='horizontal'?[dx,-dy]:
  op==='quarter'?[-dy,dx]:op==='diag'?[dy,dx]:op==='anti'?[-dy,-dx]:[-dx,-dy];
 return u+a<0||u+a>=n||v+b<0||v+b>=n?-1:(v+b)*n+u+a
}
export function classify(a,n,center){
 const match=op=>indices(a).every(i=>a[map(i,n,center,op)]===a[i]);
 const half=match('half'),mirror=match('mirror');
 return {half,mirror,quarter:match('quarter'),kind:(half?1:0)+(mirror?2:0),
  anyMirror:mirror||['horizontal','diag','anti'].some(match)}
}
const indicesOf=n=>range(0,n*n-1);
const partner=(v,swap)=>swap&&v?3-v:v;
// 中心を仮定したとき、既知側から全ての欠けが一意に決まることを調べる。
// 編集不可の白も手がかり。盤外への対応、両側が欠ける組は許さない。
export function restore(givens,holes,n,center,swap=false){
 const a=givens.slice();
 for(const i of holes){
  const j=map(i,n,center);
  if(!givens[j]||holes.includes(j))return null;
  a[i]=partner(givens[j],swap)
 }
 if(indices(a).some(i=>a[map(i,n,center)]!==partner(a[i],swap)))return null;
 return a
}
const possibleCenters=(a,holes,n)=>indicesOf(n).filter(i=>restore(a,holes,n,i));
function pattern(n,center,kind,quarter,count,palette,fallback){
 // 変換の軌道をひとまとまりに着色する。
 const [u,v]=xy(center,n),out=Array(n*n).fill(0),seen=new Set();
 const ops=quarter?['quarter']:kind===3?['mirror','half']:kind===2?['mirror']:kind===1?['half']:[];
 const orbits=[];
 for(const i of indicesOf(n)){
  if(i===center||seen.has(i))continue;
  const orbit=new Set([i]);
  for(const j of orbit)if(j>=0)for(const op of ops)orbit.add(map(j,n,center,op));
  orbit.forEach(p=>seen.add(p));
  if(!orbit.has(-1))orbits.push([...orbit])
 }
 const pool=fallback?orbits:shuffle(orbits);
 let amount=0;
 for(const orbit of pool){
  const color=fallback?amount%palette+1:pick(range(1,palette));
  orbit.forEach(i=>out[i]=color);
  if(++amount>=count)break
 }
 if(fallback&&!quarter){
  const idx=(x,y)=>(v+y)*n+u+x;
  if(kind===2){out.fill(0);out[idx(-1,-1)]=out[idx(1,-1)]=out[idx(0,-1)]=1}
  if(kind===0){out.fill(0);out[idx(-1,-1)]=out[idx(1,0)]=out[idx(0,-1)]=1}
  if(kind===1&&n>=5&&u>=2&&u+2<n){
   out.fill(0);
   const seeds=[[-2,-1],[0,-1],[1,-1],[1,0],[-1,-2],[0,-2],[2,-2],[-1,-1]];
   seeds.slice(0,palette===1?3:count).forEach(([x,y],j)=>out[idx(x,y)]=out[idx(-x,-y)]=1+j%palette)
  }
 }
 return out
}
function generateOne({lv,st},fallback){
 const offset=[6,13,20].includes(lv);
 const n=offset||lv>=8?lv>=10&&st>=4?7:5:(lv===1||lv===3)&&st<3?3:5;
 const mid=(n*n-1)/2,center=mid+(offset?pick([-1,1]):0);
 const colorsN=lv<=3?1:lv===15?2:st<=2?2:3;
 const amount=Math.min(Math.floor(n*n/2)-1,2+st);
 const kind=({5:2,7:1,11:3,12:0})[lv]??(lv===18?pick(range(0,3)):lv<=2?pick([0,1,2,3]):1);
 const quarter=lv===9&&pick([true,false]);
 let a=pattern(n,center,kind,quarter,lv===9&&quarter?Math.ceil(amount/2):amount,colorsN,fallback);
 if(lv===1&&n===3&&fallback&&kind===1)a=[1,1,0,0,0,0,0,1,1];
 if(lv===16)a[center]=pick(range(1,colorsN));
 const cls=classify(a,n,center);
 const judge=[1,2,5,7,9,11,12,18].includes(lv);
 if(lv===9){
  if(!cls.half||cls.quarter!==quarter)return
 }else if(judge){
  if(cls.kind!==kind||!cls.mirror&&cls.anyMirror)return
 }else if(!cls.half)return;
 if(lv>=4&&new Set(indices(a).map(i=>a[i])).size<2&&!fallback)return;
 const t={lv,st,n,center,solution:a,board:a.slice(),mode:'judge',cls,angle:lv===1?180:0,
  color:pick(range(0,5)),auto:lv===1};
 if(judge){
  t.op=lv===9?'quarter':lv===18?'kind':[5,7].includes(lv)?pick(['mirror','half']):'half';
  if([11,12].includes(lv))t.op=pick(['both','neither']);
  t.options=t.op==='kind'?['どちらも ×','かいてん','かがみ','りょうほう']:['○ おなじ','× ちがう'];
  if(['both','neither'].includes(t.op))t.options=['○ はい','× いいえ'];
  const truth=t.op==='both'?cls.kind===3:t.op==='neither'?cls.kind===0:cls[t.op];
  t.correct=t.op==='kind'?cls.kind:truth?0:1;
  return t
 }
 const pairs=indices(a).filter(i=>i<map(i,n,center));
 if(pairs.length<2)return;
 if(lv===17){
  const top=a.map((v,i)=>i<center?v:0);
  const options=[top,...pairs.slice(0,1+Math.floor(st/2)).map(i=>top.map((v,j)=>j===i?v%colorsN+1:v))];
  t.mode='half';t.options=shuffle(options);
  const fits=b=>a.every((v,i)=>v===(b[i]||b[map(i,n,center)]));
  if(t.options.filter(fits).length!==1)return;
  t.correct=t.options.findIndex(fits);return t
 }
 if(lv===16||lv===20){
  const found=possibleCenters(a,[],n);
  if(found.length!==1||found[0]!==center)return;
  if(lv===16&&indices(a).filter(i=>map(i,n,center)===i).length!==1)return;
  t.mode=lv===16?'single':'center';return t
 }
 const count=lv===8?2:lv===14?1+Math.floor(st/3):lv===19?2+Math.floor(st/2):pairs.length;
 const pool=fallback?pairs:shuffle(pairs);
 const holes=pool.slice(0,count).map((i,j)=>{
  const lower=lv===8?j===0:[3,4,6,10,15].includes(lv)||pick([true,false]);
  return lower?map(i,n,center):i
 });
 if(holes.length!==count)return;
 const swap=lv===15;
 if(swap)holes.forEach(i=>a[i]=partner(a[i],true));
 const givens=a.map((v,i)=>holes.includes(i)?0:v);
 const solved=restore(givens,holes,n,center,swap);
 if(!solved||!same(a,solved))return;
 if(lv===13&&possibleCenters(givens,holes,n).length!==1)return;
 const palette=[...new Set(indices(a).map(i=>a[i]))].sort();
 Object.assign(t,{mode:lv===13?'center':'paint',holes,givens,board:givens.slice(),swap,
  palette,selected:palette[0],cls:classify(a,n,center)});
 if(lv===14){
  t.edited=[];
  holes.forEach(i=>t.board[i]=palette[(palette.indexOf(a[i])+1)%palette.length])
 }
 return t
}
function generate(cfg){
 for(let i=0;i<=24;i++){
  const t=generateOne(cfg,i===24);
  if(t)return t
 }
 throw Error('回転の対応を確認できません')
}

const navy='#205f9e',blue='#4f9dde',gold='#ffb300';
const btn=(k,i,art,label)=>action('spin-'+k+'-'+i,art,label);
function chip(v,s){
 const edge=['','#d64846','#2c7fc5','#dea521'][v];
 return box(-s*.39,-s*.39,s*.78,s*.78,s*.13,colors[v],edge,s*.025)+
  line('M'+(-s*.26)+' '+(-s*.11)+'q0 '+(-s*.15)+' '+s*.14+' '+(-s*.15)+'h'+s*.23,'#ffffff7a',s*.05)
}
function mini(a,n,s){
 return a.map((v,i)=>g((i%n-(n-1)/2)*s,(Math.floor(i/n)-(n-1)/2)*s,
  box(-s*.48,-s*.48,s*.96,s*.96,s*.1,'white','#c8dce9',1.4)+(v?chip(v,s):''))).join('')
}
function grid(t){
 const {n,center,mode,board,lv}=t;
 const s=Math.min(142,(mode==='half'?358:493)/n),pt=i=>xy(i,n).map(x=>(x-(n-1)/2)*s);
 const [cx,cy]=pt(center),find=mode==='center'||mode==='single';
 const spinning=mode==='judge'||t.done;
 let pattern='';
 const base=board.map((v,i)=>{
  const empty=box(-s/2+2,-s/2+2,s-4,s-4,11,'#fff','#c4d6df',2);
  const edit=mode==='paint'&&!t.done&&(t.holes.includes(i)||lv===19&&!t.givens[i]);
  const choice=find&&!t.done&&(mode!=='single'||v);
  const mark=edit||choice?box(-s*.43,-s*.43,.86*s,.86*s,s*.12,'none',lv===14?gold:'#7898aa',3,'stroke-dasharray="7 6"'):'';
  const art=v?chip(v,s):'';
  if(spinning&&v)pattern+=g(...pt(i),t.swap?
   group('spinOriginal',art)+group('spinSwapped',chip(partner(v,true),s),'opacity="0"'):art);
  const missing=lv===13&&mode==='center'&&t.holes.includes(i);
  const cell=box(-s/2,-s/2,s,s,0,'transparent')+empty+(spinning?g(0,0,art,1,0,'opacity=".21"'):art)+mark+
   (missing?words(0,0,'？',.57*s,navy):'');
  return g(...pt(i),group(t.hint===i?'zuRetry':'',edit||choice?btn('cell',i,cell,'マス '+(i+1)):cell))
 }).join('');
 const mirror=['kind','both','neither','mirror'].includes(t.op);
 const motion=spinning?g(cx,cy,'<g style="transform-origin:0 0;transform:rotate('+t.angle+'deg)" id="spinPattern">'+
  g(-cx,-cy,pattern)+'</g>',1,0,'pointer-events="none"'):'';
 return base+motion+(mirror?line('M0 '+(-s*n/2-8)+'v'+(s*n+16),'#6349a3',4,'stroke-dasharray="9 9" pointer-events="none"'):'')+
  (find&&!t.done?'':g(cx,cy,dot(0,0,13,gold,'#fff',5)+dot(0,0,10,gold,'#d87600',3),1,0,'pointer-events="none"'))
}
function prompt(t){
 if(t.mode==='single')return 'ペアに ならない ひとつは？';
 if(t.mode==='center')return 'まわす まんなかは どこ？';
 if(t.mode==='half')return 'もとの はんぶんは？';
 if(t.mode==='paint')return t.lv===15?'あかと あおを とりかえて ぬろう':t.lv===14?'きいろの わくを ぬりなおそう':
  t.lv===19?'たりない '+t.holes.length+'マスを さがして ぬろう':'はんかいてんで かさなるように ぬろう';
 return {half:'はんかいてんで おなじ？',quarter:'４ぶんの１ まわすと おなじ？',mirror:'たての せんで おると おなじ？',
  both:'かがみも はんかいてんも おなじ？',neither:'かがみも はんかいてんも ちがう？',kind:'どれで かさなる？'}[t.op]
}
function draw(t){
 const {mode,options,lv}=t,half=mode==='half';
 let art=words(500,39,prompt(t),32,navy)+g(500,half?276:mode==='center'||mode==='single'?370:316,grid(t));
 if(mode==='judge'){
  art+=g(875,181,btn('rotate',0,dot(0,6,54,'#a3c7e6')+dot(0,0,54,'white',blue,5)+
   line('M-23 13A26 26 0 1 1 25 6',blue,7)+path('M10 4L25 22L38 2Z',blue), 'まわす'))+
   words(875,262,lv===9?'90°':'180°',28,navy)
 }
 if(options)art+=options.map((v,i)=>{
  const x=500+(i-(options.length-1)/2)*(half||options.length===4?246:357);
  const w=half||options.length===4?220:294,h=half?200:104;
  const color=mode==='judge'&&options.length===2?i?'#de5148':'#329647':blue;
  return g(x,half?590:637,btn('option',i,group(t.hint===i?'zuRetry':'',
   box(-w/2,-h/2+5,w,h,26,'#accbe6')+box(-w/2,-h/2,w,h,26,t.done&&i===t.correct?'#ffef96':'white',color,5)+
   (half?mini(v,t.n,178/t.n):words(0,0,v,options.length===4?30:39,color))),half?'もよう '+(i+1):v))
 }).join('');
 if(mode==='paint'){
  art+=t.palette.map((v,i)=>g(500+(i-(t.palette.length-1)/2)*126,637,
   btn('color',v,dot(0,4,46,'#b8d5ec')+dot(0,0,45,colors[v],t.selected===v?navy:'white',6)+
    (t.selected===v?line('M-18 0L-5 14L20 -14','white',8):''),['','あか','あお','きいろ'][v]))).join('');
  if(t.swap)art+=g(856,322,dot(0,-65,27,colors[1])+words(0,0,'↕',45,navy)+dot(0,65,27,colors[2]))
 }
 return g(60,56,art,1.06)
}
// 盤面と中心は固定し、色タイルだけを中心まわりに回して元の薄い印に重ねる。
function afterDraw(){
 const node=document.querySelector('#spinPattern');
 if(!node||!q.auto&&!q.done)return;
 const end=q.angle,step=q.op==='quarter'?90:180;
 node.animate([{transform:'rotate('+(end-step)+'deg)'},{transform:'rotate('+end+'deg)'}],{duration:q.done?710:1050,easing:'ease-in-out'});
 if(q.swap){
  for(const face of node.querySelectorAll('.spinOriginal,.spinSwapped')){
   const swap=face.classList.contains('spinSwapped');
   face.animate([{opacity:swap?0:1},{opacity:swap?1:0}],{duration:160,delay:300,fill:'forwards'})
  }
 }
 q.auto=false
}
function answer(k,i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(k==='rotate'){
  q.angle+=q.op==='quarter'?90:180;q.auto=true;return nextMove()
 }
 if(k==='option'){
  if(i!==q.correct)return wrong(i)
 }else if(k==='color'){
  q.selected=i;return nextMove()
 }else if(q.mode==='center'||q.mode==='single'){
  if(i!==q.center)return wrong(i);
  if(q.holes){q.mode='paint';return nextMove()}
 }else if(k==='cell'){
  if(!q.holes.includes(i))return wrong(i);
  q.board[i]=q.board[i]===q.selected?0:q.selected;
  if(q.edited){
   if(!q.edited.includes(i))q.edited.push(i);
   if(q.edited.length<q.holes.length)return nextMove()
  }
  if(!q.holes.every(j=>q.board[j]))return nextMove();
  if(!same(q.board,q.solution))return wrong(i)
 }else return;
 q.done=true;
 if(q.mode!=='judge')q.angle=180;
 win()
}
function describe(t){
 const ids=indices(t.solution),s=264/t.n;
 const cut=ids.map(i=>{
  const [x,y]=xy(i,t.n).map(x=>x*s-132);
  return [[x,y],[x+s,y],[x+s,y+s],[x,y+s]]
 });
 return {part:'shape',kind:'star',number:ids.length,cut,colors:ids.map(i=>[0,2,3,5][t.solution[i]]),color:t.color}
}
function preview(){
 return g(0,207,mini([0,1,2,3,0,0,0,3,0,0,0,1,2,1,0,0,0,3,0,0,0,3,2,1,0],66)+dot(0,0,11,gold,'white',4))
}
function bridge(t){
 if(!t?.n||!Number.isInteger(t.center)||t.center<0||t.center>=t.n*t.n||
  !Array.isArray(t.board)||t.board.length!==t.n*t.n||!t.board.every(v=>colors[v])||
  t.lv===13&&t.mode==='center'||t.holes&&(!Array.isArray(t.solution)||!same(t.board,t.solution)))return '';
 const {n,center,mode}=t,half=mode==='half',s=Math.min(142,(half?358:493)/n);
 const [cx,cy]=xy(center,n).map(x=>(x-(n-1)/2)*s);
 // grid の支点と薄い下絵を保つ。非対称の判定問題でも半回転したコピーが元の向きに戻る。
 const board=grid({...t,done:true,hint:null,angle:0}).replace(/<g style="[^"]*" id="spinPattern">/,'<g class="bridgeSpin">');
 const star=box(-39,-39,78,78,0,'#ed8627',null,0,'class="bridgeStar"')+
  box(-33,-33,66,66,0,'#ffdf38',null,0,'class="bridgeStar"')+dot(-5,-5,5,'#fff8bc');
 const light=g(cx,cy,group('bridgeFlash',star,'style="--delay:.75s"'));
 const y=half?276:mode==='center'||mode==='single'?370:316;
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+g(60,56,g(500,y,board+light),1.06))
}
registerType('spin',{
 title:'まわすと おなじ',name:'回すと同じ',bar:navy,field:'#e3f0fb',preview,spec,generate,draw,bridge,afterDraw,answer,
 action:a=>{if(!a.startsWith('spin-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,i)=>i,describe
});
