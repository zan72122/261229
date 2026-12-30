import {registerType,legacyLevel,seq,range,pick,shuffle,g,box,dot,line,group,question,keyCap,spark} from '../core.js';
import {transform} from './tsunagu.js';
import {indices,same,reduceClues,cell,frame,panel,pips,button,passive,warn,flash,boardState,edit,play,hint,operate} from '../puzzle.js';

const modes=['small','four','spacing','wide','fewer','five','far','standard','sixRows','six',
 'oneEach','bent','triple','sparse','order','influence','restore','pair','match','minimal'];
function spec(lv,st){
 const n=lv<=3?4:lv<=8?5:lv===20?7:6,max=lv===1?3:lv<=5?4:lv<=9?5:6;
 const count=[12,11,10,16,13,16,14,13,19,18,0,14,13,11,11,12,0,12,10,0][lv-1];
 return {lv,st,n,max,count:Math.max(0,count-st+1),mode:modes[lv-1],legacy:legacyLevel(lv)}
}
const distance=(i,j,n)=>i%n===j%n?Math.abs(i-j)/n:Math.floor(i/n)===Math.floor(j/n)?Math.abs(i-j):Infinity;
const value=bit=>32-Math.clz32(bit);
const size=seq(64,i=>i.toString(2).split('1').length-1);
function rules(n,owner,limit=v=>v){
 const rooms=indices(Math.max(...owner)+1).map(r=>indices(n*n).filter(i=>owner[i]===r));
 const domain=owner.map(r=>(1<<rooms[r].length)-1);
 const peers=owner.map((r,i)=>rooms[r].map((_,v)=>indices(n*n).filter(j=>
  i!==j&&(owner[j]===r||distance(i,j,n)<=limit(v+1)))));
 return {rooms,domain,peers}
}
// 候補のビット集合。確定値を部屋と十字から消し、部屋内で置き場が一つの値も確定する。
function propagate({rooms,peers},a){
 let changed=true;
 while(changed){
  changed=false;
  for(let i=0;i<a.length;i++){
   const bit=a[i];
   if(!bit)return false;
   if(size[bit]!==1)continue;
   for(const j of peers[i][value(bit)-1]){
    if(!(a[j]&bit))continue;
    if(!(a[j]^=bit))return false;
    changed=true
   }
  }
  for(const room of rooms){
   for(let bit=1;bit<1<<room.length;bit<<=1){
    let place=-1;
    for(const i of room)if(a[i]&bit){
     if(place!==-1){place=-2;break}
     place=i
    }
    if(place===-1)return false;
    if(place>=0&&a[place]!==bit){a[place]=bit;changed=true}
   }
  }
 }
 return true
}
function search(rules,clues,limit=2,random=false){
 const result=[];
 function visit(a){
  if(!propagate(rules,a))return;
  let i=-1;
  for(let j=0;j<a.length;j++)if(size[a[j]]>1&&(i<0||size[a[j]]<size[a[i]]))i=j;
  if(i<0){result.push(a.map(value));return}
  const choices=[];
  for(let b=a[i];b;b&=b-1)choices.push(b&-b);
  for(const bit of random?shuffle(choices):choices){
   const child=a.slice();child[i]=bit;visit(child);
   if(result.length>=limit)return
  }
 }
 visit(rules.domain.map((v,i)=>clues[i]?v&(1<<clues[i]-1):v));
 return result
}
export function solve({n,owner,clues},limit=2,random=false){
 return search(rules(n,owner),clues,limit,random)
}

// 連結な部屋に分割した原図。解の数列は持たず、回転・反転した部屋から毎回構成する。
const plans={
 43:['0011221324334455','0123012301435544','0111002345234553','0012331244124555','0011203422345534'],
 44:['0001022132213444','0111001233223442','0011221324432433','0011002233223344','0001023142314331','0001220122334443'],
 54:['0001234112344423556235566','0011200112334223546655566','0112300123405534655746667','0112201334055346773867788',
  '0011102133425554445677666','0001122011324553346577666','0001234412334456755567888','0001102314523145534456666'],
 55:['0001120211222314453344555','0011100211332243522435554','0011203112032224345544455','0000102311423314233542555',
  '0001101112033224333544455','0011100112033223334255444','0011100112344523445234552','0001100211322443322433554'],
 65:['000112001112334422335442655477666677','001222011223441133445663745563775566','000122034111334155644455666758997788',
  '000112031112034442536662557772557788','001112001122304422355446355546777666','001222001122311445333445666475888775'],
 66:['000011200111222133224333554466555466','000011200111233344223344556344556666','011112000112340552344452334656774666',
  '001122001122033425033445637455637755','001111001233401223444523466557465557','000111001122033122433555435556444666',
  '001112003312033322044422544666554666','001112031122033122034425634455664555','000011220331223311223341555446555446'],
 76:['0012233001123340112334455566444576688857698887769','0112233001222300124430516447558644755866775886677',
  '0011222000112234415263347566834756688475968777999','0112223011233300114440055446755584677758667998888',
  '0001112033114200355426633542666444768877778888997','0011122001112230044523334456788855677886667789996']
};
// L11 は部屋ごとに一枚で解ける組を選び、これらの手がかりだけから盤を復元。
const oneEach=[
 ['011122001222033444033455666655667777','000000004200100000040300100040002000'],
 ['000011020314222314553334553664556644','050010000100200000000001030400000000'],
 ['001222001112031442333442533466555666','000000400000001001600020000000100003'],
 ['000111002113422133425536425536444566','400600000002000000000501620000000000'],
 ['000112301112334412334522664577666557','003000000040050104000000010002000100']
];
// 大盤の構成時だけ、各部屋で最大のタイルの置き場を先に決める。
// 手がかりの削減・一意性検査にはこの指定を渡さない。
const sixes={
 6:[[7,15,18],[1,23,27],[4,32],[18,25,35],[8,27,30],[2,9,23],[17,18,27,32],[5,15,28],[9,17,19,32]],
 7:[[20,29,35,47],[3,19,21,29,39,48],[13,33,38],[9,20,22,31,47],[15,21,32,41,45],[9,15,31,48]]
};
const triples=[[0,12,24],[0,12,24],[1,13,25],[0,2,4],[6,8,10],[5,17,29],[6,8,10],[6,8,10],[0,12,24]];
function twoPlaces({rooms,peers},clues){
 for(const room of rooms){
  const v=room.length;
  if(v<5||room.some(i=>clues[i]===v))continue;
  const open=room.filter(i=>!clues[i]&&!peers[i][v-1].some(j=>clues[j]===v));
  if(open.length===2)return open
 }
}
function generate(cfg){
 const {n,max,lv,count,st}=cfg,ids=indices(n*n);
 for(let pass=0;pass<=8;pass++){
  const far=pass===8&&lv===7,branch=pass===8&&lv===18;
  const [code,mask]=lv===11?pick(oneEach):far?['1225511235013340133400044']:
   branch?['111166131444033344003355022255022255','100000042003000000000006100600005040']:
    [pick(plans[10*n+max])],at=transform(n);
  const owner=ids.map(i=>+code[at(i)]),ruleset=rules(n,owner);
  let clues=ids.map(i=>mask?+mask[at(i)]:0);
  const id=plans[10*n+max].indexOf(code);
  const anchors=lv===13?triples[id]:max===6&&!mask?sixes[n][id]:[];
  const start=ids.map(i=>far?Number('0000050040005040400005400'[at(i)]):
   anchors.includes(at(i))?(lv===13?1:6):clues[i]);
  const [solution]=search(ruleset,start,1,true);
  if(!solution)continue;
  let marked=-1,missing,options=[],pair;
  const unique=()=>search(ruleset,clues).length===1;
  if(lv===17){
   marked=pick(ids.filter(i=>ruleset.rooms[owner[i]].length===max));
   missing=solution[marked];clues=solution.slice();clues[marked]=0;
   options=shuffle([missing,...shuffle(range(1,max).filter(v=>v!==missing)).slice(0,st)])
  }else if(!mask){
   clues=solution.slice();
   if(lv===3||lv===7){
    // 同室の二枚を入れ替えると、他室の同じ数の範囲に入る組を残す。
    const pairs=[];
    for(const room of ruleset.rooms)for(const i of room)for(const j of room){
     const v=solution[i];
     if(i===j||lv===7&&v<3)continue;
     const other=ids.find(k=>owner[k]!==owner[i]&&solution[k]===v&&distance(j,k,n)<=v);
     if(other==null)continue;
     if(lv===7){
      // 大きい数も二マスまでしか波及しないと仮定すると交換可能な組だけを残す。
      const blocked=(p,u)=>ids.some(k=>owner[k]!==owner[p]&&solution[k]===u&&distance(p,k,n)<=Math.min(2,u));
      if(blocked(j,v)||blocked(i,solution[j]))continue
     }
     pairs.push([i,j,other])
    }
    if(!pairs.length)continue;
    const [a,b,c]=pick(pairs);clues[a]=clues[b]=0;
    reduceClues(clues,0,count,unique,[c])
   }else{
    reduceClues(clues,0,count,unique)
   }
  }
  if(lv===18){
   pair=twoPlaces(ruleset,clues);
   if(!pair)continue
  }
  const answers=search(ruleset,clues);
  if(answers.length!==1||!same(answers[0],solution))continue;
  return boardState({...cfg,type:'hakyuu',owner,clues,solution,marked,missing,options,pair},clues.slice())
 }
 throw Error('波及効果の配置を確認できません')
}
export function conflict({n,owner,grid,clues}){
 return indices(n*n).filter(i=>{
  const v=grid[i];
  return !Number.isInteger(v)||v<1||clues[i]&&v!==clues[i]||v>owner.filter(r=>r===owner[i]).length||grid.some((u,j)=>
   i!==j&&v===u&&(owner[i]===owner[j]||distance(i,j,n)<=v))
 })
}

const field='#dff5f6',bar='#12627b',blue='#007790',gold='#fba428';
function tile(v,fixed=false){
 const ink=fixed?'#fff':blue;
 return box(-40,-38,80,80,16,fixed?'#164864':'#79caca')+
  box(-40,-42,80,80,16,fixed?bar:'#e3fffe',fixed?bar:blue,2.6)+pips(v,ink,26)
}
function board(t,finish=false){
 const {n,owner,grid,clues,focus,last,lv,pair}=t;
 const source=finish&&last<0?grid.findIndex((v,i)=>v===t.max&&!clues[i]):last;
 const origin=source<0&&finish?grid.indexOf(t.max):source;
 const planning=lv===15&&t.history.length<5-t.st;
 const big=planning?owner.find(r=>owner.filter(u=>u===r).length===t.max&&
  !grid.some((v,j)=>owner[j]===r&&v===t.max)):-1;
 let walls='',thin='';
 const art=grid.map((v,i)=>{
  const x=i%n*100,y=Math.floor(i/n)*100,selected=i===focus;
  const active=focus>=0&&owner[i]===owner[focus],reverse=lv===17;
  const dist=distance(i,origin,n),wave=origin>=0&&dist<=grid[origin];
  const guide=!finish&&(pair?.includes(i)||big===owner[i]&&!v);
  let face=box(-50,-50,100,100,0,selected?'#ffd267':active?'#fff3bc':guide?'#ffebcc':'white');
  if(wave){
   const fill=dist&&grid[origin]===v?'#ff807b':'#54e1eb';
   if(lv===16&&!finish)face+=box(-48,-48,96,96,6,'#c8f7fa');
   face+=flash(box(-47,-47,94,94,8,fill),dist*(finish?.13:.085))
  }
  if(v)face+=tile(v,!!clues[i]);
  else if(reverse)face+=box(-44,-44,88,88,12,'#ffe296')+question(0,0,.83,bar);
  else if(selected)face+=dot(0,0,25,'none',bar,3,'stroke-dasharray="5 8"');
  if(wave)face+=flash(box(-44,-44,88,88,12,'none',i!==origin&&grid[origin]===v?'#ef4657':gold,7)+spark(34,-34,14),dist*.12);
  if(!reverse&&t.hint?.includes(i))face+=warn();
  for(const [j,d] of [[i-1,x?'v100':''],[i-n,y?'h100':'']])if(d){
   const s='M'+x+' '+y+d;
   if(owner[i]===owner[j])thin+=s;else walls+=s
  }
  return cell(i,n,finish||reverse?face:button('hakyuu',i,face,clues[i]?'はもん':v?'とりなおす':'おく ます'))
 }).join('');
 return frame(n,art+passive(line(thin,'#afc7ce',2)+line(walls,bar,5.7)),bar,finish)
}
function draw(t){
 const {max,focus,owner}=t,limit=focus<0?max:owner.filter(r=>r===owner[focus]).length;
 const palette=range(1,max).map((v,i)=>{
  const cols=Math.min(max-2*Math.floor(i/2),2),x=(i%2-(cols-1)/2)*142;
  const key=keyCap(x,(Math.floor(i/2)-(Math.ceil(max/2)-1)/2)*130,117,105,tile(v),false,'white',bar);
  const taken=t.lv===19&&focus>=0&&t.grid.some((u,j)=>owner[j]===owner[focus]&&u===v);
  return v>limit||taken?group('',key,'opacity=".28"'):button('hakyuu','v'+v,key,'タイル '+ '●'.repeat(v))
 }).join('');
 return board(t)+panel(t,bar,palette,v=>tile(v))
}
function answer(k){
 play(k,conflict,(t,key)=>{
  if(key.startsWith('v')){
   const v=+key.slice(1),i=t.focus;
   if(i<0){t.focus=t.grid.indexOf(0);return}
   if(v<1||v>t.owner.filter(r=>r===t.owner[i]).length)return;
   edit(t,i,v);t.placed=i;t.focus=-1
  }else{
   const i=+key;
   if(t.grid[i]==null)return;
   if(t.clues[i]){t.last=i;return}
   edit(t,i,0);t.focus=i
  }
 })
}
function bridge(t){
 if(!t?.grid?.length)return '';
 const last=t.lv===17?t.marked:t.placed??t.last;
 return group('bridgeTrack',box(0,0,1180,820,0,field)+board({...t,last},true))
}
function preview(){
 return g(-151,63,box(-6,-6,312,312,16,bar)+box(0,0,300,300,9,'white')+
  line('M0 100H300M0 200H300M100 0V300M200 0V300','#bad5df',3)+
  line('M200 0V100H100V200H300M100 200V300',bar,7)+
  g(50,50,tile(3,true))+g(150,150,tile(2))+g(250,50,tile(1,true))+g(150,250,tile(1))+
  dot(150,150,56,'none','#26bfc9',5)+dot(150,150,75,'none','#26bfc9',3))
}
registerType('hakyuu',{
 title:'はきゅう こうか',name:'はきゅう こうか',field,bar,preview,spec,generate,draw,bridge,answer,
 action:a=>operate('hakyuu',answer,a),hint,describe:t=>({part:'gem',number:t.max,color:t.color})
});
