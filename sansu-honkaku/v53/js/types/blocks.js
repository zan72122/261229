import {
  $, seq, repeat, pick, shuffle, g, path, oval, dot, box, group, mirror, line, sky, ink, sun, phase, spark,
  modules, registerType, q, locked, timers, save, wrong, tone, CX, HEADER, action, count,
  drawPuzzle, sessionParts, words, keyCap, gridPoint, zukeiTable, blockColors,
  blockWidth, showAgain, pieceLight, shapeFeedback, shapeIdle, win, firstAnswer, touchSave, runIdle, gemPart
} from '../core.js';

// 各段階での面積、回転数、記憶時間。後半はペントミノも混ぜる。
const stages=zukeiTable([
 ['model',     {area:8, turns:0}],
 ['shadow',    {area:12,turns:0}],
 ['paint',     {area:[12,12,16,16,16],turns:[1,2,2,3,4]}],
 ['rule',      {area:16,turns:[1,2,3,4,6]}],
 ['recall',    {area:[16,16,16,20,20],turns:[1,2,2,3,4],ms:[10000,9000,8000,7000,6000]}],
 ['paintrule', {area:20,turns:[2,3,3,4,5]}],
 ['shadow',    {area:[20,20,24,24,24],turns:[3,3,4,5,6]}],
 ['recall',    {area:24,turns:[2,3,3,4,5],ms:[8000,7000,6000,5000,4500]}],
 ['rule',      {area:[24,24,28,28,28],turns:[3,4,4,5,6]}],
 ['compound',  {area:28,turns:[4,4,5,6,7],ms:[9000,8000,7000,6000,5000]}],
 ...['rowColors','symmetry','turnRecall','outline','twoPlans','turnPlan','source','either','above','minimum'].map((mode,i)=>
  [mode,{area:[29,30,30,34,35,35,39,40,44,45][i],turns:[4,5,6,7,8],
   ...(mode==='turnRecall'?{ms:[9500,8500,7500,6500,5500]}:{})}])
]);
function blockSpec(lv,st){
 return {...stages(lv,st),format:'blocks'}
}

// 同じ文字が1ピース。点はシルエットの外。候補の作成手順は work_v8/layouts.py。
const layouts={
 8: ['.A/.A/BA/BA/BB', 'AB./ABB/AAB', '.A./.A./.AA/.B./BBB', '.A../AABB/ABB.', '.A./.A./AAB/.BB/.B.', '..A./BAAA/BBB.'],
 12: ['..A../.AA../.ABCC/BBBCC', '.AA../AABCC/BBBCC', '.AA/.A./BAC/BCC/BBC', 'AA./.A./BAC/BBC/BCC', '.A../.AA./BBAC/.BCC/.BC.', '.AB./.AB./AABB/CCCC'],
 16: ['..A./.AAB/CDAB/CDDB/CCDB', '..A../..A../..A../.BACC/BBDCC/BDDD.', '..A.../.BAA../BBACCC/BDDDDC', '..A../..AA./.BCA./BBCCC/BDDDD', '..A../..A../..AA./.BBBB/.CCD./CCDDD', '.AA../AABB./CCDBB/CCDDD'],
 20: ['..AA./.AAB./CCBBB/CCDDD/EEEED', '..AA.B/CDAABB/CDDEEB/CCD.EE', '..A../..A../.AA../.BCD./BBCDD/.BCCD/EEEE.', '...A../.BBAA./.CBBA./.CCCDD/EEEEDD', '..A../..A../.BAA./CBBDD/CCBDD/CEEEE', '..AAA../.BCCA../BBBCCDD/EEEEDD.'],
 24: ['..A../..A../.BAC./BBACC/BDDEC/FDDEE/FFFE.', '...A.../...A.../..BAA../CCBBDD./.CCBDEE/FFFFDEE', '...A../..AA../.BACC./BBBCCD/.EEDDD/EEFFFF', '..A../..A../.AAB./CCCBB/.CDDB/EEEDD/EFFFF', '..A.../..A.../.BAA../.BBCC./.DBECC/.DEEE./DDFFFF', '..AA./BBAA./.BBC./DDECC/DEEEC/DFFFF'],
 28: ['...A../...A../...A../.BBAC./DDBBCC/DDEEEC/.FEG../FFFGGG', '...A.../...AB../..AAB../.CCDB../CCDDBE./.FDGGE./FFFGGEE', '..AAA./..AB../CCBBD./CEEBDD/CEEFFD/GGGGFF', '..A.../..A.../..AA../.BBC../.BBCCC/DDDDE./.FGGEE/FFFGGE', '..A.../..AA../.BCAD./.BCDDD/BBCEE./FFCEEG/.FFGGG', '...A.../...A.../.BBAA../BBCCCDD/.EEECDD/..EFF../GGGGFF.'],
 29: ['..AAA./.BAC../BBDCC./BDDDCE/FGGGGE/FFFFEE', '...A.../..BAA../.BBBAC./DDBCCCE/DDFFFEE/GGGGFE.', '..AAAB../..CCABB./DDCCEEBB/.DDEEF../GGGGFFF.', '..A../.AA../.ABB./.BBC./DECCC/DEEEF/DGGFF/DGGFF', '...AAA../..BBA.../CBBDDEEF/CCCDDEFF/GGGGEEF.', '..AA../.BAAC./.BBCCD/EBFCGD/EFFFGD/EEFGGD'],
 30: ['...AA.../..BAA.../.BBCCDE./..BCFDE./.GGCFDE./GGFFFDEE', '.AAA./..BA./CCBBB/DCEBF/DCEEF/DGGEF/DGGFF', '...AAB../.CAABB../.CCCDBEE/FFFCDDEE/FGGGGDD.', '...AAA../.BBCCA../.BBDCCE./FFFDCGEE/FDDDGGGE', '..A../.AAA./.BCA./.BCC./DBBCE/DFFEE/DFFEG/DGGGG', '..A.../..AA../.BBAA./CCBBD./CCEDDF/EEEGDF/EGGGFF'],
 34: ['...A.../...A.../...AA../.BBCCD./.BBCDDE/.FCCGDE/FFHHGGE/.FFHHGE', '...A..../...A..../..BAAC../..BBBCC./..DDBC../.EEDDFF./.EEGFF../GGGGHHHH', '..AABB../.CAABDE./CCFBBDEE/CGFFFDDE/GGGFHHHH', '..AAAA./..BCC../DBBCCE./DDBFEEE/GDFFHHE/GGGFFHH', '..AA../..A.../..AB../.CBBDD/CCCBDE/FGCDDE/FGGHHE/FFGHHE', '...A.../..AA.../.BACCD./BBBCCDD/.BEFFDG/EEEFFFG/.HHHHGG'],
 35: ['.AAA./..AB./CDDBB/CCDDB/ECCFF/EGHHF/EGGHF/EGGHH', '.AAAA../.BBCCD./.BBCDD./EFCCGDH/EFFGGGH/EEFFGHH', '.AAB../..ABB./CCADB./CEADDD/CEEEFD/GGEFFF/GGHHHH', '..ABBB../.CAABBDE/CCCADDDE/FCGGDHHE/FFFGGHHE', '..ABBBB./.AAACCD./EEAFCCDD/GEEFFFHD/GGGGFHHH', '..AA../...A../.BBA../BBCDD./CCCEDD/CFFEEE/GGFFHH/GGFHHH'],
 39: ['...A..../...AA.../...AAB../.CCCBBB./..CDDB../EEFFDDG./EHHFFDGG/EHHIIIIG', '..AA../..A.../..AB../.CABB./DCCCBE/DFFCEE/DDFGGE/HHFFGG/HHIIII', '...A..../...AA.../...AB.../.CCBBDD./CCBBEEDD/..FFEGD./HHFFEGGG/.HHIIIIG', '...AB../..AABB./.CADEB./CCCDEEE/FCGDHHE/FFGDHHI/FGGGIII', '..AA.../..BAA../CBBBDD./CEBDDFF/CEEEGFF/CEHIGGG/HHHIIIG', '...A.../...A.../.BAAC../.BBCCD./BBCCEDD/FGGEEED/FFGGEHH/FIIIIHH'],
 40: ['...AAA.../..BCAD.../.BBCDDDE./BBCCFDEEE/GGGGFFHHE/GIIIIFHH.', '...AAB.../...ABBB../.CAADDBE./CCCFFDDEG/.CFFHHEEG/IIIIHHGGG', '....A.../....A.../...BAA../..CBBB../.CCDDB../.CDDEFF./GGGGEFFF/GHHHEEE./..HIIII.', '....A.../....A.../...AAB../.CCDBBB./.CDDEBF./CCGDEEFF/GGGEEHHF/GIIIIHH.', '...AAB.../..AABBB../.CCCCDDE./FFFFCDEEE/.GGHDDIEI/.GGHHHIII', '...A..../..BAAA../..BCCA../DDBCEEEE/DDBCEFGG/.HIIFFFG/HHHIIFGG'],
 44: ['....A.../...AA.../..BACC../.BBBCDE./FFBCCDEE/FFGDDDHE/.GGGHHHI/JJJJHIII', '...A..../...AA.../..BCAC../.BBCCCD./EEBBDDDF/.EEGHHDF/IGGGHJJF/IIIHHJJF', '...AA..../..AABBB../...CBD.../.ECCCDDDF/EEGCHHDIF/EEGJJHIIF/.GGJJHHIF', '.AABBBB/..AACC./.DDCCEE/DDFCGEE/FFFHGGG/FIHHHGJ/IIIHJJJ', '.AABBBCC/..AABCC./DDEEBFGG/DHHEFFFG/DHHEEFIG/JJJJIIIG', '....A..../....A..../..BAAC.../.BBBCCDD./EEFCCDDGG/EEFFFFGGG/..HIIJJ../HHHIIIJJ.'],
 45: ['....AA.../..BAACD../.BBBCCDD./EEBFGCCDD/.EFFGGG../HEFIGIJJ./HHHIIIJJ.', '....A..../...BAA.../..BBAAC../...BCCC../..DDEEFF./.DDGGEFF./..GGEEH../..GIHHH../IIIIHJJJJ', '.ABBCCC./AAABDDC./EAFBBDDG/EHFFFIIG/EHHJFIIG/EEHJJJJG', '...AAA.../...BAC.../.BBBDCCC./.BEDDDFC./GGEHDIFFF/.GEHHIIII/.GEEHJJJJ', '.AAA../..ABB./.CABB./.CCDDE/CCDDEE/FFDGEH/IFGGGH/IFFGHH/IIJJJJ', '....A.../...AA.../..BACC../.BBBCDE./FFBCCDEE/GFHHDDIE/GFFHHIII/GGGHJJJJ'],
};

const blockHeight=cells=>1+Math.max(...cells.map(([,y])=>y));
function turnCells(cells,turns=1){
 for(let i=0;i<turns;i++){
  const last=blockHeight(cells)-1;
  cells=cells.map(([x,y])=>[last-y,x])
 }
 return cells
}

// 最初の空きセルを覆う置き方だけを試し、置く順番や対称な回転を重複して数えない。
// マスクは探索中だけ BigInt にする。保存データには整数の座標だけを残す。
export function countSolutions(t,limit=3){
 const {n,pattern,parts}=t,byCell=new Map();
 const bit=i=>1n<<BigInt(i);
 let full=0n;
 pattern.forEach((v,i)=>{if(v>=0)full|=bit(i)});
 parts.forEach((p,i)=>{
  let a=p.cells;
  const seen=new Set();
  for(let turn=0;turn<4;turn++,a=turnCells(a)){
   const w=blockWidth(a),h=blockHeight(a);
   const base=a.reduce((m,[x,y])=>m|bit(y*n+x),0n);
   if(seen.has(base))continue;
   seen.add(base);
   for(let r=0;r<=n-h;r++)for(let c=0;c<=n-w;c++){
    const mask=base<<BigInt(r*n+c);
    if((mask&full)!==mask)continue;
    const first=mask&-mask;
    if(!byCell.has(first))byCell.set(first,[]);
    byCell.get(first).push({piece:1<<i,mask})
   }
  }
 });
 function solve(empty,left){
  if(!empty)return left?0:1;
  let total=0;
  for(const {piece,mask} of byCell.get(empty&-empty)||[]){
   if((left&piece)&&(empty&mask)===mask)total+=solve(empty^mask,left^piece);
   if(total>=limit)return limit
  }
  return total
 }
 return solve(full,(1<<parts.length)-1)
}
function makeBlocks(cfg,src){
 const {mode,area,ms,st,lv}=cfg,bank=layouts[area];
 const used=[src,...sessionParts()].map(p=>p?.layout);
 const ids=shuffle(seq(bank.length,i=>i)).sort((a,b)=>Number(used.includes(a))-Number(used.includes(b)));
 let fallback;
 for(const layout of ids){
  const rows=bank[layout].split('/'),cols=rows[0].length,n=Math.max(cols,rows.length);
  const cellSize=Math.min(106,436/n);
  const grid={x:CX-cols*cellSize/2,y:417-rows.length*cellSize/2,cellSize,cols,rows:rows.length};
  const groups={},pattern=Array(n*n).fill(-1),answer=[],mirror=pick([true,false]);
  rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
   if(ch!=='.')(groups[ch]??=[]).push([mirror?cols-x-1:x,y])
  }));
  const colors=shuffle(seq(blockColors.length,i=>i));
  if(colors[0]===src?.colors?.[0])colors.push(colors.shift());
  const pieces=Object.values(groups),order=shuffle(seq(pieces.length,i=>i));
  if(order.join()===src?.order)order.push(order.shift());
  let turns=cfg.turns;
  const parts=order.map((id,index)=>{
   const cells=pieces[id],c=colors[id%colors.length],pieceId=blockColors[c][0]+'-'+id;
   for(const [x,y] of cells)pattern[y*n+x]=c;
   const anchorCol=Math.min(...cells.map(p=>p[0])),anchorRow=Math.min(...cells.map(p=>p[1]));
   const local=cells.map(([x,y])=>[x-anchorCol,y-anchorRow]);
   const rotate=turns>0&&(blockWidth(local)!==2||blockHeight(local)!==2);
   const rotation=rotate?(lv>10?pick([1,3]):1):0;
   if(rotate)turns--;
   answer.push({index,id,pieceId,anchorCol,anchorRow,rotation,cells});
   return {id,pieceId,c,cells:turnCells(local,4-rotation),rotation:0,placed:null}
  });
  const memory=!!ms;
  const board={format:'blocks',kind:'house',mode,n,grid,layout,parts,answer,pattern,selected:null,
   spin:lv>=3,memory,ms,phase:memory?'present':'answer',contrast:1-st*.06,
   colored:memory||['paint','paintrule','rowColors','twoPlans','turnPlan','source','above'].includes(mode)};
  board.solutions=countSolutions(board);
  if(board.solutions===1)return board;
  if(board.solutions===2)fallback=board
 }
 if(fallback)return fallback;
 throw Error('解が1～2通りのブロック候補がありません')
}
function resumeBlocks(t){
 if(t.insight)return;
 if(t.spin!=null)return;
 // 旧版の断片は新しい盤には置けない。中断した1問に限り旧盤を控え、
 // 同じ段階の新しい盤で配置済みの割合を引き継ぐ。移行だけでは正解にしない。
 const board=makeBlocks(blockSpec(t.level,t.st));
 const placed=t.parts.filter(p=>p.placed).length;
 if(placed){
  board.previousBoard={...t};
  const n=Math.max(1,Math.min(board.parts.length-1,Math.round(placed*board.parts.length/t.parts.length)));
  for(const a of board.answer.slice(0,n)){
   const p=board.parts[a.index];
   p.cells=turnCells(p.cells,a.rotation);p.rotation=a.rotation;
   p.placed={c:a.anchorCol,r:a.anchorRow}
  }
 }
 Object.assign(t,board,{hint:null})
}
function houseIdle(){
 if(q.memory&&q.phase==='present'){
  timers.idle=setTimeout(()=>{q.phase='answer';save();drawPuzzle();shapeIdle()},q.ms)
 }else shapeIdle()
}

function blockRack(i){
 const s=q.grid.cellSize,side=i%2,index=Math.floor(i/2);
 const count=Math.floor((q.parts.length+1-side)/2),cols=count>3?2:1,rows=Math.ceil(count/cols);
 const [x,y]=gridPoint(index,count,cols,side?1000:180,431,166,Math.min(316,710/rows));
 const cells=q.parts[i].cells,w=blockWidth(cells),h=blockHeight(cells);
 const k=Math.min(1,(cols===1?278:139)/(w*s),Math.min(274,710/rows-30)/(h*s));
 return {x:x-w*s*k/2,y:y-h*s*k/2,k}
}

function houseGrid(t,guide){
 const {x,y,cellSize:s}=t.grid,n=t.n;
 const shown=t.mode==='model'||t.phase==='present'||t.colored&&!t.memory;
 const cells=t.pattern.flatMap((v,i)=>v<0?[]:[[i%n,Math.floor(i/n),v]]);
 // 盤の外には入力マスも背景色も描かない。輪郭は隣接するマスの辺を除いて描く。
 const has=(c,r)=>c>=0&&c<n&&r>=0&&t.pattern[r*n+c]>=0;
 const rim=cells.map(([c,r])=>
  (!has(c,r-1)?`M${c} ${r}h1`:'')+(!has(c+1,r)?`M${c+1} ${r}v1`:'')+
  (!has(c,r+1)?`M${c} ${r+1}h1`:'')+(!has(c-1,r)?`M${c} ${r}v1`:'')).join('');
 let art=g(0,0,line(rim,'#9b5727',20/s)+line(rim,'#ffe35f',15/s),s,0,'class="blockSilhouette"');
 art+=cells.map(([c,r,color])=>{
  const fill=shown?blockColors[color][2]:'#26334b';
  return g(c*s,r*s,box(0,0,s,s,0,'#26334b')+
   box(1,1,s-2,s-2,4,fill,'#ffffff32',1,`fill-opacity="${t.contrast}"`),1,0,
   t.phase==='answer'?`class="cell" data-act="cell-${c}-${r}" data-col="${c}" data-row="${r}"`:'')
 }).join('');
 if(guide?.cells){
  const color=t.errors>=2?blockColors[t.parts[guide.index].c][2]:'#ffed88';
  art+=group('pulse',guide.cells.map(([c,r])=>box(c*s+4,r*s+4,s-8,s-8,6,color,'#fffad4',4)).join(''),'pointer-events="none"')
 }
 return g(x,y,art)
}
const occupied=(p,c,r)=>p.placed&&p.cells.some(([dx,dy])=>p.placed.c+dx===c&&p.placed.r+dy===r);
function canPlaceBlock(i,c,r){
 const piece=q.parts[i];
 return piece.cells.every(([dx,dy])=>{
  const x=c+dx,y=r+dy;
  if(x<0||y<0||x>=q.n||y>=q.n)return false;
  const color=q.pattern[y*q.n+x];
  return color>=0&&(!q.colored||piece.c===color)&&!q.parts.some((p,j)=>i!==j&&occupied(p,x,y))
 })
}
function blockGuide(t){
 if(t.hint==null)return null;
 const lift=t.answer.find(a=>t.parts[a.index].placed&&!a.cells.every(([x,y])=>occupied(t.parts[a.index],x,y)));
 if(lift)return {index:lift.index,lift:true};
 const free=t.answer.filter(a=>!t.parts[a.index].placed);
 const a=free.find(a=>a.index===(t.selected??t.hint))||free[0];
 if(!a)return null;
 const p=t.parts[a.index];
 return {...a,rotate:!a.cells.every(([x,y])=>p.cells.some(([u,v])=>x===u+a.anchorCol&&y===v+a.anchorRow))}
}
function blockPos(i){
 const p=q.parts[i],{x,y,cellSize:s}=q.grid;
 return p.placed?{x:x+p.placed.c*s,y:y+p.placed.r*s}:blockRack(i)
}
function blockDrag(i,pt,from){
 const pos=blockPos(i),grid=q.grid,s=grid.cellSize;
 const k=pos.k||1,x=pt.x-(from.x-pos.x)/k,y=pt.y-(from.y-pos.y)/k;
 const c=Math.round((x-grid.x)/s),r=Math.round((y-grid.y)/s);
 const outside=pt.x<grid.x-35||pt.x>grid.x+grid.cols*s+35||pt.y<grid.y-35||pt.y>grid.y+grid.rows*s+35;
 return {x,y,c,r,outside,fits:canPlaceBlock(i,c,r)}
}
function blockDragPreview(i,pt,from){
 const target=blockDrag(i,pt,from);
 const {x,y,cellSize:s}=q.grid;
 $('#snap').innerHTML=target.fits?q.parts[i].cells.map(([dx,dy])=>
  box(x+(target.c+dx)*s+4,y+(target.r+dy)*s+4,s-8,s-8,6,'#edd769','#fff6ae',5)).join(''):'';
 return target
}
function putBlock(i,c,r){
 q.parts[i].placed={c,r};q.selected=q.hint=null;
 if(q.parts.every(p=>p.placed))return win();
 tone(659);save();drawPuzzle()
}
function dropBlock(i,pt,moved,from){
 const p=q.parts[i];
 if(moved){
  const target=blockDrag(i,pt,from);
  if(target.fits)return putBlock(i,target.c,target.r);
  q.selected=p.placed?null:i;
  if(!target.outside)return wrong(i)
 }
 if(p.placed){p.placed=null;q.selected=i}
 else if(!moved)q.selected=q.selected===i?null:i;
 save();drawPuzzle()
}
function blockAction(act){
 if(act==='again'&&q.memory){showAgain();return true}
 const i=q.selected;
 if(i==null)return act.startsWith('cell-');
 const p=q.parts[i];
 if(act==='rotate'&&q.spin){
  p.cells=turnCells(p.cells);p.rotation=(p.rotation+1)%4;tone(587,0,.13,.05)
 }else if(act.startsWith('cell-')){
  const [,c,r]=act.split('-').map(Number);
  // 左上のアンカーを優先し、端では指先のマスを含む最寄りの位置に吸着。
  const offsets=[[0,0],...p.cells].sort(([x,y],[u,v])=>x*x+y*y-u*u-v*v);
  for(const [x,y] of offsets){
   if(canPlaceBlock(i,c-x,r-y)){putBlock(i,c-x,r-y);return true}
  }
  wrong(i);return true
 }else if(act==='unselect')q.selected=null;
 else return false;
 save();drawPuzzle();return true
}

// p04 の家とブロック。
function blockEyes(x,y,index=0){
 return g(x,y,group('blink',mirror(oval(11,0,10,14,sky,'#34274d',2))+
  [-11,11].map(dx=>oval(dx+2,2,5,8,'#272344')+dot(dx+3,-2,2,sky)).join(''),phase(index)))
}
function blockFaces(cells,color){
 const [,,face,rim,light,dark]=blockColors[color];
 return cells.map(([c,r])=>g(c*94,r*94,
  box(1,1,92,92,10,dark,rim,3)+box(4,4,86,74,7,face)+
  path('M5 11Q5 5 11 5H83Q89 5 89 11L78 18H16L5 29Z',light)+
  path('M5 26L16 17V68L5 80Z',light)+path('M89 12L78 21V68L89 78Z',dark)+
  line('M12 11H39',sky,4)+line('M10 83H80',rim,3))).join('')
}
function blocksPreview(){
 const house=box(-119,89,238,196,13,'#078f91')+
  box(-119,81,238,196,13,'#ffdb27','#c47221',4)+
  box(-96,88,192,165,7,'#231e30','#ef9c16',4)+
  path('M-142 101L-113 32Q-110 24-99 24H99Q110 24 113 32L142 101Z','#219fff','#1262ad',5)+
  line('M-121 81L-102 36H100','#79e4ff',6)+
  mirror(oval(16,61,7,10,sky)+dot(17,63,4,ink))+line('M-7 75Q0 83 7 75',ink,4);
 return house+spark(-155,179,16)+spark(154,58,20,sun)+
  g(-94,111,blockFaces([[0,0],[0,1],[0,2],[1,2]],0)+blockFaces([[2,2],[3,0],[3,1],[3,2]],4),.5)+
  g(-172,321,blockFaces([[0,0],[1,0],[2,0],[1,1]],2),.5,-9)+
  g(57,289,blockFaces([[0,0],[1,0],[0,1],[1,1]],3),.55,12)
}
function blockArt(i,active,guide=null,moving=false){
 const p=q.parts[i],cells=p.cells;
 const outline=(pad,color)=>cells.map(([c,r])=>box(c*94-pad,r*94-pad,94+2*pad,94+2*pad,10+pad,color)).join('');
 const blocks=blockFaces(cells,p.c);
 const w=blockWidth(cells),h=blockHeight(cells);
 const distance=([x,y])=>Math.hypot(2*x+1-w,2*y+1-h);
 const [cx,cy]=cells.slice().sort((a,b)=>distance(a)-distance(b))[0];
 const x=(cx+.5)*94,y=(cy+.5)*94;
 const glint=moving?'':g(x,y,pieceLight(i,g(-x,-y,outline(0,sky)),17,-24));
 const glow=guide?.index===i?group('pulse',outline(8,'#ffde3d'),'pointer-events="none"'):'';
 const art=glow+(active?outline(5,'#fffdd1'):'')+blocks+blockEyes(x,y,i+1)+glint;
 return g(0,0,art,q.grid.cellSize/94)
}
function blockPuzzle(t){
 const guide=blockGuide(t);
 const frame=g(CX,119,path('M-220 36L-186-34H186L220 36Z','#168eee','#0c629e',5)+
  line('M-192 17L-172-21H166','#7cdfff',7)+blockEyes(0,-5)+line('M-9 15Q0 24 9 15',ink,4));
 if(t.phase==='present')return frame+houseGrid(t,null)+words(CX,726,'いろと ばしょを おぼえよう',29,ink);
 let art=t.selected==null?frame:action('unselect',box(0,HEADER,1180,820-HEADER,0,'transparent')+frame,'選択を外す');
 art+=houseGrid(t,guide);
 art+=t.parts.map((p,i)=>{
  const {x,y,k=1}=blockPos(i),s=t.grid.cellSize,active=t.selected===i;
  const hit=p.placed?'':box(0,0,blockWidth(p.cells)*s,blockHeight(p.cells)*s,0,'transparent');
  const body=blockArt(i,active,guide);
  return g(x,y,hit+(p.placed?count(body,i):body),k,0,
   `class="piece block${p.placed?' placed':''}" data-piece="${i}" data-index="${i}" data-piece-id="${p.pieceId}" `+
   `data-rotation="${p.rotation}" role="button" aria-label="${blockColors[p.c][1]}のピース" aria-pressed="${active}"`)
 }).join('');
 if(t.spin&&t.selected!=null){
  const ring=guide?.index===t.selected&&guide.rotate&&t.errors>=2?group('pulse',dot(0,0,56,sun)):'';
  art+=g(t.memory?CX+104:CX,733,action('rotate',dot(0,6,49,'#067578')+ring+dot(0,0,49,'#fffef6','#0c7e87',4)+
   line('M26 10A27 27 0 1 1 18-20','#147de0',10)+path('M27-33L29-6L2-10Z','#147de0','#147de0',3),
   '右に90度回す','id="rotate"'))
 }
 if(t.memory&&!locked)art+=action('again',keyCap(CX-97,729,182,68,words(0,0,'もういちど',25)),'見本をもう一度');
 return art
}

// Lv16～。最初の空きマスを含む板から置いて、順序違いを除いた全解を求める。
let insightCount=0,demoTimer;
const squares=seq(9,i=>i);
const row=i=>Math.floor(i/3),col=i=>i%3;
const neighbors=(a,b)=>Math.abs(row(a)-row(b))+Math.abs(col(a)-col(b))===1;
function tilingsOf(free){
 if(!free.length)return [[]];
 const [a,...rest]=free,ways=[];
 for(const b of rest){
  if(!neighbors(a,b))continue;
  for(const others of tilingsOf(rest.filter(i=>i!==b)))ways.push([[a,b],...others])
 }
 return ways
}
function generateInsightBlocks(lv,st){
 const ways=squares.map(stone=>tilingsOf(squares.filter(i=>i!==stone)));
 for(const i of squares){
  if(!!ways[i].length!==[0,2,4,6,8].includes(i))throw Error('石の位置と敷き詰め方が一致しません')
 }
 const kind=insightCount%2?'trap':'normal';
 const stone=pick(squares.filter(i=>!!ways[i].length===(kind==='normal'))),tilings=ways[stone].length;
 return {insight:true,kind,lv,st,format:'blocks',stone,tileable:tilings>0,tilings,solution:ways[stone][0]||[],
  dominoes:[],sel:null,stuck:false,demo:false,phase:'answer',spin:0}
}
(window.__V12__??={}).blocks={generate:generateInsightBlocks};

function emptySquares(t){
 const used=t.dominoes.flat();
 return squares.filter(i=>i!==t.stone&&!used.includes(i))
}
function stoneArt(){
 return oval(0,40,61,16,'#99572e42')+
  path('M-56 24L-42 -24L-11 -48L26 -44L50 -18L60 23L34 41L-31 43Z','#8291a4','#566277',6)+
  path('M-40 -22L-10 -45L25 -41L5 -20L-15 -13Z','#e5eef4')+
  path('M-39 -21L-16 -14L-34 21L-53 24Z','#bbcddd')+
  path('M-16 -14L4 -20L26 -40L46 -17L22 -3L6 20L-34 21Z','#adbbca')+
  path('M-52 25L-32 21L9 20L34 37L-30 40Z','#667590')+
  path('M25 -4L46 -15L56 22L35 36L10 19Z','#8e9cb1')+line('M-8 -29L-2 -34L9 -33',sky,5)
}
function plank(){
 const nail=dot(0,0,8,'#c3faef','#298780',3)+line('M-2 2L2 -2','#54a99b',3);
 return box(-140,-63,280,132,16,'#339d95','#23756c',4)+box(-140,-69,280,130,16,'#73e3c4','#298780',4)+
  line('M-131 -40V-49Q-131 -60 -120 -60H120','#dafff2',6)+
  line('M-123 -12Q-93 -25 -49 -12T50 -12T123 -10M-90 22Q-60 7 -25 22T73 22','#4dc6ac',4)+
  oval(43,2,17,7,'none','#4dc6ac',4)+g(-114,-42,nail)+g(114,35,nail)
}
function insightHouse(){
 const fence=box(232,-87,389,20,6,'#ffe3b5','#b57851',3)+box(232,-43,389,20,6,'#ffe3b5','#b57851',3)+
  repeat(5,i=>g(285+i*76,0,path('M-18 0V-105L0 -121L18 -105V0Z','#fff6d9','#b57851',3)));
 const bush=path('M236 42Q242 -24 334 -30Q340 -90 401 -68Q444 -138 497 -72Q589 -98 603 21V62H236Z','#48cf85')+
  line('M413 -68Q436 -100 461 -86M327 -13Q346 -17 356 -13','#9beb86',8);
 return g(CX,562,mirror(fence+bush))+path('M0 582Q310 548 590 575Q870 548 1180 582V820H0Z','#9de68b')+
  g(CX,635,oval(0,18,310,29,'#398e6a57')+mirror(g(349,18,spark(0,0,18,sun)+spark(123,78,23)+spark(173,-26,14))))+
  box(343,151,494,508,31,'#d88746','#99572e',5)+box(343,143,494,503,31,'#ffda85','#b87238',5)+
  g(CX,141,path('M-279 47L-229 -40Q-221 -55 -199 -55H199Q221 -55 229 -40L279 47Z','#209eff','#115b9e',6)+
   line('M-251 25L-219 -33Q-214 -42 -197 -42H193','#8fe7ff',8)+
   mirror(line('M144 -30L166 34M70 -30L80 34','#1683d6',5))+blockEyes(0,-9)+line('M-10 14Q0 25 10 14',ink,5))+
  box(365,192,450,450,20,'#d69657','#b46e41',4)
}
function insightBlockArt(t){
 const x=i=>CX+(col(i)-1)*146,y=i=>417+(row(i)-1)*146,free=emptySquares(t);
 const cells=squares.map(i=>{
  const empty=free.includes(i);
  const cell=g(x(i),y(i),box(-69,-69,138,138,13,'#fff7da')+(i===t.stone?stoneArt():'')+
   (t.stuck&&empty?group('pulse',box(-65,-65,130,130,12,'#fff56c','#ff9e27',7)):'')+
   (t.sel===i?box(-60,-60,120,120,10,'none','#b77637',6):''));
  return empty&&!t.demo?action('square-'+i,cell,(row(i)+1)+'ぎょう '+(col(i)+1)+'れつ','data-cell="'+i+'"'):cell
 }).join('');
 const boards=t.dominoes.map(([a,b],i)=>{
  const art=t.demo&&i===t.dominoes.length-1?group('ronriIn',plank()):plank();
  const board=g((x(a)+x(b))/2,(y(a)+y(b))/2,art,1,row(a)===row(b)?0:90);
  return t.demo?board:action('lift-'+i,board,'いたを はずす','data-board="'+i+'"')
 }).join('');
 const button=keyCap(CX,738,266,82,words(0,0,'できない',36,sky),false,'#7564d9','#5149a6');
 return insightHouse()+cells+boards+(t.demo?g(0,0,button,1,0,'opacity=".55"'):action('cannot',button,'できない'))
}
// 中断時にタイマーだけを解除し、再開時は保存された板の次から続ける。
function dominoIdle(){
 const t=q;
 if(!t.demo)return;
 function step(){
  if(t!==q||!t.demo)return;
  if(t.dominoes.length===t.solution.length){
   t.demo=false;win();return
  }
  t.dominoes.push(t.solution[t.dominoes.length]);
  save();drawPuzzle();demoTimer=setTimeout(step,400)
 }
 demoTimer=setTimeout(step,t.dominoes.length?400:0);
 return ()=>clearTimeout(demoTimer)
}
function insightBlockAction(act){
 const [what,value]=act.split('-'),i=Number(value);
 if(!['square','lift','cannot'].includes(what))return false;
 if(q.demo)return true;
 if(what==='cannot'){
  q.sel=null;
  if(!q.tileable){win();return true}
  q.demo=true;q.stuck=false;q.dominoes=[];
  firstAnswer(false);touchSave();runIdle();return true
 }
 if(what==='lift'){
  q.dominoes.splice(i,1);q.sel=null
 }else if(emptySquares(q).includes(i)){
  if(q.sel!==null&&neighbors(q.sel,i)){
   q.dominoes.push([q.sel,i]);q.sel=null
  }else q.sel=q.sel===i?null:i
 }
 const free=emptySquares(q);
 if(!free.length){win();return true}
 q.stuck=!free.some(a=>free.some(b=>neighbors(a,b)));
 touchSave();return true
}

function insightBlocksBridge(t){
 if(!squares.includes(t.stone)||!Array.isArray(t.dominoes))return '';
 const x=i=>CX+(col(i)-1)*146,y=i=>417+(row(i)-1)*146;
 const floor=squares.map(i=>g(x(i),y(i),box(-69,-69,138,138,13,'#fff7da'))).join('');
 const pieces=[{x:x(t.stone),y:y(t.stone),art:stoneArt()}];
 for(const pair of t.dominoes){
  if(!Array.isArray(pair)||!pair.every(i=>squares.includes(i))||pair.length!==2)continue;
  const [a,b]=pair;
  pieces.push({x:(x(a)+x(b))/2,y:(y(a)+y(b))/2,art:g(0,0,plank(),1,row(a)===row(b)?0:90)})
 }
 const wave=pieces.sort((a,b)=>a.x-b.x||a.y-b.y).map(({x,y,art},i)=>
  g(x,y,group('bridgeHop',art,`style="--delay:${i*170}ms"`))).join('');
 return group('bridgeTrack',box(0,0,1180,820,0,'#ffefacc4')+insightHouse()+floor+wave)
}

function blocksBridge(t,wave=false){
 if(t?.insight)return insightBlocksBridge(t);
 if(!Array.isArray(t?.parts)||!t.grid)return '';
 const {x,y,cellSize:s,cols,rows}=t.grid;
 if(![x,y,s].every(Number.isFinite)||s<=0)return '';
 const windows=[];
 const pieces=t.parts.flatMap((p,i)=>{
  if(!p?.placed||!p.cells?.length||!blockColors[p.c])return [];
  const {c,r}=p.placed,w=blockWidth(p.cells),h=blockHeight(p.cells);
  // blockArt と同じ中心マスを目に使い、窓はそれ以外から選ぶ。
  const distance=([u,v])=>Math.hypot(2*u+1-w,2*v+1-h);
  const [eye,...rest]=p.cells.slice().sort((a,b)=>distance(a)-distance(b));
  for(const [u,v] of rest)windows.push([c+u+.5,r+v+.5]);
  const art=blockFaces(p.cells,p.c)+blockEyes((eye[0]+.5)*94,(eye[1]+.5)*94,i+1);
  return [{x:x+c*s,y:y+r*s,art:g(0,0,art,s/94)}]
 });
 if(!pieces.length)return '';
 const backdrop=box(0,0,1180,820,0,'#ffefacc4');
 const grid=t.pattern?.length?houseGrid({...t,phase:'bridge'}):'';
 if(wave){
  const gap=600/Math.max(1,pieces.length-1);
  const art=pieces.sort((a,b)=>a.x-b.x).map(({x,y,art},i)=>
   g(x,y,group('bridgeHop',art,`style="--hop:-18px;--delay:${240+Math.round(i*gap)}ms"`))).join('');
  return group('bridgeTrack',backdrop+group('bridgePop',grid+art,'style="--start:.84"')+
   g(CX,417,group('bridgeFlash',mirror(spark(270,-115,29)+spark(235,160,20)))))
 }
 const blocks=pieces.map(p=>g(p.x,p.y,p.art)).join('');
 const roof=g(CX,119,path('M-220 36L-186-34H186L220 36Z','#168eee','#0c629e',5)+
  line('M-192 17L-172-21H166','#7cdfff',7)+blockEyes(0,-5)+line('M-9 15Q0 24 9 15',ink,4));
 const chimney=g(CX+128,64,box(-17,0,34,35,4,'#f06d40','#9b4728',4)+box(-23,-6,46,14,4,'#ffb059','#9b4728',4)+
  g(0,-5,group('bridgePuff',dot(-12,0,19,sky)+dot(9,-8,21,sky)+dot(21,6,14,sky),'style="animation-delay:.23s"'),.56));
 const lights=[.25,.75].map(f=>{
  if(!windows.length)return '';
  const distance=([u,v])=>Math.hypot(u-f*cols,v-.62*rows);
  const [u,v]=windows.sort((a,b)=>distance(a)-distance(b)).shift();
  return g(x+u*s,y+v*s,box(-28,-28,56,56,6,'#fff7a1','#ffad28',5)+line('M0-26V26M-26 0H26',sky,6),s/94)
 }).join('');
 return group('bridgeTrack',backdrop+group('bridgePop',chimney+roof+grid+blocks+group('bridgeGlow',lights),'style="--start:.83"'))
}

registerType('blocks',{
 title:'おうちブロック',name:'ブロックのおうち',preview:blocksPreview,
 spec:blockSpec,generate:(cfg,src)=>cfg.lv>=16?generateInsightBlocks(cfg.lv,cfg.st):makeBlocks(cfg,src),
 onShow(t,{replay,resumed}={}){if(t.insight&&!replay&&!resumed)insightCount++},
 resume:resumeBlocks,levelFor:(lv,src)=>src?.level??lv,...shapeFeedback,idle:()=>q.insight?dominoIdle():houseIdle(),
 field:'#14bcb6',bar:'#078f91',
 background:()=>repeat(105,i=>dot(-334+(i%15)*141+(Math.floor(i/15)%2)*66,2+Math.floor(i/15)*149,4,'#0baba7')),
 draw:t=>t.insight?insightBlockArt(t):blockPuzzle(t),bridge:blocksBridge,
 answer(...args){
  if(q.insight)return true;
  return dropBlock(...args)
 },
 action:act=>q.insight?insightBlockAction(act):blockAction(act),dragAt:blockDragPreview,
 moving:i=>group('movingBlock',blockArt(i,true,null,true),'opacity=".9"'),
 describe:t=>t.insight?gemPart(t.stone+1):modules.shape.describe(t)
});
