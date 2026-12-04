import re
DIA=re.compile(r'[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]')
def norm(s):
    s=DIA.sub('',s)
    s=s.replace('ٱ','ا').replace('أ','ا').replace('إ','ا').replace('آ','ا').replace('ى','ي').replace('ة','ه').replace('ـ','')
    s=re.sub(r'[‌‍‏‎‏]',' ',s)
    s=re.sub(r'[^ء-ي0-9 ]',' ',s)
    return re.sub(r'\s+',' ',s).strip()
