// Pure policy; no I/O. Production runner passes only its committed contract.
import {roleEntry} from './contract.mjs';
export function assertReady(c){
 if(c.state!=='ACCEPTED_READ_ONLY'||!c.catalogReceipt||!Array.isArray(c.approved)||!c.approved.length||
    c.approved.some(n=>!Object.hasOwn(c.candidates,n)||!c.reviewedReads?.includes(n)||c.controls.includes(n)))throw Error('CATALOG_REVIEW_REQUIRED');
}
const denied=reason=>({allowed:false,kind:'blocked',reason});
const allowed=(kind,route)=>({allowed:true,kind,route});
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const exact=(x,keys)=>object(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const primitive=v=>v===null||typeof v==='boolean'||(typeof v==='number'&&Number.isSafeInteger(v))||(typeof v==='string'&&v.length<=256);
export function classify(c,{url,method,body,headers={}}){
 let u;try{u=new URL(url);}catch{return denied('INVALID_URL');}
 if(u.username||u.password||u.hash)return denied('INVALID_URL');
 method=String(method).toUpperCase();
 if(Object.keys(headers).some(k=>['x-http-method-override','x-method-override','x-http-method'].includes(k.toLowerCase())))return denied('METHOD_OVERRIDE');
 const root=u.origin===c.siteOrigin&&u.pathname===c.basePath;
 if(u.origin===c.siteOrigin){
  if(!['GET','HEAD'].includes(method))return denied('STATIC_METHOD_OR_QUERY');
  if(root){let expected;try{expected=roleEntry(c);}catch{return denied('ROLE_ENTRY_HELD');}return u.href===expected?allowed('static','entry'):denied('ROLE_ENTRY_HELD');}
  if(u.search)return denied('STATIC_METHOD_OR_QUERY');
  if(c.assets.includes(u.pathname.slice((c.basePath+'assets/').length))&&u.pathname.startsWith(c.basePath+'assets/'))return allowed('static','asset');
  return denied('UNPINNED_STATIC');
 }
 if(u.origin!==c.apiOrigin)return denied('FOREIGN_ORIGIN');
 // No backend activity admitted until the separately reviewed catalog contract exists.
 try{assertReady(c);}catch{return denied('CATALOG_REVIEW_REQUIRED');}
 if(u.pathname==='/auth/v1/token'&&method==='POST'&&[...u.searchParams.keys()].length===1&&['password','refresh_token'].includes(u.searchParams.get('grant_type')))return allowed('auth','token');
 if(u.pathname==='/auth/v1/user'&&method==='GET'&&!u.search)return allowed('auth','user');
 // No global logout, password resets, invitations, direct table/storage/Edge requests.
 if(!u.pathname.startsWith('/rest/v1/rpc/')||method!=='POST'||u.search)return denied('ENDPOINT_OR_METHOD');
 const name=u.pathname.slice('/rest/v1/rpc/'.length);
 if(c.controls.includes(name)){
  if(c.mode!=='operational'||c.role!=='manager'||!c.discoverApproved?.includes(name))return denied('RECOVERY_CONTROL_NOT_READ_ONLY');
  if(['content-profile','accept-profile'].some(k=>headers[k]!==undefined&&headers[k]!=='public'))return denied('SCHEMA_NOT_PUBLIC');
  if(!exact(body,['p_action','p_epoch','p_request_id'])||body.p_action!=='discover'||body.p_epoch!==null||body.p_request_id!==null)return denied('RECOVERY_NOT_DISCOVER');
  return allowed('discover',name);
 }
 if((name==='ops_get_operations_v4'||name==='ops_window_release_status_v1')&&c.role!=='manager'||name==='ops_get_my_work_v4'&&c.role!=='worker')return denied('ROLE_RPC_HELD');
 if(!c.approved.includes(name)||!Object.hasOwn(c.candidates,name))return denied('RPC_NOT_APPROVED');
 if(['content-profile','accept-profile'].some(k=>headers[k]!==undefined&&headers[k]!=='public'))return denied('SCHEMA_NOT_PUBLIC');
 if(!exact(body,c.candidates[name])||!Object.values(body).every(primitive))return denied('RPC_ARGUMENTS');
 return allowed('rpc',name);
}
export function validEntry(c,html){
 return typeof html==='string'&&html.includes(c.basePath+'assets/'+c.entry)&&html.includes(c.basePath+'assets/'+c.style)&&
  [...html.matchAll(/assets\/(index-[^"'\s]+\.(?:js|css))/g)].every(m=>[c.entry,c.style].includes(m[1]));
}
export function allowedResponse(status){return Number.isInteger(status)&&status>=200&&status<300||Number.isInteger(status)&&status>=400&&status<600;}

// Verify the current live contract before accepting status/read responses. Never retain actor or record contents.
export function validWindowResponse(c,name,v){
 if(name==='ops_window_release_status_v1')return object(v)&&v.ok===true&&v.contract===c.backendContract&&v.project_ref===c.projectRef&&v.release_id===c.backendIdentity&&v.state==='ready'&&v.revision===c.gateRevision;
 if(name==='ops_get_operations_v4')return object(v)&&v.schedule_contract_version===1;
 if(name==='ops_get_my_work_v4')return object(v)&&v.schedule_contract_version===1&&v.report_contract_version===2&&v.window_release_state==='typed_ready';
 return true;
}
