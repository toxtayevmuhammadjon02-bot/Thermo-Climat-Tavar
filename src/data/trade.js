import { round, sum } from '../format.js'
import { find, number, quantity, now, nextId, move, price, fail } from './inventory.js'

export function quote(db, cart) {
  const need = {}
  const lines = cart.map(({ product, qty, price_type }, i) => {
    const p = find(db.products, product.id)
    if (p.archived) fail('not_found')
    const count = quantity(p, qty)
    if (!count) fail('invalid')
    need[p.id] = round((need[p.id] || 0) + count, 3)
    if (need[p.id] > p.stock) fail('no_stock', p)
    const unitPrice = price(p, db.rate)[price_type + '_uzs']
    if (!unitPrice) fail('no_price', p)
    return {
      id: i + 1,
      product_id: p.id,
      name: p.name,
      article: p.article,
      unit: p.unit,
      qty: count,
      price_type,
      price: unitPrice,
      cost_uzs: p.avg_cost_uzs,
      total: round(unitPrice * count),
    }
  })
  return { lines, subtotal: sum(lines, (l) => l.total) }
}
function paidAmount(value, total, partner, warning) {
  const paid = value === '' || value == null ? total : number(value)
  if (paid > total) fail('paid_over_total')
  if (paid < total && !partner) fail(warning)
  return paid
}
function updateDebt(partner, currency, difference, customer = false) {
  const key = customer ? 'balance' : currency === 'USD' ? 'balance_usd' : 'balance_uzs'
  partner[key] = round(partner[key] + difference)
  if (partner[key]) partner.archived = false
}
export function sell(db, form, username, created_at = now()) {
  if (!form.cart.length) fail('invalid')
  const { lines, subtotal } = quote(db, form.cart)
  const discount = number(form.discount || 0)
  if (discount > subtotal) fail('discount_over')
  const total = round(subtotal - discount)
  const customer = form.customer && find(db.customers, form.customer.id)
  if (customer?.archived) fail('not_found')
  const paid = paidAmount(form.paid, total, customer, 'customer_required')
  const id = nextId(db.sales)
  db.sales.unshift({
    id,
    username,
    created_at,
    customer_id: customer?.id,
    customer: customer?.name,
    items: lines,
    method: form.method,
    discount,
    total,
    paid,
    status: 'done',
    note: form.note,
    currency: 'UZS',
    kind: 'sale',
  })
  for (const line of lines)
    move(db, find(db.products, line.product_id), -line.qty, 'sale', username, id, '', created_at)
  if (customer) updateDebt(customer, 'UZS', total - paid, true)
  return id
}
function addCost(p, qty, cost) {
  p.avg_cost_uzs = round((p.stock * p.avg_cost_uzs + qty * cost) / (p.stock + qty), 4)
}
export function receive(db, form, lines, username, created_at = now()) {
  if (!lines.length) fail('invalid')
  const { currency, note } = form
  const rate = currency === 'USD' ? db.rate : 1
  const supplier = form.supplier && find(db.suppliers, form.supplier.id)
  if (supplier?.archived) fail('not_found')
  const items = lines.map((l, i) => {
    const p = find(db.products, l.product.id)
    const qty = quantity(p, l.qty)
    const cost = number(l.unit_cost, 4)
    if (!qty || p.archived) fail('invalid')
    return {
      id: i + 1,
      product_id: p.id,
      name: p.name,
      article: p.article,
      unit: p.unit,
      qty,
      unit_cost: cost,
      cost_uzs: cost * rate,
      total: round(qty * cost),
    }
  })
  const total = sum(items, (i) => i.total)
  const paid = paidAmount(form.paid, total, supplier, 'supplier_required')
  const id = nextId(db.receipts)
  db.receipts.unshift({
    id,
    username,
    created_at,
    supplier_id: supplier?.id,
    supplier: supplier?.name,
    items,
    total,
    currency,
    usd_rate: db.rate,
    paid,
    note,
    status: 'done',
    kind: 'receipt',
  })
  for (const line of items) {
    const p = find(db.products, line.product_id)
    addCost(p, line.qty, line.cost_uzs)
    if (form.update_dealer && line.unit_cost)
      p.dealer_price = round(line.cost_uzs / (p.currency === 'USD' ? db.rate : 1), 4)
    move(db, p, line.qty, 'receipt', username, id, '', created_at)
  }
  if (supplier) updateDebt(supplier, currency, total - paid)
  return id
}
export function cancelDoc(db, kind, id, username) {
  const doc = find(db[kind], id)
  const sale = kind === 'sales'
  if (doc.status !== 'done') fail('already_cancelled')
  for (const item of doc.items) {
    const p = find(db.products, item.product_id)
    if (sale) {
      addCost(p, item.qty, item.cost_uzs)
      p.archived = false
    } else {
      const rest = round(p.stock - item.qty, 3)
      if (rest < 0) fail('cancel_no_stock', p)
      const value = p.stock * p.avg_cost_uzs - item.qty * item.cost_uzs
      if (rest > 0 && value >= 0) p.avg_cost_uzs = round(value / rest, 4)
    }
    move(db, p, sale ? item.qty : -item.qty, sale ? 'sale_cancel' : 'receipt_cancel', username, id)
  }
  const partnerId = sale ? doc.customer_id : doc.supplier_id
  if (partnerId)
    updateDebt(
      find(sale ? db.customers : db.suppliers, partnerId),
      doc.currency,
      doc.paid - doc.total,
      sale
    )
  doc.status = 'cancelled'
}
export function pay(db, kind, id, form, username) {
  const row = find(db[kind], id)
  const customer = kind === 'customers'
  const currency = customer ? 'UZS' : form.currency
  const amount = number(form.amount)
  if (!amount || row.archived) fail('invalid')
  if (amount > (customer ? row.balance : currency === 'USD' ? row.balance_usd : row.balance_uzs))
    fail('pay_over_debt')
  updateDebt(row, currency, -amount, customer)
  db.payments.unshift({
    id: nextId(db.payments),
    kind: 'payment',
    status: 'done',
    created_at: now(),
    username,
    [customer ? 'customer_id' : 'supplier_id']: id,
    paid: amount,
    total: amount,
    currency,
    method: form.method,
    note: form.note,
  })
}
