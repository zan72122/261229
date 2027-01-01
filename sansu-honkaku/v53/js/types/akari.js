import {registerType,seq,repeat,pick,shuffle,range,q,locked,state,wrong,win,nextMove,action,
 g,box,dot,line,path,group,sky,sun,keyCap,question} from '../core.js';

function rays(n,walls){
 return seq(n*n,i=>{
  if(walls.includes(i))return [];
  const a=[i];
  for(const d of [1,-1,n,-n]){
   for(let j=i+d;j>=0&&j<n*n&&!walls.includes(j);j+=d){
    if(Math.abs(d)===1&&Math.floor(j/n)!==Math.floor(i/n))break;
    a.push(j)
   }
  }
  return a
 })
}
// 光は交差も通過もできる。ソケットのない床にも光を届ける必要がある。
// 最も照らし方の少ない暗いマスを選び、最初に採る光源で排他的に分岐する。
export function solve({n,walls,fixed,closed}){
 const beam=rays(n,walls),lit=new Uint8Array(n*n),blocked=new Uint8Array(n*n);
 const floor=range(0,n*n-1).filter(i=>beam[i].length),placed=[],solutions=[];
 for(const i of closed)blocked[i]=1;
 function toggle(i,delta){
  for(const j of beam[i])lit[j]+=delta;
  if(delta===1)placed.push(i);else placed.pop()
 }
 for(const i of fixed){
  if(lit[i]||blocked[i]||!beam[i].length)return [];
  toggle(i,1)
 }
 function search(){
  let options=null;
  for(const j of floor)if(!lit[j]){
   const a=beam[j].filter(i=>!lit[i]&&!blocked[i]);
   if(!a.length)return;
   if(!options||a.length<options.length)options=a
  }
  if(!options){solutions.push(placed.slice());return}
  for(const i of options){
   toggle(i,1);search();toggle(i,-1);
   if(solutions.length===2)return;
   blocked[i]=1
  }
  for(const i of options)blocked[i]=0
 }
 search();return solutions
}
const modes=['first','avoid','divide','shadow','walls','crossing','rooms','sockets','wide','corners',
 'overlap','cluster','trial','open','chain','checkers','reverse','branch','match','tournament'];
function spec(lv,st){
 const n=lv<=2?4:lv<=5?5:lv<=8?6:7;
 return {lv,st,n,mode:modes[lv-1],hints:lv<=4?(lv<=2?2:3)-Math.floor((st-1)/2):0,
  extra:5-st,tries:lv>=13?4:1}
}
// 種カードの壁と光源。D4 対称操作で反転した問題も作る。
const seeds={
 4:[[5,10],[0,7,13]],
 5:[[3,11,21],[0,9,12,16,23]],
 6:[[8,17,24,33],[5,6,15,19,28,30,35]]
};
function layout({lv,n,st}){
 const all=range(0,n*n-1);
 if([1,3,6].includes(lv)&&pick([true,false]))return seeds[n].map(a=>a.slice());
 const count=[2,3,4,5,9,5,11,8,3,7,6,10,8,3,9,7,6,7,8,6][lv-1];
 const core={
  2:[5],3:[7,12],4:[6,7,11,17],5:[6,8,16,18],6:[7,28],
  7:[2,8,12,13,14,15,16,17,20,26,32],8:[7,10,25,28],10:[1,7,41,47],
  11:[8,12,36,40],12:[8,9,10,15,16,17,22,23],15:[9,11,15,19,22,26],
  18:[1,9,14],19:[10,15,19,22,26,38]
 }[lv]||[];
 const reserved=lv===10?[0,48]:lv===6?[2,8,12,13,14,15,16,17,20,26,32]:[];
 const walls=[...core,...shuffle(all.filter(i=>!core.includes(i)&&!reserved.includes(i))).slice(0,count-core.length)];
 const beam=rays(n,walls),solution=[],lit=new Set();
 // 1灯ごとに少なくとも自身のマスが明るくなる。
 for(let i=0;i<all.length;i++){
  const open=shuffle(all.filter(i=>beam[i].length&&!lit.has(i)));
  if(!open.length)return [walls,solution];
  if([6,9,11,14].includes(lv))open.sort((a,b)=>beam[b].filter(i=>!lit.has(i)).length-beam[a].filter(i=>!lit.has(i)).length);
  const lamp=open[0];solution.push(lamp);
  for(const j of beam[lamp])lit.add(j)
 }
 throw Error('あかりの配置が上限に達しました')
}
function candidate(cfg){
 const {n,lv,extra,hints}=cfg;
 const [wall,lamps]=layout(cfg);
 const flip=pick(range(0,7));
 function transform(i){
  let r=Math.floor(i/n),c=i%n;
  if(flip&1)r=n-1-r;
  if(flip&2)c=n-1-c;
  return flip&4?c*n+r:r*n+c
 }
 const walls=wall.map(transform),solution=shuffle(lamps.map(transform));
 const fixed=solution.slice(0,Math.min(hints,solution.length-1));
 const beam=rays(n,walls);
 const free=range(0,n*n-1).filter(i=>beam[i].length&&!solution.includes(i)&&!fixed.some(j=>beam[j].includes(i)));
 // 数字壁なしで複数解になる盤では、外しても一意性が残る×印を順に取り除く。
 const t={...cfg,walls,fixed,closed:free.slice(),solution,placed:fixed.slice()};
 const order=shuffle(free);
 for(const i of order){
  t.closed.splice(t.closed.indexOf(i),1);
  if(solve(t).length!==1)t.closed.push(i)
 }
 const spare=order.filter(i=>!t.closed.includes(i));
 t.closed.push(...spare.slice(0,extra));
 const sources=beam.map(a=>a.filter(i=>!t.closed.includes(i)&&!fixed.some(j=>beam[j].includes(i))));
 const pairs=range(0,n*n-1).filter(i=>sources[i].length===2&&solution.filter(j=>beam[i].includes(j)).length===1);
 t.focus=pick(pairs)??null;
 if(t.focus!=null)t.pair=sources[t.focus];
 t.score=spare.length-t.closed.length;
 return t
}
function generate(cfg){
 const batch=seq(cfg.tries,()=>candidate(cfg));
 batch.sort((a,b)=>b.score-a.score);
 // 二択の暗いマスがない場合も、同じ条件で検算した二択の原型を使用。
 const t=cfg.lv!==18?batch[0]:batch.find(t=>t.pair)??{...cfg,
  walls:[1,9,14,28,27,29,34],fixed:[],placed:[],focus:35,pair:[40,41],
  closed:[45,23,39,0,16,38,20,36,13,10,44,2,42,37,43,6,35,11,24,4,47,48],
  solution:[12,7,41,46,21,15,30,3]};
 const answers=solve(t);
 if(answers.length!==1||answers[0].length!==t.solution.length||answers[0].some(i=>!t.solution.includes(i)))throw Error('あかりの解を確認してください');
 if(cfg.lv===16){
  // 市松の2色のうち、例の電球が多く照らす色（または同数）を先に読む。
  const beam=rays(t.n,t.walls);
  t.sample=pick(t.solution.filter(i=>beam[i].length>1))??t.solution[0];
  const delta=beam[t.sample].reduce((s,i)=>s+(i%2?1:-1),0);
  t.parity=Math.sign(delta)+1
 }
 t.color=pick(range(0,5));return t
}

// ラウンド2のモックの SVG 部品。参照先の ID は型ごとに分ける。
const background=()=>g(590,56,g(-500,0,`
<defs>
    <linearGradient id="ak-gold" x2=".24" y2="1">
      <stop stop-color="#ffff9a"/><stop offset=".55" stop-color="#ffdd45"/><stop offset="1" stop-color="#ffb52c"/>
    </linearGradient>
    <linearGradient id="ak-cream" x2="0" y2="1">
      <stop stop-color="#fffff5"/><stop offset="1" stop-color="#ffe0ac"/>
    </linearGradient>
    <radialGradient id="ak-glow">
      <stop stop-color="#fffec5"/><stop offset=".4" stop-color="#fff7a0" stop-opacity=".66"/>
      <stop offset="1" stop-color="#fff4a5" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ak-paper" x2="0" y2="1">
      <stop id="ak-paperTop" stop-color="#a49bef"/><stop id="ak-paperBase" offset="1" stop-color="#ffe4e1"/>
    </linearGradient>
    <pattern id="ak-stripe" patternUnits="userSpaceOnUse" width="78" height="10">
      <rect width="39" height="10" fill="#fff" opacity=".11"/>
    </pattern>
    <linearGradient id="ak-floor" x2="0" y2="1">
      <stop stop-color="#eeb094"/><stop offset=".35" stop-color="#ffd2a9"/><stop offset="1" stop-color="#ffdbb9"/>
    </linearGradient>
    <linearGradient id="ak-sky" x2="0" y2="1">
      <stop stop-color="#242371"/><stop offset=".55" stop-color="#5660c8"/><stop offset="1" stop-color="#edaff9"/>
    </linearGradient>
    <linearGradient id="ak-drape" x2="1" y2=".2">
      <stop stop-color="#bc5289"/><stop offset=".65" stop-color="#f283ab"/><stop offset="1" stop-color="#ffb0bf"/>
    </linearGradient>
    <linearGradient id="ak-pot" x2=".7" y2=".8">
      <stop stop-color="#ffbba2"/><stop offset=".56" stop-color="#ff907b"/><stop offset="1" stop-color="#ed6672"/>
    </linearGradient>
    <linearGradient id="ak-leaf" x2="0" y2="1">
      <stop stop-color="#83eda2"/><stop offset="1" stop-color="#19aa92"/>
    </linearGradient>
    <linearGradient id="ak-shade" x2="0" y2="1">
      <stop stop-color="#ffb64a"/><stop offset=".62" stop-color="#ffda67"/><stop offset="1" stop-color="#fff5a0"/>
    </linearGradient>
    <radialGradient id="ak-aqua" cx=".32" cy=".18" r=".85">
      <stop stop-color="#aefbed"/><stop offset=".64" stop-color="#65d4ce"/><stop offset="1" stop-color="#35a9bf"/>
    </radialGradient>
    <linearGradient id="ak-wood" x2="0" y2="1">
      <stop stop-color="#ffce8f"/><stop offset=".48" stop-color="#f6aa72"/><stop offset="1" stop-color="#de8360"/>
    </linearGradient>
    <radialGradient id="ak-shadow">
      <stop stop-color="#80425f" stop-opacity=".44"/><stop offset="1" stop-color="#91466e" stop-opacity="0"/>
    </radialGradient>
    <path id="ak-glint" d="M0-13Q2-2 10 0Q2 2 0 13Q-2 2-10 0Q-2-2 0-13Z"/>
    <g id="ak-glints">
      <use href="#ak-glint" x="10" y="12" fill="#ffeb6a"/>
      <use href="#ak-glint" transform="translate(22 22) scale(.58)" fill="white"/>
    </g>
    <path id="ak-star" d="M-9-44Q0-61 9-44L19-25Q21-21 25-21L46-18Q63-15 51-2L35 14Q32 17 33 22L36 42Q39 59 23 51L4 41Q0 39-4 41L-23 51Q-39 59-36 42L-33 22Q-32 17-35 14L-51-2Q-63-15-46-18L-25-21Q-21-21-19-25Z"/>
    <g id="ak-goldStar" stroke-linejoin="round">
      <use href="#ak-star" y="3.5" fill="#ffb331" stroke="#cf762a" stroke-width="5"/>
      <use href="#ak-star" fill="url(#ak-gold)" stroke="#ffef96" stroke-width="4"/>
      <path d="M-11-28L-3-43Q0-48 3-42M-43-8L-33-10" fill="none" stroke="#fffde4" stroke-width="5" stroke-linecap="round"/>
    </g>
    <path id="ak-pane" d="M-72 315V160A104 104 0 0 1 136 160V315Z"/>
    <clipPath id="ak-glass"><use href="#ak-pane"/></clipPath>
    <g id="ak-sprout" stroke-linecap="round">
      <path d="M0 0Q-7-35 0-67" fill="none" stroke="#298071" stroke-width="6"/>
      <path d="M0-38C-28-42-38-89-12-113Q-1-125 11-114C39-89 26-47 0-38Z" fill="url(#ak-leaf)" stroke="#278576" stroke-width="4"/>
      <path d="M-17-78Q-18-93-7-104" fill="none" stroke="#c5ffba" stroke-width="5"/>
      <path d="M0-38V-78" fill="none" stroke="#2b9980" stroke-width="4"/>
    </g>
  </defs>

  <!-- 夜の窓と、灯りのついたベッドサイド -->
  <g id="ak-room" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
    <rect x="-1500" y="-20" width="4000" height="600" fill="url(#ak-paper)"/>
    <rect x="-1500" y="-20" width="4000" height="600" fill="url(#ak-stripe)"/>
    <rect x="-1500" y="566" width="4000" height="300" fill="url(#ak-floor)"/>
    <path d="M-1500 548H2500V567H-1500" fill="url(#ak-cream)" stroke="#c38ba0" stroke-width="3"/>
    <path d="M-1500 548H2500" stroke="#fffcec" stroke-width="6"/>
    <g fill="none" stroke="#c3796c" stroke-width="3" opacity=".34">
      <path d="M-1500 622H2500M-1500 698H2500M-57 567L-147 622M91 622L-14 698M167 698L127 740M848 567L908 622M1017 622L1125 698M810 698L869 740"/>
    </g>
    <path d="M-1500 626H2500M-1500 702H2500" stroke="#fff3cf" stroke-width="3" opacity=".6"/>
    <use href="#ak-pane" y="8" stroke="#7860aa" stroke-width="31" opacity=".27"/>
    <use href="#ak-pane" fill="url(#ak-sky)" stroke="#8461ab" stroke-width="32"/>
    <use href="#ak-pane" fill="url(#ak-sky)" stroke="url(#ak-cream)" stroke-width="24"/>
    <g clip-path="url(#ak-glass)">
      <use href="#ak-pane" fill="url(#ak-sky)" stroke="#bc89a5" stroke-width="6"/>
      <g transform="translate(7 4)">
        <circle cx="69" cy="142" r="86" fill="url(#ak-glow)" opacity=".62"/>
        <path d="M69 98C15 113 31 197 90 181Q110 175 115 155C74 161 59 129 75 103Q77 96 69 98Z" fill="url(#ak-gold)" stroke="#f9b53d" stroke-width="3"/>
        <path d="M43 142Q41 121 59 110M46 153L48 157" fill="none" stroke="#fffee7" stroke-width="5"/>
      </g>
      <g fill="#fffceb">
        <use href="#ak-glint" transform="translate(31 83) scale(.59)"/>
        <use href="#ak-glint" transform="translate(99 117) scale(.85)"/>
        <use href="#ak-glint" transform="translate(24 181) scale(.68)"/>
        <use href="#ak-glint" transform="translate(70 217) scale(.6)"/>
        <circle cx="118" cy="191" r="2.8"/><circle cx="104" cy="223" r="2"/>
        <circle cx="46" cy="200" r="2.5"/><circle cx="15" cy="127" r="2.3"/>
        <circle cx="61" cy="80" r="2.2"/><circle cx="121" cy="136" r="1.8"/>
      </g>
      <path d="M-60 273Q-8 234 43 266Q89 232 142 251V321H-60Z" fill="#6154af"/>
      <path d="M-30 289L23 252L69 291V320H-30ZM73 271L108 241L140 269V319H73Z" fill="#383781"/>
      <path d="M-30 289L23 252L69 291M73 271L108 241L140 269" fill="none" stroke="#302d72" stroke-width="8"/>
      <path d="M16 284H29V298H16ZM92 275H103V290H92ZM112 275H123V290H112Z" fill="#ffdd85"/>
      <path d="M-65 302Q61 281 146 308V329H-65Z" fill="#29275e"/>
    </g>
    <rect x="-90" y="308" width="248" height="22" rx="10" fill="url(#ak-cream)" stroke="#aa749d" stroke-width="4"/>
    <path d="M-80 313H149" stroke="white" stroke-width="5"/>
    <path d="M-123 27H61C57 111 28 176 3 210Q-1 238 19 351Q-8 369-39 354Q-78 369-105 347Z" fill="url(#ak-drape)" stroke="#b95288" stroke-width="4"/>
    <path d="M34 34Q29 129-12 201M-10 239L-4 335" fill="none" stroke="#d36094" stroke-width="8"/>
    <path d="M-55 199Q-23 209 6 202Q18 212 9 224Q-22 235-55 219Z" fill="url(#ak-gold)" stroke="#ca793c" stroke-width="3"/>
    <path d="M-160 24H62" stroke="#ae6566" stroke-width="14"/>
    <path d="M-160 22H62" stroke="#ffce89" stroke-width="7"/>
    <circle cx="65" cy="24" r="13" fill="url(#ak-gold)" stroke="#c07b54" stroke-width="3"/>
    <g transform="translate(72 540) scale(.92)">
      <ellipse cy="86" rx="112" ry="27" fill="url(#ak-shadow)"/>
      <use href="#ak-sprout" transform="translate(-2 9) rotate(-34) scale(1.09)"/>
      <use href="#ak-sprout" transform="translate(2 5) rotate(34) scale(1.12)"/>
      <use href="#ak-sprout" transform="translate(0 -4) scale(1.16)"/>
      <use href="#ak-sprout" transform="translate(-1 7) rotate(-68) scale(.82)"/>
      <use href="#ak-sprout" transform="translate(5 8) rotate(68) scale(.8)"/>
      <path d="M-54 5L-43 70Q-41 84-28 84H28Q41 84 43 70L54 5Z" fill="url(#ak-pot)" stroke="#b45567" stroke-width="4"/>
      <path d="M-38 24L-32 58" stroke="#ffd9bb" stroke-width="6"/>
      <rect x="-61" y="-5" width="122" height="26" rx="10" fill="url(#ak-pot)" stroke="#b45567" stroke-width="4"/>
      <path d="M-51 2H31" stroke="#ffd3ba" stroke-width="5"/>
      <path d="M0 63C-44 38-9 24 0 41C9 24 44 38 0 63Z" fill="#fff3d1"/>
    </g>
    <g transform="translate(930 476) scale(.94 1)">
      <ellipse cy="160" rx="148" ry="30" fill="url(#ak-shadow)"/>
      <path d="M-76 103V148Q-76 155-69 155H-55Q-49 155-48 148L-42 103M76 103V148Q76 155 69 155H55Q49 155 48 148L42 103" fill="url(#ak-wood)" stroke="#9e5560" stroke-width="4"/>
      <rect x="-80" y="4" width="160" height="118" rx="15" fill="url(#ak-wood)" stroke="#aa5e60" stroke-width="4"/>
      <rect x="-67" y="31" width="134" height="76" rx="12" fill="url(#ak-cream)" stroke="#ca745b" stroke-width="4"/>
      <rect x="-58" y="40" width="116" height="58" rx="8" fill="none" stroke="#ffd2a1" stroke-width="3"/>
      <use href="#ak-goldStar" transform="translate(0 67) scale(.33)"/>
      <rect x="-90" y="-8" width="180" height="32" rx="10" fill="url(#ak-wood)" stroke="#a15a66" stroke-width="4"/>
      <path d="M-80-1H79" fill="none" stroke="#ffe4ad" stroke-width="6"/>
      <circle cy="-128" r="219" fill="url(#ak-glow)" opacity=".94"/>
      <ellipse cy="-11" rx="74" ry="9" fill="url(#ak-shadow)"/>
      <path d="M-14-108H14L15-72C63-49 45-8 20-8H-20C-45-8-63-49-15-72Z" fill="url(#ak-aqua)" stroke="#337da0" stroke-width="4"/>
      <path d="M-28-43Q-26-54-16-58" fill="none" stroke="#dcfff5" stroke-width="6"/>
      <rect x="-39" y="-20" width="78" height="12" rx="6" fill="url(#ak-gold)" stroke="#c57942" stroke-width="3"/>
      <path d="M54-105V-64" stroke="#b77843" stroke-width="4"/>
      <circle cx="54" cy="-61" r="7" fill="url(#ak-gold)" stroke="#c57942" stroke-width="3"/>
      <ellipse cy="-99" rx="69" ry="15" fill="#fffea8" stroke="#d5823b" stroke-width="4"/>
      <path d="M-73-106L-46-185Q-43-194-34-195Q0-200 34-195Q43-194 46-185L73-106Q77-95 67-96Q0-105-67-96Q-77-95-73-106Z" fill="url(#ak-shade)" stroke="#d5823b" stroke-width="4"/>
      <path d="M-28-190L-43-104L-15-106L-10-192ZM28-190L43-104L15-106L10-192Z" fill="#fff6aa" opacity=".53"/>
      <path d="M-48-162L-40-184Q-39-189-27-189" stroke="#fff9c4" stroke-width="5" fill="none"/>
    </g>
    <g stroke="#fff2be" stroke-width="3">
      <path d="M877-10V125M940-10V70M990-10V162"/>
      <circle cx="877" cy="68" r="5" fill="#ffeb9b"/><circle cx="990" cy="95" r="5" fill="#ffeb9b"/>
    </g>
    <use href="#ak-goldStar" transform="translate(877 152) rotate(-9) scale(.56)"/>
    <use href="#ak-goldStar" transform="translate(940 88) rotate(12) scale(.39)"/>
    <use href="#ak-goldStar" transform="translate(990 184) rotate(8) scale(.45)"/>
    <g fill="#fffee3">
      <use href="#ak-glint" x="135" y="362"/><use href="#ak-glint" x="921" y="210"/>
      <use href="#ak-glint" transform="translate(852 258) scale(.75)"/>
      <use href="#ak-glint" transform="translate(139 30) scale(.72)"/>
      <use href="#ak-glint" transform="translate(15 397) scale(.78)"/>
      <circle cx="888" cy="224" r="4"/><circle cx="108" cy="389" r="4"/>
      <circle cx="965" cy="239" r="3"/><circle cx="859" cy="321" r="3"/>
    </g>
  </g>
  <defs>
    <linearGradient id="ak-rim" x2="0" y2="1">
      <stop stop-color="#fffdf0"/><stop offset=".42" stop-color="#fff3c7"/><stop offset="1" stop-color="#ffdc92"/>
    </linearGradient>
    <linearGradient id="ak-night" x2=".22" y2="1">
      <stop id="ak-nightTop" stop-color="#404c99"/><stop id="ak-nightBase" offset="1" stop-color="#283171"/>
    </linearGradient>
    <radialGradient id="ak-sunny" cx=".46" cy=".4" r=".77">
      <stop stop-color="#fffbb1"/><stop offset=".68" stop-color="#ffdf6b"/><stop offset="1" stop-color="#ffb139"/>
    </radialGradient>
    <linearGradient id="ak-brick" x2=".05" y2="1">
      <stop stop-color="#aa6447"/><stop offset=".45" stop-color="#8c4936"/><stop offset="1" stop-color="#71352b"/>
    </linearGradient>
    <radialGradient id="ak-bulb" cx=".36" cy=".26" r=".79">
      <stop stop-color="#fffff8"/><stop offset=".54" stop-color="#fff993"/><stop offset=".86" stop-color="#ffd535"/><stop offset="1" stop-color="#ffaa23"/>
    </radialGradient>
    <radialGradient id="ak-red" cx=".34" cy=".2" r=".8">
      <stop stop-color="#fff0d1"/><stop offset=".51" stop-color="#ff897f"/><stop offset="1" stop-color="#fa495f"/>
    </radialGradient>
    <linearGradient id="ak-socket" x2="1" y2=".15">
      <stop stop-color="#9ca6df"/><stop offset=".42" stop-color="#e3eeff"/><stop offset="1" stop-color="#8b86ce"/>
    </linearGradient>
    <!-- 1マスの中心が原点。空きマスには小さな電球のくぼみ。 -->
    <g id="ak-offTile">
      <rect x="-48.3" y="-48.3" width="96.6" height="96.6" rx="9" fill="url(#ak-night)"/>
      <path d="M-46.5-33V-39Q-46.5-46.5-39-46.5H39Q46.5-46.5 46.5-39" fill="none" stroke="#b9d1ff" stroke-width="2" opacity=".21"/>
      <path d="M-46 36V39Q-46 46  -39 46H39Q46 46 46 39V36" fill="none" stroke="#101747" stroke-width="3" opacity=".38"/>
      <g fill="none" stroke="#becfff" stroke-width="2.7" stroke-linecap="round" opacity=".27">
        <path d="M-5 7C-5 3-11 2-11-5A11 11 0 1 1 11-5C11 2 5 3 5 7ZM-4 11H4M-1 15H1"/>
      </g>
    </g>
    <g id="ak-onTile">
      <rect x="-48.3" y="-48.3" width="96.6" height="96.6" rx="9" fill="#ea9231"/>
      <rect x="-48.3" y="-48.3" width="96.6" height="93.3" rx="9" fill="url(#ak-sunny)"/>
      <path d="M-46-29V-38Q-46-46-38-46H38Q46-46 46-38V-29" fill="none" stroke="#fff8c0" stroke-width="3" opacity=".85"/>
      <use href="#ak-glint" transform="translate(-30 -28) scale(.64)" fill="#fffde2"/>
      <circle cx="-20" cy="-21" r="2" fill="#fffce2"/>
    </g>
    <g id="ak-halfBrick">
      <rect width="44" height="28" rx="5" fill="url(#ak-brick)"/>
      <path d="M3 11V7Q3 3 7 3H36" fill="none" stroke="#df9b70" stroke-width="2.6" stroke-linecap="round" opacity=".73"/>
      <path d="M6 24H38" stroke="#652d28" stroke-width="2.5" stroke-linecap="round"/>
    </g>
    <g id="ak-block">
      <rect x="-49" y="-49" width="98" height="98" rx="9" fill="#462327"/>
      <use href="#ak-halfBrick" x="-46" y="-46"/><use href="#ak-halfBrick" x="2" y="-46"/>
      <rect x="-46" y="-14" width="92" height="28" rx="5" fill="url(#ak-brick)"/>
      <path d="M-43-4V-7Q-43-11-39-11H29M35-11H39" stroke="#df9b70" fill="none" stroke-width="2.6" stroke-linecap="round" opacity=".73"/>
      <path d="M-40 10H40" stroke="#652d28" stroke-width="2.5" stroke-linecap="round"/>
      <use href="#ak-halfBrick" x="-46" y="18"/><use href="#ak-halfBrick" x="2" y="18"/>
    </g>
    <path id="ak-glassBulb" d="M-12 19C-12 10-27 8-27-10A27 27 0 1 1 27-10C27 8 12 10 12 19Z"/>
    <g id="ak-base" stroke="#474370" stroke-width="2.5">
      <rect x="-7" y="28" width="14" height="10" rx="5" fill="#756fa4"/>
      <rect x="-13" y="16" width="26" height="17" rx="6" fill="url(#ak-socket)"/>
      <path d="M-12 23L12 21M-12 28L12 26" fill="none" stroke-width="2" stroke-linecap="round"/>
    </g>
    <g id="ak-face">
      <g fill="#241a2a">
        <ellipse cx="-10.5" rx="3.1" ry="4.7"/><ellipse cx="10.5" rx="3.1" ry="4.7"/>
      </g>
      <g fill="white">
        <circle cx="-11.3" cy="-1.9" r="1.25"/><circle cx="9.7" cy="-1.9" r="1.25"/>
      </g>
      <g fill="#ff8193">
        <ellipse cx="-16.2" cy="5" rx="4.7" ry="2.8"/><ellipse cx="16.2" cy="5" rx="4.7" ry="2.8"/>
      </g>
    </g>
    <g id="ak-happyBulb">
      <circle r="44" fill="#fffed5" fill-opacity=".47" stroke="#fffde6" stroke-width="2.4"/>
      <path d="M-32-13L-38-15M32-13L38-15M-31 4L-37 6M31 4L37 6M-24 18L-29 23M24 18L29 23" fill="none" stroke="white" stroke-width="3.6" stroke-linecap="round"/>
      <use href="#ak-glassBulb" fill="url(#ak-bulb)" stroke="#d5791f" stroke-width="3"/>
      <use href="#ak-face" y="-8"/>
      <path d="M-4-5Q0 1 4-5" stroke="#442333" stroke-width="2" fill="none" stroke-linecap="round"/>
    </g>
    <g id="ak-redBulb">
      <circle r="44" fill="#ff8a7f" fill-opacity=".54" stroke="#ed4c59" stroke-width="2.4"/>
      <use href="#ak-glassBulb" fill="url(#ak-red)" stroke="#bb304e" stroke-width="3"/>
      <use href="#ak-face" y="-8"/>
      <ellipse cy="-2.8" rx="2.7" ry="3.2" fill="#702544"/>
    </g>
    <g id="ak-reflection" fill="none" stroke="white" stroke-linecap="round">
      <path d="M-18-19Q-15-26-7-29" stroke-width="5"/>
      <path d="M-20-13V-12" stroke-width="3.7"/>
    </g>
    <g id="ak-stud">
      <circle cy="1.5" r="7.6" fill="#c17949"/>
      <circle r="7.4" fill="url(#ak-gold)" stroke="#ea9f42" stroke-width="1.7"/>
      <circle cx="-2" cy="-2.8" r="2.5" fill="#fffede"/>
    </g>
  </defs>
    <g id="ak-frame" aria-hidden="true">
      <rect x="161" y="34" width="678" height="675" rx="48" fill="#783963" opacity=".13"/>
      <rect x="166" y="32" width="668" height="666" rx="43" fill="url(#ak-wood)" stroke="#935267" stroke-width="5"/>
      <rect x="166" y="21" width="668" height="668" rx="43" fill="url(#ak-rim)" stroke="#ae6461" stroke-width="5"/>
      <rect x="172" y="27" width="656" height="654" rx="37" fill="none" stroke="white" stroke-width="5" opacity=".89"/>
      <rect x="187" y="42" width="626" height="626" rx="24" fill="#e69a4d" stroke="#fffdde" stroke-width="4"/>
      <rect x="191" y="46" width="618" height="618" rx="20" fill="#131745" stroke="#653951" stroke-width="3"/>
      <use href="#ak-stud" x="190" y="45"/><use href="#ak-stud" x="810" y="45"/>
      <use href="#ak-stud" x="190" y="665"/><use href="#ak-stud" x="810" y="665"/>
    </g>
`),764/720);
const use=(id,attrs="")=>`<use href="#ak-${id}" ${attrs}/>`;
function judge({n,walls,placed}){
 const beam=rays(n,walls),bad=new Set(),lit=Array(n*n).fill(0);
 for(const i of placed){
  for(const j of beam[i]){
   lit[j]++;
   if(i!==j&&placed.includes(j)){bad.add(i);bad.add(j)}
  }
 }
 return {beam,bad,lit,done:bad.size===0&&lit.every((v,i)=>v||walls.includes(i))}
}
function answer(i){
 if(locked)return;
 if(q.parity!=null){
  state.session.touched=true;q.hint=null;
  if(i!==q.parity)return wrong(i);
  delete q.parity;nextMove();return
 }
 if(i<0||i>=q.n*q.n||q.fixed.includes(i)||q.walls.includes(i)||q.closed.includes(i))return;
 state.session.touched=true;q.hint=null;q.last=i;
 const added=!q.placed.includes(i);
 if(added)q.placed.push(i);else q.placed.splice(q.placed.indexOf(i),1);
 const {bad,done,lit,beam}=judge(q);
 if(done)return win();
 // 残りの暗い床に届くソケットがなくなった時も、置き直せるように知らせる。
 q.dark=lit.findIndex((v,j)=>!v&&beam[j].length&&beam[j].every(h=>lit[h]||q.closed.includes(h)));
 if(added&&(bad.has(i)||q.dark>=0))return wrong(i);
 nextMove()
}
function draw(t){
 const {n,lv,placed,walls,fixed,closed}=t;
 const {lit,bad,beam}=judge(t),pitch=612/n;
 const dark=lv===19?range(0,n*n-1).filter(i=>!lit[i]&&beam[i].length).map(i=>({
  i,a:beam[i].filter(h=>!lit[h]&&!closed.includes(h))
 })).sort((a,b)=>a.a.length-b.a.length)[0]:null;
 const focus=lv===18&&!lit[t.focus]?t.focus:dark?.i;
 const pair=lv===18&&!lit[t.focus]?t.pair:dark?.a;
 const cells=repeat(n*n,i=>{
  const r=Math.floor(i/n),c=i%n,x=194+(c+.5)*pitch,y=49+(r+.5)*pitch;
  if(walls.includes(i))return g(x,y,use('block'),pitch/100);
  const on=placed.includes(i),pin=fixed.includes(i),off=closed.includes(i);
  let a=use(lit[i]?'onTile':'offTile');
  if(lv===16&&(r+c)%2)a+=box(-47,-47,94,94,9,'#d468fa77');
  if(off)a+=dot(0,0,20,lit[i]?'#f5c256':'#2b3168')+line('M-9 -9L9 9M-9 9L9 -9',lit[i]?'#9a5b31':'#a6a8d9',4);
  if(on){
   a+=group(bad.has(i)?'zuRetry':locked?'beat':i===t.last?'ronriIn':'',
    use(bad.has(i)?'redBulb':'happyBulb')+use('base')+use('reflection'));
   if(pin)a+=dot(32,32,12,'#6663bc',sky,2)+line('M26 32L31 37L38 27',sky,3)
  }
  if(lv===17){
   const count=beam[i].filter(j=>t.solution.includes(j)).length;
   a+=repeat(count,j=>dot(31-13*j,-32,5,'#fff8b2','#c78726',1.4))
  }
  if(i===t.dark||i===focus)a+=group('pulse',box(-43,-43,86,86,9,'none',i===t.dark?'#ff837d':sun,6));
  if(pair?.includes(i))a+=dot(0,0,29,'none','#65f4eb',4,'stroke-dasharray="7 8"');
  if(t.parity!=null&&i===t.sample)a+=group('pulse',use('happyBulb')+use('base')+use('reflection'));
  if(!pin&&!off&&t.parity==null)a=action('ak-'+i,a+box(-50,-50,100,100,0,'transparent'),
   (r+1)+'ぎょう '+(c+1)+'れつ '+(on?'あかり':lit[i]?'あかるい':'くらい'),`aria-pressed="${on}"`);
  return g(x,y,a,pitch/100)
 });
 let quiz='';
 if(t.parity!=null){
  const square=(x,odd)=>box(x-20,-20,40,40,7,odd?'#965acf':'#474a9e',sky,2);
  quiz=g(1051,170,use('happyBulb')+use('base')+question(0,88,.75,'#533578'))+
   repeat(3,j=>action('ak-'+j,keyCap(1051,375+125*j,202,92,group(t.hint===j?'zuRetry':'',
    square(-59,false)+square(59,true)+(j===1?line('M-14 -7H14M-14 7H14','#554478',7):
    g(0,0,line('M-10 -16L12 0L-10 16','#554478',7),1,j===0?0:180)))),
    ['あおが おおい','おなじ','むらさきが おおい'][j]))
 }
 return g(590,56,g(-500,0,cells),764/720)+quiz
}
function preview(){
 const bulb=dot(0,0,84,'#fff8ac')+path('M-20 31C-20 13 -52 15 -52 -24A52 52 0 1 1 52 -24C52 14 20 13 20 31Z',
  '#ffe638','#c38024',5)+box(-23,30,46,34,10,'#e3e8ff','#776aad',4)+line('M-30 -35L-20 -46',sky,9)+
  dot(-17,-20,6,'#513951')+dot(17,-20,6,'#513951')+line('M-8 -8Q0 3 8 -8','#513951',4);
 return g(0,217,box(-157,-161,314,322,34,'#232653','#ffeabe',12)+repeat(9,i=>g((i%3-1)*98,(Math.floor(i/3)-1)*98,
  box(-46,-46,92,92,10,i%3===1||i>=3&&i<=5?'#ffde6b':'#464a9c')))+g(0,0,bulb,.8))
}
function bridge(t){
 if(!t?.n||!Array.isArray(t.placed)||!t.placed.length||!Array.isArray(t.walls))return '';
 const {n,walls,placed}=t,pitch=612/n,beam=rays(n,walls);
 if(!placed.every(i=>beam[i]?.length))return '';
 const gap=Math.min(170,650/Math.max(1,placed.length-1)),arrival=Array(n*n).fill(Infinity);
 // 壁までの光路に沿って点灯する。交差するマスは先に光が届いた時刻を使う。
 placed.forEach((i,k)=>{
  for(const j of beam[i]){
   const d=Math.abs(i%n-j%n)+Math.abs(Math.floor(i/n)-Math.floor(j/n));
   arrival[j]=Math.min(arrival[j],Math.round(k*gap+38*d))
  }
 });
 const cells=repeat(n*n,i=>{
  const r=Math.floor(i/n),c=i%n,x=194+(c+.5)*pitch,y=49+(r+.5)*pitch;
  if(walls.includes(i))return g(x,y,use('block'),pitch/100);
  const lit=Number.isFinite(arrival[i]),delay=`style="--delay:${arrival[i]}ms"`;
  let art=use('offTile');
  if(lit)art+=group('bridgeLamp',use('onTile'),delay)+
   group('bridgeRay bridgeGlow',box(-48,-48,96,96,9,'#fffbc095'),delay);
  if(t.lv===16&&(r+c)%2)art+=box(-47,-47,94,94,9,'#d468fa77');
  if(t.closed?.includes(i))art+=dot(0,0,20,lit?'#f5c256':'#2b3168')+
   line('M-9 -9L9 9M-9 9L9 -9',lit?'#9a5b31':'#a6a8d9',4);
  if(placed.includes(i)){
   const pin=t.fixed?.includes(i)?dot(32,32,12,'#6663bc',sky,2)+line('M26 32L31 37L38 27',sky,3):'';
   art+=group('bridgePop',use('happyBulb')+use('base')+use('reflection')+pin,delay)
  }
  if(t.lv===17)art+=repeat(beam[i].filter(j=>t.solution?.includes(j)).length,j=>dot(31-13*j,-32,5,'#fff8b2','#c78726',1.4));
  return g(x,y,art,pitch/100)
 });
 // 部屋の背景だけを外し、前後の defs と木枠は残す。
 const board=background().replace(/<g id="ak-room"[\s\S]*?(?=<defs>)/,'');
 const glow=group('bridgeRay bridgeGlow',box(166,21,668,668,43,'#fffbd342'),'style="--delay:.9s"');
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+board+g(590,56,g(-500,0,cells+glow),764/720))
}
registerType('akari',{
 title:'あかりの へや',name:'あかりの部屋',preview,field:'#a4a3ec',bar:'#5556c4',background,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('ak-'))return false;answer(+a.slice(3));return true},
 hint:(t,i)=>i,describe:t=>({part:'gem',number:t.solution.length,color:t.color})
});
