import { Plus, ShoppingBasket } from 'lucide-react'
import { useState } from 'react'
import { quote as getQuote, sell as saveSale } from '../data/trade'
import { searchProducts } from '../data/inventory'
import { num, qty, dec } from '../format'
import { t } from '../i18n'
import { Page, ProductPicker, Field, Modal, useApp, useAction } from '../ui'
import { PartnerSelect } from './partnerShared'
import { SaleView } from './Sales'

export const emptyCart = () => ({
  cart: [],
  customer: null,
  discount: '',
  paid: '',
  method: 'cash',
  note: '',
  priceType: 'retail',
})

export default function NewSale() {
  const { toast, user, db, commit, draft: s, setDraft: setS } = useApp()
  const [last, setLast] = useState(null)
  const [show, setShow] = useState(false)
  const [busy, run] = useAction()
  const set = (patch) => setS((x) => ({ ...x, ...patch }))
  let quote, error
  try {
    if (s.cart.length) quote = getQuote(db, s.cart)
  } catch (e) {
    error = e.message
  }
  const ready = !!quote
  const add = (p) => {
    setLast(null)
    setS((x) => {
      const i = x.cart.findIndex((l) => l.product.id === p.id && l.price_type === x.priceType)
      const cart =
        i >= 0
          ? x.cart.map((l, j) =>
              j === i ? { ...l, qty: String(+(Number(dec(l.qty)) + 1).toFixed(3)) } : l
            )
          : [...x.cart, { product: p, qty: '1', price_type: x.priceType }]
      return { ...x, cart }
    })
  }
  const line = (i, patch) => set({ cart: s.cart.map((l, j) => (j === i ? { ...l, ...patch } : l)) })

  const discount = Number(dec(s.discount || '0')) || 0
  const total = ready ? Math.round((Number(quote.subtotal) - discount) * 100) / 100 : null
  if (total < 0) error = t('discount_over')
  const debt = ready && s.paid !== '' ? Math.max(0, total - Number(dec(s.paid))) : 0

  const sell = () =>
    run(() => {
      const id = commit((copy) => saveSale(copy, s, user.username))
      setS(emptyCart())
      setLast(id)
      toast(t('sold', { id }))
    })
  return (
    <Page
      title={t('newSale')}
      actions={
        <>
          {last && (
            <button onClick={() => setShow(true)}>
              {t('printCheck')} №{last}
            </button>
          )}
          <button
            disabled={!s.cart.length}
            onClick={() => {
              setS(emptyCart())
            }}
          >
            {t('clear')}
          </button>
        </>
      }
    >
      <div className="pos">
        <section className="card">
          <div className="filters">
            <ProductPicker autoFocus inStock onPick={add} priceType={s.priceType} />
            <select
              name="priceType"
              aria-label={t('priceType')}
              value={s.priceType}
              onChange={(e) => set({ priceType: e.target.value })}
            >
              <option value="retail">{t('retail')}</option>
              <option value="wholesale">{t('wholesale')}</option>
            </select>
          </div>
          <p className="hint">{t('scanHint')}</p>
          {s.cart.length === 0 && (
            <div className="quick">
              <h2>
                <ShoppingBasket size={18} /> {t('quick')}
              </h2>
              <div>
                {searchProducts(db, { inStock: true })
                  .slice(0, 12)
                  .map((p) => (
                    <button key={p.id} onClick={() => add(p)}>
                      <small>
                        {p.article} <Plus size={16} />
                      </small>
                      <b>{p.name}</b>
                      <span>
                        {num(p[s.priceType + '_uzs'])} {t('som')}
                      </span>
                    </button>
                  ))}
              </div>
              {!db.products.some((p) => !p.archived && p.stock > 0) && <p>{t('noStockYet')}</p>}
            </div>
          )}
          {s.cart.length > 0 && (
            <div className="tablewrap">
              <table>
                <thead>
                  <tr>
                    <th>{t('name')}</th>
                    <th>{t('qty')}</th>
                    <th>{t('priceType')}</th>
                    <th className="num">{t('price')}</th>
                    <th className="num">{t('sum')}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {s.cart.map((l, i) => (
                    <tr key={l.product.id + l.price_type + i}>
                      <td>
                        <b>{l.product.name}</b>
                        <small className="sub">
                          {l.product.article} · {t('balanceQty')}: {qty(l.product.stock)}
                        </small>
                      </td>
                      <td className="tight">
                        <input
                          name="qty"
                          className="qty"
                          inputMode="decimal"
                          value={l.qty}
                          onChange={(e) => line(i, { qty: e.target.value })}
                        />{' '}
                        {t('u_' + l.product.unit)}
                      </td>
                      <td className="tight">
                        <select
                          name="lineType"
                          value={l.price_type}
                          onChange={(e) => line(i, { price_type: e.target.value })}
                        >
                          <option value="retail">{t('retail')}</option>
                          <option value="wholesale">{t('wholesale')}</option>
                        </select>
                      </td>
                      <td className="num">{ready ? num(quote.lines[i].price) : '…'}</td>
                      <td className="num">{ready ? num(quote.lines[i].total) : '…'}</td>
                      <td className="tight">
                        <button
                          aria-label={t('del')}
                          className="danger"
                          onClick={() => set({ cart: s.cart.filter((_, j) => j !== i) })}
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {error && <p className="err">{error}</p>}
        </section>

        <aside className="card checkout">
          <div className="bigtotal">
            <span>{t('total')}</span>
            <b data-testid="total">{total == null ? '0' : num(total)}</b>
            <small>{t('som')}</small>
          </div>
          <Field label={t('customer')} as="div">
            <PartnerSelect
              kind="customers"
              canAdd
              value={s.customer}
              empty={t('walkIn')}
              onChange={(customer) => set({ customer })}
            />
          </Field>
          <Field label={`${t('discount')} (${t('som')})`}>
            <input
              name="discount"
              inputMode="decimal"
              value={s.discount}
              onChange={(e) => set({ discount: e.target.value })}
            />
          </Field>
          <Field label={`${t('paid')} (${t('fullPay')})`}>
            <div className="row">
              <input
                name="paid"
                inputMode="decimal"
                value={s.paid}
                onChange={(e) => set({ paid: e.target.value })}
              />
              <button type="button" onClick={() => set({ paid: '0' })}>
                {t('onCredit')}
              </button>
            </div>
          </Field>
          <Field label={t('method')}>
            <select name="method" value={s.method} onChange={(e) => set({ method: e.target.value })}>
              {['cash', 'card', 'transfer'].map((m) => (
                <option key={m} value={m}>
                  {t(m)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t('note')}>
            <input
              name="note"
              maxLength={300}
              value={s.note}
              onChange={(e) => set({ note: e.target.value })}
            />
          </Field>
          {debt > 0 && (
            <p className="err">
              {t('debt')}: {num(debt)} {t('som')}
            </p>
          )}
          <button className="primary big" disabled={!ready || !!error || busy} onClick={sell}>
            {t('sell')}
          </button>
        </aside>
      </div>
      {show && (
        <Modal title={`${t('cart')} №${last}`} onClose={() => setShow(false)}>
          <SaleView id={last} onClose={() => setShow(false)} />
        </Modal>
      )}
    </Page>
  )
}
