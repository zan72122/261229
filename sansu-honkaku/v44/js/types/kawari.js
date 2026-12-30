
// ラウンド2のモックの SVG 部品。参照先の ID は型ごとに分ける。
const background=()=>g(590,56,g(-500,0,`
<defs>
    <g id="kw-petals">
      <path d="M27 18Q9 14 16 5C22 0 28 8 27 18" fill="#ffed74"/>
      <path d="M23 22Q4 28 4 18C5 11 16 14 23 22" fill="#fff7da"/>
    </g>
    <linearGradient id="kw-cloth" x2="0" y2="1">
      <stop stop-color="#ffece1"/><stop offset=".53" stop-color="#ffe9e0"/><stop offset="1" stop-color="#ffdedd"/>
    </linearGradient>
    <pattern id="kw-checks" width="70" height="70" patternUnits="userSpaceOnUse">
      <path d="M0 0h35v70H0zM0 0h70v35H0z" fill="#ff8898" fill-rule="evenodd" opacity=".137"/>
      <path d="M0 0h35v35H0z" fill="#ff8898" opacity=".262"/>
    </pattern>
    <pattern id="kw-lace" width="50" height="45" patternUnits="userSpaceOnUse" y="675">
      <path d="M0 29C0-4 50-4 50 29V45H0Z" fill="#fff9ed"/>
      <circle cx="25" cy="21" r="5.5" fill="#ffc7c7"/>
      <path d="M0 37H50" stroke="#ffc7c7" stroke-width="2.5" stroke-dasharray="6 4"/>
    </pattern>
    <linearGradient id="kw-gold" x1=".36" x2=".62" y2="1">
      <stop stop-color="#fff98e"/><stop offset=".5" stop-color="#ffde3b"/><stop offset="1" stop-color="#ffb322"/>
    </linearGradient>
    <linearGradient id="kw-rose" x2=".22" y2="1">
      <stop stop-color="#ffadc5"/><stop offset=".5" stop-color="#ff779f"/><stop offset="1" stop-color="#f54f87"/>
    </linearGradient>
    <linearGradient id="kw-lemon" x2="0" y2="1">
      <stop stop-color="#fffefd"/><stop offset="1" stop-color="#fff2be"/>
    </linearGradient>
    <linearGradient id="kw-leaves" x2=".3" y2=".96">
      <stop stop-color="#cef382"/><stop offset="1" stop-color="#68c96e"/>
    </linearGradient>
    <linearGradient id="kw-rim" x2="0" y2="1">
      <stop stop-color="#ffe68b"/><stop offset=".62" stop-color="#ffcc6d"/><stop offset="1" stop-color="#ffbc55"/>
    </linearGradient>
    <linearGradient id="kw-felt" x2="0" y2="1">
      <stop stop-color="#fffdf2"/><stop offset="1" stop-color="#fff5db"/>
    </linearGradient>
    <linearGradient id="kw-well" x2="0" y2="1">
      <stop stop-color="#f8e0be"/><stop offset=".24" stop-color="#ffebcd"/><stop offset="1" stop-color="#fff2dc"/>
    </linearGradient>
    <linearGradient id="kw-tile" x2="0" y2="1">
      <stop stop-color="white"/><stop offset=".72" stop-color="#fffcf7"/><stop offset="1" stop-color="#ffe8de"/>
    </linearGradient>
    <linearGradient id="kw-red" x1=".4" x2=".55" y2="1">
      <stop stop-color="#ffaba0"/><stop offset=".45" stop-color="#ff686b"/><stop offset="1" stop-color="#ff414e"/>
    </linearGradient>
    <linearGradient id="kw-blue" x1=".4" x2=".55" y2="1">
      <stop stop-color="#94e8ff"/><stop offset=".5" stop-color="#49befd"/><stop offset="1" stop-color="#2985f0"/>
    </linearGradient>
    <linearGradient id="kw-green" x1=".4" x2=".55" y2="1">
      <stop stop-color="#abf888"/><stop offset=".52" stop-color="#5bdf85"/><stop offset="1" stop-color="#29bd71"/>
    </linearGradient>
    <radialGradient id="kw-halo">
      <stop stop-color="#fffdea"/><stop offset=".5" stop-color="#ffff95"/>
      <stop offset=".7" stop-color="#ffe44f" stop-opacity=".74"/>
      <stop offset="1" stop-color="#ffffa1" stop-opacity="0"/>
    </radialGradient>
    <filter id="kw-soft" x="-.3" y="-.3" width="1.6" height="1.6">
      <feGaussianBlur stdDeviation="8"/>
    </filter>

    <!-- 布の飾り -->
    <path id="kw-glint" d="M0-16Q1.8-2 12 0Q1.8 2 0 16Q-1.8 2-12 0Q-1.8-2 0-16"/>
    <g id="kw-leaf">
      <path d="M0 0Q-2-34 47-40Q54 4 0 0" fill="url(#kw-leaves)" stroke="#78c071" stroke-width="2.5"/>
      <path d="M4-3L31-26" stroke="#ffffc8" stroke-width="3" stroke-linecap="round" opacity=".72"/>
    </g>
    <g id="kw-bloom">
      <g fill="url(#kw-lemon)" stroke="#ffbd7a" stroke-width="2" stroke-linejoin="round">
        <path d="M-12-22C-13-46 13-46 12-22C32-35 46-9 26 0
          C46 10 32 34 12 22C13 46-13 46-12 22C-32 35-46 9-26 0C-46-10-32-34-12-22Z"/>
      </g>
      <circle cy="2" r="14" fill="#ffbb53"/>
      <circle r="13.5" fill="url(#kw-gold)" stroke="#ffab37" stroke-width="2"/>
      <ellipse cx="-3" cy="-7" rx="5" ry="2.8" transform="rotate(-25)" fill="white"/>
    </g>
    <g id="kw-flowers">
      <use href="#kw-leaf" transform="translate(9 4) rotate(32)"/>
      <use href="#kw-leaf" transform="translate(9 11) rotate(80) scale(.78)"/>
      <use href="#kw-leaf" transform="translate(-8 -13) rotate(-75) scale(.76)"/>
      <use href="#kw-bloom" transform="rotate(-18)"/>
    </g>
    <g id="kw-loop" stroke-linecap="round" stroke-linejoin="round">
      <path d="M2 8Q18 25 43 23L33 36L35 50Q10 44-3 21Z" fill="#f7608b" stroke="#de4c78" stroke-width="3"/>
      <path d="M6-9C33-36 51-32 51-14C51-5 58 13 49 19Q41 29 4 9Z"
        fill="url(#kw-rose)" stroke="#df4d7c" stroke-width="3.5"/>
      <path d="M15-9Q38-31 43-20" fill="none" stroke="#ffdee2" stroke-width="4.5"/>
      <path d="M9 5Q29-4 33 5Q36 11 10 9" fill="#e94177"/>
      <path d="M13 12Q39 26 48 16" fill="none" stroke="#ffbad0" stroke-width="2.6" stroke-dasharray="4 5"/>
    </g>
    <g id="kw-bow">
      <use href="#kw-loop"/>
      <use href="#kw-loop" transform="scale(-1 1)"/>
      <rect x="-12" y="-14" width="24" height="31" rx="10" fill="url(#kw-rose)" stroke="#e24b76" stroke-width="3.5"/>
      <path d="M-6-4Q-6-9-1-9" stroke-linecap="round" stroke-width="4" stroke="#fff2ef" fill="none"/>
    </g>
    <path id="kw-thread" d="M-90 95C21-3 98 63 202 34C257 18 293 50 267 61C219 82 221-9 351-24
      M670-66C679 48 782 80 873 52Q1031 5 1118 162
      M-65 449C67 480 74 368 8 385S21 541 90 599C130 633 154 702 287 767
      M1103 602C965 577 891 662 946 675C998 688 970 552 816 714"/>
    <path id="kw-star" d="M-9-41Q0-60 9-41L17-25Q19-22 23-22L41-19
      Q60-17 47-2L33 12Q30 15 31 19L34 37Q38 56 20 46L4 38Q0 36-4 38L-20 46
      Q-38 56-34 37L-31 19Q-30 15-33 12L-47-2Q-60-17-41-19L-23-22Q-19-22-17-25Z"/>
    <g id="kw-flag">
      <path d="M0 2C22-10 36 12 59 3Q64 3 61 7L48 21L58 36Q61 40 56 41C31 49 23 25 0 38Z"
        fill="url(#kw-rose)" stroke="#d9406a" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="M5 6Q16 2 27 8" stroke="#ffd4db" stroke-width="3.4" fill="none" stroke-linecap="round"/>
      <use href="#kw-star" transform="translate(25 20) rotate(8) scale(.215)" fill="#fffdf4"/>
      <path d="M0-1V90" stroke="#ad703f" stroke-width="8" stroke-linecap="round"/>
      <path d="M0 0V88" stroke="#ffce68" stroke-width="3.5"/>
      <circle cy="-3" r="7.7" fill="url(#kw-gold)" stroke="#ce8541" stroke-width="2.6"/>
      <circle cx="-2" cy="-6" r="2.5" fill="white"/>
    </g>

    <!-- ビーズの型と光沢 -->
    <circle id="kw-circle" r="46"/>
    <rect id="kw-square" x="-43" y="-43" width="86" height="86" rx="14"/>
    <path id="kw-triangle" d="M-11-39Q0-58 11-39L46 22Q57 42 35 42H-35Q-57 42-46 22Z"/>
    <g id="kw-shine-circle">
      <path d="M-35-15Q-29-30-13-35M-4-37h1" stroke-width="5.6"/>
      <path d="M10 38Q31 32 37 15" stroke-width="2" opacity=".47"/>
    </g>
    <g id="kw-shine-square">
      <path d="M-34-21Q-35-34-24-34H-13M-4-34h1" stroke-width="5.5"/>
      <path d="M13 36H24Q36 36 36 24" stroke-width="2" opacity=".53"/>
    </g>
    <g id="kw-shine-triangle">
      <path d="M-18-9L-5-32Q-3-36-.5-36M-23-1l-.4 1" stroke-width="5.4"/>
      <path d="M16 35H32Q41 35 39 29" stroke-width="2" opacity=".49"/>
    </g>
    <g id="kw-shine-star">
      <path d="M-12-18L-3-36Q-2-39-.5-39M-37-9L-31-10" stroke-width="5.1"/>
      <path d="M9 33L21 39Q27 42 26 34" stroke-width="2" opacity=".53"/>
    </g>
    <g id="kw-eye">
      <ellipse rx="4.3" ry="6.7" fill="#29202a"/>
      <circle cx="-1" cy="-2.9" r="1.78" fill="white"/>
    </g>
    <g id="kw-face">
      <ellipse cx="-23" cy="9" rx="6.95" ry="4.5" fill="#ff94a5"/>
      <ellipse cx="23" cy="9" rx="6.95" ry="4.5" fill="#ff94a5"/>
      <use href="#kw-eye" x="-14.8"/><use href="#kw-eye" x="14.8"/>
      <path d="M-6 7Q0 16 6 7" fill="none" stroke="#402532" stroke-width="3.1" stroke-linecap="round"/>
    </g>
    <g id="kw-tray">
      <circle r="123" cy="14" fill="#a74256" opacity=".27" filter="url(#kw-soft)"/>
      <circle r="123" cy="10" fill="#fa9e9e" stroke="#df767f" stroke-width="4"/>
      <circle r="123" fill="url(#kw-tile)" stroke="#ee8e8c" stroke-width="4"/>
      <circle r="119" fill="none" stroke="white" stroke-width="4"/>
      <circle r="109" fill="none" stroke="#ffb7ac" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="7 9"/>
    </g>
    <g id="kw-lights">
      <circle r="88" fill="url(#kw-halo)"/>
      <circle r="53" stroke="#fffdb5" stroke-width="7" fill="none"/>
      <use href="#kw-glint" transform="translate(-35 -53) scale(.96)" fill="#ffb816" stroke="white" stroke-width="2"/>
      <use href="#kw-glint" transform="translate(38 45) scale(.82)" fill="white"/>
    </g>
    <g id="kw-goldStar">
      <use href="#kw-star" y="4" fill="#ffad28" stroke="#ed8a25" stroke-width="6"/>
      <use href="#kw-star" fill="url(#kw-gold)" stroke="#fff8a8" stroke-width="2.7"/>
      <use href="#kw-shine-star" stroke="white" fill="none" stroke-linecap="round"/>
    </g>
  </defs>

  <g aria-hidden="true" class="art">
    <rect x="-1000" y="-500" width="3000" height="1800" fill="url(#kw-cloth)"/>
    <rect x="-1000" y="-500" width="3000" height="1800" fill="url(#kw-checks)"/>
    <use href="#kw-thread" stroke="white" stroke-width="5" stroke-dasharray="10 11" fill="none" stroke-linecap="round" opacity=".94"/>
    <rect x="-1000" width="3000" y="675" height="45" fill="url(#kw-lace)"/>
    <rect x="-1000" width="3000" y="720" height="600" fill="#fff9ed"/>
    <use href="#kw-flowers" transform="translate(45 56) rotate(-12) scale(.82)"/>
    <use href="#kw-bloom" transform="translate(10 102) rotate(12) scale(.50)"/>
    <use href="#kw-bow" transform="translate(889 56) rotate(12) scale(1.22)"/>
    <use href="#kw-flowers" transform="translate(51 647) rotate(-12) scale(.9)"/>
    <use href="#kw-bloom" transform="translate(109 673) rotate(6) scale(.55)"/>
    <use href="#kw-flowers" transform="translate(939 393) rotate(8) scale(-.74 .74)"/>
    <use href="#kw-bloom" transform="translate(976 430) scale(.46)"/>
    <g fill="white">
      <use href="#kw-glint" x="330" y="48"/><use href="#kw-glint" x="767" y="46"/>
      <use href="#kw-glint" x="88" y="406"/><use href="#kw-glint" x="390" y="630"/>
      <use href="#kw-glint" x="642" y="446"/><use href="#kw-glint" x="971" y="563"/>
    </g>
  </g>
`),764/720);
const use=(id,attrs="")=>`<use href="#kw-${id}" ${attrs}/>`;
import {registerType,seq,repeat,pick,shuffle,range,q,state,locked,wrong,win,nextMove,action,
 g,dot,box,path,line,group,eyes,sky,swatches,starShape,keyCap,question,spark} from '../core.js';

const modes=['color','shape','alternating','free','both','all','middle','size','loop','spare',
 'switch','gaps','pattern','longest','run','distance','reverse','fork','balance','necklace'];
function spec(lv,st){
 const length=lv===16?5:lv===6?Math.min(7,3+st):lv===14?4+st:lv===20?7+st:
  lv===9?5+st:Math.min(12,(lv<=4?3:lv<8?4:lv<=12?5:7)+st);
 return {lv,st,length,mode:modes[lv-1],attributes:lv>=13&&lv!==19?4:lv>=8&&![11,19].includes(lv)?3:2,
  loop:lv===9||lv===20,shared:[6,14,20].includes(lv),size:lv===16?st+1:st<3?3:4,
  kinds:lv===10?3:lv<=3?Math.min(4,2+Math.floor(st/2)):4}
}
// 属性は色・形・大きさ・水玉の順。rule は限定する属性、-1 は自由。
function fits(a,b,rule=-1){
 let changed=-1;
 for(let j=0;j<4;j++)if(a[j]!==b[j]){
  if(changed!==-1)return false;
  changed=j
 }
 return changed!==-1&&(rule<0||changed===rule)
}
function valid(t,line,i){
 const j=(i+1)%line.length;
 return !line[i]||!line[j]||fits(line[i],line[j],t.rules[i])
}
export function solve(t){
 const board=t.chain.map((v,i)=>t.holes.includes(i)?null:v),answers=[];
 const ok=()=>t.rules.every((_,j)=>valid(t,board,j));
 function visit(step,pool){
  if(!ok())return;
  if(step===t.holes.length){answers.push(board.slice());return}
  const i=t.holes[step];
  for(const p of pool||t.options[step]){
   board[i]=p;
   visit(step+1,pool?.filter(v=>v!==p));
   board[i]=null;
   if(answers.length>=2)return
  }
 }
 visit(0,t.pool);
 return answers
}
// 隣り合うものだけが1属性違いになる道と輪。輪は向きも決めるため2個を提示する。
const loops=[
 '0000 0001 0011 0111 0110 1110 1010 1000',
 '0000 0001 0011 0111 0110 0210 1210 1010 1000',
 '0000 0001 0011 0111 0110 0210 1210 1010 2010 2000',
 '0000 0001 0011 0111 0110 0210 1210 1200 1100 2100 2000',
 '0000 0001 0011 0111 0110 0210 1210 1010 2010 2310 2300 0300'
];
function pathFor(t){
 const {lv,length:n,attributes:d}=t;
 if(lv===6)return '0000 1000 1100 2100 2200 3200 3300'.split(' ').slice(0,n);
 if(lv===14)return (n===5?'0000 0001 0011 0111 1111':n===6?'0000 0001 0011 0111 0110 1110':
  '0000 0001 0011 0111 0110 0210 1210 1010 2010').split(' ').slice(0,n);
 if(lv===20)return loops[n-8].split(' ');
 if(lv===9){
  const loop='0000 1000 1100 1110 0110 0010'.split(' ');
  for(let i=loop.length;i<n;i++)loop.splice(1,0,loop[1]==='2000'?'3000':'2000');
  return loop
 }
 const chain=['0000'],order=shuffle(range(0,d-1));
 for(let i=1;i<n;i++){
  const rule=t.rules[i-1];
  const a=rule>=0?rule:lv===16?order[i-1]:i<=d?order[i-1]:pick(order);
  const p=[...chain.at(-1)];
  p[a]=String(pick(range(0,a<2?t.kinds-1:1).filter(v=>v!==+p[a])));
  chain.push(p.join(''))
 }
 return chain
}
function generate(cfg){
 const {lv,length:n,attributes:d,loop,shared,st,kinds}=cfg;
 const rules=seq(n-1+Number(loop),j=>lv===1?0:lv===2?1:lv===3||lv===19?j%2:lv===11?[0,-1,1,-1][j%4]:-1);
 const t={...cfg,rules,index:0,options:[]};
 const maps=[shuffle(range(0,3)),shuffle(range(0,3)),shuffle([0,1]),shuffle([0,1])];
 const encode=s=>[...s].map((c,i)=>i<d?maps[i][+c]:0).join('');
 const chain=t.chain=pathFor(t).map(encode);
 let holes=range(lv===20?2:1,n-1);
 if(lv===6&&st<5)holes.shift();
 if(lv===7)holes=[pick(range(1,n-2))];
 if(lv===12)holes=holes.filter(i=>i%2&&i<n-1);
 if(lv===15||lv===18)holes=holes.filter(i=>i%3&&i<n-1);
 if(lv===16)holes=range(1,3);
 if(lv===17)holes=range(0,n-2).reverse();
 t.holes=holes;
 // 鎖のどのビーズとも色と形が両方異なる、使えない1個を残す。
 if(lv===10)t.spare=encode('3300');
 const universe=[];
 for(let a=0;a<kinds;a++)for(let b=0;b<kinds;b++)for(let c=0;c<(d>=3?2:1);c++)for(let h=0;h<(d===4?2:1);h++)
  universe.push(encode(''+a+b+c+h));
 if(shared){
  const pool=holes.map(i=>chain[i]);
  if(lv===14)pool.push(pick(universe.filter(p=>chain.every(v=>p!==v&&!fits(p,v)))));
  t.pool=shuffle(pool)
 }else for(const i of holes){
  const back=lv===17,from=back?i+1:i-1,to=back?i-1:i+1;
  const prev=chain[from],rule=rules[Math.min(i,from)];
  const distractors=shuffle(universe.filter(p=>!fits(prev,p,rule)));
  let options=[chain[i]];
  // 前後の両方が分かる穴では、片側だけ合う候補も見せる。
  if([7,12,15,16,18].includes(lv)&&chain[to]){
   const traps=universe.filter(p=>fits(prev,p,rule)&&!fits(p,chain[to])&&p!==chain[i]);
   if(traps.length)options.push(pick(traps))
  }
  if(lv===4){t.options.push(shuffle([chain[i],prev]));continue}
  if(lv===5)distractors.sort((a,b)=>Number(a===prev)-Number(b===prev));
  if(t.spare)options.push(t.spare);
  if(lv<=3)distractors.sort((a,b)=>Number(fits(a,prev))-Number(fits(b,prev)));
  t.options.push(shuffle([...options,...distractors].slice(0,t.size)))
 }
 // 連続した穴では後ろから全候補を調べる。行き止まりにならない紛らわしは交換。
 if([15,16,18].includes(lv)){
  for(let j=holes.length-1;j>=0;j--){
   const i=holes[j],options=t.options[j];
   if(holes[j+1]!==i+1)continue;
   const trap=options.findIndex(p=>p!==chain[i]&&fits(chain[i-1],p));
   if(trap<0)continue;
   const good=shuffle(universe.filter(p=>fits(chain[i-1],p)&&p!==chain[i]&&t.options[j+1].every(v=>!fits(p,v))&&
    (lv!==16||[...p].filter((c,k)=>c!==chain[n-1][k]).length>n-1-i)));
   options[trap]=good[0]??pick(universe.filter(p=>!fits(chain[i-1],p)&&!options.includes(p)))
  }
 }
 const check=solve(t);
 if(check.length!==1||check[0].join()!==chain.join())throw Error('鎖の候補を確認してください '+lv);
 return t
}
function choices(t){
 return t.pool?t.pool.filter(p=>!t.holes.slice(0,t.index).some(i=>t.chain[i]===p)):t.options[t.index]
}
function answer(i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 const correct=q.chain[q.holes[q.index]];
 if(choices(q)[i]!==correct)return wrong(i);
 if(++q.index===q.holes.length)return win();
 nextMove()
}
const paint=['red','gold','blue','green'],shape=['circle','triangle','square','star'];
function bead(p,d){
 const [c,h,size,pattern]=[...p].map(Number),name=shape[h],edge=swatches[c][1];
 const jewel=use(name,`y="3" fill="${edge}" stroke="${edge}" stroke-width="6"`)+
  use(name,`fill="url(#kw-${paint[c]})" stroke="${edge}" stroke-width="3"`)+
  use('shine-'+name,'fill="none" stroke="white" opacity=".9"')+
  (pattern?g(0,h===1?11:0,repeat(3,i=>dot((i-1)*19,0,7,sky,edge,1.4))+dot(0,-18,7,sky,edge,1.4)+dot(0,18,7,sky,edge,1.4)):g(0,h===1?11:2,use('face'),.9));
 return g(0,0,jewel,d>=3&&!size?.64:1)
}
function sign(axis){
 return axis===0?g(0,0,dot(-12,0,14,'#ff6065',sky,3)+dot(12,0,14,'#398aff',sky,3)):
  dot(-14,0,13,'#8464bd',sky,3)+box(1,-12,24,24,4,'#8464bd',sky,3)
}
function draw(t){
 const {chain,holes,index,loop,attributes:d,rules}=t,n=chain.length;
 const reverse=t.lv===17,pitch=Math.min(205,1000/n);
 const radius=loop?Math.min(54,Math.sin(Math.PI/n)*120):pitch*.389;
 const pos=i=>{
  const a=2*Math.PI*(i+.5)/n;
  return loop?[590-381*Math.cos(a),299-129*Math.sin(a)]:[590+(i-(n-1)/2)*pitch,300]
 };
 const visible=i=>!holes.slice(index).includes(i);
 const y=loop?90:144,h=loop?417:306;
 let a=box(42,y+10,1096,h,72,'#db8150')+box(42,y,1096,h,72,'url(#kw-rim)','#d88744',5)+
  box(58,y+16,1064,h-32,59,'url(#kw-felt)')+box(68,y+26,1044,h-52,50,'none','#fac678',3,'stroke-dasharray="8 10"');
 a+=repeat(rules.length,i=>{
  const [x,y]=pos(i),[u,v]=pos((i+1)%n),ok=visible(i)&&visible((i+1)%n);
  const link='M'+x+' '+y+'L'+u+' '+v;
  const angle=Math.atan2(v-y,u-x)*180/Math.PI+(reverse?180:0);
  const mark=rules[i]>=0?g((x+u)/2,y+radius+36,sign(rules[i]),.88):'';
  return line(link,ok?'#dc6482':'#ecb265',16)+line(link,ok?'#ff98a2':'#ffdc97',10)+mark+
   g((x+u)/2,(y+v)/2,line('M-6 -9L4 0L-6 9',sky,6),Math.min(1,pitch/130),angle)
 });
 if(t.lv===19)a+=g(590,104,box(-176,-29,352,58,26,sky)+repeat(2,j=>g((j-.5)*171,0,sign(j)+repeat(
  rules.filter((rule,i)=>rule===j&&visible(i+1)).length,k=>dot(40+k*16,0,6,j?'#8464bd':'#f86779')))));
 a+=repeat(n,i=>{
  const active=holes[index]===i,show=visible(i),r=radius;
  const slot=dot(0,0,r+2,active?'#fff1a0':'url(#kw-well)',active?'#ff9d31':'#f1c794',active?5:3);
  const piece=show?g(0,0,group(locked?'mark':i===holes[index-1]?'beat':'',bead(chain[i],d),
   locked?`style="animation-delay:${i*35}ms"`:''),r/50):
   dot(0,0,r-6,'none','#e6b476',2.5,'stroke-dasharray="7 9"')+(active?group('pulse',question(0,0,r/72,'#e78f41')):'');
  const start=i===(reverse?n-1:0);
  return g(...pos(i),slot+piece+(start?g(-r*.45,-r-(loop?37:54),use('flag'),loop?.43:.65,-6):''))
 });
 if(locked||index===holes.length)return a;
 // 連続する穴は次の候補も先に見せ、最初の選択の前に行き止まりを読めるようにする。
 if([15,16,18].includes(t.lv)&&holes[index+1]===holes[index]+1){
  const next=t.options[index+1],x=pos(holes[index+1])[0],w=next.length*52+17;
  const cx=Math.min(1082-w/2,Math.max(98+w/2,x));
  a+=g(cx,204,box(-w/2,-29,w,58,22,sky,'#d99055',3)+
   path('M-10 29H10L0 43Z','#d99055','none',0,`transform="translate(${x-cx} 0)"`)+
   next.map((p,i)=>g((i-(next.length-1)/2)*52,0,bead(p,d),.43)).join(''))
 }
 const options=choices(t),spacing=Math.min(290,1070/options.length),k=Math.min(.92,spacing/272);
 return a+options.map((p,i)=>{
  const tile=use('tray')+dot(0,0,91,'url(#kw-well)','#f6d6b4',3)+g(0,0,bead(p,d),1.82);
  const [c,h,s,b]=[...p].map(Number);
  const label=(d>=3?(s?'おおきい ':'ちいさい '):'')+['あか','きいろ','あお','みどり'][c]+
   ['まる','さんかく','しかく','ほし'][h]+(b?' みずたま':'');
  return g(590+(i-(options.length-1)/2)*spacing,650,action('kw-'+i,
   group(t.hint===i?'zuRetry':'',tile)+dot(0,0,124,'transparent'),label),k)
 }).join('')
}
function kawariBridge(t){
 const chain=t?.chain;
 if(!Array.isArray(chain)||!chain.length||!chain.every(p=>/^[0-3]{2}[01]{2}$/.test(p)))return '';
 const n=chain.length,pitch=Math.min(205,1000/n);
 const radius=t.loop?Math.min(54,Math.sin(Math.PI/n)*120):pitch*.389;
 const points=chain.map((p,i)=>{
  const a=2*Math.PI*(i+.5)/n;
  return t.loop?{x:590-381*Math.cos(a),y:299-129*Math.sin(a)}:{x:590+(i-(n-1)/2)*pitch,y:300}
 });
 const links=repeat(t.loop?n:n-1,i=>{
  const a=points[i],b=points[(i+1)%n],d=`M${a.x} ${a.y}L${b.x} ${b.y}`;
  return line(d,'#dc6482',16)+line(d,'#ff98a2',10)
 });
 // 輪にしたときも糸は元の順につなぎ、跳ねる順だけ左から右にする。
 const wave=points.slice().sort((a,b)=>Math.round(a.x)-Math.round(b.x)||b.y-a.y);
 const beads=points.map((p,i)=>{
  const delay=Math.round(820*wave.indexOf(p)/Math.max(1,n-1));
  return g(p.x,p.y,group('bridgeHop',g(0,0,bead(chain[i],t.attributes),radius/50),
   `style="--delay:${delay}ms;--hop:-22px"`))
 }).join('');
 const last=wave.at(-1),star=g(last.x,last.y-radius-56,group('bridgeFlash',use('goldStar')+spark(42,-28,15)),.78);
 const defs=background().match(/<defs>[\s\S]*?<\/defs>/)[0];
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+defs+links+beads+star)
}
function preview(){
 return g(0,212,line('M-124 0H124','#f38485',15)+repeat(3,i=>g((i-1)*119,0,
  dot(0,0,55,sky,'#f8be67',4)+(i===2?box(-40,-40,80,80,10,'#4a99ff'):dot(0,0,45,i?'#4a99ff':'#f66864'))+eyes(0,0,.9)))+
  g(-118,-96,path('M0 -30L65 -20L0 4Z','#fa5b90','#cf4870',4)+line('M0 -30V38','#91573b',6)))
}
registerType('kawari',{
 title:'かわり つなぎ',name:'かわりつなぎ',spec,generate,preview,draw,bridge:kawariBridge,answer,background,field:'#ffe5d8',bar:'#e85287',
 action:a=>{if(!a.startsWith('kw-'))return false;answer(+a.slice(3));return true},
 hint:(t,i)=>i,describe:t=>({part:'strand',colors:t.chain.map(p=>+p[0]),color:+t.chain[0][0]})
});
