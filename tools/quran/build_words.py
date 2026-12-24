#!/usr/bin/env python3
"""يبني public/quran/w/NNN.json (إعراب وتصريف كل كلمة) من بيانات بطاقة الكلمة في مستودع 9a7er1-ui/tafsir-library (data/w/NNN.json.gz)
بعد مطابقتها بكلمات مصحفنا (hafs.json) بالترتيب. الآيات اللي عدد كلماتها مختلف بتتساب (مفيش بطاقة ليها).
المصادر: الإعراب «إعراب القرآن الكريم (على مستوى الكلمة)» لمركز تفسير للدراسات القرآنية CC BY 4.0؛
التصريف من Quranic Arabic Corpus (Kais Dukes) رخصة GPL-3.0 — معدَّل: مضغوط ومقتصر على حقول التصريف.
الاستخدام: python3 tools/quran/build_words.py <مجلد data/w المصدر>"""
import json, gzip, glob, sys, os, re
src = sys.argv[1]
h = json.load(open('public/quran/hafs.json', encoding='utf-8'))['ayas']
out = {}
skipped = 0
for f in sorted(glob.glob(os.path.join(src, '*.json.gz'))):
    s = int(os.path.basename(f)[:3])
    d = json.load(gzip.open(f))
    out[s] = d
res = {}
for a in h:
    s, n = a[0], str(a[1])
    ws = a[4].split(' ')
    dw = out.get(s, {}).get(n)
    if not dw or len(dw) != len(ws):
        skipped += 1
        continue
    row = []
    for w in dw:
        irab = [[x[0], x[1]] for x in (w[1] or [])]
        tas = [[g[0], g[1], g[2] or '', g[3] or ''] for g in (w[2] or [])]
        row.append([irab, tas])
    res.setdefault(s, {})[n] = row
tot = 0
for s, d in res.items():
    p = 'public/quran/w/%03d.json' % s
    open(p, 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
    tot += os.path.getsize(p)
print(len(res), 'surahs', tot // 1024, 'KB', skipped, 'ayahs skipped')
