// Pages186 adapter. Source inventory only: NOT approval that a read-named RPC is harmless.
export const CONTRACT={
 version:'1.0.5',state:'REVIEWED_OWNER_ONLY',
 release:'Pages186',sourceCommit:'fc0cb05dcd640dd0f6ad4ed3bde88fa94b4f2bdf',
 sourceTree:'feb97c71c92d82a3a8b4216ee3edac97bfd18f08',
 backendIdentity:'b56a9f7ab70b78331042f9a5c60125b804194f04',
 siteOrigin:'https://aminmirasadollahi.github.io',basePath:'/StudentWorkerTalentBank-Preview/',
 apiOrigin:'https://pmwxryavkrjcdobwkryw.supabase.co',
 entry:'index-D6B2v4uf.js',style:'index-D2LjQvgn.css',
 assets:["index-D6B2v4uf.js","DeskWorkPoolManagerSection-DJDta-1I.js","TermMembershipPanel-CuJdaNe3.js","ModamFaNumWeb-BoldCondensed-CUruUce-.woff2","work-pool-unified-CpK-uQ9D.css","WorkPoolWorkerPanel-BFQu7j7I.js","BatchAssignmentPreview-BvEykS5a.js","ModamFaNumWeb-SemiBoldCondensed-XiZlXJH3.woff2","WorkerAgreementModalPreview-equ6KF3T.js","UnifiedWorkManagerPanel-D8IHpgF7.js","UnifiedWorkWorkerPanel-BMOpTJx5.js","WorkerAgreementModalPreview-DDB8Vaug.css","DeskWorkPoolWorkerSection-DknMj6sL.js","ModamFaNumWeb-MediumCondensed-CJgR9mWA.woff2","work-pool-unified-CXNkrU2A.js","exceljs.min-En-SfZw2.js","ModamFaNumWeb-RegularCondensed-BTrBM6HC.woff2","BatchAssignmentPreview-gjEAvwGu.css","TypedAssignmentReleaseHost-IoT5Mqfe.js","index-D2LjQvgn.css","WorkPoolManagerPanel-BkSU2w8x.js","batchAssignmentPreview-L54TJW21.js"],
 // Explicit source-derived candidate arguments. Each entry needs current definition/transitive review.
 candidates:{
 ops_is_admin:[],ops_get_my_worker_profile:[],ops_list_candidates:[],
 ops_get_operations_v4:[],ops_get_my_work_v4:[],ops_get_my_worker_profile_v2:[],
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
 ops_window_release_status_v1:[],
 ops_assignment_recovery_control_v2:['p_action','p_epoch','p_request_id'],
 ops_assignment_batch_control_v1:['p_action','p_epoch','p_request_id'],
 ops_desk_cancel_control_v1:['p_action','p_epoch','p_request_id']
 },
 controls:['ops_assignment_recovery_control_v2','ops_assignment_batch_control_v1','ops_desk_cancel_control_v1'],
 // SWTB36: previous reviewed read set retained except three superseded V3/status reads. New V4 and status functions and dependencies reviewed. Owner confirmation remains required.
 reviewedReads:["ops_is_admin","ops_get_my_worker_profile","ops_list_candidates","ops_get_operations_v4","ops_get_my_work_v4","ops_get_my_worker_profile_v2","ops_get_my_profile_change_requests","ops_get_unit_hour_totals_v1","ops_get_task_prerequisites","ops_get_library_desk_shifts","ops_get_operations_term_dashboard","ops_get_worker_state_history","ops_get_term_access_overview","ops_get_team_calendar","ops_get_manager_work_pool","ops_get_worker_work_pool","ops_get_manager_desk_work_pool","ops_get_worker_desk_work_pool","ops_get_manager_work_pool_v1","ops_get_worker_work_pool_v1","ops_list_presence_changes","ops_get_admin_student_worker_report","ops_window_release_status_v1"],
 deniedControls:["ops_assignment_recovery_control_v2","ops_assignment_batch_control_v1","ops_desk_cancel_control_v1"],
 // Strict read-only cannot perform manager recovery initialization. Only scoped operational manager discovery is permitted.
 catalogReceipt:'SWTB36_PAGES186_29_ACL_V4_READS_DISCOVER_REVIEW',
 projectRef:'pmwxryavkrjcdobwkryw',backendContract:'swtb-window-v1',gateRevision:4,
 reviewedAt:'2026-12-04T16:01:43Z',
 discoverApproved:['ops_assignment_recovery_control_v2','ops_assignment_batch_control_v1','ops_desk_cancel_control_v1'],
 rolePages:{manager:'operations',worker:'worker'},
 managerRoutes:['inbox','tasks','availability','applicants','terms','history'],
 workerRoutes:[['tasks','کارهای من','.ow-worker-tasks'],['presence','زمان حضور','.ow-worker-availability-panel'],['history','سوابق گزارش‌ها','.ow-worker-history-panel'],['account','حساب من','.ow-self-profile']]
};

export function ownerContract(mode,role){
 if(!['strict','operational'].includes(mode)||!['manager','worker'].includes(role))throw Error('OWNER_MODE_ROLE_REQUIRED');
 return {...CONTRACT,state:'ACCEPTED_READ_ONLY',mode,role,approved:CONTRACT.reviewedReads.filter(n=>role==='manager'?n!=='ops_get_my_work_v4':!['ops_get_operations_v4','ops_window_release_status_v1'].includes(n))};
}

// Exact role-specific entry; never navigate the anonymous registration route.
export function roleEntry(c){
 const page=c.rolePages?.[c.role];
 if(!['operations','worker'].includes(page)||page!==(c.role==='manager'?'operations':c.role==='worker'?'worker':null))throw Error('ROLE_ENTRY_HELD');
 return c.siteOrigin+c.basePath+'?page='+page;
}
