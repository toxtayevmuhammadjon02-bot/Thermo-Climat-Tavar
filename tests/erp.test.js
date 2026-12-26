import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emptyStore } from '../src/data/initial.js'
import {
  saveProduct,
  savePartner,
  saveExpense,
  price,
  changeStock,
  remove,
} from '../src/data/inventory.js'
import { receive, sell, pay, cancelDoc } from '../src/data/trade.js'
import { report } from '../src/data/report.js'
import { parseBackup } from '../src/data/storage.js'
import { isoDate } from '../src/format.js'
import { makeBarcode, validEan13 } from '../src/barcode.js'

const user = 'admin'
const range = { date_from: isoDate(), date_to: isoDate(), group: 'day' }
function setup() {
  const db = emptyStore()
  const product = saveProduct(
    db,
    {
      article: 'A1',
      name: 'Kran',
      category: 'Armatura',
      currency: 'UZS',
      unit: 'pcs',
      dealer_price: 64000,
      stock: 10,
    },
    user
  )
  const person = { name: 'Test', phone: '', address: '', note: '' }
  const customer = savePartner(db, 'customers', person)
  const supplier = savePartner(db, 'suppliers', person)
  const cart = [{ product, qty: 2, price_type: 'retail' }]
  return { db, product, customer, supplier, cart }
}

test('Diler, ulgurji va chakana narxlar', () => {
  const { product } = setup()
  assert.equal(price(product, 12800).retail_uzs, 100000)
  assert.equal(price(product, 12800).wholesale_uzs, 80000)
  assert.equal(price({ ...product, dealer_price: 5, currency: 'USD' }, 13000).dealer_uzs, 65000)
  assert.ok(validEan13(makeBarcode(177)))
})
test('Qarzga sotish, qarzni qabul qilish, sof foyda', () => {
  const { db, product, customer, cart } = setup()
  sell(db, { cart, customer, discount: 10000, paid: 100000 }, user)
  assert.equal(product.stock, 8)
  assert.equal(customer.balance, 90000)
  pay(db, 'customers', customer.id, { amount: 40000 }, user)
  assert.equal(customer.balance, 50000)
  assert.throws(() => pay(db, 'customers', customer.id, { amount: 50001 }, user))
  saveExpense(db, { amount: 12000, currency: 'UZS', category: 'Yo‘l', spent_on: isoDate() })
  const { totals } = report(db, range)
  assert.equal(totals.revenue, 190000)
  assert.equal(totals.net_profit, 50000)
  assert.equal(totals.cash_in, 140000)
})
test('Sotuv bekor qilinsa, ombor va qarz qaytadi', () => {
  const { db, product, customer, cart } = setup()
  const id = sell(db, { cart, customer, paid: 0 }, user)
  cancelDoc(db, 'sales', id, user)
  assert.equal(customer.balance, 0)
  assert.equal(product.stock, 10)
  assert.equal(report(db, range).totals.sales_count, 0)
  assert.throws(() => cancelDoc(db, 'sales', id, user))
})
test('Valyutadagi kirim va uning bekor qilinishi', () => {
  const { db, product, supplier } = setup()
  const id = receive(
    db,
    { supplier, currency: 'USD', paid: 0, update_dealer: true },
    [{ product, qty: 10, unit_cost: 6 }],
    user
  )
  assert.equal(supplier.balance_usd, 60)
  assert.equal(product.stock, 20)
  assert.equal(product.avg_cost_uzs, 70400)
  assert.equal(product.dealer_price, 76800)
  cancelDoc(db, 'receipts', id, user)
  assert.equal(supplier.balance_usd, 0)
  assert.equal(product.stock, 10)
  assert.equal(product.avg_cost_uzs, 64000)
})
test('Noto‘g‘ri miqdor va to‘lovlarni tekshirish', () => {
  const { db, product, cart } = setup()
  for (const qty of [0, -1, 1.5, 'abc', 11])
    assert.throws(() => sell(db, { cart: [{ ...cart[0], qty }] }, user))
  assert.throws(() => sell(db, { cart: Array(6).fill(cart[0]) }, user))
  assert.throws(() => sell(db, { cart, paid: 0 }, user))
  assert.throws(() => sell(db, { cart, discount: 200001 }, user))
  assert.throws(() => sell(db, { cart, paid: 200001 }, user))
  assert.equal(db.sales.length, 0)
  assert.throws(() => remove(db, 'products', product.id))
  changeStock(db, product.id, { new_stock: '3', note: 'Tekshiruv' }, user)
  assert.equal(db.moves[0].qty, -7)
})
test('Zaxira nusxa', () => {
  const { db } = setup()
  const text = JSON.stringify(db)
  assert.equal(JSON.stringify(parseBackup(text)), text)
  assert.throws(() => parseBackup('{"version":1}'))
})
test('Yangi xarajat qo‘shilgandan keyin zaxirani tiklash', () => {
  const { db } = setup()
  const item = { id: undefined, category: 'Ijara', currency: 'UZS', amount: 110000, spent_on: isoDate() }
  saveExpense(db, item)
  saveExpense(db, item)
  assert.equal(parseBackup(JSON.stringify(db)).expenses.length, 2)
})

test('Yangi omborda namuna yozuvlari yo‘q, barcha hisoblar noldan boshlanadi', () => {
  const db = emptyStore()
  for (const key of [
    'products',
    'customers',
    'suppliers',
    'sales',
    'receipts',
    'expenses',
    'moves',
    'payments',
  ]) {
    assert.deepEqual(db[key], [])
  }
  for (const value of Object.values(report(db, range).totals)) assert.equal(value, 0)
  const first = setup()
  assert.equal(first.product.id, 1)
  assert.equal(first.customer.id, 1)
  assert.equal(first.db.moves[0].kind, 'initial')
  assert.deepEqual(emptyStore(), db)
})

test('Brauzerdagi oldingi demo yozuvlari aralashmaydi, yangi yozuvlar saqlanadi', async (t) => {
  const { readStore, saveStore } = await import('../src/data/storage.js')
  const store = new Map([['thermo-climat-react-v1', '{"products":[{"id":9}]}']])
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, value),
    },
  })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
  assert.deepEqual(readStore(), emptyStore())
  const { db } = setup()
  saveStore(db, 0)
  assert.deepEqual(readStore(), db)
  assert.equal(store.get('thermo-climat-react-v1'), '{"products":[{"id":9}]}')
})
