import { useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'

const apiUrl = import.meta.env.VITE_API_URL || 'http://127.0.0.1:3000'

function Welcome() {
  const [status, setStatus] = useState('Checking API connection…')

  useEffect(() => {
    const controller = new AbortController()

    async function checkHealth() {
      try {
        const response = await fetch(new URL('/api/health', apiUrl), {
          signal: controller.signal,
        })
        if (!response.ok) throw new Error('Health request failed')

        const health = await response.json()
        setStatus(health.status === 'ok' ? 'API connected' : 'API unavailable')
      } catch {
        if (!controller.signal.aborted) setStatus('API unavailable')
      }
    }

    checkHealth()
    return () => controller.abort()
  }, [])

  return (
    <main className="mx-auto max-w-xl px-6 py-20">
      <h1 className="text-4xl font-bold">ProcessLab</h1>
      <p className="mt-4 text-lg text-slate-700">
        An interactive learning platform for exploring operating system concepts
        through simulations and practice.
      </p>
      <p className="mt-6 text-sm text-slate-700" role="status">{status}</p>
    </main>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Welcome />} />
      </Routes>
    </BrowserRouter>
  )
}
