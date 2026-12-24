import { lazy, Suspense, useEffect, useState } from 'react'
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import { Layout } from './components/layout/Layout'
import { Login } from './pages/Login'
import { Register } from './pages/Register'
import { ForgotPassword } from './pages/ForgotPassword'
import { ResetPassword } from './pages/ResetPassword'
import { AdminRoute } from './components/AdminRoute'
import { LoadingSpinner } from './components/common/LoadingSpinner'
import { RouteErrorBoundary } from './components/common/ErrorBoundary'
import { recordPlanningStep } from './services/planningFunnel'

import Landing from './pages/Landing'
const Dashboard = lazy(() =>
  import('./pages/Dashboard').then((m) => ({ default: m.Dashboard }))
)
const Discover = lazy(() =>
  import('./pages/Discover').then((m) => ({ default: m.Discover }))
)
const TripList = lazy(() =>
  import('./pages/TripList').then((m) => ({ default: m.TripList }))
)
const Itinerary = lazy(() =>
  import('./pages/Itinerary').then((m) => ({ default: m.Itinerary }))
)
const Memories = lazy(() =>
  import('./pages/Memories').then((m) => ({ default: m.Memories }))
)
const Settings = lazy(() =>
  import('./pages/Settings').then((m) => ({ default: m.Settings }))
)
const NewTrip = lazy(() =>
  import('./pages/NewTrip').then((m) => ({ default: m.NewTrip }))
)
const Pagamento = lazy(() =>
  import('./pages/Pagamento').then((m) => ({ default: m.Pagamento }))
)
const AdminDashboard = lazy(() =>
  import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
)

function RouteFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background-light dark:bg-background-dark">
      <LoadingSpinner />
    </div>
  )
}

function SessionRoute({ children }) {
  const { isAuthenticated, loading, ensureGuest } = useAuth()
  const [startingGuest, setStartingGuest] = useState(false)
  const [guestError, setGuestError] = useState(false)

  useEffect(() => {
    if (loading || isAuthenticated) return undefined
    let cancelled = false
    setStartingGuest(true)
    setGuestError(false)
    ensureGuest()
      .then((user) => {
        if (!cancelled && !user) setGuestError(true)
      })
      .catch(() => {
        if (!cancelled) setGuestError(true)
      })
      .finally(() => {
        setStartingGuest(false)
      })
    return () => {
      cancelled = true
    }
  }, [loading, isAuthenticated, ensureGuest])

  if (guestError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background-light dark:bg-background-dark px-6 text-center">
        <p>Não foi possível iniciar o modo visitante. Atualize a página e tente de novo.</p>
      </div>
    )
  }

  if (loading || startingGuest || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background-light dark:bg-background-dark">
        <div className="animate-pulse text-primary text-4xl">...</div>
      </div>
    )
  }
  return children
}

function RegisteredRoute({ children, trackCheckout = false }) {
  const { isAuthenticated, isRegistered, loading } = useAuth()
  const location = useLocation()
  const tripId = trackCheckout ? new URLSearchParams(location.search).get('tripId') : null
  useEffect(() => {
    if (!loading && isAuthenticated && tripId) void recordPlanningStep({ stage: 'checkout', tripId })
  }, [isAuthenticated, loading, tripId])
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background-light dark:bg-background-dark">
        <div className="animate-pulse text-primary text-4xl">...</div>
      </div>
    )
  }
  if (!isRegistered) {
    const returnTo = `${location.pathname}${location.search}`
    return <Navigate to={`/login?returnTo=${encodeURIComponent(returnTo)}`} replace />
  }
  return children
}

function ProtectedRoute({ children }) {
  return <SessionRoute>{children}</SessionRoute>
}

function PublicRoute({ children }) {
  const { isRegistered, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background-light dark:bg-background-dark">
        <LoadingSpinner />
      </div>
    )
  }
  if (isRegistered) {
    return <Navigate to="/dashboard" replace />
  }
  return children
}

export function LandingOrRedirect() {
  const { isRegistered } = useAuth()
  return isRegistered ? <Navigate to="/dashboard" replace /> : <Landing />
}

export function CatchAllRedirect() {
  useEffect(() => {
    document.title = 'Página não encontrada | Goofly'
    const robots = document.querySelector('meta[name="robots"]')
    const previous = robots?.content
    if (robots) robots.content = 'noindex, follow'
    return () => { if (robots) robots.content = previous }
  }, [])
  return <main className="mx-auto max-w-xl px-6 py-20"><h1 className="mb-4 text-3xl font-bold">Página não encontrada</h1><p className="mb-6">Confira o endereço ou volte para a página inicial.</p><Link to="/" className="font-bold text-primary underline">Ir para a Goofly</Link></main>
}

export default function App() {
  const { pathname } = useLocation()
  useEffect(() => {
    const fonts = document.getElementById('app-fonts')
    if (pathname !== '/' && fonts?.content.childElementCount) {
      document.head.append(fonts.content)
    }
  }, [pathname])

  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={
          <RouteErrorBoundary name="auth">
            <LandingOrRedirect />
          </RouteErrorBoundary>
        } />
        <Route path="/login" element={
          <RouteErrorBoundary name="auth">
            <PublicRoute>
              <Login />
            </PublicRoute>
          </RouteErrorBoundary>
        } />
        <Route path="/register" element={
          <RouteErrorBoundary name="auth">
            <PublicRoute>
              <Register />
            </PublicRoute>
          </RouteErrorBoundary>
        } />
        <Route path="/forgot-password" element={
          <RouteErrorBoundary name="auth">
            <PublicRoute>
              <ForgotPassword />
            </PublicRoute>
          </RouteErrorBoundary>
        } />
        <Route path="/reset-password" element={
          <RouteErrorBoundary name="auth">
            <PublicRoute>
              <ResetPassword />
            </PublicRoute>
          </RouteErrorBoundary>
        } />
        <Route
          path="/admin"
          element={
            <RouteErrorBoundary name="app">
              <RegisteredRoute>
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              </RegisteredRoute>
            </RouteErrorBoundary>
          }
        />
        <Route element={
          <RouteErrorBoundary name="app">
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          </RouteErrorBoundary>
        }>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/trips" element={<TripList />} />
          <Route path="/trips/new" element={<NewTrip />} />
          <Route path="/trips/:tripId/itinerary" element={<Itinerary />} />
          <Route path="/pagamento" element={<RegisteredRoute trackCheckout><Pagamento /></RegisteredRoute>} />
          <Route path="/discover" element={<Discover />} />
          <Route path="/memories" element={<RegisteredRoute><Memories /></RegisteredRoute>} />
          <Route path="/settings" element={<RegisteredRoute><Settings /></RegisteredRoute>} />
        </Route>
        <Route path="*" element={<CatchAllRedirect />} />
      </Routes>
    </Suspense>
  )
}
