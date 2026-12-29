#!/usr/bin/env python3
"""What each kind of position did, from the `U` part of soak4.py's lines: unit_table.py RESULTS.jsonl...
Damage is strength really knocked off, credited where the game credits it. A Drop Zone's cost includes the men it sent."""
import json, sys
from collections import Counter, defaultdict
G = [json.loads(l) for f in sys.argv[1:] for l in open(f) if l[0] == '{']; G = [g for g in G if 'U' in g]
NAME = dict(arty='Artillery', th='Tank hunters', trench='Infantry', aa='Air defence', ce='Engineers', dz='Drop Zone')
P = defaultdict(list)
for g in G:
    for u in g['U']['u']: P[u['type']].append((g, u))
cost = lambda u: u.get('spent', 0) + u.get('men', 0); mins = lambda u: max(1, u.get('t1', u['t0']) - u['t0']) / 60
print(f"{len(G)} battles, {sum(g['end'] == 'win' for g in G)} won")
print('| family | total damage | kills | built | damage each | kills each | damage per 100 supply | kills per 100 supply | damage per minute standing | still standing |\n|' + '---|' * 10)
for k in sorted(P, key=lambda k: -sum(u['d'] for _, u in P[k])):
    L = [u for _, u in P[k]]; n, D, K, S = len(L), sum(u['d'] for u in L), sum(u['k'] for u in L), sum(map(cost, L))
    print(f"| {NAME.get(k, k)} | {D:,} | {K:,} | {n:,} | {D / n:,.0f} | {K / n:.1f} | {100 * D / S:,.0f} | {100 * K / S:.1f} | {D / sum(map(mins, L)):,.0f} | {sum(u['end'] == 'stands' for u in L) / n:.0%} |")
A = sum(g['U']['all'] for g in G); print(f"All damage in the battles {A:,}; positions did {sum(u['d'] for L in P.values() for _, u in L) / A:.0%}, the rest was your own call-ins, jeeps and allies.")
Z = P['dz']
if Z:
    n = len(Z); per = Counter(sum(u['type'] == 'dz' for u in g['U']['u']) for g in G); src, calls, m = defaultdict(lambda: [0, 0]), Counter(), defaultdict(lambda: [0, 0, 0, 0, 0])
    for g, u in Z:
        for h, (d, k) in u['src'].items(): src[h][0] += d; src[h][1] += k
        calls.update(u['calls']); r = m[g['li']]; r[0] += 1; r[1] += u['d']; r[2] += u['k']; r[3] += u['end'] == 'stands'; r[4] += bool(u.get('men'))
    print('\nDrop Zones per battle:', dict(sorted(per.items())), f"| ever sent a man: {sum(bool(u.get('men')) for _, u in Z)} of {n}", f"| minutes standing, average {sum(mins(u) for _, u in Z) / n:.1f}")
    for lab, L in (('sent at least one man', [u for _, u in Z if u.get('men')]), ('never sent anybody', [u for _, u in Z if not u.get('men')])):
        if L: S = sum(map(cost, L)); D = sum(u['d'] for u in L); K = sum(u['k'] for u in L); print(f"  {lab}: {len(L)}, damage each {D / len(L):,.0f}, kills each {K / len(L):.1f}, damage per 100 supply {100 * D / S:,.0f}, kills per 100 supply {100 * K / S:.1f}, damage per minute {D / sum(map(mins, L)):,.0f}, standing at the end {sum(u['end'] == 'stands' for u in L)}")
    print('  by weapon (damage, kills):', {k: tuple(v) for k, v in sorted(src.items(), key=lambda q: -q[1][0])}); print('  calls:', dict(calls.most_common()))
    print('  credited in the export', sum(v[0] for v in src.values()), 'against', sum(u['d'] for _, u in Z), 'on the positions; kills', sum(v[1] for v in src.values()), 'against', sum(u['k'] for _, u in Z))
    print('  by mission (built, damage, kills, standing, with men):', {k: tuple(v) for k, v in sorted(m.items())})
