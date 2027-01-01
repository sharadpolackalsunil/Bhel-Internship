import { CartesianGrid, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts'
import { fixed, mean, signed } from '../lib/analysis'

function MoveTooltip({ active, payload, semester }) {
  if (!active || !payload?.length) return null
  const s = payload[0].payload
  return (
    <div className="tooltip">
      <strong>{s.name}</strong>
      <span>Semester {semester - 1}: {fixed(s.previousSgpa)}</span>
      <span>Semester {semester}: {fixed(s.sgpa)} ({signed(s.change)})</span>
    </div>
  )
}

function MoveList({ title, students, onOpen }) {
  return (
    <div>
      <h3>{title}</h3>
      <ol className="move-list">
        {students.map(s => (
          <li key={s.enrollment}>
            <button type="button" onClick={() => onOpen(s.enrollment)}>
              <span className="move-name">{s.name}</span>
              <span className="move-path">{fixed(s.previousSgpa)} to {fixed(s.sgpa)}</span>
              <span className="num">{signed(s.change)}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}

export default function Movement({ students, semester, onOpen }) {
  const moved = students.filter(s => s.change != null)
  if (!moved.length) return null
  const down = moved.filter(s => s.change < 0).length
  const up = moved.filter(s => s.change > 0).length
  const sorted = [...moved].sort((a, b) => b.change - a.change)
  const low = Math.floor(Math.min(...moved.flatMap(s => [s.sgpa, s.previousSgpa])))
  const ticks = Array.from({ length: 11 - low }, (_, i) => low + i)
  const axis = { type: 'number', domain: [low, 10], ticks, tickLine: false, tick: { fill: 'var(--ink-2)', fontSize: 13 }, axisLine: { stroke: 'var(--axis)' } }
  const openDot = (dot) => onOpen(dot.payload?.enrollment ?? dot.enrollment)

  return (
    <section className="section">
      <div className="section-head">
        <div>
          <h2>Who moved since semester {semester - 1}</h2>
          <p>Of {moved.length} students with both results, {down} scored lower and {up} scored higher. The average change is {signed(mean(moved.map(s => s.change)))}.</p>
        </div>
        <ul className="legend">
          <li><i className="key-dot" />Passed</li>
          <li><i className="key-dot fail" />Failed a subject</li>
        </ul>
      </div>
      <div className="movement">
        <ResponsiveContainer width="100%" height={470}>
          <ScatterChart margin={{ top: 8, right: 12, bottom: 24, left: 8 }}>
            <CartesianGrid stroke="var(--rule)" />
            <XAxis {...axis} dataKey="previousSgpa" label={{ value: `SGPA in semester ${semester - 1}`, position: 'insideBottom', offset: -14, fill: 'var(--ink-2)', fontSize: 13 }} />
            <YAxis {...axis} dataKey="sgpa" width={42} label={{ value: `SGPA in semester ${semester}`, angle: -90, position: 'insideLeft', offset: 2, style: { textAnchor: 'middle' }, fill: 'var(--ink-2)', fontSize: 13 }} />
            <ReferenceLine
              segment={[{ x: low, y: low }, { x: 10, y: 10 }]} stroke="var(--ink-2)" strokeWidth={1.5} strokeDasharray="6 4"
            />
            <Tooltip cursor={false} isAnimationActive={false} content={<MoveTooltip semester={semester} />} />
            <Scatter data={moved.filter(s => s.outcome !== 'fail')} fill="var(--g8)" stroke="#fff" strokeWidth={1} isAnimationActive={false} onClick={openDot} cursor="pointer" />
            <Scatter data={moved.filter(s => s.outcome === 'fail')} fill="var(--fail)" stroke="#fff" strokeWidth={1} isAnimationActive={false} onClick={openDot} cursor="pointer" />
          </ScatterChart>
        </ResponsiveContainer>
        <div className="move-lists">
          <p className="fine">On the dashed line, both semesters are equal. Below it, the student dropped.</p>
          <MoveList title="Biggest rises" students={sorted.slice(0, 6)} onOpen={onOpen} />
          <MoveList title="Biggest drops" students={sorted.slice(-6).reverse()} onOpen={onOpen} />
        </div>
      </div>
    </section>
  )
}
