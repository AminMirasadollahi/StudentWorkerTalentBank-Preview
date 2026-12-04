import test, {before, after} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {act, createElement, useState} from 'react'
import {createServer} from 'vite'
import {firstMatchingWeekday,isoWeekday} from '../src/lib/assignmentCapacity.mjs'
import {createDirectAssignmentSession,fixtureVerifiedRollback} from '../src/lib/directAssignmentSession.mjs'

// Mount real private operations UI with synthetic data, stubbing all RPC imports.
const tehranToday=()=>{
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{
    timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit',
  }).formatToParts(new Date()).map(x=>[x.type,x.value]))
  return `${p.year}-${p.month}-${p.day}`
}
const date=tehranToday()
const upcomingSaturday=firstMatchingWeekday(date,6)
const worker='FAKE-NOT-A-REAL-UUID'
const sample=()=>({
  workers:[{id:worker,name:'کاربر نمونه',unit:'library',state:'active'}],
  tasks:[
    {id:'today-task',worker_id:worker,unit:'library',state:'assigned',
      planned_date:date,estimate_minutes:45,title:'کار ساختگی امروز'},
    {id:'saturday-task',worker_id:worker,unit:'library',state:'assigned',
      planned_date:upcomingSaturday,estimate_minutes:300,title:'کار ساختگی شنبه'},
  ],
  weekly_slots:[
    {worker_id:worker,weekday_iso:isoWeekday(date),start_minute:480,end_minute:540,
      valid_from:'2020-01-01',valid_until:null},
  ],
  exceptions:[],time_entries:[],
})
const plugin={
  name:'assignment-capacity-ui-no-network',
  enforce:'pre',
  resolveId(source,importer){
    if((importer?.endsWith('/src/OperationsWorkspace.jsx')&&source==='./lib/operationsV2')
      ||(importer?.endsWith('/src/components/TaskAssignmentEditor.jsx')&&source==='../lib/operationsV2')
      ||(importer?.endsWith('/src/components/TermBudgetPanel.jsx')&&source==='../lib/operationsV2')
      ||(importer?.endsWith('/src/components/BudgetPoolEditor.jsx')&&source==='../lib/operationsV2')
      ||(importer?.endsWith('/src/components/TermStatusDialog.jsx')&&source==='../lib/operationsV2'))
      return '\0qa-v2-no-network'
    if(importer?.endsWith('/src/components/TaskAssignmentEditor.jsx')&&source==='../lib/operations')
      return '\0qa-operations-no-network'

    if(importer?.endsWith('/src/OperationsWorkspace.jsx')&&source==='./lib/operations')return '\0qa-operations-no-network'
    if(importer?.endsWith('/src/components/WorkerLifecycleControls.jsx')&&source==='../lib/operations')
      return '\0qa-lifecycle-no-network'
  },
  load(id){
    if(id==='\0qa-v2-no-network')return [
      'export const getLibraryDeskShifts=async()=>{if(globalThis.__qaDeskReadFail)throw Error("FAKE_READ_FAILED");return {ok:true,shifts:globalThis.__qaDeskShifts||[]};};',
      'export const assignLibraryDeskShift=async args=>{if(!globalThis.__qaPermitDesk)throw Error("QA_NO_BOOKING");(globalThis.__qaDeskCalls??=[]).push(args);return {ok:true};};',
      'export const cancelLibraryDeskShift=async args=>{if(!globalThis.__qaPermitDeskCancel)throw Error("QA_NO_CANCELLATION");globalThis.__qaDeskCancels.push(args);globalThis.__qaDeskShifts=globalThis.__qaDeskShifts.map(s=>s.id===args.shiftId?{...s,state:"cancelled"}:s);return {ok:true,state:"cancelled"};};',
      'export const getUnitHourTotals=async()=>({scope:"admin",units:[{unit:"library",name:"کتابخانه",approved_minutes:55,pending_requested_minutes:0,pending_reports:0}]});',
      'export const getAdminWorkV2=async()=>globalThis.__qaCapacityData;',
      'export const getOperationsTermDashboard=async()=>({ok:true,term:null,terms:[],units:[],workers:[],weeks:[],pools:[]});',
      'export const saveOperationsTerm=async()=>{throw Error("QA_NO_TERM_WRITES")};',
      'export const saveOperationsAllocation=async()=>{throw Error("QA_NO_ALLOC_WRITES")};',
      'export const saveOperationsBudgetPool=async()=>{throw Error("QA_POOL_WRITES_FORBIDDEN")};',
      'export const getMyWorkV2=async()=>globalThis.__qaCapacityData;',
      'export const getMyWorkerProfileV2=async()=>({worker_id:"FAKE-WORKER",name:"نمونه غیرواقعی",major:"پژوهش",entry_year:"1405",unit:"library"});',
      'export const getMyProfileChangeRequests=async()=>[];',
      'export const assignGroupTask=async args=>{globalThis.__qaGroupCalls.push(args);return {ok:true};};',
      ...['requestProfileChange','reviewProfileChange'].map(name=>
        `export const ${name}=async()=>{throw Error("QA_NO_REAL_BACKEND")};`),
    ].join('\n')

    if(id==='\0qa-operations-no-network')return [
      'export const getAdminWork=async()=>globalThis.__qaCapacityData;',
      ...['getMyWork','setWeeklyDay','setDateException','assignWorkerTask','startMyTask',
        'submitMyTime','reviewWorkerTime'].map(name=>
          `export const ${name}=async()=>{throw Error("QA_NETWORK_FORBIDDEN")};`),
    ].join('\n')
    if(id==='\0qa-lifecycle-no-network')return [
      'export const setWorkerState=async()=>{throw Error("QA_LIFECYCLE_FORBIDDEN")};',
      'export const getWorkerStateHistory=async()=>[];',
    ].join('\n')
  },
}
let dom,vite,Component,Editor,createRoot
before(async()=>{
  dom=new JSDOM('<!doctype html><html lang="fa"><body></body></html>',{
    url:'http://example.invalid/assignment-capacity-qa',pretendToBeVisual:true,
  })
  globalThis.window=dom.window
  globalThis.document=dom.window.document
  globalThis.HTMLElement=dom.window.HTMLElement
  globalThis.IS_REACT_ACT_ENVIRONMENT=true
  ;({createRoot}=await import('react-dom/client'))
  vite=await createServer({plugins:[plugin],server:{middlewareMode:true},
    appType:'custom',logLevel:'error'})
  ;({AdminOperations:Component}=await vite.ssrLoadModule('/src/OperationsWorkspace.jsx'))
  ;({default:Editor}=await vite.ssrLoadModule('/src/components/TaskAssignmentEditor.jsx'))
})
after(async()=>{
  await vite?.close()
  dom?.window.close()
  for(const key of ['window','document','HTMLElement','IS_REACT_ACT_ENVIRONMENT','__qaCapacityData'])
    delete globalThis[key]
})
function Wrapper({start}){
  const [navigation,setNavigation]=useState({
    section:'work',workView:start,workerId:worker,historyWorkerId:'',
    historyUnit:'',historyFrom:'',historyTo:'',historyReview:'',
  })
  return createElement(Component,{navigation,setNavigation})
}
async function setup({start='tasks',data=sample()}={}){
  globalThis.__qaCapacityData=data
  globalThis.__qaGroupCalls=[]
  globalThis.__qaDeskCalls=[]
  globalThis.__qaDeskCancels=[]
  globalThis.__qaPermitDeskCancel=false
  globalThis.__qaDeskShifts=[]
  globalThis.__qaPermitDesk=false
  globalThis.__qaDeskReadFail=false
  const host=document.createElement('div')
  document.body.append(host)
  const root=createRoot(host)
  await act(async()=>{root.render(createElement(Wrapper,{start}))})
  const teardown=async()=>{await act(async()=>root.unmount());host.remove()}
  return {host,teardown}
}
const labeledField=(host,label)=>{
  const el=Array.from(host.querySelectorAll('label')).find(x=>x.textContent.includes(label))
  assert.ok(el,`missing label ${label}`)
  return el.querySelector('input,select')
}
async function fill(field,value){
  const setter=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set
  await act(async()=>{setter.call(field,value);field.dispatchEvent(new window.Event('input',{bubbles:true}))})
}

test('manager sees advisory and must explicitly choose work unit before enabled assignment',async()=>{
  const {host,teardown}=await setup()
  try{
    assert.match(host.textContent,/هشدار بیش‌ازظرفیت/)
    assert.match(host.textContent,/مجموع کارهای ثبت‌شده از ظرفیت اعلام‌شده/)
    assert.match(host.textContent,/ظرفیت نفرات انتخابی/)
    const submit=host.querySelector('form.ow-assignment-form button[type="submit"]')
    assert.ok(submit)
    assert.equal(submit.disabled,true,'assignment must not assume the enrollment unit')
    const unit=host.querySelector('select[aria-label="واحد انجام کار"]')
    await act(async()=>{unit.value='research';unit.dispatchEvent(new window.Event('change',{bubbles:true}))})
    assert.equal(submit.disabled,false,'capacity advice does not block a valid explicit work unit')
    assert.match(host.textContent,/واحد انتخاب‌شده به خودِ کار تعلق دارد/)
  }finally{await teardown()}
})
test('no-weekday-record is uncertain, never mislabeled as confirmed absence',async()=>{
  const data=sample()
  data.weekly_slots=[]
  const {host,teardown}=await setup({data})
  try{
    assert.match(host.textContent,/برنامه حضور برای این روز ثبت نشده است/)
    assert.doesNotMatch(host.textContent,/هشدار عدم حضور/)
  }finally{await teardown()}
})
test('one-day zero-availability overrides recurring slot with warning',async()=>{
  const data=sample()
  data.exceptions=[{worker_id:worker,local_date:date,kind:'unavailable',intervals:[]}]
  const {host,teardown}=await setup({data})
  try{
    assert.match(host.textContent,/هشدار عدم حضور/)
    assert.match(host.textContent,/تغییر موقت همین روز/)
  }finally{await teardown()}
})
test('weekly schedule keeps 28 actions and reveals day-level picker beside Jalali exceptions',async()=>{
 const {host,teardown}=await setup({start:'availability'})
 try{
  assert.equal(host.querySelectorAll('.ow-week-row').length,7)
  assert.equal(host.querySelectorAll('.ow-week-cell').length,28)
  assert.equal(host.querySelectorAll('.ow-week-day-form').length,0)
  assert.ok(host.querySelector('.ow-presence-month'))
  const button=host.querySelector('button[aria-label="ویرایش برنامه شنبه نوبت 1"]')
  assert.ok(button)
  await act(async()=>button.dispatchEvent(new window.MouseEvent('click',{bubbles:true})))
  const editor=host.querySelector('.ow-week-row-shell > .ow-slot-editor')
  assert.ok(editor,'the selected day shows one accessible editor below its weekly row')
  assert.ok(editor.previousElementSibling.classList.contains('ow-week-row'))
  assert.equal(editor.querySelectorAll('select').length,4,
    'start and end both have native hour/minute selectors')
  assert.equal(host.querySelectorAll('.ow-week-day-form').length,0)
  assert.equal(editor.querySelector('button[aria-label="ذخیره همین روز"]').disabled,false)
  await act(async()=>host.querySelector('.ow-month-day.is-today')
    .dispatchEvent(new window.MouseEvent('click',{bubbles:true})))
  const exceptionForm=host.querySelector('.ow-exception-inline')
  assert.ok(exceptionForm)
  const absent=exceptionForm.querySelectorAll('input[name="exception-kind"]')[1]
  await act(async()=>absent.dispatchEvent(new window.MouseEvent('click',{bubbles:true})))
  assert.match(exceptionForm.textContent,/ظرفیت این روز با/)
 }finally{await teardown()}
})
test('invalid local selected-hour interval blocks weekly saving',async()=>{
 const {host,teardown}=await setup({start:'availability'})
 try{
  const day=host.querySelector('button[aria-label="ویرایش برنامه شنبه نوبت 1"]')
  await act(async()=>day.dispatchEvent(new window.MouseEvent('click',{bubbles:true})))
  const form=host.querySelector('.ow-slot-editor')
  const startHour=form.querySelector('select[aria-label="ساعت شروع"]')
  const endHour=form.querySelector('select[aria-label="ساعت پایان"]')
  assert.ok(startHour&&endHour)
  await act(async()=>{
    startHour.value='14'
    startHour.dispatchEvent(new window.Event('change',{bubbles:true}))
  })
  await act(async()=>{
    endHour.value='12'
    endHour.dispatchEvent(new window.Event('change',{bubbles:true}))
  })
  assert.match(form.textContent,/پایان هر بازه باید بعد از شروع/)
  assert.equal(form.querySelector('button[aria-label="ذخیره همین روز"]').disabled,true)
 }finally{await teardown()}
})

test('group assignment submits a single atomic manager RPC with one standard duration for each selected member',async()=>{
 const data=sample()
 data.workers.push({id:'FAKE-WORKER-SECOND',name:'نمونه دوم',unit:'research',state:'active'})
 const {host,teardown}=await setup({data})
 try {
  const checkbox=Array.from(host.querySelectorAll('.ow-worker-option-list input[type="checkbox"]'))[1]
  assert.ok(checkbox,'group member selector exists')
  await act(async()=>checkbox.dispatchEvent(new window.MouseEvent('click',{bubbles:true})))
  assert.match(host.textContent,/۲ نفر انتخاب‌شده/)
  const title=labeledField(host,'عنوان کار')
  await fill(title,'مرتب‌سازی گروهی منابع کتابخانه')
  const short=labeledField(host,'علت واگذاری امروز یا فردا')
  await fill(short,'آماده‌سازی سریع و هماهنگ منابع امروز')
  const unit=host.querySelector('select[aria-label="واحد انجام کار"]')
  await act(async()=>{unit.value='public_relations';unit.dispatchEvent(new window.Event('change',{bubbles:true}))})
  const form=host.querySelector('.ow-assignment-form')
  await act(async()=>form.dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true})))
  assert.equal(globalThis.__qaGroupCalls.length,1)
  const payload=globalThis.__qaGroupCalls[0]
  assert.deepEqual(new Set(payload.workerIds),new Set([worker,'FAKE-WORKER-SECOND']))
  assert.equal(payload.minutes,'60')
  assert.equal(payload.title,'مرتب‌سازی گروهی منابع کتابخانه')
  assert.equal(payload.unit,'public_relations','unit comes from manager selection not either member signup unit')
 }finally{await teardown()}
})

test('library desk template requires explicit duration and blocks >2 in one group without backend writes',async()=>{
 const data=sample()
 data.workers.push(
  {id:'FAKE-B',name:'دانشجو نمونه دوم',unit:'research',state:'active'},
  {id:'FAKE-C',name:'دانشجو نمونه سوم',unit:'public_relations',state:'active'},
 )
 const {host,teardown}=await setup({data})
 try{
  const unit=host.querySelector('select[aria-label="واحد انجام کار"]')
  await act(async()=>{unit.value='library';unit.dispatchEvent(new window.Event('change',{bubbles:true}))})
  const template=Array.from(host.querySelectorAll('.ow-library-template-panel button'))
    .find(el=>el.textContent.includes('استفاده از شرح وظیفه آماده'))
  assert.ok(template)
  await act(async()=>template.dispatchEvent(new window.MouseEvent('click',{bubbles:true})))
  assert.match(labeledField(host,'عنوان کار').value,/خدمات جاری/)
  assert.match(labeledField(host,'شرح مورد انتظار').value,/ثبت امانت/)
  assert.equal(host.querySelector('.ow-estimate-input'),null,
   'routine duration is derived from explicit start/end, never a guessed hour')
  assert.match(host.textContent,/نوبت‌های ثبت‌شده همین روز/)
  assert.equal(host.querySelector('.ow-desk-duration strong').textContent,'پس از تعیین ساعت')
  const thirdParty=Array.from(host.querySelectorAll('.ow-worker-option-list input[type="checkbox"]'))
  assert.equal(thirdParty.length,3)
  await act(async()=>{
   thirdParty[1].dispatchEvent(new window.MouseEvent('click',{bubbles:true}))
   thirdParty[2].dispatchEvent(new window.MouseEvent('click',{bubbles:true}))
  })
  assert.match(host.textContent,/حداکثر دو نفر/)
  const form=host.querySelector('.ow-assignment-form')
  const submit=form.querySelector('button[type="submit"]')
  assert.equal(submit.disabled,true)
  await act(async()=>form.dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true})))
  assert.equal(globalThis.__qaGroupCalls.length,0,'no group task must be created')
  await act(async()=>thirdParty[2].dispatchEvent(new window.MouseEvent('click',{bubbles:true})))
  const start=host.querySelector('input[aria-label="شروع نوبت کتابخانه"]')
  const end=host.querySelector('input[aria-label="پایان نوبت کتابخانه"]')
  await fill(start,'09:00')
  await fill(end,'12:00')
  assert.match(host.textContent,/۱۸۰ دقیقه/)
  assert.equal(submit.disabled,false,'two workers with validated times can be submitted to the desk booking RPC')
  assert.equal(globalThis.__qaGroupCalls.length,0)
  globalThis.__qaPermitDesk=true
  await fill(labeledField(host,'علت واگذاری امروز یا فردا'),'آزمایش واگذاری نوبت امروز به دانشجوکارها')
  await act(async()=>form.dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true})))
  assert.equal(globalThis.__qaDeskCalls.length,1)
  assert.deepEqual(globalThis.__qaDeskCalls[0].workerIds,[worker,'FAKE-B'])
  assert.equal(globalThis.__qaDeskCalls[0].startMinute,540)
  assert.equal(globalThis.__qaDeskCalls[0].endMinute,720)
  assert.equal(globalThis.__qaGroupCalls.length,0,'the generic group RPC must NEVER be called for desk shifts')
 }finally{await teardown()}
})

test('routine booking fails closed when server shift read fails or the same worker has an overlapping shift',async()=>{
 const {host,teardown}=await setup()
 try{
  const unit=host.querySelector('select[aria-label="واحد انجام کار"]')
  await act(async()=>{unit.value='library';unit.dispatchEvent(new window.Event('change',{bubbles:true}))})
  const template=host.querySelector('.ow-library-template-panel button')
  await act(async()=>template.dispatchEvent(new window.MouseEvent('click',{bubbles:true})))
  const start=host.querySelector('input[aria-label="شروع نوبت کتابخانه"]')
  const end=host.querySelector('input[aria-label="پایان نوبت کتابخانه"]')
  await fill(start,'09:00')
  await fill(end,'10:00')
  const submit=host.querySelector('form.ow-assignment-form button[type="submit"]')
  assert.equal(submit.disabled,false)
  globalThis.__qaDeskShifts=[{id:'FAKE-SHIFT',worker_id:worker,state:'scheduled',
    start_minute:540,end_minute:600}]
  await act(async()=>host.querySelector('.ow-library-template-panel button').dispatchEvent(
    new window.MouseEvent('click',{bubbles:true})))
  await fill(host.querySelector('input[aria-label="شروع نوبت کتابخانه"]'),'09:00')
  await fill(host.querySelector('input[aria-label="پایان نوبت کتابخانه"]'),'10:00')
  assert.equal(submit.disabled,true,'client must reject clearly conflicting existing shift')
  globalThis.__qaDeskReadFail=true
  await act(async()=>host.querySelector('.ow-library-template-panel button').dispatchEvent(
    new window.MouseEvent('click',{bubbles:true})))
  assert.match(host.textContent,/دریافت نوبت‌ها ممکن نیست/)
  assert.equal(submit.disabled,true,'missing RPC blocks the booking path')
  assert.equal(globalThis.__qaDeskCalls.length,0)
  assert.equal(globalThis.__qaGroupCalls.length,0)
 } finally{await teardown()}
})

test('committed group assignment cannot be submitted twice when post-save refresh fails',async()=>{
 const host=document.createElement('div')
 document.body.append(host)
 const root=createRoot(host)
 let closeCount=0
 globalThis.__qaGroupCalls=[]
 const workers=[
  {id:'FAKE-FIRST',name:'عضو ساختگی اول',unit:'library',state:'active'},
  {id:'FAKE-SECOND',name:'عضو ساختگی دوم',unit:'research',state:'active'},
 ]
 try{
  await act(async()=>root.render(createElement(Editor,{
   workers,data:{workers,tasks:[],weekly_slots:[],exceptions:[]},
   defaultWorkerId:'FAKE-FIRST',onSaved:async()=>{throw Error('SYNTHETIC_REFRESH_FAILURE')},
   onClose:()=>{closeCount++},
  })))
  const second=host.querySelectorAll('.ow-worker-option-list input[type="checkbox"]')[1]
  await act(async()=>second.dispatchEvent(new window.MouseEvent('click',{bubbles:true})))
  await fill(labeledField(host,'عنوان کار'),'وظیفه مشترک کاملاً ساختگی')
  await fill(labeledField(host,'علت واگذاری امروز یا فردا'),'دلیل ساختگی قابل قبول برای واگذاری سریع')
  const unit=host.querySelector('select[aria-label="واحد انجام کار"]')
  await act(async()=>{unit.value='library';unit.dispatchEvent(new window.Event('change',{bubbles:true}))})
  const form=host.querySelector('form.ow-assignment-form')
  await act(async()=>form.dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true})))
  assert.equal(globalThis.__qaGroupCalls.length,1)
  assert.match(host.textContent,/واگذاری با موفقیت ثبت شد؛ فقط تازه‌سازی فهرست ناموفق بود/)
  assert.equal(closeCount,0)
  const submit=Array.from(form.querySelectorAll('button')).find(b=>b.type==='submit')
  assert.equal(submit.disabled,true,'must not allow a duplicate after confirmed commit')
  await act(async()=>form.dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true})))
  assert.equal(globalThis.__qaGroupCalls.length,1)
 }finally{await act(async()=>root.unmount());host.remove()}
})

const receiptId=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const receiptWorkers=[{id:receiptId(10),name:'نمونه اول',unit:'library',state:'active'},{id:receiptId(11),name:'نمونه دوم',unit:'research',state:'active'}]
async function receiptEditorFixture(write,{route='editor',portOverride}={}){
 const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+3)
 const day=d.toISOString().slice(0,10)
 const data={workers:receiptWorkers,tasks:[],weekly_slots:[],exceptions:[],time_entries:[]}
 globalThis.__qaCapacityData=data;globalThis.__qaGroupCalls=[];globalThis.__qaDeskCalls=[];globalThis.__qaDeskCancels=[]
 globalThis.__qaDeskReadFail=false;globalThis.__qaDeskShifts=[];globalThis.__qaPermitDesk=true;globalThis.__qaPermitDeskCancel=true
 const calls=[];let saved=0,closed=0,key=100
 const session=createDirectAssignmentSession({makeId:()=>receiptId(key++),write:p=>{calls.push(p);return write(p)},read:async()=>({found:false})})
 session.setAccess({status:'verified',actorId:receiptId(1)})
 const host=document.createElement('div');document.body.append(host);const root=createRoot(host)
 let redraw
 function Harness(){
  const [nav,setNav]=useState({section:'work',workView:'tasks',workerId:receiptWorkers[0].id})
  const [,setVersion]=useState(0);redraw=()=>setVersion(v=>v+1)
  const port=portOverride??{snapshot:session.snapshot(),submit:async draft=>{const p=session.submit(draft);redraw();const result=await p;redraw();return result}}
  return route==='workspace'?createElement(Component,{navigation:nav,setNavigation:setNav,assignmentReceiptPort:port}):
   createElement(Editor,{workers:receiptWorkers,data,defaultWorkerId:receiptWorkers[0].id,defaultDate:day,assignmentReceiptPort:port,onSaved:()=>{saved++},onClose:()=>{closed++}})
 }
 await act(async()=>root.render(createElement(Harness)))
 const unit=async()=>{const select=host.querySelector('select[aria-label="واحد انجام کار"]');await act(async()=>{select.value='library';select.dispatchEvent(new window.Event('change',{bubbles:true}))})}
 const submit=async()=>{const form=host.querySelector('form.ow-assignment-form');await act(async()=>form.dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true})))}
 const finish=async()=>{session.dispose();await act(async()=>root.unmount());host.remove()}
 return {host,session,calls,unit,submit,finish,redraw:async()=>{await act(async()=>redraw())},counts:()=>({saved,closed}),day}
}
test('actual single editor passes exact typed draft to session; unknown blocks duplicate and legacy writer',async()=>{
 const m=await receiptEditorFixture(async()=>{throw Error('synthetic response lost')})
 try{
  await m.unit();await fill(labeledField(m.host,'عنوان کار'),'عنوان معتبر نمونه');await fill(labeledField(m.host,'شرح مورد انتظار'),'شرح کامل نمونه')
  await m.submit()
  assert.equal(m.session.snapshot().state,'unknown');assert.equal(m.calls.length,1)
  assert.equal(m.calls[0].p_kind,'direct');assert.equal(m.calls[0].p_estimate_minutes,60);assert.equal(m.calls[0].p_planned_date,m.day)
  assert.equal(m.calls[0].p_instructions,'شرح کامل نمونه');assert.deepEqual(m.calls[0].p_worker_ids,[receiptWorkers[0].id])
  assert.equal(m.host.querySelector('fieldset').disabled,true)
  assert.equal(m.host.querySelector('button[type="submit"]').disabled,true)
  await m.submit();assert.equal(m.calls.length,1);assert.deepEqual(m.counts(),{saved:0,closed:0})
  assert.equal(globalThis.__qaGroupCalls.length,0);assert.equal(globalThis.__qaDeskCalls.length,0)
 }finally{await m.finish()}
})
test('real workspace inline editor propagates fixture port; group rejection preserves draft for revision',async()=>{
 const m=await receiptEditorFixture(async()=>fixtureVerifiedRollback('worker_not_eligible_for_term'),{route:'workspace'})
 try{
  await m.unit();const checkboxes=m.host.querySelectorAll('.ow-worker-option-list input[type="checkbox"]')
  await act(async()=>checkboxes[1].click());await fill(labeledField(m.host,'عنوان کار'),'عنوان گروهی نمونه')
  await fill(labeledField(m.host,'علت واگذاری امروز یا فردا'),'دلیل معتبر آزمایشی')
  await m.submit()
  assert.equal(m.session.snapshot().state,'rejected');assert.equal(m.calls.length,1);assert.equal(m.calls[0].p_worker_ids.length,2)
  assert.equal(globalThis.__qaGroupCalls.length,0)
  assert.ok(m.session.reviseRejected());await m.redraw()
  assert.equal(labeledField(m.host,'عنوان کار').value,'عنوان گروهی نمونه');assert.equal(m.host.querySelector('fieldset').disabled,false)
 }finally{await m.finish()}
})
test('real desk editor uses interval payload and never legacy booking or cancel',async()=>{
 const m=await receiptEditorFixture(async p=>({ok:true,request_id:p.p_request_id,kind:'desk',result:{ok:true,assigned:p.p_worker_ids.map((worker_id,i)=>({worker_id,task_id:receiptId(200+i)})),shift_date:p.p_planned_date,start_minute:p.p_start_minute,end_minute:p.p_end_minute,minutes_per_worker:p.p_end_minute-p.p_start_minute}}))
 try{
  await m.unit();const template=m.host.querySelector('.ow-library-template-panel button')
  await act(async()=>template.click())
  await fill(m.host.querySelector('input[aria-label="شروع نوبت کتابخانه"]'),'09:00')
  await fill(m.host.querySelector('input[aria-label="پایان نوبت کتابخانه"]'),'10:00')
  await m.submit()
  assert.equal(m.session.snapshot().state,'confirmed');assert.equal(m.calls.length,1);assert.equal(m.calls[0].p_kind,'desk')
  assert.equal(m.calls[0].p_start_minute,540);assert.equal(m.calls[0].p_end_minute,600);assert.equal(m.calls[0].p_estimate_minutes,null)
  assert.equal(globalThis.__qaDeskCalls.length,0);assert.equal(globalThis.__qaDeskCancels.length,0);assert.deepEqual(m.counts(),{saved:0,closed:0})
 }finally{await m.finish()}
})
test('missing fixture snapshot blocks real editor; no fallback even under synthetic submit event',async()=>{
 const m=await receiptEditorFixture(async()=>{throw Error('MUST_NOT_WRITE')},{portOverride:{}})
 try{
  await m.unit();await fill(labeledField(m.host,'عنوان کار'),'عنوان معتبر نمونه')
  await m.submit();assert.equal(m.calls.length,0)
  assert.equal(m.host.querySelector('button[type="submit"]').disabled,true)
  assert.deepEqual(m.counts(),{saved:0,closed:0})
 }finally{await m.finish()}
})

test('V2 editor uses only explicit existing-shift cancellation capability, not the legacy RPC',async()=>{
 const calls=[]
 const shiftId=receiptId(301)
 const port={version:2,snapshot:{state:'idle'},submit:async()=>{throw Error('UNEXPECTED_ASSIGNMENT')},
  cancelExistingShift:async args=>{
   calls.push(args)
   globalThis.__qaDeskShifts=globalThis.__qaDeskShifts.map(s=>s.id===args.shiftId?{...s,state:'cancelled'}:s)
   return {ok:true,state:'cancelled'}
  }}
 const m=await receiptEditorFixture(async()=>{throw Error('MUST_NOT_WRITE')},{portOverride:port})
 try{
  globalThis.__qaDeskShifts=[{id:shiftId,worker_id:receiptWorkers[0].id,state:'scheduled',start_minute:540,end_minute:600}]
  await m.unit()
  await act(async()=>m.host.querySelector('.ow-library-template-panel button').click())
  const trigger=m.host.querySelector('.ow-desk-cancel-trigger')
  assert.ok(trigger);assert.equal(trigger.disabled,false)
  await act(async()=>trigger.click())
  await fill(m.host.querySelector('input[aria-label="علت لغو نوبت"]'),'دلیل لغو معتبر')
  const confirm=m.host.querySelector('.ow-desk-cancel-actions .report-btn--primary')
  port.snapshot={state:'reserved'};await m.redraw()
  assert.equal(confirm.disabled,true)
  // Even a synthetic event must not dispatch an existing-shift cancellation.
  await act(async()=>confirm.dispatchEvent(new window.MouseEvent('click',{bubbles:true})))
  assert.equal(calls.length,0)
  port.snapshot={state:'idle'};await m.redraw()
  await act(async()=>m.host.querySelector('.ow-desk-cancel-actions .report-btn--primary').click())
  assert.deepEqual(calls,[{shiftId,reason:'دلیل لغو معتبر'}])
  assert.equal(globalThis.__qaDeskCancels.length,0)
  assert.equal(globalThis.__qaDeskCalls.length,0)
  assert.equal(m.calls.length,0)
  assert.equal(m.host.querySelector('.ow-desk-cancel-trigger'),null)
  assert.deepEqual(m.counts(),{saved:1,closed:0})
 }finally{await m.finish()}
})
test('receipt editor without explicit existing-shift cancellation capability stays blocked',async()=>{
 const port={version:2,snapshot:{state:'idle'},submit:async()=>{throw Error('MUST_NOT_WRITE')}}
 const m=await receiptEditorFixture(async()=>{throw Error('MUST_NOT_WRITE')},{portOverride:port})
 try{
  globalThis.__qaDeskShifts=[{id:receiptId(302),worker_id:receiptWorkers[0].id,state:'scheduled',start_minute:540,end_minute:600}]
  await m.unit()
  await act(async()=>m.host.querySelector('.ow-library-template-panel button').click())
  const trigger=m.host.querySelector('.ow-desk-cancel-trigger')
  assert.ok(trigger);assert.equal(trigger.disabled,true)
  await act(async()=>trigger.dispatchEvent(new window.MouseEvent('click',{bubbles:true})))
  assert.equal(m.host.querySelector('.ow-desk-cancel-confirm'),null)
  assert.equal(globalThis.__qaDeskCancels.length,0)
 }finally{await m.finish()}
})

test('actual assignment editor routes an independent window through the scoped port, not legacy day/desk',async()=>{
 const calls=[]
 const port={version:3,snapshot:{state:'idle'},submit:()=>assert.fail('legacy assignment'),
  windowActions:{ready:true,submit:async(method,payload)=>{calls.push({method,payload})}},
  batchWorkspace:{contextFor:()=>({term:{id:receiptId(50),start_date:'2000-01-01',end_date:'2099-12-31'}})}}
 const m=await receiptEditorFixture(async()=>assert.fail('legacy writer'),{portOverride:port})
 try{
  await m.unit()
  const mode=labeledField(m.host,'نوع زمان‌بندی')
  await act(async()=>{mode.value='single_report_window';mode.dispatchEvent(new window.Event('change',{bubbles:true}))})
  await fill(labeledField(m.host,'عنوان کار'),'عنوان کار بازه‌ای نمونه')
  await fill(labeledField(m.host,'شرح مورد انتظار'),'شرح نمونه')
  await m.submit()
  assert.equal(calls.length,1);assert.equal(calls[0].method,'assignWindowTask')
  assert.equal(calls[0].payload.start,m.day);assert.equal(calls[0].payload.end,m.day)
  assert.equal(calls[0].payload.workerId,receiptWorkers[0].id)
  assert.equal(calls[0].payload.termId,receiptId(50))
  assert.equal(m.calls.length,0);assert.equal(globalThis.__qaGroupCalls.length,0);assert.equal(globalThis.__qaDeskCalls.length,0)
 }finally{await m.finish()}
})
