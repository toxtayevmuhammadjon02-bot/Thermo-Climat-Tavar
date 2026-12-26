import { useState } from 'react'
import { cancelDoc, receive } from '../data/trade'
import { paginate, inDates, num, qty, dt, dec, monthStart, isoDate } from '../format'
import { useExcel } from '../excel'
import { t } from '../i18n'
import { Page, Table, Pager, Modal, Field, ProductPicker, useApp, useAction } from '../ui'
import { PartnerSelect } from './partnerShared'

export function NewReceipt({ onClose, onDone }) {
  const { user, toast, commit } = useApp()
  const [f, setF] = useState({
    supplier: null,
    currency: 'UZS',
    paid: '',
    note: '',
    update_dealer: true,
  })
  const [lines, setLines] = useState([])
  const [busy, run] = useAction()
  const rate = Number(user.usd_rate)
  const set = (patch) => setF((x) => ({ ...x, ...patch }))
  const suggest = (p, currency) => {
    let v = Number(p.dealer_price)
    if (p.currency !== currency) v = rate ? (currency === 'USD' ? v / rate : v * rate) : 0
    return String(+v.toFixed(4))
  }
  const change = (next) => {
    setLines(next)
    set({})
  }
  const total = lines.reduce(
    (s, l) => s + Math.round(Number(dec(l.qty)) * Number(dec(l.unit_cost)) * 100) / 100,
    0
  )
  const save = () =>
    run(() => {
      commit((db) => receive(db, f, lines, user.username))
      toast(t('saved'))
      onDone()
    })
  return (
    <Modal wide title={t('newReceipt')} onClose={onClose}>
      <div className="grid three">
        <Field label={t('supplier')} as="div">
          <PartnerSelect
            kind="suppliers"
            canAdd
            value={f.supplier}
            empty={t('noSupplier')}
            onChange={(supplier) => set({ supplier })}
          />
        </Field>
        <Field label={t('currency')}>
          <select
            name="currency"
            value={f.currency}
            onChange={(e) => {
              set({ currency: e.target.value })
              setLines(lines.map((l) => ({ ...l, unit_cost: suggest(l.product, e.target.value) })))
            }}
          >
            <option>UZS</option>
            <option>USD</option>
          </select>
        </Field>
        <Field label={`${t('paid')} (${t('fullPay')})`}>
          <input
            name="paid"
            inputMode="decimal"
            value={f.paid}
            onChange={(e) => set({ paid: e.target.value })}
          />
        </Field>
        <Field span label={t('note')}>
          <input
            name="note"
            value={f.note}
            maxLength={300}
            onChange={(e) => set({ note: e.target.value })}
          />
        </Field>
      </div>
      <ProductPicker
        onPick={(p) =>
          !lines.some((l) => l.product.id === p.id) &&
          change([...lines, { product: p, qty: '1', unit_cost: suggest(p, f.currency) }])
        }
      />
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>{t('name')}</th>
              <th>{t('qty')}</th>
              <th>
                {t('unitCost')} ({f.currency})
              </th>
              <th className="num">{t('sum')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {!lines.length && (
              <tr>
                <td colSpan="5" className="empty">
                  {t('noData')}
                </td>
              </tr>
            )}
            {lines.map((l, i) => {
              const edit = (k) => (e) =>
                change(lines.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))
              return (
                <tr key={l.product.id}>
                  <td>
                    <b>{l.product.name}</b>
                    <small className="sub">{l.product.article}</small>
                  </td>
                  <td className="tight">
                    <input
                      name="qty"
                      className="qty"
                      inputMode="decimal"
                      value={l.qty}
                      onChange={edit('qty')}
                    />{' '}
                    {t('u_' + l.product.unit)}
                  </td>
                  <td>
                    <input
                      name="unit_cost"
                      className="qty wideq"
                      inputMode="decimal"
                      value={l.unit_cost}
                      onChange={edit('unit_cost')}
                    />
                  </td>
                  <td className="num">{num(Number(dec(l.qty)) * Number(dec(l.unit_cost)))}</td>
                  <td className="tight">
                    <button
                      className="danger"
                      aria-label={t('del')}
                      onClick={() => change(lines.filter((_, j) => j !== i))}
                    >
                      ×
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={f.update_dealer}
          onChange={(e) => set({ update_dealer: e.target.checked })}
        />
        {t('updateDealer')}
      </label>
      <div className="formfoot">
        <b>
          {t('total')}: {num(total)} {f.currency}
        </b>
        <span className="grow" />
        <button onClick={onClose}>{t('cancel')}</button>
        <button className="primary" disabled={busy || !lines.length} onClick={save}>
          {t('save')}
        </button>
      </div>
    </Modal>
  )
}

function ReceiptView({ id, onClose }) {
  const { db, commit, user } = useApp()
  const r = db.receipts.find((r) => r.id === id)
  const [confirm, setConfirm] = useState(false)
  const [busy, run] = useAction()
  return (
    <Modal wide title={`${t('receipt')} №${id}`} onClose={onClose}>
      {r && (
        <>
          <p>
            {dt(r.created_at)} · {r.supplier ?? '—'} · {r.username}{' '}
            {r.usd_rate && `· 1 USD = ${num(r.usd_rate)}`} ·{' '}
            <span className={'badge ' + (r.status === 'done' ? 'good' : 'bad')}>{t(r.status)}</span>
            <br />
            {r.note}
          </p>
          <Table
            rows={r.items}
            cols={[
              { title: t('article'), key: 'article' },
              { title: t('name'), key: 'name' },
              { title: t('qty'), num: true, render: (i) => `${qty(i.qty)} ${t('u_' + i.unit)}` },
              { title: t('unitCost'), num: true, render: (i) => num(i.unit_cost, 4) },
              { title: t('sum'), num: true, render: (i) => num(i.qty * i.unit_cost) },
            ]}
          />
          <p>
            <b>
              {t('total')}: {num(r.total)} {r.currency}
            </b>{' '}
            · {t('paid')}: {num(r.paid)}
          </p>
          <div className="formfoot">
            {r.status === 'done' &&
              (confirm ? (
                <>
                  <span>{t('confirmCancel', { id })}</span>
                  <button onClick={() => setConfirm(false)}>{t('no')}</button>
                  <button
                    className="danger"
                    disabled={busy}
                    onClick={() =>
                      run(() => {
                        commit((copy) => cancelDoc(copy, 'receipts', id, user.username))
                        setConfirm(false)
                      }, t('saved'))
                    }
                  >
                    {t('yes')}
                  </button>
                </>
              ) : (
                <button className="danger" onClick={() => setConfirm(true)}>
                  {t('cancelDoc')}
                </button>
              ))}
            <span className="grow" />
            <button onClick={onClose}>{t('close')}</button>
          </div>
        </>
      )}
    </Modal>
  )
}

export default function Receipts() {
  const [f, setF] = useState({ date_from: monthStart(), date_to: isoDate() })
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState(null)
  const { db } = useApp()
  const { download } = useExcel()
  const data = paginate(inDates(db.receipts, f), page)
  const close = () => setDialog(null)
  const date = (k, label) => (
    <label className="check">
      {label}
      <input
        type="date"
        name={k}
        value={f[k]}
        onChange={(e) => {
          if (e.target.value) {
            setF({ ...f, [k]: e.target.value })
            setPage(1)
          }
        }}
      />
    </label>
  )
  return (
    <Page
      title={t('receipts')}
      actions={
        <>
          <button onClick={() => download('receipts', f)}>{t('export')}</button>
          <button className="primary" onClick={() => setDialog('new')}>
            + {t('newReceipt')}
          </button>
        </>
      }
    >
      <div className="filters">
        {date('date_from', t('from'))}
        {date('date_to', t('to'))}
      </div>
      <Table
        rows={data?.items}
        onRow={(r) => setDialog(r.id)}
        rowClass={(r) => (r.status === 'cancelled' ? 'off' : '')}
        cols={[
          { title: '№', key: 'id' },
          { title: t('date'), render: (r) => dt(r.created_at) },
          { title: t('supplier'), render: (r) => r.supplier ?? '—' },
          { title: t('user'), key: 'username' },
          { title: t('sum'), num: true, render: (r) => `${num(r.total)} ${r.currency}` },
          { title: t('paid'), num: true, render: (r) => num(r.paid) },
          {
            title: t('status'),
            render: (r) => (
              <span className={'badge ' + (r.status === 'done' ? 'good' : 'bad')}>{t(r.status)}</span>
            ),
          },
          { title: '', tight: true, render: () => <button>{t('open')}</button> },
        ]}
      />
      <Pager page={page} setPage={setPage} total={data?.total} />
      {dialog === 'new' && <NewReceipt onClose={close} onDone={close} />}
      {typeof dialog === 'number' && <ReceiptView id={dialog} onClose={close} />}
    </Page>
  )
}
