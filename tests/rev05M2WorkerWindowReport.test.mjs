import test from 'node:test'
import assert from 'node:assert/strict'
import {workerReportContract,reportInputAllowed,workerCorrection} from '../src/lib/workerReportContract.mjs'
import {validateWorkerPolicySnapshot,readWorkerPolicySnapshot} from '../src/lib/workerPolicySnapshot.mjs'
import {canonicalWorkerReportPayload,sameWorkerReportPayload} from '../src/lib/workerReportRetry.mjs'
const base={id:'task',state:'assigned',estimate_minutes:60,schedule_kind:'single_report_window',planned_date:null,window_start:'2026-11-24',window_end:'2026-12-03',window_revision:2,prerequisites:{total:0,unresolved:0},report_contract:null,latest_report:null,desk_slot:null,
 window_contract:{standard_minutes:60,minimum_minutes:60,maximum_minutes:1440,extra_reason_above_minutes:60,can_start:true,correction:null,fresh_ranges:[{date_min:'2026-11-24',date_max:'2026-11-26',deadline:'2026-12-03'},{date_min:'2026-12-01',date_max:'2026-12-02',deadline:'2026-12-10'}]}}
test('V4 dates respect server segments rather than allowing gaps; correction only on the granted original date',()=>{
 assert.equal(reportInputAllowed(base,'2026-11-25',60,null,null),true)
 assert.equal(reportInputAllowed(base,'2026-11-28',60,null,null),false)
 assert.equal(reportInputAllowed(base,'2026-12-02',59,null,null),false)
 const correction={...base,state:'needs_changes',latest_report:{id:'prior',review_state:'changes_requested',work_date:'2026-11-25',reported_minutes:60},window_contract:{...base.window_contract,can_start:false,fresh_ranges:[],correction:{grant_id:'grant',work_date:'2026-11-25',deadline:'2026-12-03'}}}
 assert.ok(workerCorrection(correction));assert.equal(reportInputAllowed(correction,'2026-11-25',60,null,null),true)
 assert.equal(reportInputAllowed(correction,'2026-11-26',60,null,null),false)
 const expired={...correction,window_contract:{...correction.window_contract,correction:null}}
 assert.equal(workerCorrection(expired),null);assert.equal(workerReportContract(expired).window_empty,true)
})
test('strict worker V4 selection preserves release state and fails closed, never downgrades',async()=>{
 const data={report_contract_version:2,schedule_contract_version:1,window_release_state:'typed_draining',server_today:'2026-12-02',approved_minutes_total:0,tasks:[base],weekly_slots:[],exceptions:[],time_entries:[]}
 assert.equal(validateWorkerPolicySnapshot(data,'worker',2),data)
 assert.throws(()=>validateWorkerPolicySnapshot({...data,window_release_state:'held'},'worker',2))
 assert.throws(()=>validateWorkerPolicySnapshot({...data,time_entries:[{report_origin:'manager_prior_work',evidence_ref:'private'}]},'worker',2))
 const args={enabled:true,windowEnabled:true,workerId:'worker',readV2:()=>assert.fail('old V2'),readV3:()=>assert.fail('old V3')}
 assert.equal(await readWorkerPolicySnapshot({...args,readV4:async()=>data}),data)
 await assert.rejects(readWorkerPolicySnapshot({...args,readV4:async()=>{throw Error('missing')}}),/missing/)
})
test('window retry identities bind revision and correction grant as well as the report body',()=>{
 const a=canonicalWorkerReportPayload({taskId:'t',date:'2026-12-01',minutes:60,revision:2,grantId:'grant'})
 assert.equal(sameWorkerReportPayload(a,{...a}),true)
 assert.equal(sameWorkerReportPayload(a,{...a,revision:3}),false)
 assert.equal(sameWorkerReportPayload(a,{...a,grantId:'other'}),false)
})
