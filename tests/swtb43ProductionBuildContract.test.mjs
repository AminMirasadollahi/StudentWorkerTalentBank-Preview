// SWTB82: exact SWTB75–81 frontend tree, unchanged backend compatibility ID,
// real normal Vite entry, Production-shaped
// flags, synthetic public key. Build only: no HTTP, browser, Pages or deploy.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp,readdir,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {loadEnv,build} from 'vite'
import {resolveTypedAssignmentReleaseConfig} from '../src/lib/typedAssignmentReleaseAdmission.mjs'
const release='b56a9f7ab70b78331042f9a5c60125b804194f04'
const ref='pmwxryavkrjcdobwkryw'
const fake='sb_publishable_swtb43_build_only'
const pins=Object.freeze({
  ".env.production": "15eace438f52abaa4e75ae200f6ca8d0d933a3bc",
  ".github/workflows/pages.yml": "53b67c1f473a530c8ac86caccb16dca1323ef6b7",
  "index.html": "1aa11a1c46ebaea4748daf91ff3a4e39fd07637f",
  "package-lock.json": "ea49758d2445dcc6925dbf4febc5bc0844c50b95",
  "package.json": "af72ba27c31ed7d3c8d01f4036937331af6f0c3c",
  "src": "6786211785e2562f77ed6d27d734fa77b8044f6e",
  "vite.config.js": "2553885f37533661066f19abfceb0fa5e81ab132"
})
const env=Object.freeze({
 VITE_SWTB22_RECOVERY_REVIEW_UI:'false',VITE_SWTB28_STAGING_REVIEW_UI:'false',
 VITE_SWTB22_RECOVERY_RELEASE_UI:'true',VITE_SWTB23_WORKER_POLICY_RELEASE:'true',
 VITE_SWTB22_RECOVERY_RELEASE_PROJECT_REF:ref,VITE_SUPABASE_URL:'https://'+ref+'.supabase.co',
 VITE_SUPABASE_PUBLISHABLE_KEY:fake,VITE_SWTB24_R5_MANAGER_IA_UI:'true',
 VITE_SWTB32_TYPED_ASSIGNMENT_RELEASE:'true',VITE_SWTB32_TYPED_RELEASE_PROJECT_REF:ref,
 VITE_SWTB32_TYPED_RELEASE_ID:release,VITE_SWTB_REV05_WINDOW_RELEASE:'true'
})
const preserved=['VITE_SWTB22_MANAGER_SHELL_UI','VITE_SWTB22_WORK_POOL_FOCUS_UI','VITE_SWTB22_TASKS_FOCUS_UI','VITE_SWTB22_PRESENCE_FOCUS_UI','VITE_SWTB22_REVIEW_FOCUS_UI','VITE_SWTB22_HISTORY_FOCUS_UI','VITE_SWTB22_TERM_FOCUS_UI','VITE_OPS_EMAIL_INVITES_AVAILABLE','VITE_SWTB17_MANAGER_V3_IDENTITY_FALLBACK','VITE_SWTB18_PRESENCE_APPROVAL_UI','VITE_SWTB19_UNIFIED_WORK_UI']
function git(...args){return execFileSync('git',args,{encoding:'utf8'}).trim()}
test('published SWTB75–81 baseline stays pinned; review source changes cannot relax Pages release controls',()=>{
 const actualSrc=git('rev-parse','HEAD:src')
 for(const [path,pin] of Object.entries(pins)){
  if(path==='src')continue
  assert.equal(git('rev-parse','HEAD:'+path),pin,path)
 }
 const pages=git('show','HEAD:.github/workflows/pages.yml')
 assert.ok(pages.includes('git rev-parse HEAD:src)" = "'+pins.src+'"'),'Pages must retain the exact published source-tree pin')
 if(actualSrc!==pins.src){
  // A product PR may change src for review, but cannot change the exact
  // main-only publication guard or claim the new tree is already released.
  assert.equal(process.env.GITHUB_EVENT_NAME,'pull_request')
  assert.equal(process.env.GITHUB_BASE_REF,'main')
 }else{
  assert.equal(actualSrc,pins.src,'published baseline source tree')
 }
 assert.equal(git('status','--porcelain','--','src','index.html','package.json','vite.config.js','.env.production','.github/workflows/pages.yml'),'')
 // Operations release CI may install dependencies without changing runtime source.
 assert.equal(git('rev-parse','HEAD:package-lock.json'),pins['package-lock.json'])
})
test('production-shaped typed build retains all existing release flags and exact admission',async()=>{
 const prior=Object.fromEntries(Object.entries(process.env).filter(([k])=>k.startsWith('VITE_')||k==='NODE_ENV'))
 const out=await mkdtemp(join(tmpdir(),'swtb43-build-only-'))
 try{
  for(const k of Object.keys(prior))delete process.env[k]
  Object.assign(process.env,env,{NODE_ENV:'production'})
  const resolved={...loadEnv('production',process.cwd(),'VITE_'),PROD:true,DEV:false}
  for(const k of preserved)assert.equal(resolved[k],'true',k)
  assert.notEqual(resolved.VITE_SWTB21_TERM_MEMBERSHIP_UI,'false')
  assert.notEqual(resolved.VITE_SWTB21_WORK_POOL_UI,'false')
  const c=resolveTypedAssignmentReleaseConfig(resolved)
  assert.equal(c.mode,'release');assert.equal(c.version,3);assert.equal(c.projectRef,ref);assert.equal(c.releaseId,release);assert.equal(c.contract,'swtb-window-v1')
  for(const patch of [{PROD:false},{DEV:true},{VITE_SWTB22_RECOVERY_REVIEW_UI:'true'},{VITE_SWTB28_STAGING_REVIEW_UI:'true'},{VITE_SWTB24_R5_MANAGER_IA_UI:'false'},{VITE_SWTB23_WORKER_POLICY_RELEASE:'false'},{VITE_SWTB32_TYPED_RELEASE_PROJECT_REF:'zfwiurpbwoplidavnnyh'},{VITE_SWTB32_TYPED_RELEASE_ID:'bad'},{VITE_SUPABASE_PUBLISHABLE_KEY:'sb_secret_fake'}]){
   assert.equal(resolveTypedAssignmentReleaseConfig({...resolved,...patch}).mode,'blocked')
  }
  assert.equal(resolveTypedAssignmentReleaseConfig({...resolved,VITE_SWTB32_TYPED_ASSIGNMENT_RELEASE:'false'}).mode,'off')
  await build({root:process.cwd(),configFile:resolve('vite.config.js'),mode:'production',logLevel:'silent',build:{outDir:out,emptyOutDir:true}})
  const html=await readFile(join(out,'index.html'),'utf8')
  assert.match(html,/\/StudentWorkerTalentBank-Preview\/assets\//)
  assert.doesNotMatch(html,/operations-qa|lifecycle-qa|\/src\/qa\//i)
  const js=await Promise.all((await readdir(join(out,'assets'))).filter(n=>n.endsWith('.js')).map(n=>readFile(join(out,'assets',n),'utf8')))
  assert.ok(js.some(s=>s.includes('TYPED_RELEASE_ADMISSION_BLOCKED')),'typed owner chunk absent')
  assert.ok(js.some(s=>s.includes(release)),'release id missing')
  assert.ok(js.some(s=>s.includes('ops_window_release_status_v1')),'window API absent')
  assert.ok(js.some(s=>s.includes(fake)),'synthetic key missing')
  assert.ok(js.every(s=>!s.includes('https://zfwiurpbwoplidavnnyh.supabase.co')&&!s.includes('SWTB28_STAGING_REVIEW_BLOCKED')),'Stage/DEV path present')
  console.log('PASS SWTB43_PRODUCTION_SHAPED_BUILD_ONLY_FULL_FLAGS_NO_DEPLOY')
 }finally{
  for(const k of Object.keys(process.env))if(k.startsWith('VITE_')||k==='NODE_ENV')delete process.env[k]
  Object.assign(process.env,prior);await rm(out,{recursive:true,force:true})
 }
})
