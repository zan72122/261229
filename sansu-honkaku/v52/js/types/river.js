import {registerType,seq,repeat,shuffle,pick,q,state,locked,win,wrong,nextMove,action,
 box,g,path,line,dot,oval,words,group} from '../core.js';

// 場所は 0 村、1 対岸、2 島。積み替えは自由なので探索時は着岸時に
// 全部降ろした状態に正規化し、手数は渡航だけを数える。
const bits=(n,m)=>seq(n,i=>i).filter(i=>m>>i&1);
const has=(m,p)=>(m&p)===p;
const capacity=(t,b)=>t.relay?t.relay[b]:t.cap;
function conflict(t,b,load){
 if(bits(t.n,load).length>capacity(t,b))return {kind:'full',items:load};
 const pair=t.ban.find(p=>has(load,p));
 if(pair)return {kind:'ban',items:pair};
 if(bits(t.n,load&t.heavy).length>1)return {kind:'heavy',items:load&t.heavy}
}
function danger(t,left){
 return !(left&t.watcher)&&t.danger.find(p=>has(left,p))
}
function move(s,load,to){
 const banks=s.banks.slice();banks[s.b]&=~load;banks[to]|=load;
 return {b:to,banks}
}
function goal(t,s,load){
 return s.b===1&&s.banks[1]===t.target&&has(load,t.last)
}
function moves(t,s,noReturn=false){
 const out=[],here=s.banks[s.b];
 for(let load=0;load<1<<t.n;load++){
  if(!has(here,load)||conflict(t,s.b,load)||danger(t,here^load))continue;
  for(let to=0;to<(t.island?3:2);to++){
   if(to===s.b||noReturn&&s.b===1&&load)continue;
   out.push({load,to})
  }
 }
 return out
}
export function solve(t,start=t.start,noReturn=false){
 const queue=[{s:start,path:[],count:1}],key=s=>[s.b,...s.banks].join();
 const found=new Map([[key(start),queue[0]]]);
 let best=Infinity,count=0,path=[],branch=false;
 for(const node of queue){
  const {s}=node,d=node.path.length+1;
  if(d>best)break;
  const choices=moves(t,s,noReturn);
  if(choices.length>1)branch=true;
  for(const a of choices){
   const next=move(s,a.load,a.to);
   if(goal(t,next,a.load)){
    if(!count){best=d;path=node.path.concat(a)}
    count+=node.count;continue
   }
   const k=key(next),prev=found.get(k);
   if(!prev){
    const child={s:next,path:node.path.concat(a),count:node.count};
    queue.push(child);found.set(k,child)
   }else if(prev.path.length===d)prev.count+=node.count
  }
 }
 return {best,count,path,branch}
}
// 一桁が荷物の番号。各組は危険／同乗禁止を表す。
export function config(n,cap,pairs='',extra={}){
 const pack=s=>s?[...s].reduce((m,i)=>m|1<<Number(i),0):0;
 const list=s=>s?s.split(' ').map(pack):[];
 const all=(1<<n)-1;
 return {n,cap,danger:list(pairs),ban:list(extra.ban),heavy:pack(extra.heavy),watcher:pack(extra.watcher),
  target:pack(extra.target)||all,last:pack(extra.last),island:!!extra.island,relay:extra.relay||null,
  start:{b:0,banks:[all,0,0]}}
}

// 荷物数・座席数・危険ペア・特則。見守り役も運ぶ。交代時は
// 往路の船頭と復路の船頭で扱える席数が異なる。
const chain='01 12 23',fork='01 02 03 04 12';
const lessons=[
 [2,1],[3,1,'01'],[3,1,'01'],[3,1,'01 12'],[3,1,'01 12'],
 [4,2,'01'],[4,2,'01 23'],[4,2,chain],[4,1,'01 12',{watcher:'3'}],
 [4,1,'01 02 03',{island:true}],
 [4,2,chain,{ban:'02 01'}],[4,2,chain,{heavy:'013'}],
 [5,2,chain+' 34',{heavy:'02',relay:[2,1]}],
 [5,2,fork,{target:'013'}],[4,1,'01 12'],
 [5,2,chain+' 34 13',{ban:'02'}],
 [4,2,chain,{ban:'02',last:'3'}],
 [5,2,fork,{heavy:'134',last:'02'}],
 [6,2,'01 02 03 14 24 34 05'],
 [5,2,fork,{heavy:'014',ban:'13'}]
];
const minSteps=[3,5,4,5,7,3,3,3,7,9,5,5,7,3,9,7,5,7,7,9];
function spec(lv,st){return {lv,st}}
function generate({lv,st}){
 const args=lessons[lv-1];
 // 対称な組の入れ替え、途中局面、同乗制約のバリエーション。
 const variants={
  6:[4,2,'01 12'],9:[5,1,chain,{watcher:'4'}],
  11:[4,2,chain,{ban:'13 23'}],12:[4,2,chain,{heavy:'023'}],
  13:[5,2,chain+' 34',{heavy:'24',relay:[2,1]}],
  14:[5,2,fork,{target:'024'}],16:[5,2,chain+' 34 13',{ban:'24'}],
  17:[4,2,chain,{ban:'13',last:'0'}],
  18:[5,2,fork,{heavy:'124',ban:'23',last:'01'}],
  19:[6,2,'01 02 03 14 24 34 05',{ban:'12'}]
 };
 const alt=variants[lv];
 const menu=alt&&(st>=4||![6,9,18,19].includes(lv))?[alt,args]:[args];
 for(const params of [...shuffle(menu),args]){
  const t=config(...params);
  if(lv===3||lv===4){
   const plan=solve(t);
   if(!plan.count)continue;
   let pos=t.start;
   for(const a of plan.path.slice(0,lv===3?1:2))pos=move(pos,a.load,a.to);
   t.start=pos
  }
  const {best,count,path,branch}=solve(t),first=moves(t,t.start);
  if(!branch||!count||count>(lv===9?8:6)||best!==(lv===9&&t.n===5?9:minSteps[lv-1]))continue;
  if(lv!==4&&lv!==5&&lv!==13&&lv!==15&&lv!==16&&lv!==19&&lv!==20&&first.length<2)continue;
  const back=!solve(t,t.start,true).count;
  if([4,5,11,12,13,14,15,16,17,18,19,20].includes(lv)&&!back)continue;
  if(lv===10&&(!path.some(a=>a.to===2)||solve({...t,island:false}).count))continue;
  if(lv===13&&solve({...t,relay:null}).count===count)continue;
  if(lv===17){
   // 指定された荷物に何を添えれば、最終便を待つ対岸が安全だったか。
   const loads=seq(1<<t.n,i=>i).filter(m=>has(m,t.last)&&!conflict(t,0,m)&&!danger(t,t.target^m));
   if(loads.length!==1||path.at(-1).load!==loads[0])continue
  }
  // 往復は取り消せるため、L18 の行き詰まりは上限内の到達可能性で判定。
  if(lv===18&&(first.length!==2||first.filter(a=>solve(t,move(t.start,a.load,a.to)).best===best-1).length!==1))continue;
  if(lv===19&&(!first.every(a=>bits(t.n,a.load).every(i=>t.danger.filter(p=>p>>i&1).length>=2))))continue;
  const items=lv===5?['🐺','🐐','🥬']:shuffle(['🐺','🐐','🥬','🍎','🐶','🐱','🐭','🧀']).slice(0,t.n);
  if(t.watcher)items[t.n-1]='👵';
  return {...t,lv,st,items,order:shuffle(seq(t.n,i=>i)),shortest:best,ways:count,firstMoves:first.length,
   back,limit:[15,18,20].includes(lv)?best:0,guide:5-st,
   pos:t.start,cargo:0,arrival:0,history:[],color:pick([0,1,2,3,4,5])}
 }
 throw Error('川渡りの手順を確認してください')
}
function answer(a,i){
 if(locked)return;
 const {pos,cargo,history}=q,{b,banks}=pos;
 state.session.touched=true;q.hint=null;q.sail=false;
 if(a==='undo'){
  if(history.length)Object.assign(q,history.pop());
  return nextMove()
 }
 if(a==='item'){
  const bit=1<<i;
  if(!(banks[b]&bit))return wrong({kind:'far',items:bit});
  if(!(cargo&bit)){
   const trouble=conflict(q,b,cargo|bit);
   if(trouble)return wrong(trouble)
  }
  q.cargo^=bit;
  if(!q.cargo&&goal(q,pos,q.arrival))return win();
  return nextMove()
 }
 if(a!=='go'||b===i||i===2&&!q.island)return;
 const trouble=conflict(q,b,cargo);
 if(trouble)return wrong(trouble);
 const bad=danger(q,banks[b]^cargo);
 if(bad)return wrong({kind:'danger',items:bad});
 if(q.limit&&history.length>=q.limit)return wrong({kind:'limit'});
 history.push({pos,cargo,arrival:q.arrival});
 q.pos=move(pos,cargo,i);q.arrival=cargo;q.sail=true;
 if(goal(q,q.pos,cargo)){
  if(!cargo)return win()
 }else if(q.limit&&history.length===q.limit)return wrong({kind:'limit'});
 else if(q.last&&has(q.pos.banks[1],q.target))return wrong({kind:'last'});
 else if(q.lv===14&&has(q.pos.banks[1],q.target))return wrong({kind:'extra'});
 nextMove()
}

const icon=(x,y,c,size)=>'<text x="'+x+'" y="'+(y+.33*size)+'" font-size="'+size+'">'+c+'</text>';
const village=['🏠','🏯','🏝️'];
function background(){
 return dot(1068,157,51,'#ffe066')+oval(136,147,85,29,'white')+oval(274,121,61,23,'white')+
  path('M0 316Q170 270 334 315V820H0ZM846 315Q1020 270 1180 316V820H846Z','#8ed081')+
  box(334,315,512,505,0,'#57b6e8')+repeat(6,i=>line('M'+(353+i*78)+' 369q17 -12 34 0t34 0','#bfe9ff',5))+
  repeat(5,i=>line('M'+(365+i*94)+' 625q20 -12 40 0t40 0','#a8e0ff',5))+
  icon(130,250,village[0],83)+icon(1050,250,village[1],83)
}
function rules(t){
 const chips=t.danger.map(p=>[p,'💥']).concat(t.ban.map(p=>[p,'🚫']));
 if(t.watcher)chips.push([t.watcher,'👀']);
 const gap=Math.min(162,1130/chips.length);
 let art=chips.map(([p,sign],i)=>{
  const [a,b]=bits(t.n,p),ban=sign==='🚫',warn=t.hint?.items===p&&t.hint?.kind===(ban?'ban':'danger');
  return g(590+(i-(chips.length-1)/2)*gap,119,group(warn?'zuRetry':'',
   box(-72,-35,144,70,29,ban?'#fff4cd':'white',warn?'#ff5355':ban?'#ed9542':'#b0ddec',warn?6:3)+
   icon(-43,0,t.items[a],38)+icon(b==null?22:0,0,sign,ban?24:26)+(b==null?'':icon(43,0,t.items[b],38))+
   (ban?icon(0,-22,'🛶',24):'')),Math.min(1,gap/151))
 }).join('');
 const special=[];
 if(t.heavy)special.push(bits(t.n,t.heavy).map(i=>t.items[i]).join('')+' から ひとつまで');
 if(t.relay)special.push('👨‍🌾 → ●●　👩‍🌾 ← ●');
 if(t.last)special.push('さいごの 🚤  '+bits(t.n,t.last).map(i=>t.items[i]).join('')+(t.lv===17?' ＋ ❓':''));
 if(t.lv===14)special.push(bits(t.n,t.target).map(i=>t.items[i]).join('')+' だけを 🏯 へ');
 if(t.island)special.push('🏝️ に おいても いいよ');
 return art+special.map((s,i)=>g(590+(i-(special.length-1)/2)*404,221,
  box(-196,-33,392,66,26,'#ffffffed','#8ecde6',3)+words(0,0,s,26,'#236595'))).join('')
}
function draw(t){
 const {b,banks}=t.pos,{items,history,cargo,hint}=t;
 const seat=capacity(t,b),aboard=bits(t.n,cargo),island=t.island;
 const boatX=[475,705,590],boatY=island?554:508;
 const iconAt=(i,x,y,size)=>{
  const shake=hint?.items>>i&1;
  const art=dot(0,0,size*.64,'transparent')+icon(0,0,items[i],size)+
   (t.heavy>>i&1?icon(size*.39,-size*.36,'⚓',24):'')+
   (shake?icon(size*.43,-size*.45,'❗',32):'');
  return g(x,y,action('river-item-'+i,group(shake?'zuRetry':'',art),items[i]))
 };
 let art=rules(t);
 if(island)art+=oval(590,369,225,63,'#f7dc96','#fff5bc',6)+oval(590,356,213,49,'#8ed081')+icon(590,291,'🏝️',54);
 for(let k=0;k<(island?3:2);k++){
  const ids=t.order.filter(i=>banks[k]>>i&1&&!(cargo>>i&1));
  const x=[164,1016,590][k];
  if(b===k&&k!==2)art+=box(x-146,326,292,379,38,'#cef6ac88','white',4);
  ids.forEach((i,j)=>{
   const row=Math.floor(j/2),cols=Math.min(2,ids.length-row*2);
   art+=k===2?iconAt(i,x+(j-(ids.length-1)/2)*91,352,65):
    iconAt(i,x+(j%2-(cols-1)/2)*133,399+row*121,86)
  })
 }
 const captain=t.relay&&b===1?'👩‍🌾':'👨‍🌾';
 const width=Math.max(seat,aboard.length);
 const boat=path('M-124 0H124L92 64H-92Z','#a05a2c','#814527',4)+box(-130,-13,260,24,12,'#cf8341','#995022',3)+
  icon(-84,-48,captain,64)+repeat(width,j=>{
   const x=39+(j-(width-1)/2)*86;
   return dot(x,-55,39,'#ffffff70',j>=seat?'#ff7777':'white',3,'stroke-dasharray="6 6"')+
    (j<aboard.length?iconAt(aboard[j],x,-55,62):'')
  });
 const glide=t.sail&&history.length?'<animateTransform attributeName="transform" type="translate" from="'+
  (boatX[history.at(-1).pos.b]-boatX[b])+' 0" to="0 0" dur=".32s"/>':'';
 art+=g(boatX[b],boatY,group('',glide+boat));
 const dest=seq(island?3:2,i=>i).filter(i=>i!==b);
 art+=dest.map((k,i)=>{
  const x=island?590+(i-.5)*213:boatX[b];
  const label=k===2?'⬆️':k===1?'➡️':'⬅️';
  return g(x,684,action('river-go-'+k,box(-92,-45,184,90,44,'#fff','#197bb1',5)+
   icon(-30,0,label,46)+icon(33,0,village[k],44),'わたる '+village[k]))
 }).join('');
 const moves=history.length,num=Math.max(moves,t.limit),step=Math.min(28,590/Math.max(1,num));
 art+=repeat(num,i=>dot(590+(i-(num-1)/2)*step,777,Math.min(step*.38,10),i<moves?'#14507e':'none',
  hint?.kind==='limit'?'#ed394f':'#14507e',3));
 const alerts={danger:'💥',far:'↔️',ban:'🚫',full:'まんいん',heavy:'⚓ ひとつまで',limit:'↩ もどろう',last:'さいごの ふね',extra:'つれて もどろう'};
 const unload=!!cargo&&goal(t,t.pos,t.arrival);
 const guide=moves<t.guide&&!unload&&solve(t,t.pos).path[0];
 if(hint||guide||unload){
  const msg=hint?alerts[hint.kind]:unload?'おろそう':guide.load?'🛶  '+bits(t.n,guide.load).map(()=> '●').join(' '):'🛶  からっぽ';
  art+=g(1010,765,group(hint?'zuRetry':'',box(-148,-36,296,72,32,'white',hint?'#fa6358':'#69b660',4)+words(0,0,msg,27,hint?'#b83c48':'#277556')))
 }
 if(moves)art+=g(120,762,action('river-undo-0',box(-99,-40,198,80,36,'white','#489963',4)+words(0,0,'↩ もどる',32,'#257449'),'ひとつ もどる'));
 return art
}
function preview(){
 return g(0,256,oval(0,79,175,41,'#57b6e8')+path('M-155 0H155L116 76H-116Z','#a05a2c')+
  box(-161,-14,322,28,12,'#cf8341')+icon(-79,-66,'👨‍🌾',103)+icon(65,-64,'🐐',97)+icon(0,-170,'🐺💥🐐',61))
}
function bridge(t){
 if(!(t?.n>=2)||!Array.isArray(t.items)||!Array.isArray(t.order)||t.order.length!==t.n||
  !t.order.every(i=>t.items[i]))return '';
 const {n,items,order,island}=t,{b,banks}=t.pos||t.start||{};
 if(!Array.isArray(banks)||![0,1,2].includes(b)||!Number.isInteger(capacity(t,b)))return '';
 const seat=capacity(t,b),boatX=[475,705,590],boatY=island?554:508;
 const landed=goal(t,{b,banks},t.arrival)&&!t.cargo;
 const from=landed?t.history?.at(-1)?.pos?.b??0:b===0?1:0;
 const captain=t.relay&&b===1?'👩‍🌾':'👨‍🌾';
 const boat=path('M-124 0H124L92 64H-92Z','#a05a2c','#814527',4)+box(-130,-13,260,24,12,'#cf8341','#995022',3)+
  icon(-84,-48,captain,64)+repeat(seat,j=>dot(39+(j-(seat-1)/2)*86,-55,39,'#ffffff70','white',3,'stroke-dasharray="6 6"'));
 let art=background();
 if(island)art+=oval(590,369,225,63,'#f7dc96','#fff5bc',6)+oval(590,356,213,49,'#8ed081')+icon(590,291,'🏝️',54);
 // 指定された仲間だけを渡す問題では村に残った仲間も、最後の並びのまま跳ねる。
 let index=0;
 for(let k=0;k<(island?3:2);k++){
  const ids=order.filter(i=>banks[k]>>i&1),x=[164,1016,590][k],size=k===2?65:86;
  if(k===b&&k!==2)art+=box(x-146,326,292,379,38,'#cef6ac88','white',4);
  ids.forEach((i,j)=>{
   const row=Math.floor(j/2),cols=Math.min(2,ids.length-row*2);
   const face=icon(0,0,items[i],size)+(t.heavy>>i&1?icon(size*.39,-size*.36,'⚓',24):'');
   const hop=group('bridgeHop',face,`style="--delay:${Math.round(530+370*index++/(n-1))}ms;--hop:-33px"`);
   art+=k===2?g(x+(j-(ids.length-1)/2)*91,352,hop):g(x+(j%2-(cols-1)/2)*133,399+row*121,hop)
  })
 }
 art+=g(boatX[b],boatY,group('bridgeFerry',boat,`style="--from:${boatX[from]-boatX[b]}px;${landed?'':'animation-direction:alternate-reverse;animation-iteration-count:2'}"`));
 const star=box(-33,-33,66,66,0,'#e77e1c',null,0,'class="bridgeStar"')+
  box(-27,-27,54,54,0,'#ffdf36',null,0,'class="bridgeStar"')+dot(-4,-3,4,'white');
 const dust=repeat(7,i=>{
  const a=(i-3)*.49,r=i%2?210:159;
  return g(794,boatY-78,group('burst',star,
   `style="--dx:${r*Math.sin(a)}px;--dy:${-r*Math.cos(a)}px;animation-delay:${720+30*i}ms;animation-duration:.6s"`))
 });
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+art+dust)
}
registerType('river',{
 title:'かわ わたり',name:'川渡り',field:'#cdeffb',bar:'#2783ad',background,preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('river-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,err)=>err,describe:t=>({part:'gem',number:bits(t.n,t.target).length,color:t.color})
});
