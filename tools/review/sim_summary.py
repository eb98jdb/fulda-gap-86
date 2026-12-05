import json, glob, collections, statistics as st
R = []
for f in sorted(glob.glob('/tmp/rp/sim/soak_*.jsonl')):
    for l in open(f):
        if l.startswith('{'): R.append(json.loads(l))
by = collections.defaultdict(list)
for r in R: by[(r['li'], r['sk'])].append(r)
sk = sorted({r['sk'] for r in R}); mis = sorted({r['li'] for r in R})
DD = json.load(open('/tmp/rp/out/data/game_data_full.json'))['missions']; names = {m['mission']: m['name'] for m in DD}; nw = {m['mission']: len(m['waves']) for m in DD}; wv = {m['mission']: m['waves'] for m in DD}
o = ["# Bot play-through summary (build 116, Regular difficulty)", "",
     f"{len(R)} games: missions 1–30 × bot skill {', '.join(map(str, sk))} × seeds 1, 2, 3. Raw results are one JSON line per game in `soak_<skill>.jsonl`:",
     "`li` mission, `sk` skill, `end` win/lose, `lives` left (of 20), `lbw` lives at the start of each wave, `sup` supply left, `lost` positions destroyed, `K` kills by source (positions, call-ins, specialists; `_stall` = a stuck-unit report if any; `_op` = OP Alpha's HP and replacements).",
     "", "The bot is a fixed script (see `auto.js`): treat its results as *relative* difficulty and as anomalies to explain, not human win rates.", "",
     "## Wins and lives left, by mission", "", "W = won, L = lost; the number is lives left; /n = positions lost. Collapse = 8+ lives lost in a single wave.", "",
     "| # | mission | " + " | ".join(f"skill {s}" for s in sk) + " | wins | collapse waves |", "|---|---|" + "---|" * len(sk) + "---|---|"]
coll_all = []
for m in mis:
    cells, w, n, col = [], 0, 0, []
    for s in sk:
        g = by.get((m, s), []); cells.append(' '.join(f"{'W' if r['end']=='win' else 'L'}{r['lives']}/{r['lost']}" for r in g) or '—')
        for r in g:
            n += 1; w += r['end'] == 'win'
            L = [int(x) for x in r['lbw'].split()] + [r['lives']]
            for i in range(1, len(L)):
                if L[i-1] - L[i] >= 8: col.append(f"w{i} −{L[i-1]-L[i]} (sk{s})"); coll_all.append((m, s, i, L[i-1]-L[i], r['lost']))
    o.append(f"| {m} | {names.get(m,'')} | " + " | ".join(cells) + f" | {w}/{n} | {', '.join(col)} |")
o += ["", "## Win rate by skill", "", "| skill | games | wins | win % | avg lives left (wins) | avg positions lost |", "|---|---|---|---|---|---|"]
for s in sk:
    g = [r for r in R if r['sk'] == s]; wn = [r for r in g if r['end'] == 'win']
    o.append(f"| {s} | {len(g)} | {len(wn)} | {100*len(wn)//max(1,len(g))}% | {st.mean([r['lives'] for r in wn]) if wn else 0:.1f} | {st.mean([r['lost'] for r in g]):.1f} |")
o += ["", "## Single-wave collapses (8+ lives in one wave)", "", f"{len(coll_all)} collapses. Mission, skill, wave, lives lost, positions lost in that game:", ""]
fin = [c for c in coll_all if c[2] == nw[c[0]]]
o += [f"**Pattern: {len(fin)} of {len(coll_all)} collapses happen on the mission's final wave.** What those final waves contain:", ""]
for m in sorted({c[0] for c in fin}):
    W = wv[m][-1]; o.append(f"- mission {m} final wave {W['wave']} ({W['title']}): {W['units']} units, total HP {W['totalHP']}, lives at stake {W['livesAtStake']}, composition {' '.join(f'{k}:{v}' for k, v in W['composition'].items())}")
o += ["", "Final-wave size against the waves before it (total enemy HP and lives at stake). A ratio well above ~1.3 is a step, not a ramp:", "", "| # | mission | final-wave HP | mean HP of the 3 waves before | ratio | final-wave lives at stake | mean of 3 before | ratio |", "|---|---|---|---|---|---|---|---|"]
for m in mis:
    W = wv[m]; f = W[-1]; pr = W[-4:-1]; mh = st.mean(x['totalHP'] for x in pr); ml = st.mean(x['livesAtStake'] for x in pr)
    o.append(f"| {m} | {names[m]} | {f['totalHP']} | {mh:.0f} | {f['totalHP']/mh:.2f} | {f['livesAtStake']} | {ml:.0f} | {f['livesAtStake']/ml:.2f} |")
o += ["", "All collapses:", ""]
o += [f"- mission {m} ({names.get(m,'')}), skill {s}, wave {i} of {nw[m]}{' (final)' if i == nw[m] else ''}: −{d} lives; {lost} positions lost in the game" for m, s, i, d, lost in coll_all]
o += ["", "## Kills by source (all games, top 30)", "", "Positions are by type (trench, th = tank-hunter, arty, aa, ce = engineers); others are call-ins, specialists (fo, fac, gb) and mission features.", ""]
K = collections.Counter()
for r in R:
    for k, v in r['K'].items():
        if not k.startswith('_') and isinstance(v, (int, float)): K[k] += v
tot = sum(K.values()); o += [f"| source | kills | share |", "|---|---|---|"] + [f"| {k} | {v} | {100*v/tot:.1f}% |" for k, v in K.most_common(30)]
stalls = [(r['li'], r['sk'], r['K'].get('_stall')) for r in R if r['K'].get('_stall')]
o += ["", "## Stuck-unit reports", "", (f"{len(stalls)} games reported a stalled unit:" if stalls else "None.")] + [f"- mission {m}, skill {s}: `{str(x)[:200]}`" for m, s, x in stalls]
open('/tmp/rp/out/sim/SIM_SUMMARY.md', 'w').write('\n'.join(o) + '\n'); print(len(R), 'games;', len(coll_all), 'collapses')
