#!/usr/bin/env python3
"""Build src/05g_sfxdata.js: the recorded sound effects, cut from free recordings on Freesound.

Every source is CC0 or CC BY (credits in THIRD_PARTY_LICENSES.txt and on the credits screen, 09e_about.js).
The tool downloads Freesound's high-quality previews once into a cache (default /tmp/sfx/dl), cuts the
pieces listed in CLIPS, filters and levels them, turns the beds into seamless loops, encodes each as a
small mono MP3 and writes them, base64, into one JS file that build.sh puts in both versions of the game.

  python3 tools/sfx/build_sfx.py [cache_dir]          (needs ffmpeg with libmp3lame, numpy)
"""
import base64, json, os, subprocess, sys, urllib.request
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CACHE = sys.argv[1] if len(sys.argv) > 1 else '/tmp/sfx/dl'
SR, KBPS = 24000, 40

# freesound id -> (preview path, author, title, licence)
SOURCES = {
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
    161083: ('161/161083_146317', 'jascha23', 'radio_static.wav', 'CC0'),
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
}

# name: source id, [(start, length), ...] joined in order, loop length (beds) or None, band (hp, lp), level
#   level: 'rms' dB for beds, 'peak' dB for one-shots
CLIPS = {
    'rotN':    dict(src=156906, cut=[(70.0, 5.4)], loop=5.0, band=(45, 6000), rms=-20),     # NATO rotors (Huey, Black Hawk ...)
    'rotS':    dict(src=157722, cut=[(68.0, 5.4)], loop=5.0, band=(40, 6000), rms=-20),     # Soviet rotors, played lower and slower
    'track':   dict(src=329800, cut=[(3.0, 6.4)], loop=6.0, band=(40, 7000), rms=-20),      # tracks squealing and clanking
    'diesel':  dict(src=161882, cut=[(14.0, 5.4)], loop=5.0, band=(30, 4000), rms=-20),     # tank diesel under the tracks
    'turbine': dict(src=568003, cut=[(46.0, 5.4)], loop=5.0, band=(60, 9000), rms=-20),     # Abrams gas turbine at idle
    'static':  dict(src=161083, cut=[(1.0, 6.4)], loop=6.0, band=(300, 4200), rms=-20),     # radio carrier hiss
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
}
# where each pass is loudest, in seconds from the start of its clip (the game lines that up with the plane overhead)
PEAKS = {'jetF': 7.0, 'jetT': 12.0, 'heliFar': 16.0}


def fetch(i):
    os.makedirs(CACHE, exist_ok=True)
    p = os.path.join(CACHE, f'{i}.mp3')
    if not os.path.exists(p) or os.path.getsize(p) < 10000:
        url = f'https://cdn.freesound.org/previews/{SOURCES[i][0]}-hq.mp3'
        print('downloading', url)
        urllib.request.urlretrieve(url, p)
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
            x = fade(decode(fetch(src), max(0, st - .02), ln, C['band']), int(.004 * SR), int(.25 * SR))
            x *= 10 ** (C['peak'] / 20) / np.abs(x).max(); hits.append(round(t + .02, 3)); parts.append(x); t += len(x) / SR
        a = np.concatenate(parts)
        meta = {'hits': hits}
        srcs = sorted(set(s for s, _, _ in C['shots']))
        return finish(name, C, a, meta, srcs[0] if len(srcs) == 1 else srcs)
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
    out, total = {}, 0
    for name, C in CLIPS.items():
        meta, dur, size = make(name, C); out[name] = meta; total += size
        srcs = meta['src'] if isinstance(meta['src'], list) else [meta['src']]
        print(f'{name:8s} {dur:5.1f}s {size // 1024:4d} KB  ' + ', '.join(f'{SOURCES[s][1]} ({SOURCES[s][3]})' for s in srcs) + (f'  {len(meta["hits"])} hits' if 'hits' in meta else ''))
    credits = {str(k): {'by': v[1], 'title': v[2], 'licence': v[3], 'url': f'https://freesound.org/s/{k}/'} for k, v in SOURCES.items()}
    js = ('// Recorded sound effects (generated by tools/sfx/build_sfx.py; do not edit by hand). Cut from free recordings on\n'
          '// Freesound, CC0 or CC BY: see SFX_CREDITS below, THIRD_PARTY_LICENSES.txt and the credits screen.\n'
          f'const SFX_DATA = {json.dumps(out, separators=(",", ":"))};\n'
          f'const SFX_CREDITS = {json.dumps(credits, ensure_ascii=False, indent=1)};\n')
    open(os.path.join(ROOT, 'src', '05g_sfxdata.js'), 'w').write(js)
    print(f'total {total // 1024} KB of MP3, {len(js) // 1024} KB of JS')


if __name__ == '__main__':
    main()
