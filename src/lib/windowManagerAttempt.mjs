// Reuse server request IDs and receipts. The browser retains only the
// opaque ID and SHA-256 fingerprint in sessionStorage across a reload;
// never persist form contents, evidence, Auth tokens or worker names.
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x)
const known=new Set(['22023','23514','42501','P0002'])
const scope=(method,p)=>method==='assignWindowTask'?'assignment':method==='reviewWindowReport'?'review:'+p.entryId:method==='extendWindowTask'?'extension:'+p.taskId:method==='resolveWindowPriorWork'?'prior-work:'+p.taskId:null
function validReceipt(method,p,id,r){
 if(!r||typeof r!=='object')return false
 if(method==='assignWindowTask'){
  const v=r.result
  return r.ok===true&&r.kind==='window_direct_v1'&&r.request_id===id&&uuid(v?.task_id)&&v.worker_id===p.workerId&&v.term_id===p.termId&&v.window_start===p.start&&v.window_end===p.end&&v.minutes===p.minutes&&v.revision===1
 }
 if(method==='extendWindowTask')return r.ok===true&&r.task_id===p.taskId&&r.revision===p.revision+1&&r.added_to===p.newEnd&&typeof r.replayed==='boolean'
 if(method==='reviewWindowReport')return r.id===p.entryId&&r.review_state===p.decision&&typeof r.replayed==='boolean'&&(p.decision==='approved'?r.approved_minutes===p.approvedMinutes:p.decision==='changes_requested'?uuid(r.correction_grant_id)&&r.correction_deadline===p.correctionDeadline:true)
 return r.ok===true&&uuid(r.resolution_id)&&r.decision===p.decision&&r.task_state===(p.decision==='approved'?'completed':'cancelled')&&typeof r.replayed==='boolean'&&(p.decision==='approved'?uuid(r.report_entry_id):r.report_entry_id===null)
}
export async function performWindowManagerAction({actorId,method,payload,storage,crypto,dispatch}){
 const target=scope(method,payload)
 if(!uuid(actorId)||!target||typeof dispatch!=='function'||!storage||!crypto?.subtle||typeof crypto.randomUUID!=='function')throw Error('WINDOW_ACTION_BLOCKED')
 const key='swtb.window.attempt.v1:'+actorId+':'+target
 // Caller sends a pure data payload. Snapshot it before asynchronous hashing.
 const body=Object.fromEntries(Object.keys(payload).sort().map(k=>[k,payload[k]]))
 const text=JSON.stringify(body)
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))
 const fingerprint=[...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('')
 const old=storage.getItem(key)
 let record
 if(old){
  try{record=JSON.parse(old)}catch{throw Error('WINDOW_ATTEMPT_UNRESOLVED')}
  if(!uuid(record?.id)||record.fingerprint!==fingerprint)throw Error('WINDOW_ATTEMPT_UNRESOLVED')
 }else{
  record={id:crypto.randomUUID(),fingerprint}
  storage.setItem(key,JSON.stringify(record))
  if(storage.getItem(key)!==JSON.stringify(record))throw Error('WINDOW_ATTEMPT_STORAGE_UNAVAILABLE')
 }
 try{
  const result=await dispatch({...JSON.parse(text),requestId:record.id})
  if(!validReceipt(method,body,record.id,result))throw Error('WINDOW_RECEIPT_UNCONFIRMED')
  storage.removeItem(key)
  return result
 }catch(e){
  // A new attempt can be edited after an explicit transaction rejection.
  // A previously uncertain result cannot be erased by a later rejection.
  if(!old&&known.has(e?.code))storage.removeItem(key)
  throw e
 }
}
