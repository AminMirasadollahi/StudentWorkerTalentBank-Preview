// Actual production-mode OpsApp entry, fake operations module and fake RPCs only.
import assert from 'node:assert/strict'
import {managerScenarios} from './manager-scenarios.mjs'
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
Object.assign(process.env,{NODE_ENV:'production',VITE_SWTB_REV05_WINDOW_RELEASE:'true',VITE_SWTB_M4_REVIEW_FIXTURE:'true',VITE_SWTB32_TYPED_ASSIGNMENT_RELEASE:'true',VITE_SWTB32_TYPED_RELEASE_PROJECT_REF:ref,VITE_SWTB32_TYPED_RELEASE_ID:'a'.repeat(40),VITE_SWTB28_STAGING_REVIEW_UI:'false',VITE_SWTB22_RECOVERY_REVIEW_UI:'false',VITE_SWTB22_RECOVERY_RELEASE_UI:'true',VITE_SWTB22_RECOVERY_RELEASE_PROJECT_REF:ref,VITE_SWTB23_WORKER_POLICY_RELEASE:'true',VITE_SWTB24_R5_MANAGER_IA_UI:'true',VITE_SWTB19_UNIFIED_WORK_UI:'true',VITE_SWTB21_WORK_POOL_UI:'true',VITE_SWTB21_TERM_MEMBERSHIP_UI:'false',VITE_SWTB18_PRESENCE_APPROVAL_UI:'false',VITE_SUPABASE_URL:'https://'+ref+'.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fake_build_only'})
const out=resolve('test-results/swtb-owner-focused-synthetic')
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
 assert.deepEqual((await calls()).map(x=>x.route),['ops_window_release_status_v1'])
 await page.evaluate(()=>globalThis.__qaTypedRelease.ready(true))
 await button('بررسی مجدد دسترسی').click();await state('idle')
 await route('tasks').click();await state('idle')

 const observed=[];
 const evidence=async(name,target)=>{await target.waitFor({state:'visible'});await target.scrollIntoViewIfNeeded();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'overflow '+name);await page.screenshot({path:resolve(out,'state-'+name+'.png'),animations:'disabled'});};
 await managerScenarios(page,async(id,fn)=>{await fn();observed.push(id);await page.screenshot({path:resolve(out,id+'.png')});},{tabCheck:false,evidence});
 assert.equal(observed.length,11);
 // Current R5 OpsApp shell, both viewport classes; no submissions.
 const shellStates=[
  ['inbox','کارتابل و رسیدگی','.ow-manager-inbox-heading','inbox'],
  ['inbox','تأیید ساعات','.ow-approval-filters','approvals'],
  ['tasks','وظایف واگذارشده','.swtb22-task-directory','tasks'],
  ['tasks','فرصت‌های قابل انتخاب','.swtb19-unified-work','pool'],
  ['availability',null,'.ow-teamcal-week','availability'],
  ['applicants','داوطلبان و پذیرش','.swtb22-candidate-directory','candidates'],
  ['applicants','پرونده دانشجوکاران','.ow-profile-section','profiles'],
  ['terms',null,'[aria-label="نیمسال‌ها و سهمیه‌های ساعات"]','terms'],
  ['history','سوابق و خروجی فعالیت','.swtb22-history-focused','history'],
 ];
 for(const [vp,w,h] of [['desktop',1440,900],['mobile',390,844]]){
  await page.setViewportSize({width:w,height:h});
  for(const [parent,child,selector,name] of shellStates){
   await route(parent).click();
   if(child)await page.getByRole('group',{name:/^بخش‌های /}).getByRole('button',{name:child,exact:true}).click();
   await page.locator(selector).first().waitFor({state:'visible',timeout:15000});
   assert.equal(await route(parent).getAttribute('aria-current'),'page');
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.screenshot({path:resolve(out,'shell-'+vp+'-'+name+'.png'),animations:'disabled'});
  }
  // Repeat the highest-use form states at both viewport sizes. Nothing is submitted.
  const capture=async(name,target)=>{await target.waitFor({state:'visible'});await target.scrollIntoViewIfNeeded();
   const b=await target.boundingBox();assert.ok(b&&b.x+b.width>0&&b.x< w&&b.y+b.height>0&&b.y<h,'inaccessible '+name);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'document overflow '+name);
   await page.screenshot({path:resolve(out,'form-'+vp+'-'+name+'.png'),animations:'disabled'});};
  const open=async(choice)=>{await route('tasks').click();await page.getByRole('group',{name:/^بخش‌های /}).getByRole('button',{name:'وظایف واگذارشده',exact:true}).click();await button('+ تعریف کار').click();await page.getByRole('dialog',{name:'تعریف کار جدید'}).getByRole('button',{name:choice}).click();};
  const close=async(d)=>{await d.getByRole('button',{name:'بستن و حفظ پیش‌نویس'}).click();await d.waitFor({state:'hidden'});};
  await route('tasks').click();await page.getByRole('group',{name:/^بخش‌های /}).getByRole('button',{name:'وظایف واگذارشده',exact:true}).click();const search=page.getByLabel('جست‌وجوی عنوان کار');
  await search.fill('نوبت مصنوعی');const item=page.locator('.ow-task-results .ow-item').filter({hasText:'نوبت مصنوعی کتابخانه'});await item.waitFor();
  await item.locator('summary').click();await capture('task-detail',item.locator('.ow-task-detail'));
  await search.fill('QA_NO_TASK_MATCH_2937');await capture('task-empty-filter',page.getByText('کاری با فیلترهای انتخاب‌شده پیدا نشد.',{exact:true}));await search.fill('');
  const taskHelp=page.locator('details.ow-context-help').filter({hasText:'راهنمای وضعیت کارها'});await taskHelp.locator('summary').click();await capture('task-help',taskHelp);await taskHelp.locator('summary').click();
  await open(/واگذاری مستقیم/);let d=page.getByRole('dialog',{name:'واگذاری مستقیم کار جدید'});await d.waitFor();
  let schedule=d.locator('select:has(option[value="single_report_window"])');await schedule.selectOption('single_report_window');
  await d.getByLabel('عنوان کار',{exact:true}).fill('عنوان نمونه بازه‌ای');await d.getByLabel('شرح مورد انتظار').fill('شرح آزمایشی بدون ثبت');
  await d.getByLabel('واحد انجام کار',{exact:true}).selectOption('research');
  const picker=d.getByRole('group',{name:'انتخاب دانشجوکاران'});if(await picker.locator('details').getAttribute('open')===null)await picker.locator('summary').click();await picker.getByRole('checkbox').first().check();
  await capture('direct-worker-picker',picker);
  await d.getByRole('button',{name:'پایان بازه کار',exact:true}).click();await capture('direct-window-date',d.locator('.jd-popup'));await page.keyboard.press('Escape');
  const pre=d.locator('details').filter({hasText:'پیش‌نیازها (اختیاری)'});if(await pre.getAttribute('open')===null)await pre.locator('summary').click();await capture('direct-prerequisites',pre.getByRole('searchbox'));
  await capture('direct-bottom',d.locator('button[type=submit]'));await close(d);
  await open(/واگذاری مجموعه‌ای/);d=page.getByRole('dialog',{name:'واگذاری مجموعه‌ای کارها'});await d.waitFor();
  const first=d.locator('.swtb24-batch-row').first();await first.getByLabel('عنوان کار ۱',{exact:true}).fill('کار یک آزمایشی');
  const detail=first.locator('details');if(await detail.getAttribute('open')===null)await detail.locator('summary').click();await detail.getByLabel('روز اختصاصی',{exact:true}).check();await capture('batch-row-settings',detail.getByLabel('روز اختصاصی کار ۱'));await detail.getByLabel('روز اختصاصی',{exact:true}).uncheck();await detail.locator('summary').click();
  await d.getByRole('button',{name:'+ افزودن کار دیگر',exact:true}).click();const matrix=d.getByRole('region',{name:'جدول تخصیص مسئولان'});
  await matrix.waitFor();await matrix.locator('tbody tr').last().getByRole('checkbox').first().check();await capture('batch-matrix',matrix);
  const matrixSearch=d.getByLabel('جست‌وجوی دانشجوکار در ماتریس');await matrixSearch.fill('QA_NO_MATCH_MATRIX');await capture('batch-matrix-empty',d.getByText('دانشجوکار فعالی مطابق جست‌وجو یافت نشد.',{exact:true}));await matrixSearch.fill('');
  assert.equal(await matrix.locator('tbody tr').last().getByRole('checkbox').first().isChecked(),true);
  await d.getByRole('button',{name:'بررسی تخصیص',exact:true}).click();await capture('batch-validation',d.getByRole('heading',{name:'موارد نیازمند اصلاح'}));
  await d.getByRole('button',{name:'حذف کار ۲'}).click();await close(d);
  await open(/انتشار فرصت کاری/);d=page.getByRole('dialog',{name:'انتشار فرصت کاری'});await d.waitFor();
  const form=d.locator('form.swtb19-unified-work__form');await form.waitFor();
  await form.getByLabel('عنوان کار',{exact:true}).fill('فرصت آزمایشی بدون ثبت');await form.locator('textarea').first().fill('شرح کاملاً مصنوعی برای ارزیابی فرم انتشار فرصت');
  await form.getByLabel('حجم کل تخمینی (دقیقه)').fill('120');await form.getByRole('radio',{name:'در یک بازه زمانی'}).check();
  await form.getByRole('button',{name:'تاریخ پایان کار',exact:true}).click();await capture('opportunity-range-date',form.locator('.jd-popup'));await page.keyboard.press('Escape');
  const advanced=form.locator('details.swtb19-unified-work__details');if(await advanced.getAttribute('open')===null)await advanced.locator('summary').click();await advanced.getByRole('radio',{name:'سهم مشخص برای هر نفر'}).check();await capture('opportunity-fixed-share',advanced.getByLabel('سهم استاندارد هر نفر (دقیقه)'));
  await advanced.getByRole('radio',{name:'دانشجو سهم خودش را انتخاب کند'}).check();await advanced.getByLabel('حداقل سهم (دقیقه)').fill('30');await advanced.getByLabel('حداکثر سهم (دقیقه)').fill('60');await advanced.getByLabel('گام سهم (دقیقه)').fill('30');
  await capture('opportunity-choice-share',advanced.getByLabel('حداقل سهم (دقیقه)'));
  await advanced.getByLabel('حداکثر سهم (دقیقه)').fill('10');assert.equal(await form.locator('button[type=submit]').isDisabled(),true);await capture('opportunity-validation',form.locator('.swtb19-unified-work__preview'));
  await advanced.getByLabel('حداکثر سهم (دقیقه)').fill('60');await capture('opportunity-preview',form.locator('.swtb19-unified-work__preview'));
  await close(d);
  await route('inbox').click();await page.getByRole('group',{name:/^بخش‌های /}).getByRole('button',{name:'تأیید ساعات',exact:true}).click();
  const approvalHelp=page.locator('details.ow-context-help').filter({hasText:'راهنمای صف بررسی'});await approvalHelp.locator('summary').click();await capture('approval-help',approvalHelp);await approvalHelp.locator('summary').click();

   const reviewList=page.getByRole('region',{name:'صف بررسی گزارش‌های ساعت ـ فهرست'});
   const reviewRow=reviewList.getByRole('button',{name:/گزارش ساعت مصنوعی/});
   await reviewRow.waitFor({state:'visible'});await reviewRow.click();
   assert.equal(await reviewRow.getAttribute('aria-pressed'),'true');
   const reviewInspector=page.getByRole('region',{name:'جزئیات درخواست انتخاب‌شده'});
   const reviewCard=reviewInspector.locator('.ow-item');await reviewCard.waitFor({state:'visible'});
   const approvedInput=reviewCard.locator('input[type="number"]');
   const decisionNote=reviewCard.locator('input[maxlength="1000"]');
   const approveButton=reviewCard.getByRole('button',{name:'تأیید ساعت'});
   const changesButton=reviewCard.getByRole('button',{name:'نیازمند اصلاح'});
   const rejectButton=reviewCard.getByRole('button',{name:'رد گزارش'});
   assert.equal(await approveButton.isDisabled(),true);
   assert.equal(await changesButton.isDisabled(),true);
   assert.equal(await rejectButton.isDisabled(),true);
   await capture('approval-selected-empty-note',reviewInspector);
   await decisionNote.fill('توضیح مصنوعی لازم برای آزمون');
   assert.equal(await approveButton.isEnabled(),true);
   assert.equal(await changesButton.isEnabled(),true);
   assert.equal(await rejectButton.isEnabled(),true);
   await capture('approval-selected-ready',reviewCard);
   assert.equal(await approvedInput.getAttribute('max'),'90');
   await approvedInput.fill('91');
   assert.equal(await approveButton.isDisabled(),true);
   await capture('approval-over-requested',reviewCard);
   await approvedInput.fill('60');
   assert.equal(await approveButton.isEnabled(),true);
   const reviewActions=reviewCard.locator('.ow-actions');
   await reviewActions.scrollIntoViewIfNeeded();
   const reviewActionsBox=await reviewActions.boundingBox();
   assert.ok(reviewActionsBox&&reviewActionsBox.y>=0&&reviewActionsBox.y+reviewActionsBox.height<=h,'approval actions not fully visible '+vp);
   await capture('approval-actions-bottom',reviewActions);
   assert.equal(await page.evaluate(()=>globalThis.__qaWriteAttempts),0,'MANAGER_REVIEW_MUST_NOT_SUBMIT');
   await reviewInspector.getByRole('button',{name:'بستن جزئیات'}).click();
   assert.equal(await reviewRow.getAttribute('aria-pressed'),'false');


 }

 const c=await counts();assert.equal(c.reserves,0);assert.equal(c.commits,0);assert.equal(c.acks,0);assert.equal(c.legacyFallback,0);assert.equal(blocked,0);assert.deepEqual(errors,[]);
 assert.ok((await calls()).every(x=>x.action===null||x.action==='discover'));assert.ok((await calls()).some(x=>x.route==='ops_get_operations_v4'));assert.ok(!(await calls()).some(x=>x.route.startsWith('ops_window_')&&x.route!=='ops_window_release_status_v1'));

 // Signed-out login and password-recovery request screens; no auth form is submitted.
 await page.evaluate(()=>{try{sessionStorage.clear()}catch{}});
 const authCapture=async(name,target)=>{
  await target.waitFor({state:'visible'});await target.scrollIntoViewIfNeeded();
  const v=page.viewportSize(),b=await target.boundingBox();
  assert.ok(b&&b.x+b.width>0&&b.x<v.width&&b.y+b.height>0&&b.y<v.height,'auth surface inaccessible '+name);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'auth document overflow '+name);
  await page.screenshot({path:resolve(out,'auth-'+name+'.png'),animations:'disabled'});
 };
 for(const mode of ['admin','worker']){
  await page.goto('http://127.0.0.1:4189/'+entry+'?qaSignedOut=1&qaMode='+mode,{waitUntil:'domcontentloaded'});
  const loginForm=page.locator('form.report-login-card');await loginForm.waitFor({state:'visible',timeout:15000});
  const expectedHeading=mode==='worker'?'ورود به پنل دانشجوکار':'ورود به مدیریت دانشجوکارها';
  assert.equal((await loginForm.locator('h1').innerText()).trim(),expectedHeading);
  const email=loginForm.locator('input[type="email"]'),password=loginForm.locator('input[type="password"]');
  assert.equal(await email.getAttribute('required'),'');
  assert.equal(await password.getAttribute('required'),'');
  assert.equal(await password.getAttribute('minlength'),'8');
  await email.fill('invalid-email');await password.fill('short');
  assert.equal(await loginForm.evaluate(el=>el.checkValidity()),false);
  await email.fill(mode+'@example.test');await password.fill('ValidPass123');
  assert.equal(await loginForm.evaluate(el=>el.checkValidity()),true);
  for(const [viewport,width,height] of [['desktop',1440,900],['mobile',390,844]]){
   await page.setViewportSize({width,height});
   await authCapture(mode+'-login-'+viewport,loginForm);
   await loginForm.getByRole('button',{name:'رمز عبورم را فراموش کرده‌ام'}).click();
   assert.equal(await loginForm.locator('input[type="password"]').count(),0);
   assert.ok((await loginForm.innerText()).includes('در صورت امکان'));
   assert.equal(await loginForm.evaluate(el=>el.checkValidity()),true);
   await authCapture(mode+'-recovery-'+viewport,loginForm);
   await loginForm.getByRole('button',{name:'بازگشت به ورود با رمز'}).click();
  }
  assert.equal(await page.evaluate(()=>globalThis.__qaWriteAttempts),0,'AUTH_SCREEN_MUST_NOT_SUBMIT');
 }
 assert.deepEqual(errors,[]);
 console.log('SWTB_OWNER_FOCUSED_MANAGER_AND_AUTH_SYNTHETIC_PASS '+observed.join(','));

}finally{await context?.close().catch(()=>{});await browser?.close().catch(()=>{});await new Promise(r=>server?.httpServer?server.httpServer.close(r):r());await rm(root,{recursive:true,force:true})}
