import {registerType,seq,repeat,pick,shuffle,range,q,locked,state,wrong,win,nextMove,action,
 g,box,dot,line,path,group,sky,question,keyCap} from '../core.js';

const row=(i,n)=>Math.floor(i/n);
function adjacent(i,j,n,side=false){
 return Math.abs(i%n-j%n)+Math.abs(row(i,n)-row(j,n))===1&&(!side||row(i,n)===row(j,n))
}
function touches(i,j,n){
 return Math.abs(i%n-j%n)<=1&&Math.abs(row(i,n)-row(j,n))<=1
}
function counts(n,placed){
 const dots=Array(n*2).fill(0);
 for(const i of placed){dots[row(i,n)]++;dots[n+i%n]++}
 return dots
}
// L19 だけは木とテントを1対1に結ぶ。盤の解数と結び方の数は別々に数える。
export function links({trees,n},placed){
 const answers=[],path=[];
 function walk(){
  if(path.length===trees.length){answers.push(path.slice());return}
  const tree=trees[path.length];
  for(const i of placed)if(!path.includes(i)&&adjacent(tree,i,n)){
   path.push(i);walk();path.pop();
   if(answers.length>1)return
  }
 }
 walk();return answers
}
export function solve(t){
 const {n,trees,rocks,dots,fixed,lv}=t;
 const choices=range(0,n*n-1).filter(i=>!trees.includes(i)&&!rocks.includes(i)&&trees.some(j=>adjacent(i,j,n,lv===1)));
 const near=trees.map(j=>choices.filter(i=>adjacent(i,j,n,lv===1)));
 const solutions=[],placed=fixed.slice(),used=counts(n,placed);
 if(fixed.some((i,k)=>!choices.includes(i)||fixed.slice(0,k).some(j=>touches(i,j,n))))return [];
 function search(pool){
  const left=trees.length-placed.length;
  pool=pool.filter(i=>!placed.some(j=>touches(i,j,n))&&
   used[row(i,n)]!==dots[row(i,n)]&&used[n+i%n]!==dots[n+i%n]);
  if(left<0||pool.length<left)return;
  for(let a=0;a<dots.length;a++){
   if(dots[a]==null)continue;
   const need=dots[a]-used[a];
   if(need<0||need>left||need>0&&pool.filter(i=>(a<n?row(i,n):n+i%n)===a).length<need)return
  }
  let branch=pool;
  for(const cells of near){
   if(cells.some(i=>placed.includes(i)))continue;
   const allowed=cells.filter(i=>pool.includes(i));
   if(!allowed.length||!left)return;
   if(allowed.length<branch.length)branch=allowed
  }
  if(!left){
   if(lv!==19||links(t,placed).length)solutions.push(placed.slice());
   return
  }
  // 次の枝では先行候補を除外し、2本の木に接する同じ配置を重複計数しない。
  for(const i of branch){
   pool=pool.filter(j=>j!==i);
   placed.push(i);used[row(i,n)]++;used[n+i%n]++;
   search(pool);
   placed.pop();used[row(i,n)]--;used[n+i%n]--;
   if(solutions.length===2)return
  }
 }
 search(choices);return solutions
}

// ラウンド2のモックの SVG 部品。参照先の ID は型ごとに分ける。
const background=()=>g(590,56,g(-500,0,`
<linearGradient id="ct-skies" x2="0" y2="1"><stop stop-color="#7ed9ff"/><stop offset=".6" stop-color="#e3feef"/><stop offset="1" stop-color="#99dc66"/></linearGradient><rect width="1180" height="720" x="-90" fill="url(#ct-skies)"/>
<defs>
    <g id="ct-leaves">
      <path d="M26 19Q14 19 12 4Q27 2 26 19" fill="#fff075"/>
      <path d="M22 23Q14 30 1 19Q13 10 22 23" fill="#c5f987"/>
    </g>
    <linearGradient id="ct-gold" x1=".3" x2=".6" y2="1">
      <stop stop-color="#fff794"/><stop offset=".53" stop-color="#ffde44"/><stop offset="1" stop-color="#ffb727"/>
    </linearGradient>
    <linearGradient id="ct-cloud" x2="0" y2="1">
      <stop stop-color="#fff"/><stop offset=".65" stop-color="#fffef7"/><stop offset="1" stop-color="#e4f7fb"/>
    </linearGradient>
    <linearGradient id="ct-mountain" x2=".3" y2="1">
      <stop stop-color="#72c9d7"/><stop offset="1" stop-color="#98e5cf"/>
    </linearGradient>
    <linearGradient id="ct-hills" x2="0" y2="1">
      <stop stop-color="#a2df7d"/><stop offset="1" stop-color="#6dc78a"/>
    </linearGradient>
    <linearGradient id="ct-field" x2=".12" y2=".96">
      <stop stop-color="#dcf58b"/><stop offset=".5" stop-color="#b9e974"/><stop offset="1" stop-color="#85d060"/>
    </linearGradient>
    <linearGradient id="ct-stream" x2=".2" y2="1">
      <stop stop-color="#8ce5ed"/><stop offset="1" stop-color="#4ac8df"/>
    </linearGradient>
    <linearGradient id="ct-bush" x2=".1" y2="1">
      <stop stop-color="#98dd53"/><stop offset="1" stop-color="#47b76b"/>
    </linearGradient>
    <radialGradient id="ct-glow">
      <stop stop-color="#fffeca"/><stop offset=".52" stop-color="#fff8a5" stop-opacity=".87"/>
      <stop offset="1" stop-color="#fffebe" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ct-wood" x2=".08" y2="1">
      <stop stop-color="#ffdd91"/><stop offset=".32" stop-color="#ffcb77"/><stop offset="1" stop-color="#f3b263"/>
    </linearGradient>
    <linearGradient id="ct-sign" x2="0" y2="1">
      <stop stop-color="#fffef3"/><stop offset="1" stop-color="#fff2cc"/>
    </linearGradient>
    <linearGradient id="ct-grassA" x2=".2" y2="1">
      <stop stop-color="var(--a1)"/><stop offset="1" stop-color="var(--a2)"/>
    </linearGradient>
    <linearGradient id="ct-grassB" x2=".2" y2="1">
      <stop stop-color="var(--b1)"/><stop offset="1" stop-color="var(--b2)"/>
    </linearGradient>
    <linearGradient id="ct-foliage" x1=".42" x2=".58" y2="1">
      <stop stop-color="#b8fa5c"/><stop offset=".5" stop-color="#58cf54"/><stop offset="1" stop-color="#1caa62"/>
    </linearGradient>
    <linearGradient id="ct-trunk" x2="1" y2="0">
      <stop stop-color="#d08842"/><stop offset=".38" stop-color="#d99048"/><stop offset="1" stop-color="#ae5d2e"/>
    </linearGradient>
    <linearGradient id="ct-orangeCanvas" x1=".4" x2=".64" y2="1">
      <stop stop-color="#fff18a"/><stop offset=".45" stop-color="#ffc446"/><stop offset="1" stop-color="#ff902c"/>
    </linearGradient>
    <linearGradient id="ct-redCanvas" x2=".24" y2="1">
      <stop stop-color="#ffb7aa"/><stop offset=".6" stop-color="#ff796f"/><stop offset="1" stop-color="#ff5262"/>
    </linearGradient>
    <linearGradient id="ct-button" x2="0" y2="1">
      <stop stop-color="#ffab3a"/><stop offset="1" stop-color="#ff782d"/>
    </linearGradient>
    <filter id="ct-shadow" x="-.2" y="-.2" width="1.4" height="1.4">
      <feGaussianBlur stdDeviation="9"/>
    </filter>

    <g id="ct-eye">
      <ellipse rx="3.9" ry="6.25" fill="#252329"/>
      <circle cx="-1.05" cy="-2.6" r="1.62" fill="#fff"/>
    </g>
    <g id="ct-face">
      <ellipse cx="-22" cy="9.3" rx="6.6" ry="4.35" fill="#ff9a9e"/>
      <ellipse cx="22" cy="9.3" rx="6.6" ry="4.35" fill="#ff9a9e"/>
      <use href="#ct-eye" x="-14.4"/><use href="#ct-eye" x="14.4"/>
      <path d="M-5.5 8Q0 16 5.5 8" stroke="#3d2d22" stroke-width="3.15" stroke-linecap="round" fill="none"/>
    </g>
    <path id="ct-tuft" d="M-11-4Q-6-4-3 0Q-5-12-1-10Q1-10 2-1Q9-9 11-6L6 3Q4 5-5 4Z"/>
    <path id="ct-top" d="M29 29C31 16 44 7 59 7C75 7 87 16 90 29
      C102 31 111 42 111 56C111 72 100 84 83 84
      Q76 84 71 81Q60 89 47 82C25 89 9 74 9 56C9 43 17 33 29 29Z"/>
    <g id="ct-treeArt" stroke-linejoin="round" stroke-linecap="round">
      <ellipse cx="60" cy="106" rx="36" ry="7.4" fill="#398343" opacity=".25"/>
      <path d="M50 69Q53 94 46 103Q43 108 53 107L60 106L70 107Q78 108 74 102Q68 93 70 69Z"
        stroke="#89491f" stroke-width="3.5" fill="url(#ct-trunk)"/>
      <path d="M51 90L69 92V81L51 80Z" fill="#954c26" opacity=".6"/>
      <path d="M55 93L54 101" stroke="#ffbb68" stroke-width="3"/>
      <use href="#ct-top" fill="url(#ct-foliage)"/>
      <path d="M10 51C12 67 30 77 47 72Q58 80 72 71C93 78 107 60 106 41
        C119 66 98 92 71 81Q60 89 47 82C24 89 6 73 10 51" fill="#138345" opacity=".32"/>
      <path d="M14 52Q17 35 33 33C41 6 74 4 88 29Q67-1 39 18L28 30Q13 34 14 52"
        fill="#ecffac" opacity=".72"/>
      <use href="#ct-top" fill="none" stroke="#138345" stroke-width="3.8"/>
      <path d="M40 28Q45 19 56 18M21 49Q22 45 26 43" fill="none" stroke="#f1ffbe" stroke-width="5.4"/>
      <circle cx="64.5" cy="18.8" r="2.6" fill="#f4ffce"/>
      <path d="M79 37Q76 28 70 30Q66 34 79 37M82 40Q89 34 92 39Q92 44 82 40" fill="#ecffa0" opacity=".57"/>
      <use href="#ct-face" x="60" y="50.5"/>
      <use href="#ct-tuft" fill="#1caa62" transform="translate(83 103) scale(.72)"/>
    </g>
    <g id="ct-tentArt" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="60" cy="104" rx="52" ry="7.4" fill="#723f18" opacity=".2"/>
      <path d="M46 35V10" stroke="#905432" stroke-width="3.8"/>
      <path d="M47 10Q56 5 66 11L74 14Q76 16 72 17L62 20Q55 25 47 22Z"
        fill="#ff6350" stroke="#c8402a" stroke-width="2.6"/>
      <path d="M51 13Q55 11 60 12" stroke="#ffb795" stroke-width="2.6" fill="none"/>
      <path d="M46 31L76 33Q81 33 84 40Q96 71 113 92Q116 96 110 98L85 103L44 90Z"
        fill="var(--side,#f67a2f)" stroke="var(--seam,#ba521d)" stroke-width="3.7"/>
      <path d="M57 36L77 37Q81 38 82 43L64 43Z" fill="var(--edging,#ffcb65)"/>
      <path d="M75 44Q82 65 100 92L85 95Z" fill="var(--seam,#c4451b)" opacity=".41"/>
      <path d="M40 35Q46 24 53 35Q70 71 89 97Q92 103 83 103H12Q3 103 8 96Q26 68 40 35Z"
        fill="var(--canvas,url(#ct-orangeCanvas))" stroke="var(--seam,#ba521d)" stroke-width="3.7"/>
      <path d="M17 94Q30 74 45 40M50 43Q64 72 80 95" stroke="var(--edging,#ffe583)"
        stroke-width="4.3" fill="none"/>
      <path d="M25 102Q40 82 45 63Q47 57 50 64Q57 85 70 102Z"
        fill="var(--inside,#783d2a)" stroke="var(--seam,#ad4b1f)" stroke-width="3.1"/>
      <path d="M47 65L47 101H29Q43 81 47 65" fill="var(--seam,#b85b28)"/>
      <path d="M48 62Q45 84 29 97L22 89Q36 83 48 62M48 62Q54 84 67 97L74 89Q60 83 48 62"
        fill="var(--fold,#ff8423)" stroke="var(--seam,#ba521d)" stroke-width="2.4"/>
      <path d="M43 41L37 53M33 60L32 62" stroke="#fffee4" stroke-width="4.6" fill="none"/>
      <path d="M14 102H82" stroke="var(--seam,#ac491c)" stroke-width="3.3"/>
    </g>

    <!-- 草原の遠景と手前の草花 -->
    <path id="ct-puff" fill="url(#ct-cloud)" d="M-75 12C-86 11-83 0-68-2C-64-18-48-28-30-21
      C-19-58 34-53 39-14C53-22 68-14 69-3C90-3 89 12 75 12Z"/>
    <g id="ct-peak">
      <path fill="url(#ct-mountain)" d="M-172 172L-13 6Q0-8 13 6L166 172Z"/>
      <path fill="#51b4ce" opacity=".45" d="M13 6L166 172H14L42 92L10 57L-8 82Z"/>
      <path fill="#f5ffff" d="M-55 50L-13 6Q0-8 13 6L56 53L30 43Q26 41 24 44L12 55
        Q8 59 5 55L-9 40Q-12 37-15 39L-32 48L-36 44Z"/>
    </g>
    <g id="ct-pine" stroke-linejoin="round">
      <path d="M-7-61H7L9-1Q0 2-9-1Z" fill="#a16f43"/>
      <path d="M-7-36Q-63-26-51-44L-29-80Q-49-73-39-90L-18-125Q-33-121-24-136L-6-169Q0-181 6-169
        L26-133Q33-121 19-125L41-87Q47-76 30-80L52-43Q62-26 8-36Z" fill="currentColor"/>
      <path d="M-41-82L-18-125Q-33-121-24-136L-6-169Q0-181 6-169L26-133Q33-121 19-125
        L40-88Q-3-73-41-82" fill="#b7f177" opacity=".27"/>
      <path d="M-26-126L-6-169Q0-181 6-169L26-133Q32-121 16-124Q-13-111-26-126"
        fill="#d1f589" opacity=".4"/>
    </g>
    <g id="ct-shrub">
      <path d="M-68 0Q-76-30-45-32C-45-57-18-68 0-54C19-69 49-57 48-32Q79-31 72 0Q0 11-68 0Z" fill="url(#ct-bush)"/>
      <path d="M-54-10Q-54-20-44-21M-31-34Q-29-43-21-43M4-28Q7-40 16-39" fill="none"
        stroke="#ccf670" stroke-width="7" stroke-linecap="round" opacity=".77"/>
    </g>
    <g id="ct-flower">
      <path d="M1 2L-1 31" stroke="#52ae43" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M-1 31Q-16 31-18 18Q-5 17-1 31M0 27Q2 13 16 14Q14 27 0 27" fill="#65b745"/>
      <path d="M-5-8C-6-23 7-23 6-8C17-16 23-3 11 1C24 7 15 18 6 9C7 23-8 23-6 9
        C-16 18-24 6-11 1C-25-5-16-16-5-8" fill="currentColor"/>
      <circle r="7.5" fill="#ffb52a"/><circle cy="-1.2" r="6.2" fill="#ffdb46"/>
      <ellipse cx="-2" cy="-3.5" rx="2.5" ry="1.5" fill="#fffa9d"/>
    </g>
    <g id="ct-mushroom" stroke-linejoin="round" stroke-width="2.5">
      <ellipse cy="1" rx="23" ry="4.5" fill="#579d38" opacity=".4"/>
      <path d="M-6-27Q-8-18-12-6Q-14 4 1 2Q15 2 12-6L6-27Z" fill="#fff2ce" stroke="#c19152"/>
      <path d="M-25-22C-28-30-17-48 0-48C17-48 28-29 25-22Q24-16 0-17T-25-22Z"
        fill="#ff7152" stroke="#d34b30"/>
      <g fill="#fff9db"><circle cx="-12" cy="-32" r="5.2"/><circle cx="4" cy="-39" r="4"/><circle cx="14" cy="-28" r="4.6"/></g>
    </g>
    <path id="ct-glint" d="M0-17Q2-2 13 0Q2 2 0 17Q-2 2-13 0Q-2-2 0-17Z"/>
    <path id="ct-star" d="M-9-43Q0-59 9-43L19-24L42-20Q60-17 47-3L32 12L35 35Q38 54 21 46
      L0 36L-21 46Q-38 54-35 35L-32 12L-47-3Q-60-17-42-20L-19-24Z"/>
    <g id="ct-goldStar" stroke-linejoin="round" stroke-linecap="round">
      <use href="#ct-star" y="3.2" fill="#ffae28" stroke="#eb8b21" stroke-width="6.2"/>
      <use href="#ct-star" fill="url(#ct-gold)" stroke="#fff599" stroke-width="3"/>
      <path d="M-11-29L-5-40Q-3-44 0-44M-40-11L-29-13" fill="none" stroke="#fffef1" stroke-width="5.2"/>
    </g>
    <g id="ct-peg">
      <circle cy="1.5" r="6.3" fill="#ffe698"/>
      <circle r="6" fill="#cb793e" stroke="#ad622e" stroke-width="1.6"/>
      <path d="M-2-2L1-3" stroke="#ffbc6b" stroke-width="2.3" stroke-linecap="round"/>
    </g>
    <path id="ct-grain" d="M0 1Q27-2 50 1T103 1M125 0L145 0M31 7Q85 3 101 7" fill="none"
      stroke="#c67837" opacity=".32" stroke-width="2.5" stroke-linecap="round"/>
    <clipPath id="ct-square"><rect x="194" y="48" width="612" height="612" rx="20"/></clipPath>
  </defs>
  <g class="art" aria-hidden="true">
    <g transform="translate(70 93)">
      <circle r="112" fill="url(#ct-glow)" opacity=".64"/>
      <path d="M0-67V-56M0 56V67M-67 0H-56M56 0H67M-47-47L-40-40M40 40L47 47M-47 47L-40 40M40-40L47-47"
        stroke="#fff47a" stroke-width="9" stroke-linecap="round"/>
      <circle r="41" fill="url(#ct-gold)" stroke="#fff798" stroke-width="4"/>
      <path d="M-30-10Q-26-24-11-29" stroke="#fffcd2" stroke-width="6.4" fill="none" stroke-linecap="round"/>
    </g>
    <use href="#ct-puff" transform="translate(-7 157) scale(1.28)"/>
    <use href="#ct-puff" transform="translate(185 121) scale(.74)"/>
    <use href="#ct-puff" transform="translate(989 213) scale(1.17)"/>
    <use href="#ct-puff" transform="translate(829 226) scale(.69)"/>
    <use href="#ct-puff" transform="translate(26 257) scale(.78)"/>
    <g stroke="#439eb9" stroke-linecap="round" fill="none" stroke-width="3.7">
      <path d="M84 203Q93 199 101 209Q103 197 115 194M130 180Q135 178 142 184Q144 175 150 175"/>
    </g>
    <use href="#ct-peak" transform="translate(916 252) scale(1.06)"/>
    <use href="#ct-peak" transform="translate(1035 275)"/>
    <use href="#ct-peak" transform="translate(107 246) scale(1.12)"/>
    <use href="#ct-peak" transform="translate(-28 293) scale(.77)"/>
    <path fill="url(#ct-hills)" d="M-1600 349H-95Q-19 308 111 375Q186 312 301 352H731Q849 293 930 367Q1034 307 1163 343H2600V599H-1600Z"/>
    <g color="#56b899">
      <use href="#ct-pine" transform="translate(134 393) scale(.31)"/>
      <use href="#ct-pine" transform="translate(156 389) scale(.39)"/>
      <use href="#ct-pine" transform="translate(855 392) scale(.31)"/>
      <use href="#ct-pine" transform="translate(876 395) scale(.24)"/>
      <use href="#ct-pine" transform="translate(974 386) scale(.34)"/>
    </g>
    <path fill="url(#ct-field)" d="M-1600 385H-80Q83 356 216 428Q542 311 909 390Q999 351 1176 381H2600V1600H-1600Z"/>
    <path d="M928 388C811 422 1090 413 923 481C873 502 1122 502 1245 567L1034 602
      C811 547 777 508 893 469C1063 411 791 418 928 388" fill="url(#ct-stream)" stroke="#fffbc4" stroke-width="4"/>
    <path d="M930 446H947M873 501H896M940 516H952M980 537H1017M900 424H907" fill="none"
      stroke="#d1ffff" stroke-width="4" stroke-linecap="round"/>
    <use href="#ct-glint" transform="translate(916 494) scale(.58)" fill="white"/>
    <use href="#ct-pine" transform="translate(1038 504) scale(1.25)" color="#279d7d"/>
    <use href="#ct-pine" transform="translate(980 478) scale(.67)" color="#3dba81"/>
    <use href="#ct-pine" transform="translate(91 480) scale(.73)" color="#32af7a"/>
    <use href="#ct-pine" transform="translate(18 506) scale(1.12)" color="#239c76"/>
    <use href="#ct-shrub" transform="translate(12 511) scale(1.03)"/>
    <use href="#ct-shrub" transform="translate(113 520) scale(.68)"/>
    <use href="#ct-shrub" transform="translate(1021 497) scale(.85)"/>
    <path fill="url(#ct-field)" d="M-1600 540L-143 520Q0 464 238 579C529 660 778 464 967 594Q1077 487 1254 543H2600V1600H-1600Z"/>
    <g fill="#78bf41">
      <use href="#ct-tuft" transform="translate(102 544) scale(.8)"/>
      <use href="#ct-tuft" transform="translate(143 594)"/>
      <use href="#ct-tuft" transform="translate(27 613) scale(.74)"/>
      <use href="#ct-tuft" transform="translate(869 585) scale(.75)"/>
      <use href="#ct-tuft" transform="translate(948 621)"/>
      <use href="#ct-tuft" transform="translate(860 451) scale(.58)"/>
    </g>
    <use href="#ct-flower" color="white" transform="translate(25 536) scale(.78) rotate(-13)"/>
    <use href="#ct-flower" color="#fff683" transform="translate(66 560) scale(.48) rotate(15)"/>
    <use href="#ct-flower" color="white" transform="translate(912 572) scale(.62) rotate(12)"/>
    <use href="#ct-flower" color="#fff482" transform="translate(987 591) scale(.65) rotate(-10)"/>
    <use href="#ct-shrub" transform="translate(-48 710) scale(1.85)"/>
    <use href="#ct-shrub" transform="translate(1024 714) scale(1.8)"/>
    <path fill="#74c751" d="M-1600 679H-71Q-16 651 82 673C240 705 299 647 489 679Q681 718 920 671Q1006 638 1190 676H2600V1600H-1600Z"/>
    <use href="#ct-mushroom" transform="translate(58 679) rotate(-10) scale(1.17)"/>
    <use href="#ct-mushroom" transform="translate(99 689) rotate(12) scale(.7)"/>
    <use href="#ct-flower" color="#fffef1" transform="translate(148 658) rotate(10) scale(.85)"/>
    <use href="#ct-flower" color="#ffaba8" transform="translate(877 671) rotate(-16) scale(.79)"/>
    <use href="#ct-flower" color="#fffef1" transform="translate(926 640) rotate(10) scale(1.16)"/>
    <use href="#ct-flower" color="#fff497" transform="translate(978 668) rotate(16) scale(.8)"/>
    <g fill="#50ad45">
      <use href="#ct-tuft" transform="translate(22 689) scale(1.33)"/>
      <use href="#ct-tuft" transform="translate(120 691) scale(.69)"/>
      <use href="#ct-tuft" transform="translate(945 698) scale(1.27)"/>
      <use href="#ct-tuft" transform="translate(851 700) scale(.87)"/>
    </g>
  </g>
`),764/720);
const use=(id,attrs="")=>`<use href="#ct-${id}" ${attrs}/>`;

// 原型は [辺, 木, 解のテント, 岩, 固定テント, 必要な行列の目印]。
const boards={
 2:[
  [4,[7,6,2],[11,5,3],[],[5],[]],
  [4,[8,1,4],[12,2,0],[],[12],[]],
  [4,[5,10,15],[1,9,11],[],[9],[]],
  [4,[13,5,8],[14,1,12],[],[1],[]],
  [4,[11,6,1],[15,7,5],[],[5],[]],
  [4,[3,9,15],[2,13,11],[],[13],[]]
 ],
 3:[
  [5,[19,8,9,0],[18,7,4,5],[],[18],[]],
  [5,[13,22,24,21],[8,17,19,20],[],[19],[]],
  [5,[15,7,1,10],[20,8,0,11],[],[8],[]],
  [5,[5,7,6,2],[10,12,1,3],[],[3],[]],
  [5,[3,6,8,2],[4,11,13,1],[],[4],[]],
  [5,[10,15,16,24],[5,20,17,19],[],[5],[]]
 ],
 4:[
  [5,[10,19,2,8],[11,18,1,3],[],[1],[5,9]],
  [5,[9,10,24,6],[4,11,19,1],[],[19],[0,5]],
  [5,[23,3,21,1],[22,2,20,0],[],[0],[5,7]],
  [5,[21,1,24,8],[20,0,19,9],[],[19],[0,3,7,8]],
  [5,[15,2,10,8],[20,7,5,9],[],[5],[0,5]],
  [5,[10,9,15,18],[11,14,20,23],[],[11],[2,4]]
 ],
 5:[
  [5,[10,2,18,8,22],[5,7,23,9,21],[],[7],[3]],
  [5,[19,3,17,16,21],[24,8,22,11,20],[],[11],[1]],
  [5,[12,13,6,2,15],[11,18,1,3,20],[],[3],[8]],
  [5,[1,21,23,14,15],[0,22,24,13,10],[],[0],[2,7,9]],
  [5,[2,7,5,21,13],[3,12,0,20,14],[],[12],[2,5,6,7]],
  [5,[6,21,10,8,14],[1,20,11,9,19],[],[11],[7,8]]
 ],
 6:[
  [5,[0,13,17,15,24],[5,8,22,20,19],[],[5],[1]],
  [5,[24,9,16,1,20],[19,8,17,6,15],[],[8],[6]],
  [5,[16,24,4,21,9],[11,23,3,20,14],[],[20],[]],
  [5,[4,24,18,0,17],[3,23,13,5,16],[],[5],[6]],
  [5,[3,24,20,0,12],[4,19,21,5,7],[],[4],[4,6,7]],
  [5,[24,0,15,4,17],[19,1,10,9,12],[],[10],[1,4]]
 ],
 7:[
  [6,[18,14,28,5,8],[12,15,27,4,2],[],[15],[1,4,7,9]],
  [6,[21,23,30,14,35],[27,17,24,13,29],[],[29],[4,7,11]],
  [6,[11,25,34,15,16],[5,24,35,14,22],[],[22],[2,6,11]],
  [6,[6,30,21,26,3],[7,24,15,27,4],[],[4],[1,5,9]],
  [6,[0,22,25,15,27],[6,16,24,14,28],[],[24],[0,4,10]],
  [6,[16,25,6,21,9],[22,24,7,20,10],[],[22],[1,4,6,8]]
 ],
 8:[
  [6,[13,8,25,6,35,26],[19,9,31,0,29,27],[12,34,24],[9],[0]],
  [6,[11,30,6,23,15,8],[10,24,0,29,14,2],[5,16,22],[14],[2,6]],
  [6,[23,35,12,0,11,33],[17,29,18,1,5,32],[27,10,34],[5],[7]],
  [6,[28,8,22,15,26,17],[34,7,21,9,32,23],[14,27,25],[21],[1,11]],
  [6,[21,29,13,5,25,6],[15,28,12,11,31,0],[24,14,4],[15],[7,11]],
  [6,[20,17,31,0,11,24],[26,16,30,6,5,18],[32,10,21],[6],[2,11]]
 ],
 9:[
  [5,[18,10,9,6,5,17],[19,15,4,7,0,22],[],[22],[]],
  [5,[10,5,17,18,4,19],[15,6,22,13,3,24],[],[6],[]],
  [5,[15,14,23,3,22,0],[20,9,24,2,17,5],[],[17],[]],
  [5,[13,10,20,7,5,9],[18,11,21,2,0,4],[],[18],[]],
  [5,[7,16,9,15,17,3],[2,21,14,10,12,4],[],[10],[]],
  [5,[8,21,10,2,4,15],[13,22,11,1,3,20],[],[1],[]]
 ],
 10:[
  [6,[34,21,19,18,12,33,16],[35,22,20,24,6,32,10],[],[24],[]],
  [6,[31,7,25,22,5,26,29],[30,8,19,21,11,32,23],[],[8],[0,1,3,6]],
  [6,[7,30,4,6,21,10,13],[8,24,5,0,20,16,12],[],[20],[1,3,5]],
  [6,[25,11,33,8,10,34,9],[19,17,32,7,4,28,15],[],[7],[0,7,11]],
  [6,[33,27,34,0,31,15,12],[32,21,35,6,30,9,18],[],[6],[9]],
  [6,[23,14,22,26,1,3,21],[29,13,16,25,0,4,27],[],[4],[2,8]]
 ],
 11:[
  [6,[24,28,2,3,1,16,13],[30,34,8,4,0,17,19],[],[0],[3,5,11]],
  [6,[27,26,13,1,16,4,9],[33,25,12,0,17,5,8],[],[8],[3,5,8]],
  [6,[0,4,31,33,12,28,17],[1,10,30,32,18,34,23],[],[32],[1,6,9]],
  [6,[8,5,31,0,28,20,13],[14,4,30,1,34,26,12],[],[14],[1,3,4,11]],
  [6,[14,29,11,24,31,2,1],[20,28,17,18,30,8,0],[],[18],[0,1,5,6]],
  [6,[13,27,35,30,15,6,9],[12,33,29,24,21,0,8],[],[0],[0,6,10]]
 ],
 12:[
  [7,[1,24,5,14,47,7,35,16],[2,25,12,21,40,0,36,23],[],[0],[0,5,9,12]],
  [7,[38,15,13,41,46,10,28,24],[37,8,12,34,47,3,21,17],[],[3],[0,2,3,4,5,6,9]],
  [7,[19,5,2,43,20,38,17,21],[26,4,1,42,13,39,24,14],[],[14],[8,9,11,12]],
  [7,[2,12,34,47,38,7,17,36],[1,5,27,48,45,14,24,35],[],[48],[1,7,8,10,13]],
  [7,[11,44,34,37,10,35,6,39],[18,45,41,30,9,42,13,32],[],[9],[0,3,6,8]],
  [7,[19,17,15,0,40,44,37,47],[20,24,22,1,33,45,36,48],[],[45],[3,7,12]]
 ],
 13:[
  [7,[36,45,25,15,1,41,12,13],[43,38,26,16,2,40,11,6],[],[],[1,3,4,8,9,13]],
  [7,[45,18,2,13,23,35,27,34],[46,17,1,6,22,42,20,33],[],[],[3,6,8,9,10,12]],
  [7,[34,29,2,11,0,36,41,37],[33,22,3,18,7,43,48,38],[],[],[1,2,3,8]],
  [7,[21,24,33,15,35,42,0,39],[14,25,34,16,28,43,1,38],[],[],[2,4,11,12]],
  [7,[1,14,26,37,46,48,13,28],[2,15,27,30,45,41,6,35],[],[],[2,9,11,12]],
  [7,[14,35,1,19,41,9,32,23],[21,42,8,20,48,10,39,24],[],[],[0,4,5,13]]
 ],
 14:[
  [7,[8,24,13,47,21,16,42,34,29],[1,31,12,40,14,17,43,27,28],[],[],[1,5,7,9,12]],
  [7,[15,41,40,17,6,30,47,23,43],[14,34,39,10,13,29,48,24,42],[],[],[2,4,6,7,12]],
  [7,[11,6,43,37,33,0,29,47,25],[10,5,36,38,26,1,22,40,24],[],[],[7,13]],
  [7,[42,32,23,19,12,28,0,11,34],[43,39,24,20,5,21,7,10,41],[],[],[1,5,7,10,12]],
  [7,[17,21,20,35,45,31,34,43,12],[10,28,19,42,46,30,33,44,5],[],[],[2,9,12]],
  [7,[11,32,43,8,47,20,27,37,44],[10,25,42,7,48,13,34,30,45],[],[],[1,3,4]]
 ],
 15:[
  [7,[19,2,9,5,32,28,11,43,14,48],[26,1,16,6,31,35,4,44,21,41],[],[],[1,5,10,12]],
  [7,[27,8,12,25,2,47,41,10,30,43],[34,15,5,32,1,46,48,3,37,42],[],[],[2,4,5,6,8,13]],
  [7,[38,30,47,4,23,18,5,43,41,7],[39,29,48,3,16,25,12,44,34,0],[],[],[0,5,7,8,13]],
  [7,[35,17,43,11,33,6,32,7,3,41],[28,16,44,4,34,13,25,14,2,48],[],[],[0,3,5,6,7,12]],
  [7,[29,24,43,33,41,22,13,8,4,38],[30,17,42,32,48,21,6,7,3,45],[],[],[0,6,8,10,11]],
  [7,[43,24,22,19,48,9,2,15,47,33],[44,31,29,12,41,10,1,14,46,26],[],[],[0,2,4,7,9,12]]
 ],
 16:[
  [7,[5,39,45,16,6,15,1,18,42,34],[4,40,44,9,13,22,0,25,35,27],[],[],[2,3,5,10,13]],
  [7,[21,19,28,47,14,45,32,5,39,16],[22,20,35,48,7,44,25,6,46,9],[],[],[0,4,13]],
  [7,[9,23,12,47,33,28,24,17,45,41],[8,22,13,46,34,35,25,10,44,48],[],[],[3,7,9,13]],
  [7,[44,40,8,5,42,25,24,3,1,21],[37,47,7,6,35,26,17,4,2,22],[],[],[3,6,8,10]],
  [7,[39,16,18,26,42,34,10,7,13,21],[46,23,11,25,43,27,9,0,6,14],[],[],[4,5]],
  [7,[30,12,7,13,28,48,33,34,2,1],[37,11,14,6,35,47,32,27,9,0],[],[],[2,3,12]]
 ],
 17:[
  [8,[13,18,49,9,5,44,2,25,58,45,62],[21,19,48,8,6,36,3,24,59,53,63],[],[],[8,11,12,14]],
  [8,[27,48,46,62,21,25,6,36,50,0,11],[35,40,47,61,22,24,5,37,51,8,19],[],[],[0,2,5,6,7,11,15]],
  [8,[42,38,13,17,1,12,54,36,43,9,3],[41,39,14,16,0,20,62,37,51,10,4],[],[],[3,6,10,11,14]],
  [8,[31,16,40,58,43,46,26,13,52,11,8],[23,24,48,59,42,47,18,5,44,3,0],[],[],[0,2,4,8,11,13,14]],
  [8,[29,31,58,51,34,7,62,17,6,2,60],[28,39,57,43,33,15,63,9,5,3,59],[],[],[2,3,7,13]],
  [8,[61,40,22,18,42,51,9,1,47,5,49],[53,32,21,19,34,50,17,0,39,4,48],[],[],[0,2,6,7,8,12,15]]
 ],
 18:[
  [8,[39,49,5,36,25,19,0,62,52,48,31],[38,50,6,35,24,11,1,63,53,40,23],[],[],[1,3,4,7,11,15]],
  [8,[26,44,57,13,40,19,54,47,9,3,62],[25,45,58,12,48,27,55,39,8,2,61],[],[],[1,3,6,10,13,14,15]],
  [8,[62,18,23,12,9,38,50,28,4,22,6],[63,26,31,11,8,46,49,36,5,21,7],[],[],[0,6,9,11,15]],
  [8,[25,48,42,14,2,45,26,55,7,5,36],[24,56,50,22,10,44,34,63,6,4,28],[],[],[0,1,2,3,6,7,10,14]],
  [8,[25,49,54,8,19,31,53,5,48,34,62],[33,50,46,16,18,30,61,13,56,35,63],[],[],[0,1,3,7]],
  [8,[44,11,13,2,24,31,48,35,52,27,63],[45,3,14,1,25,30,49,43,60,28,62],[],[],[2,4,6,11,13,15]]
 ],
 19:[
  [8,[54,31,57,32,61,52,22,27,5,16,25],[55,30,56,40,53,51,14,26,4,8,24],[],[],[2,3,5,12]],
  [8,[58,62,25,29,5,52,27,33,24,11,0],[57,54,17,30,6,51,28,34,32,3,1],[],[],[3,12,14]],
  [8,[21,34,26,24,62,39,30,2,45,50,40],[13,42,27,16,61,31,29,3,44,58,48],[],[],[3,4,8,11,12,13]],
  [8,[50,36,11,16,42,46,14,1,48,31,38],[51,28,3,24,41,54,6,9,56,23,39],[],[],[3,7,9,11,13]],
  [8,[34,50,25,21,28,1,54,59,4,37,8],[26,49,24,22,36,2,55,51,5,38,0],[],[],[0,3,4,6,13,14]],
  [8,[55,40,25,23,21,2,51,6,61,5,62],[47,41,26,22,20,1,59,7,53,4,63],[],[],[2,7,8,10,13]]
 ],
 20:[
  [8,[15,50,2,34,47,61,16,27,55,29,40,1],[14,58,3,35,46,60,24,19,63,30,48,0],[],[],[1,3,7,8,10]],
  [8,[62,36,16,22,58,12,26,25,30,50,41,21],[54,28,8,23,57,11,34,24,38,51,40,13],[],[],[1,5,12,13,15]],
  [8,[52,4,39,51,0,35,28,63,40,32,24,14],[44,12,47,50,1,27,29,62,48,33,16,6],[],[],[0,3,7,14,15]],
  [8,[33,50,46,23,29,38,3,27,34,56,7,6],[25,51,54,31,21,37,2,19,35,48,15,5],[],[],[4,6]],
  [8,[27,23,53,25,39,60,30,2,33,42,20,54],[26,15,45,24,47,59,31,10,41,43,21,62],[],[],[1,5,12]],
  [8,[40,43,5,23,4,39,44,55,49,60,0,30],[48,35,13,15,3,47,45,63,50,61,8,31],[],[],[1,6,8,10,13]]
 ],
};
const modes=['side','apart','neighbors','counts','shared','edge','partial','rocks','alone','grove',
 'pincer','diagonal','noHint','nine','chain','total','reverse','branch','pair','dense'];
function spec(lv,st){
 const [n,trees]=lv===1?[Math.max(5,st+3),st+2]:boards[lv][0];
 return {lv,st,n,amount:lv===1?trees:trees.length,mode:modes[lv-1],
  hints:lv===1||lv>=13?0:lv<=3?1+Number(st<=2):lv===9?1:1+Number(st===1),
  marks:[1,2,3,9].includes(lv)?0:lv===20?9-st:2*n-(lv===7||lv===16?st+3:st-1),
  guides:5-st}
}
function generate(cfg){
 const {lv,st,n,hints,marks}=cfg;
 const all=range(0,n*n-1);
 let trees,solution,rocks=[],fixed=[],axes=[];
 if(lv===1){
  const start=pick([0,1]),rows=shuffle(range(0,n-1)).slice(0,cfg.amount).sort((a,b)=>a-b);
  trees=rows.map((r,i)=>r*n+((i+start)%2?n-1:0));
  solution=trees.map(i=>i+(i%n?-1:1))
 }else{
  const [,wood,camp,stones,pins,required]=pick(boards[lv]);
  const sym=pick(range(0,7));
  function transform(i){
   let x=i%n,y=row(i,n);
   if(sym&1)x=n-1-x;
   if(sym&2)y=n-1-y;
   return sym&4?x*n+y:y*n+x
  }
  trees=wood.map(transform);solution=camp.map(transform);rocks=stones.map(transform);fixed=pins.map(transform);
  axes=required.map(a=>{
   const i=transform(a<n?a*n:a-n);
   return (a<n)!==!!(sym&4)?row(i,n):n+i%n
  });
  fixed.push(...shuffle(solution.filter(i=>!fixed.includes(i))).slice(0,Math.max(0,hints-fixed.length)))
 }
 const full=counts(n,solution);
 axes.push(...shuffle(range(0,2*n-1).filter(a=>!axes.includes(a))).slice(0,Math.max(0,marks-axes.length)));
 const dots=full.map((v,i)=>axes.includes(i)?v:null);
 const t={...cfg,trees,rocks,dots,fixed,placed:fixed.slice(),color:pick(range(0,5))};
 const answers=solve(t);
 if(answers.length!==1||answers[0].some(i=>!solution.includes(i)))throw Error('テントの解を確認してください');
 t.solution=answers[0];
 const open=all.filter(i=>!trees.includes(i)&&!rocks.includes(i));
 t.grass=shuffle(open.filter(i=>!trees.some(j=>adjacent(i,j,n,lv===1)))).slice(0,cfg.guides);
 if(lv===16)t.totals=shuffle([trees.length-1,trees.length,trees.length+1]);
 if(lv===17){
  t.axes=shuffle(range(0,2*n-1)).slice(0,st+2);t.placed=solution.slice();t.index=0;
  t.dots=t.dots.map((v,i)=>t.axes.includes(i)?null:v);
  // 逆問題では完成盤全体が提示条件。目印を消しても表示した全テントを固定して検算。
  t.fixed=t.placed.slice();
  if(solve(t).length!==1)throw Error('目印の盤を確認してください')
 }
 if(lv===18){
  t.focus=trees.find(j=>open.filter(i=>adjacent(i,j,n)).length===2&&solution.filter(i=>adjacent(i,j,n)).length===1);
  t.pair=open.filter(i=>adjacent(i,t.focus,n))
 }
 if(lv===19){
  const pairs=links(t,solution);
  if(pairs.length!==1)throw Error('木との結び方を確認してください');
  t.links=pairs[0];t.matched=[]
 }
 return t
}
function judge(t){
 const {n,lv,trees,dots,placed}=t;
 const used=counts(n,placed);
 const bad=placed.filter(i=>!trees.some(j=>adjacent(i,j,n,lv===1))||placed.some(j=>i!==j&&touches(i,j,n))||
  [row(i,n),n+i%n].some(a=>dots[a]!=null&&used[a]>dots[a]));
 const ok=placed.length===trees.length&&!bad.length&&dots.every((d,i)=>d==null||used[i]===d)&&
  trees.every(j=>placed.some(i=>adjacent(i,j,n,lv===1)));
 return {used,bad,done:ok&&(lv!==19||links(t,placed).length===1)}
}
function answer(i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(q.totals){
  if(q.totals[i]!==q.trees.length)return wrong(i);
  delete q.totals;nextMove();return
 }
 if(q.axes){
  const a=q.axes[q.index];
  if(counts(q.n,q.placed)[a]!==i)return wrong(i);
  q.dots[a]=i;
  if(++q.index===q.axes.length)return win();
  nextMove();return
 }
 if(q.linking){
  if(q.links[q.matched.length]!==i)return wrong(i);
  q.matched.push(i);
  if(q.matched.length===q.links.length)return win();
  nextMove();return
 }
 if(i<0||i>=q.n*q.n||q.trees.includes(i)||q.rocks.includes(i)||q.fixed.includes(i))return;
 q.last=i;
 const added=!q.placed.includes(i);
 if(added)q.placed.push(i);else q.placed.splice(q.placed.indexOf(i),1);
 const {done,bad}=judge(q);
 if(done){
  if(q.links){q.linking=true;nextMove();return}
  return win()
 }
 if(added&&(bad.includes(i)||q.placed.length>=q.trees.length))return wrong(i);
 nextMove()
}
function balls(amount,total=amount,green=false){
 if(!total)return line('M-7 0H7','#9a6e60',4);
 return repeat(total,i=>g(i%4*21-(Math.min(4,total)-1)*10.5,(Math.floor(i/4)-Math.floor((total-1)/4)/2)*21,
  dot(0,0,8,i>=amount?'#fffcf2':green?'#60cd68':'#ffab37',i>=amount?'#e3cda4':green?'#299b52':'#e57a28',2)+dot(-2,-3,2.4,sky)))
}
const art=(id,scale=1)=>g(0,0,use(id+'Art','x="-60" y="-60"'),scale);
function draw(t){
 const {n,trees,placed,fixed,rocks,dots,axes,index,linking,matched}=t;
 const {used,bad}=judge(t);
 const d=644/n,xy=i=>[283+(i%n+.5)*d,127+(row(i,n)+.5)*d];
 const focus=axes?.[index];
 let board=box(228,82,728,724,42,'#b76b3d')+box(228,72,728,724,42,'url(#ct-wood)','#9d5e32',4)+
  box(233,77,718,714,37,'none','#fff3be',4);
 board+=repeat(2*n,a=>{
  const active=a===focus;
  if(dots[a]==null&&!active)return '';
  const x=a<n?255:283+(a-n+.5)*d,y=a<n?127+(a+.5)*d:99;
  const mark=active?group('pulse',question(0,0,.43,'#b74970')):g(0,0,balls(dots[a],dots[a],used[a]===dots[a]),.79);
  return g(x,y,box(-35,-17,70,34,16,'#fff6d8',active?'#ff5f83':'#ce8243',2)+mark,1,a<n?90:0)
 });
 board+=repeat(n*n,i=>{
  const tree=trees.includes(i),on=placed.includes(i),rock=rocks.includes(i),pin=fixed.includes(i);
  const highlight=focus===row(i,n)||focus===n+i%n||linking&&trees[matched.length]===i;
  let a=box(-60,-60,120,120,2,(row(i,n)+i%n)%2?'#ade475':'#d2f48a','#90cc62',2)+
   use('tuft','x="-39" y="37" fill="#5ab34c" opacity=".43"')+dot(35,-34,3,'#f3ffba');
  if(t.grass.includes(i))a+=line('M-8 -8L8 8M-8 8L8 -8','#73b766',4);
  if(highlight)a+=box(-57,-57,114,114,10,'#fff49e','#ff6e40',6);
  if(t.pair?.includes(i)&&!t.pair.some(j=>placed.includes(j)))a+=dot(0,0,42,'none','#1d8971',5,'stroke-dasharray="9 10"');
  if(tree)a+=art('tree',.97);
  if(rock)a+=path('M-44 15L-25 -24L14 -31L40 -6L45 22L9 35L-39 29Z','#8397a0','#556b78',4)+
   path('M-40 14L-25 -22L13 -28L-4 -5Z','#bfd3d8');
  if(on){
   const alarm=bad.includes(i);
   a+=group(alarm||t.hint===i&&linking?'zuRetry':locked?'beat':t.last===i?'ronriIn':'',art('tent',.96),
    alarm?'style="--canvas:url(#ct-redCanvas);--side:#ea4353;--seam:#b52d47"':'');
   if(pin&&!axes)a+=dot(42,-39,13,'#137d68',sky,3)+line('M36 -40L41 -35L48 -44',sky,3)
  }
  const selectable=linking?on&&!matched.includes(i):!tree&&!rock&&!pin&&!t.totals&&!axes;
  return g(...xy(i),selectable?action('ct-'+i,a+box(-60,-60,120,120,0,'transparent'),
   (row(i,n)+1)+'ぎょう '+(i%n+1)+'れつ',`aria-pressed="${on}"`):a,d/120)
 });
 if(linking)board+=matched.map((i,j)=>line('M'+xy(i)+'L'+xy(trees[j]),'#fff',11)+line('M'+xy(i)+'L'+xy(trees[j]),'#148a7f',6)).join('');
 const m=trees.length;
 board+=g(1066,198,box(-91,-99,182,198,25,'url(#ct-sign)','#b66b30',4)+
  line('M-76 0H76','#efce89',3,'stroke-dasharray="5 7"')+
  g(-49,-47,art('tree',.54))+g(31,-47,balls(m,m,true))+g(-49,48,art('tent',.54))+
  g(31,48,t.totals?question(0,0,.55,'#a4511e'):balls(placed.length,Math.max(m,placed.length)),Math.min(1,13/placed.length)));
 if(t.totals||axes&&!locked){
  const opts=t.totals||range(0,Math.ceil(n/2));
  board+=opts.map((a,i)=>action('ct-'+i,keyCap(1065,358+i*(t.totals?135:95),144,t.totals?102:76,
   group(t.hint===i?'zuRetry':'',balls(a))),a+'こ')).join('')
 }
 if(t.lv===1)board+=g(115,310,box(-95,-60,190,120,29,sky)+g(-48,0,art('tree',.77))+g(46,0,art('tent',.77)));
 return board
}
function preview(){
 return g(0,223,box(-167,-146,334,292,30,'#d3f389','#ffca73',12)+
  g(-60,-25,path('M-22 0H22V91H-22Z','#ae6937')+dot(0,-31,78,'#5ac954','#22873e',6)+
   dot(-25,-60,14,'#acff86')+dot(-19,-24,7,'#214641')+dot(19,-24,7,'#214641'))+
  g(55,49,path('M-84 56L-4 -73L57 -65L98 51L62 56Z','#ff892b','#ae5123',5)+
   path('M-84 56L-4 -73L62 56Z','#ffd051','#ae5123',5)+path('M-40 56L-5 -4L25 56Z','#8b4927')))
}
function bridge(t){
 if(!t?.n||![t.trees,t.placed,t.fixed,t.rocks,t.grass].every(Array.isArray)||!t.placed.length||
  t.linking&&!Array.isArray(t.matched))return '';
 const {n,trees,placed,fixed,rocks}=t,d=644/n,xy=i=>[283+(i%n+.5)*d,127+(row(i,n)+.5)*d];
 const gap=Math.min(175,760/Math.max(1,placed.length-1));
 const board=box(228,82,728,724,42,'#b76b3d')+box(228,72,728,724,42,'url(#ct-wood)','#9d5e32',4)+
  box(233,77,718,714,37,'none','#fff3be',4)+repeat(n*n,i=>{
   let a=box(-60,-60,120,120,2,(row(i,n)+i%n)%2?'#ade475':'#d2f48a','#90cc62',2)+
    use('tuft','x="-39" y="37" fill="#5ab34c" opacity=".43"')+dot(35,-34,3,'#f3ffba');
   if(t.grass.includes(i))a+=line('M-8 -8L8 8M-8 8L8 -8','#73b766',4);
   if(trees.includes(i))a+=group('bridgeBear sway',art('tree',.97));
   if(rocks.includes(i))a+=path('M-44 15L-25 -24L14 -31L40 -6L45 22L9 35L-39 29Z','#8397a0','#556b78',4)+
    path('M-40 14L-25 -22L13 -28L-4 -5Z','#bfd3d8');
   const j=placed.indexOf(i);
   if(j>=0){
    const pin=fixed.includes(i)&&!t.axes?dot(42,-39,13,'#137d68',sky,3)+line('M36 -40L41 -35L48 -44',sky,3):'';
    a+=group('bridgePop',art('tent',.96)+pin,`style="--delay:${Math.round(j*gap)}ms"`)
   }
   return g(...xy(i),a,d/120)
  });
 const links=t.linking?t.matched.map((i,j)=>line('M'+xy(i)+'L'+xy(trees[j]),'#fff',11)+
  line('M'+xy(i)+'L'+xy(trees[j]),'#148a7f',6)).join(''):'';
 const dust=placed.map((i,j)=>g(...xy(i),group('burst',g(0,-32,use('goldStar'),.37)+
  g(24,-15,use('glint','fill="white"'),.65),
  `style="animation-delay:${Math.round(180+j*gap*.6)}ms;--dx:${j%2?-53:53}px;--dy:-76px"`),d/120)).join('');
 const defs=background().match(/<defs>[\s\S]*?<\/defs>/)[0];
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+defs+board+links+dust)
}
registerType('tent',{
 title:'テントと き',name:'テントと木',spec,generate,preview,draw,bridge,answer,background,field:'#acf0cd',bar:'#109d87',
 action:a=>{if(!a.startsWith('ct-'))return false;answer(+a.slice(3));return true},
 hint:(t,i)=>i,describe:t=>({part:'gem',number:t.trees.length,color:t.color})
});
