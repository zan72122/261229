// 正方形の盤に共通する編集、やり直し、図鑑、手がかりの削減。
import {seq,repeat,pick,shuffle,g,box,dot,line,path,starShape,group,keyCap,action,
 q,locked,state,win,wrong,nextMove} from './core.js';

export const indices=n=>seq(n,i=>i);
export const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
export const cell=(i,n,art)=>g(100*(i%n)+50,100*Math.floor(i/n)+50,art);
export const passive=art=>group('',art,'pointer-events="none"');
export const color=()=>pick(indices(6));
export const button=(type,id,art,label)=>action(type+'-'+id,art,label);
export const flash=(art,delay)=>group('bridgeFlash',art,'style="--delay:'+delay+'s"');
export const warn=()=>group('zuRetry',box(-44,-44,88,88,12,'#ff6d641a','#ef4657',6));

// 手がかりを外すたびに解を数え直す。対称盤では反対側の手がかりも同時に外す。
// 目標数が0なら、どれをもう一つ除いても一意でなくなるまで削る。
export function reduceClues(clues,empty,target,unique,keep=[],symmetric=false){
 let left=clues.filter(x=>x!==empty).length;
 for(const i of shuffle(indices(clues.length))){
  if(left<=target)break;
  const j=symmetric?clues.length-1-i:i,a=clues[i],b=clues[j];
  if(a===empty||keep.includes(i)||keep.includes(j))continue;
  clues[i]=clues[j]=empty;
  if(unique())left-=i===j?1:2;
  else{clues[i]=a;clues[j]=b}
 }
 return left
}

export function boardState(t,grid){
 return {...t,grid,initial:grid.slice(),history:[],focus:-1,last:-1,color:color()}
}
export function edit(t,i,value){
 if(t.grid[i]!==value){
  t.history.push([i,t.grid[i]]);
  if(t.history.length>150)t.history.shift();
  t.grid[i]=value
 }
 t.last=i
}
export function operate(type,answer,a){
 if(!a.startsWith(type+'-'))return false;
 answer(a.slice(type.length+1));return true
}
// 空欄も含めて盤面の規則で判定。逆問題のみ、消した印自体を答える。
export function play(k,conflicts,tap,restore){
 if(locked)return;
 q.hint=null;if(k!=='check')q.last=-1;state.session.touched=true;
 if(q.lv===17){
  if(q.type!=='masyu')k=Number(k);
  if(!q.options.includes(k))return;
  if(k!==q.missing)return wrong(k);
  if(restore)restore(q,k);
  else{
   q.clues[q.marked]=k;
   if(q.type==='hakyuu')q.grid[q.marked]=k
  }
  return win()
 }
 if(k==='check'){
  q.focus=-1;
  const bad=conflicts(q);
  if(bad.length)return wrong(bad);
  return win()
 }
 if(k==='undo'||k==='reset'){
  q.focus=-1;
  if(k==='reset'){
   q.grid=q.initial.slice();q.history=[]
  }else if(q.history.length){
   const [i,v]=q.history.pop();q.grid[i]=v
  }
 }else tap(q,k);
 nextMove()
}
export function hint(t,bad,stage){
 if(t.lv===17||stage===1)return bad;
 const differs=(v,i)=>(t.type==='kuromasu'?+(v===1):v)!==t.solution[i];
 const j=t.grid.findIndex((v,i)=>v!==t.initial[i]&&differs(v,i));
 return [j<0?t.grid.findIndex(differs):j]
}

export function panel(t,ink,art,choice){
 const {type,options}=t;
 if(t.lv===17){
  const cols=options.length>3?2:1,rows=Math.ceil(options.length/cols);
  return options.map((v,i)=>{
   const count=Math.min(cols,options.length-Math.floor(i/cols)*cols),retry=t.hint===v;
   return button(type,v,keyCap(961+145*(i%cols-(count-1)/2),426+167*(Math.floor(i/cols)-(rows-1)/2),
    cols===2?128:202,130,group(retry?'zuRetry':'',choice(v)),false,retry?'#ffd5ca':'white',ink),'こたえ')
  }).join('')
 }
 const undo=line('M-24 -9H10A18 18 0 0 1 10 27H-10M-8 -25L-24 -9L-8 7',ink,8);
 const reset=line('M-24 -11A27 27 0 1 1 -25 10M-26 -31V-9H-4',ink,7);
 const keys=[undo,reset].map((icon,i)=>{
  const cap=keyCap(891+i*140,548,117,96,icon,false,'white',ink);
  return t.history.length?button(type,i?'reset':'undo',cap,i?'はじめから':'もどす'):group('',cap,'opacity=".48"')
 }).join('');
 return g(961,277,art)+keys+button(type,'check',keyCap(961,693,262,115,
  path(starShape(47),'#ffdc3a','white',5),false,ink,'#23425c'),'できた')
}
export function frame(n,art,ink,finish=false){
 const w=n*100,side=finish?680:630;
 return g(finish?250:108,finish?70:119,box(-10,-10,w+20,w+20,18,ink,'white',5)+
  box(0,0,w,w,5,'#fffdf8')+art,side/w)
}
export function gridLines(n){
 return passive(repeat(n-1,i=>line('M0 '+100*(i+1)+'h'+n*100+'M'+100*(i+1)+' 0v'+n*100,'#bdd5dc',2)))
}
export function pips(v,ink,step=30){
 const p=[[],[[0,0]],[[-.56,0],[.56,0]],[[0,-.58],[-.58,.48],[.58,.48]],
  [[-.57,-.57],[.57,-.57],[-.57,.57],[.57,.57]],
  [[0,0],[-.71,-.71],[.71,-.71],[-.71,.71],[.71,.71]],
  [[-1,-.54],[0,-.54],[1,-.54],[-1,.54],[0,.54],[1,.54]]];
 return p[v].map(([x,y])=>dot(x*step,y*step,step*(v===1?.5:v<5?.4:.37),ink)).join('')
}
