"""Balance table: reads soak4.py results (one JSON line per game) and prints, per mission, how often the bot wins at
each skill and how many lives it keeps, with simple flags. Compares every game with the approved results in
test/golden/balance.json: since 13 Dec a game is repeatable (same mission, skill and seed, same result), so any
difference means gameplay changed.

    python3 test/soak4.py 1-30 0.6,0.8,1.0 1,2,3,4 -j 2 > /tmp/soak.jsonl      (about 2 hours here; CI splits it)
    python3 test/balance_table.py /tmp/soak.jsonl [more.jsonl ...]                    table, flags, differences
    python3 test/balance_table.py /tmp/soak.jsonl --approve                           make these results the approved ones

Flags (thresholds are a starting point for James to tune):
  HARD    the best bot (skill 1.0) wins under 75% of its games
  EASY    the weakest bot (skill 0.6) wins every game and keeps 16+ of 20 lives on average (James, 13 Dec: no
          mission should be too easy; the training mission is separate and not soaked)
  COSTLY  the best bot wins but loses 6+ lives on average (a wave that breaks through)
"""
import json, os, sys
from collections import defaultdict
from fgpaths import ROOT

GOLD = os.path.join(ROOT, 'test', 'golden', 'balance.json')


def load(paths):
    games = {}
    for p in paths:
        for line in open(p):
            line = line.strip()
            if not line.startswith('{'): continue
            g = json.loads(line); games[f"m{g['li']}_s{g['sk']}_seed{g['sd']}"] = g
    return games


def table(games):
    by = defaultdict(lambda: defaultdict(list))
    for g in games.values(): by[g['li']][g['sk']].append(g)
    skills = sorted({g['sk'] for g in games.values()})
    head = '| Mission | ' + ' | '.join(f'Wins at skill {s}' for s in skills) + ' | Lives kept (best bot) | Flags |'
    rows = [head, '|' + ' --- |' * (len(skills) + 3)]
    flags_all = []
    for li in sorted(by):
        cells, flags = [], []
        for s in skills:
            gs = by[li][s]; w = sum(g['end'] == 'win' for g in gs)
            cells.append(f'{w}/{len(gs)}' if gs else '')
        best = by[li][max(skills)]; lives = [g.get('lives') or 0 for g in best if g['end'] == 'win']
        avg = sum(lives) / len(lives) if lives else 0
        if best and sum(g['end'] == 'win' for g in best) / len(best) < .75: flags.append('HARD')
        weak = by[li][min(skills)]
        if weak and all(g['end'] == 'win' for g in weak) and sum(g.get('lives') or 0 for g in weak) / len(weak) >= 16: flags.append('EASY')
        if lives and 20 - avg >= 6: flags.append('COSTLY')
        if any(g['end'] == 'EXC' for s in skills for g in by[li][s]): flags.append('ERROR')
        flags_all += [(li, f) for f in flags]
        rows.append(f'| {li} | ' + ' | '.join(cells) + f" | {avg:.1f} | {' '.join(flags)} |")
    return '\n'.join(rows), flags_all


def main():
    a = sys.argv[1:]; approve = '--approve' in a; a = [x for x in a if x != '--approve']
    games = load(a)
    if not games: sys.exit('no results found')
    md, flags = table(games)
    gold = json.load(open(GOLD)) if os.path.exists(GOLD) else {}
    keep = lambda g: {'end': g['end'], 'lives': g.get('lives')}
    changed = [(k, gold[k], keep(g)) for k, g in sorted(games.items()) if k in gold and gold[k] != keep(g)]
    new = [k for k in games if k not in gold]
    out = [f'## Balance: {len(games)} bot games', '', md, '']
    out.append(f"Flags: {', '.join(f'mission {li} {f}' for li, f in flags) or 'none'}.")
    if changed:
        out += ['', f'**{len(changed)} games differ from the approved results** (gameplay changed):', '']
        out += [f'- {k}: was {v0["end"]} with {v0["lives"]} lives, now {v1["end"]} with {v1["lives"]}' for k, v0, v1 in changed[:40]]
    elif gold: out += ['', 'Every game matches the approved results.']
    if new and gold: out += ['', f'{len(new)} games have no approved result yet.']
    text = '\n'.join(out); print(text)
    if os.environ.get('GITHUB_STEP_SUMMARY'): open(os.environ['GITHUB_STEP_SUMMARY'], 'a').write(text + '\n')
    if approve:
        os.makedirs(os.path.dirname(GOLD), exist_ok=True); merged = dict(gold); merged.update({k: keep(g) for k, g in games.items()})
        json.dump(dict(sorted(merged.items())), open(GOLD, 'w'), indent=0); print(f'\napproved {len(games)} results')
    sys.exit(1 if (changed and not approve) or any(f == 'ERROR' for _, f in flags) else 0)


if __name__ == '__main__':
    main()
