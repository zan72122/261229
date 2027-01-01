import {registerType, legacyLevel, seq, repeat, range, pick, shuffle, sum, g as at, group, paint,
  path, line, rect, dot, oval, words, action, q, locked, nextMove, wrong, win} from '../core.js';

const spec=(lv,st)=>({lv,st,legacy:legacyLevel(lv)});
const frame=art=>at(60,56,art,1.06);
const button=(key,i,label,art,attrs='')=>action('area-'+key+'-'+i,art,label,attrs);
const rotate=(angle,art)=>at(0,0,art,1,angle);
const grad = (name,a,b) => `<linearGradient id="area-${name}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const num = (x,y,value,size,f,s=f,w=1.8) =>
  `<text font-family="Arial Rounded MT Bold,Arial,sans-serif" x="${x}" y="${y+size*.345}" font-size="${size}" ${paint(f,s,w)}>${value}</text>`;
const twinkle = (x,y,r,f='#fff') => at(x,y,path('M0 -16 Q2 -2 13 0 Q2 2 0 16 Q-2 2 -13 0 Q-2 -2 0 -16',f),r/16);
const star = (x,y,r,f='#ffd849',s='#efa32d',w=4) => at(x,y,
  path('M-6 -40 Q0 -53 6 -40 L16 -20 39 -16 Q53 -14 43 -4 L26 12 30 35 Q33 49 20 42 L0 31 -20 42 Q-33 49 -30 35 L-26 12 -43 -4 Q-53 -14 -39 -16 L-16 -20Z',f,s,w*46/r),r/46);

const colors = {
  A: ['#ff95ad','#ff628d','#ca396c'],
  B: ['#70d5ff','#42acf8','#227ec3'],
  C: ['#ffdb6e','#ffb737','#c17a1d'],
  same: ['#fff','#b293e8','#7858bd']
};
const defs=()=>'<defs>'+grad('sea','#d6fbfc','#70d6eb')+
  grad('C',colors.C[0],colors.C[1])+grad('A',colors.A[0],colors.A[1])+grad('B',colors.B[0],colors.B[1])+
  `<linearGradient id="area-same" x2="1" y2=".25">
    ${['#ff7aaa','#ffb679','#ffe975','#71e6b4','#76d5ff','#b095ff'].map((f,i)=>
      `<stop offset="${i/5}" stop-color="${f}"/>`).join('')}
  </linearGradient>`+'</defs>';
function bubble(x,y,r) {
  return dot(x,y,r,'#ffffff28','#ffffffad',2.5)+dot(x-r*.36,y-r*.4,r*.19,'#ffffffed');
}
function kelp(x,y,k,flip) {
  const leaf = path('M0 0 C-44 -47 7 -93 -5 -142 Q-10 -159 3 -150 C55 -92 -3 -54 11 -15Z','#49bdac','#35aa9f',4)+
    path('M4 -121 C17 -79 -6 -71 2 -17','none','#89dfae',5);
  return at(x,y,`<g transform="scale(${flip} 1)">`+
    rotate(-21,leaf)+at(0,0,rotate(26,leaf),.84)+at(6,0,leaf,1.24)+'</g>',k);
}
function coast() {
  return rect(-1250,-200,3500,1100,0,'url(#area-sea)')+
    path('M-1200 1 H2200 V45 Q1760 5 1300 38 Q1050 60 947 17 Q881 53 783 35 T552 37 Q464 57 380 26 Q306 7 223 38 T22 25 L-1200 60Z','#fff8')+
    path('M-900 662 Q37 597 303 648 T906 647 Q1245 604 2100 650 V900 H-900Z','#ffe6aa')+
    path('M-1300 650 Q0 649 218 681 T829 674 Q980 628 2100 696 V900 H-1300Z','#ffefbe')+
    kelp(21,677,1,1)+kelp(988,670,.85,-1)+
    [[73,63,24],[119,29,11],[466,66,12],[514,33,26],[887,48,14],[936,78,23],
     [78,516,18],[108,477,10],[944,489,11],[902,540,18],[49,430,11],[495,474,15]].map(p=>bubble(...p)).join('')+
    [77,938].map((x,i)=>at(x,661,rotate(i?18:-22,star(0,0,36,'#ff957a','#ea7259',3)+
      repeat(5,j=>rotate(j*72,dot(0,-16,3,'#ffcee0')))))).join('')+
    repeat(26,i=>oval(i*43-32,683+((i*53)%51),5+i%5,3,'#f2d69b'));
}
const background=()=>defs()+frame(coast());

function tile(side,weight) {
  const [,,edge] = colors[side], fill = `url(#area-${side})`;
  if (weight===.5) {
    return path('M0 0 L80 80 H0Z',fill,edge,3.6)+
      path('M7 20 V71 H59','none','#ffffff69',5);
  }
  return rect(0,0,80,80,5,fill,edge,3.6)+
    path('M8 35 V9 H70','none','#ffffff77',5)+
    path('M10 72 H70 V65','none',edge+'44',5);
}
function choice(t,x,value) {
  const [,,edge] = colors[value];
  const glyph = value==='same' ?
    path('M-34 -21 H34 M-34 12 H34','none',edge,24)+path('M-34 -21 H34 M-34 12 H34','none','white',14) :
    num(0,-4,value,83,'white',edge,6);
  const surface = rect(-96,-59,192,143,37,'#375c9326')+
    rect(-96,-67,192,143,37,edge,edge,5)+
    rect(-96,-73,192,138,37,`url(#area-${value})`,edge,5)+
    rect(-87,-64,174,120,29,'none','#ffffff7a',4)+glyph;
  return at(x,585,button('choose',value,value==='same'?'おなじ':value,group(t.hint===value?'zuRetry':'',surface)));
}

// 1マスの整数座標と重み。半マスは左下の直角三角形。
const area=cells=>sum(cells.map(c=>c[2]));
const cell=(x,y)=>[x,y,1];
const block=(n,w,x=0,y=0)=>seq(n,i=>cell(i%w+x,Math.floor(i/w)+y));
const key=([x,y])=>x+','+y;
const order=cells=>cells.map((_,i)=>i).sort((a,b)=>area(cells[a])-area(cells[b]));
const compare=(a,b)=>a>b?'A':a<b?'B':'same';
const deck=[];
function candidate({lv,st},goal,fixed=false){
  const choose=a=>fixed?a[0]:pick(a),mix=a=>fixed?a:shuffle(a);
  const w=4+Math.floor(st/2),h=3+Math.floor((st-1)/2);
  const base=lv<=4?st+choose([3,4]):lv===15?18+2*st:lv===20?10+st*3:5+2*st;
  const delta=goal==='same'?0:1;
  let lists=[],after=null,frameSize=null,largeSide=0;
  for(let j=0;j<(lv===8?3:2);j++){
    const n=base+j*delta;
    const width=Math.ceil(Math.sqrt(n))+(j?1:0);
    let cells=block(n,width);
    if(lv===1)cells=block(n,Math.ceil((base+1)/2));
    if(lv===3)cells=block(n,j?Math.ceil(n/3):n);
    if(lv===4)cells=block(n,j?2:n);
    if(lv===5){
      const cut=Math.ceil(n/2);
      cells=block(cut,2).concat(block(n-cut,2,3,choose([0,1])))
    }
    if(lv===6||lv===7){
      const top=Math.floor(n/2);
      cells=block(top,top).concat(block(n-top-1,n-top-1,0,2),[cell(j?top-1:0,1)])
    }
    if(lv===8)cells=block(base+j,3+j);
    if(lv===9||lv===12||lv===13){
      const halves=(lv===12?2*(j+1):1+Math.floor((st-1)/2));
      const whole=n-Math.floor(halves/2),cols=Math.ceil(Math.sqrt(whole+halves));
      cells=block(whole+halves,cols);
      cells.slice(-halves).forEach(c=>c[2]=.5)
    }
    if(lv===10)cells=block(n,3+j);
    if(lv===11){
      const first=2*(st+1);
      cells=block(first,2).concat(block(n-first,2+j,2,1))
    }
    if(lv===14||lv===18){
      frameSize=[w,h];
      const holes=1+st+delta*(1-j);
      const pool=block(w*h,w);
      const missing=mix(pool.filter(([x,y])=>x>0&&x<w-1&&y>0)).slice(0,holes);
      cells=pool.filter(c=>!missing.includes(c))
    }
    if(lv===15){
      const pool=block(35,7);
      cells=mix(pool).slice(0,n)
    }
    if(lv===16){
      frameSize=[w+1,h];
      cells=block((w-1)*h,w-1,1).concat(block(Math.min(st,h-1)+j*delta,1,j?w:0))
    }
    if(lv===17||lv===20){
      const cols=3+Math.floor(st/2);
      after??=[];after.push(block(n,cols));
      if(lv===17){
        cells=block(n,cols);
        const k=choose([0,1]);
        cells[k]=cell(cols,1)
      }else cells=mix(block(35,7)).slice(0,n)
    }
    if(lv===19){
      const large=1+Math.floor(st/2),total=4*large+st+j*delta;
      if(j===0)cells=block(4*large,2*large).concat(block(st,2*large,0,2));
      else cells=block(total,Math.ceil(Math.sqrt(total)))
    }
    lists.push(cells)
  }
  if(lv===8)lists=mix(lists);
  else if(goal==='A'||goal==='same'&&choose([false,true])){lists.reverse();after?.reverse();largeSide=1}
  const answer=lv===8?order(lists):compare(...lists.map(area));
  return {lv,st,lists,after,frameSize,largeSide,answer,guess:null,transformed:false,filled:[],rank:[]}
}
function unique(t,goal){
  const valid=cells=>cells.length&&cells.every(([x,y,w])=>Number.isInteger(x)&&Number.isInteger(y)&&[1,.5].includes(w))&&
    new Set(cells.map(key)).size===cells.length;
  if(!t.lists.every(valid))return false;
  const sizes=t.lists.map(list=>sum(list.map(c=>c[2]===1?2:1)));
  if(t.after&&!t.after.every((list,i)=>valid(list)&&area(list)*2===sizes[i]))return false;
  if(t.lv===8)return new Set(sizes).size===3&&t.answer.every((k,i)=>!i||sizes[t.answer[i-1]]<sizes[k]);
  const [a,b]=sizes,answers=['A','B','same'].filter((v,i)=>[a>b,b>a,a===b][i]);
  return answers.length===1&&answers[0]===goal&&t.answer===goal
}
function generate(cfg){
  // 3問単位で順を混ぜる。順位づけは別枠。
  if(!deck.length)deck.push(...shuffle(['A','B','same']));
  const goal=cfg.lv===8?null:deck.pop();
  for(let i=0;i<=12;i++){
    const t=candidate(cfg,goal,i===12);
    if(unique(t,goal))return t
  }
  throw Error('area: 比較が一意でない')
}
const extent=(cells,axis)=>1+Math.max(...cells.map(c=>c[axis]));
const sides=['A','B','C'];
function diagram(t,j,d){
  const {lv,lists,transformed,after}=t,side=sides[j],cells=lists[j],edge=colors[side][2];
  const three=lv===8,scale=three?.72:1;
  const outer=rect(-222,-177,444,374,32,'#3284a03b')+
    rect(-222,-187,444,374,32,'#fffef6','#54b6ca',5)+rect(-211,-176,422,352,23,'#f7fdfc','#b5e3e7',3);
  const rank=t.rank.indexOf(side);
  const badge=at(0,-218,rect(-58,-40,116,79,37,'url(#area-'+side+')',edge,5)+
    rect(-51,-33,102,65,31,'none','#ffffff80',3)+num(0,-2,side,52,'white',edge,5)+
    (rank<0?'':at(82,0,dot(0,0,29,'#fff9b8',edge,4)+num(0,0,rank+1,36,edge))));
  const [w,h]=t.frameSize||[extent(cells,0),extent(cells,1)];
  const left=-w*d/2,top=-h*d/2;
  let grid='';
  for(let x=left-5*d;x<=205;x+=d)if(x>=-205)grid+='M'+x+' -170V170';
  for(let y=top-5*d;y<=170;y+=d)if(y>=-170)grid+='M-205 '+y+'H205';
  let art=outer+line(grid,'#bde2e5',2.6);
  if(t.frameSize)art+=rect(left,top,w*d,h*d,3,'#ffedc9','#d49c64',3,'stroke-dasharray="6 5"');
  const more=after?.[j];
  const other=new Set(lv===16?lists[1-j].map(key):[]);
  const compact=lv===19&&j===t.largeSide;
  art+=cells.map(([x,y,v],i)=>{
    const id=j+'_'+i,filled=t.filled.includes(id),common=lv===16&&other.has(key([x,y]));
    if(compact&&y<2&&(x%2||y%2))return '';
    const large=compact&&y<2;
    let face=tile(side,v);
    if(lv===2&&t.guess==null||lv===10&&y===1)face=rect(0,0,80,80,0,colors[side][1]);
    if(lv===11&&x>=2)face+=rect(4,4,72,72,4,'#fff5');
    if(lv===6&&!filled)face=button('tile',id,'タイルを おく '+side+(i+1),
      rect(0,0,80,80,5,colors[side][0]+'55',edge,2,'stroke-dasharray="8 6"')+line('M28 40H52 M40 28V52',edge,5));
    if(lv===13&&v===.5&&!transformed)face+=path('M0 0H80V80Z','#ffd77c99','#ce8643',3,'stroke-dasharray="6 6"');
    if(common&&transformed)face=rect(1,1,78,78,3,'#f0f9f8','#b7dfe6',2)+line('M24 24L56 56','#bbdce1',4);
    let a=left+x*d,b=top+y*d;
    if(more&&transformed){
      const [u,row]=more[i],nx=(u-extent(more,0)/2)*d,ny=(row-extent(more,1)/2)*d;
      return at(nx,ny,group('',`<animateTransform attributeName="transform" type="translate" from="${a-nx} ${b-ny}" to="0 0" dur=".65s"/>`+at(0,0,face,d/80)))
    }
    return at(a,b,face,d/80*(large?2:1))
  }).join('');
  return at(three?165+j*335:260+480*j,three?267:282,art+badge,scale)
}
const transforms={13:'はみだしを とる',16:'おなじ ところを とる',17:'うごかす',20:'ならべかえる'};
function draw(t){
  const {lv,lists}=t,all=lists.concat(t.after||[]);
  const w=t.frameSize?.[0]||Math.max(...all.map(a=>extent(a,0))),h=t.frameSize?.[1]||Math.max(...all.map(a=>extent(a,1)));
  const d=Math.min(80,392/w,320/h);
  let art=lists.map((cells,i)=>diagram(t,i,d)).join('');
  if(lv===6&&t.filled.length<sum(lists.map(a=>a.length))){
    art+=at(500,582,at(-99,-40,tile('A',1))+at(19,-40,tile('B',1)))
  }else if(transforms[lv]&&!t.transformed){
    art+=at(500,587,button('move',0,transforms[lv],rect(-183,-68,366,141,37,'#368da4')+
      rect(-183,-76,366,138,37,'#fffdf1','#3285aa',5)+words(0,-7,transforms[lv],30)))
  }else{
    if(lv===2)art+=words(500,487,t.guess==null?'よそう':'たしかめよう',27);
    if(lv===8)art+=words(500,462,'ひろい じゅんに',32);
    art+=choice(t,260,'A')+choice(t,500,lv===8?'B':'same')+choice(t,740,lv===8?'C':'B')
  }
  return frame(art)
}
function answer(key,value){
  if(key==='tile'&&!q.filled.includes(value)){q.filled.push(value);return nextMove()}
  if(key==='move'){q.transformed=true;return nextMove()}
  if(key!=='choose')return;
  if(q.lv===2&&q.guess==null){q.guess=value;return nextMove()}
  if(q.lv===8){
    if(q.rank.includes(value))return;
    if(sides[q.answer[2-q.rank.length]]!==value)return wrong(value);
    q.rank.push(value);q.hint=null;
    return q.rank.length===3?win():nextMove()
  }
  return value===q.answer?win():wrong(value)
}
function describe(t){
  const j=t.lv===8?t.answer[2]:t.answer==='B'?1:0,cells=t.lists[j];
  const w=extent(cells,0),h=extent(cells,1),d=264/Math.max(w,h);
  const cut=cells.map(([x,y,v])=>{
    const a=(x-w/2)*d,b=(y-h/2)*d;
    return [[a,b],...(v===1?[[a+d,b]]:[]),[a+d,b+d],[a,b+d]]
  });
  return {part:'shape',kind:'star',number:cut.length,cut,colors:cut.map((_,i)=>(i+j)%6),color:j}
}
function preview(){
  return defs()+at(-151,104,block(5,2).map(([x,y])=>at(x*70,y*70,tile('A',1),.87)).join('')+
    at(168,70,block(4,2).map(([x,y])=>at(x*70,y*70,tile('B',1),.87)).join('')))
}
function bridge(t){
  if(!Array.isArray(t?.lists)||t.lists.length!==(t.lv===8?3:2)||transforms[t.lv]&&!t.transformed)return '';
  const {lv,lists,after,frameSize,filled,rank}=t,three=lv===8;
  const final=lv===17||lv===20?after:lists;
  if(!Array.isArray(final)||final.length!==lists.length||
    !lists.concat(final).every(a=>Array.isArray(a)&&a.length&&a.every(c=>c?.length===3))||
    lv===6&&(!Array.isArray(filled)||filled.length!==sum(lists.map(a=>a.length)))||
    three&&rank?.length!==3||lv===2&&t.guess==null)return '';
  // 並べ替えの前後で共通の縮尺を使い、移動を終えた位置から描く。
  const all=lists.concat(after||[]);
  const w=frameSize?.[0]||Math.max(...all.map(a=>extent(a,0))),h=frameSize?.[1]||Math.max(...all.map(a=>extent(a,1)));
  const d=Math.min(80,392/w,320/h);
  const art=final.map((cells,j)=>{
    const side=sides[j],compact=lv===19&&j===t.largeSide,other=new Set(lv===16?lists[1-j].map(key):[]);
    const [cols,rows]=frameSize||[extent(cells,0),extent(cells,1)],left=-cols*d/2,top=-rows*d/2;
    let grid='';
    for(let x=left-5*d;x<=205;x+=d)if(x>=-205)grid+='M'+x+' -170V170';
    for(let y=top-5*d;y<=170;y+=d)if(y>=-170)grid+='M-205 '+y+'H205';
    const board=rect(-222,-177,444,374,32,'#3284a03b')+rect(-222,-187,444,374,32,'#fffef6','#54b6ca',5)+
      rect(-211,-176,422,352,23,'#f7fdfc','#b5e3e7',3)+line(grid,'#bde2e5',2.6)+
      (frameSize?rect(left,top,cols*d,rows*d,3,'#ffedc9','#d49c64',3,'stroke-dasharray="6 5"'):'');
    const tiles=cells.map(([x,y,v],i)=>{
      const large=compact&&y<2;
      if(large&&(x%2||y%2))return '';
      let face=lv===10&&y===1?rect(0,0,80,80,0,colors[side][1]):tile(side,v);
      if(lv===11&&x>=2)face+=rect(4,4,72,72,4,'#fff5');
      if(other.has(key([x,y])))face=rect(1,1,78,78,3,'#f0f9f8','#b7dfe6',2)+line('M24 24L56 56','#bbdce1',4);
      const delay=lv===6?720*filled.indexOf(j+'_'+i)/(filled.length-1):
        (three?rank.indexOf(side):j)*80+580*i/Math.max(1,cells.length-1);
      return at(left+x*d,top+y*d,group('bridgePop',face,`style="--delay:${Math.round(delay)}ms"`),d/80*(large?2:1))
    }).join('');
    const bubbles=repeat(3,i=>{
      const r=15+7*i,foam=dot(0,0,r,'#61d9ef80','#49bade',4)+bubble(0,0,r);
      return at(155+32*i,-92-30*i,group('bridgeBubble',foam,`style="--delay:${620+i*120}ms"`))
    });
    const light=at(188,-173,group('bridgeFlash',star(0,0,41)+twinkle(-9,-8,11)+twinkle(-46,19,16,'#ffcf35')));
    return at(three?165+j*335:260+480*j,three?267:282,board+tiles+bubbles+light,three?.72:1)
  }).join('');
  return group('bridgeTrack',rect(0,0,1180,820,0,'#ffefacc4')+defs()+frame(art))
}
registerType('area',{
  title:'ひろさ くらべ',name:'広さ比べ',field:'#acf0f1',bar:'#199eb4',spec,generate,background,preview,draw,bridge,answer,describe,
  action:a=>{if(!a.startsWith('area-'))return false;const [,key,v]=a.split('-');answer(key,v);return true},
  hint:(t,v)=>v
});
