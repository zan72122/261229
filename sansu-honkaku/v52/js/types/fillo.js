import {registerType,legacyLevel,seq,range,g,box,dot,line,group,action,spark,keyCap,question,
 locked,q,state,nextMove,wrong,win} from '../core.js';
import {pick,shuffle} from './frac.js';
import {transform} from './tsunagu.js';

const modes=['pairs','three','grow','apart','five','missing','wide','standard','bend','six',
 'neighbors','continue','fork','symmetric','minimal','sum','restore','branch','match','extreme'];
// 数字は固定、a〜g は空き（解で1〜7）。登場する大きさだけを使って連結集合を
// 列挙。色・領域ごとの枚数制限なしで、全マスの大きさの割り当てが一意のもの。
const pool={
 intro:['12b1213bb3321b21'],
 small:['31c3cc1c21c22332','cb21313bcbc212c1','c3c1b2123ccb1b21','b21b1c32c1c13cb2','2b3c1c1cb3c121b2',
  'c31c2cb3b12ccc31','3cc22b1bc1c3c31c','c1c3c3bcb12123cc','3cc112bc3c1ccb23','cc2331bcb21cc3c1',
  'cb2cc31312bc3cc1','313cc2cbcb1213cc'],
 medium:['443d443d553de5e4','55eed522d44322c3','4ddd53335eed5444','555de5d422e4eee5','ee44e554d43ddd33',
  'dc3141cbdd121b21','e2ee52de55d5ed45','d33cd4d2b21b13cc','eeed4e5444344ccd','e533eeec2442bddb',
  '4ddd1c1bdc32d4d1','dcc3dd4ebee52eb2'],
 missing:['dee54445ccc54444','ee54445444e4ccc4','33ed3554dd54dd54','44d5cd55c55dc444','55ddd55d453ddd33',
  '44d3db333b4d33dd','d4335ddc555d5ddd','3d4d332d4d2c4dcc','55ee35ccccece555','c3eec5cee5c555ce',
  'dd23dd2cc34ccddd','dd4bd2c2cbc33cbb'],
 standard:['4dddbeeb2ec25ec3','e5eeecc3c5eec3ee','53c5eceeee3eecce','ec3e5c5eeeceec3e','5ce5eceee3eceec3',
  '5eede434edcdddcd','5ec3eec5e3eeccee','ee5eecc3ce5ec3ee','ee3c53ecec5eecee','eceeece5e3ec5ec3',
  'ee3eeecec5ce3ce5','ecceee35e3ee5cce'],
 five:['c3d422344b213cc3cd221c444','e444ee43355553e22deed4d22','c3dd123144243cc3ddd13312b',
  '34db23dc1d3d33dd224dd44b2','4b2eeddeec3d53c334b2b2444','43dddd3412dcbdbd12d12b14d',
  'cddb2c3d414d33b2ddc2b12b1','5e4432ed2c2edbcde3c2dd4c2','ccdc332ddc4b141dd3ccd1b21',
  'dd2bc1d413c3c4c1dddbc3c12','4dddb23312b4cdddddbdcc324','dd3c2b4bcb2d21c1cd3c3cdd4'],
 long:['e442555d25e2d35e233edd44e','ed44d5555c4443c4eeed55444','d444ce2233e5c22e533d22d4d',
  '5ec353ee353de253d32e443ce','5ecce5ee35cc3d55554555d45','55d4eee44e4e22e4c33edd225',
  '5444d5eece2e3ce24b2ed4455','c44dd35555cdde44de4455ee4','eeee5d4333e4ee5e4335ee5c5',
  'e4ddd555223c53c2cd4c2ddb2','4ee33de5ecdd22eb555e2d4dd','ec3eeeec5ec55dec34ddee5ee'],
 six:['d6fe22d6f55644f45655f45625ddff25522f','eef6622555622dd26654f24d54ff6d555f6d',
  'f5555ef66ddf46f44f44422f25ef6625ee22','55ee4d542c3d242e3db4d522c3e5e4c22444',
  'd422c3d4e4ce22e44e55e3452bcc2544442e','d555ecd2bed34533d3d5534ee5224e333e55',
  'eeee52422dd24554434deee322d4d3c3342b','f555566ffe666f446e224ff566422e6fffee',
  '5dd52254d5eeeee33e2d43d22dde425555dd','ed444255c552543ceee45ece344e33cceeb2',
  'c335eeedd52e554d2de52eedd42e44d4e522','dd4edd334ee43e5254ddebe342ee33d24ddd'],
 near:['443dd44d33db33dd322c243324b42bd44c33','4ee5c141553c441ddeeed415e133e55531e1',
  '33c42c442423242dd3bd333d42b4dd44dc3c','b23ddd4dc242d2c232db4d3333dd22c22333',
  '5e44d5e33d55ee3151ddd45de5ec145533d4','c32242cb33db42cdd3dd22c3d33d222b3d44',
  '45533d4dee3dd3ed54131d54ec54eeee54e1','eecd4de3c5d3554e33144eeec3d1d11c144d',
  '4e5ee44deddd451ee3e5ec53453c5c4dd151','e5e1d5e5144533c4eedddced4e331dee55d4',
  'edd44ee1333e555d5e4d141ed13ddcdcc13c','c34dddc2b32bdddc43b24cdcd4cddcdd3cb2'],
 symmetric:['c3b21c13c2bc1cb2c31c12b3c','ccbcc132132b1b231231ccbcc','c1bc13c23c2b1b2c32c31cb1c',
  '312c3ccbc1b212b1cbcc3c213','c1c32cbc1b32123b1cbc23c1c','2bc131c3bcc212ccb3c131cb2',
  '1c3212bcbcc313ccbcb2123c1','2bc3c4d2bdd333ddb2d4c3cb2','d2bccd4323db3bd3234dccb2d',
  'cc3b2b24ddd333ddd42b2b3cc','d2bc34d3bcd232dcb3d43cb2d','dddc324b2cb333bc2b423cddd'],
 minimum:['d32b44ccdddd2d32cbccb3c2b','cddd4cb2c23dc3bbdb232d4cc','dccbc4d32c3d2d3ccbdb2b4d2',
  'dc2bddc3d44b2dcd3c2c2bcb3','dd2cc43b32dccdbb24dd3cc2b','2b4c3c3d2ccddbdbc3dd2c2b4',
  'b24dddccd34d32cd34bcccddd','43cd4ddcd23d2dbccbc3dd4dc','b2dc33d4cdccdbdddc244dc3d',
  'ccdb234dd3db2cc43cd4ddcdd','42b4ddd3cd3dcbdccd2cd4d3c','d4cddbdc342db2d3cdcccdd43'],
 sum:['ccc55554d5dd544544eee33344445e333e5e','e44eeeee44c55535c534353d3435dd34d55d',
  'f6df22f6df6646d2664fd24d42664d4266ff','666f26d66d2642ddd642622fd66dff66fd44',
  'f44644ff464d664fbb2f2f442d2ff444422d','f22d4dff662db26d2fffdddf26626fb66266',
  '44dd5dec3c54e45554e4ddc4e355cc533eee','d4d2bc342dcc3c2d442d43cb2d43d2cc3dd4',
  '55e43c44e44c44ec4e3eccee3e5445ce5dde','4d66d46dd6df6bffdffbf26ff442ffff4d22',
  'b2db2cc3dd4ccbcb2cd2cddd4d3b24d2b3cc','4ddcbdbd3c2d2cb24dcc4d3cd4cddcdd3cb2'],
 reverse:['e5e3e25e3e2c235cc2ee22333','52bcc5eeeccc22e3555e22333','55223355ccccebb223cceee55',
  'ee55be23323b3553eeecc22cc','33423cd4b3bd2d3bc2d2c34db','ddc3db4cd424bbdc34d3cd433',
  '2dd3cbd2c4c4bd4c23d2cb3cb','3d33ccd42dc2dbdd23cddddc4','2b4db3dd32c2bcccdddd2bcc3',
  '53cc5ee2eecebeecec323bbcb','4dcc3bdb4d2d2ddccd3ccdd4c','d3ccd4ddbd3cc2db24cdddd3c'],
 seven:['4eeeedd452d24e442424e33e45ee3e54322d4553c4d422444','75egg7777ee22737e2eg73gg25333g3355c2553e3b2eee332',
  'g755572g7225727773egg5553gg2572c5gbe72g5eeg7gg522','g77ggegg5355egg5335gg25523372g523573g77e5733g77ee',
  'e554453e44c453e4c3dec342dee2332d432d5ee433d44ee22','e44dee353d25e353c23e3eed433e322dd5533d25544442ddd',
  'e333d22ee5e444ddccee22435ed22d25d4d3323332c5555e2','34de33333d5555b5dcddd25ec3e4d5224554eddde244c33e2',
  'edd445255cc3e2d5e22ee443342ee4c542c5525443eeb5eec','ee3ccee35ee45c33dc45cdd43de3e22cdcee5543ceeddd55e',
  'gb23cceggg72b5eb27735e552ccecg52gge3g7gg3c35eeeec','ee5edbce42bd2cddeed43d22ecedec55cedec323e455e25ed'],
 final:['db2ddb2dc343c44dcdc2dcc2bdbd234ddcdbd3c23bd4dcbc2','ddc2bcb2d3cdc2b42b43ddccddb443dcc2ddbd323dd2d4bcc',
  'bdcc3db2d4b242dbdccddd2cd32bd3c4bdd42bd24dc3cdcc3','d3ccddbd4d2b423c23cd3c4b4cbcddcdd2ccdc3dcb3c2bc32',
  'c3d43cdcdcddc4bdc232d2d3bcbdc4bdcdb3c24242b2ddbdd','ccdb23434ddccddcc3b2d4ddbc3d2bc2cb2ddc3ddd4db24b2',
  '3cb2d3b2cd3dc2b4dcdc4d2dc4bddbc432d4dcdccdb23dd2b','3c4db2dc2bd3ddd43dc4cdbcbc23d2c2dbc2dd3ddbb4dcc42',
  'dcdd2bddcb4d344323bcddb4c2cdc2dcddbc3d2dc22bdb4c3','dccddd3d43b24c3d2d42cccbcdbdddc3dcd42ddc3ddb4db24',
  'dcc4ddd4d3bc2bd3d2c3d2cddbddbc4c24cdd3c43cd42bddd','3cd4cb24cdd3c4dd3cdbdd32cd2dccbd4cd4ddb23cd2bddd4'],
};
function spec(lv,st){
 const bank=['intro','small','small','small','medium','missing','five','standard','long','six',
 'near','six','long','symmetric','minimum','sum','reverse','near','seven','final'][lv-1];
 return {lv,st,bank,n:Math.sqrt(pool[bank][0].length),mode:modes[lv-1],legacy:legacyLevel(lv)}
}
const neighbors=(i,n)=>[i-n,i+n,i%n?i-1:-1,(i+1)%n?i+1:-1].filter(k=>k>=0&&k<n*n);
function component(grid,i,n){
 const seen=new Set([i]);
 for(const j of seen)for(const k of neighbors(j,n))if(grid[k]===grid[i])seen.add(k);
 return [...seen]
}
const paints=['#fa997b','#79d9c2','#ffda63','#9fb7ff','#f1a2d2','#afe375','#c9abfa','#ffbf73','#83d1ff',
 '#ff869e','#59c6cc','#b0c4d6','#f4ab55','#97e6a3','#efb5a1','#bfcb73','#c5d3ff','#e28bdc','#58b7ed'];
function generate(cfg){
 const {n,bank,lv,st}=cfg,at=transform(n),code=pick(pool[bank].slice(bank==='intro'?0:2*st-2,2*st+2));
 const grid=[],fixed=[],solution=[],regions=[],colors=shuffle(range(0,paints.length-1));
 [...code].forEach((c,i)=>{
  grid[at(i)]=Number(c)||c.charCodeAt(0)-96;
  fixed[at(i)]=!!Number(c)
 });
 for(let i=0;i<n*n;i++)if(solution[i]==null){
  const cells=component(grid,i,n),id=regions.length;
  for(const j of cells)solution[j]=id;
  regions.push({size:cells.length,color:colors[id]})
 }
 // 既知領域に接するマスのみ先に塗る。追加の手がかりは解の一意性を保つ。
 const extra=lv===1?Math.max(0,4-st):[2,3,5,7,8,10,11,12,13,18,19].includes(lv)?5-st+(lv===12?5:0):0;
 for(let h=0;h<extra;h++){
  const options=grid.flatMap((_,i)=>!fixed[i]&&neighbors(i,n).some(j=>fixed[j]&&solution[i]===solution[j])?[i]:[]);
  if(options.length<2)break;
  fixed[pick(options)]=true
 }
 const paint=solution.map((id,i)=>fixed[i]?id:-1),seeds=regions.flatMap((_,id)=>paint.includes(id)?[]:[id]);
 const hidden=seeds[0],choices=lv===17?shuffle(range(1,Math.max(...grid))):[];
 return {...cfg,regions,fixed,solution,paint,seeds,hidden,choices,active:-1,color:pick(range(0,5))}
}
const count=(a,v)=>a.filter(k=>k===v).length;
function allowed(t,i){
 const {paint,n,active:id,regions}=t;
 if(id<0||paint[i]>=0||count(paint,id)>=regions[id].size)return false;
 return !paint.includes(id)||neighbors(i,n).some(j=>paint[j]===id)
}
export function conflict({n,paint,regions}){
 const bad=[];
 paint.forEach((v,i)=>{
  if(v<0||neighbors(i,n).some(j=>paint[j]>=0&&paint[j]!==v&&regions[v].size===regions[paint[j]].size))bad.push(i)
 });
 regions.forEach(({size},v)=>{
  const i=paint.indexOf(v);
  if(i<0||count(paint,v)!==size||component(paint,i,n).length!==size)bad.push(i)
 });
 return bad
}
const tint='#e2f8f0',navy='#27576a',teal='#00846d';
const button=(a,art,label)=>action('fillo-'+a,art,label);
function pips(v,c=navy){
 const width=v<=4?2:3,rows=Math.ceil(v/width);
 return seq(v,i=>{
  const r=Math.floor(i/width),x=i%width-(Math.min(v-r*width,width)-1)/2;
  return dot(x*21,(r-(rows-1)/2)*21,8.4,c)
 }).join('')
}
function token(v,color,seed){
 return box(-45,-45,90,90,16,color,'white',3)+
  (seed?dot(0,0,34,'#ffffffdb'):'' )+pips(v)
}
function guide(t){
 if(t.lv===17){
  return t.choices.map((v,k)=>button('size'+v,keyCap(928+k%2*133,266+Math.floor(k/2)*150,110,109,
   pips(v),false,t.hint===v?'#ffd8c9':'white',teal),'おおきさを えらぶ')).join('')
 }
 const id=t.active;
 if(id>=0){
  const {size,color}=t.regions[id],total=count(t.paint,id),fill=paints[color];
  return g(948,347,token(size,fill,true),1.42)+seq(size,i=>g(948+(i%4-(Math.min(size-4*Math.floor(i/4),4)-1)/2)*66,
   482+66*Math.floor(i/4),box(-28,-28,56,56,13,i<total?fill:'white',teal,3,'stroke-dasharray="'+(i<total?'none':'7 8')+'"'))).join('')
 }
 const seed=t.seeds[0];
 if(seed!=null){
  const {size,color}=t.regions[seed];
  return button('seed',keyCap(948,414,169,162,token(size,paints[color],true),true,'white',teal),'いろを えらぶ')
 }
 return g(844,331,token(3,paints[1],true)+line('M61 0H135M115 -19L135 0L115 19',teal,10)+
  g(207,0,token(3,paints[1],false))+g(207,106,token(3,paints[1],false))+
  g(112,106,line('M15 -7L-4 -7L-4 -26M-4 -7L54 -65',teal,9)))
}
function board(t,finish=false){
 const {n,regions,solution,paint,fixed,active,lv,hidden}=t,d=676/n,reverse=lv===17;
 const grid=reverse?solution:paint,totals=regions.map((_,id)=>count(grid,id));
 let art=box(-12,-12,700,700,26,'#9dd6ce','white',7);
 grid.forEach((id,i)=>{
  const v=regions[id],focus=active===id&&id>=0,seed=fixed[i],blank=reverse&&hidden===id&&!locked;
  const possible=!reverse&&allowed(t,i),warn=!reverse&&t.hint?.includes(i);
  const fill=id>=0?paints[v.color]:possible?paints[regions[active].color]+'62':'white';
  const edge=warn?'#ec4757':focus?'#12618b':possible?teal:'none';
  const full=id>=0&&totals[id]===v.size;
  let cell=box(-47,-47,94,94,13,fill,edge,4,possible?'stroke-dasharray="7 6"':'');
  if(blank)cell+=question(0,0,.54,navy);
  else if(id>=0){
   if(seed&&!reverse)cell+=dot(0,0,34,'#ffffffe6');
   cell+=pips(v.size);
   if(full&&!finish&&!reverse)cell+=dot(33,-33,11,teal)+line('M27 -33l4 4 8 -9','white',3.5)
  }else if(possible)cell+=dot(0,0,10,teal);
  if(finish){
   const delay=.87*id/regions.length;
   cell=group('bridgePop',cell,'style="--start:.85;--delay:'+delay+'s"')+
    group('bridgeFlash',spark(29,-29,19),'style="--delay:'+delay+'s"')
  }
  const tile=g((i%n+.5)*d,(Math.floor(i/n)+.5)*d,group(warn?'zuRetry':'',cell),d/100);
  art+=finish||reverse?tile:button(i,tile,id<0?'ます':seed?'いろを えらぶ':'えらぶ・もどす')
 });
 if(finish)return g(252,72,art);
 let side=guide(t);
 if(!reverse&&active>=0&&t.seeds.length&&active!==hidden)
  side+=button('seed',keyCap(948,672,129,119,token(regions[hidden].size,paints[regions[hidden].color],true),
   false,'white',teal),'いろを えらぶ');
 return g(70,98,art)+side
}
function answer(k){
 if(locked)return;
 const {paint,regions,fixed,n,lv}=q;
 state.session.touched=true;q.hint=null;
 if(lv===17){
  const size=Number(k.slice(4));
  if(!q.choices.includes(size))return;
  if(size!==regions[q.hidden].size)return wrong(size);
  q.paint=q.solution.slice();return win()
 }
 if(k==='seed'&&q.seeds.length){q.active=q.seeds[0];return nextMove()}
 const i=Number(k),id=paint[i];
 if(id==null)return;
 if(id>=0){
  if(q.active!==id||fixed[i])q.active=id;
  else{
   paint[i]=-1;
   const j=paint.indexOf(id);
   if(j!==-1&&component(paint,j,n).length!==count(paint,id)){paint[i]=id;q.hint=[i]}
  }
 }else if(allowed(q,i)){
  paint[i]=q.active;
  if(!paint.includes(-1)){
   const bad=conflict(q);
   if(bad.length)return wrong(bad);
   q.active=-1;return win()
  }
 }else q.hint=[i];
 nextMove()
}
function preview(){
 return g(-116,99,[0,0,1,0,1,1,0,2,2].map((id,i)=>g(i%3*116,Math.floor(i/3)*116,
  token([4,3,2][id],paints[id],[0,2,7].includes(i)),1.18)).join(''))
}
function bridge(t){
 if(!t?.paint?.length)return '';
 return group('bridgeTrack',box(0,0,1180,820,0,tint)+board(t,true))
}
function describe(t){
 // 図鑑には最も大きい領域を切り出す。保存する座標は盤の大きさにかかわらず7マス分まで。
 const {n,regions,solution,color}=t;
 const id=regions.reduce((best,r,i)=>r.size>regions[best].size?i:best,0);
 const cells=solution.flatMap((r,i)=>r===id?[[i%n,Math.floor(i/n)]]:[]);
 const center=k=>(Math.max(...cells.map(a=>a[k]))+Math.min(...cells.map(a=>a[k])))/2;
 const cx=center(0),cy=center(1);
 const d=Math.floor(140/Math.max(...cells.flatMap(([x,y])=>[Math.abs(x-cx)+.5,Math.abs(y-cy)+.5])));
 const cut=cells.map(([x,y])=>[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([u,v])=>[(x-cx+u)*d,(y-cy+v)*d]));
 return {part:'shape',kind:'square',cut,number:cut.length,colors:cut.map((_,i)=>(i+color)%6),color}
}
registerType('fillo',{
 title:'フィルオミノ',name:'フィルオミノ',field:tint,bar:navy,preview,spec,generate,draw:t=>board(t),bridge,answer,
 action:a=>{if(!a.startsWith('fillo-'))return false;answer(a.slice(6));return true},
 hint:(t,bad,stage)=>t.lv===17||stage===1?bad:[t.paint.findIndex((id,i)=>id!==t.solution[i])],describe
});
