import {registerType,legacyLevel,seq,range,g,group,dot,oval,box,path,line,eyes,apple,orange,bird,
 starShape,spark,question,action,keyCap,q,locked,state,nextMove,touchSave,wrong,win} from '../core.js';
import {pick,shuffle} from './frac.js';

const modes=['one','pair','three','encode','four','repeat','missing','friends','mixed','long',
 'switch','clues','translate','repair','examples','invariant','restore','branches','eliminate','unknown'];
function spec(lv,st){
 const n=lv<=4?2+(st>=2):lv===8?3+(st>=4):4+(st>=4&&lv>=10);
 const len=lv<=3?lv:lv===10?5:Math.min(5,(lv<=9?2:3)+Math.floor(st/2));
 return {lv,st,n,len,mode:modes[lv-1],legacy:legacyLevel(lv),two:[8,11,13,16,18].includes(lv)}
}
// 記号と絵の添字を別々に持つ。表を替えるときも中間の絵は同じ。
function task(t,input,kind,keys){
 const source=keys.map((k,i)=>t.tables[k][input[i]]);
 const pictures=kind==='encode'?input:source;
 const signs=kind==='encode'?input.map((p,i)=>t.tables[keys[i]].indexOf(p)):input;
 const target=kind==='translate'?pictures.map(p=>t.tables[1].indexOf(p)):kind==='encode'?signs:pictures;
 const alt=shuffle(target.flatMap((a,i)=>range(0,t.n-1).filter(b=>a!==b).map(b=>{
  const v=target.slice();v[i]=b;return v
 })));
 if(t.st<=2&&target.length>1&&alt.length>=3){
  for(let j=0;j<2;j++){
   const i=alt[j].findIndex((a,k)=>a!==target[k]),k=(i+1)%target.length;
   alt[j][k]=(target[k]+1+j%Math.max(1,t.n-1))%t.n
  }
  if(alt[0].join()===alt[1].join())alt[1]=alt[2]
 }
 // 見えない対応を解かずに、既知の場所だけで消去し切れないようにする。
 if(t.hidden.length&&t.lv!==15){
  const i=signs.indexOf(t.hidden[0]);
  const others=shuffle(range(0,t.n-1).filter(v=>v!==target[i]));
  for(let j=0;j<2;j++)alt[j]=target.map((p,k)=>signs[k]===t.hidden[0]?others[j]:p)
 }
 const options=shuffle([target,...alt.slice(0,t.lv<=4&&t.st<3?1:2)]);
 return {kind,keys,pictures,signs,options,correct:options.indexOf(target)}
}
function generate(cfg){
 const {lv,st,n,len,two}=cfg,ids=range(0,n-1),first=shuffle(ids);
 const t={...cfg,art:shuffle(range(0,4)).slice(0,n),tables:[first],color:pick(range(0,5)),hidden:[],known:[],
  order:shuffle(ids),at:0,focus:null,tasks:[]};
 if(two){
  const cycle=shuffle(ids);
  t.tables.push(first.map(p=>cycle[(cycle.indexOf(p)+1)%n]))
 }
 const symbols=shuffle(seq(len,i=>i<n?t.order[i]:pick(ids)));
 if(lv===6)symbols[len-1]=symbols[0];
 if([7,12,15,17,20].includes(lv)){
  t.hidden=shuffle(ids).slice(0,lv===7?1:lv===12?2+(st>=3):lv===17?n-1:n);
  t.known=shuffle(t.hidden.slice(lv===15?0:1));
  symbols[pick(range(0,len-1))]=t.hidden[0]
 }
 if(lv===19){
  t.hidden=ids;
  // 第1列は絵が1つだけ。以後の列では確定済みの絵だけを余分に許す。
  t.allowed=ids.map(i=>t.order.slice(0,t.order.indexOf(i)+1).map(j=>first[j]));
  t.tasks=t.order.map(i=>({kind:'fill',signs:[i],pictures:[first[i]],keys:[0],
   options:ids.map(p=>[p]),correct:first[i]}));
  return t
 }
 const split=pick(range(1,len-1)),person=lv===8?pick([0,1]):0;
 const keys=seq(len,i=>lv===11?+(i>=split):person);
 t.tasks=[task(t,symbols,lv===4?'encode':lv===13?'translate':'decode',keys)];
 if(lv===9)t.tasks.push(task(t,shuffle(symbols),'encode',keys));
 if(lv===18)t.tasks.push(task(t,symbols,'decode',keys.map(()=>1)));
 if(lv===14){
  const a=t.tasks[0],j=pick(range(0,len-1));
  t.fault=j;t.repair=a.pictures.slice();
  t.repair[j]=pick(ids.filter(p=>p!==a.pictures[j]));
  a.options=shuffle(ids).map(i=>[i]);a.correct=a.options.findIndex(([p])=>p===a.pictures[j])
 }
 return t
}
const navy='#334c75',gold='#d99630',teal='#167f7d',pink='#c84577',colors=[teal,pink];
function sign(i){
 const edge=['#df891c','#118686','#cb4771','#7950bb','#2877b9'][i];
 const c=['#ffcf36','#42d5bb','#ff7d9e','#ad8af7','#6fc5ff'][i];
 if(!i)return path(starShape(44),c,edge,5)+spark(-7,-9,11);
 if(i===1)return dot(0,0,34,c,edge,5)+oval(-11,-14,11,7,'#cefff9');
 const d=['','','M0 -39L40 31H-40Z','M0 -42L37 0L0 42L-37 0Z','M-35 -33H35V33H-35Z'][i];
 return path(d,c,edge,5)+line(i===4?'M-24 1V-20H-10':'M-18 6L-3 -17','#fff9',7)
}
function friend(i){
 const fur=i?'#fff9f3':'#e9aa60',edge=i?'#c57797':'#a05f36';
 return [-1,1].map(v=>g(v*23,-22,oval(0,0,14,i?30:15,fur,edge,4)+oval(0,0,7,i?21:8,'#ffaaa7'),1,v*14)).join('')+
  oval(0,5,38,34,fur,edge,4)+eyes(0,4,1.1,1,13)+oval(0,8,4,3,edge)
}
function picture(t,i){
 return [()=>apple(1),()=>orange(2),()=>friend(0),()=>friend(1),()=>g(0,6,bird(false),.83)][t.art[i]]()
}
const arrow=()=>path('M-25 -6H3V-17L23 0L3 17V6H-25Z',navy);
const mark=(k,x,y,s)=>g(x,y,dot(0,0,56,colors[k])+g(0,4,friend(k),1.02),s);
function table(t,k,cx,cy){
 const {n,lv,hidden,at,focus,order}=t,values=t.tables[k];
 const d=t.two?Math.min(121,424/n):Math.min(211,990/n),size=Math.min(.98,d/102);
 const width=d*n+(t.two?106:34),offset=t.two?38:0;
 let art=box(-width/2,-95,width,194,28,'#ffffffed',colors[k],5);
 if(t.two)art+=mark(k,-width/2+53,0,.71);
 for(let i=0;i<n;i++){
  const x=offset+d*(i-(n-1)/2),on=focus?.[0]===k&&focus[1]===i;
  const hide=hidden.includes(i)&&!(lv===19&&order.indexOf(i)<at);
  const framed=on||lv===19&&i===order[at];
  const cell=box(-d*.46,-85,d*.92,172,16,framed?'#fff0a0':'#eaf4ff',framed?gold:null,4)+
   g(0,-45,sign(i),size*.82)+g(0,-3,arrow(),.4,90)+
   (hide?question(0,46,.68,navy):g(0,47,picture(t,values[i]),size*.78));
  art+=action('angou-focus-'+k+'-'+i,g(x,0,cell),'対応をたしかめる')
 }
 return g(cx,183,art)
}
function examples(t){
 const {known,lv,n}=t;
 if(lv===19){
  // 列ごとの候補を見せる。既に使った絵には薄い色を掛ける。
  return t.allowed.map((list,i)=>g(590+(i-(n-1)/2)*Math.min(211,990/n),348,
   list.slice().sort((a,b)=>a-b).map((p,k)=>{
    const used=t.order.slice(0,t.at).includes(t.tables[0].indexOf(p));
    return g((k-(list.length-1)/2)*36,0,picture(t,p),.35,0,used?'opacity=".22"':'')
   }).join(''))).join('')
 }
 if(lv===15){
  const x=i=>(i-(known.length-1)/2)*147;
  return g(590,180,box(-464,-99,928,204,35,'white',teal,4)+known.map((j,i)=>
   g(x(i),-43,sign(j),.88)+g(x(i),0,arrow(),.4,90)+g(x(i),51,picture(t,t.tables[0][j]),.8)).join(''))
 }
 if(!t.hidden.length)return '';
 const tray=seq(n,i=>g((i-(n-1)/2)*62,0,picture(t,i),.55)).join('');
 return g(590,340,g(known.length?-342:0,0,tray)+known.map((j,i)=>
  g(210+(i-(known.length-1)/2)*161,0,box(-76,-36,152,72,17,'white')+g(-45,0,sign(j),.55)+
   g(0,0,arrow(),.42)+g(46,0,picture(t,t.tables[0][j]),.55))).join(''))
}
function message(t,a){
 const {kind,signs,pictures,keys}=a,encode=kind==='encode',length=signs.length;
 const x=i=>(i-(length-1)/2)*137,offset=t.two?56:0;
 function row(y,ks){
  return g(590+offset,y,(t.two?mark(ks[0],x(0)-130,0,.93):'')+signs.map((s,i)=>{
   const k=ks[i],value=t.lv===16&&k===1?t.tables[1].indexOf(pictures[i]):s;
   const on=t.focus?.[0]===k&&t.focus[1]===value;
   return g(x(i),0,box(-61,-53,122,106,22,on?'#fff19c':'white',on?gold:colors[k],on?7:4)+
    g(0,0,encode?picture(t,pictures[i]):sign(value),.99)+
    (t.lv===11&&k!==ks[0]&&k!==ks[i-1]?mark(k,0,-56,.42):''))
  }).join(''))
 }
 let art=row(t.lv===16||t.lv===14?349:t.hidden.length&&t.lv!==15?460:405,keys);
 if(t.lv===16)art+=row(472,keys.map(()=>1));
 if(t.lv===14)art+=t.repair.map((p,i)=>{
  const selected=i===t.fault&&(t.fixed||locked||t.hint&&t.errors>=2);
  return action('angou-fix-'+i,g(590+x(i),474,box(-59,-51,118,102,24,selected?'#fff3b6':'white',selected?gold:navy,4)+
   g(0,0,selected?locked?picture(t,pictures[i]):question(0,0,.8,navy):picture(t,p),.96)),'まちがいを探す')
 }).join('');
 return art+g(590,558,arrow(),.99,90)+(kind==='translate'?mark(1,656,557,.55):'')
}
function draw(t){
 const a=t.tasks[Math.min(t.at,t.tasks.length-1)];
 let art=(t.lv===15?'':t.tables.map((_,k)=>table(t,k,t.two?312+556*k:590)).join(''))+examples(t)+message(t,a);
 if(t.lv===14&&!t.fixed)return art;
 const n=a.options.length,d=Math.min(376,1098/n),symbol=['translate','encode'].includes(a.kind);
 return art+a.options.map((v,i)=>{
  const step=Math.min(96,(d-54)/v.length),s=Math.min(1.05,step/101);
  const row=v.map((p,j)=>g((j-(v.length-1)/2)*step,0,symbol?sign(p):picture(t,p),s)).join('');
  return action('angou-pick-'+i,keyCap(590+(i-(n-1)/2)*d,690,d-23,148,row,
   (locked||t.hint&&t.errors>=2)&&i===a.correct,'#fffefb',t.hint===i+1?pink:gold),'列をえらぶ')
 }).join('')
}
function answer(k,i,j){
 if(locked)return;
 if(k==='focus'){
  q.focus=q.focus?.[0]===i&&q.focus[1]===j?null:[i,j];return touchSave()
 }
 state.session.touched=true;q.hint=null;
 if(k==='fix'){
  if(q.fault!==i)return wrong(-1);
  q.fixed=true;return nextMove()
 }
 if(i!==q.tasks[q.at].correct)return wrong(i);
 q.focus=null;
 if(++q.at===q.tasks.length)return win();
 nextMove()
}
function preview(){
 return g(0,215,box(-163,-166,326,332,32,'white',teal,8)+[0,1].map(i=>
  g(0,i*146-73,g(-91,0,sign(i),1.26)+g(0,0,arrow())+g(91,0,i?friend(1):apple(2),1.17))).join(''))
}
function bridge(t){
 if(!t?.tasks)return '';
 const a=t.tasks.at(-1),signs=t.lv===19?t.order:a.kind==='translate'?a.options[a.correct]:a.signs;
 const pics=t.lv===19?signs.map(i=>t.tables[0][i]):a.pictures;
 const gap=Math.min(228,960/signs.length);
 return group('bridgeTrack',box(0,0,1180,820,0,'#e9f3fffa')+signs.map((s,i)=>{
  const delay=i*810/signs.length;
  return g(590+gap*(i-(signs.length-1)/2),414,
   dot(0,-145,81,'white',teal,6)+g(0,-145,sign(s),1.56)+
   line('M0 65V-64',gold,11,'class="bridgeStroke" pathLength="1" style="--delay:'+(delay+132)+'ms"')+
   dot(0,145,81,'white',gold,6)+group('bridgeRay bridgeGlow',dot(0,145,84,'#ffe657')+spark(61,76,31,'#ffd228'),
    'style="--delay:'+delay+'ms"')+g(0,145,picture(t,pics[i]),1.45))
 }).join(''))
}
registerType('angou',{
 title:'あんごう',name:'暗号',field:'#dfeeff',bar:navy,preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('angou-'))return false;const [,k,i,j]=a.split('-');answer(k,+i,+j);return true},
 hint:(t,i)=>i+1||-1,describe:t=>({part:'gem',number:t.tasks.reduce((s,a)=>s+a.signs.length,0),color:t.color})
});
