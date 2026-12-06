#!/usr/bin/env python3
"""يبني تجميعتي «أدعية النبي ﷺ» و«هدي النبي ﷺ وشمائله» من public/sahih/t*.json (المبنية بـ build.py).
التصنيف آلي بالكلمات المفتاحية، ويُذكر ذلك للمستخدم في الواجهة."""
import json, glob, re, sys, os
ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'sahih')
D = re.compile(r'[ً-ٰٟۖ-ۭـ]')

def nmap(s):
    out, idx = [], []
    for i, ch in enumerate(s):
        if D.match(ch): continue
        c = 'ا' if ch in 'ٱأإآ' else 'ي' if ch == 'ى' else 'ه' if ch == 'ة' else ch
        out.append(c); idx.append(i)
    return ''.join(out), idx

STARTS = {'قال','قالت','ان','انه','سمعت','كان','كانت','عن','رايت','ما','سئل','سال','سالت'}
def split_chain(t):
    n, idx = nmap(t)
    p = n.find('صلي الله عليه وسلم')
    if p < 0: return '', t
    words = n[:p].split(' ')
    # أقرب كلمة بداية قبل الذكر
    pos = len(n[:p].rstrip())
    cut = None
    off = 0; starts = []
    for w in words:
        starts.append(off); off += len(w) + 1
    for k in range(len(words) - 1, max(-1, len(words) - 8), -1):
        if words[k] in STARTS:
            cut = starts[k]; break
    if cut is None: return '', t
    o = idx[min(cut, len(idx) - 1)]
    return t[:o].strip(' ،,'), t[o:].strip()

def load():
    A = []
    for f in sorted(glob.glob(os.path.join(ROOT, 't[0-9]*.json')), key=lambda x: int(re.findall(r'(\d+)\.json', x)[0])):
        A += json.load(open(f, encoding='utf-8'))
    return A

DUA_TOPICS = [
 ('الاستعاذة', r'اعوذ ب'),
 ('النوم والاستيقاظ', r'فراشه|اوي الي|ياخذ مضجعه|مضجعه|اذا نام|استيقظ|اصبح|امسي|يا خذ مضجعه'),
 ('الصلاة', r'استفتح|الصلاه|ركع|سجد|سجوده|ركوعه|التشهد|رفع راسه|قنوت|صلاته|يصلي'),
 ('الطعام والشراب', r'طعام|اكل|شرب|لبن|اطعمنا|ااكل|الاكل|وضوء'),
 ('الخروج والدخول والسفر', r'خرج|منزله|بيته|سفر|ركب|دابته|مسجد|سوق|دخل|مركب|مسافر|راجع'),
 ('الكرب والهم والدين', r'كرب|الهم|حزن|دين|ضيق|الفقر|فاقه|الهرم|الكسل'),
 ('المغفرة والتوبة', r'اغفر|مغفر|التوب|تب علي|ذنب|خطيئ|خطاي'),
 ('الهداية والثبات', r'الهدي|اهدني|ثبت|قلبي|قلوبنا|التقوي|الرشد'),
 ('المرض والموت', r'مريض|الميت|جنازه|اشف|الشفاء|قبر|الموت|وجعه|شكا'),
 ('المطر والريح', r'مطر|ريح|الغيث|استسق|سحاب|رعد|الهلال|هلال'),
]
CLEAN = re.compile(r'صلي الله عليه وسلم|رضي الله عنه[ما]?|رضي الله عنها|رضي الله عنهم|عليه السلام|ـ')
def classify(n, rules, default):
    n = CLEAN.sub(' ', n)
    for name, rx in rules:
        if re.search(rx, n): return name
    return default

def dua_matn(n):
    # جزء الكلام بعد أول «اللهم»: الحديث دعاء إذا كان اللهم في كلامه المقتبس
    return bool(re.search(r'["«]\s*(?:[^"»\s]{1,8}\s+){0,2}اللهم', n))

HADY_RX = re.compile(r'(كان|كانت) (رسول الله|النبي)|(ما رايت|ما راينا|ما علمت|ما شبع|ما عاب|ما ضرب|ما خير) .{0,40}(رسول الله|النبي)|وصف (رسول الله|النبي)')
HADY_TOPICS = [
 ('صفته الخَلقية', r'ربعه|ابيض|ازهر|شعره|وجهه|لحيته|عينيه|عينيه|بين كتفيه|خاتم النبوه|اوصاف|اطيب ريحا|مشيته|يمشي كانما|اجود|احسن الناس وجها|كف'),
 ('الأكل والشرب', r'طعام|اكل|شرب|الماء|لبن|خبز|تمر|ادام|مائده|قدح|اللحم|الخل|عسل|الحلو'),
 ('النوم والراحة', r'ينام|نوم|فراشه|وسادته|اضطجع|يستلقي'),
 ('اللباس والهيئة', r'يلبس|لبس|قميص|عمامه|نعل|خاتم|ازار|رداء|يتطيب|الطيب|السواك|يسرح|يترجل|الحبره|خضاب|ثوب'),
 ('عبادته وقيامه وصيامه', r'يصلي|قام|صام|يصوم|قيام|الليل|يعتكف|ركعات|يقرا|يذكر الله|سجد|يتهجد|الوتر|الضحي|يستغفر'),
 ('خُلقه ومعاملته', r'احسن الناس|اشجع|ما ضرب|اهله|خادم|الصبيان|الاطفال|حياء|خلقه|يخصف|يخدم|مهنه|لا يعيب|لم يكن فاحشا|ما انتقم|يعود|يمزح|يداعب|رحيم|اهل بيته'),
 ('خطبه وجمعته وأعياده', r'خطب|الجمعه|العيد|الفطر|الاضحي|منبر|خطبته'),
 ('أسفاره وغزواته', r'سفر|غزا|غزوه|حج|عمره|يخرج|اذا قدم|قدم من|يتخول'),
]

def main():
    A = load()
    index_src = json.load(open(os.path.join(ROOT, 'index.json'), encoding='utf-8'))['src']
    duas, hady = [], []
    for h in A:
        n, _ = nmap(h['t'])
        chain, matn = split_chain(h['t'])
        nm, _ = nmap(matn)
        item = dict(h); item['t'] = matn
        if chain: item['ch'] = chain
        if dua_matn(nm):
            item['_n'] = nm; duas.append(item)
        elif HADY_RX.search(nm) and 70 <= len(matn) < 1500:
            item['_n'] = nm; hady.append(item)
    out = {}
    for key, items, rules, default, title in (('dua', duas, DUA_TOPICS, 'أدعية متنوعة', 'أدعية النبي ﷺ'),
                                             ('hady', hady, HADY_TOPICS, 'من هديه في أحواله', 'هدي النبي ﷺ')):
        groups = {}
        for it in items:
            g = classify(it.pop('_n'), rules, default)
            groups.setdefault(g, []).append(it)
        names = [r[0] for r in rules] + [default]
        topics = []
        for i, nme in enumerate([x for x in names if x in groups]):
            lst = groups[nme]
            json.dump(lst, open(os.path.join(ROOT, f'{key}{i}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
            topics.append({'id': i, 't': nme, 'n': len(lst)})
        json.dump({'topics': topics, 'src': index_src, 'total': len(items)}, open(os.path.join(ROOT, f'{key}_index.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        print(key, len(items), [(t['t'], t['n']) for t in topics])

if __name__ == '__main__':
    main()
