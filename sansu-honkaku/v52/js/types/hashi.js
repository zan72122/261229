import {registerType,seq,repeat,pick,shuffle,range,sum,q,locked,state,wrong,win,nextMove,action,
 g,box,dot,oval,line,path,group,starShape,spark,question,keyCap} from '../core.js';

// 各島から右と下へ、最も近い島だけに候補を作る。
function routes(islands){
 const edges=[];
 islands.forEach((p,a)=>{
  for(const axis of [0,1]){
   const k=axis?'y':'x',other=axis?'x':'y';
   let b=-1;
   islands.forEach((v,j)=>{
    if(v[other]===p[other]&&v[k]>p[k]&&(b<0||v[k]<islands[b][k]))b=j
   });
   if(b>=0)edges.push({a,b,axis,cross:[]})
  }
 });
 for(const [i,h] of edges.entries())if(!h.axis)
  for(const [j,v] of edges.entries())if(v.axis){
   const x=islands[v.a].x,y=islands[h.a].y;
   if(islands[h.a].x<x&&x<islands[h.b].x&&islands[v.a].y<y&&y<islands[v.b].y){
    h.cross.push(j);v.cross.push(i)
   }
  }
 return edges
}
function litSet(edges,counts){
 const lit=new Set([0]);
 for(const i of lit)edges.forEach(({a,b},j)=>{
  if(counts[j]&&(a===i||b===i))lit.add(a===i?b:a)
 });
 return lit
}
function degrees(islands,edges,counts){
 const d=islands.map(()=>0);
 edges.forEach(({a,b},i)=>{d[a]+=counts[i];d[b]+=counts[i]});
 return d
}
// 残りの辺を全部2本にしても届かない場合と、既存の橋を横切る場合だけを枝刈り。
export function solve({islands},connected=true,noCross=true){
 const edges=routes(islands),counts=edges.map(()=>0),left=islands.map(p=>p.need);
 const capacity=degrees(islands,edges,edges.map(()=>2)),answers=[];
 function visit(i){
  if(i===edges.length){
   if(!left.some(Boolean)&&(!connected||litSet(edges,counts).size===islands.length))answers.push(counts.slice());
   return
  }
  const {a,b,cross}=edges[i];
  capacity[a]-=2;capacity[b]-=2;
  const min=Math.max(0,left[a]-capacity[a],left[b]-capacity[b]);
  const max=noCross&&cross.some(j=>counts[j])?0:Math.min(2,left[a],left[b]);
  for(let v=min;v<=max&&answers.length<2;v++){
   counts[i]=v;left[a]-=v;left[b]-=v;
   visit(i+1);
   left[a]+=v;left[b]+=v
  }
  counts[i]=0;capacity[a]+=2;capacity[b]+=2
 }
 visit(0);return answers
}
// 完成盤の種。左は y×5+x の25進1桁、右は各島から右、下の順に読んだ橋数。
const boards={
 both10:["012569cdgj-01111101211","0157adfghi-111011011021","3567acdfgi-121101112011","01378acdgh-120210110111","012358bfgi-112011111212","23567bdghi-101211021021","0137adfghi-211112021121","012358abcd-1110101221111","012358abcd-2112100012011","0123568abc-2211200012022"],
 both11:["0129bdfghij-0111110121111","1237abdfghj-1221100111121","12359adefhj-2112012011012","12567acdfgh-01101122011011","012358acghi-12111100220101","0123458acde-12120100211101","012368dfghi-11221022111111","0123457abde-11121122001102","012357abcdh-12121010222012","0123568abcd-022112121020201"],
 both12:["0124579bcehi-111201101100111","12579adfghij-101211002101111","0123689cefgj-121210111111121","015678adfhij-011121202112211","01234689bcde-1121210101101001","012358abdghi-1111102020111102","012568bdfghi-1220012211011111","012358acfghi-1122121011010201","023568bcdfhi-1012221020110021","0123568abchi-2220200222001222"],
 both8:["012358bd-112111011","012358bd-121112010","01257abc-1100121111","01257abc-1112102011","01257abc-1120121111","01257abc-1102102111","01257abc-1112101121","01257abc-1002201112","01257abc-1212100121","01257abc-1212201101"],
 both9:["145789bde-1011111120","2368acfgi-1012011112","0123679de-1111120021","012358abc-11101012111","12358abcd-10201121110","0123568cd-11111220010","012368acd-11110022111","012469fgh-11201021112","012368abc-11221011012","013569ade-22100211021"],
 cross6:["0157bc-122011","0157bc-110212","1257ab-121021","1257ab-101212","1257ab-122011","0157bc-210211","0157bc-112021","1257ab-201211","0157bc-122021","1257ab-201212"],
 cross7:["2368abc-1012112","1358abc-1210212","01257ab-11101211","1257abc-12101112","01257bc-11121020","1257abc-12102211","01257ab-21101212","01257ab-02121021","1257abc-02202211","0157abc-21022122"],
 cross8:["12358abc-101011111","12358abd-101221111","013578ab-121210120","013578ab-112110221","12357bcd-101211220","013578bc-211012212","01258bcd-122001222","01257abc-1122201111","01257abc-1212002201","01257abc-1222202220"],
 easy4:["0156-0111","0156-1110","0257-0111","0257-1111","0257-1011","57ac-1101","56ab-1110","12bc-1110","02ac-1111","02ac-1101"],
 easy5:["01257-01111","01257-10111","567ac-11111","02abc-11011","567ac-11110","127bc-11110","567ac-11011","027ac-11110","016ab-11011","57abc-11011"],
 easy6:["0127ac-011111","0125ac-111111","0125ac-111110","0167ac-101111","012567-1111001","0156ab-0111101","012567-0101111","567abc-1001111","1267bc-1101011","0156ab-1101011"],
 end4:["0126-111","05ab-111","01ac-111","0167-111","15ab-111","127b-111","07ac-111","27bc-111","17bc-111","027a-111"],
 end5:["2567b-1111","0267a-1111","0127a-1111","0127c-1111","01256-11101","012ab-11101","67abc-11111","012bc-11011","056ab-11110","156ab-11011"],
 end6:["015abc-111111","1257ac-111111","0125ab-011111","1256ab-111101","0257ab-111011","256abc-111011","2567ac-101111","0267ac-111111","056abc-111111","02567a-110111"],
 fork5:["257bc-1112","1567b-2111","2567c-2121","0126b-2121","16abc-2122","01abc-12121","1267c-11221","01abc-02122","0257a-22211","0156b-22222"],
 fork6:["057abc-111112","02567c-021111","015abc-112112","01257a-111212","257abc-122121","015abc-211122","01567a-112212","016abc-112222","01256a-212212","012567-2222220"],
 normal10:["014689bcdg-11112100111","012345bcef-12221121101","0135befghj-12212200121","0124789acd-111011201201","03678abcdh-221211200111","012367achi-222111202011","01234567ae-222001111202","23578abdgi-021012212221","0123567acd-1200221121100","123678abcd-2210210222222"],
 normal7:["1238acd-1011111","23678ab-1201211","01568ac-2210111","02567cd-1211212","02378bd-1221122","01378bc-1222122","0127abc-02011121","0127abc-21121012","1256abc-02221211","012567c-22222222"],
 normal8:["01238acd-111110101","012678bd-112021111","025678ab-112120021","0238abcd-120112022","01278acd-211212012","235678ad-221221120","2367abcd-221212122","12567abc-1211120201","012567ab-2221210121","013568ad-2222022220"],
 normal9:["05689eghi-111111101","01345bdfh-111220112","01689bcdg-120221222","1234679ac-2211021111","0179abcde-2211211102","01234bfhi-2102121012","02389acdi-1221211202","0139abcde-2212121221","0125678bd-01112221120","03568abcd-11221222222"],
 split10:["037bceghij-11101011111","0134679bch-11121111102","01579acfij-11112111120","0169abdfhi-02211111121","134678abcd-101111011112","12356789ac-110121102111","01578abcdh-210102121101","0123469bce-212100111211","0367abdfgi-122122111100","1235678bcd-2220211100012"],
 split5:["12567-01121","01256-11210","01567-01112","56abc-01112","01abc-11012","567ab-11210","012bc-21110","057ac-21101","156ab-21011","0257a-01112"],
 split6:["1256ac-121110","1257ac-211101","0127ac-111121","0567ab-101211","2567bc-211111","0125bc-210111","256abc-211112","01256a-112112","012567-1121110","0156ab-2220110"],
 split7:["015678c-1011111","123578c-1101211","012367d-2111011","05678bc-2210111","1268bcd-11100111","012567b-11110012","12567ac-01112011","012567c-10102112","012567b-22111001","12567bc-22221110"],
 split8:["0235678d-111111011","123568cd-110011111","235678ad-110210111","12356abc-111211110","13678acd-012211110","012678ab-020111211","0123568b-110012112","012378ac-112201011","23578bcd-212211110","012568ab-222211210"],
 split9:["01347abch-101111111","23789bcfi-110121212","01235689b-1111101121","1237abcfg-0111210111","0135678cf-1110211211","067bcfghi-2102111111","012467bcj-1102111202","014789bde-1202211011","12678abcd-11001011211","015678abc-01112122222"],
 strong10:["0135789bce-111010111111","012589bcde-111110120011","0125678bgi-110011211021","0136abcdfi-021201112111","2378abcdfg-111001122012","0134678ace-122010021121","0123abcdfi-1210100211011","012368abcd-1120121010211","0123578bcd-2200111210211","012678abcd-2222112100221"],
 strong11:["235678abeij-1101111110011","34567adghij-2121110102112","013578abdgh-11101110211001","01356abcdhi-11200111020111","1235689acde-02201112110111","0123568bcgh-11011020121202","012368abcfg-02112002201111","0135678abfg-11211002202201","01245679abe-112112012001110","0135678abcd-110120220222212"],
 strong12:["345789bcefgj-111110101111011","01345789bcgh-121001101212110","34567acfghij-111221001201221","01345789bcde-2101111010010111","01578abdfghi-1102100110120121","012568abcdfi-0111011221210110","01345678abce-2111121012121100","1235789abcde-1121201221001021","0125689abcde-2210020121022112","01235678abcd-22021020101222121"],
 strong8:["01257abc-1111100111","01267abc-1211110110","012567ac-2110101110","01257abc-1101100211","01267abc-1111101202","01267abc-1212011011","12567abc-1112200121","012567bc-2210121110","012567ab-1210022110","012567bc-1120212222"],
 strong9:["123568abc-01101101111","012378abc-11210011101","12378dghi-11011101201","012358acd-11111001202","012578abd-01102121101","0123578bc-11101012122","01358abcd-10202111112","01357abcd-02011021121","0123568cd-11202211012","012567abc-010121122220"],
 two4:["0567-211","0167-211","127c-121","15ab-212","016a-212","127c-122","156a-222","0257-1021","1267-1202","01ab-2222"],
 two5:["027bc-1112","0127a-2111","0267b-2121","027ab-1122","026bc-2122","02567-10121","02567-12012","025ac-21210","57abc-01222","012ac-22222"],
 two6:["0257ab-102111","0167bc-110112","0127ac-211210","0125bc-112021","0256bc-211121","0127ac-221112","0125ac-212021","0267ac-220121","0126bc-202221","012abc-0220222"],
};
const stages=[
 'easy4 easy4 easy4 easy5 easy6',
 'end4 end4 end5 end5 end6',
 'two4 two4 two5 two5 two6',
 'fork5 fork5 fork5 fork6 fork6',
 'fork5 fork6 fork6 normal7 normal7',
 'cross6 cross6 cross7 cross7 cross8',
 'normal7 normal7 normal7 normal8 normal8',
 'split5 split6 split6 split7 split7',
 'normal7 normal8 normal8 normal9 normal9',
 'normal8 split8 split8 strong8 strong8',
 'split8 strong8 split9 strong9 strong10',
 'both8 both8 both9 both9 both10',
 'split9 split9 strong9 strong10 strong10',
 'normal10 split10 strong11 strong11 strong12',
 'strong10 strong10 strong11 strong11 strong12',
 'split9 strong9 strong10 both10 both11',
 'normal9 normal10 split10 strong11 both12',
 'strong10 strong10 strong11 strong12 strong12',
 'strong10 both10 both11 both11 both12',
 'both12 both12 both12 both12 both12',
];
function spec(lv,st){
 return {lv,st,pool:stages[lv-1].split(' ')[st-1]}
}
function generate({lv,st,pool}){
 const list=boards[pool],base=(st-1)*2;
 for(const code of [...shuffle(list.slice(base,base+2)),list[0]]){
  const [coords,links]=code.split('-'),counts=[...links].map(Number);
  const islands=[...coords].map(ch=>({x:parseInt(ch,25)%5,y:Math.floor(parseInt(ch,25)/5)}));
  const d=degrees(islands,routes(islands),counts);
  islands.forEach((p,i)=>p.need=d[i]);
  for(const axis of ['x','y']){
   const values=[...new Set(islands.map(p=>p[axis]))].sort((a,b)=>a-b);
   if(pick([true,false]))values.reverse();
   for(const p of islands)p[axis]=values.indexOf(p[axis])
  }
  islands.sort((a,b)=>a.y-b.y||a.x-b.x);
  const answers=solve({islands});
  if(answers.length!==1)continue;
  const solution=answers[0],edges=routes(islands);
  const t={lv,st,islands,edges,solution,counts:edges.map(()=>0),color:pick(range(0,5))};
  if(lv===16||lv===17){
   t.target=lv===17?pick(range(1,islands.length-1)):-1;
   const correct=t.target<0?sum(solution):islands[t.target].need;
   t.quiz=shuffle([correct,correct+1,correct===1?3:correct-1]);
   if(lv===17)t.counts=solution.slice()
  }
  if(lv===15||lv===18){
   const alt=solve(t,false).find(a=>a.join()!==solution.join());
   if(!alt)continue;
   const j=solution.findIndex((v,i)=>v!==alt[i]);
   t.branch={index:j,options:shuffle([solution[j],alt[j]])}
  }
  if(lv===19){
   t.counts=solution.slice();
   for(const i of shuffle(edges.map((_,j)=>j).filter(j=>solution[j])).slice(0,st+1))t.counts[i]--
  }
  return t
 }
 throw Error('島のつながりを確認してください')
}
// モックの1000×720座標を共通ヘッダー下に収める。部屋のプレビューでも塗りのIDを区別する。
const at=g,rot=(a,art)=>g(0,0,art,1,a),glint=spark;
const star=(x,y,r,c='#ffdf43',s='#efa52c',t=3)=>g(x,y,path(starShape(r),c,s,t));
const frame=art=>g(60,56,art,1.06);
const button=(a,i,label,art)=>action('hashi-'+a+'-'+i,art,label);
const hit=(w,h=w)=>box(-w/2,-h/2,w,h,0,'transparent');
const grad = (id,top,bottom) => `<linearGradient id="hashi-${id}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;
const defs=()=>`<defs>${paints}</defs>`;
const background=()=>defs()+frame(ocean());

const paints=grad('sea','#84e9eb','#42c4e8')+
  grad('green','#ceef65','#77ce4d')+grad('shade','#9ac9b0','#71ac9e')+
  grad('sand','#fff7a8','#ffe177')+grad('cool','#dbe5ba','#adc6b8')+
  grad('sun','#fff68a','#ffc527')+grad('wood','#fff0ac','#f3b560');
function ocean(){
  const wave=path('M-23 0Q-12 10 0 0 Q12 10 23 0','none','#ffffff6b',5);
  const reef=path('M-128 -108 H192 Q146 -72 129 -23 Q119 32 57 30 Q7 33 16 82 Q23 154 -128 161Z','#99f6dd')+
    path('M-150 -108 H176 Q134 -59 112 -20 Q99 15 53 15 Q-4 14 -1 76 Q7 127 -150 145Z','#fff9ce','white',5)+
    path('M-150 -105 H164 Q101 -34 91 -13 Q69 -2 44 1 Q-21 3 -15 68 Q-14 110 -150 125Z','#ffe6a1')+
    at(16,-50,rot(17,star(0,0,26,'#ff9573','#ed7759',6)+repeat(5,i=>rot(i*72,dot(0,-11,2,'#ffdda2')))))+
    dot(82,-54,5,'#ebb773')+dot(-21,48,6,'#f5c472');
  return box(-1100,-500,3200,1700,0,'url(#hashi-sea)')+
    repeat(11,j=>repeat(9,i=>at(i*173-191+j%2*78,j*74+16+(i*71+j*43)%25,
      (i+j)%3===1?glint(0,0,9,'#ffffff9e')+glint(13,-8,5,'#ffffff89'):wave,.6+(i+j)%4*.15)))+
    at(5,83,reef,1.06)+at(1010,646,rot(180,reef),1.02)+
    [[939,55],[65,593],[738,687],[574,92],[59,382],[944,479]].map(([x,y])=>
      at(x,y,dot(0,0,7,'none','#ffffffa3',3)+dot(-13,-16,3,'#ffffffb8'))).join('');
}
function island(t,i,count,lit,points,r){
  const need=t.islands[i].need;
  const ok=count===need, tooMany=count>need;
  const shore=lit?'#db9e40':'#69969a',edge=lit?'#4f9d4b':'#528888';
  const coast=oval(0,12,93,84,'#229db85c')+
    oval(0,3,92,85,'none','#ddffff9e',4)+oval(0,8,84,78,lit?'#ebb555':'#78aca4',shore,4)+
    oval(0,-1,84,78,lit?'url(#hashi-sand)':'url(#hashi-cool)',shore,3.5)+
    oval(0,-6,71,65,lit?'url(#hashi-green)':'url(#hashi-shade)',edge,4)+
    path('M-62 -24Q-43 -64 0 -63 Q27 -63 45 -48','none',lit?'#edffac':'#bcdfc7',5)+
    path('M-42 26l4 7 3 -7M36 -38l5 7 4 -9M-18 -48l3 4 3 -5','none',lit?'#75bc44':'#659c88',3)+
    dot(18,66,3.5,shore)+dot(29,62,2.5,shore)+dot(-30,61,2.8,shore);
  const sun=i!==0?'':at(-60,-67,repeat(10,j=>rot(36*j,path('M0 -30V-38','none','#fff9d5',10)+
    path('M0 -30V-38','none','#ffae13',5)))+
    dot(0,0,25,'url(#hashi-sun)','#fff9d5',7)+dot(0,0,25,'none','#f7a91e',4)+
    path('M-13 -7Q-9 -14 -1 -15','none','white',5));
  const layout=[[],[[0,0]],[[-25,0],[25,0]],[[0,-23],[-24,17],[24,17]],
   [[-23,-22],[23,-22],[-23,22],[23,22]],
   [[-32,-32],[32,-32],[0,0],[-32,32],[32,32]],
   [[-40,-21],[0,-21],[40,-21],[-40,21],[0,21],[40,21]]][need];
  const pips=layout.map(([x,y],k)=>{
    const fill=k<count;
    return at(x,y-6,dot(0,2,19,lit?'#68af49':'#619584')+
      dot(0,0,18,fill?(tooMany?'#ff8979':'url(#hashi-sun)'):'#fffeec',
        fill?(tooMany?'#ce504d':'#ed9d1b'):lit?'#468c49':'#497c78',4)+
      (fill?path('M-9 -5Q-6 -10 0 -10','none','white',4):''));
  }).join('');
  const mystery=t.quiz&&t.target===i;
  const marks=mystery?question(0,-6,.99,'#fff'):pips;
  const sparkle=ok&&lit&&!mystery?glint(55,-44,18)+glint(-52,38,11):'';
  const warn=tooMany||t.hint==='split'&&!lit;
  return at(...points[i],group(warn?'zuRetry':'shine',
    (ok&&lit&&!mystery?dot(0,0,91,'#fff793','#fffecd',6):'')+coast+sun+marks+sparkle),r/86)
}
function bridge(t,e,i,active,points,r){
  const [x1,y1]=points[e.a], [x2,y2]=points[e.b];
  const len=x2-x1+y2-y1, open=len-r*1.78;
  const plank=(offset)=>{
    const width=len-1.48*r, pieces=Math.ceil(width/21);
    return at(0,offset,box(-width/2,-12,width,31,5,'#137a9973')+
      box(-width/2,-14,width,28,3,'#ae6636','#945027',4)+
      repeat(pieces,j=>box(-width/2+j*width/pieces,-14,width/pieces,28,3,active?'url(#hashi-wood)':'#d4b588','#b77741',2))+
      [-1,1].map(s=>box(-width/2,s*13-2,width,4,2,active?'#fff4bd':'#e5d6b4')).join(''));
  };
  const plus=path('M-10 0H10 M0 -10V10','none','white',5);
 // 交点の上に二つの＋を重ねない。最初の交点までの区間内にも大きなタップ領域を残す。
 const first=Math.min(len,...e.cross.map(j=>points[t.edges[j].a][e.axis]-points[e.a][e.axis]));
 const offset=e.cross.length?(first+r*.68-len)/2:0;
 const n=t.counts[i],focus=t.branch?.index===i;
 const blocked=e.cross.some(j=>t.counts[j]>0);
 const route=line(`M${-open/2} 0h${open}`,'#f3ffffca',6,'stroke-dasharray="8 13"')+
  at(offset,0,dot(0,0,23,focus?'#ff9951':blocked?'#85bac3':'#3bbacc','#ebffff',3)+plus);
 const art=n===0?route:n===1?plank(0):plank(-19)+plank(19);
 const area=e.cross.length&&!n?at(offset,0,hit(92,82)):hit(Math.max(78,open),82);
 const target=button('bridge',i,`しま ${e.a+1} と ${e.b+1} の はし ${n}`,area);
 return at((x1+x2)/2,(y1+y2)/2,rot(e.axis*90,
  group(t.hint===i?'zuRetry':i===t.last?'ronriIn':'',art,'pointer-events="none"')+
  (t.quiz||t.branch||t.preview?'':target)))
}
function draw(t){
 const {edges,islands,counts,quiz,branch}=t;
 const small=quiz||branch;
 const X=Math.max(...islands.map(p=>p.x)),Y=Math.max(...islands.map(p=>p.y));
 const dx=Math.min(540,822/X),dy=Math.min(360,495/Y),r=Math.min(99,dx*.32,dy*.31);
 const points=islands.map(({x,y})=>[500+(x-X/2)*dx,364+(y-Y/2)*dy]);
 const d=degrees(islands,edges,counts),lit=litSet(edges,counts);
 const scene=[false,true].map(on=>edges.map((e,i)=>Boolean(counts[i])===on?
  bridge(t,e,i,lit.has(e.a),points,r):'').join('')).join('')+
  islands.map((p,i)=>island(t,i,d[i],lit.has(i),points,r)).join('');
 if(!small)return frame(scene);
 const options=quiz||branch.options;
 const bank=options.map((v,i)=>{
  const x=500+(i-(options.length-1)/2)*322;
  const pips=repeat(v,j=>dot((j%7-(Math.min(7,v)-1)/2)*33,(Math.floor(j/7)-(Math.ceil(v/7)-1)/2)*30,12,'#ffcf31','#df852a',3));
  const planks=v?repeat(v,j=>box(-65,(j-(v-1)/2)*40-13,130,26,6,'url(#hashi-wood)','#ad672c',4)):
   line('M-19 -19L19 19 M-19 19L19 -19','#db7163',9);
  return button('choice',i,v+'ほん',keyCap(x,633,279,135,quiz?pips:planks,t.hint===i))
 }).join('');
 const icon=t.lv===16?at(95,443,box(-56,-18,112,36,4,'url(#hashi-wood)','#aa6429',4)+
  dot(-50,0,14,'#fff8dd','#cb9738',4)+dot(50,0,14,'#fff8dd','#cb9738',4)+question(0,74,.7,'#177da0')):'';
 return frame(at(105,-8,scene,.79)+bank+icon)
}
function answer(a,i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(q.quiz){
  if(q.quiz[i]!== (q.target<0?sum(q.solution):q.islands[q.target].need))return wrong(i);
  delete q.quiz;
  if(q.lv===17)return win();
  return nextMove()
 }
 if(q.branch){
  q.counts[q.branch.index]=q.branch.options[i];delete q.branch;
  return nextMove()
 }
 const e=q.edges[i];
 if(!q.counts[i]&&e.cross.some(j=>q.counts[j]))return wrong(i);
 q.counts[i]=(q.counts[i]+1)%3;q.last=i;
 const d=degrees(q.islands,q.edges,q.counts);
 if(d.every((v,j)=>v===q.islands[j].need)){
  if(litSet(q.edges,q.counts).size===q.islands.length)return win();
  return wrong('split')
 }
 nextMove()
}
function preview(){
 const t={preview:true,islands:[{need:2},{need:1}],counts:[1],edges:[{a:0,b:1,axis:0,cross:[]}]},p=[[-106,206],[106,206]];
 return defs()+bridge(t,t.edges[0],0,true,p,66)+
  island(t,0,1,true,p,66)+island(t,1,1,true,p,66)
}
function hashiBridge(t){
 if(!t||![t.islands,t.edges,t.counts].every(Array.isArray)||!t.counts.some(Boolean)||
  t.edges.length!==t.counts.length||!t.islands.every(p=>Number.isInteger(p?.need)&&p.need>=1&&p.need<=6)||
  !t.edges.every(e=>t.islands[e?.a]&&t.islands[e.b]&&Array.isArray(e.cross)&&e.cross.every(j=>t.edges[j])))return '';
 const {islands,edges,counts}=t,lit=litSet(edges,counts);
 if(lit.size!==islands.length)return '';
 const X=Math.max(...islands.map(p=>p.x)),Y=Math.max(...islands.map(p=>p.y));
 const dx=Math.min(540,822/X),dy=Math.min(360,495/Y),r=Math.min(99,dx*.32,dy*.31);
 const points=islands.map(({x,y})=>[500+(x-X/2)*dx,364+(y-Y/2)*dy]);
 const d=degrees(islands,edges,counts),model={...t,preview:true,quiz:null,last:null,hint:null};
 // litSet の巡回順に太陽から光を送り、同じ島に二度届いても最初の点灯を保つ。
 const order=[...lit],arrival=[0],step=Math.min(270,900/counts.filter(Boolean).length);
 let spans='',index=0;
 for(const from of order)edges.forEach((e,i)=>{
  if(!counts[i]||e.a!==from&&e.b!==from)return;
  const to=e.a===from?e.b:e.a;
  if(order.indexOf(to)<order.indexOf(from))return;
  const [x,y]=points[from],[u,v]=points[to],start=index++*step;
  arrival[to]??=Math.round(start+step);
  const id='hashi-span'+i,style=`style="--delay:${Math.round(start)}ms;--duration:${Math.round(step)}ms"`;
  const trace=(offset,color,w)=>line(`M${x+e.axis*offset} ${y+(1-e.axis)*offset}L${u+e.axis*offset} ${v+(1-e.axis)*offset}`,
   color,w,'class="bridgeStroke" pathLength="1"');
  const mask=`<mask id="${id}" maskUnits="userSpaceOnUse" x="${Math.min(x,u)-42}" y="${Math.min(y,v)-42}"
   width="${Math.abs(u-x)+84}" height="${Math.abs(v-y)+84}">${trace(0,'white',84)}</mask>`;
  const planks=group('',bridge(model,e,i,true,points,r),`mask="url(#${id})"`);
  const shine=counts[i]===1?trace(0,'#ffffad',8):trace(-19,'#ffffad',8)+trace(19,'#ffffad',8);
  spans+=group('bridgePen',mask+planks+group('bridgeRay bridgeGlow',shine),style)
 });
 const lights=islands.map((p,i)=>{
  const delay=`style="--delay:${arrival[i]}ms"`;
  const halo=at(...points[i],group('bridgeRay bridgeGlow',dot(0,0,117,'#fff58892'),delay),r/86);
  return (i?island(model,i,0,false,points,r):'')+halo+group('bridgeLamp',island(model,i,d[i],true,points,r),delay)
 }).join('');
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+defs()+frame(spans+lights))
}
registerType('hashi',{
 title:'はしを かける',name:'橋を架ける',field:'#66d9e8',bar:'#158da9',background,preview,spec,generate,draw,bridge:hashiBridge,answer,
 action:a=>{if(!a.startsWith('hashi-'))return false;const [,k,i]=a.split('-');answer(k,+i);return true},
 hint:(t,i)=>i,describe:t=>({part:'shape',kind:'crown',number:sum(t.solution),colors:t.solution.flatMap(v=>Array(v).fill(v===1?3:5)),color:t.color})
});
