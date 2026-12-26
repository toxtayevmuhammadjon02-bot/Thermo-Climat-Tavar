import { useState } from 'react'
import {
  ShoppingBag,
  Wallet,
  ChartSpline,
  UsersRound,
  Package,
  ArrowRight,
  Plus,
  CalendarDays,
  Box,
  TriangleAlert,
} from 'lucide-react'
import { t } from '../i18n'
import { num, qty, isoDate, monthStart, sum, dt } from '../format'
import { report, dailySales } from '../data/report'
import { active, lowStock } from '../data/inventory'
import { Modal, Table, useApp } from '../ui'
import { SaleView } from './Sales'
import SalesChart from '../components/SalesChart'
import { FirstSteps, EmptyWarehouse } from '../components/FirstSteps'

function Metric({ icon: Icon, tone, label, value, note, to, money = true }) {
  return (
    <a href={'#/' + to} className={'card metric ' + tone}>
      <span>
        <i>
          <Icon size={18} />
        </i>
        {t(label)}
      </span>
      <strong>
        {num(value)} {money && <small>{t('som')}</small>}
      </strong>
      <small>{note}</small>
    </a>
  )
}
export default function Dashboard() {
  const { admin, db, lang } = useApp()
  const [sale, setSale] = useState(null)
  const today = dailySales(db, 1)[0]
  const month = report(db, { date_from: monthStart(), date_to: isoDate(), group: 'month' }).totals
  const products = active(db.products)
  const low = products.filter(lowStock).sort((a, b) => a.stock / a.min_stock - b.stock / b.min_stock)
  const listed = low.length ? low : products
  const stockLink = low.length ? '#/stock?low' : '#/stock'
  const customers = active(db.customers).filter((c) => c.balance > 0)
  const months = [
    'yanvar',
    'fevral',
    'mart',
    'aprel',
    'may',
    'iyun',
    'iyul',
    'avgust',
    'sentabr',
    'oktabr',
    'noyabr',
    'dekabr',
  ]
  const now = new Date()
  const date =
    lang === 'uz'
      ? now.getDate() + '-' + months[now.getMonth()] + ', ' + now.getFullYear()
      : now.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <>
      <header className="pagehead">
        <div>
          <h1>{t('dashboard')}</h1>
          <div className="today">
            <CalendarDays size={14} />
            {date}
          </div>
        </div>
        <a className="button primary" href="#/newSale">
          <Plus size={18} />
          {t('newSale')}
        </a>
      </header>
      <div className="content">
        <div className="metrics">
          <Metric
            icon={ShoppingBag}
            tone="blue"
            to="sales"
            label="todaySales"
            value={today.total}
            note={t('checks', { n: today.count })}
          />
          <Metric
            icon={Wallet}
            tone="violet"
            to={admin ? 'reports' : 'sales'}
            label="monthSales"
            value={month.revenue}
            note={t('checks', { n: month.sales_count })}
          />
          {admin ? (
            <Metric
              icon={ChartSpline}
              tone="green"
              to="reports"
              label="monthProfit"
              value={month.net_profit}
              note={t('monthSpend') + ' · ' + num(month.expenses) + ' ' + t('som')}
            />
          ) : (
            <Metric
              icon={Package}
              tone="green"
              to="products"
              label="productCount"
              value={products.length}
              money={false}
              note={t('lowOnly') + ' · ' + low.length}
            />
          )}
          <Metric
            icon={UsersRound}
            tone="orange"
            to="customers"
            label="custDebt"
            value={sum(customers, (c) => c.balance)}
            note={t('debtCount', { n: customers.length })}
          />
        </div>
        <div className="insights">
          {db.sales.length === 0 ? <FirstSteps hasProducts={products.length > 0} /> : <SalesChart />}
          {products.length === 0 ? (
            <EmptyWarehouse />
          ) : (
            <section className="card stockCard">
              <div className="cardHead">
                <h2>
                  {t(low.length ? 'lowOnly' : 'stock')} <em>{listed.length}</em>
                </h2>
                <a href={stockLink}>
                  {t('view')} <ArrowRight size={15} />
                </a>
              </div>
              <div className={low.length ? 'lowItems' : 'lowItems normal'}>
                {listed.slice(0, 4).map((p) => (
                  <a key={p.id} href={stockLink}>
                    <i>{p.stock ? <Box size={18} /> : <TriangleAlert size={18} />}</i>
                    <span>
                      <b>{p.name}</b>
                      <small>
                        {p.article} · {t('min')} {qty(p.min_stock)}
                      </small>
                    </span>
                    <strong>
                      {qty(p.stock)} {t('u_' + p.unit).toLowerCase()}
                    </strong>
                  </a>
                ))}
              </div>
              <a className="stockValue" href="#/stock">
                {admin ? t('warehouse') : t('productCount')}
                <b>
                  {admin
                    ? num(
                        sum(products, (p) => p.stock * p.avg_cost_uzs),
                        0
                      ) +
                      ' ' +
                      t('som')
                    : products.length}
                </b>
              </a>
            </section>
          )}
        </div>
        <section className="card recent">
          <div className="cardHead">
            <h2>{t('recent')}</h2>
            <a href="#/sales">
              {t('allSales')}
              <ArrowRight size={15} />
            </a>
          </div>
          <Table
            rows={db.sales.slice(0, 6)}
            onRow={(s) => setSale(s.id)}
            cols={[
              {
                title: t('cart'),
                render: (s) => <button className="link">#{String(s.id).padStart(4, '0')}</button>,
              },
              { title: t('customer'), render: (s) => <b>{s.customer || t('walkIn')}</b> },
              { title: t('date'), render: (s) => dt(s.created_at) },
              { title: t('method'), render: (s) => t(s.method) },
              {
                title: t('status'),
                render: (s) => {
                  const key =
                    s.status === 'cancelled'
                      ? 'cancelled'
                      : s.total === s.paid
                        ? 'done'
                        : s.paid
                          ? 'unpaid'
                          : 'debt'
                  return (
                    <span
                      className={
                        'badge ' + (key === 'done' ? 'good' : key === 'cancelled' ? 'bad' : 'warn')
                      }
                    >
                      {t(key)}
                    </span>
                  )
                },
              },
              {
                title: t('sum'),
                num: true,
                render: (s) => (
                  <b>
                    {num(s.total)} {t('som')}
                  </b>
                ),
              },
            ]}
          />
        </section>
        {sale && (
          <Modal wide title={t('sale') + ' №' + sale} onClose={() => setSale(null)}>
            <SaleView id={sale} onClose={() => setSale(null)} />
          </Modal>
        )}
      </div>
    </>
  )
}
