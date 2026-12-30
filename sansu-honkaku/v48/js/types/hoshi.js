import {registerType,seq,repeat,pick,shuffle,range,q,locked,state,wrong,win,nextMove,action,
 g,box,dot,line,path,group,eyes,starShape,spark,sky,sun,question,keyCap} from '../core.js';

// 行内の配置を列挙し、直前の行と列・領域の残数で枝刈りする。2解で打ち切る。
const patterns=new Map();
function rows(n,k,apart){
 const key=[n,k,apart].join();
 if(!patterns.has(key)){
  const all=[];
  function add(start,cols,mask){
   if(cols.length===k){all.push({cols,mask,block:apart?mask|mask<<1|mask>>1:0});return}
   for(let x=start;x<n;x++)add(x+(apart?2:1),[...cols,x],mask|1<<x)
  }
  add(0,[],0);patterns.set(key,all)
 }
 return patterns.get(key)
}
export function solve({n,k,zones,apart,fixed}){
 const need=Array(n).fill(0),left=Array(2*n).fill(k),last=Array(n).fill(-1);
 for(const i of fixed)need[Math.floor(i/n)]|=1<<(i%n);
 zones.forEach((z,i)=>last[z]=Math.floor(i/n));
 const end=seq(n,r=>range(0,n-1).filter(z=>last[z]===r));
 const choices=seq(n,r=>rows(n,k,apart).filter(p=>(p.mask&need[r])===need[r]).map(p=>{
  const cells=p.cols.map(x=>r*n+x);
  return {...p,cells,units:zones.length?[...p.cols,...cells.map(i=>n+zones[i])]:p.cols}
 }));
 const solutions=[],placed=[];
 function visit(r,block){
  if(r===n){solutions.push(placed.slice());return}
  for(const p of choices[r]){
   if(p.mask&block)continue;
   let ok=true;
   for(const u of p.units)if(--left[u]<0)ok=false;
   if(ok&&end[r].every(z=>!left[n+z])){
    for(let x=0;x<n;x++){
     const free=n-r-1-Number(!!(p.block&1<<x));
     if(left[x]>(apart?Math.ceil(free/2):free)){ok=false;break}
    }
    if(ok){
     placed.push(...p.cells);visit(r+1,p.block);placed.length-=k
    }
   }
   for(const u of p.units)left[u]++;
   if(solutions.length===2)return
  }
 }
 visit(0,0);
 return solutions
}

// ラウンド2のモックの SVG 部品。参照先の ID は型ごとに分ける。
const background=()=>g(590,56,g(-500,0,`
<linearGradient id="hs-skies" x2="0" y2="1"><stop stop-color="#8b9aef"/><stop offset=".6" stop-color="#b5defe"/><stop offset="1" stop-color="#e9dfff"/></linearGradient><rect width="1180" height="720" x="-90" fill="url(#hs-skies)"/>
<defs>
    <linearGradient id="hs-icing" x2="0" y2="1">
      <stop stop-color="#fffeff"/><stop offset="1" stop-color="#f3f5ff"/>
    </linearGradient>
    <linearGradient id="hs-frame" x2="0" y2="1">
      <stop stop-color="#d0d9ff"/><stop offset="1" stop-color="#a9adf2"/>
    </linearGradient>
    <linearGradient id="hs-cloud" x2=".13" y2="1">
      <stop stop-color="#fffefc"/><stop offset=".53" stop-color="#f6f6ff"/><stop offset="1" stop-color="#dedfff"/>
    </linearGradient>
    <linearGradient id="hs-cloudPink" x2="0" y2="1">
      <stop stop-color="#fffaff"/><stop offset="1" stop-color="#ffe2f3"/>
    </linearGradient>
    <linearGradient id="hs-moon" x1=".2" x2=".55" y2="1">
      <stop stop-color="#fffdbc"/><stop offset=".55" stop-color="#ffef82"/><stop offset="1" stop-color="#ffd05d"/>
    </linearGradient>
    <linearGradient id="hs-gold" x1=".3" x2=".55" y2="1">
      <stop stop-color="#fff78a"/><stop offset=".5" stop-color="#ffe656"/><stop offset="1" stop-color="#ffc32c"/>
    </linearGradient>
    <linearGradient id="hs-red" x1=".3" x2=".5" y2="1">
      <stop stop-color="#ffbcb2"/><stop offset=".5" stop-color="#ff8885"/><stop offset="1" stop-color="#ff696b"/>
    </linearGradient>
    <linearGradient id="hs-silver" x2="0" y2="1">
      <stop stop-color="#c0c9e8"/><stop offset="1" stop-color="#dfe6ff"/>
    </linearGradient>
    <radialGradient id="hs-glow">
      <stop stop-color="#fff9a4"/><stop offset=".48" stop-color="#fff08c" stop-opacity=".8"/>
      <stop offset="1" stop-color="#fffce2" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="hs-button" x2="0" y2="1">
      <stop stop-color="#9b8aff"/><stop offset="1" stop-color="#7461e2"/>
    </linearGradient>
    <filter id="hs-shadow" x="-.25" y="-.25" width="1.5" height="1.6">
      <feGaussianBlur stdDeviation="11"/>
    </filter>
    <path id="hs-twinkle" d="M0-15Q1.8-2.5 11 0Q1.8 2.5 0 15Q-1.8 2.5-11 0Q-1.8-2.5 0-15"/>
    <g id="hs-glints">
      <use href="#hs-twinkle" transform="translate(9 12) scale(.79)" fill="#ffe569"/>
      <use href="#hs-twinkle" transform="translate(20 23) scale(.4)" fill="#fffbd0"/>
    </g>

    <!-- 先を丸めた星の型 -->
    <path id="hs-star" d="M-9-42 Q0-59 9-42 L18-25 Q19-22 23-22 L42-19
      Q60-16 47-2 L33 12 Q31 14 32 18 L35 37 Q38 55 21 47 L4 38
      Q0 36-4 38 L-21 47 Q-38 55-35 37 L-32 18 Q-31 14-33 12
      L-47-2 Q-60-16-42-19 L-23-22 Q-19-22-18-25Z"/>
    <g id="hs-starGold">
      <use href="#hs-star" y="3.5" fill="#ffaf27" stroke="#e89025" stroke-width="6"/>
      <use href="#hs-star" fill="url(#hs-gold)" stroke="#fff7a0" stroke-width="2.8"/>
      <path d="M-11-29L-5-40Q-3-44 0-44 M-40-11L-29-13" fill="none"
        stroke="white" stroke-width="5" stroke-linecap="round" opacity=".85"/>
    </g>
    <g id="hs-starRed">
      <use href="#hs-star" y="3.5" fill="#ff5659" stroke="#d94357" stroke-width="6"/>
      <use href="#hs-star" fill="url(#hs-red)" stroke="#ffd1bc" stroke-width="2.8"/>
      <path d="M-11-29L-5-40Q-3-44 0-44" fill="none"
        stroke="white" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    </g>
    <g id="hs-eye">
      <ellipse rx="4.1" ry="6.5" fill="#332335"/>
      <circle cx="-1" cy="-2.7" r="1.7" fill="white"/>
    </g>
    <g id="hs-face">
      <ellipse cx="-22" cy="12" rx="6.9" ry="4.6" fill="#ff92a0"/>
      <ellipse cx="22" cy="12" rx="6.9" ry="4.6" fill="#ff92a0"/>
      <use href="#hs-eye" x="-14" y="2"/><use href="#hs-eye" x="14" y="2"/>
      <path d="M-6 11Q0 20 6 11" fill="none" stroke="#542729" stroke-linecap="round" stroke-width="3.4"/>
    </g>
    <g id="hs-cloudlet">
      <path d="M-66 14C-80 14-83 4-72-1Q-66-4-57-4
        C-56-22-35-29-21-18C-9-52 42-42 40-9Q59-18 66-1
        C85 0 88 14 71 14Z" fill="url(#hs-cloud)"/>
    </g>
    <path id="hs-arc" fill="none" d="M-6 0Q85-105 256-105T640-67"/>
  </defs>
  <g id="hs-scenery" aria-hidden="true">
    <g id="hs-stardust"></g>
    <g transform="translate(78 137) rotate(-14)">
      <circle r="118" fill="url(#hs-glow)" opacity=".35"/>
      <path d="M13-56C-10-11 11 22 53 23Q64 23 58 33
        A64 64 0 1 1 7-65Q18-65 13-56Z" fill="#7c83dd" opacity=".3" transform="translate(0 6)"/>
      <path d="M13-56C-10-11 11 22 53 23Q64 23 58 33
        A64 64 0 1 1 7-65Q18-65 13-56Z" fill="url(#hs-moon)" stroke="#f8b548" stroke-width="3.5"/>
      <path d="M-51-18Q-44-45-13-54M-52-6L-52-3" fill="none"
        stroke="#fffde4" stroke-width="6" stroke-linecap="round"/>
      <path d="M-37 33Q3 72 48 33Q10 78-37 33" fill="#fff597"/>
      <use href="#hs-starGold" transform="translate(41 -22) rotate(27) scale(.29)"/>
    </g>
    <use href="#hs-cloudlet" transform="translate(3 232) scale(1.23)" opacity=".87"/>
    <use href="#hs-cloudlet" transform="translate(142 385) scale(.82)" opacity=".55"/>
    <g transform="translate(912 182) rotate(-4)">
      <g stroke-linecap="round" stroke-width="15" opacity=".9">
        <use href="#hs-arc" stroke="#ffadc9" y="-16"/>
        <use href="#hs-arc" stroke="#ffe8a6" y="-3"/>
        <use href="#hs-arc" stroke="#92efec" y="10"/>
        <use href="#hs-arc" stroke="#d7c2ff" y="23"/>
      </g>
      <circle r="100" fill="url(#hs-glow)" opacity=".42"/>
      <use href="#hs-star" transform="translate(0 8) rotate(-14) scale(.97)" fill="#777bd1" opacity=".3"/>
      <use href="#hs-starGold" transform="rotate(-14) scale(.97)"/>
    </g>
    <use href="#hs-cloudlet" transform="translate(968 337) scale(1.04)" opacity=".85"/>
    <g fill="white">
      <use href="#hs-twinkle" transform="translate(131 58) scale(.67)"/>
      <use href="#hs-twinkle" transform="translate(37 300) scale(.65)"/>
      <use href="#hs-twinkle" transform="translate(123 274) scale(1.15)" fill="#fff9b3"/>
      <use href="#hs-twinkle" transform="translate(64 425) scale(1.2)"/>
      <use href="#hs-twinkle" transform="translate(893 72) scale(1.03)"/>
      <use href="#hs-twinkle" transform="translate(967 245) scale(.65)"/>
      <use href="#hs-twinkle" transform="translate(884 289) scale(.96)" fill="#fff9b3"/>
      <use href="#hs-twinkle" transform="translate(975 435) scale(1.16)"/>
      <use href="#hs-twinkle" transform="translate(858 395) scale(.6)"/>
    </g>
    <path fill="#e6eeff" d="M-1200 400H-119Q-41 403 0 487Q57 454 94 530Q138 456 231 500
      Q290 431 369 481Q410 454 452 476Q521 417 592 478Q689 410 738 491Q775 479 800 500
      Q861 451 926 498Q953 455 1013 469Q1070 373 1200 400H2200V1600H-1200Z"/>
    <path fill="url(#hs-cloud)" stroke="#fff" stroke-width="5" d="M-1200 514H-226
      C-195 457-60 459-47 534C-4 491 95 513 102 595Q163 547 222 621
      Q244 548 331 570Q359 488 439 503Q501 427 572 505Q656 472 690 560Q760 535 792 621
      Q810 534 902 564C922 495 986 491 1023 514Q1060 427 1189 501H2200V810H-1200Z"/>
    <path fill="url(#hs-cloudPink)" d="M-1200 601H-120Q-64 559 8 618Q62 592 107 652
      Q191 610 240 697Q321 662 391 700Q488 658 558 700Q622 659 711 690
      Q783 619 863 655Q908 589 969 628Q1006 559 1100 608H2200V788H-1200Z"/>
    <path fill="url(#hs-cloud)" d="M-1200 645H-103Q-70 586 8 656Q58 631 93 691Q131 675 169 705
      Q241 682 325 732H670Q742 700 802 717Q869 662 920 697Q940 642 993 653
      Q1070 575 1155 650H2200V820H-1200Z"/>
    <use href="#hs-starGold" transform="translate(79 545) rotate(15) scale(.32)"/>
    <use href="#hs-starGold" transform="translate(926 521) rotate(-18) scale(.36)"/>
    <use href="#hs-twinkle" transform="translate(119 502) scale(.73)" fill="white"/>
    <use href="#hs-twinkle" transform="translate(884 477) scale(.78)" fill="white"/>
  </g>
`),764/720);
const use=(id,attrs="")=>`<use href="#hs-${id}" ${attrs}/>`;

// 原型は [領域の並び（大文字が解の星）, 一意にするために残す星]。回転・反転後に再探索する。
const boards={
 2:[
  ["cAbbccbBCccccdDc",[]],
  ["bAbbbbbBCdddddDd",[7]],
  ["baAaBbbadddCdDdc",[13]],
  ["bbAcBaaccccCcDcc",[4]],
  ["aAaaabbbBaCddaaedDaaeeeeE",[1]],
  ["AaaaadbBaaddbdCdDddcddeEc",[16]],
  ["bbAbbBbbbbdccCbdDdbbdeeeE",[16]],
  ["dAaaadacbBddCcdDdddddddEd",[]],
  ["AaaaaaccaBbacCcccaccdddDceEeedeeeeFd",[13]],
  ["AaaaacaaBbaceecccCeecDeeeEeeeeeeefFe",[0]],
  ["AaabbbbbBbbbbcccCffDdefffffEfffffffF",[8]],
  ["bbbbAbbbBbbbbdbbcCbDddfffffEffFfffff",[8]]
 ],
 3:[
  ["bAaabbbBCccbddDd",[]],
  ["aAabcacBCccbccDd",[]],
  ["cAbbccbBCccdccDd",[]],
  ["aAbbaabBCbbbddDd",[]],
  ["bbAbbcbbbBCcbbddddDddEedd",[]],
  ["baAaaBbbbabbccCdDdddeeeEd",[23]],
  ["bAaaabbbBdCddddddddDddEdd",[]],
  ["bbAbbbbbbBCbbdddddDddEeee",[]],
  ["AaaabbdbBbbbddddcCdeeDddfEeeeeffffFf",[25]],
  ["AaabbbdcbBdbdCdddbddddDffeEedffffffF",[]],
  ["baaaAabBbbbbdbbCdbdddddDfeEeddFfdddd",[]],
  ["cAaaaccaaBccCccccdfeedDdffEeeffffffF",[22]]
 ],
 4:[
  ["bAaabbbBCbbbcdDb",[]],
  ["aaAaBbccbdcCbDcc",[]],
  ["baAaBccccccCcDdc",[]],
  ["baAbBbbbdbcCdDdd",[]],
  ["bbAaabbbbBbCccceedDdEeeee",[11]],
  ["cAaaacabbBccCccDdddddddEd",[]],
  ["bbaAcbBdccbbdcCbdDdeEeeee",[6]],
  ["baaaAbBbbabbeCeDdeeedeEee",[15]],
  ["AaaaaaaaBaccdaecCcdDeeeedddEeedddefF",[35]],
  ["bbAaabBbbbbbbdccCbbDddddfddEeffffffF",[16]],
  ["caAbbbcbbbBbCcccbdeeeddDeeeEeeeFfeee",[23]],
  ["aaaaaAcaaBaaCcccccddDceeffeeEefFffee",[5]]
 ],
 5:[
  ["EcccaddCaaddaaAdDdbadbbBb",[]],
  ["ccEddccedDcCccccccBbAccbb",[]],
  ["acddEacCddAcdddbbdDdbBbdd",[]],
  ["ddddAdDddaeedBbEeeebeeCeb",[]],
  ["AaddddabdDddaBcddfcccdEfccCcefcccffF",[]],
  ["aaaaAcdaBaccdddacCdDdeccdddEecFdeeee",[]],
  ["FdddbbedDdbbeddbBbeEebbbeeeCbbeeccbA",[]],
  ["effffFeeEedfeeeeDfcCbbddabbBdbAbbbbb",[]],
  ["ccccbbAccccBbbccCccbbfffcdDdEfffdddeffFffdgGffffd",[]],
  ["GfeeeeegfFeeeeddfeEeedDdeeecdddbbCcdbbBbccdbbbbbA",[]],
  ["GdddddaddddddAfffDdccfFfffccffecCccffEcccbfffffBb",[]],
  ["dddffeGdddFeeedddfeEedDbbeeebbbcCeebbBbeeeAbbbeee",[]],
  ["HeeeeeeeheeEeecehGeecccehffecCcbffFfccbbffffcbBbffffDbbbfffddbbA",[]],
  ["AdddddddbddDddddbBddddggbbdddgGgccCcdgggccccEeggcceeeefHeeeeeFff",[]],
  ["cccccFfhcccccehHccccEehhccCcdeggccccdeGgbBdddgggbddDggggAddggggg",[]],
  ["AaadddhhaadDdhhhaBdddhhhaaacddGhccCcchghccccEhhhfffcfhhHfffffFfh",[]]
 ],
 6:[
  ["AacccbbCccbbceEbBbeebbbDd",[]],
  ["bEeddbeedDbbCadBbaaabbaAa",[]],
  ["eEdddeedDdCbbadbbBaabbaaA",[]],
  ["bbaAcbBcccdcccCDccccdeEcc",[]],
  ["dddeeFdddEecdDdddcdddbCcddBbccAdbbcc",[]],
  ["effFffeEcfffcecccDccCcccccccBbAcccbb",[]],
  ["eeeeFfeeEeeeDdeeeeddcCeebBcceebbbeeA",[]],
  ["aAccbbadccbBddcCccDdccccdeEcccdeefFc",[]],
  ["GgffffdggfFfddcEffdddccccdDdccCccadccccBaaccccaaA",[]],
  ["bbddfFgbbbDffgbbbeeeGbBbeeeebbbeEeeabCeeeeAaaaeee",[]],
  ["ddddddAfddDddaffdddBbfFffdbbfffcCcbfeEccccGeecccc",[]],
  ["eeeffGgeeeFfddeEeedddeeeeDddeeCedddBcccdddbccdddA",[]],
  ["AbbbbcccbbBbccccbbbbCcccbDgcccceggggcccEgggggFffgggGgghhggggggHh",[]],
  ["bbAaaaaaBbaaaaaadddCaaaadDdcaaaadddffaEedddfFfffdddfffgGddddfHhg",[]],
  ["hfFeeeebHfeeeeebgeeEeeebggeeeCbbgGgeecbbgggggbBbgggdDbbagggddbbA",[]],
  ["ffffffhHffffgGggfffFffggfffffcEefDfccceebbfcCcccbbBcccccAbbccccc",[]]
 ],
 7:[
  ["dddeEdDacebbaCeBbaaabbAaa",[]],
  ["deEeeDeeeedbbCabBbcabbbaA",[]],
  ["aAaaaaabBbCabbbccDeecceeE",[]],
  ["dDbbbebbBbEeebbccCbbccccA",[]],
  ["aAbbbbddbBbbdddddCddDdddEdddffddffFf",[]],
  ["FfeeddeeEeddcccdDdcCccddcccBaacccaaA",[]],
  ["FdeeeefddEeedDeeeeddbbCcddBbcadbbbcA",[]],
  ["eeeFfcEedddcebDddcbbbbCcbBbbcabbbbcA",[]],
  ["cccbbbAcccbBbbccCcbdbccccdDdcEfffffgefFfffGgfffff",[]],
  ["GeeccccffEccccfffcCccfFfccbcfffddBcdddDdbaddddddA",[]],
  ["ccccffGccCcfffccccfFfccdDeffbBbbeefabeeEeeAeeeeee",[]],
  ["ffffffGffFfeegffffeEefffDbeecCcdbeeccbbBbeAbbbbee",[]],
  ["AabcccccbbBcccccddddCcccdDdcccccdddfcgEedddFfggedffffGggdggggggH",[]],
  ["ffffhHggffffeeeGffffFeeeffdcffEedDdceeeebbbCeeeeBbaccceebbAcccee",[]],
  ["HgeeeeeeggeEeeeegGeffeeefffffCccffFffcccffffffBbffffDdbbfffdddbA",[]],
  ["aaAcceeeBaacceeeddcCeeeedDdfeeeedfffeeEedfffFfeefffffheGffffhHhg",[]]
 ],
 8:[
  ["aaadBbBbAaAddbdbaacdDbDdCcCddddfeeeedFfFeEeEghffgggggHhHgGgGhhhh",[]],
  ["aaaaBbBbAaAadbddcccaDdDdCeCddddfeecdfFdFeEeEefffeegeeHhHgGgGehhh",[]],
  ["aabbBbBbAaAabbbbaaccDdDdCcCddddfeeeeeFfFgEgEefffggggeHhHgGgGehhh",[]],
  ["aabbBbBdAaAadbddaaadDbDdCcCcddddcceffFfFgEeEffffgeeeeHhHgGgGhhhh",[]],
  ["aAaaabbBbaaaAaBbdbCacddbdDdccCeDddddccceffFfFEeEegffffegggGfHhfiGiighhhHiiiIiIhhh",[47,18]],
  ["cAaAbbbbbcccabBdBbCcCcbdddbccccbDfDdeEcEedffdeeeeedFfFGgggHhhffigGiihHhhiiiiIiiiI",[69,54]],
  ["aAaAaabbbacaacBbBdcCcCcddddcceccDdDdEeEeeedddeeeeFfFddggGgghfhHGggiHhhhiggiiiiIiI",[67,63]],
  ["aAaabbbBdaaaAbBbbdCccabddDdecCeDddffeeeeffFfFeEeEfhfffggghhHhhHGgGhihhiiiiiiIiIii",[25]],
  ["cAbbbBbbbbcaaAbbbbBbCcddddDddfccCdDdddffEcceddFfffeeeEffffFfgGgegGhhffgggggghHhHiiIiIiijjjiiiiiiiJjJ",[65,58]],
  ["aaaaaaaBbBaAaAcadbbdcccccDddDdcCcCcedffdcceeeeFfFfceEgEegghhGgegggghhHgggggGgHjjIiIggggjjjiiijJjJjjj",[]],
  ["aAaaaBbbbbaaaAaddbBbCccaadDfffceCdDdffffEeeedeFfffeeeEeeffFheGgeeGgfhhgggggggHhHggIiIijjjjiiiiiiiJjJ",[58]],
  ["aaaAcbbBbbAaaacBddbbaaCccbddDbccccCcDddfcEcccffffFeeeEfFfffhgGgggghhHhiiiiGhHjjhIiIiiiiijjiiiiiiiJjJ",[49,99]]
 ],
 9:[
  ["aAaAabbbaaaabBbBaCcCbdddeedddDdDEeEddffdgeeeFfFfGgGefhhhgggeHhHh",[]],
  ["cAaAaabbccaabBbBcCcCbdbdccccbDdDEeEgffffegggFgFfGgGgggggggggHhHg",[]],
  ["bAaAbbbbbbbbbBbBcCcCbbbbeeccfDbDEeEefdddeeeeFfFdGgGggfddggghHhHh",[]],
  ["aabbBbBbAaAbbbbbaaabDdDdCcCeeffdceeefFfFhEeEhhhhhhhhhHhHhGgGhhhh",[]],
  ["bAaAbbbbbbbbbbBbBbCcCddbbbbecccDdDdbeeEedeffFeggeEeFfhiGgeeehhHiigGhHhhhIiiiiiiIi",[]],
  ["aaAbBbbbbAbbbbbBbbaccCcccdDcCccfdDdfffffFfffFEeEffhhhfiggggHhHfiGgGghhhhiiiiiIiIh",[]],
  ["AaAabbbbbaabbBdBbbCcbbdddbDecCcDddddeeeeeeFfFeEeEeffhhhhhhhHhHhhGgGhhihhhiiiiIiIi",[15]],
  ["cAaAdbbbbcaaadBbBbCcCddbddbccccDdddDeeEfffFddEhffFffhdhhhhhhHhHhGgGhhhhhhhiiiIiIh",[]],
  ["AaAaabbbbbccaaBbBbbbccCccccddDCeeecfdDffgeeEcFffffgEeeehhhFfgggeGhHhhfgGggghhhHhgggIiIiiihiiiiiiiJjJ",[43]],
  ["aAaabBbbbbacaAbbbdBbaCcccbDdbfeeccCbddDfEeeeffFfffgggEfgfffFggeegGhHhhggGggghhhHgggjJghJhhIiIjjjjjjj",[1]],
  ["AaAabbbbbbaaaaBdBbbbCcCdbddbbbedddddDdDdeEeeEddfffeegeeefFfFgggGgGhffhigiggghHhHiIijjJhjjjiiiIjjjjJj",[85]],
  ["aaaaaaaBbBaaaAaAabbdaaaaccdDdDcCccCccddfffffffFfFffEeEfffhffggghhHhhHhGgGhhjhhhhiiihJjJhhjIiIjjjjjjj",[]]
 ],
 10:[
  ["AaAbbbbbbbbbbBbBdbCbcddbbdDccCeDddddeeeedfFfFeEeEdffffeggghHhHhgGgGggihhgiiiiIiIh",[18]],
  ["AaAbbbbbbbbbbbBbBbcCcCdddddceeefDdDfcEeEffddfeeeeffFfFggGeHhhhiGiiiiiHhigiiiIiiiI",[80]],
  ["AaAbbbbbbbbbbbBdBbbCcCbbdddbccceeDdDbEccEffdfeeeeeeFfFggGgHhffhGggghhhHhiiiIiIiii",[]],
  ["AaAbbbbbbccbbBbbdBccCbbdDddCeeeDddddeeeeefFfFeEeEffffhgggefHhHhiGgGihiihiiiiiIiIh",[24]],
  ["AaAbbbbbbbbbbbbBbBbbCcCdddddbdcccdDfddDdeEcdffFfddeeeeEeffFfeGggghHhhhiggGghhhhHiigggIiJhhiiiIiiijjJ",[]],
  ["AaAbbbbbbbaacdBbBbddCccdddddDdeeCeDdffffeeeeeeFfFfeEeEeeffffeeggeGgHhhgGggggiihHggiIiIiiiiiiiiiiiJjJ",[]],
  ["AaAbbbbbbbccbbBdBbddcCcccdddDfccceCdDdffceEeefffFhEegefFffhheggGgggHhhgGgggghhjHgggIiIjhjhiiiiiijJjJ",[79]],
  ["AaAbbbbbbbcbbbBbBbbbCcccddddDdccCddDddddeeeedhhFfFeEeEhhhhhfgeggggHhHhgGggGhhjhhggiiijjJhJggiIiIjjjj",[32]]
 ],
 11:[
  ["aAaAabbbaaaaaBbBcCcCddddceccdDdDEeEeddfdeeegFfFfGgGgghhhggggHhHh",[]],
  ["aAaAbbbbaaaabBbBcCcCfdddeeecfDdDEeEfffddgeeeFfFfGgGgffffggghHhHh",[]],
  ["aAaAabbbaaaaaBbBcCcCddddceeedDfDEeEffffdeeefFfFfGgGgfhhhggggHhHh",[]],
  ["aAaAabbbaaaaaBbBcCcCcdddceeddDdDEeEefffdeeeeFfFfGgGgfhhfggggHhHh",[]],
  ["aaaaaaBbBaaAaAabbbCcccdddDdcccCfDddfeEeeffffFeggeEfFhhGgGehhhhhigiihHhHiiIiIiiiii",[]],
  ["aAaAaabbbaaaaaaBbBccCdDdddfCcccffDdfeecfFfffFEeEfffhhhggeffHhHhgGgGhhihhiiiiiIiIh",[20]],
  ["aAaAabbbbaaaaaBbBbCcCddddddecedfdDfDeeEdFfdffEeeegffFfggeGgHffhgGggghhhHiiiiIiIii",[76]],
  ["aaaAbbbBbaAaabBbbbcccCcdddDcCecccDfdccecEddfFeeEeefFffGgeeHhfffggGgihhHiIiiiiIiii",[28]],
  ["AaabbbBbbbaaAbBbbbbbCcccddDdddcccCdfddDdcEcffFffddceeEgggfFdgGgggGhhhhgggggghHhHgiIiIghhjhiiiihhhJjJ",[]],
  ["AaAbbbbbbbaaabBbBbbbCcCdddddddccededDfDdgEeeEdffffgggeeegFfFgggGgGggffgggggjgHhHiIiIjjgjhhiiijjJjjJh",[81]],
  ["aaaaaAabbBaAaaaaaBbbcccCcccddDcCccchDdddccceEhhfFheeEeehFfhhGeehHhfhhjggGgghhHjjIiiiiJhhjjiiiIijjjJj",[5]],
  ["AaAbbbbbbbaaabBbBbbbcCcdddddDdcccCdDdfdfEeeffffFffieEfghhhhFiggfGgHhhhiGgggihhHhiiiIiIhhhjiiiiiiiJjJ",[]]
 ],
 12:[
  ["aaadBbBbAdAdddddddddDdDdCcCddddffffffFfFfEeEhhffffgggHhHgGgGhhhh",[]],
  ["aAaAbbbbaaaaaBbBaCcCabbbdddddDdDEeEeeeeeeegeFfFeGgGhhhheggghHhHh",[]],
  ["aAaAabbbaaaabBdBaCcCbddbdddddDdDEeEdfffdgfffFfFhGgGffffhggghHhHh",[]],
  ["aAaAbbbbaaaccBbBcCcCccddceeecDdDEeEeeeeeeeeeFfFeGgGhhhhehhhhHhHe",[]],
  ["aAaAabbbbccacaBbBbCcCccbbbbeeecDdDdbEeeeeeddFeeEfFffffhhhhhhHhHhGgGhhhhhiiiiiIiIi",[47]],
  ["bbbbBbbbBAaAcbbbbbccccccDdDcCcCccccfeeeefFfFfeEeEfffhfgggefHhHfGgGgffhifiiiiIiIii",[8]],
  ["aaaaaBbBaAaAaaaaaacceeDddDdCcCedddddggeeEdFfdgEeeeeffFgggGghHhhiGggghhiHiiiIiIiii",[60]],
  ["aaAaAaaaaacaaacBbBCcCccccccecccDdDccEeeeefffFeegEeFffhgGghhffHhgggGhHhhiiIiiiiiIi",[36]],
  ["aaaaaAbBbbeAaccadbbBeecCccDbbdeCceccdddDeceecFfFdeEeeEeeeeeeggggggHhHeigGjGgggjeIggjjjjjJeiiIiJjjjjj",[94]],
  ["bbbbbbbBbBbbAaAdbbbbCccdddDdbbcccCcdddDbeEeeeEeeebeegeeeeFfFeegGgHhhhheGgjgjjhHhiijjJjJjhjIiIjjjjjjj",[9]],
  ["aAaaAaaaaaaaaacaBbBdCacCcdddddcccccDdDddEeEffdddffgfffFfffFfgGfgfhHhhhgggGffhjjHggggiIiJjjiiIiiiiijJ",[92]],
  ["AaabbbBbbbccAcbbbbBbCccccdDdbdeeccCcdddDeEeeccdFddeeeEcFffddeGgggggfHdeggGgHhhhhjjjjjjjJjJjjIiIjjjjj",[]]
 ],
 13:[
  ["aAaAaAbbbbbbaaaaaabBbBbBcCcCcCbbbdddceeccccDdDfDeEeEeEffffffeggeeffFfFfFGgGgGghhhhfhigiiihHhHhHhIiIiIhhjjjhjiikkkhJjJjJjKkKkKkkjjjllkkkkklLlLlLl",[]],
  ["aaaaaaBbBbBbAaAaAbbbbbbfacccccDdDdDfCcCeCcddddffccceefFfFdFfEeEeEffhffffggggeggHhHhHgGgGgGgjhhhhiiiiiiiJjJjJiIiIiIijjjjliikkkilLlLlLkKkKkKllllll",[]],
  ["aAaAaAabbbbbcccaaabBdBdBcCcCcCbbdbddccccecdDdDdDcEeEeEddffdfgeegeehFfFfFGgGgGhhfhfhhiggghhHhHhHhIiIgIijjjhjjiiiiilJjJhJjKkKkKljjjjjjkkkkllLlLlLl",[]],
  ["aAaAaAbbbbbbccaaacbBdBbBcCcCcCddddbbeecccceDdDdDeEeEeEefffffgggeeeeFhFfFGgGgGgghhhhfigggghHhHhHjIgIiIhjjjjjjiiiiijJjJjJjKkKkKljllljjkkkkklLlLlLl",[]]
 ],
 14:[
  ["aaaaaaBbBbBbAaAaAabbdbddcccacdDdDbDdCcCcCcffddddccceefFfFfFhEeEeEefffhfheggggghHhHhHeGgGiGhhjhhhiiiiiiiJjJjJiIiIiIilljjjiikiiiiLlLjLkKkKkKkkllll",[]],
  ["aAaAaAaaabbbccaaaaaBbBbBcCcCaCaaddddecccccdDdDfDeEeEeEefffffeggehhhFfFfFGgGgGhhhhhffiiiiiiHhHhHjIiIiIiijhjjjiiiiiiJjJjJlKkKiKkllljjlkkkkklLlLlLl",[]],
  ["aAaAaAbbbbbbaaaacbbBbBdBcCaCcCbdddddecccccdDdDdDeEcEeEffffddeeeeeefFfFfFGgGgGhhhhhflgiigghHjHhHlIiIiIhjjjjhlkkkiiiJlJjJlKkKkKlllllllkkkkllLlLlLl",[]],
  ["aAaAaAaabbbbaaaacaaBbBbBcCcCcCeddddbecceeeeDdDdDeEeEeEddffddeeeeeeeFfFfFGgGgGeeehhhfggiighHhHhHhIiIiIjjhhhjhkkiiijJjJjJhKkKkKjllllllkkkkkkLlLlLl",[]]
 ],
 15:[
  ["cAaAaAbbbbbbbcccccabBbBbBbcCcCcCbddddddceccecdDdDdDfEeEeEeefffdffeggeeeFfFfFffgGgGgghhhhffHgigggGhHhHhhhIiIiiijjjjjJjkkkiIlJjJjjljKkkkllllllLlLkkKkKkLmmmmllmmmmmmmmMmMmM",[71,130]],
  ["aaaaabBbBbBddAaAaAbbbdbdddaaaacbDdDddDdCcCcCfffdddffccccffFfdFfFfEeEeEffffffhfggeegggHhHhHjiGgGgGjhhjhjjiigiiijJhJjjJiIiIiIijjjjljkiikkkkLjjLlLkKkKmKmllllllmmmmmmmmMmMmM",[168,116]],
  ["aaaaaaAaabBbBcAaAaaaaBbbddcccacCdaddDdDcCcCcedDdfffdeccceEfffFffFeEeEeefFfffffggeggGhhfHhHhGgGgiihHhhhhhgigiIhhhjJjJjIiIiijJjjjjjjkkkkKkkkLllLjKmKmkmLllllllkmmmMmmmMmMll",[115,166,89]],
  ["caaaaaaaBbBbBcaAaAaAaabdbbCccccaaaaaDdDecccCcCdDddddEeEcceefdffFdgeeeeEfFfFffdgGgGgeehhfffHiggiggGgHhHhhIiIiIgghhhhjjkiiiiggJjJjJjkKkKkKjjlllljkmmkkklLlLlLjmMmMmMmmmmmmm",[]]
 ],
 16:[
  ["aaaaaaaBbBbBbaAaAaAbbbddbbcaccaadDdDdDbcCcCcCddffddfccceeeeFfFfFfeEeEeEehfffhhieeeggghHhHhHigGgGiGhhhhhjIgigiiiiijJjJiiiiIiIiJjlljKiKkkkiillllLkkkkkkKmLmLllMmMmMmmmmmmml",[132,149,142]],
  ["aaaaAaabBbBbbAaAccbBbbbdbdacccCdddDbdDdCcCccfDfdddffcceeEffffFfFfEeEeegfFfhfhfgggggGhfhHhHhgGgGgihHhhhhhiigiiIjjjJjjJiIiIiikJjjjjjmmkkkKkkjlLlLmKkKmmklLllmmmmmmmmMmmmMmM",[89,116,37]],
  ["AaAaAabbbbbbbcccaaaBbBbBbbCcCaacbbbdddDeeccCcDdDddddeEcccddfdfFfFeeeEeEeFffhhhGeggggfffHhHhggGgGhHhhhhhhggiiiiihJjJjJiIiIiIihjllljiikiiklLlLlLjiKkKkKlllllmmimmmmmmMmMmMm",[23,4]],
  ["AaAaAabbbbbbbaaacaaBbBbBdbCcCcccddddbdDceceCcDdDdddfeEeeeeedffFfFeeeEeEeFfhfhhGggeeehffHhHhggGgGhHhhhhjhggiiihijJjJjJgIiIiIijllljjkiikkiiLlLlLjkKkKkKlllllllkmmmmmmMmMmMl",[19,21,4]]
 ],
 17:[
  ["aaaaabbbBbBbBacAaAaAbbbdddCccccccdddDdDceeeCcCcDddfdEeEeecccfddFdggeeeEcFfFffhgGgGgegfhhfhHggggggGgHhHhhIiIiIighhjjhhmkikkijJjJjJhmKkKkKkjllllhmkkkmmlLlLlLlmMmMmMmmmmmll",[12,79,15,17]],
  ["AaAaAabbbbbbdcccaacBbBbBbdCcCcccbdddddDeeecCfDdDdfffEeeeffdfdfFfFgeEeEfFfffffhgggeeggjHhHhHgGgGeGgjjjhhhiiigggjJjJjJjiIiIiIijjjljjkkikkkmLlLlLlkKkKkKmlllllmmmmmmmmMmMmMm",[62,4]],
  ["aaaaaabbBbBbBaaAaAaAddbbdbCccaccccddDdDeeccCcCcDddddEeEeeecffffFfegeeeEfFfFhhheGgGgggffhhhHigggjjGhHhHjhIiIiIjjjjhhjhmkiiiiiJjJjJjmKkKkKlllljljmmmmkkkLmLlLlmMmMmMmmmmmmm",[26]],
  ["AaAaAdbbbbbbbaaaccdBbBbBbbCcCccdddddddDccccCdDdDddddEeceefffffFfFeeEeEfFffffffggeeghhhHhHhHgGgGgGhjjjhhjgggiihhJjJjJjiIiIiIjjjljjjkkikiikLlLlLjkKkKkKkllmlllkmmmmmmMmMmMm",[47,28,43,23,52]]
 ],
 18:[
  ["aaaaaaabBbBbBacAaAaAadddbdCcccaaddddDdDeeccCcCdDddffEeEeeedddfffFegeegeEdFfFffGgGgGhhhhhfhhiggghhhHhHhHhiIiIiIihhhhhhiikiiiiJjJjJlkKkKkKjjjllllkkkkkkmLlLmLlmMmMmMmmmmmmm",[64,26,47,43]],
  ["aAaAaAbbbbbbbacaacccBbBbBbeCcCcCcdddddbeccceffDdDdDdEeEeEgfffdfffggegggFfFfFhhgGgGghhhhffhHiggggGgHhHhhhIiIiiijjjjjJjkiiiIlJjJljjjKkkkkllljlLlLkkKkKlLlllmmmmmmmmmmmMmMmM",[164,130]],
  ["AaAaAbbbbbbbbcaacbbBdBdBbbCcCcbbbdbdbbDccccCfDdDddddeEeecfffffFdFeeeEeEfFhhfffGggghhhhhHhHhgiGgGhHijjhhhgiigiiiiJjJjJiIiIiIilljljjkiikkkiLlLlLlkKkKkKkllmmllkmmmmmmMmMmMl",[]],
  ["aaaaaabbBbBbBaaAaAaAddbbdbCccccccdddDdDccccCcCdDddddEeEeccefdffFfgeeeeEeFfFhffgGgGgeghhhhhHgiigggGhHhHjjIiIiIiijjjjjjiikiiijJjJjJjkKkKkKkllllllkkkmmmlLmLlLlkMmMmMmmmmmmm",[15,81,104]]
 ],
 19:[
  ["aaaaaaaaBbBbBccAaAaAadbdddCcccccccddDdDeeccCcCfDdddfEeEeeeefffffFeeeeehEfFfFfhGgGgGhhffffhhggghhhhHhHhHhgIgIiIijjjjhhiiiiijjJjJjJjmKkKkKklljlmmmkkkkkkLlLlLmmMmMmMmmmmmmm",[54,47]],
  ["AaAaabBbbbbbbcacaAbbbbBbBfCcCaacbDbbbbfeccccCbddDdDfEeeEeebFddfffegeeeEeffFfFhkGgGggjHhhhhhkkkigGjjjjHjHkIiIggjjJjjjhkiiiiiIjljJjJkKkiKkklLllllkmkkkkKllmLlLkmMmMmmmMmmml",[131,96]],
  ["caAaAaabBbbbbcccccaAbddBbBcCccCcccDddddccecccCdddDdDcEeEceddFffffeeeeeEeeefFfFeGgGeghHfffffigiggGghhHhHfIiiIigjJjjhhhiiiiiIjjjJjJlKkKiiilLlljjlkkkkKimlmLlLlMmMmmmMmmmmmm",[27]],
  ["aaaaAbbbBbBbbAaAabbBbbbbbbccccCcddDddDbCeCcceDddddddeeceEedffFfFfEeEegffFfhhhfeeeggGghhHhHfgGgGhhhHhhhhhiigiiIjjjJhhJkIiIiilJjjjjjkkkkkKllllLlLmKkKkkkmLlmmmmmmmmmMmmmMmM",[10,83]]
 ],
 20:[
  ["AaAaacBbbbbbdccccAcbbbBbBdCcCcccdDdddddeecccCfddDdDdEeeEcffFffffdgggeeEfhfFfFfgGgGeghHhhhhfgggggGhhhhHhHiIgIiggjJjjjhkiiiiiIijjJjJkKikKkllLllllkkkkmkKkllLlLmmMmMmmmMmlll",[79,52]],
  ["aAaAaAaabbbbbaaaaaaaBbBbBbaCcCcCdbbddddeececcdDdDfDdEeEeEfffffffdeeeeefFhFfFhheGgGegihffhhHeigggGiHhHhhjIiIigiiihhhJjikiiIiJjJjjjjKkiikiilllLlLkkKkKlLlllllmmmmmmmmmMmMmM",[164]],
  ["aaaaaaAaabBbBaAaAccaaBbdbbecaccCdbbdDdDeCcCccdDdddddeeeeeEeddFffFeEgEeggFfffffggggeGhhfHhHfGgGggghHhhhjjiiiiIhhjjJjJjIiIkijJjljjjjkkkkKkllLllLlKkKmmlLllllmlmmmmMmmmMmMmm",[31,141,115]],
  ["AaAaaaBbbbbbbcccaAabbbBbBbCcCcccdDddddbcccccCdddDfDfEeeEecfFfffffggggeEfhfFfFfgGgGggfHhhhhhggggiGhhhhHhHgIiIiiijJjhhjgggiiiIjjjJjJkKkkKkiiLlljjkmkkmkKkmmLlLmmMmMmmmMmmmm",[158,52]]
 ],
};
const colors=['#ffaccd','#91d6ff','#9debc6','#ffd297','#cca6ff','#d5f28e','#ff9f88',
 '#7fe2e5','#ffeb89','#a4b4fc','#f3a0ed','#7fd2a1','#e8c09f'];
const modes=['lines','regions','apart','long','alone','square','compete','double','tiny','edge',
 'twoRows','ends','triple','uneven','trial','total','reverse','branch','intersection','tournament'];
function spec(lv,st){
 const n=lv===1?st+3:lv<5?[4,4,5,5,6][st-1]:lv<=7?[5,6,7,8,8][st-1]:
  lv<=12?[lv===10?9:8,9,9,10,10][st-1]:lv<=14?12:13;
 const hints=lv===1?n-1:lv<5?[2,1,2,1,1][st-1]:lv<=7?0:lv<=12?6-st:lv<=14?2*(5-st):lv===20?8-st:10-st;
 return {n,lv,st,mode:modes[lv-1],apart:lv>=3,k:lv<8?1:lv<13?2:3,hints}
}
function generate(cfg){
 const {n,lv,st,hints}=cfg;
 let stars=[],zones=[],fixed=[];
 if(lv===1){
  // 行列だけで一意に決まるよう、残す空行と空列は各1本。
  const order=shuffle(range(0,n-1));
  function place(r){
   if(r===n)return true;
   for(const c of order){
    if(stars.some(i=>i%n===c)||r&&Math.abs(stars[r-1]%n-c)<2)continue;
    stars.push(r*n+c);if(place(r+1))return true;stars.pop()
   }
  }
  place(0)
 }else{
  const [text,required]=pick(boards[lv].filter(([s])=>s.length===n*n));
  const sym=pick(range(0,7));
  [...text].forEach((letter,i)=>{
   let x=i%n,y=Math.floor(i/n);
   if(sym&1)x=n-1-x;if(sym&2)y=n-1-y;
   const j=sym&4?x*n+y:y*n+x;
   zones[j]=letter.toLowerCase().charCodeAt(0)-97;
   if(letter<'a')stars.push(j);
   if(required.includes(i))fixed.push(j)
  })
 }
 const pair=[];
 if(lv===18){
  const i=pick(stars.filter(j=>!fixed.includes(j)));
  pair.push(i,pick(range(0,n*n-1).filter(j=>!stars.includes(j)&&zones[j]===zones[i])))
 }
 const target=lv===19?pick(stars.filter(i=>!fixed.includes(i))):null;
 const rest=shuffle(stars.filter(i=>i!==target&&!fixed.includes(i)&&!pair.includes(i)));
 fixed.push(...rest.slice(0,Math.max(0,hints-fixed.length)));
 const t={...cfg,fixed,zones,pair,target,palette:shuffle(colors),color:pick(range(0,5)),placed:fixed.slice()};
 const answers=solve(t);
 if(answers.length!==1||answers[0].length!==stars.length||answers[0].some(i=>!stars.includes(i)))throw Error('星の解を確認してください');
 t.solution=answers[0];
 // 最後の2段階が同サイズの自力配置では、1段階だけ空きマスの手がかりを残す。
 t.empty=lv>=5&&lv<=7&&st===4?shuffle(range(0,n*n-1).filter(i=>!stars.includes(i))).slice(0,4):[];
 if(lv===16)t.totals=shuffle([n*(t.k-1),n*t.k,(n-1)*t.k]);
 if(lv===17){t.phase='look';t.recalled=[]}
 return t
}
function judge(t){
 const {n,k,placed,zones,apart}=t;
 const counts=Array(zones.length?3*n:2*n).fill(0),bad=new Set();
 const units=i=>[Math.floor(i/n),n+i%n,...(zones.length?[2*n+zones[i]]:[])];
 for(const i of placed)for(const u of units(i))counts[u]++;
 for(const i of placed){
  if(units(i).some(u=>counts[u]>k)||apart&&placed.some(j=>i!==j&&Math.abs(i%n-j%n)<=1&&
    Math.abs(Math.floor(i/n)-Math.floor(j/n))<=1))bad.add(i)
 }
 return {bad,counts,done:!bad.size&&counts.every(c=>c===k)}
}
function answer(i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(q.totals){
  if(q.totals[i]!==q.n*q.k)return wrong(i);
  delete q.totals;nextMove();return
 }
 if(q.phase==='look'){q.phase='recall';nextMove();return}
 if(q.phase==='recall'){
  if(!q.fixed.includes(i))return wrong(i);
  if(!q.recalled.includes(i))q.recalled.push(i);
  if(q.recalled.length===q.fixed.length)q.phase='play';
  nextMove();return
 }
 if(q.fixed.includes(i)||q.empty.includes(i)||i<0||i>=q.n*q.n)return;
 const added=!q.placed.includes(i);
 if(added)q.placed.push(i);else q.placed.splice(q.placed.indexOf(i),1);
 q.last=i;
 const {done,bad}=judge(q);
 if(done)return win();
 if(added&&(bad.has(i)||q.placed.length>=q.solution.length))return wrong(i);
 nextMove()
}
const jewel=(bad=false)=>use(bad?'starRed':'starGold')+use('face');
const pin=()=>dot(32,-32,12,'#6849be',sky,3)+line('M27 -32L31 -28L38 -36',sky,3);
function dots(k,num,small=false){
 return repeat(k,j=>g((j-(k-1)/2)*(small?9:15),0,dot(0,0,small?4:6.8,
  num>k?'#ef4760':j<num?sun:'#c5d0eb',num>k?'#d53658':j<num?'#db8823':'#8c9cc9',1.5)))
}
function totalArt(t){
 const {n,k}=t;
 return g(590,250,box(-335,-127,670,254,50,sky)+repeat(n,i=>g((i%7-3)*88,Math.floor(i/7)*96-50,
  box(-37,-35,74,70,12,'#e0dcff')+dots(k,k))))+
  g(590,440,question(0,0,.86,'#6758ac'))+
  t.totals.map((v,i)=>action('hs-'+i,keyCap(230+i*360,627,320,250,
   group(t.hint===i?'zuRetry':'',repeat(v,j=>g((j%7-3)*39,Math.floor(j/7)*35-85,use('starGold'),.28)))),v+'この ほし')).join('')
}
function draw(t){
 if(t.totals)return totalArt(t);
 const {n,k,zones,placed,fixed,palette,phase}=t,side=662,d=side/n,x=275,y=120;
 const reverse=phase==='look'||phase==='recall';
 const {bad,counts}=judge(t);
 const status=reverse?t.solution:placed;
 const axis=i=>i*d+d/2;
 const size=Math.min(1,d/64);
 const first=zones.map(z=>zones.indexOf(z));
 const check=t.target!=null&&!placed.includes(t.target)?t.target:null;
 let art=box(221,75,735,729,33,'#938bdb')+box(221,66,735,729,33,sky,'#8278cc',4)+g(249,93,use('starGold'),.24);
 art+=repeat(n,i=>g(x+axis(i),94,dots(k,reverse?k:counts[n+i]),size)+g(248,y+axis(i),dots(k,reverse?k:counts[i]),size,90));
 const cell=starShape(15);
 art+=repeat(n*n,i=>{
  const r=Math.floor(i/n),c=i%n,z=zones[i],on=status.includes(i);
  const light=check!=null&&(Math.floor(check/n)===r||check%n===c||zones[check]===z);
  const fill=zones.length?palette[z]:(r+c)%2?'#c0e4ff':'#d7efff';
  const left=c&&zones[i-1]===z?0:3,top=r&&zones[i-n]===z?0:3;
  const right=c<n-1&&zones[i+1]===z?0:3,bottom=r<n-1&&zones[i+n]===z?0:3;
  let a=box(-50+left,-50+top,100-left-right,100-top-bottom,4,fill,'#49439736',1.5);
  if(light)a+=box(-45,-45,90,90,8,'#ffffdd60','#fffdae',4);
  if(t.pair.includes(i)&&!t.pair.some(j=>placed.includes(j)))a+=dot(0,0,40,'none','#8c4cad',5,'stroke-dasharray="8 8"');
  if(on){
   const known=phase==='recall'?t.recalled.includes(i):fixed.includes(i);
   a+=group(bad.has(i)||t.hint===i?'zuRetry':locked?'beat':t.last===i?'ronriIn':'',
    g(0,1,jewel(bad.has(i)),.66)+(known?pin():''))
  }else a+=t.empty.includes(i)?line('M-9 -9L9 9M-9 9L9 -9','#645591',4):path(cell,'#59427440');
  if(first[i]===i)a+=g(-28,-36,dots(k,reverse?k:counts[2*n+z],true));
  const can=phase==='recall'?on:phase!=='look'&&!fixed.includes(i)&&!t.empty.includes(i);
  return g(x+axis(c),y+axis(r),can?action('hs-'+i,a+box(-50,-50,100,100,0,'transparent'),
   (r+1)+'ぎょう '+(c+1)+'れつ',`aria-pressed="${on}"`):a,d/100)
 });
 if(phase==='look')art+=action('hs-0',keyCap(1067,420,130,103,path('M-14 -24L26 0L-14 24Z','#7951c8')),'おぼえた');
 if(phase==='recall')art+=g(1065,419,box(-72,-65,144,130,23,sky)+g(-18,0,pin(),1.6)+question(-13,17,.77,'#7554b4'));
 return art
}
function preview(){
 return g(0,211,box(-166,-163,332,332,26,sky)+repeat(9,i=>g((i%3-1)*103,(Math.floor(i/3)-1)*103,
  box(-50,-50,100,100,10,colors[[0,0,3,2,3,3,2,2,1][i]])+
  ([0,5,7].includes(i)?path(starShape(46),sun,'#d98016',3)+eyes(0,2,.66):path(starShape(14),'#54468544')))))
}
function bridge(t){
 if(!t?.n||![t.placed,t.fixed,t.zones,t.palette].every(Array.isArray)||!t.placed.length)return '';
 const {n,zones,palette,placed,fixed}=t,d=662/n;
 const gap=Math.min(155,710/Math.max(1,placed.length-1)),empty=path(starShape(15),'#59427440');
 const board=box(221,75,735,729,33,'#938bdb')+box(221,66,735,729,33,sky,'#8278cc',4)+
  repeat(n*n,i=>{
   const r=Math.floor(i/n),c=i%n,z=zones[i],j=placed.indexOf(i);
   const fill=zones.length?palette[z]:(r+c)%2?'#c0e4ff':'#d7efff';
   const left=c&&zones[i-1]===z?0:3,top=r&&zones[i-n]===z?0:3;
   const right=c<n-1&&zones[i+1]===z?0:3,bottom=r<n-1&&zones[i+n]===z?0:3;
   let cell=box(-50+left,-50+top,100-left-right,100-top-bottom,4,fill,'#49439736',1.5);
   if(j>=0){
    const delay=Math.round(j*gap);
    cell+=group('bridgePop',g(0,1,jewel(),.66)+(fixed.includes(i)?pin():''),
     `style="--delay:${delay}ms"`)+
     g(-22,-21,group('bridgeFlash',spark(0,0,19)+spark(15,-10,7,sun),`style="--delay:${delay+150}ms"`))
   }else cell+=t.empty?.includes(i)?line('M-9 -9L9 9M-9 9L9 -9','#645591',4):empty;
   return g(275+(c+.5)*d,120+(r+.5)*d,cell,d/100)
  });
 const big=g(606,451,group('bridgeFlash',dot(0,0,94,'url(#hs-glow)')+jewel()+use('glints')),2.1);
 const defs=background().match(/<defs>[\s\S]*?<\/defs>/)[0];
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+defs+board+big)
}
registerType('hoshi',{
 title:'ほしを おく',name:'星を置く',field:'#b1cfff',bar:'#7165d8',background,preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('hs-'))return false;answer(+a.slice(3));return true},
 hint:(t,i)=>i,describe:t=>({part:'gem',number:t.solution.length,color:t.color})
});
