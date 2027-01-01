import { useCallback, useEffect, useState } from 'react'
import { API } from '../api'
import { prepareSemester } from './analysis'

const fetchJson = async (url) => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Request failed: ${response.status}`)
  return response.json()
}

/** Load every published semester once, so switching between them is instant. */
export function useResults() {
  const [state, setState] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    const load = async () => {
      const { semesters } = await fetchJson(`${API}/semesters`)
      const entries = await Promise.all(semesters.filter(s => s.available).map(async s => {
        const { results } = await fetchJson(`${API}/results?semester=${s.semester}`)
        return [s.semester, prepareSemester(results)]
      }))
      return { status: 'ready', semesters, results: Object.fromEntries(entries) }
    }
    load()
      .then(next => active && setState(next))
      .catch(() => active && setState({ status: 'error' }))
    return () => { active = false }
  }, [attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt(n => n + 1)
  }, [])

  return { ...state, retry }
}
