const assert=require('node:assert/strict')
const draft=Function(require('fs').readFileSync('lab.js','utf8').split('async function startLab')[0]+';return draftPlayers')(), reports=require('./forecasts.json')
for(const r of Object.values(reports)){
 const known=r.players.filter(p=>p.out!=null)
 assert.equal(known.length,r.known)
 for(const [field,metric] of [['forecast','model'],['cost','base']]){
  const error=known.reduce((s,p)=>s+Math.abs(p[field]-p.out),0)/known.length
  assert.equal(+error.toFixed(2),r[metric])
 }
 for(const budget of [5,10,20,40,80])for(const mode of ['rate','gain']){
  const {picked,spent}=draft(r.players,budget,mode)
  assert(spent<=budget+1e-8&&picked.length<=3)
  assert(picked.every(p=>p.forecast>p.cost))
  assert.deepEqual(picked.map(p=>p.id),draft(r.players.map(p=>({...p,out:null})),budget,mode).picked.map(p=>p.id))
 }
}
assert.equal(draft([],20,'gain').spent,0)
console.log('Forecast checks passed')
