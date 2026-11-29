// Actual WorkerOperations with the existing synthetic shell, not real OpsApp authentication.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import {createServer} from 'vite'
const tool=process.env.SWTB23_BROWSER_TOOL_DIR
if(!tool)throw Error('BROWSER_TOOL_DIR_REQUIRED')
const {chromium}=createRequire(resolve(tool,'package.json'))('playwright')
Object.assign(process.env,{VITE_SWTB21_WORK_POOL_UI:'true',VITE_SWTB19_UNIFIED_WORK_UI:'true',VITE_SWTB21_DESK_POOL_UI:'true',VITE_SWTB23_WORKER_POLICY_RELEASE:'true'})
const out=resolve('test-results/swtb65-worker-visual')
await mkdir(out,{recursive:true})
let server,browser,context,page
const errors=[],external=[],captures=[]
try{
 server=await createServer({configFile:resolve('tests/browser/vite.smoke.config.mjs')});await server.listen()
 browser=await chromium.launch({headless:true,channel:'chrome',args:['--no-sandbox','--disable-background-networking']})
 context=await browser.newContext({viewport:{width:1440,height:900},hasTouch:true,locale:'fa-IR',serviceWorkers:'block'})
 await context.addInitScript(()=>localStorage.setItem('swtb-worker-guide:v1:SWTB_CHROMIUM_SYNTHETIC_WORKER','suppressed'))
 await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin==='http://127.0.0.1:4177')return r.continue();external.push(u.origin);return r.abort('blockedbyclient')})
 page=await context.newPage();page.on('pageerror',e=>errors.push(e.message))
 await page.goto('http://127.0.0.1:4177/tests/browser/worker-mobile-smoke.html')
 const nav=page.locator('.ow-b3-sidebar .ow-tabs')
 const list=page.locator('.ow-worker-tasks')
 await list.locator('.ow-item').first().waitFor()
 const capture=async(name)=>{await page.screenshot({path:resolve(out,name+'.png')});captures.push(name)}
 // Existing real report modal with entirely synthetic data.
 const card=list.locator('.ow-item').filter({hasText:'کار نمونهٔ امروز'})
 await card.locator('.ow-worker-report-trigger').click()
 const dialog=card.locator('dialog')
 await dialog.waitFor({state:'visible'})
 const note=dialog.locator('textarea').first()
 await note.fill('SWTB65 SYNTHETIC WORKER UNSENT REPORT')
 await capture('desktop-report-before')
 await page.evaluate(()=>globalThis.__qaSetFrozen(true))
 await dialog.waitFor({state:'hidden'})
 assert.equal(await dialog.count(),1)
 assert.equal(await page.locator('.ops-recheck-frozen[inert][aria-hidden="true"]').count(),1)
 assert.equal(await page.locator('dialog.ops-recheck-curtain').evaluate(e=>e.open),true)
 await capture('desktop-report-frozen')
 await page.evaluate(()=>globalThis.__qaSetFrozen(false))
 await dialog.waitFor({state:'visible'})
 assert.equal(await note.inputValue(),'SWTB65 SYNTHETIC WORKER UNSENT REPORT')
 await capture('desktop-report-restored')
 await dialog.getByRole('button',{name:'بستن پنجره ثبت کار'}).click()
 await dialog.waitFor({state:'hidden'})
 // Read-only screenshots across all four worker destinations in desktop and mobile.
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:width===390?844:900})
  for(const [label,selector,name] of [['کارهای من','.ow-worker-tasks','tasks'],['زمان حضور','.ow-worker-availability-panel','presence'],['سوابق گزارش‌ها','.ow-worker-history-panel','history'],['حساب من','.ow-self-profile','account']]){
   await nav.getByRole('button',{name:label,exact:true}).click()
   await page.locator(selector).waitFor()
   if(name==='presence')await page.locator('.ow-month-day.is-today').waitFor()
   if(name==='account')await page.locator(selector).getByText('synthetic@example.invalid',{exact:true}).waitFor()
   await capture(width+'-'+name)
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'viewport overflow '+width+' '+name)
  }
 }
 assert.equal(await page.evaluate(()=>globalThis.__qaWriteAttempts),0)
 assert.equal(await page.evaluate(()=>globalThis.__qaClaimCalls.length),0)
 assert.deepEqual(errors,[]);assert.deepEqual(external,[])
 await writeFile(resolve(out,'observations.json'),JSON.stringify({mode:'synthetic WorkerOperations shell, not actual Auth',captures,writes:0,external:0,unsentReportPreserved:true},null,2))
 console.log('SWTB65_WORKER_VISUAL_FREEZE_AND_11_CAPTURES_PASS '+captures.length)
}finally{await context?.close().catch(()=>{});await browser?.close().catch(()=>{});await server?.close().catch(()=>{})}
