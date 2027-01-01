import { NavLink, useLocation } from 'react-router-dom'

export default function TopBar() {
  const onProfile = useLocation().pathname.startsWith('/student/')
  return (
    <header className="topbar">
      <div className="wrap topbar-row">
        <p className="wordmark">MITS Gwalior <span>Semester results</span></p>
        <nav aria-label="Pages">
          <NavLink to="/" end>Results</NavLink>
          <NavLink to="/students" className={({ isActive }) => isActive || onProfile ? 'active' : ''}>Student profiles</NavLink>
        </nav>
      </div>
    </header>
  )
}
