import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Beaker, KeyRound, Mail, ShieldCheck, UserRound } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { errorDetail, STATIC_MODE } from '../lib/api'
import { Button, ErrorBox, Field, Input } from '../components/ui'
import labHero from '../assets/lab-hero.jpg'

export default function RegisterPage() {
  const { register, user } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (user) navigate('/dashboard', { replace: true })
  }, [user, navigate])

  if (user) return <Navigate to="/dashboard" replace />

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setBusy(true)
    try {
      await register(fullName, email, password)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(errorDetail(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_0.9fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-navy-950 p-12 text-white lg:flex">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${labHero})` }}
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-navy-950 via-navy-950/95 to-navy-950/80" />
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-teal-500/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-sky-500/10 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-teal-500"><Beaker size={26} /></span>
            <div>
              <p className="text-lg font-bold">MCWP</p>
              <p className="text-xs text-slate-400">Molecularlab Cost & Workflow Planner</p>
            </div>
          </div>
          <h1 className="mt-16 max-w-xl text-4xl font-bold leading-tight">
            Create your <span className="text-teal-300">MCWP account</span> and start planning.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">
            Registration is immediate — no administrator approval is required. You can sign in straight away and
            explore the experiment wizard, calculators, catalogue and reports.
          </p>
        </div>
        <div className="relative border-t border-white/10 pt-8 text-sm text-slate-300">
          <div className="grid grid-cols-2 gap-4">
            <div><p className="text-2xl font-bold text-teal-300">Instant</p><p>Account creation</p></div>
            <div><p className="text-2xl font-bold text-teal-300">Researcher</p><p>Default role</p></div>
          </div>
          <p className="mt-4 text-[10px] leading-relaxed text-slate-500">
            Background:{' '}
            <a className="underline decoration-slate-600 underline-offset-2 hover:text-slate-300" href="https://commons.wikimedia.org/wiki/File:Researcher_looks_through_microscope_(1).jpg" target="_blank" rel="noreferrer">
              NCI/NIH laboratory photo
            </a>
            {' '}via Wikimedia Commons (public domain).
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center bg-slate-100 px-5 py-10">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-navy-900 text-white"><Beaker size={24} /></span>
              <div><p className="text-lg font-bold text-navy-900">MCWP</p><p className="text-xs text-slate-500">Cost & Workflow Planner</p></div>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-card">
            <h2 className="text-2xl font-bold text-navy-900">Register</h2>
            <p className="mt-1 text-sm text-slate-600">Create an account and sign in automatically.</p>
            <Link className="mt-2 inline-block text-xs font-semibold text-teal-600 hover:text-teal-500" to="/login">← Back to sign in</Link>

            {error && <div className="mt-4"><ErrorBox message={error} /></div>}

            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <Field label="Full name">
                <div className="relative">
                  <UserRound size={16} className="absolute left-3 top-3 text-slate-400" />
                  <Input className="pl-9" value={fullName} onChange={(e) => setFullName(e.target.value)} required autoComplete="name" />
                </div>
              </Field>
              <Field label="Email">
                <div className="relative">
                  <Mail size={16} className="absolute left-3 top-3 text-slate-400" />
                  <Input className="pl-9" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
                </div>
              </Field>
              <Field label="Password" hint="At least 8 characters.">
                <div className="relative">
                  <KeyRound size={16} className="absolute left-3 top-3 text-slate-400" />
                  <Input className="pl-9" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" />
                </div>
              </Field>
              <Field label="Confirm password">
                <div className="relative">
                  <KeyRound size={16} className="absolute left-3 top-3 text-slate-400" />
                  <Input className="pl-9" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} autoComplete="new-password" />
                </div>
              </Field>
              <Button className="w-full" disabled={busy} type="submit">{busy ? 'Creating account…' : 'Create account & sign in'}</Button>
            </form>

            <div className="mt-6 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <ShieldCheck size={16} className="mt-0.5 shrink-0" />
              <span>
                {STATIC_MODE
                  ? 'Static demo mode: your account is stored only in this browser. Use the locally hosted app for accounts shared across a laboratory.'
                  : 'New accounts are created with the researcher role immediately. Contact the administrator for admin or manager access.'}
              </span>
            </div>
          </div>
          <p className="mt-5 text-center text-xs leading-relaxed text-slate-500">
            Need help? Call +255 657 858 676 or email njowoka.augustino@gmail.com.
          </p>
        </div>
      </div>
    </div>
  )
}
