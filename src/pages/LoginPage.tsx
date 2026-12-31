import { useState, type FormEvent, type SVGProps } from 'react'
import { useNavigate } from 'react-router-dom'
import { Camera } from 'lucide-react'
import { DwarpalBrandPanel } from '../components/DwarpalLogo'
import {
  AUTH_TOKEN_KEY,
  USER_ROLE_KEY,
  getApiError,
  HOME_PATH,
  clearSession,
  normalizeRole,
} from '../services/api'
import {
  forgotPassword,
  loginRequestOtp,
  resetPassword,
  verifyLoginOtp,
} from '../services/authService'

function PhoneIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect x="5.5" y="2.5" width="9" height="15" rx="1.8" />
      <path d="M9.5 14.75h1" />
    </svg>
  )
}

function LockIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect x="4.25" y="8.75" width="11.5" height="8" rx="1.8" />
      <path d="M6.75 8.75V6.25a3.25 3.25 0 0 1 6.5 0v2.5" />
    </svg>
  )
}

function EyeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M2.25 10s2.75-5 7.75-5 7.75 5 7.75 5-2.75 5-7.75 5-7.75-5-7.75-5Z" />
      <circle cx="10" cy="10" r="2.25" />
    </svg>
  )
}

function EyeOffIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M3 3l14 14" />
      <path d="M8.4 8.4a2.25 2.25 0 0 0 3.2 3.2" />
      <path d="M5.6 5.6C3.65 7 2.25 10 2.25 10s2.75 5 7.75 5c1.5 0 2.83-.45 3.94-1.14" />
      <path d="M16.1 12.6C17.16 11.4 17.75 10 17.75 10s-2.75-5-7.75-5c-.7 0-1.36.1-1.98.27" />
    </svg>
  )
}

export default function LoginPage() {
  const navigate = useNavigate()

  const [step, setStep] = useState<'signin' | 'otp' | 'forgot' | 'reset'>('signin')
  const [mobile, setMobile] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [challengeId, setChallengeId] = useState<string | null>(null)
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSignInSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    if (mobile.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.')
      return
    }
    if (!password.trim()) {
      setError('Please enter your password.')
      return
    }

    setIsSubmitting(true)
    try {
      const data = await loginRequestOtp({
        phone_number: `+91${mobile}`,
        password,
      })

      setChallengeId(data.challenge_id)
      setOtp('')
      setStep('otp')
    } catch (err) {
      setError(getApiError(err, 'Invalid mobile number or password.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleOtpSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    if (otp.length !== 6) {
      setError('Please enter the 6-digit OTP.')
      return
    }
    if (!challengeId) {
      setError('Session expired. Please sign in again.')
      setStep('signin')
      return
    }

    setIsSubmitting(true)
    try {
      const data = await verifyLoginOtp(challengeId, { otp })
      const token =
        data.token ?? data.access ?? data.access_token ?? data.auth_token

      if (!token) {
        setError('Authentication token was not returned by the server.')
        return
      }

      // Read user role from OTP response and save token + role for routing
      const rawRole =
        data.role ??
        data.user?.role ??
        (data.user?.is_superuser ? 'superadmin' : 'admin')

      const role = normalizeRole(rawRole)
      clearSession()
      localStorage.setItem(AUTH_TOKEN_KEY, token)
      localStorage.setItem(USER_ROLE_KEY, role)

      // Send each user to their default landing page based on role
      navigate(HOME_PATH, { replace: true })
    } catch (err) {
      setError(getApiError(err, 'Invalid or expired OTP.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleForgotSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setSuccessMessage(null)

    if (mobile.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.')
      return
    }

    setIsSubmitting(true)
    try {
      const data = await forgotPassword(`+91${mobile}`)
      setChallengeId(data.challenge_id)
      setOtp('')
      setNewPassword('')
      setStep('reset')
    } catch (err) {
      setError(getApiError(err, 'Failed to send reset OTP.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResetSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    if (otp.length !== 6) {
      setError('Please enter the 6-digit OTP.')
      return
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.')
      return
    }
    if (!challengeId) {
      setError('Reset session expired. Please request OTP again.')
      setStep('forgot')
      return
    }

    setIsSubmitting(true)
    try {
      await resetPassword(challengeId, {
        otp,
        new_password: newPassword,
      })
      setStep('signin')
      setPassword('')
      setOtp('')
      setNewPassword('')
      setChallengeId(null)
      setSuccessMessage('Password reset successfully. Sign in with your new password.')
    } catch (err) {
      setError(getApiError(err, 'Invalid OTP or password.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const backToSignIn = () => {
    setStep('signin')
    setOtp('')
    setNewPassword('')
    setChallengeId(null)
    setError(null)
  }

  return (
    <main className="min-h-screen w-full grid grid-cols-1 md:grid-cols-[44%_56%]">
      <DwarpalBrandPanel />

      <section
        aria-label={step === 'signin' ? 'Sign In' : 'Verify OTP'}
        className="bg-white flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-20"
      >
        <div className="w-full max-w-[400px] mx-auto">
          {step === 'signin' ? (
            <>
              <h2 className="text-[28px] font-bold tracking-tight text-[#111827] mb-7">
                Sign In
              </h2>

              <form onSubmit={handleSignInSubmit} noValidate>
                <div className="space-y-5">
                  <div>
                    <label htmlFor="mobile-number" className="block text-sm font-medium text-[#374151] mb-2">
                      Mobile Number
                    </label>
                    <div className="flex items-center h-12 rounded-lg border border-[#d1d5db] bg-white px-3.5 transition-colors focus-within:border-[#058c59] focus-within:ring-2 focus-within:ring-[#058c59]/15">
                      <PhoneIcon className="w-4 h-4 text-[#9ca3af] shrink-0" />
                      <span className="ml-2.5 text-sm font-medium text-[#4b5563] select-none">+91</span>
                      <span className="mx-3 h-5 w-px bg-[#e5e7eb] shrink-0" aria-hidden="true" />
                      <input
                        id="mobile-number"
                        name="mobile"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        placeholder="9876543210"
                        value={mobile}
                        onChange={(e) => {
                          setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))
                          if (error) setError(null)
                        }}
                        className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#9ca3af] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="password" className="block text-sm font-medium text-[#374151] mb-2">
                      Password
                    </label>
                    <div className="flex items-center h-12 rounded-lg border border-[#d1d5db] bg-white px-3.5 transition-colors focus-within:border-[#058c59] focus-within:ring-2 focus-within:ring-[#058c59]/15">
                      <LockIcon className="w-4 h-4 text-[#9ca3af] shrink-0" />
                      <input
                        id="password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value)
                          if (error) setError(null)
                        }}
                        className="w-full ml-3 bg-transparent text-sm text-[#111827] placeholder:text-[#9ca3af] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="ml-2 p-1 text-[#9ca3af] hover:text-[#4b5563] transition-colors rounded"
                      >
                        {showPassword ? <EyeOffIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end mt-4 mb-6">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null)
                      setSuccessMessage(null)
                      setStep('forgot')
                    }}
                    className="text-sm font-medium text-[#058c59] hover:text-[#04784c] transition-colors cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>

                {successMessage && (
                  <p className="mb-4 text-sm text-[#055e3c] bg-[#e9f7f0] border border-[#058c59]/25 rounded-lg px-3.5 py-2.5">
                    {successMessage}
                  </p>
                )}

                {error && (
                  <p role="alert" className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-12 rounded-lg bg-[#058c59] hover:bg-[#04784c] active:bg-[#036741] disabled:opacity-70 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-[0_6px_16px_-4px_rgba(5,140,89,0.45)] transition-all cursor-pointer"
                >
                  {isSubmitting ? 'Signing In...' : 'Sign In'}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/camera-verification')}
                  className="mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-[#058c59] text-sm font-semibold text-[#058c59] transition-colors hover:bg-[#e9f7f0]"
                >
                  <Camera size={17} />
                  Scan Now
                </button>
              </form>
            </>
          ) : step === 'otp' ? (
            <>
              <h2 className="text-[28px] font-bold tracking-tight text-[#111827] mb-2">
                Verify OTP
              </h2>
              <p className="text-sm text-[#6b7280] mb-7">
                Enter the 6-digit code sent to +91 {mobile}.
              </p>

              <form onSubmit={handleOtpSubmit} noValidate>
                <div className="mb-6">
                  <label htmlFor="otp-code" className="block text-sm font-medium text-[#374151] mb-2">
                    One-Time Password
                  </label>
                  <div className="flex items-center h-12 rounded-lg border border-[#d1d5db] bg-white px-3.5 transition-colors focus-within:border-[#058c59] focus-within:ring-2 focus-within:ring-[#058c59]/15">
                    <LockIcon className="w-4 h-4 text-[#9ca3af] shrink-0" />
                    <input
                      id="otp-code"
                      name="otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="Enter 6-digit OTP"
                      value={otp}
                      onChange={(e) => {
                        setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                        if (error) setError(null)
                      }}
                      className="w-full ml-3 bg-transparent text-sm tracking-widest text-[#111827] placeholder:tracking-normal placeholder:text-[#9ca3af] focus:outline-none"
                    />
                  </div>
                </div>

                {error && (
                  <p role="alert" className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-12 rounded-lg bg-[#058c59] hover:bg-[#04784c] active:bg-[#036741] disabled:opacity-70 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-[0_6px_16px_-4px_rgba(5,140,89,0.45)] transition-all cursor-pointer"
                >
                  {isSubmitting ? 'Verifying...' : 'Verify & Sign In'}
                </button>

                <div className="mt-5 text-center">
                  <button
                    type="button"
                    onClick={backToSignIn}
                    className="text-sm font-medium text-[#058c59] hover:text-[#04784c] transition-colors cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                </div>
              </form>
            </>
          ) : step === 'forgot' ? (
            <>
              <h2 className="text-[28px] font-bold tracking-tight text-[#111827] mb-2">
                Forgot Password
              </h2>
              <p className="text-sm text-[#6b7280] mb-7">
                Enter your registered mobile number to receive a reset OTP.
              </p>

              <form onSubmit={handleForgotSubmit} noValidate>
                <div className="mb-6">
                  <label htmlFor="forgot-mobile" className="block text-sm font-medium text-[#374151] mb-2">
                    Mobile Number
                  </label>
                  <div className="flex items-center h-12 rounded-lg border border-[#d1d5db] bg-white px-3.5 transition-colors focus-within:border-[#058c59] focus-within:ring-2 focus-within:ring-[#058c59]/15">
                    <PhoneIcon className="w-4 h-4 text-[#9ca3af] shrink-0" />
                    <span className="ml-2.5 text-sm font-medium text-[#4b5563] select-none">+91</span>
                    <span className="mx-3 h-5 w-px bg-[#e5e7eb] shrink-0" aria-hidden="true" />
                    <input
                      id="forgot-mobile"
                      type="tel"
                      inputMode="numeric"
                      placeholder="9876543210"
                      value={mobile}
                      onChange={(e) => {
                        setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))
                        if (error) setError(null)
                      }}
                      className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#9ca3af] focus:outline-none"
                    />
                  </div>
                </div>

                {error && (
                  <p role="alert" className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-12 rounded-lg bg-[#058c59] hover:bg-[#04784c] disabled:opacity-70 text-white text-sm font-semibold shadow-[0_6px_16px_-4px_rgba(5,140,89,0.45)] transition-all cursor-pointer"
                >
                  {isSubmitting ? 'Sending OTP...' : 'Send Reset OTP'}
                </button>

                <div className="mt-5 text-center">
                  <button
                    type="button"
                    onClick={backToSignIn}
                    className="text-sm font-medium text-[#058c59] hover:text-[#04784c] transition-colors cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                </div>
              </form>
            </>
          ) : (
            <>
              <h2 className="text-[28px] font-bold tracking-tight text-[#111827] mb-2">
                Reset Password
              </h2>
              <p className="text-sm text-[#6b7280] mb-7">
                Enter the 6-digit OTP sent to +91 {mobile} and choose a new password.
              </p>

              <form onSubmit={handleResetSubmit} noValidate>
                <div className="space-y-5 mb-6">
                  <div>
                    <label htmlFor="reset-otp" className="block text-sm font-medium text-[#374151] mb-2">
                      One-Time Password
                    </label>
                    <div className="flex items-center h-12 rounded-lg border border-[#d1d5db] bg-white px-3.5 transition-colors focus-within:border-[#058c59] focus-within:ring-2 focus-within:ring-[#058c59]/15">
                      <LockIcon className="w-4 h-4 text-[#9ca3af] shrink-0" />
                      <input
                        id="reset-otp"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="Enter 6-digit OTP"
                        value={otp}
                        onChange={(e) => {
                          setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                          if (error) setError(null)
                        }}
                        className="w-full ml-3 bg-transparent text-sm tracking-widest text-[#111827] placeholder:tracking-normal placeholder:text-[#9ca3af] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="new-password" className="block text-sm font-medium text-[#374151] mb-2">
                      New Password
                    </label>
                    <div className="flex items-center h-12 rounded-lg border border-[#d1d5db] bg-white px-3.5 transition-colors focus-within:border-[#058c59] focus-within:ring-2 focus-within:ring-[#058c59]/15">
                      <LockIcon className="w-4 h-4 text-[#9ca3af] shrink-0" />
                      <input
                        id="new-password"
                        type={showNewPassword ? 'text' : 'password'}
                        placeholder="Enter new password"
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value)
                          if (error) setError(null)
                        }}
                        className="w-full ml-3 bg-transparent text-sm text-[#111827] placeholder:text-[#9ca3af] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                        className="ml-2 p-1 text-[#9ca3af] hover:text-[#4b5563] transition-colors rounded"
                      >
                        {showNewPassword ? <EyeOffIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                {error && (
                  <p role="alert" className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-12 rounded-lg bg-[#058c59] hover:bg-[#04784c] disabled:opacity-70 text-white text-sm font-semibold shadow-[0_6px_16px_-4px_rgba(5,140,89,0.45)] transition-all cursor-pointer"
                >
                  {isSubmitting ? 'Resetting...' : 'Reset Password'}
                </button>

                <div className="mt-5 text-center">
                  <button
                    type="button"
                    onClick={backToSignIn}
                    className="text-sm font-medium text-[#058c59] hover:text-[#04784c] transition-colors cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </section>
    </main>
  )
}
