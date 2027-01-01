import { useState } from 'react'
import { fixed, quantile } from '../lib/analysis'
import { STRIP_WIDTH as WIDTH, stripX as x } from '../lib/stripScale'

const MIN_HEIGHT = 64
const STEP = 6

/** Stack students with near-equal SGPA around the centre line, in a strip tall enough for the tallest stack. */
function place(students) {
  const stacks = new Map()
  const placed = [...students].sort((a, b) => a.sgpa - b.sgpa).map(s => {
    const key = Math.round(s.sgpa * 10)
    const n = stacks.get(key) || 0
    stacks.set(key, n + 1)
    return { ...s, cx: x(key / 10), offset: (n % 2 ? 1 : -1) * Math.ceil(n / 2) * STEP }
  })
  const reach = Math.max(...placed.map(d => Math.abs(d.offset)))
  const height = Math.max(MIN_HEIGHT, 2 * (reach + STEP))
  return { height, dots: placed.map(d => ({ ...d, cy: height / 2 + d.offset })) }
}

/** One dot per student. With `highlight`, that student stands out and the rest fade back. */
export default function Strip({ students, name, highlight, onOpen }) {
  const [hover, setHover] = useState(null)
  const sgpas = students.map(s => s.sgpa)
  const middle = quantile(sgpas, 0.5)
  const { height, dots } = place(students)
  const marked = highlight && dots.find(d => d.enrollment === highlight)
  const nearest = (event) => {
    const box = event.currentTarget.getBoundingClientRect()
    const px = ((event.clientX - box.left) / box.width) * WIDTH
    const py = ((event.clientY - box.top) / box.height) * height
    const best = dots.reduce((a, b) => Math.hypot(a.cx - px, a.cy - py) <= Math.hypot(b.cx - px, b.cy - py) ? a : b)
    return Math.hypot(best.cx - px, best.cy - py) < 14 ? best : null
  }
  return (
    <div className="strip">
      <svg
        viewBox={`0 0 ${WIDTH} ${height}`} role="img" aria-label={`${name}: SGPAs from ${fixed(Math.min(...sgpas))} to ${fixed(Math.max(...sgpas))}, median ${fixed(middle)}`}
        onPointerMove={e => setHover(nearest(e))} onPointerLeave={() => setHover(null)}
        onClick={e => { const hit = nearest(e); if (hit) onOpen(hit.enrollment) }}
        style={{ cursor: hover ? 'pointer' : 'default' }}
      >
        <rect className="strip-band" x={x(quantile(sgpas, 0.25))} width={x(quantile(sgpas, 0.75)) - x(quantile(sgpas, 0.25))} y={0} height={height} />
        {dots.map(d => <circle key={d.enrollment} className={highlight ? 'dot context' : d.outcome === 'fail' ? 'dot fail' : 'dot'} cx={d.cx} cy={d.cy} r={2.7} />)}
        <line className="strip-median" x1={x(middle)} x2={x(middle)} y1={0} y2={height} />
        {marked && <circle className={marked.outcome === 'fail' ? 'dot marked fail' : 'dot marked'} cx={marked.cx} cy={marked.cy} r={6} />}
        {hover && <circle className="dot-hover" cx={hover.cx} cy={hover.cy} r={5} />}
      </svg>
      {hover && (
        <div className={`tooltip floating ${hover.cx > WIDTH * 0.6 ? 'to-left' : ''}`} style={{ left: `${(hover.cx / WIDTH) * 100}%`, top: 0 }}>
          <strong>{hover.name}</strong>
          <span>SGPA {fixed(hover.sgpa)}{hover.outcome === 'fail' ? `, failed ${hover.failed.length}` : ''}</span>
        </div>
      )}
    </div>
  )
}
