import {registerType,legacyLevel,seq,range,sum,g,box,dot,path,line,words,group,keyCap,action,
 locked,q,state,nextMove,wrong,win} from '../core.js';
import {pick,shuffle} from './frac.js';

const modes=['open','right','sort','count','length','turn','pair','clock','concave','order',
 'sum','fold','extend','complete','remainder','same','undo','classify','rotation','common'];
const spec=(lv,st)=>({lv,st,mode:modes[lv-1],gap:31-3*st,legacy:legacyLevel(lv)});
const more=[1,6,8,15,20],classify=[3,11,18],count=[4,9];
const rad=Math.PI/180;
const at=(a,r)=>[Math.cos(a*rad)*r,Math.sin(a*rad)*r];
const ang=(deg,rot=0,len=130)=>({deg,rot,len});
const size=a=>a.deg-(a.base||0);
const value=a=>Array.isArray(a)?sum(a.map(size)):size(a);
// 頂点は画面上で時計回り。内積だけでなく外積も見て、凹頂点の内角を除く。
export function rights(poly){
 return poly.flatMap(([x,y],i)=>{
  const [u,v]=poly[(i+poly.length-1)%poly.length],[s,t]=poly[(i+1)%poly.length];
  const dx=u-x,dy=v-y,ex=s-x,ey=t-y;
  return dx*ex+dy*ey===0&&ex*dy-ey*dx>0?[i]:[]
 })
}
export function solve(t){
 const {lv,options,goal,angles,poly}=t;
 if(count.includes(lv))return [options.indexOf(rights(poly).length)];
 if(classify.includes(lv))return angles.map(a=>options.indexOf(Math.sign(value(a)-goal)));
 const values=options.map(value);
 if(lv===10)return values.slice().sort((a,b)=>a-b).map(v=>values.indexOf(v));
 const target=more.includes(lv)?(t.less?Math.min(...values):Math.max(...values)):
  lv===12?goal/2:lv===14?90-t.start:goal;
 return values.flatMap((v,i)=>v===target?[i]:[])
}
function valid(t){
 const {lv,gap,goal,options,answers}=t;
 if(answers.includes(-1)||!answers.length)return false;
 if(count.includes(lv))return new Set(options).size===options.length;
 if(classify.includes(lv))return t.angles.every(a=>value(a)===goal||Math.abs(value(a)-goal)>=gap);
 const values=options.map(value);
 return answers.length===(lv===10?3:1)&&values.every((v,i)=>v>=14&&v<=180&&
  values.slice(i+1).every(w=>Math.abs(w-v)>=gap))
}
function polygon(lv,st){
 const simple=[
  [[0,0],[6,0],[6,4],[0,4]],[[0,0],[6,0],[4,4],[0,4]],
  [[0,0],[4,0],[6,2],[6,4],[0,4]],[[0,0],[6,0],[0,4]]
 ];
 const concave=[
  [[0,0],[6,0],[6,2],[3,2],[3,4],[0,4]],
  [[0,0],[6,0],[6,4],[4,4],[4,2],[2,2],[2,4],[0,4]],
  [[0,0],[6,0],[6,2],[4,2],[4,3],[2,3],[2,4],[0,4]],
  [[0,0],[4,0],[6,2],[4,2],[4,4],[2,4],[2,2],[0,2]],
  [[0,0],[2,0],[2,1],[4,1],[4,0],[6,0],[6,4],[4,4],[4,3],[2,3],[2,4],[0,4]]
 ];
 return pick((lv===4?simple:concave).slice(0,st+1))
}
function candidate(cfg,safe){
 const {lv,st,gap}=cfg,n=safe?2:st<3?2:3;
 const t={...cfg,goal:90,selected:[],less:lv!==1&&pick([true,false]),color:pick(range(0,5))};
 const rot=()=>pick([-1,1])*pick(range(1,st+1))*25;
 const pair=total=>{
  const a=pick(range(20,total-20));return [ang(a),ang(total-a)]
 };
 const around=a=>[a,...shuffle([a-gap,a+gap]).slice(0,n-1)];
 let options;
 if(count.includes(lv)){
  t.poly=polygon(lv,st);t.rot=pick([-1,1])*(st-1)*6;
  const r=rights(t.poly).length;
  options=[r,...shuffle(range(Math.max(0,r-3),r+3).filter(k=>k!==r)).slice(0,st<3?2:3)]
 }else if(classify.includes(lv)){
  options=[-1,0,1];
  if(lv===11){
   t.goal=pick([80,90,110,125]);t.angles=[pair(t.goal+pick([-gap,0,gap]))]
  }else{
   const kinds=lv===3?shuffle([-1,1]):shuffle([-1,0,1,...seq(st-1,()=>pick([-1,0,1]))]);
   t.angles=kinds.map(v=>ang(90+v*pick([gap,gap+10]),lv===18?rot():0))
  }
 }else if(lv===1||lv===6||lv===10){
  const low=lv===1?pick([50,55,60]):pick([30,40,50]),d=gap+(lv===1?30-st*3:10);
  options=seq(lv===10?3:lv===1?2:n,i=>ang(low+d*i,lv===1?0:rot()))
 }else if(lv===8){
  const delta=st===1?90:st<=3?60:30,low=pick(st===5?[30,60,90,120]:[30,60]);
  options=seq(n,i=>ang(low+i*delta,-90))
 }else if(lv===7||lv===17){
  if(lv===17)t.goal=pick([95,110,125,140]);
  options=around(t.goal).map(pair)
 }else if(lv===15||lv===20){
  const common=pick([30,40,50]);
  const low=pick([20,30,40]);
  options=seq(n,i=>{
   const base=lv===20?common:pick([30,45,60]);
   return {...ang(base+low+i*gap),base}
  })
 }else if(lv===19){
  t.goal=pick([90,180]);
  options=[90,180,...(n===3?[pick([90-gap,90+gap])]:[])].map(d=>ang(d,rot()))
 }else{
  if([5,13,16].includes(lv))t.goal=pick([50,70,100,120]);
  if(lv===12)t.goal=pick([90,120,150,180]);
  if(lv===14)t.start=pick([35,40,45]);
  const target=lv===14?90-t.start:lv===12?t.goal/2:t.goal;
  options=around(target).map(d=>ang(d,[2,16].includes(lv)?rot():0,
   lv===5||lv===16?pick([82,98,145]):lv===13?148:128))
 }
 t.options=classify.includes(lv)?options:shuffle(options);
 t.answers=solve(t);
 if(valid(t))return t
}
function generate(cfg){
 for(let i=0;i<6;i++){
  const t=candidate(cfg,false);if(t)return t
 }
 return candidate(cfg,true)
}

const navy='#244c7b',orange='#e46529',gold='#e8a038',blue='#2288ce',green='#25845c';
const arc=(a,b,r)=>'M'+at(a,r)+'A'+r+' '+r+' 0 0 1 '+at(b,r);
function angle(a,lv=0,ref=false){
 const {deg:d,rot,len:r,base=0}=a,clock=lv===8,scissors=lv===1;
 const start=clock?rot:-d/2-90+rot,end=start+d;
 const edge=(v,l=r)=>'M0 0L'+at(v,l);
 let art='';
 if(clock)art+=dot(0,0,149,'#fffef6',navy,7)+seq(12,i=>g(0,0,line('M0 -135V-124',navy,5),1,30*i)).join('');
 const fill=(s,e,c)=>path(arc(s,e,60)+'L0 0Z',c)+line(arc(s,e,60),c==='#ffdf9d'?orange:blue,6);
 if(base)art+=fill(start,start+base,'#b5dfff')+line(edge(start+base),blue,6);
 art+=fill(start+base,end,'#ffdf9d');
 if(lv===12&&ref)art+=line(edge(start+d/2),blue,5,'stroke-dasharray="7 8"');
 if(lv===14&&ref)art+=line(edge(start+90),blue,5,'stroke-dasharray="7 8"')+line(arc(end,start+90,60),blue,4);
 if(lv===2&&!ref||lv===3&&!ref)art+=line(edge(start+90,147),blue,5,'stroke-dasharray="7 8"');
 if(lv===19&&ref){
  const [x,y]=at(end,95);
  art+=line(arc(start,end,95),green,7)+g(x,y,path('M-14 -11L0 14L14 -11Z',green),1,end)
 }
 for(const v of [start,end]){
  const len=clock&&v===end?94:r;
  art+=line(edge(v,len),navy,10);
  if(lv===13&&!ref)art+=line('M'+at(v,78)+'L'+at(v,r),blue,7,'stroke-dasharray="7 8"');
  if(scissors)art+=g(0,0,line('M0 0H-43',navy,11)+dot(-61,0,20,'white',v===start?orange:blue,10),1,v)
 }
 if(d===90||lv===14&&ref)art+=g(0,0,line('M30 0V30H0',green,6),1,start);
 art+=dot(0,0,10,navy)+dot(0,0,4,'white');
 if(clock)return art;
 // 辺の向きが変わっても、頂点と両端を含む外接矩形の中心を揃える。
 const pts=[[0,0],at(start,r),at(end,r)];
 if(scissors)pts.push(at(start,-80),at(end,-80));
 if(lv===14&&ref)pts.push(at(start+90,r));
 if(lv===12&&ref)pts.push(at(start+d/2,r));
 if(lv===2&&!ref||lv===3&&!ref)pts.push(at(start+90,147));
 const center=j=>-(Math.min(...pts.map(p=>p[j]))+Math.max(...pts.map(p=>p[j])))/2;
 return g(center(0),center(1),art)
}
function shape(t){
 const poly=t.poly.map(([x,y])=>[(x-3)*86,(y-2)*86]),marked=rights(poly);
 return g(590,380,path('M'+poly.join('L')+'Z','#c5e8ff',navy,7)+marked.map(i=>{
  const [x,y]=poly[i],[u,v]=poly[(i+1)%poly.length];
  return g(x,y,line('M22 0V22H0',green,5),1,Math.atan2(v-y,u-x)/rad)
 }).join(''),.89,t.rot)
}
function pairArt(pair){
 return g(-98,0,angle(pair[0]),.69)+words(0,0,'＋',30,navy)+g(98,0,angle(pair[1]),.69)
}
function prompt(t){
 const cmp=(t.options.length===3?'いちばん ':'')+(t.less?'ちいさい':'おおきい');
 return ['','はさみが おおきく ひらいたのは？','みほんと おなじ ちょっかくは？','ちょっかくと くらべると？',
  'ちょっかくは いくつ？','みほんと おなじ ひらきは？',cmp+' かどは？','あわせて ちょっかくに なるのは？',
  'はりの ひらきが '+cmp+'のは？','うちがわの ちょっかくは いくつ？','ちいさい じゅんに タッチしよう',
  'ふたつを あわせたら みほんより どうなる？','てんせんで はんぶんに おると？',
  'せんを のばしても おなじ かどは？','ちょっかくまで あと どれだけ？','オレンジの のこりが '+cmp+'のは？',
  'ながさや むきが ちがっても おなじ かどは？','あわせて みほんの かどに なるのは？',
  'じゅんに ちょっかくと くらべよう','やじるしと おなじだけ まわる かどは？',
  'おなじ あおを のぞいて '+cmp+'のは？'][t.lv]
}
function draw(t){
 const {lv,options,selected,angles}=t,n=options.length,step=Math.min(selected.length,t.answers.length-1);
 const quiz=!!angles||!!t.poly,ref=!quiz&&!more.includes(lv)&&lv!==10;
 let art=words(590,106,prompt(t),35,navy);
 if(t.poly)art+=shape(t);
 else if(angles){
  const a=angles[step];
  art+=words(284,201,'みほん',28,navy)+g(284,389,angle(ang(t.goal),lv,true),1.63)+
   g(827,389,Array.isArray(a)?pairArt(a):angle(a,lv),Array.isArray(a)?1.56:1.59);
  if(angles.length>1)art+=words(590,571,(step+1)+' ばんめ　ぜんぶで '+angles.length+'こ',24,navy)
 }else if(ref)art+=box(330,153,520,257,32,'#ffffffcc')+words(405,189,'みほん',24,navy)+
  g(603,285,angle(ang(lv===14?t.start:t.goal,0,lv===13?78:120),lv,true),1.17);
 const pitch=Math.min(508,1090/n),h=quiz?112:ref?301:452,y=quiz?695:ref?602:459;
 return art+options.map((a,i)=>{
  const x=590+pitch*(i-(n-1)/2),rank=selected.indexOf(i);
  const on=lv===10?rank>=0:locked&&t.answers[step]===i;
  const label=angles?['ちいさい','おなじ','おおきい'][a+1]:t.poly?a+'こ':(i+1)+'ばん';
  const art=quiz?words(0,0,label,36,navy):Array.isArray(a)?g(0,0,pairArt(a),n===2?1.18:.81):
   g(0,0,angle(a,lv),lv===8?n===2?1.22:1:ref?1.04:n===2?1.46:1.1);
  const order=lv===10&&on?dot(0,161,30,green)+words(0,161,rank+1,32,'white'):'';
  return action('kado-'+i,group(t.hint===i?'zuRetry':'',keyCap(x,y,pitch-32,h,art+order,false,on?'#dcffdb':'white',on?green:gold)),label)
 }).join('')
}
function answer(i){
 if(locked||q.lv===10&&q.selected.includes(i))return;
 state.session.touched=true;q.hint=null;
 if(i!==q.answers[q.selected.length])return wrong(i);
 q.selected.push(i);
 if(q.selected.length===q.answers.length)return win();
 nextMove()
}
function preview(){return g(0,205,angle(ang(90,0,145),1),1.41)}
function bridge(t){
 if(!Array.isArray(t?.options)||!t.options.length||!Array.isArray(t.answers)||!t.answers.length||
  !Array.isArray(t.selected)||t.selected.length!==t.answers.length)return '';
 const {lv,poly,angles,options,selected}=t,n=options.length;
 const valid=a=>Number.isFinite(a?.rot)&&a.len>0&&size(a)>0;
 const pair=a=>Array.isArray(a)&&a.length===2&&a.every(valid);
 const picture=a=>pair(a)?pairArt(a).replace(words(0,0,'＋',30,navy),''):angle(a,lv);
 const star=box(-25,-25,50,50,0,'#ed8627',null,0,'class="bridgeStar"')+
  box(-20,-20,40,40,0,'#ffdf38',null,0,'class="bridgeStar"')+dot(-4,-4,4,'white');
 function scatter(x,y,w,h){
  return [-1,1].map((sign,i)=>g(x+sign*w,y-h,group('burst',star,
   `style="--dx:${sign*64}px;--dy:${i?-87:-67}px;animation-delay:${815+i*65}ms;animation-duration:.6s;animation-timing-function:linear"`),1.25)).join('')
 }
 let art='',stars='';
 if(count.includes(lv)){
  if(!Array.isArray(poly)||poly.length<3||!poly.every(Array.isArray)||!Number.isFinite(t.rot))return '';
  art=shape(t);stars=scatter(590,380,202,144)
 }else if(classify.includes(lv)){
  const a=angles?.[selected.length-1];
  if(!(t.goal>0)||!valid(a)&&!pair(a))return '';
  art=g(284,389,angle(ang(t.goal),lv,true),1.63)+g(827,389,picture(a),pair(a)?1.56:1.59);
  stars=scatter(827,389,169,108)
 }else{
  const ref=!more.includes(lv)&&lv!==10,pitch=Math.min(508,1090/n),y=ref?602:459;
  if(!selected.every(i=>valid(options[i])||pair(options[i])))return '';
  if(ref){
   const d=lv===14?t.start:t.goal;
   if(!(d>0))return '';
   art=g(603,285,angle(ang(d,0,lv===13?78:120),lv,true),1.17)
  }
  // 一つ選ぶときは選んだ位置から中央へ。並べ替えでは元の位置でタッチ順に印を付ける。
  for(const i of selected){
   const a=options[i],x=590+pitch*(i-(n-1)/2);
   const k=pair(a)?n===2?1.18:.81:lv===8?n===2?1.22:1:ref?1.04:n===2?1.46:1.1;
   const face=g(0,0,picture(a),k);
   art+=lv===10?g(x,y,face):g(590,y,group('bridgeAngle',face,`style="--dx:${x-590}px"`));
   stars+=scatter(lv===10?x:590,y,lv===10?pitch*.26:183,ref?102:154)
  }
 }
 // 頂点の回転は shape / angle に任せ、扇形と弧、直角の印だけを包む。
 const marks=/<path [^>]*fill="(?:#ffdf9d|#b5dfff)"[^>]*\/><path [^>]*\/>|<path d="M(?:22 0V22|30 0V30)H0"[^>]*\/>/g;
 const gap=Math.min(217,570/Math.max(1,(art.match(marks)?.length||0)-1));
 let j=0;
 art=art.replace(marks,s=>group('bridgePop',s,`style="--delay:${Math.round(j++*gap)}ms"`));
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+group('bridgeHop',art,'style="--delay:.79s"')+stars)
}
registerType('kado',{
 title:'かどを さがす',name:'角を探す',field:'#e1f3ff',bar:navy,preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('kado-'))return false;answer(+a.slice(5));return true},
 hint:(t,i)=>i,describe:t=>({part:'shape',kind:'crown',number:3,colors:[t.color,2,4],color:t.color})
});
