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
for(const n of ['MANAGER_SHELL_UI','TASKS_FOCUS_UI','WORK_POOL_FOCUS_UI','REVIEW_FOCUS_UI','HISTORY_FOCUS_UI','PRESENCE_FOCUS_UI'])process.env['VITE_SWTB22_'+n]='true'
Object.assign(process.env,{NODE_ENV:'production',VITE_SWTB32_TYPED_ASSIGNMENT_RELEASE:'true',VITE_SWTB32_TYPED_RELEASE_PROJECT_REF:ref,VITE_SWTB32_TYPED_RELEASE_ID:'a'.repeat(40),VITE_SWTB28_STAGING_REVIEW_UI:'false',VITE_SWTB22_RECOVERY_REVIEW_UI:'false',VITE_SWTB22_RECOVERY_RELEASE_UI:'true',VITE_SWTB22_RECOVERY_RELEASE_PROJECT_REF:ref,VITE_SWTB23_WORKER_POLICY_RELEASE:'true',VITE_SWTB24_R5_MANAGER_IA_UI:'true',VITE_SWTB19_UNIFIED_WORK_UI:'true',VITE_SWTB21_WORK_POOL_UI:'true',VITE_SWTB21_TERM_MEMBERSHIP_UI:'false',VITE_SWTB18_PRESENCE_APPROVAL_UI:'false',VITE_SUPABASE_URL:'https://'+ref+'.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fake_build_only'})
const out=resolve('test-results/swtb61-resume-diagnostic')
await mkdir(out,{recursive:true})
const root=await mkdtemp(join(tmpdir(),'swtb61-resume-build-'))
let server,browser,context,page,blocked=0
const errors=[]
try{
 const configFile=resolve('tests/browser/vite.swtb27-opsapp.config.mjs'),entry='tests/browser/swtb32-typed-release-opsapp.html'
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
 // Real manager team calendar in the normal production-mode synthetic OpsApp.
 await route('availability').click();await state('idle')
 const calendar=page.locator('.swtb22-manager-teamcal')
 const inspector=calendar.locator('#swtb22-presence-day-inspector')
 const week=calendar.locator('.ow-teamcal-week')
 const month=calendar.locator('.ow-teamcal-month')
 await calendar.waitFor()
 assert.equal(await week.locator('.ow-teamcal-week-row').count(),7)
 assert.ok(await month.locator('.ow-teamcal-day').count()>=29)
 assert.equal(await inspector.count(),0)
 assert.equal(await calendar.locator('[aria-pressed="true"]').count(),0)
 const layout=await calendar.evaluate(root=>{
  const a=root.querySelector('.ow-teamcal-week').getBoundingClientRect(),b=root.querySelector('.ow-teamcal-month').getBoundingClientRect()
  return {adjacent:Math.abs(a.top-b.top)<12&&(a.right<=b.left+5||b.right<=a.left+5),week:a.width,month:b.width,overflow:document.documentElement.scrollWidth>innerWidth+2}
 })
 assert.ok(layout.adjacent&&layout.week>320&&layout.month>260&&!layout.overflow,JSON.stringify(layout))
 await page.screenshot({path:resolve(out,'swtb80-manager-calendar-desktop.png')})
 await week.getByRole('button',{name:'هفته بعد',exact:true}).click()
 assert.equal(await inspector.count(),0)
 const future=week.locator('.ow-teamcal-week-row').first()
 await future.click();await inspector.waitFor()
 assert.equal(await calendar.locator('.ow-teamcal-week-row[aria-pressed="true"]').count(),1)
 assert.equal(await calendar.locator('.ow-teamcal-day[aria-pressed="true"]').count(),1)
 assert.equal(await inspector.locator('h3').evaluate(e=>e===document.activeElement),true)
 const dayText=await inspector.locator('h3').textContent()
 await page.screenshot({path:resolve(out,'swtb80-manager-calendar-day.png')})
 await inspector.locator('.swtb22-presence-person-actions button:not([disabled])').first().click()
 const individual=page.locator('dialog.ow-presence-date-dialog[open]')
 await individual.waitFor()
 await individual.getByRole('button',{name:'بستن',exact:true}).click()
 await button('بازگشت به برنامه همه دانشجوکارها').click()
 await inspector.waitFor()
 assert.equal(await inspector.locator('h3').textContent(),dayText)
 await inspector.getByRole('button',{name:'بستن جزئیات',exact:true}).click()
 await inspector.waitFor({state:'detached'})
 await page.setViewportSize({width:390,height:844})
 assert.ok(await calendar.evaluate(root=>{const a=root.querySelector('.ow-teamcal-week').getBoundingClientRect(),b=root.querySelector('.ow-teamcal-month').getBoundingClientRect();return b.top>=a.bottom-2&&document.documentElement.scrollWidth<=innerWidth+2}))
 await page.screenshot({path:resolve(out,'swtb80-manager-calendar-mobile.png')})
 await page.setViewportSize({width:1440,height:900})
 console.log('SWTB80_MANAGER_CALENDAR_ADJACENT_ON_DEMAND_RESTORE_MOBILE_PASS')
 await route('tasks').click();await state('idle')
 // Deterministic activation events in actual Chrome, with the existing synthetic server.
 // Not a real-account or OS focus acceptance; no reserve/commit/ack requests.
 const common=button('+ تعریف کار')
 const dialog=page.getByRole('dialog',{name:'واگذاری مجموعه‌ای کارها'})
 const physical=page.locator('dialog[aria-labelledby="swtb22-task-editor-heading"]')
 await common.click()
 await page.getByRole('group',{name:'روش تخصیص کار'}).getByRole('button',{name:/واگذاری مجموعه‌ای/}).click()
 await dialog.waitFor()
 const batch=dialog.getByRole('region',{name:'پیش‌نمایش واگذاری مجموعه‌ای'})
 const title=batch.getByLabel('عنوان کار ۱',{exact:true})
 const draft='SWTB61 SYNTHETIC UNSAVED DRAFT'
 await title.fill(draft)
 await batch.getByRole('checkbox',{name:'دانشجوکار الف',exact:true}).check()
 assert.equal(await title.inputValue(),draft)
 assert.equal(await physical.count(),1)
 await page.screenshot({path:resolve(out,'01-before-resume.png')})
 const readsBefore=await page.evaluate(()=>globalThis.__qaOpsApp.counts().identityReads)
 await page.evaluate(()=>{
   globalThis.__swtb61ReleaseIdentity=globalThis.__qaOpsApp.holdIdentity()
   window.dispatchEvent(new Event('blur'))
   window.dispatchEvent(new Event('focus'))
 })
 await page.waitForFunction(n=>globalThis.__qaOpsApp.counts().identityReads>n,readsBefore,{timeout:10000})
 // Check physical DOM, not accessibility visibility or an overlay.
 await physical.waitFor({state:'hidden',timeout:5000})
 const duringDetached=await physical.count()===0
 const duringHidden=!(await physical.isVisible())
 const frozen=await page.locator('.ops-recheck-frozen[inert][aria-hidden="true"]').count()>0
 assert.equal(duringHidden,true);assert.equal(frozen,true)
 try{await page.screenshot({path:resolve(out,'02-held-identity.png')})}
 finally{await page.evaluate(()=>{globalThis.__swtb61ReleaseIdentity();delete globalThis.__swtb61ReleaseIdentity})}
 await state('idle')
 await dialog.waitFor({timeout:15000})
 await title.waitFor({timeout:15000})
 await page.waitForFunction(()=>{const e=document.querySelector('dialog[aria-labelledby="swtb22-task-editor-heading"] input[maxlength="160"]');return e&&!e.disabled&&!e.closest('fieldset:disabled')},{timeout:15000})
 const afterOpen=await physical.count()===1 && await physical.evaluate(e=>e.open===true)
 const afterTitle=afterOpen?await title.inputValue().catch(()=>null):null
 const preserved=afterOpen&&afterTitle===draft
 assert.equal(duringDetached,false,'authorized dialog must stay mounted during suspension')
 assert.equal(preserved,true,'same-principal draft and modal must return')
 assert.equal(await batch.getByRole('checkbox',{name:'دانشجوکار الف',exact:true}).isChecked(),true)
 await page.screenshot({path:resolve(out,'03-after-resume.png')})
 // Preserve the launcher's selection step and the direct editor as well.
 await button('بستن و حفظ پیش‌نویس').click()
 await dialog.waitFor({state:'hidden'})
 await common.click()
 const choices=page.getByRole('group',{name:'روش تخصیص کار'})
 await choices.waitFor()
 const resume=async()=>{
   const n=await page.evaluate(()=>globalThis.__qaOpsApp.counts().identityReads)
   await page.evaluate(()=>{window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('focus'))})
   await page.waitForFunction(n=>globalThis.__qaOpsApp.counts().identityReads>n,n,{timeout:10000})
   await state('idle')
 }
 await resume()
 await choices.waitFor({timeout:15000})
 await choices.getByRole('button',{name:/واگذاری مستقیم/}).click()
 const direct=page.getByRole('dialog',{name:'واگذاری مستقیم کار جدید'})
 await direct.waitFor()
 const directTitle=direct.getByLabel('عنوان کار',{exact:true})
 await directTitle.fill('SWTB62 SYNTHETIC DIRECT')
 await direct.getByLabel('واحد انجام کار',{exact:true}).selectOption('research')
 await resume()
 await direct.waitFor({timeout:15000})
 assert.equal(await directTitle.inputValue(),'SWTB62 SYNTHETIC DIRECT')
 assert.equal(await direct.getByLabel('واحد انجام کار',{exact:true}).inputValue(),'research')
 // Repeated focus/visible notifications without a new leave are not new activations.
 const measure=async()=>({identity:await page.evaluate(()=>globalThis.__qaOpsApp.counts().identityReads),status:(await calls()).filter(x=>x.route==='ops_assignment_typed_release_status_v2').length,all:(await calls()).length})
 const stable=await measure()
 for(let n=0;n<3;n++){
  await page.evaluate(()=>{window.dispatchEvent(new Event('focus'));document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('focus'))})
  await page.waitForTimeout(200)
 }
 const duplicate=await measure()
 assert.deepEqual(duplicate,stable,'duplicate activation notifications must not trigger another check or read')
 assert.equal(await directTitle.inputValue(),'SWTB62 SYNTHETIC DIRECT')
 // Real leave and return must still perform new online identity and typed checks.
 await resume()
 await direct.waitFor({timeout:15000})
 const fresh=await measure()
 assert.equal(fresh.identity,stable.identity+1)
 assert.ok(fresh.status>stable.status)
 console.log('SWTB64_DUPLICATE_ACTIVATION_COALESCED '+JSON.stringify({stable,duplicate,fresh}))
 // Same-actor auth refresh is not a grant: wait for a new status response.
 const statusBefore=(await calls()).filter(x=>x.route==='ops_assignment_typed_release_status_v2').length
 await page.evaluate(()=>globalThis.__qaDayBatch.refresh())
 await page.waitForFunction(n=>globalThis.__qaTypedRelease.calls().filter(x=>x.route==='ops_assignment_typed_release_status_v2').length>n,statusBefore,{timeout:15000})
 await state('idle')
 await direct.waitFor({timeout:15000})
 assert.equal(await directTitle.inputValue(),'SWTB62 SYNTHETIC DIRECT')
 await page.screenshot({path:resolve(out,'04-direct-after-refresh.png')})
 console.log('SWTB63_CHOOSER_DIRECT_AND_SAME_ACTOR_TOKEN_REFRESH_PASS')
 // Open the actual opportunity composer through the common launcher, then leave
 // using a second Chrome tab rather than manually dispatched synthetic events.
 await button('بستن و حفظ پیش‌نویس').click()
 await direct.waitFor({state:'hidden'})
 await common.click()
 await choices.getByRole('button',{name:/انتشار فرصت کاری/}).click()
 const opportunity=page.locator('.swtb19-unified-work__form')
 await opportunity.waitFor({timeout:15000})
 const offerDialog=page.getByRole('dialog',{name:'انتشار فرصت کاری',exact:true})
 await offerDialog.waitFor()
 assert.equal(await offerDialog.evaluate(e=>e.matches(':modal')),true)
 const offerTitle=opportunity.getByLabel('عنوان کار',{exact:true})
 const offerDescription=opportunity.getByLabel(/شرح کار و نتیجه مورد انتظار/)
 await offerTitle.fill('SWTB65 SYNTHETIC OPPORTUNITY')
 await offerDescription.fill('شرح مصنوعی برای سنجش حفظ فرم')
 await page.screenshot({path:resolve(out,'05-opportunity-before.png')})
 await page.keyboard.press('Escape')
 await offerDialog.waitFor({state:'detached'})
 assert.equal(await common.evaluate(e=>e===document.activeElement),true)
 await common.click()
 await choices.getByRole('button',{name:/انتشار فرصت کاری/}).click()
 await offerDialog.waitFor()
 assert.equal(await offerTitle.inputValue(),'SWTB65 SYNTHETIC OPPORTUNITY')
 assert.equal(await offerDescription.inputValue(),'شرح مصنوعی برای سنجش حفظ فرم')
 await page.setViewportSize({width:390,height:844})
 assert.equal(await offerDialog.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&e.scrollWidth<=e.clientWidth+2}),true)
 await page.screenshot({path:resolve(out,'swtb79-opportunity-mobile.png')})
 await page.setViewportSize({width:1440,height:900})
 console.log('SWTB79_OPPORTUNITY_NATIVE_MODAL_ESCAPE_REOPEN_MOBILE_PASS')
 const previous=await measure()
 const other=await context.newPage()
 let nativeLeave=false
 try{
  await other.goto('about:blank')
  await other.bringToFront()
  nativeLeave=await page.waitForFunction(()=>document.visibilityState==='hidden'||!document.hasFocus(),{},{timeout:5000}).then(()=>true,e=>{if(e.name!=='TimeoutError')throw e;return false})
  await page.bringToFront()
  if(nativeLeave){
   await page.waitForFunction(n=>document.hasFocus()&&document.visibilityState==='visible'&&globalThis.__qaOpsApp.counts().identityReads>n,previous.identity,{timeout:15000})
   await state('idle')
  }
 }finally{await other.close();await page.bringToFront()}
 // The runner may emulate focus on every target; report this as NOT TESTED,
 // never silently convert missing browser events into native acceptance.
 if(!nativeLeave)console.log('SWTB65_NATIVE_TAB_ACTIVATION_NOT_TESTED_NO_OBSERVED_LEAVE')
 await state('idle')
 await resume()
 await opportunity.waitFor({timeout:15000})
 await page.waitForFunction(()=>{const x=document.querySelector('.swtb19-unified-work__form input');return x&&!x.disabled},{},{timeout:15000})
 assert.equal(await offerTitle.inputValue(),'SWTB65 SYNTHETIC OPPORTUNITY')
 assert.equal(await offerDescription.inputValue(),'شرح مصنوعی برای سنجش حفظ فرم')
 await page.screenshot({path:resolve(out,'06-opportunity-after.png')})
 console.log('SWTB65_OPPORTUNITY_CONTROLLED_RESUME_PASS')
 if(nativeLeave)console.log('SWTB65_NATIVE_TAB_ACTIVATION_OBSERVED_AND_DRAFT_PASS')
 // Opt-in fake opportunity server. Simulate committed create with lost response;
 // never send a real network request or re-use this hook outside the test harness.
 await page.evaluate(()=>{
  let record=null,count=0
  globalThis.__qaOpportunityFixture={
   create:async({requestId,payload})=>{
    if(++count!==1||record)throw Error('SYNTHETIC_DUPLICATE_CREATE')
    record={requestId,payload:structuredClone(payload)}
    throw Error('SYNTHETIC_RESPONSE_LOST_AFTER_COMMIT')
   },
   read:()=>record?{ok:true,templates:[{id:'qa-template',title:record.payload.title,description:record.payload.description,unit:record.payload.unitCode,kind:'general',state:'active'}],opportunities:[{id:'qa-offer',template_id:'qa-template',manager_request_id:record.requestId,state:'published',date:record.payload.startDate,end_date:record.payload.endDate,effort_budget_minutes:record.payload.totalMinutes,reserved_minutes:0,claimed_count:0,capacity:1}]}:{ok:true,templates:[],opportunities:[]},
   count:()=>count
  }
 })
 await offerDialog.getByRole('button',{name:'ثبت و انتشار کار',exact:true}).click()
 const recover=offerDialog.getByRole('button',{name:'بررسی نتیجه از سرور',exact:true})
 await recover.waitFor({timeout:15000})
 assert.equal(await offerDialog.getByRole('button',{name:'بستن و حفظ پیش‌نویس',exact:true}).isDisabled(),true)
 assert.equal(await offerDialog.getByRole('button',{name:'ثبت و انتشار کار',exact:true}).isDisabled(),true)
 await page.keyboard.press('Escape')
 assert.equal(await offerDialog.evaluate(e=>e.matches(':modal')),true)
 await page.screenshot({path:resolve(out,'swtb79-opportunity-unknown.png')})
 await recover.click()
 await offerDialog.waitFor({state:'detached',timeout:15000})
 await page.getByText('ثبت قبلی در سرور تأیید شد؛ هیچ کار تکراری ساخته نشد.',{exact:true}).waitFor()
 assert.equal(await page.evaluate(()=>globalThis.__qaOpportunityFixture.count()),1)
 await page.evaluate(()=>{delete globalThis.__qaOpportunityFixture})
 await common.click()
 await choices.getByRole('button',{name:/انتشار فرصت کاری/}).click()
 await offerDialog.waitFor()
 await offerTitle.fill('SWTB79 NEW UNSENT DRAFT')
 console.log('SWTB79_OPPORTUNITY_UNKNOWN_RESULT_MODAL_RECOVERY_NO_DUPLICATE_PASS')
 // Actual denied typed admission must discard the retained protected UI.
 await page.evaluate(()=>{globalThis.__qaTypedRelease.ready(false);globalThis.__qaDayBatch.refresh()})
 await state('blocked');await physical.waitFor({state:'detached'})
 assert.equal(await common.count(),0)
 assert.equal(await opportunity.count(),0)
 assert.equal(await offerDialog.count(),0)
 await page.evaluate(()=>globalThis.__qaTypedRelease.ready(true))
 await button('بررسی مجدد دسترسی').click();await state('idle')
 await route('tasks').click();await state('idle')
 await common.click()
 await choices.getByRole('button',{name:/واگذاری مستقیم/}).click()
 await direct.waitFor()
 await directTitle.fill('SWTB65 SYNTHETIC PRIVATE OLD ACTOR')
 await page.evaluate(()=>globalThis.__qaOpsApp.changeActor())
 await physical.waitFor({state:'detached'})
 assert.equal(await common.count(),0)
 assert.equal(await page.locator('input').evaluateAll(es=>es.some(e=>e.value==='SWTB65 SYNTHETIC PRIVATE OLD ACTOR')),false)
 const oldIdentityCount=await page.evaluate(()=>globalThis.__qaOpsApp.counts().identityReads)
 await page.evaluate(()=>{window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('focus'))})
 await page.waitForFunction(n=>globalThis.__qaOpsApp.counts().identityReads>n,oldIdentityCount,{timeout:10000})
 await page.getByText(/نشست مرورگر به حساب دیگری تغییر کرده است/).waitFor({timeout:15000})
 assert.equal(await physical.count(),0)
 console.log('SWTB65_CHANGED_ACTOR_DISCARDS_OLD_DRAFT_PASS')
 const c=await counts(),all=await calls()
 const nonReads=all.filter(x=>x.action!==null&&x.action!=='discover')
 assert.equal(c.reserves,0);assert.equal(c.commits,0);assert.equal(c.acks,0);assert.equal(c.legacyFallback,0)
 assert.deepEqual(nonReads,[]);assert.equal(blocked,0);assert.deepEqual(errors,[])
 const result={mode:'synthetic-real-chrome-event-dispatch',nativeTabObserved:nativeLeave,duringDetached,afterOpen,draftPreserved:preserved,identityReadsBefore:readsBefore,identityReadsAfter:await page.evaluate(()=>globalThis.__qaOpsApp.counts().identityReads),businessWrites:0,blockedExternal:blocked}
 await writeFile(resolve(out,'observations.json'),JSON.stringify(result,null,2))
 console.log('SWTB61_RESUME_DIAGNOSTIC '+JSON.stringify(result))
 console.log('SWTB62_SAME_PRINCIPAL_DRAFT_RESTORED_DENIAL_UNMOUNTS_NO_WRITES')
}catch(e){console.error('SWTB61_DIAGNOSTIC_FAILED',JSON.stringify({errors,blocked}));throw e}
finally{await context?.close().catch(()=>{});await browser?.close().catch(()=>{});await new Promise(r=>server?.httpServer?server.httpServer.close(r):r());await rm(root,{recursive:true,force:true})}
