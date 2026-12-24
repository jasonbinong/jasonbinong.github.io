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
   assert.deepEqual(errors,[])
   console.log(width,'passed')
   await page.close()
  }
 } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
