"""Executive brief for the 2022–25 backtest."""
import json
from pathlib import Path
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.utils import simpleSplit
root=Path(__file__).parent
reports=json.loads((root/'forecasts.json').read_text())
pdf=Canvas(str(root/'TransferIQ-report.pdf'),pagesize=(612,792))
pdf.setTitle('TransferIQ | A €20m recruitment decision')
pdf.setAuthor('Jason Binong')
ink='#102e25'
green='#167253'
lime='#c1fa76'
def box(x,y,w,h,c):
    pdf.setFillColor(c)
    pdf.rect(x,y,w,h,stroke=0,fill=1)
def label(x,y,t,size=11,c=ink,b=False):
    pdf.setFillColor(c)
    pdf.setFont('Helvetica-Bold' if b else 'Helvetica',size)
    assert pdf.stringWidth(t,'Helvetica-Bold' if b else 'Helvetica',size)<600-x,t
    pdf.drawString(x,y,t)
def para(y,t):
    for line in simpleSplit(t,'Helvetica',11,515):
        label(46,y,line)
        y-=16
def header(n,title):
    box(0,648,612,144,ink)
    label(46,745,'TRANSFERIQ     /     FOOTBALL RESEARCH                                   JASON BINONG',11,lime,True)
    label(46,689,title,26,'white',True)
    box(46,56,520,1,green)
    label(46,34,'Transfermarkt archive   /   Analysis and data at jasonbinong.github.io/transferiq/',9,green)
    pdf.linkURL('https://jasonbinong.github.io/transferiq/',(44,25,500,52))
    label(539,34,f'0{n} / 02',9,green)
header(1,'How far can a €20m budget go?')
label(46,610,'Check the asking price before sending a scout.',18,ink,True)
para(580,'In June 2025, 138 of 244 young attackers had estimated values within budget. Only 32 had a positive fee recorded that summer. Eleven exceeded €20m. The remaining 106 players lack a qualifying price, so the observed share cannot be applied to the whole shortlist.')
for i in range(32):
    box(46+16.25*i,485,13,26,green if i<11 else '#dcece4')
label(46,463,'11 above budget',10,green,True)
label(230,463,'21 at or below budget',10,ink)
label(46,416,'Separate the two decisions',17,ink,True)
para(390,'For affordability, ask the selling club. Stuttgart’s Nick Woltemade was valued at €17m and moved for €75m. A regression on 67 recorded deals across all budgets averaged €9.24m in absolute error, slightly worse than the €8.94m error from using valuations directly.')
para(313,'For development potential, compare one-year valuations. Across 665 tracked player-seasons, Ridge reduced mean absolute error by about €0.51m against unchanged values. That modest advantage supports a second look at a player, not a bid.')
box(46,105,520,129,'#e8f3eb')
label(62,206,'RECRUITMENT CHECKLIST',10,green,True)
for i,t in enumerate(['Screen for age, playing time and attacking output within the cap.','Compare model estimates and review video for role and tactical fit.','Verify availability, fee structure and wages before committing funds.']):
    label(62,179-i*24,str(i+1)+'    '+t,11,ink)
pdf.showPage()
header(2,'Which forecasts held up?')
label(46,612,'Mean absolute error in € millions',17,ink,True)
label(46,589,'Lower is better. Tracked counts include only players with a following valuation.',11)
for i,row in enumerate([['June','Tracked','Unchanged','Ridge','Forest','XGBoost']]+[[y,str(r['known'])+'/'+str(len(r['players'])),*r['metrics'].values()] for y,r in reports.items()]+[['Pooled','665/773',9.31,8.80,8.97,9.21]]):
    y=554-27*i
    if i%2==0: box(46,y-8,520,26,'#edf5ef')
    for j,(x,v) in enumerate(zip([54,126,209,310,390,475],row)):
        win=i and j>1 and v==min(row[2:])
        label(x,y,f'{v:.2f}' if isinstance(v,float) else v,10,green if win else ink,win or not i or i==5)
label(46,368,'What mattered to Ridge in 2025?',16,ink,True)
para(343,'Shuffling starting value increased average error by €5.73m. Shuffling attacking output increased it by €1.22m. These are sensitivity checks on growth forecasts, not causal effects. Starting value still converts predicted growth into euros.')
label(46,262,'How to read the results',16,ink,True)
para(237,'Each June, models trained on earlier cohorts from 2013 onward. Eligible attackers were 18–25, played at least 900 minutes in the five major European leagues and had a December–May valuation. Predictors covered age, value, minutes, goals plus assists per 90, league and position.')
para(155,'The 2022 follow-up covers only 104 of 206 players. Missing valuations, repeated players and archive position labels may bias results. Pooled errors weight each observed player-season equally. Changes in estimated value exclude purchase costs, wages and resale proceeds.')
pdf.save()
