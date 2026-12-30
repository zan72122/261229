import {registerType,legacyLevel,seq,range,pick,shuffle,sum,repeat,g,box,dot,line,words,
 group,keyCap,spark,action,locked,q,state,nextMove,wrong,win} from '../core.js';

const spec=(lv,st)=>({lv,st,legacy:legacyLevel(lv)});
const rows=n=>seq(n,i=>seq(n,j=>i*n+j));
const lines=n=>[...rows(n),...seq(n,i=>seq(n,j=>j*n+i)),seq(n,i=>i*(n+1)),seq(n,i=>(i+1)*(n-1))];
const total=(a,l)=>sum(l.map(i=>a[i]));
const complete=(a,l)=>l.every(i=>a[i]>0);
function transform(a,n,k){
 let out=a.slice();
 if(k&4)out=out.map((_,i)=>a[i+n-1-2*(i%n)]);
 for(let r=0;r<(k&3);r++){
  const prev=out;
  out=prev.map((_,i)=>prev[(n-1-i%n)*n+Math.floor(i/n)])
 }
 return out
}
// 出題されるタイルの全順列（余りがあれば順列の先頭部分）と、
// 空きを埋める順序の全順列を別々に検査。途中で正解配列は参照しない。
export function verify({givens,holes,tiles,checks,target}){
 const a=givens.slice(),used=[],order=[],remaining=holes.slice();
 let count=0,solution,steps;
 function arrange(d){
  if(d===holes.length){
   if(checks.every(l=>total(a,l)===target)){count++;solution=a.slice()}
   return
  }
  for(let j=0;j<tiles.length;j++)if(!used[j]){
   used[j]=true;a[holes[d]]=tiles[j];arrange(d+1);used[j]=false;a[holes[d]]=0
  }
 }
 function infer(d){
  if(d===holes.length){steps=order.slice();return}
  for(let j=d;j<holes.length;j++){
   const i=remaining[j],l=checks.find(row=>row.includes(i)&&row.every(k=>k===i||a[k]));
   if(!l)continue;
   const v=target-total(a,l);
   if(!tiles.includes(v)||a.includes(v))continue;
   a[i]=v;order[d]=i;
   [remaining[d],remaining[j]]=[remaining[j],remaining[d]];
   infer(d+1);
   [remaining[d],remaining[j]]=[remaining[j],remaining[d]];a[i]=0
  }
 }
 arrange(0);infer(0);
 return count===1&&steps?{solution,steps}:null
}
const base4=[16,3,2,13,5,10,11,8,9,6,7,12,4,15,14,1];
function square(lv,st,n){
 const big=lv===11||lv>=16,scale=lv===9||lv===11?2:big&&st>=4?2:1;
 const shift=lv<=4?Math.floor((st-1)/2):lv===11?5+st:lv===9?st-1:st-1+pick([0,1]);
 // 中心からのずれを2つ選べば、向かい合う4組と8本の和が決まる。
 const a=lv===20?pick([4,5,6]):3,b=1,c=a+b+1;
 const base=n===4?base4:[c+a,c-a-b,c+b,c-a+b,c,c+a-b,c-b,c+a+b,c-a];
 return transform(base.map(v=>v*scale+shift),n,pick(range(0,7)))
}
// 各種の残し方。回転・鏡映しても同じ考え方が使える。
function masks(lv,st,n){
 const k=st>=3?1:0;
 if(n===4)return lv===15?[[0],[1],[5]]:[[0,1,5,10,14,15].slice(0,4+k+(st===5)),[1,2,5,9,10]];
 switch(lv){
  case 1:return [[2]];
  case 2:case 5:return [[0],[1],[4]];
  case 3:return [[0,1],[2,5]];
  case 4:return [[0,1,3]]; // 角は斜めから求められる
  case 6:return [[0,1],[3,4],[1,7]];
  case 7:return [[4,0],[4,1,2]];
  case 8:case 17:return [[0,1,5,2].slice(0,2+k+(st===5)),[0,3,6,1].slice(0,2+k+(st===5))];
  case 9:return [[0,1,2],[0,3,6]];
  case 10:return [[0,1,7],[1,7,8]];
  case 11:case 12:return [[0,1,3,4].slice(0,3+k),[1,2,4,8].slice(0,3+k)];
  case 13:return [[0,1,2,3,4].slice(0,4+k),[0,1,2,3,6].slice(0,4+k)];
  case 14:return [[0,1,4,3].slice(0,2+k+(st===5))];
  case 16:return [[0,1,5,6],[0,2,3,7]];
  case 18:return [[0,2,6,3],[0,2,6,1]];
  case 19:return [[0,1,3,2],[0,1,2,5]];
  default:return [[0,1,2,3,4].slice(0,4+k),[0,1,2,3,6].slice(0,4+k)]
 }
}
function candidate({lv,st},fallback){
 const n=lv===15||lv===20&&!fallback&&pick([0,0,1])?4:3;
 const full=square(lv,st,n),all=lines(n),target=total(full,all[0]);
 if(new Set(full).size!==n*n||!all.every(l=>total(full,l)===target))return;
 const patterns=masks(lv,st,n),mask=fallback?patterns[0]:pick(patterns);
 const transformId=lv===1||fallback?0:pick(range(0,7));
 const index=transform(range(0,n*n-1),n,transformId),holes=mask.map(i=>index[i]);
 const givens=full.map((v,i)=>holes.includes(i)?0:v);
 const single=transformId%2===0?Math.floor(holes[0]/3):3+holes[0]%3;
 const checks=lv<=2?[all[single]]:lv===3?all.slice(0,6):all;
 const read=all.find(l=>complete(givens,l));
 if(lv>=5&&lv!==16&&!read)return;
 let tiles=holes.map(i=>full[i]);
 if(tiles.length===1){
  const v=tiles[0],near=[1,-1,2,-2,3,-3].map(x=>v+x).filter(x=>x>0);
  tiles.push(...near.slice(0,1+Math.floor(st/2)))
 }
 tiles=shuffle(tiles);
 const proof=verify({givens,holes,tiles,checks,target});
 if(!proof||proof.solution.join()!==full.join())return;
 const t={lv,st,n,checks,target,holes,givens,tiles,solution:full,board:givens.slice(),selected:0,
  color:pick(range(0,5)),read,showTarget:lv<=4||lv===17};
 if(lv===14)holes.forEach((i,j)=>t.board[i]=full[holes[(j+1)%holes.length]]);
 if(lv===12){
  const reference=transform(full,3,pick([1,3,4,6]));
  const variants=range(1,7).map(k=>transform(reference,3,k));
  const fits=b=>givens.every((v,i)=>!v||v===b[i]);
  if(variants.filter(fits).length!==1)return;
  t.reference=reference;t.options=shuffle([full,...shuffle(variants.filter(b=>!fits(b))).slice(0,st>=3?2:1)]);
  t.correct=t.options.findIndex(fits);t.quiz=true
 }
 if(lv===16){
  t.options=shuffle([target,target+1,target-1,target+2].slice(0,st>=4?4:3));
  t.correct=t.options.indexOf(3*givens[4]);t.quiz=true;
  if(t.correct<0)return
 }
 if(lv===9)t.example=[target/3-1,target/3,target/3+1];
 return t
}
function generate(cfg){
 for(let attempt=0;attempt<=12;attempt++){
  const t=candidate(cfg,attempt===12);
  if(t)return t
 }
 throw Error('魔方陣の一意性を確認できません')
}

const purple='#532c9e',rim='#7e57c2',gold='#ffb300';
const btn=(k,i,art,label)=>action('magic-'+k+'-'+i,art,label);
function medallion(v,active){
 return dot(0,5,45,'#e3a138')+dot(0,0,45,active?'#ffdb72':'#fff8e1',active?'#e65100':gold,5)+
  words(0,-1,v,43,'#c04b05')
}
function mini(board,size){
 return board.map((v,i)=>g((i%3-1)*size,(Math.floor(i/3)-1)*size,
  box(-size/2+1,-size/2+1,size-2,size-2,6,'#ede7f6',rim,1.5)+words(0,0,v,size*.6,purple))).join('')
}
function grid(t){
 const {n,board,holes,checks,target,lv}=t,s=n===4?104:136;
 const xy=i=>[(i%n-(n-1)/2)*s,(Math.floor(i/n)-(n-1)/2)*s];
 const lit=checks.filter(l=>complete(board,l)&&total(board,l)===target);
 const dots=checks.map(l=>{
  const [x,y]=xy(l[0]),[u,v]=xy(l[n-1]),ok=lit.includes(l);
  const dx=Math.sign(u-x),dy=Math.sign(v-y);
  const stroke=ok?'#39bd8a':'#cbb9e7';
  return line('M'+[x-dx*(s/2+13),y-dy*(s/2+13)]+'L'+[u+dx*(s/2+13),v+dy*(s/2+13)],stroke,ok?12:6)+
   dot(u+dx*(s/2+16),v+dy*(s/2+16),10,stroke,'white',3)+(ok?spark(u+dx*(s/2+16),v+dy*(s/2+16),8):'')
 }).join('');
 return box(-n*s/2-32,-n*s/2-32,n*s+64,n*s+64,34,'#faf7ff','#c8adea',4)+dots+
 board.map((v,i)=>{
  const edit=holes.includes(i),ok=lit.some(l=>l.includes(i)),focus=checks.some(l=>l.includes(i));
  const fill=ok?'#d1f9e9':!focus?'#f0edf8':edit?'white':'#ede7f6';
  const pair=[8,17,19].includes(lv)&&holes.includes(8-i);
  const edge=ok?'#29b883':edit&&t.selected?gold:focus?rim:'#d9d1e8';
  const face=box(-s/2+5,-s/2+5,s-10,s-10,16,fill,edge,edit?5:3)+
   (v?words(0,-2,v,s*.46,edit?'#1565c0':focus?purple:'#a99ec2'):
    dot(0,0,10,t.selected?gold:'#dcd0f0'))+
   (ok?spark(s*.31,-s*.3,12,'#fff'):'')+
   (pair||edit&&[8,17,19].includes(lv)?dot(-s*.31,-s*.31,8,['#ff876b','#42beee','#b784ee','#f7b329'][Math.min(i,8-i)]):'')+
   (lv>=16&&n===3&&i===4?box(-s/2+10,-s/2+10,s-20,s-20,12,'none',gold,4):'');
  return g(...xy(i),group(t.hint===i?'zuRetry':'',edit&&!t.quiz?btn('cell',i,face,v?v+' を もどす':'あきマス '+(i+1)):face))
 }).join('')
}
const prompts=['','よこを そろえよう','あと いくつ？','たてと よこを そろえよう','ななめも そろえよう',
 'そろった れつの たしざんを みよう','ふたつの あきを うめよう','まんなかを とおる ４ほん','むかいの ふたつを たすと？',
 'おなじ ごうけいに しよう','ひとつずつ うめよう','おおきな かずを そろえよう','みぎに あう むきは どれ？',
 'たて・よこ・ななめを そろえよう','あおい かずを もどして なおそう','ひとつ たりない かずは？',
 'まんなかの ３ばいは？','むかいの かずは？','かどと へりに わけよう','むかいの ペアを そろえよう','ぜんぶの れつを そろえよう'];
function draw(t){
 const {lv,quiz,tiles,board,target,selected}=t;
 let art=words(500,47,quiz||![12,16].includes(lv)?prompts[lv]:'のこりを うめよう',32,purple);
 const match=quiz&&lv===12;
 art+=g(match?700:500,335,grid(t),match?.8:1);
 if(match)art+=g(210,327,mini(t.reference,88))+words(401,330,'→',55,rim);
 if(t.showTarget){
  art+=g(144,295,dot(0,0,57,rim,purple,4)+words(0,-2,target,48,'white')+
   (lv>4?'':repeat(target,i=>dot(i%5*28-56,94+Math.floor(i/5)*28,10,gold,'#dc8700',2))))
 }else if(t.example){
  art+=words(136,266,'たとえば',26,purple)+words(136,322,t.example.join('＋'),34,rim)+words(136,383,'＝ '+target,39,purple)
 }else if(!match&&t.read&&t.st<=3){
  const row=t.read.map(i=>t.givens[i]);
  art+=words(126,270,'ひとれつ',25,purple)+words(126,322,row.join('＋'),row.length===4?19:24,rim)+words(126,374,'＝ ？',36,purple)
 }
 const bank=quiz?t.options:tiles;
 art+=bank.map((v,i)=>{
  const x=500+(i-(bank.length-1)/2)*(quiz?260:122),y=match?625:641;
  if(quiz)return btn('option',i,group(t.hint===i?'zuRetry':'',keyCap(x,y,210,match?148:97,
   match?mini(v,45):words(0,0,v,44,purple),false,'white',rim)),'こたえ '+(i+1));
  const used=t.holes.some(k=>board[k]===v);
  return g(x,y,used?dot(0,0,45,'#e1d7f3','#c7b3e6',3):btn('tile',i,medallion(v,v===selected),v+' を えらぶ'))
 }).join('');
 return g(60,56,art,1.06)
}
function answer(k,i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(q.quiz){
  if(k!=='option')return;
  if(i!==q.correct)return wrong(i);
  if(q.lv===16)q.showTarget=true;
  q.quiz=false;return nextMove()
 }
 if(k==='tile'){
  const v=q.tiles[i];q.selected=q.selected===v?0:v
 }else if(k==='cell'&&q.holes.includes(i)){
  if(q.board[i])q.board[i]=0;
  else if(q.selected){q.board[i]=q.selected;q.selected=0}
  else {q.hint=i;return nextMove()}
  if(q.board.every(Boolean)){
   if(q.checks.every(l=>total(q.board,l)===q.target))return win();
   return wrong(i)
  }
 }
 nextMove()
}
function preview(){
 return g(0,191,mini([8,1,6,3,5,7,4,9,'?'],98))+g(117,336,medallion(2,false),1.05)
}
function bridge(t){
 if(![3,4].includes(t?.n)||!Array.isArray(t.board)||t.board.length!==t.n*t.n||
  !Array.isArray(t.holes)||!Array.isArray(t.checks)||!t.board.every(v=>v>0)||
  !t.checks.every(l=>Array.isArray(l)&&total(t.board,l)===t.target))return '';
 const {n,board}=t,s=n===4?104:136;
 const xy=i=>[(i%n-(n-1)/2)*s,(Math.floor(i/n)-(n-1)/2)*s];
 // quiz で操作領域を外し、grid の各マスの枠・対の印・きらめきはそのまま残す。
 let index=0;
 const cells=grid({...t,quiz:true,hint:null}).replace(/<text\b[^>]*>[^<]*<\/text>/g,'')
  .replace(/<g class=""/g,()=>`<g class="bridgePop" style="--delay:${Math.round(420*index++/(board.length-1))}ms"`);
 const rays=lines(n).map((l,i)=>{
  const [x,y]=xy(l[0]),[u,v]=xy(l[n-1]),dx=Math.sign(u-x),dy=Math.sign(v-y);
  const d='M'+[x-dx*(s/2+13),y-dy*(s/2+13)]+'L'+[u+dx*(s/2+13),v+dy*(s/2+13)];
  return group('bridgeRay bridgeGlow',line(d,'#ffbf34',16)+line(d,'#fffbc2',7),
   `style="--delay:${510+i*40}ms"`)
 }).join('');
 const star=box(-58,-58,116,116,0,'#e68117',null,0,'class="bridgeStar"')+
  box(-49,-49,98,98,0,'#ffdf38',null,0,'class="bridgeStar"')+spark(-10,-9,12);
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+g(60,56,g(500,335,cells+rays+group('bridgeFlash',star)),1.06))
}
registerType('magic',{
 title:'まほうじん',name:'魔方陣',field:'#efe8fb',bar:'#6438aa',preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('magic-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,i)=>i,describe:t=>({part:'gem',number:t.checks.length,color:t.color})
});
