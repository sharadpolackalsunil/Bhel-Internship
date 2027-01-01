import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { branchAverages, branchName, fixed, gradeClass, gradePoints, isFail, outcomeText } from '../lib/analysis'

function Semester({ number, student, students }) {
  if (!student || student.outcome === 'none') {
    return (
      <section>
        <h3>Semester {number}</h3>
        <p className="muted">No published result.</p>
      </section>
    )
  }
  const averages = branchAverages(students, student.branch)
  const inBranch = students.filter(s => s.branch === student.branch && s.outcome !== 'none').length
  return (
    <section>
      <h3>Semester {number}</h3>
      <p className="sheet-line">
        <strong>SGPA {fixed(student.sgpa)}</strong>
        <span className={student.outcome === 'fail' ? 'fail-text' : ''}>{outcomeText(student)}</span>
        <span>Rank {student.branchRank} of {inBranch} in branch, {student.rank} overall</span>
      </p>
      <table className="table sheet-table">
        <thead>
          <tr><th scope="col">Subject</th><th scope="col">Type</th><th scope="col" className="num">Credits</th><th scope="col">Grade</th><th scope="col" className="num">Points</th><th scope="col" className="num">Branch average</th></tr>
        </thead>
        <tbody>
          {[...student.subjects].sort((a, b) => b.type.localeCompare(a.type) || a.code.localeCompare(b.code)).map(u => (
            <tr key={u.code}>
              <td>{u.code}</td>
              <td>{u.type === 'T' ? 'Theory' : 'Practical'}</td>
              <td className="num">{u.credits}</td>
              <td><i className={`key-cell ${gradeClass(u.grade)}`} />{u.grade}{isFail(u.grade) && <span className="fail-text"> failed</span>}</td>
              <td className="num">{u.credits > 0 ? gradePoints(u.grade) ?? '–' : '–'}</td>
              <td className="num">{fixed(averages.get(u.code), 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export default function MarkSheet({ enrollment, results, onClose }) {
  const dialog = useRef(null)
  useEffect(() => {
    // No close() on cleanup: it would fire onClose during React's development re-run
    if (!dialog.current.open) dialog.current.showModal()
  }, [])

  const semesters = Object.keys(results).map(Number).sort((a, b) => b - a)
    .map(number => ({ number, students: results[number], student: results[number].find(s => s.enrollment === enrollment) }))
  const known = semesters.find(s => s.student?.name)?.student ?? semesters[0].student

  return (
    <dialog ref={dialog} className="sheet" aria-labelledby="sheet-title" onClose={onClose} onClick={e => { if (e.target === dialog.current) dialog.current.close() }}>
      <div className="sheet-body">
        <header>
          <div>
            <h2 id="sheet-title">{known?.name || enrollment}</h2>
            <p>{enrollment}, {branchName(known?.branch)}</p>
            <Link to={`/student/${enrollment}`}>Open full profile</Link>
          </div>
          <button type="button" className="button" onClick={() => dialog.current.close()}>Close</button>
        </header>
        {semesters.map(s => <Semester key={s.number} {...s} />)}
      </div>
    </dialog>
  )
}
