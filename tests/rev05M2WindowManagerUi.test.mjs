import test,{before,after} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import React,{act,useState,useRef} from 'react'
import {JSDOM} from 'jsdom'
import {transformWithEsbuild} from 'vite'
import {validIsoDay} from '../src/lib/assignmentCapacity.mjs'
let dom,createRoot,TaskActions,Approval
before(async()=>{
 dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'https://synthetic.invalid',pretendToBeVisual:true})
 for(const k of ['window','document','HTMLElement','HTMLInputElement','HTMLTextAreaElement'])globalThis[k]=k==='window'?dom.window:dom.window[k]
 globalThis.IS_REACT_ACT_ENVIRONMENT=true
 ;({createRoot}=await import('react-dom/client'))
 const picker=({value,onChange,ariaLabel,disabled})=>React.createElement('input',{type:'date',value,onChange:e=>onChange(e.target.value),'aria-label':ariaLabel,disabled})
 async function compile(source,name,ports){
  const {code}=await transformWithEsbuild(source,name+'.jsx',{loader:'jsx',jsx:'transform',jsxFactory:'React.createElement'})
  return new Function(...Object.keys(ports),code+'\nreturn '+name+';')(...Object.values(ports))
 }
 const ports={React,useState,useRef,validIsoDay,JalaliDatePicker:picker,today:()=> '2026-12-03',pretty:x=>x,minutes:x=>String(x),unitLabels:{library:'library'},extraTimeReasons:{},readableError:e=>e.message,reviewWorkerTime:()=>assert.fail('legacy review')}
 const src=readFileSync(new URL('../src/components/WindowManagerTaskActions.jsx',import.meta.url),'utf8').replace(/^import .*\n/gm,'').replace('export default function','function')
 TaskActions=await compile(src,'WindowManagerTaskActions',ports)
 const workspace=readFileSync(new URL('../src/OperationsWorkspace.jsx',import.meta.url),'utf8')
 Approval=await compile(workspace.slice(workspace.indexOf('function ApprovalCard('),workspace.indexOf('async function exportOpsExcelLegacy(')),'ApprovalCard',ports)
})
after(()=>{dom?.window.close();for(const k of ['window','document','HTMLElement','HTMLInputElement','HTMLTextAreaElement','IS_REACT_ACT_ENVIRONMENT'])delete globalThis[k]})
const task={id:'task',title:'synthetic',estimate_minutes:60,unit:'library',schedule_kind:'single_report_window',window_start:'2026-12-01',window_end:'2026-12-03',window_revision:2,state:'assigned'}
async function mount(Component,props,callback){
 const host=document.createElement('div');document.body.append(host);const root=createRoot(host)
 try{await act(async()=>root.render(React.createElement(Component,props)));await callback(host)}
 finally{await act(async()=>root.unmount());host.remove()}
}
const button=(host,label)=>[...host.querySelectorAll('button')].find(b=>b.textContent===label)
async function fill(input,value){
 const proto=input.tagName==='TEXTAREA'?window.HTMLTextAreaElement.prototype:window.HTMLInputElement.prototype
 const setter=Object.getOwnPropertyDescriptor(proto,'value').set
 await act(async()=>{setter.call(input,value);input.dispatchEvent(new window.Event('input',{bubbles:true}));input.dispatchEvent(new window.Event('change',{bubbles:true}))})
}
test('mounted manager task detail submits exact extension revision, no new parallel assignment',async()=>{
 const calls=[]
 await mount(TaskActions,{task,actions:{ready:true,submit:async(method,payload)=>calls.push({method,payload})},onSaved:async()=>true},async host=>{
  await act(async()=>button(host,'تمدید بازه').click())
  await fill(host.querySelector('[aria-label="پایان جدید بازه"]'),'2026-12-05')
  await fill(host.querySelector('textarea'),'دلیل تمدید نمونه')
  await act(async()=>host.querySelector('form').dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true})))
  assert.deepEqual(calls,[{method:'extendWindowTask',payload:{taskId:'task',revision:2,newEnd:'2026-12-05',reason:'دلیل تمدید نمونه'}}])
 })
})
test('mounted approval routes window report through scoped review and requires correction deadline',async()=>{
 const calls=[]
 await mount(Approval,{task:{...task,state:'submitted'},entry:{id:'entry',work_date:'2026-12-01',reported_minutes:60},worker:{name:'sample'},focused:true,windowActions:{ready:true,submit:async(method,payload)=>calls.push({method,payload})},onDone:async()=>true},async host=>{
  assert.equal(button(host,'نیازمند اصلاح').disabled,true)
  await fill(host.querySelector('input:not([type="number"]):not([type="date"])'),'دلیل اصلاح نمونه')
  await fill(host.querySelector('[aria-label="مهلت اصلاح گزارش"]'),'2026-12-07')
  await act(async()=>button(host,'نیازمند اصلاح').click())
  assert.deepEqual(calls,[{method:'reviewWindowReport',payload:{entryId:'entry',revision:2,decision:'changes_requested',approvedMinutes:null,note:'دلیل اصلاح نمونه',correctionDeadline:'2026-12-07'}}])
 })
})

test('mounted prior-work form sends manager-attested timestamp and simple evidence once',async()=>{
 const calls=[]
 await mount(TaskActions,{task,actions:{ready:true,submit:async(method,payload)=>calls.push({method,payload})},onSaved:async()=>true},async host=>{
  await act(async()=>button(host,'بررسی کار پیشین').click())
  await fill(host.querySelector('[aria-label="روز واقعی انجام کار"]'),'2026-12-02')
  await fill(host.querySelector('input[type="time"]'),'10:30')
  const field=label=>[...host.querySelectorAll('label')].find(x=>x.textContent.includes(label)).querySelector('input,textarea')
  await fill(field('مرجع مدرک'),'QA-REF')
  await fill(field('خلاصه مدرک'),'شرح نمونه کافی برای شواهد مدیر')
  await fill(field('دلیل تصمیم'),'دلیل تصمیم نمونه مدیر')
  await act(async()=>host.querySelector('form').dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true})))
  assert.equal(calls.length,1);assert.equal(calls[0].method,'resolveWindowPriorWork')
  assert.equal(calls[0].payload.performedAt,'2026-12-02T10:30:00+03:30')
  assert.equal(calls[0].payload.evidenceRef,'QA-REF');assert.equal(calls[0].payload.approvedMinutes,60)
 })
})
