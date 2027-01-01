import {registerType, legacyLevel, seq, repeat, range, pick, shuffle, sum, g as at, group, paint,
  path, line, rect, dot, oval, words, action, q, locked, nextMove, wrong, win} from '../core.js';

const spec=(lv,st)=>({lv,st,legacy:legacyLevel(lv)});
const frame=art=>at(60,56,art,1.06);
const button=(key,i,label,art,attrs='')=>action('groups-'+key+'-'+i,art,label,attrs);
const rotate=(angle,art)=>at(0,0,art,1,angle);
const grad = (name,a,b) => `<linearGradient id="groups-${name}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const num = (x,y,value,size,f,s=f,w=1.8) =>
  `<text font-family="Arial Rounded MT Bold,Arial,sans-serif" x="${x}" y="${y+size*.345}" font-size="${size}" ${paint(f,s,w)}>${value}</text>`;

function cards(t,y=590) {
  return t.choices.map((v,i)=>{
    const tile = rect(-91,-64,182,153,32,'#47426122')+
      rect(-91,-73,182,151,32,'#b6dce8','#47658a',5)+
      rect(-91,-77,182,143,32,locked&&v===t.answer?'#fff599':'#fffdf6','#47658a',5)+
      rect(-81,-67,162,123,24,'none','#e2eff1',4)+
      num(0,-6,v,String(v).length>3?58:Number.isInteger(v)?78:65,'#374f77','#374f77',2.8);
    return at(500+(i-1)*244,y,button('choose',i,v,group(t.hint===i?'zuRetry':'',tile)));
  }).join('');
}

const defs=()=>'<defs>'+grad('sky','#acebfa','#fffcce')+
  grad('berry','#ff6576','#ef294b')+grad('leaves','#a3df60','#54b64a')+
  grad('wicker','#ffd987','#e89545')+grad('sack','#ff9e92','#fa6676')+
  `<pattern id="groups-gingham" width="92" height="92" patternUnits="userSpaceOnUse">
     ${rect(0,0,92,92,0,'#fff7df')+rect(0,0,46,92,0,'#ff8c9445')+rect(0,0,92,46,0,'#ff8c9445')}
   </pattern>`+'</defs>';
function orchard() {
  const hedge = path('M-1100 150 H-99 Q-14 25 81 152 Q164 94 239 182 Q302 106 383 185 Q484 95 557 178 Q617 112 699 164 Q763 63 855 142 Q957 5 1062 139 H2100 V333 H-1100Z','#abe183');
  const fence = rect(-1100,211,3200,26,4,'#fff1ce')+
    repeat(40,i=>at(i*82-1140,171,path('M-25 117 V21 L-6 3 Q0 -2 6 3 L25 21 V117Z','#fffcdf')));
  return rect(-1300,-200,3600,700,0,'url(#groups-sky)')+
    [[76,61,.78],[377,99,.57],[788,62,1],[1016,129,.51]].map(([x,y,k])=>
      at(x,y,path('M-94 21 C-114 -10 -80 -37 -55 -23 Q-9 -92 36 -26 Q68 -44 77 -12 C117 -17 120 31 89 31 H-79Z','#fffefa'),k)).join('')+
    hedge+fence+rect(-1100,271,3200,700,0,'#f99b91')+
    rect(-1100,277,3200,700,0,'url(#groups-gingham)');
}
const background=()=>defs()+frame(orchard());

function berry(x,y,k=1,angle=0) {
  const body = path('M0 -37 C-49 -62 -71 -4 -37 34 Q0 83 37 34 C71 -4 49 -62 0 -37Z','url(#groups-berry)','#b92942',4.5);
  const seeds = [[-28,-1],[-8,-9],[13,-10],[31,-1],[-17,16],[5,10],[22,20],[-2,33]].map(([u,v])=>
    oval(u,v,3.3,5.2,'#ffe08a','#e93c4d',1)).join('');
  const leaves = path('M-5 -44 Q-13 -66 -30 -65 Q-31 -54 -22 -48 Q-45 -47 -48 -34 Q-28 -29 -14 -37 Q-15 -27 -2 -18 Q9 -25 12 -37 Q31 -27 46 -35 Q41 -49 21 -48 Q29 -56 26 -65 Q8 -63 3 -45Z','url(#groups-leaves)','#388547',4);
  return at(x,y,rotate(angle,body+seeds+path('M-36 -15 Q-34 -23 -26 -24','none','#ffafb3',6)+leaves),k);
}
function basket(size) {
  const handle = 'M-128 33 Q-144 -171 0 -171 Q144 -171 128 33';
  const back = path(handle,'none','#ad6536',24)+path(handle,'none','#ffca73',15)+
    path('M-101 -110 Q-80 -148 -45 -155','none','#fff0ab',5)+
    oval(0,43,145,47,'#a56038','#96502d',5);
  const fruit = size===2 ? berry(-60,-5,.97,-9)+berry(60,-5,.97,9) : size>=5 ?
    repeat(size,i=>berry(((i%3)-1)*82+(i>=3&&size===5?41:0),i<3?-67:19,.72)) : size===3 ?
    berry(0,-68,.97,1)+berry(-65,18,1.02,-12)+berry(65,18,1.02,12) :
    berry(-62,-67,.9,-8)+berry(62,-67,.9,8)+berry(-62,25,.96,-12)+berry(62,25,.96,12);
  const weave = path('M-139 60 L-119 142 Q-117 166 -87 169 Q0 177 87 169 Q117 166 119 142 L139 60Z','url(#groups-wicker)','#9c542c',5)+
    path('M-122 106 Q0 124 122 106 M-114 135 Q0 153 114 135','none','#cc7c39',6)+
    repeat(7,i=>at((i-3)*32,119,rotate((i-3)*3.5,
      rect(-7,-34,14,74,6,'#df8c42')+rect(-5,-34,10,70,5,'#ffd37e'))))+
    path('M-103 147 Q0 160 103 147','none','#efad51',6);
  const rim = path('M-147 55 Q-147 44 -132 45 Q0 69 132 45 Q147 44 147 55 V75 Q147 83 136 85 Q0 111 -136 85 Q-147 83 -147 75Z','#ffce76','#9c542c',5)+
    path('M-133 56 Q0 80 133 56','none','#fff3b1',6);
  const bow = path('M0 3 L-18 44 -26 33 -43 37 -23 0 M0 3 L18 44 26 33 43 37 23 0','#dd4762','#a42d4c',3)+
    path('M0 -8 Q-47 -45 -49 -10 Q-57 35 0 9 Q57 35 49 -10 Q47 -45 0 -8Z','#ff7b91','#ac3550',4)+
    path('M-24 -6 L-11 -1 M24 -6 L11 -1','none','#de4866',5)+
    rect(-13,-14,26,29,9,'#ff90a6','#b93554',4);
  return back+fruit+weave+rim+at(0,91,bow);
}
function sack(size) {
  return path('M-53 -102 L-91 -159 Q-97 -179 -72 -173 Q-53 -185 -28 -171 Q-1 -189 24 -168 Q51 -180 69 -165 Q94 -170 84 -149 L46 -102Z','#ff9f90','#bd4357',6)+
    path('M-40 -152 L-22 -115 M30 -151 L15 -110','none','#dc5261',8)+
    path('M-46 -93 C-73 -57 -146 6 -139 98 Q-136 174 -36 169 H36 Q136 174 139 98 C146 6 73 -57 46 -93Z','url(#groups-sack)','#bb4153',6)+
    path('M-98 17 Q-111 40 -112 61 M-79 -12 L-85 -4','none','#ffc4ad',10)+
    path('M-25 -96 L-52 -58 M22 -99 L47 -62','none','#de596a',8)+
    rect(-64,-119,129,28,12,'#ffda63','#b6632c',5)+
    path('M-54 -110 H53','none','#fff8bc',5)+
    dot(0,50,81,'#fff7df','#d9485b',5)+
    '<circle cx="0" cy="50" r="70" fill="none" stroke="#ffa39a" stroke-dasharray="8 10" stroke-width="4"/>'+
    num(0,50,size,100,'#aa354a');
}

// ひと袋の個数と袋の個数を別々に保持。配列では空きと目隠しを区別する。
const arrayLevels=[4,9,11,13,14,16,18];
function candidate({lv,st},fixed=false){
  const choose=a=>fixed?a[0]:pick(a),mix=a=>fixed?a:shuffle(a);
  let n=st+1,size=choose([2,3]),loose=0,grid=null,second=0,target=0,options;
  if(lv===2||lv===5||lv===6)size=choose([3,4]);
  if(lv===3||lv===8)loose=choose(range(1,size-1));
  if(lv===7||lv===8||lv===15){
    size=choose([3,4,5,6]);loose=lv===7?0:choose(range(1,size-1))
  }
  if(lv===10){size=3;second=choose([1,2,3]);n+=1}
  if(lv===12){size=choose([3,4,5]);target=choose([2,3,4].filter(v=>v!==size))}
  if(lv===17){size=5;n=2+st;loose=choose([0,1,2,3,4])}
  if(lv===19){size=choose([3,4,5]);n=1+st;loose=choose([0,1,2])}
  if(lv===20){
    const small=choose([2,3,4]);options=[small,small+1,small+2];
    const pool=range(6+st*4,15+st*4).filter(v=>{
      const rests=options.map(k=>v%k);
      return rests.filter(r=>r===Math.min(...rests)).length===1
    });
    const total=choose(pool);
    size=choose([4,5,6]);n=Math.floor(total/size);loose=total%size
  }
  if(arrayLevels.includes(lv)){
    const w=lv===4?2+st:3+st,h=choose(lv===4?[2,3]:[3,4,5]);
    const missing=[];
    if([13,16,18].includes(lv)){
      const cut=choose(range(1,Math.min(w-2,st+1)));
      missing.push(...range(w*h-cut,w*h-1));
      if(lv===18)missing.push(...range(w, w+choose([0,1])))
    }
    const hidden=lv===4?[]:mix(range(0,w*h-1).filter(i=>i>w&&i%w&&!missing.includes(i))).slice(0,st+1);
    grid={w,h,missing,hidden};size=w;n=h
  }
  const packs=seq(n+second,i=>({size:i<n?size:4,closed:lv===5?i>0:lv>=6}));
  const total=grid?grid.w*grid.h-grid.missing.length:sum(packs.map(b=>b.size))+loose;
  let answer=total;
  if(lv===12)answer=Math.floor(total/target);
  if(lv===15)answer=n;
  if(lv===19)answer=total+n;
  if(lv===20)answer=options.reduce((a,b)=>total%a<=total%b?a:b);
  const gap=lv<11&&st<=2?size:2;
  const near=mix([-1,1,-gap,gap].map(d=>answer+d).filter(v=>v>0));
  const choices=mix(options||[answer,...near.slice(0,2)]);
  return {lv,grid,packs,loose,total,size,target,answer,choices,turned:false,packed:0}
}
function unique(t){
  const {grid,packs,loose,lv,choices,total,target,size}=t;
  let count=loose;
  if(grid){
    const {w,h,missing,hidden}=grid;
    if(lv>=5&&!hidden.length||new Set([...missing,...hidden]).size!==missing.length+hidden.length)return false;
    count=range(0,w*h-1).filter(i=>!missing.includes(i)).length
  }else{
    if(lv>=5&&!packs.some(b=>b.closed))return false;
    for(const b of packs)count+=b.size
  }
  if(count!==total||new Set(choices).size!==3||choices.some(x=>x<1))return false;
  const valid=x=>{
    if(lv===12)return x*target<=total&&total<(x+1)*target;
    if(lv===15)return x*size+loose===total;
    if(lv===19)return x===loose+sum(packs.map(b=>b.size+1));
    if(lv===20)return choices.every(k=>total%x<=total%k);
    return x===count
  };
  const matches=(lv===20?choices:range(1,50)).filter(valid);
  return matches.length===1&&matches[0]===t.answer&&choices.includes(t.answer)
}
function generate(cfg){
  for(let i=0;i<=12;i++){
    const t=candidate(cfg,i===12);
    if(unique(t))return t
  }
  throw Error('groups: 一意な個数なし')
}

function arrayArt(t){
  const {w,h,hidden,missing}=t.grid,turned=t.turned,split=t.lv===14;
  const cols=turned?h:w,rows=turned?w:h,d=Math.min(121,367/rows,815/cols);
  let art=rect(-cols*d/2-26,-rows*d/2-17,cols*d+52,rows*d+34,32,'#fffdf1','#d89768',5);
  art+=repeat(w*h,i=>{
    const c=i%w,r=Math.floor(i/w),x=turned?h-1-r:c,y=turned?c:r;
    const part=split&&c<w/2;
    const cell=rect(-56,-56,112,112,13,part?'#ffefd4':'#e5f8f5',part?'#f3c480':'#b4dad3',3);
    const blank=line('M-21 -21L21 21M-21 21L21 -21','#d39e8c',9);
    const cover=rect(-54,-54,108,108,14,'#80c7e2','#4285ac',4)+
      line('M-38 -39H38M-38 39H38','#e2faff',4,'stroke-dasharray="9 8"');
    const fruit=missing.includes(i)?blank:hidden.includes(i)?cover:berry(0,3,.8);
    return at((x-(cols-1)/2)*d+(split?(part?-7:7):0),(y-(rows-1)/2)*d,cell+fruit,d/120)
  });
  return at(500,265,group(turned?'beat':'',art))
}
const prompts={9:'あおい ふたの したにも 1こずつ',11:'まわすと ぜんぶで？',12:'つめかえて いっぱいに なるのは なんふくろ？',
  13:'× は からっぽ　ふたの したは 1こ',14:'ふたつ あわせて？',15:'ふくろは いくつ？',16:'まわすと いくつ？　× は からっぽ',
  17:'ふたふくろで 10　ぜんぶで？',18:'× は からっぽ　ふたの したは 1こ',
  19:'どの ふくろにも 1こずつ たすと？',20:'なんこずつなら あまりが いちばん すくない？'};
function bundles(t){
  const {lv,packs,loose}=t;
  const bundleList=lv===15?[packs[0]]:packs;
  const compact=lv===12||lv===15||lv===20;
  const slot=(loose?810:966)/bundleList.length;
  const k=Math.min(compact?.67:1.03,(slot-8)/310);
  const cy=compact?202:267;
  let art=bundleList.map(({size,closed},i)=>{
    const x=17+slot*(i+.5);
    const loosePair=repeat(size,j=>berry((j-(size-1)/2)*101,0,.83));
    const shape=lv===1&&i>=t.packed?rect(-148,-91,296,188,47,'#fffdf0','#d99a4a',6)+loosePair:
      oval(0,163,143,22,'#b15d4636')+(closed?sack(size):basket(size));
    return at(x,cy,shape,k)
  }).join('');
  if(lv===17)art+=repeat(Math.floor(packs.length/2),i=>{
    const x=17+slot*(2*i+1);
    return at(x,cy+183*k,line('M'+(-slot*.77)+' 0v17h'+(slot*1.54)+'v-17','#a45254',6)+
      num(0,42,10,32,'#a45254'))
  });
  const dy=Math.min(115,(compact?224:315)/Math.max(1,loose));
  art+=repeat(loose,i=>at(906,cy+(i-(loose-1)/2)*dy,oval(0,68,55,11,'#ac563333')+
    berry(0,0,.94,i%2?12:-12),dy/122));
  if(lv===12)art+=at(500,404,rect(-233,-72,466,145,35,'#fffdf0','#da9161',5)+
    words(-149,0,'→',60)+at(-30,0,sack(t.target),.37)+words(112,0,'？',58));
  if(lv===15)art+=at(575,220,rect(-50,-46,100,92,30,'#fffff5')+words(0,0,'？',54))+at(500,408,rect(-241,-60,482,120,45,'#fffdf0','#da9161',5)+
    berry(-111,0,.7)+num(0,0,t.total,58,'#aa354a')+words(116,0,'こ',33));
  if(lv===20)art+=at(500,407,rect(-250,-50,500,100,38,'#fffdf0','#da9161',5)+
    berry(-137,0,.64)+num(-60,0,t.total,48,'#aa354a')+words(25,0,'→',37)+at(133,0,sack('?'),.26));
  return art
}
function draw(t){
  let art=t.grid?arrayArt(t):bundles(t);
  if(prompts[t.lv])art+=rect(100,5,800,60,30,'#fffff4ed')+words(500,35,prompts[t.lv],30);
  const packing=t.lv===1&&t.packed<t.packs.length,rotate=[11,16].includes(t.lv)&&!t.turned;
  if(packing||rotate){
    const face=rect(-135,-66,270,144,33,'#3e91a6','#29738b',5)+rect(-135,-75,270,140,33,'#fffdf4','#29738b',5);
    const icon=packing?at(0,-4,basket(t.size),.34):line('M-36 5A38 38 0 1 1 36 4m-24 -17L36 6 56 -20','#41afa8',13);
    art+=at(500,590,button(packing?'pack':'turn',0,packing?'かごに いれる':'まわす',face+icon))
  }else art+=cards(t);
  return frame(art)
}
function answer(key,i){
  if(key==='pack'&&q.lv===1&&q.packed<q.packs.length){q.packed++;return nextMove()}
  if(key==='turn'){q.turned=true;return nextMove()}
  if(key==='choose')return q.choices[i]===q.answer?win():wrong(i)
}
function preview(){
  return defs()+at(-56,195,basket(3),.74)+at(90,275,sack(3),.54)
}
function bridge(t){
  if(!t)return '';
  const {lv,grid,packs,loose,turned}=t;
  const star=rect(-41,-41,82,82,0,'#ed8627',null,0,'class="bridgeStar"')+
    rect(-34,-34,68,68,0,'#ffdf38',null,0,'class="bridgeStar"')+dot(-7,-6,5,'#fff8bc');
  const flash=(i,n)=>group('bridgeFlash',star,`style="--delay:${Math.round(530+370*i/Math.max(1,n-1))}ms"`);
  let art='';
  if(grid){
    if(!grid.w||!grid.h||![grid.hidden,grid.missing].every(Array.isArray))return '';
    const cols=turned?grid.h:grid.w,rows=turned?grid.w:grid.h,d=Math.min(121,367/rows,815/cols);
    art=arrayArt(t).replace('class="beat"','class=""')+
      repeat(rows,i=>at(500+cols*d/2+26,265+(i-(rows-1)/2)*d,flash(i,rows),Math.min(1,d/86)))
  }else{
    if(!Array.isArray(packs)||!packs.length||!packs.every(p=>p?.size>0)||!Number.isInteger(loose))return '';
    const list=lv===15?[packs[0]]:packs,compact=lv===12||lv===15||lv===20;
    const slot=(loose?810:966)/list.length,k=Math.min(compact?.67:1.03,(slot-8)/310),cy=compact?202:267;
    art=list.map(({size,closed},i)=>{
      // 袋の数字の代わりに、同じ数のいちごをラベルの中に収める。
      const label=repeat(size,j=>{
        const n=Math.min(3,size-3*Math.floor(j/3));
        return berry(42*(j%3-(n-1)/2),50+(size<=3?0:j<3?-22:22),.36)
      });
      const shape=lv===1&&i>=t.packed?rect(-148,-91,296,188,47,'#fffdf0','#d99a4a',6)+
        repeat(size,j=>berry((j-(size-1)/2)*101,0,.83)):
        oval(0,163,143,22,'#b15d4636')+(closed?sack(size).replace(/<text\b[^>]*>[^<]*<\/text>/,label):basket(size));
      return at(17+slot*(i+.5),cy,shape+at(101,-136,flash(i,list.length)),k)
    }).join('');
    const dy=Math.min(115,(compact?224:315)/Math.max(1,loose));
    art+=repeat(loose,i=>at(906,cy+(i-(loose-1)/2)*dy,oval(0,68,55,11,'#ac563333')+
      berry(0,0,.94,i%2?12:-12),dy/122))
  }
  // berry の位置・回転を含む二重の g ごと包み、かごの縁との重なりを保つ。
  const fruit=/<g [^>]*><g [^>]*><path [^>]*fill="url\(#groups-berry\)".*?<\/g><\/g>/g;
  const count=art.match(fruit)?.length||0,gap=Math.min(150,760/Math.max(1,count-1));
  let index=0;
  art=art.replace(fruit,picture=>group('bridgeHop',picture,`style="--hop:-18px;--delay:${Math.round(index++*gap)}ms"`));
  return group('bridgeTrack',rect(0,0,1180,820,0,'#ffefacc4')+defs()+frame(art))
}
registerType('groups',{
  title:'グループかぞえ',name:'グループ数え',field:'#fff1d9',bar:'#f46980',spec,generate,background,preview,draw,bridge,answer,
  action:a=>{if(!a.startsWith('groups-'))return false;const [,key,i]=a.split('-');answer(key,+i);return true},
  hint:(t,i)=>i,describe:t=>({part:'gem',number:t.lv===12||t.lv===15?t.answer:t.lv===20?Math.floor(t.total/t.answer):t.packs.length,
    color:t.total%6,total:t.total,size:t.size,loose:t.loose,position:t.choices.indexOf(t.answer)})
});
