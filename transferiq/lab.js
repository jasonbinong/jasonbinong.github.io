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
 const response=await fetch('forecasts.json?v=models')
 if(!response.ok)throw Error()
 const reports=await response.json()
 const euro=n=>n==null?'Missing':'€'+Number(n.toFixed(2))+'m'
 const delta=n=>(n>0?'+':'')+n.toFixed(1)+'%'
 const sum=(rows,key)=>rows.reduce((a,p)=>a+p[key],0)
 get('backtests').innerHTML=Object.entries(reports).reverse().map(([year,r])=>
   `<tr><td>${year} → ${+year+1}</td><td>${r.known} / ${r.players.length}</td>${Object.values(r.metrics).map(x=>'<td>'+(x===Math.min(...Object.values(r.metrics))?'<b>'+euro(x)+'</b>':euro(x))+'</td>').join('')}</tr>`).join('')
 function run(){
  const report=reports[get('vYear').value]
  const key=get('modelPick').value
  const values=report.players.map(p=>({...p,forecast:p[key]}))
  const known=values.filter(p=>p.out!=null)
  const max=Math.ceil(Math.max(...known.flatMap(p=>[p.out,p.forecast]))/10)*10
  const scale=v=>290*v/max
  get('plotTitle').textContent=get('modelPick').selectedOptions[0].text+' · June '+get('vYear').value+' · '+known.length+' observed'
  get('accuracy').innerHTML='<svg viewBox="0 0 400 365" fill="#cadbd0" font-size="12"><text x="42" y="17">Predicted (€m)</text><path d="M44 30V320H334M44 320L334 30" stroke="#799a87" fill="none"/><text x="25" y="325">0</text><text x="8" y="35">'+max+'</text><text x="324" y="338">'+max+'</text><text x="116" y="356">Observed value (€m)</text>'+known.map(p=>'<circle cx="'+(44+scale(p.out))+'" cy="'+(320-scale(p.forecast))+'" r="4" fill="#c1fa76" opacity=".63"><title>'+esc(p.name)+' · Forecast '+euro(p.forecast)+' · Observed '+euro(p.out)+'</title></circle>').join('')+'</svg>'
  const drivers=Object.entries(report.importance[key]).sort((a,b)=>b[1]-a[1])
  get('drivers').innerHTML=drivers.map(([name,v])=>'<div style="margin-top:14px">'+name+'<b style="float:right">'+(v<0?'−':'+')+euro(Math.abs(v))+'</b><div style="background:#395545;margin-top:6px"><div style="height:6px;background:'+(v<0?'#ffba88':'#c1fa76')+';width:'+Math.abs(v)*100/Math.max(...drivers.map(x=>Math.abs(x[1])))+'%"></div></div></div>').join('')
  const pool=values.filter(p=>!get('vRole').value||p.role===get('vRole').value)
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
    get(id+'Info').innerHTML=p?scoutingCard(p,values)+`<p>${esc(p.role)} · ${names[p.league]} · Age ${p.age}</p>
     <p>${p.minutes} min · ${p.ga.toFixed(2)} G+A / 90</p>
     <p>Starting value <b>${euro(p.cost)}</b><br>One-year forecast <b>${euro(p.forecast)}</b><br>Projected upside <b>${delta(100*(p.forecast/p.cost-1))}</b></p>
     <hr>Observed a year later · ${euro(p.out)}`:'No matching players'
   }
   box.onchange()
  }
 }
 for(const id of ['modelPick','vYear','vRole','vBudget','vSort'])get(id).onchange=run
 run()
}

startLab().catch(()=>document.getElementById('draft').textContent='Forecast data unavailable. Reload to try again.')
