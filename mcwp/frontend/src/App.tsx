import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import LandingPage from './pages/LandingPage'
import UnderstandingPage from './pages/UnderstandingPage'
import DashboardPage from './pages/DashboardPage'
import WizardPage from './pages/WizardPage'
import CalculatorsPage from './pages/CalculatorsPage'
import ProductsPage from './pages/ProductsPage'
import InventoryPage from './pages/InventoryPage'
import CurrencyPage from './pages/CurrencyPage'
import ReportsPage from './pages/ReportsPage'
import CalculationsPage from './pages/CalculationsPage'

function Protected({ children }: { children: ReactNode }) {
  return <ProtectedRoute><Layout>{children}</Layout></ProtectedRoute>
}

// GitHub Pages serves this app from /MolecularLab-Calculator/. The 404.html
// fallback returns index.html for direct links such as /register, so the
// router must strip that prefix before matching routes.
const isGitHubPages = typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')
const routerBasename = isGitHubPages ? '/MolecularLab-Calculator' : undefined

export default function App() {
  return (
    <BrowserRouter basename={routerBasename}>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/understanding" element={<UnderstandingPage />} />
          <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />
          <Route path="/wizard" element={<Protected><WizardPage /></Protected>} />
          <Route path="/calculators" element={<Protected><CalculatorsPage /></Protected>} />
          <Route path="/products" element={<Protected><ProductsPage /></Protected>} />
          <Route path="/inventory" element={<Protected><InventoryPage /></Protected>} />
          <Route path="/currency" element={<Protected><CurrencyPage /></Protected>} />
          <Route path="/reports" element={<Protected><ReportsPage /></Protected>} />
          <Route path="/calculations" element={<Protected><CalculationsPage /></Protected>} />
          <Route path="/calculations/:id" element={<Protected><CalculationsPage /></Protected>} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
