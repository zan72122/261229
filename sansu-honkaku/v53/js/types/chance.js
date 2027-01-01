import {registerType,legacyLevel,seq,range,pick,shuffle,sum,g,box,dot,path,line,words,
 group,keyCap,action,locked,q,state,nextMove,wrong,win} from '../core.js';

const modes=['certain','absent','possible','sort','same','more','three','bags','add','build',
 'totals','color','take','twice','hidden','ratio','choose','pairs','keep','many'];
const spec=(lv,st)=>({lv,st,mode:modes[lv-1],legacy:legacyLevel(lv)});
const colors=[0,1,2,3];
const plus=(a,b)=>a.map((v,i)=>v+(b[i]||0));
const balls=a=>a.flatMap((n,i)=>Array(n).fill(i));
const one=(c,n=1)=>colors.map(i=>i===c?n:0);
const bag=(...counts)=>colors.map(i=>counts[i]||0);
const status=(v,n)=>!v?'no':v===n?'yes':'maybe';
// 整数の交差積で比較し、同じ割合も独立した解とする。
const cmp=(a,b,c)=>Math.sign(a[c]*sum(b)-b[c]*sum(a));
const states=['yes','maybe','no'];
const versus=[8,11,12,16],classify=[1,2,3,4,13,14,20];
export function solve(t){
 const {lv,left,right,target:c,options}=t,n=sum(left);
 if(lv===4)return t.targets.map(i=>status(left[i],n));
 if(lv===13)return [status(left[c]-1,n-1)];
 if(lv===14)return [status(left[c]*(left[c]-1),n*(n-1))];
 if(classify.includes(lv))return [status(left[c],n)];
 if(lv<=7){
  const high=Math.max(...left),winners=colors.filter(i=>left[i]===high);
  return winners.length===1?winners:winners.length===2&&sum(left)===2*high?['same']:[]
 }
 if(versus.includes(lv))return [cmp(left,right,c)];
 if(lv===9||lv===10){
  // 他色が1つでも混じると「ぜったい」にはできない。
  if(left[c]!==n||t.size<=n)return [];
  return Array(t.size-n).fill(c)
 }
 if(lv===15){
  const possible=new Set(balls(left));
  for(const i of t.allowed)possible.add(i);
  return options.filter(i=>!possible.has(i))
 }
 if(lv===18)return options.filter(([i,j])=>left[i]>0&&left[j]>(i===j?1:0));
 return options.filter(o=>cmp(left,lv===19?plus(left,o):o,c)===0)
}
function candidate({lv,st,mode},safe){
 let left,right,target=0,targets,allowed,options,size;
 const k=st+1,ids=shuffle(colors),[a,b,c,d]=ids;
 const count=2+Math.floor((st-1)/2),active=ids.slice(0,count);
 const mix=(i,j,u,v)=>plus(one(i,u),one(j,v));
 switch(lv){
  case 1:target=a;left=one(a,k);break;
  case 2:target=b;left=one(a,k);break;
  case 3:target=pick([a,b]);left=mix(a,b,k,st);break;
  case 4:
   targets=shuffle(ids.slice(0,Math.min(4,count+1)));
   left=pick([true,false])?one(a,k):mix(a,b,k,1);break;
  case 5:case 6:
   left=mix(a,b,k+(lv===6?2:0),lv===5?k:st);
   options=shuffle([a,b,'same']);break;
  case 7:left=plus(mix(a,b,k+1,k-1),one(c,pick(range(1,st))));
   options=shuffle([a,b,c]);break;
  case 8:case 11:case 12:{
   target=lv===12?a:0;
   const other=lv===12?b:1;
   left=mix(target,other,k,st);
   right=lv===8?mix(target,other,st,k):mix(target,other,k,k+2);
   if(lv===12){
    left=plus(left,one(c,1));right=plus(right,one(c,st));
    if(st>=4){left[d]=1;right[d]=1}
   }
   if(pick([0,1]))[left,right]=[right,left];
   break
  }
  case 9:case 10:
   target=lv===10?0:a;left=one(target,lv===9?st:0);
   size=lv===9?st+1:k;
   options=shuffle([target,...ids.filter(i=>i!==target).slice(0,count-1)]);break;
  case 13:case 14:
   target=a;left=mix(a,b,pick([1,2,k]),st);
   if(lv===14&&pick([0,1,2])===0)left=one(a,k);break;
  case 15:
   left=mix(a,c,st,k);allowed=[a,b];options=shuffle([a,b,c,d]);break;
  case 16:
   left=bag(2,1);right=bag(2*k,k);
   if(pick([0,1]))[left,right]=[right,left];break;
  case 17:case 19:{
   const x=pick([1,2,3]),y=pick([1,2]),scale=pick([1,2]);
   left=bag(x*scale,y*scale);
   const f=lv===17?3-scale:pick([1,2]);
   const u=x*f,v=y*f;
   options=shuffle([bag(u,v),bag(u+1,v),bag(u,v+1),bag(u+1,v-1)].slice(0,count));
   break
  }
  case 18:{
   const pool=ids.slice(0,st<3?2:3).sort();
   left=one(pool[0],1);
   for(const i of pool.slice(1))left[i]=pick(range(1,k));
   options=shuffle(pool.flatMap((i,j)=>pool.slice(j).map(z=>[i,z])));break
  }
  case 20:target=a;left=mix(a,b,8+st*2,pick([1,1,1,0]));break
 }
 if(classify.includes(lv))options=states;
 if(versus.includes(lv))options=[1,0,-1];
 const t={lv,st,mode,left,right,target,targets,allowed,options,size,selected:[],hidden:Math.ceil(st/2),color:pick(range(0,5))};
 if(!left||(!sum(left)&&lv!==10)||[left,right].some(v=>v&&sum(v)>20))return;
 if(!safe&&lv===18&&sum(left)===2)return;
 const solutions=solve(t),keys=options.map(v=>JSON.stringify(v));
 if(new Set(keys).size!==keys.length||!solutions.length)return;
 if(![4,9,10,18].includes(lv)&&solutions.length!==1)return;
 t.answers=solutions.map(v=>keys.indexOf(JSON.stringify(v)));
 if(t.answers.includes(-1))return;
 return t
}
function generate(cfg){
 for(let i=0;i<=12;i++){
  const t=candidate(cfg,i===12);
  if(t)return t
 }
 throw Error('ふくろの条件を確認できません')
}

const fill=['#ef5350','#42a5f5','#ffd93b','#66bb6a'],name=['あか','あお','きいろ','みどり'];
const rim=['#ba3640','#2071bd','#db9420','#388953'],brown='#86460e',gold='#ffb300';
function ball(c,r=27){
 const hidden=c===-1;
 return dot(0,0,r+2,'white')+dot(0,0,r,hidden?'#f1e4d4':fill[c],hidden?brown:rim[c],2)+
  (hidden?words(0,0,'？',r*1.25,brown):dot(-r*.33,-r*.36,r*.23,'#ffffffac'))
}
function sack(list,holes=0){
 const n=list.length+holes,cols=Math.min(n, n>16?5:n>9?4:3),rows=Math.ceil(n/cols);
 const gap=Math.min(64,222/cols,212/rows);
 return path('M-74-125Q-154-92-138 103Q-135 154 0 154Q135 154 138 103Q154-92 74-125Z','#f7b26a','#c97b2d',5)+
  path('M-112-62Q-139 119-83 122','#ffd4a3','none')+
  box(-84,-143,168,36,15,'#c97b2d')+line('M-59-131H53','#fcd09a',6)+
  seq(n,i=>{
   const row=Math.floor(i/cols),length=Math.min(n-row*cols,cols),r=gap*.43;
   return g((i%cols-(length-1)/2)*gap,22+(row-(rows-1)/2)*gap,
    i<list.length?ball(list[i],r):dot(0,0,r,'#ffe3bb',brown,2,'stroke-dasharray="6 6"'))
  }).join('')
}
const labels={yes:'ぜったい でる',maybe:'でるかも',no:'でない',same:'おなじ'};
function question(t,c){
 const color=name[c],single=color+'は でるかな？';
 if(versus.includes(t.lv))return color+'が でやすい ふくろは？';
 if(t.lv>=5&&t.lv<=7)return 'いちばん でやすいのは？';
 return ({9:color+'が ぜったいに でるように １こ たそう',10:'あかが ぜったいに でる ふくろを つくろう',
  13:color+'を １こ とって もどさないよ。つぎも '+color+'は でる？',
  14:'もどさず ２こ とるよ。２こ とも '+color+'に なる？',
  15:'ぜったいに でない いろは？',17:'あかの でやすさが おなじ ふくろは？',
  18:'もどさず ２こ。でる くみを ぜんぶ えらぼう',19:'あかの でやすさが かわらない たしかたは？'})[t.lv]||single
}
const pickBtn=(i,art,label)=>action('chance-pick-'+i,group(q?.hint===i?'zuRetry':'',art),label);
function draw(t){
 const {lv,left,right,options,selected,target,targets,allowed,size}=t;
 const c=targets?.[Math.min(selected.length,targets.length-1)]??target;
 const title=question(t,c);
 let art=words(590,106,title,Math.min(36,1070/title.length),brown);
 if(right){
  art+=g(312,343,sack(balls(left)),1.18)+g(868,343,sack(balls(right)),1.18)+g(590,320,ball(c,43))+
   words(312,580,'Ａ',40,brown)+words(868,580,'Ｂ',40,brown);
 }else{
  const list=balls(left);
  if(lv===15)list.push(...Array(t.hidden).fill(-1));
  if(size)list.push(...selected.map(i=>options[i]));
  const side=classify.includes(lv)||lv===15;
  art+=g(side?423:590,lv===18?312:364,sack(list,size?size-list.length:0),lv===18?.98:1.26);
  if(lv===15)art+=words(860,285,'？ の いろは',32,brown)+g(764,370,ball(allowed[0],36))+
   words(860,370,'か',30,brown)+g(956,370,ball(allowed[1],36));
  else if(side){
   art+=g(832,340,ball(c,48))+words(929,340,lv===14?'× ２':'？',48,brown);
   if(lv===13)art+=g(765,217,words(0,0,'−',46,brown)+g(70,0,ball(c,32)))+words(868,454,'のこりから',29,brown);
   if(lv===4)art+=targets.map((v,i)=>g(875+74*(i-(targets.length-1)/2),472,
    dot(0,0,31,i<selected.length?'#abe8b0':'white',i===selected.length?gold:'white',4)+ball(v,21))).join('')
  }
  if(lv===19)art+=words(590,586,'＋',50,brown)
 }
 art+=options.map((v,i)=>{
  const pair=lv===18,bags=lv===17||lv===19;
  const y=pair?570+Math.floor(i/3)*128:bags?691:690;
  const gap=options.length===4?256:306;
  const x=590+((pair?i%3:i)-((pair?3:options.length)-1)/2)*gap;
  const selectedNow=pair&&selected.includes(i),ok=selectedNow||locked&&t.answers.includes(i);
  const bg=ok?'#d5f7cd':'white',edge=ok?'#439e65':gold;
  let inside,label;
  if(bags){inside=g(0,-4,sack(balls(v)),.56);label='ふくろ '+(i+1)}
  else if(pair){inside=g(-40,0,ball(v[0],32))+g(40,0,ball(v[1],32));label=name[v[0]]+'と'+name[v[1]]}
  else if(right||typeof v==='string'){
   label=right?['Ｂ','おなじ','Ａ'][v+1]:labels[v];
   inside=words(0,0,label,label.length>4?32:39,brown)
  }else return pickBtn(i,g(x,y,dot(0,5,67,edge)+dot(0,0,65,bg,edge,5)+ball(v,47)),name[v]);
  return pickBtn(i,keyCap(x,y,options.length===4?216:270,bags?184:pair?105:116,inside,false,bg,edge),label)
 }).join('');
 return art
}
function answer(i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(q.lv===18){
  if(!q.answers.includes(i))return wrong(i);
  if(q.selected.includes(i))q.selected=q.selected.filter(j=>j!==i);
  else q.selected.push(i)
 }else{
  if(i!==q.answers[q.selected.length])return wrong(i);
  q.selected.push(i)
 }
 if(q.selected.length===q.answers.length)return win();
 nextMove()
}
function preview(){return g(0,195,sack([0,0,1,1,0,2]),1.13)+g(114,333,ball(0,42))}
function bridge(t){
 const valid=a=>Array.isArray(a)&&a.length===4&&a.every(n=>Number.isInteger(n)&&n>=0&&n<=20);
 if(!valid(t?.left)||t.right&&!valid(t.right)||!Array.isArray(t.selected)||!Array.isArray(t.options))return '';
 const {lv,left,right,options,selected,size}=t,choice=options[selected.at(-1)];
 const side=classify.includes(lv)||lv===15;
 const x=right?312:side?423:590,y=right?343:lv===18?312:364,k=right?1.18:lv===18?.98:1.26;
 const list=balls(left);
 if(lv===15){
  if(!Number.isInteger(t.hidden)||t.hidden<0||t.hidden>3)return '';
  list.push(...Array(t.hidden).fill(-1))
 }
 if(size){
  list.push(...selected.map(i=>options[i]));
  if(list.length!==size||!list.every(i=>fill[i]))return ''
 }
 // 二袋の比較では選んだ側から、色を足したときは実際の袋から一つ取り出す。
 const other=right&&choice===-1,contents=other?balls(right):list;
 let c=t.targets?.[selected.length-1]??t.target;
 if([5,6,7].includes(lv)&&fill[choice])c=choice;
 if(lv===18&&Array.isArray(choice))c=choice[0];
 if(!contents.includes(c)||lv===13&&left[c]===1)c=contents.find(i=>i>=0&&(lv!==13||i!==t.target));
 if(!fill[c])return '';
 const bagArt=(items,active)=>{
  let face=sack(items).replace(/<text\b[^>]*>[^<]*<\/text>/g,'');
  if(!active)return face;
  // 飛び出す色の玉を袋の中から一つだけ消し、玉の総数を保つ。
  const n=items.length,cols=Math.min(n,n>16?5:n>9?4:3);
  const source=ball(c,.43*Math.min(64,222/cols,212/Math.ceil(n/cols)));
  face=face.replace(source,group('bridgeLamp',source,'style="--delay:.42s;animation-direction:reverse"'));
  const pop=group('bridgePop',ball(c,32),'style="--delay:.52s"');
  const hop=group('bridgeHop',pop,'style="--delay:.54s;--hop:-66px"');
  const star=box(-25,-25,50,50,0,'#e77e1c',null,0,'class="bridgeStar"')+
   box(-20,-20,40,40,0,'#ffdf36',null,0,'class="bridgeStar"')+dot(-3,-3,3,'white');
  const dust=seq(6,i=>{
   const sign=i%2?1:-1,dx=sign*(79+17*Math.floor(i/2)),dy=-76+Math.floor(i/2)*61;
   return g(sign*22,-22,group('burst',star,
    `style="--dx:${dx}px;--dy:${dy}px;animation-delay:${720+30*i}ms;animation-duration:.61s"`))
  }).join('');
  return group('bridgeSack',face)+g(0,-163,hop+dust)
 };
 let art=g(x,y,bagArt(list,!other),k);
 if(right)art+=g(868,343,bagArt(balls(right),other),k);
 if((lv===17||lv===19)&&valid(choice)){
  const gap=options.length===4?256:306;
  art+=g(590+(selected[0]-(options.length-1)/2)*gap,687,sack(balls(choice)),.56)
 }
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+art)
}
registerType('chance',{
 title:'でてくるかな',name:'出てくるかな',field:'#fdf0e4',bar:'#a45c09',preview,spec,generate,draw,bridge,answer,
 action:a=>{if(!a.startsWith('chance-pick-'))return false;answer(+a.split('-')[2]);return true},
 hint:(t,i)=>i,describe:t=>({part:'gem',number:t.right?2:[17,19].includes(t.lv)?1+t.options.length:1,color:t.color})
});
