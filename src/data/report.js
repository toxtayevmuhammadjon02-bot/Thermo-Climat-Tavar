import { inDates, round, sum, daysAgo } from '../format.js'

export function report(db, range) {
  const periods = {},
    products = {}
  const rowFor = (date) => {
    const period = date.slice(0, range.group === 'month' ? 7 : 10)
    return (periods[period] ??= {
      period,
      sales_count: 0,
      revenue: 0,
      discount: 0,
      cost: 0,
      expenses: 0,
      cash_in: 0,
    })
  }
  for (const sale of inDates(db.sales, range)) {
    if (sale.status !== 'done') continue
    const row = rowFor(sale.created_at)
    row.sales_count++
    row.revenue += sale.total
    row.discount += sale.discount
    row.cash_in += sale.paid
    for (const item of sale.items) {
      row.cost += item.cost_uzs * item.qty
      const product = (products[item.product_id] ??= {
        name: item.name,
        article: item.article,
        unit: item.unit,
        qty: 0,
        revenue: 0,
      })
      product.qty += item.qty
      product.revenue += item.total
    }
  }
  for (const e of inDates(db.expenses, range)) rowFor(e.spent_on).expenses += e.amount_uzs
  for (const p of inDates(db.payments, range)) if (p.customer_id) rowFor(p.created_at).cash_in += p.paid
  const rows = Object.values(periods).sort((a, b) => b.period.localeCompare(a.period))
  for (const row of rows) {
    row.cost = round(row.cost)
    row.gross_profit = round(row.revenue - row.cost)
    row.net_profit = round(row.gross_profit - row.expenses)
  }
  const totals = {}
  for (const key of [
    'sales_count',
    'revenue',
    'discount',
    'cost',
    'expenses',
    'cash_in',
    'gross_profit',
    'net_profit',
  ])
    totals[key] = sum(rows, (r) => r[key])
  const top = Object.values(products)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 20)
  return { rows, totals, top }
}
export function dailySales(db, n) {
  const days = Array.from({ length: n }, (_, i) => ({ date: daysAgo(n - 1 - i), total: 0, count: 0 }))
  const dates = new Map(days.map((d) => [d.date, d]))
  for (const sale of db.sales) {
    const day = dates.get(sale.created_at.slice(0, 10))
    if (day && sale.status === 'done') {
      day.total += sale.total
      day.count++
    }
  }
  return days
}
