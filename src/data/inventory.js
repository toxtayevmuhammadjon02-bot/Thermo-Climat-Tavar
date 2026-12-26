import { t } from '../i18n.js'
import { dec, round, isoDate } from '../format.js'

export function fail(key, params) {
  throw Object.assign(new Error(t(key, params)), { code: key })
}

export const now = () => isoDate() + 'T' + new Date().toTimeString().slice(0, 8)
export const nextId = (rows) => rows.reduce((n, r) => Math.max(n, r.id), 0) + 1
export const active = (rows) => rows.filter((r) => !r.archived)
export function find(rows, id) {
  const row = rows.find((r) => r.id === id)
  if (!row) fail('not_found')
  return row
}
export function number(value, digits = 2) {
  const text = dec(value)
  const n = Number(text)
  if (!/^\d+(\.\d*)?$/.test(text) || !Number.isFinite(n) || n > 1e13 || n !== round(n, digits))
    fail('invalid')
  return n
}
export function quantity(p, value) {
  const n = number(value, 3)
  if (!['m', 'kg'].includes(p.unit) && !Number.isInteger(n)) fail('qty_integer', p)
  return n
}
export function price(p, rate) {
  const base = p.dealer_price * (p.currency === 'USD' ? rate : 1)
  return {
    ...p,
    dealer_uzs: base,
    wholesale_uzs: round(base / 0.8, 4),
    retail_uzs: round(base / 0.64, 4),
  }
}
export const lowStock = (p) => p.min_stock > 0 && p.stock <= p.min_stock
export function searchProducts(db, { q = '', category, low, inStock } = {}) {
  const words = q.toLowerCase().trim().split(/\s+/)
  return active(db.products)
    .filter((p) => {
      const text = [p.name, p.article, p.barcode, p.category].join(' ').toLowerCase()
      return (
        words.every((w) => text.includes(w)) &&
        (!category || p.category === category) &&
        (!low || lowStock(p)) &&
        (!inStock || p.stock > 0)
      )
    })
    .map((p) => price(p, db.rate))
}

// Har bir kirim yoki sotuv qoldiq va tarixni birga o‘zgartiradi.
export function move(db, p, qty, kind, username, ref_id = null, note = '', created_at = now()) {
  p.stock = round(p.stock + qty, 3)
  if (p.stock < 0) fail('no_stock', p)
  db.moves.unshift({
    id: db.moves.length + 1,
    product_id: p.id,
    kind,
    qty,
    balance: p.stock,
    username,
    ref_id,
    note,
    created_at,
  })
}
export function saveProduct(db, form, username) {
  const { id, unit, currency } = form
  const name = form.name.trim(),
    article = form.article.trim(),
    barcode = form.barcode?.trim() || ''
  if (
    !name ||
    !article ||
    !['pcs', 'm', 'kg', 'box', 'set'].includes(unit) ||
    !['UZS', 'USD'].includes(currency)
  )
    fail('invalid')
  const other = db.products.find((p) => p.id !== id && p.article.toLowerCase() === article.toLowerCase())
  if (other) fail(other.archived ? 'article_archived' : 'article_taken', other)
  const sameCode = barcode && db.products.find((p) => p.id !== id && p.barcode === barcode)
  if (sameCode) fail('barcode_taken', sameCode)
  const p = id ? find(db.products, id) : { id: nextId(db.products), stock: 0 }
  quantity({ name, unit }, p.stock)
  Object.assign(p, {
    name,
    article,
    barcode,
    unit,
    currency,
    category: form.category.trim(),
    dealer_price: number(form.dealer_price, 4),
    min_stock: quantity({ name, unit }, form.min_stock || 0),
    archived: false,
  })
  if (!id) {
    db.products.unshift(p)
    p.avg_cost_uzs = price(p, db.rate).dealer_uzs
    const stock = quantity(p, form.stock || 0)
    if (stock) move(db, p, stock, 'initial', username)
  }
  return p
}
export function changeStock(db, id, form, username) {
  const p = find(db.products, id)
  const diff = round(quantity(p, form.new_stock) - p.stock, 3)
  if (!form.note.trim() || !diff) fail('invalid')
  if (!p.stock) p.avg_cost_uzs = price(p, db.rate).dealer_uzs
  move(db, p, diff, 'adjust', username, null, form.note)
}
export function remove(db, kind, id) {
  const p = find(db[kind], id)
  if (p.stock) fail('delete_has_stock')
  if (p.balance || p.balance_uzs || p.balance_usd) fail('delete_has_debt')
  p.archived = true
}

export function savePartner(db, kind, form) {
  if (!form.name.trim()) fail('invalid')
  const row = form.id
    ? find(db[kind], form.id)
    : { id: nextId(db[kind]), balance: 0, balance_uzs: 0, balance_usd: 0 }
  Object.assign(row, {
    name: form.name.trim(),
    phone: form.phone.trim(),
    address: form.address.trim(),
    note: form.note.trim(),
  })
  if (!form.id) db[kind].unshift(row)
  return row
}
export function saveExpense(db, form) {
  const amount = number(form.amount)
  if (!amount || !form.category.trim() || !form.spent_on) fail('invalid')
  const row = form.id ? find(db.expenses, form.id) : { id: nextId(db.expenses) }
  const rate = form.currency === 'USD' ? (form.id && row.currency === 'USD' ? row.rate : db.rate) : 1
  Object.assign(row, form, { id: row.id, amount, rate, amount_uzs: round(amount * rate) })
  if (!form.id) db.expenses.unshift(row)
  db.expenses.sort((a, b) => b.spent_on.localeCompare(a.spent_on))
}
