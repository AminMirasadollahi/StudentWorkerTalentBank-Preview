// Pages185 adapter. Source inventory only: NOT approval that a read-named RPC is harmless.
export const CONTRACT={
 version:'1.0.3',state:'REVIEWED_OWNER_ONLY',
 release:'Pages185',sourceCommit:'3f13c97cbfaf0ec5f91d90f0a38a7e706ce76e03',
 sourceTree:'7751966fd95684dfef56e52aad152d858194935c',
 backendIdentity:'7a05b7e79c0f075b8e09534d0d67c348ab3a0bec',
 siteOrigin:'https://aminmirasadollahi.github.io',basePath:'/StudentWorkerTalentBank-Preview/',
 apiOrigin:'https://pmwxryavkrjcdobwkryw.supabase.co',
 entry:'index-BgdYBsK1.js',style:'index-D2LjQvgn.css',
 assets:['batchAssignmentPreview-D-yhvSHD.js','ModamFaNumWeb-BoldCondensed-CUruUce-.woff2','work-pool-unified-CpK-uQ9D.css','UnifiedWorkWorkerPanel-D4Pf7wFI.js','ModamFaNumWeb-SemiBoldCondensed-XiZlXJH3.woff2','UnifiedWorkManagerPanel-B1z8mOcS.js','WorkPoolWorkerPanel-CoXKGEIy.js','index-BgdYBsK1.js','TermMembershipPanel-9u_FL5jh.js','WorkerAgreementModalPreview-DDB8Vaug.css','WorkPoolManagerPanel-BAq1qskr.js','TypedAssignmentReleaseHost-DnFaWFJO.js','ModamFaNumWeb-MediumCondensed-CJgR9mWA.woff2','WorkerAgreementModalPreview-uF6uZ1L4.js','work-pool-unified-CXNkrU2A.js','exceljs.min-En-SfZw2.js','ModamFaNumWeb-RegularCondensed-BTrBM6HC.woff2','DeskWorkPoolManagerSection-Buxu2mcy.js','DeskWorkPoolWorkerSection-lcHb3jHv.js','BatchAssignmentPreview-gjEAvwGu.css','index-D2LjQvgn.css','BatchAssignmentPreview-DiZAb0pi.js'],
 // Explicit source-derived candidate arguments. Each entry needs current definition/transitive review.
 candidates:{
 ops_is_admin:[],ops_get_my_worker_profile:[],ops_list_candidates:[],
 ops_get_operations_v3:[],ops_get_my_work_v3:[],ops_get_my_worker_profile_v2:[],
 ops_get_my_profile_change_requests:[],ops_get_unit_hour_totals_v1:[],
 ops_get_task_prerequisites:['p_task_id'],
 ops_get_library_desk_shifts:['p_from','p_to'],
 ops_get_operations_term_dashboard:['p_term_id','p_unit_code','p_worker_id'],
 ops_get_worker_state_history:['p_worker_id'],ops_get_term_access_overview:['p_term_id'],
 ops_get_team_calendar:['p_start_date','p_end_date'],
 ops_get_manager_work_pool:['p_start_date','p_end_date'],ops_get_worker_work_pool:[],
 ops_get_manager_desk_work_pool:['p_from','p_to'],ops_get_worker_desk_work_pool:[],
 ops_get_manager_work_pool_v1:['p_start_date','p_end_date'],ops_get_worker_work_pool_v1:[],
 ops_list_presence_changes:['p_worker_id','p_pending_only'],
 ops_get_admin_student_worker_report:['p_major','p_entry_year','p_primary_unit'],
 ops_assignment_typed_release_status_v2:[],
 ops_assignment_recovery_control_v2:['p_action','p_epoch','p_request_id'],
 ops_assignment_batch_control_v1:['p_action','p_epoch','p_request_id'],
 ops_desk_cancel_control_v1:['p_action','p_epoch','p_request_id']
 },
 controls:['ops_assignment_recovery_control_v2','ops_assignment_batch_control_v1','ops_desk_cancel_control_v1'],
 // SWTB94 catalog source review, 2026-11-29T14:26:49.249653Z. This is not authorization to run a real account.
 reviewedReads:["ops_is_admin","ops_get_my_worker_profile","ops_list_candidates","ops_get_operations_v3","ops_get_my_work_v3","ops_get_my_worker_profile_v2","ops_get_my_profile_change_requests","ops_get_unit_hour_totals_v1","ops_get_task_prerequisites","ops_get_library_desk_shifts","ops_get_operations_term_dashboard","ops_get_worker_state_history","ops_get_term_access_overview","ops_get_team_calendar","ops_get_manager_work_pool","ops_get_worker_work_pool","ops_get_manager_desk_work_pool","ops_get_worker_desk_work_pool","ops_get_manager_work_pool_v1","ops_get_worker_work_pool_v1","ops_list_presence_changes","ops_get_admin_student_worker_report","ops_assignment_typed_release_status_v2"],
 deniedControls:["ops_assignment_recovery_control_v2","ops_assignment_batch_control_v1","ops_desk_cancel_control_v1"],
 // Strict read-only cannot perform manager recovery initialization. Hold execution until scope is agreed.
 catalogReceipt:'SWTB94_54_PINS_26_ACL_33_RELATIONS_SWTB95_47_PINS_CURSOR_SCHEMA',
 reviewedAt:'2026-11-29T14:33:35.3809Z',
 discoverApproved:['ops_assignment_recovery_control_v2','ops_assignment_batch_control_v1','ops_desk_cancel_control_v1'],
 rolePages:{manager:'operations',worker:'worker'},
 managerRoutes:['inbox','tasks','availability','applicants','terms','history'],
 workerRoutes:[['tasks','کارهای من','.ow-worker-tasks'],['presence','زمان حضور','.ow-worker-availability-panel'],['history','سوابق گزارش‌ها','.ow-worker-history-panel'],['account','حساب من','.ow-self-profile']]
};

export function ownerContract(mode,role){
 if(!['strict','operational'].includes(mode)||!['manager','worker'].includes(role))throw Error('OWNER_MODE_ROLE_REQUIRED');
 return {...CONTRACT,state:'ACCEPTED_READ_ONLY',mode,role,approved:[...CONTRACT.reviewedReads]};
}

// Exact role-specific entry; never navigate the anonymous registration route.
export function roleEntry(c){
 const page=c.rolePages?.[c.role];
 if(!['operations','worker'].includes(page)||page!==(c.role==='manager'?'operations':c.role==='worker'?'worker':null))throw Error('ROLE_ENTRY_HELD');
 return c.siteOrigin+c.basePath+'?page='+page;
}
