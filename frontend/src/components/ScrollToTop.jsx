import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

/** Start each newly opened page at the top; Back keeps the browser's own position. */
export default function ScrollToTop() {
  const { pathname } = useLocation()
  const type = useNavigationType()
  useEffect(() => {
    if (type === 'PUSH') window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, type])
  return null
}
