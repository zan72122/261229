import {registerType,seq,repeat,pick,shuffle,q,locked,state,wrong,win,nextMove,action,
 g,group,words,box,dot,line,question,keyCap} from '../core.js';

const week=['🐰','🐻','🐱','🐶','🐦','🐵','🦊'];
const day=i=>(i%7+7)%7;
const gold='#e3b959',orange='#ff7b2e',cream='#ffeec2';
// 絵文字フォントに依存せず、個数を小さいカードでも読めるようにする。
const sunArt=repeat(8,i=>g(0,0,line('M0 -35V-46','#ec8d16',8),1,i*45))+
 dot(0,0,26,'#ffcf34','#e98912',5)+dot(-8,-9,6,'#fff5bc');
const sun=(x,y,size)=>g(x,y,sunArt,size/100);
function spec(lv,st){
 const form=[5,13,17,18].includes(lv)?'until':[8,9,11,12,14,19].includes(lv)?'grid':'after';
 return {lv,st,form}
}
function options(answer,days,st){
 const sign=pick([1,-1]),delta=st<3?3:st<5?2:1;
 const near=days?[answer-1,answer+delta,answer+1,answer+2].filter(x=>x>0):
  [day(answer-sign),day(answer+sign*delta)];
 return shuffle([answer,...new Set(near)].slice(0,3))
}
function make({lv,st,form},fixed){
 const rand=a=>fixed?a[0]:pick(a);
 const offset=rand([0,1,2,3,4,5,6]);
 const t={lv,st,form,week:seq(7,i=>week[day(i+offset)]),today:0,hidden:[],rows:0,back:0,keys:[]};
 const s=st-1;
 let d=1;
 if(lv===2)d=2+s;
 if(lv===3)d=7;
 if(lv>=4)t.today=rand([2,3,4,5,1]);
 if(lv===4)d=3+s+rand([1,2]);
 if(lv===5)d=7;
 if(lv===6){t.today+=7;d=-(s<2?1:2)}
 if(lv===7)d=8+s+rand([0,1,2]);
 if(lv===8){t.rows=3;d=3+s}
 if(lv===9){t.rows=3;d=s<2?7:14}
 if(lv===10)d=15+s*2+rand([0,1,2]);
 if(lv===11){
  // 月末を含む最後の二週と、次の月の最初の二週。切れ目の週は列を揃える。
  t.rows=3;t.split=8+rand([0,1,2,3,4,5]);
  t.today=t.split-1-s;d=s+2+rand([0,1,2])
 }
 if(lv===12){t.rows=3;d=7+s+rand([1,2])}
 if(lv===13){t.rows=3;d=4+s*2;t.events=[t.today,t.today+d]}
 if(lv===14){t.rows=3;d=6+s+rand([2,3]);t.events=[t.today+d]}
 if(lv===15){t.today+=7;t.back=2+s;d=rand([1,2,3,4]);t.forward=t.back+d}
 if(lv===16)d=(s+2)*7+rand([1,2,3,4,5,6]);
 if(lv===17)d=rand([1,2])+s;
 if(lv===18){t.rows=4;d=9+2*s+rand([0,1])}
 if(lv===19){t.rows=4;d=9+s}
 if(lv===20)d=(7+2*s)*7+rand([1,2,3,4,5,6]);
 t.days=d;t.target=t.today+d;t.animal=day(t.target);
 if(form==='grid'){
  t.keys=[t.target];
  if(lv===19){
   const other=seq(7,i=>14+i).filter(i=>day(i)!==t.animal&&i!==t.today);
   t.keys.push(...(fixed?other:shuffle(other)).slice(0,2+Math.floor(s/2)))
  }
  t.hidden=t.keys.slice();
  if([12,14].includes(lv)){
   const holes=seq(7,i=>i+7).filter(i=>!t.keys.includes(i)&&i!==t.today);
   t.hidden.push(...(fixed?holes:shuffle(holes)).slice(0,1+s))
  }
 }
 t.answer=form==='until'?d:t.animal;
 t.choices=options(t.answer,form==='until',st);
 t.rest=t.keys.slice(1).map(i=>options(day(i),false,st));
 if(lv===18)t.hidden=t.choices.map(k=>t.today+k);
 t.color=rand([0,1,2,3,4,5]);
 return t
}
// 表の全ての伏せマスを縦と横で独立に検算。月をまたいでも絶対位置は連続。
export function verify(t){
 const visible=seq(t.rows*7,i=>i).filter(i=>!t.hidden.includes(i));
 for(const i of t.hidden){
  if(i<0||i>=7*t.rows||i===t.today)return false;
  const column=visible.filter(j=>day(j)===day(i)).map(j=>t.week[day(j)]);
  const across=visible.filter(j=>Math.floor(j/7)===Math.floor(i/7)).map(j=>{
   const animal=t.week[day(j)];
   return week[day(week.indexOf(animal)+i-j)]
  });
  if(!column.length||!across.length||[...column,...across].some(a=>a!==t.week[day(i)]))return false
 }
 const match=v=>{
  if(t.form!=='until')return v===day(t.today+t.days);
  if(t.lv===13)return v===t.events[1]-t.events[0];
  return day(t.today+v)===t.animal&&(t.lv===18||v>0&&v<=7)
 };
 return t.rest.every((a,k)=>new Set(a).size===3&&a.filter(v=>v===day(t.keys[k+1])).length===1)&&
  new Set(t.week).size===7&&new Set(t.choices).size===3&&
  t.choices.filter(match).length===1&&match(t.answer)&&t.choices.includes(t.answer)
}
function generate(cfg){
 for(let i=0;i<=12;i++){
  const t=make(cfg,i===12);
  if(verify(t))return t
 }
 throw Error('カレンダーの手がかりを確認してください')
}
function answer(i){
 if(locked)return;
 state.session.touched=true;
 if(q.choices[i]!==q.answer)return wrong(i);
 q.hint=null;
 if(q.keys.length>1){
  q.hidden=q.hidden.filter(j=>j!==q.target);
  q.keys.shift();q.target=q.keys[0];q.days=q.target-q.today;
  q.answer=q.animal=day(q.target);q.choices=q.rest.shift();
  return nextMove()
 }
 win()
}
// 太陽は七つで一まとまり。大きい日数でも一つずつ指で数えられる。
function suns(n,w,h,grouped=true){
 const cols=Math.min(7,n),rows=Math.ceil(n/7);
 const gap=Math.min(54,w/cols,h/rows);
 return repeat(rows,r=>{
  const len=Math.min(7,n-7*r);
  return g(0,(r-(rows-1)/2)*gap,(grouped&&len===7?box(-gap*3.5,-gap*.48,gap*7,gap*.96,18,'#ffedb4'):'')+
   repeat(len,i=>sun((i-(len-1)/2)*gap,0,gap*.76)))
 })
}
function bundles(days){
 const groups=Math.ceil(days/7),cols=Math.min(groups,4),rows=Math.ceil(groups/cols);
 return repeat(groups,i=>{
  const r=Math.floor(i/cols),k=Math.min(7,days-i*7);
  return g(590+(i%cols-(Math.min(cols,groups-r*cols)-1)/2)*260,237+(r-(rows-1)/2)*62,
   box(-124,-25,248,50,19,k===7?'#fff0c4':'white',k===7?gold:orange,3)+suns(k,235,44,false))
 })
}
function ribbon(t){
 const {lv,st,today}=t;
 const n=lv<=4?Math.max(8,t.target+1,13-st):lv===7?21:lv===6||lv===15?14:lv===5||lv===17?14:7;
 const d=Math.min(133,1078/n),y=lv===20||lv===16?466:400;
 const strip=repeat(n,i=>{
  const x=590+(i-(n-1)/2)*d;
  const isToday=i===today;
  const glow=lv<=5&&i>today&&i<=today+Math.min(5-st,Math.abs(t.days)-1);
  return g(x,y,box(3-d/2,-56,d-6,112,Math.min(18,d*.2),i%2?'white':cream,glow?orange:gold,glow?5:2.5)+
   words(0,0,t.week[day(i)],Math.min(75,d*.65))+
   (isToday?dot(0,0,Math.min(d*.48,56),'none',orange,5)+sun(0,-81,38):''))
 });
 return strip+g(590,y+97,line('M-120 0H120m-15 -12l15 12 -15 12',gold,6),1,t.days<0?180:0)
}
function grid(t){
 const split=t.split!=null,rows=split?4:t.rows;
 const d=rows===4?105:127,h=rows===4?95:119;
 const show=(i,r)=>{
  const x=590+(day(i)-3)*d,y=350+(r-(rows-1)/2)*h+(split?(r>=2?14:-14):0);
  const today=i===t.today,isTarget=i===t.target,closed=t.hidden.includes(i)&&!(locked&&isTarget);
  const active=closed&&(t.lv===18||isTarget),event=t.events?.includes(i);
  const mark=event?(t.lv===13&&today?'🎂':'🎁'):'';
  const highlight=t.lv===9&&day(i)===t.animal&&t.st<=3;
  return g(x,y,box(4-d/2,4-h/2,d-8,h-8,14,highlight?'#fff7a1':r%2?'white':cream,active?orange:gold,active?5:2)+
   (closed?active?question(0,0,.68,'#db544c'):dot(0,0,9,'#e6bc69'):words(0,0,t.week[day(i)],h*.51))+
   (today?dot(0,0,h*.425,'none',orange,5)+sun(-d*.32,-h*.38,30):'')+
   (event?words(d*.33,-h*.33,mark,34):''))
 };
 let art=repeat(t.rows*7,i=>show(i,Math.floor(i/7)+(split&&i>=t.split?1:0)));
 if(split)art=g(0,0,box(201,132,778,216,24,'#ffebbf')+box(201,352,778,216,24,'#d9f2de')+
  words(137,236,'🌷',57)+words(137,456,'🌻',57))+art;
 return art
}
function prompt(t){
 const {lv,days,rows,week,animal}=t;
 if(lv===13)return words(590,109,'🎂　→　❓　→　🎁',40);
 if(lv===14)return words(590,109,'🎁　→　❓',42);
 if(lv===19)return words(590,103,'📅　→　❓',38);
 if(lv===18)return words(590,104,'どの ❓ が '+week[animal]+' ？',39);
 if(t.form==='until')return g(590,rows?104:182,words(0,0,week[day(t.today)]+'　→　❓　→　'+week[animal],rows?42:68)+
  (rows?'':words(0,82,'つぎは いつ？',32,'#9e6725')));
 if(rows)return g(590,106,suns(days,550,82));
 if(lv===15)return g(590,181,g(-233,-20,suns(t.back,329,116))+words(-233,73,'← もどる',30,'#388cbe')+
  words(0,0,'つぎに',26,'#996521')+g(233,-20,suns(t.forward,329,116))+words(233,73,'すすむ →',30,orange));
 if(lv>=16)return bundles(days);
 return g(590,180,suns(Math.abs(days),692,183)+words(days<0?-310:310,0,days<0?'←':'→',73,orange))
}
function draw(t){
 const until=t.form==='until';
 const keys=t.choices.map((v,i)=>{
  const art=until?suns(v,285,137):words(0,0,t.week[v],83);
  return g(590+(i-1)*354,701,action('calendar-'+i,group(t.hint===i?'zuRetry':'',
   keyCap(0,0,until?321:248,154,art,false,locked&&t.answer===v?'#ffef91':'white',gold)),until?v+'にち':t.week[v]))
 }).join('');
 return prompt(t)+(t.rows?grid(t):ribbon(t))+keys
}
function preview(){
 return g(-168,88,repeat(6,i=>g(56+i%3*112,56+Math.floor(i/3)*112,box(-53,-53,106,106,15,i%2?'white':cream,gold,4)+
  (i===4?question(0,0,.85,'#e85a4e'):words(0,0,week[i],64))))+sun(52,-25,50))
}
function bridge(t){
 if(!Array.isArray(t?.week)||t.week.length!==7||!t.week.every(a=>week.includes(a))||
  !Number.isInteger(t.target)||!Number.isInteger(t.st)||!Array.isArray(t.hidden))return '';
 // 正解したマスを開く。日数を選ぶ問題のほかの候補は、伏せマスの点だけ残す。
 const hidden=t.hidden.filter(i=>i!==t.target);
 const art=t.rows?grid({...t,hidden,lv:t.lv===18?0:t.lv}):ribbon(t);
 const shown=t.rows?seq(t.rows*7,i=>i).filter(i=>!hidden.includes(i)):seq(art.match(/<text\b/g).length,i=>i);
 // 一週間の帯を繰り返すときは、最後に見えている同じ曜日が到着点。
 const end=shown.includes(t.target)?t.target:shown.findLast(i=>day(i)===day(t.target));
 const star=box(-27,-27,54,54,0,'#e77e1c',null,0,'class="bridgeStar"')+
  box(-22,-22,44,44,0,'#ffdf36',null,0,'class="bridgeStar"')+dot(-4,-3,4,'#fff8bc');
 let j=0;
 const cells=art.replace(/<text\b[^>]*>([^<]*)<\/text>/g,(tag,animal)=>{
  if(!t.week.includes(animal))return tag;
  const i=shown[j++],size=Number(tag.match(/font-size="([^"]+)"/)[1]);
  const delay=Math.round(760*(t.days<0?shown.length-j:j-1)/(shown.length-1));
  const hop=group('bridgeHop',tag,`style="--delay:${delay}ms;--hop:-${size*.29}px"`);
  return hop+(i===end?g(-size*.54,size*.55,group('bridgeFlash',star),Math.min(1,size/67)):'')
 });
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+cells)
}
registerType('calendar',{
 title:'カレンダー',name:'カレンダー',field:'#fffaf0',bar:'#d98a2e',preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('calendar-'))return false;answer(+a.split('-')[1]);return true},
 hint:(t,i)=>i,describe:t=>({part:'gem',number:t.forward?t.forward+t.back:Math.abs(t.days),color:t.color})
});
