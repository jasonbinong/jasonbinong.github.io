"""Select credited Commons portraits only where the biography matches the roster birthday."""
import json,urllib.parse,urllib.request,re,html,time,glob,unicodedata,sys
from pathlib import Path
root=Path(__file__).parent
def api(host,**kw):
    time.sleep(.5)
    url='https://'+host+'/w/api.php?'+urllib.parse.urlencode(dict(action='query',format='json',formatversion=2,**kw))
    req=urllib.request.Request(url,headers={'User-Agent':'TransferIQ/1.0 (https://jasonbinong.github.io/transferiq/)'})
    return json.load(urllib.request.urlopen(req,timeout=25))['query']['pages']
def norm(s):return ''.join(c for c in unicodedata.normalize('NFD',s.lower()) if c.isalnum())
birth={int(p['id']):p.get('dateOfBirth','')[:10] for f in Path(sys.argv[1]).glob('*roster*') for p in json.loads(f.read_bytes())['athletes']}
people=json.loads((root/'current.json').read_bytes())['players']
people.sort(key=lambda p:p['teams'][0][6] or 0,reverse=True)
photos={}
for start in range(0,100,20):
    group={norm(p['name']):p['id'] for p in people[start:start+20]}
    names='|'.join(p['name'] for p in people[start:start+20])
    pages=api('en.wikipedia.org',titles=names,prop='pageimages|extracts',piprop='name',pilimit=20,exintro=1,explaintext=1,exlimit=20,exchars=550)
    files={}
    for page in pages:
        pid=group.get(norm(page['title']))
        if not pid or not birth.get(pid) or not page.get('pageimage'):continue
        y,m,d=birth[pid].split('-')
        import calendar
        if f'{int(d)} {calendar.month_name[int(m)]} {y}' not in page.get('extract',''):continue
        files[page['pageimage'].replace('_',' ')]=pid
    if not files:continue
    for pg in api('commons.wikimedia.org',titles='|'.join('File:'+n for n in files),prop='imageinfo',iiprop='url|extmetadata',iiurlwidth=250):
        pid=files.get(pg['title'][5:])
        if not pid or not pg.get('imageinfo'):continue
        info=pg['imageinfo'][0]
        meta=info['extmetadata']
        def val(k):return meta.get(k,{}).get('value','')
        author=' '.join(html.unescape(re.sub('<[^>]*>','',val('Artist'))).split())
        if not author or len(author)>150 or not val('LicenseShortName').startswith(('CC BY','CC0')):continue
        if not info.get('thumburl','').startswith(('https://thumb.wikimedia.org/','https://upload.wikimedia.org/')):continue
        photos[pid]=[info['thumburl'].split('?')[0],info['descriptionurl'],author,val('LicenseShortName'),val('LicenseUrl').replace('http:','https:')]
    print(len(photos),flush=True)
    (root/'photos.json').write_text(json.dumps(photos),encoding='utf8')
