import {registerType,legacyLevel,pick,shuffle,range,repeat,g,box,dot,line,group,spark,question} from '../core.js';
import {transform} from './tsunagu.js';
import {indices,same,reduceClues,cell,frame,gridLines,panel,button,passive,warn,boardState,edit,play,hint,operate} from '../puzzle.js';

const modes=['small','two','five','long','connected','few','six','standard','large','diagonal',
 'minimal','continue','symmetric','passage','order','maximum','restore','branch','stop','final'];
function spec(lv,st){
 const n=lv<=2?4:lv<=6||lv===8&&st<3?5:lv===20?7:6;
 const count=[11,10,15,13,11,10,16,n===5?12:15,13,13,0,10,14,12,11,12,0,10,10,0][lv-1];
 const blacks=lv===1?2+(st>3):lv===2?3:n===5?5+(st>3):n===6?7+(st>2)+(st>4):10+(st>2);
 return {lv,st,n,count:Math.max(0,count-st+1),blacks,mode:modes[lv-1],legacy:legacyLevel(lv)}
}
const bit=i=>1n<<BigInt(i);
function graph(n){
 const ids=indices(n*n);
 const rays=ids.map(i=>[-1,1,-n,n].map(d=>{
  const ray=[];
  for(let j=i+d;j>=0&&j<n*n&&(Math.abs(d)===n||Math.floor(j/n)===Math.floor(i/n));j+=d)ray.push(j);
  return ray
 }));
 const near=rays.map(a=>a.filter(r=>r.length).map(r=>r[0]));
 const neighbors=near.map(a=>a.reduce((m,i)=>m|bit(i),0n));
 return {ids,rays,near,neighbors,full:bit(n*n)-1n}
}
function connected({full,neighbors},black){
 let left=full^black,open=left&-left;
 if(!open)return false;
 while(open){
  left&=~open;
  // 隣接する白マスを幅優先でたどる。盤は最大49マス。
  let next=0n;
  for(let m=open;m;m&=m-1n)next|=neighbors[Math.log2(Number(m&-m))];
  open=next&left
 }
 return !left
}
function sight(net,grid,i){
 const seen=[i],walls=[];
 for(const ray of net.rays[i])for(const j of ray){
  if(grid[j]===1){walls.push(j);break}
  seen.push(j)
 }
 return {seen,walls}
}
// 四方向それぞれに、白が続く長さとその先の黒を割り当てる。
// 黒の隣は必ず白。途中で白黒の両方が必要になった組は採用しない。
function patterns({rays,neighbors},i,v){
 const out=[];
 function add(d,left,w,b){
  if(d===4){if(!left)out.push([w,b]);return}
  const ray=rays[i][d];
  for(let k=0;k<=ray.length&&k<=left;k++){
   const j=ray[k];
   if(j==null)add(d+1,left-k,w,b);
   else{
    const white=w|neighbors[j],black=b|bit(j);
    if(!(white&black))add(d+1,left-k,white,black);
    w|=bit(j)
   }
  }
 }
 add(0,v-1,bit(i),0n);return out
}
function search(net,clues,initial,groups,connect=true){
 const answers=[];
 let white=0n,black=0n;
 for(const i of net.ids){
  if(clues[i]||initial[i]===2)white|=bit(i);
  if(initial[i]===1){black|=bit(i);white|=net.neighbors[i]}
 }
 function visit(w,b,pending){
  if(w&b||answers.length>=2)return;
  if(pending.length){
   let best,others=[];
   for(const group of pending){
    const rest=group.filter(([u,v])=>!(u&b||v&w));
    if(!rest.length)return;
    if(rest.length===1){w|=rest[0][0];b|=rest[0][1]}
    else if(!best||rest.length<best.length){
     if(best)others.push(best);
     best=rest
    }else others.push(rest)
   }
   if(best){
    for(const [u,v] of best){
     visit(w|u,b|v,others);
     if(answers.length>=2)return
    }
    return
   }
  }
  if(connect&&!connected(net,b))return;
  // どこからも見えないマスも両色を調べる。すでに分断された白領域は黒を足しても合流しない。
  const free=net.full^(w|b);
  if(!free){answers.push(net.ids.map(i=>Number(!!(b&bit(i)))));return}
  const next=free&-free;
  visit(w|next,b,[]);
  visit(w|net.neighbors[Math.log2(Number(next))],b|next,[])
 }
 visit(white,black,groups.filter((_,i)=>clues[i]));return answers
}
export function solve({n,clues,initial},connect=true){
 const net=graph(n);
 return search(net,clues,initial,clues.map((v,i)=>v?patterns(net,i,v):[]),connect)
}
function place(net,{lv,n,blacks}){
 const symmetric=lv===13,order=shuffle(net.ids);
 let b=0n,num=0;
 const target=symmetric?8:blacks;
 if(lv===2)order.unshift(1,n*2);
 if(lv===10)order.unshift(n+1,2*n+2);
 if(lv===14)order.unshift(n,n+2,n+4);
 for(const i of order){
  if(num>=target)break;
  if((lv===4||lv===9||lv===16)&&(i%n===2||Math.floor(i/n)===2)||lv===14&&i<n)continue;
  const j=symmetric?n*n-1-i:i,candidate=bit(i)|bit(j);
  if(b&candidate||b&(net.neighbors[i]|net.neighbors[j]))continue;
  if(connected(net,b|candidate)){b|=candidate;num+=symmetric?2:1}
 }
 const at=transform(n);
 return net.ids.map(i=>Number(!!(b&bit(at(i)))))
}
function generate(cfg){
 const {n,st,lv,count}=cfg,net=graph(n),{ids}=net;
 for(let pass=0;pass<=8;pass++){
  // 連結と場合分けが必要な局面が続けて得られなかった時の原図。
  const preset=pass<8?null:lv===5?[[3,5,12,14,20],[8,15,19,22,23]]:
   lv===18?[[5,7,12,16,25,30,35],[6,8,13,15,17,18,21,29,31]]:null;
  const solution=preset?ids.map(i=>+preset[0].includes(i)):place(net,cfg);
  const clues=ids.map(i=>solution[i]?0:sight(net,solution,i).seen.length);
  if(clues.includes(1)||!solution.includes(1))continue;
  const keep=[],initial=ids.map(()=>0),large=Math.max(...clues);
  if(lv===2||lv===4||lv===9||lv===16){
   const v=lv===2?2:large;
   if(!clues.includes(v)||lv===4&&v<n+2)continue;
   keep.push(pick(ids.filter(i=>clues[i]===v)))
  }
  let marked=-1,missing,options=[],branch=-1;
  if(lv===12){
   for(const v of pass===8?[1]:[0,1])for(const i of shuffle(ids.filter(i=>solution[i]===v)).slice(0,5-Math.floor(st/2))){
    initial[i]=v?1:2;clues[i]=0
   }
  }
  if(lv===17){
   marked=pick(ids.filter(i=>clues[i]));missing=clues[marked];clues[marked]=0;
   options=shuffle([missing,...shuffle(range(2,2*n-1).filter(v=>v!==missing)).slice(0,st)]);
   ids.forEach(i=>initial[i]=solution[i]?1:2)
  }
  const groups=clues.map((v,i)=>v?patterns(net,i,v):[]);
  const unique=()=>search(net,clues,initial,groups).length===1;
  if(!unique())continue;
  if(preset)ids.forEach(i=>{if(!preset[1].includes(i))clues[i]=0});
  else if(lv!==17)reduceClues(clues,0,lv===5?0:count,unique,keep,lv===13);
  if(lv===5){
   // 白の連結が決め手である範囲で、導入用の手がかりを戻す。
   const loose=search(net,clues,initial,groups,false);
   if(loose.length<2)continue;
   const other=loose.find(a=>!same(a,solution));
   for(const i of shuffle(ids)){
    if(clues.filter(Boolean).length>=count)break;
    if(!clues[i]&&!solution[i]&&!other[i]&&groups[i].length){
     const v=sight(net,solution,i).seen.length;
     if(v===sight(net,other,i).seen.length)clues[i]=v
    }
   }
  }

  if(lv===18){
   // 仮に一つの手がかりを外すと色が変えられるマスを見つける。
   for(const i of shuffle(ids))if(clues[i]){
    const v=clues[i];clues[i]=0;
    const alt=search(net,clues,initial,groups).find(a=>!same(a,solution));
    clues[i]=v;
    if(alt)branch=ids.find(j=>!clues[j]&&alt[j]!==solution[j])??-1;
    if(branch>=0)break
   }
   if(branch<0)continue
  }
  // L15 では、最初に見通しの組み合わせが少ない手がかりに注目する。
  const order=lv===15?ids.filter(i=>clues[i]).sort((i,j)=>groups[i].length-groups[j].length):[];
  const answers=search(net,clues,initial,groups);
  if(answers.length!==1||!same(answers[0],solution))continue;
  return boardState({...cfg,type:'kuromasu',clues,solution,marked,missing,options,branch,order},initial)
 }
 throw Error('くろますの配置を確認できません')
}
export function conflict({n,clues,grid,initial}){
 const net=graph(n),bad=new Set();
 let black=0n;
 for(const i of net.ids){
  if(initial[i]&&(initial[i]===1)!==(grid[i]===1))bad.add(i);
  if(grid[i]===1){
   black|=bit(i);
   if(clues[i]||net.near[i].some(j=>grid[j]===1))bad.add(i)
  }else if(clues[i]&&sight(net,grid,i).seen.length!==clues[i])bad.add(i)
 }
 if(!connected(net,black))grid.forEach((v,i)=>{if(v===1)bad.add(i)});
 return [...bad]
}

const field='#e0f5ed',bar='#146c69',dark='#243344',teal='#138479',gold='#ffc947';
function dots(v,ink=dark){
 const rows=Math.ceil(v/5);
 return repeat(v,i=>{
  const row=Math.floor(i/5),cols=Math.min(5,v-row*5);
  return dot(17*(i%5-(cols-1)/2),22*(row-(rows-1)/2),6.9,ink)
 })
}
function wall(fixed){
 return box(-47,-47,94,94,10,'#111b2a')+box(-47,-47,94,87,10,dark)+
  line('M-34 9V-23Q-34 -34 -21 -34H8','#465970',6)+(fixed?dot(30,-30,6,'#abcfdb'):'')
}
function board(t,finish=false){
 const {n,clues,initial,grid,focus,lv}=t,net=graph(n);
 const {seen,walls}=focus<0?{seen:[],walls:[]}:sight(net,grid,focus);
 const suggested=lv===15&&t.history.length<5-t.st?t.order.find(i=>sight(net,grid,i).seen.length!==clues[i]):-1;
 const stopped=lv===19&&grid[t.last]===1?net.ids.filter(i=>clues[i]&&sight(net,grid,i).walls.includes(t.last)):[];
 const faces=grid.map((v,i)=>{
  const lit=seen.includes(i),reverse=lv===17,clue=clues[i];
  const x=i%n,y=Math.floor(i/n),delay=.84*(x+y)/(2*n-2);
  const active=i===focus,block=walls.includes(i),fixed=initial[i]>0;
  let face=box(-50,-50,100,100,0,active?gold:lit?'#fcf0a8':i===t.branch?'#ffead0':clue?'#d8f4ef':'#fffefa');
  if(lit){
   const d=Math.abs(x-focus%n)+Math.abs(y-Math.floor(focus/n));
   face+=group('bridgeRay bridgeGlow',box(-48,-48,96,96,9,'#ffcd43'),'style="--delay:'+d*.085+'s"')
  }
  if(v===1){
   face+=finish?group('bridgeJoin',wall(false)+spark(29,-28,11),
    'style="--dx:0px;--dy:-70px;animation-delay:'+delay+'s;animation-duration:.44s"'):wall(fixed);
   if(block)face+=box(-43,-43,86,86,8,'none',gold,6)
  }else if(i===t.marked&&!clue)face+=box(-44,-44,88,88,12,gold)+question(0,0,.85,bar);
  else if(clue)face+=dots(clue);
  else if(v===2&&!reverse)face+=dot(0,0,26,'white',teal,fixed?9:4);
  if(!finish&&(i===suggested||stopped.includes(i)))face+=box(-44,-44,88,88,10,'none',gold,5);
  if(!reverse&&t.hint?.includes(i))face+=warn();
  return cell(i,n,finish||reverse||fixed?face:button('kuromasu',i,face,clue?'みえる ます':'いろを かえる'))
 }).join('');
 return frame(n,faces+gridLines(n),bar,finish)
}
function diagram(t){
 if(t.focus>=0){
  const v=sight(graph(t.n),t.grid,t.focus).seen.length,target=t.clues[t.focus];
  return box(-137,-160,274,320,34,'white')+g(0,-78,dots(target),2.1)+
   line('M-110 0H110','#ceedec',4)+g(0,78,dots(v,v===target?teal:'#bf5d29'),2.1)
 }
 return box(-145,-160,290,320,33,'white')+g(-100,-100,
  repeat(9,i=>cell(i,3,box(-49,-49,98,98,3,[1,3,4,5].includes(i)?'#ffeda8':'#edfaf8','#a8cfc7',2)+
   (i===7?wall(false):i===4?dots(4):''))),.67)+
  line('M0 -62V-23M-60 0H-40M40 0H60',teal,6)+
  dot(0,-62,8,teal)+dot(-60,0,8,teal)+dot(60,0,8,teal)
}
function draw(t){return board(t)+panel(t,bar,diagram(t),v=>g(0,0,dots(v),t.options.length>3?1.25:1.8))}
function answer(k){
 play(k,conflict,(t,key)=>{
  const i=+key;
  if(t.grid[i]==null||t.initial[i])return;
  if(t.clues[i]){t.focus=t.focus===i?-1:i;return}
  edit(t,i,(t.grid[i]+1)%3)
 })
}
function bridge(t){
 return t?.grid?.length?group('bridgeTrack',box(0,0,1180,820,0,field)+board(t,true)):''
}
function preview(){
 return g(-150,63,box(-6,-6,312,312,13,bar)+box(0,0,300,300,0,'white')+
  [0,2,0,2,0,3,0,3,0].map((v,i)=>cell(i,3,v?dots(v):[0,4].includes(i)?wall(false):'')).join('')+gridLines(3))
}
registerType('kuromasu',{
 title:'くろます',name:'くろます',field,bar,preview,spec,generate,draw,bridge,answer,
 action:a=>operate('kuromasu',answer,a),hint,describe:t=>({part:'gem',number:t.solution.filter(Boolean).length,color:t.color})
});
