import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { failureCauses, fixed, histogram, percent, summarise } from '../lib/analysis'

const rate = (s) => s.graded ? Math.round((s.passed / s.graded) * 100) : 0

function headline(scope, semester, now, before) {
  const subject = scope ? `${scope} pass rate` : 'Pass rate'
  if (!before) return `${percent(now.passed, now.graded)} of ${scope ? `${scope} students` : 'students'} passed semester ${semester}`
  const from = rate(before)
  const to = rate(now)
  if (from === to) return `${subject} held at ${to}% in semester ${semester}`
  return `${subject} ${to < from ? 'fell' : 'rose'} from ${from}% to ${to}% in semester ${semester}`
}

/** Used when only some branches have an earlier semester, so the headline cannot compare. */
function PartialComparison({ students, previous, codes, semester }) {
  const from = rate(summarise(previous))
  const to = rate(summarise(students.filter(s => codes.includes(s.branch))))
  const change = from === to ? `held at ${to}%` : `${to < from ? 'fell' : 'rose'} from ${from}% to ${to}%`
  return <p>In the {codes.length === 1 ? 'branch' : `${codes.length} branches`} that also {codes.length === 1 ? 'has' : 'have'} semester {semester - 1} results, the pass rate {change}.</p>
}

function Explanation({ now, causes }) {
  if (!now.failed) return <p>Nobody failed a subject.</p>
  const opening = `${now.failed} of ${now.graded} students failed at least one subject.`
  const { papers, branches, count, onlyThis } = causes
  if (!papers.length) return <p>{opening} No single paper stands out as the cause.</p>
  const without = percent(now.passed + onlyThis, now.graded)
  if (branches === 1) {
    return <p>{opening} {count} of them failed paper {papers[0].code}, and {onlyThis} failed nothing else. Without that one paper, {without} would have passed.</p>
  }
  return (
    <p>
      {opening} In {papers.length === branches ? 'every branch' : `${papers.length} of ${branches} branches`}, one paper is behind most of the failures.
      {' '}{onlyThis} students failed only their branch’s paper, and without {papers.length === 1 ? 'it' : 'those papers'} {without} would have passed.
    </p>
  )
}

function Figure({ label, value, note }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}{note && <span>{note}</span>}</dd>
    </div>
  )
}

function SpreadTooltip({ active, payload, semester, hasPrevious }) {
  if (!active || !payload?.length) return null
  const bin = payload[0].payload
  return (
    <div className="tooltip">
      <strong>SGPA {bin.from.toFixed(1)} to {bin.from + 0.5 >= 10 ? '10' : (bin.from + 0.49).toFixed(2)}</strong>
      <span>Semester {semester}: {bin.current} students</span>
      {hasPrevious && <span>Semester {semester - 1}: {bin.previous} students</span>}
    </div>
  )
}

export default function Summary({ scope, semester, students, previous: earlier, comparable }) {
  const previous = comparable.complete ? earlier : null
  const now = summarise(students)
  const before = previous && summarise(previous)
  const sgpas = (list) => list.map(s => s.sgpa).filter(v => v != null)
  const bins = histogram(sgpas(students), previous ? sgpas(previous) : [])
    .map(b => ({ ...b, mid: b.from + 0.25 }))
  const first = bins[0]?.from ?? 0
  const versus = (key, digits) => before && `was ${fixed(before[key], digits)} in sem ${semester - 1}`

  return (
    <section className="summary">
      <div className="summary-text">
        <h1>{headline(scope, semester, now, before)}</h1>
        {earlier && !comparable.complete && <PartialComparison students={students} previous={earlier} codes={comparable.codes} semester={semester} />}
        <Explanation now={now} causes={failureCauses(students)} />
        <dl className="figures">
          <Figure label="Passed" value={`${now.passed} of ${now.graded}`} note={now.grace ? `${now.grace} with grace marks` : null} />
          <Figure label="Mean SGPA" value={fixed(now.mean)} note={versus('mean', 2)} />
          <Figure label="SGPA 8 or above" value={now.above8} note={versus('above8', 0)} />
          <Figure label="SGPA below 5" value={now.below5} note={versus('below5', 0)} />
        </dl>
        {now.unpublished > 0 && (
          <p className="fine">
            {now.unpublished} more {now.unpublished === 1 ? 'student has' : 'students have'} no published result and {now.unpublished === 1 ? 'is' : 'are'} left out of every figure.
          </p>
        )}
      </div>

      <figure className="spread">
        <figcaption>
          <h2>How SGPAs are spread</h2>
          {before && (
            <ul className="legend">
              <li><i className="key-bar" />Semester {semester}</li>
              <li><i className="key-line" />Semester {semester - 1}</li>
            </ul>
          )}
        </figcaption>
        <ResponsiveContainer width="100%" height={270}>
          <ComposedChart data={bins} margin={{ top: 22, right: 8, left: 0, bottom: 18 }}>
            <CartesianGrid vertical={false} stroke="var(--rule)" />
            <XAxis
              type="number" dataKey="mid" domain={[first, 10]} ticks={Array.from({ length: 11 - first }, (_, i) => first + i)}
              tick={{ fill: 'var(--ink-2)', fontSize: 13 }} tickLine={false} axisLine={{ stroke: 'var(--axis)' }}
              label={{ value: 'SGPA', position: 'insideBottom', offset: -12, fill: 'var(--ink-2)', fontSize: 13 }}
            />
            <YAxis
              allowDecimals={false} width={34} tick={{ fill: 'var(--ink-2)', fontSize: 13 }} tickLine={false} axisLine={false}
            />
            <Tooltip cursor={{ fill: 'var(--wash)' }} isAnimationActive={false} content={<SpreadTooltip semester={semester} hasPrevious={!!before} />} />
            <Bar dataKey="current" fill="var(--g8)" barSize={20} radius={[3, 3, 0, 0]} isAnimationActive={false} />
            {before && <Line dataKey="previous" type="step" stroke="var(--ink-3)" strokeWidth={2} dot={false} activeDot={false} isAnimationActive={false} />}
            {now.median != null && (
              <ReferenceLine
                x={now.median} stroke="var(--ink-2)" strokeWidth={1.5} strokeDasharray="6 4"
                label={{ value: `Median ${fixed(now.median)}`, position: 'top', fill: 'var(--ink)', fontSize: 13 }}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </figure>
    </section>
  )
}
