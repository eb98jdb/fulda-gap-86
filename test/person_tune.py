"""Search for better weights for the expert in test/person.js: a small evolution over whole battles.

    python3 test/person_tune.py OUT.jsonl [ROUNDS] [CANDIDATES] [-j N]      (build first: ./build.sh)

Each candidate plays the same battles (BATTERY). Its score is the mean of the share of waves survived plus lives kept.
The two best of each round are kept and the next round is made from them. OUT gets one line per candidate, and a run
picks up where it stopped. Check the winner on other seeds before putting it in W in person.js.
"""
import json, os, random, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
W0 = {'air': 1.3, 'heavy': 1.1, 'block': .5, 'ce': .5, 'dz': 1, 'call': 1, 'sup': 1, 'up': 1, 'wait': .7, 'grow': 1.15, 'early': 1}
HARD = 'PROGRESS.diff="veteran"; for (let i = 0; i < LVLHP.length; i++) LVLHP[i] *= 1.35; '   # on Regular the expert wins nearly everything, which tells nothing
BATTERY = [(5, 1), (9, 2), (13, 3), (17, 1), (20, 2), (23, 3), (26, 1), (29, 2)]


def play(a):
    W, (li, sd) = a
    r = subprocess.run([sys.executable, f'{HERE}/soak4.py', str(li), '1', str(sd), HARD + 'window.__W=' + json.dumps(W)], capture_output=True, text=True, env=dict(os.environ, FG_PLAYER='person'))
    try: d = json.loads(r.stdout.splitlines()[0]); w, n = map(int, d['w'].split('/')) if d.get('w') else (0, 1); return (1 if d['end'] == 'win' else (len(d['lbw'].split()) - 1) / 20) + max(0, d['lives']) / 20
    except Exception: return None


def main():
    a = sys.argv[1:]; jobs = 4
    if '-j' in a: i = a.index('-j'); jobs = int(a[i + 1]); del a[i:i + 2]
    out, rounds, n = a[0], int(a[1]) if len(a) > 1 else 3, int(a[2]) if len(a) > 2 else 6
    done = [json.loads(l) for l in open(out)] if os.path.exists(out) else []; rnd = random.Random(86 + len(done))
    with ThreadPoolExecutor(jobs) as ex:
        while len(done) < rounds * n:
            best = sorted(done, key=lambda d: -d['score'])[:2]
            todo = [dict(W0)] if not done else []
            while len(todo) < n:
                p = rnd.choice(best)['W'] if best else W0; q = rnd.choice(best)['W'] if best else W0
                todo.append({k: round(rnd.choice([p, q])[k] * 2 ** rnd.gauss(0, .5), 3) for k in W0})
            res = list(ex.map(play, [(W, b) for W in todo for b in BATTERY]))
            for i, W in enumerate(todo):
                s = res[i * len(BATTERY):(i + 1) * len(BATTERY)]; ok = [x for x in s if x is not None]
                d = {'score': round(sum(ok) / max(1, len(ok)), 3), 'each': s, 'W': W}; done.append(d); open(out, 'a').write(json.dumps(d) + '\n'); print(d['score'], json.dumps(W), flush=True)


if __name__ == '__main__': main()
