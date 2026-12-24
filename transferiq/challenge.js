const cents=n=>Math.round(n*1e6)
const budget=50000000
const spent=team=>team.reduce((s,p)=>s+cents(p.cost),0)
const ending=team=>budget-spent(team)+team.reduce((s,p)=>s+cents(p.out),0)
function eligible(players){
 return players.filter(p=>p.out!=null&&p.cost<=50).sort((a,b)=>a.cost-b.cost||a.id-b.id)
}
function allowed(pool,chosen,p){
 if(chosen.length>=3||chosen.includes(p))return false
 const team=[...chosen,p]
 for(const q of pool){
  if(team.length===3)break
  if(!team.includes(q))team.push(q)
 }
 return team.length===3&&spent(team)<=budget
}
function best(pool,key){
 const gain=pool.map(p=>cents(p[key])-cents(p.cost))
 const costs=pool.map(p=>cents(p.cost))
 let score=-Infinity,team=[]
 for(let i=0;i<pool.length-2;i++)for(let j=i+1;j<pool.length-1;j++){
  for(let k=j+1;k<pool.length;k++){
   if(costs[i]+costs[j]+costs[k]>budget)break
   const n=gain[i]+gain[j]+gain[k]
   if(n>score){score=n;team=[pool[i],pool[j],pool[k]]}
  }
 }
 return team
}
const grade=n=>n>=1e7?'A':n>0?'B':n===0?'C':n>=-1e7?'D':'E'
export {eligible,allowed,best,ending,spent,grade}
if(typeof document!=='undefined')init().catch(()=>document.getElementById('status').textContent='Could not load the player pool. Reload to retry.')
async function init(){
 const $=id=>document.getElementById(id)
 const response=await fetch('forecasts.json?v=models')
 if(!response.ok)throw Error()
 const years=await response.json()
 const euro=n=>'€'+Number((n/1e6).toFixed(3))+'m'
 const html=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 let pool,chosen
 function reset(){
  pool=eligible(years[$('year').value].players)
  chosen=[]
  $('search').value=''
  $('game').hidden=false
  $('result').hidden=true
  $('result').replaceChildren()
  draw()
 }
 function draw(){
  $('cash').textContent=euro(budget-spent(chosen))+' available'
  $('count').textContent=chosen.length+' / 3 signed'
  $('reveal').disabled=chosen.length!==3
  $('picks').innerHTML=[0,1,2].map(i=>chosen[i]?
   '<button data-remove="'+i+'"><b>×</b>'+html(chosen[i].name)+' · '+euro(cents(chosen[i].cost))+'</button>':
   '<span>+ Attacker 0'+(i+1)+'</span>').join('')
  const key=$('order').value
  const visible=pool.filter(p=>clean(p.name+' '+p.role).includes(clean($('search').value.trim())))
   .sort((a,b)=>(['ga','minutes'].includes(key)?-1:1)*(a[key]-b[key]))
  $('status').textContent=chosen.length===3?'Squad complete. Reveal the result or remove a pick.':visible.length?
   visible.length+' players · Disabled picks leave too little for a full squad.':'No players found. Try another name or position.'
  $('pool').innerHTML=visible.map(p=>'<tr><td>'+html(p.name)+'<small>'+html(p.role)+'</small></td><td>'+euro(cents(p.cost))+'</td><td><button data-id="'+p.id+'" '+(allowed(pool,chosen,p)?'':'disabled')+'>'+(chosen.includes(p)?'Signed':'+ Add')+'</button></td><td>'+p.age+'</td><td>'+p.minutes+'</td><td>'+p.ga.toFixed(2)+'</td></tr>').join('')
 }
 $('picks').onclick=e=>{
  const b=e.target.closest('button')
  if(b){chosen.splice(+b.dataset.remove,1);draw()}
 }
 $('pool').onclick=e=>{
  const p=pool.find(x=>x.id===+e.target.dataset.id)
  if(p&&allowed(pool,chosen,p)){
   chosen.push(p);draw()
   if(chosen.length===3)$('reveal').focus()
  }
 }
 $('year').onchange=reset
 $('clear').onclick=reset
 $('order').onchange=$('search').oninput=draw
 $('reveal').onclick=()=>{
  if(chosen.length!==3)return
  const key=$('model').value
  const rival=best(pool,key)
  const margin=ending(chosen)-ending(rival)
  const card=(title,team)=>'<div class="panel"><small>'+title+' · '+euro(budget-spent(team))+' cash</small><h2>'+euro(ending(team))+' · '+((ending(team)/budget-1)*100).toFixed(1)+'%</h2>'+team.map(p=>'<p>'+html(p.name)+'<br>'+euro(cents(p.cost))+' → <b>'+euro(cents(p.out))+'</b></p>').join('')+'</div>'
  $('result').innerHTML='<h2>Grade '+grade(margin)+' · '+(margin===0?'Draw':(margin>0?'You won by ':'You lost by ')+euro(Math.abs(margin)))+'</h2><small>June '+$('year').value+' → June '+(Number($('year').value)+1)+'</small><div class="slots">'+card('Your squad',chosen)+card($('model').selectedOptions[0].text,rival)+'</div><button id="again">Play again</button>'
  $('game').hidden=true
  $('result').hidden=false
  $('result').focus()
  $('again').onclick=()=>{reset();$('year').focus()}
 }
 reset()
}
