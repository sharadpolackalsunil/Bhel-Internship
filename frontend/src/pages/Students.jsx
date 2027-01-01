import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Segmented from '../components/Segmented'
import { BRANCHES, branchName, fixed } from '../lib/analysis'
import { useResults } from '../lib/useResults'

export default function Students() {
  const { status, results, retry } = useResults()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [branch, setBranch] = useState('all')

  if (status === 'loading') return <p className="wrap page-message" role="status">Loading students…</p>
  if (status === 'error') {
    return (
      <div className="wrap page-message" role="alert">
        <h1>Students could not be loaded</h1>
        <p>The data service is not answering. Start it with start_dashboard.bat, then try again.</p>
        <button type="button" className="button" onClick={retry}>Try again</button>
      </div>
    )
  }

  const semesters = Object.keys(results).map(Number).sort((a, b) => a - b)
  const people = new Map()
  semesters.forEach(semester => results[semester].forEach(s => {
    if (s.outcome === 'none') return
    const person = people.get(s.enrollment) ?? { enrollment: s.enrollment, branch: s.branch, sgpa: {} }
    person.name = s.name
    person.sgpa[semester] = s.sgpa
    people.set(s.enrollment, person)
  }))

  const query = search.trim().toLowerCase()
  const rows = [...people.values()]
    .filter(s => branch === 'all' || s.branch === branch)
    .filter(s => s.name.toLowerCase().includes(query) || s.enrollment.toLowerCase().includes(query))
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div className="wrap page">
      <h1>Student profiles</h1>
      <p className="lead">Open a student to see their progress, grades against the branch and class position.</p>

      <div className="table-tools">
        <label className="field grow">Search
          <input type="search" placeholder="Name or enrollment number" value={search} onChange={e => setSearch(e.target.value)} />
        </label>
        <Segmented label="Branch" value={branch} onChange={setBranch} options={[{ value: 'all', label: 'All branches' }, ...BRANCHES.map(b => ({ value: b.code, label: b.label, title: b.name }))]} />
      </div>

      {rows.length === 0 ? (
        <p className="empty">No student matches. Clear the search or choose another branch.</p>
      ) : (
        <table className="table student-list">
          <thead>
            <tr>
              <th scope="col">Name</th><th scope="col">Enrollment</th><th scope="col">Branch</th>
              {semesters.map(s => <th key={s} scope="col" className="num">Sem {s} SGPA</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map(s => (
              <tr key={s.enrollment} onClick={() => navigate(`/student/${s.enrollment}`)}>
                <td><Link className="row-link" to={`/student/${s.enrollment}`} onClick={e => e.stopPropagation()}>{s.name}</Link></td>
                <td>{s.enrollment}</td>
                <td>{branchName(s.branch)}</td>
                {semesters.map(n => <td key={n} className="num">{fixed(s.sgpa[n])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
