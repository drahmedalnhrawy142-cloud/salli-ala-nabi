import pickle,re,collections
rows=pickle.load(open('rows.pkl','rb'))
def norm(s):
    from prep_norm import norm as n; return n(s)
SAL='صلي الله عليه وسلم'
out=[]; attach=0
last={}
for r in rows:
    nf=norm(r['full'].replace('‏',' '))
    k=nf.find(SAL)
    if k<0 or (('بهذا الاسناد' in nf or 'بمثله' in nf or 'مثله' in nf[-30:]) and len(nf)<260):
        # طريق إضافية بلا متن مستقل: نلحقها بالحديث السابق في نفس الكتاب
        p=last.get(r['b'])
        if p is not None:
            p.setdefault('extra',[]).append(r); attach+=1; continue
    r['key']=nf[k+len(SAL):].strip() if k>=0 else r['nm']
    # بقيّة المتن بعد "صلى الله عليه وسلم" بلا تعليقات الراوي اللاحقة
    r['key']=r['key'] if len(r['key'].split())>=2 else r['nm']
    # رأس الإسناد: ما قبل أول "صلى الله عليه وسلم"
    last[r['b']]=r
    out.append(r)
print(len(rows),'->',len(out),'attached extra chains',attach)
pickle.dump(out,open('rows2.pkl','wb'))
