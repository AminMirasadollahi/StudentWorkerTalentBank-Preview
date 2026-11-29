import {spawn,execFileSync} from 'node:child_process';
import {mkdir,readdir,rm,writeFile,stat} from 'node:fs/promises';
import {resolve,relative} from 'node:path';
import {performance} from 'node:perf_hooks';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {CORE_VERSION,plan,classify,summarize,runnerEnvironment} from './core.mjs';
import {PACK} from './pack.mjs';
const root=execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim();
process.chdir(root);
const git=(...a)=>execFileSync('git',a,{encoding:'utf8'}).trim();
const args=process.argv.slice(2);
if(args.length!==1||!args[0].startsWith('--profile='))throw Error('USE_EXPLICIT_PROFILE');
const profile=args[0].slice(10);
if(git('status','--porcelain','--untracked-files=no'))throw Error('TRACKED_TREE_DIRTY');
const sourceTree=git('rev-parse','HEAD:src'),commit=git('rev-parse','HEAD');
const runtimeInputs=Object.fromEntries(Object.keys(PACK.runtimeInputs).map(path=>[path,git('rev-parse','HEAD:'+path)]));
if(Object.entries(runtimeInputs).some(([k,v])=>v!==PACK.runtimeInputs[k]))throw Error('RUNTIME_INPUT_HELD');
for(const n of await readdir(root))if(n==='.env'||n==='.env.local'||/^\.env\..+\.local$/.test(n))throw Error('LOCAL_ENV_OVERRIDE_HELD');
if(git('ls-files','--others','--exclude-standard','--','src','tests','qa-toolkit'))throw Error('UNTRACKED_TEST_OR_SOURCE_HELD');
const selected=plan({profile,environment:'synthetic',sourceTree});
const report='test-results/qa-toolkit';
await mkdir(report,{recursive:true});
await rm(resolve(report,'receipt.json'),{force:true});
const env={};
for(const k of ['PATH','Path','HOME','USERPROFILE','SystemRoot','SYSTEMROOT','WINDIR','TEMP','TMP','TMPDIR','LOCALAPPDATA','APPDATA','DISPLAY','XAUTHORITY','LANG','LC_ALL','SWTB23_BROWSER_TOOL_DIR'])if(process.env[k]!==undefined)env[k]=process.env[k];
const rows=[];
async function evidence(dir){
 if(!dir)return [];
 const result=[];
 async function walk(p){for(const e of await readdir(p,{withFileTypes:true})){const f=resolve(p,e.name);if(e.isSymbolicLink())throw Error('EVIDENCE_SYMLINK');if(e.isDirectory())await walk(f);else if(e.isFile()){const bytes=await readFile(f);result.push({path:relative(root,f).replaceAll('\\','/'),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});}}}
 try{await walk(resolve(dir));}catch(e){if(e.code!=='ENOENT')throw e;}
 return result.sort((a,b)=>a.path.localeCompare(b.path));
}
async function run(id,file,{marker,dir,png=false,nodeTest=false,strictWorkerPolicy=false}={}){
 if(dir){if(!/^test-results\/swtb[a-z0-9-]+$/.test(dir))throw Error('UNSAFE_OUTPUT_PATH');await rm(resolve(dir),{recursive:true,force:true});}
 const began=performance.now();
 let output='',timeout=false;
 const child=spawn(process.execPath,[...(nodeTest?['--test']:[]),file],{cwd:root,env:runnerEnvironment(env,{strictWorkerPolicy}),stdio:['ignore','pipe','pipe'],windowsHide:true});
 const max=nodeTest?65000:180000;
 const timer=setTimeout(()=>{timeout=true;child.kill('SIGKILL');},max);
 const collect=b=>{const s=b.toString();process.stdout.write(s);output=(output+s).slice(-500000);};
 child.stdout.on('data',collect);child.stderr.on('data',collect);
 const result=await new Promise(r=>{child.once('error',()=>r({exitCode:null,signal:null}));child.once('close',(exitCode,signal)=>r({exitCode,signal}));});
 clearTimeout(timer);
 const files=await evidence(dir);
 const verdict=classify({...result,timeout,output,marker,evidenceRequired:Boolean(dir),evidencePresent:png?files.some(x=>x.path.endsWith('.png')&&x.bytes>0):files.some(x=>x.bytes>0)});
 rows.push({id,file,...verdict,durationMs:Math.round(performance.now()-began),exitCode:result.exitCode,files});
 console.log('QA_RESULT '+id+' '+verdict.status+' '+verdict.reason);
}
const nodeFiles=selected.allNodeTests?(await readdir('tests')).filter(n=>n.endsWith('.test.mjs')).sort().map(n=>'tests/'+n):selected.securityTests;
if(selected.allNodeTests&&nodeFiles.length!==PACK.nodeFileCount)throw Error('NODE_SUITE_COUNT_HELD');
for(const f of nodeFiles)await run(f,f,{nodeTest:true});
for(const j of selected.jobs)await run(j.id,j.file,{marker:j.marker,dir:j.evidence,png:j.png,strictWorkerPolicy:j.strictWorkerPolicy});
for(const j of PACK.jobs)if(!selected.jobs.some(x=>x.id===j.id))rows.push({id:j.id,status:'SKIPPED',reason:'PROFILE_EXCLUDED'});
const summary=summarize(rows);
await writeFile(resolve(report,'receipt.json'),JSON.stringify({schemaVersion:1,coreVersion:CORE_VERSION,packVersion:PACK.version,commit,sourceTree,runtimeInputs,profile,environment:'synthetic',node:process.version,platform:process.platform,created:new Date().toISOString(),summary,rows,limitations:['No hosted or Production acceptance','No native OS focus guarantee','No human visual approval','No measured live latency']},null,2));
console.log('SWTB_TOOLKIT_RESULT '+JSON.stringify(summary));
if(!summary.accepted)process.exitCode=1;
