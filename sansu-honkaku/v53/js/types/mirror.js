import {registerType,seq,many,pick,shuffle,range,q,locked,state,wrong,win,nextMove,action,
 g as at,rect,dot,oval,line,path,group,question} from '../core.js';

// 種モックの絵を共通バー下の 1000×720 座標に置く。
const frame=art=>at(590,56,at(-500,0,art),764/720);
const use=(id,fill,stroke='none',sw=0)=>`<use href="#mirror-${id}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const glint=(x,y,s=1,color='white')=>at(x,y,`<g class="pulse">${use('glint',color)}</g>`,s);
const star=(x,y,s=1)=>at(x,y,use('star','url(#mirror-gold)','#dc8422',4)+path('M-13 -17L-5 -32','none','#fffbc2',6),s);
const grad=(id,...stops)=>`<linearGradient id="mirror-${id}" x2="0" y2="1">${stops.map((c,i)=>`<stop offset="${i/(stops.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
function bearHead(){
  const edge='#8c4e36';
  const pair=fn=>[-1,1].map(s=>fn(s)).join('');
  return pair(s=>dot(s*74,-173,36,'#dfa06c',edge,5)+dot(s*74,-173,21,'#ffbea1','#b96a48',4))+
    path('M-104 -103C-104 -163 -62 -199 0 -199C62 -199 104 -163 104 -103C111 -54 70 -25 0 -25C-70 -25 -111 -54 -104 -103','url(#mirror-fur)',edge,5)+
    path('M-78 -154Q-59 -181 -22 -185','none','#ffdda7',7)+
    pair(s=>oval(s*39,-112,9,14,'#352529')+dot(s*39-2.5,-118,3.8,'white')+oval(s*66,-86,16,9,'#ff9688'))+
    oval(0,-80,37,31,'#ffedc9')+
    path('M-12 -95C-11 -103 11 -103 12 -95Q11 -82 0 -82Q-11 -82 -12 -95','#4c2d26')+
    oval(-4,-96,4,2,'#af7562')+
    path('M0 -84V-78M-14 -77Q-10 -67 0 -78Q10 -67 14 -77','none','#553129',3.6);
}
const defs=`<defs>
<linearGradient id="mirror-gold" x2="0" y2="1"><stop stop-color="#fff78c"/><stop offset=".47" stop-color="#ffdb3b"/><stop offset="1" stop-color="#ffad22"/></linearGradient>
<path id="mirror-star" d="M-7 -42Q0 -56 8 -42L18 -22 40 -19Q56 -17 44 -4L28 11 32 34Q34 50 19 42L0 32 -20 42Q-35 50 -32 34L-28 11 -44 -4Q-56 -17 -40 -19L-18 -22Z"/>
<path id="mirror-glint" d="M0 -21Q3 -3 17 0Q3 3 0 21Q-3 3 -17 0Q-3 -3 0 -21Z"/>
`+grad('fur','#ffce91','#dc8f59')+grad('dawn','#b9c7ff','#ffe2fa')+
  grad('glass','#e9fbff','#a5e0fe')+grad('flag','#ff97a5','#ec4267')+
  grad('leaf','#8ee885','#1db779')+grad('edge','#b196ef','#8266cb')+
  grad('pink','#ffadba','#f95583')+grad('teal','#7aefec','#1abaac');
function sky(){
  const cloud=path('M-220 705Q-175 582 -51 604Q5 519 111 594Q204 552 277 637Q314 621 355 644Q414 563 500 604Q621 566 703 641Q760 582 859 603Q934 532 995 583Q1114 573 1220 690V930H-220Z','white');
  return rect(-700,-300,2400,1300,0,'url(#mirror-dawn)')+
    many(45,i=>dot(-50+(i*271)%1107,(i*149)%675,1.5+i%3,'#ffffff96'))+
    at(0,0,`<g opacity=".68">${cloud}</g>`)+at(0,55,cloud)+
    glint(72,82,1.1)+glint(427,101,.85)+glint(941,596)+glint(48,536,.7)+
    star(127,44,.36)+star(862,628,.4)+star(388,647,.31);
}
function flag(){
  return rect(-38,-42,8,86,4,'#bb8464','#955237',3)+
    path('M-29 -35C-2 -50 13 -24 44 -35L32 -14L44 7C13 18 -2 -9 -29 7Z','url(#mirror-flag)','#bb345a',3)+
    path('M-21 -32Q-12 -36 3 -30','none','#ffc9cf',4)+
    star(-5,-14,.27)+dot(-34,-43,7,'url(#mirror-gold)','#b76a31',2)+
    rect(-47,39,27,7,3,'#ecad66','#a06440',3);
}
function tree(){
  return path('M-6 44V12L-20 -5L-15 -10L-3 0L13 -10L31 0L28 9L6 6V44Z','#b8794d','#905043',4)+
    path('M-26 -8C-45 -11 -45 -34 -28 -37C-22 -55 6 -51 8 -36C29 -28 15 -6 3 -6Z','url(#mirror-leaf)','#198867',4)+
    path('M10 8Q20 -15 43 -6Q44 17 10 8','url(#mirror-leaf)','#198867',4)+
    dot(-24,-25,5,'#ffefad')+dot(-8,-14,6,'#ff8377','#be4d54',2);
}
function icon(t){
  if(!t)return '';
  if(t===3)return rect(-45,-45,90,90,16,'#ffcc40','#d58423',4)+line('M-32 -23Q-32 -34 -20 -34H12','#fff6b2',7);
  if(typeof t==='number'){
    return rect(-45,-45,90,90,16,t===1?'url(#mirror-pink)':'url(#mirror-teal)',t===1?'#c73e6b':'#168a90',4)+
      path('M-34 -23Q-34 -34 -22 -34H12','none','#ffffff85',7);
  }
  return `<g transform="scale(${t.endsWith('L')?-1:1} ${t.includes('Down')?-1:1})">${t.startsWith('flag')?flag():tree()}</g>`;
}
function glass(x,y,w,h,r){
  return rect(x,y+8,w,h,r,'#6454a9')+rect(x,y,w,h,r,'url(#mirror-edge)','#6256b2',5)+
    rect(x+7,y+7,w-14,h-14,r-7,'none','#dacaff',4)+
    rect(x+17,y+17,w-34,h-34,r-13,'url(#mirror-glass)','#6863b1',4)+
    rect(x+24,y+24,w-48,h-48,r-20,'none','#ffffffbb',4);
}
const background=()=>frame(defs+'</defs>'+sky());
function tap(t,id,art,label){
 return action('mirror-'+id,group(t.hint===id?'zuRetry':'',art),label)
}
function handle(act){
 if(!act.startsWith('mirror-'))return false;
 answer(act.slice(7));return true
}
function waving(){
  return oval(0,151,107,15,'#6361b82a')+
    `<g transform="rotate(30 -68 3)">${oval(-68,3,25,55,'url(#mirror-fur)','#8c4e36',5)}</g>`+
    `<g><animateTransform attributeName="transform" type="rotate" values="0 48 -16;-107 48 -16;-88 48 -16;-107 48 -16;0 48 -16" dur="1.9s"/>${path('M34 -20Q53 -55 80 -22L112 38Q130 71 104 87Q84 99 66 72L37 21Z','url(#mirror-fur)','#8c4e36',5)}${oval(93,65,14,16,'#ffc29e')}</g>`+
    [-1,1].map(s=>oval(34*s,110,32,43,'url(#mirror-fur)','#8c4e36',5)).join('')+
    oval(0,35,70,75,'url(#mirror-fur)','#8c4e36',5)+oval(0,55,46,39,'#ffe3bd')+
    path('M-49 -36H49L67 31Q0 49 -67 31Z','url(#mirror-pink)','#b84268',5)+star(0,8,.36)+bearHead();
}

const modes=['leftRight','touch','gap','direction','paint','horizontal','partial','color','offset','large',
 'repair','diagonal','twoMirrors','both','rotation','distance','reverse','which','pairs','intricate'];
function spec(lv,st){
 const axis=lv===6?'y':[12,20].includes(lv)?'diag':'x';
 const w=[st,5,6,4,4,5,4,4,4,6,5,5,4,5,4,6,4,4,5,7][lv-1];
 const h=axis==='diag'?w:lv===1?1:lv===6?3:lv<5?3:lv===10?6:4;
 const count=[0,3,3,4,3,3,6,4,4,9,6,3,3,6,4,3,5,5,3,12][lv-1]+st;
 return {lv,st,axis,w,h,count,mode:modes[lv-1],choice:lv<=4||[15,17,18].includes(lv)}
}
function flip(v){
 return typeof v==='string'?v.slice(0,-1)+(v.endsWith('R')?'L':'R'):v
}
const empty=(w,h)=>seq(h,()=>Array(w).fill(0));
const coord=(t,x,y)=>t.axis==='x'?[t.w-1-x,y]:t.axis==='y'?[x,t.h-1-y]:[y,x];
function reflect(t,src){
 const out=empty(t.w,t.h);
 src.forEach((row,y)=>row.forEach((v,x)=>{
  const [u,w]=coord(t,x,y);
  out[w][u]=t.axis==='x'?flip(v):v
 }));
 return out
}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const positions=grid=>grid.flatMap((r,y)=>r.flatMap((v,x)=>v?[[x,y]]:[]));
function options(t){
 const {source,target,lv,w,h}=t;
 if(lv===18)return shuffle([reflect({...t,axis:'x'},source),reflect({...t,axis:'y'},source)]);
 const choices=[target];
 const add=a=>{if(!choices.some(b=>equal(a,b)))choices.push(a)};
 if(lv===1||lv===4)add(target.map(r=>r.map(flip)));
 if(lv===1)add(target.map(r=>r.map(v=>v.replace(/(L|R)$/, 'Down$1'))));
 if(lv===3)add(target.map(r=>r.slice(1).concat(0)));
 if(lv===15){
  add(seq(h,y=>seq(w,x=>source[h-1-x][y])));
  add(source.slice().reverse().map(r=>r.slice().reverse()))
 }
 add(source);add(source.slice().reverse());
 const near=target.map(r=>r.slice()),[x,y]=pick(positions(near));
 near[y][x]=near[y][x]===1?2:1;add(near);
 return shuffle(choices.slice(0,3))
}
function generate(cfg){
 for(let i=0;i<20;i++){
  const {lv,w,h,st,count}=cfg,source=empty(w,h);
  const t={...cfg,source};
  if(lv===18)t.axis=pick(['x','y']);
  const gap=lv===3?2:lv===16?1+Math.floor(st/2):0;
  const cells=shuffle(seq(w*h,k=>[k%w,Math.floor(k/w)])).filter(([x,y])=>
   x<w-gap&&(t.axis!=='diag'||x<y));
  if(lv===2||gap){
   const contact=cells.findIndex(([x])=>x===w-gap-1);
   cells.unshift(...cells.splice(contact,1))
  }
  const n=lv===20?3:lv>=8||lv<=4?2:1;
  const order=shuffle(range(1,n));
  cells.slice(0,count).forEach(([x,y],k)=>{
   source[y][x]=lv===1||lv===4&&k<2?pick(['flagR','flagL','treeL','treeR']):order[k%n]
  });
  if(lv===1)source[0][0]=pick(['flagR','flagL']);
  if(lv===4)source[cells[1][1]][cells[1][0]]='treeR';
  const target=t.target=reflect(t,source);
  if(equal(source,target)){
   const [x,y]=cells.find(([x,y])=>source[y][x]&&x!==w-1-x)||cells[0];
   if(typeof source[y][x]==='string')source[y][x]=flip(source[y][x]);
   else{
    const [a,b]=cells.slice(count).find(([a,b])=>a!==w-1-a&&!source[b][w-1-a])||cells[count];
    source[b][a]=source[y][x];source[y][x]=0
   }
   t.target=reflect(t,source)
  }
  if(equal(source,t.target)||positions(t.target).length!==count)continue;
  if(t.choice){
   t.choices=options(t);
   if(t.choices.length!==(lv===18?2:3)||new Set(t.choices.map(a=>JSON.stringify(a))).size!==t.choices.length||
    t.choices.filter(a=>equal(a,reflect(t,source))).length!==1)continue;
   return t
  }
  t.palette=range(1,n);t.brush=1;
  t.boards=[source.map(r=>r.slice()),empty(w,h)];
  if(lv===13)t.boards.push(empty(w,h));
  const cellsToFill=shuffle(positions(t.target));
  if([7,11,14].includes(lv)){
   cellsToFill.forEach(([x,y],k)=>{
    if(lv===11||k>=st+1){
     t.boards[1][y][x]=t.target[y][x];
     if(lv===14&&k<st+4)t.boards[0][y][w-1-x]=0
    }
   });
   if(lv===11){
    const [x,y]=cellsToFill[0];t.boards[1][y][x]=3-t.target[y][x]
   }
  }
  if(lv===19)t.pairs=[];
  if(equal(t.target,reflect(t,source))&&positions(t.target).every(([x,y])=>t.palette.includes(t.target[y][x]))&&
   !equal(t.boards[1],t.target))return t
 }
 throw Error('かがみの映りを確認してください')
}
function answer(id){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(q.choice){
  const i=+id.slice(1);
  if(!equal(q.choices[i],q.target))return wrong(id);
  q.selected=i;return win()
 }
 if(id[0]==='b'){q.brush=+id.slice(1);return nextMove()}
 const [k,x,y]=id.split('-').map(Number),goal=k?q.target:q.source,v=goal[y][x];
 if(q.pairs){
  if(k===0){
   if(!v||q.boards[1][y][q.w-1-x])return wrong(id);
   q.from=[x,y];return nextMove()
  }
  if(!q.from||!equal(q.from,coord(q,x,y)))return wrong(id);
  q.pairs.push(q.from);q.from=null
 }else if(v!==q.brush)return wrong(id);
 if(q.boards[k][y][x]===v)return wrong(id);
 q.boards[k][y][x]=v;q.last=id;
 if(q.boards.every((b,j)=>equal(b,j?q.target:q.source)))return win();
 nextMove()
}
function beam(x,y,u,v){
 const d=`M${x} ${y}L${u} ${v}`;
 return group('',line(d,'#996041',21)+line(d,'#ffdb52',16)+line(d,'#aee8ff',10)+line(d,'white',5)+
  [[x,y],[u,v]].map(([a,b])=>at(a,b,dot(0,0,21,'url(#mirror-gold)','#bd763d',3)+dot(0,0,14,'#9382ea','#fff1a5',3)+glint(0,0,.55))).join(''),
  'pointer-events="none"')
}
function grid(t,board,cx,cy,s,k=-1){
 const {w,h}=t;
 let tiles=rect(-w*s/2-4,-h*s/2-4,w*s+8,h*s+8,12,k>0?'#806ace':'#79aecd');
 tiles+=board.map((r,y)=>r.map((v,x)=>{
  const side=t.axis==='diag'&&k>=0?(x>y?1:0):k;
  if(t.axis==='diag'&&k>=0)v=t.boards[side][y][x];
  const id=[side,x,y].join('-'),on=side>0||side===0&&(t.lv===14||t.pairs);
  const selected=side===0&&equal(t.from,[x,y]);
  const tile=rect(-50,-50,100,100,7,selected?'#fff1a4':side>0?'#f0f6ff':'white',selected?'#ffc035':'#c3daed',selected?7:2)+
   group(t.last===id?'beat':'',icon(v));
  return at((x-(w-1)/2)*s,(y-(h-1)/2)*s,on?tap(t,id,tile,'ます '+(x+1)+' '+(y+1)):tile,s/100)
 }).join('')).join('');
 return at(cx,cy,tiles)
}
function selection(t){
 const {w,h,lv,choices}=t;
 if(lv===18){
  return grid(t,t.source,245,261,98)+grid(t,t.target,755,261,98)+question(500,264,.96,'#7153b3')+
   choices.map((a,i)=>at(320+i*360,590,tap(t,'a'+i,rect(-145,-86,290,172,33,'#fff','#806ace',6)+
    (equal(a,reflect({...t,axis:'x'},t.source))?beam(0,-56,0,56):beam(-85,0,85,0)),'かがみ '+(i+1)))).join('')
 }
 const x=lv===17?744:256,y=lv===1?408:354;
 const picture=(b,cx,cy,d)=>w===1?at(cx,cy,icon(b[0][0]),d/100):grid(t,b,cx,cy,d);
 let art=glass(x-219,y-235,438,470,74)+picture(t.source,x,y,Math.min(379/w,385/h,281));
 if(lv===1)art+=at(174,98,waving(),.35)+at(338,98,group('',waving(),'transform="scale(-1 1)"'),.35)+beam(256,34,256,144);
 art+=choices.map((b,i)=>{
  const cx=1000-x,cy=128+i*230;
  return tap(t,'a'+i,rect(cx-213,cy-101,426,202,31,'#fff','#8168c9',6)+
   rect(cx-204,cy-92,408,184,25,t.selected===i?'#ffed8c':'url(#mirror-glass)')+
   picture(b,cx,cy,Math.min(382/w,161/h)),'かがみ '+(i+1))
 }).join('');
 return art+beam(500,46,500,676)
}
function draw(t){
 if(t.choice)return frame(selection(t));
 const {w,h,lv,axis,boards,palette}=t;
 const s=Math.min(139,axis==='y'?508/(2*h):axis==='diag'?555/w:lv===13?900/(w*3):lv===9?391/w:450/w,531/h);
 const cy=palette.length===1||t.pairs?350:300,offset=lv===9?77:0,cx=500+offset,half=w*s/2+16;
 let art='';
 if(axis==='diag'){
  const r=w*s/2+9;
  art=grid(t,boards[0],500,cy,s,0)+beam(500-r,cy-r,500+r,cy+r)
 }else if(axis==='y'){
  art=grid(t,boards[0],500,cy-17-h*s/2,s,0)+grid(t,boards[1],500,cy+17+h*s/2,s,1)+beam(109,cy,891,cy)
 }else if(lv===13){
  art=grid(t,boards[0],500,cy,s,0);
  for(const d of [-1,1])art+=grid(t,boards[d===1?1:2],500+d*2*half,cy,s,d===1?1:2)+
    beam(500+d*half,cy-235,500+d*half,cy+235)
 }else{
  if(offset)art+=grid({...t,w:2},empty(2,h),cx-half-(w+2)*s/2,cy,s);
  art+=grid(t,boards[0],cx-half,cy,s,0)+grid(t,boards[1],cx+half,cy,s,1)+beam(cx,cy-h*s/2-13,cx,cy+h*s/2+13);
  if(t.pairs)art+=t.pairs.map(([x,y],i)=>{
   const d=(w-x-.5)*s+16,Y=cy+(y-(h-1)/2)*s;
   return line(`M${cx-d} ${Y}q${d} ${-d*.25} ${2*d} 0`,i%2?'#69338b':'#996a33',4,'pointer-events="none" stroke-dasharray="6 7"')
  }).join('')
 }
 if(palette.length>1&&!t.pairs)art+=palette.map(v=>at(500+(v-(palette.length+1)/2)*122,637,tap(t,'b'+v,
  dot(0,6,48,'#7662b2')+dot(0,0,48,t.brush===v?'#fff4a7':'white',t.brush===v?'#e89b15':'#a086dd',5)+
  at(0,0,icon(v),.64)+(t.brush===v?dot(35,-32,14,'#ffb522','white',3)+line('M29 -33L34 -28L42 -37','white',4):''),'いろ '+v))).join('');
 return frame(art)
}
function preview(){
 return at(0,208,defs+'</defs>'+glass(-174,-135,348,270,48)+at(-78,0,flag(),1.22)+
  at(78,0,group('',flag(),'transform="scale(-1 1)"'),1.22)+beam(0,-163,0,163))
}
function bridge(t){
 if(!t?.w||!t.h)return '';
 const {w,h,lv,axis}=t,boards=t.choice?[t.source,t.choices?.[t.selected]]:t.boards;
 if(!Array.isArray(boards)||boards.length!==(lv===13?3:2)||!boards.every(b=>
  Array.isArray(b)&&b.length===h&&b.every(r=>Array.isArray(r)&&r.length===w)))return '';
 if(!equal(boards[0],t.source)||!boards.slice(1).every(b=>equal(b,t.target)))return '';
 const hop=art=>group('bridgeHop',art,'style="--hop:-13px;--delay:.25s"');
 const glassLine=(x,y,u,v)=>beam(x,y,u,v)+at((x+u)/2,(y+v)/2,
  group('bridgeFlash',glint(0,0,2.6)+glint(-28,-49,.96,'#ffdf54')+glint(26,48,1.2,'#ffdf54')));
 const s=Math.min(139,axis==='y'?508/(2*h):axis==='diag'?555/w:lv===13?900/(w*3):lv===9?391/w:450/w,531/h);
 const cy=t.palette?.length===1||t.pairs?350:300,cx=lv===9?577:500,half=w*s/2+16;
 // 左右の下地と斜めの境界を grid に任せ、タップ用の属性だけ外す。
 const model={...t,last:null,hint:null,from:null};
 const picture=(b,x,y,d=s)=>hop(grid(model,b,x,y,d,t.choice?-1:boards.indexOf(b))
  .replace(/<g role="button"[^>]*>/g,'<g>'));
 let art='';
 if(t.choice&&lv!==18){
  // 選んだ鏡像を、見本と同じ大きさで鏡の反対側に置く。
  const x=lv===17?744:256,y=lv===1?408:354,d=Math.min(379/w,385/h,281);
  art=boards.map((b,i)=>{
   const center=i?1000-x:x;
   return glass(center-219,y-235,438,470,74)+(w===1?hop(at(center,y,icon(b[0][0]),d/100)):picture(b,center,y,d))
  }).join('')+glassLine(500,46,500,676)
 }else if(axis==='diag'){
  const r=w*s/2+9;
  art=picture(boards[0],500,cy)+glassLine(500-r,cy-r,500+r,cy+r)
 }else if(axis==='y'){
  art=picture(boards[0],500,cy-17-h*s/2)+picture(boards[1],500,cy+17+h*s/2)+glassLine(109,cy,891,cy)
 }else if(lv===13){
  art=picture(boards[0],500,cy);
  for(const d of [-1,1])art+=picture(boards[d===1?1:2],500+d*2*half,cy)+glassLine(500+d*half,cy-235,500+d*half,cy+235)
 }else if(lv===18){
  art=picture(boards[0],245,261,98)+picture(boards[1],755,261,98)+glassLine(500,52,500,470)
 }else{
  if(lv===9)art+=hop(grid({...model,w:2},empty(2,h),cx-half-(w+2)*s/2,cy,s));
  art+=picture(boards[0],cx-half,cy)+picture(boards[1],cx+half,cy)+glassLine(cx,cy-h*s/2-13,cx,cy+h*s/2+13);
  if(t.pairs?.length)art+=hop(t.pairs.map(([x,y],i)=>{
   const d=(w-x-.5)*s+16,Y=cy+(y-(h-1)/2)*s;
   return line(`M${cx-d} ${Y}q${d} ${-d*.25} ${2*d} 0`,i%2?'#69338b':'#996a33',4,'stroke-dasharray="6 7"')
  }).join(''))
 }
 return group('bridgeTrack bridgeMirror',rect(0,0,1180,820,0,'#ffefacc4')+defs+'</defs>'+frame(art))
}
registerType('mirror',{
 title:'かがみ うつし',name:'鏡写し',field:'#e9e7ff',bar:'#7463cf',background,spec,generate,preview,draw,bridge,answer,
 action:handle,hint:(t,id)=>id,describe:t=>{
  const colors=t.target.flat().filter(Boolean).map(v=>typeof v==='number'?[0,2,0,5][v]:v.startsWith('flag')?2:0);
  const number=colors.length;
  // crown の最小構成は3片。旗1本のときも必要な色を供給する。
  while(colors.length<3)colors.push(colors[0]);
  return {part:'shape',kind:'crown',number,colors,color:colors[0]}
 }
});

