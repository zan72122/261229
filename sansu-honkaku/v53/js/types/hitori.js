import {registerType,legacyLevel,seq,range,g,box,dot,line,group,action,words,keyCap,spark,
 locked,q,state,nextMove,wrong,win} from '../core.js';
import {pick,shuffle} from './frac.js';
import {picture,names} from './tsukuru.js';
import {transform} from './tsunagu.js';

const modes=['row','cross','apart','pair','connected','four','triple','standard','many','five',
 'island','continue','variety','symmetry','plan','forced','reverse','branch','match','chain'];
function spec(lv,st){
 const n=lv<=5?3:lv<=7||lv===8&&st<4?4:lv<=12||lv===14?5:6;
 return {lv,st,n,mode:modes[lv-1],legacy:legacyLevel(lv)}
}
const row=(n,i)=>Math.floor(i/n);
function relations(n,grid){
 const ids=range(0,n*n-1);
 return ids.map(i=>({
  near:ids.filter(j=>Math.abs(i%n-j%n)+Math.abs(row(n,i)-row(n,j))===1),
  same:ids.filter(j=>i!==j&&grid[i]===grid[j]&&(i%n===j%n||row(n,i)===row(n,j)))
 }))
}
// 行・列の重複、消し印の隣接、残りの連結を別々に調べ、該当マスを返す。
function conflict(rel,a){
 for(let i=0;i<a.length;i++){
  const j=(a[i]?rel[i].near:rel[i].same).find(j=>a[i]===a[j]);
  if(j!=null)return [i,j]
 }
 const seen=new Set([a.indexOf(0)]);
 for(const i of seen)for(const j of rel[i].near)if(!a[j])seen.add(j);
 return rel.flatMap((_,i)=>!a[i]&&!seen.has(i)?[i]:[])
}
// 単独の絵も消す候補に含める。消す→隣を残す、残す→同じ行列の同じ絵を消す。
export function solve({n,grid},connect=true){
 const rel=relations(n,grid),answers=[];
 function visit(a){
  let best=-1,score=-1;
  for(let i=0;i<a.length;i++)if(a[i]<0){
   const s=rel[i].same.filter(j=>a[j]<0).length;
   if(s>score){best=i;score=s}
  }
  if(best<0){
   if(!connect||!conflict(rel,a).length)answers.push(Array.from(a));
   return
  }
  for(const v of [0,1]){
   const b=a.slice(),stack=[best];b[best]=v;
   let valid=true;
   while(valid&&stack.length){
    const i=stack.pop();
    for(const j of b[i]?rel[i].near:rel[i].same){
     if(b[j]===b[i]){valid=false;break}
     if(b[j]<0){b[j]=1-b[i];stack.push(j)}
    }
   }
   if(valid)visit(b);
   if(answers.length>=2)return
  }
 }
 visit(new Int8Array(n*n).fill(-1));return answers
}
// ラテン方格のうち互いに離れたマスを、同じ行・列に残る絵に置換。大文字は消すマス。
const pool={
 small:['BcbcAabac','bcaaAccaC','cbaaAbCac','bcacCbabB','acbbCcBba','CbccCbbca','cBbabcbBa','CcaaCccab','baccCaCcb'],
 apart:['baBCcbcbB','aBbcbaCaA','CbBbcacCb','AaCabcbAa','CcBabccBb','aCccabAcB','aAbcbaAaA','caABbcbcB','AaCabcAcC'],
 pair:['aBbcbabBc','cabCcCabc','abBAabbcB','BbBcabbAa','baBBcbcbB','CcCbaccCa','CcCcbaAaA','CcCcbaCaA','AaCabcAcC'],
 connected:['BcbcAabac','cbabCcBcb','bcBcBbabc','AacaAbcba','cCaacbAaA','CaBacbcAa','AcCcabaAc','cAabacBcA','AaCabcAcC'],
 four:['dCbccdCbDcdaabcA','abBdAcdacdBbdCbc','DdbccbdBDacddcaC','cCaddcbCCadcadAb','aAdAdacbcCbBDcad','cbdBAcabadCcAacB','DbdabCcBdcabDdbD','dabBDbBdbcdaAdaA','dDaDadbccDdDDacd'],
 triple:['cDdDdcabCdbcbaBd','AacdadbDAbAadcab','DbBdbadcadcbdBbB','AbadbDdDadcbdBbB','dAaAcbdaaBbcCacA','BabcaCcAbcdaBdaA','BbDdbadcDdDbdcbD','cDbCbdacaAdCBbca','dDaDadbccDdDDacd'],
 five:['cCabdacdeDeAcdaAabcCbdAac',
  'bcEeaBdeEbeaEcdaCcdedeaCc',
  'CabdDabcAdbBdaeCeacbcdDbB',
  'cabeEDeEdcecdbCdbDaeaBecC',
  'deacbDbcBdeEbdBbcdaeDdDbB',
  'BbeaccaAeEbecEaeDabdadEcD',
  'cdeaDAcBeaaCcdedeCbDDabcd',
  'dDacCecCdaEaeAdbeAacCdceC',
  'DdDcEdcebaEeDdEcbdaeEaAeA'],
 many:['eCbcBbcAeaBeabEcdeDbCbcde',
  'AaBbccdbAaDbecdbcCdDdDcab',
  'dbDcCbAdacadAeEcaebdeAbEa',
  'CdbeBdbBcacadbBbCcBdDcadb',
  'dBbBeaedcbCdcbDcbBedCaeAc',
  'eEacAaeEdcdceDacEdaeEacDd',
  'AdAcabadAcdAabeEeBdbcbeaB',
  'CbcBaecBabAeacAadAbcAabAe',
  'DdDcEdcebaEeDdEcbdaeEaAeA'],
 island:['cCabdacdeDeAcdaAabcCbdAac',
  'cdAabdBabBbcCeaeabBdaDcde',
  'BbDdebcdeEcCeabdeBbBeCbcd',
  'eaCcbBecbEcdCaebEaedBbedD',
  'EcbAebdBeaDedabebBcEdEebc',
  'bdAaeEaecAaBbedebEdcAedbD',
  'cDdAedbecaCcDdEbDcadadbDc',
  'DbcdCdeEbcbDdeBBaCcdcdeaD',
  'DdDcEdcebaEeDdEcbdaeEaAeA'],
 symmetry:['abcdCbAdeaAdeaDdeaDcBabcd',
  'aCcdebcdeEcCeBbEeabceabBd',
  'abcBeCcEeacdeabdeEbBeCbcd',
  'abcBebBdeaAdeaDdeaCceCbcd',
  'EbcBebBdeacdeabdeaCceCbcE',
  'BbcBebcBeaDdeaAdeCbceCbcC',
  'EbcAebcCeaDdeaAdeBbceDbcE',
  'BbcdCbcCeaEdeaEdeBbcBabcC',
  'CbcdCbcBeaEdeaEdeCbcBabcB'],
 six:['eabFcfEfacAefFcedaacAfeEcBfbadbdeaEc',
  'aeDcfddEefcDfdaAeccFdebfbfAdDeeFfadD',
  'afBebEEadDcefBbdaFcbeDdfedDcfbdFfbAa',
  'bcfaeABdEbEefFdecbdeEcaDAfcdbaabeEdB',
  'bafFdcFcCafFafedcbcFaAeECeEcbaedcbEf',
  'dfcCaeFebafAeaBcbfbEafeAAbeEcaacAedA',
  'cdeBbBbAdeaffaCcAdaDcdfCdeCacbeDabBc',
  'FecCfCcBbaefbcaDdDFfBcCbabfecdfCedDc',
  'DfbCdDeCdcfadacDeDDdCeDcbeafcdDceEaC'],
 forced:['cbeBadDdabcCfAbcAaafcdebdcAabebDdeAc',
  'BdecbaeFdbEfdbcafCaeAdcbCfaBdccaEfeE',
  'decbDabAaCdeBbfecdefFcBbFdbEeffaBdbB',
  'fDeFdcdecfbFDdbDafabfcFdeCdacDAcaCfe',
  'aCcAeBbcdefaeAabEddeAabEBabAdecdefBb',
  'aFcCeBbcdefaFdDfDbfDbEdeefabBddFfabc',
  'cFfedCbaCdcfafdcbAAecCaddcCfeCAdbEfc',
  'AeAabccdeAaCAcCefaabcCeBFfabcdfaAcdA',
  'DfbCdDeCdcfadacDeDDdCeDcbeafcdDceEaC'],
 branch:['eabFcfEfacAefFcedaacAfeEcBfbadbdeaEc',
  'CabcdCeBabFddefabcDdBfBbbAdefaabcdFf',
  'bcCaeAfDbecdcdebBaAeEcaCabcfdeFfaAbB',
  'eEcFaffedcEaBfDdcbdcbBfDcAafedbaBeAc',
  'FaBbfccfdaeDbeBfFaaCbecfAbfEaCfcDdbe',
  'afAbdEFbaCfebafceBfFdEcbedAfbEdAbeaf',
  'EeFcbDafedAbcDafeddcEaDeCafedDedDbaf',
  'AbafeFaDeAcbdcDaAeBdcbafbaBeEcEedAba',
  'DfbCdDeCdcfadacDeDDdCeDcbeafcdDceEaC'],
 chain:['FaeBfbcCdbeDbecFdfEdbfcCfcEebdeDfdDc',
  'dcBbaBFdaDbffAbdAaafDedbAadCeccbeafB',
  'BbAaefcabfCeaeEdbAeFdFfafdecDbbEaCcd',
  'CfebdDbCfAedfedaDbcbCdfFCdcfAadcEeaf',
  'cEabCebefCcdEdefbAdaEcefeEcdCaDcdDab',
  'fabFcBEbcfdeefFdbFFcdaFfcdebfaCeBcCb',
  'eAbfFddbCefcDfecEacaDdeDaDdDcfCdcabA',
  'AafecAedcAfaBedcEbaCeEbAdcbaefcDaDdA',
  'DfbCdDeCdcfadacDeDDdCeDcbeafcdDceEaC'],
};
function generate(cfg){
 const {n,lv,st,mode}=cfg,bank=pool[mode]||pool[n===3?'small':n===4?'four':n===5?'five':'six'];
 for(const code of [pick(bank.slice(st-1,st+4)),...bank]){
  const at=transform(n),marks=shuffle(range(0,5)),grid=[],solution=[];
  [...code].forEach((c,i)=>{
   grid[at(i)]=marks[c.toLowerCase().charCodeAt(0)-97];
   solution[at(i)]=Number(c===c.toUpperCase())
  });
  const results=solve({n,grid});
  if(results.length!==1||results[0].join()!==solution.join())continue;
  const black=shuffle(range(0,n*n-1).filter(i=>solution[i])),given=[],fixed=[];
  if(lv===1){
   // 一行に絞っても、残す絵の選択は交差する列・消し印と矛盾しない一通り。
   const rel=relations(n,grid),target=black.find(i=>
    black.every(j=>i===j||row(n,i)!==row(n,j))&&rel[i].same.some(j=>row(n,i)===row(n,j)));
   if(target==null)continue;
   for(let i=0;i<n*n;i++)if(row(n,i)!==row(n,target)){
    fixed.push(i);if(solution[i])given.push(i)
   }
  }else if(lv===12||lv===2&&st<4){
   given.push(...black.slice(0,lv===2?1:6-st));fixed.push(...given)
  }
  const erased=grid.map((_,i)=>Number(given.includes(i)));
  return {...cfg,grid,erased,fixed,solution,notes:[],pencil:false,color:pick(range(0,5))}
 }
 throw Error('ひとりの盤を確認してください')
}
const tint='#e3f8ef',navy='#255978',red='#dc4867',green='#068b65';
const button=(a,art,label)=>action('hitori-'+a,art,label);
function board(t,finish=false){
 const {grid,erased,n,fixed,notes,lv}=t,d=648/n;
 let art=box(74,91,688,688,40,'#94d4c3','white',8),rank=0;
 const left=erased.filter(v=>!v).length;
 grid.forEach((v,i)=>{
  const x=418+(i%n-(n-1)/2)*d,y=435+(row(n,i)-(n-1)/2)*d;
  const on=erased[i],frozen=fixed.includes(i),warn=t.hint?.includes(i);
  const tile=box(4-d/2,4-d/2,d-8,d-8,d*.15,on?'#63849a':frozen?'#d7eceb':'white',warn?red:'none',7);
  let face=g(0,0,picture(v),d*.0075);
  if(on)face=group('',face,'opacity=".22"')+g(0,0,line('M-25 -25L25 25M25 -25L-25 25','#38556f',15)+
    line('M-25 -25L25 25M25 -25L-25 25','#fff3e3',8),d/106);
  if(frozen)face+=g(d*.29,-d*.3,box(-8,-4,16,14,4,navy)+line('M-5 -3V-7A5 5 0 0 1 5 -7V-3',navy,3),d/116);
  if(notes.includes(i))face+=dot(0,0,d*.4,'none','#eda125',6,'stroke-dasharray="12 8"');
  if(finish){
   if(on)face=group('',face,'style="animation:bridgeTrack 1.05s ease-out both"');
   else{
    const delay=rank++*.84/left;
    face=group('bridgeFlash',dot(0,0,d*.41,'#ffed85'),'style="--delay:'+delay+'s"')+face+
     group('bridgeFlash',spark(d*.28,-d*.25,d*.19,'#ffb122'),'style="--delay:'+delay+'s"')
   }
  }
  const cell=g(x,y,group(warn?'zuRetry':'',tile+face));
  art+=finish||frozen?cell:button(i,cell,names[v]+(on?'を もどす':'を けす'))
 });
 if(finish)return art;
 if(lv===17){
  const u=244/n;
  art+=box(814,197,276,276,24,'white','#a2d8ca',4)+grid.map((v,i)=>
   g(952+u*(i%n-(n-1)/2),335+u*(row(n,i)-(n-1)/2),t.solution[i]?dot(0,0,u*.29,'#bed2de'):picture(v),t.solution[i]?1:u*.0084)).join('')
 }else if(lv===15||lv===18){
  art+=button('note',keyCap(954,435,153,107,dot(0,0,34,'none','#da8917',7,'stroke-dasharray="12 9"'),false,
   t.pencil?'#ffe399':'white','#e79629'),'かりの しるし')
 }else{
  // 三つの規則を小さな見本で示す。
  const v=grid[0],face=g(0,0,picture(v),.54);
  const cross=line('M-14 -14L14 14M14 -14L-14 14','white',7);
  const mini=(x,y,a)=>g(x,y,box(-33,-33,66,66,11,a===cross?'#63849a':'white')+a);
  art+=g(945,237,mini(-78,0,face)+mini(0,0,g(0,0,picture((v+1)%6),.54))+mini(78,0,cross)+
   mini(-78,78,cross)+mini(0,78,g(0,0,picture((v+2)%6),.54))+mini(78,78,face)+
   line('M-78 35H0V43H78',green,5,'stroke-dasharray="5 10"'))
 }
 return art+button('check',keyCap(950,644,276,108,words(0,0,'できた',38,'white'),false,green,'#076348'),'できた')
}
function answer(k){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 const {n,erased,grid,fixed,notes}=q;
 if(k==='check'){
  const bad=conflict(relations(n,grid),erased);
  if(bad.length)return wrong(bad);
  q.notes=[];q.pencil=false;return win()
 }
 if(k==='note'&&[15,18].includes(q.lv))q.pencil=!q.pencil;
 else{
  const i=+k;
  if(!Number.isInteger(i)||i<0||i>=grid.length||fixed.includes(i))return;
  const j=notes.indexOf(i);
  if(j>=0)notes.splice(j,1);
  if(!q.pencil)erased[i]^=1;
  else if(j<0&&!erased[i])notes.push(i)
 }
 nextMove()
}
function preview(){
 return g(0,215,[0,1,2,1].map((v,i)=>g((i%2-.5)*169,(Math.floor(i/2)-.5)*169,
  box(-78,-78,156,156,24,i===3?'#63849a':'white')+g(0,0,picture(v),1.14)+
  (i===3?line('M-43 -43L43 43M43 -43L-43 43','white',15):''))).join(''))
}
function bridge(t){
 if(!t?.erased?.length||t.grid?.length!==t.n*t.n)return '';
 return group('bridgeTrack',box(0,0,1180,820,0,tint)+g(172,0,board(t,true)))
}
registerType('hitori',{
 title:'ひとり',name:'ひとり',field:tint,bar:navy,preview,spec,generate,draw:t=>board(t),bridge,answer,
 action:a=>{if(!a.startsWith('hitori-'))return false;answer(a.slice(7));return true},
 hint:(t,ids)=>ids,describe:t=>({part:'gem',number:t.solution.filter(v=>!v).length,color:t.color})
});
