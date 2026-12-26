import { useApp } from './ui'
import { t } from './i18n'
import { saveFile, inDates, isoDate, dt } from './format'
import { active, searchProducts, savePartner, fail } from './data/inventory'
import { report } from './data/report'

function table(db, kind, range, template, admin) {
  const keys = {
    products: 'article barcode name category unit currency dealer minStock initial',
    stock:
      'article barcode name category unit balanceQty minStock wholesale retail' +
      (admin ? ' dealer cost stockValue' : ''),
    customers: 'name phone address note' + (template ? '' : ' debt'),
    suppliers: 'name phone address note' + (template ? '' : ' ourDebt ourDebt'),
    sales:
      'cart date status seller customer article name qty unit priceType price sum discount total paid method',
    receipts:
      'receipt date status user supplier article name qty unit currency unitCost sum rateShort total paid',
    expenses: 'date category currency amount sum note',
    reports: 'period salesCount revenue discount cost gross expenses net cashIn',
  }
  const header = keys[kind].split(' ').map((k) => t(k))
  if (kind === 'suppliers' && !template) {
    header[4] += ' UZS'
    header[5] += ' USD'
  }
  const rows = [header]
  if (template) return rows
  if (kind === 'products' || kind === 'stock') {
    for (const p of searchProducts(db)) {
      const row = [p.article, p.barcode, p.name, p.category, t('u_' + p.unit)]
      if (kind === 'products') row.push(p.currency, p.dealer_price, p.min_stock, p.stock)
      else {
        row.push(p.stock, p.min_stock, p.wholesale_uzs, p.retail_uzs)
        if (admin) row.push(p.dealer_uzs, p.avg_cost_uzs, p.stock * p.avg_cost_uzs)
      }
      rows.push(row)
    }
  } else if (kind === 'customers' || kind === 'suppliers') {
    for (const p of active(db[kind]))
      rows.push([
        p.name,
        p.phone,
        p.address,
        p.note,
        ...(kind === 'customers' ? [p.balance] : [p.balance_uzs, p.balance_usd]),
      ])
  } else if (kind === 'reports') {
    for (const r of report(db, range).rows)
      rows.push([
        r.period,
        r.sales_count,
        r.revenue,
        r.discount,
        r.cost,
        r.gross_profit,
        r.expenses,
        r.net_profit,
        r.cash_in,
      ])
  } else if (kind === 'expenses') {
    for (const e of inDates(db.expenses, range))
      rows.push([e.spent_on, e.category, e.currency, e.amount, e.amount_uzs, e.note])
  } else {
    for (const doc of inDates(db[kind], range)) {
      doc.items.forEach((l, i) => {
        const row = [
          doc.id,
          dt(doc.created_at),
          t(doc.status),
          doc.username,
          doc.customer || doc.supplier || '',
          l.article,
          l.name,
          l.qty,
          t('u_' + l.unit),
        ]
        if (kind === 'sales')
          row.push(
            t(l.price_type),
            l.price,
            l.total,
            ...(i ? [] : [doc.discount, doc.total, doc.paid, t(doc.method)])
          )
        else
          row.push(doc.currency, l.unit_cost, l.total, doc.usd_rate, ...(i ? [] : [doc.total, doc.paid]))
        rows.push(row)
      })
    }
  }
  return rows
}

async function workbook() {
  const { default: ExcelJS } = await import('exceljs')
  return new ExcelJS.Workbook()
}
export function useExcel() {
  const { db, admin, commit, toast } = useApp()
  async function download(kind, range, template = false) {
    try {
      const book = await workbook()
      const sheet = book.addWorksheet(t(kind), { views: [{ state: 'frozen', ySplit: 1 }] })
      sheet.addRows(table(db, kind, range, template, admin))
      sheet.getRow(1).height = 25
      sheet.getRow(1).eachCell((c) => {
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF224ABD' } }
        c.font = { bold: true, color: { argb: 'FFFFFFFF' } }
      })
      sheet.columns.forEach((c) => {
        c.width = 22
      })
      saveFile(
        kind + '-' + (template ? 'namuna' : isoDate()) + '.xlsx',
        new Blob([await book.xlsx.writeBuffer()], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        })
      )
    } catch (e) {
      toast(t('bad_file'), true)
    }
  }

  async function importExcel(kind, file) {
    if (!['customers', 'suppliers'].includes(kind)) fail('bad_file')
    if (file.size > 5000000) fail('file_too_big')
    const book = await workbook()
    try {
      await book.xlsx.load(await file.arrayBuffer())
    } catch {
      fail('bad_file')
    }
    const sheet = book.worksheets[0]
    if (!sheet || sheet.rowCount < 2) fail('bad_file')
    if (sheet.rowCount > 10001) fail('file_too_big')
    let created = 0,
      updated = 0
    const errors = []
    // Bitta qator xato bo‘lsa, fayldagi boshqa qatorlar ham saqlanmaydi.
    try {
      commit((copy) => {
        sheet.eachRow((row, index) => {
          if (index === 1) return
          const cells = Array.from({ length: 9 }, (_, i) => row.getCell(i + 1).text.trim())
          if (!cells.some(Boolean)) return
          try {
            const [name, phone, address, note] = cells
            if (!name) fail('name')
            const p = active(copy[kind]).find((p) => (phone ? p.phone === phone : p.name === name))
            savePartner(copy, kind, {
              id: p?.id,
              name,
              phone: phone || p?.phone || '',
              address: address || p?.address || '',
              note: note || p?.note || '',
            })
            if (p) updated++
            else created++
          } catch (e) {
            errors.push({ row: index, field: e.code === 'name' ? 'name' : 'number' })
          }
        })
        if (errors.length) fail('bad_file')
        if (!created && !updated) fail('bad_file')
      })
    } catch (e) {
      if (!errors.length) throw e
    }
    return { created, updated, error_count: errors.length, errors: errors.slice(0, 30) }
  }
  return { download, importExcel }
}
