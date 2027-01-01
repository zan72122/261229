import {registerType,legacyLevel,seq,range,pick,shuffle,g,box,dot,line,path,words,
 group,action,locked,q,state,nextMove,wrong,win} from '../core.js';

const spec=(lv,st)=>({lv,st,legacy:legacyLevel(lv)});
const ids=n=>range(0,n-1);
const key=(a,b)=>a<b?a+'-'+b:b+'-'+a;
const angle=i=>i*Math.PI/180;
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const mid=([x,y],[a,b])=>[(x+a)/2,(y+b)/2];
const material=s=>[s.verts.length,s.edges.length];
const fields=['v','e','f'];
const labels={v:'たま',e:'ぼう',f:'めん'};
const count=(s,k)=>({v:s.verts.length,e:s.edges.length,f:s.faces.length})[k];
// p は角柱（p4 は立方体）、r は直方体、y は角錐、s は階段の断面を押し出した立体。
export function solid(id){
 const type=id[0],n=Number(id.slice(1)),pyramid=type==='y',steps=type==='s';
 const height=steps?1.75:type==='r'?1:type==='p'&&n===4?Math.SQRT2:1.58;
 let base=seq(n,i=>{
  const a=angle((i+.5)*360/n);
  return [Math.cos(a)*(type==='r'?1.7:1),Math.sin(a)]
 });
 if(steps){
  base=[[0,0],[n,0]];
  for(let j=1;j<=n;j++)base.push([n+1-j,j],[n-j,j]);
  base=base.map(([x,z])=>[x-n/2,z-n/2])
 }
 const b=base.length,ring=ids(b);
 let verts=base.map(([x,z])=>[x,-height/2,z]).concat(pyramid?[[0,height/2,0]]:base.map(([x,z])=>[x,height/2,z]));
 if(steps)verts=verts.map(([x,y,z])=>[x,z,-y]);
 const faces=[ring];
 if(!pyramid)faces.push(ring.map(i=>b+i).reverse());
 for(const i of ring){
  const j=(i+1)%b;
  faces.push(pyramid?[i,b,j]:[i,i+b,j+b,j])
 }
 const edges=[],joins=new Map();
 faces.forEach((f,k)=>f.forEach((a,i)=>{
  const c=f[(i+1)%f.length],code=key(a,c);
  if(!joins.has(code)){joins.set(code,[]);edges.push([a,c])}
  joins.get(code).push(k)
 }));
 return {id,b,verts,edges,faces,adjacent:[...joins.values()]}
}
function valid(s){
 const {b,verts,edges,faces,adjacent}=s;
 const pyramid=s.id[0]==='y';
 return verts.length-edges.length+faces.length===2&&adjacent.every(a=>a.length===2)&&
  verts.length===(pyramid?b+1:2*b)&&edges.length===b*(pyramid?2:3)&&
  faces.length===b+(pyramid?1:2)&&edges.every(([a,c])=>a!==c&&verts[a]&&verts[c])&&
  verts.every((_,i)=>edges.filter(e=>e.includes(i)).length===(pyramid&&i===b?b:3))
}
// 平行投影。視点の方位と仰角を分け、裏へ回った頂点も同じ番号で追跡する。
function project(s,rotation,width,height){
 const a=angle(rotation),h=angle(s.id[0]==='s'?19:26);
 const raw=s.verts.map(([x,y,z])=>{
  const d=x*Math.sin(a)+z*Math.cos(a);
  return [x*Math.cos(a)-z*Math.sin(a),d*Math.sin(h)-y*Math.cos(h),d*Math.cos(h)+y*Math.sin(h)]
 });
 const bounds=[0,1].map(i=>[Math.min(...raw.map(p=>p[i])),Math.max(...raw.map(p=>p[i]))]);
 const sc=Math.min(...bounds.map(([lo,hi],i)=>(i?height:width)/(hi-lo)));
 const pts=raw.map(p=>[0,1].map(i=>(p[i]-mean(bounds[i]))*sc));
 const front=s.faces.map(f=>f.reduce((d,j,i)=>{
  const [x,y]=pts[j],[u,v]=pts[f[(i+1)%f.length]];return d+x*v-y*u
 },0)<0);
 const edges=s.adjacent.map(f=>f.some(i=>front[i]));
 const verts=pts.map((_,i)=>s.edges.some((e,j)=>edges[j]&&e.includes(i)));
 return {pts,edges,verts,front,depth:raw.map(p=>p[2])}
}
// 90度ずつ4方向から見ても、玉と棒の中点が離れる方位を選ぶ。
function viewAngle(s){
 return ({p4:15,r4:25,p3:45,y4:32,y3:30,y5:17,y6:36,p5:27,p6:36,s2:22,s3:25})[s.id]??31
}
const family=['y3','y4','p3','p4','y5','p5','y6','p6','s2','s3'];
function materialChoices(s,k){
 const [v,e]=material(s);
 return shuffle([[v,e],[v+1,e],[v,e-1],[v-1,e+1]].slice(0,k))
}
function candidate({lv,st},fallback){
 const k=2+Math.floor(st/2),take=a=>fallback?a[0]:pick(a),mix=a=>fallback?a.slice():shuffle(a);
 const b=3+Math.min(3,Math.floor((st-1)*.75));
 let id='p4',ask='v',mode='count';
 switch(lv){
  case 2:ask='e';id=take(['p4','r4']);break;
  case 3:ask='f';id=take(['p4','r4','p3']);break;
  case 4:mode='build';break;
  case 5:id='y'+(st<=2?3:take([4,3]));ask=take(fields);break;
  case 6:id=take(['p'+b,'r4','p4']);ask=take(['v','e']);break;
  case 7:id=take(['p4','y4','p3','y3']);mode='materials';break;
  case 8:mode='compare';ask=take(['e','v']);id=take(['p'+b,'y'+b]);break;
  case 9:id='p'+b;break;
  case 10:id=st<3?'s2':'s3';ask=take(fields);break;
  case 11:mode='match';ask='f';id=take(family.slice(0,4+st));break;
  case 12:id=take(['p4','r4','p3','y4']);mode='build';break;
  case 13:id='p'+b;ask=take(['e','v']);break;
  case 14:id=take(['p','y'])+(st>=3?6:5);ask=take(fields);break;
  case 15:mode='match';id=take(['p'+b,'y'+b]);break;
  case 16:id='p'+(b+1+(st>=4));mode='growth';break;
  case 17:mode='match';id=take(family.slice(2,5+st));break;
  case 18:mode='pair';id=take(['p3','p4']);break;
  case 19:id='y'+Math.max(4,b);ask='e';break;
  case 20:id=take(['p','y'])+(6+st);break
 }
 const s=solid(id);
 if(!valid(s))return;
 const t={lv,st,sid:id,mode,ask,rotation:viewAngle(s)+90*take(ids(4)),color:pick(ids(6)),number:material(s).reduce((x,y)=>x+y),chosen:[]};
 if(mode==='build'||mode==='materials'){
  const nv=lv===12?0:Math.min(st+1,s.verts.length);
  const ne=Math.min(s.edges.length,lv===12?1+Math.floor(st/2):st*2+2);
  t.vertices=mix(ids(s.verts.length)).slice(0,nv);
  t.rods=mix(ids(s.edges.length)).slice(0,ne);
  t.leftV=t.vertices.slice();t.leftE=t.rods.slice();
  if(lv===12){
   // 壊れていない辺を避け、面の対角線を修理候補に加える。
   const extra=[];
   for(const f of s.faces)if(f.length===4)extra.push([f[0],f[2]],[f[1],f[3]]);
   const views=ids(4).map(i=>project(s,t.rotation+90*i,514,410).pts);
   t.fake=[];
   for(const [a,b] of mix(extra)){
    const clear=views.every(pts=>{
     const [x,y]=mid(pts[a],pts[b]);
     const used=t.rods.map(i=>s.edges[i]).concat(t.fake).map(([p,r])=>mid(pts[p],pts[r]));
     return [...used,...pts].every(([u,v])=>Math.hypot(x-u,y-v)>53)
    });
    if(clear)t.fake.push([a,b])
    if(t.fake.length>=2)break
   }
   if(!t.fake.length||t.fake.some(([a,b])=>s.edges.some(e=>key(...e)===key(a,b))))return
  }
  if(new Set(t.rods).size!==ne||new Set(t.vertices).size!==nv)return;
  if(mode==='build')return t
 }
 let matches;
 if(mode==='materials'||mode==='growth'){
  t.options=materialChoices(s,k);
  if(mode==='growth'){
   t.from='p'+b;
   const start=solid(t.from),d=s.b-start.b;
   if(!valid(start)||material(start).some((v,i)=>v+[2,3][i]*d!==material(s)[i]))return
  }
  matches=val=>String(val)===String(material(s))
 }else if(mode==='match'||mode==='compare'||mode==='pair'){
  const both=mode==='pair';
  const code=x=>lv===11?x.faces.length:lv===15?[x.id[0],x.b].join():lv===17?material(x).join():count(x,ask);
  const pool=family.filter(x=>x!==id).map(solid).filter(x=>code(x)!==code(s));
  const wanted=mode==='compare'?2:both?st>=3?4:3:Math.min(4,k);
  const arr=[s];
  if(both)arr.push(solid(id==='p3'?'y5':'r4'));
  const near=mix(pool).sort((a,b)=>Math.abs(count(a,ask)-count(s,ask))-Math.abs(count(b,ask)-count(s,ask)));
  for(const alt of near){
   if(arr.length===wanted)break;
   if(arr.every(x=>code(x)!==code(alt)))arr.push(alt)
  }
  if(!arr.every(valid)||arr.length!==wanted)return;
  t.options=mix(arr.map(a=>a.id));
  if(mode==='compare'){
   const high=Math.max(...arr.map(x=>count(x,ask)));
   matches=v=>count(solid(v),ask)===high;
   const selected=arr.find(x=>count(x,ask)===high);
   t.number=count(selected,'v')+count(selected,'e')
  }else if(both){
   t.pairs=[];
   t.options.forEach((v,i)=>t.options.slice(0,i).forEach((w,j)=>{
    if(code(solid(v))===code(solid(w)))t.pairs.push([j,i])
   }));
   if(t.pairs.length!==1)return;
   return t
  }else matches=v=>code(solid(v))===code(s)
 }else{
  let target=count(s,ask);
  if(lv===13){
   t.other='y'+s.b;
   const other=solid(t.other);if(!valid(other))return;
   target-=count(other,ask)
  }
  if(lv===19){
   t.vertex=take([s.b,...ids(s.b)]);
   target=s.edges.filter(e=>e.includes(t.vertex)).length
  }
  if(lv===20)target=t.number;
  const close=mix([1,-1,2,-2].filter(d=>target+d>0)).slice(0,k-1);
  t.options=mix([target,...close.map(d=>target+d)]);
  matches=v=>v===target
 }
 const found=ids(t.options.length).filter(i=>matches(t.options[i]));
 if(found.length!==1||new Set(t.options.map(String)).size!==t.options.length)return;
 t.correct=found[0];return t
}
function generate(cfg){
 for(let j=0;j<=12;j++){
  const t=candidate(cfg,j===12);
  if(t)return t
 }
 throw Error('骨組みの接続を確認できません')
}

const wood='#8a5a2b',amber='#ffb300',blue='#4886d9';
const fills=['#ffe0b2','#c8e6c9','#bbdefb','#f8bbd0','#fff2a4','#d1c4e9','#b2dfdb'];
const btn=(k,i,art,label)=>action('bones-'+k+'-'+i,art,label);
const ball=(r=16)=>dot(0,0,r,'#ffb74d',wood,3)+dot(-r*.33,-r*.34,r*.24,'#fff8ce');
const stick=line('M-19 19L19 -19',wood,12)+line('M-21 16L16 -21','#d89651',4);
function badge(k){
 return dot(0,0,42,'white',k==='v'?'#ed8419':k==='e'?wood:blue,4)+
  (k==='v'?ball(19):k==='e'?stick:box(-19,-19,38,38,4,'#95caff',blue,4))
}
function materialLabel([v,e]){
 return g(-83,0,ball(15))+words(-41,0,v,33,wood)+g(26,0,stick,.75)+words(76,0,e,33,wood)
}
function renderSolid(id,rotation,width,height,t={},photo=false){
 const s=solid(id),p=project(s,rotation,width,height),{pts,front,depth}=p;
 const build=t.mode==='build',hidden=t.lv===6&&!t.rotated&&!t.done;
 const scale=Math.min(1,width/440,height/340),r=15*scale;
 const order=ids(s.faces.length).sort((i,j)=>mean(s.faces[i].map(a=>depth[a]))-mean(s.faces[j].map(a=>depth[a])));
 const faces=order.map(i=>{
  if(!front[i])return '';
  const poly='M'+s.faces[i].map(a=>pts[a]).join('L')+'Z';
  return path(poly,fills[i%fills.length],photo?'#a37148':'none',3,'opacity="'+(photo?1:build?.27:.86)+'"')
 }).join('');
 if(photo)return faces;
 const art=[false,true].map(visible=>{
  const rods=s.edges.map(([a,b],i)=>{
   if(p.edges[i]!==visible||build&&t.leftE.includes(i))return '';
   const d='M'+pts[a]+'L'+pts[b];
   return line(d,wood,11*scale)+line(d,'#d79651',4*scale)
  }).join('');
  const balls=pts.map(([x,y],i)=>{
   if(p.verts[i]!==visible||build&&t.leftV.includes(i))return '';
   const target=t.vertex===i;
   return g(x,y,(target?dot(0,0,28,'#fff9c7','#f05a55',6):'')+ball(r))
  }).join('');
  return group('',rods+balls,'opacity="'+(visible?1:hidden?0:t.lv===19?.8:.49)+'"')
 });
 let handles='';
 if(build){
  const rods=t.leftE.concat((t.fake||[]).map((_,i)=>s.edges.length+i));
  const all=s.edges.concat(t.fake||[]);
  const hint=(i,k)=>t.hint===k+i?'zuRetry':'';
  const edge=(i)=>{
   const [a,b]=all[i],d='M'+pts[a]+'L'+pts[b];
   return line(d,'#ffffff',13)+line(d,'#ad8762',6,'stroke-dasharray="9 9"')
  };
  handles=rods.map(edge).join('')+rods.map(i=>{
   const [a,b]=all[i];
   return g(...mid(pts[a],pts[b]),btn('rod',i,group(hint(i,'rod'),dot(0,0,36,'transparent')+
    dot(0,0,21,'#fffdf3',wood,3)+line('M-9 0H9M0 -9V9',wood,5)),'ぼう '+(i+1)))
  }).join('')+t.leftV.map(i=>g(...pts[i],btn('ball',i,group(hint(i,'ball'),
   dot(0,0,36,'transparent')+dot(0,0,24,'white','#ed8419',5,'stroke-dasharray="7 5"')+
   dot(0,0,9,'#ffc24f')),'たま '+(i+1)))).join('')
 }
 return faces+art.join('')+handles
}
function baseArt(n,r){
 const pts=seq(n,i=>[r*Math.cos(angle((i+.5)*360/n)),r*Math.sin(angle((i+.5)*360/n))]);
 return path('M'+pts.join('L')+'Z','#b6e5fc',blue,5)+pts.map(([x,y])=>dot(x,y,8,'#fff',blue,4)).join('')
}
function net(n){
 const side=Math.min(111,610/n),h=n===4?side:side*1.58/(2*Math.sin(Math.PI/n));
 const r=side/2/Math.sin(Math.PI/n),apothem=r*Math.cos(Math.PI/n);
 const strip=ids(n).map(i=>box((i-n/2)*side,-h/2,side,h,0,fills[(i+2)%7],wood,3)).join('');
 const flap=g((Math.floor(n/2)+.5-n/2)*side,-h/2-apothem,baseArt(n,r),1,90);
 return g(0,0,strip+flap+g(0,0,flap,1,180),Math.min(1,271/(h+4*r)))
}
function prompt(t){
 const {lv,ask,mode,sid:id}=t,a=labels[ask];
 if(mode==='build')return lv===12?'たりない ぼうを なおそう':'たまと ぼうで つくろう';
 return {6:'うしろも あわせて '+a+'は いくつ？',7:'たまと ぼうは いくつ いる？',8:a+'が おおいのは？',
  9:'この かたちの はしら。たまは いくつ？',11:'めんが '+solid(id).faces.length+'まい あるのは？',
  13:a+'は いくつ ちがう？',15:'おなじ ほねぐみは？',16:'そこを かえると たまと ぼうは？',
  17:'この たまと ぼうで できるのは？',18:'たまが おなじ かずの ふたつは？',
  19:'あかい まるに あつまる ぼうは？',20:'たまと ぼうを あわせると？'}[lv]||a+'は いくつ？'
}
function draw(t){
 const {lv,rotation,sid:id,mode,options,ask}=t,s=solid(id),match=['compare','pair','match'].includes(mode);
 const build=mode==='build',structure=[9,16,20].includes(lv)&&!t.done;
 let art=words(500,55,prompt(t),34,wood);
 if(!structure){
  art+=g(948,72,btn('turn',0,dot(0,5,45,'#dbbe9e')+dot(0,0,45,'white',wood,4)+
   line('M-19 11A22 22 0 1 1 22 4',wood,6)+path('M9 3L22 19L34 0Z',wood),'まわす'))
 }
 if(!build&&!structure&&['count','compare'].includes(mode)&&lv!==20)art+=g(60,69,badge(ask));
 if(build){
  art+=g(377,370,renderSolid(id,rotation,514,410,t))+
   g(838,277,box(-142,-147,284,294,28,'white','#f3cc95',4)+words(0,-112,'おてほん',25,wood)+
    g(0,21,renderSolid(id,rotation,221,189)))+
   g(830,533,materialLabel([t.leftV.length,t.leftE.length]),1.15)+
   words(500,664,lv===12?'＋ に ぼうを いれよう':'○ に たま　　＋ に ぼう',28,wood)
 }else if(match){
  if(lv===15)art+=g(500,226,id[0]==='p'?net(s.b):renderSolid(id,rotation+45,310,235,{},true));
  if(lv===17)art+=g(500,191,materialLabel(material(s)),1.64);
  const cols=options.length,w=1006/cols,h=lv===15?276:lv===17?346:402;
  const y=lv===15?529:lv===17?449:371;
  art+=options.map((oid,i)=>{
   const on=t.chosen.includes(i)||t.done&&t.correct===i;
   const face=box(-w/2+10,-h/2,w-20,h,28,on?'#fff4ac':'white',on?'#f1841d':amber,5)+
    renderSolid(oid,rotation-viewAngle(s)+viewAngle(solid(oid)),w-76,h-70);
   return g(500+(i-(cols-1)/2)*w,y,btn('pick',i,group(t.hint===i?'zuRetry':'',face),'かたち '+(i+1)))
  }).join('')
 }else{
  if(structure){
   if(lv===16){
    const from=solid(t.from);
    art+=g(266,270,baseArt(from.b,119))+g(266,468,materialLabel(material(from)),1.14)+words(500,286,'→',60,wood)+
     g(736,270,baseArt(s.b,119))+words(736,465,'？',50,wood)+words(505,149,'はしら',28,wood)
   }else art+=g(500,288,baseArt(s.b,150))+words(500,489,'そこは '+s.b+'かくけい　'+(id[0]==='p'?'はしら':'すい'),31,wood)
  }else if(t.other)art+=g(257,325,renderSolid(id,rotation,346,333,t))+g(739,325,renderSolid(t.other,rotation,346,333,t));
  else art+=g(500,325,renderSolid(id,rotation,504,393,t));
  art+=options.map((v,i)=>{
   const w=Array.isArray(v)?235:197;
   const face=box(-w/2,-49,w,106,25,'#e3af63')+box(-w/2,-54,w,106,25,t.done&&t.correct===i?'#fff59a':'white',amber,5)+
    (Array.isArray(v)?materialLabel(v):words(0,-2,v,46,wood));
   return g(500+(i-(options.length-1)/2)*(w+17),626,btn('pick',i,group(t.hint===i?'zuRetry':'',face),String(v)))
  }).join('')
 }
 return g(60,56,art,1.06)
}
function answer(k,i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(k==='turn'){
  q.rotation=(q.rotation+90)%360;q.rotated=true;return nextMove()
 }
 if(q.mode==='build'){
  const left=k==='ball'?q.leftV:q.leftE;
  if(!left.includes(i))return wrong(k+i);
  left.splice(left.indexOf(i),1);
  if(q.leftV.length+q.leftE.length)return nextMove();
  delete q.fake
 }else if(q.mode==='pair'){
  if(q.chosen.includes(i)){q.chosen=[];return nextMove()}
  q.chosen.push(i);
  if(q.chosen.length<2)return nextMove();
  if(!q.pairs[0].every(j=>q.chosen.includes(j))){q.chosen=[];return wrong(i)}
 }else{
  if(i!==q.correct)return wrong(i);
  if(q.mode==='materials'){q.mode='build';return nextMove()}
 }
 q.done=true;win()
}
function preview(){return g(0,213,renderSolid('p4',34,300,318))}
function bridge(t){
 const known=id=>typeof id==='string'&&/^(?:[py](?:[3-9]|1[01])|r4|s[23])$/.test(id);
 if(!known(t?.sid)||!Number.isFinite(t.rotation)||t.mode==='build'&&(t.leftV?.length!==0||t.leftE?.length!==0))return '';
 const {sid,rotation,lv,mode,options}=t;
 function assemble(id,angle,w,h,board={}){
  const s=solid(id),{pts}=project(s,angle,w,h),scale=Math.min(1,w/440,h/340),r=15*scale;
  // renderSolid の奥行き順と裏側の透明度を保ち、棒の縁とハイライトを一緒に動かす。
  let art=renderSolid(id,angle,w,h,{...board,done:true,fake:[]});
  s.edges.forEach(([a,b],i)=>{
   const d='M'+pts[a]+'L'+pts[b],rod=line(d,wood,11*scale)+line(d,'#d79651',4*scale);
   art=art.replace(rod,group('bridgePop',rod,`style="--delay:${Math.round(610*i/(s.edges.length-1))}ms"`))
  });
  const light=dot(0,0,r*1.6,'#ffda41a6')+dot(0,0,r,'#fff792','white',2)+dot(-r*.33,-r*.34,r*.28,'white');
  return art.replaceAll(ball(r),ball(r)+group('bridgeFlash',light,'style="--delay:.78s"'))
 }
 let art;
 if(mode==='build')art=g(377,370,assemble(sid,rotation,514,410,t));
 else if(['compare','pair','match'].includes(mode)){
  const picked=mode==='pair'?t.chosen:[t.correct];
  if(!Array.isArray(options)||!Array.isArray(picked)||picked.length!==(mode==='pair'?2:1)||
   !picked.every(i=>known(options[i])))return '';
  const cols=options.length,w=1006/cols,h=lv===15?276:lv===17?346:402,y=lv===15?529:lv===17?449:371;
  art=picked.map(i=>{
   const id=options[i],angle=rotation-viewAngle(solid(sid))+viewAngle(solid(id));
   return g(500+(i-(cols-1)/2)*w,y,box(-w/2+10,-h/2,w-20,h,28,'#fff4ac','#f1841d',5)+
    assemble(id,angle,w-76,h-70))
  }).join('')
 }else if(known(t.other))art=g(257,325,assemble(sid,rotation,346,333,t))+g(739,325,assemble(t.other,rotation,346,333,t));
 else art=g(500,325,assemble(sid,rotation,504,393,t));
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+g(60,56,art,1.06))
}
registerType('bones',{
 title:'ほねぐみ かぞえ',name:'骨組み数え',field:'#fdf0dd',bar:'#9e5f16',preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('bones-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,i)=>i,describe:t=>({part:'gem',number:t.number,color:t.color})
});
