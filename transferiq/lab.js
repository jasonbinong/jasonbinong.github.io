function draftPlayers(pool,budget,sort){
 const ranked=pool.filter(p=>p.cost<=budget).sort((a,b)=>sort==='rate'?b.forecast/b.cost-a.forecast/a.cost:(b.forecast-b.cost)-(a.forecast-a.cost))
 const picked=[]
 let spent=0
 for(const p of ranked){
  if(p.forecast>p.cost&&spent+p.cost<=budget+1e-8){
   picked.push(p)
   spent+=p.cost
   if(picked.length===3)break
  }
 }
 return {ranked,picked,spent}
}
async function startLab(){
 const get=id=>document.getElementById(id)
 const response=await fetch('forecasts.json')
 if(!response.ok)throw Error()
 const reports=await response.json()
 const euro=n=>n==null?'Missing':'€'+Number(n.toFixed(2))+'m'
 const delta=n=>(n>0?'+':'')+n.toFixed(1)+'%'
 const sum=(rows,key)=>rows.reduce((a,p)=>a+p[key],0)
 get('backtests').innerHTML=Object.entries(reports).reverse().map(([year,r])=>
   `<tr><td>${year} → ${+year+1}</td><td>${r.known} / ${r.players.length}</td><td>${euro(r.base)}</td><td>${euro(r.model)}</td><td>${r.model<r.base?'Model':'Unchanged'}</td></tr>`).join('')
 function run(){
  const report=reports[get('vYear').value]
  const pool=report.players.filter(p=>!get('vRole').value||p.role===get('vRole').value)
  const {ranked,picked,spent}=draftPlayers(pool,+get('vBudget').value,get('vSort').value)
  const observed=picked.filter(p=>p.out!=null)
  const actual=observed.length?delta(100*(sum(observed,'out')/sum(observed,'cost')-1)):'Unavailable'
  get('draft').innerHTML=picked.length?`<small>Simulated shortlist · ${picked.length} of 3 slots</small><h2>${picked.map(p=>esc(p.name)).join(' · ')}</h2>
   <p>Starting value <b>${euro(spent)}</b> → forecast <b>${euro(sum(picked,'forecast'))}</b></p>
   Observed change <b>${actual}</b> · ${observed.length}/${picked.length} tracked`:'No positive forecasts within this budget.'
  for(const [i,id] of ['leftPick','rightPick'].entries()){
   const box=get(id)
   box.replaceChildren(...ranked.map(p=>new Option(p.name,p.id)))
   box.disabled=!ranked.length
   if(ranked.length)box.selectedIndex=Math.min(i,ranked.length-1)
   box.onchange=()=>{
    const p=ranked[box.selectedIndex]
    get(id+'Info').innerHTML=p?`<p>${esc(p.role)} · ${names[p.league]} · Age ${p.age}</p>
     <p>${p.minutes} min · ${p.ga.toFixed(2)} G+A / 90</p>
     <p>Starting value <b>${euro(p.cost)}</b><br>One-year forecast <b>${euro(p.forecast)}</b><br>Projected upside <b>${delta(100*(p.forecast/p.cost-1))}</b></p>
     <hr>Observed a year later · ${euro(p.out)}`:'No matching players'
   }
   box.onchange()
  }
 }
 for(const id of ['vYear','vRole','vBudget','vSort'])get(id).onchange=run
 run()
}

startLab().catch(()=>document.getElementById('draft').textContent='Forecast data unavailable. Reload to try again.')
