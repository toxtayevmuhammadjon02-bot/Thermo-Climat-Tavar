import { searchProducts } from './data/inventory'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { num, qty } from './format'
import { t } from './i18n'

export const App = createContext(null)
export const useApp = () => useContext(App)

/** Amal bajarilayotganda tugma bloklanadi (ikki marta bosishdan himoya). */
export function useAction() {
  const { toast } = useApp()
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const run = async (fn, ok) => {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    try {
      await fn()
      if (ok) toast(ok)
    } catch (e) {
      toast(e.message, true)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  return [busy, run]
}

export function Page({ title, actions, children }) {
  return (
    <>
      <header className="pagehead">
        <h1>{title}</h1>
        <div className="actions">{actions}</div>
      </header>
      <div className="content">{children}</div>
    </>
  )
}

export function Table({ cols, rows, onRow, rowClass, foot }) {
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            {cols.map((c, i) => (
              <th key={i} className={c.num ? 'num' : ''}>
                {c.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows == null ? (
            <tr>
              <td colSpan={cols.length} className="empty">
                {t('loading')}
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={cols.length} className="empty">
                {t('noData')}
              </td>
            </tr>
          ) : (
            rows.map((r, i) => (
              <tr
                key={r.id ?? r.name ?? r.period ?? i}
                className={(onRow ? 'click ' : '') + (rowClass?.(r) ?? '')}
                onClick={onRow && (() => onRow(r))}
              >
                {cols.map((c, j) => (
                  <td key={j} className={c.num ? 'num' : c.tight ? 'tight' : ''}>
                    {c.render ? c.render(r, i) : r[c.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
        {foot}
      </table>
    </div>
  )
}

export function Pager({ page, setPage, total, size = 50 }) {
  const pages = Math.max(1, Math.ceil((total ?? 0) / size))
  useEffect(() => {
    if (total != null && page > pages) setPage(pages)
  }, [total, page])
  return (
    <div className="pager">
      <span>
        {t('total')}: <b>{total ?? '…'}</b>
      </span>
      <span className="grow" />
      <button disabled={page <= 1} onClick={() => setPage(1)}>
        «
      </button>
      <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
        ‹
      </button>
      <span>
        {t('page')} {page} / {pages}
      </span>
      <button disabled={page >= pages} onClick={() => setPage(page + 1)}>
        ›
      </button>
      <button disabled={page >= pages} onClick={() => setPage(pages)}>
        »
      </button>
    </div>
  )
}

export function Modal({ title, onClose, wide, children }) {
  const self = useRef()
  useEffect(() => {
    const esc = (e) =>
      e.key === 'Escape' && [...document.querySelectorAll('.modal')].at(-1) === self.current && onClose()
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  })
  // portal: oyna <label> ichida qolib, bosishlar boshqa tugmaga o'tib ketmasin
  return createPortal(
    <div className="overlay">
      <div ref={self} className={'modal' + (wide ? ' wide' : '')} role="dialog" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <button className="x" onClick={onClose} aria-label={t('close')}>
            ×
          </button>
        </header>
        <div className="body">{children}</div>
      </div>
    </div>,
    document.body
  )
}

export function Form({ onSubmit, onCancel, submit = t('save'), children }) {
  const [busy, run] = useAction()
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        run(onSubmit)
      }}
    >
      {children}
      <div className="formfoot">
        <button type="button" onClick={onCancel}>
          {t('cancel')}
        </button>
        <button className="primary" disabled={busy}>
          {submit}
        </button>
      </div>
    </form>
  )
}

export const Field = ({ label, children, span, as: Tag = 'label' }) => (
  <Tag className={'field' + (span ? ' span' : '')}>
    <span>{label}</span>
    {children}
  </Tag>
)
export const Kpi = ({ label, value, sub, tone }) => (
  <div className={'kpi ' + (tone ?? '')}>
    <span>{label}</span>
    <b>{value}</b>
    <small>{sub}</small>
  </div>
)

export function ProductPicker({ onPick, inStock, autoFocus, priceType = 'retail' }) {
  const { toast, db } = useApp()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const [open, setOpen] = useState(false)
  const input = useRef()
  const matches = searchProducts(db, { q, inStock })
  const items = matches.slice(0, 12)
  const pick = (p) => {
    onPick(p)
    setQ('')
    setSel(0)
    input.current.focus()
    setOpen(false)
  }
  function enter() {
    const code = q.trim().toLowerCase()
    const p = matches.find((p) => p.barcode === code || p.article.toLowerCase() === code) || items[sel]
    if (p && (open || q)) pick(p)
    else if (!p) toast(t('not_found'), true)
    else setOpen(true)
  }
  return (
    <div className="picker">
      <input
        ref={input}
        autoFocus={autoFocus}
        value={q}
        placeholder={t('findProduct')}
        onChange={(e) => {
          setQ(e.target.value)
          setSel(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            enter()
          }
          if (e.key === 'ArrowDown' && items.length) {
            e.preventDefault()
            setSel((s) => Math.min(s + 1, items.length - 1))
          }
          if (e.key === 'ArrowUp') {
            e.preventDefault()
            setSel((s) => Math.max(s - 1, 0))
          }
          if (e.key === 'Escape') {
            setQ('')
            setOpen(false)
          }
        }}
      />
      {open && (q || !inStock) && (
        <ul>
          {!items.length && <li>{t('not_found')}</li>}
          {items.map((p, i) => (
            <li
              key={p.id}
              className={i === sel ? 'sel' : ''}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(p)}
            >
              <span>
                <b>{p.name}</b>
                <small>
                  {p.article}
                  {p.barcode && ' · ' + p.barcode}
                </small>
              </span>
              <span className="num">
                <b>{num(p[priceType + '_uzs'])}</b>
                <small>
                  {qty(p.stock)} {t('u_' + p.unit)}
                </small>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
