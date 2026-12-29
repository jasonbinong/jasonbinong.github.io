const assert = require('node:assert/strict')
const vm = require('node:vm')
const source = require('node:fs').readFileSync('analytics.js','utf8')
function simulate(site, preferences = {}, hash = '', storage = new Map(), origin = 'https://jasonbinong.dev'){
  const sent = [], listeners = {}
  let timer

  vm.runInNewContext(source, {
    URL, navigator: preferences, location: new URL(origin+'/?private=ignored'+hash),
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    document: {
      createElement:()=>({style:{}}),body:{append(){}},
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
const storage = new Map()
assert.deepEqual(simulate('example',{},'#noanalytics',storage),[])
assert.deepEqual(simulate('example',{},'',storage),[])
assert.deepEqual(simulate('example',{},'#restoreanalytics',storage),[])
assert.equal(simulate('example',{},'',storage).length,5)
assert.deepEqual(simulate('example',{doNotTrack:'1'}),[])
assert.deepEqual(simulate('example',{globalPrivacyControl:true}),[])
assert.deepEqual(simulate('example'),['/portfolio','/launch/transferiq','/click/resume','/study/transferiq','/engagement/30-seconds'])
assert.deepEqual(simulate('example',{},'',new Map(),'https://example.net'),[])
console.log('Analytics labels and privacy checks passed')
