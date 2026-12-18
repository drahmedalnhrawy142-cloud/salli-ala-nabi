#!/usr/bin/env python3
"""يبني public/english/*.json من tools/english/convos*.txt (الصيغة: # id|العنوان|رمز ثم سطور A|B + الإنجليزية|العربية|النطق)."""
import glob, json, os, re
out = 'public/english'
os.makedirs(out, exist_ok=True)
idx, total = [], 0
for f in sorted(glob.glob('tools/english/convos*.txt')):
    cur = None
    for ln in open(f, encoding='utf-8').read().splitlines():
        ln = ln.strip()
        if not ln: continue
        if ln.startswith('#'):
            if cur: pass
            i, t, ic = [x.strip() for x in ln[1:].split('|')]
            cur = {'id': i, 't': t, 'ic': ic, 'l': []}
            idx.append(cur)
        else:
            p = [x.strip() for x in ln.split('|')]
            assert len(p) == 4 and p[0] in 'AB' and all(p), (f, ln)
            cur['l'].append(p)
            total += 1
for c in idx:
    json.dump({'id': c['id'], 't': c['t'], 'l': c['l']}, open(f"{out}/{c['id']}.json", 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump([{'id': c['id'], 't': c['t'], 'ic': c['ic'], 'n': len(c['l'])} for c in idx], open(f'{out}/index.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(idx), 'conversations', total, 'lines')
