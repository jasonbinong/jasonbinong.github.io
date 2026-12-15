const $=id=>document.getElementById(id)
const leagues={GB1:'Premier League',ES1:'La Liga',IT1:'Serie A',L1:'Bundesliga',FR1:'Ligue 1'}
const clean=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const norm=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('ø','o').replaceAll('ł','l').replaceAll('ß','ss')
const eur=n=>n==null?'—':new Intl.NumberFormat('en-GB',{style:'currency',currency:'EUR',notation:'compact',maximumFractionDigits:2}).format(n)
let all=[],league='',page=0,id=null,results={}
function clubs(){
 const names=new Set(all.flatMap(p=>p.teams.filter(s=>!league||s[0]===league).map(s=>s[1])))
 $('club').replaceChildren(new Option('All clubs',''),...[...names].sort().map(n=>new Option(n,n)))
}
function board(){
 $('leagues').innerHTML=Object.entries({'':'All leagues',...leagues}).map(([k,v])=>`<button data-league="${k}" aria-pressed="${k===league}">${v}</button>`).join('')
 const q=norm($('find').value.trim()),pos=$('position').value,club=$('club').value
 const rows=[]
 for(const p of all){
  if(pos&&pos!==p.pos)continue
  const teams=p.teams.filter(t=>(!league||league===t[0])&&(!club||club===t[1]))
  if(!teams.length||(!p.key.includes(q)&&!teams.some(t=>norm(t[1]).includes(q))))continue
  const sum=i=>teams.reduce((n,t)=>n+(t[i]||0),0)
  rows.push({...p,clubs:teams.map(t=>t[1]).join(' · '),apps:sum(3),minutes:sum(5),goals:sum(6),assists:sum(7)})
 }
 const k=['value','minutes','goals','assists','name','age'][$('order').selectedIndex]
 rows.sort((a,b)=>(k==='name'?0:k==='age'?(a.age??999)-(b.age??999):(b[k]??-1)-(a[k]??-1))||a.name.localeCompare(b.name))
 const visible=rows.slice(page*10,page*10+10),p=visible.find(x=>x.id===id)||visible[0]
 $('count').textContent=rows.length.toLocaleString('en-US')+(rows.length===1?' player':' players')
 $('rows').innerHTML=p?`<div class="row labels"><span>Player / club</span><span>Min</span><span>G</span><span>A</span><span>Value</span></div>`+visible.map(x=>`<button data-player="${x.id}" class="row ${x===p?'picked':''}" aria-pressed="${x===p}"><span><b>${clean(x.name)}</b><em>${clean(x.clubs)} · ${clean(x.role||x.pos)}</em></span><span>${x.minutes}</span><span>${x.goals}</span><span>${x.assists}</span><b>${eur(x.value)}</b></button>`).join(''):'<p class="line">No matching players. Try a different filter.</p>'
 $('prev').disabled=!page
 $('next').disabled=(page+1)*10>=rows.length
 $('page').textContent=p?(page+1)+' / '+Math.ceil(rows.length/10):'—'
 $('profile').innerHTML=p?report(p):'Reset filters to see a profile.'
}
function chart(a){
 if(a.length<2)return ''
 const max=Math.max(...a.map(x=>x[1])),start=Date.parse(a[0][0]),end=Date.parse(a.at(-1)[0])
 const pts=a.map(([d,v])=>[12+356*(Date.parse(d)-start)/(end-start),111-95*v/max])
 return `<svg viewBox="0 0 380 144" role="img" aria-label="Historical market estimates in euros. Dates and amounts listed below."><path d="M12 111H368M12 62H368M12 16H368" stroke="#2a453c"/><polyline fill="none" stroke="#bef680" stroke-width="2.5" points="${pts.join(' ')}"/>${pts.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="4" fill="#bef680" stroke="#13211e"><title>${a[i][0]} · ${eur(a[i][1])}</title></circle>`).join('')}<g font-size="12" fill="#bed1ca"><text x="10" y="135">${a[0][0]} · ${eur(a[0][1])}</text><text x="370" y="135" text-anchor="end">${a.at(-1)[0]}</text></g></svg>`
}
function report(p){
 const v=p.values.at(-1)
 return `<div class="identity"><div class="badge">${clean(p.name.split(' ').slice(0,2).map(x=>x[0]).join(''))}</div><div><small>${clean(p.role||p.pos)}</small><h2>${clean(p.name)}</h2></div></div>
 <p>${clean([p.nation,p.age&&'Age '+p.age,p.foot&&p.foot+' foot'].filter(Boolean).join(' · '))}</p>
 <div style="margin-top:18px"><small>2025–26 · Full season · League only</small></div>
 <div class="metric" style="margin-top:7px">${['apps','minutes','goals','assists'].map(k=>`<div>${p[k]}<small>${k}</small></div>`).join('')}</div>
 <small>All 2025–26 clubs</small>${p.teams.map(t=>`<div class="entry">${clean(t[1])} · ${leagues[t[0]]}<span>${t[2]?t[3]+' apps · '+t[4]+' starts · '+t[5]+' min':'Squad record only'}</span></div>`).join('')}
 <div class="history"><small>Last recorded estimate</small>${v?`<div class="line" style="padding:0"><b class="price">${eur(v[1])}</b><span>${v[0]}</span></div>${chart(p.values)}<details><summary>Valuation history (${p.values.length})</summary>${[...p.values].reverse().map(([d,m])=>`<div class="entry">${d} &nbsp; ${eur(m)}</div>`).join('')}</details>`:'<p>Unavailable</p>'}</div>
 <small>Transfers · Jul 2023 – Jun 2026</small>${p.moves.map(([d,a,b,f])=>`<div class="entry">${clean(a||'Unknown')} → ${clean(b||'Unknown')}<span>${d} · ${f===null?'Fee unavailable':eur(f)+' recorded'}</span></div>`).join('')||'<p>No moves recorded.</p>'}
 <br>${p.url?`<a href="${p.url}" target="_blank" rel="noopener">Transfermarkt profile ↗</a>`:''}<button id="back">↑ Back to players</button>`
}
let competition='',limit=9
function scores(){
 const q=norm($('team').value.trim())
 const games=Object.entries(results).filter(([k])=>!competition||competition===k)
  .flatMap(([k,g])=>g.map(row=>[...row,k])).filter(([,a,b])=>norm(a+' '+b).includes(q))
  .sort((a,b)=>b[0].localeCompare(a[0]))
 $('competitions').innerHTML=Object.entries({'':'All leagues',...leagues}).map(([k,v])=>`<button data-comp="${k}" aria-pressed="${k===competition}">${v}</button>`).join('')
 $('total').textContent=games.length+' '+(games.length===1?'match':'matches')
 $('fixtures').innerHTML=games.slice(0,limit).map(([date,a,b,x,y,k])=>`<div class="fixture"><small>${leagues[k]} · ${clean(date)}</small><div><span>${clean(a)}</span><b>${x} – ${y}</b><span>${clean(b)}</span></div></div>`).join('')||'No matching teams.'
 $('older').hidden=limit>=games.length
}
$('competitions').onclick=e=>{if(e.target.dataset.comp!==undefined){competition=e.target.dataset.comp;limit=9;scores()}}
$('team').oninput=()=>{limit=9;scores()}
$('older').onclick=()=>{limit+=24;scores()}
function refresh(){page=0;id=null;board()}
$('filters').onsubmit=e=>e.preventDefault()
$('filters').oninput=refresh
$('filters').onreset=()=>{league='';setTimeout(()=>{clubs();refresh()},0)}
$('leagues').onclick=e=>{if(e.target.dataset.league!==undefined){league=e.target.dataset.league;clubs();refresh()}}
$('rows').onclick=e=>{const b=e.target.closest('[data-player]');if(!b)return;id=+b.dataset.player;board();if(innerWidth<=880)$('profile').scrollIntoView()}
$('profile').onclick=e=>{if(e.target.id==='back')$('filters').scrollIntoView()}
for(const k of ['prev','next'])$(k).onclick=()=>{page+=k==='next'?1:-1;id=null;board();$('filters').scrollIntoView()}
function route(){
 const [path,query]=location.hash.slice(1).split('?')
 const view=['clubs','results','directory'].includes(path)?path:'home'
 const params=new URLSearchParams(query)
 const code=Object.hasOwn(leagues,params.get('league'))?params.get('league'):''
 for(const panel of document.querySelectorAll('[data-view]'))panel.hidden=panel.dataset.view!==view
 for(const link of document.querySelectorAll('header nav a')){
  if(link.hash===(view==='home'?'':'#'+view))link.setAttribute('aria-current','page')
  else link.removeAttribute('aria-current')
 }
 document.title='TransferIQ • '+({home:'European football',clubs:'Clubs',directory:'Player directory',results:'Results'})[view]
 if(view==='directory'){
  league=code;clubs()
  $('club').value=params.get('club')||''
  $('find').value=params.get('q')||''
  $('position').selectedIndex=0;$('order').selectedIndex=0;refresh()
 }
 if(view==='results'){
  competition=code;limit=9;$('team').value=''
  if(Object.keys(results).length)scores()
 }
 if(view==='clubs'){
  $('clubList').innerHTML=(code?'<p><a href="#clubs">← All leagues</a></p>':'')+Object.entries(leagues).filter(([k])=>!code||k===code).map(([k,label])=>{
   const names=[...new Set(all.flatMap(p=>p.teams.filter(t=>t[0]===k).map(t=>t[1])))].sort()
   return `<h2>${label}</h2><div>${names.map(n=>`<a href="#directory?league=${k}&amp;club=${encodeURIComponent(n)}">${clean(n)}</a>`).join('')}</div>`
  }).join('')
 }
 window.scrollTo(0,0)
}
$('lookup').onsubmit=e=>{e.preventDefault();location.hash='directory?q='+encodeURIComponent($('query').value.trim())}
window.addEventListener('hashchange',route)
route()
fetch('directory.json').then(r=>r.json()).then(data=>{
 all=data.map(p=>({...p,pos:!p.pos||p.pos==='Missing'?'Unlisted':p.pos,key:norm(p.name+' '+(p.nation||'')),value:p.values.at(-1)?.[1]}))
 $('browse').innerHTML=Object.entries(leagues).map(([k,name])=>`<a href="#clubs?league=${k}"><b>${name}</b><span>${new Set(all.flatMap(p=>p.teams.filter(s=>s[0]===k).map(s=>s[1]))).size} clubs <b>→</b></span></a>`).join('')
 if(location.hash)route()
}).catch(()=>{$('count').textContent='Unable to load players. Refresh to retry.'})
async function getScores(url){
 const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(10000)})
 if(!r.ok)throw Error('Results unavailable')
 const data=await r.json()
 if(!Object.keys(leagues).every(k=>data.games[k]?.length))throw Error('Incomplete results')
 return data
}
async function updateScores(){
 const feeds=await Promise.allSettled([getScores('https://raw.githubusercontent.com/jasonbinong/jasonbinong.github.io/main/transferiq/season.json'),getScores('season.json')])
 const data=feeds.map(f=>f.value).filter(Boolean).sort((a,b)=>Date.parse(b.checked)-Date.parse(a.checked))[0]
 if(!data){$('summary').textContent=$('fresh').textContent='Could not refresh results. Please retry later.';return}
 results=data.games
 const stale=Date.now()-Date.parse(data.checked)>48*3600000
 const latest=Object.entries(results).flatMap(([k,g])=>g.map(row=>[...row,k])).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,3)
 $('summary').textContent=(stale?'Refresh overdue · ':'')+data.year+'–'+String(data.year+1).slice(-2)+' · Full time'
 $('recent').innerHTML=latest.map(([date,a,b,x,y,k])=>`<a href="#results?league=${k}"><small>${leagues[k]} · ${clean(date)}</small><div>${clean(a)}<b>${x}</b></div><div>${clean(b)}<b>${y}</b></div></a>`).join('')
 $('season').textContent='Big Five · '+data.year+'–'+String(data.year+1).slice(-2)+' · Full time'
 $('fresh').classList.toggle('stale',stale)
 $('fresh').textContent=(stale?'Refresh overdue. ':'')+'Latest match '+Object.values(results).map(r=>r[0][0]).sort().at(-1)+' · Snapshot '+new Date(data.checked).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})+' · Checks every four hours'
 scores()
}
updateScores()
setInterval(updateScores,30*60*1000)
