import {ManagerDraftContext,createManagerDraftGuard,sameManagerRoute,DISCARD_DRAFT_MESSAGE} from './lib/managerDraftGuard.mjs'
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { documentTitleForOperationsIdentity } from './lib/routeTitles.mjs'
import {
  currentOperationsIdentity,
  getOperationsCandidates,
  provisionWorker,
  setCandidateScreening,
  setCandidateEmail,
  signInOperations,
  signOutOperations,
} from './lib/operations'
import { opsClient } from './lib/operations'
import { normalizeCandidateEmail, isValidCandidateEmail } from './lib/candidateEmail'
import { disabledWorkerCopy } from './lib/workerAccess.mjs'
import { validWorkerPasswordPair, workerPasswordChangeErrorCopy, edgeReportedPasswordUpdateFailure } from './lib/workerOnboardingRecovery.mjs'
import { watchOperationsResume } from './lib/operationsResume.mjs'
import { AdminOperations, WorkerOperations } from './OperationsWorkspace'
import ReportApp from './ReportApp'
import ManagerWorkspaceNav from './components/ManagerWorkspaceNav'
import ManagerWorkHubTabs from './components/ManagerWorkHubTabs'
import {createWorkPoolRouteFence} from './lib/workPoolRouteFence.mjs'
import DirectAssignmentFixtureHost from './components/DirectAssignmentFixtureHost'
import AssignmentRecoveryFixtureHost from './components/AssignmentRecoveryFixtureHost'
import AssignmentRecoveryReviewHost from './components/AssignmentRecoveryReviewHost'
import {resolveRecoveryReviewConfig} from './lib/recoveryReviewLifecycle.mjs'
import ManagerCandidatesWorkspace from './components/ManagerCandidatesWorkspace'
import {candidateOnboardingLabel,candidateAuthSignInLabel,candidateDisplayName,candidateDisplayMajor} from './lib/managerCandidateView.mjs'
import {fetchCandidatesWithAuthorizedWorkerIdentity} from './lib/managerCandidateWorkerOverlay.mjs'
import WorkerSecureLinkReissue from './components/WorkerSecureLinkReissue'
import {currentManagerDestination,nextManagerNavigation} from './lib/managerWorkspaceNav.mjs'
import {
  WORKER_PASSWORD_RECOVERY_REDIRECT,
  PASSWORD_RECOVERY_PENDING_KEY,
  isRecoveryCallbackHash,
  validNewPasswordPair,
} from './lib/passwordRecovery.mjs'
import './report.css'
import './ops.css'
import './manager-shell.css'
import {managerIdentityLabel} from './lib/managerIdentityLabel.mjs'

// UI availability is separately guarded by staff permissions and server-side
// OPS_EMAIL_INVITES_ENABLED. Enabling this public flag never bypasses the Edge gate.
const emailInvitesAvailable = import.meta.env.VITE_OPS_EMAIL_INVITES_AVAILABLE === 'true'
// Rollback-safe preview: preserve the current manager UI until the new shell is accepted.
const managerShellEnabled=import.meta.env.VITE_SWTB22_MANAGER_SHELL_UI==='true'
// Six-space manager IA is opt-in and remains OFF in the production env until owner visual acceptance.
const managerR5IaEnabled=import.meta.env.VITE_SWTB24_R5_MANAGER_IA_UI==='true'
const recoveryReviewConfig=resolveRecoveryReviewConfig(import.meta.env)
const typedReleaseRequested=import.meta.env.VITE_SWTB32_TYPED_ASSIGNMENT_RELEASE!==undefined&&import.meta.env.VITE_SWTB32_TYPED_ASSIGNMENT_RELEASE!=='false'
const TypedReleaseHost=import.meta.env.PROD&&import.meta.env.VITE_SWTB32_TYPED_ASSIGNMENT_RELEASE==='true'?lazy(()=>import('./components/TypedAssignmentReleaseHost.jsx')):null
const managerNavFlags={
 workPoolEnabled:import.meta.env.VITE_SWTB21_WORK_POOL_UI!=='false',
 termMembershipEnabled:import.meta.env.VITE_SWTB21_TERM_MEMBERSHIP_UI!=='false',
}

// Navigation-only state stays above the authorization-check placeholder, so
// secure unmounting cannot reset the selected manager tab or worker filter.
// No credentials, worker records or unsaved form inputs are cached here.
const initialAdminNavigation = () => ({
  section: managerShellEnabled ? 'work' : 'candidates',
  candidateView: 'applicants',
  candidateFilter: 'all',
  candidateSearch: '',
  candidateId: '',
  workView: managerShellEnabled ? 'inbox' : 'tasks',
  workPoolKind: 'general',
  workerId: '',
  taskWorkerId: '',
  taskUnit: '',
  taskState: '',
  taskSearch: '',
  taskOrder: 'latest',
  approvalWorkerId: '',
  approvalUnit: '',
  approvalKind: '',
  historyWorkerId: '',
  historyUnit: '',
  historyReview: '',
  historyFrom: '',
  historyTo: '',
  profileWorkerId: '',
})

// Navigation is non-sensitive and survives secure auth revalidation/unmounts.
const initialWorkerNavigation = () => ({ section:'tasks', taskRange:'today' })

const unitLabels = {
  library: 'کتابخانه',
  public_relations: 'روابط عمومی',
  research: 'پژوهش',
}
const screeningChoices = [
  ['pending', 'در انتظار بررسی'],
  ['approved', 'تأیید'],
  ['not_approved', 'عدم تأیید'],
]
const clearanceChoices = [
  ['pending', 'در انتظار استعلام'],
  ['cleared', 'تأیید شده'],
  ['not_cleared', 'عدم تأیید'],
]
const numbers = new Intl.NumberFormat('fa-IR')
const shortDate = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  dateStyle: 'medium',
  timeZone: 'Asia/Tehran',
})

function getMessage(error) {
  const raw = String(error?.message || '')
  if (/Invalid login credentials/i.test(raw)) return 'ایمیل یا رمز عبور صحیح نیست.'
  if (/Email not confirmed/i.test(raw)) return 'ایمیل این حساب هنوز تأیید نشده است.'
  if (/JWT|Auth session missing/i.test(raw)) return 'نشست شما منقضی شده؛ دوباره وارد شوید.'
  if (/Failed to fetch|Network/i.test(raw)) return 'ارتباط برقرار نشد. اینترنت را بررسی کنید.'
  if (/operations_access_denied/i.test(raw)) return 'این حساب مجوز مدیریت سامانه را ندارد.'
  if (/invalid_screening_status/i.test(raw)) return 'وضعیت مصاحبه یا استعلام نامعتبر است.'
  if (/screening_locked_after_activation/i.test(raw)) return 'پس از فعال‌سازی، وضعیت پذیرش از این فرم قابل تغییر نیست.'
  return 'عملیات تکمیل نشد. دوباره تلاش کنید و در صورت تکرار مشکل، دسترسی‌ها را بررسی کنید.'
}

function Login({ onLogin, busy, error, defaultMode, notice }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [forgotMode, setForgotMode] = useState(false)
  const [sendingRecovery, setSendingRecovery] = useState(false)
  const [recoverySent, setRecoverySent] = useState(false)
  const [recoveryError, setRecoveryError] = useState('')

  const requestRecovery = async event => {
    event.preventDefault()
    if (sendingRecovery || recoverySent) return
    setRecoveryError('')
    setSendingRecovery(true)
    try {
      const { error: sendError } = await opsClient.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo: WORKER_PASSWORD_RECOVERY_REDIRECT },
      )
      if (sendError) throw sendError
      // Deliberately avoid disclosing whether the address has an Auth account.
      setRecoverySent(true)
    } catch {
      setRecoveryError('درخواست در حال حاضر ارسال نشد. کمی بعد دوباره تلاش کنید.')
    } finally {
      setSendingRecovery(false)
    }
  }

  const toggleForgotMode = () => {
    setForgotMode(value => !value)
    setRecoveryError('')
    setRecoverySent(false)
    setPassword('')
  }

  return (
    <main className="report-shell report-shell--login ops-root" dir="rtl">
      <form
        className="report-login-card"
        onSubmit={forgotMode
          ? requestRecovery
          : event => { event.preventDefault(); onLogin(email.trim(), password) }}
      >
        <span className="report-eyebrow">دانشکده علوم انسانی شهید رجایی بابل</span>
        <div className="report-login-mark" aria-hidden="true">▦</div>
        <h1>{forgotMode
          ? 'بازیابی رمز عبور'
          : `ورود به ${defaultMode === 'worker' ? 'پنل دانشجوکار' : 'مدیریت دانشجوکارها'}`}</h1>
        <p>{forgotMode
          ? 'ایمیل همان حساب فعال را وارد کنید. در صورت امکان، لینک تعیین رمز تازه به صندوق شما فرستاده می‌شود.'
          : 'این بخش فقط برای دانشجوکارهای پذیرفته‌شده و مدیر مجاز است.'}</p>
        <label className="report-field">
          <span>ایمیل حساب</span>
          <input
            type="email"
            autoComplete="username"
            required
            dir="ltr"
            value={email}
            onChange={event => { setEmail(event.target.value); setRecoverySent(false) }}
            placeholder="example@email.com"
          />
        </label>
        {!forgotMode && <label className="report-field ops-login-password">
          <span>رمز عبور</span>
          <input
            type="password"
            autoComplete="current-password"
            minLength={8}
            required
            dir="ltr"
            value={password}
            onChange={event => setPassword(event.target.value)}
          />
        </label>}
        {!forgotMode && notice && <p role="status" className="ops-alert-success">{notice}</p>}
        {!forgotMode && error && <div role="alert" className="report-alert report-alert--error">{error}</div>}
        {forgotMode && recoverySent && <p role="status" className="ops-alert-success">
          اگر این ایمیل به حسابی در سامانه متصل باشد، لینک بازیابی برای آن ارسال شده است.
          صندوق ورودی و هرزنامه را بررسی کنید. لطفاً درخواست را پیاپی تکرار نکنید.
        </p>}
        {forgotMode && recoveryError && <p role="alert" className="report-alert report-alert--error">{recoveryError}</p>}
        <button type="submit" className="report-btn report-btn--primary"
          disabled={busy || sendingRecovery || (forgotMode && recoverySent)}>
          {forgotMode
            ? (sendingRecovery ? 'در حال ارسال درخواست…' : 'ارسال لینک بازیابی')
            : (busy ? 'در حال بررسی…' : 'ورود')}
        </button>
        <button type="button" className="ops-recovery-toggle" onClick={toggleForgotMode}>
          {forgotMode ? 'بازگشت به ورود با رمز' : 'رمز عبورم را فراموش کرده‌ام'}
        </button>
        <a className="report-back-link" href={window.location.pathname}>بازگشت به فرم عمومی</a>
      </form>
    </main>
  )
}

function RecoveryPasswordView({ onComplete, onCancel }) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [saving, setSaving] = useState(false)
  const [updated, setUpdated] = useState(false)
  const [error, setError] = useState('')

  const save = async event => {
    event.preventDefault()
    if (saving) return
    if (!updated && !validNewPasswordPair(password, confirmation)) {
      setError('رمز جدید باید ۸ تا ۱۲۸ نویسه باشد و تکرار آن یکسان وارد شود.')
      return
    }
    setSaving(true)
    setError('')
    let passwordWasUpdated = updated
    try {
      if (!updated) {
        const { error: updateError } = await opsClient.auth.updateUser({ password })
        if (updateError) throw updateError
        passwordWasUpdated = true
        setUpdated(true)
        setPassword('')
        setConfirmation('')
      }
      // Require a clean password login after successful recovery.
      await onComplete()
    } catch {
      setError(passwordWasUpdated
        ? 'رمز تغییر کرده، اما خروج خودکار کامل نشده است. دوباره «خروج و بازگشت» را بزنید.'
        : 'ثبت رمز جدید تکمیل نشد. از معتبر بودن لینک مطمئن شوید و دوباره تلاش کنید.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="report-shell report-shell--login ops-root" dir="rtl">
      <section className="report-login-card">
        <span className="report-eyebrow">دانشکده علوم انسانی شهید رجایی بابل</span>
        <h1>تعیین رمز جدید حساب</h1>
        <p>لینک بازیابی تأیید شده است. یک رمز جدید و اختصاصی انتخاب کنید. پس از ثبت، برای ورود باید از همین رمز استفاده کنید.</p>
        <form onSubmit={save} className="ops-recovery-form">
          {!updated && <>
            <label className="report-field">
              <span>رمز جدید (حداقل ۸ نویسه)</span>
              <input type="password" required minLength={8} maxLength={128}
                dir="ltr" autoComplete="new-password"
                value={password} onChange={event => setPassword(event.target.value)}/>
            </label>
            <label className="report-field">
              <span>تکرار رمز جدید</span>
              <input type="password" required minLength={8} maxLength={128}
                dir="ltr" autoComplete="new-password"
                value={confirmation} onChange={event => setConfirmation(event.target.value)}/>
            </label>
          </>}
          {error && <p role="alert" className="report-alert report-alert--error">{error}</p>}
          <button type="submit" className="report-btn report-btn--primary"
            disabled={saving || (!updated && (!password || !confirmation))}>
            {saving ? 'در حال انجام…' : updated ? 'خروج و بازگشت به ورود' : 'ثبت رمز جدید'}
          </button>
        </form>
        <button type="button" className="ops-recovery-toggle" onClick={onCancel} disabled={saving}>
          انصراف و خروج از حساب
        </button>
      </section>
    </main>
  )
}

function WorkerView({ profile, loginEmail, onLogout, initialPasswordRequired = false, navigation, setNavigation, refreshRevision = 0 }) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordEstablished, setPasswordEstablished] = useState(!initialPasswordRequired)
  const [recoveryOffered,setRecoveryOffered] = useState(false)
  const [explicitRetryAvailable,setExplicitRetryAvailable] = useState(false)
  const [settingsOpen,setSettingsOpen] = useState(false)
  const [manualRefreshRevision,setManualRefreshRevision] = useState(0)

  const changePassword = async (event,confirmExisting=false,retryInitialExplicitly=false) => {
    event.preventDefault()
    const recoveryMode=(recoveryOffered||confirmExisting)&&!retryInitialExplicitly
    setMessage('')
    setPasswordError('')
    if (!validWorkerPasswordPair(password, confirmation)) {
      setPasswordError('رمز باید ۸ تا ۱۲۸ نویسه، غیرخالی و با تکرار یکسان باشد.')
      return
    }
    setSaving(true)
    try {
      if (!passwordEstablished) {
        const body=recoveryMode?{password,mode:'confirm_existing_password'}:{password}
        const { data, error } = await opsClient.functions.invoke(
          'ops-complete-worker-onboarding',
          { body },
        )
        if (error || data?.ok !== true) {
          // Edge 422 is not proof that Auth performed no password update.
          // Offer a separate explicit retry; default remains proof-only.
          const offerExplicitRetry=!recoveryMode &&
            await edgeReportedPasswordUpdateFailure(error,data)
          const failure=new Error(data?.error || 'password_setup_failed')
          failure.offerExplicitRetry=offerExplicitRetry
          throw failure
        }
      } else {
        const { error } = await opsClient.auth.updateUser({ password })
        if (error) throw error
      }
    } catch (failure) {
      // A lost HTTP response can mean BOTH steps already succeeded. Before
      // offering any recovery, read the authoritative identity once. This
      // path never writes a second Auth password or an onboarding receipt.
      if (!passwordEstablished) {
        let alreadyReady=false
        try {
          const current=await currentOperationsIdentity()
          alreadyReady=current?.role==='worker'&&
            current.profile?.worker_id===profile.worker_id&&
            current.profile?.onboarding_state==='ready'
        } catch {}
        if(alreadyReady){
          setSaving(false)
          setPasswordEstablished(true)
          setRecoveryOffered(false)
          setExplicitRetryAvailable(false)
          setMessage('حساب شما طبق وضعیت سرور آماده استفاده است.')
          setPassword('')
          setConfirmation('')
          return
        }
        // Existing-password proof is always the default. Auth 422 may offer
        // an additional informed choice, never automatic password rotation.
        if(failure?.offerExplicitRetry)setExplicitRetryAvailable(true)
        else if(!recoveryMode)setExplicitRetryAvailable(false)
        setRecoveryOffered(true)
      }
      setSaving(false)
      setPasswordError(failure?.offerExplicitRetry
        ? 'سرویس ثبت رمز خطا برگرداند، اما ثبت‌شدن یا نشدن رمز قطعی نیست. ابتدا «تکمیل با همین رمز» را امتحان کنید. فقط اگر می‌خواهید آگاهانه رمز را دوباره تعیین کنید، گزینهٔ جداگانهٔ ثبت مجدد را انتخاب کنید.'
        : workerPasswordChangeErrorCopy({initialSetup: !passwordEstablished}))
      return
    }
    setSaving(false)
    setRecoveryOffered(false)
    setExplicitRetryAvailable(false)
    setMessage(recoveryMode?'تکمیل فعال‌سازی حساب تأیید شد.':'رمز اختصاصی حساب شما ثبت شد.')
    setPasswordEstablished(true)
    setSettingsOpen(false)
    setPassword('')
    setConfirmation('')
  }

  const accountSettingsPanel=(
<section id="ops-worker-account-settings"
        className={`report-panel ops-password-panel ${!passwordEstablished ? 'ops-password-panel--required' : 'ops-account-settings-panel'}`}>
        {passwordEstablished
          ? <div className="ops-settings-title"><h2>تنظیمات حساب · تغییر رمز عبور</h2>
            <button type="button" className="report-btn report-btn--light"
              onClick={()=>setSettingsOpen(false)}>بستن</button></div>
          : <><h2>در اولین ورود، رمز اختصاصی خودتان را تعیین کنید</h2>
              <p>حساب شما با لینک اختصاصی باز شده است. برای ادامه، یک رمز جدید حداقل ۸ نویسه‌ای تعیین کنید.</p></>}
        <form onSubmit={changePassword}>
          <label className="report-field">
            <span>{!passwordEstablished&&recoveryOffered?'رمز موجود برای تأیید (حداقل ۸ نویسه)':'رمز جدید (حداقل ۸ نویسه)'}</span>
            <input type="password" minLength={8} maxLength={128} required
              autoComplete={!passwordEstablished&&recoveryOffered?'current-password':'new-password'} dir="ltr"
              value={password} onChange={event => setPassword(event.target.value)}/>
          </label>
          <label className="report-field">
            <span>{!passwordEstablished&&recoveryOffered?'تکرار همین رمز موجود':'تکرار رمز جدید'}</span>
            <input type="password" minLength={8} maxLength={128} required
              autoComplete={!passwordEstablished&&recoveryOffered?'current-password':'new-password'} dir="ltr"
              value={confirmation} onChange={event => setConfirmation(event.target.value)}/>
          </label>
          {passwordError && <p className="report-alert report-alert--error" role="alert">{passwordError}</p>}
          {message && <p className="ops-alert-success" role="status">{message}</p>}
          {!passwordEstablished&&recoveryOffered&&<p className="ow-muted" role="status">
            در تلاش بعدی، فقط صحت همین رمز در حساب شما بررسی و فعال‌سازی تکمیل می‌شود؛
            رمز دوباره تغییر نمی‌کند. اگر نشست منقضی شده، با همین رمز وارد شوید
            یا از مسئول سامانه لینک امن تازه درخواست کنید.
          </p>}
          <button className="report-btn report-btn--primary" type="submit"
            disabled={saving || !password || !confirmation}>
            {saving ? 'در حال بررسی…' :
              !passwordEstablished
                ? recoveryOffered?'تکمیل با همین رمز (بدون تغییر رمز)':'ثبت رمز اختصاصی'
                : 'تغییر رمز'}
          </button>
          {!passwordEstablished&&explicitRetryAvailable&&<div className="ops-worker-recovery-existing" role="note">
            <p className="ow-muted">
              اگر رمز قبلاً ثبت شده باشد، اقدام زیر ممکن است آن را تغییر دهد.
              این گزینه فقط با انتخاب خود شما اجرا می‌شود و پیش‌فرض امن همان «تکمیل با همین رمز» است.
            </p>
            <button className="ops-recovery-toggle" type="button"
              disabled={saving||!password||!confirmation}
              onClick={event=>{void changePassword(event,false,true)}}>
              ثبت مجدد رمز با انتخاب من (ممکن است رمز قبلی تغییر کند)
            </button>
          </div>}
          {!passwordEstablished&&<div className="ops-worker-recovery-existing">
            <p className="ow-muted">اگر قبلاً رمز اختصاصی خود را ثبت کرده‌اید ولی فعال‌سازی کامل نشده،
              گزینه زیر فقط همان رمز را بررسی می‌کند و رمز جدیدی نمی‌سازد.</p>
            <button className="ops-recovery-toggle" type="button"
              disabled={saving||!password||!confirmation}
              onClick={event=>{void changePassword(event,true)}}>
              قبلاً رمز را ثبت کرده‌ام؛ تکمیل حساب بدون تغییر رمز
            </button>
          </div>}
        </form>
      </section>
  )
  return (
    <main className={`report-shell report-shell--dashboard ops-root ${passwordEstablished?'ops-worker-b3-view':''}`} dir="rtl">
      {!passwordEstablished&&<header className="report-header">
        <div>
          <span className="report-eyebrow">پنل اختصاصی دانشجوکار</span>
          <h1>سلام، {profile.name}</h1>
          <p>{unitLabels[profile.unit] || profile.unit} · حساب فعال</p>
          {loginEmail && <p className="ops-worker-login-email" title={loginEmail}>
            ایمیل ورود: <bdi dir="ltr">{loginEmail}</bdi>
          </p>}
        </div>
        <div className="report-header-actions">
          {passwordEstablished&&<button className="report-btn report-btn--ghost" type="button"
            onClick={()=>setManualRefreshRevision(v=>v+1)}>به‌روزرسانی</button>}
          {passwordEstablished&&<button className="report-btn report-btn--ghost" type="button"
            aria-expanded={settingsOpen} aria-controls="ops-worker-account-settings"
            onClick={()=>{setSettingsOpen(open=>!open);setPasswordError('');setMessage('')}}>تنظیمات حساب</button>}
          <button className="report-btn report-btn--ghost" type="button" onClick={onLogout}>خروج</button>
        </div>
      </header>}
      {!passwordEstablished&&message&&<p className="ops-alert-success" role="status">{message}</p>}
      {!passwordEstablished&&accountSettingsPanel}
      {passwordEstablished && <WorkerOperations profile={profile} navigation={navigation} setNavigation={setNavigation}
        workerName={profile.name} workerUnit={unitLabels[profile.unit]||profile.unit}
        loginEmail={loginEmail}
        settingsPanel={settingsOpen?accountSettingsPanel:null}
        settingsNotice={message}
        onLogout={onLogout}
        onRefresh={()=>setManualRefreshRevision(v=>v+1)}
        onToggleSettings={()=>{setSettingsOpen(open=>!open);setPasswordError('');setMessage('')}}
        settingsOpen={settingsOpen}
        refreshRevision={refreshRevision+manualRefreshRevision}/>}
    </main>
  )
}

// A suspended worker may see only their own status. No task, schedule, time,
 // password-management, candidate or manager operations are mounted here.
export function WorkerDisabledView({ profile, onLogout }) {
  const copy = disabledWorkerCopy(profile.state)
  if (!copy) return null

  return (
    <main className="report-shell report-shell--login ops-root" dir="rtl">
      <section className="report-login-card ops-disabled-card" aria-labelledby="ops-disabled-title">
        <span className="report-eyebrow">پنل اختصاصی دانشجوکار</span>
        <div className="report-login-mark" aria-hidden="true">▦</div>
        <h1 id="ops-disabled-title">{copy.title}</h1>
        <p role="status" className="ops-disabled-state">وضعیت حساب: {copy.status}</p>
        <p>{copy.description}</p>
        <dl className="ops-disabled-details">
          <div><dt>دانشجوکار</dt><dd>{profile.name}</dd></div>
          <div><dt>واحد همکاری</dt><dd>{unitLabels[profile.unit] || profile.unit}</dd></div>
        </dl>
        <button type="button" className="report-btn report-btn--primary" onClick={onLogout}>
          خروج از حساب
        </button>
      </section>
    </main>
  )
}

function CandidateCard({
 candidate, saving, onSave, onSaveEmail, onProvision, onReissue,
 draftValues, onDraftField,
}) {
  // The new inspector controls draft inputs above this component, retaining
  // incomplete work when changing candidates. Legacy cards keep local state.
  const [localInterview, localSetInterview] = useState(candidate.interview_status || 'pending')
  const [localClearance, localSetClearance] = useState(candidate.clearance_status || 'pending')
  const [localEmail, localSetEmail] = useState(candidate.email || '')
  const [localUnit, localSetUnit] = useState(candidate.primary_unit)
  const [localOnboardingMode, localSetOnboardingMode] = useState('secure_link')
  const controlled=typeof onDraftField==='function'
  const ControlsTag=controlled?'div':'details'
  const interview=controlled?(draftValues?.interview??candidate.interview_status??'pending'):localInterview
  const clearance=controlled?(draftValues?.clearance??candidate.clearance_status??'pending'):localClearance
  const email=controlled?(draftValues?.email??candidate.email??''):localEmail
  const unit=controlled?(draftValues?.unit??candidate.primary_unit):localUnit
  const onboardingMode=controlled?(draftValues?.onboardingMode??'secure_link'):localOnboardingMode
  const setInterview=v=>controlled?onDraftField('interview',v):localSetInterview(v)
  const setClearance=v=>controlled?onDraftField('clearance',v):localSetClearance(v)
  const setEmail=v=>controlled?onDraftField('email',v):localSetEmail(v)
  const setUnit=v=>controlled?onDraftField('unit',v):localSetUnit(v)
  const setOnboardingMode=v=>controlled?onDraftField('onboardingMode',v):localSetOnboardingMode(v)
  const hasWorker = Boolean(candidate.worker_id)
  const accepted = candidate.interview_status === 'approved'
    && candidate.clearance_status === 'cleared'
  const isChanged = interview !== candidate.interview_status
    || clearance !== candidate.clearance_status
  const normalizedEmail = normalizeCandidateEmail(email)
  const savedEmail = candidate.email || ''
  const emailChanged = normalizedEmail !== savedEmail
  const emailValid = isValidCandidateEmail(normalizedEmail)
  const eligible = accepted && !isChanged && !hasWorker && !!savedEmail && !emailChanged

  return (
    <article className="ops-candidate">
      <div className="ops-candidate__head">
        <div>
          <strong>{managerIdentityLabel(candidateDisplayName(candidate),candidate.id)}</strong>
          <small>{candidateDisplayMajor(candidate)} · ورودی {candidate.entry_year} · {unitLabels[candidate.primary_unit]}</small>
          {candidate.worker_id && candidateDisplayName(candidate)!==candidate.full_name && <small>نام هنگام ثبت‌نام: {candidate.full_name}</small>}
          {candidate.worker_id && candidateDisplayMajor(candidate)!==candidate.major && <small>رشته هنگام ثبت‌نام: {candidate.major}</small>}
          <small dir="ltr">{candidate.phone}</small>
        </div>
        <span className={`ops-status ${hasWorker ? 'ops-status--active' : ''}`}>
          {hasWorker ? (candidate.worker_state==='active'?'همکاری فعال':'حساب دانشجوکار ایجادشده') : 'داوطلب'}
        </span>
      </div>
      <ControlsTag className="ops-candidate-controls">
        {!controlled&&<summary>{hasWorker?'پرونده حساب و دسترسی':eligible?'بررسی و فعال‌سازی':'جزئیات و بررسی پرونده'}</summary>}
      {!hasWorker && (
        <>
          <div className="ops-field-row ops-email-row">
            <label className="report-field">
              <span>ایمیل داوطلب {savedEmail ? '(قابل اصلاح پیش از فعال‌سازی)' : '(برای ثبت‌نام‌های قبلی تکمیل کنید)'}</span>
              <input type="email" dir="ltr" autoComplete="off" maxLength={254}
                value={email} onChange={e => setEmail(e.target.value)}
                placeholder="student@example.com" disabled={saving}/>
            </label>
            <button className="report-btn report-btn--light ops-small-action" type="button"
              disabled={saving || !emailChanged || !emailValid}
              onClick={() => onSaveEmail(candidate.id, normalizedEmail)}>
              ذخیره ایمیل
            </button>
          </div>
          <div className="ops-field-row">
            <label className="report-field">
              <span>نتیجه مصاحبه</span>
              <select value={interview} onChange={e => setInterview(e.target.value)} disabled={saving}>
                {screeningChoices.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
              </select>
            </label>
            <label className="report-field">
              <span>نتیجه استعلام (فقط وضعیت)</span>
              <select value={clearance} onChange={e => setClearance(e.target.value)} disabled={saving}>
                {clearanceChoices.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
              </select>
            </label>
          </div>
          <button className="report-btn report-btn--light ops-small-action"
            type="button" disabled={!isChanged || saving}
            onClick={() => onSave(candidate.id, interview, clearance)}>
            ثبت نتیجه بررسی
          </button>
          {accepted && !hasWorker && (!savedEmail || emailChanged) && (
            <p className="ops-muted">برای فعال‌سازی حساب، ابتدا یک ایمیل معتبر را ذخیره کنید.</p>
          )}
          {eligible && (
            <form className="ops-provision" onSubmit={event => {
              event.preventDefault()
              onProvision(candidate.id, unit, email, onboardingMode)
            }}>
              <div className="ops-field-row">
                <label className="report-field">
                  <span>ایمیل ذخیره‌شده برای دعوت‌نامه</span>
                  <input type="email" readOnly dir="ltr" value={savedEmail}/>
                </label>
                <label className="report-field">
                  <span>واحد همکاری</span>
                  <select value={unit} onChange={e => setUnit(e.target.value)} disabled={saving}>
                    {Object.entries(unitLabels).map(([code,label]) => (
                      <option key={code} value={code}>{label}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="report-field ops-onboarding-select">
                <span>روش تحویل دسترسی</span>
                <select value={onboardingMode} onChange={e => setOnboardingMode(e.target.value)}>
                  <option value="secure_link">ساخت لینک امن برای تعیین رمز شخصی (پیشنهادی)</option>
                  <option value="password">نمایش رمز موقت (روش قبلی)</option>
                  <option value="email_link" disabled={!emailInvitesAvailable}>
                    {emailInvitesAvailable
                      ? 'فعال‌سازی حساب و ارسال لینک امن با ایمیل'
                      : 'ارسال ایمیل خودکار (پس از راه‌اندازی SMTP)'}
                  </option>
                </select>
              </label>
              <button className="report-btn report-btn--primary" type="submit" disabled={saving}>
                ایجاد حساب و فعال‌سازی
              </button>
              <small>{onboardingMode === 'email_link'
                ? 'پس از ایجاد حساب، درخواست ارسال لینک امن به ایمیل ثبت‌شده انجام می‌شود. دریافت واقعی پیام را در صندوق ورودی یا هرزنامه بررسی کنید؛ لینک اعتبار محدود دارد.'
                : onboardingMode === 'secure_link'
                  ? 'لینک اختصاصی فقط یک‌بار نمایش داده می‌شود و باید خصوصی تحویل داده شود. تنظیم Redirect URL در Supabase ضروری است.'
                  : 'رمز موقت فقط یک‌بار نمایش داده می‌شود؛ آن را از مسیر امن تحویل دهید.'}</small>
            </form>
          )}
        </>
      )}
      {hasWorker && <>
        <p className="ops-worker-state">ایمیل حساب: <span dir="ltr">{candidate.email || '—'}</span></p>
        <p className="ops-worker-state">واحد همکاری: {unitLabels[candidate.worker_unit] || 'نامشخص'} · وضعیت اداری: {candidate.worker_state === 'active' ? 'فعال' : candidate.worker_state === 'paused' ? 'تعلیق‌شده' : candidate.worker_state === 'inactive' ? 'غیرفعال' : 'نامشخص'}</p>
        <p className="ops-worker-state">راه‌اندازی حساب: {candidateOnboardingLabel(candidate)}</p>
        <p className="ops-worker-state">آخرین ورود در سرویس احراز هویت: {candidateAuthSignInLabel(candidate)}</p>
        <p className="ops-muted">این اطلاعات به‌تنهایی دریافت یا بازشدن ایمیل دعوت و ورود به محیط کاری دانشجوکار را ثابت نمی‌کنند.</p>
        <WorkerSecureLinkReissue
          key={`${candidate.worker_id}:${candidate.worker_state}`}
          workerId={candidate.worker_id}
          workerState={candidate.worker_state}
          saving={saving}
          onReissue={onReissue}
        />
      </>}
      </ControlsTag>
    </article>
  )
}

function AdminView({ onLogout, navigation, setNavigation:commitNavigation, refreshRevision = 0, workHubFixture=false, r5IaFixture=false, assignmentReceiptPort=null }) {
  const [fence]=useState(createWorkPoolRouteFence)
  const draftGuard=useMemo(createManagerDraftGuard,[assignmentReceiptPort?.readScopeOwner])
  const r5IaActive=managerShellEnabled&&(r5IaFixture===true||managerR5IaEnabled)
  const sharedReview=(import.meta.env.DEV&&assignmentReceiptPort?.batchWorkspace?.mode==='synthetic-review')||(typedReleaseRequested&&assignmentReceiptPort?.batchWorkspace?.mode==='typed-release')
  const activeDraftGuard=r5IaActive?(sharedReview?assignmentReceiptPort.managerDraftGuard:draftGuard):null
  const [routeNotice,setRouteNotice]=useState('')
  const routeFence=managerShellEnabled&&(workHubFixture===true||r5IaActive)&&managerNavFlags.workPoolEnabled?(sharedReview?assignmentReceiptPort.workPoolRouteFence:fence):null
  const setNavigation=change=>{
   if(!routeFence&&!activeDraftGuard){commitNavigation(change);return true}
   const next=typeof change==='function'?change(navigation):change
   if(routeFence&&!routeFence.permitsNavigation(navigation,next)){
    setRouteNotice('ابتدا نتیجه درخواست فرصت کاری را تعیین‌تکلیف کنید؛ جابه‌جایی فعلاً ممکن نیست.')
    return false
   }
   if(activeDraftGuard&&!activeDraftGuard.permitsNavigation(navigation,next,()=>window.confirm(DISCARD_DRAFT_MESSAGE)))return false
   setRouteNotice('')
   commitNavigation(prev=>{
    const candidate=typeof change==='function'?change(prev):change
    if(routeFence&&!routeFence.permitsNavigation(prev,candidate))return prev
    if(activeDraftGuard&&!sameManagerRoute(next,candidate))return prev
    return candidate
   })
   return true
  }
  const [rows, setRows] = useState([])
  const [busyId, setBusyId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [issuedCredentials, setIssuedCredentials] = useState(null)
  const [manualWorkRevision,setManualWorkRevision] = useState(0)
  const [manualReportRevision,setManualReportRevision] = useState(0)
  const [candidateDrafts,setCandidateDrafts] = useState({})
  // A slower, earlier manager RPC must never revive records after a newer
  // authorization failure or overwrite a more recent verified snapshot.
  const candidateReadSequence=useRef(0)
  useEffect(()=>()=>{candidateReadSequence.current+=1},[])
  const filter = navigation.candidateFilter
  const search = navigation.candidateSearch||''
  const selectedCandidateId = navigation.candidateId||''
  const adminSection = navigation.section
  const candidateView = navigation.candidateView || 'applicants'
  const recoveryReadScope=adminSection==='work'?'work':candidateView==='report'?'report':'candidates'
  // Fence before paint; passive data reads can only settle their own route.
  useLayoutEffect(()=>{assignmentReceiptPort?.setReadScope?.(recoveryReadScope)},[recoveryReadScope,assignmentReceiptPort?.readScopeOwner])
  const setCandidateView = value => setNavigation(previous => ({ ...previous, candidateView: value }))
  const setFilter = value => setNavigation(previous => ({ ...previous, candidateFilter: value }))
  const setCandidateSearch = value => setNavigation(previous=>({...previous,candidateSearch:value}))
  const setSelectedCandidateId = value => setNavigation(previous=>({...previous,candidateId:value}))
  const setCandidateDraftField = (id,field,value) => setCandidateDrafts(previous=>({
   ...previous,[id]:{...previous[id],[field]:value},
  }))
  const clearCandidateDraftFields = (id,fields) => setCandidateDrafts(previous=>{
   if(!previous[id])return previous
   const next={...previous},draft={...previous[id]}
   for(const field of fields)delete draft[field]
   if(Object.keys(draft).length)next[id]=draft
   else delete next[id]
   return next
  })
  const setAdminSection = value => setNavigation(previous => ({ ...previous, section: value }))

  const refresh = async () => {
    const readId=++candidateReadSequence.current
    const settleRead=assignmentReceiptPort?.beginScopedRead?.('candidates')
    if(!settleRead)assignmentReceiptPort?.setReadState?.('checking')
    // Never display a prior authorized snapshot while a new manager
    // permission/data read is pending. A rejected read stays blank;
    // only its own latest successful response may repopulate the list.
    setRows([])
    setLoading(true)
    setError('')
    try {
      // Optional fallback only when approved identity fields are absent from
      // ops_list_candidates. This path uses an EXISTING manager-guarded RPC;
      // no protected public operations API file or database function changes.
      const results = await fetchCandidatesWithAuthorizedWorkerIdentity({
        fetchCandidates:assignmentReceiptPort?.readCandidates?()=>assignmentReceiptPort.readCandidates(settleRead):getOperationsCandidates,
        // Use the already-injected manager session client. Never import a
        // second unmocked operations module into role-sensitive UI tests.
        fetchManagerSnapshot:async()=>{
          if(assignmentReceiptPort?.readWork)return assignmentReceiptPort.readWork(settleRead)
          const {data,error}=await opsClient.rpc('ops_get_operations_v3')
          if(error)throw error
          if(data?.error)throw new Error('manager_snapshot_denied')
          return data
        },
        enableFallback:import.meta.env.VITE_SWTB17_MANAGER_V3_IDENTITY_FALLBACK==='true',
      })
      if(readId!==candidateReadSequence.current)return false
      if(sharedReview){
        if(settleRead?.isCurrent?.()!==true)return false
        if(settleRead('ready',results)!==true)throw Error('CANDIDATE_READ_UNCONFIRMED')
      }
      setRows(results)
      if(!sharedReview){if(settleRead)settleRead('ready');else assignmentReceiptPort?.setReadState?.('ready')}
      return true
    } catch (e) {
      if(readId!==candidateReadSequence.current||sharedReview&&settleRead?.isCurrent?.()!==true)return false
      // A denied read invalidates both privileged rows and the previous
      // inspector selection; a later authorized refresh must require a new
      // explicit candidate selection, even if the same row is returned.
      setRows([])
      setCandidateDrafts({})
      activeDraftGuard?.clearRetained()
      setSelectedCandidateId('')
      setError(getMessage(e))
      if(settleRead)settleRead('failed');else assignmentReceiptPort?.setReadState?.('failed')
      return false
    } finally {
      if(readId===candidateReadSequence.current)setLoading(false)
    }
  }

  // The manager tab switch and post-authentication resume fetch the active
  // module. Other, unmounted workspaces fetch when they are selected.
  useEffect(() => {
    if (adminSection === 'candidates' && candidateView === 'applicants') void refresh()
    return ()=>{if(assignmentReceiptPort)candidateReadSequence.current+=1}
  }, [adminSection, candidateView, refreshRevision, assignmentReceiptPort?.workspaceReadRevision])
  const refreshCurrentSection = () => {
    if (adminSection === 'work') setManualWorkRevision(v => v + 1)
    else if (candidateView === 'report') setManualReportRevision(v => v + 1)
    else void refresh()
  }

  const saveScreening = async (id, interview, clearance) => {
    setBusyId(id); setError(''); setFlash('')
    try {
      await setCandidateScreening(id, interview, clearance)
      setFlash('وضعیت بررسی ثبت شد.')
      await refresh()
      clearCandidateDraftFields(id,['interview','clearance'])
    } catch (e) { setError(getMessage(e)) }
    finally { setBusyId('') }
  }

  const saveEmail = async (id, email) => {
    setBusyId(id);setError('');setFlash('')
    try {
      await setCandidateEmail(id,email)
      setFlash('ایمیل داوطلب در پرونده ذخیره شد.')
      await refresh()
      clearCandidateDraftFields(id,['email'])
    } catch (e) { setError(getMessage(e)) }
    finally { setBusyId('') }
  }

  const activate = async (id, unit, email, onboardingMode) => {
    setBusyId(id); setError(''); setFlash('')
    try {
      const result = await provisionWorker(id, unit, email, onboardingMode)
      setIssuedCredentials(result)
      setFlash(onboardingMode === 'email_link'
        ? result.email_send_requested
          ? 'حساب فعال شد و درخواست ارسال ایمیل ثبت شد. تحویل ایمیل را نیز بررسی کنید.'
          : 'حساب فعال شد ولی درخواست ارسال ایمیل ناموفق بود؛ لینک امن را جداگانه صادر کنید.'
        : 'حساب دانشجوکار فعال شد.')
      await refresh()
      clearCandidateDraftFields(id,['interview','clearance','email','unit','onboardingMode'])
    } catch (e) { setError(getMessage(e)) }
    finally { setBusyId('') }
  }

  const reissueLink = async (workerId) => {
    setBusyId(workerId); setError(''); setFlash('')
    try {
      const { data, error } = await opsClient.functions.invoke('ops-issue-worker-link', {
        body: { worker_id: workerId },
      })
      if (error || !data?.ok || !data.invitation_link) {
        throw error || new Error(data?.error || 'secure_link_generation_failed')
      }
      setIssuedCredentials(data)
      setFlash('لینک اختصاصی آماده شد؛ آن را فقط در مسیر خصوصی ارسال کنید.')
    } catch (e) { setError(getMessage(e)) }
    finally { setBusyId('') }
  }

  const filtered = useMemo(() => rows.filter(row => {
    if (filter === 'active') return Boolean(row.worker_id)
    if (filter === 'ready') return !row.worker_id &&
      row.interview_status === 'approved' && row.clearance_status === 'cleared'
    if (filter === 'pending') return !row.worker_id
    return true
  }), [rows, filter])

  const activeCount = rows.filter(row => Boolean(row.worker_id)).length
  const readyCount = rows.filter(row => !row.worker_id
    && row.interview_status === 'approved' && row.clearance_status === 'cleared').length
  const navFlags={...managerNavFlags,workHubFixture:managerShellEnabled&&workHubFixture===true,r5IaEnabled:r5IaActive,r5IaFixture:managerShellEnabled&&r5IaFixture===true}
  const currentDestination=currentManagerDestination(navigation,navFlags)
  const navigateManager=item=>setNavigation(previous=>nextManagerNavigation(previous,item))

  return (
    <main className={'report-shell report-shell--dashboard ops-root'+
      (managerShellEnabled?' swtb22-manager-enabled':'')} dir="rtl">
      {managerShellEnabled&&<ManagerWorkspaceNav navigation={navigation}
       onNavigate={navigateManager} {...navFlags}/>}
      <div className={managerShellEnabled?'swtb22-manager-main':undefined}>
      <header className="report-header">
        <div>
          <span className="report-eyebrow">دانشکده علوم انسانی شهید رجایی بابل</span>
          <h1>{managerShellEnabled?currentDestination?.label:'مدیریت دانشجوکارها'}</h1>
          <p>{managerShellEnabled?currentDestination?.description:
           'بررسی داوطلبان، مصاحبه، استعلام و فعال‌سازی حساب'}</p>
        </div>
        <div className="report-header-actions">
          <button type="button" className="report-btn report-btn--ghost" onClick={refreshCurrentSection} disabled={adminSection === 'candidates' && loading}>به‌روزرسانی</button>
          <button type="button" className="report-btn report-btn--ghost" onClick={onLogout}>خروج</button>
        </div>
      </header>
      {navFlags.r5IaEnabled&&<ManagerWorkHubTabs navigation={navigation} flags={navFlags} onNavigate={navigateManager}/>}
      {!managerShellEnabled&&<nav className="ow-tabs" aria-label="بخش‌های مدیریت دانشجوکار">
        <button type="button"
          className={adminSection === 'candidates' ? 'ow-tab is-selected' : 'ow-tab'}
          onClick={() => setAdminSection('candidates')}>داشبورد و داوطلبان</button>
        <button type="button"
          className={adminSection === 'work' ? 'ow-tab is-selected' : 'ow-tab'}
          onClick={() => setAdminSection('work')}>برنامه و کارها</button>
      </nav>}
      {adminSection !== 'work' && assignmentReceiptPort?.panel}
      {adminSection === 'candidates' && <>
      {!managerShellEnabled&&<nav className="ow-tabs ops-subtabs" aria-label="بخش‌های داشبورد و داوطلبان">
        <button type="button" className={candidateView === 'applicants' ? 'ow-tab is-selected' : 'ow-tab'}
          onClick={() => setCandidateView('applicants')}>داوطلبان و پذیرش</button>
        <button type="button" className={candidateView === 'report' ? 'ow-tab is-selected' : 'ow-tab'}
          onClick={() => setCandidateView('report')}>آمار و خروجی‌ها</button>
      </nav>}
      {candidateView === 'applicants' && (managerShellEnabled ?
       <ManagerCandidatesWorkspace rows={rows} filter={filter} search={search}
        selectedId={selectedCandidateId} onFilterChange={setFilter}
        onSearchChange={setCandidateSearch} onSelect={setSelectedCandidateId}
        loading={loading} error={error} flash={flash} busy={Boolean(busyId)}
        renderDetails={row=><CandidateCard
         key={row.id + ':' + row.interview_status + ':' + row.clearance_status + ':' + (row.worker_id||'')}
         candidate={row} saving={busyId===row.id||busyId===row.worker_id}
         draftValues={candidateDrafts[row.id]}
         onDraftField={(field,value)=>setCandidateDraftField(row.id,field,value)}
         onSave={saveScreening} onSaveEmail={saveEmail}
         onProvision={activate} onReissue={reissueLink}/>}/>
       :<>
      <section className="ops-kpis" aria-label="وضعیت دانشجوکارها">
        <article><span>کل داوطلبان</span><strong>{numbers.format(rows.length)}</strong></article>
        <article><span>آماده فعال‌سازی</span><strong>{numbers.format(readyCount)}</strong></article>
        <article><span>حساب‌های ایجادشده</span><strong>{numbers.format(activeCount)}</strong></article>
      </section>
      <section className="report-panel">
        <div className="report-panel-heading">
          <div><h2>داوطلبان و پذیرش</h2></div>
          <label className="report-field ops-filter">
            <span>نمایش</span>
            <select value={filter} onChange={e => setFilter(e.target.value)}>
              <option value="all">همه</option>
              <option value="pending">در انتظار فعال‌سازی</option>
              <option value="ready">تأییدهای تکمیل‌شده</option>
              <option value="active">حساب ایجادشده</option>
            </select>
          </label>
        </div>
        {error && <div role="alert" className="report-alert report-alert--error">{error}</div>}
        {flash && <div role="status" className="ops-alert-success">{flash}</div>}
        {loading && rows.length === 0 ? <p className="ops-muted">در حال دریافت اطلاعات…</p> :
          filtered.length ? (
            <div className="ops-list">
              {filtered.map(row => (
                <CandidateCard
                  key={row.id + ':' + row.interview_status + ':' + row.clearance_status + ':' + (row.worker_id || '')}
                  candidate={row}
                  saving={busyId === row.id || busyId === row.worker_id}
                  onSave={saveScreening}
                  onSaveEmail={saveEmail}
                  onProvision={activate}
                  onReissue={reissueLink}
                />
              ))}
            </div>
          ) : <p className="ops-muted">موردی برای نمایش وجود ندارد.</p>}
      </section>
      </>)}
      {candidateView === 'report' && <ReportApp adminMode
        refreshRevision={refreshRevision + manualReportRevision} />}
      </>}
      {managerShellEnabled&&adminSection==='work'&&navigation.workView==='inbox'&&
       <section className="swtb22-manager-home-links" aria-label="مسیرهای سریع کار روزانه">
        <div><h2>از کجا شروع کنم؟</h2>
         <p>برای پیگیری روزانه، بخش موردنظر را انتخاب کنید. هر اقدام در فضای اختصاصی خودش انجام می‌شود.</p></div>
        <div className="swtb22-manager-home-actions">
         <button type="button" onClick={()=>navigateManager({section:'candidates',view:'applicants'})}>بررسی داوطلبان</button>
         <button type="button" onClick={()=>navigateManager({section:'work',view:'tasks'})}>کارها و واگذاری</button>
         <button type="button" onClick={()=>navigateManager({section:'work',view:'availability'})}>برنامه حضور</button>
        </div>
       </section>}
      {routeFence&&routeNotice&&<p role="alert" className="report-alert report-alert--error">{routeNotice}</p>}
      {!navFlags.r5IaEnabled&&<ManagerWorkHubTabs navigation={navigation} flags={navFlags} onNavigate={navigateManager}/>}
      {adminSection === 'work' && <ManagerDraftContext.Provider value={activeDraftGuard}><AdminOperations navigation={navigation} setNavigation={setNavigation}
        assignmentReceiptPort={assignmentReceiptPort}
        refreshRevision={refreshRevision + manualWorkRevision}
        workReadRevision={assignmentReceiptPort?.batchWorkspace?.mode==='typed-release'?manualWorkRevision:undefined}
        hideSectionTabs={managerShellEnabled} loadOriginalCandidates={getOperationsCandidates} workPoolRouteFence={routeFence} /></ManagerDraftContext.Provider>}
      {issuedCredentials && (
        <div className="ops-modal" role="dialog" aria-modal="true" aria-labelledby="ops-credentials-title">
          <div className="ops-modal__card">
            <h2 id="ops-credentials-title">{issuedCredentials.onboarding_mode === 'email_link' ? 'حساب دانشجوکار فعال شد' : 'اطلاعات فعال‌سازی دانشجوکار'}</h2>
            <p>{issuedCredentials.onboarding_mode === 'email_link'
              ? issuedCredentials.email_send_requested
                ? 'درخواست ارسال دعوت‌نامه ثبت شد؛ دریافت ایمیل را با دانشجو بررسی کنید. ثبت درخواست به‌معنای تحویل قطعی نیست.'
                : 'دعوت‌نامه ایمیلی ارسال نشد. از روش امن دیگری برای تحویل دسترسی استفاده کنید.'
              : 'اطلاعات لینک یا رمز فقط همین یک‌بار نمایش داده می‌شود. آن را محرمانه و خصوصی تحویل دهید.'}</p>
            <label className="report-field">
              <span>ایمیل ورود</span>
              <input readOnly dir="ltr" value={issuedCredentials.email}/>
            </label>
            {issuedCredentials.invitation_link ? (
              <label className="report-field">
                <span>لینک امن تعیین رمز (محرمانه، با اعتبار محدود)</span>
                <textarea readOnly rows={4} dir="ltr" value={issuedCredentials.invitation_link} />
              </label>
            ) : issuedCredentials.temporary_password ? (
              <label className="report-field">
                <span>رمز موقت</span>
                <input readOnly dir="ltr" value={issuedCredentials.temporary_password}/>
              </label>
            ) : null}
            {(issuedCredentials.invitation_link || issuedCredentials.temporary_password) && (
              <button type="button" className="report-btn report-btn--light"
                onClick={() => navigator.clipboard?.writeText(
                  issuedCredentials.invitation_link
                    ? `لینک فعال‌سازی: ${issuedCredentials.invitation_link}`
                    : `ایمیل: ${issuedCredentials.email}\nرمز موقت: ${issuedCredentials.temporary_password}`
                )}>
                کپی اطلاعات محرمانه ورود
              </button>
            )}
            <button type="button" className="report-btn report-btn--primary"
              onClick={() => setIssuedCredentials(null)}>متوجه شدم، بستن</button>
          </div>
        </div>
      )}
      </div>
    </main>
  )
}

export default function OpsApp({ mode = 'admin', assignmentReceiptFixture=null, workHubFixture=false, r5IaFixture=false, dayBatchReviewFixture=null }) {
  // This does NOT trust a cached session for authorization. When the fresh
  // server identity check returns no user but a local Supabase session still
  // exists, we cannot distinguish temporary network failure from revoked
  // credentials. Fail closed and let the user explicitly repeat the online
  // identity+role check without reissuing a secure link.
  const verifyIdentityOrBlock = async () => {
    const verified = await currentOperationsIdentity()
    if (verified) return verified
    try {
      const {data} = await opsClient.auth.getSession()
      if (data?.session) throw new Error('OPS_IDENTITY_UNVERIFIED')
    } catch (e) {
      if (e?.message === 'OPS_IDENTITY_UNVERIFIED') throw e
    }
    return null
  }
  const [identity, setIdentity] = useState(null)
  const stageFactory=import.meta.env.DEV&&dayBatchReviewFixture?.mode==='staging-review'?dayBatchReviewFixture.createFixture:null
  const stageFixture=useMemo(()=>{
    if(typeof stageFactory!=='function'||identity?.role!=='admin'||!identity.user?.id)return null
    try{return stageFactory(identity.user.id)}catch{return null}
  },[stageFactory,identity?.role,identity?.user?.id])
  const [adminNavigation, setAdminNavigation] = useState(initialAdminNavigation)
  const [workerNavigation, setWorkerNavigation] = useState(initialWorkerNavigation)
  const [busy, setBusy] = useState(true)
  const [recheckingAccess, setRecheckingAccess] = useState(false)
  const [dataRefreshRevision, setDataRefreshRevision] = useState(0)
  const focusGateDialogRef = useRef(null)
  const [accessUnverified, setAccessUnverified] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [recoveryMode, setRecoveryMode] = useState(() => {
    const isCallback = isRecoveryCallbackHash(window.location.hash)
    try {
      if (isCallback) window.sessionStorage.setItem(PASSWORD_RECOVERY_PENDING_KEY, '1')
      return isCallback || window.sessionStorage.getItem(PASSWORD_RECOVERY_PENDING_KEY) === '1'
    } catch { return isCallback }
  })

  // The account's existing native assignment dialog may be in Chrome's top
  // layer. A z-index (or ::backdrop CSS) cannot rise above that dialog. Put
  // the privacy mask in a NEW native top-layer dialog, opened synchronously
  // before paint after the authorized subtree becomes hidden/inert. The mask
  // never contains cached worker or manager data.
  useLayoutEffect(() => {
    const dialog = focusGateDialogRef.current
    if (!dialog || !recheckingAccess || recoveryMode) return undefined
    try {
      if (typeof dialog.showModal === 'function' && !dialog.open) dialog.showModal()
    } catch {
      // Fail closed: the cached subtree remains inert and invisible.
    }
    return () => {
      if (dialog.open && typeof dialog.close === 'function') dialog.close()
    }
  }, [recheckingAccess, recoveryMode])

  useEffect(() => {
    const { data: { subscription } } = opsClient.auth.onAuthStateChange(event => {
      if (event === 'PASSWORD_RECOVERY') {
        try { window.sessionStorage.setItem(PASSWORD_RECOVERY_PENDING_KEY, '1') } catch {}
        setRecoveryMode(true)
      }
      if (event === 'SIGNED_OUT') {
        setAccessUnverified(false)
        setIdentity(null)
        setAdminNavigation(initialAdminNavigation)
        setWorkerNavigation(initialWorkerNavigation)
        setRecheckingAccess(false)
        setNotice('نشست این مرورگر پایان یافت. برای ورود مجدد از ایمیل حساب استفاده کنید؛ برای کار هم‌زمان با چند حساب، پروفایل‌های جداگانه باز کنید.')
      }
    })
    return () => subscription.unsubscribe()
  }, [])

  // The same valid worker may sign in through ?page=operations (or vice
  // versa). Display the name of the SERVER-VERIFIED workspace, never a
  // conflicting title inferred only from the link. Signed-out/blocked views
  // revert to the intended entry route without exposing a prior role.
  useEffect(() => {
    document.title = documentTitleForOperationsIdentity(identity?.role, mode)
  }, [identity?.role, mode])

  useEffect(() => {
    let mounted = true
    verifyIdentityOrBlock().then(result => {
      if (mounted) {
        if (result?.role === 'no_access') setError('برای این حساب، دسترسی عملیاتی فعال نشده است.')
        setIdentity(result?.role === 'no_access' ? null : result)
      }
    }).catch(() => {
      if (mounted) {
        setIdentity(null)
        setAccessUnverified(true)
      }
    }).finally(() => { if (mounted) setBusy(false) })
    return () => { mounted = false }
  }, [mode])

  // A previously open worker/admin dashboard is not proof that its role is still valid.
  // Recheck on tab resume; block stale operational components while verifying.
  useEffect(() => {
    if (!identity || recoveryMode) return
    return watchOperationsResume({
      windowTarget: window,
      documentTarget: document,
      readIdentity: verifyIdentityOrBlock,
      onStart: () => setRecheckingAccess(true),
      onIdentity: fresh => {
        // One Chrome profile stores ONE Supabase session. If a separate tab
        // signed in as another person, NEVER silently morph this A tab into
        // B's authenticated workspace. Prompt for isolated profile/login.
        if (fresh?.user?.id && identity.user?.id &&
            fresh.user.id !== identity.user.id) {
          setAdminNavigation(initialAdminNavigation)
          setWorkerNavigation(initialWorkerNavigation)
          setIdentity(null)
          setAccessUnverified(false)
          setError('نشست مرورگر به حساب دیگری تغییر کرده است. برای بررسی هم‌زمان چند حساب از پروفایل‌های جداگانهٔ مرورگر استفاده کنید.')
        } else if (!fresh || fresh.role === 'no_access') {
          setError('دسترسی این نشست دیگر معتبر نیست. لطفاً مجدداً وارد شوید.')
          setAdminNavigation(initialAdminNavigation)
          setWorkerNavigation(initialWorkerNavigation)
          setAccessUnverified(false)
          setIdentity(null)
        } else {
          setAccessUnverified(false)
          // Never carry a former administrator's selection across identities.
          if (fresh.role !== identity.role || fresh.user?.id !== identity.user?.id) {
            setAdminNavigation(initialAdminNavigation)
            setWorkerNavigation(initialWorkerNavigation)
          }
          setError('')
          setIdentity(fresh)
          // Authorization has just been checked ONLINE. Only now ask the
          // still-mounted, same-principal view to fetch fresh task/report data.
          // This changes a prop, not the React identity key or form draft.
          if (fresh.role === identity.role && fresh.user?.id === identity.user?.id)
            setDataRefreshRevision(v => v + 1)
        }
      },
      onFailure: () => {
        // We have no fresh authorization. Immediately UNMOUNT the old secure
        // view; do not assume its previous session was actually revoked.
        // Require a new server validation via an explicit, read-only button.
        setAdminNavigation(initialAdminNavigation)
        setWorkerNavigation(initialWorkerNavigation)
        setIdentity(null)
        setAccessUnverified(true)
        setError('')
      },
      onFinish: () => setRecheckingAccess(false),
    })
  }, [Boolean(identity), identity?.role, identity?.user?.id, recoveryMode])

  const retryIdentityVerification = async () => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const fresh = await verifyIdentityOrBlock()
      setAccessUnverified(false)
      if (!fresh || fresh.role === 'no_access') {
        setIdentity(null)
        setError('نشست معتبر نیست. با ایمیل حساب و رمز انتخابی خود وارد شوید.')
      } else {
        setIdentity(fresh)
      }
    } catch {
      setAccessUnverified(true)
      setIdentity(null)
      setError('اتصال برای بررسی مجوز برقرار نشد؛ دوباره تلاش کنید.')
    } finally { setBusy(false) }
  }

  const clearRecoveryIntent = () => {
    try { window.sessionStorage.removeItem(PASSWORD_RECOVERY_PENDING_KEY) } catch {}
    setRecoveryMode(false)
  }

  const login = async (email, password) => {
    setRecheckingAccess(false)
    setBusy(true); setAccessUnverified(false); setError(''); setNotice('')
    try {
      await signInOperations(email, password)
      const who = await currentOperationsIdentity()
      if (!who || who.role === 'no_access') {
        await signOutOperations()
        throw new Error('operations_access_denied')
      }
      setAdminNavigation(initialAdminNavigation)
      setWorkerNavigation(initialWorkerNavigation)
      setIdentity(who)
    } catch (e) { setError(getMessage(e)) }
    finally { setBusy(false) }
  }

  const logout = async () => {
    setRecheckingAccess(false)
    setAccessUnverified(false)
    setAdminNavigation(initialAdminNavigation)
    setWorkerNavigation(initialWorkerNavigation)
    setBusy(true)
    try { await signOutOperations() }
    finally { clearRecoveryIntent(); setIdentity(null); setBusy(false) }
  }

  const finishRecovery = async () => {
    await signOutOperations()
    clearRecoveryIntent()
    setAdminNavigation(initialAdminNavigation)
    setWorkerNavigation(initialWorkerNavigation)
    setIdentity(null)
    setError('')
    setNotice('رمز جدید ثبت شد. اکنون با ایمیل حساب و رمز جدید وارد شوید.')
  }

  if (accessUnverified && !identity && !recoveryMode) return (
    <main className="report-shell report-shell--login ops-root" dir="rtl">
      <section className="report-login-card" role="alert">
        <h1>دسترسی نیازمند بررسی مجدد است</h1>
        <p>تأیید آنلاین مجوز کامل نشد؛ برای حفاظت از اطلاعات، پنل بسته شده است.
        این اتفاق لزوماً به معنی خروج از حساب یا تغییر رمز نیست.</p>
        {error && <p className="report-alert report-alert--error">{error}</p>}
        <button type="button" className="report-btn report-btn--primary"
          disabled={busy} onClick={retryIdentityVerification}>
          {busy ? 'در حال بررسی مجوز…' : 'بررسی دوبارهٔ دسترسی'}
        </button>
        <p>اگر نشست واقعاً منقضی شده باشد، فرم ورود نمایش داده می‌شود.</p>
      </section>
    </main>
  )
  if (busy && !identity) return (
    <main className="report-shell report-shell--login ops-root" dir="rtl">
      <div className="report-login-card"><p>در حال بررسی دسترسی…</p></div>
    </main>
  )

  if (recoveryMode && !identity) return (
    <main className="report-shell report-shell--login ops-root" dir="rtl">
      <section className="report-login-card">
        <h1>لینک بازیابی قابل استفاده نیست</h1>
        <p>اگر لینک منقضی شده یا نشست ایجاد نشده است، از فرم ورود دوباره درخواست بازیابی بدهید.</p>
        <button type="button" className="report-btn report-btn--primary" onClick={logout}>
          بازگشت به صفحه ورود
        </button>
      </section>
    </main>
  )
  if (recoveryMode) return <RecoveryPasswordView onComplete={finishRecovery} onCancel={logout}/>
  if (!identity) return <Login onLogin={login} busy={busy} error={error} defaultMode={mode} notice={notice}/>
  // Keep same-account unsent form state through a role revalidation on
  // tab focus, but never present or accept input in privileged UI while
  // permission is being checked. Identity/role/revocation changes remount.
  const ReceiptHost=[2,3].includes(assignmentReceiptFixture?.version)?AssignmentRecoveryFixtureHost:DirectAssignmentFixtureHost
  // Injected DEV review only. No component import, build-time release switch or actual credentials.
  const dayBatchRequested=import.meta.env.DEV&&dayBatchReviewFixture!==null
  const ReviewHost=dayBatchReviewFixture?.Host
  const stageRequested=dayBatchReviewFixture?.mode==='staging-review'
  const reviewFixture=stageRequested?stageFixture:dayBatchReviewFixture?.fixture
  const validReviewMode=stageRequested?import.meta.env.DEV&&import.meta.env.VITE_SWTB28_STAGING_REVIEW_UI==='true'&&recoveryReviewConfig.mode==='review'&&reviewFixture?.mode==='staging-review'&&reviewFixture.projectUrl===recoveryReviewConfig.projectUrl:reviewFixture?.mode==='synthetic-review'
  const validDayBatchReview=dayBatchRequested&&r5IaFixture===true&&managerShellEnabled&&assignmentReceiptFixture===null&&typeof ReviewHost==='function'&&validReviewMode&&reviewFixture.actorId===identity.user?.id
  const reviewScope=adminNavigation.section==='work'?'work':adminNavigation.candidateView==='report'?'report':'candidates'
  const authorizedView = identity.role === 'admin'
    ? (typedReleaseRequested
      ? (TypedReleaseHost&&managerShellEnabled&&managerR5IaEnabled&&dayBatchReviewFixture===null&&assignmentReceiptFixture===null&&recoveryReviewConfig.mode==='release'&&recoveryReviewConfig.version===3
        ? <Suspense fallback={<p role="status">در حال آماده‌سازی مسیر جدید واگذاری…</p>}><TypedReleaseHost key={'typed-release:'+identity.user?.id} auth={opsClient.auth} actorId={identity.user?.id} scope={reviewScope} checking={recheckingAccess||busy} onLogout={logout}>
           {({workspacePort,guardedLogout})=><AdminView onLogout={guardedLogout} navigation={adminNavigation} setNavigation={setAdminNavigation} refreshRevision={dataRefreshRevision} assignmentReceiptPort={workspacePort}/>}
          </TypedReleaseHost></Suspense>:<main role="alert" dir="rtl">مسیر جدید واگذاری در دسترس نیست؛ ثبت جایگزین انجام نمی‌شود.<button type="button" onClick={logout}>خروج</button></main>)
      : dayBatchRequested
      ? (validDayBatchReview?<ReviewHost key={'day-batch-review:'+identity.user?.id} workspace fixture={reviewFixture} scope={reviewScope} checking={recheckingAccess||busy} onLogout={logout}>
         {({workspacePort,guardedLogout})=><AdminView onLogout={guardedLogout} navigation={adminNavigation} setNavigation={setAdminNavigation} refreshRevision={dataRefreshRevision} assignmentReceiptPort={workspacePort} r5IaFixture={r5IaFixture} workHubFixture={workHubFixture}/>}
        </ReviewHost>:<main role="alert" dir="rtl">مسیر بررسی آزمایشی در دسترس نیست.<button type="button" onClick={logout}>خروج</button></main>)
      : assignmentReceiptFixture===null&&recoveryReviewConfig.mode!=='off'
      ? <AssignmentRecoveryReviewHost key={'review-admin:' + identity.user?.id}
         config={recoveryReviewConfig} auth={opsClient.auth} actorId={identity.user?.id}
         checking={recheckingAccess||busy} onLogout={logout}>
         {(port,guardedLogout)=><AdminView onLogout={guardedLogout} navigation={adminNavigation} setNavigation={setAdminNavigation}
          refreshRevision={dataRefreshRevision} assignmentReceiptPort={port} workHubFixture={workHubFixture} r5IaFixture={r5IaFixture}/>}
        </AssignmentRecoveryReviewHost>
      : assignmentReceiptFixture===null
      ? <AdminView key={'admin:' + identity.user?.id}
        onLogout={logout} navigation={adminNavigation} setNavigation={setAdminNavigation}
        refreshRevision={dataRefreshRevision} workHubFixture={workHubFixture} r5IaFixture={r5IaFixture}/>
      : <ReceiptHost key={'fixture-admin:' + identity.user?.id}
         actorId={identity.user?.id} checking={recheckingAccess} fixture={assignmentReceiptFixture}>
         {port=><AdminView onLogout={logout} navigation={adminNavigation} setNavigation={setAdminNavigation}
          refreshRevision={dataRefreshRevision} assignmentReceiptPort={port} workHubFixture={workHubFixture} r5IaFixture={r5IaFixture}/>}
        </ReceiptHost>)
    : identity.role === 'worker_disabled'
      ? <WorkerDisabledView key={'disabled:' + identity.user?.id + ':' + identity.profile?.state}
          profile={identity.profile} onLogout={logout}/>
      : <WorkerView
          key={'worker:' + (identity.user?.id || identity.profile?.worker_id) + ':' +
            identity.profile?.worker_id + ':' + identity.profile?.state + ':' +
            identity.profile?.onboarding_state}
          profile={identity.profile}
          loginEmail={identity.user?.email}
          navigation={workerNavigation}
          setNavigation={setWorkerNavigation}
          onLogout={logout}
          initialPasswordRequired={identity.profile?.onboarding_state === 'password_required'}
          refreshRevision={dataRefreshRevision}/>
  return (
    <>
      <div className={recheckingAccess ? 'ops-recheck-frozen' : undefined}
        inert={recheckingAccess}
        aria-hidden={recheckingAccess ? 'true' : undefined}>
        {authorizedView}
      </div>
      {recheckingAccess && !recoveryMode && (
        <dialog ref={focusGateDialogRef}
          className="ops-recheck-curtain ops-root" dir="rtl"
          role="status" aria-live="polite"
          aria-label="در حال تأیید مجدد مجوز؛ تعاملات موقتاً متوقف است.">
          <div className="ops-recheck-layout" aria-hidden="true">
            <div className="ops-recheck-banner">
              <span className="ops-recheck-ghost ops-recheck-ghost--title" />
              <span className="ops-recheck-ghost ops-recheck-ghost--subtitle" />
            </div>
            <div className="ops-recheck-toolbar">
              <span className="ops-recheck-ghost ops-recheck-ghost--tab" />
              <span className="ops-recheck-ghost ops-recheck-ghost--tab" />
              <span className="ops-recheck-ghost ops-recheck-ghost--tab" />
            </div>
            <div className="ops-recheck-panels">
              <div className="ops-recheck-panel">
                <span className="ops-recheck-ghost ops-recheck-ghost--heading" />
                <span className="ops-recheck-ghost ops-recheck-ghost--line" />
                <span className="ops-recheck-ghost ops-recheck-ghost--line" />
              </div>
              <div className="ops-recheck-panel">
                <span className="ops-recheck-ghost ops-recheck-ghost--heading" />
                <span className="ops-recheck-ghost ops-recheck-ghost--line" />
                <span className="ops-recheck-ghost ops-recheck-ghost--line" />
              </div>
            </div>
          </div>
          <span className="ops-recheck-indicator">
            <span className="ops-recheck-indicator__dot" />
            بررسی کوتاه دسترسی…
          </span>
        </dialog>
      )}
    </>
  )
}
