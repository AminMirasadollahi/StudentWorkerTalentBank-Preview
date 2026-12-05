import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {createServer} from 'vite';
const tool=process.env.SWTB23_BROWSER_TOOL_DIR;
if(!tool)throw Error('BROWSER_TOOL_DIR_REQUIRED');
const {chromium}=createRequire(resolve(tool,'package.json'))('playwright');
const out=resolve('test-results/swtb-window-actions-visual');await mkdir(out,{recursive:true});
let server,browser,context;const external=[],errors=[];
try{
 server=await createServer({configFile:resolve('tests/browser/vite.smoke.config.mjs')});await server.listen();
 browser=await chromium.launch({headless:true,channel:'chrome',args:['--no-sandbox','--disable-background-networking']});
 context=await browser.newContext({locale:'fa-IR',viewport:{width:1440,height:900},serviceWorkers:'block'});
 await context.route('**/*',r=>new URL(r.request().url()).origin==='http://127.0.0.1:4177'?r.continue():(external.push('outside-loopback'),r.abort('blockedbyclient')));
 const page=await context.newPage();page.on('pageerror',()=>errors.push('PAGE_ERROR'));
 const entry='http://127.0.0.1:4177/tests/browser/window-actions-visual.html';
 const panel=page.getByRole('region',{name:'مدیریت کار بازه‌ای'});
 const button=name=>panel.getByRole('button',{name,exact:true});
 const snap=async(name,target)=>{await target.waitFor({state:'visible'});await target.scrollIntoViewIfNeeded();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await page.screenshot({path:resolve(out,name+'.png'),animations:'disabled'});};
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:900});await page.goto(entry);
  await button('تمدید بازه').click();
  assert.equal(await button('ثبت تمدید').isDisabled(),true);
  await snap(width+'-extend',panel);
  await button('بررسی کار پیشین').click();
  await panel.getByLabel('تصمیم مدیر').selectOption('approved');
  assert.equal(await button('ثبت تصمیم مدیر').isDisabled(),true);
  await snap(width+'-prior-approve-top',panel.getByLabel('روز واقعی انجام کار'));
  await panel.getByLabel('زمان انجام (دقیقه)').fill('90');
  await panel.getByLabel('علت زمان اضافه').selectOption('equipment_issue');
  await snap(width+'-prior-extra-reason',panel.getByLabel('علت زمان اضافه'));
  await panel.getByLabel('تصمیم مدیر').selectOption('rejected');
  assert.equal(await panel.getByLabel('زمان انجام (دقیقه)').count(),0);
  await snap(width+'-prior-reject',panel.getByLabel('تصمیم مدیر'));
  assert.equal(await page.evaluate(()=>globalThis.__qaWindowWrites.length),0);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('PASS WINDOW_ACTIONS_VISUAL_NO_WRITES');
}finally{await context?.close().catch(()=>{});await browser?.close().catch(()=>{});await server?.close().catch(()=>{});}
