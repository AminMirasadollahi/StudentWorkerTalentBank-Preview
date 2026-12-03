// Explicit release-only scoped reads. No import of the DEV staging adapter.
import {resolveTypedAssignmentReleaseConfig,createTypedAssignmentReleaseRequestBoundary,WINDOW_ASSIGNMENT_RELEASE_CONTRACT} from './typedAssignmentReleaseAdmission.mjs'
import {validWorkspaceWorkRead,validWindowWorkspaceWorkRead} from './dayBatchWorkspaceRead.mjs'
import {createWindowOperationsApi} from './windowOperationsApi.mjs'
import {validIsoDay} from './assignmentCapacity.mjs'
const denied=()=>Error('TYPED_RELEASE_MANAGER_READ_BLOCKED')
export function createTypedAssignmentReleaseManagerFixture({env,auth,actorId,fetchImpl,makeId,today}){
 const config=resolveTypedAssignmentReleaseConfig(env)
 if(config.mode!=='release'||typeof auth?.onAuthStateChange!=='function'||[fetchImpl,makeId,today].some(x=>typeof x!=='function'))throw denied()
 createTypedAssignmentReleaseRequestBoundary({env,auth,actorId,isCurrent:()=>false,fetchImpl})
 const read=async(rpc,args,isCurrent,validate,write=false)=>{
  const guard=()=>{if(typeof isCurrent!=='function'||isCurrent()!==true)throw denied()}
  try{
   const token=async()=>{guard();const s=await auth.getSession();guard();const t=s?.data?.session?.access_token;if(s?.error||typeof t!=='string'||!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(t))throw denied();return t}
   const t=await token()
   const boundary=createTypedAssignmentReleaseRequestBoundary({env,auth,actorId,isCurrent,fetchImpl})
   const response=await boundary.fetchImpl(config.projectUrl+'/rest/v1/rpc/'+rpc,{method:'POST',headers:{apikey:config.publishableKey,Authorization:'Bearer '+t,'Content-Type':'application/json',Accept:'application/json','Content-Profile':'public'},body:JSON.stringify(args),credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer'})
   guard();if(response?.ok!==true){
    if(write){const e=await response.json();guard();if(['22023','23514','42501','P0002'].includes(e?.code))throw Object.assign(Error('WINDOW_SERVER_REJECTED'),{code:e.code})}
    throw denied()
   }const v=await response.json();guard();if(await token()!==t||!validate(v))throw denied();guard();return v
  }catch(e){if(write&&['22023','23514','42501','P0002'].includes(e?.code))throw e;throw denied()}
 }
 const windowActions=config.contract===WINDOW_ASSIGNMENT_RELEASE_CONTRACT?(method,payload,current)=>{
  const api=createWindowOperationsApi((rpc,args)=>read(rpc,args,current,v=>v!==null&&typeof v==='object'&&!Array.isArray(v),true))
  if(!['assignWindowTask','extendWindowTask','reviewWindowReport','resolveWindowPriorWork'].includes(method))return Promise.reject(denied())
  return api[method](payload)
 }:null
 return Object.freeze({mode:'typed-release',windowActions,env,actorId,auth,fetchImpl,makeId,today,durableDeskCancel:true,
  readWork:current=>config.contract===WINDOW_ASSIGNMENT_RELEASE_CONTRACT?read('ops_get_operations_v4',{},current,validWindowWorkspaceWorkRead):read('ops_get_operations_v3',{},current,validWorkspaceWorkRead),
  readCandidates:current=>read('ops_list_candidates',{},current,Array.isArray),
  readTerm:current=>read('ops_get_operations_term_dashboard',{p_term_id:null,p_unit_code:null,p_worker_id:null},current,v=>v?.ok===true&&Array.isArray(v.terms)),
  readDeskShifts:(day,current)=>{if(!validIsoDay(day)||day.startsWith('0000-'))return Promise.reject(denied());return read('ops_get_library_desk_shifts',{p_from:day,p_to:day},current,v=>v?.ok===true&&v.from===day&&v.to===day&&Array.isArray(v.shifts))}
 })
}
