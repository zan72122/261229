import {registerType,repeat as all,pick,q,locked,state,wrong,win,nextMove,action,
 g as at,box,dot,oval,line,path,group,sky,shuffle,question,keyCap} from '../core.js';

// 種モックと同じ 1000×720 の座標で、共通バーの下に収める。
const frame=art=>at(590,56,at(-500,0,art),764/720);
const use=(id,x=0,y=0,s=1,more='')=>`<use href="#jugs-${id}" transform="translate(${x} ${y}) scale(${s})" ${more}/>`;
const grad=(id,...colors)=>`<linearGradient id="jugs-${id}" x2="0" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const background=()=>frame(`<defs>
<linearGradient id="jugs-gold" x2="0" y2="1"><stop stop-color="#fff88a"/><stop offset=".53" stop-color="#ffda39"/><stop offset="1" stop-color="#ffa825"/></linearGradient>
<path id="jugs-star" d="M-8 -40 Q0 -57 8 -40 L17 -21 39 -18 Q57 -16 43 -2 L28 12 32 34 Q35 51 19 43 L0 33 -19 43 Q-35 51 -32 34 L-28 12 -43 -2 Q-57 -16 -39 -18 L-17 -21Z"/>
<path id="jugs-gleam" d="M0 -16Q2 -2 13 0Q2 2 0 16Q-2 2 -13 0Q-2 -2 0 -16Z"/>
`+
grad('wet','#68e4ff','#27bef6','#198dea')+grad('metal','#f7ffff','#c1e1ee','#8bbad6')+
  grad('shelf','#c1f3fc','#6ccfe4')+grad('button','#fff','#e3f7fa')+`
  <linearGradient id="jugs-glass"><stop stop-color="#91daed"/><stop offset=".16" stop-color="#ffffff"/><stop offset=".51" stop-color="#f5feff"/><stop offset=".94" stop-color="#cdeffa"/><stop offset="1" stop-color="#8ccbe8"/></linearGradient>
  <pattern id="jugs-tiles" patternUnits="userSpaceOnUse" width="122" height="122">
    <rect x="1" y="1" width="120" height="120" rx="14" fill="#e1fbff"/>
    <path d="M8 37V16Q8 7 18 7H85" stroke="white" stroke-width="5" fill="none" opacity=".9"/>
  </pattern>
  <path id="jugs-drop" d="M0 -16C-5 -8 -13 0 -13 6A13 13 0 0 0 13 6C13 0 5 -8 0 -16Z" fill="url(#jugs-wet)" stroke="#1a8fcb" stroke-width="2.8"/>
  <g id="jugs-faucet" stroke="#407a9e" stroke-width="5">
    <rect x="-125" y="-57" width="37" height="75" rx="11" fill="url(#jugs-metal)"/>
    <path d="M-102 -36H-20Q22 -36 22 2H-20Q-20 -1 -29 -1H-102Z" fill="url(#jugs-metal)"/>
    <path d="M-92 -27H-20Q7 -26 10 -11" fill="none" stroke="#fff" stroke-width="7"/>
    <rect x="-26" y="-5" width="52" height="20" rx="6" fill="url(#jugs-metal)"/>
    <rect x="-75" y="-62" width="16" height="28" rx="4" fill="url(#jugs-metal)"/>
    <rect x="-98" y="-76" width="63" height="21" rx="10" fill="#ff7b7f" stroke="#bc4e5e"/>
    <path d="M-88 -69H-63" stroke="#ffd1b9" stroke-width="5"/>
  </g>
  <g id="jugs-cup" stroke="#356f96" stroke-width="5">
    <path d="M-25 -31L-20 22Q-20 30 -12 30H12Q20 30 20 22L25 -31Z" fill="#d7f7ff"/>
    <path d="M-18 -6H18L15 21Q15 25 10 25H-10Q-15 25 -15 21Z" fill="#3ecbff" stroke="none"/>
    <path d="M-29 -31H29M-13 -17L-11 8" stroke="#356f96"/><path d="M-13 -17L-11 8" stroke="white"/>
  </g>`+`</defs>`+
`<rect x="-1300" y="-900" width="3600" height="2400" fill="#beebf5"/>
  <rect x="-1300" y="-900" width="3600" height="1370" fill="url(#jugs-tiles)"/>
  <rect x="-1300" y="458" width="3600" height="1130" fill="#6ac9e4"/>
  <rect x="-1300" y="456" width="3600" height="264" fill="url(#jugs-shelf)"/>
  <path d="M-1400 457H2400" stroke="#fff" stroke-width="9"/>
  ${[[50,88,26],[93,46,11],[489,232,21],[935,358,34],[888,400,12],[110,335,16],[543,335,12],[832,123,19],[873,96,10]].map(([x,y,r])=>at(x,y,`<circle r="26" fill="white" fill-opacity=".27" stroke="#8bd3e9" stroke-width="3"/><path d="M-18 -6Q-16 -15 -8 -17" stroke="white" stroke-width="7" fill="none"/>`,r/26)).join('')}
  <path d="M-1300 548H2400" stroke="#439dc6" stroke-width="10"/>
  <path d="M-1300 543H2400" stroke="#efffff" stroke-width="7"/>`);

const modes=['full','units','subtract','one','left','reuse','both','three','drain','factor',
 'threeBoth','twins','twoLarge','difference','discardFirst','conserve','previous','branch','combine','split'];
// 前半の各行は [容量A, 容量B, 目標量]。目標が1つならどの容器で作ってもよい。
const pairs={
 5:[[5,3,4],[6,5,3],[7,4,5],[8,5,4],[9,5,7]],
 6:[[7,4,2],[8,5,1],[9,4,2],[10,7,2],[11,6,3]],
 9:[[5,4,2],[7,3,5],[8,3,4],[9,7,1],[10,7,5]],
 10:[[6,4,2],[8,6,2],[10,6,8],[12,10,6],[16,10,8]],
 15:[[5,3,4],[7,4,2],[8,5,4],[9,7,1],[10,7,5]],
 18:[[7,3,5],[8,5,4],[9,5,7],[10,7,5],[11,7,9]],
 19:[[8,3,7],[9,4,7],[11,4,9],[12,5,11],[13,5,9]]
};
function spec(lv,st){
 const d=st-1,b=3+d,h=4+d,large=[5,7,7,9,11][d];
 const [a,c,v]=pairs[lv]?.[d]||[];
 const [caps,targets]=({
  1:[[5+d,3+d],[5+d]],
  2:[[7+2*d,2],[4+2*d]],
  3:[[5+2*d,3+d],[2+d]],
  4:[[b,2*b-1],[1]],
  7:[[5+2*d,b],[2+d,b]],
  8:[[6+d,4+d,3],[5+d]],
  11:[[7+d,5+d,3],[4+d,2]],
  12:[[2*b+1,b],[b,b]],
  13:[[8+d,7+d,3],[6+d]],
  14:[[8+2*d,5+d],[3+d]],
  16:[[8+2*d,5+d],[3+d,5+d]],
  17:[[5+2*d,b],[1,b]],
  20:[[2*h,large,2*h-large],[h,h]]
 })[lv]||[[a,c],[v]];
 const closed=lv===16||lv===20;
 const start=caps.map((cap,i)=>lv===15||closed&&i===0?cap:0);
 return {lv,st,mode:modes[lv-1],caps,targets,start,closed}
}
const measured=(t,a)=>t.targets.length===1?a.includes(t.targets[0]):t.targets.every((v,i)=>v===a[i]);
function water(t,a,op,i,j){
 const b=a.slice();
 if(op==='pour'){
  if(i===j||a[j]==null)return null;
  const amount=Math.min(a[i],t.caps[j]-a[j]);
  b[i]-=amount;b[j]+=amount
 }else if(!t.closed&&op==='fill')b[i]=t.caps[i];
 else if(!t.closed&&op==='empty')b[i]=0;
 return b[i]===a[i]?null:b
}
function steps(t,a){
 const next=[];
 for(let i=0;i<a.length;i++){
  for(const op of ['fill','empty',...a.map((_,j)=>j)]){
   const move=typeof op==='number'?['pour',i,op]:[op,i];
   const end=water(t,a,...move);
   if(end)next.push({move,end})
  }
 }
 return next
}
// BFS の辺はボタン操作と共通。2目標は同じ状態で同時に照合する。
export function solve(t,start=t.start){
 const queue=[{end:start}],seen=new Set([start.join()]);
 for(const node of queue){
  if(measured(t,node.end)){
   const route=[];
   for(let p=node;p.move;p=p.prev)route.push(p.move);
   return route.reverse()
  }
  for(const edge of steps(t,node.end)){
   const key=edge.end.join();
   if(!seen.has(key)){seen.add(key);queue.push({...edge,prev:node})}
  }
 }
 return null
}
function generate(cfg){
 for(let attempt=0;attempt<6;attempt++){
  const start=cfg.start.slice(),caps=cfg.caps.slice(),targets=cfg.targets.slice();
  // 容量の差や移す回数を保ったまま、同じステップ内でも数を変える。
  if(attempt===0){
   if(cfg.lv===1&&cfg.st>1)caps[1]=pick([2,3,4])+cfg.st-1;
   if(cfg.lv===2&&cfg.st>1)caps[0]+=pick([0,2,4]);
   if([7,12,13,14,17].includes(cfg.lv)){
    const d=pick([0,1,2]);
    if(cfg.lv===7){caps[0]+=d;targets[0]+=d}
    if(cfg.lv===12){caps[0]+=d}
    if(cfg.lv===13){caps[0]+=d;caps[1]+=d;targets[0]+=d}
    if(cfg.lv===14){caps[0]+=d;caps[1]+=d}
    if(cfg.lv===17){caps[0]+=2*d;caps[1]+=d;targets[1]+=d}
   }
  }
  if(cfg.lv===16){
   // 初めから両方に水がある。注ぐ向きでどちらの水が余るかを読む。
   start[1]=1+Math.floor(Math.random()*(cfg.caps[1]-1));start[0]-=start[1]
  }
  const t={...cfg,caps,targets,start,amounts:start.slice(),selected:0,aim:false,color:pick([1,2,4]),
   mirror:pick([true,false]),last:null};
  const route=solve(t);
  if(!route?.length)continue;
  t.distance=route.length;
  if(t.lv===17){
   // 完成から順に、1手前の水面をたどる。もう一方は1手で戻れない状態。
   const states=[start];
   for(const step of route)states.push(water(t,states.at(-1),...step));
   t.reverse=[];
   for(let i=route.length;i>route.length-t.st-1;i--){
    const goal=states[i],traps=states.filter(b=>b!==goal&&
     !steps(t,b).some(e=>e.end.join()===goal.join()));
    if(!traps.length)break;
    t.reverse.push({goal,options:shuffle([states[i-1],pick(traps)])})
   }
   if(t.reverse.length!==t.st+1)continue
  }
  if(t.lv===18){
   // 空の状態から選べる2手。どちらの枝でもやり直さずに続けられる。
   t.openings=steps(t,start).filter(e=>solve(t,e.end)).map(e=>e.move[1]);
   if(t.openings.length!==2)continue
  }
  return t
 }
 throw Error('水の手順を確認してください '+cfg.lv)
}
function answer(id){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(q.reverse?.length){
  const {goal,options}=q.reverse[0];
  if(!steps(q,options[+id.slice(1)]).some(e=>e.end.join()===goal.join()))return wrong(id);
  q.reverse.shift();return nextMove()
 }
 if(id==='reset'){
  q.amounts=q.start.slice();q.aim=false;q.selected=0;q.last=null;return nextMove()
 }
 if(id[0]==='f'&&id!=='fill'&&q.openings?.includes(+id.slice(1))){
  q.selected=+id.slice(1);id='fill'
 }
 const i=q.selected;
 if(id[0]==='j'&&!q.aim){
  q.selected=+id.slice(1);q.last=null;return nextMove()
 }
 if(id==='pour'&&q.caps.length===3){
  if(!q.amounts[i])return wrong(id);
  q.aim=!q.aim;return nextMove()
 }
 const op=q.aim&&id[0]==='j'?'pour':id,j=id[0]==='j'?+id.slice(1):1-i;
 q.aim=false;
 if(op==='pour'&&j===i)return nextMove();
 const end=water(q,q.amounts,op,i,j);
 if(!end)return wrong(id);
 q.last={op,i,j,from:q.amounts};q.amounts=end;
 return measured(q,end)?win():nextMove()
}
const floor=477;
function glass(t,i,unit){
 const cap=t.caps[i],h=cap*unit+12,v=t.amounts[i],z=v*unit;
 const old=(t.last?.from[i]??v)*unit,clip='jugs-clip'+i;
 const shape=`M-105 ${-h}V-22Q-105 0 -83 0H83Q105 0 105 -22V${-h}Z`;
 const goal=t.targets.length===1?t.targets[0]:t.targets[i];
 const target=goal&&cap>=goal?at(0,-unit*goal,
  oval(0,0,104,9,'#ffafce66')+line('M-102 0H102',sky,8)+line('M-102 0H102','#e35182',5,'stroke-dasharray="13 12"')+
  use('star',122,0,.49,'fill="url(#jugs-gold)" stroke="#d37353" stroke-width="6"')):'';
 return path(shape,'url(#jugs-glass)','#378caf',7,'fill-opacity=".84"')+
  `<clipPath id="${clip}"><path d="${shape}"/></clipPath>`+
  oval(0,-h,117,12,'#dcf9ff','#3888ac',5)+
  `<g clip-path="url(#${clip})"><g transform="translate(0 ${-z})">
  ${old!==z?`<animateTransform attributeName="transform" type="translate" from="0 ${-old}" to="0 ${-z}" dur=".36s"/>`:''}
  ${box(-105,0,210,390,0,'url(#jugs-wet)')+line('M-105 3H105','#affaff',5)+
   all(8,j=>dot(-69+(j*59)%144,16+(j*43)%162,3+j%4,'#c5faff99'))}</g></g>`+
  path(shape,'none','#378caf',6)+line(`M-116 ${-h}a116 12 0 0 0 232 0`,'#3888ac',5)+
  line(`M-86 ${20-h}V${-h*.33}M86 -19q-3 8 -18 8h-28`,sky,8)+target
}
const buttonArt={
 fill:()=>use('faucet',33,10,.7)+use('drop',32,35,.57),
 empty:()=>at(-17,-15,use('cup'),.92,75)+use('drop',23,15,.58)+use('drop',37,3,.37)+
  oval(0,39,42,10,'#9fcdd8','#397f98',4)+line('M-20 38H20','#397f98',6),
 pour:()=>at(-33,-17,use('cup'),.82,62)+use('drop',19,-17,.47)+use('cup',32,22,.8),
 reset:()=>line('M-26 -13A30 30 0 1 1 -29 10','#3286b0',10)+path('M-40 -39L-38 -4L-4 -14Z','#3286b0')
};
function draw(t){
 const {caps,amounts,selected,aim}=t,n=caps.length;
 const {goal,options}=t.reverse?.[0]||{};
 const unit=Math.min(58,322/Math.max(...caps));
 const x=i=>500+(i-(n-1)/2)*(n===3?323:430)*(t.mirror?-1:1);
 const tap=(id,art,label)=>action('jugs-'+id,group(t.hint===id?'zuRetry':'',art),label);
 let art=all(n,i=>{
  const hot=selected===i,lit=aim&&i!==selected,top=Math.min(231,floor-unit*caps[i]-33);
  const label=(i+1)+'ばんの うつわ '+amounts[i]+' / '+caps[i];
  const model=options?{...t,amounts:goal,targets:goal}:t;
  const base=oval(0,492,149,32,'#3d96c255')+
   oval(0,485,144,32,hot?'#ffda62':'#ecfeff',hot?'#e2a126':'#56abca',5)+
   oval(0,483,128,23,hot?'#fff4ac':'#b4e7f3');
  const hint=lit?group('pulse',box(-149,top,298,531-top,38,'#fff7ab88','#ffaa36',6)):'';
  const cup=base+hint+at(0,floor,group(locked?'beat':'',glass(model,i,unit)))+
   box(-149,top,298,531-top,30,'transparent');
  return at(x(i),0,options?cup:tap('j'+i,cup,label))
 });
 if(options){
  art+=at(500,268,question(0,0,1.2,'#3980ad')+line('M0 59V125M-18 77L0 58L18 77','#3980ad',9));
  return frame(art+options.map((a,i)=>tap('a'+i,keyCap(286+i*428,624,327,146,
   a.map((v,j)=>at((j-.5)*(t.mirror?-117:117),47,box(-40,-caps[j]*unit*.29,80,caps[j]*unit*.29,6,sky,'#338bb8',5)+
    box(-36,-v*unit*.29,72,v*unit*.29,4,'#27bef6'))).join('')),a.join(' と '))).join(''))
 }
 const branch=t.openings&&!amounts.some(Boolean);
 if(!t.closed&&!aim)for(const i of branch?t.openings:[selected]){
  art+=at(x(i),82,tap(branch?'f'+i:'fill',use('faucet')+group('pulse',use('drop',0,33,.71))+
   box(-133,-79,171,123,20,'transparent'),(i+1)+'ばんに みずを いれる'))
 }
 if(t.last?.op==='pour'){
  const a=x(t.last.i),b=x(t.last.j),sign=Math.sign(b-a);
  art+=at((a+b)/2,75,group('zuReturn',line('M-65 0H65M48 -17L65 0L48 17','#208cce',10)+use('drop',0,0)),1,sign>0?0:180)
 }
 const controls=t.closed?['pour','reset']:['fill','empty','pour','reset'];
 art+=controls.map((id,i)=>at(500+(i-(controls.length-1)/2)*202,624,tap(id,
  box(-84,-54,168,124,48,'#428db5','#2779a1',5)+
  box(-84,-61,168,121,48,id==='pour'&&aim?'#fff39a':'url(#jugs-button)','#2779a1',5)+buttonArt[id](),
  {fill:'いっぱいにする',empty:'からにする',pour:'ほかの うつわに そそぐ',reset:'はじめから'}[id]))).join('');
 if(branch)art+=question(500,92,.96,'#318cb2');
 return frame(art)
}
function preview(){
 return at(0,348,all(2,i=>at((i-.5)*176,0,box(-71,i?-165:-256,142,i?165:256,18,sky,'#297fac',6)+
  box(-63,i?-103:-187,126,i?95:179,14,'#29bcfa')+line('M-70 -101H70','#eb598b',7,'stroke-dasharray="9 12"'))))
}
function bridge(t){
 if(!t||![t.caps,t.amounts,t.targets].every(Array.isArray)||t.amounts.length!==t.caps.length||
  !t.targets.length||!measured(t,t.amounts))return '';
 const {caps,amounts,targets,mirror}=t,n=caps.length,unit=Math.min(58,322/Math.max(...caps));
 // 注ぐ途中の水位には戻さず、目標を満たした容器の水面だけを揺らす。
 const model={...t,last:null};
 const cups=amounts.map((v,i)=>{
  const x=500+(i-(n-1)/2)*(n===3?323:430)*(mirror?-1:1),hot=t.selected===i;
  const hit=v===(targets.length===1?targets[0]:targets[i]);
  const base=oval(0,492,149,32,'#3d96c255')+
   oval(0,485,144,32,hot?'#ffda62':'#ecfeff',hot?'#e2a126':'#56abca',5)+
   oval(0,483,128,23,hot?'#fff4ac':'#b4e7f3');
  const cup=group(hit?'bridgeHop bridgeWater':'bridgeHop',glass(model,i,unit),
   `style="--delay:${(mirror?n-1-i:i)*215}ms;--hop:-16px"`);
  const light=hit?at(0,-caps[i]*unit-81,group('bridgeFlash',
   use('star',0,0,.91,'fill="url(#jugs-gold)" stroke="#d37353" stroke-width="5"')+
   use('gleam',-14,-15,.72,'fill="white"'))):'';
  return at(x,0,base+at(0,floor,cup+light))
 }).join('');
 const defs=background().match(/<defs>[\s\S]*?<\/defs>/)[0];
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+defs+frame(cups))
}
registerType('jugs',{
 title:'みずを はかる',name:'水を量る',field:'#d9f7ff',bar:'#239ccd',background,spec,generate,preview,draw,bridge,answer,
 action:a=>{if(!a.startsWith('jugs-'))return false;answer(a.slice(5));return true},
 hint:(t,id)=>id,describe:t=>({part:'gem',number:t.targets.reduce((a,b)=>a+b),color:t.color})
});
