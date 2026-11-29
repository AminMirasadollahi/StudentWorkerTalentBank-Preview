import {useState} from 'react'
import {managerIdentityLabel} from '../lib/managerIdentityLabel.mjs'
import {visibleAssignmentWorkers} from '../lib/assignmentWorkerSearch.mjs'
import './assignment-worker-picker.css'
const fa=n=>Number(n).toLocaleString('fa-IR')
// Controlled view only: the existing editor owns IDs, eligibility and persistence.
export default function AssignmentWorkerPicker({workers,selectedIds,onToggle,disabled=false,collapsible=false}){
 const [query,setQuery]=useState('')
 const active=visibleAssignmentWorkers(workers)
 const options=visibleAssignmentWorkers(workers,query)
 const selected=active.filter(w=>selectedIds.includes(w.id))
 const missing=selectedIds.filter(id=>!active.some(w=>w.id===id))
 const label=w=>managerIdentityLabel(w.name,w.id)
 const toggle=id=>{if(!disabled)onToggle(id)}
 const list=<div className="swtb78-picker-options">
  <input type="search" aria-label="جست‌وجوی دانشجوکار" placeholder="جست‌وجوی نام دانشجوکار"
   value={query} disabled={disabled} onChange={e=>setQuery(e.target.value)}/>
  <p className="swtb78-picker-count" aria-live="polite">{fa(options.length)} نفر از {fa(active.length)} دانشجوکار فعال</p>
  <div className="ow-worker-option-list swtb78-picker-list">
   {options.map(w=><label key={w.id} className={selectedIds.includes(w.id)?'is-selected':undefined}>
    <input type="checkbox" checked={selectedIds.includes(w.id)} disabled={disabled} onChange={()=>toggle(w.id)}/>
    <span>{label(w)}</span>
   </label>)}
   {!options.length&&<p role="status">دانشجوکار فعالی مطابق جست‌وجو یافت نشد.</p>}
  </div>
 </div>
 return <div className="swtb78-worker-picker" role="group" aria-label="انتخاب دانشجوکاران">
  <p className="swtb78-picker-count" aria-live="polite">{fa(selected.length)} نفر انتخاب‌شده</p>
  {selected.length>0&&<div className="swtb78-selected" aria-label="افراد انتخاب‌شده">
   {selected.map(w=><button type="button" key={w.id} disabled={disabled}
    aria-label={'حذف '+label(w)+' از انتخاب'} onClick={()=>toggle(w.id)}>
    <span>{label(w)}</span><span aria-hidden="true">×</span>
   </button>)}
  </div>}
  {missing.length>0&&<div className="swtb78-picker-missing" role="alert">
   <p>{fa(missing.length)} انتخاب دیگر در فهرست فعال موجود نیست؛ پیش از ثبت آن را بررسی و حذف کنید.</p>
   {missing.map(id=><button type="button" key={id} disabled={disabled}
    onClick={()=>toggle(id)}>حذف انتخاب نامعتبر · {managerIdentityLabel('',id)}</button>)}
  </div>}
  {collapsible?<details><summary>{selected.length?'ویرایش افراد انتخاب‌شده':'انتخاب یک یا چند نفر'}</summary>{list}</details>:list}
 </div>
}
