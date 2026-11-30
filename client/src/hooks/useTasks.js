import { useCallback, useEffect, useState } from 'react'
import { fetchTasks } from '../api.js'

const AUTO_REFRESH_MS = 60_000

/**
 * Loads the dashboard data, refreshes it every minute and on demand.
 * A failed refresh keeps the last good data on screen (with `error` set)
 * instead of blanking the page.
 */
export function useTasks() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  // Bumping this number re-runs the fetch effect below.
  const [requestId, setRequestId] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const isCurrent = () => !controller.signal.aborted

    fetchTasks(controller.signal)
      .then((result) => {
        if (!isCurrent()) return
        setData(result)
        setError(null)
      })
      .catch((err) => {
        if (isCurrent()) setError(err)
      })
      .finally(() => {
        if (isCurrent()) setIsLoading(false)
      })

    // Runs before the next fetch and on unmount: cancel this request so a
    // slow, stale response can never overwrite a newer one.
    return () => controller.abort()
  }, [requestId])

  const reload = useCallback(() => {
    setIsLoading(true)
    setRequestId((id) => id + 1)
  }, [])

  useEffect(() => {
    const timer = setInterval(reload, AUTO_REFRESH_MS)
    return () => clearInterval(timer)
  }, [reload])

  return { data, error, isLoading, reload }
}
