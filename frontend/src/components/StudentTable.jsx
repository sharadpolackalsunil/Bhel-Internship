import { useState } from 'react'
import { branchName, fixed, inSubjectRow, signed } from '../lib/analysis'

const SORTS = {
  'sgpa-desc': 'SGPA, high to low',
  'sgpa-asc': 'SGPA, low to high',
  'change-desc': 'Biggest rise',
  'change-asc': 'Biggest drop',
  'failed-desc': 'Most subjects failed',
  'name-asc': 'Name, A to Z',
  'enrollment-asc': 'Enrollment number',
}
const PAGE = 50
const valueOf = (s, key) => key === 'failed' ? (s.outcome === 'none' ? null : s.failed.length) : key === 'name' ? s.name || null : s[key]

export default function StudentTable({ students, semester, hasPrevious, branch, failedIn, onClearFailedIn, onOpen }) {
  const [search, setSearch] = useState('')
  const [outcome, setOutcome] = useState('all')
  const [showAll, setShowAll] = useState(false)
  const [chosenSort, setSort] = useState('sgpa-desc')
  // "Change" does not exist in the first semester
  const sort = !hasPrevious && chosenSort.startsWith('change') ? 'sgpa-desc' : chosenSort
  const [key, direction] = sort.split('-')

  const query = search.trim().toLowerCase()
  const rows = students
    .filter(s => !query || s.name.toLowerCase().includes(query) || s.enrollment.toLowerCase().includes(query))
    .filter(s => outcome === 'all' || s.outcome === outcome)
    .filter(s => !failedIn || (s.branch === failedIn.branch && s.failed.some(f => inSubjectRow(f.code, failedIn.key))))
    .sort((a, b) => {
      const x = valueOf(a, key)
      const y = valueOf(b, key)
      if (x == null || y == null) return (x == null) - (y == null)
      const order = typeof x === 'string' ? x.localeCompare(y) : x - y
      return (direction === 'asc' ? order : -order) || a.enrollment.localeCompare(b.enrollment)
    })

  const visible = showAll ? rows : rows.slice(0, PAGE)

  const SortHeader = (column, label, first, className) => {
    const active = key === column
    const next = active ? (direction === 'asc' ? 'desc' : 'asc') : first
    return (
      <th scope="col" className={className} aria-sort={active ? (direction === 'asc' ? 'ascending' : 'descending') : undefined}>
        <button type="button" onClick={() => setSort(`${column}-${next}`)}>
          {label}<span aria-hidden="true">{active ? (direction === 'asc' ? '▲' : '▼') : ''}</span>
        </button>
      </th>
    )
  }

  return (
    <section className="section" id="students">
      <div className="section-head">
        <div>
          <h2>Students</h2>
          <p>{rows.length === students.length ? `${rows.length} students.` : `${rows.length} of ${students.length} students match.`} Click a row for the full mark sheet.</p>
        </div>
      </div>
      <div className="table-tools">
        <label className="field grow">Search
          <input type="search" placeholder="Name or enrollment number" value={search} onChange={e => setSearch(e.target.value)} />
        </label>
        <label className="field">Result
          <select value={outcome} onChange={e => setOutcome(e.target.value)}>
            <option value="all">All results</option>
            <option value="pass">Passed</option>
            <option value="fail">Failed a subject</option>
            <option value="none">Not published</option>
          </select>
        </label>
        <label className="field">Sort by
          <select value={SORTS[sort] ? sort : 'other'} onChange={e => setSort(e.target.value)}>
            {Object.entries(SORTS).filter(([value]) => hasPrevious || !value.startsWith('change')).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            {!SORTS[sort] && <option value="other" disabled>Column order</option>}
          </select>
        </label>
        {failedIn && (
          <button type="button" className="chip" onClick={onClearFailedIn}>Failed {failedIn.key} in {branchName(failedIn.branch)}<span aria-hidden="true">×</span><span className="sr-only">, remove this filter</span></button>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="empty">No student matches. Clear the search or choose another result.</p>
      ) : (
        <table className="table student-table">
          <thead>
            <tr>
              {SortHeader('rank', 'Rank', 'asc', 'num')}
              {SortHeader('branchRank', 'In branch', 'asc', 'num')}
              {SortHeader('name', 'Name', 'asc')}
              {SortHeader('enrollment', 'Enrollment', 'asc')}
              {branch === 'all' && SortHeader('branch', 'Branch', 'asc')}
              {SortHeader('sgpa', 'SGPA', 'desc', 'num')}
              {hasPrevious && SortHeader('change', `Since sem ${semester - 1}`, 'desc', 'num')}
              {SortHeader('failed', 'Failed in', 'desc')}
            </tr>
          </thead>
          <tbody>
            {visible.map(s => (
              <tr key={s.enrollment} onClick={() => onOpen(s.enrollment)}>
                <td className="num">{s.rank ?? '–'}</td>
                <td className="num">{s.branchRank ?? '–'}</td>
                <td><button type="button" className="row-link" onClick={e => { e.stopPropagation(); onOpen(s.enrollment) }}>{s.name || 'Name not published'}</button></td>
                <td>{s.enrollment}</td>
                {branch === 'all' && <td>{branchName(s.branch)}</td>}
                <td className="num strong">{fixed(s.sgpa)}</td>
                {hasPrevious && <td className="num">{signed(s.change)}</td>}
                <td>
                  {s.outcome === 'none' && <span className="muted">No published result</span>}
                  {s.grace && <span className="muted">Passed with grace marks</span>}
                  {s.failed.length > 0 && <span className="fail-text">{s.failed.map(f => f.code).join(', ')}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {visible.length < rows.length && (
        <button type="button" className="button show-all" onClick={() => setShowAll(true)}>Show all {rows.length} students</button>
      )}
    </section>
  )
}
