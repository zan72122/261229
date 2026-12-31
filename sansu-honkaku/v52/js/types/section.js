import {registerType,legacyLevel,seq,range,pick,shuffle,g,box,dot,path,line,words,group,
 keyCap,action,locked,q,state,nextMove,wrong,win} from '../core.js';

const spec=(lv,st)=>({lv,st,legacy:legacyLevel(lv)});
const scale=(a,k)=>a.map(v=>v*k),add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>add(a,scale(b,-1));
const inner=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),norm=a=>Math.hypot(...a);
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const unit=a=>scale(a,1/norm(a)),mean=pts=>scale(pts.reduce(add),1/pts.length);
const eps=1e-6,close=(a,b)=>Math.abs(a-b)<eps;
const rect=(w,h)=>[[-w,-h],[w,-h],[w,h],[-w,h]];
const polygon=(n,r=1)=>seq(n,i=>[r*Math.sin(2*Math.PI*i/n),-r*Math.cos(2*Math.PI*i/n)]);
const tri=polygon(3,1.2);
const ring=(a,z)=>a.map(p=>[...p,z]);
function shell(a,b){
 return a.map((p,i)=>{
  const j=(i+1)%a.length;
  return b.length===1?[p,a[j],b[0]]:[p,a[j],b[j],b[i]]
 })
}
function prism(base,z0=-1,z1=1,tip=false){
 const a=ring(base,z0),b=tip?[[0,0,z1]]:ring(base,z1);
 return [a,...shell(a,b),...(tip?[]:[b])]
}
// 描画用の面群。球は切る高さにも緯線を置き、切断位置で半径を近似しない。
function model(id,h){
 const square=rect(1,1),round=polygon(40);
 switch(id){
  case 'cube':return prism(square);
  case 'box':return prism(rect(1,.6));
  case 'cylinder':return prism(round,-1.22,1.22);
  case 'cone':return prism(round,-1,1,true);
  case 'pyramid':return prism(square,-1,1,true);
  case 'prism':return prism(tri);
  case 'tetra':return prism(tri,-1,1,true);
  case 'step':return [...prism(square,-1,0),...prism(rect(.5,1).map(([x,y])=>[x-.5,y]),0,1)];
  case 'sphere':{
   const heights=[...new Set([...seq(13,i=>(i-6)/6),h])].sort((a,b)=>a-b);
   const rings=heights.map(z=>ring(polygon(40,Math.sqrt(1-z*z)),z));
   return rings.slice(1).flatMap((r,i)=>shell(rings[i],r))
  }
 }
}
const normals={h:[0,0,1],v:[1,0,0],diagonal:[.8,0,1],corner:[1,1,1]};
// 断面の定義。辺長・直径は立方体の半辺を1とした値。
const square=w=>({shape:'square',w,h:w}),circle=w=>({shape:'circle',w,h:w});
const rectangle=(w,h)=>({shape:'rect',w,h}),triangle=w=>({shape:'triangle',w,h:w*Math.sqrt(3)/2});
const definitions={
 cube:{h:()=>square(2),diagonal:()=>rectangle(2,2*Math.hypot(1,.8)),
  corner:d=>d>1?triangle(Math.SQRT2*(3-d)):{shape:'hexagon',w:2*Math.SQRT2,h:Math.sqrt(6)}},
 box:{v:()=>rectangle(1.2,2),h:()=>rectangle(1.2,2)},
 cylinder:{h:()=>circle(2),v:()=>rectangle(2,2.44)},
 pyramid:{h:d=>square(1-d)},cone:{h:d=>circle(1-d)},
 prism:{h:()=>triangle(1.2*Math.sqrt(3))},tetra:{h:d=>triangle(.6*Math.sqrt(3)*(1-d))},
 sphere:{h:d=>circle(2*Math.sqrt(1-d*d))},
 step:{h:d=>d>0?rectangle(1,2):square(2)}
};
const cut=(id,d=0,dir='h')=>({id,d,dir});
const profile=({id,d,dir})=>definitions[id][dir](d);
const same=(a,b)=>a.shape===b.shape&&close(a.w,b.w)&&close(a.h,b.h);
const view=[1,1,1],project=([x,y,z])=>[(x-y)*Math.sqrt(3)/2,(x+y)/2-z];
const flat=p=>p.map(x=>+x.toFixed(4));
const poly=(pts,face,edge='none',width=.025)=>path('M'+pts.map(flat).join('L')+'Z',face,edge,width);
function hull(points){
 const sorted=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const half=pts=>{
  const out=[];
  for(const p of pts){
   while(out.length>=2){
    const a=out.at(-2),b=out.at(-1);
    if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>eps)break;
    out.pop()
   }
   out.push(p)
  }
  return out.slice(0,-1)
 };
 return [...half(sorted),...half(sorted.reverse())]
}
// 面を平面の両側にクリップ。交点を平面座標に戻して凸包を作る。
function slice(c){
 const {id,d,dir}=c,N=normals[dir],u=dir==='h'?[1,0,0]:unit(cross(N,[0,0,1])),v=unit(cross(N,u));
 const faces=model(id,d),halves=[[],[]],hits=[];
 for(const face of faces){
  const parts=[[],[]];
  face.forEach((p,k)=>{
   const next=face[(k+1)%face.length],a=inner(p,N)-d,b=inner(next,N)-d;
   if(a<=eps)parts[0].push(p);
   if(a>=-eps)parts[1].push(p);
   if(Math.abs(a)<eps)hits.push(p);
   if(a*b<-eps){
    const point=add(p,scale(sub(next,p),a/(a-b)));
    hits.push(point);parts.forEach(part=>part.push(point))
   }
  });
  parts.forEach((part,i)=>{if(part.length>=3)halves[i].push(part)})
 }
 const center=scale(N,d/inner(N,N)),plane=hull(hits.map(p=>[inner(p,u),inner(p,v)]));
 const world=([x,y])=>add(center,add(scale(u,x),scale(v,y)));
 return {faces,halves,plane,world,N,u,v,center}
}
const checked=new Map();
export function verify(c){
 const key=JSON.stringify(c);
 if(checked.has(key))return checked.get(key);
 const {plane:p,halves}=slice(c),s=profile(c);
 const lens=p.map((v,i)=>norm(sub(v,p[(i+1)%p.length]))).sort((a,b)=>a-b);
 const equal=lens.every(v=>close(v,lens[0]));
 let ok=false;
 if(s.shape==='circle')ok=p.length===40&&p.every(v=>close(2*norm(v),s.w));
 else if(s.shape==='triangle')ok=p.length===3&&equal&&close(lens[0],s.w);
 else if(s.shape==='hexagon')ok=p.length===6&&equal&&close(lens[0]*2,s.w);
 else ok=p.length===4&&close(lens[0],s.w)&&close(lens[3],s.h)&&
  p.every((v,i)=>close(inner(sub(p[(i+3)%4],v),sub(p[(i+1)%4],v)),0));
 ok=ok&&halves.every(a=>a.length>0);
 checked.set(key,ok);return ok
}
const cube=()=>cut('cube'),corner=d=>cut('cube',d,'corner'),slant=()=>cut('cube',0,'diagonal');
const wide=rectangle(1.2,2);
function nearby(s){
 const closeSize=s.w<1.6?2:1.04;
 const similar=s.shape==='circle'?[circle(closeSize),square(s.w),{shape:'ellipse',w:2,h:1.25}]:
  s.shape==='square'?[square(closeSize),wide,circle(s.w)]:
  s.shape==='rect'?[square(2),s.w<1.4?rectangle(2,2.56):wide,triangle(2)]:
  [s.shape==='triangle'?triangle(closeSize):triangle(2),square(2),{shape:'pentagon',w:2,h:2}];
 return similar.filter(v=>!same(v,s))
}
function solutions(t){
 const {mode,cuts,options}=t,[a,b]=cuts.map(profile);
 return options.flatMap((o,i)=>{
  let ok;
  switch(mode){
   case 'size':ok=o===Math.sign(a.w-b.w);break;
   case 'pair':ok=same(o[0],a)&&same(o[1],b);break;
   case 'reverse':ok=same(profile(o),a);break;
   case 'constant':ok=same(profile({...o,d:-.55}),profile({...o,d:.25}));break;
   case 'faces':ok=o===slice(cuts[0]).plane.length;break;
   case 'max':ok=close(profile(o).w,2);break;
   default:ok=same(a,o)
  }
  return ok?[i]:[]
 })
}
function candidate({lv,st},safe){
 const take=a=>safe?a[0]:pick(a),height=take([-.55,-.3,0,.25,.55]);
 const n=2+Math.floor(st/2),d=[.8,.75,.7,.6,.5][st-1];
 const parallel=id=>shuffle([cut(id,-.2),cut(id,d)]);
 let mode='shape',cuts,options;
 switch(lv){
  case 1:cuts=[cube()];break;
  case 2:mode='size';cuts=parallel('cube');break;
  case 3:cuts=[cut('cylinder',height)];break;
  case 4:cuts=[cut('box',height,'v')];break;
  case 5:cuts=[cut('pyramid',take([.15,.35]))];break;
  case 6:mode='size';cuts=parallel('pyramid');break;
  case 7:cuts=[cut('prism',height)];break;
  case 8:mode='size';cuts=parallel('sphere');break;
  case 9:cuts=[slant()];break;
  case 10:{
   mode='reverse';
   options=shuffle([cube(),cut('cylinder'),cut('prism'),cut('box')]).slice(0,n);
   cuts=[take(options)];break
  }
  case 11:cuts=[corner(take([1.4,1.8,2.2]))];break;
  case 12:cuts=[cut('cone',take([-.7,.15,.33]))];break;
  case 13:mode='pair';cuts=shuffle([cut('cylinder',height),cut('cylinder',0,'v')]);break;
  case 14:mode='pair';cuts=shuffle([corner(0),corner(1.8)]);break;
  case 15:cuts=[cut('step',take([-.5,.5]))];break;
  case 16:
   mode='constant';cuts=[cut(take(['cube','prism','cylinder']))];
   options=shuffle([cuts[0],...shuffle(['cone','tetra','pyramid','sphere']).slice(0,n-1).map(id=>cut(id))]);break;
  case 17:
   mode='reverse';options=shuffle([cube(),corner(1.8),slant(),corner(0)]).slice(0,n);
   cuts=[take(options)];break;
  case 18:
   mode='sort';cuts=[cube(),slant(),corner(1.8),corner(0)];
   options=shuffle([...shuffle(cuts.map(profile)).slice(0,n-1),take([circle(2),{shape:'ellipse',w:2,h:1.25}])]);break;
  case 19:mode='faces';cuts=[take([cube(),cut('prism'),cut('tetra'),corner(0),corner(1.8),slant()])];break;
  case 20:
   if(take([0,1]))cuts=[corner(take([1.5,2.1]))];
   else{
    mode='max';cuts=[cut('sphere')];
    options=shuffle([0,d,-.7,.36].slice(0,n).map(h=>cut('sphere',h)))
   }
 }
 const [a,b]=cuts.map(profile);
 if(mode==='size')options=[1,0,-1];
 if(mode==='pair')options=shuffle([[a,b],[b,a],[a,a],[b,b]].slice(0,n));
 if(mode==='faces'){
  const edges=slice(cuts[0]).plane.length;
  options=shuffle([edges,edges+1,edges-1,edges+2].slice(0,n))
 }
 if(mode==='shape'){
  const variants=nearby(a);
  // 比較基準を示さないときは同形の大小を並べない。
  const compareSize=[5,12].includes(lv);
  if(!compareSize)variants.splice(0,variants.length,...variants.filter(v=>v.shape!==a.shape),{shape:'ellipse',w:2,h:1.25});
  const unique=variants.filter((v,i)=>variants.findIndex(z=>same(v,z))===i);
  if(unique.length<3)unique.push(triangle(2));
  options=shuffle([a,...unique.slice(0,n-1)])
 }
 const reverse=['reverse','constant','max'].includes(mode);
 const check=mode==='constant'?options.flatMap(o=>[-.55,.25].map(h=>({...o,d:h}))):reverse?options:cuts;
 if(!check.every(verify)||new Set(options.map(v=>JSON.stringify(v))).size!==options.length)return;
 const t={lv,st,mode,cuts,options,stage:0,color:pick(range(0,5))};
 if(mode==='sort'){
  t.answers=options.map(v=>Number(!cuts.some(c=>same(profile(c),v))));
  if(!t.answers.includes(0)||!t.answers.includes(1))return;
 }else{
  const hits=solutions(t);
  if(hits.length!==1)return;
  t.answers=hits
 }
 return t
}
function generate(cfg){
 for(let i=0;i<=10;i++){
  const t=candidate(cfg,i===10);
  if(t)return t
 }
 throw Error('立体と切り口の対応を確認できません')
}

const green='#1e775a',gold='#ffb300',clay='#60453d',pink='#f24258';
const colors={cube:['#c8e6c9','#95d796','#64b778'],box:['#c1edeb','#81d3dc','#43a9c9'],
 cylinder:['#bbdefb','#90caf9','#4495d9'],pyramid:['#ffe0b2','#ffcc80','#f6a943'],
 cone:['#ffe5a1','#ffbf57','#ef9233'],prism:['#ffc8dc','#fc91b4','#e15f8c'],
 tetra:['#ffc080','#f29957','#d3682d'],sphere:['#f2c4f8','#ce93d8','#9643b0'],step:['#b5ebae','#8bd68e','#50b675']};
function body(id,faces){
 const [light,mid,dark]=colors[id];
 if(['sphere','cylinder','cone'].includes(id)){
  const outline=hull(faces.flat().map(project)),grad='section-'+id;
  const top=faces.find(f=>f.length===40&&f[0][2]>1);
  return poly(outline,'url(#'+grad+')',clay,.04)+(top?poly(top.map(project),light,clay,.035):'')
 }
 // 各部材のうち手前を向いた面だけを描く。段は上下それぞれの中心で法線を判定。
 const parts=id==='step'?[faces.filter(f=>Math.max(...f.map(p=>p[2]))<=0),faces.filter(f=>Math.max(...f.map(p=>p[2]))>0)]:[faces];
 return parts.map((group,j)=>group.map(f=>{
  const center=id==='step'?[j?-.5:0,0,j?.5:-.5]:[0,0,-.05];
  const normal=cross(sub(f[1],f[0]),sub(f[2],f[0])),out=inner(normal,sub(mean(f),center))<0?scale(normal,-1):normal;
  if(inner(out,view)<eps)return '';
  const color=out[2]>norm(out)*.95?light:out[0]<out[1]?mid:dark;
  return poly(f.map(project),color,clay,.038)
 }).join('')).join('')
}
function defs(){
 return '<defs>'+['sphere','cone','cylinder'].map(id=>{
  const [a,b,c]=colors[id],tag=id==='sphere'?'radialGradient':'linearGradient';
  return '<'+tag+' id="section-'+id+'" '+(id==='sphere'?'cx="32%" cy="24%" r="78%"':'')+'>'+
   '<stop stop-color="'+a+'"/><stop offset=".43" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></'+tag+'>'
 }).join('')+'</defs>'
}
function shapePoints(s){
 const {w,h,shape}=s;
 if(shape==='triangle')return [[0,-h/2],[w/2,h/2],[-w/2,h/2]];
 if(shape==='hexagon')return polygon(6,w/2).map(([u,v])=>[v,u]);
 if(shape==='pentagon')return polygon(5);
 if(shape==='circle'||shape==='ellipse')return polygon(40).map(([x,y])=>[x*w/2,y*h/2]);
 return rect(w/2,h/2)
}
const shape=(s,k=61)=>g(0,0,poly(shapePoints(s),'#fff59d','#e99913',4/k),k);
function solid(c,animate=false,hide=false){
 const {id}=c,{faces,halves,plane,world,N}=slice(c);
 const cutFace=plane.map(p=>project(world(p))),mid=project(mean(plane.map(world)));
 const plate=poly(cutFace.map(p=>add(mid,scale(sub(p,mid),1.13))),'#ff52636e','#d92a47',.04)+
  poly(cutFace,'#ff52638c','#d92a47',.033);
 const bodyArt=body(id,faces);
 if(hide)return bodyArt;
 if(!animate)return bodyArt+plate;
 // 切り離しの後、切断面の同じ頂点を等角投影から正面の座標へ移す。
 const dir=project(N),move=norm(dir)<eps?[.55,-.59]:scale(unit(dir),.69);
 const planeCenter=mean(plane),end=plane.map(p=>sub(p,planeCenter));
 const start=cutFace.map(p=>sub(p,move));
 const points=a=>a.map(flat).join(' ');
 const face='<polygon class="sectionFront" points="'+points(start)+'" data-end="'+points(end)+'" fill="#fff59d" stroke="#e08e13" stroke-width=".05"/>';
 const halvesArt=halves.map((f,i)=>group('sectionHalf',body(id,f)+(i?'':poly(cutFace,'#ff949a',pink,.04)),
  'data-delta="'+scale(move,i?1:-1)+'"')).join('');
 return group('sectionWhole',bodyArt+group('sectionPlate',plate))+halvesArt+face
}
function afterDraw(){
 for(const node of document.querySelectorAll('.sectionWhole:not([data-seen])'))animateCut(node)
}
function animateCut(node){
 node.dataset.seen=1;
 const start=performance.now(),duration=locked?860:2150;
 const root=node.parentNode,halves=root.querySelectorAll('.sectionHalf'),front=root.querySelector('.sectionFront');
 const from=front.getAttribute('points').split(/[ ,]/).map(Number),to=front.dataset.end.split(/[ ,]/).map(Number);
 const phase=x=>Math.max(0,Math.min(1,x));
 function frame(now){
  if(!node.isConnected)return;
  const k=phase((now-start)/duration),part=phase((k-.25)/.29),turn=phase((k-.54)/.32);
  node.style.opacity=k<.25?1:0;
  node.querySelector('.sectionPlate').setAttribute('transform','translate('+(1-phase(k*4))*-.62+' 0)');
  halves.forEach(e=>{
   e.setAttribute('transform','translate('+scale(e.dataset.delta.split(',').map(Number),part)+')');
   e.style.opacity=k<.25?0:1-turn*.94
  });
  front.style.opacity=part===1?1:0;
  front.setAttribute('points',from.map((v,i)=>v+(to[i]*1.36-v)*turn).join(' '));
  if(k<1)requestAnimationFrame(frame)
 }
 frame(start)
}
const headings={size:'きりくちが おおきいのは？',pair:'Ａ と Ｂ の きりくちは？',constant:'よこに きると いつも おなじ かたちと おおきさは？',
 sort:'この きりくちは つくれる？',faces:'きられた めんは いくつ？',max:'いちばん おおきな まるに なるのは？'};
const btn=(op,i,art,label)=>action('section-'+op+'-'+i,art,label);
function draw(t){
 const {mode,cuts,options,answers,stage,lv}=t,reverse=['reverse','constant','max'].includes(mode);
 const text=headings[mode]||(mode==='reverse'?lv===10?'どの かたちを きったのかな？':'どの きりかた？':'きりくちは どれ？');
 let art=defs()+words(590,106,text,Math.min(35,1080/text.length),green);
 const animate=locked||t.show||lv<=3;
 if(reverse&&!locked){
  if(mode==='reverse')art+=words(292,265,'きりくち',30,green)+g(292,453,shape(profile(cuts[0]),135));
  else if(mode==='max')art+=g(285,413,solid(cut('sphere'),false,true),130);
  else art+=g(283,365,solid(cut('cone',.25)),89)+g(283,617,solid(cut('cone',-.55)),80)+words(283,197,'たかさを かえるよ',28,green)
 }else if(mode==='sort'){
  art+=g(292,300,solid(cube(),false,true),71)+g(292,610,shape(options[stage],103));
 }else if(mode==='pair'||mode==='size'){
  art+=cuts.map((c,i)=>words(95,304+306*i,i?'Ｂ':'Ａ',40,green)+g(334,302+306*i,solid(c,animate),65)).join('')
 }else{
  const c=reverse?options[answers[0]]:cuts[0];
  art+=g(304,419,solid(c,animate),94);
  if(lv===5||lv===12)art+=g(154,705,shape(profile(cut(c.id,-1)),61))+words(342,705,'そこの かたち',24,green);
  if(!locked&&lv!==5&&lv!==12)art+=btn('show',0,keyCap(296,726,242,85,words(0,0,'きってみる',30,green),false,'white','#55b798'),'きってみる')
 }
 const opts=mode==='sort'?['できる','できない']:options,cols=opts.length===4?2:1;
 return art+opts.map((v,i)=>{
  const x=cols===1?847:705+282*(i%2),y=458+(Math.floor(i/cols)-(opts.length/cols-1)/2)*(cols===2?297:211);
  const w=cols===2?257:419,h=cols===2?267:186;
  let inside;
  if(reverse)inside=g(0,0,solid(v,false,mode==='constant'),cols===2?54:40);
  else if(mode==='shape')inside=shape(v);
  else if(mode==='pair')inside=v.map((s,j)=>g((j?1:-1)*(cols===2?60:96),10,shape(s,cols===2?40:51)+words(0,-77,j?'Ｂ':'Ａ',21,green))).join('');
  else inside=words(0,0,mode==='size'?['Ｂ','おなじ','Ａ'][v+1]:v,41,green);
  return btn('pick',i,group(t.hint===i?'zuRetry':'',keyCap(x,y,w,h,inside,false,locked&&i===answers[stage]?'#fff1ae':'white',gold)),'こたえ '+(i+1))
 }).join('')
}
function answer(op,i){
 if(locked)return;
 if(op==='show'){q.show=true;return nextMove()}
 state.session.touched=true;q.hint=null;q.show=false;
 if(i!==q.answers[q.stage])return wrong(i);
 if(q.stage===q.answers.length-1)return win();
 q.stage++;nextMove()
}
function describe(t){
 const s=profile(t.cuts[0]);
 return {part:'shape',kind:'star',number:1,color:t.color,colors:[t.color],cut:[shapePoints(s).map(p=>scale(p,103))]}
}
function preview(){return defs()+g(0,196,solid(cube()),87)+g(96,346,shape(square(2),55))}
function bridge(t){
 if(!Array.isArray(t?.cuts)||!t.cuts.length||!Array.isArray(t.answers)||!t.answers.length)return '';
 const {mode,options,answers}=t;
 const valid=c=>colors[c?.id]&&definitions[c.id]?.[c.dir]&&Number.isFinite(c.d);
 let cuts=t.cuts;
 if(['reverse','constant','max'].includes(mode))cuts=[options?.[answers[0]]];
 if(!cuts.every(valid))return '';
 if(mode==='sort'){
  // 作れると答えた断面だけを、対応する立方体の切り方と並べる。
  if(!Array.isArray(options)||options.length!==answers.length)return '';
  cuts=options.flatMap((s,i)=>s&&answers[i]===0?cuts.filter(c=>same(profile(c),s)):[])
 }
 const n=cuts.length;
 if(!n||n>3)return '';
 const k=n===1?94:n===2?65:51;
 const art=cuts.map((c,i)=>{
  // animateCut の最終フレームと同じ平面座標・重心・倍率で正面を描く。
  const {plane}=slice(c);
  if(plane.length<3)return '';
  const center=mean(plane),pts=plane.map(p=>scale(sub(p,center),1.36));
  const y=n===1?419:n===2?302+i*306:420+(i-1)*237;
  const bodyArt=g(n===1?304:334,y,solid(c),k);
  const glow=group('bridgeRay bridgeGlow',poly(pts,'#fffde1','#ffb300',.08),'style="--delay:.67s"');
  const face=g(847,y,poly(pts,'#fff59d','#e08e13',.05)+glow,k);
  return group('bridgePop',bodyArt,`style="--delay:${i*80}ms"`)+
   group('bridgePop',face,`style="--delay:${215+i*80}ms"`)
 }).join('');
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+defs()+
  group('bridgeHop',art,'style="--delay:.82s;--hop:-29px"'))
}
registerType('section',{
 title:'きると みえる',name:'切ると見える',field:'#e6fbf3',bar:green,preview,spec,generate,draw,bridge,afterDraw,answer,
 action:a=>{if(!a.startsWith('section-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,i)=>i,describe
});
