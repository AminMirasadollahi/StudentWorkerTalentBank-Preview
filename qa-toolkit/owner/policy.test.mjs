import test from 'node:test';
import assert from 'node:assert/strict';
import {CONTRACT,ownerContract,roleEntry} from './contract.mjs';
import {assertReady,classify,validEntry,allowedResponse,validWindowResponse} from './policy.mjs';
const ready={...CONTRACT,state:'ACCEPTED_READ_ONLY',approved:['ops_is_admin'],role:'manager',catalogReceipt:'TEST_FIXTURE_NOT_REAL_APPROVAL'};
const call=(c,path,method='POST',body={},headers={})=>classify(c,{url:c.apiOrigin+path,method,body,headers});
test('real candidate remains held; no auth or backend until review',()=>{
 assert.throws(()=>assertReady(CONTRACT),/CATALOG_REVIEW_REQUIRED/);
 assert.equal(call(CONTRACT,'/auth/v1/token?grant_type=password').allowed,false);
 assert.equal(call(CONTRACT,'/rest/v1/rpc/ops_is_admin').allowed,false);
});
test('exact static paths and version; no foreign, arbitrary static or query',()=>{
 for(const path of [ready.basePath+'?page=operations',ready.basePath+'assets/'+ready.entry])assert.equal(classify(ready,{url:ready.siteOrigin+path,method:'GET'}).allowed,true);
 for(const url of [ready.siteOrigin+ready.basePath+'assets/index-OLD.js',ready.siteOrigin+ready.basePath+'?token=secret','https://evil.invalid/'])assert.equal(classify(ready,{url,method:'GET'}).allowed,false);
 assert.equal(validEntry(ready,'<script src="'+ready.basePath+'assets/'+ready.entry+'"></script><link href="'+ready.basePath+'assets/'+ready.style+'">'),true);
 assert.equal(validEntry(ready,'<script src="assets/index-OLD.js"></script>'),false);
});
test('auth scope and mutation/unknown RPC default deny',()=>{
 assert.equal(call(ready,'/auth/v1/token?grant_type=password').allowed,true);
 assert.equal(call(ready,'/auth/v1/user','GET').allowed,true);
 for(const path of ['/auth/v1/user','/auth/v1/logout','/auth/v1/recover','/functions/v1/ops-provision-worker','/rest/v1/worker_tasks','/rest/v1/rpc/ops_assign_task','/rest/v1/rpc/ops_get_unreviewed','/rest/v1/rpc/ops_assignment_batch_write_v1'])assert.equal(call(ready,path).allowed,false,path);
 assert.equal(call(ready,'/rest/v1/rpc/ops_is_admin').allowed,true);
 assert.equal(call(ready,'/rest/v1/rpc/ops_is_admin','POST',{unexpected:true}).allowed,false);
 assert.equal(call(ready,'/rest/v1/rpc/ops_is_admin','POST',{}, {'content-profile':'swtb_internal'}).allowed,false);
});
test('ALL recovery controls including discover blocked; redirects denied',()=>{
 const path='/rest/v1/rpc/ops_assignment_batch_control_v1';
 const b={p_action:'discover',p_epoch:null,p_request_id:null};
 assert.equal(call(ready,path,'POST',b).allowed,false);
 for(const name of CONTRACT.controls){
  assert.equal(call(ready,'/rest/v1/rpc/'+name,'POST',b).reason,'RECOVERY_CONTROL_NOT_READ_ONLY');
  assert.throws(()=>assertReady({...ready,approved:[...ready.approved,name],reviewedReads:[...ready.reviewedReads,name]}),/CATALOG_REVIEW_REQUIRED/);
 }
 for(const a of ['reserve','commit','cancel','acknowledge','unknown'])assert.equal(call(ready,path,'POST',{...b,p_action:a}).allowed,false);
 assert.equal(call(ready,path,'POST',{...b,p_epoch:1}).allowed,false);
 assert.equal(call(ready,path,'POST',{...b,p_request_id:'id'}).allowed,false);
 for(const s of [301,302,303,307,308])assert.equal(allowedResponse(s),false);
 assert.equal(allowedResponse(200),true);assert.equal(allowedResponse(403),true);
});

test('operational manager only: exact discover, strict and worker deny, no business writes',()=>{
 const op=ownerContract('operational','manager'),strict=ownerContract('strict','manager'),worker=ownerContract('operational','worker');
 const good={p_action:'discover',p_epoch:null,p_request_id:null};
 for(const n of CONTRACT.controls){const path='/rest/v1/rpc/'+n;
  assert.equal(call(op,path,'POST',good).kind,'discover');
  for(const c of [strict,worker])assert.equal(call(c,path,'POST',good).allowed,false);
  for(const bad of [{...good,p_action:'acknowledge'},{...good,p_action:'cancel'},{...good,p_epoch:0},{...good,p_request_id:'x'},{...good,extra:1},{p_action:'discover'},null])assert.equal(call(op,path,'POST',bad).allowed,false);
  assert.equal(call(op,path,'POST',good,{'content-profile':'swtb_internal'}).allowed,false);
  assert.equal(call(op,path+'?x=1','POST',good).allowed,false);
 }
 assert.equal(call(op,'/rest/v1/rpc/ops_assignment_batch_write_v1','POST',good).allowed,false);
 assert.equal(call(op,'/rest/v1/rpc/ops_is_admin','POST',{}, {'x-http-method-override':'DELETE'}).allowed,false);
 assert.throws(()=>ownerContract('full','manager'));
});

test('role-bound entry only, no registration, cross-role or arbitrary query',()=>{
 for(const [role,page] of [['manager','operations'],['worker','worker']]){
  const c=ownerContract('operational',role);assert.equal(roleEntry(c),c.siteOrigin+c.basePath+'?page='+page);
  assert.equal(classify(c,{url:roleEntry(c),method:'GET'}).allowed,true);
  for(const query of ['', '?page='+(page==='worker'?'operations':'worker'), '?page=registration','?page='+page+'&x=1','?page='+page+'&page='+page,'?page='+page+'#x','?page=%'+page.charCodeAt(0).toString(16)+page.slice(1)])assert.equal(classify(c,{url:c.siteOrigin+c.basePath+query,method:'GET'}).allowed,false,query);
  assert.equal(classify(c,{url:roleEntry(c),method:'POST'}).allowed,false);
  assert.equal(classify(c,{url:c.siteOrigin+c.basePath+'assets/'+c.entry+'?page='+page,method:'GET'}).allowed,false);
 }
 assert.throws(()=>roleEntry(CONTRACT),/ROLE_ENTRY_HELD/);
});

test('Pages186 only: V4 role bound, legacy read and all seven new writers denied; response exact release/gate',()=>{
 const m=ownerContract('operational','manager'),w=ownerContract('strict','worker');
 for(const name of ['ops_get_operations_v4','ops_window_release_status_v1']){assert.equal(call(m,'/rest/v1/rpc/'+name).allowed,true);assert.equal(call(w,'/rest/v1/rpc/'+name).allowed,false);assert.equal(call(m,'/rest/v1/rpc/'+name,'POST',{extra:1}).allowed,false);}
 assert.equal(call(w,'/rest/v1/rpc/ops_get_my_work_v4').allowed,true);assert.equal(call(m,'/rest/v1/rpc/ops_get_my_work_v4').allowed,false);
 for(const name of ['ops_get_operations_v3','ops_get_my_work_v3','ops_assignment_typed_release_status_v2','ops_window_assign_v1','ops_window_start_v1','ops_window_submit_v1','ops_window_submit_correction_v1','ops_window_extend_v1','ops_window_review_v1','ops_window_prior_work_resolve_v1'])for(const c of [m,w])assert.equal(call(c,'/rest/v1/rpc/'+name).allowed,false,name);
 const v={ok:true,contract:m.backendContract,project_ref:m.projectRef,release_id:m.backendIdentity,state:'ready',revision:m.gateRevision};
 assert.equal(validWindowResponse(m,'ops_window_release_status_v1',v),true);
 for(const bad of [null,{...v,release_id:'x'},{...v,state:'recover_only'},{...v,revision:5},{...v,contract:'old'},{...v,project_ref:'stage'}])assert.equal(validWindowResponse(m,'ops_window_release_status_v1',bad),false);
 assert.equal(validWindowResponse(m,'ops_get_operations_v4',{schedule_contract_version:1}),true);assert.equal(validWindowResponse(m,'ops_get_operations_v4',{}),false);
 assert.equal(validWindowResponse(w,'ops_get_my_work_v4',{schedule_contract_version:1,report_contract_version:2,window_release_state:'typed_ready'}),true);assert.equal(validWindowResponse(w,'ops_get_my_work_v4',{schedule_contract_version:1,report_contract_version:2,window_release_state:'typed_draining'}),false);
});
