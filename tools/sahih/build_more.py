#!/usr/bin/env python3
"""تجميعات موضوعية إضافية من موسوعة الأحاديث الصحيحة (public/sahih/t*.json)، بأنماط لفظية صريحة، وتُجمع تحت المواضيع الأصلية للموسوعة.
المخرجات: public/sahih/c_<key>_index.json و c_<key><topicId>.json"""
import json, re, os, glob
from build_collections import nmap, split_chain, ROOT

CLEAN = re.compile(r'صلي الله عليه وسلم|رضي الله عن[هماها]+|عليه السلام')
def words(s): return len(s.split())

F = {
 'wasaya': lambda n, m: bool(re.search(r'اوصاني|اوصيكم|اوصيك|اوصي |وصاني|اوصاه|اوصانا|اوصاكم|وصيه', n)) and len(m) < 1400,
 'nahy': lambda n, m: bool(re.search(r'نهي رسول الله|نهي النبي|نهانا|نهاني|نهي عن|نهينا عن', n)) and len(m) < 1400,
 'suila': lambda n, m: bool(re.search(r'(سال|سئل|سالت|سالني|سالنا) (رجل|النبي|رسول الله|اعرابي|رجلا|امراه)|جاء رجل الي (النبي|رسول الله)|قال رجل يا رسول الله|اتي رجل (النبي|رسول الله)', n)) and 90 <= len(m) < 1100,
 'fadail': lambda n, m: bool(re.search(r'["«][^"»]{0,30}من (قال|صلي|صام|قام|توضا|بني|عاد|اتبع|حافظ|لزم|كف|سلك|يسر|ستر|فطر|جهز|خلف|اماط|احيا|صبر|حج|اعتمر|لقي|سقي|اطعم|كفل|اتقي|قرا|تصدق|احسن|رحم|دعا|ذكر|سبح|حمد|كبر|هلل)', n)) and bool(re.search(r'دخل الجنه|غفر له|غفر الله له|بني الله له|حرمه الله|وجبت له|مثل اجر|له مثل|كتب الله له|كانما|الا دخل|لم يلج النار', n)) and len(m) < 900,
 'jawami': lambda n, m: 25 <= len(CLEAN.sub('', n)) and words(CLEAN.sub('', n)) <= 16 and bool(re.search(r'["«]', m)),
 'salat': lambda n, m: bool(re.search(r'(?:["«]\s*(?:قولوا )?اللهم صل علي محمد|من صلي علي (?:صلاه|واحده)|ثم صلوا علي فانه من صلي علي)', n)) and len(m) < 1100,
 'akhira': lambda n, m: bool(re.search(r'الجنه|النار|القبر|القيامه|الحشر|الصراط|الميزان|الحوض|الشفاعه|البعث|النفخ|يوم الحساب|اهل الجنه|اهل النار', n)) and len(m) < 1300,
}
def main():
    src = json.load(open(os.path.join(ROOT, 'index.json'), encoding='utf-8'))
    tn = {t['id']: t['t'] for t in src['topics']}
    res = {k: {} for k in F}
    for f in sorted(glob.glob(os.path.join(ROOT, 't[0-9]*.json'))):
        tid = int(re.findall(r'(\d+)\.json', f)[0])
        for h in json.load(open(f, encoding='utf-8')):
            chain, matn = split_chain(h['t'])
            n, _ = nmap(matn)
            it = dict(h); it['t'] = matn
            if chain: it['ch'] = chain
            for k, fn in F.items():
                if fn(n, matn): res[k].setdefault(tid, []).append(it)
    for k, g in res.items():
        for old in glob.glob(os.path.join(ROOT, f'c_{k}[0-9]*.json')): os.remove(old)
        topics = []
        for tid in sorted(g, key=lambda t: -len(g[t])):
            json.dump(g[tid], open(os.path.join(ROOT, f'c_{k}{tid}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
            topics.append({'id': tid, 't': tn[tid], 'n': len(g[tid])})
        total = sum(t['n'] for t in topics)
        json.dump({'topics': topics, 'src': src['src'], 'total': total}, open(os.path.join(ROOT, f'c_{k}_index.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        print(k, total, [(t['t'], t['n']) for t in topics][:5])
if __name__ == '__main__': main()
