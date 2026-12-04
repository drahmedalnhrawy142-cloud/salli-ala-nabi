import pickle,json,glob,re,collections,sys,math
sys.path.insert(0,'/home/claude/work')
from prep_norm import norm
rows=pickle.load(open('rows2.pkl','rb')); cl=pickle.load(open('clusters3.pkl','rb'))
N=len(rows); where={}
for ci,v in enumerate(cl):
    for i in v: where[i]=ci
STOP=set('من في علي عن ان الي الله رسول النبي صلي وسلم عليه قال قالت ما لا و'.split())
docs=[[w for w in r['key'].split() if w not in STOP] for r in rows]
df=collections.Counter(w for d in docs for w in set(d)); idf={w:math.log(N/(1+c)) for w,c in df.items()}
vec=[];inv=collections.defaultdict(list)
for i,d in enumerate(docs):
    tf=collections.Counter(d); v={w:(1+math.log(c))*idf[w] for w,c in tf.items()}
    n=math.sqrt(sum(x*x for x in v.values())) or 1; v={w:x/n for w,x in v.items()}; vec.append(v)
    for w in v:
        if df[w]<400: inv[w].append(i)
items=[]
for f in glob.glob('/home/claude/salli-ala-nabi/public/library/umdat/k*.json'):
    d=json.load(open(f,encoding='utf-8'))
    for b in d['b']:
        for e in b['e']:
            m=re.findall(r'\(\((.+?)\)\)',e)
            if m and re.match(r'^\(\d+\)',e): items.append(' '.join(m))
ucl=set(); both=0; hit=0; chk=collections.Counter()
for t in items:
    ws=[w for w in norm(t).split() if w not in STOP]
    tf=collections.Counter(ws); q={w:(1+math.log(c))*idf.get(w,math.log(N)) for w,c in tf.items()}
    n=math.sqrt(sum(x*x for x in q.values())) or 1; q={w:x/n for w,x in q.items()}
    acc=collections.defaultdict(float)
    for w,x in q.items():
        for i in inv.get(w,()): acc[i]+=x*vec[i].get(w,0)
    good=[(s,i) for i,s in acc.items() if s>=0.55]
    if not good: continue
    hit+=1
    cs={where[i] for s,i in good}
    for c in cs: ucl.add(c)
    bs={rows[i]['b'] for c in cs for i in cl[c]}
    both+= ('bukhari' in bs and 'muslim' in bs)
print('umdat',len(items),'hit',hit,'both-in-hit-clusters',both,'clusters flagged',len(ucl))
pickle.dump(ucl,open('umdat_cl.pkl','wb'))
