/* Isolated Vite test runner: ONLY fake operations APIs.
   This configuration is never used by the public Pages deployment. */
import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import {fileURLToPath} from 'node:url'

const v2=[
 'export const getWorkerTeamCalendar=async({from,to})=>({ok:true,scope:"coworker_summary_only",start_date:from,end_date:to,workers:[{id:"QA-PEER",name:"همکار ساختگی",state:"active",unit:"library"}],weekly_slots:[{worker_id:"QA-PEER",weekday_iso:1,start_minute:480,end_minute:600,valid_from:"2020-01-01",valid_until:null}],exceptions:[],tasks:[]});',
 'export const getLibraryDeskShifts=async()=>({ok:true,shifts:globalThis.__qaDeskShifts||[]});',
 'export const assignLibraryDeskShift=async args=>{if(!globalThis.__qaPermitDesk)throw Error("QA_NO_BOOKING");(globalThis.__qaDeskCalls??=[]).push(args);return {ok:true};};',
 'export const cancelLibraryDeskShift=async args=>{if(!globalThis.__qaPermitDeskCancel)throw Error("QA_NO_CANCELLATION");globalThis.__qaDeskCancels.push(args);globalThis.__qaDeskShifts=globalThis.__qaDeskShifts.map(s=>s.id===args.shiftId?{...s,state:"cancelled"}:s);return {ok:true,state:"cancelled"};};',
 'export const getUnitHourTotals=async()=>({scope:"worker",units:[{unit:"library",name:"کتابخانه",approved_minutes:0,pending_requested_minutes:30,pending_reports:1},{unit:"public_relations",name:"روابط عمومی و رسانه",approved_minutes:50,pending_requested_minutes:0,pending_reports:0},{unit:"research",name:"پژوهش",approved_minutes:55,pending_requested_minutes:45,pending_reports:1}]});',
 'export const getOperationsTermDashboard=async()=>globalThis.__qaTermData||({ok:true,term:null,terms:[],units:[],workers:[],weeks:[],pools:[]});',
 'export const saveOperationsTerm=async()=>{throw Error("BROWSER_TERM_WRITE_FORBIDDEN")};',
 'export const saveOperationsAllocation=async()=>{throw Error("BROWSER_BUDGET_WRITE_FORBIDDEN")};',
 'export const saveOperationsBudgetPool=async a=>{if(!globalThis.__qaAllowTermWrites)throw Error("BROWSER_POOL_WRITE_FORBIDDEN");(globalThis.__qaTermWrites??=[]).push(a);const data=globalThis.__qaTermData;const found=data.pools.find(p=>p.id===a.id);const p={id:a.id||"SYNTHETIC-POOL-"+data.pools.length,label:a.label,units:a.units,allocated_minutes:a.minutes,approved_minutes:0,pending_minutes:0,pending_reports:0,unreported_tasks:0,unreported_estimate_minutes:0,remaining_minutes:a.minutes};if(found)Object.assign(found,p);else data.pools.push(p);return {ok:true,pool_id:p.id};};',
 'export const getMyWorkV2=async()=>{globalThis.__qaV2Reads=(globalThis.__qaV2Reads||0)+1;if(globalThis.__qaWorkerDenied)throw Error("SYNTHETIC_WORK_DENIED");return globalThis.__qaWorkerData;};',
 'export const getMyWorkV4=async()=>{globalThis.__qaV4Reads=(globalThis.__qaV4Reads||0)+1;if(!globalThis.__qaV4Enabled)throw Error("V4_FIXTURE_REQUIRED");return structuredClone(globalThis.__qaWorkerData);};',
 'export const submitWindowReport=async a=>{if(!globalThis.__qaV4Enabled||!globalThis.__qaV4PermitReport)throw Error("V4_FIXTURE_WRITE_FORBIDDEN");globalThis.__qaV4PermitReport=false;globalThis.__qaV4Writes.push(a);const d=globalThis.__qaWorkerData,t=d.tasks.find(t=>t.id===a.taskId);if(!t)throw Error("V4_FIXTURE_TASK");const entry={id:"QA-V4-ENTRY-"+d.time_entries.length,task_id:t.id,worker_id:t.worker_id,review_state:"submitted",report_origin:"worker",reported_minutes:a.minutes,work_date:a.date,worker_note:a.note};t.state="submitted";t.latest_report=entry;t.window_contract={...t.window_contract,can_start:false,fresh_ranges:[],correction:null};d.time_entries.push(entry);return {id:entry.id,status:"submitted",replayed:false};};',
 'export const getMyWorkV3=async()=>{globalThis.__qaV3Reads=(globalThis.__qaV3Reads||0)+1;if(globalThis.__qaWorkerDenied)throw Error("SYNTHETIC_WORK_DENIED");return globalThis.__qaWorkerData;};',
 'export const getMyWorkerProfileV2=async()=>({worker_id:globalThis.__qaCurrentWorker||"SWTB_CHROMIUM_SYNTHETIC_WORKER",name:"دانشجوکار ساختگی",major:"رشته ساختگی",entry_year:"1405",unit:"library"});',
 'export const getMyProfileChangeRequests=async()=>globalThis.__qaProfileRequests;',
 'export const getWorkerStateHistory=async()=>({ok:true,scope:"synthetic",events:[]});',
 'export const setWorkerState=async()=>{globalThis.__qaWriteAttempts++;throw Error("BROWSER_WORKER_STATE_MUTATION_FORBIDDEN")};',
 'export const requestProfileChange=async()=>{globalThis.__qaWriteAttempts++;throw Error("BROWSER_SMOKE_WRITE_FORBIDDEN")};',
 ...['getAdminWorkV2','reviewProfileChange','assignGroupTask'].map(name=>
  `export const ${name}=async()=>{throw Error("BROWSER_SMOKE_API_DENIED")};`),
].join('\n')
const legacy=[
 'export const getMyWork=async()=>globalThis.__qaWorkerData;',
 ...['setWeeklyDay','setDateException','assignWorkerTask','startMyTask','submitMyTime',
     'reviewWorkerTime','getAdminWork'].map(name=>
  `export const ${name}=async()=>{globalThis.__qaWriteAttempts++;throw Error("BROWSER_SMOKE_WRITE_FORBIDDEN")};`),
].join('\n')
const isolates={
 name:'swtb7-no-backend-ever',
 enforce:'pre',
 resolveId(source,importer){
  const from=(importer||'').split('?')[0].replaceAll('\\','/')
  if(/\/src\/components\/(?:WorkPoolWorkerPanel|UnifiedWorkWorkerPanel|DeskWorkPoolWorkerSection)\.jsx$/.test(from)&&source==='../lib/operationsV2')
   return fileURLToPath(new URL('./swtb21-worker-pool-api.mjs',import.meta.url))
  if(from.endsWith('/src/OperationsWorkspace.jsx')){
   if(source==='./lib/operationsV2')return '\0swtb7-fake-v2'
   if(source==='./lib/operations')return '\0swtb7-fake-legacy'
  }
  if((from.endsWith('/src/components/TermBudgetPanel.jsx')||from.endsWith('/src/components/BudgetPoolEditor.jsx')||from.endsWith('/src/components/TermStatusDialog.jsx'))&&source==='../lib/operationsV2')
    return '\0swtb7-fake-v2'
  if(from.endsWith('/src/components/TaskAssignmentEditor.jsx')){
   if(source==='../lib/operationsV2')return '\0swtb7-fake-v2'
   if(source==='../lib/operations')return '\0swtb7-fake-legacy'
  }
 },
 load(id){
  if(id==='\0swtb7-fake-v2')return v2
  if(id==='\0swtb7-fake-legacy')return legacy
 }
}
export default defineConfig({
 base:'/',plugins:[isolates,react()],
 server:{host:'127.0.0.1',port:4177,strictPort:true},
 logLevel:'warn',
})
