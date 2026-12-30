import {registerType,seq,repeat as all,pick,range,q,locked,state,wrong,win,nextMove,action,
 g as at,box,dot,oval,line,path,group,sky,sun,sum,shuffle,numeral,question,keyCap,starShape} from '../core.js';

// 種モックと同じ 1000×720 の座標で、共通バーの下に収める。
const frame=art=>at(590,56,at(-500,0,art),764/720);
const use=(id,x=0,y=0,s=1,more='')=>`<use href="#share-${id}" transform="translate(${x} ${y}) scale(${s})" ${more}/>`;
const grad=(id,...colors)=>`<linearGradient id="share-${id}" x2="0" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const sparkle=(x,y,s=1,c='#fff')=>use('gleam',x,y,s,`fill="${c}"`);
export function animal(i,joy=false){
  const [fur,edge,inner]=[
    ['#fffdf4','#ad6b56','#ffaaa7'],['#ffc776','#a05b36','#f09360'],
    ['#ffe095','#b76930','#ff9b77'],['#f4bda1','#934f42','#ec8a79'],
    ['#fcfcff','#605575','#78648a'],['#ffd967','#ad6c31','#ffa145']
  ][i];
  let ears='',patches='',mouth='';
  if(i===0)ears=[-1,1].map(s=>`<g transform="translate(${s*32} -53) rotate(${s*13})"><rect x="-17" y="-56" width="34" height="85" rx="17"/><rect x="-8" y="-46" width="16" height="62" rx="8" fill="${inner}" stroke="none"/></g>`).join('');
  if(i===1||i===4)ears=[-1,1].map(s=>`<circle cx="${s*52}" cy="-41" r="26" fill="${i===4?edge:fur}"/><circle cx="${s*52}" cy="-41" r="15" fill="${inner}" stroke="none"/>`).join('');
  if(i===2){
    ears=`<path d="M-66 -1L-62 -61Q-62 -79 -47 -68L-8 -40H8L47 -68Q62 -79 62 -61L66 -1Z"/><path d="M-53 -28L-52 -57 -27 -39M53 -28L52 -57 27 -39" stroke="none" fill="${inner}"/>`;
    patches=`<path d="M-15 -52l4 13M0 -54V-37M15 -52l-4 13" stroke="#e59349" stroke-width="7"/>`;
  }
  if(i===3)ears=`<path d="M-34 -37Q-75 -64 -89 0C-99 57 -59 38 -48 20L48 20C59 38 99 57 89 0Q75 -64 34 -37" fill="#c77659"/>`;
  if(i===4)patches=[-1,1].map(s=>`<ellipse cx="${s*30}" cy="-2" rx="15" ry="20" fill="${edge}" transform="rotate(${s*32} ${s*30} -2)"/>`).join('');
  if(i===5)ears=`<path d="M-21 -44Q-36 -80 -6 -62Q10 -88 15 -63Q44 -74 26 -40Z" fill="#ff9558"/>`;
  if(i===1||i===3)patches+=`<ellipse cy="16" rx="24" ry="20" fill="#fff3d9"/>`;
  mouth=i===5?`<path d="M-11 9Q0 -1 11 9Q0 22 -11 9" fill="#ff8c35" stroke="#be6431" stroke-width="3"/>`:
    `<path d="M-6 7Q-6 2 0 3Q7 2 6 7L0 12Z" fill="#593335"/>`+(joy?`<path d="M-11 15Q0 19 11 15C10 35 -10 35 -11 15Z" fill="#f7797c" stroke="#673634" stroke-width="3"/>`:`<path d="M0 10V14Q-7 23 -13 15M0 14Q7 23 13 15" fill="none" stroke="#593335" stroke-width="3.8"/>`);
  return `<g stroke="${edge}" fill="${fur}" stroke-width="5">${ears}
   <path d="M-69 1C-69 -36 -38 -56 0 -56S69 -36 69 1C75 37 40 51 0 51S-75 37 -69 1Z"/></g>
   <path d="M-44 -32Q-33 -43 -16 -45" stroke="#fff" opacity=".58" stroke-width="6" fill="none"/>
   ${patches}
   ${[-1,1].map(s=>`<ellipse cx="${s*46}" cy="14" rx="12" ry="7.5" fill="#ff8c99" opacity=".83"/>`+(joy?`<path d="M${s*29-8} 0q8 -14 16 0" fill="none" stroke="#34212b" stroke-width="5.5"/>`:`<ellipse cx="${s*29}" cy="-3" rx="6.6" ry="10" fill="#291f28"/><circle cx="${s*29-2}" cy="-7" r="2.5" fill="white"/>`)).join('')}
   ${mouth}`;
}

const background=()=>frame(`<defs>
<linearGradient id="share-gold" x2="0" y2="1"><stop stop-color="#fff88a"/><stop offset=".53" stop-color="#ffda39"/><stop offset="1" stop-color="#ffa825"/></linearGradient>
<path id="share-star" d="M-8 -40 Q0 -57 8 -40 L17 -21 39 -18 Q57 -16 43 -2 L28 12 32 34 Q35 51 19 43 L0 33 -19 43 Q-35 51 -32 34 L-28 12 -43 -2 Q-57 -16 -39 -18 L-17 -21Z"/>
<path id="share-gleam" d="M0 -16Q2 -2 13 0Q2 2 0 16Q-2 2 -13 0Q-2 -2 0 -16Z"/>
`+
grad('wall','#ffdbce','#fff1d7')+grad('biscuit','#ffdf86','#ffac49')+grad('icing','#ffb6c4','#fc769b')+grad('platter','#fffbf2','#ffe8c4')+`
<pattern id="share-cloth" width="88" height="88" patternUnits="userSpaceOnUse">
 <rect width="88" height="88" fill="#fff1dc"/>
 <path d="M0 22H88M22 0V88" stroke="#ff9597" stroke-width="44" opacity=".29"/>
</pattern>
<pattern id="share-spots" width="58" height="58" patternUnits="userSpaceOnUse"><circle cx="29" cy="29" r="4" fill="white" opacity=".82"/></pattern>
<g id="share-heart"><path d="M0 14C-35 -7 -9 -22 0 -8C9 -22 35 -7 0 14" fill="#ff7394" stroke="#db5279" stroke-width="3"/><ellipse cx="-8" cy="-6" rx="4" ry="3" fill="#ffe8ea"/></g>
<g id="share-cookie0">
 <circle cy="5" r="45" fill="#df7d35" stroke="#a95125" stroke-width="4"/>
 <circle r="45" fill="url(#share-biscuit)" stroke="#b75d22" stroke-width="4"/>
 <path d="M-37 -12Q-30 -34 -8 -38" stroke="#fff0b1" stroke-width="6" fill="none"/>
 ${[[3,-27,5],[-22,-11,6],[23,-12,6],[1,2,7],[-22,18,5],[17,23,6],[-5,31,3]].map(([x,y,r])=>at(x,y,`<path d="M-6 -3 Q-3 -9 5 -5 Q10 1 3 6Q-6 8 -6 -3" fill="#834121" stroke="#6f361c" stroke-width="1.8"/><path d="M-3 -2L0 -4" stroke="#bd7447" stroke-width="2.6"/>`,r/6)).join('')}
 ${all(12,i=>`<circle cx="${Math.cos(i*2.4)*(i%2?36:17)}" cy="${Math.sin(i*2.4)*(i%2?36:17)}" r="1.9" fill="#e58a36"/>`)}
</g>
<g id="share-cookie1">
 <circle cy="4" r="45" fill="#cc6f35" stroke="#ab5229" stroke-width="4"/>
 <circle r="45" fill="#ffc76c" stroke="#b9603c" stroke-width="4"/>
 <circle r="39" fill="url(#share-icing)" stroke="#eb577b" stroke-width="3"/>
 <circle r="14" fill="#ba582f" stroke="#cf5070" stroke-width="3"/><ellipse cy="4" rx="11" ry="9" fill="#fff0dd"/>
 ${all(12,i=>`<path d="M-3 -27l6 2" stroke="${['#fff','#f5f57c','#ac66b4','#fff0df'][i%4]}" stroke-width="5" transform="rotate(${i*30})"/>`)}
</g>`+`</defs>`+
`<rect x="-1500" y="-800" width="4000" height="1200" fill="url(#share-wall)"/>
 <rect x="-1500" y="-300" width="4000" height="600" fill="url(#share-spots)"/>
 ${all(30,i=>at(i*100-950,0,`<path d="M-50 -180H50V9A50 36 0 0 1 -50 9Z" fill="${i%2?'#ff92a6':'#fffaf0'}" stroke="#eabbb0" stroke-width="3"/><path d="M-42 8Q-36 33 -5 34" fill="none" stroke="white" opacity=".62" stroke-width="6"/>`))}
 <rect x="-1500" y="242" width="4000" height="1300" fill="url(#share-cloth)" stroke="#e89281" stroke-width="5"/>
 <path d="M-1500 248H2500" stroke="#fffcf3" stroke-width="7"/>`);
function plate(w,small=false,lit=false){
  const h=small?39:w*.33;
  return `<ellipse cy="19" rx="${w+3}" ry="${h}" fill="#b5765a" opacity=".21"/>
   <ellipse cy="10" rx="${w}" ry="${h}" fill="${small?'#ffc361':'#72cfcf'}" stroke="${small?'#c68137':'#3e999e'}" stroke-width="4.5"/>
   <ellipse rx="${w}" ry="${h}" fill="#fffefa" stroke="${small?'#e29436':'#489eab'}" stroke-width="4.5"/>
   <ellipse rx="${w-14}" ry="${h-8}" fill="none" stroke="${small?'#ffcb77':'#81dcda'}" stroke-width="4"/>
   <ellipse rx="${w-28}" ry="${h-14}" fill="${small?'#fff2d6':'#e0f4f0'}" stroke="${small?'#ecc685':'#b9e4e1'}" stroke-width="3" class="${lit?'lit':''}"/>
   ${small?'':use('heart',0,h-5,.74)}`;
}
function friend(i,joy){
  const k=[0,1,2,4,3,5,0][i],fur=['#fffdf4','#ffc776','#ffe095','#f4bda1','#fcfcff','#ffd967'][k],edge=['#ad6b56','#a05b36','#b76930','#934f42','#605575','#ad6c31'][k];
  return `<g class="${joy?'beat':''}">
    <path d="M-50 65Q-49 19 0 20Q49 19 50 65" stroke="${edge}" stroke-width="5" fill="${fur}"/>
    ${animal(k,joy)}
    ${[-1,1].map(d=>`<ellipse cx="${d*54}" cy="60" rx="17" ry="13" fill="${fur}" stroke="${edge}" stroke-width="4"/>`).join('')}
    ${k<2&&i!==6?at(k?0:41,k?54:-43,`<g fill="${k?'#54cfca':'#ff7294'}" stroke="${k?'#289a9e':'#ca4969'}" stroke-width="3.5"><path d="M0 0Q-27 -25 -24 -4Q-29 21 0 5Q29 21 24 -4Q27 -25 0 0"/><circle r="8"/></g>`,.87):''}
    ${joy?sparkle(-86,-23,1,'#ffad29')+sparkle(82,-44,1.2,'#ffad29'):''}</g>`;
}

const modes=['pair','three','remainder','rebalance','twoKinds','many','countAll','maxRest','join','threeKinds',
 'mixedRest','seven','joinRest','largeFirst','hidden','conserve','reverse','twoDishes','rounds','largest'];
function spec(lv,st){
 const d=st-1,n=[2,3,3,4,3,5,3,5,4,3,4,7,6,5,6,6,7,6,7,7][lv-1];
 const total=[
  [4+2*d],[9+3*d],[10+3*d],[16+4*d],[6+3*Math.ceil(d/2),9+3*Math.floor(d/2)],
  [23+5*d],[9+3*d],[19+5*d],[12+4*d],[3+3*Math.ceil(d/2),6,6+3*Math.floor(d/2)],
  [9+4*Math.ceil(d/2),14+4*Math.floor(d/2)],[41+2*d],[25+6*d],[25+5*d],[18+6*d],
  [24+6*d],[30+4*d],[20+6*d],[24+7*d],[48+7*d]
 ][lv-1];
 return {lv,st,mode:modes[lv-1],n,total}
}
const dishes=t=>[...t.plates,t.extra,t.pool];
const fair=t=>!t.joining&&t.total.every((a,k)=>!t.pool[k]&&t.extra[k]===a%t.n&&
 t.plates.every(p=>p[k]===Math.floor(a/t.n)));
// 0〜n-1 が友達、n が余り、n+1 が大皿。どの山からも1個ずつ戻せる。
function move(t,from,to,k){
 const rows=dishes(t);
 if(!rows[from]?.[k]||!rows[to]||from===to||t.joining&&to===t.n-1||
    to===t.n&&t.extra[k]>=t.total[k]%t.n)return false;
 rows[from][k]--;rows[to][k]++;
 if(t.joining&&!sum(t.pool))t.joining=false;
 return true
}
// 実際と同じ操作で、余分な山から不足している山へ順に移せるかを検算。
export function solve(t){
 const u={...t,plates:t.plates.map(p=>p.slice()),extra:t.extra.slice(),pool:t.pool.slice()};
 const rows=dishes(u),moves=[];
 for(const [k,a] of t.total.entries()){
  const per=Math.floor(a/u.n);
  if(per<1||sum(rows.map(p=>p[k]))!==a||rows.some(p=>p[k]<0))return null;
  const goal=[...Array(t.n).fill(per),a%t.n,0];
  if(u.joining){
   if(!move(u,u.n+1,0,k))return null;
   moves.push([u.n+1,0,k])
  }
  // 1回で余分な1個を不足先へ移す。種類ごとの総数を超えて動かさない。
  for(let i=0;i<a;i++){
   const from=rows.findIndex((p,i)=>p[k]>goal[i]);
   if(from<0)break;
   const to=rows.findIndex((p,i)=>p[k]<goal[i]&&!(u.joining&&i===u.n-1));
   if(!move(u,from,to,k))return null;
   moves.push([from,to,k])
  }
 }
 return fair(u)?moves:null
}
function generate(cfg){
 const {lv,n,st}=cfg;
 for(let attempt=0;attempt<12;attempt++){
  const total=cfg.total.slice();
  if([7,15,16].includes(lv))total[0]+=n*pick([-1,0,1]);
  if(lv===17)total[0]+=pick([0,1,2,3].filter(d=>(total[0]+d)%n));
  if(lv===18)total[0]+=pick([-1,0,1,2]);
  const per=Math.floor(total[0]/n),rem=total.map(a=>a%n);
  const t={...cfg,total,rem,plates:seq(n,()=>total.map(()=>0)),extra:total.map(()=>0),
   selected:null,joining:lv===9||lv===13,color:pick(range(0,5)),friends:shuffle(range(0,Math.max(5,n-1))).slice(0,n)};
  if([4,14,16].includes(lv)){
   const a=Array(n).fill(per);
   for(let i=0;i<Math.floor(n/2);i++){
    const delta=Math.max(1,per-i-1);
    a[i]+=delta;a[n-1-i]-=delta
   }
   if(lv===16)a[0]-=2;
   t.plates=shuffle(a).map(v=>[v])
  }
  if(t.joining){
   // 最後の1個を渡したところで新しい席が加わる。
   const left=total[0]-1;
   t.plates=shuffle(seq(n-1,i=>[Math.floor(left/(n-1))+Number(i<left%(n-1))])).concat([[0]])
  }
  if([7,15,17].includes(lv)){
   t.plates=seq(n,()=>[per]);t.extra=rem.slice();
   t.hidden=shuffle(range(0,n-1)).slice(0,lv===7?1:lv===15?st:0)
  }
  t.pool=total.map((a,k)=>a-t.extra[k]-sum(t.plates.map(p=>p[k])));
  if([7,15,16,17,18].includes(lv)){
   t.target=lv===15?per:lv===18?rem[0]:sum(total);
   const size=lv===18?2:lv===7?3:4;
   const near=lv===18?[rem[0]+(rem[0]===1?1:pick([-1,1]))]:[t.target-1,t.target+1,t.target+(lv===15?2:-n)];
   t.choices=shuffle([t.target,...near.slice(0,size-1)])
  }
  const moves=solve(t);
  if(moves&&(moves.length||t.choices)&&(!t.choices||t.choices.includes(t.target)))return t
 }
 throw Error('配分を確認してください '+lv)
}
function answer(id){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(q.choices){
  if(id!=='a'+q.target)return wrong(id);
  delete q.choices;delete q.hidden;
  return fair(q)?win():nextMove()
 }
 const [p,k]=id.split('-').map(Number),src=q.selected;
 if(!src||src[0]===p){
  q.selected=(src&&src[1]===k)||!dishes(q)[p]?.[k]?null:[p,k];
  return nextMove()
 }
 const joining=q.joining;
 q.selected=null;
 if((p===q.n&&k!==src[1])||!move(q,src[0],p,src[1]))return wrong(id);
 q.last=p;
 if(fair(q))return win();
 if(!joining&&!sum(q.pool)&&p<q.n&&q.plates[p][src[1]]>Math.floor(q.total[src[1]]/q.n))return wrong(id);
 nextMove()
}
const sweet=(k,x,y,s)=>k===2?at(x,y,path(starShape(52),'#c78450','#86412d',5)+
 path(starShape(44),'#9ae9ca','#40b58e',3)+dot(0,0,10,sky),s):use('cookie'+k,x,y,s);
function draw(t){
 const {n,plates,rem,total,selected,choices}=t,kinds=total.length;
 const gap=Math.min(375,982/n),w=Math.min(159,gap*.45),rest=!!sum(rem);
 const y=rest?323:369,scale=Math.min(1.19,gap/204);
 const tap=(i,k,art,label)=>{
  const id=i+'-'+k;
  return choices?art:action('share-'+id,group(t.hint===id?'zuRetry':'',art),label)
 };
 const lit=(i,k)=>selected?.[0]===i&&selected[1]===k;
 const ring=(i,k,x,y,r)=>lit(i,k)?oval(x,y,r,r*.76,'#fff5a9','#ffa627',6):'';
 let art=plates.map((row,i)=>{
  const x=500+(i-(n-1)/2)*gap;
  const waiting=t.joining&&i===n-1;
  const joy=fair(t)&&!choices,hidden=t.hidden?.includes(i);
  const pw=t.lv===14?w*(.79+.21*Math.min(1,row[0]/(total[0]/n))):w;
  let a=at(0,151,friend(t.friends[i],joy),scale)+at(0,y,plate(pw));
  if(waiting)return at(x,0,group('pulse',a,'opacity=".35"')+line('M-19 232H19M0 213V251','#e86383',11));
  if(hidden)a+=box(-w,205,2*w,y-174,29,'#ffefa9','#d19848',4)+question(0,(205+y)/2,.88,'#c38136');
  else a+=row.map((count,k)=>{
   const width=gap/kinds,s=Math.min(1.18,width/112,w/64),px=(k-(kinds-1)/2)*width;
   const pitch=Math.min(31*s,(y-246)/Math.max(count-1,1)),top=y-12-(count-1)*pitch;
   const pile=ring(i,k,0,top,s*52)+all(count,j=>at(0,y-12-j*pitch,
    group(t.last===i&&j===count-1?'beat':'',sweet(k,0,0,s),'transform="scale(1 .69)"')));
   const badge=count>=6?at(0,y+24,dot(0,0,19,sky,'#4eb3ad',3)+numeral(count,0,0,.65,'#23736d')):'';
   return at(px,0,tap(i,k,pile+badge+box(-width/2+2,65,width-4,y-13,15,'transparent'),
    (i+1)+'ばんの おさら '+(k+1)+'しゅるいめ '+count+'こ'))
  }).join('');
  return at(x,0,a)
 }).join('');
 const saucer=(r,k,amount)=>{
  const step=63,width=Math.max(99,step*r*.5+28);
  return plate(width,true)+(kinds>1?sweet(k,-width-32,0,.54):'')+
   (lit(n,k)?oval(0,0,width-6,36,'none','#ff9c17',7):'')+all(r,j=>{
   const x=(j-(r-1)/2)*step;
   return oval(x,0,27,20,'none','#eab063',3,'stroke-dasharray="6 6"')+(j<amount?sweet(k,x,-5,.58):'')
  })+box(-width,-42,2*width,91,27,'transparent')
 };
 if(rest&&!(t.lv===18&&choices))art+=rem.map((r,k)=>r?at(500+(k-(kinds-1)/2)*350,433,
  tap(n,k,saucer(r,k,t.extra[k]),'あまり '+t.extra[k]+'こ')):'').join('');
 if(choices){
  const dishesOnly=t.lv===18;
  const step=dishesOnly?463:222;
  const symbol=t.lv===15?plate(84):sweet(0,0,0,.81);
  if(!dishesOnly&&t.lv!==16)art+=at(500,rest?534:505,symbol+question(96,-3,.9,'#b95c3b'),.86);
  art+=choices.map((v,i)=>{
   const x=500+(i-(choices.length-1)/2)*step;
   const key=dishesOnly?at(x,433,saucer(v,0,0)):keyCap(x,627,169,105,numeral(v,0,0,1.75,'#914328'));
   return action('share-a'+v,group(t.hint==='a'+v?'zuRetry':'',key),v+'こ')
  }).join('');
  if(dishesOnly)art+=question(500,433,.9,'#b95c3b');
  else if(t.lv!==16)return frame(art)
 }
 const compact=t.lv===16&&choices;
 if(compact)art+=question(500,542,.61,'#b95c3b');
 const ty=compact?451:rest?593:566,th=compact?91:rest?185:230;
 art+=at(500,ty,box(-476,-th/2+10,952,th,58,'#dc995b','#ac5c3d',5)+
  box(-476,-th/2,952,th,58,'url(#share-platter)','#c78053',5)+
  box(-460,14-th/2,920,th-28,48,'#fffcf2','#fac78c',4));
 art+=t.pool.map((count,k)=>{
  const width=910/kinds,x=500+(k-(kinds-1)/2)*width;
  const rows=count<=5?1:count<=24?2:count<=48?3:4;
  const cols=Math.max(1,Math.ceil(count/rows)),d=Math.min(width/cols,(th-36)/rows,134);
  const cookies=all(count,j=>sweet(k,(j%cols-(Math.min(cols,count-Math.floor(j/cols)*cols)-1)/2)*d,
   (Math.floor(j/cols)-(rows-1)/2)*d,d/103));
  return at(x,ty,tap(n+1,k,box(-width/2+2,15-th/2,width-4,th-30,35,lit(n+1,k)?'#fff3af':'transparent',
   lit(n+1,k)?'#fcb331':kinds>1?'#ffdbb0':null,5)+cookies,'おおざら '+(k+1)+'しゅるいめ '+count+'こ'))
 }).join('');
 if(t.lv===19){
  const rounds=Math.min(...plates.map(p=>p[0]));
  art+=all(n,i=>dot(500+(i-(n-1)/2)*gap,383,12,plates[i][0]>rounds?sun:sky,'#ba7041',3))
 }
 return frame(art)
}
function preview(){
 return at(0,203,[-1,1].map((s,i)=>at(s*89,-30,animal(i)+oval(0,100,89,33,sky,'#44aeb5',5)+
  all(2,j=>at(0,87-j*31,oval(0,0,56,28,'#ffc964','#a75527',4)+all(4,z=>dot(z*22-33,z%2?6:-5,6,'#90502c')))))).join(''))
}
function bridge(t){
 if(!t?.n||!t.total?.length||!Array.isArray(t.plates)||!Array.isArray(t.extra)||!Array.isArray(t.rem)||
  !t.plates.every((p,i)=>Array.isArray(p)&&Number.isInteger(t.friends?.[i])&&t.friends[i]>=0&&t.friends[i]<=6))return '';
 const {n,plates,total,rem,extra}=t,kinds=total.length,count=sum(plates.flat())+sum(extra);
 if(!count)return '';
 const gap=Math.min(375,982/n),w=Math.min(159,gap*.45),y=sum(rem)?323:369,scale=Math.min(1.19,gap/204);
 const step=Math.min(155,830/Math.max(1,count-1));
 let index=0;
 const hop=art=>group('bridgeHop',art,`style="--hop:-15px;--delay:${Math.round(index++*step)}ms"`);
 const seats=plates.map((row,i)=>{
  const x=500+(i-(n-1)/2)*gap,pw=t.lv===14?w*(.79+.21*Math.min(1,row[0]/(total[0]/n))):w;
  const happy=group('bridgeFriend',friend(t.friends[i],true),`style="--delay:${Math.min(900,Math.round(index*step)+65)}ms"`);
  const piles=row.map((amount,k)=>{
   const width=gap/kinds,s=Math.min(1.18,width/112,w/64),px=(k-(kinds-1)/2)*width;
   const pitch=Math.min(31*s,(y-246)/Math.max(amount-1,1));
   return all(amount,j=>at(px,y-12-j*pitch,hop(group('',sweet(k,0,0,s),'transform="scale(1 .69)"'))))
  }).join('');
  return at(x,0,at(0,151,happy,scale)+at(0,y,plate(pw))+piles)
 }).join('');
 // 余りは種類ごとの小皿に、実際に置いた個数だけ載せる。
 const rest=rem.map((r,k)=>{
  if(!r)return '';
  const width=Math.max(99,63*r*.5+28);
  return at(500+(k-(kinds-1)/2)*350,433,plate(width,true)+(kinds>1?sweet(k,-width-32,0,.54):'')+
   all(r,j=>{
    const x=(j-(r-1)/2)*63;
    return oval(x,0,27,20,'none','#eab063',3,'stroke-dasharray="6 6"')+(j<extra[k]?hop(sweet(k,x,-5,.58)):'')
   }))
 }).join('');
 const defs=background().match(/<defs>[\s\S]*?<\/defs>/)[0];
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+defs+frame(seats+rest))
}
registerType('share',{
 title:'おかしを わける',name:'お菓子を分ける',field:'#ffe7c4',bar:'#ed7198',background,spec,generate,preview,draw,bridge,answer,
 action:a=>{if(!a.startsWith('share-'))return false;answer(a.slice(6));return true},
 hint:(t,id)=>id,describe:t=>({part:'gem',number:sum(t.total),color:t.color})
});
