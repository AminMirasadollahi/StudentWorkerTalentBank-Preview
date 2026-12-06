import test,{before,after} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {act,createElement,useState} from 'react'
import {createServer} from 'vite'
import {readFileSync} from 'node:fs'

const day=()=>{
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{
  timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit',
 }).formatToParts(new Date()).map(x=>[x.type,x.value]))
 return `${p.year}-${p.month}-${p.day}`
}
const worker='FAKE-WORKER-NOT-REAL'
const fixture=()=>({
 tasks:[{id:'FAKE-TASK',worker_id:worker,title:'کار نمونه دانشجوکار',
  planned_date:day(),state:'assigned',estimate_minutes:60,
  instructions:'توضیح ساختگی',created_at:'2026-10-13T08:00:00Z'}],
 weekly_slots:[],exceptions:[],time_entries:[],
})
const plugin={
 name:'worker-focus-ui-fully-isolated',
 enforce:'pre',
 resolveId(source,importer){
    if(importer?.endsWith('/src/OperationsWorkspace.jsx')&&source==='./components/WorkPoolWorkerPanel')return '\0qa-pool-no-network'
    if((importer?.endsWith('/src/OperationsWorkspace.jsx')&&source==='./lib/operationsV2')
      ||(importer?.endsWith('/src/components/TaskAssignmentEditor.jsx')&&source==='../lib/operationsV2')
      ||(importer?.endsWith('/src/components/TermBudgetPanel.jsx')&&source==='../lib/operationsV2')
      ||(importer?.endsWith('/src/components/BudgetPoolEditor.jsx')&&source==='../lib/operationsV2')
      ||(importer?.endsWith('/src/components/TermStatusDialog.jsx')&&source==='../lib/operationsV2'))
      return '\0qa-v2-no-network'
    if(importer?.endsWith('/src/components/TaskAssignmentEditor.jsx')&&source==='../lib/operations')
      return '\0qa-worker-no-network'
    if(importer?.endsWith('/src/components/WorkerTeamCalendar.jsx')
      &&source==='../lib/operationsV2')
      return '\0qa-v2-no-network'
    
  if(importer?.endsWith('/src/OperationsWorkspace.jsx')&&source==='./lib/operations')
   return '\0qa-worker-no-network'
 },
 load(id){
    if(id==='\0qa-pool-no-network')return `import React,{useEffect} from 'react';export default function Pool({workerId,active,authorized,onClaimed}){useEffect(()=>{globalThis.__qaPoolMounts=(globalThis.__qaPoolMounts||0)+1},[]);if(!authorized)return null;return React.createElement('div',{'data-testid':'synthetic-pool','data-active':String(active)},React.createElement('button',{'data-testid':'synthetic-confirmed-receipt',onClick:()=>void onClaimed(globalThis.__qaReceiptTaskId)},'Synthetic receipt'));}`
    if(id==='\0qa-v2-no-network')return [
      'export const getOperationsTermDashboard=async()=>({ok:true,term:null,terms:[],units:[],workers:[],weeks:[],pools:[]});',
      'export const saveOperationsTerm=async()=>{throw Error("QA_TERM_WRITE_DENIED")};',
      'export const saveOperationsAllocation=async()=>{throw Error("QA_ALLOCATION_WRITE_DENIED")};',
      'export const saveOperationsBudgetPool=async()=>{throw Error("QA_POOL_WRITES_FORBIDDEN")};',
      'export const getLibraryDeskShifts=async()=>({ok:true,shifts:globalThis.__qaDeskShifts||[]});',
      'export const assignLibraryDeskShift=async args=>{if(!globalThis.__qaPermitDesk)throw Error("QA_NO_BOOKING");(globalThis.__qaDeskCalls??=[]).push(args);return {ok:true};};',
      'export const cancelLibraryDeskShift=async()=>{throw Error("QA_NO_CANCELLATION")};',
      'export const getUnitHourTotals=async()=>({scope:"worker",units:[{unit:"library",name:"کتابخانه",approved_minutes:55,pending_requested_minutes:0,pending_reports:0}]});',
      'export const getAdminWorkV2=async()=>globalThis.__workerFocusFixture;',
      'export const getWorkerTeamCalendar=async({from,to})=>{',
      'globalThis.__qaPeerCalls.push({from,to});',
      'if(globalThis.__qaPeerReject)throw Error("FAKE_SCOPE_DENIED");',
      'return {ok:true,scope:"coworker_summary_only",start_date:from,end_date:to,',
      'workers:[{id:"FAKE-WORKER-NOT-REAL",name:"خود من",state:"active"},',
      '{id:"FAKE-PEER-A",name:"همکار غیرواقعی",state:"active",email:"PRIVATE_PEER_EMAIL"}],',
      'weekly_slots:Array.from({length:7},(_,i)=>({worker_id:"FAKE-PEER-A",',
      'weekday_iso:i+1,start_minute:480,end_minute:600,valid_from:"2025-01-01",valid_until:null})),',
      'exceptions:[],tasks:[]};};',
      'export const getMyWorkV2=async()=>{if(globalThis.__workerWorkPlan?.length)return await globalThis.__workerWorkPlan.shift()();if(globalThis.__workerReadDenied)throw Error("worker_access_denied");return globalThis.__workerFocusFixture;};',
      'export const getMyWorkerProfileV2=async()=>{if(globalThis.__qaProfileReadDenied)throw Error("worker_access_denied");return {worker_id:globalThis.__qaProfileWorkerId||"FAKE-WORKER-NOT-REAL",name:globalThis.__qaProfileName||"نمونه غیرواقعی",major:"پژوهش",entry_year:"1405",unit:"library"};};',
      'export const getMyProfileChangeRequests=async()=>{if(globalThis.__qaProfileHistoryDenied)throw Error("worker_access_denied");return globalThis.__profileChangeRequests;};',
      'export const requestProfileChange=async args=>{globalThis.__profileChangeCalls.push(args);if(globalThis.__qaProfileRequestError)throw Error("synthetic request failure");const id="FAKE-REQUEST-"+globalThis.__profileChangeCalls.length;if(!globalThis.__qaProfileQueueStale)globalThis.__profileChangeRequests.push({id,field_code:args.field,proposed_value:args.value,review_state:"pending"});if(globalThis.__qaProfileReadDeniedAfterSubmit)globalThis.__qaProfileHistoryDenied=true;return {ok:true,request_id:id};};',
      ...['reviewProfileChange','assignGroupTask'].map(name=>
       `export const ${name}=async()=>{throw Error("QA_NO_REAL_BACKEND")};`),
    ].join('\n')
    
  if(id==='\0qa-worker-no-network')return [
    'export const getMyWork=async()=>globalThis.__workerFocusFixture;',
    'export const setWeeklyDay=async(...args)=>{globalThis.__workerFocusCalls.push(args);};',
    'export const setDateException=async(...args)=>{globalThis.__workerExceptionCalls.push(args);};',
    'export const submitMyTime=async args=>{if(!globalThis.__qaAllowWorkerSubmit)throw Error("QA_WRITES_DENIED");globalThis.__qaSubmitCalls.push(args);if(globalThis.__qaSubmitFailCount>0){globalThis.__qaSubmitFailCount--;throw Error("synthetic_submit_failed")}if(globalThis.__qaDenyReadAfterSubmission)globalThis.__workerReadDenied=true;return {ok:true};};',
    'export const startMyTask=async id=>{if(!globalThis.__qaAllowWorkerSubmit)throw Error("QA_WRITES_DENIED");globalThis.__qaStartCalls.push(id);return {ok:true};};',
    ...['getAdminWork','assignWorkerTask','reviewWorkerTime'].map(name=>
      `export const ${name}=async()=>{throw Error("QA_WRITES_DENIED")};`),
  ].join('\n')
 },
}
let dom,server,createRoot,WorkerOperations
before(async()=>{
 dom=new JSDOM('<!doctype html><html lang="fa"><body></body></html>',{
  url:'http://example.invalid/qa',pretendToBeVisual:true,
 })
 globalThis.window=dom.window
 globalThis.document=dom.window.document
 globalThis.HTMLElement=dom.window.HTMLElement
 globalThis.requestAnimationFrame=dom.window.requestAnimationFrame.bind(dom.window)
 globalThis.cancelAnimationFrame=dom.window.cancelAnimationFrame.bind(dom.window)
 globalThis.IS_REACT_ACT_ENVIRONMENT=true
 globalThis.__workerFocusFixture=fixture()
 globalThis.__workerFocusCalls=[]
 globalThis.__workerExceptionCalls=[]
 globalThis.__qaPeerCalls=[]
 globalThis.__qaPeerReject=false
 globalThis.__profileChangeCalls=[]
 globalThis.__profileChangeRequests=[]
 globalThis.__workerReadDenied=false
 globalThis.__workerWorkPlan=[]
 globalThis.__qaAllowWorkerSubmit=false
 globalThis.__qaSubmitFailCount=0
 globalThis.__qaSubmitCalls=[]
 globalThis.__qaStartCalls=[]
 globalThis.__qaDenyReadAfterSubmission=false
 globalThis.__qaProfileReadDenied=false
 globalThis.__qaProfileWorkerId=worker
 globalThis.__qaProfileName='نمونه غیرواقعی'
 globalThis.__qaProfileHistoryDenied=false
 globalThis.__qaProfileQueueStale=false
 globalThis.__qaProfileRequestError=false
 globalThis.__qaProfileReadDeniedAfterSubmit=false
 ;({createRoot}=await import('react-dom/client'))
 server=await createServer({plugins:[plugin],server:{middlewareMode:true},
  appType:'custom',logLevel:'error'})
 ;({WorkerOperations}=await server.ssrLoadModule('/src/OperationsWorkspace.jsx'))
})
after(async()=>{
 await server?.close()
 dom?.window.close()
 for(const p of ['window','document','HTMLElement','requestAnimationFrame','cancelAnimationFrame','IS_REACT_ACT_ENVIRONMENT',
  '__workerFocusFixture','__workerFocusCalls','__workerExceptionCalls',
  '__qaPeerCalls','__qaPeerReject','__profileChangeCalls','__profileChangeRequests','__workerReadDenied',
  '__workerWorkPlan','__qaAllowWorkerSubmit','__qaSubmitFailCount',
  '__qaSubmitCalls','__qaStartCalls','__qaDenyReadAfterSubmission',
  '__qaProfileReadDenied','__qaProfileWorkerId','__qaProfileName',
  '__qaProfileHistoryDenied','__qaProfileQueueStale',
  '__qaProfileRequestError','__qaProfileReadDeniedAfterSubmit'])delete globalThis[p]
})
function Harness(){
 const [nav,setNav]=useState({section:'tasks',taskRange:'today'})
 const [visible,setVisible]=useState(true)
 return createElement('div',{},[
  createElement('button',{key:'toggle','data-testid':'resume',onClick:()=>setVisible(x=>!x)},'recheck'),
  visible?createElement(WorkerOperations,{key:'worker',profile:{worker_id:worker},
   navigation:nav,setNavigation:setNav}):null,
 ])
}
async function setup(HarnessComponent=Harness){
 const host=document.createElement('div')
 document.body.append(host)
 const root=createRoot(host)
 await act(async()=>root.render(createElement(HarnessComponent)))
 const click=async(selector)=>{
  const button=host.querySelector(selector)
  assert.ok(button,`missing ${selector}`)
  await act(async()=>button.dispatchEvent(new window.MouseEvent('click',{bubbles:true})))
 }
 const clickText=async(label)=>{
  const button=Array.from(host.querySelectorAll('button')).find(x=>x.textContent.trim()===label)
  assert.ok(button,`missing button ${label}`)
  await act(async()=>button.dispatchEvent(new window.MouseEvent('click',{bubbles:true})))
 }
 const dispose=async()=>{await act(async()=>root.unmount());host.remove()}
 return {host,click,clickText,dispose}
}

function IdentityHarness(){
 const [nav,setNav]=useState({section:'tasks',taskRange:'today'})
 const [revision,setRevision]=useState(0)
 return createElement('div',{},[
  createElement('button',{key:'refresh','data-testid':'profile-refresh',
   onClick:()=>setRevision(v=>v+1)},'refresh synthetic worker'),
  createElement(WorkerOperations,{key:'worker',profile:{worker_id:worker},
   workerName:'دانشجوکار آزمایشی QA',
   navigation:nav,setNavigation:setNav,refreshRevision:revision,
   onRefresh:()=>setRevision(v=>v+1)}),
 ])
}
test('approved self-profile name reaches sidebar, avatar and title without new login',async()=>{
 globalThis.__qaProfileName='دانشجوکار آزمایشی QA'
 const ui=await setup(IdentityHarness)
 const label=()=>ui.host.querySelector('.ow-b3-worker strong')?.textContent
 try{
  assert.equal(label(),'دانشجوکار آزمایشی QA')
  // An administrator approved a replacement between two authorized reads.
  globalThis.__qaProfileName='کتابدار'
  await ui.clickText('حساب من')
  assert.equal(label(),'کتابدار')
  assert.equal(ui.host.querySelector('.ow-b3-worker').title,'کتابدار')
  assert.equal(ui.host.querySelector('.ow-b3-worker__avatar').textContent,'ک')
  await ui.clickText('کارهای من')
  assert.equal(label(),'کتابدار','new display name survives section navigation')
  globalThis.__qaProfileName='کتابدار ارشد'
  await ui.click('[data-testid="profile-refresh"]')
  assert.equal(label(),'کتابدار ارشد','explicit refresh retrieves current authorized name')
 }finally{globalThis.__qaProfileName='نمونه غیرواقعی';await ui.dispose()}
})
test('foreign self-profile response cannot replace the signed-in worker sidebar identity',async()=>{
 globalThis.__qaProfileWorkerId='FAKE-OTHER-ACCOUNT'
 globalThis.__qaProfileName='OTHER_PRIVATE_PROFILE_NAME'
 const ui=await setup(IdentityHarness)
 try{
  const footer=ui.host.querySelector('.ow-b3-worker')
  assert.equal(footer.querySelector('strong').textContent,'دانشجوکار آزمایشی QA')
  assert.doesNotMatch(ui.host.textContent,/OTHER_PRIVATE_PROFILE_NAME/)
  await ui.clickText('حساب من')
  assert.match(ui.host.textContent,/مشخصات شخصی در دسترس نیستند/)
  assert.doesNotMatch(ui.host.textContent,/OTHER_PRIVATE_PROFILE_NAME/)
 }finally{
  globalThis.__qaProfileWorkerId=worker
  globalThis.__qaProfileName='نمونه غیرواقعی'
  await ui.dispose()
 }
})
test('one worker tasks tab, range choices and safely preserved selection after unmount/resume',async()=>{
 const ui=await setup()
 try{
  assert.deepEqual([...ui.host.querySelectorAll('.ow-tabs button')].map(b=>b.textContent.trim()),
    ['کارهای من','زمان حضور','سوابق گزارش‌ها','حساب من'])
  assert.ok(ui.host.querySelector('.ow-range-switch'))
  assert.equal(ui.host.querySelector('.ow-worker-date-disclosure').open,false)
  assert.equal(ui.host.querySelectorAll('[data-swtb-guide="nav-workPool"]').length,1)
  assert.equal(ui.host.querySelectorAll('.ow-worker-tasks .ow-item').length,1)
  const reports=ui.host.querySelector('.ow-worker-action-detail')
  assert.ok(reports)
  assert.equal(reports.open,false)
  await ui.clickText('این هفته')
  assert.equal(ui.host.querySelector('[aria-pressed="true"]').textContent,'این هفته')
  await ui.click('[data-testid="resume"]')
  assert.equal(ui.host.querySelector('.ow-workspace'),null)
  await ui.click('[data-testid="resume"]')
  assert.equal(ui.host.querySelector('[aria-pressed="true"]').textContent,'این هفته')
  assert.deepEqual([...ui.host.querySelectorAll('.ow-tabs button')].map(b=>b.textContent.trim()),
    ['کارهای من','زمان حضور','سوابق گزارش‌ها','حساب من'])
 }finally{await ui.dispose()}
})
test('unified presence defaults to self only and overlays role-scoped peer hours on demand',async()=>{
 globalThis.__qaPeerCalls=[]
 globalThis.__qaPeerReject=false
 const ui=await setup()
 try{
  await ui.clickText('زمان حضور')
  assert.equal(ui.host.querySelectorAll('.ow-week-row').length,7)
  assert.equal(ui.host.querySelectorAll('.ow-week-slot').length,28)
  assert.ok(ui.host.querySelector('.ow-month-grid'))
  assert.equal(ui.host.querySelector('.ow-worker-presence-view-switch'),null)
  const toggle=ui.host.querySelector('.ow-worker-unified-toggle input')
  assert.ok(toggle&&!toggle.checked)
  assert.equal(globalThis.__qaPeerCalls.length,0,'OFF must never request peer data')
  assert.equal(ui.host.querySelector('.ow-unified-peer-ruler'),null)
  await act(async()=>{toggle.click();await Promise.resolve();await Promise.resolve()})
  assert.equal(toggle.checked,true)
  assert.ok(globalThis.__qaPeerCalls.length>0)
  const bars=ui.host.querySelectorAll('.ow-unified-peer-bar')
  assert.ok(bars.length>0)
  assert.match(bars[0].getAttribute('aria-label'),/همکار غیرواقعی، 08:00 تا 10:00/)
  assert.ok(ui.host.querySelector('.ow-unified-peer-ruler'))
  assert.ok(ui.host.querySelector('.ow-unified-peer-month-count'))
  assert.doesNotMatch(ui.host.textContent,/PRIVATE_PEER_EMAIL|خود من/)
  assert.equal(ui.host.querySelectorAll('.ow-week-slot').length,28)
  await act(async()=>bars[0].click())
  assert.ok(ui.host.querySelector('.ow-unified-peer-detail'))
  assert.match(ui.host.querySelector('.ow-unified-peer-detail').textContent,/همکار غیرواقعی/)
  await act(async()=>toggle.click())
  assert.equal(toggle.checked,false)
  assert.equal(ui.host.querySelector('.ow-unified-peer-detail'),null)
  assert.equal(ui.host.querySelector('.ow-unified-peer-ruler'),null)
  assert.doesNotMatch(ui.host.textContent,/همکار غیرواقعی/)
  const count=globalThis.__qaPeerCalls.length
  await ui.click('button[aria-label="ویرایش برنامه شنبه نوبت 1"]')
  assert.equal(globalThis.__qaPeerCalls.length,count)
 }finally{await ui.dispose()}
})
test('peer authorization failure keeps independent personal schedule editable',async()=>{
 globalThis.__qaPeerCalls=[]
 globalThis.__qaPeerReject=true
 const ui=await setup()
 try{
  await ui.clickText('زمان حضور')
  const toggle=ui.host.querySelector('.ow-worker-unified-toggle input')
  await act(async()=>{toggle.click();await Promise.resolve();await Promise.resolve()})
  assert.match(ui.host.textContent,/برنامه همکاران در دسترس نیست/)
  assert.equal(ui.host.querySelector('.ow-unified-peer-bar'),null)
  assert.equal(ui.host.querySelectorAll('.ow-week-slot').length,28)
  await ui.click('button[aria-label="ویرایش برنامه شنبه نوبت 1"]')
  assert.ok(ui.host.querySelector('.ow-slot-editor'))
 }finally{globalThis.__qaPeerReject=false;await ui.dispose()}
})
test('seven weekday rows render four independent slots and safe per-day single RPC request',async()=>{
 const ui=await setup()
 try{
  await ui.clickText('زمان حضور')
  assert.equal(ui.host.querySelectorAll('.ow-week-row').length,7)
  assert.equal(ui.host.querySelectorAll('.ow-week-slot').length,28)
  assert.equal(ui.host.querySelectorAll('.ow-slot-editor').length,0)
  assert.ok(ui.host.querySelector('.ow-month-grid'),'real monthly view is integrated into presence hub')
  await ui.click('button[aria-label="ویرایش برنامه شنبه نوبت 1"]')
  assert.equal(ui.host.querySelectorAll('.ow-slot-editor').length,1)
  assert.equal(ui.host.querySelectorAll('.ow-week-day-form').length,0)
  await ui.click('button[aria-label="ذخیره همین روز"]')
  assert.equal(globalThis.__workerFocusCalls.length,1)
  const [who,weekday,slots,effective]=globalThis.__workerFocusCalls[0]
  assert.equal(who,worker)
  assert.equal(weekday,6)
  assert.deepEqual(slots,[{start:480,end:540}])
  assert.match(effective,/^\d{4}-\d{2}-\d{2}$/)
 }finally{await ui.dispose()}
})
test('weekly presence uses keyboard-accessible hour/minute dropdowns without rounding precise minutes',async()=>{
 const ui=await setup()
 globalThis.__workerFocusCalls=[]
 const choose=async(label,value)=>{
  const picker=ui.host.querySelector(`select[aria-label="${label}"]`)
  assert.ok(picker,`missing ${label}`)
  await act(async()=>{
   picker.value=value
   picker.dispatchEvent(new window.Event('change',{bubbles:true}))
  })
 }
 try{
  await ui.clickText('زمان حضور')
  assert.equal(ui.host.querySelectorAll('.ow-slot-editor').length,0,
   'time editor must stay progressively disclosed until a slot is chosen')
  await ui.click('button[aria-label="ویرایش برنامه شنبه نوبت 1"]')
  const form=ui.host.querySelector('form.ow-slot-editor')
  assert.ok(form.getAttribute('aria-label'))
  assert.equal(form.querySelector('.ow-slot-editor__heading'),null,'redundant visible heading removed')
  assert.ok(form,'one day-level time editor follows the selected weekly row')
  assert.ok(form.previousElementSibling.classList.contains('ow-week-row'))
  assert.equal(form.querySelectorAll('select').length,4,'hour and minute for both endpoints')
  assert.equal(form.querySelector('select[aria-label="ساعت شروع"]').value,'08')
  assert.equal(form.querySelector('select[aria-label="دقیقه شروع"]').value,'00')
  await choose('ساعت شروع','11')
  await choose('دقیقه شروع','17')
  assert.equal(ui.host.querySelector('button[aria-label="ذخیره همین روز"]').disabled,true,
   'start after end must not submit')
  await choose('ساعت پایان','12')
  await choose('دقیقه پایان','43')
  assert.equal(ui.host.querySelector('button[aria-label="ذخیره همین روز"]').disabled,false)
  await ui.click('button[aria-label="ذخیره همین روز"]')
  assert.equal(globalThis.__workerFocusCalls.length,1,'exactly one existing RPC write')
  assert.deepEqual(globalThis.__workerFocusCalls[0][2],[{start:677,end:763}])
  assert.equal(ui.host.querySelector('.ow-slot-editor'),null)
 }finally{globalThis.__workerFocusCalls=[];await ui.dispose()}
})
test('weekly existing odd-minute interval survives editing; 24:00 only allowed at the end',async()=>{
 const previous=globalThis.__workerFocusFixture
 globalThis.__workerFocusFixture={...fixture(),weekly_slots:[{
  weekday_iso:6,start_minute:497,end_minute:573,valid_from:'2026-10-01',valid_until:null,
 }]}
 globalThis.__workerFocusCalls=[]
 const ui=await setup()
 try{
  await ui.clickText('زمان حضور')
  assert.match(ui.host.querySelector('button[aria-label="ویرایش برنامه شنبه نوبت 1"]').textContent,/08:17.*09:33/)
  await ui.click('button[aria-label="ویرایش برنامه شنبه نوبت 1"]')
  const value=label=>ui.host.querySelector(`select[aria-label="${label}"]`)?.value
  assert.equal(value('دقیقه شروع'),'17')
  assert.equal(value('دقیقه پایان'),'33')
  assert.equal(ui.host.querySelectorAll('select[aria-label="ساعت شروع"] option[value="24"]').length,0)
  const endHour=ui.host.querySelector('select[aria-label="ساعت پایان"]')
  await act(async()=>{
    endHour.value='24'
    endHour.dispatchEvent(new window.Event('change',{bubbles:true}))
  })
  assert.equal(value('دقیقه پایان'),'00')
  assert.equal(ui.host.querySelector('select[aria-label="دقیقه پایان"]').disabled,true)
  await ui.click('button[aria-label="ذخیره همین روز"]')
  assert.equal(globalThis.__workerFocusCalls.length,1)
  assert.deepEqual(globalThis.__workerFocusCalls[0][2],[{start:497,end:1440}])
 }finally{
  globalThis.__workerFocusFixture=previous
  globalThis.__workerFocusCalls=[]
  await ui.dispose()
 }
})
test('worker exposes This Month and personal profile without permanent password controls',async()=>{
 const ui=await setup()
 try{
  await ui.clickText('این هفته')
  assert.ok(ui.host.querySelector('.ow-range-switch'))
  await ui.clickText('این ماه')
  assert.equal(ui.host.querySelector('[aria-pressed="true"]').textContent,'این ماه')
  await ui.clickText('حساب من')
  assert.ok(ui.host.querySelector('.ow-self-profile'))
  assert.ok(ui.host.textContent.includes('سوابق گزارش‌ها'))
  assert.deepEqual([...ui.host.querySelectorAll('.ow-tabs button')].map(b=>b.textContent.trim()),
    ['کارهای من','زمان حضور','سوابق گزارش‌ها','حساب من'])
 }finally{await ui.dispose()}
})
test('monthly presence highlights Tehran today without opening or editing a day',async()=>{
 const writesBefore=globalThis.__workerExceptionCalls.length
 const ui=await setup()
 try{
  await ui.clickText('زمان حضور')
  const todayCell=ui.host.querySelector('.ow-month-grid .ow-month-day.is-today')
  assert.ok(todayCell,'Tehran today is in the current Persian month')
  assert.ok(todayCell.classList.contains('is-selected'),'today must be selected visually by default')
  assert.equal(todayCell.getAttribute('aria-pressed'),'true')
  const dialog=ui.host.querySelector('dialog.ow-presence-date-dialog')
  assert.ok(dialog)
  assert.equal(dialog.open,false,'initial default selection must not open a write form')
  assert.equal(dialog.querySelector('.ow-exception-inline'),null)
  await ui.clickText('ماه قبل')
  assert.equal(ui.host.querySelector('.ow-month-day.is-selected'),null,
   'out-of-month previous selection must not be falsely highlighted')
  await ui.click('button[aria-label="بازگشت به ماه جاری"]')
  const restored=ui.host.querySelector('.ow-month-grid .ow-month-day.is-today')
  assert.ok(restored?.classList.contains('is-selected'),'Today restores the visual default')
  assert.equal(restored.getAttribute('aria-pressed'),'true')
  assert.equal(dialog.open,false,'month navigation must not open the write form')
  await ui.click('.ow-month-grid .ow-month-day.is-today')
  assert.ok(dialog.querySelector('.ow-exception-inline'),'deliberate click opens details')
  await ui.click('.ow-presence-date-dialog__head button')
  assert.equal(dialog.querySelector('.ow-exception-inline'),null)
  assert.ok(ui.host.querySelector('.ow-month-grid .ow-month-day.is-today.is-selected'),
   'closing details does not discard the selected visual day')
  assert.equal(globalThis.__workerExceptionCalls.length,writesBefore,
   'selection and navigation never write a real presence exception')
 }finally{await ui.dispose()}
})

test('month view edits one dated exception through injected fake RPC only',async()=>{
 const ui=await setup()
 const previousWeeklyCalls=globalThis.__workerFocusCalls.length
 try{
  await ui.clickText('زمان حضور')
  assert.ok(ui.host.querySelector('.ow-month-grid'))
  await ui.click('.ow-month-day.is-today')
  assert.ok(ui.host.querySelector('.ow-exception-inline'))
  await ui.click('.ow-exception-kind label:last-child input')
  await ui.clickText('ذخیره استثنای این تاریخ')
  assert.equal(globalThis.__workerExceptionCalls.length,1)
  const [who,date,kind,windows]=globalThis.__workerExceptionCalls[0]
  assert.equal(who,worker)
  assert.match(date,/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/)
  assert.equal(kind,'unavailable')
  assert.deepEqual(windows,[])
  assert.equal(globalThis.__workerFocusCalls.length,previousWeeklyCalls,
    'date exception must not accidentally invoke weekly schedule writes')
 }finally{await ui.dispose()}
})
test('overdue unfinished task remains actionable when Today is selected',async()=>{
 const old='2026-08-10'
 const extra={id:'FAKE-OVERDUE',worker_id:worker,title:'کار قدیمی ناتمام و نیازمند گزارش',
  planned_date:old,state:'needs_changes',estimate_minutes:60}
 globalThis.__workerFocusFixture=fixture()
 globalThis.__workerFocusFixture.tasks.push(extra)
 const ui=await setup()
 try{
  assert.match(ui.host.textContent,/کار قدیمی ناتمام و نیازمند گزارش/)
  const card=Array.from(ui.host.querySelectorAll('.ow-worker-tasks .ow-item'))
    .find(x=>x.textContent.includes('کار قدیمی ناتمام'))
  assert.ok(card)
  assert.match(card.textContent,/اصلاح و ارسال گزارش/)
 }finally{
  await ui.dispose()
  globalThis.__workerFocusFixture=fixture()
 }
})
test('personal profile change only queues a synthetic manager-reviewed proposal',async()=>{
 const ui=await setup()
 try{
  await ui.clickText('حساب من')
  assert.match(ui.host.textContent,/رشته تحصیلی/)
  assert.match(ui.host.textContent,/پژوهش/)
  const open=ui.host.querySelector('.ow-profile-change-trigger')
  assert.ok(open)
  await act(async()=>open.dispatchEvent(new window.MouseEvent('click',{bubbles:true,cancelable:true})))
  assert.ok(ui.host.querySelector('.ow-profile-change-form'))
  const fields=ui.host.querySelectorAll('.ow-profile-change-form input,.ow-profile-change-form textarea')
  assert.equal(fields.length,2)
  const setText=async(el,value)=>{
   const setter=Object.getOwnPropertyDescriptor(el.tagName==='TEXTAREA'?
     window.HTMLTextAreaElement.prototype:window.HTMLInputElement.prototype,'value').set
   await act(async()=>{setter.call(el,value);el.dispatchEvent(new window.Event('input',{bubbles:true}))})
  }
  await setText(fields[0],'رشته آموزشی آزمایشی')
  await setText(fields[1],'درخواست اصلاح اطلاعات ثبت‌شده به صورت آزمایشی')
  const form=ui.host.querySelector('.ow-profile-change-form')
  await act(async()=>form.dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true})))
  assert.equal(globalThis.__profileChangeCalls.length,1)
  assert.equal(globalThis.__profileChangeCalls[0].field,'major')
  assert.match(ui.host.textContent,/برای رسیدگی مدیر/)
  assert.match(ui.host.textContent,/پژوهش/,'approved value must not be silently replaced')
 }finally{await ui.dispose()}
})
test('sources preserve fail-closed auth and critical applicant/protected operational wiring',()=>{
 const app=readFileSync('src/OpsApp.jsx','utf8')
 const ops=readFileSync('src/OperationsWorkspace.jsx','utf8')
 assert.match(app,/setWorkerNavigation\(initialWorkerNavigation\)/)
 assert.match(app,/watchOperationsResume/)
 assert.doesNotMatch(app,/hidden=\{recheckingAccess\}/)
 assert.match(app,/ops-recheck-curtain/)
 assert.match(app,/inert=\{recheckingAccess\}/)
 assert.match(app,/aria-hidden=\{recheckingAccess/)
 assert.match(app,/ops-recheck-frozen/)
 const modalCss=readFileSync('src/ops.css','utf8')
 assert.match(modalCss,/\.ops-recheck-frozen dialog/)
 assert.match(modalCss,/display: none !important/)
 assert.match(app,/navigation=\{workerNavigation\}/)
 assert.match(app,/setSettingsOpen/)
 assert.match(app,/ops-account-settings-panel/)
 assert.doesNotMatch(ops,/WorkerLifecycleControls|VITE_WORKER_LIFECYCLE_ADMIN_ENABLED|ops_set_worker_state/)
 const css=readFileSync('src/operations-workspace.css','utf8')
 assert.match(css,/\.ow-worker-tasks,.ow-worker-history/)
 assert.match(css,/@media\(max-width:600px\)/)
})


test('worker loses stale task data after a failed read and can retry without changing tab selection',async()=>{
 globalThis.__workerReadDenied=false
 const ui=await setup()
 try{
  assert.match(ui.host.textContent,/کار نمونه دانشجوکار/)
  await ui.clickText('زمان حضور')
  await ui.click('button[aria-label="ویرایش برنامه شنبه نوبت 1"]')
  globalThis.__workerReadDenied=true
  await ui.click('button[aria-label="ذخیره همین روز"]')
  assert.ok(ui.host.querySelector('.ow-access-recheck'),'restricted fallback should replace the work UI')
  assert.doesNotMatch(ui.host.textContent,/کار نمونه دانشجوکار/)
  assert.equal(ui.host.querySelector('.ow-week-row'),null)
  globalThis.__workerReadDenied=false
  await ui.clickText('تلاش مجدد برای دریافت اطلاعات')
  assert.equal(ui.host.querySelector('.ow-access-recheck'),null)
  assert.ok(ui.host.querySelector('.ow-week-row'),'selected schedule tab persists after retry')
 }finally{
  globalThis.__workerReadDenied=false
  await ui.dispose()
 }
})

test('an older successful work fetch cannot override a newer denied refresh',async()=>{
 let resolveOld
 globalThis.__workerReadDenied=false
 globalThis.__workerWorkPlan=[
  ()=>new Promise(resolve=>{resolveOld=resolve}),
  ()=>Promise.reject(Error('worker_access_denied')),
 ]
 const ui=await setup()
 try{
  assert.equal(typeof resolveOld,'function','first read is suspended')
  await ui.clickText('زمان حضور')
  await ui.click('button[aria-label="ویرایش برنامه شنبه نوبت 1"]')
  await ui.click('button[aria-label="ذخیره همین روز"]')
  assert.ok(ui.host.querySelector('.ow-access-recheck'),'newer denied read must hide worker data')
  await act(async()=>{resolveOld(fixture())})
  assert.ok(ui.host.querySelector('.ow-access-recheck'),
    'late old success must not re-expose stale work after a newer authorization failure')
  assert.doesNotMatch(ui.host.textContent,/کار نمونه دانشجوکار/)
  await ui.clickText('تلاش مجدد برای دریافت اطلاعات')
  assert.equal(ui.host.querySelector('.ow-access-recheck'),null)
  assert.ok(ui.host.querySelector('.ow-week-row'),'selected schedule section remains after retry')
 }finally{
  globalThis.__workerReadDenied=false
  globalThis.__workerWorkPlan=[]
  if(resolveOld)resolveOld(fixture())
  await ui.dispose()
 }
})

async function submitSyntheticWorkerReport(ui){
 const form=ui.host.querySelector('.ow-worker-action-detail form')
 assert.ok(form)
 assert.equal(form.querySelector('.ow-checkbox input:not(.ow-extra-toggle input)'),null,
   'ordinary report has no redundant completion attestation')
 const submit=form.querySelector('button[type="submit"]')
 assert.ok(submit && !submit.disabled,'the explicit send action is available without Start')
 await act(async()=>submit.click())
}
test('acknowledged worker report cannot be double submitted while task snapshot is stale',async()=>{
 globalThis.__qaAllowWorkerSubmit=true
 globalThis.__qaSubmitCalls=[]
 globalThis.__qaSubmitFailCount=0
 const ui=await setup()
 try{
  await submitSyntheticWorkerReport(ui)
  assert.equal(globalThis.__qaSubmitCalls.length,1)
  const first=globalThis.__qaSubmitCalls[0]
  assert.equal(first.taskId,'FAKE-TASK')
  assert.match(first.clientSubmissionId,/^[0-9a-f-]{36}$/i)
  assert.match(ui.host.textContent,/گزارش در سرور ثبت شد/)
  const btn=ui.host.querySelector('.ow-worker-action-detail button[type="submit"]')
  assert.equal(btn.disabled,true)
  await act(async()=>ui.host.querySelector('.ow-worker-action-detail form')
    .dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true})))
  assert.equal(globalThis.__qaSubmitCalls.length,1,'stale assigned task must not create a second report')
 }finally{
  globalThis.__qaAllowWorkerSubmit=false
  globalThis.__qaSubmitCalls=[]
  await ui.dispose()
 }
})
test('definite report RPC rejection keeps the same submission identity on a safe retry',async()=>{
 globalThis.__qaAllowWorkerSubmit=true
 globalThis.__qaSubmitCalls=[]
 globalThis.__qaSubmitFailCount=1
 const ui=await setup()
 try{
  await submitSyntheticWorkerReport(ui)
  assert.equal(globalThis.__qaSubmitCalls.length,1)
  assert.ok(ui.host.querySelector('.ow-worker-tasks .report-alert--error'))
  const btn=ui.host.querySelector('.ow-worker-action-detail button[type="submit"]')
  assert.equal(btn.disabled,false,'actual RPC failure must not silently claim success')
  await act(async()=>ui.host.querySelector('.ow-worker-action-detail form')
    .dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true})))
  assert.equal(globalThis.__qaSubmitCalls.length,2)
  assert.equal(globalThis.__qaSubmitCalls[0].clientSubmissionId,
    globalThis.__qaSubmitCalls[1].clientSubmissionId,
    'same idempotency key is reused instead of generating another report identity')
  assert.equal(btn.disabled,true)
 }finally{
  globalThis.__qaAllowWorkerSubmit=false
  globalThis.__qaSubmitFailCount=0
  globalThis.__qaSubmitCalls=[]
  await ui.dispose()
 }
})
test('acknowledged worker report with denied refresh hides old task rather than resubmitting',async()=>{
 globalThis.__qaAllowWorkerSubmit=true
 globalThis.__qaSubmitCalls=[]
 globalThis.__qaDenyReadAfterSubmission=true
 globalThis.__workerReadDenied=false
 const ui=await setup()
 try{
  await submitSyntheticWorkerReport(ui)
  assert.equal(globalThis.__qaSubmitCalls.length,1)
  assert.ok(ui.host.querySelector('.ow-access-recheck'))
  assert.doesNotMatch(ui.host.textContent,/کار نمونه دانشجوکار/)
 }finally{
  globalThis.__qaAllowWorkerSubmit=false
  globalThis.__qaDenyReadAfterSubmission=false
  globalThis.__workerReadDenied=false
  globalThis.__qaSubmitCalls=[]
  await ui.dispose()
 }
})
test('start work is one-shot after acknowledgement yet report can still be submitted',async()=>{
 globalThis.__qaAllowWorkerSubmit=true
 globalThis.__qaStartCalls=[]
 globalThis.__qaSubmitCalls=[]
 const ui=await setup()
 try{
  const start=Array.from(ui.host.querySelectorAll('.ow-worker-action-detail button'))
    .find(el=>el.textContent.trim()==='شروع کار')
  assert.ok(start)
  await act(async()=>{
   start.dispatchEvent(new window.MouseEvent('click',{bubbles:true}))
   start.dispatchEvent(new window.MouseEvent('click',{bubbles:true}))
  })
  assert.equal(globalThis.__qaStartCalls.length,1)
  assert.equal(start.disabled,true)
  await submitSyntheticWorkerReport(ui)
  assert.equal(globalThis.__qaSubmitCalls.length,1,'start acknowledgement must not block report')
 }finally{
  globalThis.__qaAllowWorkerSubmit=false
  globalThis.__qaStartCalls=[]
  globalThis.__qaSubmitCalls=[]
  await ui.dispose()
 }
})

test('worker self-profile independently hides cached identity after denied profile read',async()=>{
 globalThis.__qaProfileReadDenied=true
 const ui=await setup()
 try{
  await ui.clickText('حساب من')
  assert.ok(ui.host.querySelector('.ow-profile-access-recheck'))
  assert.doesNotMatch(ui.host.querySelector('.ow-self-profile').textContent,/نمونه غیرواقعی|پژوهش/)
  globalThis.__qaProfileReadDenied=false
  await ui.clickText('تلاش مجدد برای دریافت مشخصات')
  assert.equal(ui.host.querySelector('.ow-profile-access-recheck'),null)
  assert.match(ui.host.querySelector('.ow-self-profile').textContent,/نمونه غیرواقعی/)
 }finally{
  globalThis.__qaProfileReadDenied=false
  await ui.dispose()
 }
})
test('failed correction-history scope also hides self identity until successful retry',async()=>{
 globalThis.__qaProfileHistoryDenied=true
 globalThis.__profileChangeRequests=[{id:'SYNTHETIC-PENDING',field_code:'major',
  proposed_value:'رشتهٔ آزمون',review_state:'pending'}]
 const ui=await setup()
 try{
  await ui.clickText('حساب من')
  assert.ok(ui.host.querySelector('.ow-profile-access-recheck'))
  assert.doesNotMatch(ui.host.querySelector('.ow-self-profile').textContent,/نمونه غیرواقعی|رشتهٔ آزمون/)
  globalThis.__qaProfileHistoryDenied=false
  await ui.clickText('تلاش مجدد برای دریافت مشخصات')
  assert.equal(ui.host.querySelector('.ow-profile-access-recheck'),null)
  assert.match(ui.host.querySelector('.ow-self-profile').textContent,/درخواست اصلاح و پیگیری/)
  assert.match(ui.host.querySelector('.ow-self-profile').textContent,/نمونه غیرواقعی/)
 }finally{
  globalThis.__qaProfileHistoryDenied=false
  globalThis.__profileChangeRequests=[]
  await ui.dispose()
 }
})

test('report acknowledgement persists while worker switches presence and work tabs',async()=>{
 globalThis.__workerFocusFixture=fixture()
 globalThis.__qaAllowWorkerSubmit=true
 globalThis.__qaSubmitCalls=[]
 const ui=await setup()
 try{
  await submitSyntheticWorkerReport(ui)
  assert.equal(globalThis.__qaSubmitCalls.length,1)
  await ui.clickText('زمان حضور')
  await ui.clickText('کارهای من')
  const report=ui.host.querySelector('.ow-worker-action-detail button[type="submit"]')
  assert.ok(report)
  assert.equal(report.disabled,true,'tab remount must not clear accepted report receipt')
  await act(async()=>ui.host.querySelector('.ow-worker-action-detail form')
   .dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true})))
  assert.equal(globalThis.__qaSubmitCalls.length,1)
 }finally{
  globalThis.__qaAllowWorkerSubmit=false
  globalThis.__qaSubmitCalls=[]
  globalThis.__workerFocusFixture=fixture()
  await ui.dispose()
 }
})
test('fresh changes_requested review cycle reopens report with a new submission identity',async()=>{
 globalThis.__workerFocusFixture=fixture()
 globalThis.__qaAllowWorkerSubmit=true
 globalThis.__qaSubmitCalls=[]
 const ui=await setup()
 try{
  await submitSyntheticWorkerReport(ui)
  assert.equal(globalThis.__qaSubmitCalls.length,1)
  const previousId=globalThis.__qaSubmitCalls[0].clientSubmissionId
  await ui.clickText('زمان حضور')
  globalThis.__workerFocusFixture.tasks[0].state='needs_changes'
  globalThis.__workerFocusFixture.time_entries.push({
   id:'SYNTHETIC-REVIEW-CYCLE',task_id:'FAKE-TASK',
   review_state:'changes_requested',work_date:day(),reported_minutes:60,
  })
  await ui.clickText('کارهای من')
  const submit=ui.host.querySelector('.ow-worker-action-detail button[type="submit"]')
  assert.ok(submit)
  await submitSyntheticWorkerReport(ui)
  assert.equal(globalThis.__qaSubmitCalls.length,2,'manager-requested correction is a new report')
  assert.notEqual(previousId,globalThis.__qaSubmitCalls[1].clientSubmissionId)
 }finally{
  globalThis.__qaAllowWorkerSubmit=false
  globalThis.__qaSubmitCalls=[]
  globalThis.__workerFocusFixture=fixture()
  await ui.dispose()
 }
})

test('manager rejected report opens a new cycle rather than permanently blocking revision',async()=>{
 globalThis.__workerFocusFixture=fixture()
 globalThis.__qaAllowWorkerSubmit=true
 globalThis.__qaSubmitCalls=[]
 const ui=await setup()
 try{
  await submitSyntheticWorkerReport(ui)
  const initial=globalThis.__qaSubmitCalls[0].clientSubmissionId
  await ui.clickText('حساب من')
  globalThis.__workerFocusFixture.tasks[0].state='needs_changes'
  globalThis.__workerFocusFixture.time_entries.push({
   id:'SYNTHETIC-REJECTED-REPORT',task_id:'FAKE-TASK',
   review_state:'rejected',work_date:day(),reported_minutes:60,
  })
  await ui.clickText('کارهای من')
  const button=ui.host.querySelector('.ow-worker-action-detail button[type="submit"]')
  assert.ok(button)
  await submitSyntheticWorkerReport(ui)
  assert.equal(globalThis.__qaSubmitCalls.length,2)
  assert.notEqual(initial,globalThis.__qaSubmitCalls[1].clientSubmissionId)
 }finally{
  globalThis.__qaAllowWorkerSubmit=false
  globalThis.__qaSubmitCalls=[]
  globalThis.__workerFocusFixture=fixture()
  await ui.dispose()
 }
})

async function openSyntheticProfileChange(ui){
 await ui.clickText('حساب من')
 const open=ui.host.querySelector('.ow-profile-change-trigger')
 assert.ok(open)
 await act(async()=>open.dispatchEvent(
   new window.MouseEvent('click',{bubbles:true,cancelable:true})))
 const form=ui.host.querySelector('.ow-profile-change-form')
 assert.ok(form)
 return form
}
async function typeSyntheticProfileChange(form,value='رشتهٔ ساختگی تأیید نشده'){
 const fields=form.querySelectorAll('input,textarea')
 assert.equal(fields.length,2)
 const fill=async(el,v)=>{
  const proto=el.tagName==='TEXTAREA'?window.HTMLTextAreaElement.prototype:
   window.HTMLInputElement.prototype
  const setter=Object.getOwnPropertyDescriptor(proto,'value').set
  await act(async()=>{setter.call(el,v);el.dispatchEvent(new window.Event('input',{bubbles:true}))})
 }
 await fill(fields[0],value)
 await fill(fields[1],'دلیل کافی و کاملاً ساختگی برای درخواست اصلاح مشخصات')
}
async function postSyntheticProfileChange(form,twice=false){
 await act(async()=>{
  form.dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true}))
  if(twice)form.dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true}))
 })
}
test('acknowledged profile correction is one-shot despite stale queue and tab remount',async()=>{
 globalThis.__profileChangeRequests=[]
 globalThis.__profileChangeCalls=[]
 globalThis.__qaProfileQueueStale=true
 const ui=await setup()
 try{
  const form=await openSyntheticProfileChange(ui)
  await typeSyntheticProfileChange(form)
  await postSyntheticProfileChange(form,true)
  assert.equal(globalThis.__profileChangeCalls.length,1,'double submit before render must be blocked')
  assert.match(ui.host.textContent,/درخواست اصلاح ثبت شد/)
  await ui.clickText('زمان حضور')
  const reopened=await openSyntheticProfileChange(ui)
  await typeSyntheticProfileChange(reopened)
  const btn=reopened.querySelector('button[type="submit"]')
  assert.ok(btn.disabled,'same-field request receipt survives tab changes')
  await postSyntheticProfileChange(reopened)
  assert.equal(globalThis.__profileChangeCalls.length,1,'no second POST with same field')
  const select=reopened.querySelector('select')
  await act(async()=>{
   select.value='full_name'
   select.dispatchEvent(new window.Event('change',{bubbles:true}))
  })
  assert.equal(btn.disabled,false,'other independently editable field must not be blocked')
 }finally{
  globalThis.__qaProfileQueueStale=false
  globalThis.__profileChangeRequests=[]
  globalThis.__profileChangeCalls=[]
  await ui.dispose()
 }
})
test('successful correction followed by profile-history denial never implies server write failed',async()=>{
 globalThis.__profileChangeCalls=[]
 globalThis.__profileChangeRequests=[]
 globalThis.__qaProfileReadDeniedAfterSubmit=true
 const ui=await setup()
 try{
  const form=await openSyntheticProfileChange(ui)
  await typeSyntheticProfileChange(form)
  await postSyntheticProfileChange(form)
  assert.equal(globalThis.__profileChangeCalls.length,1)
  assert.ok(ui.host.querySelector('.ow-profile-access-recheck'))
  assert.match(ui.host.textContent,/درخواست ثبت شده است/)
  assert.doesNotMatch(ui.host.textContent,/نمونه غیرواقعی/)
  globalThis.__qaProfileHistoryDenied=false
  globalThis.__qaProfileReadDeniedAfterSubmit=false
  await ui.clickText('تلاش مجدد برای دریافت مشخصات')
  assert.equal(ui.host.querySelector('.ow-profile-access-recheck'),null)
  assert.match(ui.host.textContent,/درخواست اصلاح و پیگیری/)
 }finally{
  globalThis.__qaProfileReadDeniedAfterSubmit=false
  globalThis.__qaProfileHistoryDenied=false
  globalThis.__profileChangeCalls=[]
  globalThis.__profileChangeRequests=[]
  await ui.dispose()
 }
})
test('rejected correction RPC stays editable and does not generate a fake receipt',async()=>{
 globalThis.__profileChangeCalls=[]
 globalThis.__qaProfileRequestError=true
 const ui=await setup()
 try{
  const form=await openSyntheticProfileChange(ui)
  await typeSyntheticProfileChange(form)
  await postSyntheticProfileChange(form,true)
  assert.equal(globalThis.__profileChangeCalls.length,1)
  assert.ok(ui.host.querySelector('.ow-profile-change-form'))
  assert.match(ui.host.textContent,/ثبت درخواست تأیید نشد/)
  assert.equal(form.querySelector('button[type="submit"]').disabled,false)
  globalThis.__qaProfileRequestError=false
  await postSyntheticProfileChange(form)
  assert.equal(globalThis.__profileChangeCalls.length,2,'same draft may be retried')
 }finally{
  globalThis.__qaProfileRequestError=false
  globalThis.__profileChangeCalls=[]
  globalThis.__profileChangeRequests=[]
  await ui.dispose()
 }
})
test('only a verified closed server request releases an acknowledged field lock',async()=>{
 globalThis.__profileChangeRequests=[]
 globalThis.__profileChangeCalls=[]
 const ui=await setup()
 try{
  const form=await openSyntheticProfileChange(ui)
  await typeSyntheticProfileChange(form)
  await postSyntheticProfileChange(form)
  assert.equal(globalThis.__profileChangeCalls.length,1)
  assert.equal(globalThis.__profileChangeRequests[0].review_state,'pending')
  await ui.clickText('زمان حضور')
  globalThis.__profileChangeRequests[0].review_state='approved'
  const reopened=await openSyntheticProfileChange(ui)
  await typeSyntheticProfileChange(reopened)
  assert.equal(reopened.querySelector('button[type="submit"]').disabled,false,
    'new request can be raised after exact previous request visibly closed')
 }finally{
  globalThis.__profileChangeRequests=[]
  globalThis.__profileChangeCalls=[]
  await ui.dispose()
 }
})

test('worker lifetime approved minutes come from server total beyond clipped report history',async()=>{
 globalThis.__workerFocusFixture={...fixture(),approved_minutes_total:16500}
 const ui=await setup()
 try{
  await ui.clickText('سوابق گزارش‌ها')
  assert.match(ui.host.querySelector('.ow-unit-hours__total').textContent,/۲۷۵ ساعت/)
  await ui.clickText('حساب من')
  assert.match(ui.host.querySelector('.ow-self-profile').textContent,
    /زمان تأییدشده: ۲۷۵ ساعت/)
  assert.equal(globalThis.__workerFocusFixture.time_entries.length,0,
    'history payload intentionally omits past approved detail rows')
 }finally{
  globalThis.__workerFocusFixture=fixture()
  await ui.dispose()
 }
})

test('worker V1 RPC weekly rows without worker_id are visible and unlock next slot',async()=>{
 const previous=globalThis.__workerFocusFixture
 globalThis.__workerFocusFixture={...fixture(),weekly_slots:[{
   weekday_iso:6,start_minute:480,end_minute:540,
   valid_from:'2026-10-01',valid_until:null,
 }]}
 let browser
 try{
   browser=await setup()
   await browser.clickText('زمان حضور')
   const first=browser.host.querySelector('button[aria-label="ویرایش برنامه شنبه نوبت 1"]')
   const second=browser.host.querySelector('button[aria-label="ویرایش برنامه شنبه نوبت 2"]')
   assert.ok(first)
   assert.ok(second)
   assert.match(first.textContent,/08:00.*09:00/)
   assert.equal(second.disabled,false,'slot 2 must become editable when a saved first slot exists')
   await browser.click('button[aria-label="ویرایش برنامه شنبه نوبت 2"]')
   assert.ok(browser.host.querySelector('form[aria-label="ثبت نوبت 2 شنبه"]'))
 }finally{
   if(browser)await browser.dispose()
   globalThis.__workerFocusFixture=previous
 }
})

test('worker calendar shows self-only RPC tasks when worker_id is omitted',async()=>{
 const original=globalThis.__workerFocusFixture
 globalThis.__workerFocusFixture={...fixture(),tasks:[{
   id:'SELF-TASK-NO-WORKER-ID',title:'وظیفه تقویم آزمایشی',
   planned_date:day(),state:'assigned',estimate_minutes:60,
   instructions:'only synthetic',created_at:'2026-10-14T08:00:00Z',
 }]}
 let ui
 try{
   ui=await setup()
   assert.ok(ui.host.querySelector('.ow-worker-tasks .ow-item'),
     'self-only task remains visible in task view')
   await ui.clickText('زمان حضور')
   const todayCell=ui.host.querySelector('.ow-month-day.is-today')
   assert.ok(todayCell,'Iran-local today is in the monthly calendar')
   assert.match(todayCell.textContent,/وظیفه تقویم آزمایشی/,
     'calendar must not discard the auth-scoped task when worker_id is omitted')
   assert.ok(todayCell.getAttribute('aria-label').includes('۱ کار'),
     'accessible task count must agree with the calendar title')
 }finally{
   if(ui)await ui.dispose()
   globalThis.__workerFocusFixture=original
 }
})

test('P1: assigned task can be completed directly in two explicit actions without start or pre-checked attestations',async()=>{
 globalThis.__workerFocusFixture=fixture()
 globalThis.__qaAllowWorkerSubmit=true
 globalThis.__qaSubmitCalls=[]
 globalThis.__qaStartCalls=[]
 const ui=await setup()
 try{
  const trigger=ui.host.querySelector('.ow-worker-report-trigger')
  assert.match(trigger.textContent,/ثبت انجام کار/)
  assert.equal(trigger.getAttribute('aria-haspopup'),'dialog')
  assert.ok(ui.host.querySelector('dialog.ow-worker-report-dialog'),'task form uses native modal')
  await act(async()=>trigger.dispatchEvent(new window.MouseEvent('click',{bubbles:true})))
  const form=ui.host.querySelector('.ow-worker-action-detail form')
  assert.equal(form.querySelectorAll('.ow-checkbox input').length,1,'only extra-time opt-in remains')
  const send=form.querySelector('button[type="submit"]')
  assert.ok(!send.disabled,'no separate Start/checked confirmation is mandatory')
  assert.match(send.textContent,/ارسال گزارش انجام کار/)
  await act(async()=>send.click())
  assert.equal(globalThis.__qaStartCalls.length,0,'sending a normal report must not start work implicitly')
  assert.equal(globalThis.__qaSubmitCalls.length,1)
  assert.equal(globalThis.__qaSubmitCalls[0].minutes,60)
  assert.equal(globalThis.__qaSubmitCalls[0].extraReasonCode,null)
  assert.equal(globalThis.__qaSubmitCalls[0].extraReasonText,null)
  assert.equal(send.disabled,true,'post-acknowledgement send must remain locked')
 }finally{
  globalThis.__qaAllowWorkerSubmit=false;globalThis.__qaSubmitCalls=[]
  globalThis.__qaStartCalls=[];globalThis.__workerFocusFixture=fixture()
  await ui.dispose()
 }
})

test('P1: extra-time fields remain hidden by default and an incomplete request never submits',async()=>{
 globalThis.__workerFocusFixture=fixture()
 globalThis.__qaAllowWorkerSubmit=true
 globalThis.__qaSubmitCalls=[]
 const ui=await setup()
 try{
  const form=ui.host.querySelector('.ow-worker-action-detail form')
  assert.equal(form.querySelector('.ow-extra-panel'),null)
  const toggle=form.querySelector('.ow-extra-toggle input')
  assert.ok(toggle)
  assert.equal(toggle.checked,false)
  await act(async()=>toggle.click())
  assert.ok(form.querySelector('.ow-extra-panel'))
  const send=form.querySelector('button[type="submit"]')
  assert.equal(send.disabled,true,'time extension requires complete reason and larger total')
  await act(async()=>send.click())
  assert.equal(globalThis.__qaSubmitCalls.length,0,'incomplete extension cannot be sent')
  await act(async()=>toggle.click())
  assert.equal(form.querySelector('.ow-extra-panel'),null)
  assert.equal(send.disabled,false,'normal report is possible after cancelling extension')
  await act(async()=>send.click())
  assert.equal(globalThis.__qaSubmitCalls.length,1)
  assert.equal(globalThis.__qaSubmitCalls[0].minutes,60)
 }finally{
  globalThis.__qaAllowWorkerSubmit=false;globalThis.__qaSubmitCalls=[]
  globalThis.__workerFocusFixture=fixture();await ui.dispose()
 }
})


test('desktop profile correction uses one focused native dialog; dismiss preserves draft',async()=>{
 const ui=await setup()
 try{
  const form=await openSyntheticProfileChange(ui)
  const dialog=ui.host.querySelector('dialog.ow-profile-action-dialog')
  assert.ok(dialog,'real native dialog exists, not an aria-only visual popup')
  assert.equal(dialog.getAttribute('aria-labelledby'),'ow-profile-change-dialog-title')
  assert.equal(dialog.getAttribute('dir'),'rtl')
  const heading=dialog.querySelector('#ow-profile-change-dialog-title')
  assert.ok(heading)
  const value=form.querySelector('input')
  const setter=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set
  await act(async()=>{
   setter.call(value,'رشته اصلاحی موقت')
   value.dispatchEvent(new window.Event('input',{bubbles:true}))
  })
  await act(async()=>dialog.querySelector('button[aria-label="بستن پنجره اصلاح مشخصات"]').click())
  assert.equal(ui.host.querySelector('.ow-profile-change-form'),null,'closed form is not interactive')
  const open=ui.host.querySelector('.ow-profile-change-trigger')
  await act(async()=>open.click())
  assert.equal(ui.host.querySelector('.ow-profile-change-form input').value,'رشته اصلاحی موقت',
    'cancel must retain in-session draft for reopening')
  assert.equal(globalThis.__profileChangeCalls.length,0,'open/close can never submit a request')
 }finally{await ui.dispose()}
})


test('desktop task action dialog is cancelable without any business write and retains unsent note',async()=>{
 globalThis.__workerFocusFixture=fixture()
 globalThis.__qaSubmitCalls=[]
 globalThis.__qaStartCalls=[]
 const ui=await setup()
 try{
  const trigger=ui.host.querySelector('.ow-worker-report-trigger')
  const dialog=ui.host.querySelector('dialog.ow-worker-report-dialog')
  assert.ok(trigger && dialog)
  assert.equal(dialog.getAttribute('aria-labelledby'),dialog.querySelector('h3').id)
  assert.equal(dialog.getAttribute('dir'),'rtl')
  await act(async()=>trigger.click())
  const form=dialog.querySelector('form')
  const note=form.querySelector('textarea[maxlength="2000"]')
  const setter=Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype,'value').set
  await act(async()=>{
   setter.call(note,'یادداشت موقت ثبت‌نشده')
   note.dispatchEvent(new window.Event('input',{bubbles:true}))
  })
  await act(async()=>dialog.querySelector('button[aria-label="بستن پنجره ثبت کار"]').click())
  assert.equal(dialog.querySelector('textarea[maxlength="2000"]').value,'یادداشت موقت ثبت‌نشده')
  await act(async()=>trigger.click())
  assert.equal(form.querySelector('textarea[maxlength="2000"]').value,'یادداشت موقت ثبت‌نشده')
  assert.equal(globalThis.__qaSubmitCalls.length,0,'dismiss and reopen never POST')
  assert.equal(globalThis.__qaStartCalls.length,0,'opening report never starts a task')
 }finally{
  globalThis.__qaSubmitCalls=[]
  globalThis.__qaStartCalls=[]
  globalThis.__workerFocusFixture=fixture()
  await ui.dispose()
 }
})
test('task reporting dialog and profile dialog preserve existing auth-freeze integration',()=>{
 const ops=readFileSync('src/OpsApp.jsx','utf8')
 const workspace=readFileSync('src/OperationsWorkspace.jsx','utf8')
 const styles=readFileSync('src/ops.css','utf8')
 assert.match(workspace,/className="ow-worker-report-dialog ow-worker-action-detail"/)
 assert.match(workspace,/dialog\.querySelector\('\[data-task-dialog-heading\]'\)\?\.focus\(\)/)
 assert.match(workspace,/if\(!busy\)setReportOpen\(false\)/)
 assert.match(styles,/\.ops-recheck-frozen dialog\s*\{/)
 assert.match(ops,/inert=\{recheckingAccess\}/)
})

test('upcoming worker filter surfaces next-month assignments without mixing overdue or completed work',async()=>{
 const data=fixture()
 const sample=data.tasks[0]
 data.tasks.push(
  {...sample,id:'FAKE-FUTURE-TASK',title:'وظیفه ساختگی ماه‌های آینده',planned_date:'2099-03-02',state:'assigned'},
  {...sample,id:'FAKE-FUTURE-COMPLETED',title:'وظیفه ساختگی قبلاً تکمیل‌شده',planned_date:'2099-03-03',state:'completed'},
  {...sample,id:'FAKE-OVERDUE-TASK',title:'کار قدیمی نیازمند اقدام',planned_date:'2020-02-02',state:'needs_changes'}
 )
 globalThis.__workerFocusFixture=data
 const ui=await setup()
 try{
  await ui.clickText('آینده')
  const selected=ui.host.querySelector('.ow-range-switch [aria-pressed="true"]')
  assert.equal(selected.textContent,'آینده')
  const listed=ui.host.querySelector('.ow-worker-tasks').textContent
  assert.match(listed,/وظیفه ساختگی ماه‌های آینده/)
  assert.doesNotMatch(listed,/وظیفه ساختگی قبلاً تکمیل‌شده/)
  assert.doesNotMatch(listed,/کار قدیمی نیازمند اقدام/)
  await ui.clickText('امروز')
  const current=ui.host.querySelector('.ow-worker-tasks').textContent
  assert.doesNotMatch(current,/وظیفه ساختگی ماه‌های آینده/)
  assert.match(current,/کار قدیمی نیازمند اقدام/)
  await ui.clickText('آینده')
  await ui.clickText('حساب من')
  await ui.clickText('کارهای من')
  assert.equal(ui.host.querySelector('.ow-range-switch [aria-pressed="true"]').textContent,'آینده',
    'future task filter persists across worker navigation')
 }finally{
  globalThis.__workerFocusFixture=fixture()
  await ui.dispose()
 }
})


test('calendar date selection opens a focused native detail surface; past dates have no save action',async()=>{
 globalThis.__workerExceptionCalls=[]
 const ui=await setup()
 try{
  await ui.clickText('زمان حضور')
  const dialog=ui.host.querySelector('dialog.ow-presence-date-dialog')
  assert.ok(dialog,'calendar date should use a native dialog, not an offscreen inline form')
  assert.equal(dialog.getAttribute('dir'),'rtl')
  assert.equal(dialog.getAttribute('aria-labelledby'),'ow-presence-day-dialog-title')
  await ui.click('.ow-month-day.is-today')
  assert.ok(dialog.querySelector('.ow-exception-inline'),'today opens visible day context')
  assert.ok(dialog.querySelector('button[type="submit"]'),'current day permits authorized change')
  assert.ok(dialog.querySelector('[data-presence-date-heading]'))
  await ui.click('.ow-presence-date-dialog__head button')
  assert.equal(dialog.querySelector('.ow-exception-inline'),null,'close removes actionable day form')
  await ui.clickText('ماه قبل')
  await ui.click('.ow-month-grid .ow-month-day')
  assert.match(dialog.textContent,/تاریخ گذشته است/)
  assert.equal(dialog.querySelector('button[type="submit"]'),null,'past day cannot submit')
  assert.equal(dialog.querySelector('.ow-exception-kind'),null,'past day cannot select write semantics')
  assert.equal(globalThis.__workerExceptionCalls.length,0,'view/close never mutate attendance')
 }finally{
  globalThis.__workerExceptionCalls=[]
  await ui.dispose()
 }
})


test('profile correction and request history share one native modal without business writes',async()=>{
 globalThis.__profileChangeRequests=[{
  id:'FAKE-PROFILE-REQUEST',field_code:'major',
  proposed_value:'رشته آزمایشی نمونه',review_state:'pending',
  review_note:'در انتظار نتیجه'
 }]
 globalThis.__profileChangeCalls=[]
 const ui=await setup()
 try{
  await ui.clickText('حساب من')
  const trigger=ui.host.querySelector('.ow-profile-change-trigger')
  const dialog=ui.host.querySelector('dialog.ow-profile-action-dialog')
  assert.ok(trigger&&dialog)
  assert.equal(ui.host.querySelectorAll('.ow-self-profile dialog').length,1,
    'only one profile correction and history window should exist')
  await act(async()=>trigger.click())
  const tabs=dialog.querySelectorAll('.ow-b3-profile-tabs button')
  assert.equal(tabs.length,2)
  await act(async()=>tabs[1].click())
  assert.match(dialog.textContent,/رشته آزمایشی نمونه/)
  const details=dialog.querySelector('.ow-profile-request-item__note')
  assert.ok(details)
  await act(async()=>details.querySelector('summary').click())
  assert.match(details.textContent,/در انتظار نتیجه/)
  await act(async()=>tabs[0].click())
  assert.ok(dialog.querySelector('.ow-profile-change-form'))
  await act(async()=>dialog.querySelector('.ow-profile-action-dialog__close').click())
  assert.equal(dialog.querySelector('.ow-profile-requests-list'),null)
  assert.equal(globalThis.__profileChangeCalls.length,0,
    'read-only review and dismiss never submits a profile correction')
 }finally{
  globalThis.__profileChangeRequests=[]
  globalThis.__profileChangeCalls=[]
  await ui.dispose()
 }
})
test('profile contains identity and one correction entry; canonical task/history sections remain in sidebar',async()=>{
 const ui=await setup()
 try{
  await ui.clickText('حساب من')
  assert.ok(ui.host.querySelector('.ow-self-profile'))
  assert.equal(ui.host.querySelector('.ow-profile-work-tabs'),null)
  assert.equal(ui.host.querySelector('.ow-profile-fold'),null)
  assert.equal(ui.host.querySelector('.ow-profile-activity-links'),null,
    'redundant navigation must not be repeated in profile')
  assert.equal(ui.host.querySelectorAll('.ow-self-profile dialog').length,1)
  await ui.clickText('کارهای من')
  assert.ok(ui.host.querySelector('.ow-worker-task-workspace'))
  await ui.clickText('سوابق گزارش‌ها')
  assert.ok(ui.host.querySelector('.ow-worker-history-panel'))
  assert.deepEqual([...ui.host.querySelectorAll('.ow-tabs button')].map(b=>b.textContent.trim()),
    ['کارهای من','زمان حضور','سوابق گزارش‌ها','حساب من'])
 }finally{await ui.dispose()}
})
test('worker homepage is action-first and preserves the familiar date drilldown',async()=>{
 const data=fixture()
 const template=data.tasks[0]
 data.tasks.push(
  {...template,id:'FAKE-NEEDS-FIX',title:'اصلاح فوری گزارش',planned_date:'2020-02-03',state:'needs_changes'},
  {...template,id:'FAKE-PENDING',title:'گزارش ارسال‌شده و منتظر مدیر',planned_date:'2020-02-04',state:'submitted'},
  {...template,id:'FAKE-LATER',title:'وظیفه آینده در ماه بعد',planned_date:'2099-02-01',state:'assigned'},
  {...template,id:'FAKE-DONE',title:'وظیفه تکمیل‌شده دیگر',planned_date:'2020-02-01',state:'completed'},
  {...template,id:'FAKE-CANCELLED',title:'کار لغوشده دیگر',planned_date:'2020-02-01',state:'cancelled'}
 )
 globalThis.__workerFocusFixture=data
 const ui=await setup()
 try{
  assert.equal(ui.host.querySelector('.ow-worker-focus-switch button[aria-current="true"]').textContent.includes('نیازمند اقدام'),true)
  const initial=ui.host.querySelector('.ow-worker-tasks').textContent
  assert.match(initial,/اصلاح فوری گزارش/)
  assert.match(initial,/کار نمونه دانشجوکار/)
  assert.doesNotMatch(initial,/گزارش ارسال‌شده و منتظر مدیر|وظیفه آینده در ماه بعد|وظیفه تکمیل‌شده دیگر/)
  const first=ui.host.querySelector('.ow-worker-tasks .ow-item')
  assert.match(first.textContent,/اصلاح فوری گزارش/,'corrections must precede other due work')
  const switches=ui.host.querySelectorAll('.ow-worker-focus-switch button')
  assert.equal(switches.length,4,'four canonical action states with counts')
  assert.equal(ui.host.querySelector('.ow-worker-focus-switch').textContent.includes('نیازمند اقدام'),true)
  await act(async()=>switches[1].click())
  assert.match(ui.host.querySelector('.ow-worker-tasks').textContent,/گزارش ارسال‌شده و منتظر مدیر/)
  assert.equal(ui.host.querySelectorAll('.ow-worker-tasks .ow-worker-report-trigger').length,0,
    'submitted tasks are view-only here, never offered a second report action')
  await act(async()=>switches[2].click())
  assert.match(ui.host.querySelector('.ow-worker-tasks').textContent,/وظیفه آینده در ماه بعد/)
  await act(async()=>switches[3].click())
  assert.match(ui.host.querySelector('.ow-worker-tasks').textContent,/وظیفه تکمیل‌شده دیگر/)
  assert.match(ui.host.querySelector('.ow-worker-tasks').textContent,/کار لغوشده دیگر/)
  assert.equal(ui.host.querySelectorAll('.ow-worker-tasks .ow-worker-report-trigger').length,0)
  await ui.clickText('این ماه')
  assert.equal(ui.host.querySelector('.ow-range-switch button[aria-pressed="true"]').textContent,'این ماه')
  await ui.clickText('حساب من')
  await ui.clickText('کارهای من')
  assert.equal(ui.host.querySelector('.ow-range-switch button[aria-pressed="true"]').textContent,'این ماه',
    'date drilldown must survive section navigation')
  await act(async()=>ui.host.querySelector('.ow-worker-focus-switch button').click())
  assert.match(ui.host.querySelector('.ow-worker-tasks').textContent,/اصلاح فوری گزارش/,
    'action view remains independently available from date filters')
 }finally{
  globalThis.__workerFocusFixture=fixture()
  await ui.dispose()
 }
})


test('confirmed report receipt stays visible when server moves task out of the action lane',async()=>{
 const initial=fixture()
 globalThis.__workerFocusFixture=initial
 globalThis.__qaAllowWorkerSubmit=true
 globalThis.__qaSubmitCalls=[]
 globalThis.__qaSubmitFailCount=0
 const ui=await setup()
 try{
  globalThis.__workerWorkPlan=[()=>Promise.resolve({
   ...initial,tasks:initial.tasks.map(t=>({...t,state:'submitted'}))
  })]
  await submitSyntheticWorkerReport(ui)
  assert.equal(globalThis.__qaSubmitCalls.length,1,'only one confirmed synthetic report')
  assert.equal(ui.host.querySelectorAll('.ow-worker-tasks .ow-worker-report-trigger').length,0,
   'submitted task must disappear from the attention lane after fresh server state')
  const receipt=ui.host.querySelector('.ow-worker-submission-receipt')
  assert.ok(receipt,'confirmation must survive removal of the submitting task card')
  assert.match(receipt.textContent,/گزارش انجام کار دریافت شد/)
  assert.match(receipt.textContent,/فقط پس از تأیید مدیر/)
  await act(async()=>receipt.querySelector('.ow-worker-submission-receipt__actions button').click())
  assert.match(ui.host.querySelector('.ow-worker-tasks').textContent,/کار نمونه دانشجوکار/,
    'explicit follow-up leads to the pending-review lane')
  assert.equal(ui.host.querySelectorAll('.ow-worker-report-trigger').length,0,
    'pending report must not offer duplicate submission controls')
 }finally{
  globalThis.__workerFocusFixture=fixture()
  globalThis.__workerWorkPlan=[]
  globalThis.__qaAllowWorkerSubmit=false
  globalThis.__qaSubmitCalls=[]
  await ui.dispose()
 }
})


test('read-only history shows true current review statuses and never invents timeline events',async()=>{
 const data=fixture()
 const basic=data.tasks[0]
 data.tasks.push({...basic,id:'FAKE-OTHER-TASK',title:'کار پژوهشی ساختگی',state:'completed'})
 data.time_entries=[
  {id:'FAKE-SUBMITTED',worker_id:worker,task_id:'FAKE-TASK',
   work_date:'2026-10-20',review_state:'submitted',reported_minutes:45,
   approved_minutes:null},
  {id:'FAKE-CHANGES',worker_id:worker,task_id:'FAKE-OTHER-TASK',
   work_date:'2026-10-19',review_state:'changes_requested',
   reported_minutes:65,approved_minutes:null,review_note:'لطفاً مستندات را کامل کنید'},
  {id:'FAKE-APPROVED',worker_id:worker,task_id:'FAKE-TASK',
   work_date:'2026-10-18',review_state:'approved',
   reported_minutes:50,approved_minutes:40,extra_time_reason_text:'علت آزمایشی زمان اضافه'}
 ]
 data.approved_minutes_total=150
 globalThis.__workerFocusFixture=data
 globalThis.__qaSubmitCalls=[]
 const ui=await setup()
 try{
  await ui.clickText('سوابق گزارش‌ها')
  const history=ui.host.querySelector('.ow-worker-history-panel')
  assert.ok(history)
  assert.match(history.textContent,/ساعات تأییدشده/)
  assert.equal(history.querySelector('.ow-unit-hours__total strong')?.getAttribute('aria-label'),'مجموع ساعات تأییدشده')
  assert.match(history.textContent,/۲ ساعت و ۳۰ دقیقه/,'server lifetime total wins over visible 40-minute row')
  const rows=history.querySelectorAll('.ow-history-entry')
  assert.equal(rows.length,3)
  assert.match(rows[0].textContent,/۴۵ دقیقه/)
  assert.match(rows[0].textContent,/در انتظار بررسی/)
  assert.match(rows[0].textContent,/منتظر تأیید/)
  assert.match(rows[1].textContent,/نیازمند اصلاح/)
  assert.match(rows[2].textContent,/۴۰ دقیقه/)
  assert.doesNotMatch(rows[2].textContent,/تاریخ تأیید|تاریخ ارسال/,
   'a true timeline of review events is not provided by current RPC fields')
  const options=history.querySelectorAll('.ow-history-filter button')
  assert.equal(options.length,5)
  await act(async()=>options[3].click())
  assert.equal(history.querySelectorAll('.ow-history-entry').length,0,
   'empty review statuses are visibly distinct from pending or approved')
  await act(async()=>options[1].click())
  assert.equal(history.querySelectorAll('.ow-history-entry').length,1)
  assert.match(history.querySelector('.ow-history-entry').textContent,/منتظر تأیید/)
  await act(async()=>options[2].click())
  assert.equal(history.querySelectorAll('.ow-history-entry').length,1)
  await act(async()=>history.querySelector('.ow-history-entry .ow-b3-inspect-trigger').click())
  assert.match(history.querySelector('.ow-b3-inspector').textContent,/لطفاً مستندات را کامل کنید/)
  await act(async()=>history.querySelector('.ow-history-next-step button').click())
  assert.ok(ui.host.querySelector('.ow-worker-task-workspace'))
  assert.equal(globalThis.__qaSubmitCalls.length,0,'history filtering and navigation never writes reports')
 }finally{
  globalThis.__workerFocusFixture=fixture()
  globalThis.__qaSubmitCalls=[]
  await ui.dispose()
 }
})


test('global and V4 presence tours open, and the optional work-pool guide is wired without a network import',async()=>{
 const oldRaf=globalThis.requestAnimationFrame
 const oldCancel=globalThis.cancelAnimationFrame
 const proto=window.HTMLDialogElement.prototype
 const oldShowModal=proto.showModal
 const oldClose=proto.close
 globalThis.requestAnimationFrame=callback=>window.requestAnimationFrame(callback)
 globalThis.cancelAnimationFrame=id=>window.cancelAnimationFrame(id)
 proto.showModal=function(){this.setAttribute('open','')}
 proto.close=function(){this.removeAttribute('open')}
 globalThis.__workerFocusFixture=fixture()
 const beforeWrites=globalThis.__workerFocusCalls.length
 const ui=await setup()
 try{
  const guideKey='swtb-worker-guide:v1:'+worker
  const beforePreference=window.localStorage.getItem(guideKey)
  await ui.click('[data-swtb-guide="help-global"]')
  assert.equal(window.localStorage.getItem(guideKey),beforePreference,'manual help must not persist opt-out')
  let dialog=ui.host.querySelector('.swtb-guide-spotlight')
  assert.ok(dialog&&dialog.open,'global worker guide must be visible after click')
  assert.match(dialog.textContent,/مرحله ۱ از ۱۶/)
  assert.equal(globalThis.__workerFocusCalls.length,beforeWrites)
  await ui.click('.swtb-guide-spotlight .swtb-guide-close')
  assert.equal(ui.host.querySelector('.swtb-guide-spotlight'),null)
  await ui.clickText('زمان حضور')
  await ui.click('[data-swtb-guide="help-availability"]')
  dialog=ui.host.querySelector('.swtb-guide-spotlight')
  assert.ok(dialog&&dialog.open,'V4 presence help should not use old setAvailabilityView')
  assert.match(dialog.textContent,/برنامه شخصی قابل ویرایش/)
  await ui.click('.swtb-guide-spotlight .swtb-guide-close')
  assert.equal(ui.host.querySelectorAll('.ow-week-slot').length,28,
   'opening and closing a guide cannot change the personal schedule')
  assert.equal(globalThis.__workerFocusCalls.length,beforeWrites)
  // Work Pool is dynamically loaded and its data source is deliberately
  // outside this mock. Validate the mountable affordance via source contract
  // and the optional section via the pure guide definitions instead of
  // mounting an unmocked network-facing module into the isolated test.
  const poolSource=readFileSync('src/components/WorkPoolWorkerPanel.jsx','utf8')
  assert.match(poolSource,/data-swtb-guide="help-workPool"/)
  assert.match(poolSource,/onGuide\?\.\('workPool'\)/)
  assert.match(poolSource,/data-swtb-guide="work-pool-list"/)
  assert.equal(globalThis.__workerFocusCalls.length,beforeWrites)
 }finally{
  await ui.dispose()
  if(oldRaf===undefined)delete globalThis.requestAnimationFrame
  else globalThis.requestAnimationFrame=oldRaf
  if(oldCancel===undefined)delete globalThis.cancelAnimationFrame
  else globalThis.cancelAnimationFrame=oldCancel
  if(oldShowModal===undefined)delete proto.showModal
  else proto.showModal=oldShowModal
  if(oldClose===undefined)delete proto.close
  else proto.close=oldClose
 }
})


test('zero-credit worker history renders an accessible donut and monthly baseline without fake approval',async()=>{
 const data=fixture()
 data.tasks[0].unit='library'
 data.tasks[0].state='completed'
 data.time_entries=[{
  id:'QA-ZERO-APPROVED',task_id:'FAKE-TASK',worker_id:worker,
  work_date:day(),review_state:'approved',reported_minutes:10,approved_minutes:0,
 }]
 data.approved_minutes_total=0
 globalThis.__workerFocusFixture=data
 const beforeWrites=globalThis.__workerFocusCalls.length
 const ui=await setup()
 try{
  await ui.clickText('سوابق گزارش‌ها')
  const area=ui.host.querySelector('.ow-worker-performance')
  assert.ok(area)
  assert.equal(area.closest('.ow-history-analysis').open,false,'analysis is optional')
  assert.equal(ui.host.querySelector('.ow-history-advanced').open,false,'advanced filters are optional')
  assert.equal(ui.host.querySelectorAll('.ow-history-filter button').length,5,'status filter is direct')
  await act(async()=>area.closest('.ow-history-analysis').querySelector('summary').click())
  assert.equal(area.closest('.ow-history-analysis').open,true)
  const donut=area.querySelector('.ow-worker-unit-donut')
  assert.ok(donut)
  assert.match(donut.textContent,/۰ دقیقه/)
  assert.equal(donut.querySelectorAll('li').length,3,'three real configured work units')
  assert.match(donut.querySelector('.ow-worker-unit-donut-ring').style.background,/rgb\(227, 236, 239\)|#e3ecef/i)
  assert.ok(area.querySelector('.ow-worker-performance-bars'),'zero-approved report has a genuine month')
  assert.equal(globalThis.__workerFocusCalls.length,beforeWrites,
    'a visual graph must never create approval or presence data')
 }finally{globalThis.__workerFocusFixture=fixture();await ui.dispose()}
})

// Only the actual WorkerOperations parent is mounted; the pool API/UI is an isolated stub.
test('SWTB21 workspace routes an exact receipt, retains one pool, and hides it on a denied read',async()=>{
 globalThis.__workerFocusFixture=fixture()
 globalThis.__workerReadDenied=false
 globalThis.__qaPoolMounts=0
 globalThis.__qaReceiptTaskId='FAKE-TASK'
 const ui=await setup(IdentityHarness)
 const selector='[data-testid="synthetic-pool"]'
 const waitForPool=async()=>{
  for(let i=0;i<30&&!ui.host.querySelector(selector);i++)
   await act(async()=>{await new Promise(resolve=>setTimeout(resolve,20))})
  assert.ok(ui.host.querySelector(selector),'isolated lazy pool mounted')
 }
 try{
  assert.ok(ui.host.querySelector('.ow-worker-workspace-switch'))
  assert.equal(ui.host.querySelector(selector),null)
  await ui.clickText('فرصت‌های قابل انتخاب')
  await waitForPool()
  assert.equal(ui.host.querySelector(selector).dataset.active,'true')
  await ui.click('[data-testid="synthetic-confirmed-receipt"]')
  assert.match(ui.host.querySelector('.ow-worker-tasks').textContent,/کار نمونه دانشجوکار/)
  assert.ok(ui.host.querySelector('#ow-task-inspector'))
  assert.equal(ui.host.querySelector(selector).dataset.active,'false')
  assert.ok(ui.host.querySelector(selector).closest('[hidden]'))
  await ui.clickText('فرصت‌های قابل انتخاب')
  assert.equal(ui.host.querySelector(selector).dataset.active,'true')
  assert.equal(globalThis.__qaPoolMounts,1)
  globalThis.__qaReceiptTaskId='MISSING-FAKE-TASK'
  await ui.click('[data-testid="synthetic-confirmed-receipt"]')
  assert.equal(ui.host.querySelector(selector).dataset.active,'true')
  assert.match(ui.host.textContent,/وظیفه در فهرست تازه مشاهده نشد/)
  globalThis.__workerReadDenied=true
  await ui.click('[data-testid="profile-refresh"]')
  assert.ok(ui.host.querySelector('.ow-access-recheck'))
  assert.equal(ui.host.querySelector(selector),null)
  assert.doesNotMatch(ui.host.textContent,/Synthetic receipt|کار نمونه دانشجوکار/)
  globalThis.__workerReadDenied=false
  await ui.clickText('تلاش مجدد برای دریافت اطلاعات')
  await waitForPool()
  assert.equal(globalThis.__qaPoolMounts,1,'same scoped pool persists through denied read')
 }finally{globalThis.__workerReadDenied=false;await ui.dispose()}
})


test('missing authoritative total never becomes zero or a capped partial sum in account',async()=>{
 const data=fixture();data.time_entries=[{id:'SYNTHETIC-APPROVED',task_id:'FAKE-TASK',worker_id:worker,work_date:day(),review_state:'approved',reported_minutes:60,approved_minutes:60}]
 globalThis.__workerFocusFixture=data
 const ui=await setup()
 try{await ui.clickText('حساب من');assert.match(ui.host.querySelector('.ow-self-profile').textContent,/زمان تأییدشده: در دسترس نیست/);await ui.clickText('سوابق گزارش‌ها');assert.equal(ui.host.querySelector('.ow-unit-hours__total').textContent,'—')}finally{globalThis.__workerFocusFixture=fixture();await ui.dispose()}
})
