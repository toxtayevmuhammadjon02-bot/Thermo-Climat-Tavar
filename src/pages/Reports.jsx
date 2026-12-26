import { useState } from 'react'
import { report } from '../data/report'
import { useApp, Page, Table, Kpi } from '../ui'
import { useExcel } from '../excel'
import { num, qty, monthStart, isoDate } from '../format'
import { t } from '../i18n'

export default function Reports() {
  const [f, setF] = useState({ group: 'day', date_from: monthStart(), date_to: isoDate() })
  const valid = f.date_from <= f.date_to
  const { db } = useApp()
  const { download } = useExcel()
  const data = valid ? report(db, f) : null
  const group = (g) =>
    setF({
      group: g,
      date_to: isoDate(),
      date_from: g === 'day' ? monthStart() : isoDate().slice(0, 5) + '01-01',
    })
  const date = (k, label) => (
    <label className="check">
      {label}
      <input
        type="date"
        name={k}
        value={f[k]}
        onChange={(e) => e.target.value && setF({ ...f, [k]: e.target.value })}
      />
    </label>
  )
  const money = (key, label) => ({ title: label, num: true, render: (r) => num(r[key]) })
  return (
    <Page
      title={t('reports')}
      actions={
        <button disabled={!valid} onClick={() => download('reports', f)}>
          {t('export')}
        </button>
      }
    >
      <div className="filters">
        <div className="seg">
          <button className={f.group === 'day' ? 'on' : ''} onClick={() => group('day')}>
            {t('daily')}
          </button>
          <button className={f.group === 'month' ? 'on' : ''} onClick={() => group('month')}>
            {t('monthly')}
          </button>
        </div>
        {date('date_from', t('from'))}
        {date('date_to', t('to'))}
        {!valid && <span className="err">{t('invalid')}</span>}
      </div>
      {data && (
        <>
          <div className="kpis">
            <Kpi
              label={t('revenue')}
              value={num(data.totals.revenue)}
              sub={t('checks', { n: data.totals.sales_count })}
            />
            <Kpi
              label={t('gross')}
              value={num(data.totals.gross_profit)}
              sub={`${t('cost')}: ${num(data.totals.cost)}`}
            />
            <Kpi label={t('expenses')} value={num(data.totals.expenses)} sub={t('som')} />
            <Kpi
              label={t('net')}
              value={num(data.totals.net_profit)}
              sub={t('som')}
              tone={Number(data.totals.net_profit) < 0 ? 'bad' : 'good'}
            />
            <Kpi label={t('cashIn')} value={num(data.totals.cash_in)} sub={t('som')} />
          </div>
          <Table
            rows={data.rows}
            cols={[
              { title: t('period'), key: 'period' },
              { title: t('salesCount'), num: true, render: (r) => r.sales_count },
              money('revenue', t('revenue')),
              money('discount', t('discount')),
              money('cost', t('cost')),
              money('gross_profit', t('gross')),
              money('expenses', t('expenses')),
              money('net_profit', t('net')),
              money('cash_in', t('cashIn')),
            ]}
          />
          <h2>{t('top')}</h2>
          <Table
            rows={data.top.map((r) => ({ ...r, id: r.article }))}
            cols={[
              { title: t('article'), key: 'article' },
              { title: t('name'), key: 'name' },
              { title: t('qty'), num: true, render: (r) => `${qty(r.qty)} ${t('u_' + r.unit)}` },
              money('revenue', t('revenue')),
            ]}
          />
        </>
      )}
    </Page>
  )
}
