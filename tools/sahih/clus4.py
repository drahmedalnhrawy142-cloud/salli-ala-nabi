import pickle,collections,math,random,sys
rows=pickle.load(open('rows2.pkl','rb')); N=len(rows)
STOP=set('من في علي عن ان الي الله رسول النبي صلي وسلم عليه قال قالت ما لا و'.split())
docs=[[w for w in r['key'].split() if w not in STOP] for r in rows]
df=collections.Counter(w for d in docs for w in set(d))
idf={w:math.log(N/(1+c)) for w,c in df.items()}
vec=[]
for d in docs:
    tf=collections.Counter(d); v={w:(1+math.log(c))*idf[w] for w,c in tf.items()}
    n=math.sqrt(sum(x*x for x in v.values())) or 1; vec.append({w:x/n for w,x in v.items()})
T=float(sys.argv[1]) if len(sys.argv)>1 else 0.6
order=sorted(range(N),key=lambda i:-len(rows[i]['key'].split()))
reps=[];inv=collections.defaultdict(list);clusters=[];low=[]
for i in order:
    v=vec[i]
    if len(docs[i])<3:   # متون قصيرة جدًا: مطابقة تامة فقط
        best=None;bs=0
        for c,r in enumerate(reps):
            pass
    acc=collections.defaultdict(float)
    for w,x in v.items():
        for c in inv.get(w,()): acc[c]+=x*vec[reps[c]].get(w,0)
    best=None;bs=0
    for c,s in acc.items():
        L=len(docs[reps[c]])/max(1,len(docs[i]))
        if s>bs and L<=3.5 and s>=T: best,bs=c,s
    if best is None:
        best=len(reps);reps.append(i);clusters.append([])
        for w in v:
            if df[w]<400: inv[w].append(best)
    elif bs<T+0.1: low.append((i,reps[best],bs))
    clusters[best].append(i)
print('T',T,'clusters',len(clusters),'multi-book',sum(1 for c in clusters if len({rows[i]['b'] for i in c})>1),'both sahihayn',sum(1 for c in clusters if {'bukhari','muslim'}<={rows[i]['b'] for i in c}))
pickle.dump(clusters,open('clusters3.pkl','wb'))
random.seed(7)
for i,r,s in random.sample(low,min(8,len(low))):
    print(round(s,2),'|',rows[i]['b'],rows[i]['key'][:110],'||',rows[r]['b'],rows[r]['key'][:110])
