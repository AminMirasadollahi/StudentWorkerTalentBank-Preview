import {useManagerDraftWarning,useManagerRetainedState} from '../lib/managerDraftGuard.mjs'
import {Fragment,useEffect,useMemo,useRef,useState} from 'react'
import JalaliDatePicker from './JalaliDatePicker'
import {assignWorkerTask} from '../lib/operations'
import {assignGroupTask,assignLibraryDeskShift,cancelLibraryDeskShift,getLibraryDeskShifts} from '../lib/operationsV2'
import {formatTaskSchedule} from '../lib/taskSchedule.mjs'
import {assessAssignmentCapacity,validIsoDay} from '../lib/assignmentCapacity.mjs'
import {LIBRARY_DESK_TEMPLATE,canDraftLibraryDeskGroup} from '../lib/libraryDeskTemplate.mjs'
import {deskInterval,minuteClock,projectDeskCoverage,visibleDeskShifts} from '../lib/libraryDeskShifts.mjs'
import {canonicalAssignmentPrerequisites} from '../lib/assignmentPrerequisites.mjs'
import {managerIdentityLabel} from '../lib/managerIdentityLabel.mjs'
import AssignmentWorkerPicker from './AssignmentWorkerPicker.jsx'

const fa=new Intl.NumberFormat('fa-IR')
const clockFa=minute=>minuteClock(minute).replace(/[0-9]/g,digit=>'۰۱۲۳۴۵۶۷۸۹'[Number(digit)])
const persianDate=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'})
const localToday=()=>{
 const parts=Object.fromEntries(persianDate.formatToParts(new Date()).map(x=>[x.type,x.value]))
 return [parts.year,parts.month,parts.day].join('-')
}
const dayAfter=(date,increment)=>{const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+increment);return d.toISOString().slice(0,10)}
const unitNames={library:'کتابخانه',research:'پژوهش',public_relations:'روابط عمومی'}
export default function TaskAssignmentEditor({workers=[],data={},defaultDate,defaultWorkerId='',onSaved,onClose,onCancel,assignmentReceiptPort=null,retentionKey=null}) {
 // Opt-in fixture-only seam. Production callers do not supply this port.
 // A missing/invalid snapshot in port mode is blocked, never a legacy fallback.
 const receiptMode=assignmentReceiptPort!==null
 const atomicMode=assignmentReceiptPort?.version===3
 const policyRequiresAtomic=import.meta.env?.VITE_SWTB23_WORKER_POLICY_RELEASE==='true'
 const receiptBlocked=(receiptMode&&assignmentReceiptPort?.snapshot?.state!=='idle')||(policyRequiresAtomic&&!atomicMode)
 // Existing-shift cancellation is distinct from cancelling a V2 intent.
 // Only an explicitly supplied, scoped V2 capability may perform it.
 const receiptCancelAllowed=[2,3].includes(assignmentReceiptPort?.version)&&!receiptBlocked&&
   typeof assignmentReceiptPort?.cancelExistingShift==='function'
 const typedDesk=['synthetic-review','typed-release'].includes(assignmentReceiptPort?.deskCancelPort?.mode)?assignmentReceiptPort.deskCancelPort:null
 const deskCancelAllowed=typedDesk?(!receiptBlocked&&typedDesk.canStart===true):(!receiptMode&&!policyRequiresAtomic)||receiptCancelAllowed
 const Fields=receiptMode?'fieldset':Fragment
 const fieldProps=receiptMode?{disabled:receiptBlocked,style:{border:0,margin:0,padding:0,minWidth:0}}:{}
 const windowActions=assignmentReceiptPort?.windowActions
 const windowContext=assignmentReceiptPort?.batchWorkspace?.contextFor?.(data)
 const seed=assignmentReceiptPort?.initialPayload
 const draft=useManagerRetainedState(retentionKey,assignmentReceiptPort?.editorRevision??0,()=>({workerIds:seed?[...seed.p_worker_ids]:defaultWorkerId?[defaultWorkerId]:[],prerequisiteIds:seed?.p_prerequisites?[...seed.p_prerequisites]:[],date:seed?.p_planned_date||defaultDate||localToday(),title:seed?.p_title??'',instructions:seed?.p_instructions??'',estimate:seed?.p_estimate_minutes==null?'60':String(seed.p_estimate_minutes),taskUnit:seed?.p_unit_code??'',libraryTemplateSelected:seed?.p_kind==='desk',deskStart:seed?.p_start_minute==null?'':minuteClock(seed.p_start_minute),deskEnd:seed?.p_end_minute==null?'':minuteClock(seed.p_end_minute),reason:seed?.p_short_notice_reason??'',scheduleMode:'legacy_day',windowEnd:''}),!seed&&(!receiptMode||assignmentReceiptPort?.syntheticSharedOwner===true||['idle','checking'].includes(assignmentReceiptPort?.snapshot?.state)))
 const {workerIds,prerequisiteIds,date,title,instructions,estimate,taskUnit,libraryTemplateSelected,deskStart,deskEnd,reason,scheduleMode,windowEnd}=draft.value
 const windowMode=scheduleMode==='single_report_window'
 const field=name=>next=>draft.change(previous=>({...previous,[name]:typeof next==='function'?next(previous[name]):next}))
 const [setWorkerIds,setPrerequisiteIds,setDate,setTitle,setInstructions,setEstimate,setTaskUnit,setLibraryTemplateSelected,setDeskStart,setDeskEnd,setReason]=['workerIds','prerequisiteIds','date','title','instructions','estimate','taskUnit','libraryTemplateSelected','deskStart','deskEnd','reason'].map(field)
 const [prerequisiteSearch,setPrerequisiteSearch]=useState('')
 const prerequisiteTasks=useMemo(()=>{
  const byId=new Map()
  for(const task of data.tasks||[]){try{const [id]=canonicalAssignmentPrerequisites([task.id]);byId.set(id,task)}catch{/* malformed IDs are not selectable */}}
  return byId
 },[data.tasks])
 const prerequisiteOptions=[...prerequisiteTasks.entries()].filter(([id,t])=>prerequisiteIds.includes(id)||String(t.title||'').toLocaleLowerCase('fa-IR').includes(prerequisiteSearch.trim().toLocaleLowerCase('fa-IR')))
 const missingPrerequisites=prerequisiteIds.filter(id=>!prerequisiteTasks.has(id))
 const togglePrerequisite=id=>setPrerequisiteIds(prev=>prev.includes(id)?prev.filter(x=>x!==id):prev.length<20?[...prev,id]:prev)
 const [deskRevision,setDeskRevision]=useState(0)
 const [deskRead,setDeskRead]=useState({date:'',state:'idle',shifts:[]})
 const [cancelDraft,setCancelDraft]=useState(null)
 const cancelPanelRef=useRef(null)
 // Reveal the explicit confirmation once on opening, never on each keystroke.
 // Focus and scrolling are presentation only; do not call the cancellation writer.
 useEffect(()=>{
  if(!cancelDraft?.id)return
  const panel=cancelPanelRef.current
  panel?.scrollIntoView?.({block:'nearest',inline:'nearest'})
  panel?.querySelector('input')?.focus({preventScroll:true})
 },[cancelDraft?.id])
 const [cancelBusy,setCancelBusy]=useState(false)
 const [cancelError,setCancelError]=useState('')
 const cancelLock=useRef(false)
 const submitLock=useRef(false)
 const [busy,setBusy]=useState(false)
 const [committed,setCommitted]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 useManagerDraftWarning({workerIds,date,title,instructions,estimate,taskUnit,libraryTemplateSelected,deskStart,deskEnd,reason,prerequisiteIds,scheduleMode,windowEnd},!committed&&(!draft.retained||Boolean(cancelDraft)||busy||cancelBusy),Boolean(cancelDraft)||busy||cancelBusy)
 const selected=workers.filter(w=>workerIds.includes(w.id)&&w.state==='active')
 const shortNotice=date<dayAfter(localToday(),2)
 const routineGroupOk=canDraftLibraryDeskGroup(taskUnit,libraryTemplateSelected,selected.length)
 const interval=libraryTemplateSelected?deskInterval(deskStart,deskEnd):null
 const estimateInt=libraryTemplateSelected?(interval?.minutes??NaN):Number(estimate)
 const estimateValid=Number.isInteger(estimateInt)&&estimateInt>=1&&estimateInt<=1440
 const deskVerified=libraryTemplateSelected&&deskRead.date===date&&deskRead.state==='ready'&&(!typedDesk||typedDesk.readReady===true&&deskRead.readRevision===typedDesk.readRevision)
 const deskCoverage=projectDeskCoverage(
   deskRead.shifts,selected.map(w=>w.id),
   interval?.startMinute,interval?.endMinute)
 useEffect(()=>{setCancelDraft(null);setCancelError('')},[date])
 const deskCanSubmit=!libraryTemplateSelected||
   (deskVerified&&interval!==null&&deskCoverage.allowed)
 useEffect(()=>{
  if(!libraryTemplateSelected||taskUnit!=='library'||!date){
    setDeskRead({date:'',state:'idle',shifts:[]})
    return
  }
  // The parent can begin a fresh scoped work read before the new data arrives.
  // The revision alone does not change when that read settles. Wait for readiness
  // and re-read the exact day when it becomes available; never use the old list.
  if(typedDesk&&typedDesk.readReady!==true){setDeskRead({date,state:'loading',shifts:[]});return}
  let active=true
  setDeskRead({date,state:'loading',shifts:[]})
  const read=typedDesk?()=>typedDesk.read(date):()=>getLibraryDeskShifts({from:date,to:date})
  Promise.resolve().then(read).then(result=>{
    if(!active)return
    if(result?.ok!==true||!Array.isArray(result.shifts))throw Error('invalid_shift_read')
    setDeskRead({date,state:'ready',shifts:result.shifts,envelope:typedDesk?result:null,readRevision:typedDesk?.readRevision})
  }).catch(()=>{
    if(active)setDeskRead({date,state:'error',shifts:[]})
  })
  return ()=>{active=false}
 },[date,libraryTemplateSelected,taskUnit,deskRevision,typedDesk?.readRevision,typedDesk?.readReady,Boolean(typedDesk)])
 const applyLibraryTemplate=()=>{
  setTaskUnit(LIBRARY_DESK_TEMPLATE.unit)
  setTitle(LIBRARY_DESK_TEMPLATE.title)
  setInstructions(LIBRARY_DESK_TEMPLATE.instructions)
  // A desk shift is not an arbitrary 60-minute task. Require the manager
  // to enter the actual planned per-person duration explicitly.
  setEstimate('')
  setDeskStart('')
  setDeskEnd('')
  setDeskRevision(v=>v+1)
  setLibraryTemplateSelected(true)
  setCommitted(false)
 }
 const capacity=useMemo(()=>selected.map(w=>({
  id:w.id,name:w.name,
  result:assessAssignmentCapacity(data,{workerId:w.id,date,estimateMinutes:Number.isInteger(estimateInt)?estimateInt:0})
 })),[data,date,estimateInt,workers,workerIds])
 const windowValid=Boolean(windowActions?.ready&&windowContext?.term&&selected.length===1&&validIsoDay(date)&&validIsoDay(windowEnd)&&date>=windowContext.term.start_date&&windowEnd>=date&&windowEnd<=windowContext.term.end_date&&!missingPrerequisites.length)
 const issues=capacity.filter(c=>['overbooked','unavailable','not_configured','unknown'].includes(c.result.code))
 const toggle=id=>setWorkerIds(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id])
 const submit=async event=>{
  event.preventDefault()
  if((!atomicMode&&prerequisiteIds.length>0)||receiptBlocked||submitLock.current||cancelLock.current||busy||committed||!Object.hasOwn(unitNames,taskUnit)||
    selected.length===0||selected.length!==workerIds.length||date<localToday()||
    (!windowMode&&!routineGroupOk)||!estimateValid||(!windowMode&&!deskCanSubmit)||windowMode&&!windowValid)return
  if(!windowMode)draft.clear()
  submitLock.current=true
  setBusy(true);setError('');setNotice('')
  try {
    if(windowMode){
      await windowActions.submit('assignWindowTask',{workerId:selected[0].id,termId:windowContext.term.id,unit:taskUnit,title:title.trim(),instructions,start:date,end:windowEnd,minutes:estimateInt,shortNoticeReason:reason||null,prerequisites:canonicalAssignmentPrerequisites(prerequisiteIds)})
      setCommitted(true);draft.clear();setNotice('واگذاری بازه‌ای ثبت شد؛ گزارش واقعی فقط پس از بررسی مدیر ساعت محسوب می‌شود.')
      try{const r=await onSaved?.();if(r===false)throw Error('REFRESH_ONLY_FAILURE');onClose?.()}catch{setNotice('واگذاری ثبت شده است؛ فقط تازه‌سازی فهرست ناموفق بود.')}
      return
    }
    if(receiptMode){
      // The session above the route owns the immutable request and receipt.
      // No legacy writer, onSaved, onClose or success UI from this seam.
      if(typeof assignmentReceiptPort?.submit!=='function'){
        setError('مسیر آزمایشی واگذاری آماده نیست. هیچ درخواست جدیدی ارسال نشد.')
        return
      }
      const outcome=await assignmentReceiptPort.submit({
        kind:libraryTemplateSelected?'desk':'direct',
        workerIds:selected.map(w=>w.id),unit:taskUnit,title,instructions,date,
        minutes:libraryTemplateSelected?null:estimateInt,
        startMinute:libraryTemplateSelected?interval.startMinute:null,
        endMinute:libraryTemplateSelected?interval.endMinute:null,
        reason:reason||null,
        ...(atomicMode?{prerequisiteIds:canonicalAssignmentPrerequisites(prerequisiteIds)}:{}),
      })
      if(outcome==='invalid')setError('اطلاعات واگذاری معتبر نیست. پیش‌نویس حفظ شده است.')
      return
    }
    if(libraryTemplateSelected){
      // No generic-task fallback: the server must atomically reserve seats
      // and create the underlying worker tasks with the exact interval.
      await assignLibraryDeskShift({
        workerIds:selected.map(w=>w.id),date,
        startMinute:interval.startMinute,endMinute:interval.endMinute,
        title,instructions,shortNoticeReason:reason,
      })
    }else if(selected.length===1){
      await assignWorkerTask({workerId:selected[0].id,unit:taskUnit,
        title,instructions,date,minutes:estimate,shortNoticeReason:reason})
    } else {
      await assignGroupTask({workerIds:selected.map(w=>w.id),unit:taskUnit,title,instructions,date,
        minutes:estimate,shortNoticeReason:reason})
    }
    // The server mutation is committed; a failed refresh must not be reported
    // as a failed assignment (or allow a second, duplicate submission).
    setCommitted(true)
    setTitle('');setInstructions('');setReason('')
    draft.clear()
    setNotice(libraryTemplateSelected?
      `نوبت ${deskStart} تا ${deskEnd} برای ${fa.format(selected.length)} نفر ثبت شد؛ ساعات پس از بررسی گزارش محاسبه می‌شوند.`:
      selected.length===1?`کار در حوزهٔ ${unitNames[taskUnit]} واگذار شد.`:
      `کار گروهی در حوزهٔ ${unitNames[taskUnit]} برای ${fa.format(selected.length)} نفر ثبت شد؛ ساعت هر نفر مستقل بررسی می‌شود.`)
    try {
      await onSaved?.()
      onClose?.()
    } catch {
      setNotice('واگذاری با موفقیت ثبت شد؛ فقط تازه‌سازی فهرست ناموفق بود. برای مشاهده نتیجه، صفحه را دوباره بارگذاری کنید.')
    }
  } catch(err) {
    if(windowMode){setError(err?.code?'درخواست توسط سرور رد شد؛ تاریخ، عضویت و اطلاعات کار را بررسی کنید.':'نتیجه قطعی نیست. فهرست را بازخوانی کنید و فقط همین درخواست با همین اطلاعات را دوباره بررسی کنید.');return}
    if(receiptMode){
      setError('نتیجه مسیر آزمایشی مشخص نیست. از ثبت مجدد مستقل خودداری کنید.')
      return
    }
    const message=String(err?.message||'')
    setError(message.includes('short_notice_reason_required')?'علت واگذاری نزدیک ضروری است.':
      message.includes('worker_not_active')?'یکی از افراد دیگر فعال نیست.':
      message.includes('invalid_group_members')?'برای واگذاری گروهی ۲ تا ۲۰ دانشجوکار لازم است.':
      message.includes('invalid_unit')?'واحد فعالیت معتبر یا فعال نیست.':
      message.includes('library_desk_capacity_exceeded')?
        'در این بازه ظرفیت دو نفر تکمیل شده است. زمان یا نفرات را اصلاح کنید.':
      message.includes('library_desk_worker_overlap')?
        'حداقل یکی از افراد انتخاب‌شده قبلاً در همین ساعت نوبت کتابخانه دارد.':
      message.includes('invalid_library_desk_interval')?
        'ساعت شروع و پایان نوبت معتبر نیست.':
      message.includes('library_desk_shift_already_started')?
        'ساعت شروع نوبت امروز گذشته است. یک بازه آینده انتخاب کنید.':
      libraryTemplateSelected?
        'تأیید ثبت نوبت دریافت نشد؛ پیش از ارسال دوباره، فهرست نوبت‌ها را بررسی کنید.':
        'واگذاری انجام نشد. اطلاعات را بررسی کنید؛ انتخاب‌ها و توضیحات حفظ شده‌اند.')
    if(libraryTemplateSelected)setDeskRevision(v=>v+1)
  } finally{submitLock.current=false;setBusy(false)}
 }
 const confirmCancel=async shiftId=>{
  const draft=cancelDraft
  const reasonText=typedDesk?String(draft?.reason||'').replace(/^ +| +$/g,''):String(draft?.reason||'').trim()
  if(!deskCancelAllowed||!deskVerified||busy||submitLock.current||cancelLock.current||!draft||
     draft.id!==shiftId||reasonText.length<5||reasonText.length>500||
     !visibleDeskShifts(deskRead.shifts).some(s=>s.id===shiftId)||typedDesk&&!typedDesk.eligible(shiftId,deskRead.envelope))return
  cancelLock.current=true;setCancelBusy(true);setCancelError('')
  try{
   if(typedDesk){
    const result=await typedDesk.submit({shiftId,reason:reasonText},deskRead.envelope)
    if(result==='committed'){setCancelDraft(null);setNotice('لغو نوبت تأیید شد؛ برای بازخوانی اطلاعات، نتیجه را در کارتابل بازیابی تأیید و ببندید.')}
    else if(result==='blocked'||result==='invalid')setCancelError('درخواست ارسال نشد؛ اطلاعات معتبر نوبت و دسترسی را بررسی کنید.')
    else{setCancelDraft(null);setCancelError('نتیجه درخواست را در بخش بازیابی مشترک بررسی کنید؛ درخواست جدید ارسال نکنید.')}
    return
   }
   // Never call the legacy cancellation RPC from an injected receipt editor.
   const cancel=receiptMode?assignmentReceiptPort.cancelExistingShift:cancelLibraryDeskShift
   const result=await cancel({shiftId,reason:reasonText})
   if(result?.ok!==true)throw Error('shift_cancel_not_confirmed')
   setCancelDraft(null)
   setNotice('نوبت و وظیفه مرتبط لغو شدند؛ ظرفیت آزادشده پس از بازخوانی نمایش داده می‌شود.')
   setDeskRead({date,state:'loading',shifts:[]})
   setDeskRevision(v=>v+1)
   // Database commit already succeeded; failure to refresh parent is not a
   // cancellation error and must never retry the mutation.
   try{await onSaved?.()}catch{/* retry a read, never the cancellation */}
  }catch(err){
   const message=String(err?.message||'')
   setCancelError(message.includes('reported_or_started_shift_cannot_be_cancelled')?
    'این نوبت شروع شده یا گزارش دارد و از این مسیر قابل لغو نیست.':
    message.includes('shift_not_available')?
    'نوبت قبلاً لغو شده یا دیگر برای لغو در دسترس نیست.':
    'تأیید لغو دریافت نشد؛ فهرست نوبت‌ها را بازخوانی و پیش از اقدام دوباره بررسی کنید.')
   setDeskRead({date,state:'loading',shifts:[]})
   setDeskRevision(v=>v+1)
  }finally{cancelLock.current=false;setCancelBusy(false)}
 }
 return <form className="ow-assignment-form" onSubmit={submit}>
  <Fields {...fieldProps}>
  {windowActions&&<label className="report-field"><span>نوع زمان‌بندی</span><select value={windowMode?'single_report_window':'legacy_day'} disabled={busy||committed} onChange={e=>{field('scheduleMode')(e.target.value);setLibraryTemplateSelected(false);if(!windowEnd)field('windowEnd')(date)}}><option value="legacy_day">کار روزمحور</option><option value="single_report_window">کار بازه‌ای مستقل (یک گزارش نهایی)</option></select></label>}
  {windowMode&&<p className="ow-muted">این کار برای یک نفر و یک بازه مستقل است؛ زمان استاندارد برای کل کار است، نه هر روز. بازه حضور یا نوبت کتابخانه نیست.</p>}
  {!windowMode&&taskUnit==='library'&&<div className="ow-library-template-panel" aria-label="قالب خدمات جاری کتابخانه">
    <div>
      <strong>مسئولیت ثابت کتابخانه</strong>
      <small>برای پاسخ‌گویی به مراجعان، راهنمایی جست‌وجوی دستی و ثبت موقت امانت و بازگشت کتاب</small>
    </div>
    <button type="button" className="report-btn report-btn--light"
      onClick={applyLibraryTemplate} disabled={busy||committed}>
      {libraryTemplateSelected?'بازنشانی شرح وظیفه ثابت':'استفاده از شرح وظیفه آماده'}
    </button>
    {libraryTemplateSelected&&<p className="ow-library-template-advisory" role="status">
      زمان شروع و پایان نوبت را مشخص کنید؛ ظرفیت نوبت‌های ثبت‌شده برای همان روز بررسی می‌شود.
      اعلام آمادگی حضور، معادل واگذاری کار نیست و فقط گزارش تأییدشده به ساعات قابل‌احتساب اضافه می‌شود.
    </p>}
  </div>}
  <div className="ow-assignment-fields">
    <div className="report-field ow-multi-picker">
      <span>دانشجوکارها</span>
      <AssignmentWorkerPicker workers={workers} selectedIds={workerIds} onToggle={toggle}
        disabled={busy||committed||receiptBlocked||cancelBusy} collapsible/>
    </div>
    <label className="report-field"><span>واحد انجام این کار (الزامی)</span>
      <select required aria-label="واحد انجام کار" value={taskUnit}
        onChange={e=>{setTaskUnit(e.target.value);setLibraryTemplateSelected(false)}}>
        <option value="">انتخاب واحد فعالیت</option>
        {Object.entries(unitNames).map(([code,name])=><option key={code} value={code}>{name}</option>)}
      </select>
    </label>
    <div className="report-field"><span>{windowMode?'شروع بازه (شمسی)':'تاریخ اجرا (شمسی)'}</span>
      <JalaliDatePicker value={date} min={localToday()} onChange={setDate} ariaLabel="تاریخ اجرای کار"/>
    </div>
    {windowMode&&<div className="report-field"><span>پایان بازه (شمسی)</span><JalaliDatePicker value={windowEnd} min={date} max={windowContext?.term?.end_date} onChange={field('windowEnd')} ariaLabel="پایان بازه کار"/></div>}
    {!libraryTemplateSelected&&<label className="report-field ow-estimate-input"><span>{windowMode?'زمان استاندارد کل کار (دقیقه)':'زمان استاندارد هر نفر (دقیقه)'}</span>
      <input type="number" required min="1" max="1440" value={estimate}
        onChange={e=>setEstimate(e.target.value)}/>
    </label>}
    <label className="report-field"><span>عنوان کار</span><input required minLength={3} maxLength={160}
      value={title} onChange={e=>setTitle(e.target.value)} placeholder="عنوان کوتاه و مشخص"/></label>
    <label className="report-field"><span>شرح مورد انتظار</span>
      <input maxLength={3000} value={instructions} onChange={e=>setInstructions(e.target.value)}
        placeholder="خروجی مدنظر"/></label>
  </div>
  {atomicMode&&<details className="ow-context-help">
   <summary>پیش‌نیازها (اختیاری) · {fa.format(prerequisiteIds.length)}</summary>
   <p className="ow-muted">همه وظایف انتخاب‌شده باید تکمیل و تأیید شوند. این مجموعه برای هر نفر از واگذاری گروهی یا نوبت مشترک یکسان است و همراه واگذاری ثبت می‌شود. فهرست به کارهای بارگذاری‌شده محدود است.</p>
   <label className="report-field"><span>جست‌وجوی وظایف بارگذاری‌شده</span><input type="search" value={prerequisiteSearch} onChange={e=>setPrerequisiteSearch(e.target.value)} disabled={busy}/></label>
   <fieldset className="ow-prerequisite-options" disabled={busy||committed||receiptBlocked}>
    <legend>انتخاب پیش‌نیازها (حداکثر ۲۰)</legend>
    {prerequisiteOptions.map(([id,t])=><label key={id}><input type="checkbox" checked={prerequisiteIds.includes(id)} disabled={!prerequisiteIds.includes(id)&&prerequisiteIds.length>=20} onChange={()=>togglePrerequisite(id)}/><span>{t.title} · {formatTaskSchedule(t)} · {workers.find(w=>w.id===t.worker_id)?.name||'دانشجوکار'}{t.state==='completed'?' · تکمیل‌شده':t.state==='cancelled'?' · لغوشده':''}</span></label>)}
    {missingPrerequisites.map(id=><label key={id}><input type="checkbox" checked onChange={()=>togglePrerequisite(id)}/><span>پیش‌نیاز انتخاب‌شده خارج از فهرست فعلی · {id}</span></label>)}
    {!prerequisiteOptions.length&&!missingPrerequisites.length&&<p>وظیفه‌ای در فهرست بارگذاری‌شده یافت نشد.</p>}
   </fieldset>
  </details>}
  {policyRequiresAtomic&&!atomicMode&&<p role="alert">مسیر اتمیک واگذاری در دسترس نیست؛ ثبت جایگزین انجام نمی‌شود.</p>}
  {libraryTemplateSelected&&taskUnit==='library'&&<section className="ow-desk-shift-editor" aria-label="تعیین و بررسی نوبت کتابخانه">
    <div className="ow-desk-shift-heading">
      <strong>نوبت کاری مشخص</strong>
      <span>مبنای ظرفیت: هم‌پوشانی واقعی ساعت‌ها، حداکثر دو نفر</span>
    </div>
    <div className="ow-desk-clock-fields">
      <label className="report-field">
        <span>شروع نوبت</span>
        <input type="time" aria-label="شروع نوبت کتابخانه" required
          value={deskStart} onChange={e=>setDeskStart(e.target.value)}/>
      </label>
      <label className="report-field">
        <span>پایان نوبت</span>
        <input type="time" aria-label="پایان نوبت کتابخانه" required
          value={deskEnd} onChange={e=>setDeskEnd(e.target.value)}/>
      </label>
      <div className="ow-desk-duration" aria-live="polite">
        <small>بازه ۲۴ساعته و مدت استاندارد هر نفر</small>
        <strong>{interval?`${clockFa(interval.startMinute)} تا ${clockFa(interval.endMinute)}`:'پس از تعیین ساعت'}</strong>
        {interval&&<span>{fa.format(interval.minutes)} دقیقه</span>}
      </div>
    </div>
    <div className="ow-desk-coverage" aria-live="polite" aria-atomic="true">
      {deskRead.state==='loading'&&<p role="status">در حال بررسی نوبت‌های این روز…</p>}
      {deskRead.state==='error'&&<div className="ow-capacity-warning" role="alert">
        دریافت نوبت‌ها ممکن نیست. تا اطمینان از ظرفیت واقعی، ثبت مسئولیت ثابت غیرفعال است.
        <button type="button" className="report-btn report-btn--light"
          onClick={()=>setDeskRevision(v=>v+1)}>تلاش مجدد</button>
      </div>}
      {deskVerified&&<>
        <div className="ow-desk-coverage-heading">
          <strong>نوبت‌های ثبت‌شده همین روز</strong>
          <span>{fa.format(visibleDeskShifts(deskRead.shifts).length)} واگذاری</span>
          <button type="button" className="ow-desk-refresh" aria-label="بازخوانی ظرفیت نوبت‌ها"
            onClick={()=>setDeskRevision(v=>v+1)}>↻ به‌روزرسانی</button>
        </div>
        {visibleDeskShifts(deskRead.shifts).length===0?
          <p className="ow-muted">هنوز نوبتی برای این روز ثبت نشده است.</p>:
          <ul className={cancelDraft?'ow-desk-bookings ow-desk-bookings--editing':'ow-desk-bookings'}>
            {visibleDeskShifts(deskRead.shifts).map(s=><li key={s.id} className="ow-desk-booking">
              <span>{clockFa(s.start_minute)} تا {clockFa(s.end_minute)}</span>
              <span>{managerIdentityLabel(workers.find(w=>w.id===s.worker_id)?.name,s.worker_id)}</span>
              <button type="button" className="ow-desk-cancel-trigger"
                aria-expanded={cancelDraft?.id===s.id} disabled={!deskCancelAllowed||cancelBusy||busy||Boolean(typedDesk&&!typedDesk.eligible(s.id,deskRead.envelope))}
                onClick={()=>{setCancelError('');setCancelDraft(prev=>
                  prev?.id===s.id?null:{id:s.id,reason:''})}}>
                لغو نوبت
              </button>
              {cancelDraft?.id===s.id&&<div ref={cancelPanelRef} className="ow-desk-cancel-confirm">
                <label className="report-field"><span>علت لغو (الزامی، حداقل ۵ حرف)</span>
                  <input type="text" maxLength={500} aria-label="علت لغو نوبت"
                    value={cancelDraft.reason} onChange={e=>
                      setCancelDraft(prev=>prev?.id===s.id?{...prev,reason:e.target.value}:prev)}
                    placeholder="دلیل لغو را ثبت کنید"/>
                </label>
                <small>تنها نوبت‌های فاقد شروع کار یا گزارش قابل لغو هستند.</small>
                <div className="ow-desk-cancel-actions">
                  <button type="button" className="report-btn report-btn--light"
                    disabled={cancelBusy} onClick={()=>setCancelDraft(null)}>بازگشت</button>
                  <button type="button" className="report-btn report-btn--primary"
                    disabled={!deskCancelAllowed||cancelBusy||busy||cancelDraft.reason.trim().length<5||Boolean(typedDesk&&!typedDesk.eligible(s.id,deskRead.envelope))}
                    onClick={()=>{void confirmCancel(s.id)}}>
                    {cancelBusy?'در حال لغو…':'تأیید لغو نوبت'}
                  </button>
                </div>
              </div>}
            </li>)}
          </ul>}
        {cancelError&&<p className="ow-capacity-warning" role="alert">{cancelError}</p>}
        <p className="ow-desk-coverage-limit">این ظرفیت فقط نوبت‌های مصوبِ ثبت‌شده در همین قالب را نشان می‌دهد؛ سایر وظایف و برنامه حضور باید جداگانه هماهنگ شوند.</p>
        {interval&&<p className={deskCoverage.allowed?'ow-desk-cover-ok':'ow-desk-cover-block'}>
          {deskCoverage.workerOverlap?
            'حداقل یکی از افراد انتخابی در این بازه نوبت دارد.':
            deskCoverage.allowed?
              `ظرفیت بازه مناسب است: حداکثر ${fa.format(deskCoverage.maxOccupied)} نفر ثبت‌شده، ${fa.format(selected.length)} نفر پیشنهادی.`:
              'ظرفیت این بازه برای نفرات انتخاب‌شده کافی نیست؛ ساعت یا انتخاب‌ها را تغییر دهید.'}
        </p>}
      </>}
    </div>
  </section>}
  {shortNotice&&<label className="report-field ow-short-notice">
    <span>علت واگذاری امروز یا فردا (الزامی)</span>
    <input required maxLength={300} value={reason} onChange={e=>setReason(e.target.value)}/>
  </label>}
  {!routineGroupOk&&<div className="ow-capacity-warning" role="alert">
    این قالب تنها برای حداکثر دو نفر در یک نوبتِ مسئولیت جاری کتابخانه قابل واگذاری است.
    برای نفرات بیشتر، کار مستقل و مشخص جداگانه تعریف کنید. هم‌پوشانی با سایر واگذاری‌ها فعلاً باید دستی کنترل شود.
  </div>}
  {!windowMode&&issues.length>0&&<div className="ow-capacity-warning" role="status">
    {issues.map(c=><p key={c.id}>
      {selected.length>1&&<b>{c.name}: </b>}
      {c.result.code==='overbooked'
        ?<><strong>هشدار بیش‌ازظرفیت:</strong> مجموع کارهای ثبت‌شده از ظرفیت اعلام‌شده بیشتر می‌شود.</>
        :c.result.code==='unavailable'
          ?<><strong>هشدار عدم حضور:</strong> برای این روز ظرفیت صفر ثبت شده است.</>
          :c.result.code==='not_configured'
            ?<><strong>برنامه حضور برای این روز ثبت نشده است.</strong> نبود برنامه به معنی غیبت قطعی نیست.</>
            :<><strong>ظرفیت قابل محاسبه نیست.</strong> پیش از واگذاری بررسی کنید.</>}
      {c.result.exception&&<small>محاسبه بر اساس تغییر موقت همین روز است.</small>}
    </p>)}
  </div>}
  {!windowMode&&selected.length>0&&<details className="ow-context-help">
    <summary>ظرفیت نفرات انتخابی · {fa.format(selected.length)} نفر</summary>
    <div className="ow-capacity-preview">
      {capacity.map(c=><div key={c.id}>
        <strong>{c.name}</strong>
        <span>{c.result.code==='ok'||c.result.code==='full'?'متناسب':
          c.result.code==='overbooked'?'بیش از ظرفیت':
          c.result.code==='unavailable'?'عدم حضور ثبت‌شده':'نیازمند هماهنگی'}</span>
      </div>)}
    </div>
  </details>}
  <p className="ow-muted">واحد انتخاب‌شده به خودِ کار تعلق دارد، نه به واحد اولیهٔ ثبت‌نام دانشجو. ساعت گزارش‌شده و تأییدشدهٔ هر نفر زیر همین واحد محاسبه می‌شود. در کار گروهی، یک واحد برای همهٔ اعضای آن کار در نظر گرفته می‌شود.</p>
  </Fields>
  {error&&<p role="alert" className="report-alert report-alert--error">{error}</p>}
  {notice&&<p role="status" className="ops-alert-success">{notice}</p>}
  <div className="ow-actions">
    {draft.retained&&draft.dirty&&!receiptBlocked&&!busy&&!cancelBusy&&<button type="button" className="report-btn report-btn--light" onClick={()=>{if(window.confirm('پیش‌نویس ثبت‌نشده حذف شود؟'))draft.reset()}}>حذف پیش‌نویس محلی</button>}
    {(onClose||onCancel)&&<button type="button" className="report-btn report-btn--light"
      onClick={onCancel||onClose}>انصراف</button>}
    <button type="submit" className="report-btn report-btn--primary"
      disabled={(!atomicMode&&prerequisiteIds.length>0)||receiptBlocked||busy||cancelBusy||committed||!Object.hasOwn(unitNames,taskUnit)||!selected.length||selected.length!==workerIds.length||date<localToday()||(!windowMode&&!routineGroupOk)||!estimateValid||(!windowMode&&!deskCanSubmit)||windowMode&&!windowValid}>
      {busy?([2,3].includes(assignmentReceiptPort?.version)?'در حال بررسی…':'در حال ثبت…'):[2,3].includes(assignmentReceiptPort?.version)&&assignmentReceiptPort.manualReserve===true?'آماده‌سازی واگذاری':windowMode?'واگذاری کار بازه‌ای':selected.length>1?'واگذاری گروهی':'واگذاری کار'}
    </button>
  </div>
 </form>
}
