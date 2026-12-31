import {registerType, legacyLevel, seq, repeat, range, pick, shuffle, sum, g as at, group, paint,
  path, line, rect, dot, oval, words, action, q, locked, nextMove, wrong, win} from '../core.js';

const spec=(lv,st)=>({lv,st,legacy:legacyLevel(lv)});
const frame=art=>at(60,56,art,1.06);
const button=(key,i,label,art,attrs='')=>action('build3d-'+key+'-'+i,art,label,attrs);
const rotate=(angle,art)=>at(0,0,art,1,angle);
const grad = (name,a,b) => `<linearGradient id="build3d-${name}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const num = (x,y,value,size,f,s=f,w=1.8) =>
  `<text font-family="Arial Rounded MT Bold,Arial,sans-serif" x="${x}" y="${y+size*.345}" font-size="${size}" ${paint(f,s,w)}>${value}</text>`;
const twinkle = (x,y,r,f='#fff') => at(x,y,path('M0 -16 Q2 -2 13 0 Q2 2 0 16 Q-2 2 -13 0 Q-2 -2 0 -16',f),r/16);
const star = (x,y,r,f='#ffd849',s='#efa32d',w=4) => at(x,y,
  path('M-6 -40 Q0 -53 6 -40 L16 -20 39 -16 Q53 -14 43 -4 L26 12 30 35 Q33 49 20 42 L0 31 -20 42 Q-33 49 -30 35 L-26 12 -43 -4 Q-53 -14 -39 -16 L-16 -20Z',f,s,w*46/r),r/46);

const plastic = [
  ['#a3f4f0','#50d5d6','#2ab8c1','#138293'],
  ['#fff493','#ffce4b','#f79e29','#c57521'],
  ['#ffbac3','#ff7e99','#ea577e','#bc3b62'],
  ['#d5c3ff','#ae93ff','#926be7','#6948ac']
];
const defs=()=>'<defs>'+grad('wood','#ffe1a7','#ffc57d')+grad('green','#81e6a8','#37c690')+
  grad('slot','#e0f4f8','#f7ffff')+
  `<pattern id="build3d-dotsBG" width="66" height="66" patternUnits="userSpaceOnUse">
    ${dot(12,12,4,'#ffffffac')+dot(45,45,4,'#ffffffac')}
   </pattern>`+'</defs>';
function playroom() {
  const shape = rect(-1400,-200,3800,1300,0,'url(#build3d-dotsBG)')+
    path('M-900 621 Q132 435 535 565 T1990 500 V1030 H-900Z','#dbd5fc')+
    path('M-800 756 Q354 559 840 674 T1870 644 V1020 H-800Z','#cfc7f7');
  return shape+
    [[33,570,-23],[914,676,17],[79,697,11],[1010,548,-12]].map(([x,y,a])=>at(x,y,rotate(a,
      rect(-11,-27,22,54,11,'#fff7')))).join('')+
    at(86,627,rotate(-18,star(0,0,35,'#fff1a9','#fff8da',5)))+twinkle(128,548,18)+
    at(946,575,rotate(14,star(0,0,31,'#fff1a9','#fff8da',5)))+twinkle(976,657,19);
}
const background=()=>defs()+frame(playroom());

// A block has a square front, a slanting top, and a darker right side.
function cube(layer) {
  const [top,front,right,edge] = plastic[layer];
  return path('M-65 -100 L-35 -126 H65 L35 -100Z',top,edge,4)+
    path('M35 -100 L65 -126 V-26 L35 0Z',right,edge,4)+
    rect(-65,-100,100,100,4,front,edge,4)+
    path('M-55 -50 V-90 H23','none','#ffffff78',6)+
    path('M-52 -10 H24 V-23','none','#0000000e',6)+
    path('M-42 -110 L-34 -117 H9','none','#ffffff91',5);
}
function tool(action,label,art,active,retry=false) {
  const check = action==='check';
  const rim = check?'#178664':active?'#6751bf':'#9b91cc';
  const fill = check?'url(#build3d-green)':active?'#fff2a4':'#fffcff';
  const w = check ? 210 : 174;
  const raised = rect(-w/2,-58,w,138,34,'#71689042')+
    rect(-w/2,-64,w,134,34,rim,rim,5)+
    rect(-w/2,-68,w,128,34,fill,rim,active?7:5)+
    rect(-w/2+9,-59,w-18,110,25,'none',active?'#fffdf0':'#ffffff91',4);
  return button(action,0,label,group(retry?'zuRetry':'',raised+art),check?'':`aria-pressed="${active}"`);
}
function toolbar(erasing,hint) {
  const plus = at(-18,30,cube(0),.56)+
    path('M26 -7 H61 M43 -25 V10','none','#239794',11);
  const rubber = at(0,-3,rotate(-36,
    rect(-54,-29,108,58,11,'#ff91b0','#a94771',5)+
    path('M-43 -17 H36','none','#ffd8e1',6)+
    path('M-12 -29 H24 V29 H-12Z','#e4f6ff','#596b9e',4)+
    path('M24 -29 H43 Q54 -29 54 -18 V19 Q54 29 43 29 H24Z','#8995eb','#595c9e',4)));
  const circle = dot(0,-5,36,'none','#16976d',17)+dot(0,-8,36,'none','white',14);
  return at(253,602,tool('add','つむ',plus,!erasing))+
    at(452,602,tool('erase','1つ けす',rubber,erasing))+
    at(735,602,tool('check','きめる',circle,false,hint==='check'));
}

// 奥の行から手前の行へ、各行は左から右へ並べる。
const frontOf=(a,w)=>seq(w,c=>Math.max(...a.filter((v,i)=>i%w===c)));
const sideOf=(a,w)=>seq(a.length/w,r=>Math.max(...a.slice(r*w,(r+1)*w)));
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const viewLevels=[8,11,13,14,15,17,18,19,20];
function fits(t,a){
  if(a.length!==t.w*t.h||a.some(v=>!Number.isInteger(v)||v<0||v>t.limit))return false;
  if(!t.views)return same(a,t.heights);
  const {front,side,top,known,total,example}=t.views;
  return same(frontOf(a,t.w),front)&&(!side||same(sideOf(a,t.w),side))&&
    (!top||same(a.map(v=>+!!v),top))&&(!known||known.every((v,i)=>v===null||a[i]===v))&&
    (total==null||sum(a)===total)&&(!example||!same(a,example))
}
// 各行に置ける柱を列挙し、正面の高さに達した列の集合ごとに構成数を集計。
// 総数指定では個数を区別し、最少・最大では同じ集合の最適な個数と同点数のみ残す。
function solve(t){
  const {w,h,views:{front,side,top,known,total,objective}}=t;
  let states=[{mask:0,n:0,count:1}];
  for(let r=0;r<h;r++){
    let rows=[[]];
    for(let c=0;c<w;c++){
      const i=r*w+c,high=Math.min(front[c],side?.[r]??t.limit);
      const values=range(0,high).filter(v=>(!top||+!!v===top[i])&&(known?.[i]==null||known[i]===v));
      rows=rows.flatMap(row=>values.map(v=>row.concat(v)))
    }
    const next=new Map();
    for(const row of rows){
      if(side&&Math.max(...row)!==side[r])continue;
      const hit=row.reduce((m,x,c)=>x===front[c]?m|1<<c:m,0),cost=sum(row);
      for(const prev of states){
        const mask=prev.mask|hit,n=prev.n+cost;
        if(total!=null&&n>total)continue;
        const key=total!=null?mask+','+n:mask,old=next.get(key);
        if(!old||objective==='min'&&n<old.n||objective==='max'&&n>old.n)
          next.set(key,{mask,n,count:prev.count});
        else if(!objective||n===old.n)old.count=Math.min(3,old.count+prev.count)
      }
    }
    states=[...next.values()]
  }
  return states.find(s=>s.mask===(1<<w)-1&&(total==null||s.n===total))
}
function candidate({lv,st},fixed=false){
  const choose=a=>fixed?a[0]:pick(a),mix=a=>fixed?a:shuffle(a);
  const w=lv===8?st+1:[2,3,3,3,4][st-1],h=lv===8?1:st>=4?3:2;
  const limit=lv<=2?1:lv<=5?2:lv<10?3:lv===17?Math.min(st+1,4):lv>=11&&st<3?3:4;
  const indices=mix(range(0,w*h-1));
  let heights=seq(w*h,()=>0),views=null;
  const count=Math.min(w*h-1,st+1+Math.floor(lv/5));
  indices.slice(0,count).forEach((i,j)=>heights[i]=j===0?limit:choose(range(1,limit)));
  const tint=seq(w*h,i=>lv===9&&heights[i]?choose([0,1,2]):0);
  if(lv===9)tint[indices[1]]=(tint[indices[0]]+1)%3;
  if(viewLevels.includes(lv)){
    let top=null,known=null,total=null,example=null,objective=null;
    if(lv===8||lv===11){
      const row=choose(range(0,h-1));
      heights=seq(w*h,i=>Math.floor(i/w)===row?(i%w===0?limit:choose(range(1,limit))):0)
    }
    if(lv===13){
      // 隠す柱はその列でただ1つの最高点にする。
      known=heights.map(v=>Math.min(v,limit-2));
      heights=known.slice();
      mix(range(0,w-1)).slice(0,Math.min(st,w)).forEach((c,j)=>{
        const i=c+w*choose(range(0,h-1));
        heights[i]=j===0?limit:choose([limit-1,limit]);known[i]=null
      })
    }
    if(lv===14){
      heights=seq(w*h,()=>0);
      mix(range(0,w-1)).forEach((c,j)=>heights[c+w*(j%h)]=j===0?limit:choose(range(1,limit)));
      top=heights.map(v=>+!!v)
    }
    if([15,18,19].includes(lv)){
      // 高さが一致する行と列を1本で満たす。L18 だけ同じ高さを2本使う。
      const cols=mix(range(0,w-1)),rows=mix(range(0,h-1)),other=mix(range(1,limit-1));
      const values=lv===18?[limit,limit,other[0]]:[limit,...other];
      heights=seq(w*h,()=>0);
      rows.forEach((r,i)=>heights[r*w+cols[i]]=values[i]);
      if(lv===18){
        example=heights.slice();
        for(let i=0;i<2;i++){
          example[rows[i]*w+cols[i]]=0;example[rows[i]*w+cols[1-i]]=limit
        }
      }
      if(lv===19)objective='min';else total=sum(heights)
    }
    if(lv===17){heights.fill(0);heights[indices[0]]=limit}
    if(lv===20){
      const f=mix([limit,...seq(w-1,()=>choose([1,2,3]))]);
      const s=mix([limit,...seq(h-1,()=>choose([1,2,3]))]);
      heights=seq(w*h,i=>Math.min(f[i%w],s[Math.floor(i/w)]));objective='max'
    }
    views={front:frontOf(heights,w),side:lv===8?null:sideOf(heights,w),top,known,total,example,objective}
  }
  const preset=seq(w*h,()=>0);
  if([1,3,6,7,9,10,16].includes(lv)&&st<=3)
    indices.slice(0,4-st).forEach(i=>preset[i]=Math.max(0,heights[i]-1));
  if(lv===1&&st===1)preset[indices[0]]=1;
  if(lv===5){
    preset.splice(0,preset.length,...heights);
    indices.slice(0,Math.min(st+1,w*h-1)).forEach((i,j)=>preset[i]=j===0?limit-1:(heights[i]+1)%(limit+1));
    preset[indices.at(-1)]=1
  }
  if(lv===13)views.known.forEach((v,i)=>preset[i]=v??0);
  return {lv,w,h,limit,heights,views,tint,columns:preset,painted:preset.map((n,i)=>seq(n,()=>tint[i])),
    paint:0,erasing:false,back:lv===7,last:-1}
}
function unique(t){
  if(Math.max(...t.heights)!==t.limit||!fits(t,t.heights)||fits(t,t.columns))return false;
  if(!t.views){
    // 完全一致。色指定時は各柱の全段に指定色が必要。
    return t.lv!==9||t.tint.length===t.heights.length&&t.tint.every(v=>[0,1,2].includes(v))
  }
  const result=solve(t);
  if(!result)return false;
  if(t.views.example){
    const normal={...t,views:{...t.views,example:null}};
    if(!fits(normal,t.views.example))return false
  }
  if(result.count-(t.views.example?1:0)!==1)return false;
  if(t.views.objective){
    if(result.n!==sum(t.heights))return false;
    t.views.total=result.n
  }
  return true
}
function generate(cfg){
  for(let i=0;i<=12;i++){
    const t=candidate(cfg,i===12);
    if(unique(t))return t
  }
  throw Error('build3d: 構成を一意に決められない')
}
const wood=()=>rect(-216,-222,432,468,35,'#75529738')+
  rect(-216,-229,432,466,35,'#cf844c','#995937',5)+
  rect(-216,-236,432,464,35,'url(#build3d-wood)','#ae6738',5)+
  rect(-209,-229,418,449,30,'none','#fff0ba',5);
function stack(t,i,h,side,work){
  const base=h?oval(0,0,side*.75,side*.105,'#3a617326'):'';
  const blocks=repeat(h,j=>{
    const color=t.lv===9?(work?t.painted[i][j]:t.tint[i]):j;
    const support=!work&&t.lv===16&&j!==h-1;
    const art=support?rect(-65,-100,100,100,4,'#fff4','#c79e78',4,'stroke-dasharray="12 12"'):cube(color);
    return at(0,-j*side,group(work&&i===t.last&&j===h-1?'beat':'',art),side/100)
  });
  return at(0,(t.limit+.26)*side/2,base+blocks)
}
function tray(t,work){
  const {w,h,lv}=t,oblique=!work&&(lv===4||lv===7);
  const dx=(oblique?339:398)/w,dy=(oblique?374:430)/h;
  const side=Math.min((dx-23)/1.3,(dy-28)/(t.limit+.26));
  let art=wood();
  if(oblique)art+=words(0,-203,t.back?'うしろ':'まえ',24,'#935b39');
  art+=repeat(w*h,i=>{
    const index=!work&&t.back?w*h-1-i:i,row=Math.floor(i/w),col=i%w;
    const height=(work?t.columns:t.heights)[index];
    const x=(col+.5-w/2)*dx+(oblique?(h-1-2*row)*13:0);
    const y=(row+.5-h/2)*dy+(oblique?10+(col+.5-w/2)*7:0)-4;
    const a=dx-9,b=dy-10;
    let shape=rect(-a/2,-b/2,a,b,15,work?'url(#build3d-slot)':'#fff7e1',work?'#8ec3d2':'#dfaa70',3.5)+
      line('M'+(-a/2+14)+' '+(-b/2+6)+'h'+(a-28),work?'#c5e5ee':'#fae4be',4);
    if(!work&&[2,12].includes(lv)){
      if(height)shape+=rect(-a*.41,-b*.41,a*.82,b*.82,11,plastic[height-1][1],plastic[height-1][3],4);
      if(lv===12)shape+=num(0,0,height,Math.min(58,dx*.52),height?'white':'#d8ba95',height?plastic[height-1][3]:'#d8ba95',3)
    }else shape+=stack(t,index,height,side,work);
    if(!work)return at(x,y,shape);
    const label=(row+1)+'ぎょうめ '+(col+1)+'れつめ '+height+'こ';
    return at(x,y,button('cell',i,label,rect(-dx/2,-dy/2,dx,dy,0,'transparent')+group(t.hint===i?'zuRetry':'',shape)))
  });
  return at(work?754:246,266,art)
}
function viewArt(t){
  const {front,side,top,known,total,example,objective}=t.views;
  const dx=Math.min(87,365/t.w);
  const face=front.map((h,i)=>at(dx*(i-(t.w-1)/2),0,
    rect(-dx*.46,-65,dx*.92,131,12,'#fff8e8','#d6a469',3)+
    repeat(h,j=>rect(-15,9-27*j,30,26,4,plastic[j][1],plastic[j][3],2))+
    num(0,49,h,29,'#935832'))).join('');
  let art=wood();
  if(!side)return at(246,266,art+words(0,-128,'まえ',32)+at(0,0,face,Math.min(1.72,386/(dx*t.w))));
  art+=words(0,-204,'まえ　→',25)+at(0,-117,face);
  const map=known||top||example;
  const label=known?'みほん':top?'うえ':example?'これ いがい':'';
  const d=Math.min(55,158/t.h,185/t.w);
  const sideX=map?-110:0;
  art+=words(sideX,-22,'よこ　↓',24);
  art+=side.map((v,j)=>at(sideX,78+(j-(t.h-1)/2)*d,
    rect(-78,-d*.46,156,d*.92,9,'#fff8e8','#d6a469',2)+
    repeat(v,k=>rect(-68+k*25,-12,24,24,4,plastic[k][1],plastic[k][3],2))+
    num(53,0,v,26,'#935832'))).join('');
  if(map){
    art+=words(90,-22,label,23);
    art+=map.map((v,i)=>at(90+(i%t.w-(t.w-1)/2)*d,78+(Math.floor(i/t.w)-(t.h-1)/2)*d,
      rect(-d*.46,-d*.46,d*.92,d*.92,7,top&&v?'#38c7c7':'#fff9f3',example?'#d94e73':'#d6a469',2)+
      (top?'':num(0,0,v??'?',27,v===null?'#e93a70':'#73502e')))).join('')
  }
  if(total!=null){
    const text=objective==='min'?'いちばん すくなく':objective==='max'?'いちばん おおく':total+' こ つかう';
    art+=rect(-175,168,350,47,20,'#fffcea')+words(0,191,text,26,'#74458c')
  }
  return at(246,266,art)
}
function draw(t){
  const arrow=path('M-27 -11H-5V-27L27 0 -5 27V11H-27Z','#a990fa','#7460c0',4);
  let art=(t.views?viewArt(t):tray(t,false))+at(500,259,arrow)+tray(t,true);
  if(t.views?.total!=null)art+=at(500,356,rect(-34,-30,68,60,20,'white','#8777d7',4)+num(0,0,sum(t.columns),29,'#6854bd'));
  if(t.lv===9){
    art+=repeat(3,i=>at(104+110*i,607,button('color',i,['みずいろ','きいろ','ももいろ'][i],
      rect(-48,-54,96,108,20,i===t.paint&&!t.erasing?'#fff292':'white','#8073c8',5)+at(0,34,cube(i),.56))));
    art+=at(207,0,toolbar(t.erasing,t.hint))
  }else{
    art+=toolbar(t.erasing,t.hint);
    if(t.lv===7)art+=at(928,596,button('rotate',0,'まわす',dot(0,0,54,'#fff','#8573d9',5)+
      line('M-25 6A26 26 0 1 1 25 4M10 -4L25 12 38 -6','#8573d9',9)))
  }
  return frame(art)
}
function answer(key,i){
  q.last=-1;q.hint=null;
  if(key==='check'){
    const colorOK=q.lv!==9||q.painted.every((a,j)=>a.every(v=>v===q.tint[j]));
    return fits(q,q.columns)&&colorOK?win():wrong('check')
  }
  if(key==='cell'){
    const n=q.columns[i]+(q.erasing?-1:1);
    if(n<0||n>q.limit||!q.erasing&&q.lv===15&&sum(q.columns)>=q.views.total){
      q.hint=i;return nextMove()
    }
    q.columns[i]=n;
    if(q.erasing)q.painted[i].pop();
    else{q.painted[i].push(q.paint);q.last=i}
  }
  if(key==='rotate')q.back=!q.back;
  if(key==='color'){q.paint=i;q.erasing=false}
  if(key==='add'||key==='erase')q.erasing=key==='erase'&&!q.erasing;
  nextMove()
}
function preview(){
  return at(-84,311,cube(0),.95)+at(54,311,cube(0)+at(0,-100,cube(1)),.95)
}
function describe(t){
  // 各段の位置と色を残す。途中の盤面ではなく完成時の構成を使う。
  const cut=[],colors=[],step=266/Math.max(t.w,t.h);
  t.heights.forEach((h,i)=>{
    const x=(i%t.w-t.w/2)*step,y=(Math.floor(i/t.w)-t.h/2)*step;
    for(let z=0;z<h;z++){
      const a=x+step*.16,b=y+step*(1-(z+1)/t.limit),d=step/t.limit;
      cut.push([[a,b],[a+step*.68,b],[a+step*.68,b+d],[a,b+d]]);
      colors.push(t.lv===9?t.tint[i]:z)
    }
  });
  return {part:'shape',kind:'star',cut,colors,number:cut.length,color:cut.length%6}
}
function bridge(t){
  if(!t?.w||!t.h||!t.limit||t.limit>plastic.length||!Array.isArray(t.columns)||t.columns.length!==t.w*t.h||
    !t.columns.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=t.limit&&
      (t.lv!==9||Array.isArray(t.painted?.[i])&&t.painted[i].length===n&&t.painted[i].every(v=>plastic[v]))))return '';
  const {w,h,columns,limit}=t,dx=398/w,dy=430/h,side=Math.min((dx-23)/1.3,(dy-28)/(limit+.26));
  const a=dx-9,b=dy-10,x=i=>(i%w+.5-w/2)*dx,y=i=>(Math.floor(i/w)+.5-h/2)*dy-4;
  const base=wood()+columns.map((n,i)=>at(x(i),y(i),
    rect(-a/2,-b/2,a,b,15,'url(#build3d-slot)','#8ec3d2',3.5)+
    line('M'+(-a/2+14)+' '+(-b/2+6)+'h'+(a-28),'#c5e5ee',4)+
    (n?oval(0,(limit+.26)*side/2,side*.75,side*.105,'#3a617326'):''))).join('');
  // 作業台の柱を段ごとに走査。色指定の問題では実際に塗った各段の色を使う。
  const count=sum(columns),gap=Math.min(180,600/Math.max(1,count-1));
  if(!count)return '';
  let index=0;
  const blocks=repeat(limit,j=>columns.map((n,i)=>{
    if(n<=j)return '';
    const face=cube(t.lv===9?t.painted[i][j]:j);
    return at(x(i),y(i)+((limit+.26)/2-j)*side,
      group('bridgePop',face,`style="--delay:${Math.round(index++*gap)}ms"`),side/100)
  }).join(''));
  const tray=at(754,266,group('bridgeHop',base+blocks,'style="--delay:.9s;--hop:-16px"'));
  return group('bridgeTrack',rect(0,0,1180,820,0,'#ffefacc4')+defs()+frame(tray))
}
registerType('build3d',{
  title:'つみき づくり',name:'積み木作り',field:'#edeaff',bar:'#8573d9',spec,generate,background,preview,draw,bridge,answer,describe,
  action:a=>{if(!a.startsWith('build3d-'))return false;const [,key,i]=a.split('-');answer(key,+i);return true},
  hint:(t,v)=>v
});
