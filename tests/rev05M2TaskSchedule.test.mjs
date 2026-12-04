import test from 'node:test'
import assert from 'node:assert/strict'
import {taskSchedule,taskScheduleIntersects,formatTaskSchedule} from '../src/lib/taskSchedule.mjs'
import {selectWorkerTaskFocus} from '../src/lib/workerTaskFocus.mjs'
import {selectManagerTasks} from '../src/lib/operationsTaskOverview.mjs'
import {filterWorkerHistory,summarizeWorkerHistory} from '../src/lib/workerHistory.js'
import {managerHistoryProjection,managerHistoryExcelRows} from '../src/lib/managerHistoryExport.mjs'

const windowTask=(id,start,end,extra={})=>({id,worker_id:'w',unit:'library',
 title:id,state:'assigned',estimate_minutes:60,schedule_kind:'single_report_window',
 planned_date:null,window_start:start,window_end:end,...extra})
const dayTask={id:'day',worker_id:'w',unit:'library',state:'assigned',planned_date:'2026-12-02',estimate_minutes:30}

test('known legacy and window contracts preserve dates and inclusive overlap',()=>{
 const t=windowTask('range','2026-12-01','2026-12-05')
 assert.deepEqual(taskSchedule(dayTask),{kind:'legacy_day',start:'2026-12-02',end:'2026-12-02'})
 assert.deepEqual(taskSchedule(t),{kind:'single_report_window',start:'2026-12-01',end:'2026-12-05'})
 assert.equal(taskScheduleIntersects(t,'2026-12-05','2026-12-05'),true)
 assert.equal(taskScheduleIntersects(t,'2026-12-06','2026-12-08'),false)
 assert.equal(taskScheduleIntersects(t,'','2026-12-01'),true)
 assert.equal(taskScheduleIntersects(t,'2026-12-05',''),true)
 assert.equal(t.planned_date,null)
 assert.equal(formatTaskSchedule(t),'بازه: 2026-12-01 تا 2026-12-05')
})
test('malformed, unknown and contradictory schedules never fabricate dates',()=>{
 for(const t of [
  windowTask('a','2026-12-05','2026-12-01'),
  windowTask('b','2026-02-30','2026-03-01'),
  windowTask('c','2026-12-01','2026-12-05',{planned_date:'2026-12-01'}),
  {...dayTask,schedule_kind:'unknown'},
  {...dayTask,planned_date:null}
 ]){
  assert.equal(taskSchedule(t),null)
  assert.equal(taskScheduleIntersects(t,'2026-12-01','2026-12-05'),false)
 }
 assert.equal(taskScheduleIntersects(dayTask,'2026-12-05','2026-12-01'),false)
})
test('future window is upcoming, current window visible, and correction state retained',()=>{
 const active=windowTask('active','2026-12-01','2026-12-05')
 const future=windowTask('future','2026-12-04','2026-12-08')
 const corrected=windowTask('correction','2026-12-01','2026-12-01',{state:'needs_changes'})
 const tasks=[active,dayTask,future,corrected], before=JSON.stringify(tasks)
 assert.deepEqual(selectWorkerTaskFocus(tasks,'2026-12-02','action').map(t=>t.id),['correction','active','day'])
 assert.deepEqual(selectWorkerTaskFocus(tasks,'2026-12-02','upcoming').map(t=>t.id),['future'])
 assert.equal(selectManagerTasks({tasks})[0].id,'future')
 assert.equal(JSON.stringify(tasks),before)
})
test('history uses window overlap only for unreported tasks and actual report date for credit',()=>{
 const empty=windowTask('empty','2026-12-01','2026-12-05')
 const done=windowTask('done','2026-12-01','2026-12-05',{state:'completed'})
 const source={workers:[{id:'w'}],tasks:[empty,done,dayTask],time_entries:[
  {id:'e',task_id:'done',worker_id:'w',work_date:'2026-12-04',review_state:'approved',reported_minutes:60,approved_minutes:60,report_origin:'manager_prior_work'}
 ]}
 const out=filterWorkerHistory(source,{from:'2026-12-01',to:'2026-12-01'})
 assert.deepEqual(out.tasks.map(t=>t.id),['empty'])
 assert.equal(out.time_entries.length,0)
 const p=managerHistoryProjection(out)
 assert.equal(p.records[0].date,'')
 assert.equal(p.records[0].dateText,'بازه: 2026-12-01 تا 2026-12-05')
 assert.equal(p.records[0].approvedMinutes,null)
 const actual=filterWorkerHistory(source,{from:'2026-12-04',to:'2026-12-04'})
 assert.equal(summarizeWorkerHistory(actual).approvedMinutes,60)
 const q=managerHistoryProjection(actual)
 assert.equal(q.summary.approvedMinutes,60)
 assert.equal(q.reportRows[0].date,'2026-12-04')
 assert.match(managerHistoryExcelRows(q)[0].kindLabel,/ثبت مدیر/)
 assert.equal(q.records.filter(r=>r.kind==='report').length,1)
 assert.equal(source.tasks[0].planned_date,null)
})
