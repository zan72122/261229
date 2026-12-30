import {registerType,legacyLevel,range,seq,g,box,dot,line,path,group,action,keyCap,spark,starShape,
 question,locked,q,state,nextMove,wrong,win} from '../core.js';
import {pick,shuffle} from './frac.js';
import {transform} from './tsunagu.js';

const modes=['singles','two','four','cross','subtract','mixed','five','standard','multiply','divide',
 'all','noSingles','large','pair','six','rowSum','restore','branch','match','extreme'];
// ラテン方格、同じ英字が1部屋の区画、Aから順に演算。目標だけを与えて部屋の
// 候補を列挙し、行列の重複を除くバックトラックで一意解になったものを収録。
const pool={
 intro:['132321213ABCDEFDGH++++++++','231123312ABCDGEFGH++++++++','132321213ABBCDEFGH++++++++',
  '132213321ABCDEFGEH++++++++','123312231ABCFDEFGG+++++++','231123312ABECDEFGG+++++++',
  '132321213AADBCDEFG+++++++','321213132AABCDDEFG+++++++','213132321AACBECDEF++++++',
  '321213132ABBCCDEFF++++++','231312123ABCABDEFF++++++','321132213ABECDECDF++++++'],
 two:['231312123AACBECDEF++++++','312123231ABBCCDEEF++++++','321213132AABCCDEFF++++++',
  '231123312AABCDDEFF++++++','123231312AABCDECFE++++++','213321132ABDECDECF++++++',
  '213132321AABCDBCDE+++++','312123231BAABCCDDE+++++','132321213AACDBCDEE+++++',
  '231312123AACDBCDBE+++++','231312123ADBCDBCEE+++++','312231123BAABCDECD+++++'],
 four:['2143143243213214AABBCDDHEFGHIIJK+++++++++++','3241213414234312ABCDEGFFEGHKIJJK+++++++++++',
  '3214214343211432ABCEDDCEFGHIFJJK+++++++++++','1243213434124321ABCCFGDEFGHIJJKK+++++++++++',
  '3421134221344213CDABCDAEFGGHIJJH++++++++++','1234214343123421BAADBECDHEFGHIIJ++++++++++',
  '4231142331422314AABFCDEFCGGJHHIJ++++++++++','4123231432411432ABBCDDECFIGGHIJJ++++++++++',
  '1324241341323241AABCDEECFGGIFHHI+++++++++','2143132442313412AABECDDECFHIGGHI+++++++++',
  '4132132424133241ABBCADDCEEFFGGHI+++++++++','2143143232144321CABBCDEEGFFIGHHI+++++++++'],
 cross:['1342312424134231CABBCDGHEFGHEIJJ++++++++++','3142142342312314ABCCDEEFGGHHIIJJ++++++++++',
  '4321214314323214ABCCABDEFFGHIIJH++++++++++','1342241331244231ADBBCDBHEFGHIFGH+++++++++',
  '1234342143122143ACDBACDEGHFFGHII+++++++++','4312142321343241BCAABCFDEEFDGHHI+++++++++',
  '4321241331421234ADEBCDEBCGEFCGHH++++++++','4132241313243241AABBACDDECFGEEFH++++++++',
  '1243243131244312BAAABDCCEDFGEEFG+++++++','4321213434121243BCAABCEGDDEGDFFG+++++++',
  '2413432112343142AAABCCDBEFDBEFGG+++++++','2314412332411432AABECDBECDFEGGFF+++++++'],
 sub:['1234431234212143CDABCDFBEIFGHIJG+++++--+-+','2143132434124231ABCCDBEFDGHHIIJJ+---++++-+',
  '1432324123144123ABCDEBCDEIFGHIFJ++-+--++++','1342213434214213ABCDAECHFGGHFIIJ++-++--+++',
  '3124234142131432CDABCDAGEFFGHIJJ-++-+-+++-','4231312424131342ABBCEDDCEFIJGHIJ+-+-+++++-',
  '3214243141231342AACDBBCDGEEFGHHI+-+--+-++','3124423124131342ABCDAECDFHGGFHII-++-+-+-+',
  '1324241332414132ACBBACFDGEFDGHHI-+-++---+','2413314243211234ABBCAEDDGEFFGHHI+-++--+-+',
  '2134324114234312AADBECDBECFGHIIG-+-+-++++','3142142323144231ADBCADBEFGHEFGHI--++---++'],
 mix:['4132342123141243AABBACDDECFFEEGH+++-+-++','3214142323414132ABBECCDEFGGHFIIH+-+++--++',
  '2431412313423214ACBBACDDGEFFGEHI-++---+++','2314314214234231AADEBCDEBCFFGGHI++++-+-++',
  '3421231441321243CABBCADDEEFGHHFI+-++--+-+','1432214332144321ABCCDEEFDGGFHHII+++++----',
  '4213213434211342AABCDDBCGEFFGEHH-+-+++--','2413413232411324AABBECCBECFDEFFD+++-++',
  '1324324124134132AADBCCDBFGEEFGHH--+--+--','4132241332411324AABBAEFCDEFCDGGG+--++-+',
  '2413123431424321BAAABCCDEEGDFFGD+-+++--','2143321443211432BAAABBCFDDCFEEEF++-+++'],
 five:['1243535241415235431223154ABCDDEECDFGGHHFIIJKLMMMNO+++++-+-+++++++',
  '4312554231153423251421453ABCDEFGJHEIGJHKILLMMNOOPP++++++++-+++-++-',
  '3452115342412355241323154AABCCDEEFFGGHIJKLHMNKOPPN-++++++-+++++-+-',
  '5234121453342151352445132ABCCDEEFGIHHFLIJJKLMNNOPM++-+-++-++++-+++',
  '2413541523324511534253214AEBCCDEFFIJKGHIJKNLLMMNOO++-+-++++++--++',
  '2134545132325141425353421CDEABCDEAFCGHHKILJKKILMNN-+++-++-+++-++',
  '1325442135253415142334512DABBCDGEECFGKHHIJKNOLMMNO++-+-+++++++-+-',
  '4123535412123542354154123AABCCDDEEFIGGLHIJKLMNNKOO-++--+++-++-+--',
  '1245325341541323152443215ABBCEAGDCEFGHIIJJMKNLLMKN--++-+++--+-++',
  '2154352431453123412513254DABFCDEEFCHGGGKHIIJKLMMJK+++--++---+++',
  '1542343251215345431232145BCDAFBCDEFGGHIIJJJIMKKLLM++--++++++--+',
  '3254114352514234321525134BCAADBCGHDEFGHLIFJKLMJJKL-+--+--+++-++'],
 standard:['2143554321132544251335142ABBCCDEEHFDGGHFIJKKOLMNNO+++--++-++-++--',
  '3142553214243511254345132CDABBCDAEFCGHHIJJHKKLLMMN-++++++++++--+',
  '4512314352524313124523514DABCFDAECFGGHHIJJNKKLMNOO-++++---++-++--',
  '5432113542412533241525134ABECCGDEFFGDJHHIIJKLMMNKO++-+-+-----++++',
  '1352451432452133214524351DAABCDEFFCGGHHIJKLMIJKLMN-+-+++++---+-+',
  '4352121435352141435252143CFAABCFDEEIFGHHILGJKLLMMK++++++-+++-+-',
  '5312434512214354235115243AABCCDEEFFGGHIFLJJIKLJMMK-+-+++++++++-',
  '1254353421341522531441235AABBCDAEGCDFFGHILJKHILMMM+-+-+-++-++++',
  '3425113425425135134225134AACDBACCDEFFGGEHIKJJHIKLL+++--+----+-',
  '4152335241124355431223154AABCCDEEEFDHIJFGHIJLGKKLL++-++++---++',
  '3145243521542132513412345CAABHCFDBHEFDGHJIKGGJIKLL--+-+-++----',
  '2354141235541231235435412AADBECDDBECHFFIGHKFIJJKLL++-++++--+--'],
 times:['1432312423414213BCAABCFGDEFGDEHI**--++-++','1342241342313124ABCCDBEEDGHIFGHI+*+*-+-*-',
  '3412234141231234AABDCCBDEEHIFGHI+*-**++-+','3142142323144231ABCCABDEGHDFGHII+*--+++-+',
  '2134324114234312AABBCCDDEFFGHHII-++*+*+-*','3421231441321243AACBACCBFDEEFGHH+-*+*-+-',
  '2431412313423214AABCDEBCDEFGHHFG*+-+*-**','1243312443122431AABBCEDDCEFHGGFH**-*++-+',
  '3124124343122431ABBBADCCEDGGEFFG-+--+*+','4123231414323241BAAABCCDEEFDGGFD+++*--*',
  '2431124331244312AABBCCDDFEEHFGGH+++-*--*','3142241312344321AABBCDDBCFEEFFGG*+-*-++'],
 divide:['2341413214233214BCAABCDDEEFGHIIG/***-+++/','2341321441321423AABBCDEGCFFGHHII-/+++*++*',
  '3412124343212134BADEBCDEFFGHIIGH+++/**--/','1243231434214132ABBDECCDEFHIGGHI+/-*++*++',
  '4123234112343412CABFCDEFGDEHGIIH++*+-+*/-','2431132442133142CAABCDGEHFGEHFII*+/+--++*',
  '1432421323413124AABBCCDEFGDEFGHH-*+-++/-','4123134224313214AABDCCBDEGFFEGHH/-/*+-*/',
  '2431314213244213AABDCCBDEFFHEGGH**//--*+','2134124343213412ABBDAECDFECHFGGH++/*-+-+',
  '4132241332411324ACBBACDFEEDFGGHH+-*/+**-','1423314223144231CABBCADEFGDEFGHH**/-/--+'],
 all:['3542152143132542431541532CAABECDGHEFDGHHIJJKLIIMML++-*/+++**+-+',
  '5143212354245133524143125DAABCDEFFCGGHHIJKLLIJKMNN/+*+++*//-*-+-',
  '4215323415352411453251324AABCCFGDDEFGHIELJHKKLJMMN/++**+--+-+/-+',
  '5423131425251431235443512ABCCEFBDCEFFDGGJHHIIJKKLM+-*//+-*+/-++',
  '3421542531513241345225143CAABFCGDEFCGDEHLIIJKLMMMK+++*--/++++*+',
  '5341242135342511532421543DABCCDABECFGGHIKLJHMKLJJM-/*-++-++++-+',
  '1352452341451322145334215AABBCEDDHCEFGHKIFGJKILLJM**+++/-*+-+/+',
  '1523434521423152145353142ABBCCAGDEEFGDHHIJJMKILLMK-*+*-+-/**+--',
  '3124523514524311435245123ABCCCABFDDHEFGGHIJJKHIIJK*++/++/+++-',
  '5314214325324512153445213AABBBCCDDFCEHFFGEHIJGEKKJ**+*++/-++/',
  '1254351324432512413535412AABBBADECCDDEFFGIHFKGIJJK++/+*+*+-/+',
  '2534131524124535413243215CABBECDDGEFHDGGFHIJLKKIJL+--+//+/-*+*'],
 none:['3254154132254131325441325BCDAABCDEEFFGGJHIIJJHKKLL--+/+*/**++*',
  '5243135142213544321514523AABBGCDEEGCDFFGHHKIIJJKLL***++++-//++',
  '4152334152234151523452341CAAEBCFDEBFFDGGHIIJKHLLJK/++/+++-*-*+',
  '1345224513412353512452341CAABBCCEFGDDEFGHHKIIJJKKI*-+/-**-**+',
  '3125453421423152514314532CAABBCDDEEFFJGGHIJLKHILLK*+--*+/--*++',
  '5132435241234151453242153AABBDECCGDEFFGDJHHIIJKKLL++*+++-+*/--',
  '2451313245513243245145132AABCCDEBFFDEEFIGHHHIGJJKK/*--++-++/-',
  '2451315342521344325131425ABBBEACCDEFFGDJFHGIJHHIIJ/+***+-*++',
  '4531221435145235324132154CAABBCCFDDEEFHIGGFHIGJJKK+/++*++*-/-',
  '3145245123125342431553241AAABCDEEBCDFGHHJFGGIJJKKI*-**-/+--++',
  '4135215423235413421552134AADBBCCDEEFFGGHJIIKHJJKKH--+*-+++/++',
  '5321441352124353452125143AABBCEFDDCEFIDCGHIJJGHKKJ**++//---+/'],
 large:['3524112435415232315454312AABBDCCFDDECFGGEHHIIEJJKL*/**+--++*++',
  '3245153142215344521314325ABDCCABDGEIFFGHIJKKHIJLMM-++*+*--*+/+*',
  '3425123514521434132515432AABBBCDDEHFFGGHIJJKLIMMKL+*+-+-/-*/+--',
  '5214335214435212143514352CAABBCDEFFCDEFIGHHHIGJKLL--+-++/*/++-',
  '5413221354152433241543521ABCCDEBGHDEFGHHEFKIIJJKLL+*/-*-*+-*+*',
  '2431545231514231354232154CADBBCADEBFFGEJHFGIJKKKIJ-+/++*-++++',
  '4521353421123543154224135CAAABCDDBBHEEFGHIIFGJJKKL+*++++*///-+',
  '4325124135513241254335412AABBBDECCBDEEFFGHHKIGJKKI*+/-*+/++++',
  '5321415342241354152332451ABBCEADDCEIFFGHIFJGHKKJLL*--++***/-*+',
  '4523124315135423215451423ABBDEACFDEACFGGHIIKKHJJJK++-/-*-*/*+',
  '5423113524354122134542153AAABCDDDBCGEFFIGEHHIJJHKK++*+*/-*+-+',
  '2135432415435211524354132AAABBCDDEECIFFHGIIHHGIJJJ+++/-*/*+*'],
 pair:['2143535142425131325454321CDAABCDDBBFEEEHFIGGHIIJJJ++***/-++*',
  '3452141352251431243553214AAADGBCCDGBEFFGJEHIIJJHKK++**-/++**-',
  '4235123514351421423551423ABDCCABDIEFGHIEFGHJJKKLLJ**/-+/+**+--',
  '4153215324241533241553241CADBBCADEEHFFEGHHIIGJJKKK-**-+-+*/**',
  '4213515243314522351454321DABCCDABEEFFIGGHIIJKHLLJK*+-/+*+++-/-',
  '3145245123125342431553241DAABCDEFBCGEFBJGHIIJGHKKK++-*-/**/-*',
  '1345235124523412451341235AABBCEDDBCEFFGIJHHGIJKKKI/+/-*+--+*+',
  '1435231245524314512323514CAABBCDDEECFFIJGKHIJGKHLL**+--/+/+-*/',
  '2431545231135425142332154ABBEEACCDEFFDDGIHHHGIIJJJ/--++-*+++',
  '3524123154415231243554312AABBDCCBDDECFFFEGGJHEIIJH-+*+++/*-*',
  '4523121543143525312432415CEAABCEABBDEGHHDFGIHFFGII+*-/++*+*',
  '1345234521213455213445213CAABBCCDFBEEDFGHHIIGHJJKK+++--/-+--*'],
 six:['623154162435416523235641354216541362AADBBFCCDIEFGHHIJJLMKNOPLMRNOPQQRSTT*--*+++-+*++*-/-+/+-',
  '234615153264645123312456426531561342ABCCDDEBFFGGKHIIJJKHIOLMNNOOLMPPQRSS+*-+++-/*+++**+-+++',
  '412356521643654231263514345162136425DABBCCDAEEFFGGKHHIJJKLLIMQRNOTPQRNST-+-+/++*-+**+/++--+*',
  '462351235146514623351462146235623514ADBBCCADEEFGKDHIFJKKHILLMNNOPSMQRRPS**++/++/++++-++-+-+',
  '156324614532531246243615325461462153CCADBBFCADEHFJKGGHIJKLMMNNOOPPQRRSSP+*+-+--++--+*++++/*',
  '365241142563653124536412421356214635AABCCFHHDIEFGHDIEEJKLMNOPKMMNOPPQQRR++/-++++++-++/+*-*',
  '351462436125142653615234524316263541AABBCCGDEEFFGHHLIIJKKLNOMMQRNOPPQRSS*-/+/*+*-++/+/+-***',
  '532164615423246351461235324516153642AABBCCGDDEEFGHHIIFJKKNLLMMRNOPQQRSOP+-+/-/++++*+**--/*+',
  '542163234516316425651342463251125634DABBCGDAEFCGHHEFIJKLMNIJKLOPPRQQOORR****++-//+--+++--*',
  '546231621345412563253614135426364152AABBEECCDDHEIFDGHKIFLJJKILLMMNOOPPQQ--/++/+-***+/+---',
  '532461265134316542643215451623124356AABBCCFDDEEEFGHHIIJJKNLLMMPNQROOPQQR-*-+**+---+*-+/+++',
  '543162462315134526326451251643615234ADBBCCADEFCGHLEFIGHLJJKGHLPMKNOOPQQN--+-/++*+--++++/-'],
 sum:['542631156423314562621354463215235146AABBCCDDEFIJGHEFIJGHKLMOPNNRMOPQQRSS++++---/-*++*+++*++',
  '365412512643124536651324436251243165AABBCCDEEFIJDGGHIJOKLHMNOKPRMNQQPRSS+++/*+/**/-+**---*-',
  '231654542316356241624135413562165423AABBCCDDEEFFGGHIIMJJHKLMPNNKOOPQRRSS++++++-+-/*+**/-+-*',
  '164325451236342651625413536142213564AABBCCDEGHFFDEGHIJKKLLIMNOOPRSNQQPRS+++*-/+--+*-+*/-+++',
  '621453165342342165453621514236236514AABBCCDDGHIEFFGHILJJNKKLMMNROOPQQRSS+++-+---++*+*+++/+/',
  '321456452613615324564132136245243561AABBCCDDEEFJGHIKFJGHIKLQMNOPLQRROPSS+++-//-+-***++/-+/+',
  '264315152643325461431526546132613254AABBCCDDEEHIFJGGHIFJKKLLMMNOOPQQNRRP+++*/-++**--+/++-+',
  '562341156234234156415623623415341562AABBCCDDEEFFJGHHIIJGKKLLMMNORPQQNORP+++**-*++/+-//--+-',
  '356412542361164253431526215634623145AABBCCDEFHGGDEFHKLIIJJKLMNNOORMPPQQR+++/-/+--**+--/*++',
  '631452315624524163152346246531463215AABBCCDDEEHIJFFGHIJKKGOPLMNQOPLMNQRR+++/-+**-/+----*--',
  '513264145632632145356421421356264513AABBCCFGDDEEFGHHIJKKLLIJMOPNNRMOPQQR+++-+-+-*+--*--//-',
  '342561415632126345253416631254564123AABBCCDDEEIFGHJKIFGHJKLQMNOPLQMNOPRR+++/+-++--++--**--'],
 branch:['526134365241453612612453134526241365DAABBCDEEFFKGHHIJKLMMIJPLNNOOPQQRRSS--+*+/++-*-+/-*+/-+',
  '352416641235416352235641164523523164EAABCDEFFBGGJHHIIIJKKLLOMMNNROPPQQRO*/++-/+-+/+++-+-*-',
  '412635126543653421341256265314534162BCDEFABCDEFGJHHLIIJKKLMMNNOOPPNQQRRR+*/-+*+---//+++--+',
  '354612465231612354231465143526526143ABBCDEAFFCGGHIIJKLHMNJKLMMNOORPPQQRR-+/++--*-*-++/++*+',
  '253461541632126543314256635124462315DAABBCDFEEBIJFGGHIJKKHHINOKLLMNOPPQQ+++-+/-++/+/+-/**',
  '345612534261261534453126612345126453ABBDCCAGBDEEFGGHHEKIIMHJKLLMNOPPQQNO-+/+++++-+--*+-*-',
  '453612124563546321362145215436631254AABBCCDDEEECHIJFFGHIJKMGOLLKMNOPPPMN--*-++--+-*/++-+',
  '143652312546564321236415625134451263AABCDDABBCEEFFGGHHIIJJNKLLMNNKOOMPPP**-*---/+-+/*+++',
  '425316346251231465164523513642652134AABBCFADDECFGGJEHHIIJKKKLNMMMPLNOOOP+*/-/+*--++++-+*',
  '645312361245234561412653526134153426CAABBECFGDDEIFGGHKILJJHKLLOPMMNNOPQQ+*-/-/+-*/-***--+',
  '453261512436164523321654246315635142AABBCCDEEFGGDHHFIIJJKKLIMMNNLOPPQQLO+-/+*+/++--+//+-*',
  '316452425361163245254136542613631524AADBCCFDDBEEFGGGHHIIJJJLMKKKOLMNNNOL***+/++-**++++-'],
 final:['423615165243516432234561342156651324AABBCCADEEFFJDGHIIJKGHHIJKLMPNOOLMPN*+//*+-+*+-+*-+*',
  '541263362451623145415326154632236514AADBBECCDDEEHFFGGJHFIIIJKKMNLLKMMNOO+/++**/++-**++*',
  '124563241356365142536421653214412635CDAAFBCDEEFBGGHHIILJJKKILJMMNNOOPPQQ+//*/-+-*+/+-+*-*',
  '534216362145146532651423425361213654ABDECCABDEHIFFGGHIJJKKHLMNOPPLMNOPQQ+/-/**-+++/*---++',
  '143265352146425631261354516423634512AABBCCDDEFFGHHEIIGJJEKKLPMNOOLPMNQQQ+++*++**-*+*/---*',
  '214653653421365142421365142536536214ADEBBCADEGHCJDFGHIJJFKKINLLLMMNOOPPP*-++**/-*+-++/+*',
  '412653536241325416243165164532651324AAABCCDDFBEEDIFGHHIIJGKKNOJLLMNOOPPM*+*+*-+-+--+//++',
  '365421123645236514412356541263654132ABBECCAGDEFFIGDHHFIIJJHKMNOLLKMNOPPP---+++++++-*+-/*',
  '342651261543426135153462615324534216CAAABBCDDEEHFFGGGHKLIIJJKLOPMMNNOPPM+/+--++*-/*-+--*',
  '126543653421341256235164514632462315ABECDDABECFFJGHHIIJGMKKOLLMQNOPPQQNN*--++/-*-+*+++/++',
  '623415236154541236154623415362362541AABBCDAEEECDFFGGHHKLIIJJKLMNNOPPMMNO+-/+++-/-+**++/+',
  '521346346521632154265413154632413265AAABCFDEEBCFDEGGKHIIGJKHIMNJLOMMNNLO**--+-++++-/++*'],
};
function spec(lv,st){
 const bank=['intro','two','four','cross','sub','mix','five',st<=3?'mix':'standard','times','divide',
  'all','none','large','pair','six','sum','all','branch','none','final'][lv-1];
 const n=lv<=2?3:['six','sum','branch','final'].includes(bank)?6:
  ['five','standard','all','none','large','pair'].includes(bank)?5:4;
 return {lv,st,n,bank,mode:modes[lv-1],legacy:legacyLevel(lv)}
}
export function result(op,vals){
 const [a,b]=vals;
 if(op==='-')return Math.abs(a-b);
 if(op==='/')return Math.max(a,b)/Math.min(a,b);
 if(op==='*')return vals.reduce((x,y)=>x*y);
 return vals.reduce((x,y)=>x+y)
}
function pairs(n,{op,target}){
 let num=0;
 for(let i=1;i<n;i++)for(let j=i+1;j<=n;j++)if(result(op,[i,j])===target)num++;
 return num
}
function generate(cfg){
 const {n,st,lv,bank}=cfg,code=pick(pool[bank].slice(st*2-2,st*2+2)),at=transform(n);
 const solution=[],owner=[],cages=[...code.slice(2*n*n)].map(op=>({op,cells:[]}));
 for(let i=0;i<n*n;i++){
  const j=at(i),id=code.charCodeAt(n*n+i)-65;
  solution[j]=Number(code[i]);owner[j]=id;cages[id].cells.push(j)
 }
 for(const cage of cages){
  cage.cells.sort((a,b)=>a-b);
  cage.target=result(cage.op,cage.cells.map(i=>solution[i]))
 }
 const grid=lv===17?solution.slice():solution.map(()=>0),ids=range(0,cages.length-1);
 const marked=lv===16?owner[at(pick([0,2,4]))]:lv===17?pick(ids.filter(i=>cages[i].cells.length>1)):
  [14,18].includes(lv)?pick(ids.filter(i=>cages[i].cells.length===2&&pairs(n,cages[i])===(lv===14?1:2))):-1;
 const base=lv===17?Math.max(1,Math.min(13,cages[marked].target-pick(range(0,2)))):0;
 const choices=lv===17?shuffle(range(base,base+2)):[];
 return {...cfg,cages,owner,grid,solution,choices,marked,focus:-1,color:pick(range(0,5))}
}
// 行と列はそれぞれ1〜Nの順列。割り算では余りを切り捨てない。
export function conflict({grid,n,cages}){
 const bad=[];
 grid.forEach((v,i)=>{
  if(!v||v<1||v>n||grid.some((b,j)=>j!==i&&b===v&&
    (j%n===i%n||Math.floor(j/n)===Math.floor(i/n))))bad.push(i)
 });
 for(const {op,target,cells} of cages){
  const vals=cells.map(i=>grid[i]);
  if(!vals.includes(0)&&result(op,vals)!==target)bad.push(...cells)
 }
 return bad
}
const tint='#fff3dc',navy='#244e69',teal='#098671',blue='#1479ab',gold='#ffae20';
const inks={'+':'#027670','-':'#ba462b','*':'#8152a9','/':'#275da5'};
const fills={'+':'#c8f3e9','-':'#ffdfc9','*':'#eedbff','/':'#d8edff'};
const button=(a,art,label)=>action('kenken-'+a,art,label);
function symbol(op){
 const c=inks[op];
 if(op==='*')return line('M-7 -7L7 7M7 -7L-7 7',c,4);
 return line('M-9 0H9'+(op==='+'?'M0 -9V9':''),c,4)+
  (op==='/'?dot(0,-7,2.8,c)+dot(0,7,2.8,c):'')
}
function pips(v,cols,step,ink){
 const h=Math.ceil(v/cols);
 return seq(v,i=>{
  const r=Math.floor(i/cols),w=Math.min(cols,v-r*cols);
  return dot((i%cols-(w-1)/2)*step,(r-(h-1)/2)*step,step*.38,ink)
 }).join('')
}
function tile(v){return pips(v,v<5?2:3,24,blue)}
function goal(cage,missing=false){
 const {target:v,cells,op}=cage,single=cells.length===1;
 return box(-44,-18,88,36,9,missing?'#ffe7a5':fills[op])+
  (missing?question(-10,0,.33,navy):g(single?0:-12,0,pips(v,v<=8?4:5,v<=8?13:10,navy)))+
  (single?'':g(29,0,symbol(op)))
}
// 大きく見せた目標と同じ数のドットが合流・消去・複製・等分される。
function motion({op,target}){
 const c=inks[op],dur='2.6s';
 const move=(x,y,art)=>group('bridgeJoin',art,'style="--dx:'+x+'px;--dy:'+y+'px;animation-duration:'+dur+';animation-iteration-count:infinite"');
 const vanish=art=>group('',art,'style="animation:bridgeTrack 1.3s ease-in infinite alternate"');
 if(op==='+'){
  const step=target<=8?28:23,w=Math.min(5,target);
  return seq(target,i=>{
   const row=Math.floor(i/w),cols=Math.min(w,target-row*w);
   const x=(i%w-(cols-1)/2)*step,y=(row-(Math.ceil(target/w)-1)/2)*step;
   return move(i%w<cols/2?-37:37,0,dot(x,y,step*.38,c))
  }).join('')
 }
 if(op==='-')return g(-17,0,pips(target,5,29,c))+vanish(dot(target*14.5+5,0,11,c));
 if(op==='*'){
  const rows=[2,3].find(k=>target%k===0&&target/k<=5)??1;
  return seq(rows,i=>g(0,(i-(rows-1)/2)*29,move(0,-i*29,pips(target/rows,5,rows===1?23:28,c)))).join('')
 }
 return seq(2,i=>g(i?66:-66,0,move(i?-28:28,0,pips(target,3,24,c)))).join('')+
  line('M0 -34V34',c,4,'stroke-dasharray="6 8"')
}
function panel(t){
 const {focus,owner,cages,lv,marked}=t;
 const id=focus<0?marked:owner[focus],c=cages[id]??cages.find(c=>c.cells.length>1);
 const hide=(lv===16||lv===17)&&id===marked&&!locked;
 let art=box(-146,-119,292,238,36,'white','#f2cf94',5)+g(0,-48,goal(c,hide),2.78);
 if(hide)art+=g(0,53,question(0,0,.85,navy));
 else if(c.cells.length>1)art+=g(0,53,motion(c));
 else art+=g(0,54,tile(c.target),1.7);
 if(lv===16)art+=g(0,190,pips(21,7,28,navy));
 return g(935,325,art)
}
function board(t,finish=false){
 const {n,cages,grid,owner,focus,marked,lv}=t,side=finish?678:594,d=side/n;
 const linked=focus<0?marked:owner[focus],reverse=lv===17;
 let art=box(-10,-10,side+20,side+20,17,navy,'white',5),thick='',thin='';
 grid.forEach((v,i)=>{
  const id=owner[i],c=cages[id],x=i%n*d,y=Math.floor(i/n)*d,head=c.cells[0]===i;
  const hide=(reverse||lv===16)&&id===marked&&!finish&&!locked;
  const warn=!reverse&&t.hint?.includes(i),active=linked===id&&!finish,selected=focus===i;
  const related=lv===19&&focus>=0&&(focus%n===i%n||Math.floor(focus/n)===Math.floor(i/n));
  const stripe=lv===16&&((cages[marked].cells[0]%n===cages[marked].cells[1]%n)?
    cages[marked].cells[0]%n===i%n:Math.floor(cages[marked].cells[0]/n)===Math.floor(i/n));
  let cell=box(0,0,100,100,0,selected?'#ffda77':active?'#fff0bb':stripe||related?'#eef9e3':'white');
  if(head)cell+=g(50,24,goal(c,hide));
  if(v)cell+=g(50,head?69:53,tile(v),head?1.04:1.2);
  else if(selected)cell+=dot(50,head?70:52,17,'none',navy,3,'stroke-dasharray="5 7"');
  if(warn)cell+=box(5,5,90,90,10,'none','#ea5262',5);
  if(finish){
   const delay=.82*id/cages.length;
   cell+=group('bridgeFlash',box(3,3,94,94,6,'#ffdc6b88',gold,5)+spark(79,72,19),
    'style="--delay:'+delay+'s"')
  }
  const unit=g(x,y,group(warn?'zuRetry':'',cell),d/100);
  art+=finish||reverse?unit:button(i,unit,v?'タイルを とる':'ます');
  for(const [j,part] of [[i-1,x?'v'+d:''],[i-n,y?'h'+d:'']])if(part){
   const seg='M'+x+' '+y+part;
   if(owner[j]===id)thin+=seg;else thick+=seg
  }
 });
 art+=group('',line(thin,'#acc5d0',1.7)+line(thick,navy,5.5),'pointer-events="none"');
 if(finish)return g(251,71,art);
 const options=reverse?t.choices:range(1,n),gap=reverse?214:Math.min(146,730/n);
 const keys=options.map((v,i)=>button('v'+v,keyCap(435+(i-(options.length-1)/2)*gap,736,
  reverse?189:gap-16,99,reverse?pips(v,5,23,navy):tile(v),false,
  reverse&&t.hint===v?'#ffd0c4':'white',teal),'タイルを おく')).join('');
 return g(138,79,art)+panel(t)+keys+(reverse?'':button('check',keyCap(952,687,230,111,
  path(starShape(44),'#fff49c','white',5),false,teal,'#076454'),'できた'))
}
function answer(k){
 if(locked)return;
 state.session.touched=true;q.hint=null;
 if(k==='check'&&q.lv!==17){
  const bad=conflict(q);
  if(bad.length)return wrong(bad);
  q.focus=-1;return win()
 }
 if(k.startsWith('v')){
  const v=Number(k.slice(1));
  if(q.lv===17){
   if(!q.choices.includes(v))return;
   if(v!==q.cages[q.marked].target)return wrong(v);
   return win()
  }
  if(q.focus<0||!Number.isInteger(v)||v<1||v>q.n)return;
  q.grid[q.focus]=v;q.focus=-1
 }else{
  const i=Number(k);
  if(q.lv===17||q.grid[i]==null)return;
  q.focus=i;q.grid[i]=0
 }
 nextMove()
}
function preview(){
 return g(-155,61,box(-6,-6,312,312,11,navy,'white',5)+box(0,0,300,300,0,'white')+
  line('M0 100H300M0 200H300M100 0V300M200 0V300','#bdd4db',3)+
  line('M0 100H200V0M100 100V300M100 200H300M200 200V300',navy,7)+
  g(50,25,goal({target:3,op:'+',cells:[0,1]}))+g(50,69,tile(1))+g(150,51,tile(2))+
  g(250,52,tile(3))+g(47,151,tile(3))+g(250,250,tile(2)),1.03)
}
function bridge(t){
 if(!t?.grid?.length)return '';
 return group('bridgeTrack',box(0,0,1180,820,0,tint)+board(t,true))
}
registerType('kenken',{
 title:'ケンケン',name:'ケンケン',field:tint,bar:navy,preview,spec,generate,draw:t=>board(t),bridge,answer,
 action:a=>{if(!a.startsWith('kenken-'))return false;answer(a.slice(7));return true},
 hint:(t,bad,stage)=>t.lv===17||stage===1?bad:[t.grid.findIndex((x,i)=>t.solution[i]!==x)],
 describe:t=>({part:'gem',number:t.n,color:t.color})
});
