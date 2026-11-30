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

def pfind(t, plain):
    """موضع عبارة (بلا تشكيل) داخل نص مشكَّل."""
    keep = [i for i, c in enumerate(t) if not ('\u064b' <= c <= '\u065f' or c == '\u0670' or c == '\u0640')]
    pl = ''.join(t[i] for i in keep)
    k = pl.index(plain)
    return keep[k]
def brackets(t): return [b.strip() for b in re.findall(r'\[(.*?)\]', t, re.S)]
def strip_br(t): return re.sub(r'\s*\[.*?\]', '', t, flags=re.S).strip()
def ev_after(t, k):
    """صيغة المساء: النص الأصلي بعد تبديل لفظ الصباح (بحسب إشارة المصدر: «وإذا أمسى قال: ... أمسيت/أمسى/أمسينا»)."""
    return t.replace(k[0], k[1])
SWAP = {5: ('أَصْبَحْتُ', 'أَمْسَيْتُ'), 6: ('أَصْبَحَ بِي', 'أَمْسَى بِي'), 15: ('أَصْبَحْنا', 'أَمْسَيْنا')}
ONLY_M = {18, 19, 20}   # «إذا أصبح»
ONLY_E = {22}           # «إذا أمسى»
def split_ms(arr):
    out = []
    for i, a in enumerate(arr):
        o = {'id': f'ms{i}', 'count': a['count'], 'source': 'حصن المسلم — أذكار الصباح والمساء'}
        raw = a['text']; br = brackets(raw); main = clean(strip_br(raw))
        if i in (0, 1): o['q'] = {0: 'KURSI', 1: 'SURAS'}[i]
        else:
            o['text'] = main
            if i == 2:
                m1, m2 = br
                a1 = pfind(main, 'والحمد لله'); a2 = pfind(main, 'رب أسألك'); a3 = pfind(main, 'رب أعوذ بك من الكسل')
                o['te'] = m1.split(':', 1)[1].strip() + '، ' + main[a1:a2] + m2.split(':', 1)[1].strip() + ' ' + main[a3:]
            elif i in (3, 14): o['te'] = br[0].split(':', 1)[1].strip() if i == 14 else br[0].replace('وإذا أمسى قال:', '').strip()
            elif i in SWAP: o['te'] = ev_after(main, SWAP[i])
        if i in ONLY_M: o['only'] = 'm'
        if i in ONLY_E: o['only'] = 'e'
        out.append(o)
    return out
data = {
  'MS': split_ms(cat('أذكار الصباح والمساء')),
  'SL': pack(cat('أذكار النوم'), 'sl', 'حصن المسلم — أذكار النوم', {0: 'SURAS', 1: 'KURSI', 2: 'BAQARA'}),
  'AP': [pack(cat('الأذكار بعد السلام من الصلاة'), 'ap', 'حصن المسلم — الأذكار بعد السلام من الصلاة', {4: 'SURAS', 5: 'KURSI'})[i] for i in (2, 6, 7)],
}
open('components/adhkarHisn.ts', 'w', encoding='utf-8').write(
    "// مولَّد بـ tools/build_hisn.py من adhkar.json (rn0x/adhkar-json) عن «حصن المسلم» — بلا تعديل في الألفاظ.\nexport type HisnItem = { id: string; count: number; source: string; text?: string; te?: string; only?: 'm' | 'e'; q?: 'KURSI' | 'SURAS' | 'BAQARA' };\nexport const HISN = "
    + json.dumps(data, ensure_ascii=False, indent=1) + " as { MS: HisnItem[]; SL: HisnItem[]; AP: HisnItem[] };\n")
