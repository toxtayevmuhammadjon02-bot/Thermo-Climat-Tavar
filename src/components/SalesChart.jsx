import { useState } from 'react'
import { t } from '../i18n'
import { num, sum } from '../format'
import { dailySales } from '../data/report'
import { useApp } from '../ui'

function compact(n) {
  if (n >= 1000000) return num(n / 1000000) + ' ' + t('mln')
  if (n >= 1000) return num(n / 1000) + ' ' + t('thousand')
  return num(n)
}
export default function SalesChart() {
  const { db } = useApp()
  const [days, setDays] = useState(14)
  const [hover, setHover] = useState(null)
  const data = dailySales(db, days)
  const peak = Math.max(4, ...data.map((d) => d.total))
  const unit = 10 ** Math.floor(Math.log10(peak / 4))
  const step = (Math.ceil(peak / unit) * unit) / 4
  const points = data.map((d, i) => ({
    x: (i * 600) / (days - 1),
    y: 180 - (d.total / (4 * step)) * 180,
  }))
  let path = 'M0 ' + points[0].y
  for (let i = 1; i < days; i++) {
    const a = points[i - 1],
      b = points[i],
      mid = (a.x + b.x) / 2
    path += ' C' + mid + ' ' + a.y + ' ' + mid + ' ' + b.y + ' ' + b.x + ' ' + b.y
  }
  const date = (d) => d.slice(8) + '.' + d.slice(5, 7)
  const focus = hover !== null ? data[hover] : null
  return (
    <section className="card graph">
      <div className="cardHead">
        <h2>{t('chart')}</h2>
        <select
          value={days}
          aria-label={t('period')}
          onChange={(e) => {
            setDays(Number(e.target.value))
            setHover(null)
          }}
        >
          {[7, 14, 30].map((n) => (
            <option key={n} value={n}>
              {t('days', { n })}
            </option>
          ))}
        </select>
      </div>
      <div className="chartSummary">
        {num(sum(data, (d) => d.total))} <small>{t('som')}</small>
      </div>
      {data.every((day) => day.count === 0) ? (
        <p className="empty">{t('emptyChart')}</p>
      ) : (
        <div
          className="plot"
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            setHover(
              Math.min(days - 1, Math.max(0, Math.round(((e.clientX - r.left) / r.width) * (days - 1))))
            )
          }}
          onPointerLeave={() => setHover(null)}
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="yaxis" style={{ bottom: i * 25 + '%' }}>
              <span>{compact(i * step)}</span>
            </div>
          ))}
          <svg viewBox="0 0 600 180" preserveAspectRatio="none" role="img" aria-label={t('chart')}>
            <defs>
              <linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
                <stop stopColor="#376dff" stopOpacity=".27" />
                <stop offset="1" stopColor="#376dff" stopOpacity=".01" />
              </linearGradient>
            </defs>
            <path d={path + ' L600 180H0Z'} fill="url(#area)" />
            <path
              d={path}
              fill="none"
              stroke="#2d61f5"
              strokeWidth="3"
              vectorEffect="non-scaling-stroke"
              strokeLinecap="round"
            />
          </svg>
          <div className="xaxis">
            {Array.from({ length: 6 }, (_, i) => (
              <span key={i}>{date(data[Math.round(((days - 1) * i) / 5)].date)}</span>
            ))}
          </div>
          {focus && (
            <div className="guide" style={{ left: points[hover].x / 6 + '%' }}>
              <i style={{ top: points[hover].y / 1.8 + '%' }} />
              <span style={{ [hover < days / 2 ? 'left' : 'right']: 8 }}>
                {date(focus.date)}
                <br />
                <b>
                  {num(focus.total)} {t('som')}
                </b>
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
