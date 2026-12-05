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
Object.assign(process.env,{NODE_ENV:'production',VITE_SWTB_REV05_WINDOW_RELEASE:'true',VITE_SWTB32_TYPED_ASSIGNMENT_RELEASE:'true',VITE_SWTB32_TYPED_RELEASE_PROJECT_REF:ref,VITE_SWTB32_TYPED_RELEASE_ID:'a'.repeat(40),VITE_SWTB28_STAGING_REVIEW_UI:'false',VITE_SWTB22_RECOVERY_REVIEW_UI:'false',VITE_SWTB22_RECOVERY_RELEASE_UI:'true',VITE_SWTB22_RECOVERY_RELEASE_PROJECT_REF:ref,VITE_SWTB23_WORKER_POLICY_RELEASE:'true',VITE_SWTB24_R5_MANAGER_IA_UI:'true',VITE_SWTB19_UNIFIED_WORK_UI:'true',VITE_SWTB21_WORK_POOL_UI:'true',VITE_SWTB21_TERM_MEMBERSHIP_UI:'false',VITE_SWTB18_PRESENCE_APPROVAL_UI:'false',VITE_SUPABASE_URL:'https://'+ref+'.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fake_build_only'})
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
  ['inbox',null,'.ow-manager-inbox-heading','inbox'],
  ['inbox','تأیید ساعات','.ow-approval-filters','approvals'],
  ['tasks',null,'.swtb22-task-directory','tasks'],
  ['tasks','فرصت‌های قابل انتخاب','.swtb19-unified-work','pool'],
  ['availability',null,'.ow-teamcal-week','availability'],
  ['applicants',null,'.swtb22-candidate-directory','candidates'],
  ['applicants','پرونده دانشجوکاران','.ow-profile-section','profiles'],
  ['terms',null,'[aria-label="نیمسال‌ها و سهمیه‌های ساعات"]','terms'],
  ['history',null,'.swtb22-history-focused','history'],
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
 }

 const c=await counts();assert.equal(c.reserves,0);assert.equal(c.commits,0);assert.equal(c.acks,0);assert.equal(c.legacyFallback,0);assert.equal(blocked,0);assert.deepEqual(errors,[]);
 assert.ok((await calls()).every(x=>x.action===null||x.action==='discover'));assert.ok((await calls()).some(x=>x.route==='ops_get_operations_v4'));assert.ok(!(await calls()).some(x=>x.route.startsWith('ops_window_')&&x.route!=='ops_window_release_status_v1'));
 console.log('SWTB_OWNER_FOCUSED_MANAGER_SYNTHETIC_PASS '+observed.join(','));
}finally{await context?.close().catch(()=>{});await browser?.close().catch(()=>{});await new Promise(r=>server?.httpServer?server.httpServer.close(r):r());await rm(root,{recursive:true,force:true})}
