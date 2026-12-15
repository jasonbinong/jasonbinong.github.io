from pathlib import Path
from datetime import datetime, timezone
import csv,json,urllib.request
root=Path(__file__).resolve().parent
target=root/'results.json'
old=json.loads(target.read_text(encoding='utf8')) if target.exists() else {}
today=datetime.now(timezone.utc).date().isoformat()
out={}
for league,code in dict(GB1='E0',ES1='SP1',IT1='I1',L1='D1',FR1='F1').items():
    url=f'https://www.football-data.co.uk/mmz4281/2627/{code}.csv'
    with urllib.request.urlopen(url,timeout=30) as response:
        games=csv.DictReader(response.read().decode('utf-8-sig').splitlines())
    results=[]
    for game in games:
        if not game.get('Date') or not game.get('FTHG') or not game.get('FTAG'):continue
        day=datetime.strptime(game['Date'],'%d/%m/%Y').date().isoformat()
        if day>today:continue
        score=[int(game['FTHG']),int(game['FTAG'])]
        if len(score)!=2 or not all(type(v)==int and 0<=v<50 for v in score):raise ValueError(game)
        results.append([day,game['HomeTeam'],game['AwayTeam'],*score])
    results.sort(reverse=True)
    if not results or (old.get(league) and results[0][0]<old[league][0][0]):raise ValueError(league)
    out[league]=results[:12]
    print(league,len(results),results[0][0])
target.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
