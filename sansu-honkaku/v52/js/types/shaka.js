import {registerType,legacyLevel,seq,range,g,box,dot,path,line,group,action,spark,keyCap,
 starShape,locked,q,state,nextMove,wrong,win} from '../core.js';
import {pick,shuffle} from './frac.js';
import {transform} from './tsunagu.js';

const modes=['corner','zero','one','straight','diamond','count','wide','standard','four','long',
 'turn','touch','sparse','missing','large','rightAngles','restore','branch','sides','extreme'];
// a,b,c,d は黒い三角の直角の位置（左上から時計回り）。. は白、# はヒントなし。
// 縦横または斜めの長方形による被覆を列挙し、手がかりのみから一意と確認した盤。
const pool={
 intro:['#....#ab#.dc#.##','..#.#ab.#dc.####','.###.#ab#.dc#.##','.ab.#dc#..######','#####...ab##dc##',
  '#.###.#.ab##dc##','#.ab##dc#..#####','.#####.#ab.#dc##','ab##dc.#####..##','#####.ab##dc##.#',
  '##ab##dc#.#.####','#ab#.dc#.#######'],
 zero:['0##...ab##dc0..#','0.#.#.ab0.dc#.##','##0.ab#.dc#..#0#','.##0#ab##dc#...0','.0#0.##..ab##dc#',
  '#...ab#0dc#0####','#ab#.dc#.##0.#0#','..##00###.ab##dc','...0#ab##dc#0###','ab##dc###.#.0.#0',
  '#######0ab..dc#0','ab.#dc#0##.####0'],
 one:['#1ab.1dc.####...','..####1..ab.#dc1','..###ab11dc##...','####....#1ab#1dc','###..#11#.ab#.dc',
  '##.##1.#.ab1.dc#','#1#.1ab.#dc##..#','#.##1###ab#.dc1.','#ab#.dc1##1.###.','#ab#1dc.#1#.##.#',
  'ab1#dc1##...####','####1###ab#.dc1.'],
 flat:['#..#.#0#.#..0#..','0##...#.###...0.','#.#.0.#..##..##0','###...#.#0.#0##.','##..#.##0.0###..',
  '##0#.#...####.0.','#.#.#.##0.0##.#.','#..##0#.####...0','#0...####...#0##','.##..##.#.#0#0#.',
  '..####0.#.#.#.0#','....####0.##0#.#'],
 double:['ab2#dcab1#dc....','##ab..dc#ab2.dc1','#.##ab21dcab..dc','#ab1#dc.ab2.dc#.','#1ab#.dc#ab2.dc#',
  '..ab##dc1ab2#dc#','ab1#dc2#.ab#.dc#','##0#ab##dcab#2dc','#2ababdcdcab#2dc','#ab#2dc2ababdcdc',
  'ab2#dcababdcdc2#','ababdcdc2ab2#dc#'],
 three:['.ab#.1dc##.3ab.abdc.dc##0','#....1#1abab3dcdcab###dc#','##0.#ab2abdc3dc.ab##.dc##',
  '##ab#abdc.dc3#.#ab1.#dc1#','...ab#abdc1dc31##ab###dc#','###.#ab1.#dc3ab#abdc#dc#1',
  '1ab###dcab##3dc##ab2#.dc.','ab###dc3ab#abdc#dc#1##1..','ab###dc##0#3ab#abdc#dc.1#',
  '##01#ab#abdc3dc#ab###dc##','#1ab###dc#ab32#dcab###dc#','#ab2##dcab##3dc##ab##1dc#'],
 five:['#.##0.###00....#abab.dcdc','ab2abdc#dc#####.0###0....','##0#.###0...#1##abab#dcdc',
  '##1ab#0#dc..#####1ab#..dc','...##0##ab.##dc##ab2#1dc#','.##ab.##dc.###1##ab1##dc1',
  '##.###.###abab1dcdc###1#0','.ab#.1dc2.##ab#abdc.dc.1.','ab.0#dc.#1.#.abab#dcdc1..',
  'ab.abdc#dc1#...##ab1##dc1','#.01##.#abab#dcdc#ab#.1dc','1ab###dc#1.abab#dcdc0#.##'],
 mixed:['.ab##.dc.0#2#.#.ab.#1dc.#','#ab##.dc#0.##..#1ab#..dc1','ab###dcab#1#dc#..#1...0#.',
  '##1ab.##dc.0#...#ab###dc1','#.1ab0.2dc##ab###dc#...##','0###.1.ab.abdc.dc2#.#####',
  '##ab#.1dc##1#..#ab###dc1#','ab#..dc#ab2abdc1dc2#....#','0#2ab.abdc.dc##.ab1..dc##',
  '0.ab###dc.#ab31#dcab...dc','ab###dc.1###.abab2dcdc1##','#ab#.#dc###22##abab#dcdc1'],
 four:['#..0###ab...#dcab1ab4dc.dcabab1#dcdc','1##1..abab..dcdcab#ab4dc.dcab###2dc#',
  '####..1#abababdcdcdc4ab2#abdc#.dc.1#','###...#ab####dcab1ab4dc2dcabab#2dcdc',
  '#1#ab#.abdc2.dc4ab.3abdcabdc##dc####','ab.10#dcab##abdc##dc4ab.#abdc.#dc2##',
  '####ab#ab3dc#dcab#ab4dc1dcab.###dc.0','#111..abab##dcdcab#ab4dc#dcab####dc#',
  '1ab####dcab#ab4dc#dcab#11.dcab#.##dc','##ab##0#dcab#ab4dc#dcab#ab3dc#dc1#.#',
  '####1##2abababdcdcdc4ab##abdc##dc##0','01#1ab#ab#dc#dcab#ab4dc#dcab####dc##'],
 long:['#####0#abab#a.cdc2dc..ab1##1dc.###..','#.#ab#.abdc.#d.b3.0.d.b1#abdc##dc##0',
  'ab1#.#dc3ab###a.c#.a.c##.dcab1.#2dc#','ab#1##dcab#.3a.c1.a.c###dcab####dc1#',
  '#1.##.ab.ab.dc.d.b2#0#dcab#ab2dc#dc#','1#ab20abd.b#dc3dc##...ab#ab#dc#dc###',
  '##0###ab#ab#dc#d.b1###dc1abab2#dcdc#','ab#ab#dca.c#2a.c2#.dc#..1ab#ab.dc2dc',
  '12ab##abdc##d.b4ab#d.bdcabdc#1dc...#','###ab##abdc2#d.bab13dcdcab#ab#dc2dc#',
  'ab..abdc12dcab#ab#dca.c#2a.cab#dc3dc','#2abababdcdcdcab#1#3d.b2#abd.b#dc#dc'],
 six:['#.##1##.##ab#.#1dc1#....abab1#dcdc##','...#.###2ab##abdc.#dc#ab0#abdc#1dc#1',
  'ab.##1dc.1ab#1.#dc##1ab#ab#dc#dc..##','#abab##dcdc1#2###0.abab##dcdc1######',
  '#ab#1#1dc#ab1###dcabab##dcdc####1###','0#ab####dc#1ab3#abdcabdc##dc###0####',
  '###1ab#0#1dc....abababdcdcdcab###2dc','ab#ab#dc2dc####2ab#ab#dc1dcab.##2dc.',
  '#1#ab1ab#dc.dc#3abababdcdcdc###1####','#.1###abababdcdcdc23ab#2abdcabdc..dc',
  'abab#1dcdcab#2#3dcabab#.dcdcab..1#dc','##2ab#1abdc##dcab.ab#dc2dcabab1.dcdc'],
 sparse:['..0##1..#.ab###.dc###.abab#.dcdc1##1','.1ab.#.#dc.#.ab#ab.dc#dc##1####...##',
  'abab.#dcdc.#1#2ab#..#dc#####..#.####','##..##ab2ab#dc#dc###...#####ab####dc',
  '###.##1ab.###dc.abab##dcdc#####1####','#ab#1##dc#ab.2##dc#ab####dc.#####.##',
  '....##ab#1abdc..dc2#..#1abab##dcdc1#','###.###ab2ab.dc#dc.##.ab.ab#dc#dc###',
  '#1#ab#ab.dc#dc####.ab2ab.dc#dc######','1#ab2#abdcabdcabdc12dc##..ab1#..dc##',
  'ab2#..dcabab.#dcdc.#..#2ab##abdc##dc','.#2ab##abdc##dcab.#abdc#.dc#ab.##1dc'],
 seven:['.#####0.1ab....#dcab###..dc##ab##..#dc10..###0###','#1ab##..#dc#0#.##..####1..##1abab1##dcdc#####...#',
  '.#.####.#.##0#.##..##1..#1##ab#ababdc2dcdc.####1#','1ab#0..#dc##..#ab#####dc...##1###ab##0.#dc.#0.###',
  '###1ab###0#dc#ab##.abdc##.dc#.#.##1.##.###.##0..0','#####0.####1#.#abab#01dcdc#######ab..#.#dc###.#1#',
  '#0#ab##..1dc##..#ab#.###dc1####ab#####dc#####1#0.','....#1######ab###abdcab#dc2#dcab####.dc1###.##00#',
  '#.01ab##.#1dc#####ab1##.#dc###.####ab.#ab1dc##dc#','....1###1#ab##ab3dc..dcab#ab.2dc#dc.###ab2####dc#',
  'ab##0#1dc##2ab.##abdc###dc#2..ab#ab##dc#dc###1###','....ab#1###dc#ab###abdcab2dc##dc2abab2##dcdc###1.'],
 extreme:['.##1###.#ab###.a..b1..d..c#.abdcab.d.ba.c#2dcdc##','###ab#0###d.b.##abdc.#a.cab.a.ca..bdc3d..c####dc2',
  'ab###abd.b#a.c#dc#dc#.#ab3##.a..bab#d..cdc##dc#.#','ab22ab#dcabd.b3a..bdca....b#d....c##d..cab#2dc3dc',
  'ab22ab#d.ba..b.dcd..c#3abdc##a..b3##d..cab##dc#dc','ab3ab##dca..b##a...c#2d..c##abdcab#d.b#d.b#dc##dc',
  '####ab###abd.b#a..bdc#d..c#.abdc4abd.b#a.c#dc#dc#','#ab3ab##d.bd.b#.d.bdc###dc##ab###abd.b#a.c#dc#dc#',
  '#ab####a.c#ab2dcabd.b#a..bdca...cabd..ca.c#dc3dc2','#ab#ab#a.ca..bdca...c##d..c3#abdcab#d.ba.c#2dcdc2',
  '.ab2##1a.cababdca.cdc##dcab#ab4a.c2dca.cab##dc#dc','ab2#ab#dcabd.babd.bdcdc3dc##ab##ab#d.b#d.b2dc##dc'],
};
function spec(lv,st){
 const bank=['intro','zero','one','flat','double','three',st<4?'five':'six','mixed','four','long',
  'long','six','sparse','six','seven','long','seven','sparse','long','extreme'][lv-1];
 return {lv,st,mode:modes[lv-1],bank,n:Math.sqrt(pool[bank][0].length),legacy:legacyLevel(lv)}
}
const corners=[[0,0],[1,0],[1,1],[0,1]],dirs=[[0,-1],[1,0],[0,1],[-1,0]];
function neighbor(i,n,d){
 const x=i%n+dirs[d][0],y=Math.floor(i/n)+dirs[d][1];
 return x<0||y<0||x>=n||y>=n?-1:x+n*y
}
function generate(cfg){
 const {lv,st,n,bank}=cfg,at=transform(n),codes=pool[bank],code=pick(codes.slice(2*st-2,2*st+2));
 const ids=corners.map(([x,y])=>(x+n*y)*(n-1)),turn=ids.map(i=>ids.indexOf(at(i)));
 const blocks=[],solution=[];
 [...code].forEach((c,i)=>{
  const k=at(i),v='abcd.'.indexOf(c);
  blocks[k]=v>=0?-2:c==='#'?-1:Number(c);
  solution[k]=turn[v]??4
 });
 const spots=shuffle(range(0,n*n-1).filter(i=>solution[i]<4));
 const show=lv===1?Math.max(0,4-st):lv===14?Math.max(1,spots.length-st-1):
  lv===2||lv===3||lv===5?Math.max(0,3-st):0;
 const fixed=spots.slice(0,show),tri=solution.map((v,i)=>fixed.includes(i)?v:4);
 // 直交だけの盤には余分な三角を置いておく。回すと最後に白へ戻る。
 if(lv===4)shuffle(range(0,n*n-1).filter(i=>blocks[i]===-2)).slice(0,Math.ceil(st/2)).forEach(i=>tri[i]=pick([1,2,3]));
 return {...cfg,blocks,tri,fixed,solution,color:pick(range(0,5))}
}
// 半マスを面積1とする。辺を共有する白だけを連結し、外接長方形を埋め切るかを
// (x,y) と (x+y,x-y) の両座標系で検査する。点で触れるだけなら別領域。
export function inspect({n,blocks,tri}){
 const bad=[],rects=[],left=new Set(),open=(i,d)=>tri[i]!==d&&tri[i]!==((d+1)%4);
 blocks.forEach((v,i)=>{
  if(v===-2)left.add(i);
  else if(v>=0&&dirs.filter((_,d)=>tri[neighbor(i,n,d)]<4).length!==v)bad.push(i)
 });
 while(left.size){
  const cells=new Set([left.values().next().value]),points=[];
  let area=0;
  for(const i of cells){
   left.delete(i);
   area+=tri[i]===4?2:1;
   corners.forEach(([dx,dy],d)=>{
    const x=i%n+dx,y=Math.floor(i/n)+dy,j=neighbor(i,n,d);
    if(d!==tri[i])points.push([x,y,x+y,x-y]);
    if(left.has(j)&&open(i,d)&&open(j,(d+2)%4))cells.add(j)
   })
  }
  const lo=seq(4,k=>Math.min(...points.map(a=>a[k]))),hi=seq(4,k=>Math.max(...points.map(a=>a[k])));
  const span=k=>hi[k]-lo[k],tilt=area===span(2)*span(3);
  if(!tilt&&area!==2*span(0)*span(1)){bad.push(...cells);continue}
  const k=tilt?2:0;
  rects.push(corners.map(([dx,dy])=>{
   const x=lo[k]+dx*span(k),y=lo[k+1]+dy*span(k+1);
   return tilt?[(x+y)/2,(x-y)/2]:[x,y]
  }))
 }
 return {bad,rects}
}
const tint='#e3f5fc',navy='#264765',stone='#315777',teal='#008f87',gold='#ffb624';
const button=(a,art,label)=>action('shaka-'+a,art,label);
const triangle=v=>v===4?'':g(50,50,path('M-50 -50H50L-50 50Z',navy),1,v*90);
function mark(v){
 if(v<0)return '';
 if(!v)return dot(50,50,16,'none','white',6);
 return seq(v,i=>dot(v===1?50:36+i%2*28,v<=2?50:36+28*Math.floor(i/2),9,'white')).join('')
}
function outlines(rects,finish){
 return rects.map((pts,i)=>{
  const d='M'+pts.map(([x,y])=>[x*100,y*100]).join('L')+'Z';
  if(!finish)return path(d,'#e1fdf8',teal,7);
  const delay=i*.75/rects.length;
  return group('bridgeFlash',path(d,'#fff4a8',gold,7)+spark(pts[0][0]*100,pts[0][1]*100,23,gold),
   'style="--delay:'+delay+'s"')+line(d,teal,4,'class="bridgeStroke" pathLength="1" style="--delay:'+delay+'s"')
 }).join('')
}
function sample(){
 const list=[4,0,1,2,3];
 return g(0,-75,seq(5,i=>g((i-2)*62,0,box(0,0,100,100,9,'white',stone,4)+triangle(list[i]),.49)).join(''))+
  g(25,-35,line('M128 0Q128 25 101 25H-101Q-128 25 -128 0M-140 10L-128 0L-116 10',teal,5))+
  g(-65,40,box(0,0,200,200,8,'white')+seq(4,i=>g(corners[i][0]*100,corners[i][1]*100,triangle(i))).join('')+
   line('M100 0L200 100L100 200L0 100Z',gold,6),.9)
}
function board(t,finish=false){
 const {blocks,n,tri,fixed,lv,solution}=t,d=660/n;
 let art=box(-11,-11,682,682,19,stone,'white',7);
 blocks.forEach((v,i)=>{
  const black=v!==-2,warn=t.hint?.includes(i),pinned=fixed.includes(i),turn=lv===11;
  const cell=box(0,0,100,100,0,black?stone:'white','#b6d3de',1.6)+
   (black?mark(v):triangle(tri[i]))+
   (pinned?dot(50,50,6,gold,'white',2):'')+
   (turn&&solution[i]<4&&tri[i]===4?dot(50,50,23,'none','#33b9ac',5,'stroke-dasharray="7 9"'):'')+
   (warn?box(4,4,92,92,6,'none','#f36669',6):'');
  const tile=g(i%n*d,Math.floor(i/n)*d,group(warn?'zuRetry':'',cell),d/100);
  art+=finish||black||pinned||turn&&solution[i]===4?tile:button(i,tile,'さんかくを まわす')
 });
 if(finish)art+=g(0,0,outlines(inspect(t).rects,true),d/100,0,'pointer-events="none"');
 if(finish)return g(260,80,art);
 const guide=[17,19].includes(lv)?
  g(811,165,box(-9,-9,n*100+18,n*100+18,18,stone)+outlines(inspect({...t,tri:solution}).rects,false),285/(100*n)):
  g(928,298,sample());
 return g(79,106,art)+guide+button('check',keyCap(953,637,232,111,
  path(starShape(42),'#fff48e','#fff',5),false,teal,'#086868'),'できた')
}
function answer(k){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(k==='check'){
  const {bad}=inspect(q);
  if(bad.length)return wrong(bad);
  return win()
 }
 const i=Number(k);
 if(q.blocks[i]!==-2||q.fixed.includes(i)||q.lv===11&&q.solution[i]===4)return;
 q.tri[i]=(q.tri[i]+1)%5;
 nextMove()
}
function preview(){
 return g(-157,56,box(-5,-5,310,310,13,stone,'white',7)+
  [0,1,2,3,2,4,4,4,4].map((v,i)=>g((i%3)*100,Math.floor(i/3)*100,
   [2,5,6].includes(i)?mark(i===2?1:-1):box(0,0,100,100,0,'white','#acccdc',2)+triangle(v))).join(''),1.05)
}
function bridge(t){
 if(!t?.tri?.length)return '';
 return group('bridgeTrack',box(0,0,1180,820,0,tint)+board(t,true))
}
function describe(t){
 const cut=inspect({...t,tri:t.solution}).rects.map(r=>r.map(p=>p.map(a=>Math.round((a/t.n-.5)*280))));
 return {part:'shape',kind:'square',cut,number:cut.length,colors:cut.map((_,i)=>(t.color+i)%6),color:t.color}
}
registerType('shaka',{
 title:'シャカシャカ',name:'シャカシャカ',field:tint,bar:navy,preview,spec,generate,draw:t=>board(t),answer,bridge,
 action:a=>{if(!a.startsWith('shaka-'))return false;answer(a.slice(6));return true},
 hint:(t,bad,stage)=>stage===1?bad:[t.tri.findIndex((v,i)=>t.solution[i]!==v)],describe
});
