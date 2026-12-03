import test from 'node:test'
import assert from 'node:assert/strict'
import {createWindowOperationsApi} from '../src/lib/windowOperationsApi.mjs'
import {validWindowWorkspaceWorkRead} from '../src/lib/dayBatchWorkspaceRead.mjs'

test('exact V4 reader/writer RPC mapping preserves request identity, revision, real date and evidence',async()=>{
 const calls=[]
 const api=createWindowOperationsApi(async(name,args)=>{calls.push([name,args]);return {ok:true}})
 const p={taskId:'task',revision:3,date:'2026-12-01',minutes:75,note:'actual',clientSubmissionId:'submission',extraReasonCode:'other',extraReasonText:'reason',grantId:'grant'}
 await api.getAdminWorkV4();await api.getMyWorkV4();await api.getWindowReleaseStatus()
 await api.assignWindowTask({requestId:'assign',workerId:'worker',termId:'term',unit:'research',title:'title',instructions:'instructions',start:'2026-12-01',end:'2026-12-03',minutes:60,prerequisites:['pre']})
 await api.startWindowTask(p);await api.submitWindowReport(p);await api.submitWindowCorrection(p)
 await api.extendWindowTask({...p,newEnd:'2026-12-05',reason:'extend',requestId:'extend'})
 await api.reviewWindowReport({entryId:'entry',revision:3,decision:'changes_requested',note:'correct',correctionDeadline:'2026-12-05',requestId:'review'})
 await api.resolveWindowPriorWork({...p,performedAt:'2026-12-01T10:30:00+03:30',decision:'approved',reportedMinutes:75,approvedMinutes:60,evidenceRef:'reference',evidenceSummary:'summary',reason:'attested',requestId:'resolution'})
 assert.deepEqual(calls,[
  ['ops_get_operations_v4',undefined],['ops_get_my_work_v4',undefined],['ops_window_release_status_v1',undefined],
  ['ops_window_assign_v1',{p_request:'assign',p_worker:'worker',p_term:'term',p_unit:'research',p_title:'title',p_instructions:'instructions',p_start:'2026-12-01',p_end:'2026-12-03',p_minutes:60,p_short_reason:null,p_prerequisites:['pre']}],
  ['ops_window_start_v1',{p_task_id:'task',p_expected_revision:3}],
  ['ops_window_submit_v1',{p_task_id:'task',p_expected_revision:3,p_work_date:'2026-12-01',p_reported_minutes:75,p_worker_note:'actual',p_client_submission_id:'submission',p_extra_reason_code:'other',p_extra_reason_text:'reason'}],
  ['ops_window_submit_correction_v1',{p_task_id:'task',p_expected_revision:3,p_work_date:'2026-12-01',p_reported_minutes:75,p_worker_note:'actual',p_client_submission_id:'submission',p_extra_reason_code:'other',p_extra_reason_text:'reason',p_grant_id:'grant'}],
  ['ops_window_extend_v1',{p_task_id:'task',p_expected_revision:3,p_new_end:'2026-12-05',p_reason:'extend',p_request_id:'extend'}],
  ['ops_window_review_v1',{p_entry_id:'entry',p_expected_revision:3,p_decision:'changes_requested',p_approved_minutes:null,p_review_note:'correct',p_correction_deadline:'2026-12-05',p_request_id:'review'}],
  ['ops_window_prior_work_resolve_v1',{p_task_id:'task',p_expected_revision:3,p_performed_at:'2026-12-01T10:30:00+03:30',p_decision:'approved',p_reported_minutes:75,p_approved_minutes:60,p_extra_reason_code:'other',p_extra_reason_text:'reason',p_evidence_ref:'reference',p_evidence_summary:'summary',p_reason:'attested',p_request_id:'resolution'}]
 ])
 const failing=createWindowOperationsApi(async()=>{throw Error('transport failure')})
 await assert.rejects(failing.getMyWorkV4(),/transport failure/)
})
test('manager V4 read requires the declared contract and real schedule shape',()=>{
 const win={schedule_kind:'single_report_window',planned_date:null,window_start:'2026-12-01',window_end:'2026-12-03',window_revision:1}
 const legacy={schedule_kind:'legacy_day',planned_date:'2026-12-02'}
 const data={schedule_contract_version:1,workers:[],tasks:[win,legacy],weekly_slots:[],exceptions:[],time_entries:[]}
 assert.equal(validWindowWorkspaceWorkRead(data),true)
 assert.equal(validWindowWorkspaceWorkRead({...data,schedule_contract_version:undefined}),false)
 assert.equal(validWindowWorkspaceWorkRead({...data,tasks:[{...win,planned_date:'2026-12-01'}]}),false)
 assert.equal(validWindowWorkspaceWorkRead({...data,tasks:[{...win,window_revision:0}]}),false)
 assert.equal(validWindowWorkspaceWorkRead({...data,tasks:[{...win,window_end:'2026-11-30'}]}),false)
})
