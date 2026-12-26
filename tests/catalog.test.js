import { test } from 'node:test'
import assert from 'node:assert/strict'
import ExcelJS from 'exceljs'
import JSZip from 'jszip'
import { emptyStore } from '../src/data/initial.js'
import { prepareProducts, importProducts } from '../src/data/catalog.js'

const catalog = ['Номер товара', 'Наименование товара', 'Цена за единицу']
const template = [
  'Artikul',
  'Shtrix-kod',
  'Nomi',
  'Kategoriya',
  'O‘lchov',
  'Valyuta',
  'Diler narxi',
  'Minimal qoldiq',
  'Boshlang‘ich qoldiq',
]
async function xlsx(rows, name = 'test.xlsx') {
  const wb = new ExcelJS.Workbook()
  wb.addWorksheet('Katalog').addRows(rows)
  return new File([await wb.xlsx.writeBuffer()], name)
}
async function run(db, file, priceType = 'dealer', withStock = false) {
  const batch = await prepareProducts(file, db)
  return importProducts(
    (change) => {
      const copy = structuredClone(db)
      change(copy)
      Object.assign(db, copy)
    },
    batch,
    'admin',
    { priceType, withStock }
  )
}

test('Nomi bir xil, artikuli har xil mahsulotlar alohida saqlanadi', async () => {
  const db = emptyStore()
  const f = await xlsx([catalog, ['A-1.', 'Quvur', '4,17 USD'], ['A-2.', 'Quvur', "1'587,50 USD"]])
  assert.equal((await run(db, f)).created, 2)
  assert.equal((await run(db, f)).updated, 2)
  assert.equal(db.products.length, 2)
  assert.deepEqual(
    db.products.map((p) => [p.article, p.barcode, p.name, p.currency, p.dealer_price, p.stock]),
    [
      ['A-2.', '', 'Quvur', 'USD', 1587.5, 0],
      ['A-1.', '', 'Quvur', 'USD', 4.17, 0],
    ]
  )
})
test('Bir xil shtrix-kod yoki artikul bo‘lsa, jadval qisman yozilmaydi', async () => {
  const db = emptyStore()
  const result = await run(db, await xlsx([template, ['x', '00012', 'A'], ['y', '00012', 'B']]))
  assert.equal(result.errors[0].field, 'barcode')
  assert.equal(result.errors[0].row, 3)
  assert.equal(result.created, 0)
  const dup = await run(db, await xlsx([catalog, ['a', 'A', '1 USD'], ['A', 'B', '2 USD']]))
  assert.equal(dup.errors[0].field, 'duplicate')
  assert.equal(db.products.length, 0)
})
test('Ustunlar joyi, narx turi va omborga yozish ixtiyoriy', async () => {
  const f = await xlsx([
    [catalog[2], catalog[1], 'Количество', catalog[0]],
    ['10,00 USD', 'A', 5, '001'],
  ])
  const db = emptyStore()
  await run(db, f, 'retail')
  assert.equal(db.products[0].dealer_price, 6.4)
  assert.equal(db.products[0].stock, 0)
  const db2 = emptyStore()
  await run(db2, f, 'wholesale', true)
  await run(db2, f, 'wholesale', true)
  assert.equal(db2.products[0].dealer_price, 8)
  assert.equal(db2.products[0].stock, 5)
  assert.equal(db2.moves.length, 1)
})
test('Katalogda narx berilmasa mavjud narx, shtrix-kod va qoldiq saqlanadi', async () => {
  const db = emptyStore()
  await run(db, await xlsx([template, ['01', '0001', 'A', 'Test', 'Metr', 'UZS', 6000, 3, 5.5]]))
  await run(db, await xlsx([catalog, ['01', 'B', ''], ['02', 'C', '']]))
  const item = db.products.find((p) => p.article === '01')
  assert.deepEqual(
    [item.barcode, item.unit, item.name, item.dealer_price, item.currency, item.stock, item.min_stock],
    ['0001', 'm', 'B', 6000, 'UZS', 5.5, 3]
  )
  assert.equal(db.products.find((p) => p.article === '02').dealer_price, 0)
})
test('Boshqa turdagi jadval va buzilgan narx qabul qilinmaydi', async () => {
  const db = emptyStore()
  await assert.rejects(
    run(
      db,
      await xlsx([
        ['ID', 'Номер'],
        [7, 9],
      ])
    ),
    { code: 'catalogHeader' }
  )
  const bad = await run(db, await xlsx([catalog, ['A', 'B', '12,3,4 USD']]))
  assert.equal(bad.errors[0].field, 'catalog_price')
  assert.equal(db.products.length, 0)
})
test('ZIP ichidagi kataloglarni tekshiradi va Mac tizim fayllarini o‘tkazib yuboradi', async () => {
  const z = new JSZip()
  for (const id of ['A', 'B']) {
    z.file(
      'katalog/' + id + '.xlsx',
      await (await xlsx([catalog, [id, 'Bir xil nom', '20 USD']])).arrayBuffer()
    )
  }
  z.file('__MACOSX/._A.xlsx', 'ignore')
  const db = emptyStore()
  const result = await run(db, new File([await z.generateAsync({ type: 'uint8array' })], 'katalog.zip'))
  assert.equal(result.created, 2)
  assert.deepEqual(db.products.map((p) => p.category).sort(), ['A', 'B'])
})
