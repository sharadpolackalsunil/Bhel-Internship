import { branchAverages, fixed, gradeClass, gradePoints, isFail, signed } from '../lib/analysis'

const at = (points) => `${points * 10}%`

/** One student's grades against the branch average, strongest subject first. */
export default function SubjectComparison({ student, students }) {
  const averages = branchAverages(students, student.branch)
  const rows = student.subjects
    .filter(s => s.credits > 0 && gradePoints(s.grade) != null)
    .map(s => {
      const points = gradePoints(s.grade)
      const average = averages.get(s.code)
      return { ...s, points, average, gap: points - average }
    })
    .sort((a, b) => b.gap - a.gap || a.code.localeCompare(b.code))
  const uncredited = student.subjects.filter(s => !(s.credits > 0))
  const above = rows.filter(r => r.gap > 0).length

  return (
    <>
      <p className="section-note">Above the branch average in {above} of {rows.length} credited subjects. Strongest first.</p>
      <table className="table subject-table">
        <thead>
          <tr>
            <th scope="col">Subject</th>
            <th scope="col" className="num">Credits</th>
            <th scope="col">Grade</th>
            <th scope="col" className="gap-head"><span className="sr-only">Grade points</span><span aria-hidden="true">{[0, 2, 4, 6, 8, 10].map(v => <i key={v} style={{ left: at(v) }}>{v}</i>)}</span></th>
            <th scope="col" className="num">Branch average</th>
            <th scope="col" className="num">Difference</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.code}>
              <th scope="row">{r.code} <span className="muted">{r.type === 'T' ? 'theory' : 'practical'}</span></th>
              <td className="num">{r.credits}</td>
              <td><i className={`key-cell ${gradeClass(r.grade)}`} />{r.grade}{isFail(r.grade) && <span className="fail-text"> failed</span>}</td>
              <td>
                <div className="gap-plot" aria-hidden="true">
                  <span className={r.gap < 0 ? 'gap-line below' : 'gap-line'} style={{ left: at(Math.min(r.points, r.average)), width: at(Math.abs(r.gap)) }} />
                  <span className="gap-average" style={{ left: at(r.average) }} />
                  <span className={isFail(r.grade) ? 'gap-own fail' : 'gap-own'} style={{ left: at(r.points) }} />
                </div>
              </td>
              <td className="num">{fixed(r.average, 1)}</td>
              <td className="num strong">{signed(r.gap, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {uncredited.length > 0 && <p className="fine">Without credit: {uncredited.map(s => `${s.code} (${s.grade})`).join(', ')}.</p>}
    </>
  )
}
