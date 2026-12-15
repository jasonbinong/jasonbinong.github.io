from pathlib import Path
from datetime import datetime, timezone
import csv,json,urllib.request
root=Path(__file__).resolve().parent
target=root/'season.json'
old=json.loads(target.read_text(encoding='utf8')) if target.exists() else {}
now=datetime.now(timezone.utc)
today=now.date().isoformat()
year=now.year-int(now.month<7)
def season(y):
    return f'{y%100:02d}{(y+1)%100:02d}'
out={}
for league,code in dict(GB1='E0',ES1='SP1',IT1='I1',L1='D1',FR1='F1').items():
    url=f'https://www.football-data.co.uk/mmz4281/{season(year)}/{code}.csv'
    with urllib.request.urlopen(url,timeout=30) as response:
        games=csv.DictReader(response.read().decode('utf-8-sig').splitlines())
    results=[]
    for game in games:
        if not game.get('Date') or not game.get('FTHG') or not game.get('FTAG'):continue
        day=datetime.strptime(game['Date'],'%d/%m/%Y').date().isoformat()
        if day>today or not f'{year}-07-01'<=day<f'{year+1}-07-01':continue
        score=[int(game['FTHG']),int(game['FTAG'])]
        if len(score)!=2 or not all(type(v)==int and 0<=v<50 for v in score):raise ValueError(game)
        results.append([day,game['HomeTeam'],game['AwayTeam'],*score])
    results.sort(reverse=True)
    prior=old.get('games',{}).get(league,[])
    if not results or (prior and results[0][0]<prior[0][0]):raise ValueError(league)
    if old.get('year')==year and len(results)<len(prior):raise ValueError('Incomplete feed '+league)
    if len({tuple(r[:3]) for r in results})!=len(results):raise ValueError('Duplicate match '+league)
    out[league]=results
    print(league,len(results),results[0][0])
if out!=old.get('games') or old.get('checked','')[:10]!=today:
    target.write_text(json.dumps(dict(year=year,checked=now.isoformat(timespec='minutes'),games=out),ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
