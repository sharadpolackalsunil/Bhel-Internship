import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import BranchTable from '../components/BranchTable'
import MarkSheet from '../components/MarkSheet'
import Movement from '../components/Movement'
import Register from '../components/Register'
import Segmented from '../components/Segmented'
import StudentTable from '../components/StudentTable'
import Summary from '../components/Summary'
import { BRANCHES, comparableBranches, withPrevious } from '../lib/analysis'
import { useResults } from '../lib/useResults'

export default function Dashboard() {
  const { status, semesters, results, retry } = useResults()
  const [params, setParams] = useSearchParams()
  const [openStudent, setOpenStudent] = useState(null)
  const [failedIn, setFailedIn] = useState(null)

  if (status === 'loading') return <p className="wrap page-message" role="status">Loading results…</p>
  if (status === 'error') {
    return (
      <div className="wrap page-message" role="alert">
        <h1>Results could not be loaded</h1>
        <p>The data service is not answering. Start it with start_dashboard.bat, then try again.</p>
        <button type="button" className="button" onClick={retry}>Try again</button>
      </div>
    )
  }

  const available = semesters.filter(s => s.available).map(s => s.semester)
  if (!available.length) {
    return (
      <div className="wrap page-message">
        <h1>No results yet</h1>
        <p>Run the result scraper and export the data, then reload this page.</p>
      </div>
    )
  }

  const wanted = Number(params.get('sem'))
  const semester = available.includes(wanted) ? wanted : Math.max(...available)
  const hasResults = (code) => results[semester].some(s => s.branch === code && s.outcome !== 'none')
  const wantedBranch = params.get('branch')
  const branch = BRANCHES.some(b => b.code === wantedBranch) && hasResults(wantedBranch) ? wantedBranch : 'all'
  const change = (key, value) => {
    setFailedIn(null)
    setParams(current => { current.set(key, value); return current }, { replace: true })
  }

  const inScope = (list) => branch === 'all' ? list : list.filter(s => s.branch === branch)
  const previousAll = results[semester - 1]
  const everyone = withPrevious(results[semester], previousAll)
  const students = inScope(everyone)
  const comparable = comparableBranches(students, previousAll)
  const hasPrevious = comparable.codes.length > 0
  const previous = hasPrevious ? previousAll.filter(s => comparable.codes.includes(s.branch)) : null

  const showFailed = (subject) => {
    setFailedIn(subject)
    document.getElementById('students')?.scrollIntoView()
  }

  return (
    <>
      <div className="filters">
        <div className="wrap filters-row">
          <Segmented
            label="Semester" value={semester} onChange={v => change('sem', v)}
            options={semesters.map(s => ({ value: s.semester, label: `Sem ${s.semester}`, disabled: !s.available, title: s.available ? undefined : 'Results not available yet' }))}
          />
          <Segmented
            label="Branch" value={branch} onChange={v => change('branch', v)}
            options={[{ value: 'all', label: 'All branches' }, ...BRANCHES.map(b => ({ value: b.code, label: b.label, disabled: !hasResults(b.code), title: hasResults(b.code) ? b.name : `${b.name}: no semester ${semester} results` }))]}
          />
        </div>
      </div>
      <div className="wrap">
        <Summary scope={branch === 'all' ? null : BRANCHES.find(b => b.code === branch).name} semester={semester} students={students} previous={previous} comparable={comparable} />
        <Register students={students} branch={branch} onOpen={setOpenStudent} onShowFailed={showFailed} />
        <BranchTable students={everyone} previous={previousAll} semester={semester} branch={branch} onOpen={setOpenStudent} />
        {hasPrevious && <Movement students={students} semester={semester} onOpen={setOpenStudent} />}
        <StudentTable
          students={students} semester={semester} hasPrevious={hasPrevious} branch={branch}
          failedIn={failedIn} onClearFailedIn={() => setFailedIn(null)} onOpen={setOpenStudent}
        />
      </div>
      {openStudent && <MarkSheet key={openStudent} enrollment={openStudent} results={results} onClose={() => setOpenStudent(null)} />}
    </>
  )
}
