import duckdb,json,sys,unicodedata
from pathlib import Path
from collections import defaultdict
root=Path(__file__).parent
def norm(name):
    return ''.join(c for c in unicodedata.normalize('NFD',name.lower()) if c.isalnum())
lookup=defaultdict(list)
ids={p['id'] for p in json.loads((root/'directory.json').read_bytes())}
db=duckdb.connect(sys.argv[2],read_only=True)
for pid,name,dob in db.sql('SELECT player_id,name,date_of_birth FROM players').fetchall():
    if pid in ids and dob and name:lookup[(norm(name),str(dob.date()))].append(pid)
links={}
for f in Path(sys.argv[1]).glob('*roster*'):
    for p in json.loads(f.read_bytes())['athletes']:
        found=lookup[norm(p['displayName']),(p.get('dateOfBirth') or '')[:10]]
        if len(found)==1:links[p['id']]=found[0]
assert len(set(links.values()))==len(links)
print(len(links),links.get('253989'),links.get('231388'))
(root/'links.json').write_text(json.dumps(links,sort_keys=True))
