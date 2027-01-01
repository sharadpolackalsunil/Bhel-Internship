// Turns raw result rows into the figures the results page shows.

export const BRANCHES = [
  { code: 'AI_DS', label: 'AI & DS', name: 'AI & Data Science' },
  { code: 'AI_ML', label: 'AI & ML', name: 'AI & Machine Learning' },
  { code: 'AI', label: 'AI', name: 'Artificial Intelligence' },
  { code: 'CSBS', label: 'CSBS', name: 'CS & Business Systems' },
  { code: 'ET', label: 'ET', name: 'Electronics & Telecom' },
  { code: 'EC', label: 'EC', name: 'Electronics Engineering' },
  { code: 'CE', label: 'Civil', name: 'Civil Engineering' },
  { code: 'CSD', label: 'CSD', name: 'Computer Science & Design' },
  { code: 'CSE', label: 'CS', name: 'Computer Science & Engineering' },
]
export const branchName = (code) => BRANCHES.find(b => b.code === code)?.name ?? code

// Grade points as the portal uses them: credit-weighted, they reproduce every published SGPA.
const GRADE_POINTS = { AAA: 10, AA: 9, A: 8, 'B+': 7, B: 6, C: 5, D: 4, FL: 0, IL: 0 }
export const GRADE_SCALE = ['AAA', 'AA', 'A', 'B+', 'B', 'C', 'D']

const plainGrade = (grade) => grade.replace('#', '') // "#" marks grace
export const gradePoints = (grade) => GRADE_POINTS[plainGrade(grade)] ?? null
export const isFail = (grade) => ['FL', 'IL'].includes(plainGrade(grade))
/** Colour class of a grade: g10 ... g4, fail, or none for pass-only subjects. */
export const gradeClass = (grade) => {
  if (isFail(grade)) return 'fail'
  const points = gradePoints(grade)
  return points == null ? 'none' : `g${points}`
}

export const mean = (values) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : null
export const quantile = (values, q) => {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const pos = (sorted.length - 1) * q
  const low = Math.floor(pos)
  return sorted[low] + (sorted[Math.ceil(pos)] - sorted[low]) * (pos - low)
}
export const median = (values) => quantile(values, 0.5)

export const fixed = (value, digits = 2) => value == null ? '–' : value.toFixed(digits)
export const signed = (value, digits = 2) => {
  if (value == null) return '–'
  const text = Math.abs(value).toFixed(digits)
  if (Number(text) === 0) return text
  return (value > 0 ? '+' : '−') + text
}
export const percent = (part, whole) => whole ? `${Math.round((part / whole) * 100)}%` : '–'

export const titleCase = (name) => name.toLowerCase()
  .replace(/(^|[\s.'(-])([a-z])/g, (_, a, b) => a + b.toUpperCase())
  .replace(/\bAi\b/g, 'AI')
  .replace(/\bAnd\b/g, 'and')

const addRanks = (students, key) => {
  const sorted = [...students].sort((a, b) => b.sgpa - a.sgpa)
  sorted.forEach((s, i) => {
    s[key] = i > 0 && sorted[i - 1].sgpa === s.sgpa ? sorted[i - 1][key] : i + 1
  })
}

/** Clean one semester's rows. Students without a published result get outcome "none". */
export function prepareSemester(rows) {
  const students = rows.map(r => {
    const status = (r.result_status || '').toUpperCase()
    let outcome = 'pass'
    if (r.sgpa == null || status === 'NOT_FOUND') outcome = 'none'
    else if (status.startsWith('FAIL')) outcome = 'fail'
    return {
      enrollment: r.enrollment,
      name: outcome === 'none' ? '' : titleCase(r.name),
      branch: r.branch_code,
      sgpa: outcome === 'none' ? null : r.sgpa,
      outcome,
      grace: status.includes('GRACE'),
      failed: outcome === 'fail'
        ? [...status.matchAll(/([A-Z0-9]+)\(([TP])\)/g)].map(m => ({ code: m[1], type: m[2] }))
        : [],
      subjects: r.subjects || [],
    }
  })
  const graded = students.filter(s => s.outcome !== 'none')
  addRanks(graded, 'rank')
  BRANCHES.forEach(b => addRanks(graded.filter(s => s.branch === b.code), 'branchRank'))
  return students
}

/** Attach each student's SGPA in the semester before, and the change since. */
export function withPrevious(students, previous) {
  if (!previous) return students
  const before = new Map(previous.map(s => [s.enrollment, s]))
  return students.map(s => {
    const old = before.get(s.enrollment)
    return {
      ...s,
      name: s.name || old?.name || '',
      previousSgpa: old?.sgpa ?? null,
      change: s.sgpa != null && old?.sgpa != null ? s.sgpa - old.sgpa : null,
    }
  })
}

/**
 * Branches in `current` that also have results in `previous`. Comparing semesters is only
 * fair over these: a branch scraped for one semester would shift the totals by itself.
 */
export function comparableBranches(current, previous) {
  const graded = (list, code) => list.some(s => s.branch === code && s.outcome !== 'none')
  const present = BRANCHES.filter(b => graded(current, b.code))
  const shared = previous ? present.filter(b => graded(previous, b.code)) : []
  return { codes: shared.map(b => b.code), complete: shared.length > 0 && shared.length === present.length }
}

export function summarise(students) {
  const graded = students.filter(s => s.outcome !== 'none')
  const sgpas = graded.map(s => s.sgpa)
  const failed = graded.filter(s => s.outcome === 'fail')
  return {
    graded: graded.length,
    unpublished: students.length - graded.length,
    passed: graded.length - failed.length,
    failed: failed.length,
    grace: graded.filter(s => s.grace).length,
    mean: mean(sgpas),
    median: median(sgpas),
    highest: sgpas.length ? Math.max(...sgpas) : null,
    lowest: sgpas.length ? Math.min(...sgpas) : null,
    above8: sgpas.filter(v => v >= 8).length,
    below5: sgpas.filter(v => v < 5).length,
  }
}

/** The paper behind most of the failures in one branch, if there is one. */
function dominantPaper(students) {
  const failed = students.filter(s => s.outcome === 'fail')
  const counts = new Map()
  failed.forEach(s => new Set(s.failed.map(f => f.code)).forEach(code => counts.set(code, (counts.get(code) || 0) + 1)))
  const [top] = [...counts].sort((a, b) => b[1] - a[1])
  if (!top || top[1] < 5 || top[1] < failed.length / 2) return null
  const [code, count] = top
  return { code, count, onlyThis: failed.filter(s => s.failed.every(f => f.code === code)).length }
}

/** Each branch sets its own papers, so the main cause of failures is looked for branch by branch. */
export function failureCauses(students) {
  const branches = BRANCHES
    .map(b => students.filter(s => s.branch === b.code))
    .filter(list => list.some(s => s.outcome === 'fail'))
  const papers = branches.map(dominantPaper).filter(Boolean)
  const total = (key) => papers.reduce((sum, p) => sum + p[key], 0)
  return { branches: branches.length, papers, count: total('count'), onlyThis: total('onlyThis') }
}

// Codes such as NEC00072 or SIP30021 are picked individually, so each family shares one row
const choiceFamily = (code) => /^[A-Z]{3}/.exec(code)?.[0] ?? null
export const inSubjectRow = (code, key) => code === key || choiceFamily(code) === key

/** One register row per subject: theory first, then practicals, then individually chosen subjects. */
export function subjectRows(students) {
  const rows = new Map()
  students.forEach(s => s.subjects.forEach(subject => {
    const family = choiceFamily(subject.code)
    const key = family ?? subject.code
    if (!rows.has(key)) rows.set(key, { key, family: family != null, type: subject.type, grades: [] })
    rows.get(key).grades.push(subject)
  }))
  return [...rows.values()]
    .map(({ grades, ...row }) => {
      const scored = grades.filter(g => g.credits > 0 && gradePoints(g.grade) != null)
      return {
        ...row,
        taken: grades.length,
        average: mean(scored.map(g => gradePoints(g.grade))),
        failed: grades.filter(g => isFail(g.grade)).length,
      }
    })
    .sort((a, b) => a.family - b.family || b.type.localeCompare(a.type) || a.key.localeCompare(b.key))
}

export const findSubject = (student, key) =>
  student.subjects.find(s => inSubjectRow(s.code, key))

/** Average grade points over every credited grade of one type ("T" or "P"). */
export function averageByType(students, type) {
  return mean(students.flatMap(s => s.subjects)
    .filter(s => s.type === type && s.credits > 0 && gradePoints(s.grade) != null)
    .map(s => gradePoints(s.grade)))
}

/** Counts per half SGPA point, for one or two semesters on the same bins. */
export function histogram(current, previous = []) {
  const all = [...current, ...previous]
  if (!all.length) return []
  const start = Math.floor(Math.min(...all))
  const index = (v) => Math.min(Math.floor((v - start) * 2), (10 - start) * 2 - 1)
  const bins = Array.from({ length: (10 - start) * 2 }, (_, i) => ({ from: start + i / 2, current: 0, previous: 0 }))
  current.forEach(v => { bins[index(v)].current += 1 })
  previous.forEach(v => { bins[index(v)].previous += 1 })
  return bins
}

/** Average grade points of the whole branch in each subject. */
export function branchAverages(students, branch) {
  const grades = new Map()
  students.filter(s => s.branch === branch).forEach(s => s.subjects.forEach(u => {
    const points = gradePoints(u.grade)
    if (u.credits > 0 && points != null) grades.set(u.code, [...(grades.get(u.code) || []), points])
  }))
  return new Map([...grades].map(([code, values]) => [code, mean(values)]))
}

export function outcomeText(s) {
  if (s.outcome === 'fail') return `Failed ${s.failed.length} ${s.failed.length === 1 ? 'subject' : 'subjects'}`
  return s.grace ? 'Passed with grace marks' : 'Passed'
}

export const ordinal = (n) => {
  const tens = n % 100
  const suffix = tens >= 11 && tens <= 13 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'
  return `${n}${suffix}`
}
