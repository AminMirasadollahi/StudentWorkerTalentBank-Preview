import test from 'node:test';
import assert from 'node:assert/strict';
import {PACK} from './pack.mjs';
import {plan,classify,summarize,PROFILES,runnerEnvironment} from './core.mjs';
const p=(profile,environment='synthetic',sourceTree=PACK.sourceTree)=>plan({profile,environment,sourceTree});
test('fail closed for unknown version, production, stage and arbitrary command',()=>{
 for(const e of ['production','staging','local',''])assert.throws(()=>p('visual',e),/ENVIRONMENT_HELD/);
 assert.throws(()=>p('visual','synthetic','old'),/SOURCE_TREE_HELD/);
 assert.throws(()=>p('node arbitrary'),/PROFILE_HELD/);
});
test('all profiles explicit, unique jobs, full union and separate security tests',()=>{
 for(const x of PROFILES){const r=p(x);assert.ok(r.jobs.length);assert.equal(new Set(r.jobs.map(j=>j.id)).size,r.jobs.length);}
 assert.equal(p('full').jobs.length,PACK.jobs.length);assert.equal(p('full').allNodeTests,true);
 assert.ok(p('security').securityTests.length);assert.equal(p('visual').securityTests.length,0);
 for(const ids of Object.values(PACK.capabilities))for(const id of ids)assert.ok(PACK.jobs.some(j=>j.id===id));
});
test('negative receipts cannot be accepted by successful process alone',()=>{
 const good={exitCode:0,signal:null,timeout:false,output:'MARK',marker:'MARK',evidenceRequired:true,evidencePresent:true};
 assert.equal(classify(good).status,'PASS');
 for(const [change,status] of [[{exitCode:1},'FAIL'],[{timeout:true},'BLOCKED'],[{exitCode:null},'BLOCKED'],[{output:'echo MARK'},'INCONCLUSIVE'],[{evidencePresent:false},'INCONCLUSIVE']])assert.equal(classify({...good,...change}).status,status);
 assert.equal(summarize([{status:'PASS'},{status:'SKIPPED'}]).accepted,true);
 for(const status of ['FAIL','BLOCKED','INCONCLUSIVE','NOT TESTED'])assert.equal(summarize([{status:'PASS'},{status}]).accepted,false);
 assert.equal(summarize([]).accepted,false);
});

test('strict worker release flag is opt-in per job, no contamination of review fixtures',()=>{
 const base={PATH:'/synthetic',VITE_SWTB23_WORKER_POLICY_RELEASE:'true'};
 assert.deepEqual(runnerEnvironment(base,{}),{PATH:'/synthetic'});
 assert.equal(runnerEnvironment(base,PACK.jobs.find(j=>j.id==='mobile')).VITE_SWTB23_WORKER_POLICY_RELEASE,'true');
 assert.equal(runnerEnvironment(base,PACK.jobs.find(j=>j.id==='manager')).VITE_SWTB23_WORKER_POLICY_RELEASE,undefined);
 assert.equal(base.VITE_SWTB23_WORKER_POLICY_RELEASE,'true');
});
