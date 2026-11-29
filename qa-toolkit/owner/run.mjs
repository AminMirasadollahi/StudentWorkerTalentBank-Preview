// Owner-only candidate. No credentials accepted by CLI or stored in evidence.
import {CONTRACT as C} from './contract.mjs';
import {assertReady} from './policy.mjs';
import {installGuard} from './route-guard.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {createInterface} from 'node:readline/promises';
import {performance} from 'node:perf_hooks';
try{assertReady(C);}catch{console.error('SWTB_OWNER_CAPTURE_HELD: catalog review required');process.exit(2);}
if(process.platform!=='win32'||process.argv.length!==3||!['manager','worker','both'].includes(process.argv[2]))throw Error('OWNER_WINDOWS_EXPLICIT_ROLE_REQUIRED');
const tool=process.env.SWTB_QA_BROWSER_TOOL_DIR;
if(!tool)throw Error('BROWSER_TOOL_DIR_REQUIRED');
const req=createRequire(resolve(tool,'package.json'));
if(req('playwright/package.json').version!=='1.56.1')throw Error('PLAYWRIGHT_VERSION_HELD');
const {chromium}=req('playwright');
const root=join(process.env.LOCALAPPDATA||process.env.TEMP,'SWTB-QA','run-'+randomUUID());
const images=join(root,'PRIVATE_IMAGES_DO_NOT_SHARE_UNREDACTED'),share=join(root,'SHARE');
await mkdir(images,{recursive:true});await mkdir(share,{recursive:true});
const rl=createInterface({input:process.stdin,output:process.stdout});
const report={schemaVersion:1,contractVersion:C.version,release:C.release,commit:C.sourceCommit,sourceTree:C.sourceTree,catalogReceipt:C.catalogReceipt,environment:'production-owner-readonly',observations:[],network:{},blocked:{},pageErrors:0,limitations:['Login/refresh may update Auth metadata; no synthetic business writes','Raw images local only; inspect and redact before sharing','Measured timings include interception overhead; no production load test','No claim of whole product acceptance']};
const site=C.siteOrigin+C.basePath;
let browser;
async function capture(page,role,id,start){
 const dims=await page.evaluate(()=>({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth}));
 const file=role+'-'+id+'.png';await page.screenshot({path:join(images,file),animations:'disabled'});
 report.observations.push({role,id,status:dims.scrollWidth<=dims.width+2?'PASS':'FAIL',reason:dims.scrollWidth<=dims.width+2?'VIEWPORT_CAPTURED':'DOCUMENT_HORIZONTAL_OVERFLOW',durationMs:Math.round(performance.now()-start),...dims,privateImage:file});
}
async function guardedRole(role){
 const ctx=await browser.newContext({viewport:{width:1440,height:900},locale:'fa-IR',serviceWorkers:'block',acceptDownloads:false});
 try{
  const guard=await installGuard(ctx,C,report);
  const page=await ctx.newPage();page.on('pageerror',()=>report.pageErrors++);
  const initial=await page.goto(site,{waitUntil:'domcontentloaded',timeout:20000});
  if(guard.invalidEntry()||!initial?.ok())throw Error('ENTRY_HELD');
  console.log('Sign in manually as '+role+' in the opened isolated browser. No password is read by the runner.');
  const answer=await rl.question('After successful login press Enter; type S to skip this role: ');
  if(answer.toLowerCase()==='s'){report.observations.push({role,id:'role',status:'NOT TESTED',reason:'OWNER_SKIPPED'});return;}
  async function settle(){let stable=0;for(let i=0;i<60;i++){await page.waitForTimeout(250);stable=guard.pending()===0?stable+1:0;if(stable>=3)return;}throw Error('READS_DID_NOT_SETTLE');}
  async function step(id,fn){try{const start=performance.now();await fn();await settle();await capture(page,role,id,start);}catch{report.observations.push({role,id,status:'INCONCLUSIVE',reason:'EXPECTED_VIEW_NOT_OBSERVED'});}}
  if(role==='manager'){
   await page.locator('#swtb22-manager-route-list').waitFor({timeout:12000});
   for(const id of C.managerRoutes)await step(id,async()=>{const nav=page.locator('[data-swtb22-route="'+id+'"]');await nav.click({timeout:10000});await page.locator('[data-swtb22-route="'+id+'"][aria-current="page"]').waitFor({timeout:10000});});
   await step('batch-draft',async()=>{
    await page.locator('[data-swtb22-route="tasks"]').click();
    await page.getByRole('button',{name:'+ تعریف کار',exact:true}).click({timeout:10000});
    await page.getByRole('group',{name:'روش تخصیص کار'}).getByRole('button',{name:/واگذاری مجموعه‌ای/}).click();
    const dialog=page.getByRole('dialog',{name:'واگذاری مجموعه‌ای کارها'});
    await dialog.waitFor();await dialog.getByLabel('عنوان کار ۱',{exact:true}).fill('QA UNSENT — DO NOT SUBMIT');
    // No business writes; an unsent form only. No actual worker ID/name logged.
   });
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
 for(const role of (process.argv[2]==='both'?['manager','worker']:[process.argv[2]]))await guardedRole(role);
}finally{
 await browser?.close().catch(()=>{});rl.close();
 report.status=report.observations.length&&report.observations.every(x=>x.status==='PASS')&&Object.keys(report.blocked).length===0&&report.pageErrors===0&&Object.values(report.network).every(x=>x.httpErrors===0)?'CAPTURE_SCOPE_PASS':'REVIEW_REQUIRED';
 await writeFile(join(share,'receipt.json'),JSON.stringify(report,null,2));
 console.log('SWTB_QA_OWNER_OUTPUT '+root);
 console.log('Share only SHARE/receipt.json; review and redact any private image before sharing.');
 if(report.status!=='CAPTURE_SCOPE_PASS')process.exitCode=1;
}
