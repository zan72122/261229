import {registerType,legacyLevel,seq,range,sum,g,box,line,words,group,keyCap,action,
 q,locked,state,wrong,win} from '../core.js';

// core の場面抽選と同じく、追加分は既存の出題乱数列から独立させる。5型で共用。
const pool=new Uint32Array(128);
let left=0;
export function random(){
 if(!left){crypto.getRandomValues(pool);left=pool.length}
 return pool[--left]/4294967296
}
export const pick=a=>a[Math.floor(random()*a.length)];
export function shuffle(a){
 const out=a.slice();
 for(let i=out.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));
  [out[i],out[j]]=[out[j],out[i]]
 }
 return out
}

const modes=['half','equal','quarter','third','compare','several','match','halfAgain','halves','infer',
 'unequal','fine','rest','redivide','different','invariant','restore','portion','join','pair'];
const spec=(lv,st)=>({lv,st,mode:modes[lv-1],legacy:legacyLevel(lv)});
const bar=(whole,parts=1,shaded=1,shift=0)=>({whole,parts,shaded,shift});
// shift は不等分の境界のずれ。L2,11 だけで使い、等分数からの計算には混ぜない。
export const amount=b=>b.whole*b.shaded/b.parts;
const lengths=b=>seq(b.parts,i=>b.whole/b.parts+(i===0?b.shift:i===1?-b.shift:0));
const unique=a=>new Set(a).size===a.length;
export function solve(t){
 const {lv,options,ref,pieces}=t;
 const values=options.map(b=>lv===20?sum(b.map(amount)):lv===10?amount(ref)*b.parts:
  b.shift?lengths(b)[0]:amount(b));
 if(!unique(values))return [];
 const goal=[5,9,10,15,18].includes(lv)?(t.less?Math.min(...values):Math.max(...values)):
  [7,14,16].includes(lv)?amount(ref):lv===13?ref.whole-amount(ref):
  lv===17?amount(ref)*t.copies:lv===19?sum(pieces):t.divide?t.whole*t.take/t.divide:null;
 return options.flatMap((b,i)=>{
  const ok=lv===20?b[0].whole===amount(ref)*2&&b[1].whole===amount(ref)*3:
   lv===2||lv===11?lengths(b).every(w=>w===lengths(b)[0])===(lv===2):values[i]===goal;
  return ok?[i]:[]
 })
}
function candidate(cfg,safe){
 const {lv,st}=cfg,w=24*pick([6+st,7+st]),gap=54-st*7,n=safe?2:st<3?2:3;
 const t={...cfg,whole:w,less:pick([true,false]),color:pick(range(0,5))};
 let options;
 if([1,3,4,6,8,12].includes(lv)){
  const d=lv===1?2:lv===4?3:lv===12?pick(st<3?[6]:[6,8]):4;
  const k=lv===6?pick([2,3]):lv===12?pick(range(1,d-1)):1;
  t.divide=d;t.take=k;
  const choices=lv===1?[bar(w,4,st<3?3:1),bar(w,3,2)]:
   range(1,d).filter(v=>v!==k).map(v=>bar(w,d,v));
  if(lv===3||lv===4)choices.unshift(bar(w,lv===3?3:4));
  const others=shuffle(choices).sort((a,b)=>(st<3?-1:1)*(Math.abs(amount(a)-w*k/d)-Math.abs(amount(b)-w*k/d)));
  options=[bar(w,d,k),...others.slice(0,n-1)]
 }else if(lv===2||lv===11){
  const d=lv===2?2:st<3?3:4,offset=Math.round(w/d*(.58-.065*st))*pick([1,-1]);
  options=[bar(w,d),bar(w,d,1,offset)];
  if(n===3)options.push(lv===2?bar(w,d,1,-offset):bar(w+48,d))
 }else if(lv===5)options=[bar(w,2),bar(w,4)];
 else if([7,14,16].includes(lv)){
  const [d,k,p]=lv===7?[2,1,4]:lv===14?pick([[2,1,4],[3,1,6],[2,1,6]]):
   pick([[4,3,8],[3,2,6],[4,1,8],[6,3,8]]);
  t.ref=bar(w,d,k);
  const a=k*p/d;
  const other=shuffle(range(1,p).filter(x=>x!==a)).sort((x,y)=>(st<3?-1:1)*(Math.abs(x-a)-Math.abs(y-a)));
  options=[a,...other.slice(0,n-1)].map(v=>bar(w,p,v))
 }else if(lv===9)options=[bar(w,2),bar(w-gap*2,2)];
 else if(lv===10){
  t.ref=bar(64-st*3);options=[2,st<4?4:3].map(d=>bar(t.ref.whole*d,d,d))
 }else if(lv===13){
  const d=st<3?4:pick([6,8]),k=pick(range(1,d-1));t.ref=bar(w,d,k);
  options=[d-k,...shuffle(range(1,d).filter(v=>v!==d-k)).slice(0,n-1)].map(v=>bar(w,d,v))
 }else if(lv===15||lv===18){
  const [d,p]=lv===15?[4,2]:pick([[6,4],[4,3],[8,6],[6,3]]);
  const small=Math.round(w/d+pick([-1,1])*Math.min(16-st*2,Math.floor(w/d/2)));
  options=[bar(w,d),bar(p*small,p)];
  if(options[1].whole>=w)options[1].whole=p*(w/d-Math.min(16-st*2,Math.floor(w/d/2)))
 }else if(lv===17||lv===19){
  t.copies=st+1;
  if(lv===17)t.ref=bar(Math.floor(w/t.copies));
  else t.pieces=seq(t.copies,()=>pick([32,40,48,56]));
  const total=lv===17?t.copies*amount(t.ref):sum(t.pieces);
  options=[total,...shuffle([total+gap,total-gap]).slice(0,n-1)].map(v=>bar(v))
 }else{
  const a=pick([48,54,60]),delta=32-st*4;t.ref=bar(a);
  options=[[2*a,3*a],[2*a,3*a-delta],[2*a+delta,3*a]].slice(0,n).map(pair=>pair.map(v=>bar(v)))
 }
 t.options=shuffle(options);
 const answers=solve(t);
 if(answers.length===1){t.correct=answers[0];return t}
}
function generate(cfg){
 for(let i=0;i<6;i++){
  const t=candidate(cfg,false);
  if(t)return t
 }
 return candidate(cfg,true)
}

const brown='#813e29',gold='#edaa41';
function chocolate(b,x,y,scale,h){
 const widths=lengths(b);let pos=0;
 const art=widths.map((w,i)=>{
  const a=w*scale,on=i<b.shaded;
  const tile=box(pos,-h/2,a,h,6,on?'#f78248':'#fff0cd',brown,2.8)+
   box(pos+6,-h/2+6,a-12,h-12,5,on?'#ffac65':'#fffcf1',on?'#dc602c':'#e1c291',2)+
   line('M'+(pos+10)+' '+(10-h/2)+'h'+Math.max(1,a-20),'#ffffffab',3);
  pos+=a;return tile
 }).join('');
 return g(x,y,art)
}
function prompt(t){
 const cmp=t.less?'すくない':'おおい';
 return ['','はんぶんが オレンジいろ なのは？','おなじ おおきさに わけたのは？',
 '４つに わけた １つぶんは？','３つに わけた １つぶんは？','オレンジが '+cmp+'のは？',
 '４つに わけた '+t.take+'つぶんは？','みほんと おなじ りょうは？','はんぶんの はんぶんは？',
 'どちらも はんぶん。オレンジが '+cmp+'のは？','もとの チョコが '+(t.less?'ちいさい':'おおきい')+'のは？',
 'おなじ おおきさに わかれて いないのは？',t.divide+'こに わけた '+t.take+'こぶんは？',
 'オレンジを たべたら のこりは どれだけ？','きりかたが ちがっても おなじ りょうは？',
 'オレンジが '+cmp+'のは？','みほんと おなじ りょうは？','これを '+t.copies+'こ つなぐと？',
 'ひときれが '+cmp+'のは？','ぜんぶ つなぐと どの ながさ？',
 'みほんを ２こで ひだり、３こで みぎに なるのは？'][t.lv]
}
function draw(t){
 const {lv,st,ref,options,pieces}=t,n=options.length,has=ref||pieces,top=has?301:168;
 const dy=(785-top)/n,scale=lv===20?2:lv===19?1.9:2.2;
 const left=217;
 let art=words(590,107,prompt(t),lv===20?30:36,brown);
 if(has){
  art+=box(72,154,1036,119,28,'#ffebbf')+words(146,213,lv===13?'いま':lv===19?'ぜんぶ':'みほん',25,brown);
  if(pieces){
   let x=left;
   for(const v of pieces){art+=chocolate(bar(v),x,213,scale,68);x+=v*scale+15}
  }else art+=chocolate(ref,left,213,scale,68)
 }
 return art+options.map((b,i)=>{
  const y=top+dy*(i+.5),h=has?68:Math.min(104,dy*.49),ok=locked&&i===t.correct;
  let a=words(143,y,['Ａ','Ｂ','Ｃ'][i],32,brown);
  if(lv===20)a+=chocolate(b[0],245,y,scale,h)+chocolate(b[1],625,y,scale,h);
  else if(lv===10)a+=chocolate(ref,left,y,scale,h)+words(690,y,'これが '+b.parts+'こで ぜんぶ',33,brown);
  else a+=chocolate(b,left,y,scale,h);
  if(ok&&[7,14,16].includes(lv)){
   a+=group('fracLayer',box(left,y-h/2,amount(ref)*scale,h,6,'#ffc54855','#18835c',6),
    'data-offset="'+(213-y)+'"')
  }
  return action('frac-'+i,group(t.hint===i?'zuRetry':'',
   keyCap(590,y,1036,dy-30,g(-590,-y,a),false,ok?'#e1ffd9':'white',ok?'#41865c':gold)),(i+1)+'ばん')
 }).join('')
}
function afterDraw(){
 const el=document.querySelector('.fracLayer');
 if(el)el.animate([{transform:'translateY('+el.dataset.offset+'px)'},{transform:'none'}],{duration:560,easing:'ease-out'})
}
function answer(i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 return i===q.correct?win():wrong(i)
}
function preview(){
 return chocolate(bar(240,2),-156,140,1.3,91)+chocolate(bar(240,4,2),-156,266,1.3,91)
}
function bridge(t){
 if(!Array.isArray(t?.options)||!t.options[t.correct])return '';
 const {lv,ref,pieces,options,correct}=t,has=ref||pieces,top=has?301:168,n=options.length;
 const valid=b=>b?.whole>0&&Number.isInteger(b.parts)&&b.parts>0&&b.shaded>0&&Number.isFinite(b.shift);
 if(!options.every(b=>lv===20?Array.isArray(b)&&b.length===2&&b.every(valid):valid(b))||
  ref&&!valid(ref)||pieces&&(!Array.isArray(pieces)||!pieces.length||!pieces.every(v=>v>0)))return '';
 const dy=(785-top)/n,scale=lv===20?2:lv===19?1.9:2.2,left=217,h=has?68:Math.min(104,dy*.49);
 const star=box(-39,-39,78,78,0,'#ed8627',null,0,'class="bridgeStar"')+
  box(-32,-32,64,64,0,'#ffdf38',null,0,'class="bridgeStar"');
 function growBar(b,x,y,delay,chosen=false){
  const style=`style="--delay:${delay}ms"`;
  const layer=chosen&&[7,14,16].includes(lv)&&ref?
   box(x,y-h/2,amount(ref)*scale,h,6,'#ffc54855','#18835c',6):'';
  const strip=group('bridgeLength',chocolate(b,x,y,scale,h)+layer,style);
  if(!chosen)return strip;
  // 不等分でも、実際のオレンジ部分の端に星を置く。
  const w=sum(lengths(b).slice(0,b.shaded))*scale;
  const flash=group('bridgeRay bridgeGlow',group('bridgeGrow',star),'style="--delay:.84s"');
  return strip+g(x+w,y-h/2,flash)
 }
 let art='';
 if(has){
  art+=box(72,154,1036,119,28,'#ffebbf');
  if(pieces){
   let x=left;
   pieces.forEach((v,i)=>{art+=growBar(bar(v),x,213,i*65);x+=v*scale+15})
  }else art+=growBar(ref,left,213,0)
 }
 art+=options.map((b,i)=>{
  const y=top+dy*(i+.5),chosen=i===correct,delay=(has?175:0)+120*i;
  // 元の長さを問う問題も、見本の個数を文字で示さず、その個数ぶん伸ばす。
  const bars=lv===20?growBar(b[0],245,y,delay,chosen)+growBar(b[1],625,y,delay+95,chosen):
   growBar(b,left,y,delay,chosen);
  if(!chosen)return group('',bars,'opacity=".68"');
  return keyCap(590,y,1036,dy-30,g(-590,-y,bars),false,'#e1ffd9','#41865c')
 }).join('');
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+art)
}
registerType('frac',{
 title:'ぶんすう',name:'分数',field:'#fff4dd',bar:brown,preview,spec,generate,draw,bridge,afterDraw,answer,
 action:a=>{if(!a.startsWith('frac-'))return false;answer(+a.slice(5));return true},
 hint:(t,i)=>i,describe:t=>({part:'gem',number:t.lv===19?t.pieces.length:t.options[t.correct].shaded||2,color:t.color})
});
