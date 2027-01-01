import { useState } from 'react'
import { BRANCHES, GRADE_SCALE, findSubject, fixed, gradeClass, isFail, subjectRows } from '../lib/analysis'

const ROW = 20

function Block({ branch, students, onOpen, onShowFailed }) {
  const [hover, setHover] = useState(null)
  const graded = students
    .filter(s => s.branch === branch.code && s.outcome !== 'none')
    .sort((a, b) => b.sgpa - a.sgpa || a.enrollment.localeCompare(b.enrollment))
  const rows = subjectRows(graded)
  if (!graded.length) return null

  const locate = (event) => {
    const box = event.currentTarget.getBoundingClientRect()
    const col = Math.min(graded.length - 1, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * graded.length)))
    const row = Math.min(rows.length - 1, Math.max(0, Math.floor((event.clientY - box.top) / ROW)))
    return { col, row, x: (col + 0.5) / graded.length }
  }

  const student = hover && graded[hover.col]
  const subject = hover && findSubject(student, rows[hover.row].key)

  return (
    <section className="register-block">
      <div className="register-head">
        <h3>{branch.name} <span>{graded.length} students</span></h3>
        <span className="num">Average</span>
        <span className="num">Failed</span>
      </div>
      <div className="register-grid">
        <ol className="register-labels">
          {rows.map(r => (
            <li key={r.key}>{r.key} <span>{r.family ? 'own choice' : r.type === 'T' ? 'theory' : 'practical'}</span></li>
          ))}
        </ol>
        <div className="register-plot">
          <svg
            viewBox={`0 0 ${graded.length} ${rows.length * ROW}`}
            preserveAspectRatio="none"
            style={{ height: rows.length * ROW }}
            role="img"
            aria-label={`Grades of ${graded.length} ${branch.name} students in ${rows.length} subjects. The same grades are listed per student further down.`}
            onPointerMove={e => setHover(locate(e))}
            onPointerLeave={() => setHover(null)}
            onClick={e => onOpen(graded[(hover ?? locate(e)).col].enrollment)}
          >
            {graded.map((s, x) => rows.map((r, y) => {
              const found = findSubject(s, r.key)
              return found && (
                <rect key={`${s.enrollment}-${r.key}`} className={`cell ${gradeClass(found.grade)}`} x={x + 0.06} y={y * ROW + 1} width={0.88} height={ROW - 2} />
              )
            }))}
            {hover && <rect className="cell-hover" x={hover.col} y={0} width={1} height={rows.length * ROW} vectorEffect="non-scaling-stroke" />}
          </svg>
          {hover && (
            <div
              className={`tooltip floating ${hover.x > 0.6 ? 'to-left' : ''}`}
              style={{ left: `${hover.x * 100}%`, top: hover.row * ROW }}
            >
              <strong>{student.name}</strong>
              <span>SGPA {fixed(student.sgpa)}, rank {student.branchRank} in branch</span>
              <span>
                {subject
                  ? `${subject.code}: ${subject.grade}${isFail(subject.grade) ? ', failed' : ''}`
                  : `${rows[hover.row].key}: not taken`}
              </span>
            </div>
          )}
        </div>
        <ul className="register-stats">
          {rows.map(r => <li key={r.key}>{r.average == null ? <span className="muted">no credit</span> : r.average.toFixed(1)}</li>)}
        </ul>
        <ul className="register-stats">
          {rows.map(r => (
            <li key={r.key}>
              {r.failed > 0
                ? <button type="button" className="fail-link" onClick={() => onShowFailed({ key: r.key, branch: branch.code })} aria-label={`List the ${r.failed} who failed ${r.key}`}>{r.failed}</button>
                : <span className="muted">{r.failed}</span>}
            </li>
          ))}
        </ul>
        <p className="register-axis"><span>Highest SGPA, {fixed(graded[0].sgpa)}</span><span>Lowest, {fixed(graded.at(-1).sgpa)}</span></p>
      </div>
    </section>
  )
}

export default function Register({ students, branch, onOpen, onShowFailed }) {
  return (
    <section className="section">
      <div className="section-head">
        <div>
          <h2>Every grade in the semester</h2>
          <p>Each column is one student and each row one subject. Click a column for the full mark sheet, or a red count for the list of who failed.</p>
        </div>
        <ul className="legend" aria-label="Grade colours">
          {GRADE_SCALE.map((g, i) => <li key={g}><i className={`key-cell g${10 - i}`} />{g}</li>)}
          <li><i className="key-cell fail" />Failed</li>
          <li><i className="key-cell none" />Pass only, no grade</li>
        </ul>
      </div>
      {BRANCHES.filter(b => branch === 'all' || b.code === branch).map(b => (
        <Block key={b.code} branch={b} students={students} onOpen={onOpen} onShowFailed={onShowFailed} />
      ))}
    </section>
  )
}
