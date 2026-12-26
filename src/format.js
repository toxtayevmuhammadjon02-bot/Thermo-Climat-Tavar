export const num = (v, d = 2) =>
  v == null || v === ''
    ? '—'
    : Number(v).toLocaleString('ru-RU', { maximumFractionDigits: d }).replace(',', '.')
export const qty = (v) => num(v, 3)
export const dt = (v) => new Date(v).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })
export const isoDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const monthStart = () => isoDate().slice(0, 8) + '01'
export const dec = (s) => String(s).replace(/\s/g, '').replace(',', '.')
export function daysAgo(days) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return isoDate(date)
}
export const round = (n, digits = 2) => +n.toFixed(digits)
export const sum = (rows, get) => round(rows.reduce((s, r) => s + get(r), 0))
export const inDates = (rows, { date_from, date_to }) =>
  rows.filter((r) => {
    const date = r.spent_on || r.created_at.slice(0, 10)
    return date >= date_from && date <= date_to
  })
export function paginate(rows, page, size = 50) {
  return { items: rows.slice((page - 1) * size, page * size), total: rows.length }
}
export function saveFile(name, blob) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}
