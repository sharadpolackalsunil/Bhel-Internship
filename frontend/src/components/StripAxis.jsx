import { STRIP_WIDTH, stripX } from '../lib/stripScale'

/** Header cell that labels the SGPA scale above a column of strips. */
export default function StripAxis() {
  return (
    <th scope="col" className="strip-head">
      <span className="sr-only">SGPA spread</span>
      <svg viewBox={`0 0 ${STRIP_WIDTH} 16`} aria-hidden="true">
        {[0, 2, 4, 6, 8, 10].map(v => (
          <text key={v} x={stripX(v)} y={12} textAnchor={v === 0 ? 'start' : v === 10 ? 'end' : 'middle'}>{v === 0 ? 'SGPA 0' : v}</text>
        ))}
      </svg>
    </th>
  )
}
