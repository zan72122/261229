import {registerType,legacyLevel,seq,range,g,box,dot,oval,path,line,words,group,keyCap,action,
 q,locked,state,nextMove,wrong,win} from '../core.js';
import {pick,shuffle} from './frac.js';

const modes=['one','outside','apart','meet','both','four','neither','switch','repair','count',
 'read','choose','intersection','attributes','empty','union','restore','possible','match','deduce'];
const spec=(lv,st)=>({lv,st,mode:modes[lv-1],legacy:legacyLevel(lv)});
const attributes=['color','shape','size','pattern'];
const labels={color:['あか','あお','きいろ'],shape:['まる','しかく','さんかく'],size:['ちいさい','おおきい'],pattern:['むじ','しましま']};
const regions=['そと','ひだりだけ','みぎだけ','かさなり'];
const test=(item,c)=>c&&item[c.key]===c.value;
// 1 は左、2 は右。両方に合えば 3、どちらにも合わなければ 0。
export const region=(item,rules)=>Number(!!test(item,rules[0]))+2*Number(!!test(item,rules[1]));
const tally=a=>seq(4,i=>a.filter(v=>v===i).length);
const isCount=lv=>[10,13,16,20].includes(lv);
const isRule=lv=>[11,12,14].includes(lv);
export function solve(t){
 if(isRule(t.lv)){
  const pairs=[];
  for(const l of t.choices)for(const r of t.choices){
   if(l!==r&&t.samples.every(i=>region(t.items[i],[l,r])===t.initial[i]))pairs.push([l,r])
  }
  return pairs
 }
 if(t.lv===13||t.lv===20)return [t.left+t.right-t.union];
 const a=t.items.map(v=>region(v,t.rules)),c=tally(a);
 if(t.lv===10)return t.asks.map(r=>c[r]);
 if(t.lv===16)return [c[1]+c[2]+c[3]];
 return a
}
function candidate(cfg,safe){
 const {lv,st}=cfg;
 const keys=lv<=2?['color']:lv===8?pick([['color','size'],['shape','pattern']]):
  lv===14?shuffle(['color','shape','size']).slice(0,2):
  lv===19&&st>2?pick([['shape','size'],['color','pattern']]):['color','shape'];
 const rule=key=>({key,value:pick(range(0,labels[key].length-1))});
 const rules=keys.map(rule),extra=rule(attributes.find(k=>!keys.includes(k)));
 const base=lv<=2?[1,0]:lv===3||lv===15?[1,2,0]:[1,2,3,0];
 let places=base.slice();
 if(lv===1)places=[1,0,1];
 if(lv===5||lv===18)places.push(3);
 if(lv===7)places.push(0);
 if(lv===13||lv===20){
  const k=pick(range(lv===13?1:0,Math.min(4,st+1)));
  places=[...Array(pick(range(1,Math.min(4,st+1)))).fill(1),...Array(pick([1,2,3])).fill(2),...Array(k).fill(3)]
 }else if(lv!==19){
  if(lv===10)places.splice(pick(range(0,3)),1);
  for(let j=1;j<st&&places.length<8;j++){
   const choices=base.filter(r=>places.filter(x=>x===r).length<(lv===9?2:4));
   if(choices.length)places.push(pick(choices))
  }
 }
 const items=shuffle(places).map(r=>{
  const v={color:pick([0,1,2]),shape:pick([0,1,2]),size:1,pattern:0};
  if(lv>=8&&st>=3){v.size=pick([0,1]);v.pattern=pick([0,1])}
  if(lv===19){
   if(st<=2)v.size=st===1?1:pick([0,1]);
   if(st<=3)v.pattern=0
  }
  for(const [j,c] of rules.entries()){
   v[c.key]=r&(j+1)?c.value:pick(range(0,labels[c.key].length-1).filter(x=>x!==c.value))
  }
  if(isRule(lv)&&safe)v[extra.key]=extra.value;
  return v
 });
 const answer=items.map(v=>region(v,rules)),counts=tally(answer);
 const t={...cfg,items,rules,counts,selected:null,step:0,color:pick(range(0,5)),phase:'place'};
 const board=answer.map(()=>-1);
 if(lv===4||lv===5||lv===7){
  const target=lv===7?0:3;
  answer.forEach((r,i)=>{if(r!==target)board[i]=r})
 }
 if(lv===9){
  board.splice(0,board.length,...answer);
  const wrongPlaces=[1,3,2,0].slice(0,2+Math.floor(st/2));
  wrongPlaces.forEach((r,i)=>board[answer.indexOf(r)]=wrongPlaces[(i+1)%wrongPlaces.length])
 }
 if(isCount(lv)){
  t.phase='count';t.left=counts[1]+counts[3];t.right=counts[2]+counts[3];t.union=t.left+t.right-counts[3];
  if(lv===10||lv===16)board.splice(0,board.length,...answer);
  if(lv===10)t.asks=shuffle([0,1,2,3]);
  const values=solve(t);
  t.banks=values.map(v=>shuffle([v,...shuffle(range(Math.max(v-3,0),v+3).filter(k=>k!==v)).slice(0,2+(st>2))]))
 }
 if(isRule(lv)){
  t.phase='rule';
  t.choices=shuffle([...rules,extra]);
  t.samples=lv===11?range(0,items.length-1):[1,2,3].map(r=>answer.indexOf(r));
  t.samples.forEach(i=>board[i]=answer[i]);
  t.initial=board.slice();
  if(solve(t).length!==1)return
 }
 t.board=board;
 return t
}
function generate(cfg){
 for(let i=0;i<8;i++){
  const t=candidate(cfg,false);if(t)return t
 }
 return candidate(cfg,true)
}

const colors=['#ff675e','#57affb','#ffd74c'],ink='#363861',green='#167961',gold='#ec9c26';
const label=c=>labels[c.key][c.value];
function token(v){
 const fill=colors[v.color],edge='#493b51',b=v.shape;
 const art=b===0?dot(0,0,30,fill,edge,3):b===1?box(-27,-27,54,54,5,fill,edge,3):
  path('M0 -33L33 26H-33Z',fill,edge,3);
 const stripes=v.pattern?[-9,3,15].map(y=>{
  const w=b===2?((y+33)*.55-5):21;
  return line('M'+(-w)+' '+y+'H'+w,edge,5)
 }).join(''):'';
 return g(0,0,art+stripes,v.size?1:.57)
}
function tag(c){
 if(c.key==='color')return dot(0,0,19,colors[c.value],ink,2);
 if(c.key==='size')return dot(0,0,c.value?20:11,'#ae90e3',ink,2);
 const a=token({color:2,shape:c.key==='shape'?c.value:1,pattern:c.key==='pattern'?c.value:0,size:1});
 return g(0,0,a.replace(colors[2],'#eee5fa'),.65)
}
const btn=(k,i,art,text)=>action('venn-'+k+'-'+i,art,text);
function prompt(t){
 const {lv,phase,step}=t;
 if(phase==='rule')return (step?'みぎ':'ひだり')+'の わっかの きまりは？';
 if(phase==='count')return lv===10?regions[t.asks[step]]+'は いくつ？':lv===16?'わっかの なかは あわせて いくつ？':'かさなりは いくつ？';
 if(t.selected!==null)return 'どこに おく？';
 return ({1:'おなじ いろだけ わっかに いれよう',2:'なかかな？ そとかな？',4:'ふたつに あうものは どこかな？',
  5:'どちらにも あうものを おこう',7:'どちらにも あわないものは どこかな？',9:'まちがって いるものを うごかそう',
  17:'かずに あうように もどそう',18:'かさなりに はいるものを ぜんぶ いれよう',
  19:'ひとつずつ ぴったりの ばしょへ'})[lv]||'ものを タッチして おく ばしょを えらぼう'
}
function draw(t){
 const {lv,rules,board,phase,step,selected}=t,one=lv<=2,apart=lv===3;
 const hidden=phase==='count'&&(lv===13||lv===20);
 const xs=one?[866,366]:apart?[1032,269,735]:[1032,224,780,502];
 const centers=one?[366]:apart?[269,735]:[338,666],rx=one?282:apart?205:272;
 const active=lv===1&&phase!=='done'?[1]:one?[1,0]:apart?[1,2,0]:[1,3,2,0];
 const cy=409,ry=203;
 let art=words(590,99,prompt(t),34,ink);
 const hot=r=>phase==='count'&&lv===10&&t.asks[step]===r;
 const rings=centers.map((x,j)=>{
  const c=rules[j],blank=phase==='rule'&&j>=step,glow=t.last&(j+1);
  const color=j?'#3a75c8':'#ba4365';
  const text=blank?'？':label(c)+(hidden?'　'+(j?t.right:t.left)+'こ':'');
  return oval(x,cy,rx,ry,j?'#72cafd51':'#ff90a254',glow?gold:color,glow?10:5)+
   g(x,162,box(-144,-33,288,66,33,'white',color,3)+(blank?'':g(-100,0,tag(c)))+words(10,0,text,27,color))
 }).join('');
 art+=rings;
 if(hidden)art+=words(502,382,'？',48,ink);
 if(phase==='count'&&lv===13){
  // 入口だけ、輪ごとの個数を点でも示す。最後のレベルでは数の条件だけを残す。
  for(const [j,n] of [t.left,t.right].entries()){
   art+=seq(n,i=>dot(xs[j+1]+(i%4-(Math.min(4,n)-1)/2)*45,
    358+Math.floor(i/4)*48,16,j?'#3a75c8':'#ba4365','white',2)).join('')
  }
 }
 if(!hidden&&(lv!==1||phase==='done')){
  const width=one?336:186;
  art+=box(xs[0]-width/2,221,width,371,35,'#ffffffa0','#957da6',4,'stroke-dasharray="10 9"')
 }
 // 楕円の重なりは両方の弧で囲み、片側だけの領域と別のタップ先にする。
 if(phase==='place'&&selected!==null){
  const area=(i,a)=>btn('put',i,group(t.hint===i?'zuRetry':'',a),one&&i?'なか':regions[i]);
  centers.forEach((x,j)=>art+=area(j+1,oval(x,cy,rx,ry,'#ffffff01')));
  if(!one&&!apart){
   const h=ry*Math.sqrt(1-(164/rx)**2),arc='A'+rx+' '+ry+' 0 0 1 502 ';
   art+=area(3,path('M502 '+(cy-h)+arc+(cy+h)+arc+(cy-h)+'Z','#ffffff01'))
  }
  if(lv!==1)art+=area(0,box(xs[0]-(one?168:93),221,one?336:186,371,35,'transparent'))
 }
 if(hidden)art+=box(172,492,665,74,37,'#fffcf0',gold,3)+words(505,529,'わっかの なかは ぜんぶで '+t.union+'こ',32,ink);
 else for(const r of active){
  const x=xs[r],ids=range(0,board.length-1).filter(i=>board[i]===r);
  const text=(one&&r?'なか':regions[r])+(lv===17||phase==='done'&&isCount(lv)?' '+t.counts[r]+'こ':'');
  const highlight=hot(r)||t.hint===r&&selected===null&&phase==='place';
  art+=group(highlight?'pulse':'',g(x,537,box(-80,-23,160,46,22,highlight?'#ffe483':'#ffffffde',highlight?gold:'none',3)+
   words(0,0,text,text.length>5?19:23,ink)),'pointer-events="none"');
  ids.forEach((i,j)=>{
   const px=x+(ids.length===1?0:j%2?38:-38),py=cy+(ids.length<=2?0:j<2?-41:41);
   const a=g(px,py,(selected===i?dot(0,0,37,'#fff8bb',gold,5):'')+token(t.items[i])+box(-36,-36,72,72,9,'transparent'));
   art+=lv===9&&phase==='place'&&selected===null?btn('item',i,a,'もの '+(i+1)):group('',a,'pointer-events="none"')
  })
 }
 if(phase==='place'){
  const items=t.items.map((v,i)=>board[i]<0?btn('item',i,keyCap(590+(i-(board.length-1)/2)*126,707,109,105,
   token(v),selected===i,selected===i?'#fff4bc':'white',selected===i?gold:'#89b6b0'),'もの '+(i+1)):'').join('');
  art+=items;
  if(lv===9&&selected!==null)art+=btn('cancel',0,keyCap(590,705,240,79,words(0,0,'えらびなおす',28,ink)),'えらびなおす')
 }else if(phase!=='done'){
  const bank=phase==='rule'?t.choices:t.banks[step];
  art+=bank.map((v,i)=>{
   const rule=phase==='rule',txt=rule?label(v):v+'こ';
   const a=rule?g(-83,0,tag(v))+words(20,0,txt,29,ink):words(0,0,txt,35,ink);
   return btn('pick',i,group(t.hint===i?'zuRetry':'',keyCap(590+(i-(bank.length-1)/2)*265,707,245,103,a)),txt)
  }).join('')
 }else art+=words(590,698,'ぴったり！',38,green);
 return art
}
function answer(k,i){
 if(locked)return;
 state.session.touched=true;q.hint=null;q.last=0;
 const {lv,phase,step,items,board,rules,selected}=q;
 const goals=items.map(v=>region(v,rules));
 if(phase==='rule'){
  if(k!=='pick')return;
  if(label(q.choices[i])!==label(rules[step]))return wrong(i);
  if(++q.step<2)return nextMove();
  if(lv!==11){q.phase='place';return nextMove()}
 }else if(phase==='count'){
  if(k!=='pick')return;
  if(q.banks[step][i]!==solve(q)[step])return wrong(i);
  if(++q.step<q.banks.length)return nextMove();
  q.board=goals
 }else if(phase==='place'){
  if(k==='cancel'){q.selected=null;return nextMove()}
  if(k==='item'&&items[i]&&(board[i]<0||lv===9)){
   q.selected=selected===i?null:i;return nextMove()
  }
  if(k!=='put'||selected===null)return;
  q.selected=null;
  if(goals[selected]!==i)return wrong(i);
  board[selected]=i;q.last=i;
  if(lv===1&&goals.every((v,j)=>v!==1||board[j]===1))q.board=goals;
  if(lv===18&&goals.every((v,j)=>v!==3||board[j]===3))q.board=goals;
  if(!goals.every((v,j)=>q.board[j]===v))return nextMove()
 }else return;
 q.phase='done';win()
}
function preview(){
 return oval(-61,206,125,157,'#ff90a254','#ba4365',6)+oval(61,206,125,157,'#72cafd51','#3a75c8',6)+
  [[0,1],[0,0],[1,0]].map(([color,shape],i)=>g((i-1)*116,205,token({color,shape,size:1}))).join('')
}
function bridge(t){
 if(!Array.isArray(t?.items)||!t.items.length||!Array.isArray(t.board)||t.board.length!==t.items.length||
  !Array.isArray(t.rules)||!t.items.every((v,i)=>v&&colors[v.color]&&t.board[i]===region(v,t.rules)))return '';
 const {lv,board,items,rules}=t,one=lv<=2,apart=lv===3;
 const xs=one?[866,366]:apart?[1032,269,735]:[1032,224,780,502];
 const centers=one?[366]:apart?[269,735]:[338,666],rx=one?282:apart?205:272,cy=409,ry=203;
 if(rules.length!==centers.length||!rules.every(c=>labels[c?.key]?.[c.value]))return '';
 const width=one?336:186;
 let art=box(xs[0]-width/2,221,width,371,35,'#ffffffa0','#957da6',4,'stroke-dasharray="10 9"');
 art+=centers.map((x,j)=>{
  const edge=j?'#3a75c8':'#ba4365',glow=t.last&(j+1);
  const ring=oval(x,cy,rx,ry,j?'#72cafd51':'#ff90a254',glow?gold:edge,glow?10:5);
  const badge=g(x,162,dot(0,0,33,'white',edge,3)+tag(rules[j]));
  return group('bridgePop',ring+badge,`style="--start:.72;--delay:${j*155}ms"`)
 }).join('');
 // 共通部分が空でも、両方の弧に囲まれた範囲だけを照らす。
 if(!one&&!apart){
  const h=ry*Math.sqrt(1-(164/rx)**2),arc='A'+rx+' '+ry+' 0 0 1 502 ';
  const lens=path('M502 '+(cy-h)+arc+(cy+h)+arc+(cy-h)+'Z','#fff595cb',gold,6);
  art+=group('bridgeRay bridgeGlow',lens,'style="--delay:.76s"')
 }
 let order=0;
 xs.forEach((x,r)=>{
  const ids=board.flatMap((v,i)=>v===r?[i]:[]);
  const focus=one||apart?r!==0:r===3;
  ids.forEach((i,j)=>{
   const px=x+(ids.length===1?0:j%2?38:-38),py=cy+(ids.length<=2?0:j<2?-41:41);
   const face=token(items[i]);
   const pic=focus?group('bridgeCopy',group('bridgePop',face,`style="--delay:${405+order++*95}ms"`)):
    group('bridgeLamp',face,'style="--delay:.31s"');
   art+=g(px,py,pic)
  })
 });
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+art)
}
registerType('venn',{
 title:'わっかの ぶんるい',name:'輪の分類',field:'#f7f2ff',bar:'#7157aa',preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('venn-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,i)=>i,describe:t=>({part:'gem',number:t.items.length,color:t.color})
});
