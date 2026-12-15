import { useEffect, useState } from 'react'
import { useAuth } from '../auth/useAuth.js'
import { getSimulation, listSimulations } from './api.js'
import { restore } from './configuration.js'

// A changed search, route or account immediately hides the previous response.
export function usePrivateData(query) {
  const { user, expire } = useAuth()
  const [attempt, setAttempt] = useState(0)
  const [response, setResponse] = useState(null)
  const key = JSON.stringify([user.id, query, attempt])

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const [owner, options] = JSON.parse(key)
    async function load() {
      try {
        let data
        if ('id' in options) {
          const record = await getSimulation(options.id, signal)
          data = { record, initial: restore(record, options.module) }
        } else {
          data = await listSimulations(options, signal)
        }
        if (!signal.aborted) setResponse({ key, data })
      } catch (error) {
        if (signal.aborted) return
        if (error.status === 401) expire(owner)
        else setResponse({ key, error: error.message })
      }
    }
    const timer = setTimeout(load, options.search ? 250 : 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [key, expire])

  return { ...(response?.key === key ? response : {}), retry: () => setAttempt(n => n + 1) }
}
