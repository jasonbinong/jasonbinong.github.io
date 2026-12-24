const assert=require('node:assert/strict')
const {eligible,allowed,best,ending,spent,grade}=require('./challenge.js')
for(const r of Object.values(require('./forecasts.json'))){
 const pool=eligible(r.players)
 for(const key of ['forecast','forest','boost']){
  const trio=best(pool,key)
  assert.equal(trio.length,3)
  assert(spent(trio)<=50000000)
  assert.deepEqual(best(pool.map(p=>({...p,out:0})),key).map(p=>p.id),trio.map(p=>p.id))
  for(let i=0;i<3;i++)assert(allowed(pool,trio.slice(0,i),trio[i]))
 }
 for(const p of pool){
  const cheapest=pool.filter(x=>x!==p).slice(0,2)
  assert.equal(allowed(pool,[],p),spent([p,...cheapest])<=50000000)
  assert(!allowed(pool,[p],p))
 }
}
assert.equal(ending([{cost:12,out:14}]),52000000)
assert.deepEqual([10,1,0,-10,-11].map(x=>grade(x*1e6)),['A','B','C','D','E'])
console.log('All challenge checks passed')
const els={}
global.document={getElementById:id=>els[id]??={value:({year:'2025',model:'forecast',order:'ga'})[id]||'',selectedOptions:[{text:'Ridge'}],replaceChildren(){this.innerHTML=''},focus(){}}}
global.fetch=async()=>({ok:true,json:async()=>require('./forecasts.json')})
Function('return (async()=>{'+require('fs').readFileSync('challenge.js','utf8').replace(/^export .+$/m,'').replace("if(typeof document!=='undefined')init().catch","await init().catch")+'})()')().then(()=>{
 for(const year of Object.keys(require('./forecasts.json'))){
  els.year.value=year
  els.year.onchange()
  assert(!els.pool.innerHTML.includes('Observed'))
  for(let i=0;i<3;i++){
   const id=els.pool.innerHTML.match(/data-id="(\d+)" >/)[1]
   els.pool.onclick({target:{dataset:{id}}})
  }
  assert(!els.reveal.disabled)
  els.reveal.onclick()
  assert(els.result.innerHTML.includes('Grade'))
  els.again.onclick()
  assert(els.reveal.disabled&&els.result.hidden)
 }
 console.log('All four replay flows passed')
})
