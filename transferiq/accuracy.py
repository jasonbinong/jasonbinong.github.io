"""Build a separate Tableau workbook from held-out player-season predictions."""
from pathlib import Path
import json,csv
root=Path(__file__).parent
data=json.loads((root/'forecasts.json').read_text())
with (root/'accuracy.csv').open('w',newline='',encoding='utf8') as f:
    w=csv.writer(f)
    w.writerow(['player','Observed','Unchanged','Ridge','Forest','XGBoost'])
    for year,r in data.items():
        for p in r['players']:
            if p['out'] is not None:
                w.writerow([f"{p['name']} / {year} / {p['id']}",p['out'],p['cost'],p['forecast'],p['forest'],p['boost']])
"""Package four Tableau views with their CSV source."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import csv,xml.etree.ElementTree as ET
base=Path(__file__).resolve().parent
fields=next(csv.reader((base/'accuracy.csv').open(encoding='utf8')))
cols=''
for i,f in enumerate(fields):
    kind='string' if f=='player' else 'real'
    cols+=f'<column datatype="{kind}" name="[{f}]" ordinal="{i}" />'
dims='<column datatype="string" name="[player]" role="dimension" type="nominal" />'
measures=['Observed','Ridge','Forest','XGBoost','Unchanged']
defs=dims+''.join(f'<column datatype="real" name="[{f}]" role="measure" type="quantitative" />' for f in measures)
source=f'<datasource caption="TransferIQ" inline="true" name="scouting" version="18.1"><connection class="textscan" directory="Data" filename="accuracy.csv" password="" server=""><relation name="accuracy.csv" table="[accuracy#csv]" type="table"><columns character-set="utf-8" header="yes" locale="en_US" separator=",">{cols}</columns></relation></connection>{defs}</datasource>'
views=''
zones=''
for i,(name,y) in enumerate([('Observed vs '+k,k) for k in measures[1:]]):
    inst='<column-instance column="[player]" derivation="None" name="[none:player:nk]" pivot="key" type="nominal" />'
    for m in ['Observed',y]:
        inst+=f'<column-instance column="[{m}]" derivation="Sum" name="[sum:{m}:qk]" pivot="key" type="quantitative" />'
    views+=f'<worksheet name="{name}"><table><view><datasources><datasource caption="TransferIQ" name="scouting" /></datasources><datasource-dependencies datasource="scouting">{defs}{inst}</datasource-dependencies><aggregation value="true"/></view><style/><panes><pane selection-relaxation-option="selection-relaxation-allow"><view><breakdown value="auto"/></view><mark class="Circle"/><encodings><lod column="[scouting].[none:player:nk]"/></encodings><style/></pane></panes><rows>[scouting].[sum:{y}:qk]</rows><cols>[scouting].[sum:Observed:qk]</cols></table></worksheet>'
    zones+=f'<zone h="50000" id="{i+1}" name="{name}" w="50000" x="{i%2*50000}" y="{i//2*50000}"/>'
xml=f'<workbook original-version="18.1" version="18.1" xmlns:user="http://www.tableausoftware.com/xml/user"><preferences/><datasources>{source}</datasources><worksheets>{views}</worksheets><dashboards><dashboard name="TransferIQ"><style/><size maxheight="650" maxwidth="1100" minheight="650" minwidth="1100"/><zones>{zones}</zones></dashboard></dashboards></workbook>'
assert len(ET.fromstring(xml).findall('.//worksheet'))==4
with ZipFile(base/'Accuracy.twbx','w',ZIP_DEFLATED) as z:
    z.writestr('Accuracy.twb',xml)
    z.write(base/'accuracy.csv','Data/accuracy.csv')
with ZipFile(base/'Accuracy.twbx') as z:
    assert z.testzip() is None and z.read('Data/accuracy.csv')==(base/'accuracy.csv').read_bytes()
