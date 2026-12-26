/**
 * Each level: [letters, words in the bed as word + row + column + direction (a = across, d = down), other words that
 * are accepted]. Copied from the first version: saved positions depend on the order.
 */
export const LEVELS: readonly (readonly [string, string, string])[] = [
  ['ape', 'ape10a pea02d', ''],
  ['tea', 'tea20a ate01d eat00a', 'eta tae'],
  ['leaf', 'leaf20a elf03d flea01a', 'ale alf feal lea'],
  ['rose', 'rose03d ore31a sore30a', 'eros ers ores res roe roes ser'],
  ['hose', 'hose01a she03d hoe21a shoe20a', 'hes hoes ohs'],
  ['path', 'path01a apt02d hat04d pat20a', 'hap pah phat tap'],
  ['snap', 'snap00a nap01d pan21a span20a', 'ans asp naps nas pans pas san sap spa'],
  ['pear', 'pear22d rap20a are10d pare00d per00a', 'ape ear era par pea pre reap rep'],
  ['nest', 'nest20a sent22d tens40a nets20d set03d', 'ens est net sen ten'],
  ['pots', 'pots00a opts01d top21a stop20a post23d', 'ops opt pos pot pst sop sot spot tops'],
  ['lemon', 'lemon02d mole00a one41a men00d', 'elm emo enol eon leno lone mel melon moe mol mon noel nom ole omen'],
  ['daisy', 'daisy20a said02d days04d say34a sad02a', 'ads aid aids ais dais das day dis ids sai yid yids'],
  ['plant', 'plant00a tan04d plan21a lap01d ant14a', 'alp alt apt lat nap nat pal pan pant pat plat tap'],
  [
    'water',
    'water10a rat01d ear13d tear03d rate01d',
    'are art ate awe eat era eta raw ret tae tar tare taw tea war ware wart wat wear wert wet',
  ],
  [
    'stone',
    'stone00d not30a note30a nest02d sent00a',
    'ens eon eons est net nets noes nos nose notes one ones ons onset sen set snot son sone sot steno ten tens toe toes ton tone tones tons',
  ],
  [
    'earth',
    'earth01d hate10a ear13d hear03d heart03d',
    'are art ate eat era eta eth hae hare hart hat hater heat her het rah rat rate rath rathe ret rhea tae tahr tar tare tea tear thar the',
  ],
  ['acorn', 'acorn12a ran02d con04d car00a corn00d', 'arc can cor narc nor oar ora orc orca racon roan roc'],
  [
    'spade',
    'spade11a peas05d sea11d pad03d sad30a',
    'ads ape aped apes apse asp dae dap das eds pads pas pase pea pes sae sap spa spae sped',
  ],
  [
    'trail',
    'trail40a trial04d rail22a air02d art02a rat20d',
    'ail airt ait alt aril ita lair lar lari lat lati liar lira lit rai ria rial tai tail tali tar til',
  ],
  [
    'olive',
    'olive10a veil04d live02d lie30a love30d evil60a oil43d',
    'evo lei lev ole vie vile viol voe voile vol vole',
  ],
  [
    'bread',
    'bread01d ear21a bear20a dare03d beard20a bed01a',
    'abed arb ard ardeb are bad bade bar bard barde bare bared bead bra brad brae bred dab dae dear deb debar drab era rad read red',
  ],
  [
    'grape',
    'grape13d age51a page50a ear21a gear20a rage00d rap00a',
    'ape are era erg gap gape gar ger pager par pare pea peag pear peg per pre rag reap reg rep',
  ],
  [
    'maple',
    'maple10a pal12d leap04d ample00d pale12d lap32a',
    'ale alp amp ape elm lam lame lamp lea mae mal male map meal mel palm pam pea peal plea',
  ],
  [
    'peach',
    'peach04d chap22a heap01a each02d cheap00a cap00d cape00d',
    'ace ache ape cha chape che hae hap hep pac pace pah pea pec',
  ],
  [
    'petal',
    'petal20a ate23d late13d plate03d tea42a leap00a pal20d pale20d',
    'ale alp alt ape apt eat eta lap lat lea leapt lepta let pat pate pea peal peat pelt pet plat plea pleat tae tael tale tap tape teal tel',
  ],
  [
    'orange',
    'orange20a range12d one20d are05d ear52a near51a gone10d gear24d',
    'aeon aero age ago agon agone ane anger argon earn ego eng eon era erg ergo gan gar gean gen genoa genro geo ger goa goer gon goner gore gran groan nae nag nog nor oar ogre onager ora orang ore organ rag rage ran rang reg ren roan roe',
  ],
  [
    'carrot',
    'carrot20a car03d roar01d coat03a act05d cart03d',
    'actor arc art carr cat cor cot oar oat ora orc orca ort rat roc rot rota taco tao tar taro tor torr trocar',
  ],
  [
    'flower',
    'flower40a lower23d ore62a flew22a wore61a few05d low41d flow31d',
    'elf fer floe foe for fore fowl fowler fro froe frow lew lore lowe ole orle owe owl ref reflow roe role rolf row rowel woe wolf',
  ],
  [
    'spring',
    'spring13d rings60a pigs10a rip42a pin10d spin00d grip41a',
    'gin gins gis grin grins grips ing ins nip nips pig ping pings pins pirn pis prig prigs psi rig rigs rin ring rips sign sin sing sip sir snip sprig sri',
  ],
  [
    'spider',
    'spider10a ride15d pride05d pie43a rise02d die30a pier43a side10d',
    'dei desi dies dip dips dire dis dries drip drips eds ers ide ides ids ire per peri peris pes pied piers pies pis pre prides pried pries prise prised psi red reds rei rep reps res rid rides rids rip ripe rips ser sip sir sire sired sped spied spier spire sri',
  ],
  [
    'branch',
    'branch50a crab20d ranch30a ban12d bar12a can33d barn12a arch04d',
    'arb arc bac bach bah banc bra brach bran cab car carb cha char han nab nah narc rah ran',
  ],
  [
    'meadow',
    'meadow00d mad00a dome02d made00a doe30a mode22a wade50a owed05d',
    'ado awe awed dae dam dame daw demo dew dom dow emo mae maw mead med meow mew moa mod moe mow mowed oda ode odea owe wad wame wed woad woe',
  ],
  [
    'garden',
    'garden30a anger10d danger00d grade03d and25d grand05d drag00a',
    'age aged ane ard are dae dan dang dare darg darn dean dear den denar dreg ear earn egad end eng era erg gad gan gander gar gean gear gen ger grad gran grande nae nag nard near ned nerd rad rag rage raged ran rand rang range ranged read red redan reg ren rend',
  ],
  [
    'forest',
    'forest50a frost15d foster02d rest20a ore10d sore00d soft00a',
    'eft efts eros ers erst est fer fest fetor fetors foe foes for fore fores fort forte fortes forts fret frets fro froe oft ores ort orts ref refs reft res ret rets roe roes rose rot rote rots ser serf set softer sort sot store terf toe toes tor tore tors torse tref tres',
  ],
  [
    'violet',
    'violet03d love33a evil25d live01a tile53a vote40a olive00a oil00d toe31d',
    'evo lei let lev lie lit lite lot loti ole tel tie til toil toile tole veil vet veto vie vile viol voe voile vol vole volt',
  ],
  [
    'insect',
    'insect30a ties20d since50a nets15d ice13d nice03d cent01a scent00a',
    'cents cine cis cist cite cites ens est ices incest ins inset its nest net nicest nit nite nits sec sect sen sent set sic sin sine sit site snit stein tec ten tens tic tics tie tin tine tines tins tis',
  ],
  [
    'gravel',
    'gravel30a grave12d rag10d gave12a gear51a ear34d real05d rage10d earl34d',
    'age ale are ave aver era erg gal gale gar gavel gel ger glare lag lager lar large lave laver lea lear leg lev leva rale rave ravel reg regal rev vale var veal veg vega vela velar vera',
  ],
  [
    'clover',
    'clover11a love12d lover12d ore51a core50a role16d cove30a cover30a over04d',
    'ceorl cero clove col cole cor eco evo lev lore ole orc orle rec rev roc roe rove voe vol vole',
  ],
  [
    'sprout',
    'sprout01d ours31a port11a sport10a tours30a sort34d top64a soup36d stop63a',
    'ops opt opts opus ort orts our oust out outs ports pos post pot pots pour pours pout pouts pro pros pst pus put puts rot rots roup roust rout routs rust rut ruts sop sot sou sour spot spout spur spurt stoup stour strop stupor sup sur tops tor tors torus tour turps ups uts',
  ],
  [
    'turnip',
    'turnip50a print10d ruin20a pint03d turn33a rip35d pun03a trip25d punt03a',
    'input nip nit nut pin pirn pit put rin run runt rut tin tip tui tun uni unit urn',
  ],
  [
    'radish',
    'radish30a air10d hairs00d raids02d said34d ash15d dash05d hard00a dish53a',
    'ads aid aids airs ais ard arid ars dah dahs dais das dis had hair hards has hid his ids ish rad rads rah rai raid ras rash ria rid rids sad sai sar sard sari sha shad shard shri sir sri',
  ],
  [
    'basket',
    'basket30a beats05d skate11a stake11d east51a beast50a ask13d task03d',
    'abet abets abs ate ats bake bakes bas base bask bast baste bat bate bates bats beak beaks beat best bet beta betas bets eat eats est eta etas kab kat kea keas sae sake sat sate sea seat set seta ska skat stab steak tab tabes tabs tae tak take takes tas tea teak teaks teas tsk',
  ],
  [
    'nectar',
    'nectar21a cent01d cater01a cart23d react05d rat43a rate43a ant51a cant50a',
    'ace acer acne acre act ane ante antre arc are art ate can cane caner canter car care caret carnet carte cat cate centra cert crane crate ear earn eat enact era eta etna nacre nae narc nat near neat net race ran rance rant rec recant ren rent ret tace tae tan tar tare tarn tea tear tec ten tern trace trance',
  ],
  [
    'weather',
    'weather05d heat32a rate52a were03d here12a where11a hart32d wheat31a eat60a',
    'aether are art ate awe ear earth eater era ere eta eth ether ewe ewer hae hare hat hate hater haw hear heart heater her hereat het hew hewer rah rat rath rathe raw reheat ret rete rhea tae tahr tar tare taw tea tear tee thar thaw the thee there thew three threw tree twee war ware wart wat water wear wee weer wert wet wether wha what whee whereat whet wrath wreath wreathe',
  ],
  [
    'shelter',
    'shelter30a steel24d three50a reset10d rest10a her16d steer12d there06d lee64a set04a',
    'eel eels els else ere ers erst est ester eth ether heel heels here heres herl hers hes hest het leer leers lees leet lehr les lest let lethe lets reel reels rees reest res resh ret rete rets see seel seer ser sere she sheer sheet sleet stele stere tee tees tel tele tels terse the thee thees theres these threes tree trees tres',
  ],
  [
    'harvest',
    'harvest30a share20d heart24d rates62a east06d have03a shave02a star02d stare02d',
    'are ares ars art arts ash aster ate ats ave aver avers avert averts ear ears earth earths eat eats era eras ers erst est eta etas eth hae hare hares hart harts has hast haste hat hate hater haters hates hats haver haves hear hears hearts heat heats her hers hes hest het rah ras rash rat rate rath rathe rats rave raves res resat resh rest ret rets rev revs rhea rheas sae sar sat sate save saver sea sear seat ser sera set seta sha shaver she shea shear starve stave tae tahr tar tare tares tars tas taser tea tear tears teas thar the thrave trash trave traves tres tsar var vars vas vase vast vaster vat vats vera verst vest vesta vet vets',
  ],
  [
    'rainbow',
    'rainbow02d brow42a win45d worn62a robin02a ran30a rain30d brain20d brown42a iron22a',
    'abri ain air ani arb awn bairn ban bani bar barn baron bin bio boa boar boi bon bona bor bora born bow bra bran braw brawn brio bro ion nab naw nib nob noir nor noria now oar obi ora orb own rai raw ria rib rin roan rob row rowan wai wain wan war warn wino won',
  ],
  [
    'thistle',
    'thistle20a heist02d titles40a lets43d set04d his02a slit60a test40d this01a list25d',
    'els est eth hes hest het hie hies hilt hilts hit hits ish isle islet istle its lei leis les lest let lie lies lis lit lite lithe lithest sett she shite silt sit site stet stile stilt tel tels teth teths the theist tie ties til tile tiles tilt tilth tilths tilts tis tithe tithes title',
  ],
  [
    'lantern',
    'lantern04d rent31a tale02d rental31a late36d earn61a learn60a later36d art14a eat00a rate31d',
    'ale alert alt alter ane anent ann ant ante antler antre are artel ate ear earl era eta etna lane lanner lar lat lea lean lear learnt lent let nae nan nat neal near neat neral net rale ran rant rat ratel real ren renal ret tae tael taler tan tanner tar tare tarn tea teal tear tel ten tern',
  ],
  [
    'spinach',
    'spinach00d chains50a chin24d pan42d ship00a span32d scan23a nap26d china24d snap16d',
    'ain ais ani anis ans aphis apish asci ash asp aspic cain can cans cap caps cash cha chai chain chap chaps chas chi chia chins chip chips chis cis han hap has hasp hic hin hins hip hips his ich inch ins ish nah naps nas nip nipa nipas nips pac pah pain pains panic panics pans pas pash phasic phi phis pia pic pica pics pin pinch pins pis pish psi sac sai sain san sap sha shan shin sic sin sinh sip snip spa spahi spain spica spin',
  ],
  [
    'brownie',
    'brownie03d robin22a iron53a brew03a wire60a rein40a bone45d row40d new74a brow30d wine06d',
    'bein ben bien bier bin bine bio boi bon bonier bor bore born borne bow bower bowie brei brie brine brio bro brown ebon enow eon ion ire neb nib nob noir nor now obi one orb ore owe own owner rei ren rib rin rob robe roe web weir wen win wino woe won wore worn wren',
  ],
  [
    'hornets',
    'hornets10d thrones60a hose46d note40a other20a those36d ore14d sore04d tore42d host02a',
    'ens eon eons eros ers erst est eth ethos hen hens hent her hern hero heron herons hers hes hest het hoe hoer hoers hoes hon hone honer honers hones honest hons horn hornet horns horse horst hot hots nest net nets noes nor north nos nose nosh nosher not notes nth ohs one ones ons onset ores ort orts others ren rent rents res resh rest ret rets rho rhos roe roes rose rot rote rots sen senhor senor sent ser set she shoe shoer shone shore short shorten shot shote snore snort snot son sone sorn sort sot steno stern stone stoner store ten tenor tenors tens tensor tern terns the then tho thorn thorns throe throes throne toe toes ton tone toner toners tones tons tor torn tors torse tosh tres tron',
  ],
  [
    'compost',
    'compost11d pots20a spot23d cost50a oops43a coop15d scoop05d top71a post03a soot46d stop70a',
    'comp compo comps coo coom coops coos coot coots cop cops cos cot cots moo moos moot moots mop mops mos most mot mots oms oop ops opt opts poco pom poms pos pot pst scoot scop scot soc som sop sot stomp stoop tom toms too tops',
  ],
  [
    'orchard',
    'orchard20a hoard04d chord40a char03a arch11d cord40d roar43d road73a rod06d hard46d',
    'ado arc ard ardor cad car card carr cha chad chador chao chard charr cod coda cor dah doc dor draco had hoa hoar hoc hod hora oar och oda ora orc orca rad rah rho roach roc',
  ],
  [
    'sparrow',
    'sparrow20a arrows03d rows50a soar20d wasp43a rap02a war52d swap16d roar72a wrap01a',
    'arrow ars asp oar oars ops ora par parr parrs pars pas paw paws pos pow pro proa pros prow prows raps ras rasp raw roars row sap sapor sar saw soap sop sora sow spa spar warp warps wars was wraps',
  ],
  [
    'blossom',
    'blossom50a looms35d blooms25d boss73a solo33a moss03d loss20a boo50d sob53d boom00a',
    'bloom bolo bolos booms boos bos bosom bosoms lob lobo lobs loo loom loos los mob mobs mol mols moo moos mos oms slob slobs sobs sol solos sols som sos',
  ],
  [
    'planter',
    'planter40a tape15d lane23d lean23a planet13d earl11d rant60a rap46d leap10a pearl01d',
    'ale alert alp alt alter ane ant ante antler antre ape apt apter are arpent art artel ate ear earn eat entrap era eta etna lap lar lat late later lea leapt lear learn learnt lent lepta let nae nap nape nat neal neap near neat neral net pal pale paler palter pan pane panel pant par pare parent part pat pate paten pea peal pean pear peart peat pelt pen penal pent per pert pet petal plan plane planer plant plat plate platen plater plea pleat plena prat prate pre rale ran rapt rat rate ratel real reap ren renal rent rental rep replant ret tae tael tale taler tan tap taper tar tare tarn tarp tea teal tear tel ten tern trap trepan',
  ],
  [
    'parsley',
    'parsley20a replay15d layers11d players01d laser03d ear41a spray61a year40a pale01a',
    'ale ales alp alps als ape apery apes apse are ares ars aryl asp asper aye ayes earl earls early ears easy els era eras ers espy eyas eyra eyras lap laps lapse lapser lar lares lars las lase lay layer lays lea leap leaps lear leas les ley leys lye lyre lyres lyse pal paler pales pals palsy paly par pare pares parley parleys pars parse pas pase pay payer payers pays pea peal peals pear pearl pearls pearly pears peas per pes play player plays plea pleas ply prase pray prays pre presa prey preys pry pya pyas pye pyre pyres rale rales rap raps ras rasp raspy ray rays real reals reap reaps relay relays rely rep repay repays replays reply reps res rya ryas rye sae sal sale salep sap sar say sayer sea seal sear sepal ser sera slap slay slayer sly slyer slype spa spae spar spare sparely spay spear splay spry spy yale yap yaps yare yea years yeas yelp yelps yep yeps yes',
  ],
  [
    'apricot',
    'apricot00a carp04d patio01d coat40a rip24a port26d trap43d tarp70a riot53a cart40d trip23a',
    'act actor air airt ait aortic aport apt arc art atop atrip cap capo captor car carpi cat ciao coati coir cop copra cor coria cot crop iota ita oar oat opt optic ora orc orca ort otic pac pact pair par parotic part pat pia pic pica picot pit pita poi pot prat pro proa rai rap rapt rat ratio ria roc rot rota taco tai tao tap tapir tar taro tic tip top topi topic tor tori trio tropic',
  ],
  [
    'sundial',
    'sundial60a island22d lands42a nail44d laid20a dials06d snail34d said03a sad03d slid10d',
    'ads aid aids ail ails ain ais als and ani anil anils anis ans dais dal dan dans das dial din dins dis dual duals dui dulia dun duns ids ins insula lad lads lain land las laud lauds lid lids lin lis luna nails nas nidus nil nus sai sail sain sal san sand saul sild sin slain sud sui sun ulna uni unis unsaid',
  ],
];
