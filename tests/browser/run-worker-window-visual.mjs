import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {createServer} from 'vite';
const tool=process.env.SWTB23_BROWSER_TOOL_DIR;if(!tool)throw Error('BROWSER_TOOL_DIR_REQUIRED');
const {chromium}=createRequire(resolve(tool,'package.json'))('playwright');
Object.assign(process.env,{VITE_SWTB23_WORKER_POLICY_RELEASE:'true',VITE_SWTB_REV05_WINDOW_RELEASE:'true',VITE_SWTB21_WORK_POOL_UI:'true',VITE_SWTB19_UNIFIED_WORK_UI:'true'});
const out=resolve('test-results/swtb-worker-window-visual');await mkdir(out,{recursive:true});
let server,browser,context;const errors=[],external=[];
try{
 server=await createServer({configFile:resolve('tests/browser/vite.smoke.config.mjs')});await server.listen();
 browser=await chromium.launch({headless:true,channel:'chrome',args:['--no-sandbox','--disable-background-networking']});
 context=await browser.newContext({viewport:{width:1440,height:900},locale:'fa-IR',serviceWorkers:'block'});
 await context.addInitScript(()=>localStorage.setItem('swtb-worker-guide:v1:SWTB_CHROMIUM_SYNTHETIC_WORKER','suppressed'));
 await context.route('**/*',r=>new URL(r.request().url()).origin==='http://127.0.0.1:4177'?r.continue():(external.push('outside-loopback'),r.abort('blockedbyclient')));
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4177/tests/browser/worker-window-visual.html');
 const list=page.locator('.ow-worker-tasks'),nav=page.locator('.ow-b3-sidebar .ow-tabs');
 const snap=async(name,target)=>{if(target){await target.waitFor({state:'visible'});await target.scrollIntoViewIfNeeded()}assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'overflow '+name);await page.screenshot({path:resolve(out,name+'.png'),animations:'disabled'});};
 const card=id=>list.locator('.ow-item').filter({has:page.locator('[data-task-inspect="'+id+'"]')});
 const open=async id=>{const c=card(id);await c.locator('.ow-worker-report-trigger').click();const d=c.locator('dialog');await d.waitFor({state:'visible'});return d};
 const close=async d=>{await d.getByRole('button',{name:'بستن پنجره ثبت کار'}).click();await d.waitFor({state:'hidden'})};
 const openCard=card('QA-V4-OPEN');await openCard.waitFor();
 await openCard.locator('.ow-b3-inspect-trigger').click();const inspector=page.locator('#ow-task-inspector');await snap('desktop-window-inspector',inspector);await inspector.getByRole('button',{name:'بستن',exact:true}).click();
 let d=await open('QA-V4-OPEN');await snap('desktop-window-final-report',d);
 await d.locator('.ow-extra-toggle input').check();
 await d.locator('input[type=number]').fill('90');assert.equal(await d.locator('button[type=submit]').isDisabled(),true);
 await d.locator('select').selectOption('equipment_issue');await d.locator('textarea').last().fill('دلیل کاملاً ساختگی افزایش زمان');
 assert.equal(await d.locator('button[type=submit]').isEnabled(),true);
 await snap('desktop-window-extra-time',d.locator('textarea').last());await close(d);
 d=await open('QA-V4-CORRECTION');assert.match(await d.innerText(),/نظر ساختگی مدیر/);await snap('desktop-window-correction',d);
 await d.getByRole('button',{name:'تاریخ انجام کار',exact:true}).click();await snap('desktop-window-correction-date',d.locator('.jd-popup'));await page.keyboard.press('Escape');await close(d);
 d=await open('QA-V4-GRACE');assert.equal(await d.locator('button[type=submit]').isDisabled(),true);await snap('desktop-window-grace',d);await close(d);
 d=await open('QA-V4-EXPIRED');assert.equal(await d.locator('button[type=submit]').isDisabled(),true);await snap('desktop-window-expired',d);await close(d);

 // Expanded help, validation and correction on both common viewports, no additional submission.
 for(const [prefix,width,height] of [['desktop',1440,900],['mobile',390,844]]){
  await page.setViewportSize({width,height});
  d=await open('QA-V4-OPEN');
  const help=d.locator('.ow-extra-help-trigger');await help.click();await snap(prefix+'-report-extra-help',d.locator('.ow-extra-help-note'));assert.equal(await help.getAttribute('aria-expanded'),'true');await help.click();
  await d.locator('.ow-extra-toggle input').check();await d.locator('input[type=number]').fill('90');await d.locator('select').selectOption('equipment_issue');await d.locator('textarea').last().fill('');
  assert.equal(await d.locator('button[type=submit]').isDisabled(),true);await snap(prefix+'-report-extra-invalid',d.locator('button[type=submit]'));
  await d.locator('textarea').last().fill('دلیل کاملاً ساختگی برای آزمایش اعتبارسنجی');assert.equal(await d.locator('button[type=submit]').isEnabled(),true);await snap(prefix+'-report-extra-ready',d.locator('button[type=submit]'));await close(d);
  d=await open('QA-V4-CORRECTION');await snap(prefix+'-correction-bottom',d.locator('button[type=submit]'));await close(d);
  await nav.getByRole('button',{name:'حساب من',exact:true}).click();await page.getByRole('button',{name:'درخواست اصلاح و پیگیری'}).click();
  let p=page.locator('#ow-profile-change-dialog');await p.waitFor();await p.getByLabel('مشخصه موردنظر').selectOption('full_name');await p.getByLabel('مقدار پیشنهادی').fill('نام کاملاً آزمایشی');await p.locator('textarea').fill('کوتاه');assert.equal(await p.locator('button[type=submit]').isDisabled(),true);await snap(prefix+'-profile-invalid',p.locator('button[type=submit]'));
  await p.locator('textarea').fill('توضیح نمونه برای اصلاح نام در آزمون');assert.equal(await p.locator('button[type=submit]').isEnabled(),true);await snap(prefix+'-profile-ready',p.locator('button[type=submit]'));
  await p.getByRole('button',{name:/پیگیری درخواست‌ها/}).click();const rejected=p.locator('.ow-profile-request-item').filter({hasText:'رد شد'});await rejected.locator('summary').click();await snap(prefix+'-profile-rejected-detail',rejected.locator('details'));
  await p.getByRole('button',{name:'بستن پنجره اصلاح مشخصات'}).click();await nav.getByRole('button',{name:'کارهای من',exact:true}).click();await card('QA-V4-OPEN').waitFor();
 }
 await page.setViewportSize({width:390,height:844});
 d=await open('QA-V4-CORRECTION');await snap('mobile-window-correction',d);await close(d);
 d=await open('QA-V4-OPEN');await d.locator('.ow-extra-toggle input').uncheck();await d.locator('textarea').first().fill('گزارش نهایی کاملاً مصنوعی');await snap('mobile-window-final-report',d);
 await page.evaluate(()=>globalThis.__qaV4PermitReport=true);await d.locator('button[type=submit]').click();
 await page.getByText('گزارش انجام کار دریافت شد',{exact:true}).waitFor();await snap('mobile-window-report-receipt',page.locator('.ow-worker-submission-receipt'));
 await page.getByRole('button',{name:'پیگیری گزارش'}).click();await card('QA-V4-OPEN').waitFor();await snap('mobile-window-pending',card('QA-V4-OPEN'));
 assert.equal(await page.evaluate(()=>globalThis.__qaV4Writes.length),1);
 await nav.getByRole('button',{name:'حساب من',exact:true}).click();await page.locator('.ow-self-profile').getByText('synthetic@example.invalid',{exact:true}).waitFor();
 await page.getByRole('button',{name:'درخواست اصلاح و پیگیری'}).click();const profile=page.locator('#ow-profile-change-dialog');await snap('mobile-profile-change',profile);
 await profile.getByRole('button',{name:/پیگیری درخواست‌ها/}).click();await profile.locator('.ow-profile-request-item').first().waitFor();await snap('mobile-profile-followup',profile.locator('.ow-profile-request-item').first());await profile.getByRole('button',{name:'بستن پنجره اصلاح مشخصات'}).click();
 await nav.getByRole('button',{name:'کارهای من',exact:true}).click();await page.locator('.ow-worker-focus-switch button').filter({hasText:'نیازمند اقدام'}).click();await card('QA-V4-CORRECTION').waitFor();
 await page.evaluate(()=>{globalThis.__qaWorkerData.window_release_state='typed_draining';globalThis.__qaRefresh()});await page.getByText('سامانه در وضعیت نگهداری است؛ مشاهده اطلاعات ممکن است اما اقدام جدید ثبت نمی‌شود.').first().waitFor();
 assert.equal(await card('QA-V4-CORRECTION').locator('.ow-worker-report-trigger').isDisabled(),true);await snap('mobile-window-draining',card('QA-V4-CORRECTION'));
 assert.ok(await page.evaluate(()=>globalThis.__qaV4Reads>0));assert.equal(await page.evaluate(()=>globalThis.__qaV2Reads||0),0);assert.equal(await page.evaluate(()=>globalThis.__qaV3Reads||0),0);assert.equal(await page.evaluate(()=>globalThis.__qaWriteAttempts),0);assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('PASS V4_WORKER_VISUAL_REPORT_AND_DRAIN_SYNTHETIC');
}finally{await context?.close().catch(()=>{});await browser?.close().catch(()=>{});await server?.close().catch(()=>{});}
