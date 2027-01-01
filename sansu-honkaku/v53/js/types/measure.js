import {registerType, legacyLevel, seq, repeat, range, pick, shuffle, sum, g as at, group, paint,
  path, line, rect, dot, oval, words, action, q, locked, nextMove, wrong, win} from '../core.js';

const spec=(lv,st)=>({lv,st,legacy:legacyLevel(lv)});
const frame=art=>at(60,56,art,1.06);
const button=(key,i,label,art,attrs='')=>action('measure-'+key+'-'+i,art,label,attrs);
const rotate=(angle,art)=>at(0,0,art,1,angle);
const grad = (name,a,b) => `<linearGradient id="measure-${name}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const num = (x,y,value,size,f,s=f,w=1.8) =>
  `<text font-family="Arial Rounded MT Bold,Arial,sans-serif" x="${x}" y="${y+size*.345}" font-size="${size}" ${paint(f,s,w)}>${value}</text>`;
const twinkle = (x,y,r,f='#fff') => at(x,y,path('M0 -16 Q2 -2 13 0 Q2 2 0 16 Q-2 2 -13 0 Q-2 -2 0 -16',f),r/16);
const star = (x,y,r,f='#ffd849',s='#efa32d',w=4) => at(x,y,
  path('M-6 -40 Q0 -53 6 -40 L16 -20 39 -16 Q53 -14 43 -4 L26 12 30 35 Q33 49 20 42 L0 31 -20 42 Q-33 49 -30 35 L-26 12 -43 -4 Q-53 -14 -39 -16 L-16 -20Z',f,s,w*46/r),r/46);

function cards(t,y=590) {
  return t.choices.map((v,i)=>{
    const tile = rect(-91,-64,182,153,32,'#47426122')+
      rect(-91,-73,182,151,32,'#b6dce8','#47658a',5)+
      rect(-91,-77,182,143,32,locked&&v===t.answer?'#fff599':'#fffdf6','#47658a',5)+
      rect(-81,-67,162,123,24,'none','#e2eff1',4)+
      num(0,-6,v,String(v).length>3?58:Number.isInteger(v)?78:65,'#374f77','#374f77',2.8);
    return at(500+(i-1)*244,y,button('choose',i,v,group(t.hint===i?'zuRetry':'',tile)));
  }).join('');
}

const defs=()=>'<defs>'+grad('ribbon','#ff99bb','#f85988')+grad('ocean','#66ddf4','#309ddb')+
  grad('gold','#fff176','#ffc438')+grad('mint','#7ae7d8','#36c2bc')+
  grad('silver','#f5feff','#99c7df')+grad('desk','#fff0bb','#ffda9c')+
  grad('candy','#dca7ff','#a077ee')+
  `<pattern id="measure-woodgrain" width="630" height="140" patternUnits="userSpaceOnUse">
    ${path('M0 2 H630 M13 36 H184 M39 44 H111 M271 98 H518 M305 88 H409','none','#efa86844',4)}
   </pattern>`+'</defs>';
function desk() {
  const grain = rect(-1250,-180,3500,1200,0,'url(#measure-desk)')+rect(-1250,-180,3500,1200,0,'url(#measure-woodgrain)');
  const mat = rect(30,52,940,418,40,'#c87d4830')+
    rect(30,39,940,417,40,'#82cebe','#448c92',5)+
    rect(30,32,940,415,40,'#acede2','#509b98',5)+
    rect(47,49,906,381,26,'#fffdf1','#6fbbae',3)+
    '<rect x="59" y="61" width="882" height="357" rx="19" fill="none" stroke="#f0cc8b" stroke-width="3.5" stroke-dasharray="9 10"/>';
  return grain+mat+at(70,559,rotate(-24,star(0,0,32,'#ffad8a','#fffaf4',5)))+
    twinkle(120,607,15)+twinkle(39,636,13)+twinkle(897,524,19)+twinkle(954,565,13)+
    at(923,635,rotate(18,star(0,0,29,'#93ddbe','#fffaf4',5)));
}
const background=()=>defs()+frame(desk());

// Each illustration spans x=0..780. Scale both its ends to the measuring guides.
function ribbon() {
  const edge = '#bb345e';
  const satin = path('M3 -60 H777 L732 0 777 60 H3 L48 0Z','url(#measure-ribbon)',edge,6)+
    '<path d="M30 -46 H750 M30 46 H750" fill="none" stroke="#ffdae0" stroke-width="5" stroke-dasharray="11 11"/>'+
    repeat(10,i=>at(89+i*67,0,path('M0 19 C-57 -16 -12 -32 0 -13 C12 -32 57 -16 0 19','#fff6da'),.86));
  const loop = path('M0 -26 C-104 -117 -153 -110 -162 -63 Q-173 -17 -158 57 C-145 112 -89 82 0 27Z','url(#measure-ribbon)',edge,6)+
    path('M-143 -30 Q-145 -65 -120 -68 Q-102 -70 -80 -58','none','#ffc7cd',10)+
    path('M-21 15 Q-112 73 -141 49 Q-103 4 -21 4','#cd3c68')+
    path('M-85 -19 L-37 -4','none','#e84b73',8);
  return satin+at(390,0,loop+`<g transform="scale(-1 1)">${loop}</g>`+
    rect(-38,-51,76,102,23,'url(#measure-gold)','#cf7243',6)+
    path('M-26 7 V-27 Q-26 -38 -13 -38 H10','none','#fffac2',7));
}
function pencil() {
  return rect(3,-54,147,108,32,'url(#measure-ribbon)','#b33166',6)+
    path('M18 -19 Q18 -40 36 -40 H91','none','#ffc2d2',8)+
    path('M621 -59 L777 0 621 59Z','#ffdfac','#a7653f',6)+
    path('M710 -25 L777 0 710 25 Q692 0 710 -25Z','#505574','#3f4260',6)+
    path('M96 -59 H621 Q649 -40 623 -19 Q649 0 623 19 Q648 42 621 59 H96Z','url(#measure-gold)','#bd702b',6)+
    path('M110 19 H623 Q644 42 620 55 H110Z','#f8a12f')+
    path('M631 -19 H112 M631 19 H112','none','#df8c2e',4)+
    path('M112 -43 H607','none','#fffbb0',8)+
    rect(89,-60,72,120,9,'url(#measure-silver)','#587292',6)+
    path('M105 -42 V42 M145 -42 V42','none','#7caabd',5);
}
function fish() {
  const ink = '#246caa';
  const fins = path('M196 0 Q105 -78 17 -95 Q3 -98 3 -85 L44 0 3 85 Q3 98 17 95 Q105 78 196 0Z','#79d8f1',ink,6)+
    path('M120 -12 L52 -49 M120 12 L52 49','none','#439ed7',7)+
    path('M278 -37 Q307 -104 412 -107 Q442 -106 466 -58 M326 59 Q391 123 458 88 L462 54','#90c7fc',ink,6);
  const body = path('M134 0 Q251 -78 443 -80 C621 -102 766 -65 777 0 C767 84 541 110 363 73 Q244 61 134 0Z','url(#measure-ocean)',ink,6)+
    path('M220 19 Q448 81 754 28 C706 80 533 105 363 69 Q272 53 220 19','#aaf4f6')+
    path('M577 -67 Q543 -9 585 65','none',ink,6)+
    path('M573 -67 Q645 -68 684 -54','none','#beffff',8);
  const scales = repeat(7,i=>at(269+58*(i%4)+(i>=4?29:0),i<4?-22:14,
    path('M0 -15 C-26 -12 -26 12 0 15','none','#98ebff',6)));
  const fin = path('M467 2 Q416 -8 378 25 Q375 43 404 51 Q456 54 477 19Z','#72e3ec',ink,5);
  const face = oval(674,-15,12,20,'#262949')+dot(671,-23,4,'white')+
    oval(640,18,22,11,'#ff9eaf')+path('M707 9 Q722 26 737 8','none','#303456',5);
  return fins+body+scales+fin+face;
}
function scarf() {
  const fringe = repeat(6,i=>at(0,i*24-60,
    path('M7 -2 Q20 5 36 0 H65','none','#258c95',14)+
    path('M7 -2 Q20 5 36 0 H65','none','#6ee2d5',7)));
  return fringe+`<g transform="translate(780 0) scale(-1 1)">${fringe}</g>`+
    rect(53,-72,674,144,15,'url(#measure-mint)','#22818e',6)+
    repeat(7,i=>at(105+i*95,0,rect(-18,-69,36,138,0,'#fff4bf')+
      path('M-30 -66 V66 M30 -66 V66','none','#d3ffea',4)))+
    repeat(15,i=>at(74+45*i,0,repeat(4,j=>at(0,j*29-44,
      path('M-7 -5 L0 2 7 -5','none','#33869235',6)))))+
    path('M67 -61 H711','none','#fff9',6);
}
function candy() {
  const wrap = path('M157 0 L7 -87 33 -42 3 -6 37 22 8 81Z','#ffd1ed','#ae61ae',6)+
    path('M51 -30 L139 0 56 19','none','#ec87cc',7)+
    rect(124,-38,28,76,12,'#ffdb63','#ce812d',5);
  const shape = rect(150,-83,480,166,83,'url(#measure-candy)','#7a49be',6);
  const swirls = repeat(5,i=>at(250+79*i,0,
    path('M-95 94 Q-19 22 0 -85 H42 Q34 5 -43 94Z','#fff3d8')));
  return wrap+`<g transform="translate(780 0) scale(-1 1)">${wrap}</g>`+shape+
    `<clipPath id="measure-wrapper">${rect(154,-79,472,158,79,'white')}</clipPath>
     <g clip-path="url(#measure-wrapper)">${swirls}</g>`+
    path('M196 -41 Q211 -61 242 -61 H535','none','#fff9',13)+
    twinkle(582,-29,18)+twinkle(559,6,10);
}
function rocket() {
  const red = '#c2415d', ink = '#476797';
  const wing = path('M124 -40 Q91 -78 15 -87 Q48 -131 247 -75 L330 -43Z','#ff7d89',red,6);
  return wing+`<g transform="scale(1 -1)">${wing}</g>`+
    path('M91 -47 H6 L30 0 6 47 H91Z','#ffcf52','#d78126',6)+
    rect(77,-56,79,112,18,'url(#measure-silver)',ink,6)+
    path('M130 -58 C322 -95 665 -117 777 0 C665 117 322 95 130 58 Q109 0 130 -58Z','#fff',ink,6)+
    path('M135 40 Q429 73 681 25 C571 88 310 88 133 55Z','#d5eef7')+
    path('M602 -71 Q731 -50 777 0 Q731 50 602 71 Q648 0 602 -71Z','#fa677e',red,6)+
    path('M102 0 Q243 -44 345 0 Q243 44 102 0Z','#ff9d96',red,6)+
    dot(479,0,62,'#ffcc5f','#cf8131',5)+dot(479,0,48,'url(#measure-ocean)',ink,5)+
    path('M450 -12 Q455 -30 475 -31','none','#d6fbff',8);
}

const objects = [ribbon,pencil,fish,scarf,candy,rocket];
const names = ['りぼん','えんぴつ','さかな','まふらー','あめ','ろけっと'];


function rod(width) {
  return rect(2,-23,width-4,50,8,'#e7942e','#af5d2a',4)+
    rect(2,-27,width-4,46,8,'url(#measure-gold)','#af5d2a',4)+
    path(`M11 -16 H${width-11}`,'none','#fffab1',6);
}

// 長さは短い棒を 1 とする。segments は同じ物の上で単位を替える位置も表す。
function candidate({lv,st},fixed=false){
  const choose=a=>fixed?a[0]:pick(a), mix=a=>fixed?a:shuffle(a);
  const n=st+choose([2,3,4]),pictures=mix(range(0,5));
  const segment=(length,unit=1)=>({length,unit});
  const row=(len,unit=1,start=0,obj=pictures[0])=>({obj,start,segments:[segment(len,unit)]});
  let rows=[row(n)],answer=n;
  const pair=(a,b,u=1,v=1)=>[row(a,u),row(b,v,0,pictures[1])];
  if(lv===1)rows=[row(answer=st+choose([1,2]))];
  if(lv===3||lv===14){
    const m=n+choose([1,2,3])+(lv===14?choose([0,.5]):0);
    rows=mix(pair(n,m));answer=lv===3?m:m-n
  }
  if(lv===5)rows=[row(answer=n+.5)];
  if(lv===7){
    rows=pair(2*n,2*n,2);rows[1].obj=rows[0].obj;answer=2*n
  }
  if(lv===8||lv===12||lv===15)rows=[row(answer=n+choose([0,.5]))];
  if([9,11,16,17].includes(lv)){
    const start=choose([st+1,st+2,st+3]);
    answer=lv===17?start:n+(lv>=11?choose([0,.5]):0);
    rows=[row(lv===17?n:answer,1,start)]
  }
  if(lv===10||lv===13){
    const a=Math.min(n,8)*2,b=choose([2,3,4]);
    rows[0].segments=[segment(a,lv===13?2:1),segment(b)];
    answer=a+b
  }
  if(lv===18){
    const ratio=choose(st<=2?[2,3]:[3,4,5]),long=2+Math.floor(st/2);
    rows=pair(long*ratio,long*ratio,ratio);rows[1].obj=rows[0].obj;answer=ratio
  }
  if(lv===19){
    const a=2*n,b=a+choose([-3,-1,1,2]);
    rows=mix(pair(a,b,2));answer=Math.max(a,b)
  }
  if(lv===20){
    const pairs=[];
    for(let a=4+st;a<=10+st;a++)for(let b=a+1;b<=10+2*st;b++){
      const divisor=range(1,a).reverse().find(k=>a%k===0&&b%k===0);
      if(divisor>=2&&divisor<a)pairs.push([a,b,divisor])
    }
    const [a,b,gcd]=choose(pairs);
    rows=mix(pair(a,b));answer=gcd
  }
  const half=rows.some(r=>r.segments.some(s=>s.length%1!==0));
  const gap=half?.5:1;
  const near=mix([-1,1,-2,2].map(d=>answer+d*gap).filter(v=>v>0));
  const choices=mix([answer,...near.slice(0,2)]);
  return {lv,st,rows,choices,answer,placed:0,guess:null,straight:lv!==15,shifted:false}
}
const lengthOf=r=>sum(r.segments.map(s=>s.length));
function pieces(t){
  return t.rows.flatMap((r,i)=>{
    let offset=0;
    return r.segments.flatMap(({length,unit},j)=>{
      const rods=seq(Math.ceil(length/unit),k=>({row:i,segment:j,offset:offset+k*unit,
        width:Math.min(unit,length-k*unit),unit}));
      offset+=length;
      return rods
    })
  })
}
function unique(t){
  const {lv,rows,choices,answer}=t,rods=pieces(t);
  if(!rods.length||rods.some(r=>r.width!==r.unit&&!(lv>=5&&2*r.width===r.unit)))return false;
  const lengths=rows.map((r,i)=>sum(rods.filter(p=>p.row===i).map(p=>p.width)));
  if(rows.some((r,i)=>lengthOf(r)!==lengths[i]||lengths[i]<=0))return false;
  const [a,b]=lengths,start=rows[0].start,end=start+a;
  const valid=v=>{
    if(lv===3||lv===19)return v===Math.max(a,b);
    if(lv===14)return v===Math.abs(b-a);
    if(lv===17)return v+a===end;
    if(lv===18)return v*rows[1].segments[0].unit===rows[0].segments[0].unit;
    if(lv===20)return a%v===0&&b%v===0&&range(v+1,Math.min(a,b)).every(d=>a%d||b%d);
    if(lv===7)return v*rows[1].segments[0].unit===b;
    return start+v===end
  };
  const solutions=seq(48,i=>(i+1)/2).filter(v=>(lv!==20||Number.isInteger(v))&&valid(v));
  return solutions.length===1&&solutions[0]===answer&&new Set(choices).size===3&&choices.filter(valid).length===1&&choices.includes(answer)
}
function generate(cfg){
  for(let i=0;i<=12;i++){
    const t=candidate(cfg,i===12);
    if(unique(t))return t
  }
  throw Error('measure: 一意な長さなし')
}

function unitArt(width,unit){
  const art=rod(width);
  return unit===1?art:art.replaceAll('measure-gold','measure-ocean').replaceAll('#af5d2a','#287dab')
    .replaceAll('#e7942e','#309ddb').replaceAll('#fffab1','#c9f8ff')
}
const prompts={3:'ながい ほうは なんぼん？',7:'みじかい ぼうで なんぼん？',8:'よそうしてみよう',10:'2かい あわせて なんぼん？',
  13:'きいろの ぼうなら なんぼん？',14:'なんぼん ちがう？',16:'はしから はしまで なんぼん？',
  18:'あお 1ぽんは きいろ なんぼん？',19:'ながい ほうを きいろで はかると？',20:'どちらも ぴったり はかれる いちばん ながい ぼうは？'};
function ruler(t,r,x,y,scale){
  const len=lengthOf(r),offset=r.start,end=offset+len,lv=t.lv;
  const origin=x-scale*offset;
  const split=lv===10?r.segments[0].length:0;
  const first=lv===17?offset:t.shifted?split:0,last=split&&!t.shifted?split:Math.ceil(end);
  let art=rect(origin+first*scale-7,y,(last-first)*scale+14,56,6,'#ffedb5','#cf903e',3);
  for(let k=first;k<=last;k++){
    const v=t.shifted?k-split:k;
    const ends=k===offset||k===end;
    const hidden=(lv===12||lv===16||lv===17)&&!ends&&(lv!==12||k%(t.st+2)!==0);
    if(hidden)continue;
    const px=origin+k*scale;
    art+=line('M'+px+' '+y+'v15','#9a5a2a',3)+num(px,y+34,lv===17&&k===offset?'?':v,Math.min(27,scale*.61),ends?'#b94245':'#83552b')
  }
  if(end%1)art+=line('M'+(x+len*scale)+' '+y+'v12','#ba4846',3);
  return art
}
function controls(t,rods,scale){
  if(!t.straight)return at(500,587,button('straight',0,'ひもを のばす',
    rect(-134,-65,268,130,39,'url(#measure-mint)','#237c84',6)+line('M-91 0H91M-64 -24L-91 0 -64 24M64 -24L91 0 64 24','white',12)));
  if(t.lv===8&&t.guess==null||t.placed===rods.length)return cards(t);
  const p=rods[t.placed],shift=t.lv===10&&p.segment===1&&!t.shifted;
  const width=p.width*scale,w=Math.max(286,width+146);
  const face=rect(-w/2,-59,w,147,36,'#95594f30')+
    rect(-w/2,-68,w,146,36,'#2da09e','#237c84',6)+
    rect(-w/2,-75,w,140,36,'url(#measure-mint)','#237c84',6)+
    rect(-w/2+9,-66,w-18,122,27,'none','#ffffff80',5);
  const plus=line('M-23 0H23M0 -23V23','white',13);
  const icon=shift?line('M-65 0H65M40 -25L65 0 40 25','white',12):
    at(-width/2-40,-4,unitArt(width,p.unit))+at(width/2+22,-4,plus);
  return at(500,587,button(shift?'shift':'rod',0,shift?'ものさしを うごかす':p.width<p.unit?'はんぶんの ぼうを おく':'ぼうを おく',face+icon))
}
function draw(t){
  const {lv,rows}=t,rods=pieces(t),pair=rows.length===2;
  const scale=Math.min(215,774/Math.max(...rows.map(r=>r.start+lengthOf(r))));
  let art='';
  let prompt=prompts[lv];
  if(lv===8){
    if(t.guess!=null)prompt='よそう　'+t.guess+' ほん';
    else art+=at(735-scale/2,85,unitArt(scale,1))
  }
  if(lv===17)prompt='ながさ '+lengthOf(rows[0])+' ほん　はじめは？';
  if(prompt)art+=words(500,85,prompt,Math.min(30,795/prompt.length),'#a05333');
  rows.forEach((r,i)=>{
    const x=113+r.start*scale,length=lengthOf(r)*scale;
    const cy=pair?158+148*i:197,y=pair?cy+70:316;
    const ruled=[6,9,10,11,12,16,17].includes(lv);
    const top=pair?cy-49:prompt?110:89;
    const halfHeight=pair?29:34;
    art+=rect(101,y-halfHeight,798,halfHeight*2,16,'#f4e7c9','#e3cba5',4);
    if(!t.straight){
      // 等長の4辺を折ったひも。伸ばす前後で経路長を保つ。
      const dx=length*.2,dy=length*.15;
      art+=line('M'+x+' '+(cy+dy/2)+repeat(4,j=>'l'+dx+' '+(j%2?dy:-dy)),'#c94172',17)+
        line('M'+x+' '+(cy+dy/2)+repeat(4,j=>'l'+dx+' '+(j%2?dy:-dy)),'#ffa2c5',6);
      return
    }
    for(const px of [x,x+length])art+=line('M'+px+' '+top+'V'+(y+halfHeight),'#d77056',3.5,'stroke-dasharray="8 8"')+dot(px,top,5,'#ed906a');
    if(lv===15)art+=line('M'+x+' '+cy+'h'+length,'#c94172',17)+line('M'+x+' '+cy+'h'+length,'#ffa2c5',6);
    else art+='<g role="img" aria-label="'+names[r.obj]+'" transform="translate('+x+' '+cy+') scale('+length/780+' '+(pair?.41:prompt?.74:.9)+')">'+
      objects[r.obj]().replaceAll('measure-wrapper','measure-wrapper'+i)+'</g>';
    if(ruled)art+=ruler(t,r,x,355,scale);
    if(r.segments.length===2){
      const joint=x+r.segments[0].length*scale;
      art+=line('M'+joint+' '+(y-52)+'v90','#387fac',5)
    }
    art+=rods.slice(0,t.placed).map((p,j)=>{
      if(p.row!==i)return '';
      const width=p.width*scale;
      let block=unitArt(width,p.unit);
      if(lv===4&&j<t.placed-1)block=rect(2,-24,width-4,48,8,'#ffedbc','#cb9337',3,'stroke-dasharray="6 6"');
      return at(x+p.offset*scale,y,group(j===t.placed-1?'beat':'',block))
    }).join('')
  });
  if(lv===1&&t.placed===0)art+=line('M113 288v56','#f68749',8);
  return frame(art+controls(t,rods,scale))
}
function answer(key,i){
  if(key==='straight'){q.straight=true;return nextMove()}
  if(key==='shift'){q.shifted=true;return nextMove()}
  if(key==='rod'&&q.placed<pieces(q).length){q.placed++;q.hint=null;return nextMove()}
  if(key==='choose'){
    if(q.lv===8&&q.guess==null){q.guess=q.choices[i];return nextMove()}
    if(q.placed===pieces(q).length)return q.choices[i]===q.answer?win():wrong(i)
  }
}
function preview(){
  return defs()+at(-166,182,pencil(),.426)+at(-163,270,repeat(3,i=>at(109*i,0,rod(109))))
}
function bridge(t){
  if(!t?.straight||!t.placed||!Array.isArray(t.rows)||!t.rows.length||
    !t.rows.every(r=>objects[r?.obj]&&Number.isFinite(r.start)&&Array.isArray(r.segments)&&r.segments.length&&
      r.segments.every(s=>s?.length>0&&s.unit>0)))return '';
  const {lv,rows,placed}=t,rods=pieces(t),pair=rows.length===2,prompt=prompts[lv]||lv===17;
  if(placed!==rods.length)return '';
  const scale=Math.min(215,774/Math.max(...rows.map(r=>r.start+lengthOf(r))));
  const gap=Math.min(210,590/Math.max(1,placed-1));
  const art=rows.map((r,i)=>{
    const x=113+r.start*scale,length=lengthOf(r)*scale,cy=pair?158+148*i:197,y=pair?cy+70:316;
    const top=pair?cy-49:prompt?110:89,halfHeight=pair?29:34;
    let row=rect(101,y-halfHeight,798,halfHeight*2,16,'#f4e7c9','#e3cba5',4);
    for(const px of [x,x+length])row+=line('M'+px+' '+top+'V'+(y+halfHeight),'#d77056',3.5,'stroke-dasharray="8 8"')+
      dot(px,top,5,'#ed906a');
    const picture=lv===15?line('M'+x+' '+cy+'h'+length,'#c94172',17)+line('M'+x+' '+cy+'h'+length,'#ffa2c5',6):
      at(x,cy,objects[r.obj]().replaceAll('measure-wrapper','measure-wrapper'+i),length/780+' '+(pair?.41:prompt?.74:.9));
    row+=group('bridgeHop',picture,'style="--delay:.87s;--hop:-18px"');
    if([6,9,10,11,12,16,17].includes(lv))row+=ruler(t,r,x,355,scale).replace(/<text\b[^>]*>[^<]*<\/text>/g,'');
    if(r.segments.length===2)row+=line('M'+(x+r.segments[0].length*scale)+' '+(y-52)+'v90','#387fac',5);
    return row+rods.map((p,j)=>{
      if(p.row!==i)return '';
      const width=p.width*scale;
      const unit=lv===4&&j<placed-1?rect(2,-24,width-4,48,8,'#ffedbc','#cb9337',3,'stroke-dasharray="6 6"'):
        unitArt(width,p.unit);
      return at(x+p.offset*scale,y,group('bridgePop',unit,`style="--delay:${Math.round(j*gap)}ms"`))
    }).join('')
  }).join('');
  return group('bridgeTrack',rect(0,0,1180,820,0,'#ffefacc4')+defs()+frame(art))
}
registerType('measure',{
  title:'ものさし',name:'ものさし',field:'#fff3da',bar:'#f28a43',spec,generate,background,preview,draw,bridge,answer,
  action:a=>{if(!a.startsWith('measure-'))return false;const [,key,i]=a.split('-');answer(key,+i);return true},
  hint:(t,i)=>i,describe:t=>({part:'gem',number:pieces(t).length,color:t.rows[0].obj,
    lengths:t.rows.map(lengthOf),position:t.choices.indexOf(t.answer)})
});
