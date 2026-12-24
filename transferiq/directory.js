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
  const sum=i=>teams.every(t=>t[i]!=null)?teams.reduce((n,t)=>n+t[i],0):null
  rows.push({...p,clubs:teams.map(t=>t[1]).join(' · '),apps:sum(3),minutes:sum(5),goals:sum(6),assists:sum(7)})
 }
 const k=$('order').value
 rows.sort((a,b)=>(k==='name'?0:k==='age'?(a.age??999)-(b.age??999):(b[k]??-1)-(a[k]??-1))||a.name.localeCompare(b.name))
 if(id!=null&&rows.some(x=>x.id===id))page=Math.floor(rows.findIndex(x=>x.id===id)/10)
 const visible=rows.slice(page*10,page*10+10),p=visible.find(x=>x.id===id)||visible[0]
 shown=p
 $('count').textContent=rows.length.toLocaleString('en-US')+(rows.length===1?' player':' players')
 $('rows').innerHTML=p?`<div class="row labels"><span>Player / club</span><span>${current?'Apps':'Min'}</span><span>G</span><span>A</span><span>${current?'Age':'Value'}</span></div>`+visible.map(x=>`<button data-player="${x.id}" class="row ${x===p?'picked':''}" aria-pressed="${x===p}"><span class="playerName">${portrait(x)}<span><b>${clean(x.name)}</b><em>${clean(x.clubs)} · ${clean(x.role||x.pos)}</em></span></span><span>${(current?x.apps:x.minutes)??'—'}</span><span>${x.goals??'—'}</span><span>${x.assists??'—'}</span><b>${current?(x.age??'—'):eur(x.value)}</b></button>`).join(''):'<p class="line">No matching players. Try a different filter.</p>'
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
 return `<div class="identity">${portrait(p)}<div><small>${clean(p.role||p.pos)}</small><h2>${clean(p.name)}</h2></div></div>
 <p>${clean([p.nation,p.age&&'Age '+p.age,p.foot&&p.foot+' foot'].filter(Boolean).join(' · '))}</p>
 ${credit(p)}<div class="tabs seasons">${seasonButtons(p)}</div>
 <small>${current?'2026–27 · Season to date':'2025–26 · Full season'} · League only</small>
 <div class="metric" style="margin-top:7px">${(current?['apps','goals','assists']:['apps','minutes','goals','assists']).map(k=>`<div>${p[k]??'—'}<small>${k}</small></div>`).join('')}</div>
 ${p.teams.map(t=>`<div class="entry">${clean(t[1])} · ${leagues[t[0]]}<span>${current?(t[3]==null?'Stats unavailable':t[3]+' appearances'):t[2]?t[3]+' apps · '+t[4]+' starts · '+t[5]+' min':'Squad record only'}</span></div>`).join('')}
 ${current&&!p.link?'<p>No verified archive match for this player.</p><button id="back">↑ Back to players</button>':`
 <div class="history"><small>Last recorded estimate</small>${v?`<div class="line" style="padding:0"><b class="price">${eur(v[1])}</b><span>${v[0]}</span></div>${chart(p.values)}<details><summary>Valuation history (${p.values.length})</summary>${[...p.values].reverse().map(([d,m])=>`<div class="entry">${d} &nbsp; ${eur(m)}</div>`).join('')}</details>`:'<p>Unavailable</p>'}</div>
 <small>Transfers · Jul 2023 – Jun 2026</small>${p.moves.map(([d,a,b,f])=>`<div class="entry">${clean(a||'Unknown')} → ${clean(b||'Unknown')}<span>${d} · ${f===null?'Fee unavailable':eur(f)+' recorded'}</span></div>`).join('')||'<p>No moves recorded.</p>'}
 <br>${p.url?`<a href="${p.url}" target="_blank" rel="noopener">Transfermarkt profile ↗</a>`:''}<button id="back">↑ Back to players</button>`}`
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
let current=true,nowPlayers=[],archive=[],photos={},shown=null,updated=''
function portrait(p){
 const photo=photos[p.photo]
 const color=/^[a-f0-9]{6}$/i.test(p.color)?p.color:'497662'
 return `<span class="shirt" aria-hidden="true"><svg viewBox="0 0 80 80"><path fill="#${color}" stroke="#aac8bd" d="M27 7Q40 23 53 7L63 11L78 30L64 39L59 32V73H21V32L16 39L2 30L17 11Z"/><text x="40" y="51" text-anchor="middle" fill="white" stroke="#10221c" stroke-width="3" paint-order="stroke" font-size="24" font-weight="bold">${clean(p.jersey||p.name.split(' ').map(n=>n[0]).slice(0,2).join(''))}</text></svg>${photo?`<img src="${encodeURI(photo[0]).replaceAll('%25','%')}" loading="lazy" alt="">`:''}</span>`
}
document.addEventListener('error',e=>{if(e.target.matches?.('.shirt img'))e.target.remove()},true)
function credit(p){
 const f=photos[p.photo]
 return f?`<p class="credit"><a href="${encodeURI(f[1])}">Photo by ${clean(f[2])}</a> · <a href="${encodeURI(f[4])}">${clean(f[3])}</a> · Cropped</p>`:''
}
function seasonButtons(p){
 return ['2026–27','2025–26'].map((s,i)=>`<button type="button" data-year="${i}" aria-pressed="${current===(i===0)}" ${p&&!p.link&&current!==(i===0)?'disabled':''}>${s}</button>`).join('')
}
function setSeason(now){
 current=now;all=current?nowPlayers:archive
 $('seasonTabs').innerHTML=seasonButtons()
 $('totals').textContent=(now?'2026–27':'2025–26')+' league totals'
 $('dataDate').textContent=now?'ESPN rosters · '+updated+' UTC · Dashes indicate unavailable stats.':'Transfermarkt archive · Full 2025–26 season'
 $('order').replaceChildren(...(now?['goals','apps','assists','name','age']:['value','minutes','goals','assists','name','age']).map(k=>new Option(({goals:'Goals',apps:'Appearances',assists:'Assists',age:'Youngest',name:'Name',minutes:'Minutes',value:'Market value'})[k],k)))
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-year]')
 if(!b||b.getAttribute('aria-pressed')==='true')return
 const target=shown?.link
 setSeason(b.dataset.year==='0')
 if(target){
  if(!target.teams.some(t=>t[0]===league))league=''
  if($('position').value!==target.pos)$('position').selectedIndex=0
  if(!target.key.includes(norm($('find').value.trim())))$('find').value=target.name
 }
 clubs();page=0;id=target?.id??null;board()
})
function route(){
 setSeason(true)
 const [path,query]=location.hash.slice(1).split('?')
 const view=['clubs','results','directory'].includes(path)?path:'directory'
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
$('count').textContent='Loading players…'
$('rows').textContent=$('profile').textContent=''
$('dataDate').textContent='Checking the latest league stats…'
async function loadRosters(){
 const raw='https://raw.githubusercontent.com/jasonbinong/jasonbinong.github.io/main/transferiq/current.json'
 const [data,links,pics,local,remote]=await Promise.all([...['directory','links','photos','current'].map(n=>fetch(n+'.json').then(r=>r.json())),fetch(raw,{signal:AbortSignal.timeout(4500)}).then(r=>r.json()).catch(()=>null)])
 const feed=remote?.year===2026&&remote?.date>=local.date&&remote.players?.length>2000?remote:local
 updated=feed.date;photos=pics
 archive=data.map(p=>({...p,pos:!p.pos||p.pos==='Missing'?'Unlisted':p.pos,key:norm(p.name+' '+(p.nation||'')),value:p.values.at(-1)?.[1]}))
 const old=new Map(archive.map(p=>[p.id,p]))
 nowPlayers=feed.players.map(p=>{
  const link=old.get(links[p.id])
  const entry={...p,photo:p.id,link,values:link?.values||[],moves:link?.moves||[],url:link?.url,key:norm(p.name+' '+(p.nation||''))}
  if(link){link.photo=p.id;link.link=entry}
  return entry
 })
 $('rosterInfo').textContent='2026–27 · '+nowPlayers.length.toLocaleString('en-US')+' players · 96 clubs'
 route()
 $('browse').innerHTML=Object.entries(leagues).map(([k,name])=>`<a href="#clubs?league=${k}"><b>${name}</b><span>${new Set(all.flatMap(p=>p.teams.filter(s=>s[0]===k).map(s=>s[1]))).size} clubs <b>→</b></span></a>`).join('')
}
loadRosters().catch(()=>{$('count').textContent='Unable to load players. Refresh to retry.'})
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
