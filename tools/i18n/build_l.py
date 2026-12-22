#!/usr/bin/env python3
"""يبني components/l/<code>.ts من ملفات الترجمة out_<code>_N.json (فهرس ← ترجمة) + ents.json (مفتاح عربي بالترتيب).
الاستخدام: python3 tools/i18n/build_l.py <مجلد العمل> [code ...]"""
import json, re, sys, glob, os
work = sys.argv[1]
ents = json.load(open(os.path.join(work, 'ents.json'), encoding='utf-8'))
codes = sys.argv[2:] or sorted({os.path.basename(f).split('_')[1] for f in glob.glob(os.path.join(work, 'out_*_*.json'))})
root = os.path.join(os.path.dirname(__file__), '..', '..', 'components', 'l')
ph = lambda t: sorted(re.findall(r'\{\d\}', t))
for c in codes:
    out = {}
    bad = 0
    for f in sorted(glob.glob(os.path.join(work, f'out_{c}_*.json'))):
        try:
            d = json.load(open(f, encoding='utf-8'))
        except Exception as e:
            print('skip', f, e); continue
        for i, v in d.items():
            k, en = ents[int(i)]
            if not isinstance(v, str) or not v.strip() or ph(k) != ph(v):
                bad += 1; continue
            if v.strip() != k.strip():
                out[k] = v.strip()
    body = ',\n'.join(' %s: %s' % (json.dumps(k, ensure_ascii=False), json.dumps(v, ensure_ascii=False)) for k, v in out.items())
    open(os.path.join(root, f'{c}.ts'), 'w', encoding='utf-8').write(
        '// قاموس الواجهة (مولَّد بـ tools/i18n/build_l.py). مفتاح عربي ← ترجمة. اللي مش هنا بيظهر إنجليزي.\n'
        'const D: Record<string, string> = {\n' + body + '\n};\nexport default D;\n')
    print(c, len(out), 'entries', bad, 'rejected')
