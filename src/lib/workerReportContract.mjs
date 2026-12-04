// R2 accepted read contract. UI validation supplements, never replaces, server authorization.
const iso=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x
const correctionStates=new Set(['changes_requested','rejected'])
export function workerReportContract(task){
 if(task?.schedule_kind==='single_report_window')return workerWindowReportContract(task)
 const c=task?.report_contract
 if(!c||!iso(c.date_min)||!iso(c.date_max)||typeof c.window_empty!=='boolean'
  ||c.window_empty!==(c.date_min>c.date_max)||!Number.isInteger(c.minimum_minutes)||!Number.isInteger(c.maximum_minutes)
  ||!Number.isInteger(c.standard_minutes)||c.minimum_minutes<1||c.minimum_minutes>c.standard_minutes
  ||c.standard_minutes>c.maximum_minutes||c.maximum_minutes>1440||c.standard_minutes!==Number(task.estimate_minutes)
  ||c.extra_reason_above_minutes!==c.standard_minutes)return null
 return c
}
// No prerequisite IDs or other-worker metadata enter this projection.
// Absence is retained only for the pre-policy V2/V3 review fixtures;
// the eventual strict V3 read adapter must require counts on every task.
export function workerPrerequisiteStatus(task){
 const p=task?.prerequisites
 if(p===undefined)return {blocked:false,unresolved:0,valid:false}
 if(!p||!Number.isInteger(p.total)||!Number.isInteger(p.unresolved)||p.total<0||p.unresolved<0||p.unresolved>p.total||p.total>20)return {blocked:true,unresolved:0,valid:false}
 return {blocked:p.unresolved>0,unresolved:p.unresolved,valid:true}
}
export function workerCorrection(task){
 const r=task?.latest_report
 if(task?.schedule_kind==='single_report_window'&&(!workerWindowReportContract(task)?.correction||r?.review_state!=='changes_requested'))return null
 return r&&typeof r.id==='string'&&r.id&&correctionStates.has(r.review_state)?r:null
}
export function reportDateAllowed(c,date){return Boolean(c&&!c.window_empty&&iso(date)&&date>=c.date_min&&date<=c.date_max&&(!c.ranges||c.ranges.some(r=>date>=r.date_min&&date<=r.date_max)))}
export function initialWorkerReport(task,serverToday,attempt=null){
 const c=workerReportContract(task),prior=workerCorrection(task),standard=Number(task.estimate_minutes)
 if(attempt)return {date:attempt.date,minutes:attempt.minutes,note:attempt.note,reasonCode:attempt.extraReasonCode||'',reasonText:attempt.extraReasonText||'',custom:attempt.minutes!==standard}
 if(prior)return {date:iso(prior.work_date)?prior.work_date:'',minutes:prior.reported_minutes,note:prior.worker_note||'',reasonCode:prior.extra_time_reason_code||'',reasonText:prior.extra_time_reason_text||'',custom:prior.reported_minutes!==standard}
 const fixed=Boolean(c)&&task?.desk_slot?.state==='scheduled'&&c.date_min===c.date_max&&task.desk_slot.date===c.date_min&&reportDateAllowed(c,c.date_min)
 return {date:fixed?c.date_min:reportDateAllowed(c,serverToday)?serverToday:'',minutes:standard,note:'',reasonCode:'',reasonText:'',custom:false}
}
export function reportInputAllowed(task,date,minutes,reasonCode,reasonText){
 const c=workerReportContract(task)
 if(workerPrerequisiteStatus(task).blocked)return false
 if(!reportDateAllowed(c,date)||!Number.isInteger(minutes)||minutes<c.minimum_minutes||minutes>c.maximum_minutes)return false
 if(task.state==='needs_changes'&&!workerCorrection(task))return false
 return minutes<=c.standard_minutes||Boolean(reasonCode&&String(reasonText??'').trim().length>=10&&String(reasonText??'').trim().length<=600)
}
export function latestWorkerReport(task,records,version){
 if(version===1||version===2)return task?.latest_report||null
 return (records||[]).filter(r=>r.task_id===task?.id).sort((a,b)=>String(b.submitted_at||'').localeCompare(String(a.submitted_at||''))||String(b.id).localeCompare(String(a.id)))[0]||null
}

// V4 window dates are server projections, not a client-derived grace period.
// Preserve disjoint segments; do not permit a date in a gap between them.
export function workerWindowReportContract(task){
 const w=task?.window_contract
 if(!w||task.schedule_kind!=='single_report_window'||task.planned_date!==null||
  !iso(task.window_start)||!iso(task.window_end)||task.window_start>task.window_end||
  !Number.isSafeInteger(task.window_revision)||task.window_revision<1||
  typeof w.can_start!=='boolean'||!Array.isArray(w.fresh_ranges)||
  !Number.isInteger(w.standard_minutes)||w.standard_minutes!==Number(task.estimate_minutes)||
  w.minimum_minutes!==w.standard_minutes||w.maximum_minutes!==1440||
  w.standard_minutes<1||w.standard_minutes>1440||w.extra_reason_above_minutes!==w.standard_minutes)return null
 const ranges=w.fresh_ranges
 if(ranges.some(r=>!r||!iso(r.date_min)||!iso(r.date_max)||!iso(r.deadline)||r.date_min>r.date_max||
  r.date_min<task.window_start||r.date_max>task.window_end||r.deadline<r.date_max))return null
 const correction=w.correction
 if(correction!==null&&(!correction||typeof correction.grant_id!=='string'||!correction.grant_id||
  !iso(correction.work_date)||!iso(correction.deadline)||correction.work_date<task.window_start||correction.work_date>task.window_end||
  correction.deadline<correction.work_date||task.state!=='needs_changes'||ranges.length||
  task.latest_report?.review_state!=='changes_requested'||task.latest_report.work_date!==correction.work_date))return null
 if(ranges.length&&!['assigned','in_progress'].includes(task.state))return null
 if(w.can_start&&task.state!=='assigned')return null
 const allowed=correction?[{date_min:correction.work_date,date_max:correction.work_date,deadline:correction.deadline}]:ranges
 const mins=allowed.map(r=>r.date_min).sort(),maxs=allowed.map(r=>r.date_max).sort()
 return {...w,date_min:mins[0]??null,date_max:maxs.at(-1)??null,window_empty:allowed.length===0,ranges:allowed}
}
