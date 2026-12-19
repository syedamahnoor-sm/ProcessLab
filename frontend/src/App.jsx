import { lazy, Suspense, useEffect, useRef } from 'react'
import { createBrowserRouter, RouterProvider, Route, Routes, useLocation } from 'react-router'
import SavedWorkspace from './saved/SavedWorkspace.jsx'
import './saved/saved.css'
import AppLayout from './components/AppLayout.jsx'
import AuthProvider from './auth/AuthProvider.jsx'
import AuthPage from './auth/AuthPage.jsx'
import ProtectedRoute from './auth/ProtectedRoute.jsx'
import { cpuScheduling, memoryAllocation, pageReplacement, deadlockAvoidance, diskScheduling } from './modules.js'
import Landing from './pages/Landing.jsx'
import NotFound from './pages/NotFound.jsx'
import RouteError from './pages/RouteError.jsx'

// Route pages load on demand so the first download stays small. AppLayout shows a loading line meanwhile.
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const CpuScheduling = lazy(() => import('./pages/CpuScheduling.jsx'))
const MemoryAllocation = lazy(() => import('./pages/MemoryAllocation.jsx'))
const PageReplacement = lazy(() => import('./pages/PageReplacement.jsx'))
const DeadlockAvoidance = lazy(() => import('./pages/DeadlockAvoidance.jsx'))
const DiskScheduling = lazy(() => import('./pages/DiskScheduling.jsx'))
const ChallengeLibrary = lazy(() => import('./challenges/ChallengeLibrary.jsx'))
const ChallengeRoute = lazy(() => import('./challenges/ChallengeWorkspace.jsx'))
const AttemptHistory = lazy(() => import('./challenges/AttemptHistory.jsx'))
const Library = lazy(() => import('./saved/Library.jsx'))

function AppRoutes() {
  const { pathname, hash } = useLocation()
  const previousPath = useRef(pathname)

  useEffect(() => {
    const pathChanged = previousPath.current !== pathname
    previousPath.current = pathname

    const section = hash && document.getElementById(hash.slice(1))
    if (section) {
      section.focus({ preventScroll: true })
      section.scrollIntoView()
    } else if (pathChanged) {
      document.getElementById('main-content')?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }
  }, [pathname, hash])

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<AuthPage key="login" />} />
      <Route path="/register" element={<AuthPage key="register" register />} />
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<Suspense fallback={<p role="status" className="loading-status">Loading workspace…</p>}><Dashboard /></Suspense>} />
        <Route path="/challenges" element={<ChallengeLibrary />} />
        <Route path="/challenges/history" element={<ProtectedRoute><AttemptHistory /></ProtectedRoute>} />
        <Route path="/challenges/:id" element={<ChallengeRoute />} />
        <Route path={cpuScheduling.path} element={<SavedWorkspace page={CpuScheduling} />} />
        <Route path={memoryAllocation.path} element={<SavedWorkspace page={MemoryAllocation} />} />
        <Route path={pageReplacement.path} element={<SavedWorkspace page={PageReplacement} />} />
        <Route path={deadlockAvoidance.path} element={<SavedWorkspace page={DeadlockAvoidance} />} />
        <Route path={diskScheduling.path} element={<SavedWorkspace page={DiskScheduling} />} />
        <Route path="/saved-simulations" element={<ProtectedRoute><Library /></ProtectedRoute>} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

// errorElement replaces the router's default crash screen, for example when a page file fails to download.
const router = createBrowserRouter([{ path: '*', element: <AuthProvider><AppRoutes /></AuthProvider>, errorElement: <RouteError /> }])

export default function App() {
  return <RouterProvider router={router} />
}
