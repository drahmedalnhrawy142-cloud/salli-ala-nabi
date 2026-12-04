import json,re,collections,pickle
ED='/home/claude/fawazahmed0/hadith-api/editions/'
PURE={'Sahih','Isnaad Sahih','Sahih Isnaad','Sahih - Agreed Upon','Sahih Muslim','Sahih Bukhari','Sahih - Bukhari And Muslim'}
NAMES={'bukhari':'صحيح البخاري','muslim':'صحيح مسلم','abudawud':'سنن أبي داود','tirmidhi':'جامع الترمذي','nasai':'سنن النسائي','ibnmajah':'سنن ابن ماجه','malik':'موطأ مالك'}
DIA=re.compile(r'[ً-ٰٟۖ-ۭـ]')
def norm(s):
    s=DIA.sub('',s)
    s=s.replace('ٱ','ا').replace('أ','ا').replace('إ','ا').replace('آ','ا').replace('ى','ي').replace('ة','ه').replace('ـ','')
    s=re.sub(r'[‌‍‏‎‏]',' ',s)
    s=re.sub(r'[^ء-ي0-9 ]',' ',s)
    return re.sub(r'\s+',' ',s).strip()
CUT=re.compile(r'(قال|قَالَ) (أبو|أَبُو) (عيسى|عِيسَى|داود|دَاوُدَ|عبد الرحمن|عَبْدِ الرَّحْمَنِ)')
MARK=re.compile(r'(سمعت رسول الله|سمعت النبي|قال رسول الله|قال النبي|ان رسول الله|ان النبي|عن النبي|عن رسول الله|يقول|ان نبي الله|قال نبي الله)')
def split(text):
    t=text
    m=CUT.search(t)
    if m and m.start()>40: t=t[:m.start()]
    # quote based
    q=[i for i,c in enumerate(t) if c=='"']
    if len(q)>=2:
        a=q[0]; b=q[-1]
        chain=t[:a]; matn=t[a+1:b]
        # rewrite if narrative continues after closing quote
        tail=t[b+1:].strip()
        if len(tail)>60: matn=t[a+1:]
        return chain.strip(),re.sub(r'\s*"\s*',' ',matn).strip()
    nm=norm(t)
    mm=MARK.search(nm)
    # fallback: find marker in original via word position
    words=t.split(); nw=[norm(w) for w in words]
    for i in range(len(words)-1):
        pair=' '.join(nw[i:i+2]); tri=' '.join(nw[i:i+3])
        if MARK.fullmatch(pair) or MARK.fullmatch(tri):
            return ' '.join(words[:i]),' '.join(words[i:])
    return '',t
rows=[]
for b in ['bukhari','muslim','abudawud','tirmidhi','nasai','ibnmajah','malik']:
    d=json.load(open(ED+f'ara-{b}.json',encoding='utf-8'))['hadiths']
    for h in d:
        gs=h.get('grades',[])
        if b in('abudawud','tirmidhi','nasai','ibnmajah'):
            al=[g['grade'] for g in gs if g['name']=='Al-Albani']
            if not al or al[0] not in PURE or not all(g['grade'] in PURE for g in gs): continue
        if b=='malik':
            if not gs or gs[0]['grade']!='Sahih': continue
        chain,matn=split(h['text'].replace('‏',' ').replace('‏',' '))
        rows.append(dict(b=b,n=h['hadithnumber'],ref=h['reference'],gr=[(g['name'],g['grade']) for g in gs],chain=chain,matn=matn,full=h['text'],nm=norm(matn)))
print(len(rows),collections.Counter(r['b'] for r in rows))
pickle.dump(rows,open('rows.pkl','wb'))
import random
random.seed(1)
for r in random.sample(rows,6): print(r['b'],r['n'],'|CHAIN:',r['chain'][-80:],'|MATN:',r['matn'][:110]); print()
