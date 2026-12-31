import {registerType,legacyLevel,seq,range,g,box,dot,line,group,action,words,keyCap,spark,coord,
 locked,q,page,state,nextMove,drawPuzzle,wrong,win} from '../core.js';
import {pick,shuffle,random} from './frac.js';

const modes=['vertical','horizontal','none','diagonal','two','complete','almost','standard','count','spin',
 'select','half','cross','everyday','draw','mirror','folded','trial','pairs','extreme'];
function spec(lv,st){
 const n=lv===14?9:[6,12].includes(lv)?st<=3?6:8:lv===20?st<3?9:11:
  lv<5?st<4?5:7:lv<10?st<4?7:9:st<3?7:9;
 return {lv,st,n,mode:modes[lv-1],legacy:legacyLevel(lv)}
}
// マスの中心が整数。斜線は y=x+p と x+y=p。軸は必ず外接矩形の中心を通る。
const axes=(x,y)=>[{kind:'v',p:x},{kind:'h',p:y},{kind:'d',p:y-x},{kind:'a',p:x+y}];
const same=(a,b)=>a.kind===b.kind&&a.p===b.p;
export function reflect([x,y],{kind,p}){
 return {v:[2*p-x,y],h:[x,2*p-y],d:[y-p,x+p],a:[p-y,p-x]}[kind]
}
export function solve(cells){
 const keys=new Set(cells.map(String));
 const mid=k=>{
  const a=cells.map(pt=>pt[k]);return (Math.min(...a)+Math.max(...a))/2
 };
 return axes(mid(0),mid(1)).filter(a=>cells.every(pt=>keys.has(String(reflect(pt,a)))))
}
const motifs=[
 ['001000100','011101110','111111111','111111111','011111110','001111100','000111000','000010000','000000000'],
 ['000010000','000111000','001111100','011111110','011111110','001111100','000111000','000010000','000010000'],
 ['010000010','111010111','111111111','011111110','000111000','011111110','011111110','001010100','000000000']
];
function shape(cfg,kind){
 const {n,st}=cfg,m=(n-1)/2,center=axes(m,m);
 if(kind==='life'){
  const motif=pick(motifs.slice(0,1+Math.floor(st/2)));
  const cells=motif.flatMap((s,y)=>[...s].flatMap((v,x)=>+v?[[x,y]]:[]));
  return {cells,truth:solve(cells)}
 }
 const num={none:0,almost:0,spin:0,two:2,diagonals:2,four:4}[kind]??1;
 // 中心から広げ、同じ軌道のマスをまとめて加える。近似対称では一つだけ崩す。
 const groupOf={v:[0],h:[1],d:[2],a:[3],two:[0,1],diagonals:[2,3],four:[0,1,2],almost:[0]}[kind]||[];
 for(let attempt=0;attempt<48;attempt++){
  const set=new Map();
  function add(pt){
   let pts=[pt];
   if(kind==='spin')pts.push(pt.map(v=>2*m-v));
   for(const k of groupOf)pts.push(...pts.map(z=>reflect(z,center[k])));
   pts.forEach(a=>set.set(String(a),a))
  }
  add([Math.floor(m),Math.floor(m)]);
  const goal=Math.floor(n*n*(.31+.04*st+random()*.12));
  while(set.size<goal){
   const frontier=[...set.values()].flatMap(([x,y])=>[[x-1,y],[x+1,y],[x,y-1],[x,y+1]])
    .filter(([x,y])=>x>=0&&x<n&&y>=0&&y<n&&!set.has(x+','+y));
   if(!frontier.length)break;
   add(pick(frontier))
  }
  if(kind==='almost'){
   const a=pick([...set.values()].filter(([x])=>x!==m));if(!a)continue;
   set.delete(String(a))
  }
  const cells=[...set.values()],truth=solve(cells);
  if(truth.length===num&&truth.every(a=>center.some(b=>same(a,b)))&&
   (num!==1||truth[0].kind===kind))return {cells,truth}
 }
 // 低い確率で条件が揃わないときも同じ対称群を持つ小さな格子形を使い、再度反射する。
 const fixed={
  v:[[0,0],[-1,0],[1,0],[0,1]],h:[[0,0],[0,-1],[0,1],[1,0]],
  d:[[0,0],[1,0],[0,1]],a:[[0,0],[1,0],[0,-1]],two:[[-1,0],[0,0],[1,0]],
  diagonals:[[-1,-1],[0,0],[1,1]],four:[[0,0],[-1,0],[1,0],[0,-1],[0,1]],spin:[[-1,-1],[0,-1],[0,0],[0,1],[1,1]]
 };
 const small=Number.isInteger(m)?fixed[kind]||[[-1,0],[0,0],[1,0],[-1,1]]:
  [[-1,-1],[0,-1],[-1,0],[0,0],[-2,0],[1,0]];
 const cells=small.map(pt=>pt.map(v=>v+Math.ceil(m)));
 return {cells,truth:solve(cells)}
}
function generate(cfg){
 const {lv,st,n}=cfg,m=(n-1)/2;
 const kind=pick([['v'],['h'],['v','h','none'],['d','a'],['two'],['v'],['almost','v'],
  ['v','h','d','a','two','almost'],['none','v','two','four'],['spin'],['none','v','two','four'],
  ['v'],['diagonals','two'],['life'],['v','h','a','d'],['v','h'],['v','h','d','a'],['two','four','almost'],
  ['a','d'],['a','d']][lv-1]);
 const {cells,truth}=shape(cfg,kind),color=pick(range(0,5));
 const decoys=lv<=2?[-1,1].map(dx=>({kind,p:m+dx})):axes(m,m);
 const size=lv<=2||lv===20?2:lv===8?3:lv<=4?2+(st>=3):4;
 const candidates=shuffle([...truth,...shuffle(decoys.filter(a=>!truth.some(b=>same(a,b)))).slice(0,size-truth.length)]);
 const answers=candidates.flatMap((a,i)=>truth.some(b=>same(a,b))?[i]:[]);
 const t={...cfg,cells,color,candidates,answers,found:[],dismissed:[],selected:-1,done:[],kind};
 if(lv===9)t.count=truth.length;
 if(lv===11){
  const others=shuffle(['none','v','two','four'].filter(k=>k!==kind)).slice(0,2);
  t.cards=shuffle([cells,...others.map(k=>shape(cfg,k).cells)]);
  t.count=truth.length;t.choice=t.cards.indexOf(cells)
 }
 if(lv===6||lv===12){
  t.targets=cells.filter(([x])=>x>m);
  if(lv===12){
   const half=t.targets,alt=shuffle(half).slice(0,2);
   t.cards=shuffle([half,...alt.map(pt=>half.filter(p=>p!==pt))]);t.choice=t.cards.indexOf(half)
  }
 }
 if(lv===16||lv===19){
  const a=truth[0],from=shuffle(cells.filter(p=>{
   const z=reflect(p,a);return p[0]+n*p[1]<z[0]+n*z[1]
  }));
  t.links=from.slice(0,(lv===16?1:3)+Math.floor(st/2)).map(pt=>[pt,reflect(pt,a)])
 }
 return t
}
const navy='#294477',tint='#e6f2ff',green='#0e946a',gold='#f1a022';
const fills=['#fa7b9e','#52b9f0','#ae90f3','#ffbb46','#58c9a6','#6899f7'];
const button=(a,art,label)=>action('jiku-'+a,art,label);
const pos=(n,d,pt)=>pt.map(v=>(v-(n-1)/2)*d);
function pixels(n,d,cells,fill){
 return cells.map(pt=>g(...pos(n,d,pt),box(-d*.475,-d*.475,d*.95,d*.95,d*.103,fill))).join('')
}
function geometry({kind,p},n,d){
 const m=(n-1)/2,v=Math.SQRT1_2;
 const [u,w,h]={v:[1,0,(p-m)*d],h:[0,1,(p-m)*d],d:[v,-v,-p*d*v],a:[v,v,(p-2*m)*d*v]}[kind];
 const x=h*u,y=h*w,r=(n*d/2+18)/Math.max(Math.abs(u),Math.abs(w));
 const ends=[-r,r].map(s=>[x+s*w,y-s*u]);
 const clip=sign=>[[0,-1],[1,-1],[1,1],[0,1]].map(([i,j])=>
  [x+1200*(sign*i*u-j*w),y+1200*(sign*i*w+j*u)]).join(' ');
 return {ends,u,w,h,clip}
}
// 折り線方向の成分を保ち、法線方向の距離を cos(θ) 倍する。軸上のマスも半分で切る。
function folded(t,d,i,finish){
 const {n,cells,candidates,answers}=t,{u,w,h,clip,ends}=geometry(candidates[i],n,d);
 const ok=answers.includes(i),id=finish?'axisBridge':'axisPlay';
 const part=(s,c)=>'<clipPath id="'+id+s+'"><polygon points="'+clip(s)+'"/></clipPath>'+
  group('',pixels(n,d,cells,c),'clip-path="url(#'+id+s+')"');
 const frames=seq(9,j=>{
  const k=Math.cos(Math.PI*j/8)-1;
  return '--f'+j+':'+[1+k*u*u,k*u*w,k*u*w,1+k*w*w,-h*k*u,-h*k*w].join(',')+';--v'+j+':.78'
 }).join(';');
 const animation=finish?'bridgeFold .83s ease-in-out .05s both':'bridgeFold .49s ease-in-out 0s 2 alternate both';
 return pixels(n,d,cells,'#dfebf7')+part(-1,'#70c6f3')+
  group('bridgeFold',part(1,ok?'#22cf94':'#ffaf48'),'style="'+frames+';animation:'+animation+'"')+
  line('M'+ends.join('L'),ok?green:gold,6,'stroke-dasharray="13 11"')
}
function axis(t,d,a,i){
 const {found,lv,selected}=t;
 if(t.dismissed.includes(i))return '';
 const {ends}=geometry(a,t.n,d),hit=found.includes(i),path='M'+ends.join('L'),c=hit?green:navy;
 const stroke=line(path,'#ffffffce',10)+line(path,c,5,hit?'':'stroke-dasharray="12 11"');
 const handles=ends.map(([x,y],j)=>{
  const k=i*2+j,mark=dot(x,y,18,selected===k?gold:c,'white',3)+dot(x,y,6,'white')+dot(x,y,29,'transparent');
  return lv===15?button('point-'+k,mark,'はしの てん'):mark
 }).join('');
 if(hit)return group('',stroke,'pointer-events="none"');
 if(lv===15)return handles;
 return button('axis-'+i,stroke+line(path,'transparent',39)+handles,'おって みる')
}
const num=k=>k?seq(k,i=>dot((i-(k-1)/2)*46,0,17,navy)).join(''):words(0,0,'ない',30,navy);
let folding=null;
function draw(t){
 const {lv,n,cells,candidates,color,answers,done,links}=t;
 const d=555/n,fold=folding?.t===t?folding.i:null;
 let grid=box(-319,-319,638,638,30,'white','#bcd7f3',5);
 grid+=seq(n+1,i=>{
  const p=d*(i-n/2),r=n*d/2;return line('M'+p+' '+(-r)+'V'+r+'M'+(-r)+' '+p+'H'+r,'#d9e5ef',2)
 }).join('');
 const half=!!t.targets;
 const visible=half?cells.filter(([x,y])=>x<n/2||done.includes(y*n+x)||t.solved):cells;
 grid+=fold!=null?folded(t,d,fold,false):pixels(n,d,visible,fills[color]);
 if(fold==null){
  if(links||half||lv===9||lv===11){
   if(half||links||t.solved)for(const i of answers){
    grid+=line('M'+geometry(candidates[i],n,d).ends.join('L'),navy,5,'stroke-dasharray="10 10"')
   }
   if(lv===6&&!t.solved)grid+=seq(n*n,i=>{
    if(i%n<n/2)return '';
    const [x,y]=pos(n,d,[i%n,Math.floor(i/n)]);
    return button('cell-'+i,box(x-d/2,y-d/2,d,d,6,t.hint===i?'#ffabaa':'transparent'),'うつす')
   }).join('');
   if(links){
    links.forEach(([p,r],j)=>{
     if(j>done.length)return;
     const c=j===done.length?gold:green;
     grid+=dot(...pos(n,d,p),d*.22,c,'white',4);
     if(j<done.length)grid+=dot(...pos(n,d,r),d*.22,c,'white',4)
    });
    grid+=cells.map(([x,y])=>button('cell-'+(x+n*y),g(...pos(n,d,[x,y]),
     box(-d/2,-d/2,d,d,8,t.hint===x+n*y?'#fcad9f':'transparent')),'おなじ てん')).join('')
   }
  }else grid+=group('',candidates.map((a,i)=>axis(t,d,a,i)).join(''),'id="jikuAxes"')
 }
 const board=g(445,434,group(t.hint===-1?'zuRetry':'',grid));
 if(lv===11&&!t.solved){
  return g(590,176,num(t.count),1.35)+t.cards.map((card,i)=>button('card-'+i,group(t.hint===i?'zuRetry':'',
   keyCap(590+(i-1)*371,480,340,351,pixels(n,289/n,card,fills[color]),false,'white',navy)),'かたち')).join('')
 }
 let side='';
 if(lv===9){
  side=[0,1,2,4].map((k,j)=>button('count-'+k,group(t.hint===k?'zuRetry':'',
   keyCap(970,206+147*j,260,97,num(k),false,'white',navy)),'じくの かず')).join('')
 }else if(lv===12){
  side=t.cards.map((card,i)=>button('card-'+i,group(t.hint===i?'zuRetry':'',keyCap(969,205+222*i,217,194,
   g(-44,0,line('M0 -81V81',navy,3,'stroke-dasharray="6 6"')+pixels(n,164/n,card,fills[color])),false,'white',navy)),'はんぶん')).join('')
 }else if(lv!==11){
  if(lv===17){
   const u=213/n,{clip}=geometry(candidates[answers[0]],n,u);
   side+=g(965,295,box(-127,-127,254,254,25,'white')+
    '<clipPath id="axisResult"><polygon points="'+clip(-1)+'"/></clipPath>'+
    group('',pixels(n,u,cells,green),'clip-path="url(#axisResult)"'))
  }
  if([3,7,8,10,18].includes(lv))side+=button('none',keyCap(966,586,244,106,num(0),false,'white',gold),'ない');
  if(lv===6||links)side+=g(953,425,line('M-92 0H92M0 -67V67',navy,4,'stroke-dasharray="7 8"')+
   dot(-68,0,20,gold,'white',4)+dot(68,0,20,green,'white',4))
 }
 return board+side
}
// 線が交わる付近では描画順に依存せず、押した位置に一番近い未選択の線を選ぶ。
function afterDraw(){
 const axesLayer=document.getElementById('jikuAxes');
 if(!axesLayer)return;
 axesLayer.onpointerdown=e=>{
  if(e.target.localName!=='path')return;
  const node=e.target.closest('[data-act]'),p=coord(e);
  if(!node)return;
  const original=node.dataset.act;
  let best=Infinity;
  q.candidates.forEach((a,i)=>{
   if(q.found.includes(i)||q.dismissed.includes(i))return;
   const {u,w,h}=geometry(a,q.n,555/q.n),dist=Math.abs((p.x-445)*u+(p.y-434)*w-h);
   if(dist<best){best=dist;node.dataset.act='jiku-axis-'+i}
  })
  setTimeout(()=>{node.dataset.act=original},0)
 }
}
function checkAxis(i){
 const t=q;
 if(!t.candidates[i]||t.found.includes(i)||t.dismissed.includes(i))return;
 folding={t,i};drawPuzzle();
 setTimeout(()=>{
  if(folding?.t!==t)return;
  folding=null;
  if(q!==t||page!=='play')return;
  if(!t.answers.includes(i)){t.dismissed.push(i);return wrong(-1)}
  t.found.push(i);
  if(t.found.length===t.answers.length)return win();
  nextMove()
 },995)
}
function answer(k,i){
 if(locked||folding?.t===q)return;
 state.session.touched=true;q.hint=null;
 const {answers,lv,n,done}=q;
 if(k==='axis')return checkAxis(i);
 if(k==='none')return answers.length?wrong(-1):win();
 if(k==='point'){
  if(q.selected<0){q.selected=i;return nextMove()}
  const a=q.selected;q.selected=-1;
  return (a^1)===i?checkAxis(Math.floor(i/2)):wrong(-1)
 }
 if(k==='cell'){
  if(done.includes(i))return;
  const target=q.links?[q.links[done.length][1]]:q.targets;
  if(!target.some(([x,y])=>x+n*y===i))return wrong(i);
  done.push(i);if(done.length<(q.links||q.targets).length)return nextMove()
 }else if(k==='count'||k==='card'){
  if(i!==(k==='count'?q.count:q.choice))return wrong(i)
 }else return;
 q.solved=true;q.found=answers.slice();win()
}
function preview(){
 const cells=motifs[0].flatMap((s,y)=>[...s].flatMap((v,x)=>+v?[[x,y]]:[]));
 return g(0,219,box(-177,-180,354,354,33,'white')+pixels(9,34,cells,fills[0])+
  line('M0 -154V151',navy,7,'stroke-dasharray="11 11"')+dot(0,-155,13,navy)+dot(0,151,13,navy))
}
function bridge(t){
 if(!t?.cells?.length||!t.found)return '';
 const i=t.found.at(-1),art=i==null?group('bridgeHop',pixels(t.n,522/t.n,t.cells,fills[t.color])):folded(t,522/t.n,i,true);
 const stars=seq(12,j=>g(0,0,g(0,-256,group('bridgeFlash',spark(0,0,28,j%2?'#ffbd28':'#39c3b2'),
  'style="--delay:'+(.66+j*.014)+'s"')),1,j*30)).join('');
 return group('bridgeTrack',box(0,0,1180,820,0,tint)+g(590,430,box(-317,-317,634,634,35,'white')+art+stars))
}
registerType('jiku',{
 title:'たいしょうの じく',name:'対称の軸',field:tint,bar:navy,preview,spec,generate,draw,afterDraw,bridge,answer,
 action:a=>{if(!a.startsWith('jiku-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,i)=>i,describe:t=>({part:'shape',kind:'star',number:3,colors:[t.color,3,1],color:t.color})
});
