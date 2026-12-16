import { lazy, Suspense, useEffect, useRef } from 'react'
import { createBrowserRouter, RouterProvider, Route, Routes, useLocation } from 'react-router'
import SavedWorkspace from './saved/SavedWorkspace.jsx'
import Library from './saved/Library.jsx'
import './saved/saved.css'
import AppLayout from './components/AppLayout.jsx'
import AuthProvider from './auth/AuthProvider.jsx'
import AuthPage from './auth/AuthPage.jsx'
import ProtectedRoute from './auth/ProtectedRoute.jsx'
import { cpuScheduling, memoryAllocation, pageReplacement, deadlockAvoidance, diskScheduling, practiceModules } from './modules.js'
import Landing from './pages/Landing.jsx'
import ModulePage from './pages/ModulePage.jsx'
import NotFound from './pages/NotFound.jsx'
import CpuScheduling from './pages/CpuScheduling.jsx'
import MemoryAllocation from './pages/MemoryAllocation.jsx'
import PageReplacement from './pages/PageReplacement.jsx'
import DeadlockAvoidance from './pages/DeadlockAvoidance.jsx'
import DiskScheduling from './pages/DiskScheduling.jsx'
import ChallengeLibrary from './challenges/ChallengeLibrary.jsx'
import ChallengeRoute from './challenges/ChallengeWorkspace.jsx'
import AttemptHistory from './challenges/AttemptHistory.jsx'

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))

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
        <Route path="/dashboard" element={<Suspense fallback={<p role="status">Loading workspace…</p>}><Dashboard /></Suspense>} />
        <Route path="/challenges" element={<ChallengeLibrary />} />
        <Route path="/challenges/history" element={<ProtectedRoute><AttemptHistory /></ProtectedRoute>} />
        <Route path="/challenges/:id" element={<ChallengeRoute />} />
        <Route path={cpuScheduling.path} element={<SavedWorkspace page={CpuScheduling} />} />
        <Route path={memoryAllocation.path} element={<SavedWorkspace page={MemoryAllocation} />} />
        <Route path={pageReplacement.path} element={<SavedWorkspace page={PageReplacement} />} />
        <Route path={deadlockAvoidance.path} element={<SavedWorkspace page={DeadlockAvoidance} />} />
        <Route path={diskScheduling.path} element={<SavedWorkspace page={DiskScheduling} />} />
        {practiceModules.filter(module => module.path !== '/challenges').map((module) => (
          <Route path={module.path} key={module.path} element={module.path === '/saved-simulations'
            ? <ProtectedRoute><Library /></ProtectedRoute>
            : <ModulePage module={module} />} />
        ))}
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

const router = createBrowserRouter([{ path: '*', element: <AuthProvider><AppRoutes /></AuthProvider> }])

export default function App() {
  return <RouterProvider router={router} />
}
