from pathlib import Path
import sys,duckdb,sqlglot,json,csv
root=Path(__file__).resolve().parent
db=duckdb.connect(sys.argv[1],read_only=True)
query=sqlglot.parse_one((root/'scouting.sql').read_text(),read='bigquery')
for table in query.find_all(sqlglot.exp.Table):
    table.set('db',None)
rows=db.execute(query.sql(dialect='duckdb'))
cols=[x[0] for x in rows.description]
data=[dict(zip(cols,row)) for row in rows.fetchall()]
assert len(data)==len(set(x['player_id'] for x in data))>50
for x in data:
    assert x['minutes']>=900 and 18<=x['age']<=25 and str(x['valued'])<'2025-06-01'
    assert abs(x['ga90']-90*(x['goals']+x['assists'])/x['minutes'])<0.00001
    for k in ['score','value_m','fee_m','ga90']:
        if x[k]!=None:x[k]=round(float(x[k]),3)
with (root/'players.csv').open('w',newline='',encoding='utf8') as f:
    w=csv.DictWriter(f,fieldnames=cols)
    w.writeheader()
    w.writerows(data)
(root/'players.js').write_text('const players='+json.dumps(data,default=str)+';',encoding='utf8')
pool=[x for x in data if x['value_m']<=20]
print(len(data),len(pool),sum(bool(x['fee_m']) for x in pool))
for x in pool[:10]:print(*(x[k] for k in ['player','club','value_m','ga90','fee_m','next_minutes','next_ga']))
