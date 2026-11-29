// Owner-only candidate. No credentials accepted by CLI or stored in evidence.
import {CONTRACT as BASE,ownerContract,roleEntry} from './contract.mjs';
import {assertReady} from './policy.mjs';
import {installGuard} from './route-guard.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {performance} from 'node:perf_hooks';
const [mode,roles,consent]=process.argv.slice(2);
if(process.platform!=='win32'||process.argv.length!==5||!['strict','operational'].includes(mode)||!['manager','worker','both'].includes(roles)||consent!=='OWNER_CONFIRMED'){console.error('SWTB_OWNER_CAPTURE_HELD: explicit Windows owner mode required');process.exit(2);}
if(Date.now()<Date.parse(BASE.reviewedAt)-300000||Date.now()>Date.parse(BASE.reviewedAt)+48*3600000){console.error('SWTB_OWNER_CAPTURE_HELD: catalog review expired or local clock invalid');process.exit(2);}
const C=BASE;
const tool=process.env.SWTB_QA_BROWSER_TOOL_DIR;
if(!tool)throw Error('BROWSER_TOOL_DIR_REQUIRED');
const req=createRequire(resolve(tool,'package.json'));
if(req('playwright/package.json').version!=='1.56.1')throw Error('PLAYWRIGHT_VERSION_HELD');
const {chromium}=req('playwright');
const root=join(process.env.LOCALAPPDATA||process.env.TEMP,'SWTB-QA','run-'+randomUUID());
const images=join(root,'PRIVATE_IMAGES_DO_NOT_SHARE_UNREDACTED'),share=join(root,'SHARE');
await mkdir(images,{recursive:true});await mkdir(share,{recursive:true});
const report={schemaVersion:1,contractVersion:C.version,release:C.release,commit:C.sourceCommit,sourceTree:C.sourceTree,catalogReceipt:C.catalogReceipt,environment:'production-owner-'+mode,mode,roleSelection:roles,observations:[],network:{},blocked:{},pageErrors:0,limitations:['Login/refresh may update Auth metadata; operational discover may initialize internal cursor and take locks; no business writes admitted','Raw images local only; inspect and redact before sharing','Measured timings include interception overhead; no production load test','No claim of whole product acceptance']};
let browser;
async function capture(page,role,id,start){
 const dims=await page.evaluate(()=>({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth}));
 const file=role+'-'+id+'.png';await page.screenshot({path:join(images,file),animations:'disabled'});
 report.observations.push({role,id,status:dims.scrollWidth<=dims.width+2?'PASS':'FAIL',reason:dims.scrollWidth<=dims.width+2?'VIEWPORT_CAPTURED':'DOCUMENT_HORIZONTAL_OVERFLOW',durationMs:Math.round(performance.now()-start),...dims,privateImage:file});
}
async function guardedRole(role){
 const ctx=await browser.newContext({viewport:{width:1440,height:900},locale:'fa-IR',serviceWorkers:'block',acceptDownloads:false});
 try{
  const contract=ownerContract(mode,role);const site=roleEntry(contract);
  const guard=await installGuard(ctx,contract,report);
  const page=await ctx.newPage();page.on('pageerror',()=>report.pageErrors++);
  const initial=await page.goto(site,{waitUntil:'domcontentloaded',timeout:20000});
  if(guard.invalidEntry()||!initial?.ok()||page.url()!==site)throw Error('ENTRY_HELD');
  report.observations.push({role,id:'entry-route',status:'PASS',reason:'EXACT_ROLE_ENTRY_AND_ASSET_MARKERS'});
  console.log('Sign in manually as '+role+' in Chrome. Keep Chrome foreground; QA starts automatically. Close this Chrome window to stop.');
  const ready=role==='manager'?'#swtb22-manager-route-list':'.ow-worker-tasks, .ow-worker-availability-panel, .ow-worker-history-panel, .ow-self-profile';
  try{await page.locator(ready).first().waitFor({state:'visible',timeout:300000});await page.waitForFunction(()=>document.visibilityState==='visible'&&document.hasFocus(),{},{timeout:30000});}catch{report.observations.push({role,id:'role',status:'BLOCKED',reason:'LOGIN_OR_EXPECTED_ROLE_NOT_READY'});return;}
  if(guard.halted()||page.url()!==site)throw Error('ROLE_ENTRY_HELD');
  report.observations.push({role,id:'role-ready',status:'PASS',reason:'EXPECTED_WORKSPACE_VISIBLE'});
  async function settle(){let stable=0;for(let i=0;i<60;i++){await page.waitForTimeout(250);if(guard.halted())throw Error('RECOVERY_HELD');stable=guard.pending()===0?stable+1:0;if(stable>=3)return;}throw Error('READS_DID_NOT_SETTLE');}
  async function step(id,fn){try{if(guard.halted())throw Error('RECOVERY_HELD');const start=performance.now();await fn();await settle();await capture(page,role,id,start);}catch{report.observations.push({role,id,status:'INCONCLUSIVE',reason:'EXPECTED_VIEW_NOT_OBSERVED'});}}
  if(role==='manager'){
   await page.locator('#swtb22-manager-route-list').waitFor({timeout:12000});
   for(const id of C.managerRoutes)await step(id,async()=>{const nav=page.locator('[data-swtb22-route="'+id+'"]');await nav.click({timeout:10000});await page.locator('[data-swtb22-route="'+id+'"][aria-current="page"]').waitFor({timeout:10000});});
   await step('batch-draft',async()=>{
    await page.locator('[data-swtb22-route="tasks"]').click();
    await page.locator('[aria-label="مالک مشترک واگذاری"][data-state="idle"]').waitFor({timeout:15000});
    await page.getByRole('button',{name:'+ تعریف کار',exact:true}).click({timeout:10000});
    await page.getByRole('group',{name:'روش تخصیص کار'}).getByRole('button',{name:/واگذاری مجموعه‌ای/}).click();
    const dialog=page.getByRole('dialog',{name:'واگذاری مجموعه‌ای کارها'});
    await dialog.waitFor();const batch=dialog.getByRole('region',{name:'پیش‌نمایش واگذاری مجموعه‌ای'});const title=batch.getByLabel('عنوان کار ۱',{exact:true});await title.fill('QA UNSENT — DO NOT SUBMIT');
    if(await title.inputValue()!=='QA UNSENT — DO NOT SUBMIT')throw Error('DRAFT_NOT_OBSERVED');
    // No business writes; an unsent form only. No actual worker ID/name logged.
   });
   await step('batch-search',async()=>{const dialog=page.getByRole('dialog',{name:'واگذاری مجموعه‌ای کارها'});const picker=dialog.getByRole('group',{name:'انتخاب دانشجوکاران',exact:true});const search=picker.getByRole('searchbox',{name:'جست‌وجوی دانشجوکار'});await search.fill('QA_NO_MATCH_9284');if(await search.inputValue()!=='QA_NO_MATCH_9284')throw Error('SEARCH_NOT_OBSERVED');await search.fill('');});
   await step('draft-close',async()=>{await page.getByRole('button',{name:'بستن و حفظ پیش‌نویس',exact:true}).click();await page.getByRole('dialog',{name:'واگذاری مجموعه‌ای کارها'}).waitFor({state:'hidden'});});
  }else{
   const nav=page.locator('.ow-b3-sidebar .ow-tabs');
   for(const width of [1440,390]){
    await page.setViewportSize({width,height:width===390?844:900});
    for(const [id,label,selector] of C.workerRoutes)await step(width+'-'+id,async()=>{await nav.getByRole('button',{name:label,exact:true}).click({timeout:10000});await page.locator(selector).waitFor({timeout:10000});});
   }
  }
 }catch{report.observations.push({role,id:'role',status:'BLOCKED',reason:'ROLE_OR_VERSION_NOT_VERIFIED'});}
 finally{await ctx.close();}
}
try{
 browser=await chromium.launch({channel:'chrome',headless:false,args:['--disable-background-networking','--disable-extensions']});
 for(const role of (roles==='both'?['manager','worker']:[roles]))await guardedRole(role);
}finally{
 await browser?.close().catch(()=>{});
 report.status=report.observations.length&&report.observations.every(x=>x.status==='PASS')&&Object.keys(report.blocked).length===0&&report.pageErrors===0&&Object.values(report.network).every(x=>x.httpErrors===0)?'CAPTURE_SCOPE_PASS':'REVIEW_REQUIRED';
 await writeFile(join(share,'receipt.json'),JSON.stringify(report,null,2));
 console.log('SWTB_QA_OWNER_OUTPUT '+root);
 if(process.env.SWTB_QA_RECEIPT_POINTER)await writeFile(process.env.SWTB_QA_RECEIPT_POINTER,join(share,'receipt.json'));
 console.log('Share only SHARE/receipt.json; review and redact any private image before sharing.');
 if(report.status!=='CAPTURE_SCOPE_PASS')process.exitCode=1;
}
