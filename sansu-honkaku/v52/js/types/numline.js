import {registerType, legacyLevel, seq, repeat, range, pick, shuffle, sum, g as at, group, paint,
  path, line, rect, dot, oval, words, action, q, locked, nextMove, wrong, win} from '../core.js';

const spec=(lv,st)=>({lv,st,legacy:legacyLevel(lv)});
const frame=art=>at(60,56,art,1.06);
const button=(key,i,label,art,attrs='')=>action('numline-'+key+'-'+i,art,label,attrs);
const rotate=(angle,art)=>at(0,0,art,1,angle);
const grad = (name,a,b) => `<linearGradient id="numline-${name}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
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

function cloud(x,y,k) {
  return at(x,y,path('M-93 24 C-124 24 -126 -20 -89 -21 Q-68 -68 -26 -46 C0 -112 89 -80 79 -21 C128 -28 130 24 97 24Z','#ffffffd9'),k);
}
function tree(x,y,k) {
  return at(x,y,rect(-10,-110,20,124,7,'#c18e57')+
    path('M0 -155 C-53 -157 -80 -86 -60 -54 Q-42 -26 0 -31 Q66 -26 66 -82 C67 -120 43 -155 0 -155','#70cc80','#58b976',5)+
    oval(-3,-103,57,49,'#96de79')+path('M-35 -119 Q-29 -132 -13 -135','none','#cff09a',10),k);
}
function flower(x,y,k) {
  return at(x,y,path('M0 17 Q-1 33 -28 24 Q-21 42 0 36 Q25 42 31 22 Q9 22 0 32','#54b65f')+
    repeat(6,i=>rotate(i*60,oval(0,-13,8,12,'#fffdf0')))+dot(0,0,10,'#ffc735','#efad25',2),k);
}
function meadow() {
  return rect(-1200,-600,3400,1400,0,'url(#numline-sky)')+
    cloud(156,132,.92)+cloud(847,94,1.15)+cloud(690,211,.55)+
    path('M-1200 270 H-120 C182 143 404 477 691 304 Q940 167 1230 310 H2200 V780 H-1200Z','#b8e589')+
    path('M-1200 370 H-140 C150 431 314 220 604 323 S1010 340 1230 295 H2200 V790 H-1200Z','#96d87e')+
    tree(17,353,1.25)+tree(106,346,.73)+tree(965,348,1.06)+tree(873,356,.64)+
    path('M-1200 408 H-150 Q360 292 843 390 T2200 410 V950 H-1200Z','url(#numline-lawn)')+
    path('M-1200 655 Q41 745 383 620 Q711 540 1160 653 T2200 650 V970 H-1200Z','#9bdd72')+
    repeat(19,i=>at((i*169+4)%1057,534+(71*i)%197,
      path('M-11 -7 L-5 1 M3 0 L9 -11','none','#75c965',5)))+
    flower(47,642,.85)+flower(112,595,.57)+flower(924,615,.86)+flower(985,660,.51)+
    flower(301,691,.5)+flower(725,670,.55);
}
const defs=()=>'<defs>'+grad('sky','#83ddfb','#e0f9ff')+grad('lawn','#bbe882','#a3df77')+
  grad('wood','#ffe7a1','#f8b95e')+grad('cloth','#ff6883','#ed3663')+
  grad('gold','#fff58b','#ffb225')+'</defs>';
const background=()=>defs()+frame(meadow());

function fence(y) {
  const posts = [144,856].map(x => at(x,0,
    oval(0,162,67,14,'#608b4644')+rect(-27,42,54,118,8,'#d49042','#a76332',5)+
    path('M-14 65 V147 M10 75 V130','none','#eeb356',7))).join('');
  const panel = rect(-468,-89,936,199,34,'#d48b40','#a46030',6)+
    rect(-468,-101,936,198,34,'url(#numline-wood)','#ab642c',6)+
    rect(-461,-94,922,181,28,'none','#ffefb0',5)+
    rect(-443,-78,886,155,21,'#fff9de','#df9547',4)+
    path('M-420 -70 H420','none','#ffeab3',5)+
    [-455,455].map(x => dot(x,0,6,'#d99448','#b67536',2)+dot(x-1,-2,2,'#fff3b4')).join('');
  return at(0,y,posts+at(500,0,panel));
}
function flag(x,y,value,k=1,resting=false,dir=x>765?-1:1) {
  const fabric = `<g transform="scale(${dir} 1)">`+
    path('M0 -217 Q45 -241 97 -223 Q142 -208 183 -226 Q191 -230 188 -219 L169 -161 191 -110 Q197 -98 182 -93 Q142 -74 94 -89 Q44 -106 0 -84Z','url(#numline-cloth)','#be2850',6)+
    path('M10 -211 Q50 -229 96 -213 Q146 -197 178 -213','none','#ff9fad',7)+
    '<path d="M12 -102 Q49 -116 94 -101 Q133 -87 175 -102" fill="none" stroke="#ffb2c0" stroke-width="4" stroke-dasharray="8 10"/></g>';
  const pole = rect(-7,-224,14,222,6,'#fff5be','#91552f',4)+
    dot(0,-228,15,'url(#numline-gold)','#ae6c27',4)+dot(-4,-233,4,'white');
  const mark = resting ? '' : dot(0,0,16,'#ff466a','#bf2547',4)+dot(-4,-5,5,'white');
  const art = fabric+pole+num(dir*83,-155,value,String(value).length>1?78:91,'white','#c53159',6)+mark;
  return at(x,y,art,k);
}

// 値をそのまま線上の座標に対応させる。L15 だけは 2 と 5 の目盛りを上下に分ける。
function candidate({lv,st},fixed=false){
  const choose=a=>fixed?a[0]:pick(a), mix=a=>fixed?a:shuffle(a);
  const step=lv===7?2:lv===8?5:lv===19?choose([2,5]):1;
  const n=[0,5,5+st,10,5+st,6+st,6+st,5+st,5+st,8+2*st,20,
    6+2*st,10+2*st,12+2*st,10+2*st,20+5*st,20+6*st,16+6*st,18+6*st,5+st,16+6*st][lv];
  const lo=lv===6?choose(range(st,st+4)):lv===19?choose(range(0,50-n*step)):
    [9,12,16,17,18,20].includes(lv)?choose(range(0,Math.min(9,50-n))):0;
  const hi=lo+n*step,mid=(lo+hi)/2;
  const ticks=seq(n+1,i=>lo+i*step).filter(v=>lv!==15||v%2===0||v%5===0);
  const inside=ticks.slice(1,-1);
  const place=[1,3,10].includes(lv)||[6,7,8].includes(lv)&&choose([true,false]);
  let answer=choose(inside),refs=[],choices,labels=[lo,hi],visible=ticks;
  if(lv===1||lv===3)labels.push(...mix(inside).slice(0,5-st));
  if(lv===2)labels.push(...mix(inside.filter(x=>x!==answer)).slice(0,4));
  if(lv===5)refs=[answer-1,answer+1];
  if(lv>=6&&lv<=8)labels.push(...inside.filter((v,i)=>i%(st+1)===0&&v!==answer));
  if(lv===9)visible=labels.concat(mix(inside.filter(x=>x!==answer)).slice(0,8-st));
  if(lv===10)labels.push(...[5,10,15,2].slice(0,5-st));
  if(lv===11||lv===14||lv===16)visible=lv===14?[]:labels;
  if(lv===12){labels.push(mid);visible=labels;answer=choose(inside.filter(x=>x!==mid))}
  if(lv===13){
    const delta=choose([1,2]);
    refs=choose([[mid-delta-2,mid+delta,mid+delta+3],[mid+delta+2,mid+delta,mid+delta+4]]);
    if(choose([false,true]))refs=refs.map(v=>2*mid-v);
    answer=refs[1];choices=mix(refs);visible=[lo,hi,mid]
  }
  if(lv===16)answer=mid;
  if(lv===17){
    const d=choose(range(Math.ceil(n/11),n/2-1))*choose([1,-1]);
    refs=[mid-d,mid];answer=mid+d;visible=labels
  }
  if(lv===18){
    const gap=choose(range(Math.ceil(n/11),Math.floor(n/4))),a=choose(range(1,Math.floor(n/5)));
    refs=[lo+a,lo+a+gap,lo+Math.floor(n*.6)];answer=refs[2]+gap;visible=labels
  }
  if(lv===19){
    refs=[ticks[choose([1,2])],ticks[n-choose([1,2])]];labels=[];answer=hi
  }
  if(lv===20){
    const distance=n>36?5:3;
    const offsets=choose([[-distance,0,distance],[0,distance,2*distance+1],[-2*distance-1,-distance,0]]);
    answer=choose(inside.filter(v=>(v-lo)%2&&v+offsets[0]>=lo&&v+offsets[2]<=hi));
    refs=offsets.map(d=>answer+d);choices=mix(refs);visible=[lo,hi]
  }
  const targets=lv===10?mix([1,4,7,10,13,16,19]).slice(0,2+Math.floor(st/2)): [answer];
  answer=targets[0];
  const gap=lv===15?1:step;
  if(!choices){
    const nearby=[-1,1,-2,2].map(d=>answer+gap*d).filter(v=>v>=lo&&(lv===19||v<=hi));
    choices=mix([answer,...mix(nearby).slice(0,2)])
  }
  return {lv,lo,hi,step,ticks,visible,labels,refs,targets,answer,choices,place,index:0}
}
function unique(t){
  const {lv,lo,hi,step,refs,targets,choices,ticks}=t;
  const [a,b,c]=refs,mid=(hi+lo)/2;
  if(!ticks.every((v,i)=>v>=lo&&v<=hi&&(!i||v>ticks[i-1])))return false;
  if(t.place)return new Set(targets).size===targets.length&&targets.every(v=>ticks.filter(x=>x===v).length===1);
  // 逆算は見えている2旗と目盛りの間隔から、偶奇は到達可能な数の集合から判定する。
  const valid=v=>{
    if(lv===5)return a<v&&v<b;
    if(lv===13)return refs.includes(v)&&refs.every(x=>Math.abs(v-mid)<=Math.abs(x-mid));
    if(lv===16)return 2*v===lo+hi;
    if(lv===17)return v-b===b-a;
    if(lv===18)return v-c===b-a;
    if(lv===19)return (v-b)*(ticks.indexOf(b)-ticks.indexOf(a))===(b-a)*(ticks.length-1-ticks.indexOf(b));
    if(lv===20)return refs.includes(v)&&(v-lo)%2!==0;
    const i=ticks.indexOf(t.answer);
    return lv===15?v===ticks[i]:(v-lo)*(ticks.length-1)===(hi-lo)*i
  };
  return step>0&&new Set(choices).size===3&&choices.filter(valid).length===1&&
    ticks.filter(valid).length===1&&choices.includes(t.answer)&&valid(t.answer)
}
function generate(cfg){
  for(let i=0;i<=12;i++){
    const t=candidate(cfg,i===12);
    if(unique(t))return t
  }
  throw Error('numline: 一意な目標なし')
}
const prompts={13:'まんなかに いちばん ちかい はたは？',16:'まんなかの かずは？',17:'まんなかから おなじだけ はんたいへ',
  18:'おなじだけ すすむと？',19:'みぎはしの かずは？',20:'ひだりから 2ずつ とぶと とどかないのは？'};
function draw(t){
  const {lv,lo,hi,place,labels,refs,targets,index}=t, y=place?405:284;
  const x=v=>80+840*(v-lo)/(hi-lo),pitch=840/(t.ticks.length-1);
  const label=(v,value)=>num(x(v),y+51,value,Math.min(43,Math.max(32,pitch*.8+7)),'#394867');
  let art=fence(y)+line('M80 '+y+'H920','#43516e',8);
  for(const v of t.visible){
    const edge=v===lo||v===hi,h=edge?26:17;
    const up=lv===15&&v%2!==0?0:h,down=lv===15&&v%5!==0?0:h;
    art+=line('M'+x(v)+' '+(y-up)+'v'+(up+down),lv===15&&v%5===0?'#107f93':'#43516e',edge?8:5)
  }
  art+=labels.map(v=>label(v,v)).join('');
  if(lv===19)art+=label(hi,'?');
  if(lv===15)art+=words(500,110,'↑ 2ずつ　 ↓ 5ずつ',35);
  if(prompts[lv])art+=rect(110,20,780,66,32,'#fffff5dc')+words(500,52,prompts[lv],31);
  const pin=v=>at(x(v),y,line('M0 0V-80','#965531',6)+rect(-32,-116,64,55,15,'#27a5b3','#11738f',4)+num(0,-88,v,33,'white')+dot(0,0,10,'#19a6b0','white',3),1);
  art+=refs.map(pin).join('');
  if(lv===13)art+=dot(500,y,10,'#ffb02c');
  if(lv===17||lv===18){
    const [a,b,c]=refs;
    art+=line('M'+x(a)+' '+(y-19)+' Q'+((x(a)+x(b))/2)+' '+(y-99)+' '+x(b)+' '+(y-19),'#e68a27',6);
    if(c)art+=words(x(c)+50,y-40,'→ ?',31,'#be4d2f')
  }
  if(place){
    if(!locked)art+=flag(418,282,targets[index],1,true);
    art+=targets.slice(0,locked?targets.length:index).map(v=>flag(x(v),y,v,lv===10?.51:1,false,lv===10?1:undefined)).join('');
    if(lv===10)art+=targets.map((v,i)=>dot(500+(i-(targets.length-1)/2)*46,633,14,i<index||locked?'#f24769':'white','#6cb554',4)).join('');
    if(t.hint!=null&&!locked)art+=group('zuRetry',dot(x(t.hint),y,18,'#ff7e63','white',4));
    art+=t.ticks.map((v,i)=>button('put',i,'めもり '+(i+1),
      rect(x(v)-pitch/2,y-90,pitch,185,0,'transparent'))).join('')
  }else{
    if(lv<16&&lv!==13)art+=at(x(t.answer),y,dot(0,0,31,'#ff749542')+dot(0,0,23,'#ff426b','#fff',5)+dot(0,0,20,'none','#b72555',4)+oval(-6,-7,7,5,'#fff4eb'));
    if(locked)art+=flag(x(t.answer),y,t.answer,.68);
    art+=cards(t)
  }
  return frame(art)
}
function answer(key,i){
  if(key==='put'&&q.place){
    if(q.ticks[i]!==q.targets[q.index])return wrong(q.ticks[i]);
    q.hint=null;
    if(q.index+1<q.targets.length){q.index++;return nextMove()}
    return win()
  }
  if(key==='choose'&&!q.place)return q.choices[i]===q.answer?win():wrong(i)
}
function preview(){
  return defs()+at(0,225,at(-500,-405,fence(405)+line('M80 405H920','#43516e',13)+
    repeat(6,i=>line('M'+(80+168*i)+' 370v70','#43516e',12))+num(80,460,0,60,'#394867')+
    num(920,460,5,60,'#394867')+flag(416,405,2,1.46)),.39)
}
function bridge(t){
  if(!t||![t.visible,t.refs,t.targets].every(Array.isArray)||!t.targets.length||!(t.hi>t.lo)||
    !t.targets.every(v=>Number.isFinite(v)&&v>=t.lo&&v<=t.hi)||[17,18].includes(t.lv)&&t.refs.length<2||
    !t.place&&(!Array.isArray(t.choices)||!t.choices.includes(t.answer)||t.targets[0]!==t.answer))return '';
  const {lv,lo,hi,place,targets}=t,y=place?405:284,x=v=>80+840*(v-lo)/(hi-lo);
  const finish=place?targets.at(-1):t.answer,end=x(finish),k=place?lv===10?.51:1:.68;
  let art=fence(y)+line('M80 '+y+'H920','#43516e',8);
  for(const v of t.visible){
    const edge=v===lo||v===hi,h=edge?26:17;
    const up=lv===15&&v%2!==0?0:h,down=lv===15&&v%5!==0?0:h;
    art+=line('M'+x(v)+' '+(y-up)+'v'+(up+down),lv===15&&v%5===0?'#107f93':'#43516e',edge?8:5)
  }
  art+=t.refs.map(v=>at(x(v),y,line('M0 0V-80','#965531',6)+rect(-32,-116,64,55,15,'#27a5b3','#11738f',4)+
    dot(0,0,10,'#19a6b0','white',3))).join('');
  if(lv===13)art+=dot(500,y,10,'#ffb02c');
  if(lv===17||lv===18){
    const [a,b]=t.refs;
    art+=line('M'+x(a)+' '+(y-19)+' Q'+((x(a)+x(b))/2)+' '+(y-99)+' '+x(b)+' '+(y-19),'#e68a27',6)
  }
  // 複数の旗は置いた順を保ち、最後の旗まで赤い印と花を進める。
  const count=Math.max(1,Math.round((end-80)/73));
  art+=repeat(count,i=>at(80+(end-80)*(i+1)/count,y+41,group('bridgePop',flower(0,0,.81),
    `style="--delay:${Math.round(660*(i+1)/count)}ms"`)));
  const mark=place||lv>=16||lv===13?at(0,0,dot(0,0,16,'#ff466a','#bf2547',4)+dot(-4,-5,5,'white'),k):
    dot(0,0,31,'#ff749542')+dot(0,0,23,'#ff426b','#fff',5)+dot(0,0,20,'none','#b72555',4)+oval(-6,-7,7,5,'#fff4eb');
  art+=at(0,y,group('bridgeMark',mark,`style="--from:80px;--to:${end}px"`));
  art+=targets.map((v,i)=>{
    const face=flag(x(v),y,v,k,false,lv===10?1:undefined);
    return i===targets.length-1?group('bridgePop',face,'style="--delay:.64s"'):face
  }).join('');
  if(!place){
    const slot=t.choices.indexOf(t.answer);
    const card=cards({...t,choices:[t.answer],hint:null}).replace(/<g role="button"[^>]*>/,'<g>');
    art+=at(slot*244,0,card+at(256,573,group('bridgePop',flower(0,0,1.62),'style="--delay:.2s"')))
  }
  const dir=lv!==10&&end>765?-1:1;
  const star=rect(-49,-49,98,98,0,'url(#numline-gold)',null,0,'class="bridgeStar"');
  art+=at(end+dir*83*k,y-155*k,group('bridgeFlash',star+dot(-10,-8,6,'#fff9c4')),k);
  return group('bridgeTrack',rect(0,0,1180,820,0,'#ffefacc4')+defs()+frame(art.replace(/<text\b[^>]*>[^<]*<\/text>/g,'')))
}
registerType('numline',{
  title:'かずの せん',name:'数の線',field:'#cbf2ff',bar:'#249fd2',spec,generate,background,preview,draw,bridge,answer,
  action:a=>{if(!a.startsWith('numline-'))return false;const [,key,i]=a.split('-');answer(key,+i);return true},
  hint:(t,i)=>i,describe:t=>({part:'gem',number:t.targets.length,color:t.answer%6,targets:t.targets,lo:t.lo,hi:t.hi})
});
