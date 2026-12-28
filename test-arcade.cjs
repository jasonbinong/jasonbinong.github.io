const { chromium } = require('playwright')
const assert = require('node:assert/strict')
async function run(){
 const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || undefined})
 try {
  for(const width of [320,375,430,768,1440]){
   const page = await browser.newPage({viewport:{width,height:850}})
   const errors = []
   page.on('pageerror', e=>errors.push(e.message))
   await page.route('**/*', route=>route.request().url().startsWith('http://127.0.0.1:8080/') ? route.continue() : route.abort())
   await page.goto('http://127.0.0.1:8080/')
   for(const [i,slug] of ['15-Weeks-At-UMBC','transferiq','beyond-apply'].entries()){
    await page.locator('.choices button').nth(i).click()
    assert.equal(await page.getAttribute('#start','href'),'https://jasonbinong.github.io/'+slug+'/')
    assert.ok(await page.locator('#cover').evaluate(async img=>{await img.decode();return img.naturalWidth>0}))
    assert.equal(await page.getAttribute('#open','href'),await page.getAttribute('#start','href'))
    assert.equal(await page.getAttribute('#imageLink','href'),await page.getAttribute('#start','href'))
    assert.match(await page.getAttribute('#code','href'),/^https:\/\/github.com\/jasonbinong\//)
    await page.click('#pin')
    await page.click('#prev')
    assert.equal(await page.getAttribute('#start','href'),'https://jasonbinong.github.io/'+slug+'/')
    const study=await page.getAttribute('#study','href')
    assert.ok(require('fs').existsSync(study))
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   }
   await page.locator('.choices button').last().press('ArrowRight')
   assert.equal(await page.innerText('#name'),'15 Weeks at UMBC')
   await page.locator('.brand').press('ArrowLeft')
   assert.equal(await page.innerText('#name'),'15 Weeks at UMBC')
   await page.emulateMedia({reducedMotion:'reduce'})
   assert.equal(await page.locator('.skyfx').evaluate(el=>getComputedStyle(el).display),'none')
   for (const path of ['umbc-game','beyond-apply']){
     await page.goto('http://127.0.0.1:8080/'+path+'-case-study.html')
     await page.locator('img').evaluate(img=>img.decode())
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   }
   await page.goto('http://127.0.0.1:8080/transferiq/explain.html')
   await page.waitForSelector('#effects .row',{timeout:5000})
   const first=await page.innerText('#estimate')
   assert.match(first,/One-year estimate .*13\.64m/)
   await page.fill('#scenario input[name=minutes]','2500')
   await page.click('#calculate')
   // The cloud request can take four seconds before the local fallback renders.
   await page.waitForSelector('#scenarioBars .row',{timeout:10000})
   assert.notEqual(await page.innerText('#estimate'),first)
   assert.equal(await page.locator('#scenarioBars .row').count(),6)
   for(const year of ['2022','2023','2024','2025']){
    await page.selectOption('#year',year)
    await page.selectOption('#player',{index:1})
    for(const metric of ['shap','forecast','forest','boost']){
     await page.selectOption('#metric',metric)
     assert.equal(await page.locator('#features .row').count(),6)
     assert.equal(await page.locator('#scores .row').count(),4)
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
   }
   assert.deepEqual(errors,[])
   console.log(width,'passed')
   await page.close()
  }
 } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
