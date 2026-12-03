"""Summarise a Newman JSON export per test case: python scripts/summarize_run.py reports/local/newman_full.json"""
import json, sys, collections
run = json.load(open(sys.argv[1], encoding='utf-8'))['run']
res = collections.OrderedDict()
for ex in run['executions']:
    name = ex['item']['name']; tc = name.split(' ')[0]
    asserts = ex.get('assertions', []) or []
    failed = [a['assertion'] for a in asserts if a.get('error')]
    res[tc] = {'name': name, 'code': (ex.get('response') or {}).get('code'), 'n': len(asserts), 'failed': failed}
tcs = {k: v for k, v in res.items() if not k.startswith(('SETUP', 'FR05-FIX'))}
by = collections.defaultdict(lambda: [0, 0, 0])
for k, v in tcs.items():
    api = k.split('-')[0]; by[api][0] += 1; by[api][1 if not v['failed'] else 2] += 1
print('API   executed passed failed')
for a, (e, p, f) in by.items(): print(f'{a:5} {e:8} {p:6} {f:6}')
print('TOTAL', sum(v[0] for v in by.values()), sum(v[1] for v in by.values()), sum(v[2] for v in by.values()))
print('\nFAILED TEST CASES:')
for k, v in tcs.items():
    if v['failed']: print(f"{k:12} [{v['code']}] {v['name'][len(k)+1:][:70]} :: {'; '.join(v['failed'])[:120]}")
s = run['stats']; print('\nrequests', s['requests'], 'assertions', s['assertions'])
