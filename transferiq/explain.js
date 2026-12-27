const el=id=>document.getElementById(id)
function chart(id,values,format,split=false){
 const target=el(id), peak=Math.max(...Object.values(values).map(Math.abs),1e-9)
 target.replaceChildren()
 for(const [label,x] of Object.entries(values)){
  const row=document.createElement('div'),track=document.createElement('div'),bar=document.createElement('i'),value=document.createElement('b')
  row.className='row';track.className=split?'track split':'track'
  const w=Math.abs(x)/peak*(split?50:100)
  bar.style.width=w+'%'
  if(split)bar.style.marginLeft=(x<0?50-w:50)+'%'
  if(x<0)bar.className='neg'
  value.textContent=format(x);track.append(bar);row.append(label,track,value);target.append(row)
 }
}
const eur=x=>'€'+x.toFixed(2)+'m'
async function load(){
 const [reports,shap]=await Promise.all(['forecasts.json','shap.json'].map(async url=>(await fetch(url)).json()))
 const year=el('year'),player=el('player'),metric=el('metric')
 for(const y of Object.keys(reports).reverse())year.add(new Option(y+' → '+(+y+1),y))
 function render(reset){
  const y=year.value,r=reports[y],s=shap[y]
  if(reset){
   player.replaceChildren()
   r.players.map((p,i)=>new Option(p.name+' · '+p.league,i)).sort((a,b)=>a.text.localeCompare(b.text)).forEach(o=>player.add(o))
  }
  const m=r.metrics
  el('summary').textContent=r.n+' training rows · '+r.known+' observed outcomes out of '+r.players.length+'. Shorter bars mean lower error.'
  chart('scores',{'Unchanged':m.cost,Ridge:m.forecast,'Random forest':m.forest,XGBoost:m.boost},eur)
  const i=+player.value,p=r.players[i],keys=Object.keys(s.effects)
  el('result').textContent='Start '+eur(p.cost)+' · Reference '+eur(p.cost*Math.exp(s.base))+' · Forecast '+eur(p.forecast)+' · Observed '+(p.out==null?'unavailable':eur(p.out))
  chart('effects',Object.fromEntries(keys.map(k=>[k,100*Math.expm1(s.effects[k][i])])),x=>(x>0?'+':'')+x.toFixed(1)+'%',true)
  const local=metric.value==='shap'
  el('note').textContent=local?'Average absolute contribution to log growth across all forecasts.':'Change in mean absolute error after shuffling each input group, in millions of euros.'
  const values=local?Object.fromEntries(keys.map(k=>[k,s.effects[k].reduce((a,v)=>a+Math.abs(v),0)/r.players.length])):r.importance[metric.value]
  chart('features',Object.fromEntries(Object.entries(values).sort((a,b)=>b[1]-a[1])),x=>x.toFixed(3),!local)
 }
 year.disabled=player.disabled=false
 year.onchange=()=>render(true);metric.onchange=player.onchange=()=>render(false);render(true)
 const form=el('scenario'), frozen=shap['2025']
 let revision=0, request
 async function simulate(event){
  const current=++revision
  request?.abort()
  event?.preventDefault()
  const data=Object.fromEntries(new FormData(form))
  const x=[Math.log(+data.cost),+data.age,Math.log(+data.minutes),+data.ga,
   ...['L1','FR1','IT1','GB1','ES1'].map(k=>Number(k===data.league)),
   ...['Centre-Forward','Left Winger','Right Winger','Second Striker','Attacking Midfield'].map(k=>Number(k===data.role))]
  const terms=x.map((v,i)=>(v-frozen.mean[i])*frozen.weights[i]/frozen.scale[i])
  const sum=a=>a.reduce((v,w)=>v+w,0)
  const parts=[...terms.slice(0,4),sum(terms.slice(4,9)),sum(terms.slice(9))]
  let value=data.cost*Math.exp(frozen.base+sum(parts))
  let source='Browser preview'
  const keys=Object.keys(frozen.effects)
  if(event){
   el('estimate').textContent='Checking cloud forecast...'
   el('scenarioBars').replaceChildren()
   const controller=request=new AbortController()
   const timer=setTimeout(()=>controller.abort(),4000)
   try{
    const response=await fetch('https://transferiq-api-0y33.onrender.com/predict',{
     method:'POST',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,
     headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
    })
    if(!response.ok)throw Error()
    const result=await response.json()
    const matches=(a,b,tolerance)=>Number.isFinite(a)&&Math.abs(a-b)<=tolerance
    if(result.model_year!==2025 || !matches(result.forecast_eur_m,value,0.000501)
       || !matches(result.base_log_growth,frozen.base,1e-8)
       || !keys.every((k,i)=>matches(result.shap_log_growth[k],parts[i],1e-8)))throw Error()
    value=result.forecast_eur_m
    keys.forEach((k,i)=>parts[i]=result.shap_log_growth[k])
    source='Cloud (Render)'
   }catch{
    source='Browser fallback'
    value=Math.round(value*1000)/1000
   }finally{clearTimeout(timer)}
   if(current!==revision)return
  }
  el('estimate').textContent=source+' · Reference '+eur(data.cost*Math.exp(frozen.base))+' · One-year estimate '+eur(value)+' · '+(value>=data.cost?'+':'')+((value/data.cost-1)*100).toFixed(1)+'% from start'
  chart('scenarioBars',Object.fromEntries(Object.keys(frozen.effects).map((k,i)=>[k,100*Math.expm1(parts[i])])),x=>(x>0?'+':'')+x.toFixed(1)+'%',true)
 }
 el('calculate').disabled=false
 form.addEventListener('submit',simulate)
 form.addEventListener('input',()=>{revision++;request?.abort();el('estimate').textContent='Estimate again to apply changes.';el('scenarioBars').replaceChildren()})
 simulate()
}
load().catch(()=>el('summary').textContent='Could not load model data. Refresh to retry.')
