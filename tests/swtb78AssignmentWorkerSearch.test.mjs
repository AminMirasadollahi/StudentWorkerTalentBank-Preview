import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeWorkerSearch,visibleAssignmentWorkers} from '../src/lib/assignmentWorkerSearch.mjs'
const workers=[{id:'a',name:'علی کاظمی',state:'active'},{id:'b',name:'سارا رضایی',state:'active'},{id:'c',name:'علی کاظمی',state:'inactive'},{id:'d',name:'  ',state:'active'}]
test('Persian/Arabic search variants preserve original IDs and active-only eligibility',()=>{
 assert.equal(normalizeWorkerSearch('عَلِي كاظمي'),'علی کاظمی')
 assert.deepEqual(visibleAssignmentWorkers(workers,'كاظمي علی').map(w=>w.id),['a'])
 assert.deepEqual(visibleAssignmentWorkers(workers,'رضایی').map(w=>w.id),['b'])
 assert.deepEqual(visibleAssignmentWorkers(workers,'نام ثبت نشده').map(w=>w.id),['d'])
 assert.deepEqual(visibleAssignmentWorkers(workers,'').map(w=>w.id),['a','b','d'])
 assert.deepEqual(visibleAssignmentWorkers(workers,'ناشناخته'),[])
})
