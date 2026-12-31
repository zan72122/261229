import {registerType,legacyLevel,pick,shuffle,g,dot,box,line,group,repeat,question} from '../core.js';
import {transform} from './tsunagu.js';
import {indices,same,cell,frame,gridLines,button,passive,warn,panel,boardState,edit,play,hint,operate} from '../puzzle.js';

const modes=['square','connect','rim','five','gap','diagonal','fewer','standard','cut','seven',
 'paths','corner','continue','minimal','order','boundary','restore','branch','both','extreme'];
function spec(lv,st){
 const n=lv<4?4:lv<7?5:lv<10?6:lv===20?8:7;
 const base=[15,12,11,19,15,15,19,17,16,23,21,20,18,0,17,15,49,16,15,0][lv-1];
 return {lv,st,n,count:lv===17?48:Math.max(0,base-st+1),mode:modes[lv-1],legacy:legacyLevel(lv)}
}
function graph(n){
 const ids=indices(n*n),blocks=[],rim=[];
 for(let i=0;i<n-1;i++)rim.push(i);
 for(let i=0;i<n-1;i++)rim.push(n*i+n-1);
 for(let i=0;i<n-1;i++)rim.push(n*n-1-i);
 for(let i=n-1;i>0;i--)rim.push(i*n);
 const near=ids.map(i=>{
  if(i%n<n-1&&i<n*n-n)blocks.push([i,i+1,i+n+1,i+n]);
  return [i-n,i+n,i%n?i-1:-1,i%n<n-1?i+1:-1].filter(j=>j>=0&&j<n*n)
 });
 return {ids,blocks,near,rim}
}
// 空きマスをすべて使っても同色に到達できなければ、その枝では連結できない。
function possible({near},a,v){
 const first=a.indexOf(v);
 if(first<0)return true;
 const seen=new Uint8Array(a.length),queue=[first];seen[first]=1;
 for(const i of queue)for(const j of near[i])if(!seen[j]&&(!a[j]||a[j]===v)){
  seen[j]=1;queue.push(j)
 }
 return a.every((x,i)=>x!==v||seen[i])
}
function search(net,clues,construct=false,budget=Infinity){
 const {ids,near,blocks,rim}=net,out=[];
 function visit(a){
  if(--budget<0)return;
  let change=true;
  while(change){
   change=false;
   for(const block of blocks){
    let empty=0,gap,white=0;
    for(const i of block)if(!a[i]){empty++;gap=i}else if(a[i]===1)white++;
    if(empty>1)continue;
    // 単色の四角と、両色の接続が必ず交差する市松模様を除く。
    if(!empty){
     if(!white||white===4||a[block[0]]===a[block[2]]&&a[block[1]]===a[block[3]])return
    }else{
     const k=block.indexOf(gap),v=a[block[(k+1)%4]];
     if(v!==a[block[(k+3)%4]])continue;
     a[gap]=3-a[block[(k+2)%4]];change=true
    }
   }
  }
  // 外周に両色が現れたら、同色に挟まれた弧はその色で確定する。
  let changes=0,prev=-1,begin=-1;
  for(let k=0;k<rim.length;k++)if(a[rim[k]]){
   if(prev>=0&&a[rim[k]]!==a[rim[prev]])changes++;
   if(begin<0)begin=k;
   prev=k
  }
  if(changes>2)return;
  if(changes){
   const start=prev;
   for(let k=begin;k<=start;k++)if(a[rim[k]]){
    if(a[rim[prev]]===a[rim[k]])for(let j=(prev+1)%rim.length;j!==k;j=(j+1)%rim.length){
     a[rim[j]]=a[rim[k]];change=true
    }
    prev=k
   }
   if(change){visit(a);return}
  }
  if(!possible(net,a,1)||!possible(net,a,2))return;
  let next=-1,best=-1;
  for(const i of ids)if(!a[i]){
   let score=0;
   for(const j of near[i])if(a[j])score++;
   if(score>best){best=score;next=i}
  }
  if(next<0){
   if(a.includes(1)&&a.includes(2))out.push(a);
   return
  }
  const first=construct?pick([1,2]):1;
  for(const v of [first,3-first]){
   const copy=a.slice();copy[next]=v;visit(copy);
   if(budget<0||out.length>=(construct?1:2))return
  }
 }
 visit(clues.slice());return budget<0?null:out
}
export function solve({n,clues}){return search(graph(n),clues)}
function complete(net,n){
 const at=transform(n),seed=net.ids.map(()=>0);
 seed[pick(net.ids)]=1;
 const result=search(net,seed,true,600)?.[0];
 // 櫛形の両色の道も使える。外周の両側を幹にして内側の列を交互につなぐ。
 const a=result||net.ids.map(i=>i%n===0?1:i%n===n-1?2:1+Math.floor(i/n)%2);
 return net.ids.map(i=>a[at(i)])
}
// 難問の原図。1・2が残す手がかり、w・b は解にだけ現れる丸。
// 削減中に探索上限に達したときだけ使い、通常と同じく最後に解を数え直す。
const minimal={
 7:['bbbbbbbbww1bwbb2bw11bbwwwbwbb12w2wbww2w2wb12bbbbb','bbbbbbbbw2wbwbbwwwb1b2w2w1wb1wb22wbbw2wwwbb2bbbbb',
  'wwwwwwwwbb1bbwwbwwwbwwb1b1bwwbwbbb1wb2b1b2www1ww2','1wwwwww2bbbbbw1bw1wbww1wbwbwwb1b2bwwbbb1bwwwwwwww',
  'bbbbbbbbwww1wbbwbb1bbb2bwwwb2w1wbwb1wbw2wb2bbbbbb'],
 8:['w1wb2bbbwbb2wbwbwbwww1wbw1w2wb2bwbbb2bwbw1b1wwwbwbbb12wbwwww12bb','bbbbbbbbbwwb1wwbbb1bb1bbbwwbw1wbbbw11bbbbw1b1b1bbw2bw1wb2ww2bbbb',
  'bbbbbbbbbw2w2wwbbw2wbb1bbwww2ww2bw2wwwbbbwb2bw2wbwww2wwwbbbbbb21','wwwwwwwwwbbbb1bwwb1wb1bwwbb1bbbww1bw1wbw1bbbbw1ww2wwbbbw2bb1wwww',
  'wwwwwwwwwbw2bwbww2wwb2bw1bbwww2wwwbbwbbwbwwb2bwwbbbb1bbw2w1wwwww']
};
function generate(cfg){
 const {n,lv,st,count}=cfg,net=graph(n),{ids,rim,blocks}=net;
 for(let pass=0;pass<6;pass++){
  const at=transform(n),intro=lv===1&&pass===5,solution=[];
  const preset=!count&&pass>=1?minimal[n][(pass+st-2)%minimal[n].length]:null;
  const reverse=pick([true,false]);
  if(intro)[...'2222121211121222'].forEach((v,i)=>solution[at(i)]=+v);
  else if(preset)[...preset].forEach((c,i)=>{
   const v=c==='w'||c==='1'?1:2;solution[at(i)]=reverse?3-v:v
  });
  else solution.push(...complete(net,n));
  const clues=solution.slice();
  if(preset)[...preset].forEach((c,i)=>{if(c==='w'||c==='b')clues[at(i)]=0});
  let order=shuffle(ids),branch=-1,marked=-1,missing,options=[];
  if(intro)order=[4,5,6,10,13].map(at);
  if([3,12,16].includes(lv))order.sort((i,j)=>+rim.includes(j)-rim.includes(i));
  if(lv===6)order.sort((i,j)=>+forced(i)-forced(j));
  if([2,5,9,11,18,19].includes(lv)){
   branch=order.find(i=>{
    const a=solution.slice();a[i]=3-a[i];
    return !forced(i)&&!possible(net,a,solution[i])
   })??-1;
   if(branch>=0)order.unshift(branch)
  }
  function forced(i){
   return blocks.some(p=>p.includes(i)&&p.every(j=>j===i||solution[j]!==solution[i]))
  }
  let left=clues.filter(Boolean).length,incomplete=false;
  for(const i of order){
   if(preset||left<=count)break;
   if(!clues[i])continue;
   if(lv===1&&!blocks.some(p=>p.includes(i)&&p.every(j=>j===i||clues[j]===3-solution[i])))continue;
   clues[i]=0;
   const result=search(net,clues,false,800);
   if(!result&&!count){incomplete=true;break}
   if(result?.length===1)left--;else clues[i]=solution[i]
  }
  if(incomplete||left===ids.length||lv===1&&left>count)continue;
  if([2,5,9,11,18,19].includes(lv)){
   // 未確定を反対色に仮置きしても、残る全空きマスを介してつながるかを再検査。
   const gap=ids.find(i=>{
    if(clues[i])return false;
    const a=clues.slice();a[i]=3-solution[i];
    return !possible(net,a,solution[i])
   });
   if(gap!=null)branch=gap;
   else if([5,9,18].includes(lv)&&pass<3)continue
  }
  if(lv===17){marked=clues.indexOf(0);missing=solution[marked];options=shuffle([1,2])}
  const answers=search(net,clues);
  if(answers.length!==1||!same(answers[0],solution))continue;
  const t=boardState({...cfg,type:'yinyang',solution,clues,marked,missing,options,branch},clues.slice());
  if(lv===13)for(const i of shuffle(ids.filter(i=>!clues[i])).slice(0,7-st))t.initial[i]=t.grid[i]=solution[i];
  return t
 }
 throw Error('白黒の連結を確認できません')
}
export function conflict({n,clues:initial,grid:a}){
 const net=graph(n),bad=new Set(net.ids.filter(i=>![1,2].includes(a[i])||initial[i]&&a[i]!==initial[i]));
 for(const block of net.blocks)if(block.every(i=>a[i]===a[block[0]]))for(const i of block)bad.add(i);
 for(const v of [1,2])if(!possible(net,a,v))for(const i of net.ids)if(a[i]===v&&!initial[i])bad.add(i);
 return [...bad]
}

const field='#e4effc',bar='#3e528b',ink='#23253c';
function stone(v){
 return !v?dot(0,0,7,'#b2c5d6'):dot(0,4,33,'#51638747')+
  dot(0,0,32,v===1?'white':ink,v===1?'#52617c':ink,4)+dot(-10,-12,7,v===1?'#f0f7ff':'#515773')
}
function board(t,finish=false){
 const {n,grid,lv}=t,{near,rim}=graph(n);
 let links='',faces='',marks='';
 const focus=t.last>=0?t.last:t.branch;
 grid.forEach((v,i)=>{
  const fixed=t.clues[i],reverse=lv===17,edge=[3,12,16].includes(lv)&&rim.includes(i);
  const guide=!finish&&(lv===18&&i===focus||lv===15&&t.history.length<5-t.st&&!v&&near[i].filter(j=>grid[j]).length>=3);
  let base=box(-50,-50,100,100,0,guide?'#ffef9e':fixed?'#d5e4fb':edge?'#fff4df':'#fffefa');
  if(fixed&&!finish&&!reverse)base+=dot(37,-37,5,bar);
  faces+=cell(i,n,finish||fixed||reverse?base:button('yinyang',i,base,'まるの いろを かえる'));
  if(v&&(finish||lv===19||lv<=3||lv===11))for(const j of near[i])if(j>i&&grid[j]===v){
   const d=j===i+1?'M0 0H100':'M0 0V100';
   links+=cell(i,n,line(d,ink,18)+(v===1?line(d,'white',11):''))
  }
  let face=reverse&&!v?question(0,0,.8,bar):stone(v);
  if(!reverse&&t.hint?.includes(i))face+=warn();
  if(finish){
   const phase=(i%n+Math.floor(i/n))/(2*n-2);
   face=group('bridgeHop',face,'style="--hop:-18px;--delay:'+(v===1?phase*.55:.39+(1-phase)*.55)+'s"')
  }
  marks+=cell(i,n,face)
 });
 return frame(n,faces+gridLines(n)+passive(links+marks),bar,finish)
}
function diagram(){
 const row=repeat(3,i=>g((i-1)*90,-111,stone(i),.92));
 const pair=repeat(2,i=>g(0,i*88,line('M-84 0H84',ink,19)+(i?'':line('M-84 0H84','white',12))+
  repeat(3,j=>g((j-1)*84,0,stone(i+1),.94))));
 return box(-150,-172,300,337,30,'white')+row+line('M-55 -111h14m-6 -6l6 6 -6 6M42 -111h10m-6 -6l6 6 -6 6',bar,4)+
  line('M-119 -57H119','#dfe6f7',4)+g(0,7,pair)
}
function draw(t){return board(t)+panel(t,bar,diagram(),v=>g(0,0,stone(v),1.34))}
function answer(k){
 play(k,conflict,(t,key)=>{
  const i=+key;
  if(t.grid[i]!=null&&!t.clues[i])edit(t,i,(t.grid[i]+1)%3)
 },(t,v)=>{t.clues[t.marked]=t.grid[t.marked]=v})
}
function bridge(t){return t?.grid?.length?group('bridgeTrack',box(0,0,1180,820,0,field)+board(t,true)):''}
function preview(){
 return g(-150,64,box(-7,-7,314,314,19,bar)+box(0,0,300,300,15,'#e3effd')+gridLines(3)+
  [1,1,2,1,0,2,1,2,2].map((v,i)=>cell(i,3,stone(v))).join(''))
}
registerType('yinyang',{
 title:'くろまる しろまる',name:'くろまる しろまる',field,bar,preview,spec,generate,draw,bridge,answer,
 action:a=>operate('yinyang',answer,a),hint,describe:t=>({part:'gem',number:1,color:t.color})
});
