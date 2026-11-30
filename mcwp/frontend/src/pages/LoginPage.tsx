import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Beaker, KeyRound, Mail, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { errorDetail } from '../lib/api'
import { Button, ErrorBox, Field, Input } from '../components/ui'
import labHero from '../assets/lab-hero.jpg'

const demoAccounts = [
  { role: 'Administrator', email: 'admin@mcwp.local', password: 'Admin123!' },
  { role: 'Researcher', email: 'researcher@mcwp.local', password: 'Research123!' },
  { role: 'Lab manager', email: 'manager@mcwp.local', password: 'Manager123!' },
]

export default function LoginPage() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('admin@mcwp.local')
  const [password, setPassword] = useState('Admin123!')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (user) navigate('/dashboard', { replace: true })
  }, [user, navigate])

  if (user) return <Navigate to="/dashboard" replace />

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(email, password)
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
            Plan molecular experiments from <span className="text-teal-300">real manufacturer specifications</span>.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">
            Calculate reagents, kit packs, workflow steps and costs in USD and TZS. Missing specifications are
            flagged — never silently replaced with generic assumptions.
          </p>
        </div>
        <div className="relative border-t border-white/10 pt-8 text-sm text-slate-300">
          <div className="grid grid-cols-3 gap-4">
            <div><p className="text-2xl font-bold text-teal-300">15</p><p>Workflow stages</p></div>
            <div><p className="text-2xl font-bold text-teal-300">USD + TZS</p><p>Dual costing</p></div>
            <div><p className="text-2xl font-bold text-teal-300">PDF + Excel</p><p>Exportable reports</p></div>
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
            <h2 className="text-2xl font-bold text-navy-900">Sign in</h2>
            <p className="mt-1 text-sm text-slate-600">Use a demo account to explore the first working version.</p>
            <Link className="mt-2 inline-block text-xs font-semibold text-teal-600 hover:text-teal-500" to="/">← Back to system overview</Link>
            <p className="mt-2 text-sm text-slate-600">
              New here? <Link className="font-semibold text-teal-600 hover:text-teal-500" to="/register">Register now — no approval needed</Link>
            </p>

            {error && <div className="mt-4"><ErrorBox message={error} /></div>}

            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <Field label="Email">
                <div className="relative">
                  <Mail size={16} className="absolute left-3 top-3 text-slate-400" />
                  <Input className="pl-9" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
                </div>
              </Field>
              <Field label="Password">
                <div className="relative">
                  <KeyRound size={16} className="absolute left-3 top-3 text-slate-400" />
                  <Input className="pl-9" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
                </div>
              </Field>
              <Button className="w-full" disabled={busy} type="submit">{busy ? 'Signing in…' : 'Sign in'}</Button>
            </form>

            <div className="mt-7 border-t border-slate-200 pt-5">
              <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <ShieldCheck size={14} /> Demo accounts
              </p>
              <div className="space-y-2">
                {demoAccounts.map((account) => (
                  <button
                    key={account.email}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left text-xs transition hover:border-teal-500 hover:bg-teal-50"
                    onClick={() => { setEmail(account.email); setPassword(account.password) }}
                  >
                    <span className="font-semibold text-navy-900">{account.role}</span>
                    <span className="text-slate-500">{account.email}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <p className="mt-5 text-center text-xs leading-relaxed text-slate-500">
            Demonstration prices are manually entered observations, not verified Tanzanian supplier quotations.
          </p>
        </div>
      </div>
    </div>
  )
}
