import {PACK} from './pack.mjs';
export const CORE_VERSION='1.0.1';
export const PROFILES=['quick','visual','interaction','performance','functional','security','full'];
export function plan({profile,environment='synthetic',sourceTree}){
 if(environment!=='synthetic')throw Error('ENVIRONMENT_HELD');
 if(sourceTree!==PACK.sourceTree)throw Error('SOURCE_TREE_HELD');
 if(!PROFILES.includes(profile))throw Error('PROFILE_HELD');
 const jobs=PACK.jobs.filter(j=>profile==='full'||(profile==='quick'?['manager','mobile'].includes(j.id):j.tags.includes(profile)));
 return {jobs,securityTests:profile==='security'?PACK.securityTests:[],allNodeTests:profile==='full'};
}
export function classify({exitCode,signal,timeout,output='',marker,evidenceRequired=false,evidencePresent=false}){
 if(timeout)return {status:'BLOCKED',reason:'TIMEOUT'};
 if(exitCode===null||signal)return {status:'BLOCKED',reason:'PROCESS_INTERRUPTED'};
 if(exitCode!==0)return {status:'FAIL',reason:'NONZERO_EXIT'};
 if(marker&&!output.split(/\r?\n/).some(s=>s===marker||s.startsWith(marker+' ')))return {status:'INCONCLUSIVE',reason:'MISSING_PASS_MARKER'};
 if(evidenceRequired&&!evidencePresent)return {status:'INCONCLUSIVE',reason:'MISSING_EVIDENCE'};
 return {status:'PASS',reason:'RUNNER_CONTRACT_MET'};
}
export function summarize(rows){
 const counts={PASS:0,FAIL:0,BLOCKED:0,SKIPPED:0,'NOT TESTED':0,INCONCLUSIVE:0};
 for(const r of rows){if(!Object.hasOwn(counts,r.status))throw Error('UNKNOWN_RESULT');counts[r.status]++;}
 return {counts,accepted:counts.PASS>0&&counts.FAIL+counts.BLOCKED+counts.INCONCLUSIVE+counts['NOT TESTED']===0};
}

// Preserve each existing runner's reviewed mode. No product flag leaks across jobs.
export function runnerEnvironment(base, job){
 const env={...base}; delete env.VITE_SWTB23_WORKER_POLICY_RELEASE;
 if(job?.strictWorkerPolicy===true)env.VITE_SWTB23_WORKER_POLICY_RELEASE='true';
 return env;
}
