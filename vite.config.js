import { defineConfig, loadEnv } from 'vite'
import {resolveRecoveryReviewConfig} from './src/lib/recoveryReviewLifecycle.mjs'
import react from '@vitejs/plugin-react'

export default defineConfig(({mode})=>{
  const env=loadEnv(mode,process.cwd(),'VITE_')
  if(mode!=='production'||env.VITE_SWTB_REV05_STAGING_ONLY!=='true'||env.VITE_SUPABASE_URL!=='https://zfwiurpbwoplidavnnyh.supabase.co'||env.VITE_SWTB32_TYPED_RELEASE_ID!=='b56a9f7ab70b78331042f9a5c60125b804194f04')throw Error('REV05_STAGING_ONLY_BUILD_REQUIRED')
  const config=resolveRecoveryReviewConfig(env)
  if(config.mode==='blocked')throw Error('SWTB22_REVIEW_CONFIG_BLOCKED')
  return {plugins:[react()],base:'/StudentWorkerTalentBank-Preview/'}
})
