// Version-specific registry; no production or hosted runner dispatch.
export const PACK = Object.freeze({
 version:'1.0.2', contractVersion:1,
 sourceTree:'feb97c71c92d82a3a8b4216ee3edac97bfd18f08',
 applicationRelease:'Pages186',
 runtimeInputs:{'index.html':'1aa11a1c46ebaea4748daf91ff3a4e39fd07637f','package.json':'af72ba27c31ed7d3c8d01f4036937331af6f0c3c','package-lock.json':'ea49758d2445dcc6925dbf4febc5bc0844c50b95','vite.config.js':'2553885f37533661066f19abfceb0fa5e81ab132','.env.production':'15eace438f52abaa4e75ae200f6ca8d0d933a3bc'},
 nodeFileCount:115,
 capabilities:{
 'manager.work':['manager','resume','receipt','typed'],
 'manager.presence':['manager','resume'],
 'manager.terms':['terms','manager'],
 'worker.work':['mobile','workerVisual'],
 'worker.presence':['mobile','workerVisual'],
 'worker.history-account':['mobile','workerVisual'],
 'shared.identity-recovery':['resume','trace','receipt','typed','workerVisual'],
 'shared.credit-policy':['terms','mobile','typed']
 },
 jobs:[
 {id:'manager',file:'tests/browser/run-swtb22-manager-smoke.mjs',tags:['visual','interaction'],evidence:'test-results/swtb22-manager-synthetic',png:true},
 {id:'terms',file:'tests/browser/run-manager-term-smoke.mjs',tags:['visual','interaction','functional'],evidence:'test-results/swtb20-manager-dialogs',png:true},
 {id:'mobile',strictWorkerPolicy:true,file:'tests/browser/run-swtb24-worker-mobile-smoke.mjs',tags:['visual','interaction','functional'],marker:'PASS R3_STRICT_V3_NO_DOWNGRADE'},
 {id:'workerVisual',file:'tests/browser/run-swtb65-worker-visual.mjs',tags:['visual','interaction','security'],evidence:'test-results/swtb65-worker-visual',png:true,marker:'SWTB65_WORKER_VISUAL_FREEZE_AND_11_CAPTURES_PASS 11'},
 {id:'resume',file:'tests/browser/run-swtb61-resume-diagnostic.mjs',tags:['visual','interaction','security'],evidence:'test-results/swtb61-resume-diagnostic',png:true,marker:'SWTB62_SAME_PRINCIPAL_DRAFT_RESTORED_DENIAL_UNMOUNTS_NO_WRITES'},
 {id:'trace',file:'tests/browser/run-swtb74-resume-trace.mjs',tags:['interaction','performance'],evidence:'test-results/swtb74-resume-trace',marker:'SWTB75_SINGLE_SCOPED_READ_9_SAMPLES_NO_WRITES_PASS'},
 {id:'receipt',file:'tests/browser/run-swtb66-resume-receipt.mjs',tags:['functional','security','interaction'],evidence:'test-results/swtb66-resume-receipt',marker:'PASS SWTB66_BATCH_DESK_UNKNOWN_RESUME_NO_DUPLICATE_NO_NETWORK'},
 {id:'typed',file:'tests/browser/run-swtb32-typed-release-opsapp.mjs',tags:['functional','security'],evidence:'test-results/swtb32-typed-release-synthetic',marker:'PASS SWTB32_NORMAL_BUILD_TYPED_RELEASE_HELD_ADMITTED_BATCH_DESK_RECOVERY_NO_NETWORK'}
 ],
 securityTests:['tests/releaseBoundary.test.mjs','tests/swtb43ProductionBuildContract.test.mjs','tests/operationsResumeActivation.test.mjs','tests/swtb24R5DraftGuard.test.mjs','tests/swtb32TypedAssignmentReleaseAdmission.test.mjs','tests/swtb32TypedReleaseOwner.test.mjs','tests/swtb32TypedReleaseTransport.test.mjs']
});
