'use strict';
const VARIANT='Honkaku_v1',KEY='sansuHonkaku_v1';
const SESSION_LENGTH=5,ALBUM_SIZE=12,ROOM_SIZE=13,DEFAULT_LEVEL=8,HOLD_MS=3000;
const $=s=>document.querySelector(s), world=$('#world'), scene=$('#scene'), bg=$('#bg'), fx=$('#effects'), panel=$('#parent');
const explain=$('#explain'),explainFrame=$('#explainFrame');
const EXPLAIN_TYPES=new Set([
 'akari','animals','area','balance','balloon','blocks','bones','build3d','calendar','chance','clock','coins',
 'compare','copy','count','diff','dress','elapsed','elim','estimate','fit','frac','fruits','graph','groups',
 'halve','hanoi','hashi','hidden','hoshi','jugs','kado','kawari','magic','map','master','match','maze',
 'measure','mirror','mystery','norinori','numline','order','overlay','paperfold','pattern','perim','photo','picross',
 'place','river','routes','section','shape','share','shikaku','spin','stroke','sudoku','tenkai','tent','towers',
 'track','trains','trans','truth','venn','wakka',
 'takara','paths','nisemono','hozon','angou',
 'jiku','tsukuru','domino','tsunagu','hitori',
 'amida','shaka','pyramid','fillo','kenken',
 'toriai','hakyuu','gokigen','kuromasu','masyu',
 'squareit','yinyang','kakuro','lits','yajilin'
]);
// 各説明の run(D,...) で定義された1周分（末尾のフェード0.4秒を含む）のミリ秒。
const EXPLAIN_MS={
 master:{b:17400,a:17000},
 picross:{b:16600,a:16400},
 elim:{b:15800,a:15400},
 jugs:{b:17800,a:15800},
 mirror:{b:15800,a:13400},
 stroke:{b:17900,a:19300}
};
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)), repeat=(n,f)=>seq(n,f).join('');
const pick=a=>a[Math.floor(Math.random()*a.length)], sum=a=>a.reduce((s,x)=>s+x,0);
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const pi=Math.PI, dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const g=(x,y,inside,s=1,r=0,attr='')=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" ${attr}>${inside}</g>`;
const paint=(f,k,w)=>`fill="${f}" ${k?`stroke="${k}" stroke-width="${w}"`:''}`;
const path=(d,f='none',k,w=2,a='')=>`<path d="${d}" ${paint(f,k,w)} ${a}/>`;
const oval=(x,y,rx,ry,f,k,w=2,a='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${paint(f,k,w)} ${a}/>`;
const dot=(x,y,r,f,k,w=2,a='')=>oval(x,y,r,r,f,k,w,a);
const box=(x,y,w,h,r,f,k,b=2,a='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${paint(f,k,b)} ${a}/>`;

const group=(c,art,attr='')=>`<g class="${c}" ${attr}>${art}</g>`;
const mirror=art=>art+`<g transform="scale(-1 1)">${art}</g>`;
const line=(d,s,w=3,attr='')=>path(d,'none',s,w,attr);
const rect=box, many=repeat;
const sky='#fff', ink='#382d42', sun='#ffda39';
const phase=n=>`style="--offset:${-n*1.27}s;--period:${4.9+(n%4)*.61}s"`;
function spark(x,y,r,c=sky){
  return g(x,y,path('M0 -12 Q1 -1 9 0 Q1 1 0 12 Q-1 1 -9 0 Q-1 -1 0 -12',c,c,.8),r/12);
}
function starShape(r=44) {
  const p=Array.from({length:10},(_,i)=>[Math.sin(i*Math.PI/5),-Math.cos(i*Math.PI/5)].map(z=>z*r*(i%2?.56:1)));
  const mix=(a,b)=>a.map((v,i)=>v*.8+b[i]*.2).join(' ');
  return many(10,i=>(i?'L':'M')+mix(p[i],p[(i+9)%10])+' Q'+p[i].join(' ')+' '+mix(p[i],p[(i+1)%10]))+'Z';
}
function question(x,y,k,c){
  return g(x,y,line('M-18 -16 C-17 -38 20 -40 20 -17 C20 -3 0 -2 0 11',c,12)+dot(0,30,7,c),k);
}
function eyes(x=0,y=0,k=1,n=0,wide=14,cheeks='#ff9690',mouth=true) {
  const open=mirror(oval(wide,0,4.4,6.2,ink)+dot(wide-1,-2.7,1.55,sky));
  const joy=mirror(g(wide,0,line('M-5 1 Q0 -7 5 1',ink,3.6)));
  return g(x,y,(cheeks?mirror(oval(wide+7,7,6.3,3.7,cheeks)):'')+
    group('open',group('blink',open,phase(n)))+group('happy',joy)+
    (mouth?line('M-4 6 Q0 12 4 6',ink,2.6):''),k);
}

function apple(n,plain=false){
  return line('M1 -20 Q1 -39 -8 -48','#784535',6)+
    path('M-1 -31 Q3 -58 32 -51 Q29 -32 -1 -31','#167b46')+
    path('M1 -33 Q15 -50 30 -50 Q25 -32 1 -33','#93d733')+
    path('M0 -27 C-47 -48 -58 3 -35 34 Q-24 50 -6 43 Q0 41 6 43 Q24 50 35 34 C58 3 47 -48 0 -27','#e32643','#bc2c39',2.4)+
    path('M0 -27 C-42 -45 -51 -7 -38 19 C-27 44 18 45 32 10 Q41 -11 32 -25 Q22 -36 0 -27','#ff4247')+
    line('M-33 -5 Q-31 -16 -21 -19','#ffb9ac',6.5)+(plain?'':dot(-14,-21,2.5,'#ffe7c4')+eyes(0,9,.87,n,15,'#ff9394'));
}
function orange(n,plain=false){
  return dot(0,3,43,'#ee861a','#cf6b11',2.5)+dot(-3,-1,39,'#ffb61d')+
    line('M-32 -10 Q-28 -20 -19 -22','#ffe98d',5)+
    path('M-1 -36 Q-17 -38 -20 -54 Q-1 -55 1 -41 Q17 -58 32 -44 Q18 -29 -1 -36','#438f3c')+
    (plain?'':dot(25,18,2.4,'#ed8416')+dot(30,12,2,'#ed8416')+eyes(0,5,.9,n));
}

function bird(basket=true) {
  const body='#10bce5', edge='#1178b5';
  const goods=    g(-17,42,apple(1),.34)+g(17,42,orange(2),.31);
  const carry=group('swing',line('M-38 52 Q-21 17 7 14 Q33 27 38 52','#a16028',5)+goods+
    path('M-41 51 H41 L35 79 Q33 87 20 87 H-20 Q-33 87 -35 79Z','#ffcc55','#a15b2e',3)+
    line('M-35 73 H35 M-21 57 L-18 84 M0 57 V84 M21 57 L18 84','#ea9743',3)+
    rect(-45,49,90,12,5,'#ffe08d','#aa5b31',3));
  const tail=path('M-24 -1 Q-65 -23 -62 -12 L-53 1 Q-67 6 -54 11 L-23 15',body,edge,3);
  const torso=path('M-43 -6 Q-28 -18 -6 -22 C-5 -47 33 -53 40 -23 Q48 5 19 17 Q-22 32 -43 -6',body,edge,3)+
    path('M-22 12 Q-2 17 14 -6 Q27 -20 40 -18 Q45 6 17 16 Q-7 23 -22 12','#fffbea')+
    path('M5 -39 Q-9 -58 8 -48 Q8 -61 20 -44',body,edge,2.6)+
    oval(18,-15,6,4,'#ff9a94')+
    group('blink',oval(24,-25,4.5,6,ink)+dot(23,-27,1.7,sky))+
    group('jaw',path('M38 -17 L56 -18 L40 -10Z','#ff961f','#b76527',1.4))+
    path('M37 -17 L40 -24 L57 -18Z',sun,'#c46724',1.5);
  const wing=group('flutter',path('M0 -5 C-1 -23 -42 -43 -44 -33 Q-46 -29 -39 -24 C-58 -25 -45 -12 -40 -11 C-53 -7 -34 6 -17 6 Q-5 7 0 -5','#1397d9',edge,3)+line('M-28 -17 Q-21 -11 -12 -11','#63dbff',4));
  return (basket?carry:'')+tail+torso+wing;
}

// [録音キー, 読み上げ用の代替テキスト]
const VOICE_CLIPS={
 stepup:[
  ['voice/stepup_01_omedetou.mp3','おめでとう、ステップアップしたよ！'],
  ['voice/stepup_02_sugoine.mp3','ステップアップ！すごいね！'],
  ['voice/stepup_03_muzukashiku.mp3','ひとつむずかしくなったよ、がんばろうね。']
 ],
 levelup:[
  ['voice/levelup_01_shitayo.mp3','レベルアップしたよ！'],
  ['voice/levelup_02_yattane.mp3','やったね、レベルアップ！'],
  ['voice/levelup_03_atarashii.mp3','あたらしいもんだいがでるよ、たのしみだね。']
 ],
 level2:[['voice/level_01_level2.mp3','レベル2になったよ！']],
 level3:[['voice/level_02_level3.mp3','レベル3になったよ！']],
 level4:[['voice/level_03_level4.mp3','レベル4になったよ！']],
 level5:[['voice/level_04_level5.mp3','レベル5になったよ！']],
 level6:[['voice/level_05_level6.mp3','レベル6になったよ！']],
 level7:[['voice/level_06_level7.mp3','レベル7になったよ！']],
 level8:[['voice/level_07_level8.mp3','レベル8になったよ！']],
 level9:[['voice/level_08_level9.mp3','レベル9になったよ！']],
 level10:[['voice/level_09_level10.mp3','レベル10になったよ！']],
 level11:[['voice/level_10_level11.mp3','レベル11になったよ！']],
 level12:[['voice/level_11_level12.mp3','レベル12になったよ！']],
 level13:[['voice/level_12_level13.mp3','レベル13になったよ！']],
 level14:[['voice/level_13_level14.mp3','レベル14になったよ！']],
 level15:[['voice/level_14_level15.mp3','レベル15になったよ！']],
 level16:[['voice/level_15_level16.mp3','レベル16になったよ！']],
 level17:[['voice/level_16_level17.mp3','レベル17になったよ！']],
 level18:[['voice/level_17_level18.mp3','レベル18になったよ！']],
 level19:[['voice/level_18_level19.mp3','レベル19になったよ！']],
 level20:[['voice/level_19_level20.mp3','レベル20になったよ！']],
 sympathy:[
  ['voice/sympathy_01_muzukashii.mp3','むずかしいね。'],
  ['voice/sympathy_02_tokoro.mp3','ここはむずかしいところだね。'],
  ['voice/sympathy_03_kiminara.mp3','むずかしいけど、きみならできるよ。'],
  ['voice/sympathy_04_yukkuri.mp3','ゆっくりかんがえていいよ。']
 ],
 sympathy_high:[
  ['voice/sympathy_05_tokuni.mp3','ここはとくにむずかしいところだね。'],
  ['voice/sympathy_06_aseranai.mp3','あせらなくていいよ、ゆっくりかんがえよう。']
 ],
 stepdown:[
  ['voice/stepdown_01_yasashiku.mp3','すこしやさしくしたよ、もういちどやってみよう。'],
  ['voice/stepdown_02_kokokara.mp3','だいじょうぶ、ここからまたがんばろう。']
 ],
 return:[['voice/return_01_modotte.mp3','もどってきたね、すごい！']],
 milestone5:[['voice/milestone_01_level5.mp3','レベル5！すごいところまできたね、ほんとうにすごい！']],
 milestone10:[['voice/milestone_02_level10.mp3','レベル10！はんぶんまできたね、ほんとうにすごい！']],
 milestone15:[['voice/milestone_03_level15.mp3','レベル15！すごいところまできたね、ほんとうにすごい！']],
 milestone20:[['voice/milestone_04_level20.mp3','レベル20！いちばんうえのレベルにたどりついたよ、ほんとうにおめでとう！']],
 praise:[
  ['voice/praise_01_yattane.mp3','やったね！'],
  ['voice/praise_02_sugoine.mp3','すごいね！'],
  ['voice/praise_03_dekitane.mp3','できたね！'],
  ['voice/praise_04_pittari.mp3','ぴったり！'],
  ['voice/praise_05_sonochoushi.mp3','そのちょうし！'],
  ['voice/praise_06_kanpeki.mp3','かんぺき！'],
  ['voice/praise_07_tensai.mp3','てんさい！'],
  ['voice/praise_08_yokudekimashita.mp3','よくできました！'],
  ['voice/praise_09_subarashii.mp3','すばらしい！'],
  ['voice/praise_10_daiseikai.mp3','大正解！'],
  ['voice/praise_11_yatta.mp3','やったー！'],
  ['voice/praise_12_waasugoi.mp3','わあ、すごい！'],
  ['voice/praise_13_bacchiri.mp3','ばっちり！'],
  ['voice/praise_14_sonotoori.mp3','その通り！'],
  ['voice/praise_15_jouzu.mp3','上手！']
 ],
 complete:[
  ['voice/complete_01_kansei.mp3','完成！'],
  ['voice/complete_02_takaramono.mp3','できた！宝物が増えたよ'],
  ['voice/complete_03_yattane_kansei.mp3','やったね、完成だよ！'],
  ['voice/complete_04_dekiagari.mp3','すごい、できあがり！'],
  ['voice/complete_05_takarabako.mp3','宝箱に入れたよ']
 ],
 encourage:[
  ['voice/cheer_01_ganbare.mp3','がんばれ！'],
  ['voice/cheer_02_mousukoshi.mp3','もう少し！'],
  ['voice/cheer_03_yukkuri.mp3','ゆっくりでいいよ'],
  ['voice/cheer_04_mouichido.mp3','もう一度やってみよう'],
  ['voice/cheer_05_daijoubu.mp3','だいじょうぶ、できるよ']
 ],
 annai_room:[
  ['voice/annai_01_dono.mp3','どのパズルにする？'],
  ['voice/annai_02_erande.mp3','パズルを選んでね']
 ],
 annai_home:[['voice/annai_03_oheya.mp3','お部屋を選んでね']],
 annai_view:[['voice/annai_04_zukan.mp3','図鑑を見てみよう']],
 annai_break:[['voice/annai_05_hitoyasumi.mp3','ひと休みしよう']],
 intro_balance:[['voice/intro_01_tenbin.mp3','てんびんがつりあうように、りんごをのせてみよう。']],
 intro_count:[['voice/intro_02_kazoeru.mp3','ロボットが持っているものを数えてみよう']],
 intro_fruits:[['voice/intro_03_awasete.mp3','フルーツを集めて、数を合わせてみよう']],
 intro_compare:[['voice/intro_04_kuraberu.mp3','どっちがすくないか、くらべてみよう。']],
 intro_shape:[['voice/intro_05_silhouette.mp3','影の形にぴったり合うものを選んでね']],
 intro_blocks:[['voice/intro_06_blocks.mp3','ブロックを積んで、おうちの形を作ろう']],
 intro_pattern:[['voice/intro_07_narabi.mp3','並び方の決まりを見つけて、続きを選んでね']],
 intro_order:[['voice/intro_08_chuumon.mp3','注文を覚えて、その通りに作ってね']],
 intro_match:[['voice/intro_09_onaji.mp3','同じものを探してタッチしてね']],
 intro_animals:[['voice/intro_19_animals.mp3','どうぶつをあつめて、かずをあわせてみよう。']],
 intro_clock:[['voice/intro_10_clock.mp3','とけいをみて、じかんをあわせてみよう。']],
 intro_diff:[['voice/intro_11_kazunosa.mp3','ふたつのかずのちがいは、いくつかな？']],
 intro_hidden:[['voice/intro_21_hidden.mp3','かくれたかずを、さいごまでおぼえていよう。']],
 intro_trains:[['voice/intro_22_trains.mp3','おなじながさのれっしゃを、つくってみよう。']],
 intro_copy:[['voice/intro_12_fukusha.mp3','おなじかたちをつくってみよう。']],
 intro_shikaku:[['voice/intro_14_shikaku.mp3','しかくをじょうずにわけてみよう。']],
 intro_fit:[['voice/intro_18_fit.mp3','かたちをあわせて、ぴったりにしよう。']],
 intro_photo:[['voice/intro_13_photo.mp3','しゃしんをよくみて、おなじようにしてみよう。']],
 intro_paperfold:[['voice/intro_24_paperfold.mp3','かみをおってあなをあけたら、どうなるかな？']],
 intro_balloon:[['voice/intro_15_balloon.mp3','のこるふうせんをよそうしてみよう。']],
 intro_track:[['voice/intro_16_track.mp3','せんろをつないで、でんしゃをすすませよう。']],
 intro_place:[['voice/intro_17_place.mp3','さっきとおなじばしょを、おぼえているかな？']],
 intro_mystery:[['voice/intro_20_mystery.mp3','はこにいれたら、どうなるかな？よそうしてみよう。']],
 intro_maze:[['voice/intro_23_maze.mp3','バナナを、おさるさんにとどけよう。']],
 intro_hoshi:[['voice/intro_25_hoshi.mp3','星を置く場所を見つけて、くっつかないように置いてみよう。']],
 intro_tent:[['voice/intro_26_tent.mp3','木のそばにテントを張ろう。テント同士はくっつかないようにしてね。']],
 intro_kawari:[['voice/intro_27_kawari.mp3','色か形の、どちらか1つだけ変えて、つないでいこう。']],
 intro_akari:[['voice/intro_28_akari.mp3','電球を置いて、部屋全部を明るくしよう。電球同士は照らし合わないようにね。']],
 intro_tenkai:[['voice/intro_29_tenkai.mp3','畳むと向かい合う面を、当ててみよう。']],
 intro_share:[['voice/intro_30_share.mp3','お菓子を、みんなに同じ数ずつ分けよう。']],
 intro_jugs:[['voice/intro_31_jugs.mp3','水を移し替えて、欲しい量を測ろう。']],
 intro_map:[['voice/intro_32_map.mp3','隣り合う国が同じ色にならないように、塗ってみよう。']],
 intro_towers:[['voice/intro_33_towers.mp3','見える数をヒントに、ビルを建てよう。']],
 intro_hanoi:[['voice/intro_34_hanoi.mp3','輪っかを全部移して、塔を作ろう。']],
 intro_coins:[['voice/intro_35_coins.mp3','お金を、同じ金額の別の硬貨に取り替えよう。']],
 intro_dress:[['voice/intro_36_dress.mp3','服を着せ替えて、組み合わせを全部作ろう。']],
 intro_mirror:[['voice/intro_37_mirror.mp3','鏡に映った姿を考えよう。']],
 intro_stroke:[['voice/intro_38_stroke.mp3','線を全部、一筆でなぞってみよう。']],
 intro_halve:[['voice/intro_39_halve.mp3','形を、同じ2つに切ってみよう。']],
 intro_elim:[['voice/intro_40_elim.mp3','手がかりを見て、誰の食べ物か当てよう。']],
 intro_master:[['voice/intro_41_master.mp3','ヒントを読み比べて、隠れた色の並びを当てよう。']],
 intro_hashi:[['voice/intro_42_hashi.mp3','島と島を橋でつないで、全部を1つにつなげよう。']],
 intro_sudoku:[['voice/intro_43_sudoku.mp3','縦にも横にも、同じ絵が1つずつ入るように置こう。']],
 intro_picross:[['voice/intro_44_picross.mp3','端の印を手がかりに、マスを塗って絵を出そう。']],
 intro_numline:[['voice/intro_45_numline.mp3','線の上で、数がどこにあるか考えよう。']],
 intro_groups:[['voice/intro_46_groups.mp3','同じ数ずつの束にして、全部の数を数えよう。']],
 intro_measure:[['voice/intro_47_measure.mp3','同じ長さの棒を並べて、物の長さを測ろう。']],
 intro_area:[['voice/intro_48_area.mp3','タイルで覆った枚数で、広さを比べよう。']],
 intro_build3d:[['voice/intro_49_build3d.mp3','見本と同じになるように、積み木を積もう。']],
 intro_routes:[['voice/intro_50_routes.mp3','道を比べて、いちばん近い道を行こう。']],
 intro_truth:[['voice/intro_51_truth.mp3','動物たちの話を聞いて、本当と嘘を見分けよう。']],
 intro_norinori:[['voice/intro_52_norinori.mp3','部屋ごとに、黒い丸を2つずつ付けよう。']],
 intro_river:[['voice/intro_53_river.mp3','船で荷物を運んで、みんなで川を渡ろう。']],
 intro_calendar:[['voice/intro_54_calendar.mp3','曜日の巡りを手がかりに、日付を考えよう。']],
 intro_perim:[['voice/intro_55_perim.mp3','形の周りを一周して、長さを数えよう。']],
 intro_spin:[['voice/intro_56_spin.mp3','半分回しても同じになるように、模様を完成させよう。']],
 intro_bones:[['voice/intro_57_bones.mp3','立体の角と棒を数えて、骨組みの材料をそろえよう。']],
 intro_magic:[['voice/intro_58_magic.mp3','縦・横・斜め、どの列も合計が同じになるように数を置こう。']],
 intro_trans:[['voice/intro_59_trans.mp3','天秤の絵をつなげて、重さの順番を考えよう。']],
 intro_graph:[['voice/intro_60_graph.mp3','グラフを見て、いちばん多いものや数を読み取ろう。']],
 intro_chance:[['voice/intro_61_chance.mp3','袋の中身を見て、どの色が出やすいか考えよう。']],
 intro_overlay:[['voice/intro_62_overlay.mp3','透明なシートを重ねるとどう見えるか、考えよう。']],
 intro_elapsed:[['voice/intro_63_elapsed.mp3','時計の針が進んで、どれだけ時間が経ったか考えよう。']],
 intro_section:[['voice/intro_64_section.mp3','立体を切ると、切り口はどんな形か考えよう。']],
 intro_kado:[['voice/intro_65_kado.mp3','角の開き具合を見て、大きい角を探そう。']],
 intro_frac:[['voice/intro_66_frac.mp3','ケーキを同じ大きさに分けて、どれだけの量か考えよう。']],
 intro_estimate:[['voice/intro_67_estimate.mp3','数えずに、だいたいいくつあるか当ててみよう。']],
 intro_venn:[['voice/intro_68_venn.mp3','2つの輪を見て、当てはまる場所に仕分けよう。']],
 intro_wakka:[['voice/intro_69_wakka.mp3','点と点を線でつないで、1つの輪を作ろう。']],
 intro_takara:[['voice/intro_70_takara.mp3','地図の手がかりを見て、宝物の場所を探そう。']],
 intro_paths:[['voice/intro_71_paths.mp3','おうちからお城まで、道が何通りあるか数えよう。']],
 intro_nisemono:[['voice/intro_72_nisemono.mp3','天秤を使って、重い玉を1つ探そう。']],
 intro_hozon:[['voice/intro_73_hozon.mp3','形が変わっても、量は同じかな。よく見て考えよう。']],
 intro_angou:[['voice/intro_74_angou.mp3','記号と絵の対応表を見て、暗号を読み解こう。']],
 intro_jiku:[['voice/intro_75_jiku.mp3','折るとぴったり重なる線を探そう。']],
 intro_tsukuru:[['voice/intro_76_tsukuru.mp3','ものの数を数えて、グラフを作ろう。']],
 intro_domino:[['voice/intro_77_domino.mp3','ドミノを置いて、盤を全部埋めよう。']],
 intro_tsunagu:[['voice/intro_78_tsunagu.mp3','同じ絵と絵を、線でつなごう。']],
 intro_hitori:[['voice/intro_79_hitori.mp3','同じ絵が重ならないように、余分な絵を消そう。']],
 intro_amida:[['voice/intro_80_amida.mp3','線をたどって、どこに着くか当てよう。']],
 intro_shaka:[['voice/intro_81_shaka.mp3','三角形を置いて、残りを四角にしよう。']],
 intro_pyramid:[['voice/intro_82_pyramid.mp3','下の数を足して、上の数を当てよう。']],
 intro_fillo:[['voice/intro_83_fillo.mp3','同じ数の仲間で、場所を分けよう。']],
 intro_kenken:[['voice/intro_84_kenken.mp3','部屋の計算に合う数を入れよう。']],
 intro_toriai:[['voice/intro_85_toriai.mp3','かわりばんこに数を足して、ゴールに先に着こう。']],
 intro_hakyuu:[['voice/intro_86_hakyuu.mp3','同じ数は、数の分だけ離して置こう。']],
 intro_gokigen:[['voice/intro_87_gokigen.mp3','斜めの線を引いて、輪にならないようにしよう。']],
 intro_kuromasu:[['voice/intro_88_kuromasu.mp3','見える数を頼りに、黒いマスを探そう。']],
 intro_masyu:[['voice/intro_89_masyu.mp3','丸の約束に合わせて、輪を描こう。']],
 intro_squareit:[['voice/intro_90_squareit.mp3','点をとり合って、正方形を先に作ろう。']],
 intro_yinyang:[['voice/intro_91_yinyang.mp3','黒丸と白丸を、それぞれ全部つなげよう。']],
 intro_kakuro:[['voice/intro_92_kakuro.mp3','合わせて決められた数になるように、数を置こう。']],
 intro_lits:[['voice/intro_93_lits.mp3','お部屋ごとに、4マスの形を1つ置こう。']],
 intro_yajilin:[['voice/intro_94_yajilin.mp3','矢印の先の黒マスを数えて、輪を描こう。']],
 guide_07:[['voice/guide_07_atohitotsu.mp3','あと1つだよ']],
 guide_08:[['voice/guide_08_yokumite.mp3','よく見てごらん']],
 // 大きさ・方向を指定するヒントは現在のパズルでは使わない。
 guide_unused:[
  ['voice/guide_01_ookiku.mp3','もっと大きくしてみよう'],
  ['voice/guide_02_chiisaku.mp3','もっと小さくしてみよう'],
  ['voice/guide_03_hidari.mp3','もう少し、左だよ'],
  ['voice/guide_04_migi.mp3','もう少し、右だよ'],
  ['voice/guide_05_ue.mp3','もう少し、上だよ'],
  ['voice/guide_06_shita.mp3','もう少し、下だよ']
 ],
};
const lastVoiceIndex=Object.create(null);
const RECORDINGS={
 'voice/annai_01_dono.mp3':'assets/voice/annai_01_dono.mp3',
 'voice/annai_02_erande.mp3':'assets/voice/annai_02_erande.mp3',
 'voice/annai_03_oheya.mp3':'assets/voice/annai_03_oheya.mp3',
 'voice/annai_04_zukan.mp3':'assets/voice/annai_04_zukan.mp3',
 'voice/annai_05_hitoyasumi.mp3':'assets/voice/annai_05_hitoyasumi.mp3',
 'voice/cheer_01_ganbare.mp3':'assets/voice/cheer_01_ganbare.mp3',
 'voice/cheer_02_mousukoshi.mp3':'assets/voice/cheer_02_mousukoshi.mp3',
 'voice/cheer_03_yukkuri.mp3':'assets/voice/cheer_03_yukkuri.mp3',
 'voice/cheer_04_mouichido.mp3':'assets/voice/cheer_04_mouichido.mp3',
 'voice/cheer_05_daijoubu.mp3':'assets/voice/cheer_05_daijoubu.mp3',
 'voice/complete_01_kansei.mp3':'assets/voice/complete_01_kansei.mp3',
 'voice/complete_02_takaramono.mp3':'assets/voice/complete_02_takaramono.mp3',
 'voice/complete_03_yattane_kansei.mp3':'assets/voice/complete_03_yattane_kansei.mp3',
 'voice/complete_04_dekiagari.mp3':'assets/voice/complete_04_dekiagari.mp3',
 'voice/complete_05_takarabako.mp3':'assets/voice/complete_05_takarabako.mp3',
 'voice/guide_01_ookiku.mp3':'assets/voice/guide_01_ookiku.mp3',
 'voice/guide_02_chiisaku.mp3':'assets/voice/guide_02_chiisaku.mp3',
 'voice/guide_03_hidari.mp3':'assets/voice/guide_03_hidari.mp3',
 'voice/guide_04_migi.mp3':'assets/voice/guide_04_migi.mp3',
 'voice/guide_05_ue.mp3':'assets/voice/guide_05_ue.mp3',
 'voice/guide_06_shita.mp3':'assets/voice/guide_06_shita.mp3',
 'voice/guide_07_atohitotsu.mp3':'assets/voice/guide_07_atohitotsu.mp3',
 'voice/guide_08_yokumite.mp3':'assets/voice/guide_08_yokumite.mp3',
 'voice/intro_01_tenbin.mp3':'assets/voice/intro_01_tenbin.mp3',
 'voice/intro_02_kazoeru.mp3':'assets/voice/intro_02_kazoeru.mp3',
 'voice/intro_03_awasete.mp3':'assets/voice/intro_03_awasete.mp3',
 'voice/intro_04_kuraberu.mp3':'assets/voice/intro_04_kuraberu.mp3',
 'voice/intro_05_silhouette.mp3':'assets/voice/intro_05_silhouette.mp3',
 'voice/intro_06_blocks.mp3':'assets/voice/intro_06_blocks.mp3',
 'voice/intro_07_narabi.mp3':'assets/voice/intro_07_narabi.mp3',
 'voice/intro_08_chuumon.mp3':'assets/voice/intro_08_chuumon.mp3',
 'voice/intro_09_onaji.mp3':'assets/voice/intro_09_onaji.mp3',
 'voice/praise_01_yattane.mp3':'assets/voice/praise_01_yattane.mp3',
 'voice/praise_02_sugoine.mp3':'assets/voice/praise_02_sugoine.mp3',
 'voice/praise_03_dekitane.mp3':'assets/voice/praise_03_dekitane.mp3',
 'voice/praise_04_pittari.mp3':'assets/voice/praise_04_pittari.mp3',
 'voice/praise_05_sonochoushi.mp3':'assets/voice/praise_05_sonochoushi.mp3',
 'voice/praise_06_kanpeki.mp3':'assets/voice/praise_06_kanpeki.mp3',
 'voice/praise_07_tensai.mp3':'assets/voice/praise_07_tensai.mp3',
 'voice/praise_08_yokudekimashita.mp3':'assets/voice/praise_08_yokudekimashita.mp3',
 'voice/praise_09_subarashii.mp3':'assets/voice/praise_09_subarashii.mp3',
 'voice/praise_10_daiseikai.mp3':'assets/voice/praise_10_daiseikai.mp3',
 'voice/praise_11_yatta.mp3':'assets/voice/praise_11_yatta.mp3',
 'voice/praise_12_waasugoi.mp3':'assets/voice/praise_12_waasugoi.mp3',
 'voice/praise_13_bacchiri.mp3':'assets/voice/praise_13_bacchiri.mp3',
 'voice/praise_14_sonotoori.mp3':'assets/voice/praise_14_sonotoori.mp3',
 'voice/praise_15_jouzu.mp3':'assets/voice/praise_15_jouzu.mp3',
 'voice/intro_10_clock.mp3':'assets/voice/intro_10_clock.mp3',
 'voice/intro_11_kazunosa.mp3':'assets/voice/intro_11_kazunosa.mp3',
 'voice/intro_12_fukusha.mp3':'assets/voice/intro_12_fukusha.mp3',
 'voice/intro_13_photo.mp3':'assets/voice/intro_13_photo.mp3',
 'voice/intro_14_shikaku.mp3':'assets/voice/intro_14_shikaku.mp3',
 'voice/intro_15_balloon.mp3':'assets/voice/intro_15_balloon.mp3',
 'voice/intro_16_track.mp3':'assets/voice/intro_16_track.mp3',
 'voice/intro_17_place.mp3':'assets/voice/intro_17_place.mp3',
 'voice/intro_18_fit.mp3':'assets/voice/intro_18_fit.mp3',
 'voice/intro_19_animals.mp3':'assets/voice/intro_19_animals.mp3',
 'voice/intro_20_mystery.mp3':'assets/voice/intro_20_mystery.mp3',
 'voice/intro_21_hidden.mp3':'assets/voice/intro_21_hidden.mp3',
 'voice/intro_22_trains.mp3':'assets/voice/intro_22_trains.mp3',
 'voice/intro_23_maze.mp3':'assets/voice/intro_23_maze.mp3',
 'voice/intro_24_paperfold.mp3':'assets/voice/intro_24_paperfold.mp3',
 'voice/intro_25_hoshi.mp3':'assets/voice/intro_25_hoshi.mp3',
 'voice/intro_26_tent.mp3':'assets/voice/intro_26_tent.mp3',
 'voice/intro_27_kawari.mp3':'assets/voice/intro_27_kawari.mp3',
 'voice/intro_28_akari.mp3':'assets/voice/intro_28_akari.mp3',
 'voice/intro_29_tenkai.mp3':'assets/voice/intro_29_tenkai.mp3',
 'voice/intro_30_share.mp3':'assets/voice/intro_30_share.mp3',
 'voice/intro_31_jugs.mp3':'assets/voice/intro_31_jugs.mp3',
 'voice/intro_32_map.mp3':'assets/voice/intro_32_map.mp3',
 'voice/intro_33_towers.mp3':'assets/voice/intro_33_towers.mp3',
 'voice/intro_34_hanoi.mp3':'assets/voice/intro_34_hanoi.mp3',
 'voice/intro_35_coins.mp3':'assets/voice/intro_35_coins.mp3',
 'voice/intro_36_dress.mp3':'assets/voice/intro_36_dress.mp3',
 'voice/intro_37_mirror.mp3':'assets/voice/intro_37_mirror.mp3',
 'voice/intro_38_stroke.mp3':'assets/voice/intro_38_stroke.mp3',
 'voice/intro_39_halve.mp3':'assets/voice/intro_39_halve.mp3',
 'voice/intro_40_elim.mp3':'assets/voice/intro_40_elim.mp3',
 'voice/intro_41_master.mp3':'assets/voice/intro_41_master.mp3',
 'voice/intro_42_hashi.mp3':'assets/voice/intro_42_hashi.mp3',
 'voice/intro_43_sudoku.mp3':'assets/voice/intro_43_sudoku.mp3',
 'voice/intro_44_picross.mp3':'assets/voice/intro_44_picross.mp3',
 'voice/intro_45_numline.mp3':'assets/voice/intro_45_numline.mp3',
 'voice/intro_46_groups.mp3':'assets/voice/intro_46_groups.mp3',
 'voice/intro_47_measure.mp3':'assets/voice/intro_47_measure.mp3',
 'voice/intro_48_area.mp3':'assets/voice/intro_48_area.mp3',
 'voice/intro_49_build3d.mp3':'assets/voice/intro_49_build3d.mp3',
 'voice/intro_50_routes.mp3':'assets/voice/intro_50_routes.mp3',
 'voice/intro_51_truth.mp3':'assets/voice/intro_51_truth.mp3',
 'voice/intro_52_norinori.mp3':'assets/voice/intro_52_norinori.mp3',
 'voice/intro_53_river.mp3':'assets/voice/intro_53_river.mp3',
 'voice/intro_54_calendar.mp3':'assets/voice/intro_54_calendar.mp3',
 'voice/intro_55_perim.mp3':'assets/voice/intro_55_perim.mp3',
 'voice/intro_56_spin.mp3':'assets/voice/intro_56_spin.mp3',
 'voice/intro_57_bones.mp3':'assets/voice/intro_57_bones.mp3',
 'voice/intro_58_magic.mp3':'assets/voice/intro_58_magic.mp3',
 'voice/intro_59_trans.mp3':'assets/voice/intro_59_trans.mp3',
 'voice/intro_60_graph.mp3':'assets/voice/intro_60_graph.mp3',
 'voice/intro_61_chance.mp3':'assets/voice/intro_61_chance.mp3',
 'voice/intro_62_overlay.mp3':'assets/voice/intro_62_overlay.mp3',
 'voice/intro_63_elapsed.mp3':'assets/voice/intro_63_elapsed.mp3',
 'voice/intro_64_section.mp3':'assets/voice/intro_64_section.mp3',
 'voice/intro_65_kado.mp3':'assets/voice/intro_65_kado.mp3',
 'voice/intro_66_frac.mp3':'assets/voice/intro_66_frac.mp3',
 'voice/intro_67_estimate.mp3':'assets/voice/intro_67_estimate.mp3',
 'voice/intro_68_venn.mp3':'assets/voice/intro_68_venn.mp3',
 'voice/intro_69_wakka.mp3':'assets/voice/intro_69_wakka.mp3',
 'voice/intro_70_takara.mp3':'assets/voice/intro_70_takara.mp3',
 'voice/intro_71_paths.mp3':'assets/voice/intro_71_paths.mp3',
 'voice/intro_72_nisemono.mp3':'assets/voice/intro_72_nisemono.mp3',
 'voice/intro_73_hozon.mp3':'assets/voice/intro_73_hozon.mp3',
 'voice/intro_74_angou.mp3':'assets/voice/intro_74_angou.mp3',
 'voice/intro_75_jiku.mp3':'assets/voice/intro_75_jiku.mp3',
 'voice/intro_76_tsukuru.mp3':'assets/voice/intro_76_tsukuru.mp3',
 'voice/intro_77_domino.mp3':'assets/voice/intro_77_domino.mp3',
 'voice/intro_78_tsunagu.mp3':'assets/voice/intro_78_tsunagu.mp3',
 'voice/intro_79_hitori.mp3':'assets/voice/intro_79_hitori.mp3',
 'voice/intro_80_amida.mp3':'assets/voice/intro_80_amida.mp3',
 'voice/intro_81_shaka.mp3':'assets/voice/intro_81_shaka.mp3',
 'voice/intro_82_pyramid.mp3':'assets/voice/intro_82_pyramid.mp3',
 'voice/intro_83_fillo.mp3':'assets/voice/intro_83_fillo.mp3',
 'voice/intro_84_kenken.mp3':'assets/voice/intro_84_kenken.mp3',
 'voice/intro_85_toriai.mp3':'assets/voice/intro_85_toriai.mp3',
 'voice/intro_86_hakyuu.mp3':'assets/voice/intro_86_hakyuu.mp3',
 'voice/intro_87_gokigen.mp3':'assets/voice/intro_87_gokigen.mp3',
 'voice/intro_88_kuromasu.mp3':'assets/voice/intro_88_kuromasu.mp3',
 'voice/intro_89_masyu.mp3':'assets/voice/intro_89_masyu.mp3',
 'voice/intro_90_squareit.mp3':'assets/voice/intro_90_squareit.mp3',
 'voice/intro_91_yinyang.mp3':'assets/voice/intro_91_yinyang.mp3',
 'voice/intro_92_kakuro.mp3':'assets/voice/intro_92_kakuro.mp3',
 'voice/intro_93_lits.mp3':'assets/voice/intro_93_lits.mp3',
 'voice/intro_94_yajilin.mp3':'assets/voice/intro_94_yajilin.mp3',
 'voice/level_01_level2.mp3':'assets/voice/level_01_level2.mp3',
 'voice/level_02_level3.mp3':'assets/voice/level_02_level3.mp3',
 'voice/level_03_level4.mp3':'assets/voice/level_03_level4.mp3',
 'voice/level_04_level5.mp3':'assets/voice/level_04_level5.mp3',
 'voice/level_05_level6.mp3':'assets/voice/level_05_level6.mp3',
 'voice/level_06_level7.mp3':'assets/voice/level_06_level7.mp3',
 'voice/level_07_level8.mp3':'assets/voice/level_07_level8.mp3',
 'voice/level_08_level9.mp3':'assets/voice/level_08_level9.mp3',
 'voice/level_09_level10.mp3':'assets/voice/level_09_level10.mp3',
 'voice/level_10_level11.mp3':'assets/voice/level_10_level11.mp3',
 'voice/level_11_level12.mp3':'assets/voice/level_11_level12.mp3',
 'voice/level_12_level13.mp3':'assets/voice/level_12_level13.mp3',
 'voice/level_13_level14.mp3':'assets/voice/level_13_level14.mp3',
 'voice/level_14_level15.mp3':'assets/voice/level_14_level15.mp3',
 'voice/level_15_level16.mp3':'assets/voice/level_15_level16.mp3',
 'voice/level_16_level17.mp3':'assets/voice/level_16_level17.mp3',
 'voice/level_17_level18.mp3':'assets/voice/level_17_level18.mp3',
 'voice/level_18_level19.mp3':'assets/voice/level_18_level19.mp3',
 'voice/level_19_level20.mp3':'assets/voice/level_19_level20.mp3',
 'voice/levelup_01_shitayo.mp3':'assets/voice/levelup_01_shitayo.mp3',
 'voice/levelup_02_yattane.mp3':'assets/voice/levelup_02_yattane.mp3',
 'voice/levelup_03_atarashii.mp3':'assets/voice/levelup_03_atarashii.mp3',
 'voice/milestone_01_level5.mp3':'assets/voice/milestone_01_level5.mp3',
 'voice/milestone_02_level10.mp3':'assets/voice/milestone_02_level10.mp3',
 'voice/milestone_03_level15.mp3':'assets/voice/milestone_03_level15.mp3',
 'voice/milestone_04_level20.mp3':'assets/voice/milestone_04_level20.mp3',
 'voice/return_01_modotte.mp3':'assets/voice/return_01_modotte.mp3',
 'voice/stepdown_01_yasashiku.mp3':'assets/voice/stepdown_01_yasashiku.mp3',
 'voice/stepdown_02_kokokara.mp3':'assets/voice/stepdown_02_kokokara.mp3',
 'voice/stepup_01_omedetou.mp3':'assets/voice/stepup_01_omedetou.mp3',
 'voice/stepup_02_sugoine.mp3':'assets/voice/stepup_02_sugoine.mp3',
 'voice/stepup_03_muzukashiku.mp3':'assets/voice/stepup_03_muzukashiku.mp3',
 'voice/sympathy_01_muzukashii.mp3':'assets/voice/sympathy_01_muzukashii.mp3',
 'voice/sympathy_02_tokoro.mp3':'assets/voice/sympathy_02_tokoro.mp3',
 'voice/sympathy_03_kiminara.mp3':'assets/voice/sympathy_03_kiminara.mp3',
 'voice/sympathy_04_yukkuri.mp3':'assets/voice/sympathy_04_yukkuri.mp3',
 'voice/sympathy_05_tokuni.mp3':'assets/voice/sympathy_05_tokuni.mp3',
 'voice/sympathy_06_aseranai.mp3':'assets/voice/sympathy_06_aseranai.mp3'
};
let ctx,master,voicePlayer,voiceId=0,unlocked=false,soundNodes=[];
const BGM_DATA={
 's1':'assets/bgm/s1.mp3',
 's2':'assets/bgm/s2.mp3',
 's3a':'assets/bgm/s3a.mp3',
 's3b':'assets/bgm/s3b.mp3',
 's4':'assets/bgm/s4.mp3',
 's5':'assets/bgm/s5.mp3',
 's6':'assets/bgm/s6.mp3',
 'jingle':'assets/bgm/jingle.mp3',
 'top':'assets/bgm/top.mp3',
 'top_sub':'assets/bgm/top_sub.mp3'
};
const BGM_XF=2, BGM_TRACKS={
 s1:{length:47.2,volume:28},s2:{length:51.6667,volume:18},
 s3a:{length:66.6,volume:22},s3b:{length:92.5,volume:20},
 s4:{length:70.7368,volume:18},s5:{length:21.6,volume:26},s6:{length:61.3,volume:22},
 top:{length:11.292,volume:22},top_sub:{length:10.574,volume:20}
};
const bgmBuffers=new Map(),bgmSources=new Set(),bgmDucks=new Set();
let bgmFilter,bgmBus,bgmInput,jingleInput,bgmCurrent=null,bgmPending=null,bgmResume=false;
let bgmVolume=0,bgmDuckLevel=null,bgmVoiceEnd=null,bgmPartKey=null,bgmBeforeAward=null;
let bgmJinglePending=null;
function bgmBuffer(key){
 if(!bgmBuffers.has(key)){
  // Cache the in-flight decode too. A later tap can retry a failed request.
  const load=fetch(BGM_DATA[key]).then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data))
   .catch(error=>{bgmBuffers.delete(key);throw error});
  bgmBuffers.set(key,load)
 }
 return bgmBuffers.get(key)
}
function bgmInit(){
 if(bgmBus)return;
 bgmFilter=ctx.createBiquadFilter();
 bgmFilter.type='lowpass';bgmFilter.frequency.value=18000;
 bgmBus=ctx.createGain();bgmBus.gain.value=0;bgmBus.connect(master);
 // Music: sources -> bgmInput -> shared lowpass (ducking) -> bgmBus -> master.
 // The jingle bypasses the filter and bus: it connects straight to master so
 // the ducking lowpass never muffles it (fixed in verification; the original
 // 4-channel splitter/merger routing was replaced with this plain chain).
 bgmInput=ctx.createGain();bgmInput.connect(bgmFilter);bgmFilter.connect(bgmBus);
 jingleInput=master
}
function bgmRamp(param,value,seconds,t=ctx.currentTime){
 const from=param.value;
 param.cancelScheduledValues(t);
 param.setValueAtTime(from,t);
 param.linearRampToValueAtTime(value,t+seconds)
}
function bgmSetVolume(volume,seconds){
 if(volume===bgmVolume)return;
 bgmVolume=volume;
 if(bgmDuckLevel===null)bgmRamp(bgmBus.gain,volume/100,seconds)
}
function bgmDuck(level,seconds){
 if(!ctx||!master||!state.sound||document.hidden)return;
 bgmInit();
 // Hold the lowest level until the last overlapping sound finishes.
 if(bgmDuckLevel===null||level<bgmDuckLevel){
  bgmDuckLevel=level;
  bgmRamp(bgmBus.gain,level/100,.06);
  bgmRamp(bgmFilter.frequency,1500,.06)
 }
 function release(){
  if(!bgmDucks.delete(timer))return;
  clearTimeout(timer);
  if(bgmDucks.size)return;
  bgmDuckLevel=null;
  bgmRamp(bgmBus.gain,bgmVolume/100,.15);
  bgmRamp(bgmFilter.frequency,18000,.15)
 }
 const timer=setTimeout(release,seconds*1000);
 bgmDucks.add(timer);
 return release
}
function bgmVoiceStart(seconds=4){
 bgmVoiceEnd?.();
 bgmVoiceEnd=bgmDuck(7,seconds)
}
function bgmWatchVoice(player,speech=false){
 if(speech)bgmVoiceStart();
 const release=bgmVoiceEnd,event=speech?'end':'ended';
 if(!release)return;
 function finish(){
  player.removeEventListener(event,finish);
  player.removeEventListener('error',finish);
  if(bgmVoiceEnd===finish)bgmVoiceEnd=null;
  release()
 }
 bgmVoiceEnd=finish;
 player.addEventListener(event,finish);
 player.addEventListener('error',finish)
}
function bgmSource(buffer,run,end){
 const source=ctx.createBufferSource(),envelope=ctx.createGain();
 source.buffer=buffer;source.connect(envelope);
 envelope.gain.value=0;
 envelope.connect(run?bgmInput:jingleInput);
 const node={source,gain:envelope.gain,run,end};
 bgmSources.add(node);
 source.onended=()=>{
  bgmSources.delete(node);source.disconnect();envelope.disconnect()
 };
 return node
}
function bgmStop(seconds,all=false){
 const t=ctx.currentTime,end=t+seconds;
 clearTimeout(bgmCurrent?.timer);
 for(const node of bgmSources){
  if((!all&&node.run!==bgmCurrent)||node.end<=end)continue;
  bgmRamp(node.gain,0,seconds,t);
  node.source.stop(end);node.end=end
 }
 bgmCurrent=null
}
function bgmLoop(run,buffer,fade,offset){
 const length=BGM_TRACKS[run.key].length;
 function schedule(t,skip,attack){
  const next=t+length-skip,end=next+BGM_XF;
  const {source,gain}=bgmSource(buffer,run,end);
  gain.setValueAtTime(0,t);
  gain.linearRampToValueAtTime(1,t+attack);
  gain.setValueAtTime(1,next);
  gain.linearRampToValueAtTime(0,end);
  source.start(t,skip);source.stop(end);
  return next
 }
 // Only the audio clock determines loop boundaries. Queue one cycle ahead.
 function ahead(next){
  if(run!==bgmCurrent)return;
  const start=Math.max(next,ctx.currentTime);
  const following=schedule(start,0,BGM_XF);
  function check(){
   if(run!==bgmCurrent)return;
   const wait=start-ctx.currentTime;
   if(wait>.01)run.timer=setTimeout(check,wait*1000);
   else ahead(following)
  }
  check()
 }
 ahead(schedule(ctx.currentTime,offset,fade))
}
function bgmPlayJingle(){
 const pending=bgmJinglePending={};
 bgmBuffer('jingle').then(buffer=>{
  if(pending!==bgmJinglePending||page!=='award'||!state.sound||document.hidden)return;
  bgmJinglePending=null;
  const {source,gain}=bgmSource(buffer,null,ctx.currentTime+9);
  bgmRamp(gain,.26,.06);
  bgmDuck(7,9);source.start()
 }).catch(error=>console.warn('jingle',error))
}
function bgmPlayKey(next=null){
 const type=next?questionType(next):q.type,id=roomOf(type);
 if(id==='kazu')return 's2';
 if(id==='ronri')return 's4';
 if(type==='shape')return 's3a';
 if(type==='blocks')return 's3b';
 const legacy=next?legacyLevel(questionSpec(next).lv):q.legacy??legacyLevel(q.level);
 return legacy>=3?'s3b':'s3a'
}
function bgmPreparePart(s,complete){
 bgmPartKey=complete?'s5':bgmPlayKey(s);
 if(complete){
  bgmBeforeAward={full:albumItems().every(item=>item.owned),badge:state.badgePending}
 }
}
function bgmScene(){
 switch(page){
  case 'scene':return sceneDest==='forest'||sceneDest==='mountain'?'top_sub':'top';
  case 'home':case 'room':return 's1';
  case 'play':return bgmPlayKey();
  case 'part':return bgmPartKey;
  case 'award':case 'break':return 's5';
  case 'view':return 's6';
  default:return null
 }
}
function bgmSync(){
 const before=page==='award'?bgmBeforeAward:null;
 if(before)bgmBeforeAward=null;
 if(!ctx||!master)return;
 const key=state.sound&&!document.hidden?bgmScene():null;
 if(!key){
  bgmPending=bgmJinglePending=null;
  bgmResume=document.hidden||page==='parent';
  bgmStop(.4,true);
  bgmVoiceEnd?.();
  for(const timer of bgmDucks)clearTimeout(timer);
  bgmDucks.clear();bgmDuckLevel=null;
  if(bgmBus){
   bgmVolume=0;
   bgmRamp(bgmBus.gain,0,.4);
   bgmRamp(bgmFilter.frequency,18000,.15)
  }
  return
 }
 bgmInit();
 if(before&&((!before.full&&albumItems().every(item=>item.owned))||(!before.badge&&state.badgePending)))bgmPlayJingle();
 const volume=BGM_TRACKS[key].volume;
 if(bgmCurrent?.key===key){
  bgmPending=null;
  bgmSetVolume(volume,.3);
  return
 }
 if(bgmPending?.key===key)return;
 const pending=bgmPending={key};
 const fade=bgmResume ? .6 : page==='part' ? (key==='s5' ? .8 : 1) : 1.2;
 bgmBuffer(key).then(buffer=>{
  if(pending!==bgmPending||document.hidden||!state.sound)return;
  bgmPending=null;bgmResume=false;
  if(bgmCurrent)bgmStop(fade);
  bgmCurrent={key};
  bgmSetVolume(volume,bgmVolume?fade:.06);
  bgmLoop(bgmCurrent,buffer,fade,page==='break'?11:0)
 }).catch(error=>{
  if(pending===bgmPending)bgmPending=null;
  console.warn('BGM',key,error)
 })
}

function unlock(){
 try{
  if(!ctx){
   ctx=new (window.AudioContext||window.webkitAudioContext)();
   master=ctx.createGain();master.connect(ctx.destination);master.gain.value=state.sound?1:0;
   const src=ctx.createBufferSource();src.buffer=ctx.createBuffer(1,1,ctx.sampleRate);src.connect(master);src.start()
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
 }catch{}
 if(!unlocked&&'speechSynthesis' in window){
  unlocked=true;
  try{let start=new SpeechSynthesisUtterance(' ');start.lang='ja-JP';start.volume=0;speechSynthesis.speak(start)}catch{}
 }
 bgmSync()
}
let cancelClip=null;
function stopVoice(){
 cancelClip?.();
 bgmVoiceEnd?.();
 voiceId++;
 if(voicePlayer)voicePlayer.pause();
 if('speechSynthesis' in window)speechSynthesis.cancel();
}
function stopTones(){
 for(let n of soundNodes)try{n.stop()}catch{}
 soundNodes=[]
}
function quiet(){stopVoice();stopTones()}
// 1クリップの寿命を再生要求に結び付け、端末の停止・画面離脱で残りも取り消す。
const waitMs=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function playVoice(kind){
 if(!state.sound||document.hidden)return Promise.resolve(false);
 const choices=VOICE_CLIPS[kind];
 if(!choices)return Promise.resolve(false);
 const index=choices.length===1?0:pick(choices.map((_,i)=>i).filter(i=>i!==lastVoiceIndex[kind]));
 lastVoiceIndex[kind]=index;
 const [name,text]=choices[index],clip=RECORDINGS[name];
 stopVoice();
 const id=++voiceId;
 bgmVoiceStart(kind.startsWith('intro_')&&clip?5:4);
 return new Promise(resolve=>{
  let audio,utterance;
  let timer=setTimeout(()=>{finish(true);stopVoice()},5000);
  function finish(ok){
   if(cancelClip!==cancel)return;
   clearTimeout(timer);cancelClip=null;
   if(audio)audio.onended=audio.onpause=audio.onerror=audio.onloadedmetadata=null;
   if(utterance)utterance.onend=utterance.onerror=null;
   bgmVoiceEnd?.();resolve(ok)
  }
  function cancel(){finish(false)}
  cancelClip=cancel;
  function speak(){
   if(id!==voiceId||utterance||cancelClip!==cancel)return;
   if(audio)audio.onended=audio.onpause=audio.onerror=null;
   clearTimeout(timer);timer=setTimeout(()=>{finish(true);stopVoice()},4000+text.length*400);
   if(!('speechSynthesis' in window)){finish(true);return}
   try{
    const u=utterance=new SpeechSynthesisUtterance(text);u.lang='ja-JP';u.rate=1.14;u.pitch=1.16;
    const jp=speechSynthesis.getVoices().find(v=>v.localService&&/^ja/i.test(v.lang));if(jp)u.voice=jp;
    bgmWatchVoice(u,true);
    u.onend=u.onerror=()=>finish(true);
    speechSynthesis.cancel();speechSynthesis.speak(u)
   }catch{finish(true)}
  }
  if(!clip)return speak();
  try{
   audio=voicePlayer??=new Audio();bgmWatchVoice(audio);
   audio.onended=()=>finish(true);
   // 前の src の pause が遅れて届く場合がある。
   audio.onpause=()=>{if(audio.paused&&!audio.error)finish(true)};
   audio.onerror=speak;audio.defaultPlaybackRate=1;audio.src=clip;audio.playbackRate=1;
   audio.onloadedmetadata=()=>{if(isFinite(audio.duration)){clearTimeout(timer);timer=setTimeout(()=>{finish(true);stopVoice()},audio.duration*1000+2500)}};
   audio.play().catch(speak)
  }catch{speak()}
 })
}
async function playVoiceQueue(kinds){
 for(const kind of kinds)if(!await playVoice(kind))break
}
function guideLast(remaining){
 if(remaining===1)playVoice('guide_07')
}
// Web Audio effects.
function tone(hz,delay=0,len=.19,volume=.082){
 if(!ctx||!state.sound)return;
 const t=ctx.currentTime+delay,o=ctx.createOscillator(),v=ctx.createGain();
 o.type='sine';o.frequency.value=hz;v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(volume,t+.018);
 v.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(v);v.connect(master);o.start(t);o.stop(t+len+.03);
 soundNodes.push(o);o.onended=()=>{soundNodes=soundNodes.filter(a=>a!==o);o.disconnect();v.disconnect()}
}

function fanfare(){
 bgmDuck(12,.8);
 quiet();[523,659,784,1047].forEach((v,i)=>tone(v,i*.085,.34,.082));return playVoice('praise')
}

// 部屋の情報。型の並びは起動時にレジストリから設定する。
const ROOMS={
 kazu:{tag:'かず',tint:'#ffedf4',chip:'#fe62ac',field:'#13ce89',bar:'#106954',
  items:['cake','parfait','donut']},
 zukei:{tag:'ずけい',tint:'#efffe7',chip:'#00b563',field:'#192852',bar:'#101c3e',
  items:['house','clock','castle']},
 ronri:{tag:'ろんり',tint:'#e5f7ff',chip:'#00aef1',field:'#84dffd',bar:'#23769d',
  items:['rocket','boat','train','robot','snowman','hedgehog']}
};
const roomIds=Object.keys(ROOMS);
let TYPES;
const roomOf=type=>roomIds.find(r=>ROOMS[r].types.includes(type));
const modules=Object.create(null);
const byType=f=>Object.fromEntries(TYPES.map(t=>[t,f(t)]));
function registerType(id,definition){
 if(modules[id]||(TYPES&&!roomOf(id)))throw Error('型の登録を確認してください '+id);
 modules[id]=definition
}
const playable=t=>!!modules[t]&&state.unlocked[t];
// 従来のBGM区分と中断データの読み取り用。
const legacyLevel=lv=>lv<=2?1:lv<=4?2:lv<=7?3:4;
function nearestLevel(lv,accept){
 return seq(20,i=>i+1).sort((a,b)=>Math.abs(a-lv)-Math.abs(b-lv)).find(accept)??lv
}
const formatFor=t=>modules[t.type].formats?.[t.format]||modules[t.type];
const game=()=>formatFor(q);
const initialDiff=(lv=DEFAULT_LEVEL)=>({lv,st:1,up:0,miss:0,down:false,att:0,fc:0});
function sessionKey(mode,type,itemId,fixed){
 return [mode,type,itemId,fixed?fixed.lv+'-'+fixed.st:null].join('/')
}
const albumSlot=(id,room)=>({id,room,owned:false,stars:0,type:null,parts:[],color:null});
function fresh(startLevel=DEFAULT_LEVEL){
 // 星飾りの巻も同じ完成記録を使う。旧12件のIDと並び順は固定。
 const volume=suffix=>roomIds.flatMap(room=>ROOMS[room].items.map(id=>albumSlot(id+suffix,room)));
 return {events:[],daily:{},logVer:2,flags:{},sound:true,serial:0,last:{},startLevel,restMinutes:20,playSeconds:0,
  diff:byType(()=>initialDiff(startLevel)),maxLv:byType(()=>startLevel),
  unlocked:byType(t=>ROOMS[roomOf(t)].types[0]===t),sessions:0,badgePending:false,
  album:volume(''),albumExtra:volume('-star'),
  session:null,parked:{},pause:false,lastRun:null}
}

let state,storageOK=true;
let loadFailed=false,restoring=false;
const albumItems=()=>state.album.concat(state.albumExtra);
let page='home',room=null,q,locked=false,drag=null,hold=null,visit=null,lastPage;
let focusType=null,assembly=null;
let albumPage=0,roomPage=0,debugReturn=null,visibleSince=null;
const persistent=()=>debugReturn?.state??state;
function measureTime(){
 const now=performance.now(),data=persistent();
 if(visibleSince!==null)data.playSeconds+=(now-visibleSince)/1000;
 visibleSince=document.visibilityState==='visible'?now:null;
 return data
}
// 盤面側で開始したタイマーを画面遷移や入力時にも解除する。
const timers={stable:null,idle:undefined,tick:undefined,reset:undefined};
function save(){
 const data=measureTime();
 // お試し中も表示時間は計測し、保存への反映は通常画面に戻ってからにする。
 if(debugReturn||loadFailed||restoring)return;
 try{
  const raw=JSON.stringify(data);
  localStorage.setItem(KEY,raw);storageOK=true;
  try{localStorage.setItem(KEY+'_shadow',raw)}catch{}
 }catch{storageOK=false}
}
function day(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const EVENT_LIMIT=2000;
function addDaily(daily,e){
 // 起動だけの日も、旧集計と同じく全列が 0 の行を残す。
 const row=daily[e.day]??=Array(5).fill(0);
 if(e.event==='session_complete')row[0]++;
 if(e.event==='first_answer'&&e.ok)row[1]++;
 if(e.event==='correct'&&e.hints>0)row[2]++;
 if(e.event==='replay')row[3]++;
 if(e.event==='view_open'&&!e.automatic)row[4]++
}
function log(event,data={}){
 const e={event,time:Date.now(),day:day(),...data};
 state.events.push(e);
 // 移行を取り消した場合は、次回の再試行に備えて全件を保持する。
 if(state.daily){
  addDaily(state.daily,e);
  if(state.events.length>EVENT_LIMIT)state.events.splice(0,state.events.length-EVENT_LIMIT)
 }
 save()
}
function migrateLog(raw){
 delete state.daily;
 delete state.logVer;
 try{
  if(localStorage.getItem(KEY+'_premig')===null)localStorage.setItem(KEY+'_premig',raw)
 }catch{}
 // 検証が済むまで、メモリ上の全履歴と控えには触れない。
 let written=false;
 try{
  const expected=totals(),daily=Object.create(null);
  for(const e of state.events)addDaily(daily,e);
  if(JSON.stringify(dailyRows(daily))!==JSON.stringify(expected))return;
  const events=state.events.slice(-EVENT_LIMIT);
  localStorage.setItem(KEY,JSON.stringify({...state,daily,events,logVer:2}));
  written=true;
  const check=JSON.parse(localStorage.getItem(KEY));
  if(check?.logVer!==2||!Array.isArray(check.events)||check.events.length!==events.length||
     JSON.stringify(check.daily)!==JSON.stringify(daily))throw Error('日別記録の保存を確認できません');
  Object.assign(state,{daily,events,logVer:2})
 }catch{
  if(written)try{localStorage.setItem(KEY,raw)}catch{}
 }
}
function questionEvent(name,extra={}){
 log(name,{session:state.session.id,id:q.id,type:q.type,level:q.level,st:q.st,...extra})
}
// 1問につき win から一度。下降から復帰するまでさらに下げることはない。
function progress(type,first){
 const d=state.diff[type];
 let event=null;
 if(!['room','scene'].includes(state.session?.mode))return {event,lv:d.lv};
 d.att++;
 if(first){
  d.fc++;d.miss=0;d.up++;
  if(d.down&&d.up>=3){
   d.st++;d.down=false;event='return'
  }else if(!d.down&&d.up>=5){
   if(d.st<5){d.st++;event='stepup'}
   else if(d.lv<20){
    d.lv++;d.st=1;event='levelup';
    state.maxLv[type]=Math.max(state.maxLv[type],d.lv)
   }
  }
  if(event)d.up=0
 }else{
  d.up=0;
  if(!d.down&&++d.miss>=3){
   d.miss=0;
   if(d.st>1){d.st--;d.down=true;event='stepdown'}
  }
 }
 return {event,lv:d.lv}
}

// 図鑑には各問の再出題条件を残す。
function descriptor(t){
 const m=modules[t.type];
 return {type:t.type,level:t.level,st:t.st,legacy:t.legacy,id:t.id,...(formatFor(t).describe||m.describe)(t)}
}
const questionType=s=>s.plan?.[s.done.length]??s.type;
function questionSource(s,type){
 const src=s.sources?.[s.done.length];
 // 再プレイで差し替えた型に元の型の出題条件を渡さない。
 return src?.type===type?src:undefined
}
function questionSpec(s,type=questionType(s)){
 const m=modules[type],src=questionSource(s,type),{lv,st}=s.fixedSpec??state.diff[type];
 return m.spec(m.levelFor?.(lv,src)??lv,st)
}
function generateTask(type){
 const s=state.session,m=modules[type],src=questionSource(s,type);
 const requested=(s.fixedSpec??state.diff[type]).lv,cfg=questionSpec(s,type),{lv:level,st,legacy}=cfg;
 // 重複の引き直しも含め、生成エラーによる再試行は型ごとに6回まで。
 let failures=0,firstError;
 const make=()=>{
  while(failures<=6){
   try{return m.generate(cfg,src)}
   catch(error){if(failures++===0)firstError=error}
  }
 };
 const signature=task=>JSON.stringify(descriptor({...task,type,level,st,legacy}));
 let task=make();
 if(!task)return {error:firstError};
 const previous=!s.done.length&&albumItems().find(a=>a.id===s.itemId&&a.owned);
 for(let t=0;!src&&t<6;t++){
  if(state.last[type]!==signature(task)&&(!previous||previous.color!==m.describe(task).color))break;
  const next=make();
  if(!next)break;
  task=next
 }
 state.last[type]=signature(task);
 return {task,m,src,requested,level,st,legacy}
}
function newQuestion(type){
 const s=state.session;
 let result=generateTask(type);
 if(!result.task){
  const original=type,error=result.error,index=s.done.length;
  const used=new Set([...(s.plan||[]),...s.done.map(p=>p.type)]);
  const others=ROOMS[roomOf(type)].types.filter(t=>t!==type&&playable(t));
  others.sort((a,b)=>used.has(a)-used.has(b));
  for(const candidate of others){
   // 生成器が参照する過去問も候補の型に合わせる。
   s.type=candidate;
   result=generateTask(candidate);
   if(result.task)break
  }
  if(!result.task){s.type=original;throw error}
  type=s.type;
  if(s.plan)s.plan[index]=type;
  log('generate_failed',{session:s.id,type:original,replacement:type,index})
 }
 const {task,m,src,requested,level,st,legacy}=result;
 q={type,level,st,legacy,id:VARIANT+'-'+(++state.serial),errors:0,first:null,...task};s.current=q;s.touched=false;
 if(s.plan&&s.mode!=='replay')playVoice('intro_'+type);
 questionEvent('question',{replayOf:src?.id||null,requested});show('play');
 // 再プレイで型が差し替わると src がなくても再プレイのまま。
 m.onShow?.(q,{replay:s.mode==='replay'||!!src})
}
// A detour through another room or a replay never consumes an unfinished set.
function park(){
 const s=state.session;
 if(s){state.parked[s.key]=s;state.session=null;save()}
 q=null
}
function nextItem(room){
 const items=albumItems(),empty=items.find(a=>a.room===room&&!a.owned);
 if(empty)return empty;
 const ids=new Set(items.map(a=>a.id)),designs=ROOMS[room].items;
 for(let i=0;i<=ids.size;i++){
  const id=designs[i%designs.length]+'-x'+(2+Math.floor(i/designs.length));
  if(ids.has(id))continue;
  const item=albumSlot(id,room);
  state.album.push(item);
  return item
 }
}
function start(type,mode='room',itemId=null,fixedSpec=null){
 if(locked||!modules[type]||mode==='room'&&!playable(type))return;
 park();room=roomOf(type);
 const key=sessionKey(mode,type,itemId,fixedSpec);
 const item=mode==='replay'?albumItems().find(a=>a.id===itemId):nextItem(room);
 // 自動出題は毎回新しいセット。部屋からは従来の中断分を優先して再開する。
 let s=mode==='scene'?null:state.parked[key];
 if(mode==='room'&&!s)s=state.parked[sessionKey('scene',type,null,null)];
 if(!s){
  s={key,id:VARIANT+'s'+(++state.serial),mode,type,fixedSpec,itemId:item.id,
   sources:mode==='replay'?item.parts:null,done:[],current:null};
  if(mode==='scene'||mode==='room'){
   const pool=mode==='scene'?TYPES:ROOMS[room].types;
   s.plan=[type,...shuffle(pool.filter(t=>t!==type)).slice(0,SESSION_LENGTH-1)]
  }else if(mode==='replay')s.plan=item.parts.map(p=>p.type);
  state.session=s;
  log('session_start',{session:s.id,mode,type,item:item.id,fixedSpec});
  if(s.sources)log('replay',{source:s.sources[0].id,item:item.id,type,session:s.id});
  if(!s.plan||mode==='replay')playVoice('intro_'+type)
 }else{
  delete state.parked[s.key];
  if(mode!=='replay')s.itemId=item.id;
  state.session=s;log('resume',{session:s.id})
 }
 advance()
}
function advance(){
 const s=state.session;
 // 入口のキーは固定し、出題時と中断からの復帰時に表示用の部屋を合わせる。
 s.type=questionType(s);room=roomOf(s.type);
 if(!s.current)return newQuestion(s.type);
 q=s.current;game().resume?.(q);show('play');game().onShow?.(q,{resumed:true})
}
function firstAnswer(ok){
 if(q.first!==null)return;
 q.first=ok;
 // fit と balloon は誤答の記録と案内の間にアニメーションを挟む。
 if(!ok&&q.level>=7)q.sympathyPending=true;
 questionEvent('first_answer',{ok})
}
function firstMissVoice(){
 const kind=!q.sympathyPending?'guide_08':q.level>=11?'sympathy_high':'sympathy';
 delete q.sympathyPending;playVoice(kind)
}
function wrong(detail){
 firstAnswer(false);q.errors++;
 const stage=Math.min(q.errors,2);
 q.hint=game().hint(q,detail,stage);
 questionEvent('hint',{stage,attempt:q.errors});
 quiet();tone(392,0,.45,.062);drawPuzzle();
 if(stage===1)firstMissVoice();
 else if(q.errors===2)playVoice('encourage')
}

// Layout in the 1180 × 820 coordinate system of #world.
const CX=590,CY=436,TY=686,HEADER=56;
const levelUpIcon=line('M-18 13H-6V5H6V-3H18',sky,4.5)+path('M12 -15L18 -7H6Z',sky);
const icons={
 home:path('M-17 -2V18H-5V4H5V18H17V-2L0 -18Z',sky)+line('M-23 0L0 -20L23 0',sky,6),
 close:line('M-8 -9L8 9M-8 9L8 -9','#ffe977',5),
 sound:path('M-19 -6H-11L-1 -15V15L-11 6H-19Z',sky,sky,2)+line('M6 -7Q13 0 6 7M12 -13Q25 0 12 13',sky,3.8),
 muted:path('M-19 -6H-11L-1 -15V15L-11 6H-19Z',sky,sky,2)+line('M7 -6L19 6M7 6L19 -6',sky,4),
 full:line('M-16 -4V-13H-7M7 -13H16V-4M16 4V13H7M-7 13H-16V4',sky,4.5),
 lvUp:levelUpIcon,
 lvDown:group('',levelUpIcon,'transform="scale(1 -1)"'),
 parent:repeat(8,i=>g(0,0,box(-3.2,-17,6.4,10,1.8,sky),1,i*45))+path('M-13 0A13 13 0 1 1 13 0A13 13 0 1 1 -13 0M-5 0A5 5 0 1 0 5 0A5 5 0 1 0 -5 0',sky),
 rhythm:dot(-5,6,5.4,sky)+line('M-1 6V-10L7 -8M-13 11A17 17 0 1 1 13 11',sky,3.3)+path('M5 5L11 16L20 8Z',sky),
 play:path('M-16 -24Q-16 -32 -8 -28L29 -5Q36 0 29 5L-8 28Q-16 32 -16 24Z',sky),
 album:box(-37,-42,74,86,8,'#155998')+box(-32,23,66,16,5,sky)+box(-37,-43,74,74,7,'#279cf1','#175d96',3)+
  line('M-23 -40V28','#126eb7',4)+g(7,-6,path(starShape(22),sun,'#ffb527',2))+path('M10 32V50L18 45L25 50V32','#fb6447'),
 rotate:line('M-12 5A13 13 0 1 1 13 -1','#276397',4)+path('M3 -3L13 7L20 -6Z','#276397')
};
function action(act,art,label,attrs=''){return `<g role="button" aria-label="${label}" data-act="${act}" ${attrs}>${art}</g>`}
function soundIcon(){return icons[state.sound?'sound':'muted']}
function control(x,act,icon,label){
 // 系列の「もういちど聴く」は全画面と同じ位置なので、レベル操作の右に置く。
 if(act==='rhythm'&&x===177)x=378;
 const art=box(-26,-19,52,38,9,'#0004');
 return g(x,HEADER/2,action(act,box(-32,-27,64,54,8,'transparent')+art+icon,label))
}
function controls(){
 return control(110,'sound',group('audio',soundIcon(),'id="soundIcon"'),'音の切り替え')+
  (debugReturn?words(1060,27,'デバッグ',23,sky):control(1137,'parent',icons.parent,'保護者用 長押し'))
}
function bar(title,fill){
 return box(0,0,1180,HEADER,0,fill)+control(43,'home',icons.close,debugReturn?'デバッグに戻る':'ホーム')+controls()+title
}
function pad(w,h,top=sky,base='#c2edeb',r=26){
 return box(-w/2,-h/2+10,w,h,r,'#164e693d')+box(-w/2,-h/2+6,w,h,r,base)+box(-w/2,-h/2,w,h,r,top)
}

function drawField(){
 const field=page==='play'?(game().field||ROOMS[room].field):page==='home'?sky:
  page==='room'?ROOMS[room].tint:page==='break'||page==='part'?'#ffefac':'#83def9';
 world.style.backgroundColor=page==='scene'?'#192852':field;
 bg.innerHTML=box(0,0,1180,820,page==='home'?30:0,page==='home'?'#fc6727':field)+
  (page==='play'&&game().background?game().background():'')
}
function caption(y,text,size,fill){
 return `<text x="0" y="${y}" font-size="${size}" ${paint(fill,fill,size*.036)}>${text}</text>`
}

// デモと同じく足元を固定し、歩幅に合わせて背景を送る。
const scenePlaces=['castle','sea','forest','mountain','space',
 'castletown','desert','flowerfield','snowfield','cave','clouds','sunset_beach','waterfall',
 'autumn_village','lake','night_festival','ranch','bamboo','iceworld','library','volcano',
 'garden','lighthouse','market','railway'];
const originalScenes=new Set(scenePlaces.slice(0,5)); // 既存5枚だけは表示枠と同じ縦横比。
const sceneSlice='preserveAspectRatio="xMidYMid slice"';
const sceneTravel=1044; // 8コマ×4周。隣り合う背景は端の136だけを重ねる。
const SKIT_RATE=0.2,VAR_FRONT_RATE=0.5;
const sceneFronts=[
 'var_dress_hoshizora','var_dress_kiiro','var_dress_midori','var_dress_mizuiro','var_dress_murasaki','var_dress_shirokin',
 'var_spring','var_summer','var_winter','var_rain','var_pajama','var_halloween',
 'expr_egao','expr_hohoemi','expr_naku','expr_okoru','expr_odoroku','expr_tereru','expr_wink','expr_nemui'
];
const sceneSkits=[
 {id:'act_tag',count:4,box:[-236,-15,472,300]},
 {id:'act_dance',count:4,box:[-200,-15,400,300]},
 {id:'act_catch',count:3,box:[-130,-15,260,300]},
 {id:'skit_scold',count:4,box:[-236,-15,472,300]},
 {id:'act_fall',count:3,box:[-130,-15,260,300]},
 {id:'act_ice',count:3,box:[-236,-15,472,300]},
 {id:'act_rain',count:4,box:[-236,-15,472,300]},
 {id:'act_hide',full:true}
];
// 出題用の Math.random は従来の出発地・到着地・色の3回だけ。追加の抽選は独立させる。
const sceneRandom=()=>crypto.getRandomValues(new Uint32Array(1))[0]/2**32;
const scenePick=items=>items[Math.floor(sceneRandom()*items.length)];
// 同じタブでの再読み込み時だけ前回IDを引き継ぐ。学習記録には含めない。
const skitTabKey='sansu-honkaku/v18/lastSkit';
let lastSkitId=null;
function chooseSkit(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||sceneRandom()>=SKIT_RATE)return null;
 if(!lastSkitId)try{lastSkitId=sessionStorage.getItem(skitTabKey)}catch{}
 const skit=scenePick(sceneSkits.filter(s=>s.id!==lastSkitId));
 lastSkitId=skit.id;
 try{sessionStorage.setItem(skitTabKey,lastSkitId)}catch{}
 return skit
}
let sceneDest=null; // 到着地（場所2）。トップ画面BGMの曲分けに使う。
function sceneArt(){
 const from=pick(scenePlaces),to=pick(scenePlaces.filter(place=>place!==from));
 sceneDest=to;
 const base=pick(['pink','blue']),skit=chooseSkit();
 const variation=sceneRandom()<VAR_FRONT_RATE?scenePick(sceneFronts):null;
 const color=variation?'pink':base,walk=color==='pink'?'walk_r':'walk_blue';
 const image=(file,x,y,w,h,attr='')=>
  `<image href="assets/scene/${file}" x="${x}" y="${y}" width="${w}" height="${h}" ${attr}/>`;
 const defs=`<defs>
  <clipPath id="sceneBounds"><rect width="1180" height="820"/></clipPath>
  <clipPath id="sceneArrival"><rect x="${sceneTravel}" width="1180" height="820"/></clipPath>
  <linearGradient id="sceneBlend" gradientUnits="userSpaceOnUse" x1="1180" x2="1181">
   <stop stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="white"/>
  </linearGradient>
  <mask id="sceneEdge"><rect width="2360" height="820" fill="url(#sceneBlend)"/></mask>
 </defs>`;
 const backdrop=(place,x,attr='')=>{
  if(originalScenes.has(place))return image(place+'.svg',x,0,1180,820,attr);
  // 外部SVG自身の meet で上下に帯が出るブラウザでも、原画の比率で描いて中央を切り抜く。
  const width=820*960/540,bounds=x?'sceneArrival':'sceneBounds';
  return image(place+'.svg',x+(1180-width)/2,0,width,820,
   `${sceneSlice} clip-path="url(#${bounds})" ${attr}`)
 };
 const views=group('scenery',backdrop(from,0)+backdrop(to,sceneTravel,'mask="url(#sceneEdge)"'));
 // 正面はどちらのキャンバスも下端中央が (0,270)。歩行と寸劇は別々に切り替える。
 const front=variation?image('front_'+variation+'.png',-180,-120,360,390):
  image('front_'+color+'.png',-80,0,160,270);
 const hidden='visibility="hidden"';
 const steps=skit?'':image('turn_'+color+'.png',-80,0,160,270,hidden)+
  repeat(8,i=>image(walk+'_0'+(i+1)+'.png',-100,-15,200,300,hidden));
 const frames=skit&&!skit.full?group('skit',repeat(skit.count,i=>
  image('skit/'+skit.id+'_0'+(i+1)+'.png',...skit.box,hidden))):'';
 const figure=group('poses',oval(0,270,56,6.6,'#12265938')+front+steps)+frames;
 const art=views+g(CX,307,figure,410/270,0,'id="princess"');
 // かくれんぼは背景・影も含めて一枚絵と入れ替える。
 const journey=skit?.full?group('locations',art)+
  group('skit',image('skit/act_hide.png',0,0,1180,820,sceneSlice+' '+hidden)):art;
 return defs+group('journey',journey,'clip-path="url(#sceneBounds)"')
}
let finishScene=null;
function waitScene(duration,update){
 return new Promise(resolve=>{
  function finish(){
   if(finishScene!==finish)return;
   stopMotion();finishScene=null;resolve()
  }
  finishScene=finish;
  // 読み込み中のタップも受け付ける。スキップ後に遅れて tween を始めない。
  Promise.allSettled([...scene.querySelectorAll('image')].map(img=>img.decode?.())).then(()=>{
   if(finishScene===finish)tween(duration,update,finish)
  })
 })
}
async function playScene(){
 if(locked||page==='scene')return;
 locked=true;park();room=null;show('scene');
 const views=$('.scenery'),blend=$('#sceneBlend'),figure=$('#princess');
 const poses=figure.querySelectorAll('.poses image'),frames=scene.querySelectorAll('.skit image');
 // 寸劇では正面と影をまとめて隠す。かくれんぼは背景も一緒に隠す。
 const locations=scene.querySelector('.locations');
 const front=locations||(frames.length?figure.querySelector('.poses'):poses[0]);
 const stand=900,turn=100,walk=2400,frameTime=650;
 // 短い寸劇は余った時間を前後の正面立ちに等分し、全体を3.8秒に揃える。
 const skitTime=locations?1400:frames.length*frameTime;
 const middle=2600,skitAt=500+(middle-skitTime)/2;
 const duration=skitTime?500+middle+700:2*(stand+turn)+walk;
 const moveAt=skitTime?500+(middle-walk)/2:stand+turn;
 let current=front,previous=-1;
 await waitScene(duration,f=>{
  const ms=f*duration;
  const t=locations?Number(ms>=skitAt+skitTime):Math.max(0,Math.min(1,(ms-moveAt)/walk));
  let pose=front;
  if(skitTime){
   if(ms>=skitAt&&ms<skitAt+skitTime)pose=frames[locations?0:Math.floor((ms-skitAt)/frameTime)]
  }else if(ms>=stand&&ms<duration-stand){
   pose=poses[ms<moveAt||t===1?1:2+(6+Math.floor(t*32))%8]
  }
  if(pose!==current){
   current.setAttribute('visibility','hidden');
   pose.setAttribute('visibility','visible');
   current=pose
  }
  if(t===previous)return;
  previous=t;
  // 先に右へ歩き出し、終盤でカメラが追いついて再び中央に立つ。
  const u=t<.72?t/.72:(1-t)/.28,dx=skitTime?0:265*u*u*(3-2*u);
  if(!skitTime)figure.setAttribute('transform',`translate(${CX+dx} 307) scale(${410/270})`);
  views.setAttribute('transform',`translate(${dx-sceneTravel*t} 0)`);
  // 端ではグラデーションを画面外の1pxに収め、片方の背景だけを見せる。
  blend.setAttribute('x1',Math.max(sceneTravel-1,1180-sceneTravel*t));
  blend.setAttribute('x2',Math.min(1181,sceneTravel*(2-t)))
 })
 locked=false;start(pick(TYPES),'scene')
}

function homeArt(){
 const w=1154/3;
 const columns=roomIds.map((id,i)=>{
  const {tag,tint,chip,field,types}=ROOMS[id],m=modules[types[0]];
  const head=box(-w/2,0,w+.4,164,0,tint)+box(-w/2,164,w+.4,430,0,field)+
   box(-66,19,132,56,13,chip)+caption(60,tag,35,sky)+caption(133,m.title,41,'#585156');
  const play=g(0,662,pad(198,88,'#ff772e','#df4c1c',44)+g(-3,0,icons.play,1.03));
  const art=head+g(0,164,m.preview())+box(-w/2,594,w+.4,149,0,sky)+play;
  return g(13+w*(i+.5),66,action('room-'+id,art,tag+'のへや'),1,0,`data-room="${id}" data-game="${types[0]}"`)
 }).join('');
 const top=control(54,'sound',group('audio',soundIcon(),'id="soundIcon"'),'音の切り替え')+
  control(1126,'parent',icons.parent,'保護者用 長押し')+
  g(CX,29,action('view',box(-62,-26,124,57,19,'#fff4d7')+g(0,-2,icons.album,.50,-5),'図鑑'));
 return '<g clip-path="url(#books)">'+columns+'</g>'+g(0,4,top)
}
function lockedArt(id){
 const fill='#bed7e1',edge='#a8c9d6';
 const outlines={
  count:'M-7 -62A13 13 0 1 1 7 -62V-53H39Q55 -53 55 -36V-32H65V3H55V6Q55 18 40 18V25H63V58H41V75H9V58H-9V75H-41V58H-63V25H-40V18Q-55 18 -55 6V3H-65V-32H-55V-36Q-55 -53 -39 -53H-7Z',
  animals:'M-87 -4L-82 -59L-51 -41Q-33 -45 -20 -41L4 -56L13 -23L25 -27Q15 -72 34 -75Q50 -77 49 -28Q64 -74 79 -64Q94 -56 70 -18C119 30 72 70 22 53Q-2 47 -7 30Q-80 51 -87 -4Z',
  compare:'M-88 48V-7H-37V48ZM-22 48V-6H32V48ZM36 48V-6H90V48ZM7 -11V-65H61V-11Z',
  fruits:'M-84 -5H-71Q-96 -54 -50 -57L-56 -73L-39 -66Q-15 -69 -13 -40Q1 -57 20 -36Q26 -70 53 -55Q88 -62 70 -5H84L66 59H-66Z',
  clock:'M-21 -55V-70L0 -87L21 -70V-55A63 63 0 1 1 -21 -55Z',
  diff:'M-60 -13A28 28 0 1 1 -60 -69A28 28 0 1 1 -60 -13ZM0 -13A28 28 0 1 1 0 -69A28 28 0 1 1 0 -13ZM60 -13A28 28 0 1 1 60 -69A28 28 0 1 1 60 -13ZM-60 57A28 28 0 1 1 -60 1A28 28 0 1 1 -60 57ZM0 57A28 28 0 1 1 0 1A28 28 0 1 1 0 57Z',
  blocks:'M-88 -7L0 -81L88 -7H72V71H-72V-7Z',
  copy:'M-95 -42H-13V42H-95ZM13 -42H95V42H13Z',
  shikaku:'M-76 -76H76V76H-76ZM-24 -68V68H-14V-12H68V-22H-14V-68Z',
  fit:'M-80 -10L-40 -33V-65L0 -88L40 -65V-33L80 -10V35L0 81L-80 35Z',
  photo:'M-69 -38H-34L-23 -57H24L35 -38H66Q81 -38 81 -22V37Q81 53 66 53H-69Q-83 53 -83 37V-22Q-83 -38 -69 -38Z M-28 6A28 28 0 1 1 28 6A28 28 0 1 1 -28 6Z',
  balloon:'M-8 46C-36 37-60 3-60-26C-60-102 60-102 60-26C60 3 36 37 8 46L14 59H4L9 74L4 87H-4L1 75L-5 59H-14Z',
  track:'M-88 35V-42H-94V-59H-8V-42H-16V-17H29L23-54H60L54-17H70V15L88 35H67A22 22 0 0 1 23 35H-25A28 28 0 0 1 -81 35Z M-70-37V-9H-34V-37Z',
  place:'M-78-78H78Q98-78 98-58Q98-39 80-39V39Q98 39 98 58Q98 78 78 78H-78Q-98 78-98 58Q-98 39-80 39V-39Q-98-39-98-58Q-98-78-78-78Z',
  order:'M-86 29H-73Q-71 -29 -9 -39A14 14 0 1 1 9 -39Q71 -29 73 29H86L73 52H-73Z',
  match:'M-9 34A60 60 0 1 1 29 10L75 52Q86 63 74 74Q64 84 52 73L8 30Z M-20 12A38 38 0 1 0 -20 -64A38 38 0 1 0 -20 12Z'
 };
 const lock=line('M-15 -4V-17A15 15 0 0 1 15 -17V-4','#477390',9)+
  box(-27,-11,54,44,10,'#ffca45','#996327',3)+dot(0,6,6,'#80532f')+line('M0 10V19','#80532f',6);
 return path(outlines[id]||starShape(95),fill,edge,3,'fill-rule="evenodd"')+g(0,27,lock,1.08)
}
const roomPages=()=>Math.ceil(ROOMS[room].types.length/ROOM_SIZE);
function roomArt(){
 const r=ROOMS[room],start=roomPage*ROOM_SIZE,types=r.types.slice(start,start+ROOM_SIZE);
 const n=types.length,columns=n>6?4:3,rows=Math.ceil(n/columns);
 const h=rows===1?(n===1?578:462):rows===3?220:308;
 const rowStep=rows===3?248:352;
 const arrow=d=>{
  const enabled=roomPage+d>=0&&roomPage+d<roomPages();
  const art=box(-38,-27,76,54,9,'transparent')+box(-32,-19,64,38,9,'#0004')+
   g(0,0,line('M-5 -11L7 0L-5 11',sky,6),1,d<0?180:0);
  return g(CX+d*140,HEADER/2,enabled?action(d<0?'roomPrev':'roomNext',art,d<0?'前のページ':'次のページ'):
   group('',art,'opacity=".38" aria-disabled="true"'))
 };
 // 13枚用のCSSは末尾から数えるため、矢印もカードより前に置く。
 const head=bar(g(CX,0,caption(40,r.tag,32,sky))+(roomPages()>1?arrow(-1)+arrow(1):''),r.bar);
 return head+types.map((id,i)=>{
  const row=Math.floor(i/columns),cols=Math.min(columns,n-columns*row);
  const w=n===1?526:columns===4?268:340;
  const x=CX+(i%columns-(cols-1)/2)*(columns===4?288:376),y=430+(row-(rows-1)/2)*rowStep;
  const attr=`data-type="${id}" data-unlocked="${state.unlocked[id]}"`;
  const border=id===focusType?box(-w/2-6,-h/2-6,w+12,h+15,32,'none','#ffae25',9):'';
  if(!playable(id))return g(x,y,border+pad(w,h,'#f5fbfd','#c4dce5')+g(0,0,lockedArt(id),rows===1?1.48:1.15),1,0,attr+' aria-disabled="true"');
  const m=modules[id],k=Math.min((h-86)/430,(w-18)/386);
  const surface=box(-w/2+10,0,w-20,h-88,19,m.field||r.field);
  const preview=g(0,-h/2+10,`<defs><clipPath id="surface-${id}">${surface}</clipPath></defs><g clip-path="url(#surface-${id})">`+surface+
   g(0,(h-88-430*k)/2,m.preview(),k)+'</g>');
  const label=g(-31,h/2-27,caption(0,m.title,Math.min(35,(w-117)/m.title.length),'#484052'))+
   g(w/2-45,h/2-39,dot(0,0,26,'#ff762c')+g(-2,0,icons.play,.5));
  return g(x,y,action('type-'+id,border+pad(w,h)+preview+label,m.title),1,0,attr)
 }).join('')
}
function openRoom(id,focus=null){
 room=id;focusType=focus;
 roomPage=Math.floor(Math.max(0,ROOMS[id].types.indexOf(focus))/ROOM_SIZE);
 show('room')
}

function playArt(){
 const header=bar('<g id="token">'+progressBadge()+'</g>',game().bar||ROOMS[room].bar);
 const curLv=(state.session?.fixedSpec??state.diff[q.type]).lv;
 const down=control(244,'lvDown',icons.lvDown,'レベルを下げる');
 const up=control(311,'lvUp',icons.lvUp,'レベルを上げる');
 const label='せつめいをみる';
 const button=EXPLAIN_TYPES.has(q.type)?g(debugReturn?900:960,HEADER/2,
  action('explain',box(-102,-23,204,46,23,'#fffffff2')+words(0,0,label,21),label)):'';
 return header+control(177,'fullscreen',icons.full,'全画面')+
  (curLv===1?group('',down,'opacity=".38"'):down)+
  (curLv===20?group('',up,'opacity=".38"'):up)+
  button+(game().extras?.()||'')+'<g id="puzzle"></g>'
}
function tray(i,n){
 return game().tray(i,n)
}
function piece(i,x,y,art,w=140,h=140,canDrag=true){
 return g(x,y,(canDrag?box(-w/2,-h/2,w,h,30,'transparent'):'')+art,1,0,canDrag?`data-piece="${i}"`:'')
}
function count(art,i){return `<g data-count="${i}">${art}</g>`}

function drawPuzzle(){
 $('#puzzle').innerHTML=game().draw(q);
 game().afterDraw?.()
}

// 各型は js/types/ で定義し、レジストリの順に読み込む。
// spec(lv,st) から generate(cfg,src) へ。src は図鑑再プレイ時のみ前回の describe の結果。
// draw は SVG を返し、piece の番号を answer(i, point, moved) に渡す。
// answer は途中で save()/drawPuzzle()、誤答で wrong(detail)、正解で win()。
// ドラッグ時の絵は moving(i)、タップ専用の操作は action(act) で処理する。
// action は処理済みの場合 true を返す。
// bridge(t) は正解後の part 画面に重ねる SVG を返す（world 座標、任意）。
// idle は画面を離れるときの後処理を返せる。points は座標の配列または q から配列を返す関数。
// hint は q.hint に保存する値、describe は再出題条件と飾りの情報を返す。
// 飾りは gem (number)、shape (kind, number, colors)、strand (colors) のいずれか。
// color は台の色番号。preview はホーム・部屋用の中央揃えの絵 (幅386, y=0〜430)。

// 移行時、解きかけのかず問題には保存された盤面専用の旧表示・操作を使う。
const savedKazu={};
function savedBoard(type,view){savedKazu[type]=view}

// かずの部屋の50段階。v4の途中の盤面を次の問題までそのまま使えるようにする。
function registerKazu(type,definition){
 const v4=savedKazu[type],{title,name,preview,field,bar,background}=v4;
 registerType(type,{title,name,preview,field,bar,background,formats:{v4},
  hint:hintStage,action:takeNumber,answer:checkNumber,describe:numberPart,...definition})
}

// かずのへや。サンプルの座標の原点を上部バーの下に置く。
const belowBar=art=>g(0,HEADER,art);
const gemPart=(number,variation=0)=>({part:'gem',number,color:(number+variation*2)%6});
// 生成器が参照する過去問は同じ型に限る。図鑑には全型のパーツを残す。
function sessionParts(){
 const s=state.session;
 return s?.plan?s.done.filter(p=>p.type===s.type):s?.done||[]
}
function unusedNumber(pool){
 const fresh=pool.filter(n=>!sessionParts().some(p=>p.number===n));
 return pick(fresh.length?fresh:pool)
}
// 再プレイでは前の個数を保てる最も近いレベルを使う。
function numberLevel(pools){
 return (level,src)=>!src?level:[1,2,3,4].sort((a,b)=>Math.abs(a-level)-Math.abs(b-level))
  .find(l=>pools[l].includes(src.number))
}
function numberPart(t){
 const position=t.choices.indexOf(t.answer);
 return {...gemPart(t.answer,position),position,order:t.choices.join()}
}
function numberKeys(t,key){
 if(t.phase!=='answer')return '';
 return t.choices.map((n,i)=>{
  const correct=n===t.answer;
  const art=key(n,i,correct&&t.hint===2&&!locked);
  return action('number-'+n,art,String(n),
   `class="choice${locked&&correct?' correct':''}" data-number="${n}" data-value="${n}"`)
 }).join('')
}
function takeNumber(act){
 if(!act.startsWith('number-'))return false;
 const n=Number(act.slice(7));
 if(q.phase==='answer'&&q.choices.includes(n)){
  state.session.touched=true;game().answer(n)
 }
 return true
}
function checkNumber(n){
 if(n===q.answer)win();else wrong(n)
}
function showChoices(delay){
 if(q.phase==='answer')return;
 timers.idle=setTimeout(()=>{q.phase='answer';drawPuzzle()},delay)
}
function hintStage(t,detail,stage){return stage}

const range=(lo,hi)=>seq(hi-lo+1,i=>lo+i);
function lessonTable(rows){
 return (lv,st)=>{
  const [mode,amount,params]=rows[lv-1];
  return {lv,st,mode,n:amount[st-1],size:[3,3,4,4,4][st-1],gap:6-st,...params}
 }
}
function replayRange(rows){
 return (lv,src)=>!src?lv:nearestLevel(lv,l=>{
  const [lo,hi]=rows[l-1];return lo<=src.number&&src.number<=hi
 })
}
function shuffledKeys(options,answer,src){
 const a=shuffle(options);
 if(a.indexOf(answer)===src?.position)a.push(a.shift());
 return a
}
function quiz(answer,cfg,src,options=null){
 const {size,gap}=cfg;
 if(!options){
  const nearby=range(1,Math.max(12,answer+5)).filter(n=>n!==answer);
  const distances=nearby.map(n=>({n,score:Math.abs(Math.abs(n-answer)-Math.ceil(gap/2))+Math.random()*1.7}));
  options=[answer,...distances.sort((a,b)=>a.score-b.score).slice(0,size-1).map(o=>o.n)]
 }
 return {mode:cfg.mode,answer,choices:shuffledKeys(options,answer,src),phase:'answer'}
}
const words=(x,y,text,size=32,color='#27466f')=>g(x,y,caption(size*.34,text,size,color));
function promptBar(text,y=114,w=730){
 const size=Math.min(36,(w-44)/text.length);
 return g(CX,y,box(-w/2,-36,w,76,38,'#17306224')+box(-w/2,-39,w,74,37,'#fffdf3','#fff',4)+words(0,0,text,size))
}
function keyCap(x,y,w,h,inside,hint=false,fill=sky,shade='#e19a2e'){
 const edge=box(-w/2,-h/2,w,h,22,fill,shade,4);
 const ring=hint?group('pulse',box(-w/2-5,-h/2-5,w+10,h+10,26,'none','#ffb21b',10)):'';
 return g(x,y,box(-w/2,-h/2+8,w,h,22,shade)+edge+inside+ring)
}
function quizKeys(t,label=n=>numeral(n,0,0,2,ink,6.5),w=152,y=696){
 const step=Math.min(w+40,1120/t.choices.length);
 return numberKeys(t,(n,i,hint)=>keyCap(CX+(i-(t.choices.length-1)/2)*step,y,w,124,label(n),hint||locked&&n===t.answer,
  locked&&n===t.answer?'#fff599':sky))
}
function touchSave(redraw=true){
 state.session.touched=true;save();if(redraw)drawPuzzle()
}
function nextMove(){
 tone(659);touchSave()
}
function gridPoint(i,n,cols,cx,cy,dx,dy){
 const row=Math.floor(i/cols),rows=Math.ceil(n/cols),width=Math.min(cols,n-row*cols);
 return [cx+(i%cols-(width-1)/2)*dx,cy+(row-(rows-1)/2)*dy]
}
function splitTotal(total,parts){
 let remain=total;
 return shuffle(seq(parts,i=>{
  const left=parts-i,n=left===1?remain:pick(range(Math.max(1,Math.floor(remain/left)-1),Math.min(remain-left+1,Math.ceil(remain/left)+1)));
  remain-=n;return n
 }))
}

// ずけいは各行が1レベル。個数などの配列は左からステップ1〜5。
function zukeiTable(rows){
 return (lv,st)=>{
  const [mode,params]=rows[lv-1];
  const cfg={lv,st,mode};
  for(const [key,value] of Object.entries(params))cfg[key]=Array.isArray(value)?value[st-1]:value;
  return cfg
 }
}

// ずけいのへや。図鑑で記録した条件が使える一番近いレベルへ。
function zukeiChoices(target,others,src){
 const list=shuffle([target,...others]);
 if(list.indexOf(target)===src?.position)list.push(list.shift());
 return list
}

// ろんりの段階表。各行が1レベル、配列の左からステップ1〜5。
function logicTable(rows){
 return (lv,st)=>{
  const [mode,params]=rows[lv-1],cfg={lv,st,mode};
  for(const [key,v] of Object.entries(params))cfg[key]=Array.isArray(v)?v[st-1]:v;
  return cfg
 }
}

// 盤面と図鑑で共用する配色と図形。
const blockColors=[
 ['red','あか','#fa4949','#a82738','#ff9891','#d32e42'],
 ['blue','あお','#299bff','#0b509f','#83d6ff','#1474e2'],
 ['purple','むらさき','#ac5aff','#7232bc','#dea0ff','#9038e4'],
 ['orange','だいだい','#ffa31b','#cd6609','#ffdf69','#f27c0a'],
 ['green','みどり','#51d045','#128a4a','#aeef72','#27b44a']
];
const tiles=[
 ['#20d5ba','#048881'],['#ffae25','#e67c16'],['#ff6555','#c83447'],
 ['#37caff','#197bc7'],['#aa87fa','#7349cb'],['#ffcf36','#e19213']
];
const swatches=[
 ['#ff5157','#dc3544','#ffb4a0'],['#ffdf37','#e79c13','#fff3a3'],
 ['#558bff','#4065d4','#b9e8ff'],['#31d194','#119568','#a4ffe0'],['#b387ff','#824ed2','#e5cdff'],
 ['#f9a53e','#ce6323','#ffe494']
];
// Each template is a dissection. Coordinates are shared at every seam.
function dissection(kind,n){
 if(kind==='star'){
  const pts=seq(10,i=>{const r=i%2?78:163;return [r*Math.sin(i*pi/5),10-r*Math.cos(i*pi/5)]});
  const sizes=n===3?[2,1,2]:n===4?[1,1,2,1]:[1,1,1,1,1];
  let start=9;return sizes.map(k=>{let p=[[0,10],...seq(k*2+1,j=>pts[(start+j)%10])];start+=k*2;return p})
 }
 if(kind==='dress'){
  const t=[[-55,-142],[-113,-111],[-82,-55],[-53,-70],[-48,-25],[48,-25],[53,-70],[82,-55],[113,-111],[55,-142],[24,-142],[0,-113],[-24,-142]];
  const m=n-1;
  return [t,...seq(m,i=>{let a=-1+2*i/m,b=-1+2*(i+1)/m;return [[48*a,-25],[48*b,-25],[157*b,115-16*b*b],[157*a,115-16*a*a]]})]
 }
 const div=n===3?100:44;
 const bottom=[[-121,div],[-40,div],[40,div],[121,div]];
 const hi=[[-162,-97],[-62,-19],[0,-142],[62,-19],[162,-97]];
 let a=[[hi[0],hi[1],bottom[1],bottom[0]],[hi[1],hi[2],hi[3],bottom[2],bottom[1]],[hi[3],hi[4],bottom[3],bottom[2]]];
 if(n>3)a.push(...seq(n-3,i=>{let l=242*i/(n-3)-121,r=242*(i+1)/(n-3)-121;return [[l,44],[r,44],[r,108],[l,108]]}));
 return a
}

// 複数の盤面で使う描画と操作。

function flipIcon(){
 return path('M-15 12V-11L-3 12Z M15 12V-11L3 12Z','#276397')+line('M0-15V15','#276397',2)
}

// 向かい合う辺を単位長で相殺し、外周だけをたどる。
function silhouetteOutline(polygons){
 const edges=new Map();
 for(const poly of polygons)poly.forEach(([x,y],i)=>{
  const [u,v]=poly[(i+1)%poly.length],dx=Math.sign(u-x),dy=Math.sign(v-y);
  const steps=Math.max(Math.abs(u-x),Math.abs(v-y));
  if(!Number.isSafeInteger(steps)||x+dx*steps!==u||y+dy*steps!==v)throw Error('図形の辺を確認してください');
  for(let i=0;i<steps;i++){
   const a=[x,y];x+=dx;y+=dy;
   const b=[x,y];
   if(!edges.delete(b+'>'+a))edges.set(a+'>'+b,[a,b])
  }
 });
 const next=new Map([...edges.values()].map(([a,b])=>[a.join(),b]));
 const points=[];
 let p=edges.values().next().value[0];
 do{
  points.push(p);
  const key=p.join();
  p=next.get(key);next.delete(key)
 }while(next.has(p.join()));
 return points
}

const blockWidth=cells=>1+Math.max(...cells.map(([x])=>x));

function showAgain(){
 stopIdle();q.phase='present';q.selected=null;save();drawPuzzle();runIdle()
}

function pieceLight(shineId,mask,x=30,y=-31){
 return `<defs><clipPath id="cut${shineId}">${mask}</clipPath></defs>`+
  group('glint',`<g clip-path="url(#cut${shineId})">`+
   group('shine',path('M-102 179L23 -179H84L-41 179ZM-20 179L105 -179H119L-6 179Z','#ffffffa6'))+'</g>'+
    g(x,y,group('starFlash',spark(0,0,38)+spark(34,-21,16,'#fff79a')+spark(24,23,9))))
}

const shapeFeedback={hint:(t,i)=>i,idle:shapeIdle,points:[[437,366],[743,471]]};

// 端末のフォントに依存しない、角の丸い数字。
const glyphs = [
  'M0-15C-13-15-13 15 0 15S13-15 0-15Z',
  'M-7-8L1-15V15',
  'M-9-8C-7-19 10-17 9-6Q9-1 1 5L-9 15H10',
  'M-9-11Q-6-15 0-15C12-15 12-2 2-1H-2H2C14-1 12 15 0 15Q-6 15-10 10',
  'M6 15V-15H4L-10 5H11',
  'M8-15H-7L-9-1C-2-6 10-4 9 6C8 17-4 17-9 11',
  'M6-14C-3-18-10-8-10 4C-10 18 9 19 9 6C9-5-6-6-10 4',
  'M-10-15H10Q-1 0-3 15',
  'M0-1C-11-2-11-15 0-15S11-2 0-1C-13 0-13 15 0 15S13 0 0-1Z',
  'M-6 14C3 18 10 8 10-4C10-18-9-19-9-6C-9 5 6 6 10-4',
];
function numeral(n,x,y,k,color,weight=6) {
  const str=String(n);
  return g(x,y,repeat(str.length,i=>g((i-(str.length-1)/2)*26,0,
    line(glyphs[+str[i]],color,weight))),k);
}

// 連続タップで再描画されても、移動中のりんご・カードはそれぞれの場所に届く。
function pickedArt(id,art){
 const hidden=scene.querySelector(`[data-flying="${id}"]`)?'visibility="hidden"':'';
 return group('pickedItem',art,`data-picked="${id}" ${hidden}`)
}
function flyToPicked(i,art,[sx,sy],ex,ey,k=1){
 if(!scene.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const el=document.createElementNS(world.namespaceURI,'g');
 el.dataset.flying=i;el.setAttribute('pointer-events','none');
 el.innerHTML=art;scene.append(el);
 const pose=(a,b,s)=>({transform:`translate(${a}px,${b+HEADER}px) scale(${s})`});
 el.animate([pose(sx,sy,1),pose((sx+ex)/2,Math.max(95,(sy+ey)/2-115),(1+k)*.56),
  pose(ex,ey,k)],{duration:540,easing:'ease-in-out',fill:'both'});
 setTimeout(()=>{
  if(!el.isConnected)return;
  el.remove();scene.querySelector(`[data-picked="${i}"]`)?.removeAttribute('visibility')
 },540)
}

function clockFace(hour,tower=null,minutes=0,oneHand=false){
  const wood='#722926',red='#d62b2d';
  const border=dot(0,5,182,'#773222','#652527',5)+
    dot(0,0,181,'#b84927',wood,5)+dot(0,0,166,'#fff6d7',wood,4)+
    dot(0,3,158,'#fffefb')+
    repeat(24,i=>g(0,0,dot(0,-174,i%2?3:5,'#ffce47'),1,15*i))+
    repeat(60,i=>g(0,0,line(i%5?'M0-155V-152':'M0-157V-149',i%5?'#d3c7bb':'#866258',i%5?2.5:5),1,6*i));
  const numbers=repeat(12,i=>{
    const a=i*pi/6,x=Math.sin(a)*124,y=-Math.cos(a)*124;
    const target=tower?.hint&&!locked&&hour===(i||12)?group('pulse',oval(x,y,i===0||i>=10?31:23,24,'#ffdf4a')):'';
    return target+numeral(i||12,x,y,1.1,'#3d3340',6.1);
  });
  const second=tower?group('clockSecond',line('M0 27V-101','#ec911b',3)+dot(0,25,5,'#ec911b'),
    `id="second" transform="rotate(${tower.second*6})"`):'';
  const minute=path('M-7 0V-86L0-96L7-86V0Z','#2687da','#14539e',4)+
    line('M-2-82V-38','#60bfff',3);
  const short=g(0,0,path('M-11 3V-52H-19L0-78L19-52H11V3Z',red,'#9d1d21',4)+
    line('M-5-19V-53','#ff6254',4),1,hour*30+minutes*.5);
  const long=oneHand?'':g(0,0,minute,1,minutes*6);
  return border+numbers+second+long+short+dot(0,0,13,'#fcbc29',wood,4)+dot(-3,-4,4,'#ffe68a');
}

function watermelon() {
  // 濃い縞もつるも左右の輪郭に合わせて描く。
  const stripes=path('M-3-43L-11-23L-7-22L-12-4L-7-6L-10 17L-6 15L-3 44H3L8 24L5 25L11 5L7 6L11-14L7-13L4-43Z','#04734c')+
    mirror(
      path('M7-42Q23-35 29-20L25-21L34-4L30-5L32 10L29 9Q26 33 6 44Q20 25 19 13L22 15L18-6L22-4L15-25L19-23Q14-36 7-42Z','#04734c'));
  return line('M0-38Q-6-62 14-57C28-51 10-45 12-52','#087d49',4.2)+
    path('M-2-45Q-5-63-23-59Q-21-44-2-45','#7ddc2b','#0c8645',2.6)+
    oval(0,1,46,45,'#13c965')+
    path('M-42 17C-21 44 36 36 39-22C58 13 33 46 0 46Q-30 46-42 17Z','#03ac62')+
    stripes+oval(0,1,46,45,'none','#046446',3.8)+
    line('M-32-13Q-29-23-19-28','#affdc0',7)+dot(-34,-3,3.6,'#e4ffe5');
}

// ろんりのへや（p13〜p15）

// 画面を離れたら idle の後処理で停止。復帰時は保存された回答から再生する。
let frameId=0;
function stopMotion(){
 if(frameId)cancelAnimationFrame(frameId);
 frameId=0
}
function tween(duration,update,finish){
 const start=performance.now();
 function step(now){
  const t=Math.max(0,Math.min(1,(now-start)/duration));
  update(t);
  if(t<1)frameId=requestAnimationFrame(step);
  else{frameId=0;finish()}
 }
 step(start)
}

// Bases share a palette and a drawing scale. Their outer contours also form
// the album silhouettes. Places are [x,y,scale] for gems/shapes or [x,y,width]
// for bead strings. Pieces are drawn separately so each award adds just one.
const paints=[
 ['#ff6271','#b63857','#ffb2a8'],['#21c9bc','#097c87','#94f4de'],
 ['#9776ef','#6041ac','#d4baff'],['#ffad25','#be601d','#ffe692'],
 ['#3fabf9','#225dad','#95e3ff'],['#fa72b6','#b53980','#ffc8dc']
];
const cream='#fff9e6',brown='#904531',navy='#27466f',glass='#77e4fa',gold='#ffbe29';
function windowPane(x,y,r){
 return g(x,y,dot(0,0,r,sky,navy,2.7)+dot(0,0,r*.74,'#258ac8')+
  path(`M${-r*.74} 0A${r*.74} ${r*.74} 0 0 1 ${r*.74} 0Q0 ${-r*.48} ${-r*.74} 0`,glass)+
  dot(-.29*r,-.31*r,.14*r,sky))
}
function doorway(x,y,s=1){
 return g(x,y,path('M-16 0V-23A16 16 0 0 1 16 -23V0Z','#a54a35','#763d35',3)+
  line('M-10 -20V-7M0 -30V-7M10 -20V-7','#d86e3c',3)+dot(8,-17,3,sun),s)
}
function wheel(x,y,r,c){
 return g(x,y,dot(0,0,r,navy)+dot(0,0,r*.72,cream)+dot(0,0,r*.52,c)+dot(0,0,r*.2,sky))
}
const products={
 cake(c,e,h){
  const sponge=box(-84,-37,168,96,14,'#ffbd60',brown,3.5)+
   box(-82,13,164,21,3,cream)+box(-82,19,164,8,3,c)+
   line('M-68 44H65','#ffda7f',6);
  const icing=path('M-88 -37Q-88 -58 -63 -58H63Q88 -58 88 -37V-9C88 11 65 10 63 -7C60 12 35 14 32 -5C28 12 7 14 1 -6C-4 11 -28 13 -32 -6C-36 12 -58 9 -62 -7C-67 12 -88 8 -88 -11Z',c,e,3)+
   line('M-79 -36Q-78 -49 -62 -49H58',h,5);
  const top=repeat(3,i=>g((i-1)*51,-46,path('M-23 3Q-27 -9 -17 -15Q-10 -17 -7 -28Q-5 -35 3 -27Q8 -18 17 -15Q28 -8 23 3Z',cream,brown,2.6)));
  const dish=path('M-98 54H98Q92 71 69 71H-69Q-92 71 -98 54Z',glass,navy,3)+line('M-86 59H81',sky,4);
  return [sponge+icing+top+dish,[[-51,-34,1],[0,-34,1],[51,-34,1]]]
 },
 parfait(c,e,h){
  const cup=path('M-62 -17H62Q56 29 17 49L12 66Q47 69 45 78H-45Q-47 69 -12 66L-17 49Q-56 29 -62 -17Z','#b1f1fb',navy,3)+
   path('M-52 -10H52Q41 33 0 44Q-41 33 -52 -10Z',cream)+
   path('M-49 1Q-26 -7 0 2T49 1L41 18Q21 26 0 20T-41 18Z',c)+
   line('M-48 -5Q-45 11 -32 24M-34 75H21',sky,5);
  const scoops=g(35,-58,box(-8,-36,16,71,2,'#ffdc77',brown,2.6)+repeat(4,i=>line(`M-6 ${-24+i*13}l12 -6`,brown,3)),23/25,24)+
   dot(0,-49,32,h,e,3)+mirror(dot(33,-36,28,c,e,3))+
   path('M-64 -16C-75 -30 -66 -44 -53 -43Q-51 -62 -32 -56Q-23 -67 0 -56Q19 -69 29 -55Q53 -60 52 -44Q72 -46 64 -16Z',cream,brown,2.6);
  return [cup+scoops+box(-69,-19,138,12,6,glass,navy,3)+line('M-60 -15H18',sky,3),
   [[-43,-31,.9],[0,-47,1],[43,-31,.9]]]
 },
 donut(c,e,h){
  const pastry='M0 -76A88 76 0 1 1 0 76A88 76 0 1 1 0 -76ZM0 -28A29 24 0 1 0 0 20A29 24 0 1 0 0 -28Z';
  const icing='M-83 -10C-77 -63 -29 -76 0 -76Q66 -75 82 -22C91 5 76 9 68 24C58 47 54 37 41 51Q25 69 10 58Q-2 52 -15 59C-32 67 -42 42 -56 42Q-74 41 -72 23Q-87 16 -83 -10ZM0 -31A31 25 0 1 0 0 19A31 25 0 1 0 0 -31Z';
  return [path(pastry,'#ffae44',brown,3.5,'fill-rule="evenodd"')+path(icing,c,e,3,'fill-rule="evenodd"')+
   line('M-66 -26Q-58 -42 -41 -51M44 -49L52 -42',h,6)+
   line('M-28 34l8 6M20 41l7 -9M-42 -21l-1 9M60 -12l7 5',cream,5)+line('M-53 4l7 -3M-27 -53l-5 7M36 -29l-6 -5M44 9l7 6',sun,4),
   [[-53,22,.95],[0,-51,.95],[53,22,.95]]]
 },
 house(c,e,h){
  const walls=box(-73,-15,146,87,5,'#ffdc88',brown,3.5)+box(-80,62,160,13,4,c,e,3)+
   g(0,71,doorway(0,0,1.14))+mirror(box(35,33,21,19,3,glass,navy,2.5)+line('M45 34V51',sky,2));
  const roof=box(42,-62,21,52,3,c,e,3)+box(38,-65,29,11,3,h,e,3)+
   path('M-91 -13L-9 -76Q0 -83 9 -76L91 -13Q95 -5 86 -4H-86Q-95 -5 -91 -13Z',c,e,3.5)+
   line('M-68 -19L-10 -63',h,6)+windowPane(0,-36,17);
  return [walls+roof,[[-47,12,.95],[0,12,.95],[47,12,.95]]]
 },
 clock(c,e,h){
  const body=box(-44,-36,88,110,6,'#ffda7d',brown,3.5)+mirror(box(32,-28,9,96,3,'#ffab3e'))+
   path('M-56 -34L0 -86L56 -34Z',c,e,3.4)+line('M-39 -40L-13 -65',h,4)+
   dot(0,-83,6,sun,brown,2.5)+box(-54,-38,108,12,5,c,e,3)+
   box(-55,68,110,13,4,c,e,3);
  const face=dot(0,2,32,cream,brown,3)+repeat(12,i=>g(0,2,line('M0 -26V-23',navy,2.6),1,i*30))+
   line('M-12 -7L0 2L13 -13',navy,4.8)+dot(0,2,4.4,c,e,1.6);
  return [body+face+box(-57,36,114,30,6,h,e,3),[[-37,51,.8],[0,51,.8],[37,51,.8]]]
 },
 castle(c,e,h){
  const spire=box(-19,-20,38,82,4,cream,brown,3)+
   path('M-25 -17L0 -66L25 -17Z',c,e,3)+dot(0,-65,4.5,gold,brown,2)+
   box(-6,-7,12,21,6,glass,navy,2.5);
  const towers=mirror(g(63,10,spire))+g(0,-4,spire,1.21)+
   line('M0 -83V-94',brown,3)+path('M0 -98L28 -92L0 -84Z','#ff5b5a',brown,2);
  const wall=path('M-69 71V19H-53V5H-33V19H-12V5H12V19H33V5H53V19H69V71Z','#ffdd8b',brown,3.3)+
   box(-90,66,180,11,4,c,e,3)+doorway(0,76,.98);
  return [towers+wall,[[-48,42,.96],[0,21,.9],[48,42,.96]]]
 },
 rocket(c,e,h){
  const fins=mirror(path('M39 0Q72 21 73 68L38 49Z',c,e,3.3))+
   path('M-26 49H26L36 73H-36Z',navy,navy,3)+box(-40,70,80,10,4,gold,brown,3);
  const hull=path('M-43 55Q-65 -27 -6 -87Q0 -92 6 -87Q65 -27 43 55Z',cream,navy,3.3)+
   path('M-34 -48Q-21 -73 0 -90Q21 -73 34 -48Q0 -37 -34 -48Z',c,e,3)+
   line('M-19 -55L-4 -75',h,4)+windowPane(0,-22,17)+box(-47,52,94,10,5,c,e,3);
  return [fins+hull,[[0,-1,79],[0,18,83],[0,37,78]]]
 },
 boat(c,e,h){
  const deck=line('M-19 -26V-83',navy,4)+path('M-17 -82L20 -72L-17 -61Z',c,e,2.6)+
   box(20,-57,21,38,4,c,e,3)+box(16,-61,29,10,3,navy)+
   box(-52,-30,104,43,6,cream,navy,3)+box(-60,-37,120,10,5,c,e,3)+
   repeat(4,i=>windowPane(-35+i*23,-13,9));
  const hull=path('M-95 1H95L67 58Q60 71 42 71H-42Q-60 71 -67 58Z',c,e,3.5)+
   box(-99,-2,198,10,5,h,e,3)+line('M-54 63H53',cream,4);
  return [deck+hull,[[0,14,120],[0,32,109],[0,50,96]]]
 },
 train(c,e,h){
  const cab=box(-83,-61,72,92,5,c,e,3)+box(-92,-67,91,15,6,h,e,3)+
   box(-70,-43,46,28,6,glass,navy,3)+line('M-42 -40l-14 21M-34 -40L-48 -19',sky,3)+
   path('M33 -7V-31L27 -48H57L51 -31V-7Z',c,e,3)+box(23,-53,38,10,4,gold,brown,3)+
   box(0,-25,22,32,11,gold,brown,3)+box(65,4,26,29,8,gold,brown,3);
  return [cab+box(-83,-9,159,60,8,cream,navy,3.5)+box(-92,46,180,13,5,c,e,3)+
   wheel(-52,54,26,c)+wheel(14,57,21,c)+wheel(63,57,21,c),
   [[-4,0,121],[-4,17,121],[-4,34,121]]]
 },
 robot(c,e,h){
  const antenna=line('M0 -54V-78',navy,5)+dot(0,-80,8,gold,brown,3);
  const head=box(-68,-52,136,31,7,h,e,3)+box(-55,-65,110,60,13,c,e,3.5)+
   box(-43,-54,86,38,11,navy)+mirror(dot(21,-37,7,glass)+dot(19,-39,2.3,sky))+
   line('M-6 -31Q0 -26 6 -31',sky,3);
  const body=mirror(box(12,53,24,24,5,navy)+box(9,69,37,13,5,c,e,3)+
   box(45,8,27,36,10,c,e,3)+dot(61,47,11,gold,brown,3))+
   box(-48,0,96,62,8,c,e,3.4)+box(-41,6,82,50,6,cream);
  return [antenna+body+head,[[0,12,75],[0,29,75],[0,46,75]]]
 },
 snowman(c,e,h){
  const body=mirror(line('M33 23L83 -9M68 0L72 -21M70 -1H87',brown,6))+
   oval(0,32,57,52,'#ecfaff',navy,3)+oval(-4,28,50,46,sky);
  const head=dot(0,-32,39,sky,navy,3)+mirror(dot(15,-38,3.8,navy)+oval(23,-27,6,3.5,'#ffb3a5'))+
   path('M-2 -34L18 -28L-3 -25Z','#ff9232',brown,1.6)+line('M-8 -20Q0 -14 8 -20',navy,2.7);
  const winter=g(-6,-63,box(-23,-27,46,34,6,c,e,3)+box(-22,-10,44,9,2,h)+box(-37,1,74,9,4,c,e,3),1,-9)+
   g(36,11,box(-10,-14,20,38,4,c,e,3),1,-25)+box(-41,-12,82,17,8,c,e,3);
  return [body+head+winter,[[0,14,70],[0,33,92],[0,52,77]]]
 },
 hedgehog(c,e,h){
  const quills=path('M-67 36L-83 1L-65 -3L-75 -30L-53 -29L-56 -56L-31 -49L-22 -77L-3 -61L15 -82L26 -60L51 -73L53 -48L77 -51L71 -25L92 -17L81 5L96 18L76 42L65 61H-48Z',c,e,3.4);
  const face=dot(-40,12,15,'#ffbf87',brown,3)+
   path('M-90 37Q-79 35 -66 15Q-49 -6 -25 21Q-3 45 74 40Q78 70 12 70H-41Q-77 68 -90 37Z',cream,brown,3)+
   dot(-89,37,8,navy)+dot(-56,29,5,ink)+dot(-57,27,1.8,sky)+oval(-44,40,8,5,'#ffaca0')+
   line('M-76 49Q-68 54 -62 47',brown,2.5)+oval(-29,69,13,7,'#ffbe84',brown,2.7)+oval(45,69,13,7,'#ffbe84',brown,2.7);
  return [quills+face,[[6,-42,83],[8,-20,111],[20,2,91]]]
 }
};

function gem(n){
 const [c,e,h]=paints[(n-1)%paints.length];
 const cut='M-20 -6L-11 -17H11L20 -6L0 18Z';
 return g(0,0,path(cut,sky,sky,7)+path(cut,c,e,2.5)+
  path('M-19 -6L-10 -16H10L18 -6Z',h)+path('M-8 -6L0 16L-18 -6Z',e)+
  path('M-8 -6L0 -16L8 -6L0 15Z','#ffffff69')+line('M-11 -10L-7 -14',sky,2.5),
  .63+Math.min(11,n)*.034)
}
function ornament(p){
 if(p.kind==='house'){
  const side=25/p.number;
  return group('houseOrnament',path('M-18 -10L-14 -20H14L18 -10H16V20H-16V-10Z',sky,sky,4)+
   box(-16,-12,32,32,2,'#ffdb27','#c47221',1.3)+
   p.mosaic.map((c,i)=>{
    if(c==null)return '';
    const [,,face,rim]=blockColors[c];
    return box(-12.5+i%p.number*side,-7.5+Math.floor(i/p.number)*side,side,side,.7,face,rim,.65)
   }).join('')+path('M-18 -12L-14 -20H14L18 -12V-10H-18Z','#219fff','#1262ad',1.4))
 }
 const shape=p.cut||dissection(p.kind,p.number);
 return g(0,0,shape.map((pts,i)=>path('M'+pts.join('L')+'Z',sky,sky,37)).join('')+
  shape.map((pts,i)=>{
   const [fill,edge]=tiles[(p.placed||p.colors)[i]];
   return path('M'+pts.join('L')+'Z',fill,edge,9)
  }).join(''),.125)
}
function strand(colors,w){
 const step=Math.min(17,w/colors.length),r=step*.47;
 return colors.map((v,i)=>{
  const [fill,edge,light]=swatches[v],t=i-(colors.length-1)/2;
  return g(t*step,-3*(2*t/colors.length)**2,dot(0,0,r,sky,sky,2.7)+
   dot(0,0,r,fill,edge,1.1)+dot(-r*.28,-r*.33,r*.33,light))
 }).join('')
}
// 3問だった作品は元の配置のまま。宝石・図形は個別に、ビーズは段ごとに配置。
const fivePlaces={
 cake:[[-51,-34,.93],[0,-34,.93],[51,-34,.93],[-29,25,.8],[29,25,.8]],
 parfait:[[-43,-31,.86],[0,-47,.94],[43,-31,.86],[-18,6,.68],[18,6,.68]],
 donut:[[-53,22,.9],[0,-51,.9],[53,22,.9],[-54,-25,.82],[54,-25,.82]],
 house:[[-47,12,.78],[0,12,.78],[47,12,.78],[-29,-19,.6],[29,-19,.6]],
 clock:[[-37,51,.69],[0,51,.69],[37,51,.69],[-15,-46,.57],[15,-46,.57]],
 castle:[[-48,42,.85],[0,21,.84],[48,42,.85],[-62,-5,.68],[62,-5,.68]]
};
function treasure(item,highlight=false){
 const [id,variant]=item.id.split('-');
 let [base,places]=products[id](...paints[item.color??0]);
 if(variant==='star')base+=mirror(g(84,-48,path(starShape(17),sun,'#db7821',2)+spark(-6,-4,6),1,14));
 if(!item.owned)return group('silhouette',base);
 const five=highlight||item.parts.length===SESSION_LENGTH;
 if(five){
  // ろんりの作品では、元の3段の間にもう1段ずつ加える。
  places=fivePlaces[id]||[places[0],...places.slice(1).flatMap((p,i)=>
   [p.map((v,j)=>(v+places[i][j])/2),p])]
 }
 // ビーズの台に宝石や図形が混じるときも上下2段に分けて5個を見せる。
 if(five&&places[0][2]>5&&item.parts.some(p=>p.part!=='strand')){
  const [x,y,w]=places[2],pitch=Math.min(w/3,32);
  places=seq(5,i=>[x+(i<3?i-1:i-3.5)*pitch,y+(i<3?-10:10),.42])
 }
 const decorations=places.map(([x,y,k],i)=>{
  const p=item.parts[i],row=k>5;
  if(!p)return g(x,y,row?box(-k/2,-5,k,10,5,'#23365440',sky,1.3):dot(0,0,13,'#23365440',sky,2),row?1:k);
  let art=p.part==='gem'?gem(p.number):p.part==='shape'?ornament(p):strand(p.colors,row?k:40);
  if(five&&row)art=g(0,0,art,.54);
  if(highlight&&i===item.parts.length-1)art=group('mark',art);
  return g(x,y,art,row?1:k,0,`data-part="${p.part}"`)
 }).join('');
 return base+decorations
}
function starRow(n){
 if(!n)return '';
 const cols=Math.max(9,Math.ceil(Math.sqrt(n*7))),rows=Math.ceil(n/cols);
 const k=Math.min(1,10/cols,2/rows);
 return g(0,89,repeat(n,i=>{
  const row=Math.floor(i/cols),len=Math.min(n-cols*row,cols);
  return g((i%cols-(len-1)/2)*22,(row-(rows-1)/2)*18,path(starShape(10),sun,'#e38d16',1.65))
 }),k,0,'class="stars"')
}
// 5, 15, 30, 50, 75, ... completed sessions. No score or level on the badge.
function badgeTier(n){
 let tier=0;while(n>=5*(tier+1)*(tier+2)/2)tier++;return tier
}
function badgeArt(){
 const tier=badgeTier(state.sessions),[c,e]=paints[(tier+4)%paints.length];
 const emblem=[dot(0,0,6,sky),path(starShape(12),sky),
  path('M0 10Q-19 -2 -9 -8Q-4 -11 0 -6Q6 -12 10 -7Q17 -1 0 10',sky),
  path('M-12 -4L-6 0L0 -9L6 0L12 -4L9 7H-9Z',sky),
  repeat(5,i=>g(0,0,dot(0,-7,4.7,sky),1,i*72))+dot(0,0,4,sun)];
 return g(1034,27,mirror(path('M0 7L12 3L19 24L10 21L5 26Z','#fa5263','#932e53',1.2))+
  dot(0,-3,20,gold,brown,1.8)+dot(0,-3,16,c,e,1.8)+g(0,-3,emblem[tier%emblem.length]),
  1,0,'id="badge"')
}
function levelSeal(item){
 if(!item.owned)return '';
 const lv=[10,7,5,3].find(n=>n<=state.maxLv[item.type]);
 if(!lv)return '';
 const ribbon=path('M-15 10L-18 37L0 29L18 37L15 10','#ef5b61','#bd3b58',2);
 const medallion=dot(0,0,24,'#ffc543','#d58c23',2)+dot(0,0,19,'#fff4b5')+numeral(lv,0,0,.66,'#8f4519',6.5);
 return g(92,-78,ribbon+medallion,1,0,`class="levelSeal" data-level="${lv}" aria-label="レベル${lv}の証"`)
}
function albumArt(auto){
 const start=albumPage*ALBUM_SIZE;
 return albumItems().slice(start,start+ALBUM_SIZE).map((item,i)=>{
  const card=pad(254,222,item.owned?sky:'#edf8fe','#61b4d5',27)+
   g(0,item.stars?-10:0,treasure(item),item.stars ? .94 : 1.04)+starRow(item.stars)+levelSeal(item);
  const active=auto&&item.id===assembly?.id?box(-130,-114,260,232,30,'none','#ffad21',8):'';
  const button=action((item.owned?'replay':'guide')+(start+i),card,item.owned?'もういちど遊ぶ':'へやへ');
  return g(185+i%4*270,177+Math.floor(i/4)*229,auto?card+active:button,.93,0,`data-item="${item.id}"`)
 }).join('')
}
function progressBadge(){
 const filled=state.session?.done.length||0;
 return g(CX,28,repeat(SESSION_LENGTH,i=>dot((i-(SESSION_LENGTH-1)/2)*30,0,8,i<filled?sky:i===filled?sun:'#0003','#ffffff77',2)))
}
const albumPages=()=>Math.ceil(albumItems().length/ALBUM_SIZE);
function collection(auto=false){
 const title=g(CX,27,icons.album,.49);
 const head=auto?title:bar(title+badgeArt(),'#23769d');
 const arrow=d=>{
  const enabled=albumPage+d>=0&&albumPage+d<albumPages();
  const art=pad(90,50,sky,'#479cc5',25)+g(0,0,line('M-5 -11L7 0L-5 11','#226992',7),1,d<0?180:0);
  return g(CX+d*134,778,enabled?action(d<0?'prevPage':'nextPage',art,d<0?'前のページ':'次のページ'):
   group('',art,'opacity=".38" aria-disabled="true"'))
 };
 return head+albumArt(auto)+words(CX,780,`${albumPage+1} / ${albumPages()}`,30,'#154e75')+(auto?'':arrow(-1)+arrow(1))
}
function showBadge(){
 if(!state.badgePending)return;
 state.badgePending=false;save();
 // A single, static sparkle on the first intentional album visit.
 fx.innerHTML=group('badgeLight',spark(1001,20,11,sun)+spark(1067,30,10)+spark(1058,10,6,sun));
 const light=fx.firstElementChild;
 setTimeout(()=>light.remove(),1500)
}
function partArt(){
 return g(CX,410,treasure(assembly,true),3.3,0,`data-item="${assembly.id}"`)
}
function breakArt(){
 const button=(x,act,icon,c,shade,label)=>g(x,410,action(act,dot(0,10,129,shade)+dot(0,0,129,c)+icon,label));
 return button(418,'continue',g(-8,0,icons.play,2.09),'#ff762c','#da531f','つづける')+
  button(762,'end',g(0,0,icons.home,2.6),'#1daee6','#1687bd','おわる')
}
function collect(s){
 const type=s.plan?.[0]??s.type;
 let item=albumItems().find(a=>a.id===s.itemId);
 // 旧版で完成品の枠を選んだまま中断した場合も、空き枠に振り替える。
 if(item.owned&&s.mode!=='replay'){
  item=nextItem(item.room);s.itemId=item.id
 }
 assembly={...item,owned:true,type,parts:s.done.slice(),color:s.done[0].color};
 if(s.done.length!==SESSION_LENGTH||debugReturn)return;
 if(item.owned)assembly.stars=++item.stars;
 else Object.assign(item,assembly);
 for(const played of new Set(s.plan??[s.type])){
  const ids=ROOMS[roomOf(played)].types,next=ids[ids.indexOf(played)+1];
  if(next)state.unlocked[next]=true
 }
 const before=badgeTier(state.sessions);
 state.sessions++;
 if(badgeTier(state.sessions)!==before)state.badgePending=true;
 state.lastRun={type,mode:s.mode,itemId:s.mode==='replay'?s.itemId:null,fixedSpec:s.fixedSpec};
 state.session=null
}
function replaySource(n){
 const item=albumItems()[n];
 if(item?.owned)return item
}
function guideToItem(n){
 const item=albumItems()[n],ids=ROOMS[item.room].types;
 // Items are made in room order. Point to the next lesson if it is ready.
 const target=ids.filter(playable).at(-1)||ids[0];
 openRoom(item.room,target)
}

// One set of M1 timers per question, independent of hint and piece redraws.
let endIdle;
function stopIdle(){
 endIdle?.();endIdle=null;
 clearTimeout(timers.idle);clearInterval(timers.tick);clearTimeout(timers.reset);
 $('.skyBird')?.classList.remove('flying');
 $('.piece.lit')?.classList.remove('lit')
}
function runIdle(){
 stopIdle();endIdle=game().idle?.()
}
function shapeIdle(){
  let prev=-1;
  function light(){
   const all=[...scene.querySelectorAll('.piece')].filter(el=>el!==drag?.node);
   const free=all.filter(el=>!el.classList.contains('placed'));
   const next=free.find(el=>+el.dataset.index>prev)||free.find(el=>+el.dataset.index!==prev)||all.find(el=>+el.dataset.index!==prev);
   if(next){
    prev=+next.dataset.index;next.classList.add('lit');
    timers.reset=setTimeout(()=>next.classList.remove('lit'),1150)
   }
   timers.idle=setTimeout(light,8000)
  }
  timers.idle=setTimeout(light,5800)
}

function glitter(x,y){
 return repeat(10,i=>{
  const a=i*pi/5,r=85+(i*17)%72,dx=Math.sin(a),dy=Math.cos(a);
  const color=[sky,'#ffe43d','#ff87ab','#fff7ae'][i%4];
  const art=i%3?spark(0,0,19,color):path(starShape(14),color);
  return g(x+dx*42,y+dy*42,group('burst',art,`style="--dx:${r*dx}px;--dy:${r*dy}px;animation-delay:${i%4*.03}s"`))
 })
}
function celebrate(){
 $('#puzzle').classList.add('solved');
 game().celebrate?.();
 const points=game().points||[[CX,CY]];
 fx.innerHTML=(typeof points==='function'?points(q):points).map(([x,y])=>glitter(x,y)).join('')
}
let finishPart=null;
function waitPart(ms){
 return new Promise(resolve=>{
  finishPart=()=>{
   clearTimeout(timer);finishPart=null;resolve()
  };
  const timer=setTimeout(finishPart,ms)
 })
}
async function win(){
 if(locked||page!=='play')return;
 locked=true;clearTimeout(timers.stable);
 firstAnswer(true);
 const s=state.session;
 const {event,lv}=progress(q.type,q.first);
 if(event==='levelup')s.levelUp=lv;
 s.done.push(descriptor(q));
 stopIdle();drawPuzzle();$('#token').innerHTML=progressBadge();
 const counts=scene.querySelectorAll('[data-count]');
 counts.forEach(t=>{t.classList.add('mark');t.style.animationDelay=(Number(t.dataset.count)*.53/Math.max(1,counts.length-1))+'s'});
 celebrate();const praise=fanfare();
 // 画面が切り替わる前に正解と解放を確定する。
 s.current=null;
 const complete=s.done.length===SESSION_LENGTH;
 bgmPreparePart(s,complete&&!debugReturn);
 collect(s);
 log('correct',{session:s.id,id:q.id,type:s.type,level:q.level,st:q.st,hints:q.errors,first:q.first,
  nextLevel:lv,nextStep:state.diff[s.type].st,difficulty:event});
 if(complete)log('session_complete',{session:s.id,type:s.type,mode:s.mode,item:s.itemId,questions:s.done.map(t=>t.id)});
 await waitMs(990);
 show('part');
 const {bridge}=game();
 if(bridge)fx.innerHTML=`<svg class="bridge" width="1180" height="820" overflow="hidden">${bridge(q)}</svg>`;
 const partTime=waitPart(complete?1650:bridge?1600:1200);
 if(event&&event!=='levelup'&&await praise)await playVoiceQueue([event]);
 await partTime;
 if(!complete){locked=false;advance();return}
 if(debugReturn){locked=false;return debugPanel()}
 albumPage=Math.floor(albumItems().findIndex(a=>a.id===assembly.id)/ALBUM_SIZE);
 show('award');
 const clips=['complete'];
 if(s.levelUp){
  clips.push('levelup','level'+s.levelUp);
  if([5,10,15,20].includes(s.levelUp))clips.push('milestone'+s.levelUp);
  fx.innerHTML=g(CX,33,box(-220,-29,440,58,29,'#ffcf42','#fff',4)+caption(12,'レベルアップ！',35,'#873323'),1,0,'id="levelUp"')+
   glitter(CX-231,45)+glitter(CX+231,45)
 }
 await Promise.all([waitMs(1450),playVoiceQueue(clips)]);
 locked=false;
 if(measureTime().playSeconds>=state.restMinutes*60){
  state.pause=true;state.playSeconds=0;show('break');save()
 }else continueRun()
}
function continueRun(){
 const run=state.lastRun;
 if(run.mode==='scene')playScene();
 else start(run.type,run.mode,run.itemId,run.fixedSpec)
}

function closeVisit(){
 if(!visit)return;
 if(visit.start!==null)visit.ms+=performance.now()-visit.start;
 log('view_end',{area:visit.area,automatic:visit.automatic,durationMs:Math.round(visit.ms)});visit=null
}
let explainTimer=null;
function playExplainPart(type,part){
 explainFrame.onload=()=>{
  // 閉じてすぐ開き直した場合、前の src の解除による読み込みは無視する。
  if(explainFrame.contentDocument?.URL==='about:blank')return;
  explainFrame.onload=null;
  const next=part==='b'?()=>playExplainPart(type,'a'):closeExplain;
  explainTimer=setTimeout(next,EXPLAIN_MS[type][part])
 };
 explainFrame.src=`assets/explain/${type}_${part}.html`
}
function openExplain(){
 if(!explain.hidden||!EXPLAIN_TYPES.has(q.type))return;
 stopIdle();
 if(EXPLAIN_MS[q.type])playExplainPart(q.type,'b');
 else explainFrame.src=`assets/explain/${q.type}.html`;
 explain.hidden=false
}
function hideExplain(){
 clearTimeout(explainTimer);explainTimer=null;
 explainFrame.onload=null;
 explain.hidden=true;
 explainFrame.removeAttribute('src')
}
function closeExplain(){
 if(explain.hidden)return;
 hideExplain();
 if(page==='play')runIdle()
}
function show(next){
 if(!explain.hidden)hideExplain();
 const changed=page!==next;
 stopIdle();clearTimeout(timers.stable);clearTimeout(hold);fx.innerHTML='';
 closeVisit();
 if(next==='home'){park();room=null;focusType=null;assembly=null}
 page=next;world.dataset.page=page;
 panel.hidden=true;panel.innerHTML='';
 if(next==='view'||next==='award'){
  visit={area:'album',start:document.hidden?null:performance.now(),ms:0,automatic:next==='award'};
  log('view_open',{area:visit.area,automatic:visit.automatic})
 }
 draw();
 bgmSync();
 if(!changed)return;
 if(unlocked&&VOICE_CLIPS['annai_'+next])playVoice('annai_'+next)
}
function draw(){
 drawField();
 if(page==='scene')scene.innerHTML=sceneArt();
 if(page==='home')scene.innerHTML=homeArt();
 if(page==='room')scene.innerHTML=roomArt();
 if(page==='part')scene.innerHTML=partArt();
 if(page==='view')showBadge();
 if(page==='play'){scene.innerHTML=playArt();drawPuzzle();runIdle()}
 if(page==='view'||page==='award')scene.innerHTML=collection(page==='award');
 if(page==='break')scene.innerHTML=breakArt()
}
const dailyRows=data=>Object.keys(data).sort().reverse().map(d=>[d,...data[d]]);
function totals(){
 if(state.daily)return dailyRows(state.daily);
 // 旧方式を移行時の照合と移行失敗時の表示に使う。
 const data=Object.create(null);
 for(const e of state.events){
  const r=data[e.day]??=(Array(5).fill(0));
  if(e.event==='session_complete')r[0]++;
  if(e.event==='first_answer'&&e.ok)r[1]++;
  if(e.event==='correct'&&e.hints>0)r[2]++;
  if(e.event==='replay')r[3]++;
  if(e.event==='view_open'&&!e.automatic)r[4]++
 }
 return dailyRows(data)
}
function difficultyOptions(max,value){
 return repeat(max,i=>`<option value="${i+1}" ${i+1===value?'selected':''}>${i+1}</option>`)
}
function changeLevel(type,level,step){
 const d=state.diff[type],from=d.lv,fromStep=d.st;
 if(level===from&&step===fromStep)return;
 Object.assign(d,{lv:level,st:step,up:0,miss:0,down:false});
 state.maxLv[type]=Math.max(state.maxLv[type],level);
 for(const s of [state.session,...Object.values(state.parked)]){
  if(s?.type!==type||!s.current||s.fixedSpec||s.touched||s.current.first!==null)continue;
  const id=s.current.id;
  s.current=null;
  log('replaced',{id,session:s.id,type,reason:'level_change'})
 }
 log('level_change',{type,from,fromStep,level,step})
}
function bindLongPress(el,open){
 let timer,press;
 function cancelPress(){clearTimeout(timer);press=null}
 el.oncontextmenu=e=>e.preventDefault();
 el.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  e.preventDefault();el.setPointerCapture(e.pointerId);press=e;
  timer=setTimeout(()=>{
   cancelPress();
   if(el.isConnected&&!document.hidden)open()
  },HOLD_MS)
 };
 el.onpointermove=e=>{
  if(press&&Math.hypot(e.clientX-press.clientX,e.clientY-press.clientY)>18)cancelPress()
 };
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=cancelPress
}
const debugChoices={};
function debugPanel(){
 quiet();show('debug');
 if(debugReturn){
  // 入力・タイマーを止めてから、元の問題と保存対象を戻す。
  ({state,q,room,assembly}=debugReturn);debugReturn=null;
  if(master)master.gain.value=state.sound?1:0
 }
 panel.hidden=false;
 const lessons=TYPES.map(t=>{
  const {lv,st}=debugChoices[t]??state.diff[t],name=modules[t].name;
  return `<div class="lesson"><div><b>${name}</b></div>
   <label>Lv <select id="debug-level-${t}" aria-label="${name}のレベル">${difficultyOptions(20,lv)}</select></label>
   <label>ステップ <select id="debug-step-${t}" aria-label="${name}のステップ">${difficultyOptions(5,st)}</select></label>
   <button data-debug="${t}">あそぶ</button></div>`
 }).join('');
 panel.innerHTML=`<div><header><h1>デバッグモード</h1><button id="toSettings">設定にもどる</button></header>
 <section><div class="settings"><label>初期設定レベル <select id="startLevel">${difficultyOptions(20,state.startLevel)}</select></label>
 <button id="applyStart">全型の現在レベルを初期設定レベルにそろえる</button></div>
 <p>初期設定は新規開始時に使います。「そろえる」を押すと、全型がそのレベルのステップ1になります。</p>
 <output id="applyStatus"></output></section>
 <section><h2>教材を選んで試す</h2><p>プレイの結果は記録に残りません。×でこの画面に戻れます。</p>
 <div class="levels" id="debugList">${lessons}</div></section></div>`;
 panel.scrollTop=0;
 $('#toSettings').onclick=parents;
 $('#startLevel').onchange=e=>{
  state.startLevel=+e.target.value;$('#applyStatus').value='';save()
 };
 $('#applyStart').onclick=()=>{
  for(const type of TYPES){
   changeLevel(type,state.startLevel,1);
   Object.assign(state.diff[type],{up:0,miss:0,down:false});
   delete debugChoices[type];
   $('#debug-level-'+type).value=state.startLevel;
   $('#debug-step-'+type).value=1
  }
  save();$('#applyStatus').value=`全${TYPES.length}型をレベル${state.startLevel}・ステップ1にそろえました。`
 };
 for(const button of panel.querySelectorAll('[data-debug]'))button.onclick=()=>{
  const t=button.dataset.debug;
  const fixed=debugChoices[t]={lv:+$('#debug-level-'+t).value,st:+$('#debug-step-'+t).value};
  unlock();quiet();measureTime();
  debugReturn={state,q,room,assembly};
  // 通常の進捗・中断問題・図鑑から独立した一時セッション。
  state={...structuredClone(state),parked:{},session:null,events:[]};
  start(t,'debug',null,fixed)
 }
}
function parents(){
 if(page!=='debug')lastPage=page;
 quiet();show('parent');panel.hidden=false;
 const active=TYPES.filter(t=>modules[t]),selected=q?.type||active[0];
 const levels=active.map(t=>{
  const {lv,st,att,fc}=state.diff[t],name=modules[t].name;
  const rate=att?`${Math.round(fc*100/att)}%（${fc}/${att}）`:'—';
  return `<div class="lesson"><div><b>${name}</b><small>初答正解率 ${rate}</small></div>
   <label>Lv <select id="level-${t}" data-level="${t}" aria-label="${name}のレベル">${difficultyOptions(20,lv)}</select></label>
   <label>ステップ <select id="step-${t}" data-step="${t}" aria-label="${name}のステップ">${difficultyOptions(5,st)}</select></label></div>`
 }).join('');
 const choices=active.map(t=>`<option value="${t}" ${selected===t?'selected':''}>${modules[t].name}</option>`).join('');
 panel.innerHTML=`<div><header><div class="heading"><h1>保護者用の記録</h1><span id="version">本格版 v53</span></div><button id="close">もどる</button></header>
 <section class="settings"><div><h2>休憩までの時間</h2><p>時間が来たら、${SESSION_LENGTH}問が終わったところで休憩します。</p></div>
 <div class="stepper"><button id="restMinus" aria-label="10分短くする">−</button><output id="restMinutes"></output>
 <button id="restPlus" aria-label="10分長くする">＋</button></div></section>
 <section><h2>教材ごとのレベル</h2>
 <p>レベルやステップを変えると、次の未着手の問題から反映されます。初答正解率は自動出題と通常の部屋で解き終えた問題の記録です。</p>
 <div class="levels">${levels}</div>
 <div class="free"><h2>フリーモード</h2>
 <select id="freeType" aria-label="教材">${choices}</select>
 <label>Lv <select id="freeLevel" aria-label="フリーモードのレベル">${difficultyOptions(20,state.diff[selected].lv)}</select></label>
 <label>ステップ <select id="freeStep" aria-label="フリーモードのステップ">${difficultyOptions(5,state.diff[selected].st)}</select></label>
 <button id="freeStart">${SESSION_LENGTH}問あそぶ</button></div></section>
 <section><h2>日別の記録</h2>
 <div class="scroll"><table><thead><tr><th>日付</th><th>セッション</th><th>初答正解</th><th>ヒント後正解</th><th>再プレイ</th><th>図鑑の閲覧</th></tr></thead>
 <tbody></tbody></table></div>
 <p>セッションは${SESSION_LENGTH}問を終えた回数です。図鑑の閲覧には自動で表示された分を含めていません。</p>
 </section><section><h2>記録のバックアップと復元</h2>
 ${storageOK?'':'<p>この端末に保存できません。閉じる前に「記録をすべてコピー（バックアップ）」で記録を控えてください。</p>'}
 <button id="copy">記録をすべてコピー（バックアップ）</button><output id="status"></output>
 <p><label for="restoreInput">復元するには、コピーした記録を貼り付けてください。今の記録は上書きされます。</label></p>
 <textarea id="restoreInput" spellcheck="false"></textarea>
 <button id="restore">復元する</button><output id="restoreError" role="alert"></output></section></div>`;
 const tbody=panel.querySelector('tbody');
 for(const row of totals()){
  const tr=tbody.insertRow();
  for(const value of row)tr.insertCell().textContent=value
 }
 panel.scrollTop=0;
 bindLongPress($('#version'),debugPanel);
 function restSetting(delta=0){
  state.restMinutes=Math.max(10,Math.min(120,state.restMinutes+delta));
  $('#restMinutes').value=state.restMinutes+'分';
  $('#restMinus').disabled=state.restMinutes===10;
  $('#restPlus').disabled=state.restMinutes===120;
  if(delta)save()
 }
 restSetting();
 $('#restMinus').onclick=()=>restSetting(-10);
 $('#restPlus').onclick=()=>restSetting(10);
 $('#close').onclick=()=>{
  if(lastPage==='play'&&!state.session.current)advance();
  else show(lastPage)
 };
 const freeType=$('#freeType'),freeLevel=$('#freeLevel'),freeStep=$('#freeStep');
 freeType.onchange=()=>{
  const d=state.diff[freeType.value];freeLevel.value=d.lv;freeStep.value=d.st
 };
 panel.querySelectorAll('.lesson select').forEach(el=>el.onchange=()=>{
  const type=el.dataset.level||el.dataset.step;
  changeLevel(type,+$('#level-'+type).value,+$('#step-'+type).value);
  if(type===freeType.value)freeType.onchange()
 });
 $('#freeStart').onclick=()=>{
  unlock();quiet();start(freeType.value,'free',null,{lv:+freeLevel.value,st:+freeStep.value})
 };
 $('#copy').onclick=async()=>{
  let text;
  try{text=localStorage.getItem(KEY)}catch{}
  text??=JSON.stringify(state);
  try{await navigator.clipboard.writeText(text);$('#status').value='コピーしました'}
  catch{
   if(panel.hidden)return;
   const input=$('#copyText')||document.createElement('textarea');
   input.id='copyText';$('#status').after(input);
   input.value=text;input.readOnly=true;input.focus();input.select();input.setSelectionRange(0,text.length);
   let ok=false;try{ok=document.execCommand('copy')}catch{}
   $('#status').value=ok?'コピーしました':'選択した記録をコピーしてください';if(ok)input.remove()
  }
 }
 $('#restore').onclick=()=>{
  const raw=$('#restoreInput').value,error=$('#restoreError');
  const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  let data;
  try{data=JSON.parse(raw)}catch{}
  if(!object(data)||!object(data.diff)||!Array.isArray(data.album)||
     !Array.isArray(data.albumExtra)||!object(data.unlocked)){
   error.value='記録の形式が正しくありません。バックアップ全体を貼り付けてください。';return
  }
  try{localStorage.setItem(KEY,raw)}
  catch{error.value='この端末に記録を保存できません。';return}
  // 再読み込みの pagehide で復元直前の状態に戻さない。
  restoring=true;
  try{localStorage.setItem(KEY+'_shadow',raw)}catch{}
  location.reload()
 }
}
async function toggleFullscreen(){
 try{
  if(document.fullscreenElement||document.webkitFullscreenElement){
   await (document.exitFullscreen||document.webkitExitFullscreen)?.call(document)
  }else{
   const root=document.documentElement;
   await (root.requestFullscreen||root.webkitRequestFullscreen)?.call(root)
  }
 }catch{}
}
function activate(act){
 // 保護者設定の changeLevel(type,level,step) と分け、今の問題だけを差し替える。
 function changeLevel(delta){
  const s=state.session;
  if(page!=='play'||!s||!q)return;
  const type=q.type,d=s.fixedSpec??state.diff[type];
  const lv=Math.max(1,Math.min(20,d.lv+delta));
  if(lv===d.lv)return;
  d.lv=lv;d.st=1;
  if(!s.fixedSpec){
   d.up=0;d.miss=0;d.down=false;
   state.maxLv[type]=Math.max(state.maxLv[type],lv)
  }
  quiet();save();
  s.current=null;
  newQuestion(type)
 }
 if(locked||act==='parent')return;
 if(act==='sound'){
  quiet();state.sound=!state.sound;
  if(master)master.gain.value=state.sound?1:0;
  bgmSync();
  save();$('#soundIcon').innerHTML=soundIcon();if(state.sound)tone(659);return
 }
 if(act==='explain'){
  if(page==='play')openExplain();
  return
 }
 if(act==='fullscreen'){toggleFullscreen();return}
 if(act==='lvDown'||act==='lvUp'){changeLevel(act==='lvUp'?1:-1);return}
 if(page==='play'&&game().action?.(act))return;
 quiet();tone(523,0,.15,.048);
 if(act==='home')return debugReturn?debugPanel():show('home');
 if(act==='view'){albumPage=0;show('view')}
 if(page==='view'&&(act==='prevPage'||act==='nextPage')){
  albumPage=Math.max(0,Math.min(albumPages()-1,albumPage+(act==='nextPage'?1:-1)));
  scene.innerHTML=collection()
 }
 if(act.startsWith('room-'))openRoom(act.slice(5));
 if(page==='room'&&(act==='roomPrev'||act==='roomNext')){
  roomPage=Math.max(0,Math.min(roomPages()-1,roomPage+(act==='roomNext'?1:-1)));
  scene.innerHTML=roomArt()
 }
 if(act.startsWith('type-'))start(act.slice(5));
 if(act.startsWith('guide'))guideToItem(Number(act.slice(5)));
 if(act.startsWith('replay')){
  const item=replaySource(Number(act.slice(6)));
  if(item){closeVisit();start(item.type,'replay',item.id)}
 }
 if(act==='continue'||act==='end'){
  state.pause=false;log('boundary',{choice:act});
  if(act==='end')show('home');
  else continueRun()
 }
}
function coord(e){
 const p=world.createSVGPoint();p.x=e.clientX;p.y=e.clientY;
 return p.matrixTransform(world.getScreenCTM().inverse())
}
function cancel(){
 clearTimeout(hold);
 if(drag){drag.node.classList.remove('pressed');drag.node.style.opacity='';drag=null;fx.innerHTML=''}
 if(!locked&&page==='play')game().afterDraw?.()
}
function moving(i){return game().moving?.(i)||''}

function getState(){
 const playing=page==='play',s=state.session,data=measureTime();
 const done=s?.done.length??SESSION_LENGTH;
 return JSON.parse(JSON.stringify({
  page,room:['home','view','parent','debug'].includes(page)?null:room,
  sessionLength:SESSION_LENGTH,questionNumber:playing?Math.min(SESSION_LENGTH,done+(s?.current?1:0)):
   page==='part'?assembly.parts.length:page==='award'?SESSION_LENGTH:null,
  playSeconds:data.playSeconds,restMinutes:data.restMinutes,startLevel:data.startLevel,
  albumPage:albumPage+1,albumPages:albumPages(),debug:!!debugReturn,
  type:playing?q.type:null,level:playing?q.level:null,q:playing?q:null,locked,
  unlocked:state.unlocked,available:byType(t=>!!modules[t]),album:albumItems(),
  sessions:state.sessions,diff:state.diff,maxLv:state.maxLv,mode:playing?s?.mode||state.lastRun?.mode:null,
  progress:playing?done:page==='part'?assembly.parts.length:null,
  item:playing?s?.itemId||assembly?.id:page==='part'?assembly.id:null
 }))
}

function boot(typeList){
 // 型の登録は各モジュールの読み込み時に済む。部屋との対応はここで確認する。
 for(const room of roomIds)ROOMS[room].types=[];
 for(const {id,room} of typeList)ROOMS[room].types.push(id);
 TYPES=typeList.map(({id})=>id);
 for(const id of Object.keys(modules))if(!roomOf(id))throw Error('型の登録を確認してください '+id);

 state=fresh();
 try{
  const raw=localStorage.getItem(KEY),saved=JSON.parse(raw)??{};
  // 既定値を入れる前に、主データにない型だけを控えから補う。
  try{
   const shadow=JSON.parse(localStorage.getItem(KEY+'_shadow'));
   if(shadow)for(const key of ['diff','maxLv','unlocked']){
    saved[key]={...shadow[key],...saved[key]}
   }
  }catch{}
  if(Object.keys(saved).length){
   // 記録済みの項目を優先し、新しく追加した設定と図鑑の巻は既定値で補う。
   const defaults=fresh(saved.startLevel);
   state={...defaults,...saved,flags:{...saved.flags},unlocked:{...defaults.unlocked,...saved.unlocked},
    diff:{...saved.diff,...byType(t=>({...defaults.diff[t],...saved.diff?.[t]}))},
    maxLv:{...saved.maxLv,...byType(t=>saved.maxLv?.[t]??saved.diff?.[t]?.lv??defaults.startLevel)}};
   // 旧かたちあわせのうち、おうちブロックの図鑑・中断データだけを移す。
   const houses=parts=>parts?.length&&parts.every(p=>p.kind==='house');
   for(const item of albumItems()){
    if(item.type==='shape'&&houses(item.parts))item.type='blocks'
   }
   for(const s of [state.session,...Object.values(state.parked)]){
    if(s?.type!=='shape'||!(s.current?.format==='blocks'||houses(s.sources)))continue;
    s.type='blocks';
    if(s.current)s.current.type='blocks';
    s.key=sessionKey(s.mode,'blocks',s.itemId,s.fixedSpec)
   }
   if(saved.unlocked?.blocks==null&&state.unlocked.copy)state.unlocked.blocks=true;
   const parked={};
   for(const s of [state.session,state.lastRun,...Object.values(state.parked)]){
    if(!s)continue;
    if(s.mode==='free'&&!s.fixedSpec)s.fixedSpec={lv:[1,1,3,5,8][s.fixedLevel]??1,st:1};
    delete s.fixedLevel;
    if(s===state.lastRun)continue;
    if(s.mode==='free')s.key=sessionKey('free',s.type,null,s.fixedSpec);
    const t=s.current;
    if(t&&t.st==null){
     t.st=1;
     if(roomOf(t.type)==='kazu')t.format='v4';
     else t.legacy=t.level
    }
    if(s!==state.session)parked[s.key]=s
   }
   // 移行した通常プレイの保存キーには図鑑IDが入る。部屋からはIDなしで
   // 再開するため、保存には含めない参照を用意し、再開時に通常のキーに戻す。
   const roomKey=sessionKey('room','blocks',null,null);
   const paused=[state.session,...Object.values(parked)].find(s=>s?.type==='blocks'&&!s.plan&&s.mode==='room');
   if(paused&&paused.key!==roomKey&&!(roomKey in parked)){
    Object.defineProperty(parked,roomKey,{configurable:true,get(){
     delete parked[paused.key];
     paused.key=roomKey;
     delete parked[roomKey];
     return parked[roomKey]=paused
    }})
   }
   state.parked=parked
  }
  if(raw!==null&&saved.daily==null)migrateLog(raw)
 }catch{
  loadFailed=true;storageOK=false;state=fresh();
  try{
   const raw=localStorage.getItem(KEY);
   if(raw!==null)localStorage.setItem(KEY+'_corrupt',raw)
  }catch{}
 }
 q=state.session?.current||null;

 explain.addEventListener('click',closeExplain);
 // 開くタップの直後に、表示された説明へ同じタップの click が届くのを防ぐ。
 world.addEventListener('touchend',e=>{
  if(!explain.hidden&&e.cancelable)e.preventDefault()
 },{passive:false});
 world.addEventListener('contextmenu',e=>e.preventDefault());
 world.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  // シーン再生中（locked）でも音だけは解錠する。トップ画面のBGMを
  // 最初のタップから鳴らすため（carbon_layout.md の入り方仕様）。
  unlock();
  if(page==='scene'&&finishScene){e.preventDefault();finishScene();return}
  if(page==='part'&&finishPart){e.preventDefault();finishPart();return}
  if(locked||drag)return;
  e.preventDefault();
  const node=e.target.closest('[data-act],[data-piece]');if(!node)return;
  clearTimeout(timers.stable);
  const from=coord(e),act=node.dataset.act;
  drag={node,act,i:Number(node.dataset.piece),id:e.pointerId,from,moved:false};
  world.setPointerCapture(e.pointerId);node.classList.add('pressed');
  if(act==='parent')hold=setTimeout(()=>{
   if(drag&&drag.act==='parent'&&!drag.moved){cancel();parents()}
  },HOLD_MS)
 });
 world.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const p=coord(e);
  if(!drag.moved&&dist(p,drag.from)<(drag.act?25:game().dragAt?8:11))return;
  clearTimeout(hold);
  if(!drag.moved&&!drag.act){
   drag.node.classList.remove('lit');drag.node.style.opacity='.22';
   fx.innerHTML=(game().dragAt?'<g id="snap"></g>':'')+'<g id="moving">'+moving(drag.i)+'</g>'
  }
  drag.moved=true;
  if(!drag.act){
   const pos=game().dragAt?.(drag.i,p,drag.from)??p;
   $('#moving').setAttribute('transform',`translate(${pos.x} ${pos.y})`)
  }
 });
 world.addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  if(!ctx||ctx.state!=='running')unlock();
  const {act,i,moved,from}=drag,p=coord(e);cancel();
  if(act){if(!moved||dist(p,from)<56)activate(act);return}
  if(page!=='play'||locked)return;
  clearTimeout(timers.stable);
  state.session.touched=true;game().answer(i,p,moved||dist(p,from)>(game().dragAt?8:22),from);
  if(!locked)game().afterDraw?.()
 });
 for(const event of ['lostpointercapture','pointercancel'])world.addEventListener(event,e=>{if(drag?.id===e.pointerId)cancel()});
 document.addEventListener('visibilitychange',()=>{
  save();
  if(document.hidden){
   cancel();clearTimeout(timers.stable);quiet();
   if(visit&&visit.start!==null){visit.ms+=performance.now()-visit.start;visit.start=null}
  }else{
   if(visit)visit.start=performance.now();
   if(page==='play'&&!locked)game().afterDraw?.()
  }
 });
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&ctx&&ctx.state!=='running'&&state.sound&&page!=='parent')ctx.resume().catch(()=>{});
  bgmSync()
 });
 window.addEventListener('pagehide',()=>{closeVisit();save();visibleSince=null});
 window.addEventListener('pageshow',measureTime);
 setInterval(()=>{if(visibleSince!==null&&page!=='debug')save()},5000);

 window.__bgmState=()=>({
  track:bgmCurrent?.key??null,vol:bgmBus?bgmBus.gain.value:null,
  filter:bgmFilter?bgmFilter.frequency.value:null,playing:!!bgmCurrent
 });
 window.__test={getState};
 if(state.pause)room=roomOf(state.lastRun.type);
 // デバッグ用の複製を作る前に旧キーを移し、主キーに書けたときだけ削除する。
 const oldDemo='sansu_color_maze_demo_v2';
 let moveDemo=false;
 try{
  if(!loadFailed&&state.flags.mazeDemo==null&&localStorage.getItem(oldDemo)!==null){
   state.flags.mazeDemo=true;moveDemo=true
  }
 }catch{}
 log('launch',{variant:VARIANT});
 if(moveDemo&&storageOK)try{localStorage.removeItem(oldDemo)}catch{}
 if(state.pause)show('break');
 else playScene()
}

export {
  VARIANT, KEY, $, world, scene, bg, fx, panel, seq, repeat, pick, sum, shuffle, pi, dist, g,
  paint, path, oval, dot, box, group, mirror, line, rect, many, sky, ink, sun, phase, spark,
  starShape, question, eyes, apple, orange, bird, VOICE_CLIPS, lastVoiceIndex, RECORDINGS, ctx,
  master, voicePlayer, voiceId, unlocked, soundNodes, BGM_DATA, BGM_XF, BGM_TRACKS, bgmBuffers,
  bgmSources, bgmDucks, bgmFilter, bgmBus, bgmInput, jingleInput, bgmCurrent, bgmPending,
  bgmResume, bgmVolume, bgmDuckLevel, bgmVoiceEnd, bgmPartKey, bgmBeforeAward, bgmJinglePending,
  bgmBuffer, bgmInit, bgmRamp, bgmSetVolume, bgmDuck, bgmVoiceStart, bgmWatchVoice, bgmSource,
  bgmStop, bgmLoop, bgmPlayJingle, bgmPlayKey, bgmPreparePart, bgmScene, bgmSync, unlock,
  cancelClip, stopVoice, stopTones, quiet, waitMs, playVoice, playVoiceQueue, guideLast, tone,
  fanfare, ROOMS, roomIds, TYPES, roomOf, modules, byType, registerType, playable, legacyLevel,
  nearestLevel, formatFor, game, initialDiff, sessionKey, fresh, state, storageOK, page, room, q,
  locked, drag, hold, visit, lastPage, focusType, assembly, timers, save, day, log, questionEvent,
  progress, descriptor, questionSpec, newQuestion, park, nextItem, start, advance, firstAnswer,
  firstMissVoice, wrong, CX, CY, TY, HEADER, icons, action, soundIcon, control, controls, bar,
  pad, drawField, caption, homeArt, lockedArt, roomArt, openRoom, playArt, tray, piece, count,
  drawPuzzle, savedKazu, savedBoard, registerKazu, belowBar, gemPart, sessionParts, unusedNumber,
  numberLevel, numberPart, numberKeys, takeNumber, checkNumber, showChoices, hintStage, range,
  lessonTable, replayRange, shuffledKeys, quiz, words, promptBar, keyCap, quizKeys, touchSave,
  nextMove, gridPoint, splitTotal, zukeiTable, zukeiChoices, logicTable, blockColors, tiles,
  swatches, dissection, flipIcon, silhouetteOutline, blockWidth, showAgain, pieceLight,
  shapeFeedback, glyphs, numeral, pickedArt, flyToPicked, clockFace, watermelon, frameId,
  stopMotion, tween, paints, cream, brown, navy, glass, gold, windowPane, doorway, wheel,
  products, gem, ornament, strand, treasure, starRow, badgeTier, badgeArt, levelSeal, albumArt,
  progressBadge, collection, showBadge, partArt, breakArt, collect, replaySource, guideToItem,
  endIdle, stopIdle, runIdle, shapeIdle, glitter, celebrate, win, closeVisit, show, draw, totals,
  difficultyOptions, changeLevel, parents, activate, coord, cancel, moving, getState, boot
};
