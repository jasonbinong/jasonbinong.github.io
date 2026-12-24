"""Run with python forecast.py path/to/transfermarkt-datasets.duckdb"""
import sys,json,duckdb,numpy as np
from pathlib import Path
root=Path(__file__).parent
db=duckdb.connect(sys.argv[1],read_only=True)
rows=db.execute("""
WITH seasons AS (
 SELECT a.player_id, cast(g.season as int)+1 AS y,
 sum(a.minutes_played) AS mins, sum(a.goals) AS goals, sum(a.assists) AS assists,
 first(g.competition_id order by a.date desc,a.game_id desc) AS league
 FROM appearances a JOIN games g ON a.game_id=cast(g.game_id as bigint)
 WHERE g.competition_id IN ('GB1','FR1','ES1','IT1','L1')
 AND a.minutes_played>0 AND cast(g.season as int) between 2012 and 2024
 AND a.date<make_date(cast(g.season as int)+1,6,1)
 GROUP BY 1,2 HAVING sum(a.minutes_played)>=900
), prices AS (
 SELECT player_id,year(date)+if(month(date)=12,1,0) AS y,
 first(market_value_in_eur order by date desc,market_value_in_eur desc)/1e6 AS price
 FROM player_valuations WHERE month(date) in (12,1,2,3,4,5) GROUP BY 1,2
)
SELECT s.*,p.name,p.sub_position AS role,
 date_part('year',age(make_date(s.y,6,1),p.date_of_birth)) as years,
 v.price AS cost,n.price AS outcome
FROM seasons s JOIN players p USING(player_id)
JOIN prices v ON v.player_id=s.player_id AND v.y=s.y
LEFT JOIN prices n ON n.player_id=s.player_id AND n.y=s.y+1
WHERE years between 18 and 25 AND v.price>0
AND p.sub_position in ('Centre-Forward','Left Winger','Right Winger','Second Striker','Attacking Midfield')
ORDER BY s.y,s.player_id
""").fetchall()
data=[]
for pid,y,m,g,a,l,name,r,age,cost,out in rows:
    data.append(dict(id=pid,year=y,minutes=int(m),ga=round(90*(g+a)/m,3),league=l,name=name,role=r,age=age,cost=cost,out=out))
assert len({(p['id'],p['year']) for p in data})==len(data)

def features(p):
    return [np.log(p['cost']),p['age'],np.log(p['minutes']),p['ga']]+[
        float(p['league']==k) for k in ['L1','FR1','IT1','GB1','ES1']]+[float(p['role']==r) for r in ['Centre-Forward','Left Winger','Right Winger','Second Striker','Attacking Midfield']]

reports={}
for y in range(2022,2026):
    train=[p for p in data if p['year']<y and p['out'] and p['out']>0]
    test=[p for p in data if p['year']==y]
    X=np.array(list(map(features,train)))
    mu,sd=X.mean(0),X.std(0)
    X=(X-mu)/sd
    target=np.log([p['out']/p['cost'] for p in train])
    beta=np.linalg.solve(X.T@X+10*np.eye(X.shape[1]),X.T@(target-target.mean()))
    for p in test:
        growth=target.mean()+((features(p)-mu)/sd)@beta
        p['forecast']=round(float(p['cost']*np.exp(growth)),3)
    known=[p for p in test if p['out'] is not None]
    def mae(field):
        return round(sum(abs(p[field]-p['out']) for p in known)/len(known),2)
    reports[y]=dict(n=len(train),known=len(known),model=mae('forecast'),base=mae('cost'),players=test)
    print(y,len(train),len(test),len(known),mae('forecast'),mae('cost'))
(root/'forecasts.json').write_text(json.dumps(reports,allow_nan=False,separators=(',',':')),encoding='utf8')
