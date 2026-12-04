import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'

const read=path=>readFileSync(path)
function gitBlobSha(path){
  const b=read(path)
  return createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
}

// Locked public baseline: all changes to applicant intake require a focused,
// separately reviewed change and an exact pinned Git blob hash. SWTB17 P0
// deliberately updated App + a standalone digits helper, with independent
// regression tests. The intake and QA pins remain unchanged. SWTB22 PR103
// explicitly authorized the scoped operations client, target guard and manual
// publication workflow; PR104 restores the released manager flag contract.
// SWTB24 draft PR108: explicit strict V3 activation on the protected manual
// publication path only. Owner approval remains required before merge/deploy.
// SWTB49: owner-authorized Pages preparation on PR112 only; no merge or deploy.
// SWTB67/SWTB82: owner-authorized exact frontend tree update, backend identity retained.
// Pin only those reviewed deltas; all other protected hashes stay unchanged.
const critical=Object.freeze({
  'src/App.jsx':'6b63bdda19f60bd06c48ef9e22374b077aa9f6df',
  'src/lib/digits.mjs':'350abb3c22a6ea8116e71b5822e13c202f9246b7',
  'src/report.css':'88330e1f6469d1763430353a23863f2dd61cf8bb',
  'src/lib/operations.js':'353572294468eae93b9b88703101c33066377eaf',
  'src/components/WorkerLifecycleReadOnlyPreview.jsx':'c9125b5627bb509248a300cc023b83b779092946',
  'vite.config.js':'2553885f37533661066f19abfceb0fa5e81ab132',
  '.github/workflows/pages.yml':'535fd0e04e54c8b17e0c51c391d89281f04285a3',
})
test('reviewed intake and SWTB22 authorized API/auth/QA/deploy baselines are byte-identical',()=>{
  for(const [path,sha] of Object.entries(critical))
    assert.equal(gitBlobSha(path),sha,`BLOCK RELEASE: modified protected public asset ${path}`)
})
test('R5 six-space IA stays production-default OFF and is explicit only in approved Pages build',()=>{
  const ops=read('src/OpsApp.jsx').toString()
  const env=read('.env.production').toString()
  const pages=read('.github/workflows/pages.yml').toString()
  assert.match(ops,/VITE_SWTB24_R5_MANAGER_IA_UI==='true'/)
  assert.match(ops,/const r5IaActive=managerShellEnabled&&\(r5IaFixture===true\|\|managerR5IaEnabled\)/)
  assert.match(env,/VITE_SWTB24_R5_MANAGER_IA_UI=false/)
  assert.match(pages,/VITE_SWTB24_R5_MANAGER_IA_UI:\s*'true'/)
})

test('manager lifecycle is explicitly authorized by existing audited RPCs, not raw client writes',()=>{
  const workspace=read('src/OperationsWorkspace.jsx').toString()
  assert.match(workspace,/import WorkerLifecycleManager from ['"]\.\/components\/WorkerLifecycleManager['"]/)
  assert.match(workspace,/<WorkerLifecycleManager key=\{selected.id\}/)
  assert.match(workspace,/onChangeState=\{setWorkerState\} onReadHistory=\{getWorkerStateHistory\}/)
  assert.doesNotMatch(workspace,/WorkerLifecycleControls|VITE_WORKER_LIFECYCLE_ADMIN_ENABLED/)
  const client=read('src/lib/operationsV2.js').toString()
  assert.match(client,/rpc\('ops_set_worker_state',\{/)
  assert.match(client,/p_expected_state:expectedState/)
  assert.match(client,/p_reason:reason/)
  assert.match(client,/rpc\('ops_get_worker_state_history',\{/)
  const manager=read('src/components/WorkerLifecycleManager.jsx').toString()
  assert.match(manager,/isWorkerStateReasonValid\(reason\)/)
  assert.match(manager,/expectedState:original,newState:next,reason:auditReason/)
  assert.match(manager,/lock\.current/)
  assert.match(manager,/refreshRequired/)
  assert.match(manager,/تأیید نهایی و ثبت وضعیت/)
  assert.doesNotMatch(manager,/\.from\(['"]student_workers['"]\)|service_role|createClient\(/)
  // Preserve historical QA-only placeholder with no accidental exposed actions.
  const placeholder=read('src/components/WorkerLifecycleReadOnlyPreview.jsx').toString()
  assert.match(placeholder,/disabled>\{workerTransitionAction\(next\)\}/)
  assert.doesNotMatch(placeholder,/onClick=|onSubmit=|\.rpc\(/)
})
test('management-only release has no modifications to public operational API and no synthetic QA entry in normal app',()=>{
  const entry=read('index.html').toString()
  const app=read('src/App.jsx').toString()
  const workspace=read('src/OperationsWorkspace.jsx').toString()
  assert.doesNotMatch(entry,/operations-qa|lifecycle-qa|\/src\/qa\//i)
  assert.doesNotMatch(app,/operations-qa|lifecycle-qa|\/src\/qa\//i)
  assert.doesNotMatch(workspace,/__operationsQaData|QA_OFFLINE_NO_MUTATIONS|createClient\s*\(/)
  assert.match(read('vite.config.js').toString(),/\/StudentWorkerTalentBank-Preview\//)
})

test('SWTB49 release stays manual, SHA-authorized, dual-backend-gated and strict V3',()=>{
  const workflow=read('.github/workflows/pages.yml').toString()
  assert.match(workflow,/\non:\n  workflow_dispatch:\n/)
  assert.doesNotMatch(workflow,/\n  (push|pull_request|schedule):/)
  assert.match(workflow,/VITE_SWTB23_WORKER_POLICY_RELEASE: 'true'/)
  assert.match(workflow,/VITE_SWTB22_RECOVERY_RELEASE_UI: 'true'/)
  assert.match(workflow,/VITE_SWTB22_RECOVERY_REVIEW_UI: 'false'/)
  assert.match(workflow,/VITE_SWTB22_RECOVERY_RELEASE_PROJECT_REF: pmwxryavkrjcdobwkryw/)
  assert.match(workflow,/\[\[ "\$EXPECTED_SHA" == "\$GITHUB_SHA" && "\$APPROVED_SHA" == "\$GITHUB_SHA" \]\]/)
  assert.match(workflow,/\[\[ "\$CUTOVER_CONFIRMED" == true && "\$TYPED_CONFIRMED" == true \]\]/)
  assert.match(workflow,/c\.mode!=="release"\|\|c\.version!==3/)
  assert.match(workflow,/inputs\.backend_cutover_verified == true && inputs\.typed_cutover_verified == true && vars\.SWTB22_RELEASE_APPROVED_SHA == github\.sha && vars\.SWTB43_TYPED_RELEASE_ID == 'b56a9f7ab70b78331042f9a5c60125b804194f04'/)
  assert.match(workflow,/test "\$CURRENT_SHA" = "\$GITHUB_SHA"/)
})

test('typed assignment release defaults OFF, explicit production entry and no automatic publication',()=>{
 const ops=read('src/OpsApp.jsx').toString(),env=read('.env.production').toString(),pages=read('.github/workflows/pages.yml').toString()
 assert.match(env,/VITE_SWTB32_TYPED_ASSIGNMENT_RELEASE=false/)
 assert.match(ops,/import\.meta\.env\.PROD&&import\.meta\.env\.VITE_SWTB32_TYPED_ASSIGNMENT_RELEASE==='true'\?lazy/)
 assert.match(pages,/VITE_SWTB32_TYPED_ASSIGNMENT_RELEASE:\s*'true'/)
 assert.match(pages,/VITE_SWTB32_TYPED_RELEASE_PROJECT_REF: pmwxryavkrjcdobwkryw/)
 assert.match(pages,/VITE_SWTB32_TYPED_RELEASE_ID: b56a9f7ab70b78331042f9a5c60125b804194f04/)
 assert.match(pages,/VITE_SWTB_REV05_WINDOW_RELEASE:\s*'true'/)
 assert.match(pages,/c\.contract!=="swtb-window-v1"/)
 assert.doesNotMatch(ops,/DayBatchManagerReviewHost|stagingManagerReview/)
})

test('SWTB49 manual authorization shell rejects missing or wrong confirmations and identities',()=>{
 const workflow=read('.github/workflows/pages.yml').toString()
 const release='b56a9f7ab70b78331042f9a5c60125b804194f04',sha='a'.repeat(40)
 for(const input of ['backend_cutover_verified','typed_cutover_verified']){
  const block=workflow.split('      '+input+':\n')[1]?.split(/\n      \S|\npermissions:/)[0]
  assert.ok(block,input)
  assert.match(block,/required: true/)
  assert.match(block,/type: boolean/)
  assert.match(block,/default: false/)
 }
 assert.match(workflow,/ACCEPTED_RELEASE: \$\{\{ vars\.SWTB43_TYPED_RELEASE_ID \}\}/)
 assert.match(workflow,/TYPED_CONFIRMED: \$\{\{ inputs\.typed_cutover_verified \}\}/)
 const shell=workflow.split('      - name: Validate explicit release authorization and exact commit\n')[1]?.split('        run: |\n')[1]?.split('\n      - name:')[0]
 assert.ok(shell)
 const script=shell.split('\n').map(line=>line.replace(/^ {10}/,'')).join('\n')
 const valid={GITHUB_EVENT_NAME:'workflow_dispatch',GITHUB_REF:'refs/heads/main',GITHUB_SHA:sha,EXPECTED_SHA:sha,APPROVED_SHA:sha,CUTOVER_CONFIRMED:'true',TYPED_CONFIRMED:'true',ACCEPTED_RELEASE:release}
 const run=env=>spawnSync('bash',['-c',script],{env:{PATH:process.env.PATH,...env},encoding:'utf8'})
 const ok=run(valid);assert.ifError(ok.error);assert.equal(ok.status,0,ok.stderr)
 for(const [key,value] of Object.entries(valid)){
  const missing={...valid};delete missing[key]
  const res=run(missing);assert.ifError(res.error);assert.notEqual(res.status,0,'missing '+key)
  const bad=run({...valid,[key]:key.endsWith('CONFIRMED')?'false':key==='GITHUB_REF'?'refs/heads/review':key==='GITHUB_EVENT_NAME'?'push':key.endsWith('SHA')?'b'.repeat(40):'0'.repeat(40)})
  assert.ifError(bad.error);assert.notEqual(bad.status,0,'wrong '+key)
 }
 for(const [path,pin] of Object.entries({'src':'feb97c71c92d82a3a8b4216ee3edac97bfd18f08','index.html':'1aa11a1c46ebaea4748daf91ff3a4e39fd07637f','package.json':'af72ba27c31ed7d3c8d01f4036937331af6f0c3c','package-lock.json':'ea49758d2445dcc6925dbf4febc5bc0844c50b95','vite.config.js':'2553885f37533661066f19abfceb0fa5e81ab132','.env.production':'15eace438f52abaa4e75ae200f6ca8d0d933a3bc'})){
  assert.ok(workflow.includes('git rev-parse HEAD:'+path+')\" = \"'+pin+'\"'),path)
 }
})

 test('SWTB82 separates backend compatibility identity, frontend tree and exact main SHA in receipt',()=>{
 const workflow=read('.github/workflows/pages.yml').toString()
 const src='feb97c71c92d82a3a8b4216ee3edac97bfd18f08',backend='b56a9f7ab70b78331042f9a5c60125b804194f04'
 assert.ok(workflow.includes('Backend compatibility identity: '+backend))
 assert.ok(workflow.includes('Frontend source tree: $(git rev-parse HEAD:src)'))
 assert.ok(workflow.includes('Source commit: $GITHUB_SHA'))
 assert.ok(workflow.includes('git rev-parse HEAD:src)" = "'+src+'"'))
 assert.ok(!workflow.includes('c597680e43ef88a72d59cf9ecb999c94c00a8df7'))
 assert.ok(!workflow.includes('Accepted application release:'))
 assert.notEqual(src,backend)
 const checkout=workflow.split('      - name: Verify checkout\n')[1]?.split('        run: |\n')[1]?.split('\n      - name:')[0]
 assert.ok(checkout)
 const script=checkout.split('\n').map(line=>line.replace(/^ {10}/,'')).join('\n')
 const head=spawnSync('git',['rev-parse','HEAD'],{encoding:'utf8'});assert.equal(head.status,0)
 const run=sha=>spawnSync('bash',['-c',script],{env:{PATH:process.env.PATH,GITHUB_SHA:sha},encoding:'utf8'})
 const good=run(head.stdout.trim());assert.ifError(good.error)
 const sourceTree=spawnSync('git',['rev-parse','HEAD:src'],{encoding:'utf8'})
 assert.equal(sourceTree.status,0)
 if(sourceTree.stdout.trim()===src){
  assert.equal(good.status,0,good.stderr)
 }else{
  // A feature PR that changes src must fail the production Pages baseline
  // gate even when its own checkout SHA is internally consistent.
  assert.notEqual(good.status,0,'modified source tree must not pass the published release baseline')
 }
 const bad=run('0'.repeat(40));assert.ifError(bad.error);assert.notEqual(bad.status,0)
})
