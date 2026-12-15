import { useEffect, useRef } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router'
import AppLayout from './components/AppLayout.jsx'
import AuthProvider from './auth/AuthProvider.jsx'
import AuthPage from './auth/AuthPage.jsx'
import ProtectedRoute from './auth/ProtectedRoute.jsx'
import { cpuScheduling, memoryAllocation, pageReplacement, deadlockAvoidance, diskScheduling, practiceModules } from './modules.js'
import Landing from './pages/Landing.jsx'
import Dashboard from './pages/Dashboard.jsx'
import ModulePage from './pages/ModulePage.jsx'
import NotFound from './pages/NotFound.jsx'
import CpuScheduling from './pages/CpuScheduling.jsx'
import MemoryAllocation from './pages/MemoryAllocation.jsx'
import PageReplacement from './pages/PageReplacement.jsx'
import DeadlockAvoidance from './pages/DeadlockAvoidance.jsx'
import DiskScheduling from './pages/DiskScheduling.jsx'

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
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path={cpuScheduling.path} element={<CpuScheduling />} />
        <Route path={memoryAllocation.path} element={<MemoryAllocation />} />
        <Route path={pageReplacement.path} element={<PageReplacement />} />
        <Route path={deadlockAvoidance.path} element={<DeadlockAvoidance />} />
        <Route path={diskScheduling.path} element={<DiskScheduling />} />
        {practiceModules.map((module) => (
          <Route path={module.path} key={module.path} element={module.path === '/saved-simulations'
            ? <ProtectedRoute><ModulePage module={module} /></ProtectedRoute>
            : <ModulePage module={module} />} />
        ))}
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default function App() {
  return <BrowserRouter><AuthProvider><AppRoutes /></AuthProvider></BrowserRouter>
}
