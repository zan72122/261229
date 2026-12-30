import {registerType,seq,repeat,shuffle,pick,q,locked,state,wrong,win,nextMove,action,
 g,group,box,words,dot,oval,line,path,question,keyCap} from '../core.js';

const honest=['🐶','🐰','🐻'],liars=['🦊','🦝','🐱'];
const flag=(mask,i)=>!!(mask>>i&1);
function value(s,owner,mask){
 if(s.kind==='says')return flag(mask,s.target);
 return (s.target===owner)===(s.kind==='has')
}
// 無言の子は持ち主の候補だけ。発言者は自分の発言がすべて同じ真偽になる。
export function solve({n,speakers,fixed,lieCount,statements},skip=-1){
 const out=[];
 for(let owner=0;owner<n;owner++)for(let mask=0;mask<1<<speakers;mask++){
  const roles=seq(speakers,i=>flag(mask,i));
  if(fixed?roles.some((v,i)=>v!==fixed[i]):roles.filter(v=>!v).length!==lieCount)continue;
  if(statements.every((s,i)=>i===skip||value(s,owner,mask)===roles[s.by]))out.push({owner,mask})
 }
 return out
}
export function spec(lv,st){
 const speakers=lv<3?1:lv<=5?2:lv<15?3:4;
 const n=lv===2?2:lv<=4?(st<3?2:3):lv===5?3:speakers;
 return {lv,st,speakers,n}
}
function candidate(cfg,rand){
 const {lv,st,n,speakers:m}=cfg;
 const choose=a=>a[Math.floor(rand()*a.length)];
 const ids=seq(n,i=>i);
 const fixed=lv>5?null:[[true],[false],[true,true],[true,false],[true,true]][lv-1];
 const lieCount=fixed?fixed.filter(x=>!x).length:[13,17,20].includes(lv)?2:
  [8,11,15].includes(lv)&&st>=3?2:1;
 const t={...cfg,lieCount,fixed};
 const say=(by,target,kind='has')=>({by,target,kind});
 const x=choose(ids),y=choose(ids.filter(i=>i!==x));
 const mix=i=>say(i,choose(ids),choose(['has','not']));
 let a=seq(m,mix);
 switch(lv){
  case 1:case 2:a=[say(0,choose(ids.slice(1)))];break;
  case 3:a=[say(0,n-1),say(1,n-1)];break;
  case 4:a=[say(0,n-1),say(1,0)];break;
  case 5:a=[say(0,1,'not'),say(1,choose([0,2]),'not')];break;
  case 6:a=[say(0,2),say(1,2),say(2,choose([0,1]))];break;
  case 7:a[0]=say(0,0,'not');break;
  case 8:t.countTrue=true;break;
  case 9:a[0]=say(0,1,'says');break;
  case 10:t.boxes=true;break;
  case 11:a[0]=say(0,x);a[1]=say(1,y,'not');break;
  case 12:a=[say(0,x,'not'),say(1,x,'not'),say(2,y)];break;
  case 13:a[0]=say(0,x,'not');break;
  case 14:a[0]=say(0,1,'says');break;
  case 15:if(st>2)a[0]=say(0,1,'says');break;
  case 16:a[0]=say(0,x);a[1]=say(1,x,'not');break;
  case 17:break;
  case 18:a[0]=say(0,1,'says');break;
  case 19:a[0]=say(0,1,'says');break;
  case 20:a[0]=say(0,1,'says');a[2]=say(2,3,'says');break
 }
 t.statements=a;
 if(lv===20){
  // 連鎖の先から事実を決め、同じ真偽になる二つめの発言を加える。
  const owner=choose(ids);
  let mask=0;
  for(let i=m-1;i>=0;i--)if(value(a[i],owner,mask))mask|=1<<i;
  for(let i=0;i<Math.min(4,1+st);i++){
   const allowed=ids.flatMap(j=>[say(i,j),say(i,j,'not')]).filter(s=>
    value(s,owner,mask)===flag(mask,i)&&s.target!==a[i].target);
   a.push(choose(allowed))
  }
 }
 const solutions=solve(t);
 if(solutions.length!==1)return;
 const [{owner,mask}]=solutions;
 t.answer=owner;t.roles=seq(m,i=>flag(mask,i));
 if(lv===14||lv===19){
  // その発言を読まなくても持ち主が変わらないか、真偽の全割当で再検査。
  const free=[],needed=[];
  a.forEach((s,i)=>(solve(t,i).every(r=>r.owner===owner)?free:needed).push(i));
  if(!free.length||!needed.length)return;
  if(lv===19){t.extra=choose(free);t.compare=[t.extra,choose(needed)]}
 }
 if(lv===17){
  // 持ち主を明かし、伏せた発言と入れ替えても矛盾しない絵を選ぶ。
  const slot=choose(ids);
  const alternatives=ids.flatMap(j=>[say(slot,j),say(slot,j,'not')]).filter(s=>{
   const copy=a.slice();copy[slot]=s;
   return !solve({...t,statements:copy}).some(r=>r.owner===owner)
  });
  if(alternatives.length<2)return;
  const bad=choose(alternatives);
  t.slot=slot;t.options=[a[slot],bad,choose(alternatives.filter(s=>s!==bad))]
 }
 return t
}
export function generate(cfg){
 // 乱数が偏っても同じレベルで検算を通る候補を再構成する。
 let seed=1933;
 const fallback=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 for(let trial=0;trial<200;trial++){
  const t=candidate(cfg,trial<32?Math.random:fallback);
  if(!t)continue;
  const yes=shuffle(honest),no=shuffle(liars);
  const cast=t.fixed?t.fixed.map(v=>v?yes.pop():no.pop()):[];
  t.faces=[...cast,...shuffle([...yes,...no])].slice(0,t.n);
  t.targets=t.boxes?shuffle(['🍎','🍋','🍇']):t.faces;
  t.order=shuffle(seq(t.n,i=>i));
  t.guides=shuffle(t.order).slice(0,5-t.st);
  if(t.boxes)t.boxOrder=shuffle(t.order);
  if(t.options){
   const key=t.options[0];t.options=shuffle(t.options);t.key=t.options.indexOf(key)
  }
  if(t.compare)t.compare=shuffle(t.compare);
  t.phase=t.lv===17?'reverse':t.lv===18?'liar':'owner';
  t.color=pick([0,1,2,3,4,5]);
  return t
 }
 throw Error('ほんとと うその条件を確認してください')
}

function answer(i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(q.phase==='reverse')return i===q.key?win():wrong(i);
 if(q.phase==='extra')return i===q.extra?win():wrong(i);
 if(q.phase==='liar'){
  if(q.roles[i])return wrong(i);
  q.phase='owner';return nextMove()
 }
 if(i!==q.answer)return wrong(i);
 if(q.compare){q.phase='extra';return nextMove()}
 win()
}
const pink='#e8b4cd',berry='#973965';
const badge=v=>v?'⭐':'😈';
function statement(t,s){
 const chain=s.kind==='says';
 const cue=t.guides?.includes(s.target)?box(-58,29,60,7,4,spots[s.target]):'';
 return cue+words(-85,0,'👉',29)+words(-28,0,chain?t.faces[s.target]:t.targets[s.target],51)+
  words(57,0,chain?badge(true):'💎',49)+
  (s.kind==='not'?line('M32 -25l50 50M82 -25l-50 50','#ee3547',8):'')
}
function bubble(t,i){
 const rows=t.statements.filter(s=>s.by===i);
 if(!rows.length)return '';
 const h=rows.length*97+20;
 const shape=box(-118,-h,236,h,31,'white',pink,4)+
  path('M-19 -3L2 31L22 -3','white',pink,4)+line('M-19 -3H22','white',6);
 return shape+rows.map((s,k)=>{
  const missing=t.phase==='reverse'&&!locked&&i===t.slot;
  return g(0,-h+60+97*k,missing?question(0,0,.82,berry):statement(t,s))
 }).join('')
}
function condition(t){
 if(t.fixed)return t.fixed.map((v,i)=>g(590+(i-(t.speakers-1)/2)*203,133,
  box(-92,-40,184,80,40,'white')+words(-37,0,t.faces[i],47)+words(36,0,badge(v),41))).join('');
 const count=t.countTrue?t.speakers-t.lieCount:t.lieCount;
 const sign=badge(t.countTrue);
 const other=t.st<=2?g(237,122,box(-116,-36,232,72,36,'white')+
  repeat(t.speakers-count,i=>words((i-(t.speakers-count-1)/2)*54,0,badge(!t.countTrue),38))):'';
 return other+g(590,122,box(-count*27-115,-39,count*54+230,78,39,'#fff')+
  words(-count*27-50,0,t.countTrue?'ほんと':'うそ',25,berry)+
  g(-(count-1)*27+12,0,repeat(count,i=>words(i*54,0,sign,40)))+words(count*27+61,0,'だけ',24,berry))
}
const spots=['#ffbe81','#84d7cb','#a1c6ff','#e1b4f6'];
function draw(t){
 const {phase,order,faces,hint,boxes}=t;
 const reverse=phase==='reverse',extra=phase==='extra',liar=phase==='liar';
 const shown=reverse||extra||locked;
 const gap=Math.min(327,1072/t.n);
 let art=path('M0 607Q295 551 590 607T1180 607V820H0Z','#b8e6a0')+condition(t);
 const button=(id,inside,label)=>action('truth-'+id,group(hint===id?'zuRetry':'',inside),label);
 order.forEach((i,j)=>{
  const x=590+(j-(t.n-1)/2)*gap,y=boxes||reverse||extra?478:535;
  const fact=t.fixed?.[i]??(t.lv===18&&!liar||locked?t.roles[i]:null);
  const target=shown&&i===t.answer&&!boxes;
  const body=oval(0,63,98,28,target?'#ffdf67':'#fff8')+
   words(0,-11,faces[i],118)+(fact==null?'':g(65,-60,dot(0,0,32,'white')+words(0,0,badge(fact),43)))+
   (target?group('ronriIn',words(0,69,'💎',57)):'');
  const clue=g(0,-123,bubble(t,i));
  const guide=t.guides.includes(i)&&!boxes?box(-75,88,150,11,5,spots[i],'white',2):'';
  let animal=body+guide;
  if(!boxes&&!extra&&!reverse)animal=button(i,box(-109,-104,218,212,22,'transparent')+animal,faces[i]);
  art+=g(x,y,clue+animal);
  if(boxes){
   const k=t.boxOrder[j];
   const chest=box(-92,-61,184,122,23,'#c67a39','#8d502e',5)+box(-87,-54,174,44,17,'#edab58')+
    line('M-89 -7H89','#8d502e',6)+words(0,0,locked&&k===t.answer?'💎':t.targets[k],58)+
    (t.guides.includes(k)?box(-59,41,118,10,5,spots[k],'white',2):'');
   art+=g(x,697,button(k,chest,'はこ '+t.targets[k]))
  }
 });
 if(reverse)art+=t.options.map((s,i)=>g(590+(i-1)*327,702,button(i,keyCap(0,0,284,126,
  statement(t,s),false,locked&&i===t.key?'#fff4a8':'white',pink),'ふきだし '+(i+1)))).join('');
 else if(extra){
  art+=words(590,626,'なくても わかるのは？',31,berry);
  art+=t.compare.map((i,j)=>g(590+(j-.5)*428,719,button(i,keyCap(0,0,384,111,
   words(-134,0,faces[i],59)+g(50,0,statement(t,t.statements[i])),false,locked&&i===t.extra?'#fff4a8':'white',pink),faces[i]))).join('')
 }else if(!boxes)art+=words(590,715,liar?'😈  だれ？':shown?'🧰':'💎  だれ？',52,berry);
 if(t.statements.some(s=>s.kind==='says'))art+=words(982,122,'⭐ ほんと',26,berry);
 return art
}
function preview(){
 return g(0,180,g(0,0,bubble({statements:[{by:0,kind:'has',target:0}],targets:['🐰']},0),1.4)+
  words(0,129,'🦊',151)+words(83,65,'😈',63))
}
function bridge(t){
 if(!t?.n||![t.order,t.faces,t.roles].every(Array.isArray)||t.order.length!==t.n||
  t.roles.length!==t.speakers||!t.order.every(i=>t.faces[i]))return '';
 const {n,faces,order,roles,boxes}=t,gap=Math.min(327,1072/n);
 const y=boxes||t.phase==='reverse'||t.phase==='extra'?478:535;
 const star=box(-44,-44,88,88,0,'#ed8627',null,0,'class="bridgeStar"')+
  box(-37,-37,74,74,0,'#ffdf38',null,0,'class="bridgeStar"')+dot(-7,-6,5,'#fff8bc');
 const cast=order.map((i,j)=>{
  const shadow=oval(0,63,98,28,i===t.answer&&!boxes?'#ffdf67':'#fff8');
  const guide=t.guides?.includes(i)&&!boxes?box(-75,88,150,11,5,spots[i],'white',2):'';
  const animal=group('bridgeHop',words(0,-11,faces[i],118),`style="--delay:${j*180}ms;--hop:-35px"`);
  const light=roles[i]?g(0,-150,group('bridgeFlash',star,`style="--delay:${660+j*80}ms"`)):'';
  return g(590+(j-(n-1)/2)*gap,y,shadow+guide+animal+light)
 }).join('');
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+cast)
}
registerType('truth',{
 title:'ほんとと うそ',name:'ほんとと うそ',field:'#fff3e2',bar:'#ca698b',preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('truth-'))return false;answer(+a.split('-')[1]);return true},
 hint:(t,i)=>i,describe:t=>({part:'gem',number:t.speakers,color:t.color})
});
