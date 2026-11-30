#!/usr/bin/env python3
"""يولّد components/adhkarHisn.ts من adhkar.json (rn0x/adhkar-json، عن «حصن المسلم»): أذكار الصباح والمساء كاملة، والنوم، وتتمة بعد الصلاة — بلا تعديل في الألفاظ.
الآيات (الكرسي/المعوذات/آخر البقرة) تُمثَّل بعلامة q ويُعرض نصها بالرسم العثماني من مصحف التطبيق.
الاستخدام: python3 -I tools/build_hisn.py <adhkar.json>"""
import json, re, sys
d = json.load(open(sys.argv[1], encoding='utf-8'))
def cat(n): return [x for x in d if x['category'] == n][0]['array']
def clean(t):
    t = re.sub(r'^\s*\(+\s*', '', t.strip()); return re.sub(r'\s*\)+(?=\s*(\(|\[|$))', '', t).strip() if False else re.sub(r'\s*\)\)', '', t).strip()
def pack(arr, pre, src, q):
    out = []
    for i, a in enumerate(arr):
        o = {'id': f'{pre}{i}', 'count': a['count'], 'source': src}
        if i in q: o['q'] = q[i]
        else: o['text'] = clean(a['text'])
        out.append(o)
    return out
data = {
  'MS': pack(cat('أذكار الصباح والمساء'), 'ms', 'حصن المسلم — أذكار الصباح والمساء', {0: 'KURSI', 1: 'SURAS'}),
  'SL': pack(cat('أذكار النوم'), 'sl', 'حصن المسلم — أذكار النوم', {0: 'SURAS', 1: 'KURSI', 2: 'BAQARA'}),
  'AP': [pack(cat('الأذكار بعد السلام من الصلاة'), 'ap', 'حصن المسلم — الأذكار بعد السلام من الصلاة', {4: 'SURAS', 5: 'KURSI'})[i] for i in (2, 6, 7)],
}
open('components/adhkarHisn.ts', 'w', encoding='utf-8').write(
    "// مولَّد بـ tools/build_hisn.py من adhkar.json (rn0x/adhkar-json) عن «حصن المسلم» — بلا تعديل في الألفاظ.\nexport type HisnItem = { id: string; count: number; source: string; text?: string; q?: 'KURSI' | 'SURAS' | 'BAQARA' };\nexport const HISN = "
    + json.dumps(data, ensure_ascii=False, indent=1) + " as { MS: HisnItem[]; SL: HisnItem[]; AP: HisnItem[] };\n")
