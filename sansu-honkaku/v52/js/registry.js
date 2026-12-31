import './types/balance.js';
import './types/count.js';
import './types/animals.js';
import './types/compare.js';
import './types/fruits.js';
import './types/clock.js';
import './types/diff.js';
import './types/hidden.js';
import './types/trains.js';
import './types/share.js';
import './types/jugs.js';
import './types/coins.js';
import './types/dress.js';
import './types/numline.js';
import './types/groups.js';
import './types/measure.js';
import './types/calendar.js';
import './types/magic.js';
import './types/graph.js';
import './types/chance.js';
import './types/elapsed.js';
import './types/frac.js';
import './types/estimate.js';
import './types/venn.js';
import './types/paths.js';
import './types/hozon.js';
import './types/tsukuru.js';
import './types/pyramid.js';
import './types/kenken.js';
import './types/toriai.js';
import './types/kakuro.js';
import './types/shape.js';
import './types/blocks.js';
import './types/copy.js';
import './types/shikaku.js';
import './types/fit.js';
import './types/photo.js';
import './types/paperfold.js';
import './types/tenkai.js';
import './types/map.js';
import './types/towers.js';
import './types/mirror.js';
import './types/stroke.js';
import './types/halve.js';
import './types/area.js';
import './types/build3d.js';
import './types/perim.js';
import './types/spin.js';
import './types/bones.js';
import './types/overlay.js';
import './types/section.js';
import './types/kado.js';
import './types/takara.js';
import './types/jiku.js';
import './types/domino.js';
import './types/tsunagu.js';
import './types/shaka.js';
import './types/fillo.js';
import './types/gokigen.js';
import './types/masyu.js';
import './types/squareit.js';
import './types/lits.js';
import './types/pattern.js';
import './types/order.js';
import './types/match.js';
import './types/balloon.js';
import './types/track.js';
import './types/place.js';
import './types/mystery.js';
import './types/maze.js';
import './types/hoshi.js';
import './types/tent.js';
import './types/kawari.js';
import './types/akari.js';
import './types/hanoi.js';
import './types/elim.js';
import './types/master.js';
import './types/hashi.js';
import './types/sudoku.js';
import './types/picross.js';
import './types/routes.js';
import './types/truth.js';
import './types/norinori.js';
import './types/river.js';
import './types/trans.js';
import './types/wakka.js';
import './types/nisemono.js';
import './types/angou.js';
import './types/hitori.js';
import './types/amida.js';
import './types/hakyuu.js';
import './types/kuromasu.js';
import './types/yinyang.js';
import './types/yajilin.js';

// 部屋ごとの表示順と解放順。
export const TYPE_LIST=[
  {id:'balance',room:'kazu'},
  {id:'count',room:'kazu'},
  {id:'animals',room:'kazu'},
  {id:'compare',room:'kazu'},
  {id:'fruits',room:'kazu'},
  {id:'clock',room:'kazu'},
  {id:'diff',room:'kazu'},
  {id:'hidden',room:'kazu'},
  {id:'trains',room:'kazu'},
  {id:'share',room:'kazu'},
  {id:'jugs',room:'kazu'},
  {id:'coins',room:'kazu'},
  {id:'dress',room:'kazu'},
  {id:'numline',room:'kazu'},
  {id:'groups',room:'kazu'},
  {id:'measure',room:'kazu'},
  {id:'calendar',room:'kazu'},
  {id:'magic',room:'kazu'},
  {id:'graph',room:'kazu'},
  {id:'chance',room:'kazu'},
  {id:'elapsed',room:'kazu'},
  {id:'frac',room:'kazu'},
  {id:'estimate',room:'kazu'},
  {id:'venn',room:'kazu'},
  {id:'paths',room:'kazu'},
  {id:'hozon',room:'kazu'},
  {id:'tsukuru',room:'kazu'},
  {id:'pyramid',room:'kazu'},
  {id:'kenken',room:'kazu'},
  {id:'toriai',room:'kazu'},
  {id:'kakuro',room:'kazu'},
  {id:'shape',room:'zukei'},
  {id:'blocks',room:'zukei'},
  {id:'copy',room:'zukei'},
  {id:'shikaku',room:'zukei'},
  {id:'fit',room:'zukei'},
  {id:'photo',room:'zukei'},
  {id:'paperfold',room:'zukei'},
  {id:'tenkai',room:'zukei'},
  {id:'map',room:'zukei'},
  {id:'towers',room:'zukei'},
  {id:'mirror',room:'zukei'},
  {id:'stroke',room:'zukei'},
  {id:'halve',room:'zukei'},
  {id:'area',room:'zukei'},
  {id:'build3d',room:'zukei'},
  {id:'perim',room:'zukei'},
  {id:'spin',room:'zukei'},
  {id:'bones',room:'zukei'},
  {id:'overlay',room:'zukei'},
  {id:'section',room:'zukei'},
  {id:'kado',room:'zukei'},
  {id:'takara',room:'zukei'},
  {id:'jiku',room:'zukei'},
  {id:'domino',room:'zukei'},
  {id:'tsunagu',room:'zukei'},
  {id:'shaka',room:'zukei'},
  {id:'fillo',room:'zukei'},
  {id:'gokigen',room:'zukei'},
  {id:'masyu',room:'zukei'},
  {id:'squareit',room:'zukei'},
  {id:'lits',room:'zukei'},
  {id:'pattern',room:'ronri'},
  {id:'order',room:'ronri'},
  {id:'match',room:'ronri'},
  {id:'balloon',room:'ronri'},
  {id:'track',room:'ronri'},
  {id:'place',room:'ronri'},
  {id:'mystery',room:'ronri'},
  {id:'maze',room:'ronri'},
  {id:'hoshi',room:'ronri'},
  {id:'tent',room:'ronri'},
  {id:'kawari',room:'ronri'},
  {id:'akari',room:'ronri'},
  {id:'hanoi',room:'ronri'},
  {id:'elim',room:'ronri'},
  {id:'master',room:'ronri'},
  {id:'hashi',room:'ronri'},
  {id:'sudoku',room:'ronri'},
  {id:'picross',room:'ronri'},
  {id:'routes',room:'ronri'},
  {id:'truth',room:'ronri'},
  {id:'norinori',room:'ronri'},
  {id:'river',room:'ronri'},
  {id:'trans',room:'ronri'},
  {id:'wakka',room:'ronri'},
  {id:'nisemono',room:'ronri'},
  {id:'angou',room:'ronri'},
  {id:'hitori',room:'ronri'},
  {id:'amida',room:'ronri'},
  {id:'hakyuu',room:'ronri'},
  {id:'kuromasu',room:'ronri'},
  {id:'yinyang',room:'ronri'},
  {id:'yajilin',room:'ronri'}
];
