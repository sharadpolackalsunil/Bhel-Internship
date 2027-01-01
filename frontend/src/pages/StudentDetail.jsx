import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Segmented from '../components/Segmented'
import Strip from '../components/Strip'
import StripAxis from '../components/StripAxis'
import SubjectComparison from '../components/SubjectComparison'
import { branchName, fixed, mean, ordinal, outcomeText, signed } from '../lib/analysis'
import { useResults } from '../lib/useResults'

function GrowthTooltip({ active, payload, averageName }) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="tooltip">
      <strong>{d.label}</strong>
      <span>SGPA {fixed(d.sgpa)}</span>
      <span>{averageName} so far {fixed(d.running)}</span>
    </div>
  )
}

function Growth({ history, averageName }) {
  const values = history.map(h => h.sgpa)
  const low = Math.max(0, Math.floor(Math.min(...values)))
  const high = Math.min(10, Math.ceil(Math.max(...values) + 0.2))
  return (
    <figure>
      <figcaption>
        <h2>SGPA by semester</h2>
        <ul className="legend"><li><i className="key-line solid" />SGPA</li><li><i className="key-line light" />{averageName} so far</li></ul>
      </figcaption>
      <ResponsiveContainer width="100%" height={290}>
        <LineChart data={history} margin={{ top: 24, right: 20, left: 0, bottom: 4 }}>
          <CartesianGrid vertical={false} stroke="var(--rule)" />
          <XAxis dataKey="label" padding={{ left: 32, right: 32 }} tick={{ fill: 'var(--ink-2)', fontSize: 13 }} tickLine={false} axisLine={{ stroke: 'var(--axis)' }} />
          <YAxis domain={[low, high]} ticks={Array.from({ length: high - low + 1 }, (_, i) => low + i)} width={30} tick={{ fill: 'var(--ink-2)', fontSize: 13 }} tickLine={false} axisLine={false} />
          <Tooltip isAnimationActive={false} cursor={{ stroke: 'var(--axis)' }} content={<GrowthTooltip averageName={averageName} />} />
          <Line dataKey="running" stroke="#8a9aac" strokeWidth={2} dot={false} activeDot={false} isAnimationActive={false} />
          <Line dataKey="sgpa" stroke="var(--g8)" strokeWidth={2} dot={{ r: 5, fill: 'var(--g8)', stroke: '#fff', strokeWidth: 2 }} isAnimationActive={false}>
            <LabelList dataKey="sgpa" position="top" offset={10} formatter={v => fixed(v)} fill="var(--ink)" fontSize={14} />
          </Line>
        </LineChart>
      </ResponsiveContainer>
    </figure>
  )
}

function Profile({ enrollment, results }) {
  const navigate = useNavigate()

  // Semesters with subject grades, newest first
  const published = Object.keys(results).map(Number).sort((a, b) => b - a)
    .map(semester => ({ semester, students: results[semester], student: results[semester].find(s => s.enrollment === enrollment) }))
    .filter(p => p.student && p.student.outcome !== 'none')
  const [chosen, setChosen] = useState(published[0]?.semester)
  const shown = published.find(p => p.semester === chosen)
  const newest = published[0]

  const taken = [...published].reverse()
  const history = taken.map((p, i) => ({
    semester: p.semester,
    sgpa: p.student.sgpa,
    passed: p.student.outcome !== 'fail',
    outcome: outcomeText(p.student),
    label: `Sem ${p.semester}`,
    running: mean(taken.slice(0, i + 1).map(s => s.student.sgpa)),
  }))
  // Only a full record from semester 1 gives a CGPA; otherwise it is just an average
  const complete = history.every((h, i) => h.semester === i + 1)
  const averageName = complete ? 'CGPA' : 'Average'
  const last = history.at(-1)
  const before = history.at(-2)
  const change = before ? last.sgpa - before.sgpa : null
  const best = history.reduce((a, b) => (!a || b.sgpa > a.sgpa ? b : a), null)

  const branch = newest?.student.branch
  const inBranch = (p) => p.students.filter(s => s.branch === p.student.branch && s.outcome !== 'none')
  const name = newest?.student.name || enrollment

  return (
    <div className="wrap page">
      <Link className="back" to="/students">All student profiles</Link>

      <header className="profile-head">
        <div>
          <h1>{name}</h1>
          <p className="lead">{enrollment}{branch ? `, ${branchName(branch)}` : ''}</p>
        </div>
        {last && (
          <dl className="figures">
            <div><dt>{complete ? 'CGPA' : 'Average SGPA'}</dt><dd>{fixed(last.running)}<span>{complete ? `average of ${history.length} semesters` : `sem ${history.map(h => h.semester).join(' and ')} only`}</span></dd></div>
            <div><dt>Semester {last.semester}</dt><dd>{fixed(last.sgpa)}<span>{change == null ? 'first on record' : `${signed(change)} since sem ${before.semester}`}</span></dd></div>
            {newest && <div><dt>Rank in branch</dt><dd>{ordinal(newest.student.branchRank)}<span>of {inBranch(newest).length} in sem {newest.semester}</span></dd></div>}
            {newest && <div><dt>Rank overall</dt><dd>{ordinal(newest.student.rank)}<span>of {newest.students.filter(s => s.outcome !== 'none').length} in sem {newest.semester}</span></dd></div>}
          </dl>
        )}
      </header>

      {history.length > 0 && (
        <section className="section growth">
          {history.length > 1 ? <Growth history={history} averageName={averageName} /> : <p className="muted">One semester on record, so there is no trend to draw yet.</p>}
          <table className="table">
            <thead><tr><th scope="col">Semester</th><th scope="col" className="num">SGPA</th><th scope="col" className="num">{averageName}</th><th scope="col">Result</th></tr></thead>
            <tbody>
              {[...history].reverse().map(h => (
                <tr key={h.semester}>
                  <th scope="row">{h.semester}{history.length > 1 && h === best && <span className="muted"> best</span>}</th>
                  <td className="num strong">{fixed(h.sgpa)}</td>
                  <td className="num">{fixed(h.running)}</td>
                  <td className={h.passed ? '' : 'fail-text'}>{h.outcome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {shown && (
        <section className="section">
          <div className="section-head">
            <div>
              <h2>Grades against the branch</h2>
              <p>{outcomeText(shown.student)}, SGPA {fixed(shown.student.sgpa)} in semester {shown.semester}.</p>
            </div>
            <div className="head-tools">
              <ul className="legend">
                <li><i className="key-dot" />{name.split(' ')[0]}</li>
                <li><i className="key-tick" />Branch average</li>
              </ul>
              {published.length > 1 && (
                <Segmented label="Semester" value={shown.semester} onChange={setChosen} options={[...published].reverse().map(p => ({ value: p.semester, label: `Sem ${p.semester}` }))} />
              )}
            </div>
          </div>
          <SubjectComparison student={shown.student} students={shown.students} />
        </section>
      )}

      {published.length > 0 && (
        <section className="section">
          <div className="section-head">
            <div>
              <h2>Position in {branchName(branch)}</h2>
              <p>Each dot is a classmate. The line is the median and the shaded band holds the middle half.</p>
            </div>
          </div>
          <table className="table branch-table">
            <thead><tr><th scope="col">Semester</th><StripAxis /><th scope="col" className="num">SGPA</th><th scope="col" className="num">Branch rank</th><th scope="col" className="num">Overall rank</th></tr></thead>
            <tbody>
              {published.map(p => (
                <tr key={p.semester}>
                  <th scope="row">{p.semester}</th>
                  <td><Strip students={inBranch(p)} name={`Semester ${p.semester}`} highlight={enrollment} onOpen={id => navigate(`/student/${id}`)} /></td>
                  <td className="num strong">{fixed(p.student.sgpa)}</td>
                  <td className="num">{p.student.branchRank} of {inBranch(p).length}</td>
                  <td className="num">{p.student.rank}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

    </div>
  )
}

export default function StudentDetail() {
  const { enrollment } = useParams()
  const { status, results } = useResults()

  if (status === 'loading') return <p className="wrap page-message" role="status">Loading profile…</p>
  if (status === 'error') {
    return (
      <div className="wrap page-message" role="alert">
        <h1>Profile could not be loaded</h1>
        <p>Start the data service with start_dashboard.bat, then reload.</p>
      </div>
    )
  }
  if (!Object.values(results).some(list => list.some(s => s.enrollment === enrollment && s.outcome !== 'none'))) {
    return (
      <div className="wrap page-message" role="alert">
        <h1>No profile for this student</h1>
        <p>{enrollment} has no published result.</p>
        <Link className="back" to="/students">All student profiles</Link>
      </div>
    )
  }
  return <Profile key={enrollment} enrollment={enrollment} results={results} />
}
