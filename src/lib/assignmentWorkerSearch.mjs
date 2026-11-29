import {managerIdentityLabel} from './managerIdentityLabel.mjs'
// Search only; preserve the authoritative ID and selection.
export const normalizeWorkerSearch=value=>String(value??'').normalize('NFKC')
 .replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\u064b-\u065f\u0670]/g,'')
 .replace(/[\u200c\u200d]/g,' ').replace(/\s+/g,' ').trim().toLocaleLowerCase('fa-IR')
export function visibleAssignmentWorkers(workers,query=''){
 const words=normalizeWorkerSearch(query).split(' ').filter(Boolean)
 return workers.filter(w=>w.state==='active'&&words.every(word=>normalizeWorkerSearch(managerIdentityLabel(w.name,w.id)).includes(word)))
}
