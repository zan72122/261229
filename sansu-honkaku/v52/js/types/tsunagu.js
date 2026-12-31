import {registerType,legacyLevel,seq,range,g,box,dot,line,group,action,spark,
 locked,q,state,nextMove,wrong,win} from '../core.js';
import {pick,shuffle} from './frac.js';
import {picture,inks,names} from './tsukuru.js';

const modes=['two','three','corner','detour','wide','divide','four','standard','pocket','large',
 'five','continue','contrast','symmetry','order','separate','ends','branch','belong','plan'];
function spec(lv,st){
 const n=lv<=4?4:lv<=9?5:6,pairs=lv===1?2:lv<=6?3:lv<=10||lv===14?4:5;
 return {lv,st,n,pairs,mode:modes[lv-1],legacy:legacyLevel(lv)}
}
const near=(n,i,j)=>Math.abs(i%n-j%n)+Math.abs(Math.floor(i/n)-Math.floor(j/n))===1;
const neighbors=n=>seq(n*n,i=>[i-n,i-1,i+1,i+n].filter(j=>j>=0&&j<n*n&&near(n,i,j)));
// 色をマスに付けたときも一本道。直前以外の自分のマスとは辺を共有しない。
function follows(n,r,i){
 return near(n,r.at(-1),i)&&!r.slice(0,-1).some(j=>near(n,j,i))
}
// 端点以外は未知。途中の線を伸ばす順を固定して、同じ解を重複して数えない。
export function solve({n,ends}){
 const edges=neighbors(n),owners=new Int8Array(n*n).fill(-1),answers=[];
 const paths=ends.map(([a,b],k)=>{owners[a]=owners[b]=k;return [a]});
 function search(){
  let moves,best=-1;
  const live=new Set();
  for(let k=0;k<ends.length;k++){
   const r=paths[k],a=r.at(-1),b=ends[k][1];
   if(a===b)continue;
   live.add(a);live.add(b);
   // 相手に隣接したら、次に結ばなければ最後に弦が生じる。
   const options=edges[a].includes(b)?[b]:edges[a].filter(i=>owners[i]<0&&follows(n,r,i));
   if(!options.length)return;
   if(!moves||options.length<moves.length){moves=options;best=k}
  }
  if(!moves){
   if(!owners.includes(-1))answers.push(paths.map(r=>r.slice()));
   return
  }
  for(let i=0;i<owners.length;i++)if(owners[i]<0&&edges[i].filter(j=>owners[j]<0||live.has(j)).length<2)return;
  for(const i of moves){
   const old=owners[i];owners[i]=best;paths[best].push(i);
   search();
   paths[best].pop();owners[i]=old;
   if(answers.length===2)return
  }
 }
 search();return answers
}
// 各桁は解の色。隣り合う経路を弦ができないよう併合して作り、唯一解の盤を曲がり角の少ない順に収録。
const pool={
 two:['0001010101010111','0000111010001111','1000101010101110','1111000101010111','0000011101010001','0000011000101110','0001110110011111','1000101110011111','0111010100011111'],
 three:['0000111112221111','0001120112011111','0111012200022222','0111012101210022','0000012201120002','2222000212021222','0112012201200000','0000012001220002','0110010000022222'],
 corner:['0000111112221111','0000122211122222','0000012001200020','0000112012201111','0000011101220002','0000111112211211','0000011111212221','0111002112211111','0110010000022222'],
 detour:['0000111112221111','0000021002102210','2012201220022222','0000012001201122','0000011001202220','0000121112211111','0011011000002222','0111012221122222','0110010000022222'],
 wide:['0000011110000000222200000',
  '0000001110012100121101222',
  '2000022220111202222020000',
  '0222202112021220211100001',
  '0000001110112102221000000',
  '0001001110012200112000000',
  '2220021202212222111122221',
  '0000011110122102211011100',
  '0011101101010010101100022'],
 divide:['0000011110000000222200000',
  '0000011110100001111122221',
  '0211102122021200222000000',
  '0002102221021110222200002',
  '0000001110012110122201111',
  '0001101121012210111100000',
  '0112200121111211222111111',
  '0112101221012110111000000',
  '0011120100201102001022000'],
 four:['0000102301023010230102301',
  '3301123013230132311323333',
  '0111101221013230133300000',
  '1000010110101001112233333',
  '0000201222012330122300023',
  '0000001230012330110300003',
  '0011001100022030000333333',
  '3330031330112302223023330',
  '0001103001033000032033322'],
 standard:['0000102301023010230102301',
  '0111101222012320123301222',
  '0001201112012220133301113',
  '0000001120012200110003333',
  '0001101113000032220323333',
  '0000102201323313223133331',
  '0001103012330123001233311',
  '3330031330112302223023330',
  '0001103001033000032033322'],
 pocket:['0000102301023010230102301',
  '0011102131021310213122133',
  '2222220011211122222233333',
  '0012201121013210132101111',
  '0000001111000213302130011',
  '0111101221112111333311111',
  '0011101121012210133301113',
  '0011101121012210123101133',
  '0001103001033000032033322'],
 large:['000000111110122220111120222220333333',
  '012222012332012132011132333332322222',
  '000013011113012333012321012221011111',
  '022222021333221323233323222223333333',
  '000000011110010010010200000203222203',
  '000001022201000201222200233330222233',
  '000111011122012223011133033330000000',
  '000111220031233031230031230331233311',
  '000112020012022012002212300222330000'],
 five:['000000111110100000122223144443143333',
  '000000012222011112000222330000344444',
  '444410411110444400233444222224444444',
  '000004011104112204333204344404333444',
  '222000112020332022222042244442222222',
  '001124011224010004030404030404000444',
  '000222010002011222001244111243444443',
  '000011222112233122223124422224444444',
  '000011022000000330330033433003443333'],
 symmetry:['000000222222111112122222111111333333',
  '000010333010323010323010323000323333',
  '100000101111101222111232222232333332',
  '111111103331103031203032200032222222',
  '222222200012223012123011123331111111',
  '222000212111212221211121222121333111',
  '333000310010311110322220323320333000',
  '222211200221211121212221211331221111',
  '001111111221122211221112211222222233'],
 contrast:['000000012220011100033333000000444444',
  '000000111111122221121121121333111443',
  '000000011110012220002420322420324420',
  '011112013312014312014322011333001113',
  '000100020110020000023333022444002224',
  '000000011110012310002330402430444400',
  '000000012220011122000112332222222444',
  '012233010043000443444433433334444444',
  '000011022000000330330033433003443333'],
 separate:['000111044121043121043121043121443121',
  '000000111110000010222010232000233344',
  '444442000042014442014222004233444222',
  '220004212204211204221204322204344444',
  '001312011312013312413112411122444444',
  '222000200010202310222310000010044000',
  '333300311333331113222213333213443333',
  '011112012222011333001300400330440000',
  '000011022000000330330033433003443333'],
 branch:['000112030412030412230402230002222222',
  '000002011102012222022043000043444443',
  '000002011202331222341114344444333333',
  '001111011221000021222324233324222224',
  '001111021444221434334434433334444444',
  '011111012333022343023343022443002433',
  '000111220141200144203334200444220000',
  '000122020112020222022244033443003333',
  '000111020033022003042244044224004444'],
 plan:['000011022013020013033313034313044333',
  '300011333314222344333343344443333333',
  '001333101323111323333322344444333334',
  '000000011111000221333321344333334443',
  '000000011110012310002330402430444400',
  '222000112440122400123404133444111111',
  '004444044114041124111224133334134444',
  '011122013323011333001114100014111114',
  '002221022111221144211334212434222444'],
};
// 正方形の回転・反転。色や絵の入れ替えに関係なく、変形後の端点だけから再検算する。
export function transform(n){
 const flip=pick([true,false]),turn=pick([0,1,2,3]);
 return i=>{
  let x=i%n,y=Math.floor(i/n);
  if(flip)x=n-1-x;
  for(let j=0;j<turn;j++)[x,y]=[n-1-y,x];
  return x+n*y
 }
}
function generate(cfg){
 const {n,pairs,mode,st,lv}=cfg,list=pool[mode]||pool.five,edges=neighbors(n);
 const first=pick(list.slice(st-1,st+4));
 for(const code of [first,...list]){
  const at=transform(n),colors=[];
  [...code].forEach((k,i)=>colors[at(i)]=+k);
  const ends=shuffle(range(0,pairs-1)).map(k=>shuffle(colors.flatMap((v,i)=>
   v===k&&edges[i].filter(j=>colors[j]===k).length===1?[i]:[])));
  if(ends.some(a=>a.length!==2))continue;
  const result=solve({n,ends});
  if(result.length!==1||!result[0].every(r=>r.every(i=>colors[i]===colors[r[0]])))continue;
  const solution=result[0],marks=shuffle(range(0,5)).slice(0,pairs);
  const paths=solution.map(()=>[]);
  let active=-1;
  if(lv===12){
   active=solution.findIndex(r=>r.length===Math.max(...solution.map(a=>a.length)));
   paths[active]=solution[active].slice(0,Math.min(8-st,solution[active].length-1))
  }
  if(lv===17)solution.forEach((r,k)=>paths[k]=r.slice());
  const guide=lv===1||lv===19?shuffle(solution.flatMap((r,k)=>r.slice(1,-1).map(i=>[i,k]))).slice(0,6-st):[];
  return {...cfg,ends,solution,marks,paths,active,guide,revealed:[],color:pick(range(0,5))}
 }
 throw Error('つなぐ盤の端点を確認してください')
}
const owner=(t,i)=>t.paths.findIndex(r=>r.includes(i));
const anchor=(t,i)=>t.ends.findIndex(a=>a.includes(i));
function extendable(t,i){
 const k=t.active;
 return k>=0&&owner(t,i)<0&&(anchor(t,i)<0||anchor(t,i)===k)&&follows(t.n,t.paths[k],i)
}
function answer(i){
 if(locked||!(i>=0&&i<q.n*q.n))return;
 state.session.touched=true;q.hint=null;
 const {paths,ends,active,lv}=q,k=anchor(q,i),previous=owner(q,i);
 if(lv===17){
  const a=q.revealed.length;
  if(i!==ends[a][1])return wrong([i,ends[a][0]]);
  q.revealed.push(i);
  return q.revealed.length===ends.length?win():nextMove()
 }
 if(extendable(q,i)){
  paths[active].push(i);
  if(k>=0)q.active=-1
 }else if(k>=0){
  if(paths[k].length){
   paths[k]=[];if(active===k)q.active=-1
  }else{
   paths[k]=[i];q.active=k
  }
 }else if(previous>=0){
  q.active=previous;paths[previous]=paths[previous].slice(0,paths[previous].indexOf(i)+1)
 }else return;
 if(paths.every((r,j)=>r.length>1&&ends[j].includes(r.at(-1)))){
  const holes=range(0,q.n*q.n-1).filter(j=>owner(q,j)<0);
  if(!holes.length)return win();
  return wrong(holes)
 }
 nextMove()
}
const navy='#285790',tint='#dff5ff';
function board(t,finish=false){
 const {n,paths,marks,ends,active,guide,revealed}=t,d=650/n;
 const point=i=>[590+(i%n-(n-1)/2)*d,435+(Math.floor(i/n)-(n-1)/2)*d];
 const color=k=>inks[marks[k]],reverse=t.lv===17&&!finish;
 let art=box(242,87,696,696,42,'#9cc9e5','#ffffff',8),front='',hits='',lights='';
 for(let i=0;i<n*n;i++){
  const k=anchor(t,i),j=owner(t,i),[x,y]=point(i),next=extendable(t,i);
  const hidden=reverse&&k>=0&&i===ends[k][1]&&!revealed.includes(i);
  const focus=k>=0&&(k===active||reverse&&k===revealed.length&&!hidden);
  const loc=guide.find(a=>a[0]===i);
  art+=g(x,y,box(4-d/2,4-d/2,d-8,d-8,d*.14,t.hint?.includes(i)?'#ffe396':j<0?'white':'#f5fbff',
   focus?'#ffb427':next?color(active):'none',6,next?'stroke-dasharray="9 10"':'')+
   (next?dot(0,0,d*.08,color(active)):loc&&j<0?dot(0,0,d*.105,color(loc[1])):''));
  if(k>=0){
   const face=hidden?dot(0,0,d*.21,'white',color(k),5,'stroke-dasharray="6 7"'):
    dot(0,0,d*.38,'white',color(k),4)+g(0,0,picture(marks[k]),d*.0065);
   front+=g(x,y,finish?group('bridgeHop',face,'style="--delay:.87s;--hop:-16px"'):face)
  }
  if(!finish)hits+=action('tsunagu-'+i,box(x-d/2,y-d/2,d,d,4,'transparent'),k<0||hidden?'マス':names[marks[k]])
 }
 paths.forEach((r,k)=>{
  if(r.length<2)return;
  const track='M'+r.map(point).join('L');
  art+=line(track,color(k),d*.38)+line(track,'#ffffff45',d*.18);
  if(active===k)art+=dot(...point(r.at(-1)),d*.09,'white');
  if(finish)lights+=group('bridgeTrain',dot(0,0,d*.13,'#fff590')+dot(0,0,d*.075,'white')+spark(0,0,d*.19),
   'style="offset-path:path(\''+track+'\');animation-duration:1s"')
 });
 return art+front+lights+hits
}
function preview(){
 return g(0,213,box(-175,-175,350,350,36,'white')+
  line('M-110 -105H110V24',inks[0],42)+line('M-110 -6V107H110',inks[2],42)+
  g(-110,-105,picture(0),.94)+g(110,24,picture(0),.94)+g(-110,-6,picture(2),.94)+g(110,107,picture(2),.94))
}
function bridge(t){
 if(!t?.paths?.length||!t.paths.every(r=>r.length>1))return '';
 return group('bridgeTrack',box(0,0,1180,820,0,tint)+board(t,true))
}
registerType('tsunagu',{
 title:'おなじ ものを つなぐ',name:'同じものをつなぐ',field:tint,bar:navy,preview,spec,generate,draw:t=>board(t),bridge,answer,
 action:a=>{if(!a.startsWith('tsunagu-'))return false;answer(+a.slice(8));return true},
 hint:(t,ids)=>ids,describe:t=>({part:'gem',number:t.pairs,color:t.color})
});
