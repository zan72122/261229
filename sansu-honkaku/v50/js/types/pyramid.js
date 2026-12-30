import {registerType,legacyLevel,seq,range,g,box,dot,path,line,group,action,spark,question,
 locked,q,state,nextMove,wrong,win} from '../core.js';
import {pick,shuffle} from './frac.js';

const modes=['up','peak','middle','bottom','four','chain','apart','standard','ends','five',
 'cascade','arrange','restore','large','order','weights','side','branch','link','extreme'];
function spec(lv,st){
 const n=lv<=4?3:lv<=9||lv===12||lv===13&&st<=2||lv===18?4:5;
 return {lv,st,n,mode:modes[lv-1],legacy:legacyLevel(lv)}
}
export function build(base){
 const rows=[base.slice()];
 while(rows.at(-1).length>1){
  const last=rows.at(-1);
  rows.push(last.slice(1).map((v,i)=>v+last[i]))
 }
 return rows
}
const peak=rows=>rows.at(-1)[0];
const cells=rows=>rows.flatMap((row,r)=>row.map((v,i)=>[r,i]));
const matches=(rows,p)=>rows.every((row,r)=>row.every((v,i)=>v==null||v===p[r][i]));
// 既知のレンガだけから上下に伝播する。残る場合は底の全候補で確認する。
const pyramids=new Map();
function catalog(n){
 if(!pyramids.has(n)){
  const targets=[];
  function visit(base){
   if(base.length===n){
    const p=build(base);
    if(peak(p)<=40)targets.push(p);
    return
   }
   for(let v=1;v<=6;v++)visit([...base,v])
  }
  visit([]);pyramids.set(n,targets)
 }
 return pyramids.get(n)
}
export function solve(rows){
 const p=rows.map(row=>row.slice());
 let changed;
 do{
  changed=false;
  for(let r=1;r<p.length;r++)for(let i=0;i<p[r].length;i++){
   const row=p[r-1],a=row[i],b=row[i+1],c=p[r][i];
   if(a!=null&&b!=null){
    if(c==null){p[r][i]=a+b;changed=true}
    else if(a+b!==c)return []
   }else if(c!=null&&(a!=null||b!=null)){
    if(a==null)row[i]=c-b;
    else row[i+1]=c-a;
    changed=true
   }
  }
 }while(changed);
 if(!p[0].includes(null))return p[0].every(v=>v>0&&v<=6)&&peak(p)<=40?[p]:[];
 return catalog(p.length).filter(a=>matches(p,a))
}
function blanksFor(p,lv,st){
 const n=p.length,top=[n-1,0],all=cells(p),left=pick([0,1]);
 const bottom=[0,left*(n-1)],mid=[1,pick(range(0,n-2))];
 switch(lv){
  case 1:return all.filter(([r])=>r===1||r===2&&st>=4);
  case 2:return [top];
  case 3:return [mid];
  case 4:return [[0,pick(range(0,n-1))]];
  case 5:return st<=2?[top]:[mid,top];
  case 6:return [bottom,[1,left*(n-2)]];
  case 7:return [bottom,[1,(1-left)*(n-2)]];
  case 8:return st<3?[mid,[0,0]]:[[0,0],[1,0],[2,0]];
  case 9:return all.filter(([r,i])=>r===0?i===1||i===2:r!==1||i!==1);
  case 10:case 11:case 14:
   return shuffle(all.filter(([r])=>r)).slice(0,lv===11?5+st:lv===10?2+st:4+st);
  case 13:return all.filter(([r])=>r!==1);
  case 17:return all.filter(([r,i])=>i!==(left?n-r-1:0));
  case 18:return all.filter(([r,i])=>r>0&&r<3||r===0&&(i===1||i===2));
  case 19:return all.filter(([r,i])=>r&&((i+r)%2===0||r===4||st>3&&r===2));
  default:{
   const rows=p.map(a=>a.slice()),holes=[];
   for(const [r,i] of shuffle(all)){
    rows[r][i]=null;
    if(solve(rows).length===1)holes.push([r,i]);
    else rows[r][i]=p[r][i];
    if(holes.length===4+st)break
   }
   return holes
  }
 }
}
function options(v,r,st){
 const low=2**r,high=Math.min(40,6*low),step=st<=2&&high-low>=6?2:1;
 const start=Math.max(low,Math.min(high-2*step,v-pick([0,1,2])*step));
 const a=[start,start+step,start+step*2];
 if(!a.includes(v))a[1]=v;
 return shuffle(a)
}
// 同じ数の並べ替え。左右対称な位置の交換は候補を重複させるため、頂点ごとに1案。
function arrange(cfg){
 const {lv,n,st}=cfg,high=lv!==20||pick([true,false]);
 const a=lv===12?pick(range(1,Math.min(3,st+1))):1;
 const b=lv===12?pick(range(a+1,Math.min(5,a+st+1))):2;
 const c=high?3:pick(range(3,Math.min(4,st+2)));
 const base=n===4?[a,b,b,a]:high?[a,b,c,b,a]:[c,b,a,b,c];
 const byPeak=new Map();
 function permute(rest,arr){
  if(!rest.length){
   const p=build(arr),v=peak(p);
   if(v<=40&&!byPeak.has(v))byPeak.set(v,p);
   return
  }
  for(const x of new Set(rest)){
   const tail=rest.slice();tail.splice(tail.indexOf(x),1);
   permute(tail,[...arr,x])
  }
 }
 permute(base,[]);
 const key=peak(build(base)),others=shuffle([...byPeak.keys()].filter(x=>x!==key));
 const targets=shuffle([key,...others.slice(0,2)]),goal=lv===20?key:pick(targets);
 const choices=targets.map(x=>byPeak.get(x)[0]),solution=byPeak.get(goal);
 const rows=solution.map(row=>row.map(()=>null));
 if(lv!==20)rows[n-1][0]=goal;
 return {...cfg,arranging:true,rows,solution,blanks:cells(rows).filter(([r,i])=>rows[r][i]==null),choices,high,
  values:rows.map(a=>a.slice()),active:null,color:pick(range(0,5))}
}
function generate(cfg){
 const {n,lv,st}=cfg;
 if([12,16,20].includes(lv))return arrange(cfg);
 const limit=Math.min(6,(n===5?2:lv<=4?1:2)+st);
 const bank=catalog(n).filter(p=>{
  const base=p[0];
  if(lv===14)return peak(p)>=31+st;
  if(Math.max(...base)>limit)return false;
  if(lv===9||lv===18)return base[1]===1&&base[2]===1;
  if(lv===13)return p[1].includes(2);
  return true
 });
 const solution=pick(bank).map(row=>row.slice()),rows=solution.map(row=>row.slice());
 const blanks=blanksFor(solution,lv,st),choices=[];
 for(const [r,i] of blanks){
  rows[r][i]=null;choices.push(options(solution[r][i],r,st))
 }
 const answers=solve(rows);
 if(answers.length!==1||!matches(answers[0],solution))throw Error('ピラミッドの手がかり');
 return {...cfg,rows,solution,blanks,choices,values:rows.map(a=>a.slice()),active:null,color:pick(range(0,5))}
}
const tint='#fff0da',rim='#b76238',ink='#803f24',teal='#077d7d',gold='#ffad1f';
const button=(a,art,label)=>action('pyramid-'+a,art,label);
function points(v){
 const cols=v>20?10:5,step=Math.min(22,82/Math.ceil(v/cols),cols===10?15:24);
 return seq(v,i=>{
  const r=Math.floor(i/cols),w=Math.min(cols,v-r*cols);
  return [(i%cols-(w-1)/2)*step+(w>5?(i%cols<5?-5:5):0),(r-(Math.ceil(v/cols)-1)/2)*step,step*.374]
 })
}
function pips(v,color=ink){return points(v).map(([x,y,r])=>dot(x,y,r,color)).join('')}
function brick(v,editable=false,selected=false,warn=false,empty=false){
 const edge=warn?'#db4f54':selected?gold:editable?teal:rim;
 const fill=selected?'#fff0a9':editable?v?'#dbfff3':'#fffefa':'#ffd79d';
 return box(-92,-45,184,99,17,edge)+box(-92,-50,184,98,17,fill,edge,selected?7:4,
  editable&&!v&&!selected?'stroke-dasharray="10 7"':'')+
  (empty?'':v?pips(v,editable?teal:ink):question(0,0,.69,edge))
}
function tower(t,finish=false){
 const {n,values,blanks,lv,active,arranging}=t;
 const s=n===3?1.42:n===4?1.18:1,dy=111,dx=199,base=finish?417/s+(n-1)*dy/2:582/s;
 let art='';
 values.forEach((row,r)=>row.forEach((v,i)=>{
  const x=(i-(row.length-1)/2)*dx,y=base-r*dy;
  const k=blanks.findIndex(([a,b])=>a===r&&b===i),editable=!finish&&!arranging&&k>=0;
  const selected=k>=0&&active===k,warn=editable&&t.hint?.includes(k);
  let cell=brick(v,editable,selected,warn);
  if(arranging&&!v){
   cell=box(-92,-50,184,98,17,r===0?'#edfff7':'#ffe1b9',r===0?teal:'#e7ab75',3,'stroke-dasharray="9 8"');
   if(r===n-1)cell+=g(0,0,path('M0 -35L31 -2H14V32H-14V-2H-31Z',teal),1,t.high?0:180)
  }
  if(finish&&r>0){
   const a=values[r-1][i],b=values[r-1][i+1],delay=(r-1)*.79/(n-2);
   const from=[...points(a),...points(b)];
   cell=brick(null,false,false,false,true)+points(v).map(([px,py,rad],j)=>{
    const [x0,y0]=from[j];
    return group('bridgeJoin',dot(px,py,rad,ink),'style="--dx:'+(x0+(j<a?-1:1)*dx/2-px)+'px;--dy:'+(y0+dy-py)+'px;animation-duration:.33s;animation-delay:'+delay+'s"')
   }).join('')+group('bridgeFlash',spark(72,-35,21,'#fff'),'style="--delay:'+(delay+.15)+'s"')
  }
  if(lv===19&&active!=null&&blanks[active][0]===r+1&&[i,i-1].includes(blanks[active][1]))
   cell+=box(-93,-51,186,104,17,'none',gold,6);
  const artAt=g(x,y,group(warn?'zuRetry':'',cell));
  art+=editable?button('b'+k,artAt,'れんがを えらぶ'):artAt
 }));
 return g(590,0,art,s)
}
function draw(t){
 let art=tower(t);
 if(t.arranging){
  if(t.lv===20){
   const bars=seq(3,i=>box(-58+i*42,35-(i+1)*25,32,(i+1)*25,7,teal)).join('');
   art+=g(274,163,bars+path('M-64 -14L20 -72L7 -86L64 -91L47 -38L34 -52L-53 4Z',gold),1,t.high?0:180)
  }
  return art+t.choices.map((base,k)=>{
   const warn=t.hint?.includes(k);
   const tiles=base.map((v,i)=>g((i-(base.length-1)/2)*67,0,pips(v,teal),.53)).join('');
   return button('v'+k,g(210+k*380,730,group(warn?'zuRetry':'',box(-176,-52,352,111,20,'#fffefa',
    warn?'#e45b50':teal,5)+seq(base.length-1,i=>line('M'+((i+1-base.length/2)*67)+' -35v70','#b1dbce',3)).join('')+tiles)),'ならびを えらぶ')
  }).join('')
 }
 if(t.active==null)return art;
 return art+t.choices[t.active].map((v,k)=>button('v'+k,g(590+(k-1)*267,726,
  brick(v,true),1.24),'れんがを おく')).join('')
}
function answer(k){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 const i=Number(k.slice(1)),{blanks,choices,values}=q;
 if(q.arranging){
  if(!choices[i])return;
  const p=build(choices[i]),tops=choices.map(base=>peak(build(base)));
  const goal=q.lv===20?(q.high?Math.max(...tops):Math.min(...tops)):peak(q.rows);
  if(peak(p)!==goal)return wrong([i]);
  q.values=p;return win()
 }
 if(k.startsWith('b')&&blanks[i]){q.active=i;return nextMove()}
 const v=choices[q.active]?.[i];
 if(!v)return;
 const [r,j]=blanks[q.active];
 values[r][j]=v;q.active=null;
 if(values.some(row=>row.includes(null)))return nextMove();
 const bad=blanks.flatMap(([a,b],id)=>values[a][b]!==q.solution[a][b]?[id]:[]);
 if(!matches(values,build(values[0])))return wrong(bad);
 win()
}
function preview(){
 return g(0,300,[[2,1,2],[3,3],[null]].map((row,r)=>row.map((v,i)=>
  g((i-(row.length-1)/2)*198,-r*112,brick(v,!v))).join('')).join(''),.63)
}
function bridge(t){
 if(!t?.values?.length)return '';
 return group('bridgeTrack',box(0,0,1180,820,0,tint)+tower(t,true))
}
registerType('pyramid',{
 title:'かずの ピラミッド',name:'数のピラミッド',field:tint,bar:rim,preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('pyramid-'))return false;answer(a.slice(8));return true},
 hint:(t,bad,stage)=>stage===1?bad.slice(0,1):bad,
 describe:t=>({part:'gem',number:t.n,color:t.color})
});
