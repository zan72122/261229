import {registerType,legacyLevel,seq,range,pick,shuffle,repeat,g,box,dot,line,words,clockFace,
 group,keyCap,action,locked,q,state,nextMove,wrong,win} from '../core.js';

const modes=['motion','after','after','after','between','between','before','after','after','compare',
 'after','sum','before','remaining','between','shift','before','split','arc','noon'];
const spec=(lv,st)=>({lv,st,mode:modes[lv-1],legacy:legacyLevel(lv)});
const wrap=m=>(m+720)%720,span=(a,b)=>wrap(b-a);
const dial=m=>clockFace(Math.floor(wrap(m)/60)||12,null,m%60);
const mins=n=>n+([2,5,7,9].includes(n%10)?'ふん':'ぷん');
const when=m=>(Math.floor(m/60)%12||12)+'じ'+(m%60?' '+mins(m%60):'');
const time=n=>n%60?mins(n):n/60+'じかん';
const hours=[2,5,7];
// 時刻は正午で折り返さず保持し、表示と回答カードだけを12時間制に変換。
export function solve(t){
 const {mode,start,end,delta,shift,second,mid,lv}=t;
 if(mode==='after')return [wrap(start+delta)];
 if(mode==='before')return [wrap(end-delta)];
 if(mode==='compare'||mode==='motion'){
  const a=span(start,end),b=span(...second);
  return a===b?[]:[(a>b)!==t.less?0:1]
 }
 if(mode==='split')return [60-start%60,end%60,span(start,end)];
 if(mode==='sum')return [span(start,mid)+span(mid,end)];
 if(mode==='shift')return [span(start+shift,end+shift)];
 if(mode==='noon')return [span(start+shift,t.lateEnd)];
 if(mode==='arc')return [t.arc/6];
 return [span(start,end)/(lv===5?60:1)]
}
function valid(t){
 const {lv,start:a,end:b,delta:d,mid,second,shift}=t;
 const across=Math.floor(b/60)>Math.floor(a/60),noon=a<720&&b>720;
 if(!Number.isInteger(d)||d<=0||d>=720||b-a!==d||span(a,b)!==d)return false;
 if(noon!==[9,20].includes(lv))return false;
 if(hours.includes(lv))return !(a%60||b%60);
 switch(lv){
  case 1:case 10:return second[1]>second[0]&&second[1]<720&&second[1]-second[0]!==d;
  case 3:return !across&&d===30;
  case 4:return across&&b%60>0;
  case 6:return !(a%30||b%30)&&d%60===30;
  case 8:return !(a%15||b%15)&&d%30===15;
  case 11:return !(a%5||b%5)&&d%15!==0;
  case 12:return mid>a&&mid<b;
  case 13:case 15:return !!(d%5);
  case 14:return b>a&&b<720;
  case 16:return shift>0&&span(a+shift,b+shift)===d;
  case 17:return b%60<d%60&&across;
  case 18:return across&&a%60>0&&b%60>0&&d===60-a%60+b%60;
  case 19:return d<60&&t.arc===6*d;
  case 20:return a+shift<720&&t.lateEnd===b+shift&&span(a+shift,t.lateEnd)===d
 }
 return true
}
function candidate({mode,lv,st},safe){
 const draw=a=>safe?a[0]:pick(a),int=(lo,hi)=>draw(range(lo,hi));
 let start=int(1,5)*60,delta,second,mid,shift=0;
 const less=lv===1&&pick([true,false]);
 switch(lv){
  case 1:case 10:{
   const gap=[25,20,15,10,5][st-1],low=5*int(1,4)+(lv===10?30*st:0);
   const [a,b]=shuffle([low,low+gap]),next=lv===1?start:420+5*int(1,5);
   delta=a;second=[next,next+b];break
  }
  case 2:case 5:case 7:delta=60*int(1,st+1);break;
  case 3:delta=30;start+=5*int(0,st);break;
  case 4:start+=45;delta=30+60*int(0,st-1);break;
  case 6:start+=draw([0,30]);delta=30+60*int(0,st);break;
  case 8:start+=15*int(0,3);delta=15+30*int(0,st);break;
  case 9:start=720-15*int(1,st+1);delta=720-start+15*int(1,st+1);break;
  case 11:start+=5*int(0,11);delta=15*int(0,st)+draw([5,10]);break;
  case 12:mid=start+5*int(2,3*st+2);delta=mid-start+5*int(2,3*st+2);break;
  case 13:case 15:start+=int(1,59);delta=5*int(1,st*5)+int(1,4);break;
  case 14:start+=5*int(1,11);delta=5*int(2,3*st+4);break;
  case 16:start+=5*int(0,11);delta=5*int(3,5*st+3);shift=5*int(1,st*2);break;
  case 17:start+=int(35,53);delta=60*int(0,st-1)+int(26,49);break;
  case 18:start+=int(22,56);delta=60-start%60+int(4,st*10);break;
  case 19:start+=5*int(0,11);delta=5*int(1,6+st);break;
  case 20:shift=5*int(1,st*2);start=720-60*int(2,st+1)-5*int(1,6);
   delta=720-start+5*int(4,st*4+4);break
 }
 const end=start+delta;
 const t={lv,st,mode,start,delta,end,second,mid,shift,less,lateEnd:end+shift,arc:delta*6,stage:0,color:pick(range(0,5))};
 if(!valid(t))return;
 const solutions=solve(t),clock=mode==='after'||mode==='before';
 if(!solutions.length)return;
 t.cards=solutions.map(v=>{
  if(second)return [0,1];
  const tick=lv===5?1:hours.includes(lv)?60:[3,6].includes(lv)?30:lv===4?15:lv<=9?15:[13,15,17,18].includes(lv)?1:5;
  const near=shuffle([tick,-tick,2*tick,-2*tick]).concat([3*tick,-3*tick,60,-60]);
  if(lv===20)near.unshift(shift);
  if(lv===17)near.unshift(-60);
  const choices=[v];
  for(const d of near){
   if(choices.length>=2+Math.floor(st/2))break;
   const value=clock?wrap(v+d):v+d;
   if((clock||value>0)&&(lv!==19||value<60)&&!choices.includes(value))choices.push(value)
  }
  return shuffle(choices)
 });
 t.answers=t.cards.map((a,i)=>a.indexOf(solutions[i]));
 if(t.cards.some((a,i)=>a.length<2||a.filter(v=>v===solutions[i]).length!==1))return;
 return t
}
function generate(cfg){
 for(let i=0;i<=10;i++){
  const t=candidate(cfg,i===10);
  if(t)return t
 }
 throw Error('じかんの条件を確認できません')
}

const violet='#63389d',orange='#fb8c00',gold='#ffb300';
function arc(start,delta,r,moving=false){
 const length=2*Math.PI*r*delta/60;
 return g(0,0,dot(0,0,r,'none','#ffdca6',12)+
  dot(0,0,r,'none',orange,13,'stroke-dasharray="'+length+' '+(7*r)+'"'+
   (moving?' class="elapsedArc" data-length="'+length+'"':''))+
  dot(r,0,8,'white',orange,4),1,start*6-90)
}
// 長針の弧と短針の弧を分け、一周以上の量も読み取れるようにする。
function face(x,y,m,s,delta=0){
 const h=Math.floor(delta/60),rem=delta%60;
 return g(x,y,dial(m)+(rem?arc(m,rem,202):'')+(h?g(0,0,arc(0,h*5,rem?226:202),1,m*.5):''),s)
}
function motion(start,end){
 const d=end-start;
 return arc(start,d,168,true)+dot(0,0,150,'white','#5d4037',7)+
  repeat(60,i=>g(0,0,dot(0,-135,i%5?2:5,i%5?'#c8b5a2':'#664439'),1,i*6))+
  line('M0 0V-69','#d62b2d',16,'class="elapsedHand" data-from="'+start*.5+'" data-to="'+end*.5+'" transform="rotate('+end*.5+')"')+
  line('M0 0V-120','#2687da',10,'class="elapsedHand" data-from="'+start*6+'" data-to="'+end*6+'" transform="rotate('+end*6+')"')+
  dot(0,0,12,gold,'#5d4037',4)
}
function afterDraw(){
 for(const node of document.querySelectorAll('.elapsedHand:not([data-seen]),.elapsedArc:not([data-seen])')){
  node.dataset.seen=1;
  const {length,from,to}=node.dataset;
  const frames=length?[{strokeDashoffset:length},{strokeDashoffset:0}]:[{transform:'rotate('+from+'deg)'},{transform:'rotate('+to+'deg)'}];
  node.style.transformOrigin='0px 0px';
  node.animate(frames,{duration:1750,easing:'ease-in-out'})
 }
}
function badge(x,y,txt,w=238){
 return g(x,y,box(-w/2,-39,w,78,39,'#fff3e0',orange,4)+words(0,0,txt,Math.min(34,(w-26)/txt.length),'#a34a09'))
}
function title(t){
 const {mode,stage,shift,lv}=t;
 return ({motion:t.less?'すすみが すくないのは？':'たくさん すすんだのは？',
  compare:'ながく かかったのは？',after:'すすむと なんじ？',before:'はじめは なんじ？',
  sum:'ふたつ あわせて なんぷん？',remaining:'つぎの よていまで あと なんぷん？',
  shift:'はじめと おわりを '+mins(shift)+' おくらせると なんぷん かかる？',
  noon:'どちらも '+mins(shift)+' おくれたよ。なんぷん かかった？',
  split:['つぎの ちょうどまで なんぷん？','そこから おわりまで なんぷん？','あわせて なんぷん？'][stage],
  arc:'いろの ついた ところは なんぷん？'})[mode]||(lv===5?'なんじかん たった？':'なんぷん たった？')
}
function draw(t){
 const {lv,st,mode,start,end,delta,second,mid,lateEnd,cards,stage}=t;
 const opts=cards[stage],clock=mode==='after'||mode==='before',text=title(t);
 let art=words(590,108,text,Math.min(36,1080/text.length),violet);
 if(second){
  art+=[[start,end],second].map(([a,b],i)=>{
   const x=310+560*i;
   return g(x,358,box(-260,-192,520,386,38,'#ffffffab')+(lv===1?motion(a,b):
    face(-132,0,a,.53,b-a)+words(0,0,'→',41,violet)+face(132,0,b,.53)))
  }).join('')
 }else if(clock){
  const before=mode==='before',x=before?837:343;
  art+=face(x,345,before?end:start,.81,before?0:delta)+
   words(590,350,'→',68,violet)+badge(1180-x,321,time(delta),276)+
   words(1180-x,412,before?'かかった':'すすむ',33,violet);
  if(lv===9)art+=words(x,143,'ごぜん',24,violet);
  if(lv===13||lv===17)art+=words(x,525,when(end),26,violet)
 }else if(mode==='arc'){
  art+=face(590,377,start,1,delta)
 }else if(mode==='sum'||mode==='split'){
  const m=mid??start+60-start%60;
  art+=[start,m,end].map((v,i)=>face(222+368*i,367,v,.69,i===0?m-start:i===1?end-m:0)).join('')+
   [m-start,end-m].map((v,i)=>words(406+368*i,375,'→',48,violet)+
    badge(406+368*i,537,mode==='sum'||stage>i?mins(v):'？',189)).join('')
 }else{
  const noon=lv===20;
  const labels=noon?['よていの はじめ（ごぜん）','ほんとうの おわり（ごご）']:
   lv===14?['いま','つぎの よてい']:lv===16?['もとの はじめ','もとの おわり']:['はじめ','おわり'];
  art+=face(306,360,start,.84,noon?0:delta)+face(874,360,noon?lateEnd:end,.84)+words(590,360,'→',66,violet);
  art+=labels.map((s,i)=>words(306+568*i,574,s,27,violet)).join('');
  if((st<3||t.errors)&&[14,15,20].includes(lv))art+=words(590,473,when(start)+' → '+when(noon?lateEnd:end),22,violet)
 }
 return art+opts.map((v,i)=>{
  const txt=clock?when(v):second?['Ａ','Ｂ'][i]:lv===5?time(60*v):mins(v);
  const fine=lv===13||lv===17;
  const inside=clock?g(0,fine?-17:0,dial(v),fine?.43:.49)+(fine?words(0,83,txt,24,violet):''):words(0,0,txt,Math.min(41,207/txt.length),violet);
  const x=590+(i-(opts.length-1)/2)*(second?560:267);
  return action('elapsed-pick-'+i,group(t.hint===i?'zuRetry':'',keyCap(x,clock?674:693,236,clock?213:113,inside,
   false,locked&&i===t.answers[stage]?'#ffeaa0':'white',gold)),txt)
 }).join('')
}
function answer(i){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(i!==q.answers[q.stage])return wrong(i);
 if(q.stage===q.answers.length-1)return win();
 q.stage++;nextMove()
}
function preview(){return face(0,190,190,.81,35)+badge(0,367,'35ふん')}
function bridge(t){
 if(!Number.isFinite(t?.start)||!Number.isFinite(t.end))return '';
 const {mode,second,shift}=t;
 let {start,end}=t;
 if(second){
  const picked=t.cards?.[0]?.[t.answers?.[0]];
  if(picked===1&&Array.isArray(second))[start,end]=second
 }else if(mode==='shift'||mode==='noon'){
  start+=shift;end=mode==='noon'?t.lateEnd:end+shift
 }
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return '';
 const delta=end-start,clock=mode==='before'||mode==='after',split=mode==='sum'||mode==='split';
 const x=clock?343:split?222:306,y=clock?345:split?367:360,k=clock?.81:split?.69:.84;
 // clockFace の数字のパスだけを外す。後の時計の針は、経過分だけ戻した角度から進める。
 const face=m=>dial(m).replace(/<path [^>]*stroke="#3d3340"[^>]*\/>/g,'');
 const hands=group('bridgeElapsed',face(end),`style="--back:${-6*delta}deg;--hour:${-.5*delta}deg"`);
 const gap=1180-2*(x+188*k),n=Math.round(gap/34);
 const light=repeat(n,i=>{
  const u=(i+1)/(n+1),r=8+6*Math.sin(u*Math.PI);
  const bead=dot(0,0,r,'#ffda40',orange,2.5)+dot(-r*.26,-r*.3,r*.32,'white');
  return g(590+(u-.5)*gap,y-28*Math.sin(u*Math.PI),group('bridgePop',bead,
   `style="--delay:${Math.round(80+790*i/(n-1))}ms"`))
 });
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+g(x,y,face(start),k)+light+g(1180-x,y,hands,k))
}
registerType('elapsed',{
 title:'じかんの たび',name:'時間の旅',field:'#f3e8fb',bar:violet,preview,spec,generate,draw,bridge,afterDraw,answer,
 action:a=>{if(!a.startsWith('elapsed-pick-'))return false;answer(+a.split('-')[2]);return true},
 hint:(t,i)=>i,describe:t=>({part:'gem',number:t.delta,color:t.color})
});
