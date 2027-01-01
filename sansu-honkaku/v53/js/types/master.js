import {registerType,seq,repeat,pick,shuffle,range,sum,q,locked,state,wrong,win,nextMove,action,
 g,box,dot,oval,line,path,group,starShape,spark,question,keyCap} from '../core.js';

// 同じ色は残数ぶんだけ白に数える。導入では非公開の白を絞り込みにも使わない。
export function score(guess,secret,whiteOn=true){
 const left=[0,0,0,0,0,0];
 let gold=0,white=0;
 for(let i=0;i<secret.length;i++){
  if(secret[i]===guess[i])gold++;
  else left[secret[i]]++
 }
 if(whiteOn)for(let i=0;i<secret.length;i++){
  const c=guess[i];
  if(secret[i]!==c&&left[c]>0){white++;left[c]--}
 }
 return {gold,white}
}
const spaces=new Map();
function space({n,colors,duplicates}){
 const key=[n,colors,duplicates].join();
 if(!spaces.has(key)){
  const rows=[];
  function add(a){
   if(a.length===n){rows.push(a);return}
   for(let c=0;c<colors;c++)if(duplicates||!a.includes(c))add([...a,c])
  }
  add([]);spaces.set(key,rows)
 }
 return spaces.get(key)
}
function matches(t,row,code){
 const s=score(row.guess,code,t.whiteOn);
 return s.gold===row.gold&&s.white===row.white
}
export function solve(t){
 return space(t).filter(code=>t.given.every(row=>matches(t,row,code)))
}
function spec(lv,st){
 const n=lv===1?2:lv<10?3:lv<15?4:5;
 const colors=lv<4?3:lv<13?4:lv===20?6:5;
 return {lv,st,n,colors,whiteOn:lv>=4,duplicates:lv>=9,
  extra:lv===6||lv===14||lv===18||lv===19?0:Math.floor((5-st)/2)}
}
function clues(t,fallback){
 const {lv,n,st,secret}=t,all=space(t),given=[];
 let candidates=all;
 function add(guess,force=false){
  if(given.some(row=>row.guess.join()===guess.join()))return false;
  const row={guess:guess.slice(),...score(guess,secret,t.whiteOn)};
  if(row.gold===n)return false;
  const next=candidates.filter(code=>matches(t,row,code));
  if(!force&&next.length===candidates.length)return false;
  given.push(row);candidates=next;return true
 }
 const branch=lv===14||lv===18;
 if(fallback){
  for(const guess of fallback){
   add(guess,true);
   if(candidates.length===2&&branch)t.pair=shuffle(candidates).map(a=>a.slice())
  }
 }else{
  if(lv===3)add(secret.slice(1).concat(secret[0]));
  if(lv===4)add([secret[1],range(0,3).find(c=>!secret.includes(c)),secret[2]]);
  if(lv===5||lv===6)add([secret[1],secret[0],secret[2]]);
  if(lv===12)add(Array(n).fill(secret.find(c=>secret.indexOf(c)!==secret.lastIndexOf(c))));
  if(lv===16)add(secret.slice(1).concat(secret[0]));
  // あと2候補になる所を作り、最後の判定で分ける。
  for(let turn=0;turn<10&&candidates.length>1;turn++){
   const before=candidates.length;
   for(let j=0;j<32;j++){
    const guess=pick(all);
    if(branch&&before>2){
     const row={guess,...score(guess,secret)};
     if(candidates.filter(c=>matches(t,row,c)).length<2)continue
    }
    if(lv===6&&before>1){
     const row={guess,...score(guess,secret)};
     if(candidates.filter(c=>matches(t,row,c)).length!==1)continue
    }
    if(add(guess))break
   }
   if(before===candidates.length)return null;
   if(candidates.length===2&&branch)t.pair=shuffle(candidates).map(a=>a.slice())
  }
 }
 if(candidates.length!==1||branch&&!t.pair)return null;
 // 後から無効になった行を落としてから、段階別の補助を足す。
 for(let i=given.length-1;i>=0;i--){
  if(branch||lv===19&&fallback||i===0&&[3,4,5,6,12,16].includes(lv))continue;
  if(solve({...t,given:given.filter((_,j)=>j!==i)}).length===1)given.splice(i,1)
 }
 if((lv===8||lv===11)&&given.length<3)return null;
 if(lv===19&&fallback)t.redundant=given.length-1;
 else if(lv===19){
  // 最後の1行は、残りの候補を全く減らさない。直前の1行と比較させる。
  const prev=solve({...t,given:given.slice(0,-1)});
  const redundant=shuffle(all).find(guess=>{
   if(guess.join()===secret.join()||given.some(r=>r.guess.join()===guess.join()))return false;
   const row={guess,...score(guess,secret)};
   return prev.every(c=>matches(t,row,c))
  });
  if(!redundant)return null;
  add(redundant,true);
  const a=given.length-2,b=a+1;
  t.redundant=pick([a,b]);
  if(t.redundant===a)[given[a],given[b]]=[given[b],given[a]]
 }else{
  const target=Math.min(6,given.length+t.extra);
  for(let j=0;given.length<target&&j<30;j++)add(pick(all),true)
 }
 t.given=given;
 if(lv===16)t.totals=shuffle([n,n-1,n-2]);
 if(lv===17){
  // 見えている正解と丸から、過去の試行を復元する短い逆問題。
  const reference=given[0].guess,trial=given[1].guess;
  const answer={guess:reference,...score(trial,reference)};
  const others=shuffle(all.filter(code=>!matches(t,answer,code))).slice(0,st>=3?2:1);
  t.reverse={reference,answer,options:shuffle([trial,...others]).map(a=>a.slice())}
 }
 // 少ないステップでは判定済みの行に、場所まで合った玉の一部を縁取りする。
 let help=branch||lv===19?0:5-st;
 for(const row of given){
  row.mark=[];
  for(let i=0;i<n&&help>0;i++)if(row.guess[i]===secret[i]){row.mark.push(i);help--}
 }
 return t
}
// 乱数が同じ値を返し続けても終わるよう、各レベルに予備の正解と試行列を持つ。
// 判定の丸は保存せず、通常同様に再計算して全列挙する。
const backup=[
 '20 02 10',
 '210 021 102',
 '012 120 201',
 '102 032 031 321',
 '103 013 123',
 '302 032 312',
 '021 321 013',
 '130 120 320 210',
 '113 310 302 120',
 '1213 1333 2223 0323',
 '2001 3323 2121 3002',
 '2331 3333 1300 2020 1232',
 '1103 0321 4141 1213',
 '3411 3104 2231 0143 2312 2023 3243',
 '20420 24430 41123 43001',
 '31231 12313 14213',
 '12020 11340 20041 13223',
 '01201 12120 31030 14412 13114',
 '20303 13121 43301 23042 23413 13111',
 '44511 23520 41311 14111',
];
function generate(cfg){
 const {n,colors,duplicates}=cfg;
 for(let attempt=0;attempt<=10;attempt++){
  const pool=shuffle(range(0,colors-1)),secret=pool.slice(0,n);
  if(duplicates){
   secret[n-1]=secret[0];
   if(n===5&&cfg.st>=4)secret[n-2]=secret[1]
  }
  const preset=attempt===10?backup[cfg.lv-1].split(' ').map(row=>[...row].map(Number)):null;
  const t=clues({...cfg,secret:preset?preset.shift():shuffle(secret)},preset);
  if(!t)continue;
  const answers=solve(t);
  if(answers.length===1&&answers[0].join()===t.secret.join()&&t.given.every(r=>matches(t,r,t.secret)))
   return {...t,work:Array(n).fill(-1),trials:[],offset:0,color:pick(pool)}
 }
 throw Error('いろあての手がかりを確認してください')
}
// モックの1000×720座標を共通ヘッダー下に収める。部屋のプレビューでも塗りのIDを区別する。
const at=g,rot=(a,art)=>g(0,0,art,1,a),glint=spark;
const star=(x,y,r,c='#ffdf43',s='#efa52c',t=3)=>g(x,y,path(starShape(r),c,s,t));
const frame=art=>g(60,56,art,1.06);
const button=(a,i,label,art)=>action('master-'+a+'-'+i,art,label);
const hit=(w,h=w)=>box(-w/2,-h/2,w,h,0,'transparent');
const grad = (id,top,bottom) => `<linearGradient id="master-${id}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;
const defs=()=>`<defs>${paints}</defs>`;
const background=()=>defs()+frame(sky());

const hues=[
  ['#ffa190','#f74566','#ca2956','あか'],
  ['#89e6ff','#3195f1','#2b61c7','あお'],
  ['#fff68a','#ffbc1f','#ed8916','きいろ'],
  ['#99f6b2','#27c88c','#119674','みどり'],
  ['#c3b3ff','#9554d9','#6234a6','むらさき'],
  ['#ffcf88','#ff8627','#cb501b','だいだい'],
  ['#bda8ff','#8563d5','#6046ab','？']
];
const paints=grad('dusk','#c6befb','#ffe5fa')+grad('frame','#ac94ed','#9173da')+
  grad('work','#fffdf5','#fff0c3')+grad('gold','#fff575','#ffb700')+grad('pearl','#fff','#e9e7f7')+
  hues.map(([top,low],i)=>`<radialGradient id="master-h${i}" cx=".36" cy=".22" r=".76">
     <stop stop-color="${top}"/><stop offset=".77" stop-color="${low}"/><stop offset="1" stop-color="${hues[i][2]}"/>
   </radialGradient>`).join('');
function sky(){
  const cloud=path('M-182 52 Q-164 -12 -105 6 C-100 -112 28 -123 44 -40 Q108 -77 136 0 Q192 -19 208 56Z','#fff8ff');
  return box(-1200,-50,3400,850,0,'url(#master-dusk)')+
    path('M111 34A64 64 0 1 0 175 119 Q85 143 111 34Z','#fff4b3','#fffbdf',5)+
    at(109,174,rot(-14,star(0,0,23,'#ffd651','#fff9d2')))+
    repeat(48,i=>glint((i*337+29)%1190-100,19+(i*87)%672,5+i%6*2,i%2?'#fffbea':'#ffffffa3'))+
    at(37,405,rot(-16,star(0,0,58,'#ffffff5e','#fffaff',4)))+
    at(911,228,rot(14,star(0,0,43,'#ffec97','#fffae2',4)))+
    at(968,297,star(0,0,18,'#ffc5df','#fff5fb'))+
    `<g opacity=".58">${at(974,495,cloud,1.23)+at(14,529,cloud)}</g>`+
    at(120,639,cloud,1.46)+at(942,593,cloud,1.26)+
    path('M-1200 650H-25 Q89 580 250 653 H800 Q900 618 1005 619 H2200V1120H-1200Z','#fff8ff');
}
function ball(i,r){
  const mark=[
    dot(0,3,17,'none','white',9),
    at(0,3,star(0,0,24,'white','white',4)),
    rot(-32,path('M-14 -10L-14 19 M0 -20V24 M14 -16V14','none','white',7.5)),
    repeat(4,j=>at(0,3,rot(90*j,dot(0,13,10,'white'))))+dot(0,3,5,'#27c88c'),
    path('M-19 17L0 -17 19 17Z','none','white',8),
    path('M-21 3H21M0 -18V24','none','white',10),
    path('M-16 -10 C-16 -32 20 -32 17 -12 C16 -2 0 -3 0 8','none','white',10)+dot(0,26,6,'white')
  ][i];
  return at(0,0,dot(0,0,47,`url(#master-h${i})`,hues[i][2],4)+
    path('M-37 -16 Q-30 -34 -12 -37','none','#ffffffc7',6)+dot(1,-39,3,'#ffffffbb')+
    path('M-26 31 Q0 46 28 29','none','#ffffff35',3)+mark,r/49);
}
function hint(kind){
  if(!kind) return dot(0,1,13,'#d0c2ef','#b9a9de',2);
  const gold=kind==='gold';
  return dot(0,2,16,'#c1abe6')+dot(0,-1,16,gold?'url(#master-gold)':'url(#master-pearl)',gold?'#e59a12':'#a08ac8',3)+
    path('M-9 -6Q-7 -10 -3 -11','none','white',4.5);
}
function draw(t){
  const {n,work,offset,last,reverse}=t, trials=t.given.concat(t.trials);
  if(reverse){
   const {reference,answer,options}=reverse;
   const sample=at(500,111,keyCap(0,0,725,140,repeat(n,i=>at((i-2)*121,0,ball(reference[i],52)))));
   const row=at(500,268,keyCap(0,0,750,122,
    repeat(n,i=>at(-128+(i-2)*92,0,ball(6,37))+at(235+(i-2)*46,0,hint(i<answer.gold?'gold':i<answer.gold+answer.white?'white':'')))));
   return frame(sample+row+options.map((a,j)=>button('reverse',j,'まるに あう ならび',
    keyCap(500,510+(j-(options.length-1)/2)*121,638,102,
     repeat(n,i=>at((i-2)*110,0,ball(a[i],41))),t.hint===j))).join(''))
  }
  const revealed=locked, col=(i,step)=>step*(i-(n-1)/2), w=538+(n-2)*75;
  const lid=at(500,83,box(-w/2,-62,w,131,61,'#8760c4','#6b4daa',5)+
    box(-w/2,-65,w,122,60,'url(#master-work)','#eea92c',5)+
    box(-w/2+7,-59,w-14,109,55,'none','white',4)+
    [-1,1].map(s=>at(s*(w/2-70),-4,rot(s*13,star(0,0,29,'#ffda47','#f1ad28',4)+glint(-8,-5,7)))).join('')+
    group('shine',repeat(n,i=>at(col(i,118),-4,
      dot(0,1,52,'#e9ba68')+ball(revealed?t.secret[i]:6,49)))));
  const panel=box(500-w/2,165,w,288,37,'url(#master-frame)','#7955bf',5)+
    box(506-w/2,171,w-12,274,31,'none','#cabaed',3);
  const left=500-w/2+15, hW=88+(n-2)*23, x=500-hW*.8, hx=500+w/2-40-hW*.77;
  const visible=Math.min(6,Math.max(3,trials.length)),height=264/visible;
  const rows=repeat(visible,k=>{
    const id=Math.max(0,trials.length-visible-offset)+k,trial=trials[id];
    const pegs=repeat(n,i=>at(hx+col(i,43),0,
      hint(!trial?'':i<trial.gold?'gold':i<trial.gold+trial.white?'white':'')));
    const row=box(left,-height*.44,w-30,height*.88,16,t.totals&&id===0?'#fff6ba':trial?'#fffaff':'#eee7ff','#8563c5',2.5)+
      line(`M${hx-hW*.76} ${-height*.29}v${height*.58}`,'#d4c0ef',4)+
      repeat(n,i=>at(x+col(i,83),0,trial?
        (trial.mark?.includes(i)?dot(0,0,38,'#fff594','#ffbd11',5):'')+ball(trial.guess[i],33):
        dot(0,0,30,'#e1d6f7','#d3c3f2',3),height/88))+pegs;
    const select=t.redundant!=null&&id>=t.given.length-2;
    return at(0,177+height*(k+.5),select?button('skip',id,'なくても よい ヒント',
      group(t.hint===id?'zuRetry':'',row+at(500-w/2-33,0,dot(0,0,28,'#fff0f5','#df6281',4)+
      line('M-10 -10L10 10M-10 10L10 -10','#df6281',7)))):row)
  });
  const arrows=[-1,1].map(s=>{
    if(s<0?offset===0:offset+visible>=trials.length) return '';
    return at(550+w/2,309-s*47,button('page',s+1,s>0?'まえ':'つぎ',hit(82)+
      group('piece',dot(0,0,34,'#9878d5','white',4)+rot(s>0?0:180,path('M-14 6 L0 -8 14 6','none','white',8)))));
  }).join('');
  const full=!work.includes(-1);
  const workArea=at(500,526,
    box(-w/2,-55,w,117,50,'#e59c4a','#ce8045',4)+box(-w/2,-59,w,113,50,'url(#master-work)','#eeae49',4)+
    repeat(n,i=>at(-63+col(i,109),-3,button('slot',i,`ばしょ ${i+1}`,hit(103)+
      dot(0,0,47,'#ebc887','#fffdf0',4)+dot(0,3,42,'#fffaf2')+
      (work[i]<0?'':group(i===last?'ronriIn':'piece',ball(work[i],42))))))+
    at(w/2-67,-6,button('submit',0,'けってい',hit(113)+group(full?'breathe':'piece',
      dot(0,5,47,full?'#249e8f':'#c59f75')+
      dot(0,-1,46,full?'#4ed7b3':'#e6ceaa',full?'#219a8f':'#cda776',4)+
      star(0,-2,33,full?'#fff352':'#fff9e6',full?'#ffb11f':'#dab180',4)+glint(-9,-9,7)))));
  const palette=repeat(t.colors,i=>{
    const used=!t.duplicates&&work.includes(i);
    return at(500+(i-(t.colors-1)/2)*151,650,
      button('color',i,hues[i][3],hit(133,120)+oval(0,45,50,10,'#68379d29')+
        `<g opacity="${used?.32:1}">${group('piece',ball(i,56))}</g>`));
  });
  const choices=t.pair?repeat(2,j=>at(500,537+j*113,button('pair',j,'ならべて ためす',
    keyCap(0,0,660,90,repeat(n,i=>at(col(i,105),0,ball(t.pair[j][i],37))))))):'';
  const total=t.totals?at(405,512,hint('gold')+at(90,0,hint('white'))+
    line('M34 0h22 M45 -11v22 M125 -6h27 M125 6h27','#764ba9',6)+question(190,0,.7,'#764ba9'))+
    t.totals.map((v,j)=>button('total',j,v+'こ',keyCap(223+j*277,636,251,113,
      repeat(v,i=>dot((i-(v-1)/2)*43,0,16,'#996de6')),j===t.hint))).join(''):'';
  const guess=t.redundant!=null?at(500,565,question(0,0,1.2,'#845ac0')):choices||total||workArea+palette;
  return frame(panel+rows+arrows+lid+guess)
}
function answer(a,i){
 if(locked)return;
 state.session.touched=true;q.hint=null;q.last=-1;
 if(a==='reverse'){
  if(!matches(q,q.reverse.answer,q.reverse.options[i]))return wrong(i);
  delete q.reverse
 }else if(a==='page')q.offset+=i-1;
 else if(a==='skip'){
  if(q.redundant!==i)return wrong(i);
  delete q.redundant
 }else if(a==='total'){
  if(q.totals[i]!==q.n)return wrong(i);
  delete q.totals
 }else if(a==='slot')q.work[i]=-1;
 else if(a==='color'){
  const next=q.work.indexOf(-1);
  if(next<0||!q.duplicates&&q.work.includes(i))return;
  q.work[next]=i;q.last=next
 }else if(a==='pair'||a==='submit'){
  if(a==='pair'){q.work=q.pair[i];delete q.pair}
  if(q.work.includes(-1))return;
  const result=score(q.work,q.secret,q.whiteOn);
  if(result.gold===q.n)return win();
  q.trials.push({guess:q.work.slice(),...result});q.offset=0;q.work.fill(-1);
  return wrong('submit')
 }
 nextMove()
}
function preview(){
 return defs()+at(0,209,box(-181,-124,362,248,35,'url(#master-frame)','#7457bb',5)+
  repeat(3,i=>at((i-1)*104,-57,ball(6,43))+at((i-1)*104,49,ball(i,46)))+
  at(-22,105,hint('gold'))+at(22,105,hint('white')))
}
function bridge(t){
 // 正解の行は trials に移らず、二択で決めたときも work に残る。
 if(!t?.n||!Array.isArray(t.work)||t.work.length!==t.n||!t.work.every(v=>v>=0&&v<6&&hues[v]))return '';
 const {n,work}=t,w=538+(n-2)*75;
 const row=box(-w/2,-55,w,117,50,'#e59c4a','#ce8045',4)+box(-w/2,-59,w,113,50,'url(#master-work)','#eeae49',4)+
  work.map((v,i)=>at(-63+(i-(n-1)/2)*109,-3,
   dot(0,0,47,'#ebc887','#fffdf0',4)+dot(0,3,42,'#fffaf2')+
   group('bridgePop',ball(v,42),`style="--delay:${i*165}ms"`))).join('');
 const light=at(w/2-67,-6,dot(0,5,47,'#249e8f')+dot(0,-1,46,'#4ed7b3','#219a8f',4)+
  star(0,-2,33,'#fff352','#ffb11f',4)+glint(-9,-9,7)+
  group('bridgeFlash',star(0,-2,43,'#fffba1','#ffb11f',4)+glint(-11,-11,13)));
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+defs()+frame(at(500,526,row+light)))
}
registerType('master',{
 title:'いろあて',name:'色当て',field:'#d7c9ff',bar:'#8255bd',background,preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('master-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,i)=>i,describe:t=>({part:'gem',number:t.n,color:t.color})
});
