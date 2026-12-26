import { emptyStore } from './initial.js'
import { fail } from './inventory.js'

const key = 'thermo-climat-local-v1'
export const readStore = () => JSON.parse(localStorage.getItem(key)) || emptyStore()

// Faqat muvaffaqiyatli amalni saqlaymiz. Xatoda oldingi qoldiqlar o‘zgarmaydi.
export function saveStore(next, revision) {
  const old = JSON.parse(localStorage.getItem(key))
  if ((old?.revision || 0) !== revision) fail('stale')
  next.revision = revision + 1
  try {
    localStorage.setItem(key, JSON.stringify(next))
  } catch {
    fail('storageFull')
  }
}

export function parseBackup(text) {
  let db
  try {
    db = JSON.parse(text)
  } catch {
    fail('badBackup')
  }
  if (db?.version !== 1 || !(db.rate > 0) || !Number.isFinite(db.rate)) fail('badBackup')
  for (const key of [
    'products',
    'sales',
    'receipts',
    'payments',
    'customers',
    'suppliers',
    'expenses',
    'moves',
  ]) {
    const rows = db[key]
    if (
      !Array.isArray(rows) ||
      rows.some((r) => !Number.isInteger(r?.id)) ||
      new Set(rows.map((r) => r.id)).size !== rows.length
    )
      fail('badBackup')
  }
  for (const p of db.products) {
    if (
      ![p.article, p.name, p.unit, p.barcode, p.category].every((k) => typeof k === 'string') ||
      ![p.stock, p.min_stock, p.dealer_price, p.avg_cost_uzs].every((n) => Number.isFinite(n) && n >= 0)
    )
      fail('badBackup')
  }
  for (const p of [...db.customers, ...db.suppliers]) {
    if (typeof p.name !== 'string' || ![p.balance, p.balance_usd, p.balance_uzs].every(Number.isFinite))
      fail('badBackup')
  }
  for (const r of [...db.sales, ...db.receipts, ...db.moves, ...db.payments]) {
    if (!Number.isFinite(Date.parse(r.created_at))) fail('badBackup')
  }
  for (const doc of [...db.sales, ...db.receipts]) {
    if (
      !Array.isArray(doc.items) ||
      !Number.isFinite(doc.total) ||
      !Number.isFinite(doc.paid) ||
      doc.items.some((l) => !Number.isFinite(l?.qty) || !db.products.some((p) => p.id === l.product_id))
    )
      fail('badBackup')
  }
  for (const e of db.expenses)
    if (!Number.isFinite(e.amount_uzs) || !Number.isFinite(Date.parse(e.spent_on))) fail('badBackup')
  return db
}
