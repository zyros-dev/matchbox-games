function A(e){addEventListener("message",({data:s})=>{postMessage({n:s,level:e.make(s)})})}function p(e,s){let a=e[s];if(a===void 0)throw new RangeError(`No item ${s} in a list of ${e.length}`);return a}function N(e){return typeof e=="object"&&e!==null&&!Array.isArray(e)}var ae=2e3,oe=42,F=(e,s)=>oe+e*7919+s*104729,T=[[0,.5,1,.1,.4,.75,1,.05,.6,.95],[.1,.7,1,.2,.5,.9,0,.45,.75,1],[0,.35,.7,1,.1,.6,.95,.2,.65,1],[.05,.6,1,.15,.95,.3,.55,1,.1,.9],[.2,.85,0,.5,1,.1,.7,.25,.6,1]];function P(e,s){let a=e-s-1,t=Math.floor(a/10),o=p(T,(t+Math.floor(t/T.length)*2)%T.length),r=Math.min(1,a/(ae-s));return p(o,a%10)*(.92+.08*r*(2-r))}var re=.35,te=.7,ne=2e4,x=class{recipe;constructor(s){this.recipe=s}wanted(s){return 3+P(s,this.recipe.first)*4}best(s){let{recipe:a}=this,t=this.wanted(s),o=null,r=1/0;for(let n=0;n<(o?r>te?a.triesIfFar:a.tries:ne)&&r>re;n++){let l=a.attempt({level:s,goal:t,seed:F(s,n),within:r});!l||Math.abs(l.rating-t)>=r||(o=l,r=Math.abs(l.rating-t))}if(!o)throw new Error(`No level ${s} found`);return o}make(s){return this.best(s).level}};function W(e){let s=e*7919+13|0,a=()=>{s=s+1831565813|0;let o=Math.imul(s^s>>>15,1|s);return o=o+Math.imul(o^o>>>7,61|o)^o,((o^o>>>14)>>>0)/4294967296},t=o=>a()*o|0;return Object.assign(a,{int:t,pick:o=>p(o,t(o.length)),shuffle:o=>{let r=[...o];for(let n=r.length-1;n>0;n--){let l=t(n+1);[r[n],r[l]]=[p(r,l),p(r,n)]}return r}})}var b=e=>typeof e=="string"?e:void 0;var ie=(e=-1/0,s=1/0)=>a=>typeof a=="number"&&Number.isInteger(a)&&a>=e&&a<=s?a:void 0;var Fe=ie(0);var y=(e,s)=>a=>{if(!Array.isArray(a)||s!==void 0&&a.length!==s)return;let t=a.map(e);return t.every(o=>o!==void 0)?t:void 0};function L(e){let s=Object.entries(e);return a=>{if(!N(a))return;let t=s.map(([o,r])=>[o,r(a[o])]);return t.every(([,o])=>o!==void 0)?Object.fromEntries(t):void 0}}function K(e,s){let a=y(s)(e);if(!a)throw new Error("The fixed levels are damaged");return a}var V=[{first:"rat",target:"cat",nests:[]},{first:"pig",target:"pen",nests:[]},{first:"hat",target:"cap",nests:[]},{first:"bus",target:"van",nests:[]},{first:"run",target:"jog",nests:[]},{first:"dark",target:"dawn",nests:[]},{first:"farm",target:"barn",nests:[]},{first:"hand",target:"ring",nests:[]},{first:"nice",target:"rude",nests:[]},{first:"cave",target:"home",nests:[]},{first:"rock",target:"sand",nests:[]},{first:"jam",target:"pot",nests:[]},{first:"camp",target:"fire",nests:[]},{first:"golf",target:"hole",nests:["hold"]},{first:"shark",target:"shore",nests:[]},{first:"stone",target:"sword",nests:[]},{first:"floor",target:"broom",nests:[]},{first:"dirt",target:"worm",nests:[]},{first:"game",target:"ball",nests:["gale"]},{first:"water",target:"river",nests:[]},{first:"cold",target:"heat",nests:[]},{first:"king",target:"jack",nests:[]},{first:"soup",target:"bowl",nests:[]},{first:"grass",target:"plant",nests:[]},{first:"tall",target:"tiny",nests:[]},{first:"milk",target:"cake",nests:["make"]},{first:"flour",target:"bread",nests:[]},{first:"spark",target:"stove",nests:["stare","store"]},{first:"crane",target:"truck",nests:["crank"]},{first:"hope",target:"wish",nests:[]},{first:"coast",target:"beach",nests:[]},{first:"lock",target:"door",nests:[]},{first:"hand",target:"foot",nests:[]},{first:"cold",target:"warm",nests:["ward","worm"]},{first:"boat",target:"sail",nests:[]},{first:"bird",target:"nest",nests:["best"]},{first:"jump",target:"rope",nests:[]},{first:"noon",target:"dusk",nests:[]},{first:"fish",target:"hook",nests:[]},{first:"wood",target:"nail",nests:["fail","wool"]},{first:"seed",target:"tree",nests:[]},{first:"swim",target:"pool",nests:[]},{first:"road",target:"path",nests:[]},{first:"ship",target:"dock",nests:["sock"]},{first:"rain",target:"snow",nests:[]},{first:"grain",target:"bread",nests:["breed"]},{first:"black",target:"white",nests:[]},{first:"write",target:"story",nests:["shore","stone"]},{first:"pine",target:"tree",nests:[]},{first:"train",target:"truck",nests:["tract"]},{first:"beach",target:"shell",nests:[]},{first:"small",target:"giant",nests:[]}];var de=L({first:b,target:b,nests:y(b)}),q=K(V,de);var _=`
ace ado ads aid ale amp apt arc are ark ash awe aye bar bob bog boo bop bra bye cad cam chi cod con cop cue dab die din doe dos ego err fad fat fro
gag gal gee gig gin god goo gun hes hey hoe hog hue huh ifs ill imp ins ion ire kin lag lax lee lie mas mob mod moo nag nay nip non nun ode opt ore
ova pap par pas per ply pro rap rev rig rob roe rot rue rum sac she sic sin sob sue sup tee thy ugh ups vie wan war wee woe yen aces acid acne acts
adds afar ages aide aids airs airy akin alas ally alto amen amid amps anew anon ants apes apex arcs aria arid asks aura avid axis babe bail balm bans
barb bard bars beer beta bias bile bled bloc bomb bony bras buff bums burr bury bust byte cant chic chow cite coke coma cons coup cult curt daft dank
dead debt deem defy deli died dies dire dole dons doom dope drug dude duel duff duly dumb dung eddy emit eras evil fang feds fend feud figs flux fray
fury gall gals gent germ gigs gist gods gore gosh grim guns guru guts hack hang harm hart hate helm hemp hone hulk hump hung hurt jail jazz jerk kill
lacy lame lash legs levy liar lice lied lies lieu lore mans mars mart matt mike moan moot more musk nigh nova null offs oily opus ouch ours outs oval
pain pave prom puke punk rage raid redo rife ruse scar scum sham shes sick sins slay slum sobs sore stab thou thug tomb tome tyre ugly vice watt weep
whew whip whoa with woes womb wont writ zack abbey abbot abide abort abuse abyss aches acids acres acted adept adobe agony aides algae alias anger
angry angst arbor areas armed arson ashes aspen atoms aunts avail azure babes backs baggy bangs baron beers beige berth bible bigot binds bleed blogs
blood blues boils bombs booty booze bowel bribe brows brute bully bundy busts butts bytes carat carol caste chats chili china cigar circa cited cites
clans cocky coded crime crude cruel cults curse death defer deity demon devil dirty dogma dolly dread drown drugs drunk dummy dunno dying enemy envoy
ethos evils evoke exile farce fatal fauna fears felon filth flesh fraud germs gimme gonna goods goons gorge grave grief groin guilt guise hangs harms
harry hated hates hurts icons idiot inter junta kills kinda knife kudos kylie lager leach leafs liars limbo litre lousy lying lymph macho mamma mania
manic maria maxim metre mourn mucus naked nasty obese opium overs overt pains panic papal penal peter poked polio polka privy proxy psych quota raids
regal rifle riots roman rouge saber sally scalp scars scary screw sears sever shame shoot shots sigma sinus slain slash slave slums smack snuff sorta
spike spite stink stint tally taxis tends texts theta thief thong tombs tonne torso toxic toxin tramp tummy tumor typed tyres ultra urine venom vicar
viral virus vodka vomit waive wanna whack whats whips widow wound wrath`,$=`
bib den jig oar orb pry wag wok yak yam yap zap blob dens fawn fizz foal fowl fume gnat gnaw goof grub gull gulp gush gust hams hiss hoof hoot hues
hums hurl husk inks inns jabs jeep jest jigs jogs jolt jots jugs kiln kilt lard lark lids lint lull lurk mime moat muck mull mush naps oars oats omen
omit ooze pail pane pegs pelt pews pout pubs puns purr quip robs ruff saws sill silo snip spam teak teal tofu toga tram tuba tusk twig vial whiz yawn
yoke yolk zoos amuse anvil barks barns beaks beefy bossy brats brews bugle bunks buoys bushy calms canes caped caper capes chews chime chimp chins
chirp chive chomp chump chums churn clams clang clank claps clasp clink clove cluck clump clung coals colds cools corks coupe cower creak crepe cress
croak crumb cupid curbs dawns deans dears decal decor decoy derby dimes dimly dined dines doggy doves drips drool duels dunks dusky easel eases eject
ember erupt faker fawns faxed faxes ferns feuds fiver fives fixer fizzy flail flaky fleas fleck flees flier fluke flunk foals foams foamy foils foist
foots foray fowls foxed foyer friar frill frisk frock froth funky fuses fussy gable garbs gasps gaunt gauze gazes gills giver gizmo glade gleam glean
glint glows glues gnats gnaws golfs goody goofs graze grimy grins gripe groan growl grubs gulfs gulls gully gulps gumbo gummy hails halos halve hares
harps hauls hazes heady heave heeds helms heron hiked hiker hippo hives hoist holed honks hoods hoofs hoots hoses howls huffy hulls humps hunch hunks
hurls husks hyena icier idiom igloo inbox ingot ivies jazzy jeeps jerky jests jolts jumpy junks juror kebab khaki kilts kiosk kites kiwis knead kneed
knelt knits knobs knoll koala laces ladle lanky larch larks lasso latte leaky leapt lefts leggy lemur licks lilac limps llama lobes logos loopy lumpy
lunge lurch lures magma malts mamas masts mated meaty medic memos mends meows micro milks mints minty mists moans mocha mocks modal modem moles mommy
mooed mousy mucky muffs mulch mules munch murky mushy musky nacho nanny nears nerds newts nines ninja nobly nomad nooks oaths oiled omens omits oozed
opals ovals pails papas paves pecan perky pesky petal piggy pinks piped piper pixel pluck plumb plums pokes poled poser posse prawn prays prong prune
puffs pumas pushy putts quack quail quart quill quirk radii rafts reaps reeds rerun retry rifts riser roams roars roomy roost rover rummy rumps rupee
rusts salsa samba saucy scabs scone scoot scuba silky sitar skunk sleet sodas sofas speck spool stork sushi tabby taffy tapir tarts throb thump tiara
tided titan toads toted totem tubas tuner tunic turbo turfs twigs undid unify vases vegan veils vigor wacky warps whisk wowed wring yahoo yearn yikes
yolks yummy zippy`;var B=`
ace act add ado ads age ago aid aim air ale all amp and ant any ape apt arc are ark arm art ash ask ate awe axe aye bad bag ban bar bat bay bed bee
beg bet bid big bin bit boa bob bog boo bop bow box boy bra bud bug bun bus but buy bye cab cad cam can cap car cat chi cod con cop cot cow cry cub
cue cup cut dab dad dam day dew did die dig dim din dip doe dog dos dot dry dub due dug duo dye ear eat eel egg ego elf elk elm end era err eve eye
fad fan far fat fed fee few fig fin fir fit fix flu fly foe fog for fox fro fry fun fur gag gal gap gas gee gel gem get gig gin god goo got gum gun
gut guy gym had ham has hat hay hem hen her hes hey hid him hip his hit hoe hog hop hot how hub hue hug huh hum hut ice icy ifs ill imp ink inn ins
ion ire its ivy jab jam jar jaw jay jet job jog joy jug key kid kin kit lab lad lag lap law lax lay led lee leg let lid lie lip lit log lot low mad
man map mas mat may men met mix mob mod mom moo mop mud mug mum nag nap nay net new nil nip nod non nor not now nun nut oak odd ode off oil old one
opt ore our out ova owe owl own pad pal pan pap par pas pat paw pay pea peg pen pep per pet pew pie pig pin pit ply pod pop pot pro pub pun pup put
rag ram ran rap rat raw ray red rev rib rid rig rim rip rob rod roe rot row rub rue rug rum run rye sac sad sag sap sat saw say sea see set sew she
shy sic sin sip sir sit six ski sky sly sob son sow spa spy sub sue sum sun sup tab tag tan tap tar tax tea tee ten the thy tie tin tip toe ton too
top tot tow toy try tub tug two ugh ups urn use van vat vet via vie vow wan war was wax way web wed wee wet who why wig win wit woe won woo wow yen
yes yet you zip zoo able aces ache acid acne acre acts adds afar aged ages aide aids aims airs airy akin alas ally also alto amen amid amps anew anon
ants apes apex arch arcs area aria arid arms army arts asks atom aunt aura auto avid away axes axis axle babe baby back bags bail bait bake bald bale
ball balm band bang bank bans barb bard bare bark barn bars base bash bass bath bats bays bead beak beam bean bear beat beds beef been beer bees begs
bell belt bend bent best beta bets bias bids bike bile bill bind bins bird bite bits bled blew bloc blog blow blue blur boar boat body boil bold bolt
bomb bond bone bony book boom boon boot bore born boss both bout bowl bows boys brag bran bras brat bray bred brew brow buck buds buff bugs bulb bulk
bull bump bums bunk buns burn burr bury bush bust busy buys buzz byte cabs cage cake calf call calm came camp cane cans cant cape caps card care carp
cars cart case cash cast cats cave cell cent chap char chat chef chew chic chin chip chop chow cite city clad clam clan clap claw clay clip clot club
clue coal coat code coil coin coke cold colt coma comb come cone cons cook cool coop cope cops copy cord core cork corn cost cosy coup cove cows cozy
crab crew crib crop crow cube cubs cues cuff cult cups curb cure curl curt cute cuts dads daft dame damp dams dank dare dark darn dart dash data date
dawn days dead deaf deal dean dear debt deck deed deem deep deer defy deli dent deny desk dial dice died dies diet digs dime dine dips dire dirt disc
dish disk dive dock does dogs dole doll dome done dons doom door dope dose dots dove down drag draw drew drip drop drug drum dual duck duct dude duel
dues duet duff duke dull duly dumb dump dune dung dunk dusk dust duty dyed dyes each earl earn ears ease east easy eats echo eddy edge edgy edit eels
eggs else emit ends envy epic eras even ever evil exam exit eyed eyes face fact fade fail fair fake fall fame fang fans fare farm fast fate fats fear
feat feds feed feel fees feet fell felt fend fern feud figs file fill film find fine fins fire firm fish fist fits five flag flap flat flaw flea fled
flee flew flex flip flop flow flux foam foes foil fold folk fond font food fool foot ford fore fork form fort foul four fray free fret frog from fuel
full fund fury fuse fuss gain gala gale gall gals game gang gaps gasp gate gave gaze gear gems gene gent germ gets gift gigs gill girl gist give glad
glee glen glow glue goal goat gods goes gold golf gone gong good gore gosh gown grab gram gray grew grey grid grim grin grip grit grow gulf gums guns
guru guts guys gyms hack hail hair hale half hall halo halt hand hang hard hare harm harp hart hash hate hats haul have hawk hays haze head heal heap
hear heat heed heel heir held helm help hemp hens herb herd here hero hers hide high hike hill hind hint hips hire hits hive hoax hogs hold hole holy
home hone hood hook hoop hope hops horn hose host hour howl hubs huge hugs hulk hull hump hung hunt hurt hush huts hymn iced icon idea idle idol inch
info into ions iris iron isle itch item jack jade jail jams jars jaws jays jazz jerk jets jobs join joke joys judo jump junk jury just keel keen keep
kept keys kick kids kill kind king kink kiss kite kits kiwi knee knew knit knot know labs lace lack lacy lads lady laid lair lake lamb lame lamp land
lane laps lash last late lava lawn laws lays lazy lead leaf leak lean leap left legs lend lens lent less lest lets levy liar lice lick lied lies lieu
life lift like lily limb lime limp line link lion lips list live load loaf loan lobe lock loft logo logs lone long look loom loop loot lord lore lose
loss lost lots loud love lows luck lump lung lure lush mace made maid mail main make male mall malt mama mane mans many maps mare mark mars mart mash
mask mass mast mate math mats matt maze meal mean meat meek meet melt memo mend menu meow mere mesh mess mice mike mild mile milk mill mind mine mink
mint miss mist mitt moan mobs mock mode mold mole moms monk mood moon moor moot more moss most moth move much mugs mule mums muse musk must mute myth
nail name nana navy near neat neck need neon nest nets news newt next nice nick nigh nine node nods none nook noon norm nose note noun nova null numb
nuns nuts oaks oath obey odds odor offs oils oily okay once ones only onto opal open opus oral ouch ours outs oval oven over owed owes owls owns pace
pack pact pads page paid pain pair pale palm pals pans pant papa park part pass past path pats pave paws pays peak pear peas peat peck peek peel peep
peer pens perk pest pets pick pier pies pigs pike pile pill pine pink pins pint pipe pits pity plan play plea plot plow ploy plug plum plus pods poem
poet poke pole poll polo pond pony pool poor pope pops pore pork port pose post pots pour pray prey prod prom prop pros puck puff puke pull pulp puma
pump punk punt pups pure push puts putt quay quit quiz race rack raft rage rags raid rail rain rake ramp rams rang rank rant rare rash rate rats rave
rays read real reap rear redo reds reed reef reel rein rely rent rest ribs rice rich ride rife rift rigs rims ring rink riot ripe rips rise risk rite
road roam roar robe rock rode rods role roll roof room root rope rose rosy rows rubs ruby rude rugs ruin rule rung runs ruse rush rust sack safe saga
sage said sail sake sale salt same sand sane sang sank sash save says scan scar scum seal seam seas seat sect seed seek seem seen sees self sell send
sent sets sewn sham shed shes shin ship shoe shop shot show shun shut sick side sigh sign silk sing sink sins sire site sits size skid skim skin skip
skis skit slab slam slap slay sled slew slid slim slip slit slot slow slug slum slur smug snag snap snow soak soap soar sobs sock soda sofa soft soil
sold sole solo some song sons soon sore sort soul soup sour span spat sped spin spit spot spun spur stab stag star stay stem step stew stir stop stud
stun subs such sued suit sums sung sunk suns sure surf swam swan swap swat sway swim tabs tack taco tags tail take tale talk tall tame tang tank tape
taps tart task taxi team tear teas teen tees tell tend tens tent term test text than that thaw thee them then they thin this thou thug thus tick tide
tidy tied tier ties tile till tilt time ting tint tiny tips tire toad toes told toll tomb tome tone tong tons took tool tops tore torn toss tote tour
tout town toys trap tray tree trek trim trio trip trot true tsar tube tuck tuna tune turf turn twin type tyre ugly undo unit unto upon urge used user
uses vain vans vary vase vast veil vein vent verb very vest veto vets vice view vile vine visa void volt vote vows wade wage wait wake walk wall wand
want ward warm warn warp wars wary wash wasp watt wave wavy ways weak wear weed week weep weld well went wept were west what when whew whim whip whoa
whom wick wide wife wigs wild will wilt wind wine wing wink wins wipe wire wise wish with wits woes woke wolf womb wont wood wool word wore work worm
worn wrap writ yard yarn year yell yelp yoga your zack zeal zero zest zinc zone zoom abbey abbot abide abort about above abuse abyss aches acids acres
acted actor acute adapt added adept admit adobe adopt adore adult after again agent agile aging agony agree ahead aided aides aimed aired aisle alarm
album alert algae alias alien align alike alive alley allow alloy alone along aloud alpha altar alter amaze amber amend among ample angel anger angle
angry angst ankle annex annoy apart apple apply apron arbor areas arena argue arise armed armor aroma arose array arrow arson ashes aside asked aspen
asset atlas atoms attic audio audit aunts avail avoid await awake award aware awful awoke azure babes backs bacon badge badly bagel baggy baked baker
bands bangs banjo banks barge baron based bases basic basil basin basis batch bathe baths baton beach beads beams beans beard bears beast beats beech
beers began begin begun beige being bells belly below belts bench bends berry berth bible bigot bikes bills binds bingo birch birds birth bison bites
black blade blame bland blank blast blaze bleak bleed blend bless blind blink bliss blitz block blogs blond blood bloom blown blows blues bluff blunt
blush board boast boats bogus boils bolts bombs bonds bones bonus books boost booth boots booty booze bored borne bound bouts bowed bowel bowls boxed
boxer boxes brace braid brain brake brand brass brave bravo brawl bread break breed bribe brick bride brief bring brink brisk broad broke brood brook
broom broth brown brows brush brute bucks buddy budge buggy build built bulbs bulge bulky bulls bully bumps bumpy bunch bundy bunny burns burnt burst
buses busts butts buyer bytes cabin cable cache cadet cages cakes calls camel cameo camps canal candy canoe canon carat cards cared cares cargo carol
carry carts carve cases caste casts catch cater cause caves cease cedar cello cells cents chain chair chalk champ chant chaos charm chart chase chats
cheap cheat check cheek cheer chefs chess chest chick chief child chili chill china chips choir choke chops chord chore chose chuck chunk chute cider
cigar circa cited cites civic civil claim clamp clans clash class claws clean clear clerk click cliff climb cling clips cloak clock clone close cloth
cloud clout clown clubs clues coach coast coats cobra cocky cocoa coded codes coils coins colon color colts combs comes comet comic comma cones cooks
coral cords cores corny corps costs couch cough could count court cover crabs crack craft crane crank crash crate crave crawl craze crazy cream creed
creek creep crept crest crews cried cries crime crisp crook crops cross crowd crown crows crude cruel crush crust cubes cubic cuffs cults cured cures
curls curly curry curse curve cycle daddy daily dairy daisy dance dandy dared dares darts dated dates deals dealt death debit debts debut decay decks
deeds defer deity delay delta demon denim dense depot depth desks deter devil diary diets digit diner dirty disco discs disks ditch ditto diver dives
dizzy docks dodge dogma doing dolls dolly donor doors doses doubt dough downs dozen draft drags drain drama drank drawn draws dread dream dress dried
drier dries drift drill drink drive drone drops drove drown drugs drums drunk dryer ducks dudes dukes dummy dumps dunes dunno dusty dwarf dwell dying
eager eagle early earns earth eased eaten eater ebony edged edges edits eerie eight elbow elder elect elite elves email empty enact ended enemy enjoy
enter entry envoy epoch equal equip erase erect error essay ether ethic ethos evade event every evils evoke exact exams excel exert exile exist exits
expel extra fable faced faces facet facts faded fades fails faint fairs fairy faith faked fakes falls false famed fancy farce fares farms fatal fated
fates fault fauna favor fears feast feats feeds feels felon fence ferry fetch fever fewer fiber fibre field fiery fifth fifty fight filed files fills
filly films filth final finch finds fined finer fines fired fires firms first fishy fists fixed fixes flags flair flake flame flank flaps flare flash
flask flats flaws fleet flesh flick flies fling flint flips flirt float flock flood floor flops flora floss flour flown flows fluff fluid flung flush
flute flyer focal focus foggy folds folks folly fonts foods fools force forge forks forms forte forth forts forty forum fouls found fours foxes frail
frame frank fraud freak freed frees fresh fried fries frogs front frost frown froze fruit fudge fuels fully fumes funds fungi funny furry fused fuzzy
gains gamer games gamma gangs gases gated gates gauge gears geese genes genie genre gents genus germs ghost giant giddy gifts gimme girls given gives
gland glare glass glaze glide globe gloom glory gloss glove glued gnome goals goats godly going gonna goods goofy goons goose gorge gowns grabs grace
grade graft grain grams grand grant grape graph grasp grass grate grave gravy great greed green greet grief grill grind grips groin groom gross group
grove grown grows grunt guard guess guest guide guild guilt guise gusts habit hacks hairs hairy halls hands handy hangs happy hardy harms harry harsh
haste hasty hatch hated hates haunt haven havoc hawks hazel heads heals heaps heard hears heart heath heats heavy hedge heels hefty heirs hello helps
hence herbs herds hides highs hikes hills hilly hinge hints hired hires hitch hoard hobby holds holes holly homes honey honor hooks hoops hoped hopes
horde horns horse hosts hotel hound hours house hover human humid humor hunts hurry hurts husky hymns icing icons ideal ideas idiot idols image imply
incur index infer inlet inner input inter irons irony isles issue itchy items ivory jacks jails jeans jelly jerks jewel joins joint joked joker jokes
jolly judge juice juicy jumbo jumps junta kayak keeps kicks kills kilos kinda kinds kings kinks kitty knack kneel knees knife knock knots known knows
kudos kylie label labor laced lacks laden lager lakes lambs lamps lance lands lanes lapse large laser lasts latch later latex laugh lawns layer leach
leads leafs leafy leaks leans leaps learn lease leash least leave ledge leech legal lemon lends level lever liars libel lifts light liked likes limbo
limbs limit lined linen liner lines links lions lists liter litre lived liver lives loads loans lobby local locks lodge lofty logic looks looms loops
loose lords lorry loser loses lotus lousy loved lover loves lower lowly loyal lucid lucky lumps lunar lunch lungs lured lying lymph lyric macho madam
madly magic maids mails mains maize major maker makes males malls mamma mango mania manic manly manor maple march maria marks marry marsh masks mason
match mates matte maxim maybe mayor meals means meant meats medal media meets melon melts menus mercy merge merit merry messy metal meter metre metro
midst might miles milky mills mimic minds mined miner mines minor minus misty mixed mixer mixes model modes moist money monks month moods moody moons
moors moose moral motel moths motif motor motto mould mound mount mourn mouse mouth moved mover moves movie mucus muddy mummy mural music muted myths
nails naive naked named names nasal nasty naval necks needs needy nerve nests never newer newly nicer niche niece nifty night ninth noble nodes noise
noisy norms north noses notch noted notes nouns novel nudge nurse nutty nylon oasis obese occur ocean oddly offer often older olive omega onion onset
opens opera opium opted optic orbit order organ other otter ought ounce outer ovens overs overt owing owned owner oxide ozone paced paces packs paddy
pagan pages pains paint pairs palms panda panel panic pants papal paper parks parts party pasta paste patch paths patio patty pause paved payer peace
peach peaks pearl pears pedal peers penal pence penny perch peril perks pests peter petty phase phone phony photo piano picks picky piece piers piled
piles pills pilot pinch pines pints pious pipes pitch pivot pixie pizza place plaid plain plane plank plans plant plate plays plaza plead pleas plots
plugs plume plump plush poems poets point poked poker polar poles polio polka polls ponds pools poppy porch pores ports posed poses posts pouch pound
pours power prank press price pride prime print prior prism privy prize probe prone proof props prose proud prove proxy psalm psych pulls pulse pumps
punch pupil puppy purge purse quake queen query quest queue quick quiet quilt quite quits quota quote rabbi raced racer races racks radar radio raids
rails rains rainy raise rally ramps ranch range ranks rapid rated rates ratio raven razor reach react reads ready realm rebel recap reefs refer regal
reign reins relax relay relic renew rents repay repel reply reset resin rests reuse rhino rhyme rider rides ridge rifle right rigid rings rinse riots
risen rises risks risky rites rival river roach roads roast robes robin robot rocks rocky rodeo rogue roles rolls roman roofs rooms roots ropes roses
rotor rouge rough round route rowdy royal rugby ruins ruled ruler rules rumor rural rusty saber sacks sadly safer sails saint salad sales sally salon
salts salty sands sandy sassy satin sauce sauna saved saver saves savvy scale scalp scans scare scarf scars scary scene scent scoop scope score scout
scrap screw scrub seals seams sears seats sedan seeds seeks seems seize sells sends sense serum serve seven sever sewer shack shade shady shaft shake
shaky shall shame shape share shark sharp shave shawl shear sheds sheen sheep sheer sheet shelf shell shift shine shiny ships shire shirt shock shoes
shone shook shoot shops shore short shots shout shove shown shows shred shrub shrug shuts sided sides siege sighs sight sigma signs silly since sings
sinks sinus siren sites sixth sixty sized sizes skate skies skill skins skips skirt skull slabs slack slain slams slang slant slaps slash slate slave
sleek sleep slept slice slick slide slime sling slips slope slots slows slump slums smack small smart smash smear smell smile smith smoke smoky snack
snail snake snaps snare sneak sniff snoop snowy snuff soaps sober socks soils solar soles solid solos solve songs sonic sorry sorta sorts souls sound
south space spade spans spare spark spawn speak spear speed spell spelt spend spent spice spicy spies spike spill spine spins spite split spoil spoke
spoon sport spots spray spree spurs squad squat squid stack staff stage stain stair stake stale stalk stall stamp stand stare stark stars start state
stays steak steal steam steel steep steer stems steps stern stick stiff still sting stink stint stock stoke stole stomp stone stony stood stool stops
store storm story stout stove strap straw stray strip strut stuck studs study stuff stump stung stunt style suede sugar suing suite suits sunny super
surge swamp swans swaps swarm swear sweat sweep sweet swell swept swift swine swing swipe swirl swoop sword swore sworn swung syrup table taboo tacky
tacos tails taken taker takes tales talks tally tango tanks taped taper tapes tasks taste tasty taxed taxes taxis teach teams tears tease teens teeth
tells tempo tempt tends tenor tense tenth tents terms tests texts thank theft their theme there these theta thick thief thigh thing think third thong
thorn those three threw throw thugs thumb ticks tidal tides tiers tiger tight tiles timed timer times timid tired tires title toast today token tolls
tombs toned tones tonic tonne tools tooth topic torch torso total touch tough tours towed towel tower towns toxic toxin trace track tract trade trail
train trait tramp traps trash trays tread treat trees trend trial tribe trick tried tries trips troll troop trout truce truck truly trump trunk trust
truth tubes tulip tummy tumor tuned tunes turns tutor tweak tweed tweet twice twins twist tying typed types tyres ultra uncle uncut under undue unfit
union unite units unity until upper upset urban urged urges urine usage users usher using usual utter vague valet valid valor value valve vapor vault
veins venom vents venue verbs verge verse vests vicar video views vigil villa vines vinyl viola viper viral virus visas visit vista vital vivid vocal
vodka vogue voice volts vomit voted voter votes vowed vowel waged wager wages wagon waist waits waive wakes walks walls waltz wanna wants wards warms
warns wasps waste watch water watts waved waves wears weary weave wedge weeds weeks weigh weird wells whack whale wharf whats wheat wheel where which
whiff while whine whips white whole whoop whose widen wider widow width wield wills winds windy wines wings wiped wipes wired wires wiser witch witty
wives woken woman women woods woody words works world worms worry worse worst worth would wound woven wraps wrath wreck wrist write wrong wrote yacht
yards years yeast yells yield young yours youth zebra zoned zones`,C=`
aah aba abb aft aga aha ail ain ais ait ala alb alp ami ana ane arb asp auk avo awl baa bah bap bel ben bey bib bis biz bod brr bub bur caw cay cha
cig cob cog coo coy coz cru cud cur dah dak dap daw deb den dey dis dit dob doc don dor dow dud duh dun eau ebb ecu eek eke ell els emo ems emu eon
ere erg eta ewe fab fax fay fen fer feu fey fez fib fie fob fop gab gad gam gan gar gat git gnu goa gob hae hag hap haw hep hew hex hie hin hmm hob
hod hoo hoy hun ids ilk irk ism jag jib jig jor jot jut kat keg ken kip kor kos lac lam lar lea lei lev ley lib lis lob loo lop lox lug lux lye mac
mam mar maw meg meh mel mes mew mic mid mig mil mim mir moa moi mot mow mut nab nae nah neb nib nim nit nix nog nth nub nus oaf oar oat obi och oft
ohm oho ohs oka oof ooh ope ops ora orb orc pah pax pec pee pes phi pho pic pip pix poi pol pom pow pox pry pug pus pye qua rah raj ref rep rho ria
roc roo rut sal sax shh sim sis ska sol som sop sot sou soy sri sty sud tad tam tat tau ted tho tic til tod tog tom tor tui tum tun tut tux ump uni
ute vac vas veg vex vim wad wag wat wen wiz wok wot wry yah yak yam yap yaw yea yep yew yin yip yon yow yuk yum yup zap zed zee zig zit abba abed abet
ably abut aced achy acme aeon aero agar agog ahem ahoy ails ajar alba ales alga alms aloe alps alum ambo ammo amok anas anil ankh anna ante anti aped
apps apse aqua ares arks arty arvo ashy asps atop aver avos avow awed awes awry axed axon ayes baas baba bach bade baht balk bane bani barf bask bast
bate baud bawl beau beck beep beet berg berk berm beth bevy bibs bide bier biff bilk bios blab blah blip blob blot boas bobs bock bode bogs bola bole
boll bolo bong boor boos bops bora bosh bots boxy bozo brad bree brie brig brim brit bund bung bunt buoy burg burp buss buts byes cade cain calk cams
capo cark carl casa cask cate caws cede chad cham chez chit choc chou chub chug chum ciao cine clef clem clod clog clop coax cobs coca coco coda cods
coed cogs coif cola cole cols conn coos coot cote cots cowl crag cram craw cred cree croc crud crux cued cull curd cusp cyan cyst czar dabs dada dado
dahl dais dale dang daub daze debs deco deft dell demo dens deva dewy dibs dido dike dill dims ding dins dint dirk diva docs dodo doer doff doge dolt
dona dong dork dorm dory dost dote doth dour doze drab dram dray drys dubs duds duma duns duos dupe dyer eave ebbs egos eked ekes elks ells elms emir
emos emus eons ergo errs esky espy esse etch etna euro eves ewer ewes exec exes expo eyre fads fain fart faun faux fave fawn faze fens fess fest feta
fiat fibs fico fief fife fink firs fizz flab flak flan flax flay flit floe flog flub flue foal fobs fogs fogy fowl foxy frat fume funk furl furs fuzz
gabs gaby gaff gaga gags gait gape garb gash gawd gawk geed geek gees geld gels gens ghee gibe gild gilt gins gird giro girt glam glib glob glum glut
gnat gnaw gnus goad gobs goof goon goop gory goth gout grad gran grog grub guan guff gull gulp gunk gush gust gybe gyro haft hags hajj hake hams hank
hark hast hath haws hazy heck heft hems hews hilt hims hiss hiya hobo hock hoed hoes holm holt hong honk hons hoof hoon hoot hots hove hows hued hues
huff hula hums hunk hurl husk hwan hype hypo ibex ibis ices icky ides idly iffy ills imam imps inks inky inns iota irks isms jabs jags jamb jane java
jean jeep jeer jeez jell jess jest jibe jigs jill jilt jinn jinx jive jock joey jogs john jolt josh joss jots jowl juba jugs juju juke jute juts kain
kaka kale kali kami kana kart kegs kelp kens kent kerb kern khan kiln kilo kilt kino kith kobo kohl kook kors kris kyle lade lags lain lakh lama lank
lard lark lass lath lats laud laze leas leek leer lees leis leno lido lids lief lien lilo lilt limo linn lino lint lira lire lisp lite loam lobo lobs
loci loco lode loge loin loll loon loos lope lops lorn lout luau lube luce luge lugs lull lulu lurk lute luxe lynx lyre macs mads mage magi mags maim
mako mana mara marc maul maxi maya mayo mead mega megs meld meme mesa mete meth mews mica mick mics midi mien miff milo mils milt mime mini minx mire
miso mite moat mods mojo moll molt moly mono moos mope mops mora morn mort mosh mote mows muck mull murk mush muss mutt nabs nags nape naps nary nave
nays nerd ness nibs nips nits noel noes nong nope nosh nosy nous nubs nuke oafs oars oats obit oboe odes ogle ogre ohms oink okra oleo omen omer omit
onus onyx oops ooze opts orbs orca orcs ores otto oust ovum oxen pail pall pane pang paps pare parr pars pate pawl peal pecs peed pees pegs pelt pent
peon peps peri perm pert peso pews phat phew pica pics pied pimp ping pips pita pith plod plop pock pogo poky pols poly pomp poms pone pong pons pooh
posh posy pout pram prep prig prim prof prow psst pubs pugs puns puny pupa purl purr puss pyre quad quid quin quip racy raff raga rand raps rapt rasp
rata rath raze razz ream redd reek refs rego rend reps revs rhea rick rids riff rile rime rind roan robs roes romp rood rook rort rota rote rots rout
roux rove rube ruck rudd rued rues ruff rump rums rune runt rusk ruth ruts sacs sago sags saki sans saps sari sass sate saws scab scad scam scow scud
sear secs seep seer semi sens sept sere serf sews shad shah shaw shay shim shiv shod shoo sics sift sill silo silt sims sine sips sirs skew slat slaw
slob sloe slog slop smog snip snob snot snub snug sola sols soma sook soot sops sora sous sown sows spam spar spas spay spec spew spry spud stow stub
suds sues suet sulk sumo sump swab swag swig swot swum sync tact taka talc tamp tams tana tans tare tarn taro tarp tars tass tats taut taxa teak teal
teed teem temp tern thar thru thud tics tiff tiki tine tins toed tofu toga togs toil toke toms tony toot tori tors tort tosh tots tows trad tram trey
trig trod troy tuba tubs tuff tuft tugs tuns tush tusk tutu twas twee twig twit twos tyke typo tyro ulna umps unis urea uric urns utes vail vale vamp
vane vats veal veep veer vela veld vend vial vibe vide vied vies vino viol vise vita viva vive vole wack wadi wads waft wags waif wail wale wane ware
wart waxy weal wean webs weds weer wees weft weir welt wend wets wham whet whey whir whit whiz whys wiki wile wily wimp wino wiry wisp wist wive woks
wold woof woos wort wove wows wren wuss yaks yams yang yank yaps yawl yawn yeah yeas yens yeti yews yips yogi yoke yolk yore york yous yowl yuan yuck
yule zany zaps zeds zeta zine zing zips zits zoos aback abate abets abhor abler abode abuts abuzz ached acing acorn acrid actin adage adder adieu
adorn aegis aeons aerie affix afire afoot afoul agape agate agave aglow agora ailed alder algal alibi alkyl allay allot aloes aloft aloha aloof altos
alums amass amble ambos amigo amine amino amiss amity amour amply amuse anima anime anion anise annul anode antes antic antis anvil aorta apace aphid
aping apnea appal apter aptly arced ardor argon argot arias ariel artsy arvos ascot ashed ashen askew aspic assay aster atoll atone atria attar auger
aught augur aural auras autos avast avert avian avows awash awing axial axing axiom axles axons babel bails baits bakes balds baled bales balks bally
balms balmy balsa banal bandy banes banns barbs bards bared barer bares barks barns barre basal baser basks basso baste bated bates batik batty baulk
bawdy bawls bayed bayou beady beaks bebop becks beefs beefy beeps beets befit begat beget begot belay belch belie belle benny bents beret berks berms
beryl beset bests betas betta bevel bezel bicep biddy bides bidet bight biked biker bilbo bilge billy binge biome biped biter bitty blabs blare bleat
bleep blimp bling blips bloat blobs blocs bloke blots blued bluer bluey blurb blurs blurt boars bobby boded bodes bogan bogey boggy bogie bolas boles
bolus boned bongo bongs bonne bonny bonza bonze booby booed booms boons boors boozy borax borer bores boron bosom boson bossy botch bough bower bozos
brads brags brant brash brats brawn brays bream brent brews briar brier brigs brill brims brine briny brits brock broil bruin brunt bubba buffs bugle
bulks bunks bunts buoys burgh burka burke burly burps burqa burro burrs bursa busby bused bushy butte buxom bylaw byway cabal cabby cacao cacti cadre
caged cagey cairn caked calks calms calve calyx campo campy caned canes canny canto caped caper capes capon carbs carer caret carks carom carpi carps
carte cased casks catty caulk caved cavil cawed ceded cedes celeb ceres chafe chaff chaps chard chars chasm cheep chemo chevy chews chewy chico chide
chime chimp chino chins chirp chive chock chomp chook chows chugs chump chums churn cilia cinch cisco civet clack clams clang clank claps clary clasp
clays cleat clefs cleft clime cline clink clods clogs clots clove cluck clued clump clung clunk coals coder codex coeds coked cokes colas colds coles
colic comas combo comer comfy comps conch condo conga conic conte cooed cooee cools coops coots coped copes copra copse cored corgi corks corns costa
cotes cotta coupe coups coven coves covet covey cowed cower coyer coyly crags cramp crams crass creak credo creel creme crepe cress cribs crick crier
crimp croak crock crocs croft crone crony croon crore croup crumb crump crypt cubed cubit cuing culls cumin cupid cuppa curbs curds curie curio curvy
cushy cusps cuter cutie cynic cysts czars dacha daffy dales dally dames damns damps darns datum daubs daunt dawns dazed dazes deans dears debar debug
decaf decal decor decoy decry deems deeps degas deify deign deism delft delis dells delve demos dents derby derry detox deuce dhoti dials diced dices
dicey dicta diked dikes dills dilly dimer dimes dimly dined dines dingo dings dingy dinky diode direr dirge dirks ditty divan divas dived divot divvy
dixie dobby dodgy doers doggo doggy doily dolce doled doles domed domes donna dooms doona doped dopes dopey dorks dorky dorms dosed doted dotes dotty
douse doves dowdy dowel downy dowry doyen dozed dozes drabs drake drams drape drawl dregs drily drips droll drool droop dross druid dryad dryly ducal
ducat duchy ducky ducts duded duels duets dulls dully dumpy dunce dungs dunks dunny duped duper dupes durst dusky dusts dutch duvet dweeb dwelt dyers
eared earls easel eases eaves ebbed edema edger edict edify egged egret eider eject eking elegy elfin elope elude embed ember emcee emery emirs emits
emmet emote endow ennui enrol ensue epics epoxy erode erred erupt ester ethyl euros evens evict ewers exalt execs expat expos extol exude exult faker
fakir fangs fared farts fasts fatwa faves fawns faxed faxes fazed fazes feign feint fella fells felts femme femur fends feral fermi ferns fests fetal
feted fetid feuds fiche fiefs fiend filch filet filmy finis finks finny firth fitch fiver fives fixer fizzy fjord flack flail flaky fleas fleck flees
flied flier flits floes flogs flout flues fluke flume flunk flyby foals foams foamy fogey foils foist folic folio foots footy foray fords fores forgo
fount fowls foxed foyer frack franc frats frays freer frets friar frill frisk frith fritz frizz frock frond froth fryer fugue fulls fumed funky furls
furor furze fuses fussy futon gabby gable gaffe gaily gaits galah galas gales galls gamed gamut gaped gapes garbo garbs garth gasps gassy gator gaudy
gaunt gauss gauze gauzy gavel gawks gawky gayer gazed gazer gazes gecko geeks geeky gelds gemma genii genoa geode getup ghazi ghoul gibed gibes gilds
gills gilts ginny girly girth giver gizmo glade glads gleam glean glebe glens glint glitz gloat globs glows glues gluts glyph gnarl gnash gnats gnaws
goads goers golds golem golfs golly goner gongs gonzo goody gooey goofs gored gores gorse goths gotta gouge gourd grads grail grays graze grebe greys
grids grime grimy grins gripe grist grits groan grout growl grubs gruel gruff guano guava guile gulag gulch gulfs gulls gully gulps gumbo gummy gunny
guppy gurus gushy gusto gusty gutsy guyed gybed gybes gyros hades hafiz haiku hails hakim halal haled haler hales halon halos halts halve hamza hanks
hanky hared harem hares harks harps harpy harts hater hauls haves hayed hazed hazes heady heave heeds heist helix hells helms henna henry heres heron
hertz hewed hewer hexes hided hijab hiked hiker hilts hinds hippo hippy hived hives hoary hobos hocks hogan hoist hokey hokum holed homed homer homey
honed hones honks hooch hoods hoofs hooky hoons hoots horst hosed hoses hotly hough hovel howdy howls hubby huffs huffy huger hulks hulls humps humus
hunch hunks hunky hurls hurst husks hutch hydra hydro hyena hyped hyper hypes icier idiom idled idler idles idyll igloo imams imbue impel inane inbox
indie inept inert infix infra ingot inked inlay innit inset inure ionic iotas irate irked islet ivies jaded jades jambs japan jaunt jawed jazzy jeeps
jeers jells jenny jerky jerry jests jetty jibed jibes jiffy jilts jimmy jocks johns joist jolts joule joust jowls joyed julep jumpy junks juror kanga
kanji kappa kaput karat karma karts kazoo kebab keels keens kelly kerbs ketch keyed khaki khans kiddo kilns kilts kiosk kited kites kiwis klutz knave
knead kneed knell knelt knits knobs knoll koala kooks kooky kraft krill krone kudzu laces laded lades ladle laird lairs laity laker lakhs lamas lamed
lamer lames lanky lapel larch lards largo larks larva lasso lathe laths latte lauds laxer layup lazar leaky leapt leeks leers leery lefts lefty leggy
legit lemma lemur leone leper letup levee levin lewis liber libra licit licks liege liens lifer liken liker lilac lilts limed limes limos limps lindy
lingo lipid lisle lisps lithe liven livid llama llano loafs loamy loath lobed lobes locus lofts logan login logon logos loins lolls lolly loner longs
loons loony loopy loots loped lopes lotto lough louis louse louts lovey lowed lubed lubes lucks lucre lulls lumen lumpy lunge lupin lupus lurch lures
lurid lurks lusts lusty lutes lyres macaw maced maces macro mafia mages magma magus maims malts mamas mamba mambo mammy manes manga mange mangy manna
manse manta mares marge marts masts mated mater matts matzo mauls mauve maven mavis maxed maxes mazes mealy meaty mecca medic melds memes memos mends
meows meres merle mesas meted metes mewed mezzo miaow micro midge miens miked mikes milch miler milks milos mimed mimes mince minim minis minks mints
minty mired mires mirth mirza miser missy mists miter mites mitre mitts moans moats mocha mocks modal modem mogul moire molar molds moldy moles molly
molts mommy monde monte mooch mooed moots moped mopes moray morel mores morns morse mosey mossy motes moult mousy mowed mower mucks mucky muffs mufti
muggy mulch mules mulls mumps munch murky mused muses mushy musky musts musty muter mutes mutts myrrh nacho nadir naira nanas nanny napes nappy natal
natty navel nawab nears neath neigh nelly nerds nerdy nervy newsy newts nexus nicks nines ninja ninny nippy nitro nitty nixed nobly nodal noddy nomad
nongs nooks noose nosed novae novas noway nuder nuked nukes nulla nulls numbs nymph oaken oared oases oaths obeys obits oboes ocher ochre octal octet
odder odium odors odour offal offed ogled ogles ogres oiled okays okras olden oldie omens omits oomph oozed oozes opals opine orals orang orcas ousts
outdo outed ovals ovary ovoid oxbow pacer pacts padre paean paged pager pails paled paler pales palls palsy panes pangs pansy papas paras parch pared
pares parka parry parse pasha pasts pasty pates patsy paves pawed pawns payed payee peals pecan pecks peeks peels peeps peeve pelts pends peons peony
peppy perky perms perry pesky pesos pesto petal petit phage phial phlox phyla piety piggy piked pikes pilaf pimps pined pings pinks pinto pinup piped
piper pique pithy piton pixel plait playa pleat plebs plied plies plods plops plows ploys pluck plumb plums plunk poach poise pokes pokey pokie poled
polis polyp pooch poops popes poppa pored porky poser posit posse potty pouts prawn prays preen preps preys pried pries primo primp prise prods profs
promo proms prong prowl prows prude prune pucks pudgy puffs puffy puked pukes pulps pulpy pumas punks punts pupae pupal puree purer purrs pushy putts
putty pygmy pylon pyres quack quads quail qualm quark quart quash quasi quays quell quill quint quips quire quirk quoth rabid radii radon rafts raged
rager rages rajah raked rakes ramen rance rangy rants rared rarer rares rasps raspy ratty raved ravel raves rawer rayon razed razes razoo reals reams
reaps rearm rears rebus rebut recon recur redid redux reeds reedy reeks reels reeve refit regos rehab remit remix renal rends rerun retch retro retry
revel revue riced rices ricks rifer riffs rifts rigor riled riles rimes rinds rinks ripen riper riser rishi ritzy riven rivet roams roars robed roger
romeo romps rondo rooks roomy roost roped roper rorts rosin rouse routs rover rowan rowed rower rubes ruble ruddy ruder ruffs ruing rumba rummy rumps
runes rungs runny runts rupee ruses rusts sable sabre sacra sades safes sagas sager sages saggy sahib saith sakes salsa salve salvo samba sames saner
sangs sappy saran saris satay sated sates satyr saucy savor savoy sawed scabs scald scaly scamp scams scant scape scion scoff scold scone scoot scorn
scour scowl scram scrip scrum scuba scuff scull scums sects sedge seedy seeps seers segue seine semis senna senor sepia septa serfs serge serif servo
setup sewed shale shalt shams shank shard sheaf sheik shied shies shill shims shins shirk shiva shoal shoos showy shrew shuck shuns shunt shush shyer
shyly sibyl sicks sidle sieve sifts silks silky sills silos silts silva simba sinew singe sired sires sisal sitar sited sixes sizer skein skews skids
skied skier skiff skimp skims skite skits skulk skunk slake slats slays sleds sleet slews slier slims slimy slink slits slobs slogs sloop slops slosh
sloth slugs slung slunk slurp slurs slush slyer slyly smelt smirk smite smock smoko smote smuts snafu snags snarl sneer snide snipe snips snobs snoot
snore snort snots snout snows snubs snugs soaks soapy soars sodas sofas softy soggy soled solon sonar sonny sooks sooth sooty soppy sorer sores soups
soupy sours sowed sower spake spams spars spasm spate spats spays speck specs spews spied spiel spiky spilt spiny spire spits splat splay spoof spook
spool spoor spore spout sprat sprig spuds spurn spurt squab stabs stags staid stank staph stash stats stave stead steed stein stent stews stile stilt
stipe stirs stoat stoic stoop stork stows strep strew strop strum stubs stunk stuns suave sulks sulky sully sumac summa sunup supra surer surfs surly
sushi sutra swabs swags swain swami swank sward swash swath swats sways swede swigs swill swims swish swoon sylph syncs synod synth tabby tabor tacit
tacks taffy taiga taint takin talon tamed tamer tames tammy tangs tangy tansy tanto tapas tapir tardy tares tarot tarps tarry tarts taser tater tatty
taunt taupe tawny teaks teary techs teddy teems teeny telex telly temps tenet tenon tepee tepid terns terra terry terse tesla testy tetra thane thaws
thine thins thous throb thrum thuds thump thyme tiara tibia tided tiffs tilde tiled tills tilts tines tinge tings tinny tints tipsy titan tithe tizzy
toads toady toddy togas toils tomes tonal toner tonga tongs toots topaz toque torte torts torus toted totem totes touts toyed trams trawl treed treks
tress triad trice trier trike trill trims trios tripe trite tromp trope troth trots trove trued truer trues truss tryst tsars tubas tubby tubed tuber
tucks tufts tulle tunas tuner tunic turbo turfs tusks tutti tutus twain twang tween twerk twerp twigs twill twine twirl twits tykes typos udder ulcer
umber undid unify unman unmet unsay unset untie unwed unzip upend upped usurp usury uteri uvula vales vamps vanes vapid vases vasts veers vegan veils
venal vends verso verve vetch vexed vexes vials vibes viced vices vigor viler vireo vised vises visor vitae vixen voids voile voles vouch vying wacko
wacky waded wades wafer wafts waifs wails waked waken wales wally wands waned wanes wares warps warts warty washy waver waxed waxes weans weber weedy
weeps weepy weest weirs welds welsh welts wheal whelk whelp whens whets whims whiny whirl whirr whirs whisk whist whizz whorl wicks wight wikis wilds
wiles wilts wimps wimpy wince winch wined winks wiper wises wisps wispy wolfs wombs wonky wooed woofs woozy wordy wormy wowed wrack wreak wrens wrest
wring writs wroth wrung wryer wryly xenon xerox xylem yabby yahoo yakka yanks yarns yawns yeahs yearn yelps yeses yikes yodel yogis yoked yokel yokes
yolks youse yowls yucca yucky yummy zacks zaire zeros zests zilch zincs zippy zonal zooms`;var j=e=>e.trim().split(/\s+/),h=new Set(j(B)),M=new Set([...h,...j(C)]),ue=new Set(j(_)),f=new Set([...[...h].filter(e=>!ue.has(e)),...j($)]),E=(e,s,a)=>e.slice(0,s)+a+e.slice(s+1),S=new Map;for(let e of M)for(let s=0;s<e.length;s++){let a=E(e,s,"_"),t=S.get(a);t?t.push(e):S.set(a,[e])}var G=e=>M.has(e),D=e=>Array.from(e,(s,a)=>S.get(E(e,a,"_"))??[]).flat().filter(s=>s!==e);function Y(e,s,a,t){let o=s.at(-1)??e.first,r=E(o,a,t);if(r===o)return{kind:"same"};if(e.nests.includes(r))return{kind:"nest",word:r};if(!M.has(r))return{kind:"unknown",word:r};let n=s.indexOf(r);return n>=0?{kind:"back",word:r,rungs:s.slice(0,n+1)}:{kind:"up",word:r,rungs:[...s,r],won:r===e.target}}var k=(e,s)=>Array.from(e).filter((a,t)=>a===s[t]).length,H=(e,s)=>Array.from(s).findIndex((a,t)=>a!==e[t]);var w=class{has;found=new Map;constructor(s){this.has=s}next(s){let a=this.found.get(s);return a||(a=D(s).filter(this.has),this.found.set(s,a)),a}steps(s,a=[],t){let o=new Map([[s,0]]),r=[s];for(let n of r){if(t!==void 0&&o.has(t))break;let l=(o.get(n)??0)+1;for(let d of this.next(n))!o.has(d)&&!a.includes(d)&&(o.set(d,l),r.push(d))}return o}},g=new w(e=>f.has(e)),J=new w(e=>h.has(e)||f.has(e)),z=new w(G),ce=6,pe=1.2,me=.6;function R(e,s=[]){let a=J.steps(e,s),t=new Map([[e,1]]),o=r=>{let n=t.get(r);if(n!==void 0)return n;let l=a.get(r)??0,d=k(r,e),i=0,u=0;for(let c of J.next(r)){if(s.includes(c))continue;let v=ce**Math.sign(k(c,e)-d);i+=v,a.get(c)===l-1&&(u+=v*o(c))}let m=u/i;return t.set(r,m),m};return r=>Math.round(me*(-Math.log2(o(r))-pe)*1e3)/1e3}var Z=q.length,ge=11,he=3,X=.3,be=12,ye=3,Q=3.5,U=[{letters:4,nests:0},{letters:5,nests:1},{letters:4,nests:2},{letters:5,nests:0},{letters:4,nests:1},{letters:5,nests:2}];function fe(e,s){let a=p(U,Math.floor((e-Z-1)/10)%U.length);return a.letters===4&&!a.nests&&s<Q&&e%2===0?{letters:3,nests:0}:s<Q+1?{letters:a.letters,nests:Math.min(1,a.nests)}:a}var ke=[...f].filter(e=>h.has(e)&&!/[^s]s$/.test(e)).sort(),we=e=>ke.filter(s=>s.length===e),ve=new Map([3,4,5].map(e=>[e,we(e)]));function ee(e,s,a){let t=s.get(e);return t!==void 0&&t===a.get(e)&&t>=he&&t<=ge?t:null}function xe(e,s,a){let t=[e.first];for(let o=e.first;o!==e.target;t.push(o)){let r=s.get(o)??0;o=a.pick(g.next(o).filter(n=>s.get(n)===r-1&&!e.nests.includes(n)))}return t}function je(e,s){let a=[e.first];return s.slice(1).every(t=>{let o=p(a,a.length-1),r=H(o,t),n=Y(e,a,r,t.charAt(r));return n.kind!=="up"?!1:(a=n.rungs,n.won===(t===e.target))})}function ze(e,s){return e.nests.every(a=>{let t=e.nests.filter(o=>o!==a);return(z.steps(e.target,t,e.first).get(e.first)??s)<s})}function Re(e,s){let a=[],t=[e.first];for(let o=(s.get(e.first)??0)-1;o>0;o--){let r=t.flatMap(n=>g.next(n).filter(l=>s.get(l)===o));t=[...new Set(r)].filter(n=>!e.nests.includes(n)),a.push(t)}return a}function Te(e,s,a,t){let o={first:e,target:s,nests:[]},r=g.steps(s,[],e),n=r.get(e)??0;for(;o.nests.length<a;){let l=a-o.nests.length,d=Re(o,r).filter(u=>u.length<=l);if(!d.length)break;o={...o,nests:[...o.nests,...t.pick(d)]},r=g.steps(s,o.nests,e);let i=ee(e,r,z.steps(s,o.nests,e));if(i===null||i<=n)return null;n=i}return o.nests.length&&ze(o,n)?o:null}var O=class{first=Z;tries=12;triesIfFar=80;attempt({level:s,goal:a,seed:t,within:o}){let r=W(t),n=fe(s,a),l=ve.get(n.letters)??[],d=r.pick(l),i=g.steps(d),u=z.steps(d),m=l.filter(I=>ee(I,i,u)!==null&&k(I,d)<n.letters-1),c=n.nests?this.nested(m,d,n.nests,a,r):this.open(m,d,a,r);if(!c||Math.abs(c.rating-a)>=o)return null;let v=g.steps(d,c.level.nests);return je(c.level,xe(c.level,v,r))?c:null}open(s,a,t,o){let r=R(a),n=s.map(i=>({level:{first:i,target:a,nests:[]},rating:r(i)})),l=i=>Math.abs(i.rating-t),d=n.filter(i=>l(i)<=X);return d.length?o.pick(d):n.reduce((i,u)=>!i||l(u)<l(i)?u:i,null)}nested(s,a,t,o,r){let n=R(a),l=s.filter(i=>n(i)<=o&&n(i)>=o-ye),d=null;for(let i of r.shuffle(l).slice(0,be)){let u=Te(i,a,t,r);if(!u)continue;let m=R(a,u.nests)(i);if((!d||Math.abs(m-o)<Math.abs(d.rating-o))&&(d={level:u,rating:m}),Math.abs(m-o)<=X)break}return d}},se=new x(new O);A(se);
