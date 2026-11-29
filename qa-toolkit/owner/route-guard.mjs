import {classify,validEntry,allowedResponse} from './policy.mjs';
import {performance} from 'node:perf_hooks';
const increment=(o,k)=>o[k]=(o[k]||0)+1;
// Same route adapter used in owner mode and isolated loopback acceptance.
export async function installGuard(ctx,C,report){
 let pending=0,invalidEntry=false;
  await ctx.routeWebSocket('**/*',ws=>{increment(report.blocked,'WEBSOCKET');ws.close();});
  await ctx.route('**/*',async route=>{
   const request=route.request();let body={};
   if(request.url().startsWith(C.apiOrigin+'/rest/v1/rpc/')){try{body=request.postDataJSON()??{};}catch{body=null;}}
   const policy=classify(C,{url:request.url(),method:request.method(),body,headers:request.headers()});
   if(!policy.allowed){increment(report.blocked,policy.reason);await route.abort('blockedbyclient');return;}
   const started=performance.now();pending++;
   try{
    const response=await route.fetch({maxRedirects:0,maxRetries:0,timeout:15000});
    const status=response.status();
    if(!allowedResponse(status)){increment(report.blocked,'REDIRECT_OR_UNEXPECTED_STATUS');await route.abort('blockedbyclient');return;}
    if(policy.route==='entry'&&!validEntry(C,await response.text())){invalidEntry=true;increment(report.blocked,'ENTRY_VERSION_MISMATCH');await route.abort('blockedbyclient');return;}
    const key=policy.kind+':'+policy.route;
    const metric=report.network[key]??={count:0,totalMs:0,httpErrors:0};
    metric.count++;metric.totalMs+=Math.round(performance.now()-started);if(status>=400)metric.httpErrors++;
    await route.fulfill({response});
   }catch{increment(report.blocked,'NETWORK_OR_ROUTE_FAILURE');await route.abort('failed').catch(()=>{});}
   finally{pending--;}
  });
 return {pending:()=>pending,invalidEntry:()=>invalidEntry};
}
