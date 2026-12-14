const $=id=>document.getElementById(id), names={GB1:'Premier League',L1:'Bundesliga',FR1:'Ligue 1',IT1:'Serie A',ES1:'La Liga'}
for(const [id,name] of Object.entries(names)) $('league').add(new Option(name,id))
for(const role of new Set(players.map(p=>p.role_name))) $('role').add(new Option(role))
let page=0,selected
const money=x=>x==null?'Unreported':'€'+x+'m'
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function draw(){
 const cap=[5,10,20,40,Infinity][$('cap').selectedIndex]
 const rows=players.filter(p=>p.value_m<=cap&&(!$('league').value||p.league===$('league').value)&&(!$('role').value||p.role_name===$('role').value)&&(p.player+' '+p.club).toLowerCase().includes($('search').value.trim().toLowerCase()))
 const metric=['score','ga90','value_m','minutes'][$('sort').selectedIndex]
 rows.sort((a,b)=>(metric==='value_m'?1:-1)*(a[metric]-b[metric]))
 const p=rows.find(x=>x.player_id===selected)||rows[page*10]
 $('count').textContent=rows.length+' players'
 $('detail').innerHTML=p?`<small>Scout report / ${p.score.toFixed(1)} pts</small><h2>${esc(p.player)}</h2>${esc(p.club)} · ${names[p.league]}<p>${p.role_name} · Age ${p.age}</p><b>${p.goals} goals + ${p.assists} assists</b> in ${p.minutes} min<p>${money(p.value_m)} valuation · ${p.valued}</p><hr><small>What happened next</small><p>${p.fee_m?money(p.fee_m)+' to '+esc(p.destination):'No positive summer fee recorded'}</p>${p.next_minutes?p.next_ga+' G+A in '+p.next_minutes+' min':'No tracked minutes'} · 2025/26`:'No matches. Try a higher ceiling or reset the filters.'
 const xmax=Math.ceil(Math.max(5,...rows.map(x=>x.value_m))/5)*5
 let svg=''
 for(let i=0;i<=3;i++)svg+=`<path d="M40 ${265-i*80}h480" stroke="#3d5047"/><text x="5" y="${270-i*80}">${(i*.5).toFixed(1)}</text>`
 for(let i=0;i<=4;i++)svg+=`<text text-anchor="middle" x="${40+i*120}" y="290">${i*xmax/4}</text>`
 for(const x of [...rows].sort((a,b)=>Number(a===p)-Number(b===p)))svg+=`<circle data-id="${x.player_id}" cx="${40+480*x.value_m/xmax}" cy="${265-160*x.ga90}" r="${x===p?8:5}" fill="${x===p?'#c1fa76':'#66bdbc'}" opacity="${x===p?1:.68}"><title>${esc(x.player)} · ${money(x.value_m)} · ${x.ga90}</title></circle>`
 $('chart').innerHTML='<svg viewBox="0 0 550 310" fill="#bed1c7" font-size="14">'+svg+'</svg>'
 $('list').innerHTML=rows.slice(page*10,page*10+10).map(x=>`<tr data-id="${x.player_id}" class="${x===p?'selected':''}"><td><button>${esc(x.player)}</button><span>${esc(x.club)}</span></td><td>${x.age}</td><td>${x.minutes}</td><td>${x.goals+x.assists}</td><td>${x.ga90.toFixed(2)}</td><td>${money(x.value_m)}</td><td><b>${x.score.toFixed(1)}</b></td></tr>`).join('')
 $('prev').disabled=!page
 $('next').disabled=(page+1)*10>=rows.length
 $('page').textContent=rows.length?'Page '+(page+1)+' of '+Math.ceil(rows.length/10):'No players'
 for(const el of document.querySelectorAll('[data-id]'))el.onclick=()=>{selected=+el.dataset.id;page=Math.floor(rows.findIndex(x=>x.player_id===selected)/10);draw()}
}
function refresh(){page=0;selected=null;draw()}
for(const e of document.querySelectorAll('select,input'))e.oninput=refresh
$('reset').onclick=()=>{for(const e of document.querySelectorAll('select'))e.selectedIndex=0;$('cap').selectedIndex=2;$('search').value='';refresh()}
$('prev').onclick=()=>{page--;selected=null;draw()}
$('next').onclick=()=>{page++;selected=null;draw()}
draw()
