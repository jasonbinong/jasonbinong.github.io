import duckdb,sys,json,re
from pathlib import Path
root=Path(__file__).resolve().parent
db=duckdb.connect(sys.argv[1],read_only=True,config={'enable_external_access':False})
players={}
for row in db.execute((root/'directory.sql').read_text()).fetchall():
    pid,name,pos,role,nation,age,foot,url,*team=row
    assert name and team[1],row
    if not re.fullmatch(r'https://www\.transfermarkt\.co\.uk/[\w-]+/profil/spieler/'+str(pid),url or ''):
        url=None
    p=players.setdefault(pid,dict(id=pid,name=name,pos=pos,role=role,nation=nation,age=age,foot=foot,url=url,teams=[],values=[],moves=[]))
    p['teams'].append(team)
for pid,day,v in db.sql("""SELECT player_id,date,max(market_value_in_eur) FROM player_valuations
 WHERE date BETWEEN DATE '2023-07-01' AND DATE '2026-06-30' AND market_value_in_eur>0
 GROUP BY player_id,date ORDER BY player_id,date""").fetchall():
    if pid in players:players[pid]['values'].append([str(day),v])
for pid,day,a,b,fee in db.sql("""SELECT player_id,transfer_date,from_club_name,to_club_name,transfer_fee
 FROM transfers WHERE transfer_date BETWEEN DATE '2023-07-01' AND DATE '2026-06-30'
 ORDER BY player_id,transfer_date DESC,to_club_id""").fetchall():
    if pid in players:players[pid]['moves'].append([str(day),a,b,int(fee) if fee is not None else None])
teams={(s[0],s[1]) for p in players.values() for s in p['teams']}
print(len(players),len(teams),sum(bool(p['url']) for p in players.values()),sum(bool(p['values']) for p in players.values()))
print([(k,len([t for t in teams if t[0]==k])) for k in sorted(set(t[0] for t in teams))])
assert len(teams)==96 and len(players)>2300
assert sum(s[5] for p in players.values() for s in p['teams'])==db.sql("""SELECT sum(minutes_played) FROM appearances JOIN games USING(game_id)
 WHERE season='2025' AND games.competition_id IN ('GB1','ES1','IT1','L1','FR1')""").fetchall()[0][0]
(root/'directory.json').write_text(json.dumps(list(players.values()),ensure_ascii=False,separators=(',',':')),encoding='utf8')
