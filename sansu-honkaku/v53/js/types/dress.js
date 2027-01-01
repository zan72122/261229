import {registerType,seq,many,pick,shuffle,range,q,locked,state,wrong,win,nextMove,action,
 g as at,rect,dot,oval,line,path,group,question,numeral,gridPoint} from '../core.js';

// 種モックの絵を共通バー下の 1000×720 座標に置く。
const frame=art=>at(590,56,at(-500,0,art),764/720);
const use=(id,fill,stroke='none',sw=0)=>`<use href="#dress-${id}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const glint=(x,y,s=1,color='white')=>at(x,y,`<g class="pulse">${use('glint',color)}</g>`,s);
const star=(x,y,s=1)=>at(x,y,use('star','url(#dress-gold)','#dc8422',4)+path('M-13 -17L-5 -32','none','#fffbc2',6),s);
const grad=(id,...stops)=>`<linearGradient id="dress-${id}" x2="0" y2="1">${stops.map((c,i)=>`<stop offset="${i/(stops.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
function bearHead(){
  const edge='#8c4e36';
  const pair=fn=>[-1,1].map(s=>fn(s)).join('');
  return pair(s=>dot(s*74,-173,36,'#dfa06c',edge,5)+dot(s*74,-173,21,'#ffbea1','#b96a48',4))+
    path('M-104 -103C-104 -163 -62 -199 0 -199C62 -199 104 -163 104 -103C111 -54 70 -25 0 -25C-70 -25 -111 -54 -104 -103','url(#dress-fur)',edge,5)+
    path('M-78 -154Q-59 -181 -22 -185','none','#ffdda7',7)+
    pair(s=>oval(s*39,-112,9,14,'#352529')+dot(s*39-2.5,-118,3.8,'white')+oval(s*66,-86,16,9,'#ff9688'))+
    oval(0,-80,37,31,'#ffedc9')+
    path('M-12 -95C-11 -103 11 -103 12 -95Q11 -82 0 -82Q-11 -82 -12 -95','#4c2d26')+
    oval(-4,-96,4,2,'#af7562')+
    path('M0 -84V-78M-14 -77Q-10 -67 0 -78Q10 -67 14 -77','none','#553129',3.6);
}
const shirts=[['#ff9eac','#f54973','#b32b54'],['#86ddfc','#3998dc','#2567ab'],['#ffe578','#ffad33','#da7923'],['#cdb2ff','#9461df','#6743a4']];
const pants=[['#8cb4ee','#496ac2','#344b94'],['#87e4bb','#35b699','#188477'],['#ffb77d','#f07645','#bd4932'],['#fcc0f6','#ce65b2','#942e82']];
const defs=`<defs>
<linearGradient id="dress-gold" x2="0" y2="1"><stop stop-color="#fff78c"/><stop offset=".47" stop-color="#ffdb3b"/><stop offset="1" stop-color="#ffad22"/></linearGradient>
<path id="dress-star" d="M-7 -42Q0 -56 8 -42L18 -22 40 -19Q56 -17 44 -4L28 11 32 34Q34 50 19 42L0 32 -20 42Q-35 50 -32 34L-28 11 -44 -4Q-56 -17 -40 -19L-18 -22Z"/>
<path id="dress-glint" d="M0 -21Q3 -3 17 0Q3 3 0 21Q-3 3 -17 0Q-3 -3 0 -21Z"/>
`+grad('fur','#ffce91','#dc8f59')+grad('rose','#ffabba','#f57792')+grad('stage','#fff9e5','#ffe0b6')+
 grad('wall','#ffdde5','#fff1df')+shirts.map((a,i)=>grad('t'+i,a[0],a[1])).join('')+pants.map((a,i)=>grad('b'+i,a[0],a[1])).join('');
const heart='M0 16C-8 9 -26 -2 -17 -13Q-9 -21 0 -10Q9 -21 17 -13C26 -2 8 9 0 16Z';
function shirt(i){
  const [light,base,dark]=shirts[i],trim=i===1?'#f8fcff':light;
  const pattern=[
    at(0,4,path(heart,'#fff7ea'),1.2),
    path('M-49 -11H49M-50 8H50M-51 27H51','none','white',8),
    at(0,6,many(6,k=>`<g transform="rotate(${k*60})">${oval(0,-15,8,11,'#fffef3')}</g>`)+dot(0,0,10,'#f97958')),
    star(0,4,.53)
  ][i];
  return path('M-30 -51Q0 -28 30 -51L67 -40Q75 -38 84 -23L99 1Q103 9 97 14L73 29Q65 33 59 25L51 15L56 43Q57 54 46 55H-46Q-57 54 -56 43L-51 15L-59 25Q-65 33 -73 29L-97 14Q-103 9 -99 1L-84 -23Q-75 -38 -67 -40Z','url(#dress-t'+i+')',dark,5)+
    path('M-30 -48Q0 -10 30 -48','none',dark,10)+path('M-30 -50Q0 -14 30 -50','none',trim,7)+
    path('M-88 -1L-67 13M88 -1L67 13M-48 43H48','none',trim,9)+
    path('M-78 -23Q-70 -37 -48 -37','none','#ffffff80',6)+pattern;
}
function shorts(i){
  const [light,base,dark]=pants[i];
  return path('M-52 41H52L65 118Q67 127 58 128L18 132Q10 133 8 125L0 94L-8 125Q-10 133 -18 132L-58 128Q-67 127 -65 118Z','url(#dress-b'+i+')',dark,5)+
    path('M-53 62Q-31 66 -30 47M53 62Q31 66 30 47','none',dark,4)+
    (i===2?many(4,k=>dot((k%2?1:-1)*(k<2?28:49),k<2?78:94,6,'#ffe5ac')):'')+
    path('M-58 115L-16 119M58 115L16 119','none',light,14)+path('M-50 49H50','none',dark,7)+
    (i===1?path('M0 55Q-27 35 -20 58Q-12 68 0 55Q27 35 20 58Q12 68 0 55L-8 74M0 55L9 71','none','#fff9d1',5):dot(0,54,6,'#ffea81',dark,2));
}
function bear([topChoice,bottom,cap,boot]){
  const edge='#8c4e36';
  return [-1,1].map(s=>oval(s*35,112,30,43,'url(#dress-fur)',edge,5)+oval(s*37,142,35,21,'#e6a46b',edge,5)+
    `<g transform="rotate(${s*-37} ${69*s} 5)">${oval(s*69,5,24,54,'url(#dress-fur)',edge,5)}</g>`).join('')+
    oval(0,21,65,87,'url(#dress-fur)',edge,5)+oval(0,38,48,56,'#ffe3b7')+
    (bottom>=0?shorts(bottom):'')+(topChoice>=0?shirt(topChoice):'')+bearHead()+
    (cap>=0?at(0,-188,hat(cap)):'')+(boot>=0?at(0,143,shoes(boot)):'');
}
function room(){
  const hooks=many(6,i=>at(535,131+i*92,
    dot(18,0,10,'#c77f70')+rect(-14,-6,36,12,6,'#ffe194','#a66549',3)+rect(-9,-4,26,4,2,'white')));
  return rect(-600,-200,2200,1200,0,'url(#dress-wall)')+
    many(22,i=>rect(-400+i*88,-20,38,760,12,'#fff8f446'))+
    many(33,i=>at(-2+(i%11)*88,53+Math.floor(i/11)*204,path(heart,'#ffc9d7'),.53))+
    rect(-600,546,2200,360,0,'#ffe1c9')+rect(-600,537,2200,14,0,'#fff6df')+
    oval(265,564,236,46,'#de995b33')+
    rect(109,141,313,408,155,'url(#dress-stage)','#efab86',5)+
    rect(121,153,289,384,143,'none','white',5)+
    at(265,143,path(heart,'url(#dress-rose)','#cf5472',2),1.44)+
    oval(265,540,174,38,'#db8266')+oval(265,532,174,37,'#ffbb93','#dd886c',4)+
    oval(265,523,172,32,'#fff4da','#eeab7e',4)+oval(265,526,112,15,'#f6cc9a')+
    rect(527,65,447,613,34,'#b54867')+rect(527,56,447,613,34,'url(#dress-rose)','#cb526f',5)+
    rect(537,66,427,592,29,'none','#ffe4ce',3,'stroke-dasharray="6 8"')+
    rect(547,83,408,569,23,'#efac92')+rect(547,76,408,568,23,'#fff9e9','#db836d',3)+hooks+
    glint(184,104,1.1)+glint(371,130,.77)+glint(898,30,.71)+glint(91,597,1);
}
const background=()=>frame(defs+'</defs>'+room());
function tap(t,id,art,label){
 return action('dress-'+id,group(t.hint===id?'zuRetry':'',art),label)
}
function handle(act){
 if(!act.startsWith('dress-'))return false;
 answer(act.slice(6));return true
}

function hat(i){
 const [fill,edge]=i?['#7b6adf','#50429b']:['#ffce39','#c37823'];
 return path('M-65 12Q-60 -47 0 -47Q60 -47 65 12Z',fill,edge,6)+
  dot(0,-47,15,'#fff4ca',edge,5)+rect(-75,1,150,30,15,fill,edge,5)+
  line('M-52 10H45','#ffffffaa',6)
}
function shoes(i){
 const [fill,edge]=i?['#ff6389','#bf3468']:['#42d5eb','#177da1'];
 return [-1,1].map(d=>at(d*42,0,rect(-37,-22,74,46,20,fill,edge,5)+
  line('M-27 11H27M-9 -10H9','white',7))).join('')
}
const modes=['pairs','sameTop','six','duplicate','square','missing','hats','twelve','group','shoes',
 'restore','sixteen','forbidden','conditional','clusters','product','infer','exclusions','table','wardrobe'];
function spec(lv,st){
 const sizes=[[2,2],[2,2],[3,2],[2,3],[3,3],[3,3],[2,2,2],[4,3],[3,3],[2,2,2,2],
  [3,2,2],[4,4],[3,3],[3,2,2],[3,3,2],[3,2,2],[3,2,2],[4,3],[4,4],[3,2,2,2]][lv-1];
 return {lv,st,mode:modes[lv-1],sizes,guide:5-st}
}
const product=a=>a.reduce((n,x)=>n*x,1);
function generate(cfg){
 const {lv,st}=cfg;
 for(let tries=0;tries<8;tries++){
  const sizes=cfg.sizes.slice();
  if(lv===16||lv===17)sizes[pick([0,1])]=pick([2,3]);
  const [tops,bottoms,hats=1,boots=1]=sizes,total=product(sizes);
  const rows=tops*hats,cols=bottoms*boots;
  const outfits=seq(total,i=>{
   const r=Math.floor(i/cols),c=i%cols;
   return [r%tops,c%bottoms,Math.floor(r/tops),Math.floor(c/bottoms)].slice(0,sizes.length)
  });
  const forbidden=shuffle(range(0,total-1)).slice(0,lv===13?1:lv===18?2+Math.floor(st/2):0);
  if(lv===14){
   const one=pick(range(0,tops-1));
   outfits.forEach(([a,b,h],i)=>{if(h===1&&a!==one)forbidden.push(i)})
  }
  // 禁止枠は最初から封じる。作れる組だけを空き枠の抽選対象にする。
  const valid=range(0,total-1).filter(i=>!forbidden.includes(i));
  let open=shuffle(valid);
  if(lv===15){
   const r=pick(range(0,rows-1));
   open.sort((i,j)=>(Math.floor(i/cols)+r)%rows-(Math.floor(j/cols)+r)%rows)
  }
  const missing=({6:1,11:2,13:3,14:2,15:4,16:2,17:1,18:3,19:4})[lv];
  const filled=forbidden.concat(missing?open.slice(missing+st):[]);
  const prefilled=filled.map(i=>outfits[i]);
  if(outfits.length!==total||new Set(outfits.map(String)).size!==total||
     new Set(prefilled.map(String)).size!==prefilled.length||prefilled.length>=total||
     !prefilled.every(a=>a.length===sizes.length&&a.every((v,k)=>Number.isInteger(v)&&v>=0&&v<sizes[k])))continue;
  const t={...cfg,sizes,tops,bottoms,hats,boots,total,rows,cols,outfits,forbidden,prefilled,filled,
   selection:sizes.map(()=>-1),color:pick(range(0,5)),styles:sizes.map((n,i)=>shuffle(range(0,i<2?3:1)).slice(0,n))};
  if(lv===2)t.selection[0]=0;
  if(lv===16||lv===17){
   t.ask=lv===16?-1:pick(range(0,sizes.length-1));
   const n=t.ask<0?total:sizes[t.ask];
   t.options=shuffle([n,n+1,n-1]);t.sample=shuffle(outfits)
  }
  return t
 }
 throw Error('台紙の組を確認してください')
}
function answer(id){
 if(locked)return;
 state.session.touched=true;q.hint=null;q.last=null;
 if(q.options){
  if(+id.slice(1)!==(q.ask<0?q.total:q.sizes[q.ask]))return wrong(id);
  delete q.options;delete q.sample;return nextMove()
 }
 if(id!=='save'){
  const [k,v]=id.split('-').map(Number);
  q.selection[k]=v;return nextMove()
 }
 const i=q.outfits.findIndex(a=>String(a)===String(q.selection));
 if(i<0)return wrong(id);
 if(q.filled.includes(i))return wrong('slot'+i);
 q.filled.push(i);q.last=i;
 if(q.filled.length===q.total)return win();
 if(q.lv===2&&q.filled.includes(0)&&q.filled.includes(1))q.selection[0]=1;
 nextMove()
}
const costume=(t,a)=>a.map((v,k)=>v<0?-1:t.styles[k][v]);
function item(t,k,v){
 const i=t.styles[k][v];
 return [()=>shirt(i),()=>at(0,-86,shorts(i)),()=>hat(i),()=>shoes(i)][k]()
}
function outfit(t,a){
 const [u,v,h,b]=costume(t,a);
 return at(0,h==null?-39:-24,shorts(v)+shirt(u)+(h==null?'':at(0,-93,hat(h),.92))+
  (b==null?'':at(0,151,shoes(b))))
}
function album(t){
 const dx=318/t.cols,dy=462/t.rows;
 const x=c=>624+(c+.5)*dx,y=r=>161+(r+.5)*dy;
 const selected=t.outfits.findIndex(a=>String(a)===String(t.selection));
 const head=(a,k)=>at(0,0,item(t,k,a[k]),.30)+(a[k+2]==null?'':at(0,k?32:-32,item(t,k+2,a[k+2]),.3));
 let art=many(t.cols,c=>at(x(c),t.boots===1?123:109,head(t.outfits[c],1)))+
  many(t.rows,r=>at(589,y(r)+(t.hats===1?0:12),head(t.outfits[r*t.cols],0)));
 const unfilled=t.outfits.map((_,i)=>i).filter(i=>!t.filled.includes(i));
 const next=unfilled[0],guide=t.filled.length-t.prefilled.length<t.guide;
 art+=t.outfits.map((a,i)=>{
  const r=Math.floor(i/t.cols),c=i%t.cols,done=t.filled.includes(i),bad=t.forbidden.includes(i);
  const lit=t.hint==='slot'+i||selected===i;
  const row=(t.lv===2||t.lv===9)&&Math.floor(next/t.cols)===r;
  const cross=t.lv===19&&(t.selection[0]===a[0]||t.selection[1]===a[1]);
  const w=dx-8,h=dy-9,s=Math.min((h-7)/(t.boots>1?320:t.hats>1?280:194),(w-6)/210);
  const edge=lit?'#dc8712':row||cross?'#f27594':done?'#f5be60':'#efbba1';
  const tile=rect(-w/2,-h/2,w,h,13,bad?'#edd9dc':lit||row||cross?'#fff5ad':done?'#fff3cb':'#ffeddf',
   edge,lit?5:3,done?'':'stroke-dasharray="6 7"');
  const suit=at(0,0,outfit(t,a),s);
  const body=bad?line('M-14 -14L14 14M14 -14L-14 14','#b75d78',9):
   done?suit:guide&&i===next?group('pulse',suit,`opacity="${.24+t.guide*.15}"`):at(0,0,path(heart,'#f8cfbd'),.59);
  return at(x(c),y(r),group(t.hint==='slot'+i?'zuRetry':t.last===i?'beat':'',tile+body+
    (t.lv===4&&done&&lit?glint(w*.36,-h*.38,1.2,'#ffad20'):''),
    t.hint==='slot'+i?'style="filter:drop-shadow(0 0 9px #ffb800)"':''))
 }).join('');
 return art
}
function countQuiz(t){
 let art=rect(46,40,908,635,40,'#fff8ee','#ea7593',6);
 if(t.ask<0){
  art+=t.sizes.map((n,k)=>at(500,125+k*126,many(n,i=>at(145*(i-(n-1)/2),0,item(t,k,i),.6)))).join('')+
   question(500,477,.86,'#ad4d72')
 }else{
  const cols=Math.ceil(t.total/3);
  art+=t.sample.map((a,i)=>at(...gridPoint(i,t.total,cols,500,232,787/cols,114),outfit(t,a),.36)).join('')+
   at(448,467,item(t,t.ask,0),.51)+question(556,467,.74,'#ad4d72')
 }
 return art+t.options.map((n,i)=>at(500+(i-1)*220,581,tap(t,'a'+n,
  rect(-94,-51,188,102,24,'#fff','#eb8e60',5)+numeral(n,0,0,1.65,'#ad4d72'),n+'こ'))).join('')
}
function draw(t){
 if(t.options)return frame(countQuiz(t));
 const ready=!t.selection.includes(-1),names=['うわぎ','ずぼん','ぼうし','くつ'];
 let art=at(265,351,group(t.last!=null?'beat':'',bear(costume(t,t.selection))),.98)+album(t);
 art+=t.sizes.map((n,k)=>many(n,i=>{
  const selected=t.selection[k]===i,edge=selected?'#d98917':'#d8877e';
  const key=rect(-52,-48,104,105,25,edge)+rect(-52,-53,104,105,25,selected?'#fff7ae':'#fffcf1',edge,4)+
   rect(-46,-47,92,92,21,'none',selected?'#ffc737':'#ffdfca',3)+at(0,0,item(t,k,i),k===0?.46:.57)+
   (selected?at(39,-41,dot(0,0,16,'#ffb21c','#fffdf3',3)+line('M-7 0L-2 6L8 -6','white',5)):'');
  const x=k<2?(k===0?76:455):265+(i-.5)*118;
  const y=k<2?338+(i-(n-1)/2)*(n===4?125:143):k===2?68:633;
  return at(x,y,tap(t,k+'-'+i,key,names[k]+(i+1)),k>=2?.86:1)
 })).join('');
 art+=at(t.boots>1?455:265,633,tap(t,'save',rect(-79,-39,158,95,47,ready?'#ae662e':'#c7807d')+
  rect(-79,-48,158,95,47,ready?'#ff9b39':'#eda398','#fff6de',5)+
  group(ready?'pulse':'',star(0,-2,.81)),'できた'),t.boots>1?.81:1);
 return frame(art)
}
function dressBridge(t){
 const a=t?.selection;
 if(!Array.isArray(a)||a.length<2||!a.every((v,k)=>t.styles?.[k]?.[v]!=null))return '';
 const model=group('bridgePop',group('bridgeBear sway',bear(costume(t,a))),'style="--start:.8"');
 const lights=[[-151,-118],[152,-184],[159,65],[-155,105],[-97,-247],[176,-59]].map(([x,y],i)=>{
  const jewel=i%2?star(0,0,.63):at(0,0,path(heart,'url(#dress-rose)','#cf5472',2),1.53);
  return at(x,y,group('bridgePop',jewel,`style="--delay:${240+i*130}ms"`))
 }).join('');
 return group('bridgeTrack',rect(0,0,1180,820,0,'#ffefacc4')+defs+'</defs>'+
  frame(at(265,351,model+lights,.98)))
}
function preview(){
 return at(0,230,defs+'</defs>'+bear([0,1,0,1]),.90)
}
registerType('dress',{
 title:'きせかえ あつめ',name:'着せ替え集め',field:'#ffedef',bar:'#ec6b92',background,spec,generate,preview,draw,bridge:dressBridge,answer,
 action:handle,hint:(t,id)=>id,describe:t=>({part:'gem',number:t.total-t.forbidden.length,color:t.color})
});

