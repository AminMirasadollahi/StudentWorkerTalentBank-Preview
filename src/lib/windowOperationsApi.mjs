// Pure exact RPC mapping; receives an authenticated scoped caller.
export function createWindowOperationsApi(rpc){

// Rev05 B2.2a exact public RPC boundary. Review-only until joint rollout.
// No fallback to an old writer/reader after selecting the window contract.
// Callers retain request IDs and exact payloads for uncertain responses;
// these adapters do not manufacture identities or retry a mutation.
const getAdminWorkV4=()=>rpc('ops_get_operations_v4')
const getMyWorkV4=()=>rpc('ops_get_my_work_v4')
const getWindowReleaseStatus=()=>rpc('ops_window_release_status_v1')
const assignWindowTask=({requestId,workerId,termId,unit,title,instructions,start,end,minutes,shortNoticeReason,prerequisites})=>
 rpc('ops_window_assign_v1',{p_request:requestId,p_worker:workerId,p_term:termId,p_unit:unit,p_title:title,p_instructions:instructions||'',p_start:start,p_end:end,p_minutes:minutes,p_short_reason:shortNoticeReason||null,p_prerequisites:prerequisites??[]})
const startWindowTask=({taskId,revision})=>
 rpc('ops_window_start_v1',{p_task_id:taskId,p_expected_revision:revision})
const windowReportArgs=({taskId,revision,date,minutes,note,clientSubmissionId,extraReasonCode,extraReasonText})=>({
 p_task_id:taskId,p_expected_revision:revision,p_work_date:date,p_reported_minutes:minutes,
 p_worker_note:note||'',p_client_submission_id:clientSubmissionId,p_extra_reason_code:extraReasonCode||null,p_extra_reason_text:extraReasonText||null
})
const submitWindowReport=payload=>rpc('ops_window_submit_v1',windowReportArgs(payload))
const submitWindowCorrection=payload=>rpc('ops_window_submit_correction_v1',{...windowReportArgs(payload),p_grant_id:payload.grantId})
const extendWindowTask=({taskId,revision,newEnd,reason,requestId})=>
 rpc('ops_window_extend_v1',{p_task_id:taskId,p_expected_revision:revision,p_new_end:newEnd,p_reason:reason,p_request_id:requestId})
const reviewWindowReport=({entryId,revision,decision,approvedMinutes,note,correctionDeadline,requestId})=>
 rpc('ops_window_review_v1',{p_entry_id:entryId,p_expected_revision:revision,p_decision:decision,p_approved_minutes:approvedMinutes??null,p_review_note:note||null,p_correction_deadline:correctionDeadline||null,p_request_id:requestId})
const resolveWindowPriorWork=({taskId,revision,performedAt,decision,reportedMinutes,approvedMinutes,extraReasonCode,extraReasonText,evidenceRef,evidenceSummary,reason,requestId})=>
 rpc('ops_window_prior_work_resolve_v1',{p_task_id:taskId,p_expected_revision:revision,p_performed_at:performedAt,p_decision:decision,p_reported_minutes:reportedMinutes??null,p_approved_minutes:approvedMinutes??null,p_extra_reason_code:extraReasonCode||null,p_extra_reason_text:extraReasonText||null,p_evidence_ref:evidenceRef||null,p_evidence_summary:evidenceSummary||null,p_reason:reason,p_request_id:requestId})

 return Object.freeze({getAdminWorkV4,getMyWorkV4,getWindowReleaseStatus,assignWindowTask,startWindowTask,submitWindowReport,submitWindowCorrection,extendWindowTask,reviewWindowReport,resolveWindowPriorWork})
}
