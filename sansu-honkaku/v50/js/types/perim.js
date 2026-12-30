import {registerType,legacyLevel,seq,repeat,pick,range,shuffle,g,box,dot,line,path,words,
 group,action,locked,q,state,nextMove,wrong,win} from '../core.js';

const spec=(lv,st)=>({lv,st,legacy:legacyLevel(lv)});
const size=c=>[0,1].map(k=>1+Math.max(...c.map(p=>p[k])));
const rect=(w,h)=>seq(w*h,i=>[i%w,Math.floor(i/w)]);
const normalize=a=>{
 const [u,v]=[0,1].map(k=>Math.min(...a.map(p=>p[k])));
 return a.map(([x,y])=>[x-u,y-v])
};
function turn(c,k){
 return normalize(c.map(([x,y])=>{
  if(k&1)[x,y]=[y,x];
  return [k&2?-x:x,k&4?-y:y]
 }))
}
// 各タイルを時計回りに進んで、逆向きに重なる辺を相殺する。
function border(cells){
 const map=new Map();
 for(const [x,y] of cells){
  const corners=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]];
  corners.forEach((a,i)=>{
   const b=corners[(i+1)%4];
   if(!map.delete(b+'>'+a))map.set(a+'>'+b,[a,b])
  })
 }
 return [...map.values()]
}
const length=c=>border(c).length;
// 1本の閉路にならない飛び地・穴・点接触は囲いにしない。
function circuit(c){
 const edges=border(c),next=new Map(edges.map(([a,b])=>[String(a),b]));
 if(!c.length||next.size!==edges.length||new Set(c.map(String)).size!==c.length)return null;
 const pts=[edges[0][0]];
 for(let i=0;i<edges.length;i++){
  const key=String(pts[i]),p=next.get(key);
  if(!p)return null;
  next.delete(key);pts.push(p)
 }
 return String(pts[0])===String(pts.at(-1))?pts:null
}
const minP=n=>2*Math.ceil(2*Math.sqrt(n)),maxP=n=>2*n+2;
const compact=n=>rect(Math.ceil(Math.sqrt(n)),Math.ceil(n/Math.ceil(Math.sqrt(n)))).slice(0,n);
const stair=n=>seq(n,i=>[Math.ceil(i/2),Math.floor(i/2)]);
function grow(n){
 const a=[[0,0]],seen=new Set(['0,0']);
 for(let i=1;i<n;i++){
  const [x,y]=pick(a);
  const moves=shuffle([[1,0],[0,1],[-1,0],[0,-1]]).map(([u,v])=>[x+u,y+v]);
  const p=moves.find(b=>!seen.has(String(b)));
  if(!p)return null;
  seen.add(String(p));a.push(p)
 }
 return normalize(a)
}
function tally(c,w,h){
 return [seq(w,x=>c.filter(a=>a[0]===x).length),seq(h,y=>c.filter(a=>a[1]===y).length)]
}
function accepts(t,indices){
 const c=indices.map(i=>t.cells[i]);
 return c.length===t.tiles&&length(c)===t.target&&!!circuit(c)&&
  (!t.tally||String(tally(c,t.w,t.h))===String(t.tally))
}
// 操作できるマスだけを列挙。復元は一意、自由な囲いも最大4通りに限定する。
export function placements(t){
 const found=[],indices=t.fixed.slice();
 function visit(start){
  if(indices.length===t.tiles){
   if(accepts(t,indices))found.push(indices.slice());
   return
  }
  for(let j=start;j<=t.open.length-(t.tiles-indices.length)&&found.length<5;j++){
   indices.push(t.open[j]);visit(j+1);indices.pop()
  }
 }
 visit(0);return found
}
function build({lv,st},fallback){
 const tiles=lv===4?3+Math.floor(st/2):lv===7?4+st:6+st;
 const r=lv===4?tiles:lv===7?1:lv===17?3+Math.floor(st/2):3+Math.floor((st-1)/2);
 const k=fallback?0:pick(range(0,7));
 // 1枚で調整するときは端を伸ばすか、3辺に接するくぼみを埋める。
 const extend=lv===7&&(tiles===5||fallback||pick([true,false]));
 let shape=extend?stair(tiles):compact(tiles);
 if(!fallback&&lv>=15)shape=grow(tiles);
 if(!shape||!circuit(shape))return;
 const [w0,h0]=size(shape);
 if(Math.max(w0,h0)>5)return;
 const domain=lv===4?rect(tiles===3?2:3,2):rect(w0+1,h0+1);
 const free=domain.filter(([x,y])=>!shape.some(([u,v])=>x===u&&y===v)&&
  shape.some(([u,v])=>Math.abs(x-u)+Math.abs(y-v)===1));
 const extra=lv===4?domain.length-tiles:lv===17?4:fallback&&st===1?1:3;
 const insert=lv===7?(extend?[[0,1],[2,0]]:[[3,0],[3,1]]):
  fallback?free.slice(0,extra):shuffle(free).slice(0,extra);
 const cells=turn([...shape,...insert],k),[w,h]=size(cells),witness=cells.slice(0,tiles);
 const fixed=lv===7?range(0,tiles-1).filter(i=>i!==(extend?tiles-1:1)):
  (fallback?range(0,tiles-1).reverse():shuffle(range(0,tiles-1))).slice(r);
 const open=seq(cells.length,i=>i).filter(i=>!fixed.includes(i));
 const t={lv,st,mode:'build',tiles,cells,w,h,target:length(witness),fixed,open,placed:fixed.slice()};
 if(lv===17)t.tally=tally(witness,w,h);
 if(lv===7){
  const start=fixed.map(i=>cells[i]);
  if(!circuit(start)||Math.abs(length(start)-t.target)!==2)return
 }
 const solutions=placements(t);
 if(!solutions.length||solutions.length>(lv===17?1:4))return;
 if(lv===7&&solutions.length!==1)return;
 t.solution=solutions[0];return t
}
function numbers(t,answer,step=2){
 const near=[1,-1,2,-2,3,-3].map(d=>answer+d*step).filter(v=>v>0);
 t.options=shuffle([answer,...near.slice(0,1+Math.floor(t.st/2))]);
 t.answer=answer;t.order=[t.options.indexOf(answer)]
}
function candidate(cfg,fallback){
 const {lv,st}=cfg;
 if([4,7,15,17].includes(lv))return build(cfg,fallback);
 const n=5+st,k=()=>fallback?0:pick(range(0,7)),tr=c=>turn(c,k());
 const shape=m=>fallback?stair(m):grow(m);
 const t={lv,st,mode:'count',shapes:[],chosen:[]};
 const a=compact(n),b=stair(n);
 let shapes,ask,answer;
 const long=pick([true,false]);
 switch(lv){
  case 1:shapes=[shape(1+st)];break;
  case 2:shapes=[compact(1+st),stair(4+st)];break;
  case 3:shapes=[a,b];break;
  case 5:{
   const w=3+Math.floor(st/2);
   shapes=[rect(w,2+(st>=4)).filter(([x,y])=>y||x!==1)];break
  }
  case 6:{
   const w=2+st;
   shapes=[rect(w,2),rect(w+1,1)];break
  }
  case 8:{
   const d=2*(1+Math.floor((st-1)/2));
   shapes=[a,fallback?stair((length(a)+d-2)/2):shape(n)];
   t.diff=d;ask='まわりの ながさの ちがいは？';break
  }
  case 9:{
   const h=1+Math.ceil(st/2),w=1+Math.floor(st/2);
   const left=rect(w,h),right=rect(2,h).map(([x,y])=>[x+w,y]);
   shapes=[[...left,...right]];t.seam=w;t.parts=[left,right];
   ask='くっつけると さくは いくつ へる？';break
  }
  case 10:shapes=[shape(8+st)];break;
  case 11:{
   const w=2+Math.ceil(st/2);
   shapes=[rect(w,w-1),rect(w,w),rect(w+1,w)].slice(0,st<2?2:3);
   t.budget=length(pick(shapes));break
  }
  case 12:{
   shapes=[compact(n),stair(n),stair(n+1)];
   t.budget=length(a)+2;break
  }
  case 13:shapes=[a,b,stair(n-1)];break;
  case 14:shapes=[shape(n)];break;
  case 16:shapes=[shape(n+2)];break;
  case 18:{
   // 包含長方形より短くはできず、連結には少なくとも n-1 本の共有辺が要る。
   shapes=[pick([a,b,stair(n-2).concat([[0,1],[2,0]])])];
   t.tiles=n;ask=n+'まい つなげて つくれる ながさは？';break
  }
  case 19:{
   const w=3+Math.floor(st/2),h=2+Math.ceil(st/2);
   shapes=[rect(w,h).filter(([x,y])=>x<=Math.floor(y*(w-1)/(h-1)))];
   ask='かいだんの まわりは いくつ？';break
  }
  case 20:{
   const mid=stair(n-1).concat([[0,1]]);
   shapes=[a,mid,b];break
  }
 }
 if(!shapes.every(c=>c&&circuit(c)))return;
 if([2,3,6,11,12,13,20].includes(lv)){t.mode='compare';shapes=shuffle(shapes)}
 t.shapes=lv===9?shapes:shapes.map(tr);
 const p=t.shapes.map(length);t.perimeters=p;
 if(t.mode==='compare'){
  if(lv===6){
   if(p[0]!==p[1]||shapes[0].length===shapes[1].length)return;
   ask='まわりが ながいのは？';t.order=[2]
  }else{
   if(new Set(p).size!==p.length)return;
   if(lv===2&&Math.abs(p[0]-p[1])<4)return;
   if([3,20].includes(lv)&&!shapes.every(c=>c.length===n))return;
   if(lv===20&&(Math.min(...p)!==minP(n)||Math.max(...p)!==maxP(n)))return;
   const sorted=seq(p.length,i=>i).sort((i,j)=>long?p[j]-p[i]:p[i]-p[j]);
   t.order=sorted.slice(0,lv===13?3:1);
   ask='まわりが '+(lv===13?'':p.length===3?'いちばん ':'')+(long?'ながい':'みじかい')+(lv===13?' じゅんに タッチ':'のは どれ？');
   if(lv===11||lv===12){
    t.order=sorted.filter(i=>lv===11?p[i]===t.budget:p[i]<=t.budget);
    if(t.order.length!==1)return;
    ask='さく '+t.budget+(lv===11?' ぴったりの しかくは？':' で たりるのは？')
   }
  }
 }else{
  answer=p[0];
  if(lv===8){
   answer=Math.abs(p[0]-p[1]);if(answer!==t.diff)return
  }
  if(lv===9){
   answer=length(t.parts[0])+length(t.parts[1])-p[0];
   if(answer!==2*size(t.parts[0])[1])return
  }
  if(lv===14){
   t.hidden=pick(range(0,n-1));ask=n+'まい。１まい かくれたよ。まわりは？'
  }
  if(lv===16){
   t.tiles=t.shapes[0].length;t.shared=(4*t.tiles-answer)/2;
   const set=new Set(t.shapes[0].map(String));
   if(t.shapes[0].reduce((s,[x,y])=>s+set.has([x+1,y]+'')+set.has([x,y+1]+''),0)!==t.shared)return;
   ask='つなげた あとの まわりは？'
  }
  if(lv===19&&answer!==size(t.shapes[0]).reduce((s,x)=>s+2*x,0))return;
  numbers(t,answer);
  if(lv===18){
   if(shapes[0].length!==n)return;
   t.options=shuffle([answer,...[minP(n)-2,maxP(n)+2,minP(n)-4].slice(0,1+Math.floor(st/2))]);
   if(t.options.filter(v=>v>=minP(n)&&v<=maxP(n)).length!==1)return;
   t.order=[t.options.indexOf(answer)]
  }
 }
 t.ask=ask||'まわりは いくつ？';
 t.target=p[t.order[0]]&&t.mode==='compare'?p[t.order[0]]:p[0];
 return t
}
function generate(cfg){
 for(let i=0;i<=24;i++){
  const t=candidate(cfg,i===24);
  if(t)return {...t,color:pick(range(0,5))}
 }
 throw Error('囲いの条件を確認できません')
}

const forest='#246739',brown='#a5672a',orange='#ed9414';
const btn=(k,i,art,label)=>action('perim-'+k+'-'+i,art,label);
const tile=(s,fill='#8fd07a')=>box(3,3,s-6,s-6,Math.min(10,s/6),fill,'#4e9b3a',2.5)+
 line('M10 '+(s*.42)+'V12Q10 10 14 10H'+s*.56,'#ffffff72',3);
function fence(c,s,trace,marks){
 const pts=circuit(c),d=pts?'M'+pts.map(([x,y])=>[x*s,y*s]).join('L'):
  border(c).map(e=>'M'+e.map(([x,y])=>[x*s,y*s]).join('L')).join('');
 if(!d)return '';
 const w=Math.min(10,s*.13);
 return line(d,brown,w)+(!trace||!pts?'':line(d,'#ffcb45',w*.57,'pathLength="1" class="perimTrace"')+
  pts.slice(0,-1).map(([x,y],i)=>dot(s*x,s*y,w*.56,'#fff2bb',brown,2,marks?'class="perimMark" style="animation-delay:'+i*.22+'s"':'')).join(''))
}
function shape(c,s,t={}){
 const [w,h]=size(c);
 const art=c.map(([x,y])=>g(x*s,y*s,tile(s,x>=t.seam?'#b4e6de':undefined))).join('')+
  fence(c,s,!t.preview&&!t.done,t.lv===1)+
  (t.seam?line('M'+t.seam*s+' 0v'+h*s,orange,8,'stroke-dasharray="10 10"'):'')+
  (t.lv===19?box(0,0,w*s,h*s,0,'none','#729fc4',4,'stroke-dasharray="9 8"'):'');
 const cover=t.hidden!=null&&!t.done?g(c[t.hidden][0]*s,c[t.hidden][1]*s,
  box(-7,-7,s+14,s+14,12,'#72b6dd','white',4)+words(s/2,s/2,'?',s*.62,'white')):'';
 return g(-w*s/2,-h*s/2,art+cover)
}
function dots(n){
 return repeat(n,i=>dot((i%10-(Math.min(n,10)-1)/2)*20,Math.floor(i/10)*21,7.3,'#ffc236','#df8812',1.6))
}
function card(t,v,i,x,y,w,h){
 const hints=t.lv<=5&&t.options?.every(n=>n<=16);
 return g(x,y,btn('pick',i,group(t.hint===i?'zuRetry':'',
  box(-w/2,-h/2+5,w,h,24,'#edb651')+box(-w/2,-h/2,w,h,24,t.done&&t.order.includes(i)?'#fff099':'white','#ffb300',5)+
  (hints?g(0,-28,dots(v)):'')+words(0,hints?23:0,v,41,forest)),String(v)))
}
function garden(t){
 const {w,h,placed,cells,tiles,target,tally:clues}=t;
 const s=Math.min(112,450/h,684/w),c=placed.map(i=>cells[i]),p=length(c);
 const board=cells.map(([x,y],i)=>{
  const fixed=t.fixed.includes(i);
  const b=box(0,0,s,s,0,'transparent')+(placed.includes(i)?tile(s,fixed?'#67b666':'#a3e673'):box(3,3,s-6,s-6,10,'white','#a5d088',3));
  return g(x*s,y*s,fixed?b+dot(s/2,s/2,6,forest):btn('cell',i,b,'タイル '+(i+1)))
 }).join('')+fence(c,s,t.done)+
 (clues?clues.map((row,k)=>row.map((v,i)=>words(k?-29:(i+.5)*s,k?(i+.5)*s:-28,v,29,forest)).join('')).join(''):'');
 return words(500,42,t.lv===7?'１まい たそう':clues?'たて・よこの まいすうに あわせよう':'つながる かこいを つくろう',31,forest)+
  words(279,107,'タイル '+tiles+'まい',32,forest)+words(575,107,'さく '+target,34,brown)+g(797,96,dots(target))+
  g(500-w*s/2,384-h*s/2+(clues?16:0),group(t.hint==='board'?'zuRetry':'',board))+
  g(500,673,box(-290,-33,580,66,30,'#ffffffdc')+words(-139,0,'いま '+c.length+'まい',29,forest)+
   words(119,0,'さく '+p,29,p===target?forest:brown))
}
function draw(t){
 const {shapes,lv,options,mode}=t;
 const duration=lv===1?t.perimeters[0]*.22:1.2;
 let art='<style>@keyframes perimEdge{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}.perimTrace{stroke-dasharray:1;animation:perimEdge '+duration+'s linear both}@keyframes perimIn{from{visibility:hidden;opacity:0}to{visibility:visible;opacity:1}}.perimMark{animation:perimIn .14s both}.perimKeys{animation:perimIn .2s '+duration+'s both}</style>';
 if(mode==='build')return g(60,56,art+garden(t),1.06);
 art+=words(500,60,t.ask,35,forest);
 const n=shapes.length,compare=mode==='compare',side=n===1;
 const width=n===3?320:n===2?460:554;
 const s=Math.min(114,...shapes.flatMap(c=>[(width-65)/size(c)[0],(side?455:325)/size(c)[1]]));
 if([16,18].includes(lv)&&!t.done){
  art+=g(276,lv===16?264:363,repeat(t.tiles,i=>g(i%4*86-172,Math.floor(i/4)*86-126,tile(79))))+
   (lv===16?g(280,520,g(-71,-77,tile(72)+g(72,0,tile(72))+line('M72 0V72',orange,8))+
    words(0,46,'くっついた へん  × '+t.shared,29,brown)):'')
 }else art+=shapes.map((c,i)=>{
  const pos=t.chosen.indexOf(i),selected=pos>=0;
  const panel=box(-width/2+9,-207,width-18,414,30,selected?'#fff7cf':'#ffffffb8',compare?selected?orange:'#acd798':'none',4);
  const pic=(side?'':panel)+shape(c,s,t)+
   (t.done?g(0,side?270:204,box(-59,-29,118,58,24,'white',orange,4)+words(0,0,t.perimeters[i],35,brown)):
    selected?g(0,202,dot(0,0,32,'#ffcf46','white',4)+words(0,0,pos+1,35,brown)):'');
  return g(side?282:500+(i-(n-1)/2)*width,side?355:326,
   group(t.hint===i&&compare?'zuRetry':'',compare?btn('pick',i,pic,'かたち '+(i+1)):pic))
 }).join('');
 let keys='';
 if(compare&&(lv===6||lv===3))keys=card(t,'おなじ',2,500,625,265,96);
 if(options)keys=options.map((v,i)=>side?
  card(t,v,i,791,368+(i-(options.length-1)/2)*148,288,121):
  card(t,v,i,500+(i-(options.length-1)/2)*226,629,190,110)).join('');
 const wait=!t.done&&t.hint==null&&![16,18].includes(lv);
 return g(60,56,art+group(wait?'perimKeys':'',keys),1.06)
}
function answer(k,i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(k==='cell'){
  if(!q.open.includes(i))return;
  if(q.placed.includes(i))q.placed.splice(q.placed.indexOf(i),1);
  else if(q.placed.length<q.tiles)q.placed.push(i);
  else {q.hint='board';return nextMove()}
  if(q.placed.length<q.tiles)return nextMove();
  if(!accepts(q,q.placed)){
   if(q.lv===7)q.placed.pop();
   return wrong('board')
  }
 }else{
  if(q.chosen.includes(i))return;
  if(i!==q.order[q.chosen.length])return wrong(i);
  q.chosen.push(i);
  if(q.chosen.length<q.order.length)return nextMove()
 }
 q.done=true;win()
}
function preview(){return g(0,212,shape([[0,0],[0,1],[1,1],[2,1],[2,0]],106,{preview:true}))}
function bridge(t){
 if(!t)return '';
 const {mode,shapes,placed,cells,w,h,tally:clues,chosen}=t;
 // circuit の辺はすべて単位長。同じ閉路の上を一定の速さで一周する。
 function trace(c,s,delay=0){
  const pts=circuit(c);
  if(!pts)return '';
  const d='M'+pts.map(([x,y])=>[x*s,y*s]).join('L');
  const attr=`pathLength="1" class="bridgeStroke" style="--delay:${delay}ms;--duration:${880-delay}ms"`;
  const width=Math.min(10,s*.13);
  return group('bridgePen',line(d,'#ffb70e',width*1.45,attr)+line(d,'#fff998',width*.77,attr))
 }
 const hop=art=>group('bridgeHop',art,'style="--delay:.9s;--hop:-21px"');
 let art;
 if(mode==='build'){
  if(!w||!h||!Array.isArray(cells)||!cells.every(Array.isArray)||!Array.isArray(placed)||placed.length!==t.tiles||
   !Array.isArray(t.fixed)||!placed.every(i=>Array.isArray(cells[i])))return '';
  const s=Math.min(112,450/h,684/w),c=placed.map(i=>cells[i]);
  const board=cells.map(([x,y],i)=>{
   const fixed=t.fixed.includes(i);
   const face=placed.includes(i)?tile(s,fixed?'#67b666':'#a3e673'):box(3,3,s-6,s-6,10,'white','#a5d088',3);
   return g(x*s,y*s,face+(fixed?dot(s/2,s/2,6,forest):''))
  }).join('');
  art=g(500-w*s/2,384-h*s/2+(clues?16:0),hop(board+fence(c,s,false)+trace(c,s)))
 }else{
  if(!Array.isArray(shapes)||!shapes.length||!shapes.every(c=>Array.isArray(c)&&c.length&&c.every(Array.isArray))||
   !Array.isArray(chosen))return '';
  const n=shapes.length,side=n===1,width=n===3?320:n===2?460:554,compare=mode==='compare';
  const s=Math.min(114,...shapes.flatMap(c=>[(width-65)/size(c)[0],(side?455:325)/size(c)[1]]));
  art=shapes.map((c,i)=>{
   const pos=chosen.indexOf(i),selected=pos>=0,[cols,rows]=size(c);
   const panel=box(-width/2+9,-207,width-18,414,30,selected?'#fff7cf':'#ffffffb8',compare?selected?orange:'#acd798':'none',4);
   const pic=shape(c,s,{...t,done:true}),lit=!compare||!chosen.length||t.lv===6||selected;
   const glow=lit?g(-cols*s/2,-rows*s/2,trace(c,s,Math.max(0,pos)*90)):'';
   return g(side?282:500+(i-(n-1)/2)*width,side?355:326,(side?'':panel)+(lit?hop(pic+glow):pic))
  }).join('')
 }
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+g(60,56,art,1.06))
}
registerType('perim',{
 title:'まわりの ながさ',name:'周りの長さ',bar:'#287748',field:'#e3f4d7',preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('perim-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,i)=>i,describe:t=>({part:'gem',number:t.target,color:t.color})
});
