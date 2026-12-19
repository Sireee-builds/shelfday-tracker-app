from pypdf import PdfReader
from pathlib import Path
for name in ['sample-report','attention','perfume','private-check','many','qa-profile/test-report']:
    doc=PdfReader(name+'.pdf')
    text="\n".join(p.extract_text() for p in doc.pages)
    assert 'Shelfday' in text and not doc.attachments
    assert not any(secret in text for secret in ['PRIVATE-ROOM','PRIVATE-NOTE','ARCHIVEDITEM','Dressing table','Fridge door'])
    if name in ('sample-report','qa-profile/test-report'):
        assert '7 entries' in text and '8 units' in text and 'Oat milk' in text
    if name=='attention':
        assert 'Greek yogurt' in text and 'Daily vitamins' not in text
    if name=='perfume':
        assert '1 entry' in text and 'Jasmine' in text and 'Oat milk' not in text
    if name=='private-check':
        assert 'Jasmine' in text
    if name=='many':
        assert '60 entries' in text and len(doc.pages)>2
        assert all('Page '+str(i+1) in p.extract_text() for i,p in enumerate(doc.pages))
    print(name,len(doc.pages),'passed')
for lang, title in [('fil','Ulat ng bisa'),('id','Laporan kedaluwarsa'),('es','Informe de caducidad'),('fr','Rapport des échéances'),('pt-BR','Relatório de validade'),('en','Expiry report')]:
    doc=PdfReader('lang-'+lang+'.pdf')
    page=doc.pages[0].extract_text()
    assert title in page and 'Calendar' in page and 'Settings' not in page and 'Food & drink' not in page.split('Calendar')[0]
    print(lang,'localized report passed')

