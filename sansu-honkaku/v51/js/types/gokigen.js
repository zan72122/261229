import {registerType,legacyLevel,pick,shuffle,g,box,dot,line,group,spark,question} from '../core.js';
import {indices,same,reduceClues,cell,frame,gridLines,panel,pips,button,passive,warn,flash,boardState,edit,play,hint,operate} from '../puzzle.js';

const modes=['small','all','gaps','border','wide','loop','few','standard','six','extremes',
 'chain','sparse','symmetric','continue','minimal','parity','restore','branch','ends','large'];
function spec(lv,st){
 const n=lv===1?3:lv<=4?4:lv<=8?5:6;
 const count=[16,25,23,20,28,24,19,20,30,28,26,22,24,20,0,23,0,22,22,0][lv-1];
 return {lv,st,n,count:Math.max(0,count-(lv<3?0:st-1)),mode:modes[lv-1],legacy:legacyLevel(lv)}
}
// 空欄=-1、右下がり=0、右上がり=1。格子点はマスと別に (n+1) 列で数える。
function graph(n){
 const incident=indices((n+1)**2).map(()=>[]);
 const ends=indices(n*n).map(i=>{
  const p=i+Math.floor(i/n),pair=[[p,p+n+2],[p+1,p+n+1]];
  pair.forEach((edge,d)=>edge.forEach(v=>incident[v].push([i,d])));
  return pair
 });
 return {incident,ends}
}
function degree({incident},grid){
 return incident.map(links=>links.filter(([i,d])=>grid[i]===d).length)
}
function forest({ends,incident},grid){
 const roots=indices(incident.length);
 function root(i){
  while(roots[i]!==i)i=roots[i];
  return i
 }
 for(let i=0;i<grid.length;i++)if(grid[i]>=0){
  const [a,b]=ends[i][grid[i]],u=root(a),v=root(b);
  if(u===v)return false;
  roots[u]=v
 }
 return true
}
function search(net,clues,initial,noLoops=true){
 const answers=[];
 function visit(a){
  let changed=true;
  while(changed){
   changed=false;
   for(let p=0;p<clues.length;p++){
    let need=clues[p],open=0;
    if(need<0)continue;
    for(const [i,d] of net.incident[p]){
     if(a[i]<0)open++;
     else if(a[i]===d)need--
    }
    if(need<0||need>open)return;
    if(open&&(need===0||need===open)){
     for(const [i,d] of net.incident[p])if(a[i]<0)a[i]=need?d:1-d;
     changed=true
    }
   }
  }
  if(noLoops&&!forest(net,a))return;
  const i=a.indexOf(-1);
  if(i<0){answers.push(a);return}
  for(const d of [0,1]){
   const next=a.slice();next[i]=d;visit(next);
   if(answers.length>=2)return
  }
 }
 visit(initial.slice());return answers
}
export function solve({n,clues,initial},noLoops=true){
 return search(graph(n),clues,initial,noLoops)
}
function construct(n,net,lv,fallback){
 const a=Array(n*n).fill(-1),ids=indices(n*n);
 if(lv===11)for(let i=0;i<n;i++)a[n*2+i]=i%2;
 if(lv===10){
  const j=n*2+2;
  a[0]=a[j+1]=a[j+n]=1;a[j]=a[j+n+1]=0
 }
 if(lv===13&&fallback)return ids.map(i=>+(i%n===0||i%n===n-1));
 for(const i of shuffle(ids))if(a[i]<0){
  const j=lv===13?a.length-1-i:i;
  a[i]=a[j]=pick([0,1]);
  if(!forest(net,a)){
   a[i]=a[j]=1-a[i];
   if(!forest(net,a))return
  }
 }
 return a
}
function generate(cfg){
 const {lv,n,st,count}=cfg,net=graph(n),ids=indices(n*n),vertices=indices((n+1)**2);
 const loop=[6,18,20].includes(lv);
 for(let pass=0;pass<=8;pass++){
  const fallback=pass===8,mask=fallback&&loop?(n===5?'1010111110011110010011000':'000100111101001111110001010000000011'):null;
  const solution=mask?[...mask].map(Number):construct(n,net,lv,fallback);
  if(!solution||!forest(net,solution))continue;
  const clues=degree(net,solution),initial=ids.map(()=>-1),keep=[];
  let marked=-1,missing,options=[],branch=-1;
  const unique=()=>search(net,clues,initial).length===1;
  if(lv===17){
   initial.splice(0,n*n,...solution);
   marked=pick(vertices.filter(p=>net.incident[p].length===4));
   missing=clues[marked];clues[marked]=-1;
   options=shuffle([missing,...shuffle(indices(5).filter(v=>v!==missing)).slice(0,Math.min(st+1,4))])
  }else{
   if(loop){
    // 消した四隅の本数では判別できず、反転すると輪になるマスを一つ作る。
    for(const i of shuffle(ids)){
     const alt=solution.slice();alt[i]=1-alt[i];
     if(forest(net,alt))continue;
     const points=net.ends[i].flat(),saved=points.map(p=>clues[p]);
     points.forEach(p=>clues[p]=-1);
     if(unique()){branch=i;break}
     points.forEach((p,j)=>clues[p]=saved[j])
    }
    if(branch<0)continue
   }
   if(lv===4)keep.push(0,n,n*(n+1),(n+1)**2-1,1,n+1);
   if(lv===10)keep.push(clues.indexOf(4),clues.indexOf(0));
   if(lv===14)for(const i of shuffle(ids).slice(0,10-st))initial[i]=solution[i];
   reduceClues(clues,-1,count,unique,keep,lv===13)
  }
  const answers=search(net,clues,initial);
  if(answers.length!==1||!same(answers[0],solution)||loop&&search(net,clues,initial,false).length<2)continue;
  return boardState({...cfg,type:'gokigen',clues,solution,marked,missing,options,branch},initial)
 }
 throw Error('斜線の配置を確認できません')
}
export function conflict({n,grid,clues,initial}){
 const net=graph(n),counts=degree(net,grid),bad=new Set();
 grid.forEach((d,i)=>{if(d!==0&&d!==1||initial[i]!==-1&&initial[i]!==d)bad.add(i)});
 clues.forEach((v,p)=>{
  if(v>=0&&counts[p]!==v)for(const [i] of net.incident[p])bad.add(i)
 });
 // 一本を除いても両端がつながるなら、その線は輪の一部。
 for(const [i,d] of grid.entries())if(d===0||d===1){
  const [from,to]=net.ends[i][d],seen=new Set([from]);
  for(const p of seen)for(const [j,s] of net.incident[p])if(i!==j&&grid[j]===s){
   for(const x of net.ends[j][s])seen.add(x)
  }
  if(seen.has(to))bad.add(i)
 }
 return [...bad]
}

const field='#f2ebff',bar='#54428d',violet='#7455c7',mint='#008779',berry='#e34054';
function badge(v,fill,ink){
 return v?dot(0,2,27,bar)+dot(0,0,27,fill,ink,2.8)+pips(v,ink,19):dot(0,0,16,fill,ink,3.5)
}
const slash=d=>d?'M-50 50L50 -50':'M-50 -50L50 50';
function board(t,finish=false){
 const {grid,n,initial,clues,lv,last}=t,net=graph(n),counts=degree(net,grid);
 const pos=p=>[100*(p%(n+1)),100*Math.floor(p/(n+1))];
 const parity=p=>(p%(n+1)+Math.floor(p/(n+1)))%2;
 const color=p=>lv===16&&parity(p)?'#da6c23':violet;
 const ends=last>=0&&grid[last]>=0?net.ends[last][grid[last]]:[];
 let faces='',lines='',marks='';
 grid.forEach((d,i)=>{
  const fixed=initial[i]>=0,bad=lv!==17&&t.hint?.includes(i);
  const face=box(-50,-50,100,100,0,fixed&&lv!==17?'#e0f3ee':i===t.branch&&lv===18?'#ffe5af':d<0?'#fffcf5':'white');
  faces+=cell(i,n,fixed||finish?face:button('gokigen',i,face,'ななめの せん'));
  if(d>=0){
   const [p]=net.ends[i][d],ink=bad?berry:fixed&&lv!==17?mint:color(p);
   let wire=line(slash(d),ink,10,last===i&&!finish?'pathLength="1" class="diffPair"':'');
   if(finish)wire+=line(slash(d),'#ffa916',9,'pathLength="1" class="bridgeStroke" style="--delay:'+(.88*(i%n+Math.floor(i/n))/(2*n-2))+'s"');
   lines+=cell(i,n,wire)
  }
  if(bad)lines+=cell(i,n,warn())
 });
 clues.forEach((v,p)=>{
  const [x,y]=pos(p),match=counts[p]===v&&net.incident[p].every(([i])=>grid[i]>=0);
  const ink=counts[p]>v?berry:lv===16?color(p):match?mint:bar;
  let mark=p===t.marked&&v<0?dot(0,0,30,'#ffdf84',bar,3)+question(0,0,.57,bar):
   v<0?dot(0,0,lv===16?10:6,lv===16?color(p):'#95a1c9','white',2):
    badge(v,match?'#d4f9eb':'white',ink);
  if(finish)mark+=flash(spark(0,0,31,'#ffd332'),.9*(x+y)/(200*n));
  else if(ends.includes(p)&&(lv===19||lv===16||lv<=2&&t.st<=3))mark+=flash(dot(0,0,32,'none','#ffac23',5),0);
  marks+=g(x,y,mark,Math.min(1,3/n+.49))
 });
 return frame(n,faces+gridLines(n)+passive(lines+marks),bar,finish)
}
function diagram(){
 const post=(x,y)=>dot(x,y,9,'white',bar,4);
 return box(-137,-176,274,352,38,'#ffffffd6')+
  line('M-91 -61L-25 -127L41 -61L103 -123',violet,10)+
  post(-91,-61)+post(41,-61)+post(103,-123)+g(-25,-127,badge(2,'white',bar),1.12)+
  line('M-80 67L0 -13L80 67L0 147Z',violet,9)+post(-80,67)+post(0,-13)+post(80,67)+post(0,147)+
  line('M-39 28L39 106M39 28L-39 106',berry,12)
}
function draw(t){return board(t)+panel(t,bar,diagram(),v=>g(0,0,badge(v,'white',bar),1.7))}
function answer(k){
 play(k,conflict,(t,i)=>{
  if(t.initial[i]===-1)edit(t,+i,t.grid[i]===1?-1:t.grid[i]+1)
 })
}
function bridge(t){
 return t?.grid?.length?group('bridgeTrack',box(0,0,1180,820,0,field)+board(t,true)):''
}
function preview(){
 return g(-132,82,box(-7,-7,314,314,12,'white',bar,6)+gridLines(3)+
  line('M0 0L100 100L200 0M0 200L100 100L200 200L300 100M200 200L100 300',violet,12)+
  g(100,100,badge(4,'white',bar),1.36)+g(200,200,badge(3,'white',bar),1.36)+
  g(100,300,badge(1,'white',bar),1.22)+g(300,100,badge(1,'white',bar),1.22),.88)
}
function describe({n,solution,color}){
 const d=260/n;
 const cut=solution.map((s,i)=>{
  const x=i%n*d-130,y=Math.floor(i/n)*d-130;
  return [[x,y+s*d],[x+d,y+(1-s)*d],[x,y+(1-s)*d]].map(p=>p.map(Math.round))
 });
 return {part:'shape',kind:'square',number:cut.length,cut,colors:solution.map(v=>(v+color)%6),color}
}
registerType('gokigen',{
 title:'ごきげん ななめ',name:'ごきげん ななめ',field,bar,preview,spec,generate,draw,bridge,answer,
 action:a=>operate('gokigen',answer,a),hint,describe
});
