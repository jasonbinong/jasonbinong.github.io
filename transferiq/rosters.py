import json, urllib.request, time, re, datetime, sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
root=Path(__file__).parent
base='https://site.api.espn.com/apis/site/v2/sports/soccer/'
cache=Path(sys.argv[1]) if len(sys.argv)>1 else None
def read(path):
    f=cache/re.sub(r'[^a-zA-Z0-9]','_',path) if cache else None
    if f and f.exists():return json.loads(f.read_bytes())
    for attempt in range(3):
        try:
            with urllib.request.urlopen(base+path,timeout=24) as r: data=json.load(r)
            if f:
                f.parent.mkdir(exist_ok=True)
                f.write_text(json.dumps(data))
            return data
        except OSError:
            if attempt==2:raise
            time.sleep(3+attempt*5)
def squad(args):
    league,code,team=args
    data=read(f'{code}/teams/{team}/roster?season=2026')
    if data['season']['year']!=2026 or str(data['team']['id'])!=team:raise ValueError(args)
    club=data['team']['displayName']
    rows=[]
    for p in data['athletes']:
        stats={s['name']:int(s['value']) for c in (p.get('statistics') or {}).get('splits',{}).get('categories',[]) for s in c['stats'] if s.get('value') is not None}
        apps=stats.get('appearances')
        role=p.get('position',{}).get('name')
        pos={'Forward':'Attack','Midfielder':'Midfield','Goalkeeper':'Goalkeeper','Defender':'Defender'}.get(role,'Unlisted')
        color=data['team'].get('color','')
        rows.append(dict(id=int(p['id']),name=p['displayName'],pos=pos,role=role,nation=p.get('citizenship'),age=p.get('age'),jersey=p.get('jersey'),color=color if re.fullmatch('[0-9A-Fa-f]{6}',color or '') else '497662',teams=[[league,club,None,apps,None,None,stats.get('totalGoals'),stats.get('goalAssists')]]))
    if len(rows)<11 or not any(p['teams'][0][3] for p in rows):raise ValueError(args)
    return rows
tasks=[]
for league,code,n in [('GB1','eng.1',20),('ES1','esp.1',20),('IT1','ita.1',20),('L1','ger.1',18),('FR1','fra.1',18)]:
    teams=read(code+'/teams?limit=100')['sports'][0]['leagues'][0]['teams']
    if len(teams)!=n:raise ValueError((code,len(teams)))
    tasks.extend((league,code,str(t['team']['id'])) for t in teams)
with ThreadPoolExecutor(4) as pool:
    rows=[p for squadrows in pool.map(squad,tasks) for p in squadrows]
if len(rows)<2000:raise ValueError('Incomplete roster')
if len({p['id'] for p in rows})!=len(rows):raise ValueError('Duplicate player IDs')
apps=[p['teams'][0][3] for p in rows]
if apps.count(None)>len(rows)*.2 or any(a is not None and not 0<=a<=40 for a in apps):
    raise ValueError('Unexpected appearance coverage')
rows.sort(key=lambda p:(p['id'],p['teams'][0][1]))
print(len(rows),len(set(p['id'] for p in rows)),set(p['role'] for p in rows))
print([p for p in rows if p['name']=='Erling Haaland'])
(root/'current.json').write_text(json.dumps(dict(year=2026,date=str(datetime.datetime.now(datetime.timezone.utc).date()),players=rows),ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
