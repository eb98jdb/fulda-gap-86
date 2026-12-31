#!/usr/bin/env python3
"""Build src/05g_sfxdata.js: the recorded sound effects, cut from free recordings on Freesound.

Every source is CC0 or CC BY (credits in THIRD_PARTY_LICENSES.txt and on the credits screen, 09e_about.js).
The tool downloads Freesound's high-quality previews once into a cache (default /tmp/sfx/dl), cuts the
pieces listed in CLIPS, filters and levels them, turns the beds into seamless loops, encodes each as a
small mono MP3 and writes them, base64, into one JS file that build.sh puts in both versions of the game.

  python3 tools/sfx/build_sfx.py [cache_dir]          (needs ffmpeg with libmp3lame, numpy)
  python3 tools/sfx/build_sfx.py cache_dir gen pump   (makes only these clips; every other one is kept as it is in the file)
"""
import base64, json, os, subprocess, sys, urllib.request
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CACHE = sys.argv[1] if len(sys.argv) > 1 else '/tmp/sfx/dl'
SR, KBPS = 24000, 40

# freesound id -> (preview path, author, title, licence); other sources: a string key -> (file URL, author, title, licence, page URL)
SOURCES = {
    486018: ('486/486018_2524442', 'craigsmith', 'R12-02-Large Explosions.wav', 'CC0'),
    100773: ('100/100773_1386366', 'CGEffex', 'Impact Explosion.wav', 'CC BY 4.0'),
    459973: ('459/459973_6253486', 'florianreichelt', 'Huge Explosion', 'CC0'),
    66643: ('66/66643_634166', 'Benboncan', 'Chinook High.wav', 'CC BY 4.0'),
    254213: ('254/254213_4415905', 'YleArkisto', 'Old tractor running on the field, Zetor, a 1957 model', 'CC BY 4.0'),
    627335: ('627/627335_2061858', 'Garuda1982', 'rooster crows in the village', 'CC0'),
    205839: ('205/205839_3848664', 'dendolder', 'Passing Locomotive with freight cars Amsterdam Centraal Station', 'CC0'),
    267927: ('267/267927_5071238', 'Hazmattproductions', 'Freight train passing.wav', 'CC BY 3.0'),
    714978: ('714/714978_1661766', 'felix.blume', 'Freight train passing in desert with horn and slight wind', 'CC0'),
    # 28 Dec: the five support units (07zze_support.js)
    169940: ('169/169940_74558', 'JeffWojo', 'Generator StartUp, Run, Shutdown.wav', 'CC0'),
    435730: ('435/435730_2328828', 'scivirus', 'motor noise.wav', 'CC0'),
    519027: ('519/519027_2247456', 'Kinoton', 'Industrial Conveyor Belt', 'CC0'),
    386698: ('386/386698_5798760', 'tommy_mooney', 'ammo box opening.wav', 'CC0'),
    697573: ('697/697573_4877546', 'JakLocke', 'Opening metal box', 'CC BY 4.0'),
    438135: ('438/438135_2524442', 'craigsmith', 'G16-11-Police Teletype and Ambience.wav', 'CC0'),
    340890: ('340/340890_843915', 'Filmscore', 'Old Gas Pump', 'CC0'),
    693866: ('693/693866_9395330', 'Fission9', 'Helicopter Landing and Idle', 'CC0'),
    244926: ('244/244926_3983630', 'hnhnh', 'fire-whoosh.wav', 'CC0'),
    # 28 Dec: the ten additions from the 28 Dec sound review
    205582: ('205/205582_71257', 'qubodup', 'A-10.ogg', 'CC0'),
    350574: ('350/350574_1181971', 'ycbcr', 'Low passing aeroplane, An-2R (HA-MEN), a bit farther', 'CC BY 4.0'),
    368666: ('368/368666_1198', 'nicStage', 'chieftanRunCrush2.wav', 'CC BY 4.0'),
    368667: ('368/368667_1198', 'nicStage', 'chieftanRunCrush1.wav', 'CC BY 4.0'),
    438520: ('438/438520_2524442', 'craigsmith', 'G33-14-Shell whine and Explosion.wav', 'CC0'),
    437929: ('437/437929_2524442', 'craigsmith', 'G11-22_B-52 Ejection Seat.wav', 'CC0'),
    72853: ('72/72853_634166', 'Benboncan', 'Parachute.wav', 'CC BY 4.0'),
    265459: ('265/265459_4900575', 'GowlerMusic', 'Atomic Explosion and Sub Rumble.wav', 'CC BY 4.0'),
    349871: ('349/349871_5458968', 'editoredr401', 'ED-R 401 MVPA NE 6-7-16 Tornado Tieffluguebungen', 'CC0'),
    384361: ('384/384361_984733', 'Ali_6868', 'Digging a Hole and Shovelling Soil/Dirt', 'CC0'),
    854511: ('854/854511_71257', 'qubodup', 'Mine Clearing Line Charge Launch', 'CC0'),
    # 30 Dec: the Soviet experimental units and the M203
    854476: ('854/854476_71257', 'qubodup', 'M142 HIMARS Rocket Launch 8', 'CC0'),
    675760: ('675/675760_2524442', 'craigsmith', 'S16-18 Tesla coil sparking and humming.wav', 'CC0'),
    # 30 Dec: the Lun ekranoplan (07zzk_lun.js)
    561303: ('561/561303_11174295', 'Drummered64', '(1989) Slovakia Government_Tupolev Tu-154M_OM-BYO_PRG06_26-05-2014.wav', 'CC0'),
    162380: ('162/162380_71257', 'qubodup', 'Tomahawk Missile Rocket Launch 1', 'CC0'),
    239918: ('239/239918_985466', 'Sclolex', 'C130TurboPropFlyBy.wav', 'CC0'),   # 30 Dec: propeller aircraft (05u_truefx.js)
    # 30 Dec: submarines (07zzm_subs.js, 07zzn_whiskey.js)
    883529: ('883/883529_19512113', 'Qvantor', 'Sonar Ping and Echo', 'CC0'),
    438713: ('438/438713_2524442', 'craigsmith', 'Submarine Depth Charge', 'CC0'),
    35531: ('35/35531_35187', 'jobro', 'Torpedo launch', 'CC BY 3.0'),
    398808: ('398/398808_5121236', 'InspectorJ', 'Bubbling, Large, A.wav', 'CC BY 4.0'),
    500008: ('500/500008_401348', 'phonoflora', 'liner gangplank groaning.WAV', 'CC0'),
    162402: ('162/162402_71257', 'qubodup', 'M203 Grenade Launcher 1', 'CC0'),
    163458: ('163/163458_2263027', 'LeMudCrab', 'Grenade Launcher', 'CC0'),
    546806: ('546/546806_9250976', 'Nox_Sound', 'Vehicle_Helicopter_Flyby_Close_Stereo.wav', 'CC0'),
    156906: ('156/156906_981371', 'Rmutt', 'UH-1 helicopter.wav', 'CC0'),
    157722: ('157/157722_2051721', 'OroborosNZ', 'UH-1 "Huey" Iroquois Helicopter', 'CC BY 4.0'),
    847112: ('847/847112_14079354', 'TSP-Talk', 'Aircraft Flyover (Likely Helicopter) with Rural Ambience - Altenthann', 'CC0'),
    847113: ('847/847113_14079354', 'TSP-Talk', 'Heavy Aircraft Pass-By - High-Resolution Rural Snippet', 'CC0'),
    347795: ('347/347795_847303', 'Headphaze', 'Fighter Jet Aircraft Fly by (synthesised)', 'CC0'),
    329800: ('329/329800_1204841', 'greatmganga', 't26_moving_01.wav', 'CC0'),
    161882: ('161/161882_2826383', 'JoniHeinonen', 'WAR-LEOPARD, TANK-ENGINE, THROTTLES-Leopard 2A4 engine, throttle-0002.wav', 'CC BY 3.0'),
    568003: ('568/568003_12768240', 'Baelphazoar', 'Tank crew gunnery exercise audio.wav', 'CC BY 4.0'),
    675604: ('675/675604_2524442', 'craigsmith', 'S20-26 Various groups of machine guns medium distance.wav', 'CC0'),
    675613: ('675/675613_2524442', 'craigsmith', 'S20-12 Distant cannon fire.wav', 'CC0'),
    170991: ('170/170991_2475499', 'bendodge', 'Incoming Artillery.wav', 'CC BY 3.0'),
    353712: ('353/353712_5106192', 'DRFX', 'Radio Going in and Out then a Cut at the End', 'CC0'),
    324576: ('324/324576_3897079', 'dcf77', 'HLS273 Sirene Signal: Warnung', 'CC BY 4.0'),
    # weapons (second batch, 21 Dec). qubodup's are cut from US government videos (public domain), marked CC0
    189344: ('189/189344_71257', 'qubodup', 'Tanks Shooting.flac', 'CC0'),
    239135: ('239/239135_71257', 'qubodup', 'Tank Shots', 'CC0'),
    182822: ('182/182822_71257', 'qubodup', 'Artillery Shots.flac', 'CC0'),
    184365: ('184/184365_71257', 'qubodup', 'K-55 Artillery.flac', 'CC0'),
    239137: ('239/239137_71257', 'qubodup', 'Artillery Gunfire', 'CC0'),
    702245: ('702/702245_14083205', 'InMotionAudio', 'GUNArtl_69thFieldArtilleryGun01_InMotionAudio_FREESampleSunday.wav', 'CC0'),
    182794: ('182/182794_71257', 'qubodup', 'Rocket Launch.flac', 'CC0'),
    184274: ('184/184274_71257', 'qubodup', 'Launching Anti-Tank Missiles.flac', 'CC0'),
    249298: ('249/249298_181941', 'klangfabrik', 'rpg launcher  three shots.wav', 'CC0'),
    854186: ('854/854186_71257', 'qubodup', 'Autocannon Three Shot Burst', 'CC0'),
    249146: ('249/249146_181941', 'klangfabrik', '50 CAL Machine Gun.wav', 'CC0'),
    538302: ('538/538302_6209324', 'FranklinRook1984', 'Authentic M60 Firing.mp3', 'CC0'),
    238916: ('238/238916_71257', 'qubodup', 'Rifle Shooting', 'CC0'),
    675944: ('675/675944_2524442', 'craigsmith', 'S20-47 50 cal Browning machine gun bullet impacts.wav', 'CC0'),
    318964: ('318/318964_5421667', 'GryffDavid', 'Bouncing Shell Casings (Various Sizes)', 'CC0'),
    64647: ('64/64647_649468', 'juskiddink', 'Military exercise.wav', 'CC BY 4.0'),
    # ----- animals and birds (all CC0) -----
    163727: ('163/163727_1661766', 'felix.blume', 'Cow mooing in south of France (Limousin)', 'CC0'),
    177253: ('177/177253_276010', 'JosephSardin', 'Cow moos', 'CC0'),
    210511: ('210/210511_770707', 'Yuval', 'sheep bleat outdoors', 'CC0'),
    149024: ('149/149024_2581089', 'foxen10', 'Horse_Whinny.wav', 'CC0'),
    257858: ('257/257858_257367', 'tompallant', 'Pig_Grunts_Snorts_Breathing_Hackney_City_Farm.wav', 'CC0'),
    346961: ('346/346961_2367065', 'evsecrets', 'Chickens clucking and rooster with cockadoodledoo.wav', 'CC0'),
    316920: ('316/316920_4921277', 'Rudmer_Rotteveel', 'Chicken Single Alarm Call', 'CC0'),
    425488: ('425/425488_2291325', 'EpicWizard', 'Geese Fly Overhead - Sweden', 'CC0'),
    423346: ('423/423346_2247456', 'Kinoton', 'Canada Geese Honks', 'CC0'),
    616827: ('616/616827_97550', 'TRP', 'Ducks, mostly Mallard, High Park, Toronto (2012).wav', 'CC0'),
    792532: ('792/792532_15895934', 'TheKingOfGeeks360', 'Waterfowl - Mallard Drake Quack, Close Perspective', 'CC0'),
    386768: ('386/386768_5768130', 'ken788', 'Crows.wav', 'CC0'),
    361470: ('361/361470_6512973', 'Jofae', 'Crow Caw', 'CC0'),
    616623: ('616/616623_97550', 'TRP', '121003 Pigeon flock fly away, wing flaps, Toronto.wav', 'CC0'),
    528250: ('528/528250_1147184', 'csaszi', 'pigeons_fly away_ wing flaps_CsG', 'CC0'),
    203593: ('203/203593_548893', 'raoul_slayer', 'barkingroedeer.wav', 'CC0'),
    612995: ('612/612995_1661766', 'felix.blume', 'Wild boars', 'CC0'),
    425241: ('425/425241_2061858', 'Garuda1982', 'wild boar squeak field recording', 'CC0'),
    648430: ('648/648430_11519060', 'bruno.auzet', 'Two buzzards in a windy forest.wav', 'CC0'),
    194678: ('194/194678_2824510', 'Jaturo', 'a buzzard call', 'CC0'),
    725214: ('725/725214_14889307', 'Sacha.Julien', 'Blackbird Song Solo Dawn Chorus South of France', 'CC0'),
    725054: ('725/725054_14889307', 'Sacha.Julien', 'Maeiran Chaffinch Solo, Short and Good', 'CC0'),
    853566: ('853/853566_17756109', 'hoshisato', 'Nightingale Singing', 'CC0'),
    522299: ('522/522299_9084007', 'Defelozedd94', 'Crickets At Night - Raw sound', 'CC0'),
    462462: ('462/462462_2752236', 'Soojay', 'Seagulls / gaviotas clean wildtrack.WAV', 'CC0'),
    688869: ('688/688869_6903350', 'Elanor1995', 'Tawny owl.wav', 'CC0'),
    440865: ('440/440865_1751509', 'v23', 'Angry big dog barking - Far [d15].wav', 'CC0'),
    # ----- picked by James from the second search (21 Dec): US government video (DVIDS, public domain) and Wikimedia Commons -----
    349454: ('349/349454_1050391', 'kvgarlic', 'LightRainDistantThunderJuly5th2016.WAV', 'CC0'),
    485076: ('485/485076_5121236', 'InspectorJ', 'Heartbeat, Regular, Single, 01-01, LOOP.wav', 'CC BY 4.0'),
    'dvids462336': ('https://d34w7g4gy10iej.cloudfront.net/video/1605/DOD_103286688/DOD_103286688-1024x576-1769k.mp4', 'Jesse Monford, Defense Media Activity - Navy Production',
                    'Phalanx Close-In Weapons System (CIWS)', 'Public domain (US government work)', 'https://www.dvidshub.net/video/462336/phalanx-close-weapons-system-ciws'),
    'dvids192312': ('https://d34w7g4gy10iej.cloudfront.net/video/1212/DOD_100658488/DOD_100658488-720x406-800k.mp4', 'Sgt. Ned Johnson, 1st Marine Division',
                    'Sailors Support Marine Beach Landing with LCACs', 'Public domain (US government work)', 'https://www.dvidshub.net/video/192312/sailors-support-marine-beach-landing-with-lcacs'),
    'wm-foghorn': ('https://upload.wikimedia.org/wikipedia/commons/1/14/Original_foghorn_at_East_Brother_Island_Lighthouse.ogg', 'Elwood P. Dowd',
                   'Original foghorn at East Brother Island Lighthouse', 'CC0', 'https://commons.wikimedia.org/wiki/File:Original_foghorn_at_East_Brother_Island_Lighthouse.ogg'),
    'wm-bells': ('https://upload.wikimedia.org/wikipedia/commons/3/36/Church_bells_-_Leverkusen%2C_2007.oga', 'natalie (PDSounds)',
                 'Church bells - Leverkusen, 2007', 'Public domain', 'https://commons.wikimedia.org/wiki/File:Church_bells_-_Leverkusen,_2007.oga'),
    'wm-press': ('https://upload.wikimedia.org/wikipedia/commons/d/dd/WWS_PrintingmachineGrafopress.ogg', 'Work With Sounds / Museum of Municipal Engineering',
                 'WWS PrintingmachineGrafopress', 'CC BY 4.0', 'https://commons.wikimedia.org/wiki/File:WWS_PrintingmachineGrafopress.ogg'),
    # ----- picked by James from the overnight search (21 Dec) -----
    164939: ('164/164939_2986493', 'Hssmusic', 'car burning.wav', 'CC BY 4.0'),
    563765: ('563/563765_6253486', 'florianreichelt', 'Fire Auto - car on fire', 'CC0'),
    651328: ('651/651328_14128260', 'iliyabylich04', 'Firecracker - Multiple String.wav', 'CC0'),
    184750: ('184/184750_71257', 'qubodup', 'AK-47', 'CC0'),
    405086: ('405/405086_612689', 'kyles', 'truck large diesel or military tank APC armored personnel carrier accelerate big rev and pull away (Saravena, Colombia 2016)', 'CC0'),
    162365: ('162/162365_71257', 'qubodup', 'Navy Battleship Soundscape: Turret Gunshots', 'CC0'),
    487142: ('487/487142_2524442', 'craigsmith', 'R29-04-Crashing Collapse of Wood Building.wav', 'CC0'),
    712918: ('712/712918_15139380', 'greyfeather', 'building collapse / demolition', 'CC0'),
    77086: ('77/77086_634166', 'Benboncan', 'Bricks Falling 2.wav', 'CC BY 4.0'),
    854481: ('854/854481_71257', 'qubodup', 'Mortar Shell Loading Slide 3', 'CC0'),
    162153: ('162/162153_1212810', 'beerbelly38', 'lee enfield open+close breech slow.wav', 'CC BY 4.0'),
    559459: ('559/559459_2679905', 'mshahen', 'Footsteps or Walking in Hard Crunchy Snow', 'CC0'),
    175939: ('175/175939_964357', '32cheeseman32', 'Snow crunch on grass', 'CC BY 4.0'),
    146932: ('146/146932_1274078', 'crashoverride6', 'Wind Gust', 'CC0'),
    117513: ('117/117513_181941', 'klangfabrik', 'winter wind 01c.aiff', 'CC0'),
    578524: ('578/578524_5487341', 'SamsterBirdies', 'Calm ocean waves', 'CC0'),
    569543: ('569/569543_12816528', 'bmacphail', 'Many Frogs at Night in Marsh.wav', 'CC0'),
    503206: ('503/503206_2977885', 'Danjocross', 'Lilipads and frogs at night.wav', 'CC0'),
    760245: ('760/760245_16236894', 'LukaCafuka', 'Walkie-talkie end of transmission', 'CC0'),
    524205: ('524/524205_9561949', 'JovianSounds', 'Radio Sign Off / Squelch', 'CC0'),
    47646: ('47/47646_545448', 'ReadeOnly', 'End radio transmission', 'CC0'),
    'wm-klaxon': ('https://upload.wikimedia.org/wikipedia/commons/8/83/WWII_submarine_dive_klaxon.ogg', 'United States Navy',
                  'WWII submarine dive klaxon', 'Public domain (US government work)', 'https://commons.wikimedia.org/wiki/File:WWII_submarine_dive_klaxon.ogg'),
    # ----- the two Tupolev bombers (30 Dec) -----
    'dvids543037': ('https://d34w7g4gy10iej.cloudfront.net/video/1708/DOD_104705911/DOD_104705911-1024x576-1769k.mp4', 'Senior Airman Timothy Kirchner, Secretary of the Air Force Public Affairs',
                    'B-1B Lancer take off 1', 'Public domain (US government work)', 'https://www.dvidshub.net/video/543037/b-1b-lancer-take-off-1'),
    'dvids543020': ('https://d34w7g4gy10iej.cloudfront.net/video/1708/DOD_104705873/DOD_104705873-1024x576-1769k.mp4', 'Senior Airman Timothy Kirchner, Secretary of the Air Force Public Affairs',
                    'B-1B Lancer flight 1', 'Public domain (US government work)', 'https://www.dvidshub.net/video/543020/b-1b-lancer-flight-1'),
    'dvids139056': ('https://d34w7g4gy10iej.cloudfront.net/video/1203/DOD_100338867/DOD_100338867-720x406-800k.mp4', 'Sgt. 1st Class Eric Pahon, 82nd Combat Aviation Brigade',
                    'OH-58 Kiowa Warriors (Long)', 'Public domain (US government work)', 'https://www.dvidshub.net/video/139056/oh-58-kiowa-warriors-long'),
    'dvids641639': ('https://d34w7g4gy10iej.cloudfront.net/video/1811/DOD_106229111/DOD_106229111-1024x576-1769k.mp4', 'Petty Officer 1st Class Nikita Custer, US Navy',
                    'USS Nitze (DDG 94) Conducts Mark 45 5-inch Gun PACFIRE', 'Public domain (US government work)', 'https://www.dvidshub.net/video/641639/uss-nitze-ddg-94-conducts-mark-45-5-inch-gun-pacfire'),
    182050: ('182/182050_71257', 'qubodup', 'Sonic Boom', 'CC0'),
}

# name: source id, [(start, length), ...] joined in order, loop length (beds) or None, band (hp, lp), level
#   level: 'rms' dB for beds, 'peak' dB for one-shots
CLIPS = {
    'rotN':    dict(src=156906, cut=[(70.0, 5.4)], loop=5.0, band=(45, 6000), rms=-20),     # NATO rotors (Huey, Black Hawk ...)
    'rotS':    dict(src=157722, cut=[(68.0, 5.4)], loop=5.0, band=(40, 6000), rms=-20),     # Soviet rotors, played lower and slower
    'track':   dict(src=329800, cut=[(3.0, 6.4)], loop=6.0, band=(40, 7000), rms=-20),      # tracks squealing and clanking
    'diesel':  dict(src=161882, cut=[(14.0, 5.4)], loop=5.0, band=(30, 4000), rms=-20),     # tank diesel under the tracks
    'turbine': dict(src=568003, cut=[(46.0, 5.4)], loop=5.0, band=(60, 9000), rms=-20),     # Abrams gas turbine at idle
    'radio':   dict(src=353712, cut=[(0.0, 6.7)], band=(250, 4500), peak=-1),               # breaks and drop-outs
    'mg':      dict(src=675604, cut=[(2.0, 14.0)], band=(80, 7000), peak=-1),               # distant machine guns
    'cannon':  dict(src=675613, cut=[(3.0, 24.0)], band=(30, 6000), peak=-1, hits=True),    # distant guns
    'whistle': dict(src=170991, cut=[(1.5, 1.24)], band=(60, 6000), peak=-1),               # incoming shell, ends at impact
    'jetF':    dict(src=347795, cut=[(14.5, 14.0)], band=(40, 9000), peak=-1),              # fast jet pass, loudest at 7 s
    'jetT':    dict(src=847113, cut=[(58.0, 24.0)], band=(30, 2600), peak=-1),              # heavy aircraft pass, loudest at 12 s (birds filtered out)
    'heliFar': dict(src=847112, cut=[(116.0, 24.0)], band=(30, 2600), peak=-1),             # a helicopter going over a village, loudest at 16 s
    'siren':   dict(src=324576, cut=[(56.5, 6.0), (119.0, 9.0)], band=(80, 6000), peak=-1),  # civil defence siren: wind-up, steady, run-down
    # ----- weapons: 'shots' are separate firings, each levelled and laid end to end (hits = where each starts);
    #       'rounds' is a stretch of automatic fire whose single rounds are found by onset (hits) -----
    'tank':    dict(shots=[(189344, t, 1.6) for t in (0.16, 3.83, 8.43, 11.44, 14.70, 21.35, 28.62)] + [(239135, 3.49, 1.6), (239135, 8.60, 1.6)], band=(30, 9000), peak=-1),
    'arty':    dict(shots=[(182822, t, 2.0) for t in (7.41, 19.87, 22.32, 24.10, 29.01, 33.02, 37.61)] + [(184365, 8.03, 1.9), (239137, 3.09, 1.9), (239137, 5.12, 1.7), (702245, 0.05, 2.0)], band=(25, 9000), peak=-1),
    'rocket':  dict(shots=[(182794, 0.58, 2.4), (182794, 7.29, 2.4), (182794, 19.26, 2.4)], band=(40, 9000), peak=-1),
    'atgm':    dict(shots=[(184274, 10.02, 2.4), (184274, 20.06, 2.4)], band=(40, 9000), peak=-1),
    'rpg':     dict(shots=[(249298, 0.11, 1.8), (249298, 3.97, 1.8), (249298, 7.89, 1.8)], band=(40, 9000), peak=-1),
    'cannon25': dict(src=854186, cut=[(0.2, 1.75)], band=(40, 9000), peak=-1, rounds=True),
    'hmg':     dict(src=249146, cut=[(0.0, 2.45)], band=(50, 9000), peak=-1, rounds=True),
    'm60':     dict(src=538302, cut=[(0.0, 5.2)], band=(60, 9000), peak=-1, rounds=True),
    'rifle':   dict(src=238916, cut=[(0.2, 2.3)], band=(80, 9000), peak=-1, rounds=True),
    'impact':  dict(src=675944, cut=[(3.1, 5.2)], band=(80, 9000), peak=-1, rounds=True),
    'brass':   dict(shots=[(318964, t, 0.35) for t in (4.67, 8.54, 11.21, 13.11, 16.89, 19.06, 21.02, 26.03)], band=(800, 11000), peak=-1),
    'battle':  dict(src=64647, cut=[(0.0, 20.4)], loop=20.0, band=(30, 6000), rms=-20),  # a night exercise heard from 300 m: the battle bed
    # ----- animals: two to six calls each, levelled and laid end to end like the weapons (fo: fade-out of each call) -----
    'cow':     dict(shots=[(163727, .25, 2.1), (177253, 1.25, 1.1), (177253, 3.7, 1.5), (177253, 6.25, 1.65), (177253, 10.15, 1.25)], band=(50, 6000), peak=-1),
    'sheep':   dict(shots=[(210511, t, 1.15) for t in (1.3, 6.0, 21.55, 28.75)], band=(120, 9000), peak=-1),
    'horse':   dict(shots=[(149024, 3.45, 1.8), (149024, 5.45, .75), (149024, 2.25, .45)], band=(80, 10000), peak=-1),
    'pig':     dict(shots=[(257858, t, .42) for t in (1.2, 3.2, 3.9, 9.55, 14.65, 20.0)], band=(60, 8000), peak=-1, fo=.12),
    'chicken': dict(shots=[(346961, 2.0, 1.0), (346961, 5.3, 1.35), (346961, 10.25, 1.3), (316920, 0.0, .9)], band=(200, 10000), peak=-1),
    'rooster': dict(shots=[(346961, 21.65, 2.05), (346961, 32.7, 2.05)], band=(200, 10000), peak=-1),
    'goose':   dict(shots=[(423346, 1.3, .7), (423346, 2.25, .8), (423346, 7.0, 2.4), (423346, 30.1, .95), (425488, 2.6, 1.5), (425488, 5.65, 1.5)], band=(150, 8000), peak=-1),
    'duck':    dict(shots=[(792532, .9, .5)] + [(616827, t - .3, 1.2) for t in (8.15, 16.2, 38.3, 50.15)], band=(150, 9000), peak=-1, fo=.15),
    'crow':    dict(shots=[(361470, 0.0, .42)] + [(386768, t - .3, 1.3) for t in (45.3, 55.2, 89.55)], band=(200, 9000), peak=-1, fo=.12),
    'pigeon':  dict(shots=[(616623, .55, 2.4), (616623, 2.95, 2.2), (528250, 0.0, 2.6)], band=(250, 10000), peak=-1),
    'deer':    dict(shots=[(203593, t - .25, .8) for t in (3.3, 11.65, 17.5, 19.75)], band=(400, 9000), peak=-1, fo=.15),
    'boar':    dict(shots=[(612995, 33.85, 1.2), (612995, 42.7, 1.75), (612995, 111.45, 1.8), (425241, 2.85, 2.2)], band=(60, 8000), peak=-1),
    'buzzard': dict(shots=[(194678, 1.4, 1.6), (194678, 4.6, 1.6), (648430, 102.55, 1.6), (648430, 117.05, 1.6)], band=(800, 9000), peak=-1),
    'song':    dict(shots=[(725214, t - .1, 1.3) for t in (6.0, 37.1, 80.8, 92.55)] + [(725054, t - .1, 2.5) for t in (.85, 9.4, 17.7)], band=(1000, 10000), peak=-1),
    'nightingale': dict(shots=[(853566, 0.0, 3.6), (853566, 5.8, 6.0), (853566, 12.45, 7.1)], band=(1200, 9000), peak=-1),
    'owl':     dict(shots=[(688869, t - .1, 1.35) for t in (2.45, 7.5, 14.6, 19.95)], band=(250, 3000), peak=-1),
    'gull':    dict(shots=[(462462, 46.2, 2.4), (462462, 48.75, 3.1), (462462, 53.85, 2.4), (462462, 61.45, 3.0)], band=(600, 8000), peak=-1),
    'dog':     dict(shots=[(440865, t - .05, .7) for t in (.8, 5.1, 6.3, 8.65, 11.5, 15.7)], band=(150, 5000), peak=-1, fo=.15),
    'crickets': dict(src=522299, cut=[(30.0, 8.4)], loop=8.0, band=(3500, 8000), rms=-20),   # a summer night
    # ----- the second search (21 Dec) -----
    'vulcan':  dict(src='dvids462336', cut=[(14.95, 2.0), (15.15, 1.9), (15.05, 1.0)], loop=3.6, band=(60, 10000), rms=-20),   # rotary 20 mm (a Phalanx; the M163's gun is its cousin)
    'aist':    dict(src='dvids192312', cut=[(146.0, 8.4)], loop=8.0, band=(30, 8000), rms=-20),   # an LCAC hovercraft landing, for the Soviet Aist
    'rain':    dict(src=349454, cut=[(83.0, 10.4)], loop=10.0, band=(400, 11000), rms=-20),       # steady rain, the stretch without thunder
    'thunder': dict(shots=[(349454, 22.0, 10.5), (349454, 93.5, 6.0), (349454, 75.5, 5.0), (349454, 47.8, 4.5)], band=(25, 2200), peak=-1, fo=1.5),
    'foghorn': dict(src='wm-foghorn', cut=[(0.3, 4.6)], band=(40, 6000), peak=-1),
    'bells':   dict(src='wm-bells', cut=[(4.0, 14.0)], band=(80, 9000), peak=-1),
    'press':   dict(src='wm-press', cut=[(3.0, 6.0)], band=(40, 10000), peak=-1),
    'heart':   dict(src=485076, cut=[(0.0, 1.0)], band=(20, 2000), peak=-1),
    # ----- the overnight search (picked 21 Dec) -----
    'fire':    dict(shots=[(164939, 0.0, 12.0), (563765, 0.0, 10.0)], band=(60, 10000), peak=-1, fo=1.0),   # burning vehicles and buildings: slices
    'cookoff': dict(src=651328, cut=[(0.0, 6.0)], band=(60, 10000), peak=-1, rounds=True),   # a firecracker string, played low: rounds cooking off
    'ak':      dict(src=184750, cut=[(22.0, 4.0), (76.0, 4.0)], band=(80, 9000), peak=-1, rounds=True),   # Kalashnikov (US government footage)
    'truck':   dict(src=405086, cut=[(28.0, 10.4)], loop=10.0, band=(30, 6000), rms=-20),   # heavy diesel truck / APC: the wheeled bed
    'b16':     dict(shots=[(162365, 0.0, 2.1), (162365, 2.3, 4.0)], band=(25, 8000), peak=-1, fo=.8),   # battleship turret guns
    'collapse': dict(shots=[(487142, 0.0, 8.1), (712918, 0.0, 3.0)], band=(30, 9000), peak=-1, fo=.6),   # a big building, a small one
    'bricks':  dict(src=77086, cut=[(0.0, 2.9)], band=(80, 10000), peak=-1),
    'breech':  dict(shots=[(854481, 0.0, .6), (162153, 3.15, .4), (162153, 0.0, .6)], band=(100, 10000), peak=-1, fo=.08),   # shell slide, breech shut, breech open
    'snowS':   dict(src=559459, cut=[(4.0, 8.4)], loop=8.0, band=(300, 10000), rms=-20),   # crunching snow under tracks and wheels
    'snowC':   dict(src=175939, cut=[(0.0, 6.4)], loop=6.0, band=(300, 10000), rms=-20),
    'gust':    dict(src=146932, cut=[(0.0, 7.5)], band=(40, 8000), peak=-1),
    'wind':    dict(src=117513, cut=[(140.0, 12.4)], loop=12.0, band=(40, 6000), rms=-20),   # the map's wind bed
    'surf':    dict(src=578524, cut=[(120.0, 12.4)], loop=12.0, band=(30, 9000), rms=-20),   # waves on the coastal maps
    'frogs':   dict(src=569543, cut=[(15.0, 10.4)], loop=10.0, band=(200, 9000), rms=-20),   # frogs in a marsh at night
    'frogs2':  dict(src=503206, cut=[(25.0, 12.4)], loop=12.0, band=(200, 9000), rms=-20),
    'squelch': dict(shots=[(760245, 0.0, .48), (524205, 0.0, 1.25), (47646, 0.0, .42)], band=(200, 6000), peak=-1, fo=.08),   # end of transmission
    'klaxon':  dict(src='wm-klaxon', cut=[(0.0, 1.9)], band=(100, 8000), peak=-1),   # US Navy dive alarm, two blasts
    # 22 Dec evening picks
    'boom':    dict(shots=[(486018, 0.2, 4.0), (486018, 7.0, 4.0), (486018, 11.0, 4.6), (486018, 16.0, 4.0)], band=(25, 9000), peak=-1, fo=.8),   # shells landing close
    'boomH':   dict(shots=[(100773, 0.0, 7.0), (459973, 8.1, 4.0)], band=(22, 9000), peak=-1, fo=1.2),   # the biggest blasts
    'chin':    dict(src=66643, cut=[(2.0, 12.4)], loop=12.0, band=(30, 7000), rms=-20),   # RAF Chinook overhead: the CH-47 bed
    'tractor': dict(src=254213, cut=[(12.0, 10.4)], loop=10.0, band=(30, 6000), rms=-20),   # 1957 Zetor: civilian tractors
    'rooster2': dict(shots=[(627335, 4.7, 2.2)], band=(200, 10000), peak=-1),   # a village cockerel
    'train1':  dict(src=205839, cut=[(14.0, 12.4)], loop=12.0, band=(30, 7000), rms=-20),   # freight train passing
    'train2':  dict(src=267927, cut=[(6.0, 12.4)], loop=12.0, band=(30, 7000), rms=-20),   # freight train in the country
    'train3':  dict(src=714978, cut=[(3.0, 12.4)], loop=12.0, band=(30, 7000), rms=-20),   # freight train with horn
    # 28 Dec: the ten additions
    'gau8':    dict(shots=[(205582, 0.65, 3.3), (205582, 60.6, 2.6), (205582, 64.1, 3.0)], band=(30, 9000), peak=-1, fo=.6),   # real A-10 GAU-8 bursts
    'an2':     dict(src=350574, cut=[(9.5, 10.4)], loop=10.0, band=(40, 7000), rms=-20),   # An-2 radial engine bed
    'crushR':  dict(shots=[(368666, 19.2, 2.2), (368666, 25.5, 2.2), (368666, 27.7, 2.2), (368667, 66.1, 2.2), (368667, 69.3, 2.2)], band=(40, 9000), peak=-1, fo=.5),   # Chieftain crushing
    'shellW':  dict(shots=[(438520, 12.0, 12.0)], band=(30, 9000), peak=-1, fo=2.0),   # a shell whining in, the blast 7.0 s in
    'eject':   dict(shots=[(437929, 0.9, 2.2), (437929, 4.4, 2.2)], band=(40, 9000), peak=-1, fo=.5),   # ejection seat rocket
    'chute':   dict(shots=[(72853, 0.0, 1.2)], band=(80, 9000), peak=-1, fo=.3),   # canopy cracking open
    'nukeR':   dict(shots=[(265459, 0.55, 14.0)], band=(18, 6000), peak=-1, fo=5.0),   # the nuclear blast and its long rumble
    'tornado': dict(shots=[(349871, 8.6, 9.0)], band=(30, 9000), peak=-1, fo=2.5),   # RAF Tornado at low level
    'dig':     dict(shots=[(384361, t, .8) for t in (0.05, 1.65, 4.1, 6.15, 8.2, 10.4, 12.45)], band=(80, 9000), peak=-1, fo=.2),   # shovelling
    # the support units
    'gen':     dict(src=169940, cut=[(24.0, 8.4)], loop=8.0, band=(40, 5000), rms=-20),     # generators: the radars and the command post
    'antenna': dict(src=435730, cut=[(.3, 3.5)], loop=3.1, band=(80, 6000), rms=-20),       # the motor that turns the air-warning radar
    'conv':    dict(src=519027, cut=[(30.0, 6.4)], loop=6.0, band=(60, 6000), rms=-20),     # the ammunition carrier's conveyor
    'ammobox': dict(shots=[(386698, 0, 1.9), (697573, 0, 1.7)], band=(80, 9000), peak=-1, fo=.2),   # boxes of rounds
    'staff':   dict(src=438135, cut=[(20.0, 12.4)], loop=12.0, band=(150, 6000), rms=-20),  # command post: a teletype and a busy room
    'pump':    dict(src=340890, cut=[(21.5, 6.4)], loop=6.0, band=(80, 7000), rms=-20),     # the fuel pump
    'heliG':   dict(src=693866, cut=[(120.0, 8.4)], loop=8.0, band=(45, 8000), rms=-20),    # a helicopter on the ground, engine running
    'fuelup':  dict(shots=[(244926, 0, 3.8)], band=(30, 9000), peak=-1, fo=.8),             # fuel going up
    'miclic':  dict(shots=[(854511, 0.0, 5.8)], band=(25, 9000), peak=-1, fo=1.5),   # line charge rocket launch (Giant Viper)
    'tosL':    dict(shots=[(854476, 0.0, 2.6)], band=(25, 8000), peak=-1, fo=1.2),   # a rocket leaving the TOS-1
    'laserR':  dict(src=675760, cut=[(3.0, 6.4)], loop=6.0, band=(70, 4500), rms=-20),   # the Stilet's beam: a Tesla coil, its hiss taken down
    'm203':    dict(shots=[(162402, 0.0, .5)], band=(40, 9000), peak=-1, fo=.1),   # the M203's thump
    'drozdR':  dict(shots=[(163458, 0.0, .42)], band=(40, 9000), peak=-1, fo=.08),   # one of Drozd's launchers
    'v80R':    dict(src=546806, cut=[(20.0, 10.4)], loop=10.0, band=(40, 7000), rms=-20),   # the Kamov V-80 close by
    'lunJet':  dict(src=561303, cut=[(13.0, 6.4)], loop=6.0, band=(35, 7000), rms=-18),   # the Lun's eight turbofans: a Soviet Tu-154 airliner low overhead, whose engines come from the same bureau's line of low-bypass turbofans
    'moskitL': dict(shots=[(162380, 0.45, 3.6)], band=(28, 9000), peak=-1, fo=2.2),   # a Moskit leaving its container: a Tomahawk's solid booster
    'propC':   dict(src=239918, cut=[(8.0, 22.0)], band=(35, 9000), peak=-1),   # a C-130 going over: loudest 8 s in
    'propL':   dict(src=239918, cut=[(17.0, 4.4)], loop=4.0, band=(35, 6000), rms=-18),   # the same close by, for the Spectre circling
    'ping':    dict(shots=[(883529, 0.02, 3.4)], band=(500, 9000), peak=-1, fo=1.2),   # the destroyer's sonar and its echoes
    'depthC':  dict(shots=[(438713, 28.98, 4.2)], band=(24, 6000), peak=-1, fo=1.8),   # a charge going off under water
    'torpL':   dict(shots=[(35531, 0.02, 4.6)], band=(30, 6000), peak=-1, fo=2.4),   # compressed air throwing a torpedo out of its tube
    'ballast': dict(src=398808, cut=[(0.1, 4.6)], band=(60, 7000), peak=-1),   # air and water in the ballast tanks
    'hullG':   dict(shots=[(500008, 6.2, 4.9), (500008, 26.6, 4.6)], band=(35, 6000), peak=-1, fi=.15, fo=1.2),   # a hull giving way: an ocean liner's gangway groaning, played slower
    'kioR':    dict(src='dvids139056', cut=[(600.5, 8.4)], loop=8.0, band=(30, 8000), rms=-20),   # an OH-58D on the ground, rotor turning
    'mk45':    dict(shots=[('dvids641639', t, 1.9) for t in (6.59, 31.22, 72.88, 78.51, 81.98)], band=(28, 9000), peak=-1, fo=.6),   # the 5-inch gun of USS Caron, from another destroyer
    'heavyJet': dict(join=[('dvids543037', 7.4, 8.7), ('dvids543020', .1, 9.4)], band=(28, 9000), peak=-1, fo=1.5),   # a B-1B on four afterburners, the nearest Western relative of both bombers: coming overhead, then going away
    'sonicB':  dict(shots=[(182050, 0.62, 6.2)], band=(24, 9000), peak=-1, fo=2.6),   # a real sonic boom and the jet's roar behind it
}
# where each pass is loudest, in seconds from the start of its clip (the game lines that up with the plane overhead)
PEAKS = {'jetF': 7.0, 'jetT': 12.0, 'propC': 8.4, 'heliFar': 16.0, 'heavyJet': 8.3}


def fetch(i):
    os.makedirs(CACHE, exist_ok=True)
    p = os.path.join(CACHE, f'{i}.' + (SOURCES[i][0].rsplit('.', 1)[-1] if str(SOURCES[i][0]).startswith('https://') else 'mp3'))
    if not os.path.exists(p) or os.path.getsize(p) < 10000:
        url = SOURCES[i][0] if SOURCES[i][0].startswith('https://') else f'https://cdn.freesound.org/previews/{SOURCES[i][0]}-hq.mp3'
        print('downloading', url)
        req = urllib.request.Request(url, headers={'User-Agent': 'build_sfx/1.0'})   # Wikimedia refuses Python's default agent
        with urllib.request.urlopen(req) as r, open(p, 'wb') as f: f.write(r.read())
    return p


def decode(p, start, dur, band):
    hp, lp = band
    out = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(start), '-t', str(dur), '-i', p, '-ac', '1', '-ar', str(SR),
                          '-af', f'highpass=f={hp},highpass=f={hp},lowpass=f={lp},lowpass=f={lp}', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(out, dtype=np.float32).copy()


def fade(a, n_in, n_out):
    if n_in: a[:n_in] *= np.linspace(0, 1, n_in) ** .5
    if n_out: a[-n_out:] *= np.linspace(1, 0, n_out) ** .5
    return a


def onsets(a, db_rise=5, floor=14, gap=.06):
    h = int(.005 * SR); env = np.array([np.abs(a[i:i + h]).max() for i in range(0, len(a) - h, h)]); db = 20 * np.log10(env + 1e-6); out = []
    for k in range(2, len(db)):
        if db[k] - db[k - 2] > db_rise and db[k] > db.max() - floor and (not out or (k - out[-1]) * .005 > gap): out.append(k)
    return [round(max(0, k * .005 - .005), 3) for k in out]


def make(name, C):
    if C.get('shots'):   # separate firings laid end to end, each to the same peak
        parts, hits, t = [], [], 0.
        for src, st, ln in C['shots']:
            x = fade(decode(fetch(src), max(0, st - .02), ln, C['band']), int(.004 * SR), int(C.get('fo', .25) * SR))
            x *= 10 ** (C['peak'] / 20) / np.abs(x).max(); hits.append(round(t + .02, 3)); parts.append(x); t += len(x) / SR
        a = np.concatenate(parts)
        meta = {'hits': hits}
        srcs = sorted(set(s for s, _, _ in C['shots']), key=str)
        return finish(name, C, a, meta, srcs[0] if len(srcs) == 1 else srcs)
    if C.get('join'):   # one pass out of two films of it: the second brought to the loudness of the first where they meet
        A, B = [decode(fetch(q), st, ln, C['band']) for q, st, ln in C['join']]; n = int(.6 * SR); r = lambda v: np.sqrt(np.mean(v ** 2))
        B *= r(A[-n:]) / r(B[:n]); w = np.linspace(0, 1, n); a = fade(np.concatenate([A[:-n], A[-n:] * np.sqrt(1 - w) + B[:n] * np.sqrt(w), B[n:]]), int(1.2 * SR), int(C['fo'] * SR))
        return finish(name, C, a * 10 ** (C['peak'] / 20) / np.abs(a).max(), {}, [q for q, _, _ in C['join']])
    p = fetch(C['src'])
    parts = [decode(p, s, d, C['band']) for s, d in C['cut']]
    xf = int(.04 * SR)
    a = parts[0]
    for b in parts[1:]:   # join with a short crossfade
        w = np.linspace(0, 1, xf)
        a = np.concatenate([a[:-xf], a[-xf:] * (1 - w) + b[:xf] * w, b[xf:]])
    meta = {}
    if C.get('loop'):
        # a seamless loop: L seconds whose end crossfades into its start; PAD of real audio either side so
        # MP3 padding never reaches the loop points (the game loops between loopStart and loopEnd)
        L, X, PAD = int(C['loop'] * SR), int(.35 * SR), int(.1 * SR)
        body = a[:L].copy(); tail = a[L:L + X]
        w = np.linspace(0, 1, X) ** .5
        body[:X] = a[:X] * w + tail * np.sqrt(1 - w ** 2)
        a = np.concatenate([body[-PAD:], body, body[:PAD]])
        meta['loop'] = [round(PAD / SR, 4), round((PAD + L) / SR, 4)]
        rms = np.sqrt(np.mean(body ** 2))
        a *= 10 ** (C['rms'] / 20) / rms
    else:
        a = fade(a, int(.01 * SR), int(.08 * SR))
        a *= 10 ** (C['peak'] / 20) / np.abs(a).max()
    a = np.clip(a, -.99, .99)
    if C.get('rounds'): meta['hits'] = onsets(a)
    if C.get('hits'):   # onsets of the separate shots, so the game can start a slice on a bang
        h = int(.05 * SR); e = np.array([np.sqrt(np.mean(a[i:i + h] ** 2)) for i in range(0, len(a) - h, h)])
        db = 20 * np.log10(e + 1e-9); hits = []
        for k in range(2, len(db)):
            if db[k] - db[k - 2] > 9 and db[k] > db.max() - 20 and (not hits or k * .05 - hits[-1] > .8): hits.append(round(k * .05 - .1, 2))
        meta['hits'] = [t for t in hits if t < len(a) / SR - 1.5]
    return finish(name, C, a, meta, C['src'])


def finish(name, C, a, meta, src):
    if name in PEAKS: meta['peak'] = PEAKS[name]
    enc = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{KBPS}k', '-f', 'mp3', '-'],
                         input=a.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    meta['d'] = base64.b64encode(enc).decode()
    meta['src'] = src
    return meta, len(a) / SR, len(enc)


def main():
    out, total, only = {}, 0, sys.argv[2:]
    old = json.loads(open(os.path.join(ROOT, 'src', '05g_sfxdata.js')).read().split('const SFX_DATA = ', 1)[1].split(';\nconst SFX_CREDITS', 1)[0]) if only else {}
    for name, C in CLIPS.items():
        if only and name not in only: out[name] = old[name]; continue
        meta, dur, size = make(name, C); out[name] = meta; total += size
        srcs = meta['src'] if isinstance(meta['src'], list) else [meta['src']]
        print(f'{name:8s} {dur:5.1f}s {size // 1024:4d} KB  ' + ', '.join(f'{SOURCES[s][1]} ({SOURCES[s][3]})' for s in srcs) + (f'  {len(meta["hits"])} hits' if 'hits' in meta else ''))
    credits = {str(k): {'by': v[1], 'title': v[2], 'licence': v[3], 'url': v[4] if len(v) > 4 else f'https://freesound.org/s/{k}/'} for k, v in SOURCES.items()}
    js = ('// Recorded sound effects (generated by tools/sfx/build_sfx.py; do not edit by hand). Cut from free recordings on\n'
          '// Freesound, CC0 or CC BY: see SFX_CREDITS below, THIRD_PARTY_LICENSES.txt and the credits screen.\n'
          f'const SFX_DATA = {json.dumps(out, separators=(",", ":"))};\n'
          f'const SFX_CREDITS = {json.dumps(credits, ensure_ascii=False, indent=1)};\n')
    open(os.path.join(ROOT, 'src', '05g_sfxdata.js'), 'w').write(js)
    print(f'total {total // 1024} KB of MP3, {len(js) // 1024} KB of JS')


if __name__ == '__main__':
    main()
