// Actual production-mode OpsApp entry, fake operations module and fake RPCs only.
import assert from 'node:assert/strict'
import {mkdir,writeFile,mkdtemp,readFile,readdir,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {createRequire} from 'node:module'
import {resolve,join} from 'node:path'
import {build,preview} from 'vite'
const tool=process.env.SWTB23_BROWSER_TOOL_DIR
if(!tool)throw Error('BROWSER_TOOL_DIR_REQUIRED')
const {chromium}=createRequire(resolve(tool,'package.json'))('playwright')
const ref='pmwxryavkrjcdobwkryw'
for(const n of ['MANAGER_SHELL_UI','TASKS_FOCUS_UI','WORK_POOL_FOCUS_UI','REVIEW_FOCUS_UI','HISTORY_FOCUS_UI'])process.env['VITE_SWTB22_'+n]='true'
Object.assign(process.env,{NODE_ENV:'production',VITE_SWTB32_TYPED_ASSIGNMENT_RELEASE:'true',VITE_SWTB32_TYPED_RELEASE_PROJECT_REF:ref,VITE_SWTB32_TYPED_RELEASE_ID:'a'.repeat(40),VITE_SWTB28_STAGING_REVIEW_UI:'false',VITE_SWTB22_RECOVERY_REVIEW_UI:'false',VITE_SWTB22_RECOVERY_RELEASE_UI:'true',VITE_SWTB22_RECOVERY_RELEASE_PROJECT_REF:ref,VITE_SWTB23_WORKER_POLICY_RELEASE:'true',VITE_SWTB24_R5_MANAGER_IA_UI:'true',VITE_SWTB19_UNIFIED_WORK_UI:'true',VITE_SWTB21_WORK_POOL_UI:'true',VITE_SWTB21_TERM_MEMBERSHIP_UI:'false',VITE_SWTB18_PRESENCE_APPROVAL_UI:'false',VITE_SUPABASE_URL:'https://'+ref+'.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fake_build_only'})
const out=resolve('test-results/swtb74-resume-trace')
await mkdir(out,{recursive:true})
const root=await mkdtemp(join(tmpdir(),'swtb74-resume-build-'))
let server,browser,context,page,blocked=0
const errors=[]
try{
 const configFile=resolve('tests/browser/vite.swtb27-opsapp.config.mjs'),entry='tests/browser/swtb74-resume-trace.html'
 await build({configFile,mode:'production',base:'/',build:{outDir:root,emptyOutDir:true,rollupOptions:{input:resolve(entry)}}})
 const assets=await readdir(join(root,'assets'));let found=false
 for(const a of assets.filter(a=>a.endsWith('.js'))){const s=await readFile(join(root,'assets',a),'utf8');assert.doesNotMatch(s,/SWTB28_STAGING_REVIEW_BLOCKED/);if(s.includes('TYPED_RELEASE_ADMISSION_BLOCKED'))found=true}
 assert.equal(found,true,'RELEASE_ENTRY_NOT_BUILT')
 server=await preview({configFile,mode:'production',base:'/',build:{outDir:root},preview:{host:'127.0.0.1',port:4189,strictPort:true}})
 browser=await chromium.launch({headless:process.env.SWTB65_HEADED!=='1',channel:'chrome',args:['--no-sandbox','--disable-background-networking']})
 context=await browser.newContext({viewport:{width:1440,height:900},locale:'fa-IR',serviceWorkers:'block'})
 await context.route('**/*',r=>new URL(r.request().url()).origin==='http://127.0.0.1:4189'?r.continue():(blocked++,r.abort('blockedbyclient')))
 page=await context.newPage();page.on('pageerror',e=>errors.push(e.message))
 await page.goto('http://127.0.0.1:4189/'+entry,{waitUntil:'domcontentloaded'});await page.bringToFront()
 const button=name=>page.getByRole('button',{name,exact:true})
 const state=async n=>page.locator('[aria-label="مالک مشترک واگذاری"][data-state="'+n+'"]').waitFor({timeout:15000})
 const route=id=>page.locator('[data-swtb22-route="'+id+'"]')
 const calls=()=>page.evaluate(()=>globalThis.__qaTypedRelease.calls())
 const counts=()=>page.evaluate(()=>globalThis.__qaDayBatch.counts())
 await state('blocked');assert.equal(await button('+ تعریف کار').count(),0);assert.equal(await button('خروج').isEnabled(),true)
 assert.deepEqual((await calls()).map(x=>x.route),['ops_assignment_typed_release_status_v2'])
 await page.evaluate(()=>globalThis.__qaTypedRelease.ready(true))
 await button('بررسی مجدد دسترسی').click();await state('idle')
 await route('tasks').click();await state('idle')
 // Measure the same mounted batch composer after controlled activation events.
 const common=button('+ تعریف کار'),dialog=page.getByRole('dialog',{name:'واگذاری مجموعه‌ای کارها'})
 await common.click()
 const launcher=page.getByRole('dialog',{name:'تعریف کار جدید',exact:true})
 await launcher.waitFor()
 assert.equal(await launcher.evaluate(e=>e.matches(':modal')),true)
 assert.equal(await launcher.evaluate(e=>e.contains(document.activeElement)),true)
 const choices=launcher.getByRole('group',{name:'روش تخصیص کار'})
 assert.equal(await choices.getByRole('button').count(),4)
 const initialCalls=(await calls()).length
 await page.screenshot({path:resolve(out,'swtb77-launcher-desktop.png')})
 await page.keyboard.press('Escape')
 await launcher.waitFor({state:'detached'})
 assert.equal(await common.evaluate(e=>e===document.activeElement),true)
 assert.equal((await calls()).length,initialCalls,'cancel must not dispatch')
 await page.setViewportSize({width:390,height:844})
 await common.click();await launcher.waitFor()
 assert.equal(await launcher.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&e.scrollWidth<=e.clientWidth+2}),true)
 await page.screenshot({path:resolve(out,'swtb77-launcher-mobile.png')})
 await choices.getByRole('button',{name:'انصراف',exact:true}).click()
 await launcher.waitFor({state:'detached'})
 await page.setViewportSize({width:1440,height:900})
 await common.click();await launcher.waitFor()
 await choices.getByRole('button',{name:/واگذاری مجموعه‌ای/}).click()
 await launcher.waitFor({state:'detached'})
 console.log('SWTB77_NATIVE_LAUNCHER_MODAL_ESCAPE_MOBILE_HANDOFF_PASS')
 await dialog.waitFor()
 const batch=dialog.getByRole('region',{name:'پیش‌نمایش واگذاری مجموعه‌ای'})
 const title=batch.getByLabel('عنوان کار ۱',{exact:true})
 await title.fill('SWTB74 SYNTHETIC DRAFT')
 await batch.getByRole('checkbox',{name:'دانشجوکار الف',exact:true}).check()
 const batchPicker=batch.getByRole('group',{name:'انتخاب دانشجوکاران',exact:true})
 const batchSearch=batchPicker.getByRole('searchbox',{name:'جست‌وجوی دانشجوکار'})
 await batchSearch.fill('دانشجوکار ب')
 assert.equal(await batchPicker.getByRole('checkbox',{name:'دانشجوکار الف',exact:true}).count(),0)
 assert.equal(await batchPicker.getByRole('button',{name:'حذف دانشجوکار الف از انتخاب',exact:true}).isVisible(),true)
 await batchPicker.getByRole('checkbox',{name:'دانشجوکار ب',exact:true}).check()
 await batchPicker.getByRole('button',{name:'حذف دانشجوکار ب از انتخاب',exact:true}).click()
 assert.equal(await batchPicker.getByRole('checkbox',{name:'دانشجوکار ب',exact:true}).isChecked(),false)
 await batchSearch.fill('')
 assert.equal(await batchPicker.getByRole('checkbox',{name:'دانشجوکار الف',exact:true}).isChecked(),true)
 await page.screenshot({path:resolve(out,'swtb78-batch-picker.png')})
 await batch.getByRole('button',{name:'+ افزودن کار دیگر',exact:true}).click()
 const matrix=batch.getByRole('region',{name:'ماتریس تخصیص مسئولان',exact:true})
 await matrix.waitFor()
 const matrixSearch=matrix.getByRole('searchbox',{name:'جست‌وجوی دانشجوکار در ماتریس'})
 const firstA=matrix.getByRole('checkbox',{name:'کار ۱ — دانشجوکار الف',exact:true})
 const secondB=matrix.getByRole('checkbox',{name:'کار ۲ — دانشجوکار ب',exact:true})
 assert.equal(await firstA.isChecked(),true)
 await secondB.check()
 await matrixSearch.fill('دانشجوکار ب')
 assert.equal(await firstA.count(),0)
 assert.equal(await secondB.isChecked(),true)
 await matrix.getByText(/۱ انتخاب خارج از نتایج جست‌وجو/).waitFor()
 await page.screenshot({path:resolve(out,'swtb81-matrix-filtered.png')})
 await matrix.getByRole('button',{name:'نمایش همه افراد',exact:true}).click()
 assert.equal(await firstA.isChecked(),true)
 assert.equal(await secondB.isChecked(),true)
 await page.screenshot({path:resolve(out,'swtb81-matrix-all.png')})
 await batch.getByRole('button',{name:'حذف کار ۲',exact:true}).click()
 await matrix.waitFor({state:'detached'})
 assert.equal(await batch.getByRole('checkbox',{name:'دانشجوکار الف',exact:true}).isChecked(),true)
 console.log('SWTB81_MATRIX_FILTER_PRESERVES_ASSIGNMENTS_AND_SINGLE_ROW_PASS')
 const ready=()=>page.waitForFunction(()=>{
  const d=document.querySelector('dialog[aria-labelledby="swtb22-task-editor-heading"]')
  const e=d?.querySelector('input[maxlength="160"]')
  return d?.open&&e&&!e.disabled&&!e.closest('fieldset:disabled')&&!!document.querySelector('[aria-label="مالک مشترک واگذاری"][data-state="idle"]')&&!d.closest('.ops-recheck-frozen')
 },{},{timeout:30000,polling:10})
 await ready()
 const results=[]
 for(const latency of [0,40,120]){
  for(let sample=1;sample<=3;sample++){
   await page.waitForTimeout(300)
   const before=(await calls()).length
   const n=await page.evaluate(()=>globalThis.__qaOpsApp.counts().identityReads)
   await page.evaluate(ms=>{
    globalThis.__qaResumeTrace.start(ms)
    globalThis.__qaResumeProbe={visibleMs:null,readyMs:null,held:false}
    window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('focus'))
   },latency)
   // A single polling loop records both milestones with the same browser clock.
   await page.waitForFunction(()=>{
    const p=globalThis.__qaResumeProbe,d=document.querySelector('dialog[aria-labelledby="swtb22-task-editor-heading"]')
    const e=d?.querySelector('input[maxlength="160"]'),held=!!document.querySelector('.ops-recheck-frozen[inert]')
    if(held)p.held=true
    const visible=d?.open&&!d.closest('.ops-recheck-frozen')&&getComputedStyle(d).visibility!=='hidden'&&getComputedStyle(d).display!=='none'
    if(visible&&p.visibleMs===null)p.visibleMs=globalThis.__qaResumeTrace.now()
    if(visible&&e&&!e.disabled&&!e.closest('fieldset:disabled')&&document.querySelector('[aria-label="مالک مشترک واگذاری"][data-state="idle"]')){
     p.readyMs=globalThis.__qaResumeTrace.now();return true
    }
    return false
   },{},{timeout:30000,polling:10})
   await page.waitForFunction(n=>globalThis.__qaOpsApp.counts().identityReads>n,n,{timeout:10000})
   await ready()
   assert.equal(await title.inputValue(),'SWTB74 SYNTHETIC DRAFT')
   assert.equal(await batch.getByRole('checkbox',{name:'دانشجوکار الف',exact:true}).isChecked(),true)
   // Allow late read-only effects to settle before the next activation.
   await page.waitForTimeout(500+latency*4)
   const probe=await page.evaluate(()=>({...globalThis.__qaResumeProbe,trace:globalThis.__qaResumeTrace.entries()}))
   const delta=(await calls()).slice(before)
   const byRoute=Object.fromEntries([...new Set(delta.map(x=>x.route))].map(k=>[k,delta.filter(x=>x.route===k).length]))
   assert.ok(delta.length>0);assert.ok(delta.every(x=>x.action===null||x.action==='discover'))
   const entry={latency,sample,identityDelta:await page.evaluate(()=>globalThis.__qaOpsApp.counts().identityReads)-n,visibleMs:Math.round(probe.visibleMs),readyMs:Math.round(probe.readyMs),heldObserved:probe.held,byRoute,trace:probe.trace}
   assert.equal(entry.identityDelta,1)
   assert.ok(entry.readyMs>=entry.visibleMs)
   assert.equal(byRoute.ops_get_operations_v3,1,'one fresh protected work read per activation')
   assert.equal(byRoute.ops_get_operations_term_dashboard,1)
   assert.equal(byRoute.ops_assignment_batch_control_v1,2,'retain both discovery proofs')
   assert.equal(byRoute.ops_assignment_typed_release_status_v2,6,'retain all scoped admission checks')
   results.push(entry)
   console.log('SWTB74_SAMPLE '+JSON.stringify({...entry,trace:undefined}))
  }
 }
 // Manual refresh must remain independent of the owner resume revision.
 await button('بستن و حفظ پیش‌نویس').click()
 await dialog.waitFor({state:'hidden'})
 await page.evaluate(()=>globalThis.__qaResumeTrace.start(40))
 const manualBefore=(await calls()).length
 await button('به‌روزرسانی').click()
 await page.waitForFunction(n=>globalThis.__qaTypedRelease.calls().slice(n).some(x=>x.route==='ops_get_operations_v3'),manualBefore,{timeout:15000})
 await state('idle')
 await page.waitForTimeout(500)
 const manual=(await calls()).slice(manualBefore)
 assert.equal(manual.filter(x=>x.route==='ops_get_operations_v3').length,1)
 assert.equal(manual.filter(x=>x.route==='ops_get_operations_term_dashboard').length,1)
 assert.equal(manual.filter(x=>x.route==='ops_assignment_batch_control_v1').length,2)
 assert.equal(manual.filter(x=>x.route==='ops_assignment_typed_release_status_v2').length,5)
 console.log('SWTB75_MANUAL_REFRESH_RETAINED '+JSON.stringify(manual.map(x=>x.route)))
 // Ready controls are secondary, but both remain available without altering admission.
 const panel=page.locator('.swtb76-recovery-quiet')
 const tools=panel.locator('details.swtb76-recovery-tools')
 await panel.waitFor()
 assert.equal(await tools.evaluate(e=>e.open),false)
 assert.equal(await button('بررسی مجدد آمادگی واگذاری').isVisible(),false)
 assert.equal(await button('بررسی وضعیت درخواست').isVisible(),false)
 await panel.screenshot({path:resolve(out,'ready-compact.png')})
 await tools.locator('summary').click()
 assert.equal(await button('بررسی مجدد آمادگی واگذاری').isVisible(),true)
 assert.equal(await button('بررسی وضعیت درخواست').isVisible(),true)
 await panel.screenshot({path:resolve(out,'ready-tools-open.png')})
 await page.evaluate(()=>globalThis.__qaTypedRelease.drain())
 await button('بررسی مجدد آمادگی واگذاری').click()
 await page.getByText('ثبت درخواست جدید موقتاً متوقف است. می‌توانید وضعیت درخواست قبلی و رسید آن را بررسی و تعیین تکلیف کنید.',{exact:true}).waitFor()
 // First await the new capability, then its discovery/refresh to settle.
 // A stale pre-click idle state or a busy state is not acceptance.
 await state('idle')
 await button('بررسی وضعیت درخواست').waitFor({state:'visible',timeout:15000})
 assert.equal(await panel.count(),0)
 assert.equal(await button('بررسی مجدد آمادگی واگذاری').isVisible(),true)
 assert.equal(await button('بررسی وضعیت درخواست').isVisible(),true)
 await page.locator('.swtb30-recovery-panel').screenshot({path:resolve(out,'recover-only.png')})
 await page.evaluate(()=>globalThis.__qaTypedRelease.ready(true))
 await button('بررسی مجدد آمادگی واگذاری').click()
 await panel.waitFor()
 console.log('SWTB76_QUIET_READY_RECOVERY_ONLY_AND_EXPLICIT_RECHECK_PASS')
 await common.click();await launcher.waitFor()
 await choices.getByRole('button',{name:/واگذاری مستقیم/}).click()
 const direct=page.getByRole('dialog',{name:'واگذاری مستقیم کار جدید'})
 await direct.waitFor()
 const picker=direct.getByRole('group',{name:'انتخاب دانشجوکاران',exact:true})
 await picker.locator('summary').click()
 const search=picker.getByRole('searchbox',{name:'جست‌وجوی دانشجوکار'})
 await search.fill('الف')
 await picker.getByRole('checkbox',{name:'دانشجوکار الف',exact:true}).check()
 await search.fill('دانشجوکار ب')
 await picker.getByRole('checkbox',{name:'دانشجوکار ب',exact:true}).check()
 assert.equal(await picker.getByRole('button',{name:'حذف دانشجوکار الف از انتخاب',exact:true}).isVisible(),true)
 await picker.getByRole('button',{name:'حذف دانشجوکار الف از انتخاب',exact:true}).click()
 await search.fill('')
 assert.equal(await picker.getByRole('checkbox',{name:'دانشجوکار الف',exact:true}).isChecked(),false)
 assert.equal(await picker.getByRole('checkbox',{name:'دانشجوکار ب',exact:true}).isChecked(),true)
 await page.screenshot({path:resolve(out,'swtb78-direct-picker.png')})
 await button('بستن و حفظ پیش‌نویس').click()
 console.log('SWTB78_SEARCH_SELECTION_AND_EXPLICIT_REMOVAL_BOTH_EDITORS_PASS')
 const c=await counts()
 assert.equal(c.reserves,0);assert.equal(c.commits,0);assert.equal(c.acks,0);assert.equal(c.legacyFallback,0);assert.equal(blocked,0);assert.deepEqual(errors,[])
 await writeFile(resolve(out,'baseline.json'),JSON.stringify({mode:'synthetic controlled focus; injected delay per fake RPC/getUser/parent identity; no real network',results},null,2))
 console.log('SWTB75_SINGLE_SCOPED_READ_9_SAMPLES_NO_WRITES_PASS')
}catch(e){console.error('SWTB74_BASELINE_FAILED',JSON.stringify({errors,blocked}));throw e}
finally{await context?.close().catch(()=>{});await browser?.close().catch(()=>{});await new Promise(r=>server?.httpServer?server.httpServer.close(r):r());await rm(root,{recursive:true,force:true})}
