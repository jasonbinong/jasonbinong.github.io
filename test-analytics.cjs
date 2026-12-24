const assert = require('node:assert/strict')
const vm = require('node:vm')
const source = require('node:fs').readFileSync('analytics.js','utf8')
function simulate(site, preferences = {}){
  const sent = [], listeners = {}
  let timer
  const origin = 'https://jasonbinong.github.io'
  vm.runInNewContext(source, {
    URL, navigator: preferences, location: new URL(origin+'/?private=ignored'),
    document: {
      currentScript: {dataset: {site}},
      addEventListener(name, fn){listeners[name]=fn},
      removeEventListener(){},
      getElementById(){return {href:origin+'/transferiq/'}}
    },
    setTimeout(fn){timer=fn}, clearTimeout(){},
    fetch(url, options){
      assert.equal(options.credentials,'omit')
      assert.equal(options.referrerPolicy,'no-referrer')
      assert.equal(url.origin,'https://example.goatcounter.com')
      assert.deepEqual([...url.searchParams.keys()],['p'])
      sent.push(url.searchParams.get('p'))
      return Promise.resolve()
    }
  })
  for(const [href,id] of [[origin+'/transferiq/?private=yes'],[origin+'/assets/Jason-Binong-Resume.pdf'],[origin+'/transferiq/TransferIQ-report.pdf','study'],['mailto:private@example.com']]){
    listeners.click?.({target:{closest:()=>({href,id})}})
  }
  timer?.()
  return sent
}
assert.deepEqual(simulate(''),[])
assert.deepEqual(simulate('example',{doNotTrack:'1'}),[])
assert.deepEqual(simulate('example',{globalPrivacyControl:true}),[])
assert.deepEqual(simulate('example'),['/portfolio','/launch/transferiq','/click/resume','/study/transferiq','/engagement/30-seconds'])
console.log('Analytics labels and privacy checks passed')
