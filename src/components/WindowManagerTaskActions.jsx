import {useRef,useState} from 'react'
import JalaliDatePicker from './JalaliDatePicker'
import {validIsoDay} from '../lib/assignmentCapacity.mjs'
const extraReasons={equipment_issue:'مشکل تجهیزات',unexpected_complexity:'پیچیدگی پیش‌بینی‌نشده',instructions_changed:'تغییر دستور کار',skill_gap:'نیاز به یادگیری',other:'سایر'}
export default function WindowManagerTaskActions({task,reports=[],actions,onSaved}){
 const [mode,setMode]=useState(''),[end,setEnd]=useState(''),[reason,setReason]=useState('')
 const [day,setDay]=useState(''),[clock,setClock]=useState(''),[decision,setDecision]=useState('approved')
 const [ref,setRef]=useState(''),[summary,setSummary]=useState('')
 const standard=Number(task.estimate_minutes)
 const [reported,setReported]=useState(String(standard)),[approved,setApproved]=useState(String(standard))
 const [extraCode,setExtraCode]=useState(''),[extraText,setExtraText]=useState('')
 const [busy,setBusy]=useState(false),[committed,setCommitted]=useState(false),[message,setMessage]=useState('')
 const lock=useRef(false)
 const open=['assigned','in_progress','needs_changes'].includes(task.state)
 if(!open)return null
 const mayExtend=['assigned','in_progress'].includes(task.state)&&reports.length===0
 const requireExtra=decision==='approved'&&Number(reported)>standard
 const actual=validIsoDay(day)&&/^\d{2}:\d{2}(?::\d{2})?$/.test(clock)?day+'T'+clock+(clock.length===5?':00':'')+'+03:30':null
 const priorValid=Boolean(actual&&day>=task.window_start&&day<=task.window_end&&reason.trim().length>=10&&ref.trim()&&summary.trim().length>=20&&
  (decision==='rejected'||Number.isInteger(Number(reported))&&Number(reported)>=standard&&Number(reported)<=1440&&approved!==''&&Number.isInteger(Number(approved))&&Number(approved)>=0&&Number(approved)<=Number(reported)&&(!requireExtra||extraCode&&extraText.trim().length>=10)))
 const ready=actions?.ready===true&&!busy&&!committed
 const submit=async e=>{
  e.preventDefault()
  if(!ready||lock.current||mode==='extend'&&(!mayExtend||!validIsoDay(end)||end<=task.window_end||!reason.trim())||mode==='prior'&&!priorValid)return
  lock.current=true;setBusy(true);setMessage('')
  try{
   if(mode==='extend')await actions.submit('extendWindowTask',{taskId:task.id,revision:task.window_revision,newEnd:end,reason:reason.trim()})
   else await actions.submit('resolveWindowPriorWork',{taskId:task.id,revision:task.window_revision,performedAt:actual,decision,reportedMinutes:decision==='approved'?Number(reported):null,approvedMinutes:decision==='approved'?Number(approved):null,extraReasonCode:requireExtra?extraCode:null,extraReasonText:requireExtra?extraText.trim():null,evidenceRef:ref.trim(),evidenceSummary:summary.trim(),reason:reason.trim()})
   setCommitted(true);setMessage('تصمیم ثبت شد؛ در حال بازخوانی اطلاعات…')
   try{if(await onSaved?.()===false)throw Error('REFRESH_ONLY_FAILURE')}catch{setMessage('تصمیم ثبت شده است؛ فقط بازخوانی ناموفق بود.')}
  }catch(e){setMessage(e?.code?'سرور این اقدام را نپذیرفت. شرایط و اطلاعات واقعی را بررسی کنید.':'نتیجه قطعی نیست؛ ابتدا فهرست را بازخوانی کنید و فقط با همان اطلاعات اقدام کنید.')}
  finally{lock.current=false;setBusy(false)}
 }
 return <section className="ow-extra-panel" aria-label="مدیریت کار بازه‌ای">
  <p className="ow-muted">تمدید فقط برای کار بدون گزارش؛ بررسی کار پیشین فقط هنگامی که مسیر عادی گزارش یا اصلاح دیگر در دسترس نیست. تشخیص نهایی و ثبت ساعت با سرور است.</p>
  {!ready&&!committed&&<p role="status">تا تأیید آمادگی سامانه، ثبت اقدام جدید غیرفعال است.</p>}
  <div className="ow-actions">
   {mayExtend&&<button type="button" className="report-btn report-btn--light" disabled={!ready} onClick={()=>{setMode('extend');setReason('')}}>تمدید بازه</button>}
   <button type="button" className="report-btn report-btn--light" disabled={!ready} onClick={()=>{setMode('prior');setReason('')}}>بررسی کار پیشین</button>
  </div>
  {mode&&<form onSubmit={submit} >
   <fieldset disabled={!ready} style={{border:0,padding:0,margin:0}}>
    {mode==='extend'?<>
     <label className="report-field"><span>پایان جدید (شمسی)</span><JalaliDatePicker value={end} min={task.window_end} onChange={setEnd} ariaLabel="پایان جدید بازه"/></label>
     <label className="report-field"><span>دلیل تمدید</span><textarea required maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label>
    </>:<>
     <p>این فرم برای ثبت گزارش به جای دانشجوکار یا بازکردن کار نیست؛ مدیر انجام کار پیشین را بر اساس شواهد موجود تأیید یا رد می‌کند.</p>
     <div className="ow-fields ow-fields--two">
      <label className="report-field"><span>روز واقعی انجام (شمسی)</span><JalaliDatePicker value={day} min={task.window_start} max={task.window_end} onChange={setDay} ariaLabel="روز واقعی انجام کار"/></label>
      <label className="report-field"><span>ساعت واقعی (وقت تهران)</span><input type="time" step="1" required value={clock} onChange={e=>setClock(e.target.value)}/></label>
     </div>
     <label className="report-field"><span>مرجع مدرک</span><input required maxLength={1000} value={ref} onChange={e=>setRef(e.target.value)}/></label>
     <label className="report-field"><span>خلاصه مدرک</span><textarea required minLength={20} maxLength={1000} value={summary} onChange={e=>setSummary(e.target.value)}/></label>
     <label className="report-field"><span>تصمیم مدیر</span><select value={decision} onChange={e=>setDecision(e.target.value)}><option value="approved">تأیید کار پیشین</option><option value="rejected">رد بدون احتساب ساعت</option></select></label>
     {decision==='approved'&&<div className="ow-fields ow-fields--two">
      <label className="report-field"><span>زمان انجام (دقیقه)</span><input type="number" min={standard} max={1440} required value={reported} onChange={e=>setReported(e.target.value)}/></label>
      <label className="report-field"><span>زمان تأییدشده (دقیقه)</span><input type="number" min={0} max={reported} required value={approved} onChange={e=>setApproved(e.target.value)}/></label>
     </div>}
     {requireExtra&&<>
      <label className="report-field"><span>علت زمان اضافه</span><select required value={extraCode} onChange={e=>setExtraCode(e.target.value)}><option value="">انتخاب</option>{Object.entries(extraReasons).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <label className="report-field"><span>توضیح زمان اضافه</span><textarea required minLength={10} maxLength={600} value={extraText} onChange={e=>setExtraText(e.target.value)}/></label>
     </>}
     <label className="report-field"><span>دلیل تصمیم و تأیید مدیر</span><textarea required minLength={10} maxLength={600} value={reason} onChange={e=>setReason(e.target.value)}/></label>
    </>}
    <button type="submit" className="report-btn report-btn--primary" disabled={!ready||(mode==='extend'?(!validIsoDay(end)||end<=task.window_end||!reason.trim()):!priorValid)}>{mode==='extend'?'ثبت تمدید':'ثبت تصمیم مدیر'}</button>
   </fieldset>
  </form>}
  {message&&<p role="status">{message}</p>}
 </section>
}
