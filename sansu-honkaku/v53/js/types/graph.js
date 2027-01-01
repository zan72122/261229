import {registerType,legacyLevel,seq,range,pick,shuffle,sum,repeat,g,box,dot,line,words,
 group,keyCap,apple,orange,watermelon,action,locked,q,state,nextMove,wrong,win} from '../core.js';

const modes=['sort','most','read','diff','sum','fill','bar','bars','double','make',
 'scale','hidden','match','repair','half','move','restore','even','convert','compare'];
const spec=(lv,st)=>({lv,st,mode:modes[lv-1],legacy:legacyLevel(lv)});
const all=[0,1,2,3],build=['sort','fill','make','repair','restore'];
const equal=(a,b)=>a.join()===b.join();
const tally=(pool,n)=>seq(n,i=>pool.filter(v=>v===i).length);
// 実物・表示された目盛り・合計から答えを復元。編集問題では各行の個数がすべて決まる。
export function solve(t){
 const {mode,counts,unit,units,a,b,pool,total,other}=t,n=counts.length;
 const data=units.map(v=>v*unit);
 if(mode==='sort'||mode==='make'||mode==='repair')return tally(pool,n);
 if(mode==='fill'){data[a]=pool.length;return data}
 if(mode==='hidden'||mode==='restore'){
  data[a]=total-sum(data.filter((_,i)=>i!==a));
  return mode==='restore'?data:data[a]
 }
 if(mode==='most'||mode==='match'){
  const v=mode==='match'?t.matchValue:(t.least?Math.min(...data):Math.max(...data));
  return data.filter(x=>x===v).length===1?data.indexOf(v):null
 }
 if(mode==='move')return Math.abs(data[a]-1-(data[b]+1));
 if(mode==='even')return sum(data)%2===0;
 if(mode==='compare')return Math.sign(data[a]-5*other[a]);
 if(mode==='convert')return data[a]/t.to;
 if(t.ask==='diff')return Math.abs(data[a]-data[b]);
 return t.ask==='sum'?sum(data):data[a]
}
function candidate({lv,st,mode},safe){
 const n=[16,18].includes(lv)?2:2+Math.floor((st-1)/2),ids=shuffle(all).slice(0,n);
 const [a,b]=shuffle(range(0,n-1)),cap=lv===1?Math.min(6,st+3):st+3+(lv>7?1:0);
 const unit=lv===20?2:lv===11||lv===19?pick([2,5]):lv===9||lv===15?2:1;
 const counts=shuffle(range(1,cap)).slice(0,n).map(k=>k*unit);
 if(lv===15)counts[a]--;
 if(lv===16||lv===18){
  counts[b]=pick(range(1,st+1));counts[a]=counts[b]+pick([2,3,4])
 }
 if(lv===19)counts[a]=10*pick(range(1,st<3?1:2));
 const units=counts.map(k=>k/unit),total=sum(counts);
 const ask=lv===8?pick(['diff','sum']):mode;
 const t={lv,st,mode,ask,ids,counts,unit,units,a,b,total,least:pick([true,false]),color:pick(range(0,5))};
 if(lv===13){t.order=shuffle(range(0,n-1));t.matchValue=counts[a]}
 if(lv===19)t.to=unit===2?5:2;
 if(lv===20){
  t.other=seq(n,()=>pick(range(1,cap)));
  // 棒の高さだけで判断すると逆か同点になる組を含める。
  const k=pick(range(2,Math.min(4,st+1)));
  t.other[a]=k;units[a]=pick([2*k,2*k+1,Math.ceil(2.5*k),Math.ceil(2.5*k)+1]);
  counts[a]=units[a]*2;t.total=sum(counts)
 }
 if(lv===12||lv===17)units[a]=null;
 if(build.includes(mode)){
  t.edit=seq(n,i=>![6,17].includes(lv)||i===a);
  t.pool=shuffle(counts.flatMap((k,i)=>t.edit[i]&&lv!==17?Array(k).fill(i):[]));
  t.board=counts.map((k,i)=>t.edit[i]?0:k);
  if(lv===14){t.board=counts.slice();t.board[a]+=counts[a]===1?1:pick([-1,1])}
  t.used=[];
  if(!equal(solve(t),counts)||equal(t.board,counts)||Math.max(...counts)>10)return;
  return t
 }
 const answer=solve(t);
 if(answer===null||typeof answer==='number'&&!Number.isInteger(answer))return;
 if(lv===2||lv===13)t.options=range(0,n-1);
 else if(lv===18)t.options=[true,false];
 else if(lv===20)t.options=[1,0,-1];
 else{
  const near=[1,-1,2,-2,3,-3].map(d=>answer+d).filter(v=>v>=0);
  t.options=shuffle([answer,...(safe?near:shuffle(near.slice(0,4))).slice(0,1+Math.floor(st/2))])
 }
 if(t.options.filter(v=>v===answer).length!==1)return;
 t.correct=t.options.indexOf(answer);
 return t
}
function generate(cfg){
 for(let i=0;i<=10;i++){
  const task=candidate(cfg,i===10);
  if(task)return task
 }
 throw Error('グラフの答えが一意に決まりません')
}

const names=['りんご','みかん','すいか','ぶどう'],green='#247345',gold='#ffb300';
function fruit(id,s=1,half=false){
 const grapes=line('M0-15Q-6-42 18-46','#41873d',8)+
  [[-23,-20],[0,-20],[23,-20],[-12,3],[12,3],[0,26]].map(([x,y])=>
   dot(x,y,16,'#9864db','#693895',3)+dot(x-5,y-6,4,'#e8d6ff')).join('');
 const f=[()=>apple(0,true),()=>orange(0,true),watermelon,()=>grapes][id]();
 return g(0,0,half?'<svg x="-53" y="-55" width="53" height="110" viewBox="-53 -55 53 110" overflow="hidden">'+f+'</svg>'+line('M0-39V42',green,3):f,s)
}
const btn=(k,i,art,label)=>action('graph-'+k+'-'+i,art,label);
function title(t){
 const {mode,ids,a,b,ask}=t,x=names[ids[a]],y=names[ids[b]];
 if(ask==='diff')return x+'と '+y+'の ちがいは いくつ？';
 if(ask==='sum')return 'ぜんぶで いくつ？';
 return ({sort:'くだものを タッチして ならべよう',most:'いちばん '+(t.least?'すくない':'おおい')+'のは？',
  fill:x+'を かぞえて ならべよう',make:'かぞえて グラフを つくろう',repair:'まちがった ところを なおそう',
  restore:'かくれた れつを もどそう',hidden:'かくれた '+x+'は いくつ？',match:'みぎの ？ は どの くだもの？',
  move:x+'を １こ '+y+'に かえると さは いくつ？',
  even:'わけなおして ふたつを おなじ かずに できる？',
  convert:'え １つが '+t.to+'こ なら '+x+'の えは いくつ？',
  compare:x+'が おおいのは どっち？'})[mode]||x+'は いくつ？'
}
function bars(t,data,unit,x,w,order=t.ids.map((_,i)=>i)){
 const rows=Math.max(4,...data.map(v=>v||0)),dy=Math.min(68,333/rows),dx=(w-74)/order.length;
 const base=528,left=x-w/2+57;
 let art=box(x-w/2,154,w,448,27,'#ffffffbb');
 for(let j=0;j<=rows;j++){
  const y=base-j*dy;
  art+=words(left-25,y,j*unit,22,'#456578')+line('M'+left+' '+y+'h'+(w-72),j?'#cce2df':'#886354',j?2:5)
 }
 return art+order.map((i,j)=>{
  const cx=left+(j+.5)*dx,bw=Math.min(115,dx*.7),hide=t.lv===13&&i===t.a;
  const tiles=data[i]===null?box(-bw/2,-236,bw,232,14,'#fff4cc',gold,4,'stroke-dasharray="8 9"')+words(0,-114,'？',42):
   repeat(data[i],k=>g(0,-dy*(k+.5),box(-bw/2,-dy/2+2,bw,dy-4,7,'#7fc8f8','#3a7ca5',2.4)+
    (t.lv===7?'<g class="graphTile">'+fruit(t.ids[i],dy/120)+'</g>':'')));
  return g(cx,base,tiles+g(0,38,hide?words(0,0,'？',41,green):fruit(t.ids[i],.54)))
 }).join('')
}
function rows(t,x,y,width,h){
 const {ids,units,board,edit,mode}=t;
 const step=Math.min((width-144)/Math.max(6,...(board? [10]:units)),86,h*.78);
 return ids.map((id,i)=>{
  const cy=y+(i-(ids.length-1)/2)*h,can=edit?.[i]&&mode!=='sort',v=(board||units)[i];
  const rx=x-width/2;
  const items=repeat(Math.ceil(v),j=>{
   const f=fruit(id,step/104,j+1>v);
   const px=rx+96+(j+.5)*step;
   const fly=t.fly?.row===i&&j===v-1?'<g class="graphFly" data-x="'+(t.fly.x-px)+'" data-y="'+(t.fly.y-cy)+'">'+f+'</g>':f;
   return g(px,cy,fly)
  });
  const row=box(rx,cy-h*.43,width,h*.86,20,'#ffffffdb',can?gold:'#b3dbc3',can?4:2)+
   g(rx+43,cy,fruit(id,.57))+line('M'+(rx+85)+' '+(cy-h*.32)+'v'+(h*.64),'#bddfcc',3)+items;
  if(can)return btn('add',i,row+words(rx+width-28,cy,'＋',34,green),names[id]+'を たす')+
   btn('sub',i,keyCap(rx+width+59,cy,80,74,words(0,0,'−',42,green),false,'white','#78b592'),names[id]+'を へらす');
  if(mode==='most')return btn('pick',i,group(t.hint===i?'zuRetry':'',row),names[id]);
  return row
 }).join('')
}
function spot(t,i){
 const cols=10,rows=Math.ceil(t.pool.length/cols);
 return [590+(i%cols-(Math.min(cols,t.pool.length-Math.floor(i/cols)*cols)-1)/2)*96,
  239+(Math.floor(i/cols)-(rows-1)/2)*Math.min(83,178/rows)+(i%3-1)*6]
}
function draw(t){
 const {lv,ids,mode,options,a}=t;
 let art=words(590,105,title(t),35,green);
 if(t.board){
  const sort=lv===1;
  if(lv===17)art+=words(590,209,'ぜんぶで '+t.total+'こ',39,green);
  else art+=box(69,147,1042,190,36,'#fffce4','#d7e9b2',3)+t.pool.map((v,i)=>{
   if(t.used.includes(i))return '';
   const f=fruit(ids[v],Math.min(.69,1.64/Math.ceil(t.pool.length/10)));
   return g(...spot(t,i),sort?btn('sort',i,box(-42,-38,84,76,20,'transparent')+f,names[ids[v]]):f)
  }).join('');
  art+=rows(t,sort?590:536,sort?565:513,955,sort?104:86);
  if(!sort)art+=btn('check',0,group(t.hint===0?'zuRetry':'',keyCap(590,748,288,86,words(0,0,'できた！',35,green),false,'white',gold)),'できた');
  return art
 }
 if(lv===13)art+=rows(t,309,378,530,101)+bars(t,t.units,1,868,526,t.order);
 else if(lv===20)art+=bars(t,t.units,2,307,536)+bars(t,t.other,5,873,536)+
  words(307,632,'Ａ',30,green)+words(873,632,'Ｂ',30,green);
 else if([7,8,11,12].includes(lv)){
  art+=bars(t,t.units,t.unit,590,888);
  if(lv===12)art+=words(590,636,'ぜんぶで '+t.total+'こ',31,green)
 }else{
  if(t.unit>1)art+=g(446,168,fruit(ids[a],.48))+words(570,168,'１つ ＝ '+t.unit+'こ',27,green)+
   (lv===15?g(737,168,fruit(ids[a],.48,true))+words(810,168,'＝ １こ',26,green):'');
  art+=rows(t,590,t.unit>1?418:382,949,t.unit>1?102:115)
 }
 return art+options.map((v,i)=>{
  const icon=lv===2||lv===13,txt=icon?names[ids[v]]:lv===18?v?'できる':'できない':lv===20?['Ｂ','おなじ','Ａ'][v+1]:String(v);
  return btn('pick',i,group(t.hint===i?'zuRetry':'',keyCap(590+235*(i-(options.length-1)/2),716,204,107,
   icon?fruit(ids[v],.83):words(0,0,txt,txt.length>3?33:44,green),false,locked&&i===t.correct?'#fff2aa':'white',gold)),txt)
 }).join('')
}
function afterDraw(){
 const fly=document.querySelector('.graphFly:not([data-seen])');
 if(fly)fly.dataset.seen=1;
 if(fly)fly.animate([{transform:'translate('+fly.dataset.x+'px,'+fly.dataset.y+'px)'},{transform:'none'}],{duration:390,easing:'ease-out'});
 if(q)delete q.fly;
 for(const el of document.querySelectorAll('.graphTile:not([data-seen])')){
  el.dataset.seen='1';el.animate([{opacity:1},{opacity:0}],{duration:850,delay:360,fill:'forwards'})
 }
}
function answer(k,i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(k==='pick')return i===q.correct?win():wrong(i);
 if(k==='check')return equal(q.board,q.counts)?win():wrong(0);
 if(k==='sort'&&!q.used.includes(i)){
  const row=q.pool[i],[x,y]=spot(q,i);
  q.used.push(i);q.board[row]++;q.fly={x,y,row};
  if(equal(q.board,q.counts))return win()
 }else if(q.edit[i]&&(k==='add'||k==='sub'))q.board[i]=Math.min(10,Math.max(0,q.board[i]+(k==='add'?1:-1)));
 nextMove()
}
function preview(){
 return g(-460,-42,bars({ids:[0,1,2]},[3,5,2],1,590,463),.78)
}
function bridge(t){
 if(!Array.isArray(t?.ids)||!t.ids.length||!t.ids.every(id=>names[id]))return '';
 const {ids,lv,board,unit,counts,units}=t,n=ids.length;
 const valid=a=>Array.isArray(a)&&a.length===n&&a.every(v=>v>0&&Number.isFinite(v));
 if(!valid(counts)||!Array.isArray(units)||units.length!==n||!unit||board&&(!valid(board)||!equal(board,counts)))return '';
 const star=box(-27,-27,54,54,0,'#ed8627',null,0,'class="bridgeStar"')+
  box(-22,-22,44,44,0,'#ffdf38',null,0,'class="bridgeStar"')+dot(-4,-4,4,'#fff8bc');
 const light=(x,y,i)=>g(x,y,group('bridgeFlash',star,`style="--delay:${780+i*40}ms"`));
 function columns(data,k,x,w,order=seq(n,i=>i)){
  const dy=Math.min(68,333/Math.max(4,...data));
  // bars の基線から下の果物ラベルまでが棒本体。目盛りの数と伏せ札だけを外す。
  let j=0;
  return bars({...t,a:-1},data,k,x,w,order).replace(/<text\b[^>]*>[^<]*<\/text>/g,'')
   .replace(/(<g transform="translate\([\d.]+ 528\)[^>]*>)(<g .*?)(?=<g transform="translate\(0 38\))/g,(_,base,tiles)=>{
    const i=order[j],top=-dy*data[i],delay=j*125;
    const bar=group('bridgeBar',tiles,`style="--delay:${delay}ms"`);
    const cap=g(0,top-28,group('bridgePop',fruit(ids[i],.58),`style="--delay:${delay+445}ms"`));
    return base+bar+cap+light(0,top-82,j++)
   })
 }
 function pictures(x,y,width,h){
  const values=board||units,step=Math.min((width-144)/Math.max(6,...(board?[10]:units)),86,h*.78);
  let art=rows({...t,edit:null,mode:'',fly:null},x,y,width,h);
  values.forEach((v,i)=>{
   const cy=y+(i-(n-1)/2)*h,len=Math.ceil(v);
   for(let j=0;j<len;j++){
    const px=x-width/2+96+(j+.5)*step,face=fruit(ids[i],step/104,j+1>v);
    const delay=Math.round(i*105+490*j/Math.max(1,len-1));
    art=art.replace(g(px,cy,face),g(px,cy,group('bridgePop',face,`style="--delay:${delay}ms"`)))
   }
   art+=light(x-width/2+96+len*step+20,cy,i)
  });
  return art
 }
 let art;
 if(board)art=pictures(lv===1?590:536,lv===1?565:513,955,lv===1?104:86);
 else if(lv===13){
  if(!Array.isArray(t.order)||t.order.length!==n||!t.order.every(i=>ids[i]!=null))return '';
  art=pictures(309,378,530,101)+columns(units,1,868,526,t.order)
 }else if(lv===20){
  if(!valid(t.other))return '';
  art=columns(units,2,307,536)+columns(t.other,5,873,536)
 }else if([7,8,11,12].includes(lv))art=columns(units.map((v,i)=>v??counts[i]/unit),unit,590,888);
 else art=pictures(590,unit>1?418:382,949,unit>1?102:115);
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+art)
}
registerType('graph',{
 title:'グラフ よみとり',name:'グラフ読み取り',field:'#e8f7e4',bar:green,preview,spec,generate,draw,bridge,afterDraw,answer,
 action:act=>{if(!act.startsWith('graph-'))return false;const [,k,i]=act.split('-');answer(k,+i);return true},
 hint:(t,i)=>i,describe:t=>({part:'gem',number:t.ids.length,color:t.color})
});
