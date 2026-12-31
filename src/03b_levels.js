// ---------------------------------------------------------------------------
// CAMPAIGN: 30 missions, unlock schedule, map loading, wave generation
// ---------------------------------------------------------------------------
// Road control points are authored in the original 1280×720 frame and scaled by MS.
// Each level: one road (A + C) or two roads (A, B) that merge into C.
const LEVELS = [
  { name: 'Point Alpha', date: '1 OCTOBER 1986', theme: 'summer', border: true, igb: true, exit: 'TO HÜNFELD',
    brief: 'War. For three days the cavalry has been getting the border ready: riflemen digging in, engineers stringing wire and laying mines along the roads out of the East. At first light the Soviets come over the wire. OP Alpha, the watchtower above Rasdorf, calls the guns and the air strikes, and it cannot be repaired. You have only riflemen and engineers. Hold until V Corps\' main divisions are in position behind you.',
    A: [[1320, 330], [1160, 320], [1020, 380], [880, 330], [740, 260], [600, 300], [480, 400], [360, 430], [220, 370], [100, 330], [-40, 340]],
    names: ['Buttlar', 'Wenigentaft', 'Grüsselbach', 'Soisdorf', 'Setzelbach', 'Rasdorf'], at: 'Rasdorf' },
  { name: 'Rasdorf Crossroads', date: '1 OCTOBER 1986', theme: 'summer', border: true, exit: 'TO HÜNFELD', budK: 1.25,   /* tougher: the bot kept 19.5 of 20 lives (overnight soak, 21 Dec) */ 
    brief: 'OP Alpha has gone quiet. Motor rifle columns are over the border on two roads. Hold the crossroads at Rasdorf while V Corps moves up behind you.',
    A: [[1320, 140], [1180, 170], [1040, 250], [900, 330], [780, 360]], B: [[1320, 600], [1180, 560], [1040, 480], [900, 400], [780, 360]],
    C: [[780, 360], [640, 340], [520, 400], [400, 470], [260, 430], [140, 350], [-40, 360]], names: ['Rasdorf', 'Grüsselbach', 'Leimbach', 'Schwarzbach', 'Wölf', 'Großentaft'] },
  { name: 'Haune Valley', date: '2 OCTOBER 1986', theme: 'summer', exit: 'TO BURGHAUN',
    brief: 'You are falling back down the Haune, trading ground for time. TOW launchers have come forward to meet the BMPs, and there are mines on the trucks. Cover the crossing and keep the valley road closed.',
    A: [[1320, 500], [1150, 520], [1000, 450], [880, 330], [760, 260], [650, 290], [540, 360], [420, 470], [300, 520], [160, 460], [-40, 420]],
    river: [[640, -10], [610, 200], [590, 360], [600, 520], [620, 730]], names: ['Steinbach', 'Haunetal', 'Rhina', 'Wehrda', 'Holzheim', 'Odensachsen'] },
  { name: 'Hünfeld Bridge', date: '2 OCTOBER 1986', theme: 'autumn', exit: 'TO FULDA',
    brief: 'Attack helicopters reported: Hinds are working the valley. Vulcans have come forward to meet them, and the A-10s are on call. The engineers have wired the Hünfeld bridge but we need it open for our own withdrawal. Hold it.',
    A: [[1320, 120], [1150, 160], [1000, 240], [880, 320], [760, 380]], B: [[1320, 650], [1160, 620], [1020, 540], [880, 450], [760, 380]],
    C: [[760, 380], [640, 420], [540, 440], [420, 380], [300, 280], [160, 240], [-40, 250]], river: [[480, -10], [470, 200], [462, 420], [480, 560], [500, 730]],
    names: ['Hünfeld', 'Mackenzell', 'Nüst', 'Sargenzell', 'Kirchhasel', 'Michelsrombach'] },
  { name: 'Vogelsberg Woods', date: '3 OCTOBER 1986', theme: 'autumn', forest: true, exit: 'TO SCHLITZ', lastK: .78, freshCap: 1,
    brief: 'The forest road twists through the Vogelsberg, and you will hear them before you see them. The first T-72s are coming, from divisions moved up out of Czechoslovakia. Your trenches and engineers can now train specialist teams, and the Soviets will try new routes round the flanks.',
    A: [[1320, 200], [1150, 260], [1040, 380], [1060, 520], [920, 600], [760, 540], [660, 400], [560, 280], [420, 220], [300, 300], [200, 440], [60, 480], [-40, 470]],
    names: ['Grebenhain', 'Herbstein', 'Ilbeshausen', 'Hartmannshain', 'Crainfeld', 'Bermuthshain'] },
  { name: 'Schlitz', date: '3 OCTOBER 1986', theme: 'autumn', town: true, exit: 'TO LAUTERBACH',
    brief: 'They are coming into Schlitz after dark, and we can no longer see the whole battlefield. Shilkas now escort the armour, so air strikes are less effective near them. The F-111s at Lakenheath and an SR-71 pass are on call, and the heavy artillery has arrived.',
    A: [[1320, 360], [1160, 340], [1020, 300], [880, 280]], B: [[1320, 640], [1180, 600], [1040, 480], [880, 280]],
    C: [[880, 280], [740, 300], [620, 380], [520, 500], [380, 540], [240, 480], [120, 380], [-40, 360]], river: [[300, -10], [320, 200], [300, 400], [330, 560], [310, 730]],
    names: ['Schlitz', 'Hutzdorf', 'Sandlofs', 'Queck', 'Pfordt', 'Bernshausen'] },
  { name: 'Lauterbach Heath', date: '4 OCTOBER 1986', theme: 'heath', exit: 'TO ALSFELD',
    brief: 'Open heath at last, and long shots for both sides. Abrams and Bradleys have come up from the reserve to take them. Watch your back, because Soviet airborne troops are dropping behind the line. The 82nd Airborne can drop in to help.',
    A: [[1320, 620], [1160, 600], [1060, 500], [1120, 380], [1040, 250], [880, 180], [720, 240], [640, 380], [520, 480], [380, 440], [300, 300], [180, 200], [-40, 180]],
    names: ['Lauterbach', 'Maar', 'Wernges', 'Allmenrod', 'Frischborn', 'Heblos'] },
  { name: 'Alsfeld', date: '4 OCTOBER 1986', theme: 'autumn', exit: 'TO GIESSEN',
    brief: "T-80s lead the second echelon into Alsfeld, with engineers up front to clear our obstacles. The regiment's Cobras have been thrown in to meet them. Every gun can now be fully upgraded, Stingers and Gepards are here, thermal sights are issued, and the infantry can call Stinger teams forward.",
    A: [[1320, 240], [1160, 220], [1000, 280], [860, 380]], B: [[1320, 560], [1150, 580], [1000, 500], [860, 380]],
    C: [[860, 380], [720, 420], [580, 360], [460, 300], [340, 360], [240, 480], [120, 520], [-40, 500]], river: [[640, -10], [650, 180], [620, 380], [640, 560], [660, 730]],
    names: ['Alsfeld', 'Eifa', 'Altenburg', 'Lingelbach', 'Leusel', 'Elbenrod'] },
  { name: 'Fulda Outskirts', date: '4 OCTOBER 1986', theme: 'autumn', town: true, exit: 'TO FULDA',
    brief: 'They could not get through at Alsfeld, so they are coming straight at the city. This is street fighting on the edge of Fulda. Infantry under heavy pressure can now call a Chinook, which drops heavy weapons and a jeep crew where they are needed. Special Forces can set up a drop zone.',
    A: [[1320, 100], [1180, 140], [1080, 230], [980, 330], [860, 380]], B: [[1320, 420], [1200, 440], [1060, 420], [860, 380]],
    C: [[860, 380], [740, 330], [620, 300], [500, 360], [400, 480], [260, 540], [120, 480], [-40, 440]], river: [[560, -10], [540, 160], [520, 330], [540, 520], [560, 730]],
    names: ['Petersberg', 'Künzell', 'Lehnerz', 'Dirlos', 'Niesig', 'Horas'] },
  { name: 'Fulda Gap', date: '4 OCTOBER 1986', theme: 'autumn', border: true, exit: 'TO FRANKFURT', fulda: true, lastK: .88,
    brief: 'The 8th Guards Army is pushing through the Fulda Gap toward Frankfurt. Hold the line until REFORGER arrives. Twelve waves, and the Guards command tank is coming.' },
  { name: 'Rhön Highlands', date: '18 NOVEMBER 1986', theme: 'winter', forest: true, exit: 'TO GERSFELD',
    brief: 'The Gap held, but the war did not end. Six weeks of quiet are over and the Geneva talks have failed. Snow has come early to the Rhön, and their second strategic echelon is moving over the high ground.',
    A: [[1320, 560], [1180, 600], [1040, 560], [960, 440], [1000, 300], [880, 180], [720, 160], [600, 260], [560, 400], [440, 500], [300, 480], [200, 360], [60, 300], [-40, 300]],
    names: ['Wasserkuppe', 'Poppenhausen', 'Gersfeld', 'Abtsroda', 'Sieblos', 'Obernhausen'] },
  { name: 'Kinzig Valley', date: '2 DECEMBER 1986', theme: 'winter', exit: 'TO GELNHAUSEN',
    brief: 'The Kinzig is half frozen and they are coming by night. Two Guards divisions are pushing down the valley roads in the snow. This is the straight road to Frankfurt. Make them fight for every bend.',
    A: [[1320, 160], [1160, 200], [1000, 260], [860, 330]], B: [[1320, 520], [1170, 500], [1020, 400], [860, 330]],
    C: [[860, 330], [720, 360], [600, 440], [480, 520], [340, 560], [200, 500], [80, 420], [-40, 400]], river: [[420, -10], [400, 200], [420, 400], [400, 560], [380, 730]],
    names: ['Schlüchtern', 'Steinau', 'Bad Soden', 'Salmünster', 'Wächtersbach', 'Hintersteinau'] },
  { name: 'Gelnhausen', date: '9 DECEMBER 1986', theme: 'winter', town: true, exit: 'TO HANAU', boss: 1, bossTypes: ['bossSpot'],
    brief: 'A PRP-3 artillery spotter is directing the Soviet guns from the column. Hold the town in the snow and destroy it before it reaches the Hanau road.',
    A: [[1320, 300], [1160, 280], [1020, 360], [900, 480], [760, 520], [620, 440], [540, 300], [420, 240], [300, 320], [200, 460], [60, 520], [-40, 520]],
    river: [[740, -10], [760, 200], [730, 380], [700, 560], [720, 730]], names: ['Gelnhausen', 'Meerholz', 'Hailer', 'Roth', 'Höchst', 'Lieblos'] },
  { name: 'Spessart Forest', date: '17 DECEMBER 1986', theme: 'winter', forest: true, exit: 'TO ASCHAFFENBURG',
    brief: 'Deep snow and dark pine forest. You will not see them until they are close, and the blizzards ground our aircraft. Their divisions have been made up to full strength. Ours have not.',
    A: [[1320, 260], [1180, 300], [1060, 240], [920, 200], [800, 280]], B: [[1320, 600], [1160, 620], [1000, 560], [880, 420], [800, 280]],
    D: [[1000, -40], [950, 40], [830, 100], [690, 140], [570, 220], [540, 330], [580, 420]],
    C: [[800, 280], [680, 320], [580, 420], [460, 500], [340, 440], [260, 320], [140, 260], [-40, 280]], names: ['Lohrhaupten', 'Flörsbachtal', 'Bieber', 'Wirtheim', 'Jossgrund', 'Partenstein'] },
  { name: 'Frankfurt Approaches', date: '24 DECEMBER 1986', theme: 'winter', town: true, exit: 'TO FRANKFURT', boss: 2, bossTypes: ['boss', 'bossCmd'],
    brief: 'Christmas Eve. Two Guards command groups are going for the Rhein-Main airbase, where our reinforcements land. The towers of Frankfurt are right behind you. Nobody gets past.',
    A: [[1320, 140], [1160, 160], [1020, 220], [900, 320], [800, 400]], B: [[1320, 580], [1180, 620], [1040, 580], [920, 480], [800, 400]],
    D: [[1060, 760], [1000, 690], [880, 660], [760, 640], [640, 620], [520, 600], [400, 540], [340, 440]],
    C: [[800, 400], [680, 380], [560, 320], [440, 340], [340, 440], [240, 520], [100, 500], [-40, 460]], river: [[620, -10], [600, 200], [590, 360], [610, 520], [630, 730]],
    names: ['Hanau', 'Maintal', 'Offenbach', 'Bergen-Enkheim', 'Mühlheim', 'Fechenheim'] },
  { name: 'Hof Corridor', date: '26 DECEMBER 1986', theme: 'winter', border: true, exit: 'TO BAYREUTH',
    brief: 'With the Fulda sector holding, Blackhorse is detached to the theatre reserve, to be sent wherever the line is breaking. The Soviets have shifted their weight south: a Guards tank army is driving down the Hof Corridor into Bavaria. Hold them at the Saale.',
    A: [[1320, 200], [1180, 240], [1040, 200], [900, 260], [800, 360]], B: [[1320, 560], [1200, 520], [1060, 560], [920, 480], [800, 360]],
    C: [[800, 360], [690, 330], [580, 380], [470, 460], [350, 420], [240, 330], [120, 360], [-40, 380]], river: [[640, -10], [660, 180], [620, 360], [650, 540], [630, 730]],
    names: ['Rehau', 'Selb', 'Schwarzenbach', 'Münchberg', 'Helmbrechts', 'Naila'] },
  { name: 'Coburg Salient', date: '27 DECEMBER 1986', theme: 'winter', forest: true, exit: 'TO BAMBERG',
    brief: 'One road through the Coburg forests, and they are all on it, nose to tail, as far back as anyone can see. Make every metre cost them.',
    A: [[1320, 420], [1180, 380], [1080, 240], [940, 160], [800, 220], [700, 380], [600, 520], [460, 560], [340, 440], [260, 260], [140, 200], [-40, 240]],
    names: ['Rödental', 'Neustadt', 'Sonnefeld', 'Lichtenfels', 'Ebersdorf', 'Coburg'] },
  { name: 'Göttingen Corridor', date: '28 DECEMBER 1986', theme: 'winter', town: true, exit: 'TO KASSEL',
    brief: 'Three roads meet in the Leine valley. Soviet engineers are already at work upstream, and whatever they open, their tanks will use. Watch for new routes.',
    A: [[1320, 160], [1200, 200], [1060, 180], [940, 260], [820, 340]], B: [[1320, 620], [1180, 600], [1060, 520], [940, 420], [820, 340]],
    D: [[900, -40], [860, 60], [760, 140], [640, 200], [560, 300], [520, 400]],
    C: [[820, 340], [700, 380], [600, 400], [520, 400], [420, 460], [300, 520], [160, 480], [-40, 500]], river: [[380, -10], [400, 200], [360, 400], [390, 560], [370, 730]],
    names: ['Friedland', 'Göttingen', 'Bovenden', 'Rosdorf', 'Dransfeld', 'Hann. Münden'], at: 'Göttingen' },
  { name: 'Lüneburg Heath', date: '30 DECEMBER 1986', theme: 'heath', exit: 'TO HANNOVER', boss: 1, bossTypes: ['bossSpot'],
    brief: 'Night on the North German Plain. Open heath, nowhere to hide, and armour can go anywhere. A spotter vehicle is out there calling fire on your positions. Find it and kill it.',
    A: [[1320, 300], [1160, 260], [1000, 300], [860, 240], [720, 300]], B: [[1320, 600], [1160, 640], [1000, 560], [860, 460], [720, 300]],
    C: [[720, 300], [600, 360], [480, 330], [360, 400], [240, 360], [120, 420], [-40, 400]],
    names: ['Uelzen', 'Bienenbüttel', 'Ebstorf', 'Munster', 'Soltau', 'Bergen'] },
  { name: 'Werra Crossings', date: '1 JANUARY 1987', theme: 'thaw', exit: 'TO KASSEL', X: ['TO KASSEL', 'TO FULDA', 'TO KASSEL'],
    brief: 'New Year. A fresh Soviet division has bridged the Werra in two places. Their roads cross at Sontra and fan out again: north to Kassel, south to Fulda. Hold both exits. Watch for FROG missile strikes, and Space Command may get a shot at their reconnaissance satellite.',
    R: [[[1320, 180], [1160, 200], [1020, 260], [880, 250], [760, 220], [640, 230], [520, 300], [420, 380], [300, 340], [180, 250], [60, 200], [-40, 190]],
      [[1320, 560], [1160, 540], [1020, 480], [880, 500], [760, 540], [640, 520], [520, 450], [420, 380], [300, 430], [200, 520], [80, 580], [-40, 600]],
      [[1320, 560], [1160, 540], [1020, 480], [880, 500], [760, 540], [640, 520], [520, 450], [420, 380], [300, 340], [180, 250], [60, 200], [-40, 190]]],
    river: [[700, -10], [720, 180], [690, 370], [710, 560], [690, 730]], names: ['Herleshausen', 'Wommen', 'Nentershausen', 'Sontra', 'Bebra', 'Rotenburg'], at: 'Sontra' },
  { name: 'Kassel Ring', date: '2 JANUARY 1987', theme: 'thaw', town: true, exit: 'TO DORTMUND', X: ['TO PADERBORN', 'TO DORTMUND', 'TO MARBURG'],
    brief: 'Kassel is being squeezed from the north, east and south. Each column has its own bridge over the Fulda and its own road out. Lose any one of them and the city is outflanked. An-12s may drop BMD fighting vehicles behind your line.',
    R: [[[960, -40], [900, 60], [800, 150], [680, 230], [560, 250], [440, 210], [330, 150], [230, 90], [150, 30], [110, -40]],
      [[1320, 380], [1180, 400], [1040, 360], [900, 380], [760, 400], [640, 390], [560, 400], [460, 420], [320, 380], [180, 420], [-40, 410]],
      [[1040, 760], [980, 660], [870, 600], [740, 580], [620, 560], [540, 560], [440, 580], [330, 630], [230, 680], [150, 720], [110, 760]]],
    river: [[560, -10], [580, 180], [550, 380], [570, 560], [550, 730]], names: ['Vellmar', 'Kaufungen', 'Lohfelden', 'Baunatal', 'Ahnatal', 'Fuldatal'] },
  { name: 'Weser Bridges', date: '3 JANUARY 1987', theme: 'thaw', town: true, exit: 'TO BIELEFELD', riverW: 1.7, X: ['TO BIELEFELD', 'TO HERFORD', 'TO HERFORD'],
    brief: 'Hameln. The Weser is wide and fast and there are two bridges. Both Soviet roads meet east of the river, then the column splits for whichever bridge is open. An AC-130 Spectre gunship is now on call.',
    R: [[[1320, 220], [1180, 240], [1040, 300], [920, 360], [820, 380], [700, 380], [620, 320], [540, 230], [420, 190], [280, 170], [140, 150], [-40, 160]],
      [[1320, 560], [1180, 540], [1040, 480], [920, 410], [820, 380], [700, 380], [620, 450], [540, 560], [420, 590], [280, 610], [140, 600], [-40, 600]],
      [[1320, 220], [1180, 240], [1040, 300], [920, 360], [820, 380], [700, 380], [620, 450], [540, 560], [420, 590], [280, 610], [140, 600], [-40, 600]]],
    river: [[500, -10], [520, 180], [490, 380], [510, 560], [490, 730]], names: ['Coppenbrügge', 'Hameln', 'Emmerthal', 'Aerzen', 'Bad Pyrmont', 'Hessisch Oldendorf'], at: 'Hameln' },
  { name: 'Nuremberg Ring', date: '4 JANUARY 1987', theme: 'thaw', town: true, exit: 'TO ANSBACH', boss: 1, bossTypes: ['bossCmd'], X: ['TO ANSBACH', 'TO MUNICH', 'TO MUNICH'],
    brief: 'The Soviet southern front is swinging round Nuremberg. There are three crossings of the Pegnitz to watch and two ways out, west to Ansbach and south to Munich. Somewhere in the middle of it a command group is driving them on.',
    R: [[[1100, -40], [1040, 80], [940, 160], [820, 200], [700, 240], [600, 260], [520, 300], [420, 260], [300, 200], [160, 190], [-40, 200]],
      [[1320, 360], [1180, 340], [1040, 380], [900, 420], [780, 440], [660, 440], [580, 500], [500, 600], [380, 640], [300, 700], [240, 760]],
      [[1060, 760], [1000, 660], [940, 560], [860, 620], [740, 640], [620, 620], [500, 600], [380, 640], [300, 700], [240, 760]]],
    river: [[380, -10], [500, 180], [640, 360], [760, 540], [880, 730]], names: ['Fürth', 'Erlangen', 'Schwabach', 'Zirndorf', 'Feucht', 'Lauf'] },
  { name: 'Würzburg Hub', date: '6 JANUARY 1987', theme: 'thaw', town: true, exit: 'TO ASCHAFFENBURG', riverW: 1.5, boss: 2, bossTypes: ['bossSpot', 'boss'], X: ['TO FRANKFURT', 'TO ASCHAFFENBURG', 'TO STUTTGART'],
    brief: 'Every road in Franconia meets at Würzburg, and three bridges over the Main lead west from it. REFORGER needs those roads as badly as the Soviets do. Do not give them up.',
    R: [[[1320, 160], [1180, 180], [1040, 260], [900, 340], [760, 400], [640, 380], [540, 300], [420, 220], [300, 170], [160, 150], [-40, 140]],
      [[1320, 400], [1180, 420], [1040, 380], [900, 400], [760, 400], [640, 410], [520, 420], [380, 400], [240, 440], [100, 420], [-40, 420]],
      [[1320, 640], [1180, 620], [1040, 540], [900, 460], [760, 400], [640, 440], [540, 520], [420, 590], [300, 640], [160, 660], [-40, 660]]],
    river: [[440, -10], [460, 180], [430, 380], [450, 560], [430, 730]], names: ['Kitzingen', 'Ochsenfurt', 'Würzburg', 'Veitshöchheim', 'Karlstadt', 'Marktheidenfeld'], at: 'Würzburg' },
  // ---- the northern flank: a Blackhorse squadron rushed north to the Baltic and the Elbe ----
  { name: 'Lübeck Bay', date: '6 JANUARY 1987', theme: 'thaw', budK: 1.2, atgmCap: 3, exit: 'TO HAMBURG', navy: 'dd', relief: .35,
    brief: "The north is breaking, and a squadron of Blackhorse has been rushed up to hold it. The Warsaw Pact's Coastal Front, Poles and Soviets together, is driving along the Baltic shore for Lübeck and Hamburg. USS Caron is standing off Travemünde. Get a forward observer out there and her guns are yours.",
    coast: [[-40, 190], [160, 200], [340, 170], [520, 210], [700, 190], [900, 220], [1100, 195], [1320, 210]],
    R: [[[1320, 350], [1180, 360], [1040, 330], [900, 350], [760, 380], [620, 360], [480, 330], [340, 350], [200, 380], [-40, 370]],
      [[1320, 620], [1180, 600], [1040, 560], [900, 520], [760, 480], [620, 450], [480, 420], [340, 400], [200, 380], [-40, 370]]],
    names: ['Travemünde', 'Bad Schwartau', 'Timmendorfer Strand', 'Ratekau', 'Stockelsdorf', 'Lübeck'] },
  { name: 'Kiel Canal', date: '7 JANUARY 1987', theme: 'thaw', town: true, exit: 'TO HUSUM', riverW: 1.5, relief: .45, X: ['TO HUSUM', 'TO HEIDE'],
    brief: 'Rendsburg. The Kiel Canal cuts Schleswig-Holstein in two, and the motorway and the main railway to Denmark cross it here. Two bridges to hold, and nothing behind us but the North Sea.',
    R: [[[1320, 240], [1160, 260], [1000, 300], [860, 320], [720, 330], [560, 340], [420, 300], [280, 280], [140, 300], [-40, 290]],
      [[1320, 560], [1160, 540], [1000, 500], [860, 470], [720, 460], [560, 470], [420, 500], [280, 520], [140, 500], [-40, 510]]],
    river: [[470, -10], [500, 180], [560, 360], [600, 540], [630, 730]], names: ['Rendsburg', 'Büdelsdorf', 'Osterrönfeld', 'Schacht-Audorf', 'Westerrönfeld', 'Fockbek'] },
  { name: 'Eckernförde Bay', date: '7 JANUARY 1987', theme: 'thaw', forest: true, exit: 'TO SCHLESWIG', navy: 'dd', marines: .6, relief: .5,
    brief: 'They have landed naval infantry north of Kiel and are pushing inland round Eckernförde Bay. Caron is back on the gun line, and an amphibious group with Marines aboard is somewhere offshore.',
    coast: [[-40, 210], [200, 190], [400, 230], [600, 200], [800, 170], [1000, 200], [1200, 180], [1320, 200]],
    R: [[[1320, 360], [1160, 340], [1000, 370], [860, 400], [720, 380], [580, 360], [440, 390], [300, 420], [160, 400], [-40, 410]],
      [[1320, 640], [1180, 620], [1060, 580], [940, 520], [820, 450], [720, 380], [580, 360], [440, 390], [300, 420], [160, 400], [-40, 410]]],
    names: ['Eckernförde', 'Gettorf', 'Gammelby', 'Waabs', 'Damp', 'Barkelsby'] },
  { name: 'Hamburg Harbour', date: '7 JANUARY 1987', theme: 'thaw', town: true, exit: 'TO HARBURG', riverW: 2.6, relief: .4, boss: 1, bossTypes: ['bossCmd'],
    brief: 'The Elbe at Hamburg is the widest water between the Soviets and the Rhine. They are coming down through Altona and the docks for the bridges to Harburg, and a command group is coming with them. The next river is the Weser.',
    R: [[[1320, 150], [1160, 180], [1000, 230], [860, 300], [760, 380], [700, 470], [600, 560], [460, 620], [300, 660], [160, 700], [60, 760]],
      [[1100, -40], [1000, 60], [880, 120], [720, 180], [580, 260], [480, 360], [440, 460], [400, 560], [300, 660], [160, 700], [60, 760]]],
    river: [[-10, 420], [300, 400], [640, 430], [980, 400], [1290, 420]], names: ['Altona', 'St. Pauli', 'Wilhelmsburg', 'Veddel', 'Steinwerder', 'Finkenwerder'] },
  { name: 'Elbe Estuary', date: '8 JANUARY 1987', theme: 'thaw', budK: 1.1, waveK: { 15: .85 }, exit: 'TO BREMERHAVEN', navy: 'bb', marines: .75, riverW: 1.3, relief: .3, boss: 1, bossTypes: ['boss'],
    brief: "Cuxhaven, where the Elbe meets the North Sea. The Soviets want the estuary to close REFORGER's sea lanes. The battleship Iowa has come in close. Give her an observer and she will shake the ground.",
    coast: [[-40, 180], [180, 200], [380, 170], [560, 190], [760, 160], [960, 190], [1160, 170], [1320, 190]],
    R: [[[1320, 340], [1160, 330], [1000, 360], [860, 380], [720, 360], [580, 340], [440, 370], [300, 390], [160, 370], [-40, 380]],
      [[1320, 600], [1160, 580], [1000, 540], [860, 520], [720, 520], [580, 500], [440, 470], [300, 420], [160, 370], [-40, 380]]],
    river: [[640, 150], [660, 300], [620, 460], [650, 600], [630, 730]], names: ['Neuhaus', 'Belum', 'Cadenberge', 'Otterndorf', 'Altenbruch', 'Cuxhaven'], at: 'Cuxhaven' },
  { name: 'The Rhine Bridges', date: '8 JANUARY 1987', theme: 'thaw', town: true, exit: 'TO MAINZ', riverW: 2.4, boss: 3, bossTypes: ['bossSpot', 'boss', 'bossCmd'],
    brief: "Twelfth Night is past. The rest of the regiment is at Mainz, where the last Soviet reserves are racing for the Rhine bridges and REFORGER's armour is crossing the other way. Three Guards command groups. This ends here, one way or another.",
    A: [[1320, 140], [1180, 180], [1040, 160], [900, 240], [780, 360]], B: [[1320, 560], [1200, 600], [1060, 580], [920, 480], [780, 360]],
    D: [[1100, 760], [1020, 690], [900, 660], [780, 620], [660, 560], [600, 460]],
    C: [[780, 360], [680, 400], [600, 460], [500, 440], [400, 380], [280, 400], [140, 460], [-40, 440]], river: [[330, -10], [350, 200], [320, 380], [340, 560], [320, 730]],
    names: ['Rüsselsheim', 'Bischofsheim', 'Ginsheim', 'Kostheim', 'Kastel', 'Mainz'] },
];
// what each mission introduces (cumulative)
const UNLOCKS = [   // one mission each; roughly three new things at a time, friendly and Soviet mixed, so the campaign keeps unfolding
  /*  1 */ { towers: ['trench', 'ce'], maxLv: 2, abil: [], enemies: ['inf', 'brdm', 'bmp'], wx: ['clear', 'overcast'] },   // the border: riflemen and engineers, with OP Alpha's guns and air behind them
  /*  2 */ { towers: ['arty'], maxLv: 3, feat: ['claymore'], enemies: ['btr70'] },   // build 78: one new position a mission early on, not two
  /*  3 */ { towers: ['th'], abil: ['mines'], wx: ['rain'] },
  /*  4 */ { towers: ['aa'], abil: ['a10'], feat: ['f15'], enemies: ['hind'], wx: ['fog'] },
  /*  5 */ { branches: ['trenchA', 'trenchB', 'ceA', 'ceB'], maxLv: 4, abil: [], feat: ['abilUp', 'flank'], enemies: ['t72'] },
  /*  6 */ { branches: ['artyA', 'artyB'], abil: ['f111', 'sat'], feat: ['fow'], enemies: ['shilka'], wx: ['storm', 'night'] },
  /*  7 */ { branches: ['thA', 'thB'], abil: ['para'], enemies: ['vdv'] },
  /*  8 */ { branches: ['aaA', 'aaB'], maxLv: 5, abil: ['therm', 'apache'], feat: ['stingerCall', 'engineers'], enemies: ['eng', 't80'] },
  /*  9 */ { towers: ['dz'], abil: ['chinook'], feat: ['huey'], enemies: ['sa13'] },
  /* 10 */ { enemies: ['boss'], feat: ['hornet', 'sovArty'] },
  /* 11 */ { wx: ['snow', 'blizzard'], enemies: ['t64'], feat: ['stealth', 'sniper'] },
  /* 12 */ { feat: ['divert' /* mission 11 has one road */, 'nuke', 'sovAir'], enemies: ['grad'] },
  /* 13 */ { enemies: ['bossSpot', 'pt76'], feat: ['sadm', 'smoke'] },
  /* 14 */ { enemies: ['r145', 'svd'], feat: ['gazelle', 'arclight'] },
  /* 15 */ { enemies: ['bossCmd'], feat: ['fpf', 'sas'] },
  /* 16 */ { branches: ['trenchC'], enemies: ['hip'] },   // the heavy upgrades come one a mission from here (07zza_heavy.js)                 // and the M198 howitzer (HOW.from)
  /* 17 */ { branches: ['aaC'], enemies: ['sa8'] },                 // and the Mi-26 Halo (HALO.from)
  /* 18 */ { branches: ['thC'], enemies: ['at5', 'mtu'] },   // Göttingen: their engineers are at work on the river. The bridging tank is in 07zzl_mtu.js
  /* 19 */ { branches: ['ceC'], feat: ['kiowa'] },                                   // the C-141 airlift (C141.from)
  /* 20 */ { towers: ['ammo'], branches: ['artyC'], feat: ['frog', 'asat'] },           // and the Tu-95 Bear
  /* 21 */ { towers: ['rap'], enemies: ['bmd'], feat: ['lynx'] },   // Kassel: Soest, the Lynx's base, is just up the road (07zzc_lynx.js)
  /* 22 */ { towers: ['ffr'], enemies: ['stilet'], feat: ['spectre'] },   // the Soviet experimental units come one a mission from here (07zzj_xsov.js)
  /* 23 */ { enemies: ['v80'], feat: ['f104'] },                // Nuremberg: the FAC can get the last Luftwaffe Starfighters, from Memmingen just down the road
  /* 24 */ { towers: ['awr'], feat: ['ramx'] },                // the unidentified Soviet stealth fighter (07zz_ramx.js)
  /* 25 */ { enemies: ['t55ad', 'whiskey'], feat: ['navy'] },                   // the northern flank (and Scuds replace the FROGs)
  /* 26 */ { towers: ['cp'], enemies: ['tos'], feat: ['u206' /* first seen on mission 27, the next one with a coast */, 'backfire' /* 07zzp_backfire.js */] },
  /* 27 */ { enemies: ['lun', 'juliett'], feat: ['marines', 'hover'] },
  /* 28 */ { towers: ['farp'], feat: ['blackjack' /* one pass with one nuclear missile, in this mission only */] },
  /* 29 */ { enemies: ['osa'], feat: ['iowa', 'la'] },
  /* 30 */ {},
];
const LAST = 29;   // the final mission
const ABIL_ORDER = ['a10', 'f111', 'mines', 'para', 'sat', 'therm', 'apache', 'chinook'];
function unlockedAt(li) {
  const U = { towers: new Set(), branches: new Set(), abil: new Set(), feat: new Set(), enemies: new Set(), wx: new Set(), maxLv: 1 };
  for (let i = 0; i <= li; i++) { const u = UNLOCKS[i] || {}; for (const k of ['towers', 'branches', 'abil', 'feat', 'enemies', 'wx']) (u[k] || []).forEach(v => U[k].add(v)); if (u.maxLv) U.maxLv = u.maxLv; }
  return U;
}
function firstLevelWith(kind, v) { for (let i = 0; i < UNLOCKS.length; i++) if ((UNLOCKS[i][kind] || []).includes(v)) return i; return 99; }
/* 13 Dec (James: no mission too easy): m1, 6, 8, 9, 11, 12, 14, 15, 18, 21, 26 tougher, m8 and m14 less supply, so the weakest bot (skill 0.6) no longer keeps 16+ of 20 lives; see test/balance_table.py */
// 29 Dec: James wants players to win about 80% on Regular; they won 97%. Raised by 25 to 95 per cent, each mission by what 600 battles with test/person.js showed
// 30 Dec (James: "Run all these corrections"): missions 3 to 6 eased, because a newcomer who does only what the lessons teach won 1 of 32 tries there; at these settings about 6 in 10
const LVLHP = [2.15, .81, 1.2, .9, .9, .6, 1.94, 1.96, 2.64, 1.88, 2.36, 2.26, 2.28, 2.86, 2.28, 2.89, 2.59, 2.62, 2.43, 2.07, 1.44, 1.98, 1.61, 1.66, 2.34, 1.86, 2.63, 2.31, 2.37, 2.22];   // 18 Dec night soak (after sapper bridges and road switching went live): 1 1.8→1.72 (costly at 1.8, easy-and-costly at 1.65), 13 1.34→1.22, 21 .85→.8, 25 1.32→1.2, 29 1.6→1.48, 30 1.66→1.55 (all HARD: best bot under 75%).   // build 78: 7-10, 16, 19, 27. Build 123: m10 1.34→1.25, m25 1.43→1.32 (ChatGPT review), 29; build 101: 3 +8%, 9 +4%, 10 -6% (the 9 to 10 jump), 18 +4%, 19 +4%, 30 up (the bot held them without losses); 11, 12, 15, 17, 22, 26 down (losses), smoothing the 10-11 step
const LVLSUPPLY = [200, 290, 290, 270, 280, 310, 285, 250, 290, 290, 295, 300, 300, 300, 330, 320, 320, 330, 330, 400, 480, 400, 430, 400, 400, 420, 410, 430, 420, 375];
const LVLWAVES = [8, 7, 7, 8, 8, 9, 9, 10, 11, 12, 12, 12, 13, 13, 14, 13, 14, 14, 15, 14, 12, 15, 15, 16, 14, 15, 15, 15, 16, 16];
let LV = 9, UNL = null; // current level index and its unlocks
const has = (kind, v) => !UNL || UNL[kind].has(v);
const feat = f => !UNL || UNL.feat.has(f);
// ---------------------------------------------------------------------------
const FULDA_MAP = {
  A: [[1320, 120], [1180, 130], [1060, 175], [960, 250], [880, 345], [800, 390]], B: [[1320, 620], [1190, 610], [1070, 560], [960, 480], [870, 420], [800, 390]],
  C: [[800, 390], [700, 395], [620, 450], [560, 540], [470, 575], [360, 545], [290, 460], [300, 350], [370, 270], [330, 170], [220, 130], [-40, 135]],
  river: [[560, -10], [545, 150], [520, 300], [512, 450], [515, 560], [545, 730]],
  slots: [[1383, 362], [1363, 140], [1263, 735], [1136, 339], [1105, 629], [939, 417], [888, 653], [819, 474], [565, 640], [763, 806], [334, 711], [503, 461], [548, 255], [290, 289], [129, 269], [1525, 699], [394, 90], [268, 504], [502, 840], [1282, 534]],
  places: [['near Point Alpha', 1180, 130], ['at the southern crossing', 1180, 610], ['near Rasdorf', 1000, 440], ['near Mansbach', 780, 160], ['near Buttlar', 1110, 640], ['at the junction', 800, 390], ['near Hünfeld', 690, 455], ['at the Fulda bridge', 515, 557], ['near Eiterfeld', 260, 650], ['near Burghaun', 320, 300], ['near Hünhan', 150, 200], ['on the Frankfurt road', 90, 135]],
};
let PLACES = [], FOW_OPS = [];
// where each distinct exit road leaves the map: the last point of a route still on the map, nudged inside the edge
function exitPoints() {
  const out = [], L = LEVELS[LV];
  PATHS.forEach((P, i) => {
    let q = P.pts[P.pts.length - 1]; for (let k = P.pts.length - 1; k >= 0; k--) { const p = P.pts[k]; if (p[0] > 90 && p[0] < WW - 90 && p[1] > 60 && p[1] < WH - 60) { q = p; break; } }
    const x = clamp(q[0], 100, WW - 100), y = clamp(q[1], 70, WH - 70);
    if (!out.some(o => dist(o.x, o.y, x, y) < 120)) out.push({ x, y, end: P.pts[P.pts.length - 1], label: (L.X && L.X[i]) || L.exit, path: i });
  });
  return out;
}
function exitName(L) { const t = L.exit.replace(/^TO /, ''); return 'the road to ' + t.charAt(0) + t.slice(1).toLowerCase(); }
function genSlots(seed) {
  const rng = mulberry(seed), out = [], samples = [];
  for (const P of PATHS) for (let d = 0; d < P.len; d += 18) { const q = pathAt(P, d); if (q.x > 0 && q.x < WW && q.y > 0 && q.y < WH) samples.push([q.x, q.y]); }
  const cands = [];
  for (let y = 90; y < WH - 90; y += 12) for (let x = 100; x < WW - (MAP.igb ? 200 : MAP.border ? 120 : 100); x += 12) {
    const nr = nearestRoad(x, y); if (nr.d < 84 || nr.d > 112) continue;
    if (wetD(x, y) < 76) continue;
    let cov = 0; for (const s of samples) if (dist(s[0], s[1], x, y) < 210) cov++;
    cands.push({ x: x + rng() * 4, y: y + rng() * 4, cov });
  }
  cands.sort((a, b) => b.cov - a.cov);
  for (const c of cands) { if (out.length >= (WW > 1700 ? 25 : 18)) break; if (out.every(o => dist(o[0], o[1], c.x, c.y) >= 132)) out.push([Math.round(c.x), Math.round(c.y)]); }
  return out;
}
// later missions (11-15) are fought over a map 25% bigger in each direction
const BIGMAP = li => li >= 10 && !LEVELS[li].fulda;
function resizeWorld(k) {
  const ww = Math.round(1664 * k / 4) * 4, wh = Math.round(936 * k / 4) * 4;
  MS = 1.3 * k; ZOOM = 1;
  if (ww === WW && wh === WH) return;
  WW = ww; WH = wh; PW = WW / 2; PH = WH / 2;
  pbuf = mkCanvas(PW, PH); pc = pbuf.getContext('2d');
  if (FX.decal) FX.init();
  THERM.nz = null; THERM.buf = null;
  FOW.gw = Math.ceil(WW / FOW.C); FOW.gh = Math.ceil(WH / FOW.C); if (FOW.vis) FOW.init();
  if (WXV.cloudTex) buildWeatherTex();
  MM.img = null;
}
let MAPSEED = 0;
// nudge every interior road and river control point by a few dozen pixels; points shared between roads (the
// junction) move together, and anything on or beyond the map edge stays put so entries and exits still line up
function jitterMap(src, rng) {
  const J = new Map(), k = p => p[0] + ',' + p[1];
  const jit = p => { if (p[0] <= 20 || p[0] >= 1260 || p[1] <= 20 || p[1] >= 700) return p.slice(); if (!J.has(k(p))) J.set(k(p), [p[0] + (rng() - .5) * 40, p[1] + (rng() - .5) * 34]); return J.get(k(p)).slice(); };
  const out = Object.assign({}, src);
  for (const key of ['A', 'B', 'C', 'D', 'river']) if (src[key]) out[key] = src[key].map(jit);
  if (src.R) out.R = src.R.map(r => r.map(jit)); // routes share junction points exactly, so they move together
  // keep the shared junction point identical in the lists that reference it, so findIndex still matches
  return out;
}
function loadLevel(li, seed) {
  LV = li; UNL = unlockedAt(li); ENDLESS = false; DIFF.hpPerWave = .03;
  // every load of a mission is a little different: roads wander, woods and villages move, the slots and the
  // Soviet order of battle shift. Restarting keeps the same layout; going back to the mission list rolls a new one.
  MAPSEED = seed ?? Math.floor(Math.random() * 1e6); if (typeof UI !== 'undefined') UI.fromCode = false;
  const L = LEVELS[li], src0 = L.fulda ? FULDA_MAP : L, src = L.fulda ? src0 : jitterMap(src0, mulberry(MAPSEED));
  resizeWorld(BIGMAP(li) ? 1.25 : 1);
  MAP = { relief: L.relief ?? [.5, .45, .8, .55, 1, .6, .75, .55, .6, .7, 1.25, .9, .7, 1.05, .6, .8, 1.1, .9, .3, .85, .7, .6, .55, .5, .35, .45, .5, .4, .3, .6][LV] ?? .6, theme: L.theme, navy: L.navy || null, marines: L.marines || 0, border: !!L.border, igb: !!L.igb, exitLabel: L.exit, forest: !!L.forest, town: !!L.town, places: [] };
  const raw = src.R ? src.R.map(SC) : src.B ? [SC(src.A.concat(src.C.slice(1))), SC(src.B.concat(src.C.slice(1)))] : [SC(src.A)];
  if (src.D && !src.R) { const j = src.C.findIndex(p => p[0] === src.D[src.D.length - 1][0] && p[1] === src.D[src.D.length - 1][1]); raw.push(SC(src.D.concat(src.C.slice(j + 1)))); }
  PATHS = raw.map(mkPath); RIVERP = src.river ? mkPath(SC(src.river)) : null; RIVER_K = L.riverW || 1;
  COAST = src.coast ? buildCoast(SC(src.coast)) : null;
  // named places
  if (src.places) PLACES = src.places.map(p => [p[0], p[1] * MS, p[2] * MS]);
  else {
    PLACES = []; const P = PATHS[PATHS.length > 1 ? 0 : 0], names = L.names;
    const fr = [.12, .3, .46, .62, .78, .92];
    fr.forEach((f, i) => { const q = pathAt(P, P.len * f), s = i % 2 ? 1 : -1; PLACES.push(['near ' + names[i % names.length], clamp(q.x + q.nx * 130 * s, 60, WW - 80), clamp(q.y + q.ny * 130 * s, 60, WH - 60)]); });
    if (PATHS.length > 1) { const q = pathAt(PATHS[1], 260); PLACES.push(['on the southern road', q.x, q.y]); }
    if (src.B) PLACES.push(['at the junction', src.C[0][0] * MS, src.C[0][1] * MS]);
    if (RIVERP) {
      const brs = [];
      for (const P of (src.R ? PATHS : [PATHS[0]])) { let best = null; for (const p of P.pts) { const n = nearestOnPath(RIVERP, p[0], p[1]); if (!best || n.d < best.d) best = { d: n.d, x: p[0], y: p[1] }; } if (best.d < 30 && !brs.some(b => dist(b.x, b.y, best.x, best.y) < 90)) brs.push(best); }
      brs.sort((a, b) => a.y - b.y);
      brs.forEach((b, i) => PLACES.push([brs.length === 1 ? 'at the bridge' : `at the ${brs.length === 2 ? ['northern', 'southern'][i] : ['northern', 'central', 'southern'][i] || 'lower'} bridge`, b.x, b.y]));
    }
    const ex = PATHS[0].pts.find(p => p[0] < 140) || PATHS[0].pts[PATHS[0].pts.length - 1]; PLACES.push([`on ${exitName(L)}`, Math.max(80, ex[0]), ex[1]]);
  }
  if (COAST) for (const p of PLACES) if (coastD(p[1], p[2]) < 80) p[2] = coastY(p[1]) + 120;   // villages stand on the land, not in the sea
  MAP.places = PLACES.filter(p => p[0].startsWith('near'));
  if (!MAP.places.length) MAP.places = PLACES.slice(0, 3);
  SLOTS = src.slots ? src.slots.map(s => s.slice()) : genSlots(1000 + li * 77 + MAPSEED);
  // landmarks for scout reports
  const marks = [];
  if (L.border) marks.push({ name: 'wire', d: 70, lines: ['Lead elements are through the wire.', 'They have cut the border fence. Here they come.'] });
  else marks.push({ name: 'wire', d: 70, lines: ['Lead elements are on the map. Here they come.', 'Enemy column entering our sector.'] });
  const jn = PLACES.find(p => p[0] === 'at the junction'); if (jn) marks.push({ name: 'junction', pt: [jn[1], jn[2]], lines: PATHS.length === 2 ? ['They are at the junction. Both roads joining up.', 'Lead vehicles passing the junction.'] : ['Lead vehicles passing the junction.'] });
  const br = PLACES.find(p => p[0].includes('bridge')); if (br) marks.push({ name: 'bridge', pt: [br[1], br[2]], lines: ['They are on the bridge!', 'Enemy crossing the river!'] });
  const mid = pathAt(PATHS[0], PATHS[0].len * .68); marks.push({ name: 'mid', pt: [mid.x, mid.y], lines: [`Lead elements passing ${placeName(mid.x, mid.y).replace(/^(near|at|on) /, '')}.`, 'They are more than halfway through.'] });
  const ex2 = pathAt(PATHS[0], PATHS[0].len * .9); marks.push({ name: 'exit', pt: [ex2.x, ex2.y], cmd: true, lines: [`They are nearly on ${exitName(L)}! Stop them!`, 'Enemy approaching the exit road!'] });
  CHAT.marks = marks;
  // observation posts at each entry and the exit
  FOW_OPS = PATHS.map(P => { const q = P.pts.find(p => p[0] < WW - 40) || P.pts[0]; return [Math.min(q[0], WW - 120), q[1], 200]; });
  for (const e of exitPoints()) FOW_OPS.push([e.x, e.y, 200]);
  // waves and difficulty
  WAVES = L.fulda ? FULDA_WAVES : genWaves(li);
  const DM = DIFFS[PROGRESS.diff || 'regular'];
  DIFF.supply = Math.round(LVLSUPPLY[li] * DM.supply * (typeof NIGHT_LV !== 'undefined' && NIGHT_LV.includes(li) ? 1.1 : 1) / 5) * 5; /* night missions get a little more supply */ DIFF.hpLevel = LVLHP[li] * DM.hp;
  const wasW = WINTER; WINTER = L.theme === 'winter';
  if (wasW !== WINTER && SPR.inf) { buildSprites(); buildUI(); }
  buildTerrain(); BASE_PATHS = PATHS.length; genFlanks();
  if (typeof MM !== 'undefined') MM.img = null;
}
// ---------------------------------------------------------------------------
// wave generator: a threat budget that grows with mission and wave number
const THREAT_PTS = { eng: 2.4, inf: 1, brdm: 2.2, bmp: 4.6, t72: 9.5, t80: 13, shilka: 7.5, hind: 8.5, btr70: 3.6, t64: 11, pt76: 5.5, grad: 8, sa13: 7, sa8: 9, r145: 9, hip: 10 };
const SPACING = { eng: [1, 1.6], inf: [.55, 1.1], brdm: [1, 1.8], bmp: [1.8, 2.8], t72: [3, 4.5], t80: [3.5, 4.5], shilka: [5, 7], hind: [2.5, 4], btr70: [1.3, 2.1], t64: [3.2, 4.5], pt76: [2, 3], grad: [5, 8], sa13: [6, 9], sa8: [7, 10], r145: [8, 12], hip: [5, 8] };
function genWaves(li, Uo) {
  const rng = mulberry(4242 + li * 131 + MAPSEED), U = Uo || unlockedAt(li), n = LVLWAVES[li], np = (LEVELS[li].R ? LEVELS[li].R.length : LEVELS[li].D ? 3 : LEVELS[li].B ? 2 : 1);
  const types = Object.keys(THREAT_PTS).filter(t => U.enemies.has(t));
  const fresh = Uo ? [] : (UNLOCKS[li].enemies || []).filter(t => THREAT_PTS[t] && t !== 'inf');
  const scale = .42 + .068 * Math.min(li, 12.6);
  const waves = [];
  for (let w = 0; w < n; w++) {
    let budget = (12 + 8 * w + .3 * w * w) * scale * (LEVELS[li].budK || 1) * (w === n - 1 && LEVELS[li].lastK ? LEVELS[li].lastK : 1) * ((LEVELS[li].waveK || {})[w + 1] || 1);   /* waveK: soften one named wave (balance test, 3 Dec) */   // lastK: a gentler final wave where one spiked
    const groups = [];
    // the newest enemy type is introduced from the middle of the mission
    let pool = types.filter(t => (!fresh.includes(t) || w >= Math.floor(n * .35)) && (w >= 2 || THREAT_PTS[t] < 5));
    if (!pool.length) pool = ['inf'];
    const heavyBias = w / Math.max(1, n - 1);
    let t0 = 0;
    while (budget > 2 && groups.length < 6) {
      const weights = pool.map(t => { const p = THREAT_PTS[t]; let wt = p < 3 ? 1.6 - heavyBias : .5 + heavyBias * 1.2; if (fresh.includes(t)) wt += .6; if (t === 'hind' || t === 'shilka') wt *= .6; if (t === 'grad' || t === 'sa8' || t === 'sa13' || t === 'r145' || t === 'hip') wt *= .45; return Math.max(.1, wt); });
      let r = rng() * weights.reduce((a, b) => a + b, 0), type = pool[0];
      for (let i = 0; i < pool.length; i++) { if ((r -= weights[i]) < 0) { type = pool[i]; break; } }
      if (LEVELS[li].freshCap && fresh.includes(type) && groups.filter(g => g[1] === type).reduce((q, g) => q + g[2], 0) >= LEVELS[li].freshCap) { budget -= 2; continue; }   // a newly met enemy comes in small numbers at first
      const p = THREAT_PTS[type], share = groups.length === 0 ? .45 : .3 + rng() * .3;
      let count = Math.max(1, Math.round(Math.min(budget, budget * share + p) / p));
      const infNow = groups.filter(g => g[1] === 'inf').reduce((a, g) => a + g[2], 0); if (type === 'inf' && infNow >= 30) { budget -= 2; continue; }
      if (type === 'inf') count = Math.max(6, Math.min(count, 30 - infNow)); count = Math.min(count, type === 'inf' ? 24 : type === 'eng' ? 5 : type === 'hind' ? 2 + Math.floor(li / 3) : type === 'shilka' ? 1 + Math.floor(li / 5) : type === 'grad' || type === 'sa8' || type === 'r145' || type === 'hip' ? 1 + (li >= 16 ? 1 : 0) : type === 'sa13' ? 2 : type === 'at5' ? 2 + (li >= 22 ? 1 : 0) : type === 'pt76' || type === 't64' ? 6 : type === 'btr70' ? 8 : 12);
      const [s0, s1] = SPACING[type];
      groups.push([Math.round(t0), type, count, +(s0 + rng() * (s1 - s0)).toFixed(2), np > 1 ? Math.floor(rng() * np) : 0]);
      budget -= count * p; t0 += 3 + rng() * 9;
    }
    if (U.enemies.has('bmd') && w >= 3 && rng() < .3) groups.push([Math.round(10 + rng() * 12), 'bmd', 2 + (li >= 24 ? 1 : 0), 0, np > 1 ? Math.floor(rng() * np) : 0]);
    if (U.enemies.has('vdv') && w >= 3 && rng() < .4) groups.push([Math.round(8 + rng() * 12), 'vdv', 6 + Math.floor(rng() * 4 + li / 4), 0, np > 1 ? Math.floor(rng() * np) : 0]);
    if (w === n - 1 && LEVELS[li].boss) { const bt = LEVELS[li].bossTypes || Array(LEVELS[li].boss).fill('boss'); bt.forEach((t, b) => groups.push([10 + b * 30, t, 1, 1, np > 1 ? b % np : 0])); }
    groups.sort((a, b) => a[0] - b[0]);
    waves.push(groups);
  }
  /* the final wave is a climax, not a cliff (build 118): boss included, it may be at most 1.4x the HP of the
     three waves before it; the biggest groups are trimmed first, never below half. Before this it ran 1.5-2x and caused most collapses */
  if (waves.length >= 4) {
    const hpOf = g => g.reduce((a, x) => a + (EDEF[x[1]] ? EDEF[x[1]].hp * x[2] : 0), 0), L = waves[waves.length - 1];
    const ref = waves.slice(-4, -1).reduce((a, g) => a + hpOf(g), 0) / 3 * 1.4, floor = new Map(L.map(x => [x, Math.ceil(x[2] / 2)]));   // the boss counts, but the escort keeps at least half
    for (let k = 0; k < 60 && hpOf(L) > ref; k++) { const g = L.filter(x => EDEF[x[1]] && !EDEF[x[1]].boss && x[2] > floor.get(x)).sort((a, b) => EDEF[b[1]].hp * b[2] - EDEF[a[1]].hp * a[2])[0]; if (!g) break; g[2]--; }
  }
  return waves;
}
// ---------------------------------------------------------------------------
// saved campaign progress
const SAVE_KEY = 'fuldagap85_campaign';
const DIFFS = { recruit: { name: 'Recruit', hp: .7, supply: 1.15, desc: 'Weaker enemies, more supply' }, regular: { name: 'Regular', hp: 1, supply: 1, desc: 'As intended' }, veteran: { name: 'Veteran', hp: 1.2, supply: .9, desc: 'Tougher enemies, less supply' } };
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const csNew = () => ({ played: 0, won: 0, lost: 0, kills: 0, killsBy: {}, killsW: {}, built: {}, abil: {}, combos: 0, comboKills: 0, best: null, livesLost: 0, secs: 0, nukes: 0, fav: [], missions: {} });
const SAVE_POS = ['trench', 'arty', 'aa', 'th', 'ce', 'dz', 'ammo', 'rap', 'ffr', 'awr', 'cp', 'farp'];   /* positions a save may name (TDEF is not loaded yet here) */
/* keep what is sound in a save and drop only what is damaged: one bad entry used to blank the report, the roster or the high scores */
function cleanProgress(p) {
  if (!isObj(p) || !Array.isArray(p.stars)) p = { stars: Array(20).fill(0), all: false, diff: 'regular' };
  p.stars = p.stars.map(v => clamp(+v || 0, 0, 3)); if (!Object.hasOwn(DIFFS, p.diff)) p.diff = 'regular';
  const keep = (o, ok) => Object.fromEntries(Object.entries(isObj(o) ? o : {}).filter(([k, v]) => ok(v, k))), num = v => Number.isFinite(v);
  p.medals = keep(p.medals, v => !!v); p.lessons = keep(p.lessons, v => v === true || v === 'owed'); p.read = keep(p.read, v => v === true); p.unread = num(p.unread) ? p.unread : 0;
  p.roster = keep(p.roster, (R, k) => isObj(R) && num(R.kills) && typeof R.cmdr === 'string' && /^[a-z]+\d+$/.test(k) && SAVE_POS.includes(k.replace(/\d+$/, '')));
  p.endless = (Array.isArray(p.endless) ? p.endless : []).filter(s => isObj(s) && num(s.score) && num(s.waves) && num(s.kills));
  if (!isObj(p.cs)) delete p.cs;
  else {
    const C = p.cs, D = csNew();
    for (const k in D) if (typeof D[k] === 'number' && !num(C[k])) C[k] = 0;
    for (const k of ['killsBy', 'killsW', 'built', 'abil']) C[k] = keep(C[k], num);
    for (const k of ['dmgW', 'dmgBy', 'calls']) if (C[k] !== undefined) C[k] = keep(C[k], num);
    for (const k of ['dmg', 'dmgN']) if (C[k] !== undefined && !num(C[k])) delete C[k];
    C.built = keep(C.built, (v, k) => SAVE_POS.includes(k)); C.missions = keep(C.missions, isObj); if (!isObj(C.best) || !num(C.best.n)) C.best = null;
    C.fav = (Array.isArray(C.fav) ? C.fav : []).filter(f => isObj(f) && num(f.kills)); if (C.favD !== undefined) C.favD = (Array.isArray(C.favD) ? C.favD : []).filter(f => isObj(f) && num(f.dealt));
  }
  return p;
}
let SAVE_SEEN = null;   /* the save as this tab last read or wrote it: anything else in the store came from another tab */
function loadProgress() { try { const t = localStorage.getItem(SAVE_KEY), s = JSON.parse(t || '{}'); SAVE_SEEN = t; return cleanProgress(Object.assign({ stars: Array(20).fill(0), all: false, diff: 'regular' }, s)); } catch (e) { return cleanProgress(null); } }
/* two tabs: take the better of each result, so neither wipes what the other won. The settings stay as this tab has them. */
function mergeProgress(p, text) {
  let q; try { q = JSON.parse(text); } catch (e) { return; } if (!isObj(q) || !Array.isArray(q.stars) || !q.v30) return; q = cleanProgress(q);   /* only a save from this version: an older one numbers its missions differently */
  q.stars.forEach((s, i) => { if (s > (p.stars[i] || 0)) p.stars[i] = s; });
  p.medals = Object.assign({}, q.medals, p.medals); p.roster = p.roster || {}; for (const k in q.roster) if (!p.roster[k] || q.roster[k].kills > p.roster[k].kills) p.roster[k] = q.roster[k];
  const key = s => [s.score, s.waves, s.kills, s.date, s.diff].join(), have = new Set((p.endless || []).map(key)); p.endless = (p.endless || []).concat(q.endless.filter(s => !have.has(key(s)))).sort((a, b) => b.score - a.score).slice(0, 5);
  if (q.cs && (!p.cs || q.cs.played > p.cs.played)) p.cs = q.cs;
  { const a = p.unread || 0, b = q.unread || 0; p.read = a === b ? Object.assign({}, q.read, p.read) : a > b ? p.read || {} : q.read; p.unread = Math.max(a, b); }   /* started afresh in one tab: the other's list is out of date */
  if (q.paraSt) p.paraSt = true; { const l = Object.assign({}, q.lessons, p.lessons); for (const k in l) if ((q.lessons || {})[k] === true) l[k] = true; p.lessons = l; }   /* done in either tab is done */
}
let SAVE_BAD = false;   /* private browsing or full storage: the mission list says so */
function saveProgress(p) { try { const now = localStorage.getItem(SAVE_KEY); if (now && now !== SAVE_SEEN) mergeProgress(p, now); const t = JSON.stringify(p); localStorage.setItem(SAVE_KEY, t); SAVE_SEEN = t; SAVE_BAD = false; } catch (e) { SAVE_BAD = true; } }
let PROGRESS = loadProgress();
{ const n0 = PROGRESS.stars.length;
  while (PROGRESS.stars.length < LEVELS.length) PROGRESS.stars.push(0);   // older saves had fifteen or twenty missions
  if (!PROGRESS.v25) { if (n0 === 20) { PROGRESS.stars[LAST] = PROGRESS.stars[19]; PROGRESS.stars[19] = 0; } PROGRESS.v25 = true; saveProgress(PROGRESS); }
  if (!PROGRESS.v30) { if (n0 === 25) { PROGRESS.stars[LAST] = PROGRESS.stars[24]; PROGRESS.stars[24] = 0; } PROGRESS.v30 = true; saveProgress(PROGRESS); } } // the Rhine moved from 20 to 25, then to 30
window.addEventListener('storage', e => { if (e.key === SAVE_KEY && e.newValue) mergeProgress(PROGRESS, e.newValue); });   /* won in another tab: open the next mission here too */
const levelOpen = i => i === 0 || PROGRESS.all || PROGRESS.stars[i - 1] > 0;
