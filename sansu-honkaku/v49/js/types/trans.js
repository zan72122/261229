import {registerType,legacyLevel,seq,pick,range,shuffle,g,box,dot,oval,line,path,words,
 group,action,locked,q,state,nextMove,wrong,win} from '../core.js';

const spec=(lv,st)=>({lv,st,legacy:legacyLevel(lv)});
const ids=n=>range(0,n-1);
const pairs=n=>ids(n).flatMap(i=>ids(i).map(j=>[j,i]));
const chain=n=>seq(n-1,i=>[i,i+1]);
const reverse=a=>a.slice().reverse();
const flip=([a,b,w])=>[b,a,-w];
// 絵は [左,右,傾き]、正なら左が重い。表は -1=未知、0=等しい、1=重い。
// 同じ重さの組は両方向に通し、経路に一つでも不等号があれば厳密な比較になる。
export function closure(n,pics){
 const m=seq(n,i=>seq(n,j=>i===j?0:-1));
 for(const [a,b,w] of pics){
  if(w>=0)m[a][b]=Math.max(m[a][b],w);
  if(w<=0)m[b][a]=Math.max(m[b][a],-w)
 }
 for(const k of ids(n))for(const i of ids(n))for(const j of ids(n)){
  if(m[i][k]>=0&&m[k][j]>=0)m[i][j]=Math.max(m[i][j],m[i][k],m[k][j])
 }
 const unknown=pairs(n).filter(([a,b])=>m[a][b]<0&&m[b][a]<0);
 const equal=pairs(n).filter(([a,b])=>m[a][b]===0&&m[b][a]===0);
 const ranks=ids(n).map(i=>m.filter(row=>row[i]===1).length);
 const order=ids(n).sort((a,b)=>ranks[a]-ranks[b]);
 const fixed=ids(n).filter(i=>!unknown.some(p=>p.includes(i)));
 const valid=ids(n).every(i=>m[i][i]===0);
 return {valid,m,unknown,equal,order,fixed,full:valid&&!unknown.length&&!equal.length}
}
function candidate({lv,st},fallback){
 const n=lv===1?2:lv<=4?3:[5,7].includes(lv)?4:lv===11?5:lv===6||lv===8||lv===10?3+Math.floor(st/2):
  [13,15,18,19,20].includes(lv)?4+(st>=3):3+Math.floor(st/2);
 const all=pairs(n),order=ids(n),links=chain(n),last=n-1;
 const ties=lv===6?pick(ids(last)):-1;
 const rank=order.map(i=>i===ties+1?ties:i);
 const mix=a=>fallback?a.slice():shuffle(a);
 const picture=([a,b],turn=lv>=4&&pick([0,1]))=>{
  const p=[a,b,Math.sign(rank[b]-rank[a])];return turn?flip(p):p
 };
 const direct=links.map(p=>picture(p,0));
 const hand=pick([0,1]),light=lv===14?false:!!pick([0,1]);
 const t={lv,st,n,items:mix(ids(5)).slice(0,n),shelf:mix(order),light,selected:[],color:pick(range(0,5))};
 const choose=(mode,options,accept)=>{
  t.mode=mode;t.options=mix(options);
  t.solutions=ids(options.length).filter(i=>accept(t.options[i]))
 };
 const pairChoices=pair=>[pair,...mix(all.filter(p=>String(p)!==String(pair))).slice(0,1+Math.floor(st/2))];
 let shown=links,missing=0;
 if([8,9,10,18,19].includes(lv)){
  // 菱形の中の隣接2物だけを未比較にする。両方から上下の鎖へつなぐ。
  const j=lv===10?(light?0:n-2):n===3?pick([0,1]):1;
  shown=links.filter(([a])=>a!==j);
  if(j>0)shown.push([j-1,j+1]);
  if(j+2<n)shown.push([j,j+2]);
  missing=1
 }
 if(lv===13){
  const split=2;shown=links.filter(([a])=>a!==split-1);missing=split*(n-split)
 }
 if(lv===15)shown=[...links,pick(all.filter(([a,b])=>b>a+1))];
 if(lv===1)t.pics=[picture(links[0],hand)];
 else if(lv<=3)t.pics=direct;
 else if(lv===4)t.pics=links.map((p,i)=>picture(p,(i+hand)%2));
 else if(lv===5)t.pics=[links[0],links[2],links[1]].map((p,i)=>picture(p,(i+hand)%2));
 else t.pics=mix(shown).map(p=>picture(p));
 const proof=closure(n,t.pics);
 if(!proof.valid||proof.unknown.length!==missing||proof.equal.length!==(lv===6?1:0))return;
 if(t.pics.some(([a,b,w])=>w!==Math.sign(rank[b]-rank[a])))return;
 const known=closure(n,direct);
 const consistent=pics=>closure(n,[...direct,...pics]).valid;
 const implied=([a,b,w])=>w>0?proof.m[a][b]===1:w<0?proof.m[b][a]===1:proof.m[a][b]===0;
 if([1,2,10].includes(lv)){
  t.mode='extreme';
  t.solutions=order.filter(i=>order.every(j=>i===j||(light?proof.m[j][i]:proof.m[i][j])===1))
 }else if(lv===6||lv===8||lv===19){
  const pair=lv===6?proof.equal[0]:proof.unknown[0];
  choose('pair',pairChoices(pair),([a,b])=>{
   if(lv===6)return proof.m[a][b]===0&&proof.m[b][a]===0;
   if(lv===8)return proof.m[a][b]<0&&proof.m[b][a]<0;
   // どんな測定結果でも、同点を含む順位が確定する測り方。
   return [1,-1,0].every(w=>{
    const c=closure(n,[...t.pics,[a,b,w]]);
    return c.valid&&!c.unknown.length
   })
  })
 }else if(lv===9||lv===13){
  const pool=all.map(p=>picture(p));
  const fills=p=>closure(n,[...t.pics,p]).full;
  const extras=mix(pool.filter(p=>!fills(p))).slice(0,1+Math.floor(st/2));
  choose('picture',[...pool.filter(fills),...extras],fills)
 }else if(lv===12){
  // 見本の順位が正本。候補をそれぞれ単独で照合し、矛盾する候補だけを探す。
  t.pics=[];t.reference=known.order;
  const candidates=mix(all).slice(0,2+Math.floor(st/2)).map(p=>picture(p));
  candidates[0][2]*=-1;
  choose('picture',candidates,p=>!consistent([p]))
 }else if(lv===15){
  choose('remove',t.pics,p=>closure(n,t.pics.filter(v=>v!==p)).full);
  t.pics=[]
 }else if(lv===16){
  const end=picture([0,last]);
  choose('picture',[end,[end[0],end[1],-end[2]],[end[0],end[1],0]],implied)
 }else if(lv===17||lv===20){
  t.pics=[];
  const base=mix(links).map(p=>picture(p));
  if(lv===17){
   t.reference=known.order;
   const sets=[base,...mix(ids(base.length)).slice(0,1+(st>=3)).map(i=>base.map((p,j)=>j===i?[p[0],p[1],-p[2]]:p))];
   choose('sets',sets,c=>closure(n,c).full&&consistent(c))
  }else{
   const extra=picture(pick(all.filter(([a,b])=>b>a+1)));
   const fork=links.slice(1).map(p=>picture(p)).concat([picture([0,2])]);
   // n 頂点をつなぐには n-1 本以上。1枚を抜いても決まる組は除く。
   choose('sets',[base,mix(fork),mix([...base,extra])],c=>c.length===n-1&&closure(n,c).full&&
    c.every((_,j)=>!closure(n,c.filter((_,k)=>j!==k)).full))
  }
 }else if(lv===18){
  t.mode='sort';t.at=0;
  const unseen=all.filter(([a,b])=>!shown.some(p=>p[0]===a&&p[1]===b));
  t.questions=mix([proof.unknown[0],...mix(unseen.filter(impliedPair)).slice(0,1+Math.floor(st/2))]);
  function impliedPair([a,b]){return proof.m[a][b]>=0||proof.m[b][a]>=0}
  t.answers=t.questions.map(p=>impliedPair(p)?0:1);
  if(!t.answers.includes(0)||!t.answers.includes(1))return
 }else{
  if(!proof.full)return;
  t.mode='rank';t.light=lv===14?false:lv>=7&&light;
  t.sequence=t.light?reverse(proof.order):proof.order;
  if(lv===14)t.back=true
 }
 if(t.solutions){
  if(t.solutions.length!==1)return;
  t.correct=t.solutions[0];delete t.solutions
 }
 t.number=t.mode==='extreme'?1:lv===6?new Set(rank).size:lv===8||lv===18?proof.fixed.length:n;
 if(!t.number)return;
 return t
}
function generate(cfg){
 for(let i=0;i<=12;i++){
  const t=candidate(cfg,i===12);
  if(t)return t
 }
 throw Error('重さの順序を確認できません')
}

const wine='#a33665',pink='#ff8fab',wood='#8a5a2b',gold='#ffc93b';
const names=['りんご','みかん','ぶどう','いちご','メロン'];
const leaf=path('M0 -22 Q5 -42 26 -36 Q22 -18 0 -22Z','#75c751','#348645',2.6);
const shine=oval(-12,-9,5,8,'#ffffffa6');
function fruit(id){
 if(id===0)return path('M0 -21C-36 -37 -39 12 -20 26Q-11 33 0 27Q13 34 22 24C42 0 27 -36 0 -21Z','#f85059','#c63543',3)+
  line('M0 -16Q2 -28 -6 -34',wood,5)+leaf+shine;
 if(id===1)return oval(0,3,31,27,'#ffac20','#e57912',3)+leaf+shine+dot(10,18,2,'#e37b17')+dot(17,12,2,'#e37b17');
 if(id===2)return line('M0 -17Q-5 -27 7 -35',wood,4)+leaf+
  [[0,24],[-10,10],[11,10],[-20,-7],[20,-7],[0,-10],[0,4]].map(([x,y])=>dot(x,y,12,'#9b66dd','#6245a1',2.5)+dot(x-4,y-4,3,'#e7d8fe')).join('');
 if(id===3)return path('M-28 -6C-30 -31 30 -31 28 -6Q25 17 4 31Q0 34 -4 31Q-25 17 -28 -6Z','#ff6582','#d73b5d',3)+
  path('M-24 -15L-10 -22L-17 -32L-3 -26L3 -36L9 -25L22 -29L15 -20L24 -12L5 -15L0 -9L-7 -16Z','#64b951','#388849',2)+
  [[-14,-4],[1,0],[15,-4],[-8,9],[8,10],[0,20]].map(([x,y])=>oval(x,y,2,3,'#fff2b0')).join('');
 return line('M-10 -37Q0 -35 12 -37M0 -36V-26','#518f38',5)+dot(0,2,30,'#a7d75a','#498f47',3)+
  oval(0,2,15,29,'none','#609f49',2)+oval(0,2,29,12,'none','#609f49',2)+shine
}
const item=(t,i,x,y,s=1)=>g(x,y,fruit(t.items[i]),s);
const name=(t,i)=>names[t.items[i]];
const btn=(k,i,art,label)=>action('trans-'+k+'-'+i,art,label);
function balance(t,[a,b,w]){
 const tilt=w*(41-2.8*(t.st||3));
 const pan=(x,y,i)=>line('M'+[x,y-83]+'v78',wood,5)+
  g(x,y,path('M-55 0H55Q51 25 0 25Q-51 25 -55 0Z',gold,'#df8818',3)+line('M-34 7H29','#fff6ad',4))+
  item(t,i,x,y-36,1.06);
 return oval(0,88,69,9,'#d88ba833')+line('M0 -60V74',wood,12)+
  path('M-48 85L0 48L48 85Z','#c98943',wood,4)+
  line('M-94 '+(-60+tilt)+'L94 '+(-60-tilt),wood,11)+dot(0,-60,11,gold,wood,4)+
  pan(-94,23+tilt,a)+pan(94,23-tilt,b)
}
function pictures(t,pics,y,maxScale=1.25){
 const cols=Math.min(3,pics.length),two=pics.length>3;
 const s=Math.min(maxScale,two?.86:1.52,960/(cols*328));
 return pics.map((p,i)=>{
  const count=Math.min(cols,pics.length-Math.floor(i/cols)*cols);
  return g(500+(i%cols-(count-1)/2)*336*s,y+(two?(i<cols?-1:1)*113*s:0),
   box(-157,-114,314,213,26,'#ffffffbd')+balance(t,p),s)
 }).join('')
}
function shelf(t,reference=false){
 const order=reference?t.reference:t.shelf;
 return order.map((i,j)=>{
  const pos=t.selected.indexOf(i),badge=pos<0?'':dot(45,-42,23,gold,'#e07f00',3)+words(45,-42,pos+1,27,wood);
  const face=dot(0,5,62,'#eeafc8')+dot(0,0,62,pos<0?'white':'#fff3bf',pos<0?pink:'#f8ab2e',5)+item(t,i,0,0,1.29)+badge;
  return g(500+(j-(order.length-1)/2)*178,reference?204:606,
   reference?face+(j<order.length-1?words(89,0,'＞',34,wine):''):
    btn('item',i,group(t.hint===i?'zuRetry':'',face),name(t,i)),reference?.88:1)
 }).join('')
}
function prompt(t){
 if(t.mode==='extreme')return 'いちばん '+(t.light?'かるい':'おもい')+'のは？';
 if(t.mode==='rank')return (t.light?'かるい':'おもい')+' じゅんに タッチ';
 return {6:'おなじ おもさは どの ふたつ？',8:'どちらが おもいか わからないのは？',9:'あと １まいで じゅんばんが きまるのは？',
  12:'この じゅんばんと あわない えは？',13:'どれで つなぐと ぜんぶ きまる？',15:'なくても じゅんばんが わかる えは？',
  16:'はしと はしを くらべると？',17:'この じゅんばんに なる くみは？',18:'どっちが おもいか わかる？',
  19:'あと １かい、どの ふたつを はかる？',20:'いちばん すくない えで じゅんばんが きまるのは？'}[t.lv]
}
function draw(t){
 const {mode,options,reference}=t;
 let art=words(500,50,prompt(t),34,wine);
 if(reference)art+=shelf(t,true)+words(500,103,'おもい　 →　 かるい',25,wine);
 if(t.pics.length)art+=pictures(t,t.pics,mode==='sort'?254:292,mode==='sort'?1:1.35);
 if(mode==='rank'||mode==='extreme')art+=shelf(t);
 else if(mode==='sort'){
  const [a,b]=t.questions[t.at];
  art+=g(500,500,box(-152,-51,304,102,40,'white',pink,4)+item(t,a,-88,0,1.1)+words(0,0,'？',34,wine)+item(t,b,88,0,1.1));
  art+=['わかる','わからない'].map((v,i)=>g(344+312*i,633,btn('pick',i,group(t.hint===i?'zuRetry':'',
   box(-133,-49,266,98,28,'white',pink,5)+words(0,0,v,33,wine)),v))).join('')
 }else if(mode==='sets'){
  const h=reference?128:179;
  art+=options.map((pics,i)=>{
   const s=Math.min(h/220,907/(pics.length*324));
   const panel=box(-479,-h/2,958,h,26,'white',pink,5)+pics.map((p,j)=>g((j-(pics.length-1)/2)*330*s,5,balance(t,p),s)).join('');
   return g(500,(reference?493:395)+(i-(options.length-1)/2)*(h+15),btn('pick',i,group(t.hint===i?'zuRetry':'',panel),'くみ '+(i+1)))
  }).join('')
 }else{
  const cols=mode==='remove'||reference&&options.length===4?Math.min(options.length,options.length===4?2:3):options.length;
  const rows=Math.ceil(options.length/cols),width=982/cols;
  art+=options.map((p,i)=>{
   const row=Math.floor(i/cols),cnt=Math.min(cols,options.length-row*cols);
   const x=500+(i%cols-(cnt-1)/2)*width;
   const y=(mode==='remove'?390:reference?490:592)+(row-(rows-1)/2)*(reference?195:269);
   const pair=mode==='pair',h=pair?136:mode==='remove'?245:186;
   const face=box(-width/2+10,-h/2,width-20,h,27,'white',pink,5)+
    (pair?item(t,p[0],-51,0,1.18)+item(t,p[1],51,0,1.18):g(0,9,balance(t,p),Math.min((width-37)/306,(h-12)/210)));
   const label=pair?p.map(j=>name(t,j)).join(' と '):'てんびん '+(i+1);
   return g(x,y,btn('pick',i,group(t.hint===i?'zuRetry':'',face),label))
  }).join('')
 }
 return g(60,56,art,1.06)
}
function answer(k,i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(q.mode==='rank'){
  if(q.selected.includes(i))return;
  if(i!==q.sequence[q.selected.length])return wrong(i);
  q.selected.push(i);
  if(q.selected.length<q.n)return nextMove();
  if(q.back){q.sequence.reverse();q.selected=[];q.back=false;q.light=true;return nextMove()}
 }else if(q.mode==='sort'){
  if(i!==q.answers[q.at])return wrong(i);
  if(q.at<q.answers.length-1){q.at++;return nextMove()}
 }else{
  if(i!==q.correct)return wrong(i);
  if(q.mode==='extreme')q.selected=[i];
  if(q.mode==='remove'){
   q.pics=q.options.filter((_,j)=>j!==i);q.mode='rank';q.light=false;
   q.sequence=closure(q.n,q.pics).order;return nextMove()
  }
 }
 win()
}
function preview(){return g(0,213,balance({items:[0,2]},[0,1,1]),1.19)}
function bridge(t){
 if(!(t?.n>=2)||!Array.isArray(t.items)||t.items.length!==t.n||!t.items.every(i=>names[i])||
  !Array.isArray(t.selected)||!Array.isArray(t.pics))return '';
 const {n,mode,selected,reference,options,correct}=t;
 const shelfMode=mode==='rank'||mode==='extreme';
 let order=mode==='rank'?selected:reference,rank;
 if(!order){
  // 足した一枚や選んだ組を含めて比較し直し、同じ重さ・未比較の二つは一緒に跳ねる。
  let pics=t.pics;
  if(mode==='sets')pics=options?.[correct];
  if(mode==='picture')pics=pics.concat([options?.[correct]]);
  if(mode==='remove')pics=options?.filter((_,i)=>i!==correct);
  if(!Array.isArray(pics)||!pics.every(p=>Array.isArray(p)&&p.length===3&&t.items[p[0]]!=null&&t.items[p[1]]!=null))return '';
  const proof=closure(n,pics);
  order=mode==='extreme'&&t.light?reverse(proof.order):proof.order;
  rank=order.map(i=>proof.m.filter(row=>row[i]===1).length)
 }
 if(!Array.isArray(order)||order.length!==n||!order.every(i=>t.items[i]!=null))return '';
 const steps=rank?[...new Set(rank)]:ids(n);
 const star=box(-41,-41,82,82,0,'#ed8627',null,0,'class="bridgeStar"')+
  box(-34,-34,68,68,0,'#ffdf38',null,0,'class="bridgeStar"')+dot(-6,-6,5,'#fff8bc');
 const art=order.map((i,j)=>{
  const on=selected.includes(i),step=rank?steps.indexOf(rank[j]):j;
  const face=dot(0,5,62,'#eeafc8')+dot(0,0,62,on?'#fff3bf':'white',on?'#f8ab2e':pink,5)+item(t,i,0,0,1.29);
  const hop=group('bridgeHop',face,`style="--delay:${Math.round(730*step/Math.max(1,steps.length-1))}ms;--hop:-36px"`);
  const light=(mode==='extreme'?i===correct:step===steps.length-1)?g(0,-128,group('bridgeFlash',star)):'';
  return g(500+(j-(n-1)/2)*178,reference?204:shelfMode?606:360,hop+light,reference?.88:1)
 }).join('');
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+g(60,56,art,1.06))
}
registerType('trans',{
 title:'おもさの つながり',name:'重さのつながり',field:'#fdeef4',bar:'#b03a6b',preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('trans-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,i)=>i,describe:t=>({part:'gem',number:t.number,color:t.color})
});
