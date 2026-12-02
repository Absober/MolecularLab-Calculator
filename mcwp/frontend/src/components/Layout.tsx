import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3, Beaker, Calculator, ClipboardList, Database, FileBarChart,
  FlaskConical, GraduationCap, LayoutDashboard, LogOut, Menu, PackageCheck, Settings2, ShieldAlert, X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { cx } from './ui'

const navigation = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/wizard', label: 'Experiment Wizard', icon: FlaskConical },
  { to: '/calculators', label: 'Calculators', icon: Calculator },
  { to: '/products', label: 'Kit & Reagent DB', icon: Database },
  { to: '/understanding', label: 'Understanding', icon: GraduationCap },
  { to: '/inventory', label: 'Inventory', icon: PackageCheck },
  { to: '/currency', label: 'Currency & Rates', icon: Settings2 },
  { to: '/reports', label: 'Reports', icon: FileBarChart },
  { to: '/calculations', label: 'Saved Budgets', icon: ClipboardList },
]

export default function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => setMobileOpen(false), [location.pathname])

  const navItems = (
    <nav className="space-y-1">
      {navigation.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => cx(
              'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition',
              isActive
                ? 'bg-teal-500/15 text-teal-300 ring-1 ring-inset ring-teal-500/30'
                : 'text-slate-300 hover:bg-white/5 hover:text-white',
            )}
          >
            <Icon size={18} className="shrink-0" />
            {item.label}
          </NavLink>
        )
      })}
    </nav>
  )

  return (
    <div className="min-h-screen bg-slate-100 text-navy-900">
      {mobileOpen && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside className={cx(
        'fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-navy-950 transition-transform lg:translate-x-0',
        mobileOpen ? 'translate-x-0' : '-translate-x-full',
      )}>
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-500 text-white">
              <Beaker size={22} />
            </span>
            <div>
              <p className="text-sm font-bold tracking-wide text-white">MCWP</p>
              <p className="text-[11px] text-slate-400">Cost & Workflow Planner</p>
            </div>
          </div>
          <button className="text-slate-300 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close sidebar">
            <X size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-5">{navItems}</div>
        <div className="border-t border-white/10 p-4">
          <div className="mb-3 flex items-start gap-2 rounded-lg bg-amber-400/10 p-3 text-[11px] leading-relaxed text-amber-200">
            <ShieldAlert size={15} className="mt-0.5 shrink-0" />
            <span>Prices are manually entered estimates. Verify specifications and supplier quotations before procurement.</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{user?.full_name}</p>
              <p className="truncate text-xs text-slate-400">{user?.role}</p>
            </div>
            <button
              className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white"
              title="Log out"
              onClick={() => { logout(); navigate('/login') }}
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur md:px-8">
          <button className="rounded-lg p-2 text-navy-900 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <BarChart3 size={16} className="text-teal-500" />
            Manufacturer-specification-driven planning
          </div>
          <div className="hidden items-center gap-2 text-xs text-slate-500 md:flex">
            <span className="h-2 w-2 rounded-full bg-teal-500" />
            Local development mode
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-7 md:px-8">{children}</main>
      </div>
    </div>
  )
}
