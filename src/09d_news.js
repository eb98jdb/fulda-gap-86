// ---------------------------------------------------------------------------
// THE EUROPEAN SENTINEL: what the paper says about each mission.
// A story for every mission that tells the campaign as it goes, paragraphs for
// what actually happened in the fight, a defeat edition with its own voice,
// a sidebar on the rest of the front, and the rest of 1986 on the inside pages.
// ---------------------------------------------------------------------------
// the campaign in phases: index of the first mission in each
const NEWS_PHASE = [
  { from: 0, name: 'border', side: ['BERLIN: The garrison is cut off but holding; the Soviets have not tried the city.', 'NORTHAG: British and German corps dig in east of Hanover as the first attacks land.', 'NORWAY: Royal Marines and US Marines rush to reinforce the north.', 'ATLANTIC: The first REFORGER convoys sail from American ports under escort.'] },
  { from: 4, name: 'fulda', side: ['VII CORPS: Fighting spreads south along the Czech border towards Hof.', 'NORTHAG: 1st (BR) Corps holds the Weser after three days of heavy fighting.', 'BALTIC: Danish and German navies contest the approaches to the straits.', 'ATLANTIC: Soviet submarines sink two ships of a convoy west of Ireland.'] },
  { from: 10, name: 'lull', side: ['DIPLOMACY: A ceasefire in Geneva collapses after eleven days of talks.', 'NORTHAG: Both sides rebuild their losses as the first snow falls on the plain.', 'ATLANTIC: REFORGER divisions are landing in Bremerhaven and Rotterdam.', 'HOME FRONT: Fuel rationing begins across the Federal Republic.'] },
  { from: 11, name: 'frankfurt', side: ['FRANKFURT: Civilians leave the city by every road as the front draws near.', 'VII CORPS: The 1st Armored Division is fighting for Würzburg.', 'ALLIED AIR: Rhein-Main flies around the clock despite raids on the runway.', 'FRANCE: The French First Army moves up to the Rhine "for the defence of France".'] },
  { from: 15, name: 'north', side: ['HOF: A new Soviet front strikes out of Czechoslovakia into Bavaria.', 'NORTHAG: The Dutch and Belgian corps fall back on the Weser line.', 'NORWAY: Soviet landings at Bodø are thrown back into the sea.', 'BERLIN: An air bridge of a kind not seen since 1948 keeps the city fed.'] },
  { from: 19, name: 'january', side: ['WEATHER: A January thaw turns the North German Plain to mud. The snow is going, but the rivers are still iced at the edges.', 'NORTHAG: British engineers blow the last bridge at Nienburg.', 'ATLANTIC: The convoys get through: two more American divisions in theatre.', 'MOSCOW: Western radio reports unrest as casualty lists reach Soviet cities.'] },
  { from: 24, name: 'baltic', side: ['DENMARK: Copenhagen is under air attack.', 'THE STRAITS: Danish minelayers work through the night to close the Baltic exits.', 'BREMERHAVEN: Ships are ordered to sea with their cargoes still aboard.', 'NORTHAG: The British corps bends its line back to face north.'] },
  { from: 29, name: 'rhine', side: ['RHINE: Every bridge from Basel to Arnhem is mined and guarded.', 'BONN: The government leaves the capital for an undisclosed location.', 'NATO: Ministers meet in emergency session in Brussels.', 'LONDON: The Prime Minister addresses the House on the gravity of the hour.'] },
];
const newsPhase = li => NEWS_PHASE.filter(p => li >= p.from).pop();
// one paragraph for every mission, read after a victory
const MISSION_STORY = [
  'It was the first day of the war. Before dawn Soviet artillery fell along the inner German border, and by first light the cavalry\'s observation posts at Point Alpha were under fire. The border troopers had trained for this for thirty years.',
  'The border is gone. At the crossroads in Rasdorf the cavalry fought the first of the rearguard actions the plan always called for: hold, hurt them, fall back, hold again.',
  'In the Haune valley the screen pulled back road by road, trading ground for time while the main body of V Corps moved up from Frankfurt to its battle positions.',
  'Hünfeld\'s bridge was the first real test. Engineers had it rigged for demolition, but the cavalry held the east bank long enough for the last of the refugees and stragglers to cross.',
  'The Soviets tried the wooded hills of the Vogelsberg to outflank the road. Visibility in the forest was a few hundred yards; the fighting was close and confused.',
  'Schlitz, a small market town of half-timbered houses, saw street fighting for the first time since 1945. Most of the population had left the night before.',
  'On the open Lauterbach heath the Soviet tanks had room to manoeuvre, and the cavalry had room to shoot. Both sides learnt what the other could do.',
  'Alsfeld\'s old town was shelled through the morning. The cavalry\'s positions on the ridge above the Autobahn held, and the road to the west stayed closed.',
  'The war reached Fulda itself. The city whose name became shorthand for the Soviet threat watched from its cellars as the battle came to its outskirts.',
  'This is what the gap was always about. At Fulda the Soviet first echelon threw everything it had at the corridor, and the 11th Armored Cavalry was still there at nightfall.',
  'After the ceasefire talks collapsed, the fighting resumed in the Rhön highlands. The first snow lay on the ridges, and both armies had spent six weeks rebuilding.',
  'The Kinzig valley is the road and rail line to Frankfurt. The Soviet second echelon came down it in strength; the cavalry made them pay for every mile.',
  'Gelnhausen, the old imperial town on the Kinzig, became the hinge of the defence. Its imperial palace has seen sieges before; it has never seen one like this.',
  'The dark forests of the Spessart hid both sides. Patrols, ambushes and short savage fights went on through a week of freezing fog.',
  'On Christmas Eve the Soviets made their bid for Frankfurt. Within sight of the city\'s towers, the line held. Church bells rang in Frankfurt at midnight, for the first time since the war began.',
  'A new front opened in the north-east of Bavaria. At Hof, where the Saale flows north into East Germany, the cavalry was rushed in to block a fresh Soviet army.',
  'The Coburg salient, a finger of Bavaria pointing deep into East Germany, was always going to be fought over. It was held.',
  'In Lower Saxony the Göttingen corridor runs between the Harz and the Weser hills. The Soviets hoped to slip through it towards the Ruhr.',
  'On the Lüneburg heath, where the German armies surrendered to Montgomery in 1945, British and American troops fought side by side in the dark.',
  'The new year opened with a Soviet offensive across the Werra. The ice would not carry tanks, so every bridge over it had to be held.',
  'Kassel, the industrial city on the Fulda river, was ringed by Soviet columns. The ring road became the front line.',
  'The bridges over the Weser at Hameln and Holzminden were the prize. Engineers on both sides worked through the night under fire.',
  'Nuremberg\'s ring road was the scene of desperate fighting as a Soviet thrust aimed at the heart of Bavaria.',
  'Würzburg, where the Main makes its great bend, was the last major hub before the Rhine. Its loss would have opened the road to Mannheim.',
  'On the Baltic shore at Lübeck Bay, a US Navy destroyer joined the fight, her five-inch guns directed by soldiers hidden among the dunes.',
  'Rendsburg, where the motorway and the railway to Denmark cross the Kiel Canal, changed hands twice in a single night before the bridges were secured.',
  'Soviet naval infantry came ashore near Eckernförde. They were met on the coast road by tanks, by the guns of a destroyer and, in places, by US Marines.',
  'The bridges over the Elbe at Hamburg, the widest water between the Soviet army and the Rhine, were held through a day of house-to-house fighting in the docks.',
  'At Cuxhaven the battleship USS Iowa came close inshore. Witnesses described sixteen-inch shells landing "like freight trains".',
  'This was the last line. Behind the Rhine bridges lay France, the Low Countries and the sea.',
];
// the defeat edition: a headline and an alarmed paragraph for each phase
const NEWS_LOSS = {
  border: { head: p => pick([`BORDER LINE BROKEN AT ${p}`, `SOVIET ARMOUR POURS THROUGH ${p}`]), para: 'NATO commanders admitted last night that the forward defence had been breached far sooner than planned. Civil defence sirens sounded across Hesse.' },
  fulda: { head: p => p.includes('FULDA') ? pick(['THE FULDA GAP IS FORCED', `CAVALRY OVERRUN AT ${p}`]) : pick([`FULDA GAP FORCED AT ${p}`, `CAVALRY OVERRUN AT ${p}`]), para: 'The corridor that NATO planners have watched for a generation has been forced. V Corps is falling back towards Frankfurt; refugees choke every westbound road.' },
  lull: { head: p => pick([`SOVIET WINTER OFFENSIVE BREAKS LINE AT ${p}`, `CEASEFIRE HOPES DIE AT ${p}`]), para: 'Whatever hopes the Geneva talks had raised died yesterday. Soviet armour is through, and there is little between it and the Main.' },
  frankfurt: { head: p => pick(['FRANKFURT IN DANGER', `SOVIET TANKS 20 MILES FROM FRANKFURT`]), para: 'Emergency evacuation of Frankfurt has been ordered. The Bundesbank and the stock exchange have closed; the US Army\'s V Corps headquarters is moving west.' },
  north: { head: p => pick([`NEW FRONT COLLAPSES AT ${p}`, `${/HOF|COBURG/.test(p) ? 'BAVARIA' : 'LOWER SAXONY'} OPEN AS ${p} FALLS`]), para: 'A second Soviet front has broken through, and NATO has no reserves left to send. Ministers in Bonn met through the night.' },
  january: { head: p => p.includes('WESER') ? pick(['SOVIETS ACROSS THE WESER', 'THE WESER BRIDGES FALL']) : pick([`SOVIETS BREAK THROUGH AT ${p}`, `ALLIED LINE CRACKS AT ${p}`]), para: p => `The winter offensive has broken the allied line in ${/NUREMBERG|WÜRZBURG/.test(p) ? 'Bavaria' : 'central Germany'}. Talk in Brussels has turned openly to the Rhine as the last defensible line.` },
  baltic: { head: p => pick(p.includes('HAMBURG') ? ['SOVIETS ACROSS THE ELBE', 'HAMBURG FALLS'] : p.includes('ELBE') ? ['SOVIETS REACH THE NORTH SEA', 'THE ELBE ESTUARY IS LOST'] : ['THE BALTIC FLANK GIVES WAY', 'SCHLESWIG-HOLSTEIN CUT IN TWO']), para: 'The northern flank has broken. Danish and German units are falling back towards Jutland and the Weser, and the ports that feed the allied armies are within reach of Soviet guns.' },
  rhine: { head: () => pick(['THE RHINE IS CROSSED', 'SOVIET TANKS ON THE RHINE']), para: 'For the first time since 1945 a hostile army stands on the Rhine. The Netherlands and Belgium have declared a state of emergency; in Paris the French President has spoken of "the gravest hour".' },
};
// what happened in the fight: each returns a paragraph or nothing, most newsworthy first
function newsEvents(r) {
  const out = [], P = (pri, text) => out.push({ pri, text });
  const by = k => G.killsBy[k] || 0;
  if (G.tsarRes) P(10, `A Soviet Tu-95 bomber dropped a nuclear weapon of enormous size on allied positions. ${G.tsarRes.lost ? `${G.tsarRes.lost === 1 ? 'One position was' : G.tsarRes.lost + ' positions were'} destroyed outright` : 'It fell short of the main positions'}${G.tsarRes.hit ? `, and ${G.tsarRes.hit} more badly damaged` : ''}. The flash was seen as far away as Paris.`);
  else if (by('tu95')) P(9, 'A Soviet strategic bomber was shot down over West Germany before it could release its weapon. Officials would not say what it was carrying, but the wreckage was sealed off by men in protective suits.');
  if (G.kh15Res) P(10, `A Soviet bomber of an unknown type launched a nuclear missile at allied positions. ${G.kh15Res.lost ? `${G.kh15Res.lost === 1 ? 'One position was' : G.kh15Res.lost + ' positions were'} destroyed outright` : 'It burst clear of the main positions'}${G.kh15Res.hit ? `, and ${G.kh15Res.hit} more damaged` : ''}. In Bonn, ministers were woken before dawn.`);
  else if (G.kh15Got) P(10, 'An American HAWK battery shot down a Soviet missile that is believed to have carried a nuclear warhead. It broke up at a great height and did not explode.');
  if (G.jack && G.jack.seen) P(8, 'A white swing-wing bomber the size of an airliner was photographed over the battlefield by several soldiers. Analysts believe it is a prototype of the Soviet Tu-160, known to NATO as Blackjack, which was not expected to leave its test centre for another year.');
  if (by('tu22m')) P(8, 'A Soviet Backfire bomber was shot down. Its crew of four were seen to eject.');
  if (G.ramx && G.ramx.n) P(8, 'Soldiers and farmers alike speak of a black jet of a type nobody could identify, which came from the east, fired and was gone before a gun could be turned on it. The Pentagon says there is no such aircraft; Moscow, for once, agrees.');
  if (G.sadmDone) P(9, `Unconfirmed reports speak of an atomic demolition charge fired under the road ${G.sadmAt || 'in the battle area'}. The Pentagon refused to comment on rumours that Special Forces were involved${G.sfOut ? ', or that a small helicopter was seen leaving the area at low level' : ''}.`);
  if (G.bldLost) { const K = G.bldLostKind || {}, ch = K.church ? ' The village church was among them.' : '', mi = K.mill ? ' The old windmill is gone.' : ''; P(7, (G.bldLost === 1 ? 'One house along the line of battle was destroyed' : `${G.bldLost} buildings along the line of battle were destroyed`) + ' by shellfire and bombing.' + ch + mi); }
  if (G.civSaved) P(6, G.civSaved === 1 ? 'One villager who sheltered with American infantry was flown out of the battle area by helicopter.' : `${G.civSaved} villagers who sheltered with American infantry were flown out of the battle area by Army helicopters, among them children and the elderly.`);
  if (G.civDead) P(7, G.civDead === 1 ? 'A refugee was killed on the road west when the fighting caught up with the column of families leaving the area.' : `${G.civDead} refugees were killed on the roads west when the fighting caught up with the families still leaving. The Bundesgrenzschutz is urging civilians to stay off the main routes.`);
  if (G.nukeUsed) P(9, 'NATO authorised the use of a tactical nuclear weapon. The Soviet government called it "an act of criminal escalation". Civilian casualties are feared to be high.');
  if (G.sticksWiped) P(7, `Soviet paratroopers were cut down before they landed: ${G.sticksWiped > 1 ? `${G.sticksWiped} whole sticks` : 'an entire stick'} of VDV troops died under their canopies as air defence gunners raked the sky.`);
  else if (by('an12')) P(5, `${by('an12') > 1 ? `${by('an12')} Soviet transport aircraft were` : 'A Soviet transport aircraft was'} shot down carrying paratroopers behind the lines.`);
  if (G.lostTowers) P(6, `${G.lostTowers === 1 ? 'One position was' : `${G.lostTowers > 4 ? 'No fewer than ' : ''}${G.lostTowers} positions were`} lost to enemy fire${(G.repairedHp || 0) > 300 ? '; engineers worked through the night to repair the rest' : ''}.`);
  else if ((G.repairedHp || 0) > 300) P(4, 'Combat engineers worked under fire through the battle, patching damaged positions and keeping the guns in action.');
  if (by('boss') + by('bossCmd')) P(7, 'A Soviet command group was destroyed in the fighting. Intelligence officers believe a senior commander was among the dead.');
  else if (by('bossSpot')) P(7, 'The armoured vehicle directing the Soviet guns was found and destroyed. Officers said the shelling became wild soon afterwards.');
  if (G.shipsLost && G.shipsLost.length) P(8, `The US Navy has confirmed the loss of ${G.shipsLost.map(k => NAVY[k].name.replace(/ \(.*/, '')).join(' and ')} off the coast, struck by Soviet missiles. Rafts and boats came ashore through the night; the number of dead is not yet known.`);
  if (G.haloKilled) P(5, 'A giant Soviet Mi-26 transport helicopter, the largest in the world, was shot down while ferrying reinforcements to the front.');
  if (G.boggedN) P(3, `A cavalry scout jeep bogged down in the ${MAP && MAP.theme === 'winter' ? 'snow' : 'mud'} was blown up by its own crew, who carried on the fight on foot.`);
  if (G.pgs) for (const k in G.pgs) if (k !== 'wolv') P(4, PGROUP[k].news + ' A Special Forces sergeant is said to have organised them.');   /* each partisan group gets its own story (build 121) */
  if (G.wolverines && (!G.pgs || G.pgs.wolv)) P(4, pick(['Behind the Soviet lines a band of local partisans, schoolboys and farmers who call themselves the Wolverines, ambushed supply columns on the forest roads. A Special Forces sergeant is said to have trained them.', 'Soviet supply trucks are being ambushed in the woods by local partisans calling themselves the Wolverines. Moscow radio called them "bandits".']));
  if (G.gbSeen) P(3, 'A section of the Royal Anglian Regiment, lent from the British corps to the north, fought alongside the Americans. "Good lads," said their sergeant. "Shame about the tea."');
  if ((G.wxSeen || []).includes('blizzard')) P(2, 'The fighting went on through a blizzard that grounded aircraft on both sides.');
  else if ((G.wxSeen || []).includes('night')) P(2, 'Much of the fighting took place at night, by the light of flares and burning vehicles.');
  if (G.bestStrike >= 6) P(4, `Allied firepower took a heavy toll; a single strike destroyed ${G.bestStrike} enemy vehicles and men at once.`);
  return out.sort((a, b) => b.pri - a.pri).map(o => o.text);
}
// the rest of 1986, inside: real stories, each only once its date has come
const NEWS_INSIDE = [
  [0, 'Halley\'s Comet: the last look until 2061, p.18'], [0, 'Argentina\'s World Cup heroes return to the pitch, p.31'], [0, 'Chernobyl: Lapland reindeer still unfit to eat, p.12'],
  [0, 'Top Gun is still packing cinemas, p.20'], [0, 'Aerobics craze sweeps the barracks, p.14'], [0, 'VHS or Betamax? The debate rages, p.22'], [0, 'Cassette shortage hits the PX, p.9'],
  [9, 'Phantom of the Opera opens in the West End, p.21'], [11, 'Reykjavík: what Reagan and Gorbachev nearly agreed, p.6'], [27, 'Big Bang: the City goes electronic, p.25'],
  [37, 'Ferguson takes over at Old Trafford, p.30'], [53, 'Tyson, 20, youngest heavyweight champion ever, p.31'], [59, 'British Gas share sale: "Tell Sid", p.26'],
  [83, 'Voyager circles the globe without refuelling, p.17'], [86, 'EastEnders: 30 million watch Den and Angie, p.19'],
];
// days since 1 October 1986, for the inside strip
function newsDay() { const L = LEVELS[LV] || {}; const m = /^(\d+) (\w+) (\d+)$/.exec(L.date || ''); if (!m) return 90; const M = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'].indexOf(m[2].toUpperCase()); return Math.round((Date.UTC(+m[3], M, +m[1]) - Date.UTC(1986, 9, 1)) / 864e5); }
function newsInside() {
  const d = G.endless ? 90 : Math.max(0, newsDay()), pool = NEWS_INSIDE.filter(n => n[0] <= d), fresh = pool.filter(n => n[0] > d - 20);
  const rnd = Math.random;   /* fresh every paper */
  const pickN = (a, n) => { const c = a.slice(), o = []; while (c.length && o.length < n) o.push(c.splice(Math.floor(rnd() * c.length), 1)[0][1]); return o; };
  const out = pickN(fresh, 2); return out.concat(pickN(pool.filter(n => !out.includes(n[1])), 3 - out.length));
}
// where each mission is, for the sidebar of a defeat: [first mission index, area]
const NEWS_AREA = [[0, 'FULDA SECTOR'], [10, 'RHÖN'], [11, 'KINZIG VALLEY'], [13, 'SPESSART'], [14, 'FRANKFURT'], [15, 'BAVARIA'], [17, 'LOWER SAXONY'], [19, 'HESSE'], [21, 'LOWER SAXONY'], [22, 'BAVARIA'], [24, 'SCHLESWIG-HOLSTEIN'], [27, 'HAMBURG'], [28, 'LOWER SAXONY'], [29, 'MAINZ']];
const newsArea = li => NEWS_AREA.filter(a => li >= a[0]).pop()[1];
const newsPlace = li => { const n = LEVELS[li].name; return /^The /.test(n) ? 't' + n.slice(1) : /(Alpha|Bay|Heath|Harbour|Schlitz|Alsfeld|Gelnhausen)$/.test(n) ? n : 'the ' + n; };
function newsSidebar(r) {
  const ph = newsPhase(G.endless ? 15 : LV), rnd = Math.random;
  const lines = ph.side.slice().sort(() => rnd() - .5).slice(0, 3);
  if (r !== 'win') lines.unshift(G.endless ? 'FULDA SECTOR: The line has given way after a long defence.' : `${newsArea(LV)}: The 11th Armored Cavalry has fallen back from ${newsPlace(LV)}.`);
  return lines.slice(0, 3);
}
// ---------------------------------------------------------------------------
// MORE 1986 (James, 1 Dec): a bigger inside-pages pool, the UK No. 1 for the week, a "1986 file" fact,
// troopers with names and home towns, more ways to open the story, and more from the rest of the front.
// Days count from 1 October 1986; the paper comes out the morning after the battle.
// ---------------------------------------------------------------------------
NEWS_INSIDE.push(
  [0, 'Top Gun: the year\'s biggest film, p.20'], [0, 'Crocodile Dundee conquers America, p.20'], [0, 'Red Storm Rising: Clancy\'s war in Germany, p.27'],
  [0, 'The F-19 model kit: is the stealth fighter real?, p.15'], [0, 'Nintendo craze reaches the PX, p.23'], [0, 'Oprah goes national, p.19'],
  [0, 'Graceland: Paul Simon\'s African album, p.22'], [0, 'Slippery When Wet: Bon Jovi go multi-platinum, p.22'], [0, 'Aliens, The Fly and the year in horror, p.21'],
  [0, 'Liverpool\'s double: Dalglish looks to Europe, p.30'], [0, 'LeMond: first American to win the Tour, p.31'], [0, 'Wapping: the print strike goes on, p.11'],
  [0, 'Casualty: the BBC\'s new hospital drama, p.19'], [0, 'Pixar and Steve Jobs: the cartoon computer, p.25'], [0, 'Disposable cameras: point, shoot, throw away, p.24'],
  [7, 'Kasparov keeps his crown against Karpov, p.29'], [10, 'Every Loser Wins: Simon from EastEnders at No. 1, p.19'],
  [26, 'Neighbours starts on BBC One, p.19'], [26, 'Prost champion as Mansell\'s tyre bursts in Adelaide, p.31'], [27, 'Mets win the Series after Buckner\'s error, p.30'],
  [28, 'M25 complete: Thatcher opens the last section, p.8'], [33, 'Arms for Iran? The White House under fire, p.4'], [48, 'Lloyd\'s moves into its inside-out building, p.24'],
  [56, 'Star Trek IV: the crew save the whales, p.20'], [59, 'The Final Countdown tops the charts, p.19'], [76, 'Sakharov free: Gorbachev ends his exile, p.5'],
  [79, 'Platoon opens in America, p.20'], [81, 'Reet Petite: Christmas No. 1, 29 years late, p.19'], [88, 'England keep the Ashes in Melbourne, p.31'],
);
// the UK No. 1 single, week by week (the date it went to the top)
const NEWS_CHART = [
  [-25, 'Don\'t Leave Me This Way', 'The Communards'], [3, 'True Blue', 'Madonna'], [10, 'Every Loser Wins', 'Nick Berry'], [31, 'Take My Breath Away', 'Berlin'],
  [59, 'The Final Countdown', 'Europe'], [73, 'Caravan of Love', 'The Housemartins'], [80, 'Reet Petite', 'Jackie Wilson'], [108, 'Jack Your Body', 'Steve "Silk" Hurley'],
];
function newsChart(d) { const c = NEWS_CHART.filter(x => x[0] <= d).pop() || NEWS_CHART[0]; return `No. 1 this week: "${c[1]}" by ${c[2]}`; }
// the 1986 file: one fact per paper
const NEWS_TRIVIA = [
  'Halley\'s Comet passed closest to the Sun on 9 February. It will not be back until 2061.',
  'The Soviet Union launched the first part of the Mir space station on 20 February.',
  'Voyager 2 flew past Uranus on 24 January and found ten moons nobody knew were there.',
  'Maradona\'s "Hand of God" goal knocked England out of the World Cup in Mexico on 22 June.',
  'Argentina beat West Germany 3-2 in the World Cup final in Mexico City.',
  'Jack Nicklaus won the Masters at 46, the oldest man ever to do it.',
  'Greg LeMond became the first American to win the Tour de France.',
  'Boris Becker kept his Wimbledon title. He was 18.',
  'Martina Navratilova won Wimbledon for the fifth year running.',
  'Prince Andrew married Sarah Ferguson at Westminster Abbey on 23 July.',
  'In April, F-111s flew from RAF Lakenheath and Upper Heyford to bomb Libya.',
  'Top Gun was the highest-earning film of the year in America, and Navy recruiting offices were busy.',
  'Tom Clancy\'s novel Red Storm Rising, about a war with the Soviets in Germany, came out in August.',
  'A model kit of the secret "F-19 stealth fighter" was a best-seller. The Pentagon will not say whether the plane exists.',
  'Microsoft shares were sold to the public for the first time in March.',
  'Steve Jobs paid for a small computer graphics company to go independent. It is called Pixar.',
  'The first virus for IBM-compatible PCs, called "Brain", was written in Pakistan.',
  'The Oprah Winfrey Show went out across America for the first time on 8 September.',
  'About 6.5 million people held hands from coast to coast on 25 May for Hands Across America.',
  'The Statue of Liberty celebrated its 100th birthday on 4 July after a long restoration.',
  'Spain and Portugal joined the Common Market on 1 January.',
  'Sweden\'s Prime Minister, Olof Palme, was shot dead in a Stockholm street on 28 February.',
  'Ferdinand Marcos fled the Philippines in February after the "People Power" protests.',
  'Britain and France signed the Channel Tunnel treaty at Canterbury Cathedral in February.',
  'The Greater London Council was abolished on 31 March.',
  'Metallica\'s bass player, Cliff Burton, was killed when the band\'s tour bus crashed in Sweden in September.',
  'Paul Simon recorded part of Graceland in Johannesburg with South African musicians.',
  'Run-DMC and Aerosmith\'s "Walk This Way" took rap into the rock charts.',
  'Liverpool won the League and FA Cup double, beating Everton at Wembley.',
  'The Chicago Bears won Super Bowl XX in January, beating New England 46-10.',
  'A first-class stamp in America costs 22 cents.',
  'Spitting Image\'s "The Chicken Song" was a UK No. 1 in May.',
  'Chris de Burgh\'s "The Lady in Red" was No. 1 in Britain in August.',
  'Raymond Briggs\'s When the Wind Blows, about an old couple and the Bomb, was made into a cartoon film in 1986.',
  'Desmond Tutu became Archbishop of Cape Town in September.',
  'Rupert Murdoch moved his newspapers to Wapping in January, and the printers have been on strike ever since.',
  'Nintendo\'s home console went on sale across America in 1986.',
  'The Legend of Zelda went on sale in Japan in February.',
  'Fuji brought out a camera you throw away when the film is finished.',
  'Garry Kasparov beat Anatoly Karpov again, in a rematch played in London and Leningrad.',
];
/* a different fact every paper, not repeating any of the last fifteen this session */
const NEWS_SEEN = [];
function newsTrivia() { const pool = NEWS_TRIVIA.filter(t => !NEWS_SEEN.includes(t)), t = pick(pool.length ? pool : NEWS_TRIVIA); NEWS_SEEN.push(t); if (NEWS_SEEN.length > 15) NEWS_SEEN.shift(); return t; }
// troopers with names: rank, name, age and home town, so the quote is somebody
const NEWS_NAMES = { rank: ['Specialist', 'Sergeant', 'Private First Class', 'Staff Sergeant', 'Corporal', 'Lieutenant'],
  first: ['Dwayne', 'Ray', 'Tommy', 'Luis', 'Kevin', 'Marcus', 'Billy', 'Jerome', 'Scott', 'Danny', 'Earl', 'Victor', 'Curtis', 'Rob'],
  last: ['Kowalski', 'Washington', 'Ramirez', 'O\'Neill', 'Henderson', 'Novak', 'Jackson', 'Mendez', 'Fischer', 'Brooks', 'Garcia', 'McCoy', 'Tran', 'Lindqvist'],
  town: ['Toledo, Ohio', 'El Paso, Texas', 'Scranton, Pennsylvania', 'Mobile, Alabama', 'Fresno, California', 'Gary, Indiana', 'Bangor, Maine', 'Tulsa, Oklahoma', 'Duluth, Minnesota', 'Macon, Georgia', 'Butte, Montana', 'Buffalo, New York'] };
function newsTrooper() { const n = NEWS_NAMES; return `${pick(n.rank)} ${pick(n.first)} ${pick(n.last)}, ${randi(19, 31)}, of ${pick(n.town)}`; }
const NEWS_QUOTES = ['We just kept loading.', 'They kept coming and we kept shooting.', 'Nobody slept.', 'You train for it for years and you still are not ready for the noise.',
  'My girl sent me a Walkman full of Bon Jovi. I have not had five minutes to listen to it.', 'Somebody said it looked like Top Gun. It did not look like Top Gun.',
  'We had a Polaroid of the guys from the start of the week. Some of them are not here now.', 'The Ivans are brave, I will give them that. Brave and a lot of them.',
  'I am never complaining about Fort Hood again.', 'The engineers are the real heroes. They were out there in the open fixing our holes.',
  'When the A-10s came over everybody cheered. Everybody.', 'Tell my mom I am OK and tell my brother he still owes me ten bucks.'];
function newsQuote() { return `"${pick(NEWS_QUOTES)}" said ${newsTrooper()}.`; }
// more of the rest of the front for each phase
const NEWS_SIDE_MORE = {
  border: ['HAMBURG: Ships leave the port in convoy as the city prepares for air raids.', 'NORTH SEA: Oil platforms are evacuated after Soviet submarines are reported nearby.', 'WASHINGTON: The President addresses the nation from the Oval Office.', 'BRITAIN: Territorial Army units are called up overnight.'],
  fulda: ['BAVARIA: West German mountain troops hold the passes on the Czech border.', 'ICELAND: Soviet bombers probe the air defences at Keflavik.', 'BELGIUM: Refugee trains arrive in Liège around the clock.', 'MOSCOW: TASS claims NATO fired first.'],
  lull: ['GENEVA: Diplomats talk through the night; neither side will move.', 'BRUSSELS: NATO calls up its reserves while the guns are silent.', 'STOCKHOLM: Sweden declares itself neutral and closes its airspace.', 'HOME FRONT: Christmas parcels for the troops pile up at the airbases.'],
  frankfurt: ['RHEIN-MAIN: C-5 Galaxies land every forty minutes with reinforcements.', 'WIESBADEN: Air force families are flown home to the United States.', 'MANNHEIM: Hospitals clear their wards for the wounded.', 'MAINZ: The Rhine ferries are taken over by army engineers.'],
  north: ['KIEL: The West German navy fights off fast attack craft in the Baltic.', 'DENMARK: Jutland\'s ports fill with ships that cannot reach Hamburg.', 'HANOVER: The British Army of the Rhine counter-attacks at dawn.', 'BREMEN: The port is under air attack for the third night running.'],
  january: ['ATLANTIC: Two convoys arrive in Rotterdam almost untouched.', 'NORWAY: Mountain fighting in the snow north of Narvik.', 'MOSCOW: Western embassies report food queues in the city.', 'WASHINGTON: The draft is debated in Congress for the first time since Vietnam.'],
  baltic: ['BONN: The government leaves the capital for an undisclosed location.', 'LONDON: The Prime Minister addresses the House on the gravity of the hour.', 'NATO: Ministers meet in emergency session in Brussels.', 'NORWAY: Coastal guns fire on ships trying to run the straits.'],
  rhine: ['FRANCE: Paris puts its divisions under NATO command, twenty years after leaving it.', 'LONDON: Children leave the capital by train, as they did in 1939.', 'THE HAGUE: The Dutch royal family stays in the capital.', 'BONN: Archives are burned in the ministry gardens.'],
};
for (const p of NEWS_PHASE) p.side = p.side.concat(NEWS_SIDE_MORE[p.name] || []);
