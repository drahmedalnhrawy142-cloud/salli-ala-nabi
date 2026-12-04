import pickle,json,re,sys,collections,difflib,os
sys.path.insert(0,'/home/claude/work')
from topics import topic
from prep_norm import norm
ED='/home/claude/fawazahmed0/hadith-api/editions/'
rows=pickle.load(open('rows2.pkl','rb')); cl=pickle.load(open('clusters3.pkl','rb'))
SEC={}
for b in ['bukhari','muslim','abudawud','tirmidhi','nasai','ibnmajah','malik']:
    SEC[b]=json.load(open(ED+f'ara-{b}.json',encoding='utf-8'))['metadata']['sections']
ART={'bukhari':'البخاري','muslim':'مسلم','abudawud':'أبو داود','tirmidhi':'الترمذي','nasai':'النسائي','ibnmajah':'ابن ماجه','malik':'الموطأ'}
ARS={'bukhari':'ب','muslim':'م','abudawud':'د','tirmidhi':'ت','nasai':'ن','ibnmajah':'جه','malik':'ط'}
PRI={b:i for i,b in enumerate(['bukhari','muslim','abudawud','tirmidhi','nasai','ibnmajah','malik'])}
GN={'Al-Albani':'الألباني','Zubair Ali Zai':'زبير علي زئي','Ahmad Muhammad Shakir':'أحمد شاكر','Bashar Awad Maarouf':'بشار عوّاد','Shuaib Al Arnaut':'شعيب الأرناؤوط','Muhammad Fouad Abd al-Baqi':'فؤاد عبد الباقي','Muhammad Muhyi Al-Din Abdul Hamid':'محيي الدين عبد الحميد','Abu Ghuddah':'أبو غدّة','Salim al-Hilali':'سليم الهلالي'}
GG={'Sahih':'صحيح','Isnaad Sahih':'صحيح الإسناد','Sahih Isnaad':'صحيح الإسناد','Sahih - Agreed Upon':'صحيح (متفق عليه)','Sahih Muslim':'صحيح (في مسلم)','Sahih Bukhari':'صحيح (في البخاري)','Sahih - Bukhari And Muslim':'صحيح (في الصحيحين)'}
SAL='صلي الله عليه وسلم'.split()
def clean(t): return re.sub(r'\s+',' ',t.replace('‏','').replace('‏','').replace('‎','')).strip()
def split_words(r):
    ow=clean(r['full']).split()
    nw=[norm(w) for w in ow]
    k=None
    for i in range(len(nw)-3):
        if nw[i:i+4]==SAL: k=i; break
    if k is None:
        # الرواية بلا الصيغة؛ نعدّ كل الكلمات متنًا
        pairs=[(o,n) for o,n in zip(ow,nw) if n]
        return [],[o for o,_ in pairs],[n for _,n in pairs]
    chain=ow[:k]
    pairs=[(o,n) for o,n in zip(ow[k+4:],nw[k+4:]) if n]
    return chain,[o for o,_ in pairs],[n for _,n in pairs]
def gradestr(r):
    gs=r['gr']
    if r['b'] in('bukhari','muslim'): return ''
    return ' · '.join(f"{GN.get(n,n)}: {GG.get(g,g)}" for n,g in gs)
def secname(r):
    return SEC[r['b']].get(str(r['ref']['book']),'')
def tail_chain(ch):
    # أزل آخر كلمتين إن كانتا "أن/قال" لتبقى سلسلة الرواة
    return ' '.join(ch)
UCL=pickle.load(open('umdat_cl.pkl','rb'))
topics=collections.OrderedDict()
out=collections.defaultdict(list)
stats=collections.Counter()
for cid,v in enumerate(cl):
    v=sorted(v,key=lambda i:(0,)) # الأول هو الأطول
    rep=rows[v[0]]
    # الراوية الأساسية: الأطول؛ لكن نفضّل مصدرًا من الصحيحين إن كان متقاربًا في الطول
    cands=[i for i in v if rows[i]['b'] in('bukhari','muslim') and len(rows[i]['key'].split())>=0.9*len(rep['key'].split())]
    if cands: rep=rows[min(cands,key=lambda i:PRI[rows[i]['b']])]
    members=[rows[i] for i in v]
    ch0,ow0,nw0=split_words(rep)
    srcs=[]; seen=set()
    for r in sorted(members,key=lambda r:(PRI[r['b']],r['n'])):
        k=(r['b'],r['n'])
        if k in seen: continue
        seen.add(k); srcs.append(r)
    others=[]
    for r in srcs:
        if r is rep: continue
        ch,ow,nw=split_words(r)
        adds=[]
        if nw and nw0 and nw!=nw0:
            sm=difflib.SequenceMatcher(None,nw0,nw,autojunk=False)
            for tag,i1,i2,j1,j2 in sm.get_opcodes():
                if tag in('insert','replace') and 3<=(j2-j1)<=45 and (tag=='insert' or (j2-j1)>(i2-i1)+2):
                    adds.append(' '.join(ow[j1:j2]))
        e={'s':ARS[r['b']],'n':r['n']}
        if ch: e['c']=' '.join(ch)
        if adds: e['a']=adds[:2]
        g=gradestr(r)
        if g: e['g']=g
        others.append(e)
    extras=[]
    for r in members:
        for x in r.get('extra',[]):
            extras.append({'s':ARS[x['b']],'n':x['n'],'c':clean(x['full'])[:400]})
    bs={r['b'] for r in members}
    tag=''
    if 'bukhari' in bs and 'muslim' in bs: tag='متفق عليه'
    elif 'bukhari' in bs or 'muslim' in bs: tag='في الصحيحين'
    top=topic(secname(rep))
    d={'i':cid,'t':clean(rep['full']),'r':[ARS[rep['b']],rep['n']],'k':tag}
    g=gradestr(rep)
    if g: d['g']=g
    if cid in UCL: d['m']=1; d['k']='متفق عليه'
    if others: d['o']=others[:14]
    if extras: d['e']=extras[:10]
    out[top].append((PRI[rep['b']],rep['n'],d))
    stats[top]+=1
os.makedirs('/home/claude/salli-ala-nabi/public/sahih',exist_ok=True)
idx=[]
for ti,(t,l) in enumerate(sorted(out.items(),key=lambda kv:-len(kv[1]))):
    l.sort(key=lambda x:(x[0],x[1]))
    fn=f't{ti}.json'
    json.dump([d for _,_,d in l],open('/home/claude/salli-ala-nabi/public/sahih/'+fn,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
    idx.append({'id':ti,'t':t,'n':len(l)})
json.dump({'topics':idx,'src':{ARS[b]:ART[b] for b in ART},'total':sum(i['n'] for i in idx)},open('/home/claude/salli-ala-nabi/public/sahih/index.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print(idx)
