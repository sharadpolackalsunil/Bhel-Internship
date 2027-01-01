import { BRANCHES, averageByType, fixed, percent, signed, summarise } from '../lib/analysis'
import Strip from './Strip'
import StripAxis from './StripAxis'

export default function BranchTable({ students, previous, semester, branch, onOpen }) {
  const rows = BRANCHES.map(b => {
    const graded = students.filter(s => s.branch === b.code && s.outcome !== 'none')
    const before = previous && summarise(previous.filter(s => s.branch === b.code))
    return { ...b, graded, now: summarise(graded), before, theory: averageByType(graded, 'T'), practical: averageByType(graded, 'P') }
  }).filter(r => r.graded.length)

  const comparing = rows.some(r => r.before?.graded)

  return (
    <section className="section">
      <div className="section-head">
        <div>
          <h2>Branches side by side</h2>
          <p>One dot per student. The line is the median and the shaded band holds the middle half.</p>
        </div>
        <ul className="legend">
          <li><i className="key-dot" />Passed</li>
          <li><i className="key-dot fail" />Failed a subject</li>
        </ul>
      </div>
      <table className="table branch-table">
        <thead>
          <tr>
            <th scope="col">Branch</th>
            <StripAxis />
            <th scope="col" className="num">Passed</th>
            <th scope="col" className="num">Mean SGPA</th>
            {comparing && <th scope="col" className="num">Since sem {semester - 1}</th>}
            <th scope="col" className="num">Theory grade</th>
            <th scope="col" className="num">Practical grade</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.code} className={branch !== 'all' && branch !== r.code ? 'faded' : ''}>
              <th scope="row">{r.name}</th>
              <td><Strip students={r.graded} name={r.name} onOpen={onOpen} /></td>
              <td className="num">{percent(r.now.passed, r.now.graded)}</td>
              <td className="num">{fixed(r.now.mean)}</td>
              {comparing && <td className="num">{r.before?.graded ? signed(r.now.mean - r.before.mean) : '–'}</td>}
              <td className="num">{fixed(r.theory, 1)}</td>
              <td className="num">{fixed(r.practical, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="fine">Theory and practical grades are averages in grade points, where AAA is 10, D is 4 and a fail is 0.</p>
    </section>
  )
}
