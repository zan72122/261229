import {registerType,legacyLevel,seq,range,sum,g,box,dot,oval,path,line,words,group,keyCap,action,
 apple,orange,starShape,eyes,locked,q,state,nextMove,wrong,win} from '../core.js';
import {pick,shuffle,random} from './frac.js';

// グラフ、つなぐ、ひとりで共用。輪郭と色の両方で見分けられる絵。
export const names=['うさぎ','ねこ','かえる','ぶどう','りんご','みかん'];
export const inks=['#f374a4','#f4a52b','#28bd88','#a679ed','#ec4955','#f5812c'];
export function picture(i){
 if(i===4)return apple(0);
 if(i===5)return orange(1);
 if(i===3)return path('M0 -22Q-8 -46 21 -48Q43 -37 11 -25Z','#58b94e','#328a42',3)+
  [[0,30],[-13,9],[13,9],[-24,-14],[24,-14],[0,-18]].map(([x,y])=>
   dot(x,y,17,'#ad77f0','#7640b8',3)+oval(x-5,y-6,5,4,'#eddafa')).join('')+eyes(0,6,.84,3);
 if(i===2)return [-1,1].map(s=>dot(24*s,-19,19,'#45d794','#16835c',3)).join('')+
  oval(0,6,44,33,'#45d794','#16835c',3)+oval(0,20,34,17,'#c5ffae')+
  [-1,1].map(s=>dot(23*s,-18,12,'white')+dot(21*s,-17,6,'#284951')+dot(20*s,-20,2,'white')+
   oval(29*s,5,7,4,'#ffa1a4')).join('')+line('M-10 5Q0 16 10 5','#235647',3);
 const cat=i===1,face=cat?'#ffbc42':'#ff99bc',edge=cat?'#b7662e':'#cb507a';
 const ears=[-1,1].map(s=>g(23*s,-16,cat?
  path('M-17 1L0 -28Q4 -32 14 -17L17 8Z',face,edge,3)+path('M-8 -3L1 -20L10 -3Z','#ff908b'):
  oval(0,-5,13,27,face,edge,3)+oval(0,-7,7,19,'#ffe0e4'),1,s*12)).join('');
 return ears+oval(0,9,42,34,face,edge,3)+oval(0,17,32,22,'#fff5dd')+
  (cat?line('M-10 -20L-8 -12M0 -23V-12M10 -20L8 -12','#df7730',5):'')+eyes(0,12,1,i,18)
}
const modes=['one','two','close','bar','repair','four','total','standard','double','scenes',
 'five','rescale','rank','missing','classify','convert','restore','scale','link','large'];
function spec(lv,st){
 const n=[1,2,3,2+(st>2),3,4,3,3+(st>3),3,4,2+(st>3),3,3+(st>2),4,3,4,3,3,4,5][lv-1];
 const unit=lv===11?5:[9,12,16,18,19].includes(lv)?2:1;
 const limit=lv===20?8+st:lv===18?5:lv===11?2+Math.ceil(st/2):3+Math.ceil(st/2);
 return {lv,st,n,mode:modes[lv-1],unit,limit,legacy:legacyLevel(lv)}
}
// 高さは常に実物の個数で保持。目盛りを変えても量は変化しない。
function generate(cfg){
 const {n,lv,st,limit,unit}=cfg,marks=shuffle(range(0,5)).slice(0,n);
 const kind=[4,6,13,14,16,20].includes(lv)||lv===8&&pick([false,true])?'bar':'pict';
 let counts=seq(n,i=>unit*pick(range(Math.max(1,limit-3),limit-1)));
 counts[0]=unit*limit;
 if(lv===1)counts=[1+st];
 if(lv===3||lv===13)counts=seq(n,i=>limit-i);
 if(lv===9||lv===12)counts[0]--;
 if(lv===18)counts=[10,st<3?2:6,st<4?4:8];
 counts=shuffle(counts);
 if(lv===13&&counts.every((v,i)=>!i||v<counts[i-1]))counts.reverse();
 const source=counts.flatMap((c,i)=>seq(c,()=>i));
 const items=lv===10?[...shuffle(source.filter(i=>i<2)),...shuffle(source.filter(i=>i>=2))]:shuffle(source);
 const shapes=shuffle(items.map((_,i)=>i%n));
 const objects=items.map((k,i)=>({k,shape:shapes[i],dx:random()-.5,dy:random()-.5}));
 const missing=lv===14?pick(range(0,n-1)):-1;
 const heights=counts.map((c,i)=>lv===5?c===limit||i===0?c-1:c+1:lv===14&&i!==missing?c:0);
 return {...cfg,marks,counts,kind,objects,heights,missing,byShape:false,order:range(0,n-1),
  swap:-1,color:pick(range(0,5))}
}
export function solve(t){
 return t.byShape?t.counts.map((_,k)=>t.objects.filter(o=>o.shape===k).length):t.counts
}
const mint='#e1f8ec',navy='#225776',green='#098866',gold='#efa631';
const button=(name,art,label)=>action('tsukuru-'+name,art,label);
function shape(k,c){
 return (k===0?dot(0,0,40,c,navy,3):k===1?box(-36,-36,72,72,10,c,navy,3):path(starShape(46),c,navy,3))+
  oval(-12,-16,8,5,'#ffffffaa')
}
const ink=(t,k)=>t.byShape?'#6caad7':inks[t.marks[k]];
const icon=(t,k)=>t.lv!==15?picture(t.marks[k]):t.byShape?shape(k,'#a3d7ff'):shape(0,ink(t,k));
const dots=(n,c,r=8)=>seq(n,i=>dot((i-(n-1)/2)*r*2.6,0,r,c)).join('');
function scene(t,items,x,y,w,h){
 const total=items.length,rows=Math.max(1,Math.ceil(Math.sqrt(total*h/w))),cols=Math.ceil(total/rows);
 const dx=(w-20)/cols,dy=(h-18)/rows,size=Math.min(dx,dy,106)*.82;
 let art=box(x,y,w,h,28,'#c5edff','white',7)+
  path('M'+x+' '+(y+h*.53)+'q'+w*.22+' '+(-h*.2)+' '+w*.56+' 0t'+w*.44+' 0v'+(h*.47-29)+
   'q0 29 -29 29h'+(58-w)+'q-29 0 -29 -29Z','#b2e88c');
 items.forEach(({k,shape:s,dx:u,dy:v},i)=>{
  const r=Math.floor(i/cols),qty=Math.min(cols,total-r*cols);
  const cx=x+w/2+(i%cols-(qty-1)/2+u*.13)*dx,cy=y+9+(r+.5+v*.12)*dy;
  art+=g(cx,cy,oval(0,45,35,6,'#15552a29')+(t.lv===15?shape(s,ink({...t,byShape:false},k)):picture(t.marks[k])),size/100,0,
   'data-item="'+(t.byShape?s:k)+'"')
 });
 return art
}
function source(t){
 const {lv,objects,n,counts}=t;
 if(lv===10)return [0,1].map(i=>scene(t,objects.filter(o=>Math.floor(o.k/2)===i),51+441*i,84,421,222)).join('');
 if(lv===14){
  const total=sum(counts);
  return box(51,84,862,222,28,'white')+seq(total,i=>dot(482+((i%10)-(Math.min(total-10*Math.floor(i/10),10)-1)/2)*68,
   195+(Math.floor(i/10)-(Math.ceil(total/10)-1)/2)*60,20,navy)).join('')
 }
 if(lv===19){
  // 実物と棒を並べ、下で同じ量の絵グラフを作る。
  const d=154/Math.max(...counts);
  return scene(t,objects,51,84,558,222)+box(625,84,288,222,28,'white')+
   counts.map((c,i)=>g(769+(i-(n-1)/2)*66,249,seq(c,j=>box(-22,-d*(j+1),44,d-1,3,ink(t,i))).join('')+
    g(0,28,icon(t,i),.46))).join('')
 }
 if([12,16,17].includes(lv)){
  const d=154/Math.max(...counts),bar=lv===17||lv===12;
  return box(51,84,862,222,28,'white')+counts.map((c,i)=>{
   const x=482+(i-(n-1)/2)*780/n;
   return g(x,249,(bar?seq(c,j=>box(-36,-d*(j+1),72,d-1,3,ink(t,i))).join(''):
    seq(c,j=>g(0,-d*(j+.5),icon(t,i),d/101)).join(''))+
    g(0,28,icon(t,i),.46))
  }).join('')
 }
 return scene(t,objects,51,84,862,222)
}
function column(t,k,x){
 const {unit,limit,kind,heights,lv,missing,n}=t,count=heights[k],c=ink(t,k);
 const d=312/limit,w=Math.min(149,805/n),editable=missing<0||k===missing;
 const hi=t.hint?.includes(k),bar=kind==='bar',half=unit===2;
 const control=(a,art,label)=>editable?button(a+'-'+k,art,label):art;
 let art=box(-w/2-3,332,w+6,445,22,hi?'#ffe4d6':missing===k?'#fff2ba':'#ffffffc9',hi?'#e45e47':'none',5);
 for(let j=0;j<limit;j++){
  const value=count-j*unit,y=662-(j+.5)*d;
  let slot=box(-w*.39,-d/2+1,w*.78,d-2,Math.min(8,d*.19),'#e2edf7');
  if(value>0){
   if(bar)slot+=box(-w*.39,-d/2+1,w*.78,d-2,5,c)+box(-w*.29,-d*.28,w*.09,d*.56,3,'#ffffff50');
   else{
    const size=Math.min(71,d*.92),id='half-'+k;
    const pic=g(0,0,icon(t,k),size/100);
    slot+=value>=unit?pic:'<clipPath id="'+id+'">'+box(-50,-50,50,100,0,'white')+'</clipPath>'+
     group('',pic,'opacity=".14"')+group('',pic,'clip-path="url(#'+id+')"')
   }
  }
  art+=control('slot'+j,g(0,y,slot+box(-w/2,-d/2,w,d,0,'transparent')),bar?'たかさを えらぶ':value>0?'へらす':'つむ')
 }
 const extra=half||bar||lv===13,bw=extra?76:110;
 const base=g(0,unit>1?-8:0,icon(t,k),.56)+(unit>1?g(0,24,dots(unit,navy,4.4)):'');
 art+=control('add',keyCap(extra?-30:0,716,bw,77,base,false,'white',c),'ふやす');
 if(lv===13)art+=button('swap-'+k,keyCap(45,715,55,69,line('M-14 -7H14L6 -15M14 7H-14L-6 15',navy,4),
  t.swap===k,'white',gold),'いれかえる');
 else if(half)art+=control('half',keyCap(44,716,54,72,path('M0 -19A19 19 0 0 0 0 19Z',c)+dot(0,26,4,navy),false,'white',c),'はんぶん');
 else if(bar)art+=control('less',keyCap(44,716,53,69,line('M-12 0H12',navy,6),false,'white','#99b9d3'),'へらす');
 return g(x,0,group(hi?'zuRetry':'',art))
}
function draw(t){
 const {lv,n,order,unit,heights}=t;
 let art=source(t);
 if(lv===17){
  const items=heights.flatMap((h,k)=>seq(h,()=>({k,dx:0,dy:0})));
  art+=scene(t,items,51,349,862,291)+order.map((k,i)=>{
   const x=482+(i-(n-1)/2)*840/n;
   return button('add-'+k,keyCap(x-38,714,112,92,g(0,0,icon(t,k),.76),t.hint?.includes(k), 'white',ink(t,k)),'ふやす')+
    button('less-'+k,keyCap(x+65,714,70,76,line('M-13 0H13',navy,7),false,'white','#99b9d3'),'へらす')
  }).join('')
 }else art+=order.map((k,i)=>column(t,k,482+(i-(n-1)/2)*860/n)).join('');
 if(lv===7){
  const total=sum(t.counts);
  art+=seq(Math.max(total,sum(heights)),i=>dot(973+i%5*34,256+Math.floor(i/5)*39,12,
   i<sum(heights)?i>=total?'#fa6856':green:'white',green,3)).join('')
 }
 if(lv===15||lv===18){
  art+=seq(2,i=>{
   const face=lv===18?dots(1+i,navy,12):seq(3,j=>g((j-1)*46,0,shape(i?j:0,i?'#a3d7ff':inks[t.marks[j]]),.47)).join('');
   return button('choose-'+i,keyCap(1040,243+i*112,176,79,face,lv===15?+t.byShape===i:unit===i+1,'white',navy),'わけかたを かえる')
  }).join('')
 }else if(unit>1){
  art+=g(1041,311,box(-96,-78,192,156,30,'white')+g(0,-26,icon(t,0),.67)+
   g(0,42,dots(unit,navy,11)))
 }
 if(lv===13)art+=g(1040,300,seq(n,i=>box((i-(n-1)/2)*39-16,56-(n-i)*34,32,(n-i)*34,6,navy)).join(''));
 return art+button('check',keyCap(1042,676,213,102,words(0,0,'できた',37,'white'),false,green,'#086047'),'できた')
}
function answer(k,i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 const {heights,unit,lv,order,limit,missing}=q;
 if(k==='check'){
  const need=solve(q),bad=order.filter((v,j)=>heights[v]!==need[v]||lv===13&&j>0&&heights[v]>heights[order[j-1]]);
  return bad.length?wrong(bad):win()
 }
 if(k==='choose'){
  if(lv===15&&q.byShape!==!!i){q.byShape=!!i;q.heights.fill(0)}
  if(lv===18){q.unit=i+1;q.limit=10/q.unit}
 }else if(k==='swap'&&lv===13){
  if(q.swap<0)q.swap=i;
  else{
   const a=order.indexOf(i),b=order.indexOf(q.swap);
   [order[a],order[b]]=[order[b],order[a]];q.swap=-1
  }
 }else{
  if(!order.includes(i)||missing>=0&&missing!==i)return;
  let v=heights[i];
  if(k==='add')v+=unit;
  else if(k==='half'&&unit===2)v++;
  else if(k==='less')v-=unit;
  else if(k.startsWith('slot')){
   const j=+k.slice(4);
   if(q.kind==='bar')v=(j+1)*unit;
   else if(v>j*unit)v-=Math.min(unit,v-j*unit);
   else v+=unit
  }else return;
  heights[i]=Math.max(0,Math.min(unit*limit,v))
 }
 nextMove()
}
function preview(){
 return g(0,225,box(-178,-184,356,360,38,'white')+[2,4,3].map((h,k)=>
  g((k-1)*108,126,box(-39,-h*55-42,78,h*55,12,inks[k])+g(0,6,picture(k),.79))).join(''))
}
function bridge(t){
 if(!t?.order?.length||!t.heights?.length)return '';
 const {order,n,heights,limit,unit}=t;
 const art=order.map((k,i)=>{
  const h=heights[k]*385/(unit*limit),x=590+(i-(n-1)/2)*990/n,qty=heights[k],cols=Math.min(qty,5);
  const d=Math.min(54,165/cols,180/Math.ceil(qty/cols));
  const bar=box(-64,-h,128,h,18,ink(t,k))+box(-46,-h*.89,15,h*.78,7,'#ffffff59');
  const objects=seq(qty,j=>{
   const u=(j%cols-(Math.min(cols,qty-Math.floor(j/cols)*cols)-1)/2)*d,v=-h-(Math.floor(j/cols)+.55)*d;
   const dx=(k%2?-1:1)*(90+j*11);
   return g(u,v,group('bridgeJoin',g(0,0,icon(t,k),d*.0094),
    'style="--dx:'+dx+'px;--dy:-145px;animation-duration:.49s;animation-delay:'+(i*.084+.34+.13*j/qty)+'s"'))
  }).join('');
  return g(x,695,group('',bar,'style="transform-origin:0 0;animation:bridgeOpen .46s ease-out '+i*.084+'s both"')+
   objects+g(0,50,icon(t,k),.77))
 }).join('');
 return group('bridgeTrack',box(0,0,1180,820,0,mint)+art)
}
registerType('tsukuru',{
 title:'グラフを つくる',name:'グラフを作る',field:mint,bar:navy,preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('tsukuru-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,bad)=>bad,describe:t=>({part:'gem',number:t.n,color:t.color})
});
