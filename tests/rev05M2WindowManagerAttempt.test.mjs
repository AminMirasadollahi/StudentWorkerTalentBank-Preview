import test from 'node:test'
import assert from 'node:assert/strict'
import {webcrypto} from 'node:crypto'
import {performWindowManagerAction} from '../src/lib/windowManagerAttempt.mjs'
import {permitsTypedReleaseDispatch} from '../src/lib/typedAssignmentReleaseAdmission.mjs'
const actorId='00000000-0000-4000-8000-000000000001',workerId='00000000-0000-4000-8000-000000000002',termId='00000000-0000-4000-8000-000000000003',taskId='00000000-0000-4000-8000-000000000004'
const payload={workerId,termId,unit:'research',title:'synthetic work',instructions:'private instructions',start:'2026-12-01',end:'2026-12-03',minutes:60,shortNoticeReason:null,prerequisites:[]}
function storage(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k),values:()=>[...map.values()]}}
test('manager lost response retains request ID and only fingerprint across reload; changed payload blocks',async()=>{
 const state=storage(),requests=[]
 const run=(p,dispatch)=>performWindowManagerAction({actorId,method:'assignWindowTask',payload:p,storage:state,crypto:webcrypto,dispatch})
 await assert.rejects(run(payload,async args=>{requests.push(args.requestId);throw Error('lost response')}),/lost response/)
 assert.equal(state.values().length,1);assert.doesNotMatch(state.values()[0],/synthetic work|private instructions/)
 await assert.rejects(run({...payload,minutes:75},async()=>assert.fail('changed attempt dispatched')),/UNRESOLVED/)
 const r=await run(payload,async args=>{requests.push(args.requestId);return {ok:true,kind:'window_direct_v1',request_id:args.requestId,result:{task_id:taskId,worker_id:workerId,term_id:termId,window_start:payload.start,window_end:payload.end,minutes:60,revision:1}}})
 assert.equal(r.result.task_id,taskId);assert.equal(requests[0],requests[1]);assert.equal(state.values().length,0)
})
test('manager action admission requires window contract and ready, no window mutation during drain',()=>{
 const args={p_request:actorId,p_worker:workerId,p_term:termId,p_unit:'research',p_title:'title',p_instructions:'',p_start:'2026-12-01',p_end:'2026-12-03',p_minutes:60,p_short_reason:null,p_prerequisites:[]}
 const ready={state:'ready',revision:1},drain={state:'recover_only',revision:2}
 assert.equal(permitsTypedReleaseDispatch(ready,'ops_window_assign_v1',args,'swtb-window-v1'),true)
 assert.equal(permitsTypedReleaseDispatch(drain,'ops_window_assign_v1',args,'swtb-window-v1'),false)
 assert.equal(permitsTypedReleaseDispatch(ready,'ops_window_assign_v1',args),false)
 assert.equal(permitsTypedReleaseDispatch(ready,'ops_window_assign_v1',{...args,unexpected:true},'swtb-window-v1'),false)
})
