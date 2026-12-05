// Actual WorkerOperations with entirely synthetic V4 data; no backend.
import './worker-mobile-smoke.jsx';
const d=globalThis.__qaWorkerData,base=d.tasks[0],today=d.server_today;
const shift=n=>{const x=new Date(today+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const contract={standard_minutes:60,minimum_minutes:60,maximum_minutes:1440,extra_reason_above_minutes:60,can_start:true,correction:null,fresh_ranges:[{date_min:shift(-3),date_max:shift(-2),deadline:shift(4)},{date_min:today,date_max:today,deadline:shift(7)}]};
const task=(id,title,state='assigned',w=contract)=>({...base,id,title,state,planned_date:null,schedule_kind:'single_report_window',window_start:shift(-4),window_end:shift(1),window_revision:2,report_contract:null,latest_report:null,desk_slot:null,window_contract:structuredClone(w)});
const correction=task('QA-V4-CORRECTION','کار بازه‌ای نیازمند اصلاح','needs_changes',{...contract,can_start:false,fresh_ranges:[],correction:{grant_id:'QA-V4-GRANT',work_date:shift(-2),deadline:shift(2)}});
correction.latest_report={id:'QA-V4-PREV',review_state:'changes_requested',work_date:shift(-2),reported_minutes:60,worker_note:'گزارش ساختگی قبلی',review_note:'نظر ساختگی مدیر برای اصلاح'};
const grace=task('QA-V4-GRACE','کار بازه‌ای در مهلت گزارش','in_progress',{...contract,can_start:false,fresh_ranges:[{date_min:shift(-4),date_max:shift(-2),deadline:shift(5)}]});grace.window_end=shift(-2);
const expired=task('QA-V4-EXPIRED','کار بازه‌ای بدون مهلت فعال','in_progress',{...contract,can_start:false,fresh_ranges:[]});expired.window_end=shift(-2);
Object.assign(d,{report_contract_version:2,schedule_contract_version:1,window_release_state:'typed_ready',server_today:today,
 weekly_slots:[
  {worker_id:base.worker_id,weekday_iso:6,start_minute:480,end_minute:600,valid_from:shift(-7),valid_until:null},
  {worker_id:base.worker_id,weekday_iso:6,start_minute:660,end_minute:720,valid_from:shift(-7),valid_until:null},
 ],exceptions:[],tasks:[task('QA-V4-OPEN','کار بازه‌ای نمونه برای گزارش نهایی'),correction,grace,expired],time_entries:[],approved_minutes_total:0});
globalThis.__qaV4Enabled=true;globalThis.__qaV4Writes=[];globalThis.__qaV4PermitReport=false;
