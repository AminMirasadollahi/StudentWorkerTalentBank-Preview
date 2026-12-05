// QA-only: exact V4 WorkerOperations, mock data, loopback GETs only, no business writes.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {createServer} from 'vite';
import {getWorkerGuideSteps} from '../../src/lib/workerGuide.mjs';
const tool=process.env.SWTB23_BROWSER_TOOL_DIR;if(!tool)throw Error('BROWSER_TOOL_DIR_REQUIRED');
const {chromium}=createRequire(resolve(tool,'package.json'))('playwright');
Object.assign(process.env,{VITE_SWTB23_WORKER_POLICY_RELEASE:'true',VITE_SWTB_REV05_WINDOW_RELEASE:'true',VITE_SWTB21_WORK_POOL_UI:'true',VITE_SWTB19_UNIFIED_WORK_UI:'true',VITE_SWTB15_READONLY_CHARTER_UI:'true'});
const out=resolve('test-results/swtb-worker-help-visual');await mkdir(out,{recursive:true});
const errors=[],external=[],findings=[];let server,browser,context;
const origin='http://127.0.0.1:4177',url=origin+'/tests/browser/worker-window-visual.html';
const key='swtb-worker-guide:v1:SWTB_CHROMIUM_SYNTHETIC_WORKER';
const ids=['learning','choice','presence','library-routine','continuity','privacy','finance'];
const fmt=new Intl.NumberFormat('fa-IR');
try{
 server=await createServer({configFile:resolve('tests/browser/vite.smoke.config.mjs')});await server.listen();
 browser=await chromium.launch({headless:true,channel:'chrome',args:['--no-sandbox','--disable-background-networking']});
 for(const [prefix,viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]){
  context=await browser.newContext({viewport,locale:'fa-IR',serviceWorkers:'block'});
  await context.route('**/*',r=>new URL(r.request().url()).origin===origin&&['GET','HEAD','OPTIONS'].includes(r.request().method())?r.continue():(external.push('non-loopback-or-write'),r.abort('blockedbyclient')));
  const page=await context.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));
  const snap=async(name)=>{if(!await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2))findings.push(prefix+'-'+name+': DOCUMENT_OVERFLOW');await page.screenshot({path:resolve(out,prefix+'-'+name+'.png'),animations:'disabled'});};
  const menu=page.locator('.ow-b3-mobile-menu');
  const openMenu=async()=>{if(await menu.isVisible()&&await menu.getAttribute('aria-expanded')!=='true')await menu.click();};
  const closeMenu=async()=>{if(await menu.isVisible()&&await menu.getAttribute('aria-expanded')==='true')await menu.click();};
  const guide=page.locator('dialog.swtb-guide-spotlight');
  const tour=async(scope)=>{
   const steps=getWorkerGuideSteps(scope,{includeWorkPool:true});
   for(let i=0;i<steps.length;i++){
    const state=steps[i],s=guide.locator('.swtb-guide-popover[data-guide-ready="true"]');
    await page.waitForFunction(({title,progress})=>{const p=document.querySelector('dialog.swtb-guide-spotlight .swtb-guide-popover[data-guide-ready="true"]');return p?.querySelector('h2')?.textContent===title&&p.querySelector('.swtb-guide-progress')?.textContent.trim()===progress},{title:state.title,progress:'مرحله '+fmt.format(i+1)+' از '+fmt.format(steps.length)});
    await s.waitFor();
    assert.equal(await s.locator('.swtb-guide-error').count(),0,prefix+' '+scope+' anchor '+(i+1));
    const box=await s.boundingBox();assert.ok(box&&box.x>=-1&&box.y>=-1&&box.x+box.width<=viewport.width+1&&box.y+box.height<=viewport.height+1,prefix+' '+scope+' popover bounds '+(i+1));
    await snap('guide-'+scope.toLowerCase()+'-'+String(i+1).padStart(2,'0'));
    assert.equal(await s.getByRole('button',{name:'قبلی',exact:true}).isDisabled(),i===0);
    if(i===steps.length-1)await s.getByRole('button',{name:'شروع کار با سامانه',exact:true}).click();
    else await s.getByRole('button',{name:'بعدی',exact:true}).click();
   }
   await guide.waitFor({state:'hidden'});
  };
  await page.goto(url);
  const welcome=page.locator('dialog.swtb-guide-welcome');
  await welcome.waitFor();await snap('welcome');
  assert.equal(await welcome.getByRole('checkbox').isChecked(),false);
  await welcome.getByRole('checkbox').check();await snap('welcome-optout');
  if(prefix==='desktop'){await welcome.getByRole('button',{name:'شروع راهنمای سامانه'}).click();await tour('all');}
  else await welcome.getByRole('button',{name:'فعلاً نه'}).click();
  await welcome.waitFor({state:'hidden'});
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),'suppressed');
  await page.reload();await page.locator('.ow-worker-tasks').waitFor();
  await page.waitForFunction(()=>globalThis.__qaV4Reads>0&&document.querySelector('.ow-worker-tasks .ow-item'));
  assert.equal(await welcome.count(),0);
  // Manual guide must remain available after opt-out; use the real mobile menu.
  await openMenu();const globalHelp=page.locator('[data-swtb-guide="help-global"]');await globalHelp.click();
  if(prefix==='mobile'){assert.equal(await menu.getAttribute('aria-expanded'),'false');await tour('all');await page.waitForFunction(()=>document.activeElement?.classList.contains('ow-b3-mobile-menu'));}
  else {await guide.locator('[data-guide-ready="true"]').waitFor();await guide.getByRole('button',{name:'بعدی',exact:true}).click();await guide.getByRole('button',{name:'قبلی',exact:true}).click();await guide.getByRole('button',{name:'خروج از راهنما'}).click();await guide.waitFor({state:'hidden'});}
  await closeMenu();
  // Seed a single real-shape synthetic opportunity; no claim is submitted.
  await page.evaluate(()=>{const day=globalThis.__qaWorkerData.server_today,plus=n=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};globalThis.__qaPoolState[globalThis.__qaCurrentWorker]={general:[{id:'QA-V4-OFFER',title:'فرصت ساختگی بازه‌دار',description:'شرح نمونه برای بررسی رابط کاربری',unit:'library',date:plus(2),end_date:plus(4),claim_deadline:day,allocation_mode:'choice',remaining_minutes:120,min_share_minutes:30,max_share_minutes:60,share_step_minutes:30,available_dates:[plus(2),plus(3),plus(4)],claimable:true,my_task_id:null,priority:3}],desk:[]}});
  const nav=page.locator('.ow-b3-sidebar .ow-tabs');
  const names={tasks:'کارهای من',availability:'زمان حضور',history:'سوابق گزارش‌ها',profile:'حساب من'};
  for(const [scope,name] of Object.entries(names)){
   await nav.getByRole('button',{name,exact:true}).click();
   const help=page.locator('[data-swtb-guide="help-'+scope+'"]');
   await help.click();await tour(scope);
   const hints=page.locator('#ow-b3-main .ow-worker-info-hint:visible');
   const count=await hints.count();assert.equal(count,{tasks:1,availability:1,history:3,profile:1}[scope],scope+' hints');
   for(let i=0;i<count;i++){
    const hint=hints.nth(i);await hint.locator('summary').click();
    assert.equal(await hint.getAttribute('open'),'');
    const content=hint.locator('.ow-worker-info-content');
    await content.waitFor({state:'visible'});
    await page.waitForFunction(el=>{const b=el.getBoundingClientRect();return b.left>=-1&&b.top>=-1&&b.right<=document.documentElement.clientWidth+1&&b.bottom<=innerHeight+1},await content.elementHandle());
    await snap('hint-'+scope+'-'+String(i+1).padStart(2,'0'));
    await hint.locator('summary').press('Escape');assert.equal(await hint.getAttribute('open'),null);
   }
  }
  // Contextual opportunity guide, inspector, share and date picker in current V4 shell.
  await nav.getByRole('button',{name:'کارهای من',exact:true}).click();
  await page.locator('[data-swtb-guide="nav-workPool"]').click();
  const offer=page.locator('.ow-work-pool-item').filter({hasText:'فرصت ساختگی بازه‌دار'});await offer.waitFor();await snap('pool-list');
  await page.locator('[data-swtb-guide="help-workPool"]').click();await tour('workPool');
  await offer.getByRole('button',{name:'مشاهده جزئیات'}).click();const inspector=page.locator('#swtb19-worker-inspector');await inspector.waitFor();await snap('pool-inspector');
  await inspector.locator('select').selectOption('60');await snap('pool-share');
  await inspector.getByRole('button',{name:'انتخاب روز انجام سهم'}).click();await inspector.locator('.jd-popup').waitFor();await snap('pool-date');await page.keyboard.press('Escape');
  await inspector.getByRole('button',{name:'بستن',exact:true}).click();await inspector.waitFor({state:'detached'});
  await nav.getByRole('button',{name:'زمان حضور',exact:true}).click();const peers=page.getByLabel('نمایش برنامه همکاران');await peers.check();await page.locator('.ow-unified-peer-ruler').waitFor();await snap('peers-visible');
  const peerHint=page.locator('.ow-worker-info-hint').filter({has:page.getByLabel('معنای زمان‌های همکاران')});await peerHint.locator('summary').click();
  await page.waitForFunction(el=>{const b=el.getBoundingClientRect();return b.left>=-1&&b.top>=-1&&b.right<=document.documentElement.clientWidth+1&&b.bottom<=innerHeight+1},await peerHint.locator('.ow-worker-info-content').elementHandle());await snap('peers-hint');await peerHint.locator('summary').press('Escape');await peers.uncheck();
  await openMenu();const trigger=page.getByRole('button',{name:'مطالعه چارچوب همکاری دانشجوکاران'});await trigger.click();
  const charter=page.locator('dialog.swtb-policy-modal'),body=charter.locator('.swtb-policy-modal-body');await charter.waitFor();
  assert.equal(await charter.locator('[data-policy-section]').count(),7);
  assert.equal(await charter.locator('input[type=checkbox]').count(),0);
  assert.match(await charter.innerText(),/مطالعه این متن در سامانه به‌عنوان تأیید یا پذیرش ثبت نمی‌شود/);
  assert.match(await charter.innerText(),/نسخه ۱.۰/);
  const box=await charter.boundingBox();assert.ok(box&&box.x>=-1&&box.y>=-1&&box.x+box.width<=viewport.width+1&&box.y+box.height<=viewport.height+1);
  await snap('charter-top');
  const position=async(selector,edge)=>{
   await body.evaluate((b,{selector,edge})=>{const t=b.querySelector(selector),br=b.getBoundingClientRect(),tr=t.getBoundingClientRect();b.scrollTop+=edge==='bottom'?tr.bottom-br.bottom+8:tr.top-br.top-8;},{selector,edge});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const bounds=await body.evaluate((b,selector)=>{const q=b.querySelector(selector).getBoundingClientRect(),r=b.getBoundingClientRect();return {top:q.top,bottom:q.bottom,bodyTop:r.top,bodyBottom:r.bottom} },selector);
   assert.ok(bounds.top<bounds.bodyBottom&&bounds.bottom>bounds.bodyTop,'charter scroll target '+selector);
  };
  for(const id of ids){const selector='[data-policy-section="'+id+'"]';await position(selector,'top');await snap('charter-'+id);if(id==='finance'){await position('.swtb-policy-quota-math','top');await snap('charter-quota');}}
  await position('.swtb-policy-footer','bottom');await snap('charter-footer');
  for(let i=0;i<6;i++){await page.keyboard.press('Tab');assert.ok(await page.evaluate(()=>!!document.activeElement.closest('dialog.swtb-policy-modal')));}
  await page.keyboard.press('Escape');await charter.waitFor({state:'hidden'});
  await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='مطالعه چارچوب همکاری دانشجوکاران');
  await closeMenu();
  assert.equal(await page.evaluate(()=>globalThis.__qaWriteAttempts),0);assert.equal(await page.evaluate(()=>globalThis.__qaV4Writes.length),0);assert.equal(await page.evaluate(()=>globalThis.__qaClaimCalls.length),0);
  assert.ok(await page.evaluate(()=>globalThis.__qaV4Reads>0));assert.equal(await page.evaluate(()=>globalThis.__qaV2Reads||0),0);assert.equal(await page.evaluate(()=>globalThis.__qaV3Reads||0),0);
  await context.close();context=null;
 }
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 await writeFile(resolve(out,'observations.json'),JSON.stringify({findings},null,2));
 console.log('HELP_VISUAL_FINDINGS '+JSON.stringify(findings));
 console.log('PASS WORKER_HELP_CHARTER_V4_SYNTHETIC');
}finally{await context?.close().catch(()=>{});await browser?.close().catch(()=>{});await server?.close().catch(()=>{});}
