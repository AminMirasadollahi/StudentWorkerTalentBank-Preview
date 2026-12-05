// QA-only: git-pinned, synthetic, no hosted or production execution.
import {spawnSync,execFileSync} from 'node:child_process';
import {mkdir,rm,readFile,writeFile,lstat,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {PACK} from './pack.mjs';
import {JOBS,GAPS,RELEASE,VISUAL_SOURCE_TREE} from './visual-pack.mjs';
import {coverage} from './visual-surfaces.mjs';
import {adjudicate,pngInfo,render} from './visual-report.mjs';
const git=(...a)=>execFileSync('git',a,{encoding:'utf8'}).trim();
process.chdir(git('rev-parse','--show-toplevel'));
if(process.argv.length!==2||git('status','--porcelain','--untracked-files=no')||git('ls-files','--others','--exclude-standard','--','src','tests','qa-toolkit'))throw Error('CLEAN_TRACKED_SYNTHETIC_ONLY');
if(git('rev-parse','HEAD:src')!==VISUAL_SOURCE_TREE||Object.entries(PACK.runtimeInputs).some(([p,s])=>git('rev-parse','HEAD:'+p)!==s))throw Error('SOURCE_OR_RUNTIME_HELD');
for(const n of await readdir('.'))if(n==='.env'||n==='.env.local'||/^\.env\..+\.local$/.test(n))throw Error('LOCAL_ENV_OVERRIDE_HELD');
const env={};for(const k of ['PATH','Path','HOME','USERPROFILE','SystemRoot','SYSTEMROOT','WINDIR','TEMP','TMP','TMPDIR','LOCALAPPDATA','APPDATA','DISPLAY','XAUTHORITY','LANG','LC_ALL','SWTB23_BROWSER_TOOL_DIR'])if(process.env[k]!==undefined)env[k]=process.env[k];
if(!env.SWTB23_BROWSER_TOOL_DIR)throw Error('BROWSER_TOOL_DIR_REQUIRED');
const dest=resolve('test-results/qa-visual-review');
await rm(dest,{recursive:true,force:true});await mkdir(dest,{recursive:true});
const rows=[];
for(const job of JOBS){
 if(!/^swtb[a-z0-9-]+$/.test(job.dir)||!/^[-a-z0-9]+$/.test(job.id)||job.expected.some(x=>!/^[-a-z0-9]+\.png$/.test(x)))throw Error('UNSAFE_FIXED_REGISTRY');
 const dir=resolve('test-results',job.dir),output=resolve(dest,'images',job.id);
 await rm(dir,{recursive:true,force:true});await mkdir(output,{recursive:true});
 const run=spawnSync(process.execPath,[job.file],{env:{...env,...(job.strict?{VITE_SWTB23_WORKER_POLICY_RELEASE:'true'}:{})},encoding:'utf8',timeout:180000,maxBuffer:8*1024*1024});
 const log=(run.stdout??'')+'\n'+(run.stderr??'');process.stdout.write(log);
 const files={};
 for(const f of job.expected){
  const path=resolve(dir,f);
  try{const s=await lstat(path);if(!s.isFile()||s.isSymbolicLink())throw Error('INVALID_CAPTURE_FILE');const bytes=await readFile(path);files[f]=pngInfo(bytes);await writeFile(resolve(output,f),bytes);}
  catch(e){if(e.code!=='ENOENT')throw e;}
 }
 const row=adjudicate(job,{exitCode:run.status,signal:run.signal,output:log,files});if(job.id==='worker-help-charter-v4'){
  try{const o=JSON.parse(await readFile(resolve(dir,'observations.json'),'utf8'));if(!Array.isArray(o.findings)||o.findings.some(x=>typeof x!=='string'))throw Error('BAD_HELP_OBSERVATIONS');row.observations=o.findings;await writeFile(resolve(output,'observations.json'),JSON.stringify(o,null,2));}catch(e){row.observations=null;if(row.status==='PASS')row.status='INCONCLUSIVE';}
 }
 rows.push(row);
 console.log('VISUAL_JOB '+job.id+' '+row.status+' '+Object.keys(files).length+'/'+job.expected.length);
}
const captured=rows.reduce((n,r)=>n+r.states.filter(s=>s.status==='CAPTURED').length,0),expected=JOBS.reduce((n,j)=>n+j.expected.length,0);
const report={release:RELEASE,commit:git('rev-parse','HEAD'),sourceTree:VISUAL_SOURCE_TREE,environment:'synthetic-only',status:rows.every(r=>r.status==='PASS')?'CAPTURE_SCOPE_PASS':'REVIEW_REQUIRED',humanVisualAcceptance:'NOT_RUN',captured,expected,rows,coverage:coverage(rows),gaps:GAPS,uniqueImageHashes:new Set(rows.flatMap(r=>Object.values(r.files).map(f=>f.sha256))).size};
await writeFile(resolve(dest,'receipt.json'),JSON.stringify(report,null,2));await writeFile(resolve(dest,'index.html'),render(report));
console.log('VISUAL_REVIEW_RESULT '+JSON.stringify({status:report.status,captured,expected,uniqueImageHashes:report.uniqueImageHashes,jobs:rows.map(r=>[r.id,r.status])}));
if(report.status!=='CAPTURE_SCOPE_PASS')process.exitCode=1;
