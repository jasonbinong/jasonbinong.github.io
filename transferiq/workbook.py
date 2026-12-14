"""Package two Tableau views with their CSV source."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import csv,xml.etree.ElementTree as ET
base=Path(__file__).resolve().parent
fields=next(csv.reader((base/'players.csv').open(encoding='utf8')))
cols=''
for i,f in enumerate(fields):
    kind='real' if f in ('score','ga90','value_m','fee_m') else 'integer' if f in ('minutes','goals','assists','age','next_minutes','next_ga') else 'string'
    cols+=f'<column datatype="{kind}" name="[{f}]" ordinal="{i}" />'
dims='<column datatype="string" name="[player]" role="dimension" type="nominal" />'
measures=['value_m','ga90','fee_m']
defs=dims+''.join(f'<column datatype="real" name="[{f}]" role="measure" type="quantitative" />' for f in measures)
source=f'<datasource caption="TransferIQ" inline="true" name="scouting" version="18.1"><connection class="textscan" directory="Data" filename="players.csv" password="" server=""><relation name="players.csv" table="[players#csv]" type="table"><columns character-set="utf-8" header="yes" locale="en_US" separator=",">{cols}</columns></relation></connection>{defs}</datasource>'
views=''
zones=''
for i,(name,y) in enumerate([('Output per 90 vs valuation','ga90'),('Summer fee vs valuation','fee_m')]):
    inst='<column-instance column="[player]" derivation="None" name="[none:player:nk]" pivot="key" type="nominal" />'
    for m in ['value_m',y]:
        inst+=f'<column-instance column="[{m}]" derivation="Sum" name="[sum:{m}:qk]" pivot="key" type="quantitative" />'
    views+=f'<worksheet name="{name}"><table><view><datasources><datasource caption="TransferIQ" name="scouting" /></datasources><datasource-dependencies datasource="scouting">{defs}{inst}</datasource-dependencies><aggregation value="true"/></view><style/><panes><pane selection-relaxation-option="selection-relaxation-allow"><view><breakdown value="auto"/></view><mark class="Circle"/><encodings><lod column="[scouting].[none:player:nk]"/></encodings><style/></pane></panes><rows>[scouting].[sum:{y}:qk]</rows><cols>[scouting].[sum:value_m:qk]</cols></table></worksheet>'
    zones+=f'<zone h="100000" id="{i+1}" name="{name}" w="50000" x="{i*50000}" y="0"/>'
xml=f'<workbook original-version="18.1" version="18.1" xmlns:user="http://www.tableausoftware.com/xml/user"><preferences/><datasources>{source}</datasources><worksheets>{views}</worksheets><dashboards><dashboard name="TransferIQ"><style/><size maxheight="650" maxwidth="1100" minheight="650" minwidth="1100"/><zones>{zones}</zones></dashboard></dashboards></workbook>'
assert len(ET.fromstring(xml).findall('.//worksheet'))==2
with ZipFile(base/'TransferIQ.twbx','w',ZIP_DEFLATED) as z:
    z.writestr('TransferIQ.twb',xml)
    z.write(base/'players.csv','Data/players.csv')
with ZipFile(base/'TransferIQ.twbx') as z:
    assert z.testzip() is None and z.read('Data/players.csv')==(base/'players.csv').read_bytes()
