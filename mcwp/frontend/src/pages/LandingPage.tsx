import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Beaker,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Database,
  FileBarChart,
  GraduationCap,
  Images,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react'
import { Button, Card, Field, Input, Textarea } from '../components/ui'
import labAfrica from '../assets/lab-africa.jpg'
import labHero from '../assets/lab-hero.jpg'
import labUsa from '../assets/lab-usa.jpg'
import pcrDiagram from '../assets/understanding/pcr-cycles.svg'
import gelDiagram from '../assets/understanding/gel-electrophoresis.svg'
import qpcrDiagram from '../assets/understanding/qpcr-amplification.svg'
import dnaDiagram from '../assets/understanding/dna-base-pairing.svg'

const supportEmail = 'njowoka.augustino@gmail.com'
const supportPhoneDisplay = '+255 657 858 676'
const supportPhoneDial = '+255657858676'
const whatsappUrl = `https://wa.me/255657858676?text=${encodeURIComponent(
  'Hello, I would like to register for MCWP and learn more about the system.',
)}`

const steps = [
  {
    icon: ClipboardList,
    title: '1. Create an experiment',
    text: 'Use the Experiment Wizard to record samples, replicates, controls and the workflow stages you plan to run.',
  },
  {
    icon: Database,
    title: '2. Choose verified products',
    text: 'Select kits and reagents by catalogue number. Pack sizes, capacities and datasheet sources are shown, and unverified records are flagged.',
  },
  {
    icon: Calculator,
    title: '3. Calculate cost and workflow',
    text: 'Run reaction, master mix, extraction, gel and sequencing calculators. Costs are shown in USD and TZS with the exchange rate used.',
  },
  {
    icon: FileBarChart,
    title: '4. Export a report',
    text: 'Generate a PDF or Excel budget that keeps line items, source notes, verification warnings and rate provenance.',
  },
]

const modules = [
  { title: 'Experiment Wizard', text: 'Build a staged plan from DNA/RNA extraction through PCR, qPCR, gel and NGS.', icon: ClipboardList },
  { title: 'Calculators', text: 'Reaction volumes, wastage, master mixes, kit packs, agarose gels and sequencing runs.', icon: Calculator },
  { title: 'Kit & reagent DB', text: 'Manufacturer catalogue numbers, pack capacities, compatibility and datasheet references.', icon: Database },
  { title: 'Inventory & procurement', text: 'Track stock batches, expiry dates and low-stock alerts. Expired lots are excluded.', icon: Beaker },
  { title: 'Currency & rates', text: 'Dual USD/TZS costing with manual, historical and clearly marked unverified rates.', icon: ShieldCheck },
  { title: 'Reports', text: 'Reproducible PDF and Excel budgets for review, procurement and record keeping.', icon: FileBarChart },
]

const labHighlights = [
  {
    image: labAfrica,
    region: 'Africa',
    title: 'Teaching and diagnostic labs',
    text: 'A view of laboratory work in Nigeria, reflecting the teaching, diagnostic and research settings MCWP is designed to support.',
    alt: 'A group of African students working together in a laboratory',
    creditLabel: null,
    creditUrl: null,
  },
  {
    image: labUsa,
    region: 'United States',
    title: 'Molecular research labs',
    text: 'A US National Cancer Institute researcher setting up genetic samples — the kind of molecular workflow MCWP helps cost and plan.',
    alt: 'A researcher using pipettes in a United States laboratory',
    creditLabel: 'Researcher uses pipettes · Rhoda Baer / National Cancer Institute · public domain',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:Researcher_uses_pipettes.jpg',
  },
]

const heroPhotoCredit = {
  label: 'Researcher looks through microscope (1) · Rhoda Baer / National Cancer Institute · public domain',
  url: 'https://commons.wikimedia.org/wiki/File:Researcher_looks_through_microscope_(1).jpg',
}

export default function LandingPage() {
  const [form, setForm] = useState({ name: '', email: '', institution: '', role: '', message: '' })
  const [requested, setRequested] = useState(false)

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function handleRequest(event: FormEvent) {
    event.preventDefault()
    const subject = `MCWP access request - ${form.name.trim() || 'New user'}`
    const body = [
      `Full name: ${form.name}`,
      `Email: ${form.email}`,
      `Institution / organisation: ${form.institution || 'Not provided'}`,
      `Role: ${form.role || 'Not provided'}`,
      '',
      'Message:',
      form.message || 'I would like to request access and more information about MCWP.',
      '',
      'This request was sent from the MCWP website.',
    ].join('\n')
    window.location.href = `mailto:${supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    setRequested(true)
  }

  return (
    <div className="min-h-screen bg-slate-50 text-navy-900">
      <header className="border-b border-slate-200 bg-white/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <Link to="/" className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-navy-900 text-white"><Beaker size={24} /></span>
            <span>
              <span className="block text-lg font-bold leading-tight">MCWP</span>
              <span className="block text-xs text-slate-500">Molecularlab Cost & Workflow Planner</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-slate-600 md:flex">
            <a className="hover:text-teal-600" href="#about">About</a>
            <a className="hover:text-teal-600" href="#labs">Labs</a>
            <a className="hover:text-teal-600" href="#how-it-works">How it works</a>
            <a className="hover:text-teal-600" href="#modules">Modules</a>
            <Link className="hover:text-teal-600" to="/understanding">Learn</Link>
            <a className="hover:text-teal-600" href="#support">Support</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login"><Button variant="secondary">Sign in</Button></Link>
            <Link to="/register"><Button className="gap-2">Register now <ArrowRight size={16} /></Button></Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden bg-navy-950 text-white">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${labHero})` }}
          />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-950/95 to-navy-950/70" />
          <div className="absolute -right-24 -top-32 h-96 w-96 rounded-full bg-teal-500/20 blur-3xl" />
          <div className="absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-sky-500/10 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <span className="inline-flex rounded-full border border-teal-300/30 bg-teal-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-teal-300">
                Manufacturer-specification driven planning
              </span>
              <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-tight md:text-5xl">
                Plan molecular experiments, reagents and budgets from{' '}
                <span className="text-teal-300">real product specifications</span>.
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-300">
                MCWP helps laboratories turn a planned experiment into a reproducible workflow and costed budget.
                It uses recorded manufacturer pack sizes, catalogue numbers, reaction volumes and sample capacities —
                and clearly flags anything that still needs verification.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/register"><Button className="gap-2">Register now <ArrowRight size={16} /></Button></Link>
                <Link to="/login"><Button variant="ghost" className="border-white/20 bg-white/5 text-white hover:bg-white/10">Sign in / open system</Button></Link>
                <a href="#support"><Button variant="ghost" className="border-white/20 bg-white/5 text-white hover:bg-white/10">Get support</Button></a>
              </div>
              <div className="mt-10 grid max-w-2xl grid-cols-2 gap-4 border-t border-white/10 pt-6 text-sm text-slate-300 sm:grid-cols-4">
                <div><p className="text-xl font-bold text-teal-300">USD + TZS</p><p>Dual costing</p></div>
                <div><p className="text-xl font-bold text-teal-300">PDF + Excel</p><p>Exports</p></div>
                <div><p className="text-xl font-bold text-teal-300">Checkable</p><p>Specifications</p></div>
                <div><p className="text-xl font-bold text-teal-300">Auditable</p><p>Rate provenance</p></div>
              </div>
            </div>

            <Card className="border-white/10 bg-white/10 p-6 text-white backdrop-blur">
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-300">At a glance</p>
              <h2 className="mt-2 text-xl font-bold">One place from experiment to budget</h2>
              <div className="mt-5 space-y-4">
                {steps.slice(0, 3).map((step) => {
                  const Icon = step.icon
                  return (
                    <div key={step.title} className="flex gap-3 rounded-xl bg-navy-900/50 p-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-teal-500/20 text-teal-300"><Icon size={18} /></span>
                      <div><p className="font-semibold">{step.title}</p><p className="mt-0.5 text-xs leading-relaxed text-slate-300">{step.text}</p></div>
                    </div>
                  )
                })}
              </div>
              <div className="mt-5 flex items-start gap-2 rounded-lg border border-amber-300/30 bg-amber-400/10 p-3 text-xs text-amber-100">
                <ShieldCheck size={16} className="mt-0.5 shrink-0" />
                <span>Prices are manually entered estimates, not verified Tanzanian supplier quotations. Always confirm datasheets and quotations before procurement.</span>
              </div>
            </Card>
          </div>
        </section>

        <section id="about" className="mx-auto max-w-7xl px-5 py-16">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-600">About the system</p>
            <h2 className="mt-2 text-3xl font-bold">Built for planning, not guessing</h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              Molecular experiments are expensive and easy to mis-budget. MCWP connects the practical workflow —
              extraction, PCR/qPCR, gels and sequencing — with the consumables required and the prices recorded at
              planning time. When a manufacturer specification is missing, the system warns you instead of silently
              substituting a generic protocol.
            </p>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            <Card><p className="font-semibold">Specification-led</p><p className="mt-2 text-sm text-slate-600">Calculations use recorded pack capacities, reaction volumes, sample numbers and compatibility data.</p></Card>
            <Card><p className="font-semibold">Transparent costs</p><p className="mt-2 text-sm text-slate-600">Every budget keeps the source, currency and exchange rate used when it was saved.</p></Card>
            <Card><p className="font-semibold">Reproducible reports</p><p className="mt-2 text-sm text-slate-600">PDF and Excel outputs include warnings and provenance so another person can review the plan.</p></Card>
          </div>
        </section>

        <section id="labs" className="border-y border-slate-200 bg-slate-100 py-16">
          <div className="mx-auto max-w-7xl px-5">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-600">Laboratories in Africa and the USA</p>
              <h2 className="mt-2 text-3xl font-bold">Made for real laboratory settings on both sides of the Atlantic</h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                MCWP supports teams planning work in African teaching, diagnostic and research laboratories and in
                US molecular research facilities. These images show the kinds of bench work the planner is built for —
                from sample preparation and pipetting to microscopy and PCR.
              </p>
            </div>
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {labHighlights.map((lab) => (
                <Card key={lab.region} className="overflow-hidden">
                  <div className="relative aspect-[16/10] overflow-hidden bg-navy-950">
                    <img src={lab.image} alt={lab.alt} className="h-full w-full object-cover" loading="lazy" />
                    <span className="absolute left-4 top-4 rounded-full bg-navy-950/80 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-teal-300 backdrop-blur">
                      {lab.region}
                    </span>
                  </div>
                  <div className="p-6">
                    <h3 className="text-lg font-bold">{lab.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{lab.text}</p>
                    {lab.creditLabel && lab.creditUrl && (
                      <p className="mt-4 text-xs leading-relaxed text-slate-500">
                        Photo credit:{' '}
                        <a className="text-teal-700 underline decoration-teal-300 underline-offset-2 hover:text-teal-600" href={lab.creditUrl} target="_blank" rel="noreferrer">
                          {lab.creditLabel}
                        </a>
                        {' '}via Wikimedia Commons.
                      </p>
                    )}
                  </div>
                </Card>
              ))}
            </div>
            <p className="mt-6 text-xs leading-relaxed text-slate-500">
              Hero background:{' '}
              <a className="text-teal-700 underline decoration-teal-300 underline-offset-2 hover:text-teal-600" href={heroPhotoCredit.url} target="_blank" rel="noreferrer">
                {heroPhotoCredit.label}
              </a>
              {' '}via Wikimedia Commons. Images are illustrative and do not imply endorsement of MCWP.
            </p>
          </div>
        </section>

        <section id="how-it-works" className="bg-white py-16">
          <div className="mx-auto max-w-7xl px-5">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-600">How to use it</p>
              <h2 className="mt-2 text-3xl font-bold">Four steps to a costed experiment</h2>
            </div>
            <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
              {steps.map((step) => {
                const Icon = step.icon
                return (
                  <Card key={step.title} className="h-full">
                    <span className="grid h-10 w-10 place-items-center rounded-lg bg-teal-500/15 text-teal-600"><Icon size={20} /></span>
                    <h3 className="mt-4 font-semibold">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.text}</p>
                  </Card>
                )
              })}
            </div>
          </div>
        </section>

        <section id="modules" className="mx-auto max-w-7xl px-5 py-16">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-600">System modules</p>
            <h2 className="mt-2 text-3xl font-bold">What you can do inside MCWP</h2>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {modules.map((module) => {
              const Icon = module.icon
              return (
                <Card key={module.title} className="h-full">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-navy-900/5 text-navy-900"><Icon size={20} /></span>
                  <h3 className="mt-4 font-semibold">{module.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{module.text}</p>
                </Card>
              )
            })}
          </div>
        </section>

        <section id="learn" className="scroll-mt-20 bg-slate-900 py-16 text-white">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-300">Understanding molecular biology</p>
              <h2 className="mt-2 text-3xl font-bold">Learn the science behind every step</h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300">
                A free, public learning library with 18 original and public-domain pictures, explanatory videos,
                free and paid books, lecture presentations and a plain-language glossary — from the double helix to
                qPCR, sequencing and CRISPR.
              </p>
              <div className="mt-6 flex flex-wrap gap-3 text-sm">
                <span className="rounded-full border border-teal-300/30 bg-teal-400/10 px-3 py-1 font-semibold text-teal-200"><Images size={14} className="mr-1 inline" /> 18 pictures</span>
                <span className="rounded-full border border-teal-300/30 bg-teal-400/10 px-3 py-1 font-semibold text-teal-200">10 videos</span>
                <span className="rounded-full border border-teal-300/30 bg-teal-400/10 px-3 py-1 font-semibold text-teal-200">9 books</span>
                <span className="rounded-full border border-teal-300/30 bg-teal-400/10 px-3 py-1 font-semibold text-teal-200">4 lecture collections</span>
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/understanding">
                  <Button className="gap-2 bg-teal-500 text-white hover:bg-teal-400">Open the learning library <ArrowRight size={16} /></Button>
                </Link>
                <Link to="/understanding#videos">
                  <Button variant="ghost" className="border-white/20 bg-white/5 text-white hover:bg-white/10">Watch a video</Button>
                </Link>
              </div>
              <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-slate-400">
                <GraduationCap size={15} className="mt-0.5 shrink-0 text-teal-300" />
                Educational content only. Calculations in MCWP still use manufacturer specifications and flag anything unverified.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[dnaDiagram, pcrDiagram, gelDiagram, qpcrDiagram].map((src, index) => (
                <img
                  key={src}
                  src={src}
                  alt=""
                  loading="lazy"
                  className={index === 0 ? 'col-span-2 aspect-[16/7] w-full rounded-xl border border-white/10 object-cover' : 'aspect-square w-full rounded-xl border border-white/10 object-cover'}
                />
              ))}
            </div>
          </div>
        </section>

        <section id="support" className="bg-navy-950 py-16 text-white">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-300">Support & registration</p>
              <h2 className="mt-2 text-3xl font-bold">Need access or more details?</h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                You can register instantly — no administrator approval is required. Use the “Register now” button
                above to create your account, or contact us directly for onboarding, training, datasheet
                verification, supplier quotations or help with a budget.
              </p>
              <div className="mt-8 space-y-3">
                <a href={`tel:${supportPhoneDial}`} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 transition hover:border-teal-300/40 hover:bg-white/10">
                  <Phone size={20} className="text-teal-300" />
                  <span><span className="block text-xs text-slate-400">Call / WhatsApp</span><span className="font-semibold">{supportPhoneDisplay}</span></span>
                </a>
                <a href={`mailto:${supportEmail}`} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 transition hover:border-teal-300/40 hover:bg-white/10">
                  <Mail size={20} className="text-teal-300" />
                  <span><span className="block text-xs text-slate-400">Email</span><span className="font-semibold">{supportEmail}</span></span>
                </a>
                <a href={whatsappUrl} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 transition hover:border-teal-300/40 hover:bg-white/10">
                  <MessageCircle size={20} className="text-teal-300" />
                  <span><span className="block text-xs text-slate-400">Quick message</span><span className="font-semibold">Chat on WhatsApp</span></span>
                </a>
              </div>
            </div>

            <div id="request-access" className="scroll-mt-6">
            <Card className="border-white/10 bg-white p-6 text-navy-900">
              <h3 className="text-xl font-bold">Need more details or support?</h3>
              <p className="mt-1 text-sm text-slate-600">
                Accounts are created instantly through the{' '}
                <Link className="font-semibold text-teal-600" to="/register">Register now</Link> page. Use this
                form to ask a question or request onboarding — it opens your email app with the message ready to send.
              </p>
              <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={handleRequest}>
                <Field label="Full name"><Input value={form.name} onChange={(e) => update('name', e.target.value)} required /></Field>
                <Field label="Email"><Input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} required /></Field>
                <Field label="Institution / organisation"><Input value={form.institution} onChange={(e) => update('institution', e.target.value)} /></Field>
                <Field label="Role"><Input value={form.role} onChange={(e) => update('role', e.target.value)} placeholder="e.g. Researcher, Lab manager" /></Field>
                <Field label="Message" className="sm:col-span-2">
                  <Textarea rows={4} value={form.message} onChange={(e) => update('message', e.target.value)} placeholder="Tell us what you plan to use MCWP for." />
                </Field>
                <div className="sm:col-span-2">
                  <Button className="w-full gap-2" type="submit">Send support request <ArrowRight size={16} /></Button>
                  {requested && (
                    <p className="mt-3 flex items-center gap-2 text-sm text-emerald-700">
                      <CheckCircle2 size={16} /> Your email app should open with the message ready to send.
                    </p>
                  )}
                </div>
              </form>
            </Card>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 text-sm text-slate-600 md:flex-row md:items-center md:justify-between">
          <p><span className="font-bold text-navy-900">MCWP</span> · Molecularlab Cost & Workflow Planner</p>
          <p className="flex flex-wrap items-center gap-4">
            <a className="hover:text-teal-600" href={`tel:${supportPhoneDial}`}>{supportPhoneDisplay}</a>
            <a className="hover:text-teal-600" href={`mailto:${supportEmail}`}>{supportEmail}</a>
            <Link className="hover:text-teal-600" to="/understanding">Learn</Link>
            <Link className="hover:text-teal-600" to="/register">Register now</Link>
            <Link className="hover:text-teal-600" to="/login">Sign in</Link>
          </p>
        </div>
      </footer>
    </div>
  )
}
