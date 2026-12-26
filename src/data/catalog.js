import { fail, number, saveProduct } from './inventory.js'
import { round } from '../format.js'

// Ustunning o‘rniga emas, birinchi qatordagi sarlavhasiga qaraymiz.
const aliases = {
  article: ['artikul', 'артикул', 'номер товара'],
  name: ['nomi', 'наименование', 'наименование товара'],
  barcode: ['shtrix-kod', 'штрих-код'],
  category: ['kategoriya', 'категория'],
  unit: ['o‘lchov', 'ед. изм.'],
  currency: ['valyuta', 'валюта'],
  dealer: ['diler narxi', 'дилерская цена'],
  min: ['minimal qoldiq', 'мин. остаток'],
  stock: ['boshlang‘ich qoldiq', 'начальный остаток'],
  price: ['цена за единицу'],
  quantity: ['количество'],
}
const units = {
  pcs: ['pcs', 'dona', 'шт', 'штука'],
  m: ['m', 'metr', 'метр', 'м'],
  set: ['set', 'komplekt', 'комплект', 'компл'],
  box: ['box', 'quti', 'коробка'],
  kg: ['kg', 'kilogramm', 'кг', 'килограмм'],
}
const normalize = (value) => value.toLowerCase().trim().replace(/[’ʻ']/g, '‘').replace(/\s+/g, ' ')
const key = (article) => article.toLowerCase()

function readSheet(sheet, file, rows) {
  if (!sheet || sheet.rowCount < 2) fail('catalogFile', { file })
  if (sheet.rowCount > 10001) fail('file_too_big')
  const columns = {}
  sheet.getRow(1).eachCell((cell, i) => {
    const label = normalize(cell.text)
    const field = Object.keys(aliases).find((k) => aliases[k].includes(label))
    if (!field) return
    if (columns[field]) fail('catalogHeader', { file })
    columns[field] = i
  })
  if (!columns.article || !columns.name || !!columns.price === !!columns.dealer)
    fail('catalogHeader', { file })
  const catalog = !!columns.price
  const start = rows.length
  sheet.eachRow((row, i) => {
    if (i === 1) return
    const cells = Object.fromEntries(
      Object.entries(columns).map(([k, col]) => [k, row.getCell(col).text.trim()])
    )
    if (!Object.values(cells).some(Boolean)) return
    if (rows.length >= 10000) fail('file_too_big')
    rows.push({ file, row: i, catalog, cells })
  })
  if (rows.length === start) fail('catalogFile', { file })
}

// Excel faylining ilk varag‘ini yoki ZIP ichidagi har bir .xlsx faylni o‘qiymiz.
export async function prepareProducts(file, db) {
  const { default: ExcelJS } = await import('exceljs')
  const rows = []
  let count = 0,
    size = 0
  async function read(name, bytes) {
    size += bytes.byteLength
    if (bytes.byteLength > 5000000 || size > 20000000) fail('file_too_big')
    const book = new ExcelJS.Workbook()
    try {
      await book.xlsx.load(bytes)
    } catch {
      fail('catalogFile', { file: name })
    }
    readSheet(book.worksheets[0], name, rows)
    count++
  }

  if (/\.zip$/i.test(file.name)) {
    if (file.size > 20000000) fail('file_too_big')
    const { default: JSZip } = await import('jszip')
    let archive
    try {
      archive = await JSZip.loadAsync(await file.arrayBuffer())
    } catch {
      fail('catalogFile', { file: file.name })
    }
    const entries = Object.values(archive.files).filter(
      (e) => !e.dir && /\.xlsx$/i.test(e.name) && !/(^|\/)(?:__MACOSX\/|\.|~\$)/i.test(e.name)
    )
    if (!entries.length) fail('catalogFile', { file: file.name })
    if (entries.length > 100) fail('file_too_big')
    for (const entry of entries) {
      if (entry._data?.uncompressedSize > 5000000) fail('file_too_big')
      let bytes
      try {
        bytes = await entry.async('uint8array')
      } catch {
        fail('catalogFile', { file: entry.name })
      }
      await read(entry.name, bytes)
    }
  } else {
    if (file.size > 5000000) fail('file_too_big')
    await read(file.name, await file.arrayBuffer())
  }
  const existing = new Set(db.products.map((p) => key(p.article)))
  const catalog = rows.filter((r) => r.catalog)
  return {
    rows,
    count,
    updated: rows.filter((r) => existing.has(key(r.cells.article))).length,
    sample: catalog[0]?.cells,
    missing: catalog.filter((r) => !r.cells.price),
    withQty: catalog.filter((r) => r.cells.quantity).length,
  }
}

function catalogPrice(cells, priceType) {
  // Katalogda mingliklar apostrof, kasrlar vergul bilan ajratiladi.
  const match = cells.price.match(/^(\d{1,3}(?:['’\s]\d{3})+|\d+)([.,]\d{1,4})?\s*(USD|UZS)?$/i)
  if (!match) fail('catalog_price')
  const amount = number(match[1].replace(/['’\s]/g, '') + (match[2] || ''), 4)
  const currency = (match[3] || cells.currency || '').toUpperCase()
  if (
    !['USD', 'UZS'].includes(currency) ||
    (cells.currency && currency !== cells.currency.toUpperCase())
  )
    fail('currency')
  const factor = { dealer: 1, wholesale: 0.8, retail: 0.64 }[priceType]
  if (!factor) fail('catalog_price')
  return { currency, dealer_price: round(amount * factor, 4) }
}

function saveRow(db, item, user, options) {
  const { catalog, file, cells: c } = item
  if (!c.article) fail('article')
  const p = db.products.find((p) => key(p.article) === key(c.article))
  if (!c.name && (!p || catalog)) fail('name')
  const unit = c.unit
    ? Object.keys(units).find((k) => units[k].includes(c.unit.toLowerCase()))
    : p?.unit || 'pcs'
  if (!unit) fail('unit')
  const currency = c.currency?.toUpperCase() || p?.currency || (catalog ? 'USD' : 'UZS')
  if (!['UZS', 'USD'].includes(currency)) fail('currency')
  const prices =
    catalog && c.price
      ? catalogPrice(c, options.priceType)
      : { currency, dealer_price: c.dealer || p?.dealer_price || 0 }
  const brand = file
    .split('/')
    .pop()
    .replace(/\.xlsx$/i, '')
  // Eski import B ustunidagi nomni shtrix-kodga, C dagi narx/miqdorni nomga yozgan.
  const oldMapping = catalog && p?.barcode === c.name && p.name === (c.quantity ?? c.price)
  saveProduct(
    db,
    {
      id: p?.id,
      article: c.article,
      name: c.name || p?.name,
      barcode: c.barcode || (oldMapping ? '' : p?.barcode) || '',
      unit,
      category: c.category || p?.category || (catalog ? brand : ''),
      ...prices,
      min_stock: c.min || p?.min_stock || 0,
      stock: catalog ? (options.withStock && c.quantity) || 0 : c.stock || 0,
    },
    user
  )
  return !!p
}

// commit() nusxada ishlaydi. Xato bo‘lsa, qisman yozilgan mahsulotlar saqlanmaydi.
export function importProducts(commit, batch, user, options = {}) {
  const errors = []
  const seen = new Map()
  let created = 0,
    updated = 0
  try {
    commit((copy) => {
      for (const item of batch.rows) {
        const { file, row, cells } = item
        const id = key(cells.article)
        try {
          if (id && seen.has(id)) fail('duplicate')
          seen.set(id, file + ' · ' + row)
          if (saveRow(copy, item, user, options)) updated++
          else created++
        } catch (e) {
          if (!e.code) throw e
          const field = ['unit', 'currency', 'name', 'article', 'duplicate', 'catalog_price'].includes(
            e.code
          )
            ? e.code
            : e.code === 'barcode_taken'
              ? 'barcode'
              : 'number'
          const detail = field === 'duplicate' ? seen.get(id) : field === 'barcode' ? cells.barcode : ''
          errors.push({ file, row, field, article: cells.article, detail })
        }
      }
      if (errors.length) fail('bad_file')
    })
  } catch (e) {
    if (!errors.length || e.code !== 'bad_file') throw e
    return { created: 0, updated: 0, error_count: errors.length, errors: errors.slice(0, 30) }
  }
  return { created, updated, error_count: 0, errors: [] }
}
