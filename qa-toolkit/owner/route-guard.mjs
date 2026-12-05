import {classify,validEntry,allowedResponse,validWindowResponse} from './policy.mjs';
import {performance} from 'node:perf_hooks';
const increment=(o,k)=>o[k]=(o[k]||0)+1;
// Same route adapter used in owner mode and isolated loopback acceptance.
export async function installGuard(ctx,C,report){
 let pending=0,invalidEntry=false,halted=false,requests=0,discoveries=0,ready=false;
  await ctx.routeWebSocket('**/*',ws=>{increment(report.blocked,'WEBSOCKET');ws.close();});
  await ctx.route('**/*',async route=>{
   const request=route.request();let body={};
   if(halted||++requests>600){increment(report.blocked,'SESSION_HELD_OR_REQUEST_BUDGET');await route.abort('blockedbyclient');return; }
   if(request.url().startsWith(C.apiOrigin+'/rest/v1/rpc/')){try{body=request.postDataJSON()??{};}catch{body=null;}}
   const policy=classify(C,{url:request.url(),method:request.method(),body,headers:request.headers()});
   if(!policy.allowed){increment(report.blocked,policy.reason);await route.abort('blockedbyclient');return;}
   if(policy.kind==='discover'&&++discoveries>90){halted=true;increment(report.blocked,'DISCOVERY_BUDGET');await route.abort('blockedbyclient');return;}
   const started=performance.now(),phase=ready?'workspace':'before-workspace';pending++;
   try{
    const response=await route.fetch({maxRedirects:0,maxRetries:0,timeout:15000,...(policy.kind==='discover'||policy.kind==='rpc'?{postData:JSON.stringify(body)}:{})});
    const status=response.status();
    if(!allowedResponse(status)){increment(report.blocked,'REDIRECT_OR_UNEXPECTED_STATUS');await route.abort('blockedbyclient');return;}
    if(policy.route==='entry'&&!validEntry(C,await response.text())){invalidEntry=true;increment(report.blocked,'ENTRY_VERSION_MISMATCH');await route.abort('blockedbyclient');return;}
    if(policy.kind==='rpc'&&['ops_window_release_status_v1','ops_get_operations_v4','ops_get_my_work_v4'].includes(policy.route)){
     let data;try{if(status>=200&&status<300)data=await response.json();}catch{}
     if(!validWindowResponse(C,policy.route,data)){halted=true;increment(report.blocked,'WINDOW_RELEASE_OR_READ_HELD');await route.abort('blockedbyclient');return;}
    }
    if(policy.kind==='discover'&&status>=200&&status<300){let data;try{data=await response.json();}catch{}
     if(!data||data.ok!==true||!Object.hasOwn(data,'active')||data.active!==null||!Number.isSafeInteger(data.epoch)||data.epoch<0){halted=true;increment(report.blocked,'RECOVERY_NOT_IDLE_OR_INVALID');await route.abort('blockedbyclient');return;}
    }
    if(policy.kind==='auth'){
     const grant=policy.route==='token'?new URL(request.url()).searchParams.get('grant_type'):'user';
     const bucket=[C.role,phase,grant,String(status)].join(':');
     report.authResponses??={};increment(report.authResponses,bucket);
    }
    const key=policy.kind+':'+policy.route;
    const metric=report.network[key]??={count:0,totalMs:0,httpErrors:0};
    metric.count++;metric.totalMs+=Math.round(performance.now()-started);if(status>=400)metric.httpErrors++;
    await route.fulfill({response});
   }catch{increment(report.blocked,'NETWORK_OR_ROUTE_FAILURE');await route.abort('failed').catch(()=>{});}
   finally{pending--;}
  });
 return {pending:()=>pending,invalidEntry:()=>invalidEntry,halted:()=>halted,markReady:()=>{ready=true;}};
}
