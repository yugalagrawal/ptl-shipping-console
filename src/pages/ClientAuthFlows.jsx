import { useState } from 'react'
import Icon from '../components/Icon.jsx'
import { btnPrimary } from '../components/ui.js'

// Client-only sign-in extras on the Login page: Google SSO and mobile OTP
// (both dummy — nothing leaves the browser), plus first-time "Create account".
const LABEL = 'mb-1.5 block text-xs font-medium text-slate-500'
const INPUT =
  'w-full rounded-xl border border-slate-200 bg-white py-2.5 px-3.5 text-sm text-slate-800 placeholder:text-slate-400 transition-colors hover:border-slate-300 focus:border-brand-orange focus:outline focus:outline-2 focus:outline-brand-orange/20'
const ghost =
  'flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60'

const GoogleG = () => (
  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true">
    <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.9z" />
    <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.5 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24z" />
    <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.8V6.5H1.4a12 12 0 0 0 0 11z" />
    <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.5l4 3.1C6.3 6.9 8.9 4.8 12 4.8z" />
  </svg>
)

const Back = ({ onClick, children = 'Back to sign in' }) => (
  <button type="button" onClick={onClick} className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900">
    <Icon name="arrow-left" className="h-3.5 w-3.5" />
    {children}
  </button>
)

// Shown under "Continue" on the Client tab.
export function ClientAltOptions({ onGoogle, onMobile, onCreate, busy }) {
  return (
    <div className="mt-5">
      <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-wider text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        or
        <span className="h-px flex-1 bg-slate-200" />
      </div>
      <div className="mt-4 space-y-2.5">
        <button type="button" onClick={onGoogle} disabled={busy} className={ghost}>
          <GoogleG />
          {busy ? 'Connecting to Google…' : 'Continue with Google'}
        </button>
        <button type="button" onClick={onMobile} disabled={busy} className={ghost}>
          <Icon name="user" className="h-4 w-4 text-slate-400" />
          Sign in with mobile OTP
        </button>
      </div>
      <p className="mt-5 text-center text-sm text-slate-500">
        New to FLOW?{' '}
        <button type="button" onClick={onCreate} className="font-semibold text-brand-orange-dark hover:underline">
          Create an account
        </button>
      </p>
    </div>
  )
}

// Phone → OTP. Any 10 digits and any 6-digit code pass.
function MobileOtp({ cta, onDone }) {
  const [phone, setPhone] = useState('')
  const [sent, setSent] = useState(false)
  const [otp, setOtp] = useState('')
  if (!sent) {
    return (
      <form onSubmit={(e) => { e.preventDefault(); if (phone.length === 10) setSent(true) }} className="space-y-4">
        <div>
          <label className={LABEL}>Mobile number</label>
          <div className="flex items-center rounded-xl border border-slate-200 bg-white focus-within:border-brand-orange focus-within:outline focus-within:outline-2 focus-within:outline-brand-orange/20">
            <span className="border-r border-slate-200 px-3.5 text-sm text-slate-600">+91</span>
            <input
              autoFocus
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="10-digit number"
              className="w-full rounded-r-xl border-0 bg-transparent py-2.5 pl-3 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        </div>
        <button type="submit" disabled={phone.length !== 10} className={`w-full ${btnPrimary} disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-brand-orange`}>
          Send OTP
        </button>
      </form>
    )
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (otp.length === 6) onDone(phone) }} className="space-y-4">
      <p className="text-sm text-slate-500">
        Enter the 6-digit OTP sent to <span className="font-semibold text-slate-700">+91 {phone}</span>.
      </p>
      <input
        autoFocus
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="000000"
        value={otp}
        onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
        className="w-full rounded-xl border border-slate-200 bg-white py-2.5 text-center text-lg font-medium tracking-[0.5em] text-slate-800 transition-colors placeholder:text-slate-300 hover:border-slate-300 focus:border-brand-orange focus:outline focus:outline-2 focus:outline-brand-orange/20"
      />
      <button type="submit" disabled={otp.length !== 6} className={`w-full ${btnPrimary} disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-brand-orange`}>
        {cta}
      </button>
      <div className="flex justify-between text-xs text-slate-400">
        <button type="button" onClick={() => { setSent(false); setOtp('') }} className="hover:text-slate-700">Change number</button>
        <span>Resend OTP in 30s</span>
      </div>
    </form>
  )
}

export function ClientMobileSignIn({ onBack, onDone, accountName }) {
  return (
    <>
      <Back onClick={onBack} />
      <h2 className="text-[22px] font-semibold tracking-tight text-slate-900">Sign in with OTP</h2>
      <p className="mt-1 text-sm text-slate-500">We'll text a one-time code to your registered mobile.</p>
      <div className="mt-6">
        <MobileOtp cta="Sign in" onDone={onDone} />
      </div>
      {accountName && <p className="mt-4 text-center text-[11px] text-slate-400">Demo: you'll be signed in as {accountName}.</p>}
    </>
  )
}

// First-time account: business + contact name, then Google or mobile OTP.
export function ClientCreateAccount({ onBack, onGoogle, onMobileDone, busy }) {
  const [biz, setBiz] = useState('')
  const [name, setName] = useState('')
  const [method, setMethod] = useState(null)
  const ready = biz.trim().length > 1 && name.trim().length > 1
  return (
    <>
      <Back onClick={onBack} />
      <h2 className="text-[22px] font-semibold tracking-tight text-slate-900">Create your account</h2>
      <p className="mt-1 text-sm text-slate-500">Set up FLOW for your business in two steps.</p>

      {method === 'mobile' ? (
        <div className="mt-6">
          <MobileOtp cta="Create account" onDone={() => onMobileDone({ biz: biz.trim(), name: name.trim() })} />
          <button type="button" onClick={() => setMethod(null)} className="mt-3 text-xs text-slate-400 hover:text-slate-700">Use a different method</button>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          <div>
            <label className={LABEL}>Business name</label>
            <input value={biz} onChange={(e) => setBiz(e.target.value)} placeholder="e.g. FreshBrew Foods" className={INPUT} autoFocus />
          </div>
          <div>
            <label className={LABEL}>Your name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Neha Kapoor" className={INPUT} />
          </div>
          <div className="space-y-2.5 pt-1">
            <button type="button" disabled={!ready || busy} onClick={() => onGoogle({ biz: biz.trim(), name: name.trim() })} className={ghost}>
              <GoogleG />
              {busy ? 'Connecting to Google…' : 'Sign up with Google'}
            </button>
            <button type="button" disabled={!ready || busy} onClick={() => setMethod('mobile')} className={`w-full ${btnPrimary} disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-brand-orange`}>
              Sign up with mobile OTP
            </button>
          </div>
        </div>
      )}
    </>
  )
}
