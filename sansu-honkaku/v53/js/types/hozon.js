import {registerType,legacyLevel,seq,range,g,group,dot,oval,box,path,line,starShape,spark,
 action,keyCap,icons,q,locked,state,drawPuzzle,runIdle,wrong,win} from '../core.js';
import {pick,shuffle} from './frac.js';

const modes=['pour','spread','stretch','add','take','compare','bend','stack','split','hidden',
 'topUp','return','area','many','twice','conserve','infer','cases','pair','extreme'];
const scenes=['water','coins','clay','water','water','coins','string','blocks','coins','blocks',
 'water','water','area','coins','blocks','clay','coins','mixed','coins','mixed'];
const spec=(lv,st)=>({lv,st,mode:modes[lv-1],legacy:legacyLevel(lv),scene:scenes[lv-1],
 amount:(lv===14?13:lv===19?4:3)+st,stretch:1.3+st*.22+(lv===20 ? .5 : 0)});
// 3問ずつの袋から取り出す。袋の境でも同じ答えを続けない。保存領域は増やさない。
let bag=[],last;
function change(lv){
 if(!bag.length){
  bag=shuffle([-1,0,1]);
  const first=lv===4?1:lv===5?-1:lv<=3?0:bag[0];
  const j=bag.findIndex(a=>a===first&&a!==last);
  const k=j<0?bag.findIndex(a=>a!==last):j;
  [bag[0],bag[k]]=[bag[k],bag[0]]
 }
 return last=bag.shift()
}
function generate(cfg){
 const {lv,st,amount}=cfg;
 const scene=cfg.scene==='mixed'?pick(lv===20?['water','clay','string','blocks']:['water','coins','clay','string','blocks','area']):cfg.scene;
 const sign=change(lv),delta=sign*(st<3&&lv===14?2:1);
 const initial=scene==='area'?2*(st+2):amount;
 return {...cfg,scene,initial,final:initial+delta,delta,ready:false,color:pick(range(0,5))}
}
const blue='#2989bb',navy='#28527b',gold='#d88b32',water='#3bc9fa';
const clamp=a=>Math.max(0,Math.min(1,a));
const ease=a=>{const f=clamp(a);return f*f*(3-2*f)};
const mix=(a,b,f)=>a+(b-a)*f;
function coin(){
 return dot(0,3,32,gold,'#b26832',3)+dot(0,0,31,'#ffe674','#ce852b',3)+dot(0,0,25,'#ffbf41','#e79b28',2)+
  path(starShape(19),'#fff9a3')+line('M-23 -11Q-20 -19 -10 -23','white',4)
}
function block(i,area){
 const c=['#ff907a','#6bdcce','#ffcc53','#a796fa'][i%4];
 return box(-32,-32,64,64,area?0:8,c,navy,3)+
  (area?'':path('M-27 26L25 26V-25L17 -19V17H-19Z','#0002')+line('M-23 1V-22H7','#fff9',6))
}
const arrow=()=>path('M-27 -7H0V-22L28 0L0 22V7H-27Z',blue);
function pieces(t,f,z){
 const {scene,initial:a,final:b,lv,st}=t,area=scene==='area',blocks=scene==='blocks',m=Math.max(a,b);
 const size=lv===19?Math.min(66,753/m):area?62:m>10?44:Math.min(78,810/m);
 const item=i=>g(0,0,area||blocks?block(i,area):coin(),size/(area?66:71));
 const coords=(i,n,layout)=>{
  const cols=layout===2?(b>6?2:3):area?layout===0?a/2:Math.ceil(n/3):
   blocks?layout===0?n:Math.ceil(n/3):n>10?Math.ceil(n/2):n;
  const row=Math.floor(i/cols),width=Math.min(n-row*cols,cols);
  const step=area?size:blocks?size:layout===0?size:Math.min(size*(1.5+st*.16),924/cols);
  const dx=lv===9&&layout===1?(i<n/2?-65:65):0;
  return [590+(i-((area?cols:width)-1)/2-row*cols)*step+dx,lv===19?(layout?465:215):
   486-row*size-(blocks||area?0:60)]
 };
 let art='';
 const mid=lv===15?ease(f*2):f,end=lv===15?ease(f*2-1):0;
 for(let i=0;i<m;i++){
  const start=coords(i,a,0),dest=coords(i,b,1),pass=coords(i,a,2),extra=i>=Math.min(a,b);
  const p=start.map((v,j)=>lv===15?mix(mix(v,pass[j],mid),dest[j],end):mix(v,dest[j],f));
  if(i<a&&(lv===19||lv===6))art+=g(start[0],lv===19?start[1]:216,item(i));
  if(extra){
   const adding=b>a,travel=adding?1-z:z,base=adding?dest:start;
   if(travel===1)continue;
   p[0]=mix(base[0],1230,travel);p[1]=mix(base[1],216,travel)-70*Math.sin(travel*Math.PI)
  }
  if(lv===19&&!extra)art+=line('M'+[start[0],start[1]+30]+'L'+p,'#5da398',5,'stroke-dasharray="6 11"');
  art+=g(p[0],p[1]-(blocks?64*Math.abs(Math.sin((mid+end)*Math.PI)):0),item(i))
 }
 return art
}
// 同じ材質の回転楕円体。長軸を伸ばしても rx * ry² で量を保つ。
function clay(t,f,z){
 const radius=101,ratio=1+t.delta*z/t.initial,rx=radius*mix(1,t.stretch,f),ry=radius*Math.sqrt(ratio*radius/rx);
 const lump=(x,y,a,b)=>oval(x,y,a,b,'#ff9480','#cd5357',6)+
  line('M'+[x-.69*a,y-.35*b]+'Q'+[x-.54*a,y-.69*b]+' '+[x-.28*a,y-.7*b],'#ffdebf',12)+
  dot(x-.1*a,y-.74*b,6,'#fff1d9');
 let art=oval(590,514,rx,17,'#b1775333')+lump(590,506-ry,rx,ry);
 if(t.delta){
  const share=t.delta>0?1-z:z,r=radius*Math.cbrt(share/t.initial);
  if(share>0&&share<1)art+=lump(590+rx*.8+230*share,486-ry-186*share,r,r)
 }
 return art
}
function cord(t,f,z){
 const length=666*(1+t.delta*z/t.initial),angle=mix(.001,Math.min(6.09,t.stretch*2.5),f),r=length/angle;
 const points=seq(121,i=>{
  const u=(i/120-.5)*angle;
  return [590+Math.sin(u)*r,343+r*((1+Math.cos(angle/2))/2-Math.cos(u))]
 });
 const d='M'+points.join('L');
 let art=line(d,'#ac4f59',30)+line(d,'#ff8c81',21)+line(d,'#ffe6b8',9,'stroke-dasharray="3 24"')+
  dot(...points[0],19,navy)+dot(...points.at(-1),19,gold);
 if(t.delta&&z>0&&z<1){
  const loose=t.delta>0?1-z:z,[x,y]=points.at(-1);
  art+=g(x+loose*230,y-loose*117,line('M0 0h'+(666*loose/t.initial),'#ac4f59',30)+
   line('M0 0h'+(666*loose/t.initial),'#ff8c81',21),1,-27)
 }
 return art
}
// 右の注ぎ口を支点にする。断面積から水平な水面を求め、流出量を受け皿に加える。
function glass(id,x,y,w,h,area,angle=0){
 const c=Math.cos(angle),s=Math.sin(angle);
 const depth=area>=w*w*Math.tan(angle)/2?area*c/w+w*s/2:Math.sqrt(2*area*s*c);
 const top=Math.max(0,h*c-depth),d='M'+(-w)+' 0V'+h+'H0V0',rot='transform="rotate('+angle*180/Math.PI+')"';
 return g(x,y,'<defs><clipPath id="'+id+'">'+path(d+'Z','white',null,0,rot)+'</clipPath></defs>'+
  path(d+'Z','#faffffdb',null,0,rot)+group('',area>.01?box(-600,top,624,depth+3,0,water)+
   line('M-600 '+(top+2)+'H20','#98f4ff',9):'','clip-path="url(#'+id+')"')+
  group('',line(d,blue,8)+line('M'+(-w-4)+' 0H4',blue,10)+line('M'+(17-w)+' 26v54','white',8),rot))
}
function pour(t,f,z){
 const {st,lv,initial:a,delta}=t;
 const amount=29800,w=154,h=246,wide=243+st*22+(lv===20?43:0);
 const reverse=lv===12&&f>.5,u=lv===12?(f*2)%1:f;
 const time=lv===12&&f===1?1:u;
 const sw=reverse?wide:w,sh=reverse?179:h,dw=reverse?w:wide,dh=reverse?h:179;
 const lift=ease(time/.25)-ease((time-.8)/.2),fraction=ease((time-.28)/.45);
 const remain=amount*(1-fraction),received=amount*fraction+amount*delta*z/a;
 const angle=Math.atan(remain>=sw*sh/2?2*(sw*sh-remain)/(sw*sw):sh*sh/(2*Math.max(.001,remain)))*
  ease((time-.12)/.16)*(1-ease((time-.73)/.16));
 const px=mix(311+sw/2,786,lift),py=mix(518-sh,218,lift);
 let art=glass('hzDest',844+dw/2,518-dh,dw,dh,received);
 if(fraction>0&&fraction<1)art+=line('M786 218Q828 226 828 '+(523-received/dw),water,17*Math.sin(fraction*Math.PI)**.34);
 art+=glass('hzSource',px,py,sw,sh,remain,angle);
 if(z>0&&z<1){
  const inFlow=delta>0,level=518-received/dw;
  art+=inFlow?line('M844 78V'+level,water,18)+g(844,114,arrow(),.91,90):
   line('M'+(844+dw/2)+' 502Q1095 502 1095 554',water,13)+g(1095,532,arrow(),.73,90)
 }
 return reverse?'<g transform="translate(1155 0) scale(-1 1)">'+art+'</g>':art
}
function frame(t,time){
 const {lv,scene,delta}=t,waterScene=scene==='water',reverse=lv===17;
 const takeFirst=delta<0&&!waterScene&&lv!==17;
 const f=reverse?ease((time-.63)/.27):ease((time-(takeFirst ? .36 : .08))/(takeFirst ? .57 : delta ? .56 : .8));
 const z=delta?ease((time-(takeFirst ? .07 : .67))/.28):0;
 let art=waterScene?pour(t,f,z):scene==='clay'?clay(t,f,z):scene==='string'?cord(t,f,z):pieces(t,f,z);
 if((lv===10||reverse)&&time>(reverse ? .59 : .35)&&time<(reverse ? .97 : .83)){
  art+=box(44,127,1092,412,29,'#aa90e9','#816bba',6)+seq(11,i=>g(90+i*100,318,spark(0,0,28,'#ffefac'))).join('')
 }
 return art
}
function bars(v){
 const h=[28,58,92][v+1],c=['#8a8adf','#42c495','#ff9956'][v+1];
 return line('M-76 46H76',navy,5)+box(-64,-12,48,58,7,'#83d9ef',blue,4)+box(14,46-h,48,h,7,c,navy,4)+
  line('M-53 0H-28M26 '+(58-h)+'h24','white',5)
}
function draw(t){
 const done=t.ready||locked;
 return box(55,482,1070,91,33,'#dca961','#b67343',5)+box(55,472,1070,77,32,'#ffe4aa','#d69755',5)+
  line('M108 532H289M910 532H1058','#f4c27d',6)+group('',frame(t,done?1:0),'id="hzScene"')+
  action('hozon-replay',keyCap(1089,126,85,74,g(0,0,icons.rotate,1.12),false,'white',blue),'もういちど見る')+
  group('',[0,1,-1].map((v,i)=>action('hozon-'+i,keyCap(278+i*312,695,263,148,bars(v),
   Math.sign(t.delta)===v&&(locked||t.errors>=2),t.hint===i?'#ffe4dc':'white',gold),['おなじ','ふえた','へった'][i])).join(''),done?'':'opacity=".45"')
}
function idle(){
 const t=q,el=document.getElementById('hzScene');
 if(t.ready||!el)return;
 const start=performance.now(),duration=t.lv===12?5500:t.scene==='water'?3900:3100;
 let id;
 function tick(now){
  if(!el.isConnected||q!==t)return;
  const u=clamp((now-start-470)/duration);
  if(u===1){t.ready=true;drawPuzzle();return}
  el.innerHTML=frame(t,u);
  id=requestAnimationFrame(tick)
 }
 id=requestAnimationFrame(tick);
 return ()=>cancelAnimationFrame(id)
}
function answer(k){
 if(locked)return;
 if(k==='replay'){q.ready=false;drawPuzzle();runIdle();return}
 if(!q.ready)return;
 state.session.touched=true;
 if([0,1,-1][k]===Math.sign(q.final-q.initial))return win();
 wrong(+k)
}
function preview(){
 return g(0,215,glass('hzPreviewL',-28,-132,121,253,22100)+glass('hzPreviewR',178,-21,166,142,22100)+g(50,-89,arrow(),1.2,29))
}
function bridge(t){
 if(!t?.initial)return '';
 const cups=[t.initial,t.final].map((v,i)=>{
  const h=165*v/t.initial,c=i?780:400;
  return g(c,553,box(-128,-287,256,287,9,'#f5fdff',blue,8)+
   box(-123,-h,246,h-3,4,water)+group('',line('M-119 0Q-60 -13 0 0T119 0','#8eeaff',11),
    'style="transform-origin:0 0;--h:'+-h+'px;--s:'+(i?1:-1)+';animation:hzLevel .95s ease-out both"')+
   seq(5,k=>g((k-2)*57,-h,group('burst',spark(0,0,19,k%2?'#ffdc48':'white'),
    'style="--dx:'+(k-2)*28+'px;--dy:'+(-64-k%2*52)+'px;animation-delay:.79s;animation-duration:.58s"'))).join(''))
 }).join('');
 return group('bridgeTrack','<style>@keyframes hzLevel{0%{transform:translateY(var(--h)) scaleY(calc(var(--s)*2))}'+
  '40%{transform:translateY(var(--h)) scaleY(calc(var(--s)*-1.3))}70%{transform:translateY(var(--h)) scaleY(.7)}100%{transform:translateY(var(--h)) scaleY(.15)}}</style>'+
  box(0,0,1180,820,0,'#cdeefdf2')+cups)
}
registerType('hozon',{
 title:'りょうの ほぞん',name:'量の保存',field:'#e4f6ff',bar:navy,preview,spec,generate,draw,bridge,idle,answer,
 action:a=>{if(!a.startsWith('hozon-'))return false;answer(a.slice(6));return true},
 hint:(t,i)=>i,describe:t=>({part:'gem',number:t.final,color:t.color})
});
