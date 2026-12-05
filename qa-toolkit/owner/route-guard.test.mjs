import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {installGuard} from './route-guard.mjs';
import {CONTRACT,roleEntry} from './contract.mjs';
const tool=process.env.SWTB_QA_BROWSER_TOOL_DIR;
if(!tool)throw Error('BROWSER_TOOL_DIR_REQUIRED');
const {chromium}=createRequire(resolve(tool,'package.json'))('playwright');
async function server(fn){
 const s=createServer(fn);await new Promise((r,j)=>{s.once('error',j);s.listen(0,'127.0.0.1',r)});
 return {s,origin:'http://127.0.0.1:'+s.address().port};
}
test('actual Chrome route adapter: allow explicit read, deny mutation/foreign/redirect/websocket',async()=>{
 let redirected=0,write=0,reads=0,upgrade=0,redirectMode=false,external=0,discovers=0,active=false,statusMismatch=false;
 const api=await server((req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Headers','content-type');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
  if(req.method==='OPTIONS'){res.writeHead(204);res.end();return;}
  if(req.url==='/auth/v1/token?grant_type=password'){res.writeHead(400,{'Content-Type':'application/json'});res.end('{}');return;}
  if(req.url==='/rest/v1/rpc/ops_is_admin'){reads++;if(redirectMode){res.writeHead(302,{Location:'/mutate'});res.end();}else{res.setHeader('Content-Type','application/json');res.end('true');}return;}
  if(req.url==='/rest/v1/rpc/ops_window_release_status_v1'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({ok:true,contract:CONTRACT.backendContract,project_ref:CONTRACT.projectRef,release_id:statusMismatch?'wrong':CONTRACT.backendIdentity,state:'ready',revision:CONTRACT.gateRevision}));return;}
  if(req.url==='/rest/v1/rpc/ops_assignment_batch_control_v1'){discovers++;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({ok:true,epoch:0,active:active?{kind:'batch_direct_v1'}:null}));return;}
  if(req.url==='/mutate')redirected++;else write++;
  res.end('false');
 });
 api.s.on('upgrade',(req,socket)=>{upgrade++;socket.destroy();});
 const other=await server((req,res)=>{external++;res.end('unexpected');});
 const site=await server((req,res)=>{
  if(['/app/?page=operations','/app/?page=worker'].includes(req.url)){res.setHeader('Content-Type','text/html');res.end('<!doctype html><script type="module" src="/app/assets/index-good.js"></script><link rel="stylesheet" href="/app/assets/index-good.css"><main>fake</main>');}
  else if(req.url.endsWith('.js')){res.setHeader('Content-Type','application/javascript');res.end('');}
  else if(req.url.endsWith('.css')){res.setHeader('Content-Type','text/css');res.end('');}
  else{res.writeHead(404);res.end();}
 });
 const c={...CONTRACT,state:'ACCEPTED_READ_ONLY',catalogReceipt:'SYNTHETIC_TEST_ONLY',approved:['ops_is_admin','ops_window_release_status_v1'],mode:'operational',role:'manager',siteOrigin:site.origin,basePath:'/app/',apiOrigin:api.origin,entry:'index-good.js',style:'index-good.css',assets:['index-good.js','index-good.css']};
 const report={network:{},blocked:{}};let browser;
 try{
  browser=await chromium.launch({headless:true,channel:'chrome',args:['--no-sandbox','--disable-background-networking']});
  const ctx=await browser.newContext({serviceWorkers:'block'});
  const guard=await installGuard(ctx,c,report);
  const page=await ctx.newPage();const initial=await page.goto(roleEntry(c));assert.ok(initial.ok());assert.equal(guard.invalidEntry(),false);assert.equal(page.url(),site.origin+'/app/?page=operations');
  const post=url=>page.evaluate(async u=>{try{const r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});return r.ok;}catch{return false;}},url);
  assert.equal(await post(api.origin+'/auth/v1/token?grant_type=password'),false);guard.markReady();assert.equal(await post(api.origin+'/auth/v1/token?grant_type=password'),false);
  assert.deepEqual(report.authResponses,{'manager:before-workspace:password:400':1,'manager:workspace:password:400':1});
  assert.equal(await post(api.origin+'/rest/v1/rpc/ops_is_admin'),true);
  assert.equal(await post(api.origin+'/rest/v1/rpc/ops_window_release_status_v1'),true);
  assert.equal(await post(api.origin+'/rest/v1/rpc/ops_window_assign_v1'),false);
  assert.equal(await post(api.origin+'/rest/v1/rpc/ops_assign_task'),false);
  assert.equal(await post(other.origin+'/unexpected'),false);
  redirectMode=true;assert.equal(await post(api.origin+'/rest/v1/rpc/ops_is_admin'),false);
  await page.evaluate(url=>new Promise(resolve=>{const ws=new WebSocket(url);const done=()=>resolve();ws.onerror=done;ws.onclose=done;setTimeout(()=>{ws.close();resolve();},1000);}),api.origin.replace('http:','ws:')+'/socket');
  redirectMode=false;
  const control=api.origin+'/rest/v1/rpc/ops_assignment_batch_control_v1';
  const action=(a)=>page.evaluate(async ({u,a})=>{try{return (await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_action:a,p_epoch:null,p_request_id:null})})).ok;}catch{return false;}},{u:control,a});
  assert.equal(await action('discover'),true);assert.equal(await action('cancel'),false);assert.equal(discovers,1);
  active=true;assert.equal(await action('discover'),false);assert.equal(guard.halted(),true);assert.equal(await post(api.origin+'/rest/v1/rpc/ops_is_admin'),false);assert.equal(discovers,2);
  assert.equal(reads,2);assert.equal(write,0);assert.equal(redirected,0);assert.equal(external,0);assert.equal(upgrade,0);
  assert.ok(report.blocked.RPC_NOT_APPROVED>=1);assert.ok(report.blocked.FOREIGN_ORIGIN>=1);assert.ok(report.blocked.REDIRECT_OR_UNEXPECTED_STATUS>=1);assert.ok(report.blocked.WEBSOCKET>=1);
  await ctx.close();
  const bad=await browser.newContext({serviceWorkers:'block'}),br={network:{},blocked:{}};
  const bg=await installGuard(bad,c,br),bp=await bad.newPage();await bp.goto(roleEntry(c));statusMismatch=true;
  assert.equal(await bp.evaluate(async u=>{try{return (await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).ok;}catch{return false;}},api.origin+'/rest/v1/rpc/ops_window_release_status_v1'),false);
  assert.equal(bg.halted(),true);assert.equal(br.blocked.WINDOW_RELEASE_OR_READ_HELD,1);await bad.close();
  const worker=await browser.newContext({serviceWorkers:'block'});const wc={...c,role:'worker'};const wr={network:{},blocked:{}};await installGuard(worker,wc,wr);const wp=await worker.newPage();assert.ok((await wp.goto(roleEntry(wc))).ok());assert.equal(wp.url(),site.origin+'/app/?page=worker');await assert.rejects(()=>wp.goto(site.origin+'/app/?page=operations'));assert.equal(wr.blocked.ROLE_ENTRY_HELD,1);await worker.close();
 }finally{await browser?.close();for(const s of [api.s,site.s,other.s])await new Promise(r=>s.close(r));}
});
