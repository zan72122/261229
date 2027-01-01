import {registerType,legacyLevel,pick,shuffle,g,box,dot,line,group,question,spark} from '../core.js';
import {indices,same,cell,passive,button,warn,panel,boardState,edit,play,hint,operate} from '../puzzle.js';

const modes=['four','turn','five','avoid','connect','square','mirror','standard','join','large',
 'touch','choices','chain','empty','order','both','restore','branch','match','extreme'];
// 連結な部屋を分割探索で選んだ原図。数字は部屋の所属のみで、塗る場所は記録しない。
const designs={
 four:['0000'],
 small:['01111/01222/00222','01111/00222/00222','00011/00011/22221','00111/00111/02222'],
 intro:['01112/00112/03332/03332','01112/03112/03332/00332','01112/01122/00322/03332','00112/01112/00332/03332'],
 mirror:['00011/02211/02111/02233/22333','00011/02111/02213/22213/23333','00011/22001/22011/23333/22333'],
 match:['01222/01112/00122/03333/00033','00111/01121/00022/33322/33222'],
 mid:['00111/00011/20223/22223/23333','00011/01112/00222/33332/33332','00001/20111/20031/20331/22333','00000/00111/20113/22213/22333'],
 wide:['001111/000111/233444/223334/223444','001111/002211/300224/302224/333444','001111/000012/034422/333422/344422','000122/011112/001322/041333/444433'],
 large:['000011/220311/233314/222314/225544/555554','001111/000112/000322/433352/444352/455555',
  '000111/201133/200333/222343/252544/255544','001111/200331/220333/222343/254443/555544',
  '000111/021111/022213/044253/445553/444533','000111/002221/333211/433251/444251/455555'],
 final:['0000011/2233331/2244311/5224441/5555441/5666647/5567777','0001122/0001123/4401223/4555553/4667733/4677773/6667733',
  '0000111/2001113/2204133/2204536/7444536/7775566/7755556','0012222/0111123/0445333/0445663/0455566/0775766/7777766',
  '0001222/0011112/3311442/5333444/5533366/5777766/5555776']
};
function spec(lv,st){
 const bank=['four','small','small','small','mid','intro','mirror','intro','mid','wide','wide','wide','large',
  'large','large','large','wide','large','match','final'][lv-1];
 const given=lv===1||lv>=14?0:lv<=3?2:lv===4&&st<=2?2:lv<=9||st<4?1:0;
 return {lv,st,bank,given,mode:modes[lv-1],legacy:legacyLevel(lv)}
}
const shapes=[[[0,0],[0,1],[1,1],[2,1]],[[0,0],[1,0],[2,0],[3,0]],
 [[0,0],[1,0],[2,0],[1,1]],[[0,1],[1,1],[1,0],[2,0]]];
// 鏡映と回転で得る全方位を平行移動して重複を除く。向きにかかわらず同じ色を使う。
const forms=shapes.flatMap((shape,kind)=>{
 const out=new Map();
 for(let r=0;r<4;r++){
  for(const sign of [1,-1]){
   const pts=shape.map(([x,y])=>[x*sign,y]),left=Math.min(...pts.map(p=>p[0])),top=Math.min(...pts.map(p=>p[1]));
   const cells=pts.map(([x,y])=>[x-left,y-top]).sort(([x,y],[u,v])=>y-v||x-u);
   const key=cells.join('/');
   if(!out.has(key))out.set(key,{cells,kind,sign})
  }
  shape=shape.map(([x,y])=>[-y,x])
 }
 return [...out.values()]
});
function partition(code){
 const rows=code.split('/').map(r=>[...r].map(Number));
 if(pick([0,1]))rows.reverse();
 if(pick([0,1]))rows.forEach(r=>r.reverse());
 const flip=pick([0,1]),w=flip?rows.length:rows[0].length,h=flip?rows[0].length:rows.length;
 const owner=indices(w*h).map(i=>flip?rows[i%w][Math.floor(i/w)]:rows[Math.floor(i/w)][i%w]);
 const rooms=indices(Math.max(...owner)+1).map(r=>indices(owner.length).filter(i=>owner[i]===r));
 return {w,h,owner,rooms}
}
function graph({w,h,owner,rooms}){
 const blocks=[],near=owner.map((_,i)=>{
  if(i%w<w-1&&i<w*(h-1))blocks.push([i,i+1,i+w,i+w+1]);
  return [i-w,i+w,i%w?i-1:-1,i%w<w-1?i+1:-1].filter(j=>j>=0&&j<owner.length)
 });
 const options=rooms.map(()=>[]);
 for(const {kind,cells,sign} of forms)for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(cells.some(([u,v])=>u+x>=w||v+y>=h))continue;
  const ids=cells.map(([u,v])=>(v+y)*w+u+x),room=owner[ids[0]];
  if(ids.every(i=>owner[i]===room))options[room].push({ids,kind,sign})
 }
 return {blocks,near,options}
}
function linked(near,a){
 const start=a.findIndex(Boolean);
 if(start<0)return false;
 const seen=new Set([start]);
 for(const i of seen)for(const j of near[i])if(a[j])seen.add(j);
 return seen.size===a.filter(Boolean).length
}
function search(net,t,relax=''){
 const {blocks,near,options}=net,{rooms,owner,initial,fixed}=t;
 const a=owner.map(()=>0),out=[],placed=[];
 const lists=options.map((list,r)=>fixed.includes(r)?list.filter(p=>p.ids.every(i=>initial[i])):list);
 const order=indices(rooms.length).sort((i,j)=>lists[i].length-lists[j].length);
 function visit(k){
  if(k===order.length){
   if(relax==='connect'||linked(near,a))out.push(a.slice());
   return
  }
  const r=order[k];
  for(const p of lists[r]){
   if(relax!=='touch'&&p.ids.some(i=>near[i].some(j=>{
    const other=placed[owner[j]];
    return a[j]&&other.kind===p.kind&&(relax!=='mirror'||other.sign===p.sign)
   })))continue;
   placed[r]=p;
   for(const i of p.ids)a[i]=1;
   if(relax==='square'||!blocks.some(b=>b.every(i=>a[i])))visit(k+1);
   for(const i of p.ids)a[i]=0;
   if(out.length>=2)return
  }
 }
 visit(0);return out
}
export function solve(t,relax=''){return search(graph(t),t,relax)}
const piece=(list,a)=>list.find(p=>p.ids.every(i=>a[i]));
function generate(cfg){
 const {lv,st,bank,given}=cfg,list=designs[bank];
 const rule=({5:'connect',6:'square',7:'mirror',9:'connect'})[lv]||'touch';
 for(const code of [list[Math.floor(list.length*(st-1)/5)],...shuffle(list)]){
  const t={...cfg,type:'lits',...partition(code),fixed:[],options:[],marked:-1};
  const net=graph(t),{rooms,owner}=t,{options}=net;
  const all=search(net,t);
  if(all.length!==1)continue;
  const solution=all[0],ids=indices(rooms.length),kinds=options.map(a=>piece(a,solution).kind);
  if(lv===19&&new Set(kinds).size!==rooms.length)continue;
  const groups=given===2?ids.map(r=>ids.filter(i=>i!==r)):given?ids.map(i=>[i]):[[]];
  for(const fixed of shuffle(groups)){
   const open=ids.filter(r=>!fixed.includes(r));
   if(lv===3&&rooms[open[0]].length!==5)continue;
   if(lv===2&&kinds[open[0]]===1)continue;
   t.solution=solution;t.fixed=fixed;
   t.initial=owner.map((r,i)=>fixed.includes(r)?solution[i]:0);
   if(lv>=4&&search(net,t,rule).length!==2)continue;
   if(lv===16&&search(net,t,'square').length!==2)continue;
   if(lv===18&&!open.some(r=>new Set(options[r].map(p=>p.kind)).size===2))continue;
   if(lv===17){
    t.marked=pick(ids);t.missing=kinds[t.marked];t.fixed=ids.filter(r=>r!==t.marked);
    t.initial=solution.map((v,i)=>owner[i]===t.marked?0:v);
    t.options=shuffle([t.missing,...shuffle(ids.slice(0,4).filter(i=>i!==t.missing)).slice(0,st<3?2:3)])
   }
   const answers=search(net,t);
   if(answers.length!==1||!same(answers[0],solution))continue;
   t.guide=lv===18?open.find(r=>new Set(options[r].map(p=>p.kind)).size===2):
    open.sort((a,b)=>options[a].length-options[b].length)[0];
   return boardState(t,t.initial.slice())
  }
 }
 throw Error('部屋の形を確認できません')
}
export function conflict(t){
 const {grid:a,rooms,owner,fixed,initial}=t,{near,blocks,options}=graph(t),bad=new Set();
 const types=rooms.map((room,r)=>{
  const p=piece(options[r],a);
  if(!p||room.filter(i=>a[i]).length!==4||fixed.includes(r)&&room.some(i=>initial[i]!==a[i]))room.forEach(i=>bad.add(i));
  return p?.kind
 });
 if(bad.size)return [...bad];
 a.forEach((v,i)=>{
  if(v)for(const j of near[i])if(a[j]&&owner[j]!==owner[i]&&types[owner[i]]===types[owner[j]]){bad.add(i);bad.add(j)}
 });
 for(const block of blocks)if(block.every(i=>a[i]))block.forEach(i=>bad.add(i));
 if(!linked(near,a))a.forEach((v,i)=>{if(v)bad.add(i)});
 return [...bad]
}

const field='#eef1ff',bar='#474976',palette=['#e66050','#179e98','#8c64cd','#e9a020','#509fd1'];
function block(kind){
 const c=palette[kind??4];
 return box(-46,-45,92,93,10,bar)+box(-46,-47,92,89,10,c)+
  line('M-36 -20V-31Q-36 -37 -29 -37H11','#ffffff85',6)
}
function sample(k,angle=0){
 const shape=shapes[k],w=Math.max(...shape.map(p=>p[0])),h=Math.max(...shape.map(p=>p[1]));
 return g(0,0,shape.map(([x,y])=>g((x-w/2)*100,(y-h/2)*100,block(k))).join(''),.36,angle)
}
function diagram(t){
 const focus=t.last<0?t.guide:t.owner[t.last],net=graph(t);
 const choices=net.options[focus].filter(p=>t.rooms[focus].every(i=>!t.grid[i]||p.ids.includes(i)));
 const active=t.lv<=8||t.lv===12||t.lv===18;
 return box(-155,-175,310,350,30,'white')+shapes.map((_,k)=>{
  const x=k===1?0:k===0?-71:k===2?71:0,y=k===1?-110:k===3?110:0;
  const viable=choices.some(p=>p.kind===k);
  return g(x,y,group('',sample(k,k===0&&t.lv===2?90:0),active&&!viable?'opacity=".22"':''),1.02)
 }).join('')
}
function board(t,finish=false){
 const {w,h,rooms,owner,grid,initial,fixed,lv,marked}=t,{options}=graph(t);
 const types=rooms.map((room,r)=>room.filter(i=>grid[i]).length===4?piece(options[r],grid)?.kind:undefined);
 const d=Math.min(175,(finish?670:635)/h,(finish?810:700)/w);
 const selected=t.last<0?t.guide:owner[t.last];
 let art=box(-6,-6,w*100+12,h*100+12,10,bar,'white',4),edges='',paint='';
 grid.forEach((v,i)=>{
  const r=owner[i],x=i%w*100,y=Math.floor(i/w)*100,locked=fixed.includes(r),reverse=lv===17;
  const guide=reverse?r===marked:r===selected&&(t.last>=0||t.history.length<6-t.st||lv===18);
  let face=box(-50,-50,100,100,0,finish?'#fffefa':locked?'#e1e6f4':guide?'#fff1bd':'#fffefa','#c5cfdf',2);
  if(!finish&&!reverse&&!locked)face=button('lits',i,face,v?'けす':'ぬる');
  art+=cell(i,w,face);
  if(x&&owner[i-1]!==r)edges+='M'+x+' '+y+'v100';
  if(y&&owner[i-w]!==r)edges+='M'+x+' '+y+'h100';
  let pieceArt=v?block(types[r]):'';
  if(initial[i]&&!finish)pieceArt+=dot(30,-30,7,'white');
  if(!finish&&reverse&&marked===r&&!t.grid.some((b,j)=>b&&owner[j]===r)&&i===rooms[r][0])pieceArt+=question(0,0,.79,bar);
  if(!reverse&&t.hint?.includes(i))pieceArt+=warn();
  if(finish&&v)pieceArt=group('bridgeHop',pieceArt+spark(26,-26,13),'style="--hop:-23px;--delay:'+(.9*r/rooms.length)+'s"');
  paint+=cell(i,w,pieceArt)
 });
 return g((finish?590:425)-w*d/2,(finish?410:433)-h*d/2,art+passive(line(edges,bar,8)+paint),d/100)
}
function draw(t){return board(t)+panel(t,bar,diagram(t),k=>g(0,0,sample(k),t.options.length>3?.77:1.12))}
function answer(k){
 play(k,conflict,(t,key)=>{
  const i=+key;
  if(t.grid[i]!=null&&!t.fixed.includes(t.owner[i]))edit(t,i,1-t.grid[i])
 },t=>{for(const i of t.rooms[t.marked])t.grid[i]=t.solution[i]})
}
function bridge(t){return t?.grid?.length?group('bridgeTrack',box(0,0,1180,820,0,field)+board(t,true)):''}
function preview(){
 return g(0,215,box(-168,-169,336,338,30,'white',bar,5)+g(-67,-73,sample(0),1.35)+
  g(90,-62,sample(1,90),1.2)+g(-79,65,sample(2,90),1.23)+g(55,87,sample(3),1.37))
}
function describe({w,h,owner,solution,color}){
 const cut=[],colors=[],d=264/Math.max(w,h);
 solution.forEach((v,i)=>{
  if(!v)return;
  const x=(i%w-w/2)*d,y=(Math.floor(i/w)-h/2)*d;
  cut.push([[x,y],[x+d,y],[x+d,y+d],[x,y+d]].map(p=>p.map(Math.round)));
  colors.push((owner[i]+color)%6)
 });
 return {part:'shape',kind:'square',number:cut.length,colors,cut,color}
}
registerType('lits',{
 title:'テトロミノ',name:'テトロミノ',field,bar,preview,spec,generate,draw,bridge,answer,
 action:a=>operate('lits',answer,a),hint,describe
});
