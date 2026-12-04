// Rev05 B2.2a presentation boundary. ISO Tehran civil dates supplied by the
// server. A single-report window is NOT attendance, daily capacity or credit.
// Never fabricate planned_date or work_date; this module grants no permission.
import {validIsoDay} from './assignmentCapacity.mjs'

export function taskSchedule(task){
 const kind=task?.schedule_kind
 if(kind==='single_report_window'){
  if(task.planned_date!==null||!validIsoDay(task.window_start)||
    !validIsoDay(task.window_end)||task.window_start>task.window_end)return null
  return {kind,start:task.window_start,end:task.window_end}
 }
 // Preserve the deployed legacy reader, whose rows omit schedule_kind.
 if((kind===undefined||kind==='legacy_day')&&validIsoDay(task?.planned_date))
  return {kind:'legacy_day',start:task.planned_date,end:task.planned_date}
 return null
}
export function taskScheduleSortKey(task){
 return taskSchedule(task)?.start||''
}
export function taskScheduleIntersects(task,from='',to=''){
 if((from&&!validIsoDay(from))||(to&&!validIsoDay(to))||
   (from&&to&&from>to))return false
 if(!from&&!to)return true // unfiltered history preserves unknown rows
 const s=taskSchedule(task)
 return Boolean(s&&(!from||s.end>=from)&&(!to||s.start<=to))
}
export function formatTaskSchedule(task,dateLabel=s=>s,unknown='تاریخ برنامه نامشخص'){
 const s=taskSchedule(task)
 if(!s)return unknown
 return s.kind==='legacy_day'?dateLabel(s.start):
  'بازه: '+dateLabel(s.start)+' تا '+dateLabel(s.end)
}
