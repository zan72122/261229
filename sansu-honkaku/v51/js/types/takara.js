import {registerType,legacyLevel,seq,range,g,group,dot,oval,box,path,line,eyes,spark,
 action,q,locked,state,nextMove,wrong,win} from '../core.js';
import {pick,shuffle} from './frac.js';

const modes=['walk','locate','four','bands','landmark','wide','row','twins','remaining','cloud',
 'cross','vertical','candidates','rotate','make','commute','inverse','origins','matrix','minimal'];
const spec=(lv,st)=>({lv,st,mode:modes[lv-1],legacy:legacyLevel(lv),
 n:lv<=4?4:lv===6||lv===20?6:st>=4?6:5,reach:lv===20?st+2:st+1});
const xy=(i,n)=>[i%n,Math.floor(i/n)];
const delta=(a,b,n)=>xy(b,n).map((v,k)=>v-xy(a,n)[k]);
function trail(a,b,n,vertical){
 const [dx,dy]=delta(a,b,n),out=[a];
 const walk=(v,d)=>{for(let i=0;i<Math.abs(v);i++)out.push(out.at(-1)+Math.sign(v)*d)};
 if(vertical)walk(dy,n);
 walk(dx,1);
 if(!vertical)walk(dy,n);
 return out
}
// 各軸の起点と符号付き歩数を独立に照合。L18 は同じ目印から両方進む。
export function solve(t,j=0){
 const {n,clues,marks,lv}=t,{base,steps}=clues[j];
 return range(0,n*n-1).filter(i=>{
  const match=(a,k)=>lv===20?Math.abs(delta(a,i,n)[k])===Math.abs(steps[k]):delta(a,i,n)[k]===steps[k];
  if(lv===18)return marks.some(a=>match(a,0)&&match(a,1));
  if(lv===19)return t.cols[i%n]===steps[0]&&t.rows[Math.floor(i/n)]===steps[1];
  return match(base[0],0)&&match(base[1],1)
 })
}
function generate(cfg){
 const {n,st,lv,reach}=cfg,cells=range(0,n*n-1),inner=cells.filter(i=>xy(i,n).every(v=>v>0&&v<n-1));
 const start=[1,2,4,19].includes(lv)?0:lv===3?pick([n-1,n*(n-1),n*n-1]):pick(inner);
 const possible=cells.filter(i=>{
  const [x,y]=delta(start,i,n).map(Math.abs);
  return x&&y&&Math.max(x,y)<=reach&&(lv!==9||x>1)&&
   (lv!==20||2*(start%n)-i%n<0||2*(start%n)-i%n>=n)
 });
 const goals=shuffle(possible).sort((a,b)=>{
  const score=i=>Math.abs(delta(start,i,n).reduce((s,v)=>s+Math.abs(v),0)-st-1);
  return score(a)-score(b)
 }).slice(0,lv===8?2:1);
 if(lv===16)goals.push(goals[0]);
 const t={...cfg,start,marks:[start],goals,color:pick(range(0,5)),turn:lv===14?pick([1,2,3]):0,
  index:0,walked:0,inverse:lv===15||lv===17};
 const goal=goals[0],other=f=>pick(cells.filter(i=>i!==start&&i!==goal&&f(i)));
 if(lv===7)t.marks.push(other(i=>i!==goal&&Math.floor(i/n)===Math.floor(goal/n)));
 if(lv===9)t.marks.push(start+Math.sign(goal%n-start%n));
 if([10,11,13,20].includes(lv))t.marks.push(other(i=>{
  const reflected=2*Math.floor(i/n)-Math.floor(goal/n);
  return delta(i,goal,n)[1]&&delta(i,start,n)[1]&&(lv!==20||reflected<0||reflected>=n)
 }));
 if(lv===18){
  const [dx,dy]=delta(start,goal,n);
  t.marks.push(other(i=>{const [x,y]=xy(i,n);return x+dx<0||x+dx>=n||y+dy<0||y+dy>=n}));
  if(pick([true,false])){t.marks.reverse();t.start=t.marks[0]}
 }
 if(lv===19){t.cols=shuffle(range(1,n));t.rows=shuffle(range(1,n))}
 t.clues=goals.map((b,j)=>{
  const base=lv===9?[t.marks[1],t.marks[1]]:[start,t.marks[1]??start];
  if(lv===18)base[1]=start;
  const steps=lv===19?[t.cols[b%n],t.rows[Math.floor(b/n)]]:base.map((a,k)=>delta(a,b,n)[k]);
  const vertical=lv===12||lv===16&&j===1;
  const lead=trail(t.start,start,n,false);
  return {base,steps,vertical,route:lead.slice(0,-1).concat(trail(start,b,n,vertical))}
 });
 if(lv===13){
  const distractors=shuffle(cells.filter(i=>!t.marks.includes(i)&&i!==goal&&delta(i,goal,n).includes(0)));
  t.candidates=[goal,...distractors.slice(0,st+1)]
 }
 if(t.inverse){
  const routes=shuffle(cells.filter(i=>delta(start,i,n).every(Boolean)&&i!==goal&&(lv!==15||i%n===goal%n)));
  const [x,y]=delta(start,goal,n);
  const miss=i=>{const [u,v]=delta(start,i,n);return Math.abs(x-u)+Math.abs(y-v)};
  const near=routes.sort((a,b)=>miss(a)-miss(b));
  t.options=shuffle([goal,...near.slice(0,st<3?1:lv===15?2:3)]);
 }
 return t
}

const ink='#245375',blue='#198ec5',pink='#dc557b',leaf='#288965',gold='#db8937';
export function house(){
 return box(-31,-8,62,44,6,'#fff4bf','#985433',4)+path('M-40 -6L0 -40L40 -6Z','#ff6852','#a44935',5)+
  box(-9,10,18,26,6,'#bf7441','#985433',3)+dot(0,-16,7,'#a5ebff','#fff6dc',4)+box(14,3,11,13,2,'#51b4de',ink,2)
}
export function tree(){
 return oval(0,32,32,7,'#76b96a')+box(-6,3,12,28,3,'#d78b54','#875430',3)+
  path('M-17 12Q-42 8 -26 -13Q-20 -45 2 -42Q25 -42 28 -16Q44 10 16 15Z','#41bc71','#208559',4)+
  oval(-10,-23,10,7,'#95e874')+dot(10,-10,6,'#ff815a')
}
function princess(){
 return path('M-28 26Q-25 4 -28 -13Q0 -48 28 -13Q25 12 30 26Z','#ae6038','#954831',3)+
  path('M-10 5L-27 35Q0 46 27 35L10 5Z','#ff74ab','#bd467e',3)+
  dot(0,-5,23,'#ffe2c4','#a95631',3)+eyes(0,-4,.64)+
  path('M-24 -8Q-29 -36 0 -32Q29 -36 24 -6Q11 -9 0 -20Q-7 -11 -24 -8','#ec964b','#a95631',3)+
  path('M-14 -27L-19 -44L-7 -38L0 -51L8 -38L19 -44L14 -27Z','#ffe252','#cc7625',3)+dot(0,-36,4,pink)+spark(0,23,10)
}
function chest(c,open=false){
 const lid=path('M-34 0V-10Q-34 -25 -18 -25H18Q34 -25 34 -10V0Z',c,'#86462d',4)+line('M-21 -22V-2M21 -22V-2','#ffdc62',7);
 return (open?group('bridgeChest',group('hnBack',g(0,-16,lid)+box(-34,-18,68,19,5,'#7e3b32','#ffd44a',4))+
  group('hnLid',lid),'style="--open:.82s"')+group('bridgePop',repeatGold(),'style="--delay:.82s"'):lid)+
  box(-34,-1,68,30,6,c,'#86462d',4)+line('M-29 5H29M-22 5V25M22 5V25','#ffe060',6)+
  box(-8,0,16,16,3,'#ffdc55','#af681e',2)+dot(0,7,3,'#834721')
}
function repeatGold(){return [-20,0,20].map(x=>dot(x,-4,11,'#ffe659',gold,2)).join('')}
const arrow=(a,c)=>g(0,0,path('M-23 -7H2V-18L25 0L2 18V7H-23Z',c,c,3),1,a);
function instruction(k,v,spent=0,both=false){
 const c=k?pink:blue;
 const mark=both||!v?g(0,0,arrow(0,c)+arrow(180,c),1,k&&v?-90:0):arrow((k?-90:0)+(v<0?180:0),c);
 return mark+seq(Math.abs(v),i=>dot(48+32*i,0,11,i<spent?'white':c,c,3)).join('')
}
const color=j=>j?'#9c67de':'#ea7843';
function card(t,j,clue,y,scale=1){
 const {lv,index,walked}=t,active=j===index||t.inverse;
 const {steps,base,vertical}=clue;
 const symbol=i=>i===t.start?princess():lv===9?pin():tree();
 const row=k=>{
  const spent=k?Math.max(0,walked-Math.abs(steps[0])):walked;
  const mark=lv===18?g(-130,0,princess(),.55)+g(-89,0,tree(),.55):
   g(-110,0,symbol(base[k]),.66);
  if(lv===19)return g(0,k?42:-42,seq(steps[k],i=>dot((i-(steps[k]-1)/2)*38,0,13,k?pink:blue)).join(''));
  return g(-34,k!==+vertical?42:-42,mark+instruction(k,steps[k],spent,lv===20))
 };
 const shade=active?'#ffb12c':'#80bcb2';
 return g(934,y,box(-193,-101,386,208,28,shade)+box(-193,-106,386,204,28,'#fffef7',shade,5)+
  line('M-155 0H152','#d2e9e6',3)+row(0)+row(1)+
  (t.inverse?'':g(146,-88,chest(color(j)),.85))+
  (j<index&&!t.inverse?g(-165,-93,dot(0,0,22,leaf)+line('M-10 0L-1 9L12 -9','white',6)):''),
  scale,0,!active&&j>index?'opacity=".78"':'')
}
function pin(){return path('M0 34Q-45 -13 0 -37Q45 -13 0 34',pink,'#ae365e',3)+dot(0,-11,10,'white')}
function map(t,bridge=false){
 const {n,turn,lv,start,index,goals,clues,marks,walked}=t;
 const d=576/n,step=d/105,point=i=>{
  let [x,y]=xy(i,n);y=n-1-y;
  for(let k=0;k<turn;k++)[x,y]=[n-1-y,x];
  return [(x-(n-1)/2)*d,(y-(n-1)/2)*d]
 };
 const current=clues[Math.min(index,goals.length-1)],{route}=current,goal=route.at(-1);
 const next=route[walked+1],show=lv===4||t.hint&&t.errors===1;
 let art=box(-305,-300,610,615,32,'#418b89')+box(-305,-306,610,610,32,'#fff6cf','#dfa45a',6);
 for(let i=0;i<n*n;i++){
  const [x,y]=point(i),[a,b]=delta(i,goal,n);
  const fill=show&&a===0?'#a8dbff':show&&b===0?'#ffd1d9':(i%n+Math.floor(i/n))%2?'#cbefb5':'#def4c7';
  const lit=t.hint&&t.errors>=2&&i===(lv===1?next:goal);
  art+=box(x-d/2+2,y-d/2+2,d-4,d-4,11,lit?'#fff488':show&&!a&&!b?'#cfb3ed':fill,
   lit||lv===1&&next===i&&t.st<=3?'#ffa822':'#99cc99',lit||lv===1&&next===i?5:1);
  if(t.candidates?.includes(i))art+=dot(x,y,d*.3,'#fff7d1',gold,4,'stroke-dasharray="7 8"')
 }
 if(lv===19)for(let i=0;i<n;i++){
  const label=(v,c)=>seq(v,k=>dot((k-(v-1)/2)*13,0,5,c)).join('');
  art+=g(point(i)[0],335,label(t.cols[i],blue))+g(-328,point(n*i)[1],label(t.rows[i],pink),1,-90)
 }
 const trace=(list,anim=false)=>{
  if(list.length<2)return '';
  const p='M'+list.map(point).join('L');
  return group('bridgePen',line(p,'#f79b36',17)+line(p,'#fff975',9,
   anim?'pathLength="1" class="bridgeStroke" style="--delay:0s;--duration:.84s"':''))+
   list.slice(1,-1).map(i=>dot(...point(i),10,'#ffed57','white',3)).join('')
 };
 for(let i=0;i<index;i++)art+=trace(clues[i].route,bridge&&i===index-1);
 if(lv===1&&walked&&!index)art+=trace(route.slice(0,walked+1));
 if(lv===9)art+=trace(route.slice(0,2));
 if(marks.length>1)art+=g(...point(marks[1]),lv===9?pin():tree(),step*.83);
 if(lv===5)art+=g(...point(start),g(-24,6,house(),.68),step);
 goals.forEach((b,j)=>{
  if(t.inverse||j<index)art+=g(...point(b),chest(color(j),bridge&&j===index-1),step)
 });
 if(bridge){
  const [x,y]=point(goal);
  const frames=route.map((a,k)=>{const [u,v]=point(a);return 100*k/(route.length-1)+'%{transform:translate('+u+'px,'+v+'px)}'}).join('');
  art+='<style>@keyframes tkWalk{'+frames+'}</style>'+
   group('',g(goal%n===n-1?-27:25,-19,princess(),step*.72),'style="animation:tkWalk .84s linear both"')+
   seq(8,i=>g(x,y,group('burst',spark(0,0,22,i%2?'#fff67c':'white'),
    'style="--dx:'+Math.cos(i*.785)*112+'px;--dy:'+Math.sin(i*.785)*112+'px;animation-delay:.84s;animation-duration:.58s"'))).join('')
 }else{
  if(!walked||!index)art+=g(...point(route[walked]),g(lv===5?15:0,0,princess(),step*.93));
  if(!t.inverse)art+=seq(n*n,i=>action('takara-'+i,g(...point(i),box(-d/2,-d/2,d,d,8,'transparent')),'地図のマス')).join('')
 }
 return art
}
function draw(t){
 let art=g(369,426,map(t));
 if(t.lv===10){
  // 隠すのはお姫様からの縦の歩数。木からの手がかりだけを代わりに読める。
  const {steps}=t.clues[0];
  const cloud=box(-85,-19,170,42,20,'#acceec')+dot(-37,-13,27,'#acceec')+dot(11,-16,32,'#acceec')+dot(49,-8,24,'#acceec');
  return art+card(t,0,{base:[t.start,t.start],steps:delta(t.start,t.goals[0],t.n)},326)+
   g(1010,369,cloud)+g(934,562,box(-192,-58,384,116,26,'#fffef7',leaf,5)+
    g(-146,0,tree(),.83)+g(-34,0,instruction(1,steps[1])))
 }
 if(t.inverse)return art+t.options.map((i,j)=>{
  const y=429+(j-(t.options.length-1)/2)*177;
  return action('takara-'+i,card(t,j,{base:[t.start,t.start],steps:delta(t.start,i,t.n)},y,.77)+
   (i===t.goals[0]&&(locked||t.errors>=2)?box(777,y-86,314,172,26,'none',leaf,7):''),'歩数をえらぶ')
 }).join('');
 if(t.turn){
  const compass=r=>g(0,0,dot(0,0,63,'white',gold,5)+g(0,-30,arrow(-90,pink),.87)+g(31,0,arrow(0,blue),.87),1,r);
  art+=g(818,188,compass(0))+g(936,188,arrow(0,ink))+g(1049,188,compass(t.turn*90))
 }
 return art+t.clues.map((clue,j)=>card(t,j,clue,430+(j-(t.clues.length-1)/2)*276)).join('')
}
function answer(i){
 if(locked)return;
 state.session.touched=true;
 const {route}=q.clues[q.index];
 if(i!==(q.lv===1?route[q.walked+1]:q.goals[q.index]))return wrong(i);
 q.hint=null;
 if(q.lv===1&&++q.walked<route.length-1)return nextMove();
 if(++q.index===q.goals.length)return win();
 nextMove()
}
function preview(){
 return g(0,212,box(-165,-165,330,330,32,'#d7efae',gold,9)+line('M-94 87H92V-86','#fff',27)+
  line('M-94 87H92V-86',gold,11,'stroke-dasharray="9 22"')+g(-93,80,princess(),1.7)+g(92,-82,chest(color(0)),1.7)+g(-100,-94,tree(),1.13))
}
function bridge(t){
 if(!t?.index)return '';
 return group('bridgeTrack',box(0,0,1180,820,0,'#d5f9edec')+g(590,411,map(t,true),.94))
}
registerType('takara',{
 title:'たからさがし',name:'宝探し',field:'#bcf0e7',bar:ink,preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('takara-'))return false;answer(+a.slice(7));return true},
 hint:()=>true,describe:t=>({part:'shape',kind:'map',number:3,color:t.color,colors:[t.color,5,0],
  cut:seq(3,i=>{const x=i*100-150,y=i%2?20:-20;return [[x,y-126],[x+100,-y-126],[x+100,126-y],[x,126+y]]})})
});
