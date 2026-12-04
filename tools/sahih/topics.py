import re
RULES=[
('الجنائز',r'funeral|janaiz|janazah|burial|jana.?iz'),
('الإيمان والعقيدة',r'faith|belief|iman|sunnah$|the book of the sunnah|tawhid|oneness|divine decree|predestination|qadar|destiny|knowledge|ilm|introduction|revelation|virtues of the quran|quran|interpretation|tafsir|recitation|readings|commentary'),
('الطهارة',r'purif|ablution|wudu|ghusl|bathing|tayammum|menstru|water|taharah|purity|istihadah'),
('الصلاة',r'prayer|salat|salah|adhan|call to prayer|friday|jumu|witr|mosque|masjid|eclipse|rain|istisqa|fear|\beid|\bids\b|taraweeh|night prayer|tahajjud|prostration|forgetfulness|qibla|times of|tatbiq|actions while'),
('الزكاة والصدقة',r'zakat|zakah|charity|alms|sadaqa'),
('الصيام والاعتكاف',r'fasting|siyam|sawm|i.?tikaf|ramadan|retreat'),
('الحج والعمرة',r'hajj|pilgrimage|umrah|umra|ihram|manasik|rites'),
('البيوع والمعاملات',r'sales|trade|business|transaction|commerce|loan|debt|pledge|mortgage|rent|hire|partnership|agriculture|sharecrop|deposit|bailment|gift|endow|waqf|wills|bequest|inheritance|faraid|preemption|shuf|usury|riba|musaqat|muzara|wakala|agency|buyu|bargain|pawn|lost|found|judicial|judgment|judgement|judge|decision|rulings|legal|court|oath|vows|expiation|manumission|emancipating|slaves|mukatab|mudabbar|setting free|kafalah|khusoomaat|oppressions|mortgaging|makaatib|witnesses|peacemaking|conditions|tricks|wages|ijarah|qirad|fara.?id|presents|ruqba|wala|musaqah|pre-?emption|general subjects'),
('النكاح والأسرة',r'marriage|nikah|divorce|talaq|suckling|breast|nursing|maintenance|custody|lian|marriage|wedding|women|khul|bridal|dower|curses|supporting the family'),
('الجهاد والسير',r'jihad|military|expedition|conquest|war|fighting|battle|booty|spoils|khums|fai|jizya|jizyah|distribution of al-fay|bay.?ah|amir|leadership|caliphate|government|command|governance|ghazw|maghazi'),
('الحدود والدماء',r'punishment|hudud|blood money|diyat|retaliation|qisas|murder|apostates|crimes|prescribed|thief|cutting off|fara. and al-.atirah'),
('الأطعمة والأشربة',r'food|drink|beverage|meal|eating|slaughter|sacrifice|udhiyah|hunting|aqiqah|animals|game|dhabaih|dhaba|ate|horses|races|shooting|wolf'),
('اللباس والزينة',r'dress|clothing|clothes|adornment|jewel|perfume|hair|ring|footwear|shoes|garment|combing|beauty|painting|statues|pictures'),
('الآداب والأخلاق',r'manner|etiquette|adab|good manners|manners|greeting|salam|asking permission|permission|conduct|virtue|righteousness|kindness|relations|ties|riqaq|heart|softening|piety|zuhd|asceticism|dua|supplication|remembrance|dhikr|invocation|repentance|forgiveness|etiquette|sneez|yawn|poetry|speech|joking|sleeping|dreams|visions|vision|medicine|disease|sick|patients|treatment|charms|omens|magic|sorcery|physician|hot baths|hammam|traveling|parables|seeking refuge|evil eye|good character|wishes|correct words|accepting information|decree'),
('الفتن وأشراط الساعة',r'tribulation|trial|fitan|fitna|end of time|signs|hour|judgment day|resurrection|paradise|hell|heaven|jannah|intercession|hereafter|death|grave|dajjal|portents|asharat|day of|mahdi|afflictions|jahannam|madina'),
('السيرة والفضائل',r'merits|virtues of|companions|prophet|biograph|sira|prophets|manaqib|fadail|fada.?il|jewish|hijra|emigration|anecdotes|history|creation|beginning|tarikh|tribes'),
]
def topic(name):
    n=(name or '').lower()
    for t,rx in RULES:
        if re.search(rx,n): return t
    return 'متفرقات'
