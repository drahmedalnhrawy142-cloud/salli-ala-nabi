"""ينظّف رموز النصوص الخام (OpenITI/الشاملة) من بيانات الكتب: @QB@ و@QE@ وأمثالها، وعلامات الصفحات، وبقايا الوسوم.
تشغيل: python3 tools/clean_markers.py  (يعدّل public/library/*/*.json في مكانها، ويمكن إعادة تشغيله بأمان)."""
import glob, json, re, sys

NB = '    '

def cm(s: str) -> str:
    pre = ''
    if s[:1] in ('\x01', '\x02'):
        pre, s = s[0], s[1:]
    s = re.sub(r'@[A-Z]{2,6}@', ' ', s)
    s = s.replace('@', ' ')
    s = re.sub(r'</?span[^>]*>', '', s)
    s = re.sub(r'\s*%~%\s*', NB, s)
    s = re.sub(r'\(¬\d+\)', '', s)
    s = re.sub(r'(?<!\S)RWY\$\s*', '', s)
    s = s.replace('$', '')
    s = re.sub(r'^\|+\s*(?:AUTO\s+)?', '', s)
    s = s.replace('EDITOR|', '')
    s = re.sub(r'\s*\|+\s*$', '', s)
    s = re.sub(r'\s+\|+\s+', ' ', s)
    s = re.sub(r'\s+\|+(?=\s)', ' ', s)
    s = re.sub(r'\s*\^\s*', ' ', s) if '^' in s and ('( ' in s or ' )' in s) else s
    s = re.sub(r'\s*\|\s*\d+\s*\|\s*$', '', s)
    if re.fullmatch(r'[\d/\s\-]+', s):
        s = ''
    s = re.sub(r'[ \t]{2,}', ' ', s).strip()
    return pre + s if s else ''

def walk(o):
    if isinstance(o, str):
        return cm(o)
    if isinstance(o, list):
        r = [walk(x) for x in o]
        return [x for x in r if x != ''] if all(isinstance(x, str) for x in o) else r
    if isinstance(o, dict):
        return {k: (walk(v) if k in ('t', 'e', 'b', 'k', 'c', 'p') or isinstance(v, (list, dict)) else v) for k, v in o.items()}
    return o

if __name__ == '__main__':
    n = 0
    for f in sorted(glob.glob('public/library/*/*.json')):
        raw = open(f, encoding='utf-8').read()
        d = json.loads(raw)
        out = json.dumps(walk(d), ensure_ascii=False, separators=(',', ':'))
        if out != raw.rstrip('\n'):
            open(f, 'w', encoding='utf-8').write(out)
            n += 1
    print('files changed', n)
