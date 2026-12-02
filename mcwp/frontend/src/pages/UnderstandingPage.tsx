import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft, BookOpen, BookMarked, FlaskConical, GraduationCap, Images,
  Library, Play, Presentation, Search, ShieldCheck, Sparkles,
} from 'lucide-react'
import { Badge, Card, cx } from '../components/ui'
import {
  levelLabels, understandingBooks, understandingGlossary, understandingImages,
  understandingPresentations, understandingReferences, understandingVideos,
  type UnderstandingLevel,
} from '../data/understandingContent'

type LevelFilter = 'all' | UnderstandingLevel

const levelTone: Record<UnderstandingLevel, 'green' | 'amber' | 'teal'> = {
  beginner: 'green',
  intermediate: 'amber',
  advanced: 'teal',
}

const sectionLinks = [
  { id: 'gallery', label: 'Picture library' },
  { id: 'videos', label: 'Videos' },
  { id: 'books', label: 'Books' },
  { id: 'slides', label: 'Presentations' },
  { id: 'glossary', label: 'Glossary' },
]

function LevelBadge({ level }: { level: UnderstandingLevel }) {
  return <Badge tone={levelTone[level]}>{levelLabels[level]}</Badge>
}

function LevelFilterBar({ value, onChange }: { value: LevelFilter; onChange: (value: LevelFilter) => void }) {
  const options: Array<{ id: LevelFilter; label: string }> = [
    { id: 'all', label: 'Everyone' },
    { id: 'beginner', label: 'Beginner' },
    { id: 'intermediate', label: 'Intermediate' },
    { id: 'advanced', label: 'Advanced' },
  ]
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.id}
          onClick={() => onChange(option.id)}
          className={cx(
            'rounded-full border px-4 py-1.5 text-sm font-semibold transition',
            value === option.id
              ? 'border-teal-500 bg-teal-500 text-white'
              : 'border-slate-300 bg-white text-slate-600 hover:border-teal-500 hover:text-teal-700',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

function GalleryCard({ item }: { item: (typeof understandingImages)[number] }) {
  return (
    <figure className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
        <img
          src={item.src}
          alt={item.alt}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
        />
        <div className="absolute left-3 top-3">
          <LevelBadge level={item.level} />
        </div>
      </div>
      <figcaption className="space-y-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold leading-snug text-navy-900">{item.title}</h3>
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            {item.kind === 'diagram' ? 'Diagram' : 'Photo'}
          </span>
        </div>
        <p className="text-sm leading-relaxed text-slate-600">{item.caption}</p>
        <p className="text-[11px] leading-snug text-slate-400">
          {item.href ? (
            <a className="underline decoration-slate-300 underline-offset-2 hover:text-teal-700" href={item.href} target="_blank" rel="noreferrer">
              {item.credit}
            </a>
          ) : (
            item.credit
          )}
        </p>
      </figcaption>
    </figure>
  )
}

function VideoCard({ video }: { video: (typeof understandingVideos)[number] }) {
  const [playing, setPlaying] = useState(false)
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="relative aspect-video bg-navy-900">
        {playing ? (
          <iframe
            className="h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="group relative h-full w-full"
            aria-label={`Play ${video.title}`}
          >
            <img
              src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover opacity-80 transition group-hover:opacity-60"
            />
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-teal-500 text-white shadow-lg transition group-hover:scale-110">
                <Play size={26} className="ml-1" />
              </span>
            </span>
          </button>
        )}
      </div>
      <div className="space-y-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold leading-snug text-navy-900">{video.title}</h3>
          <LevelBadge level={video.level} />
        </div>
        <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">{video.channel}</p>
        <p className="text-sm leading-relaxed text-slate-600">{video.description}</p>
      </div>
    </div>
  )
}

export default function UnderstandingPage() {
  const [galleryLevel, setGalleryLevel] = useState<LevelFilter>('all')
  const [videoLevel, setVideoLevel] = useState<LevelFilter>('all')
  const [glossaryQuery, setGlossaryQuery] = useState('')

  const filteredImages = useMemo(
    () => understandingImages.filter((item) => galleryLevel === 'all' || item.level === galleryLevel),
    [galleryLevel],
  )
  const filteredVideos = useMemo(
    () => understandingVideos.filter((video) => videoLevel === 'all' || video.level === videoLevel),
    [videoLevel],
  )
  const filteredGlossary = useMemo(() => {
    const query = glossaryQuery.trim().toLowerCase()
    return understandingGlossary
      .filter((entry) => !query || entry.term.toLowerCase().includes(query) || entry.definition.toLowerCase().includes(query))
      .sort((a, b) => a.term.localeCompare(b.term))
  }, [glossaryQuery])

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2 font-bold text-navy-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500 text-white">
              <FlaskConical size={18} />
            </span>
            MCWP
          </Link>
          <nav className="hidden items-center gap-1 lg:flex">
            {sectionLinks.map((link) => (
              <a key={link.id} href={`#${link.id}`} className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-navy-900">
                {link.label}
              </a>
            ))}
          </nav>
          <Link to="/login" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-slate-50">
            <ArrowLeft size={16} /> Open the planner
          </Link>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden bg-navy-900 text-white">
          <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-teal-500/20 blur-3xl" />
          <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
            <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-teal-300/30 bg-teal-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-teal-200">
                  <GraduationCap size={14} /> Understanding molecular biology
                </span>
                <h1 className="mt-5 max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                  Learn the science behind the workflow.
                </h1>
                <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-300">
                  A free, visual library that grows with you — from the double helix to qPCR, sequencing and CRISPR.
                  Every picture, video and book is linked to its source so you can go deeper.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <a href="#gallery" className="inline-flex items-center gap-2 rounded-lg bg-teal-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-400">
                    <Images size={16} /> Explore the picture library
                  </a>
                  <a href="#books" className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
                    <BookOpen size={16} /> Find a book
                  </a>
                </div>
                <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-6 text-sm">
                  <div><dt className="text-slate-400">Pictures</dt><dd className="mt-1 text-2xl font-bold text-white">{understandingImages.length}</dd></div>
                  <div><dt className="text-slate-400">Videos</dt><dd className="mt-1 text-2xl font-bold text-white">{understandingVideos.length}</dd></div>
                  <div><dt className="text-slate-400">Books & guides</dt><dd className="mt-1 text-2xl font-bold text-white">{understandingBooks.length}</dd></div>
                </dl>
              </div>
              <div className="relative">
                <div className="grid grid-cols-2 gap-3">
                  {understandingImages.slice(3, 7).map((item, index) => (
                    <img
                      key={item.id}
                      src={item.src}
                      alt={item.alt}
                      loading={index === 0 ? 'eager' : 'lazy'}
                      className={cx(
                        'w-full rounded-xl border border-white/10 object-cover shadow-2xl',
                        index === 0 ? 'col-span-2 aspect-[16/8]' : 'aspect-square',
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="border-teal-200 bg-teal-50/60">
              <div className="flex items-center gap-2 font-bold text-navy-900"><Sparkles size={18} className="text-teal-600" /> Start anywhere</div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Pick a level and follow the pictures in order, or jump straight to the technique you are running today.
              </p>
            </Card>
            <Card>
              <div className="flex items-center gap-2 font-bold text-navy-900"><ShieldCheck size={18} className="text-teal-600" /> Science, clearly sourced</div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                This section teaches concepts. It never replaces the manufacturer protocol that drives a calculation in MCWP.
              </p>
            </Card>
            <Card>
              <div className="flex items-center gap-2 font-bold text-navy-900"><Library size={18} className="text-teal-600" /> Keep learning</div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Free textbooks, paid bench manuals, university lectures and public-domain media are listed with direct links.
              </p>
            </Card>
          </div>
        </section>

        <section id="gallery" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-12 sm:px-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">Picture library</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-navy-900">See the molecules at work</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
                Eighteen figures — fifteen original MCWP diagrams and three public-domain illustrations — each matched to the
                technique it explains.
              </p>
            </div>
            <LevelFilterBar value={galleryLevel} onChange={setGalleryLevel} />
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredImages.map((item) => <GalleryCard key={item.id} item={item} />)}
          </div>
        </section>

        <section id="videos" className="scroll-mt-20 bg-white py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">Watch and understand</p>
                <h2 className="mt-2 text-3xl font-bold tracking-tight text-navy-900">Explanatory videos</h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
                  Videos load only when you press play, so the page stays fast and you choose when to watch.
                </p>
              </div>
              <LevelFilterBar value={videoLevel} onChange={setVideoLevel} />
            </div>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredVideos.map((video) => <VideoCard key={video.id} video={video} />)}
            </div>
          </div>
        </section>

        <section id="books" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-14 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">Books</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-navy-900">Free and paid books</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Start with the free textbooks, then invest in a bench manual when you need step-by-step protocols. Links go to
              the publisher or an open textbook, not to unauthorised copies.
            </p>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {understandingBooks.map((book) => (
              <a
                key={book.title}
                href={book.href}
                target="_blank"
                rel="noreferrer"
                className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-400 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={cx(
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold',
                    book.access === 'free' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700',
                  )}>
                    <BookMarked size={13} /> {book.access === 'free' ? 'Free' : 'Paid'}
                  </span>
                  <LevelBadge level={book.level} />
                </div>
                <h3 className="mt-4 font-bold leading-snug text-navy-900 group-hover:text-teal-700">{book.title}</h3>
                <p className="mt-1 text-sm text-slate-500">{book.author}</p>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">{book.description}</p>
                <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-400">
                  {book.publisher}{book.isbn ? ` · ISBN ${book.isbn}` : ''}
                </p>
              </a>
            ))}
          </div>
        </section>

        <section id="slides" className="scroll-mt-20 bg-white py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <Presentation size={24} className="text-teal-600" />
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">Presentations</p>
                <h2 className="text-3xl font-bold tracking-tight text-navy-900">Lecture slides and teaching decks</h2>
              </div>
            </div>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600">
              Use these university and institute collections for self-study, journal clubs or training sessions. Each provider
              sets its own licence — check it before redistributing a deck.
            </p>
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {understandingPresentations.map((item) => (
                <a
                  key={item.title}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-start gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 transition hover:border-teal-400 hover:bg-white hover:shadow-md"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-teal-300">
                    <Presentation size={20} />
                  </span>
                  <span>
                    <span className="block font-bold text-navy-900 group-hover:text-teal-700">{item.title}</span>
                    <span className="mt-0.5 block text-xs font-semibold uppercase tracking-wide text-teal-700">{item.provider}</span>
                    <span className="mt-2 block text-sm leading-relaxed text-slate-600">{item.description}</span>
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section id="glossary" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-14 sm:px-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">Glossary</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-navy-900">Plain-language definitions</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
                The terms that appear most often in protocols, calculator results and procurement discussions.
              </p>
            </div>
            <label className="relative block w-full md:w-80">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={glossaryQuery}
                onChange={(event) => setGlossaryQuery(event.target.value)}
                placeholder="Search a term or definition…"
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
              />
            </label>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredGlossary.map((entry) => (
              <div key={entry.term} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-navy-900">{entry.term}</h3>
                  <LevelBadge level={entry.level} />
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{entry.definition}</p>
              </div>
            ))}
            {filteredGlossary.length === 0 && (
              <p className="col-span-full rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                No glossary term matches “{glossaryQuery}”. Try a shorter search.
              </p>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
          <Card className="border-teal-200 bg-gradient-to-br from-teal-50 to-white">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div>
                <h2 className="flex items-center gap-2 text-2xl font-bold text-navy-900">
                  <ShieldCheck size={24} className="text-teal-600" /> How this content is used
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  MCWP's cost and workflow calculations use <strong>manufacturer specifications only</strong>. The explanations
                  here help you understand those specifications; they are not a substitute for the current datasheet, the
                  manufacturer's protocol, or your institution's safety rules.
                </p>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Where a specification is missing, MCWP flags it visibly instead of filling the gap with a generic assumption.
                  The same principle applies to this library: every image and link keeps its source.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">Reference shelf</h3>
                <ul className="mt-3 space-y-3">
                  {understandingReferences.map((reference) => (
                    <li key={reference.href} className="rounded-xl border border-slate-200 bg-white p-3">
                      <a className="font-semibold text-teal-700 underline decoration-teal-200 underline-offset-2" href={reference.href} target="_blank" rel="noreferrer">
                        {reference.label}
                      </a>
                      <p className="mt-1 text-xs text-slate-500">{reference.note}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>MCWP — MolecularLab Cost &amp; Workflow Planner · educational resources, openly credited.</p>
          <div className="flex flex-wrap gap-4">
            <Link className="font-semibold text-navy-900 hover:text-teal-700" to="/">Home</Link>
            <Link className="font-semibold text-navy-900 hover:text-teal-700" to="/login">Sign in</Link>
            <a className="font-semibold text-navy-900 hover:text-teal-700" href="#gallery">Back to top</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
