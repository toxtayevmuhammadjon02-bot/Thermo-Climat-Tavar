import { useRef, useState } from 'react'
import { remove, active } from '../data/inventory'
import { pay } from '../data/trade'
import { sum, paginate, num, dt } from '../format'
import { useExcel } from '../excel'
import { t } from '../i18n'
import { Page, Table, Pager, Modal, Form, Field, useApp, useAction } from '../ui'
import { PartnerForm } from './partnerShared'

function Pay({ kind, partner, onClose, onDone }) {
  const { toast, commit, user } = useApp()
  const usdOnly =
    kind === 'suppliers' && Number(partner.balance_usd) > 0 && !(Number(partner.balance_uzs) > 0)
  const [f, setF] = useState({ amount: '', currency: usdOnly ? 'USD' : 'UZS', method: 'cash', note: '' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const debt =
    kind === 'customers'
      ? partner.balance
      : partner[f.currency === 'USD' ? 'balance_usd' : 'balance_uzs']
  return (
    <Modal title={`${t('pay')}: ${partner.name}`} onClose={onClose}>
      <Form
        onCancel={onClose}
        onSubmit={async () => {
          commit((db) => pay(db, kind, partner.id, f, user.username))
          toast(t('saved'))
          onDone()
        }}
      >
        <p>
          {t('debt')}:{' '}
          <b>
            {num(debt)} {f.currency}
          </b>
        </p>
        <Field label={t('amount')}>
          <div className="row">
            <input
              name="amount"
              required
              autoFocus
              inputMode="decimal"
              value={f.amount}
              onChange={set('amount')}
            />
            {kind === 'suppliers' && (
              <select name="currency" value={f.currency} onChange={set('currency')}>
                <option>UZS</option>
                <option>USD</option>
              </select>
            )}
          </div>
        </Field>
        <Field label={t('method')}>
          <select name="method" value={f.method} onChange={set('method')}>
            {['cash', 'card', 'transfer'].map((m) => (
              <option key={m} value={m}>
                {t(m)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('note')}>
          <input name="note" value={f.note} onChange={set('note')} maxLength={300} />
        </Field>
      </Form>
    </Modal>
  )
}

function PartnerHistory({ kind, partner, onClose }) {
  const { db } = useApp()
  const cust = kind === 'customers'
  const rows = [...(cust ? db.sales : db.receipts), ...db.payments]
    .filter((r) => r[cust ? 'customer_id' : 'supplier_id'] === partner.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
  return (
    <Modal wide title={`${t('history')}: ${partner.name}`} onClose={onClose}>
      <Table
        rows={rows && rows.map((r) => ({ ...r, id: r.kind + r.id, no: r.id }))}
        rowClass={(r) => (r.status === 'cancelled' ? 'off' : '')}
        cols={[
          { title: t('date'), render: (r) => dt(r.created_at) },
          {
            title: '',
            render: (r) =>
              `${t(r.kind)} №${r.no}${r.status === 'cancelled' ? ' — ' + t('cancelled') : ''}`,
          },
          { title: t('sum'), num: true, render: (r) => `${num(r.total)} ${r.currency}` },
          { title: t('paid'), num: true, render: (r) => num(r.paid) },
        ]}
      />
    </Modal>
  )
}

export default function Partners({ kind }) {
  const { admin, toast, db, commit } = useApp()
  const { download, importExcel } = useExcel()
  const [q, setQ] = useState('')
  const [debtors, setDebtors] = useState(false)
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState(null)
  const all = active(db[kind])
  const data = paginate(
    all.filter(
      (p) =>
        (p.name + ' ' + p.phone).toLowerCase().includes(q.toLowerCase()) &&
        (!debtors || p.balance > 0 || p.balance_usd > 0 || p.balance_uzs > 0)
    ),
    page
  )
  data.debt = { uzs: sum(all, (p) => p.balance + p.balance_uzs), usd: sum(all, (p) => p.balance_usd) }
  const file = useRef()
  const [busy, run] = useAction()
  const close = () => setDialog(null)
  const cust = kind === 'customers'
  const debtCell = (v) => <span className={'badge ' + (Number(v) > 0 ? 'bad' : '')}>{num(v)}</span>
  const cols = [
    { title: t('name'), render: (p) => <b>{p.name}</b> },
    { title: t('phone'), key: 'phone', tight: true },
    { title: t('address'), key: 'address' },
    ...(cust
      ? [{ title: `${t('debt')} (${t('som')})`, num: true, render: (p) => debtCell(p.balance) }]
      : [
          { title: `${t('ourDebt')} (${t('som')})`, num: true, render: (p) => debtCell(p.balance_uzs) },
          { title: `${t('ourDebt')} (USD)`, num: true, render: (p) => debtCell(p.balance_usd) },
        ]),
    {
      title: '',
      tight: true,
      render: (p) => (
        <div className="rowbtns">
          {(cust ? Number(p.balance) > 0 : Number(p.balance_uzs) > 0 || Number(p.balance_usd) > 0) && (
            <button className="primary" onClick={() => setDialog({ type: 'pay', p })}>
              {t('pay')}
            </button>
          )}
          <button onClick={() => setDialog({ type: 'history', p })}>{t('history')}</button>
          <button onClick={() => setDialog({ type: 'edit', p })}>{t('edit')}</button>
          {admin && (
            <button className="danger" onClick={() => setDialog({ type: 'delete', p })}>
              {t('del')}
            </button>
          )}
        </div>
      ),
    },
  ]
  return (
    <Page
      title={t(kind)}
      actions={
        <>
          {admin && (
            <>
              <button onClick={() => download(kind, null, true)}>{t('template')}</button>
              <button disabled={busy} onClick={() => file.current.click()}>
                {t('import')}
              </button>
            </>
          )}
          {(admin || cust) && <button onClick={() => download(kind)}>{t('export')}</button>}
          <button className="primary" onClick={() => setDialog({ type: 'edit', p: {} })}>
            + {t('add')}
          </button>
          <input
            ref={file}
            type="file"
            accept=".xlsx"
            hidden
            onChange={(e) => {
              const f = e.target.files[0]
              e.target.value = ''
              if (f)
                run(async () => {
                  const r = await importExcel(kind, f)
                  if (r.error_count)
                    throw new Error(
                      t('importFailed', { n: r.error_count }) +
                        ` (${r.errors[0].row}-${t('row')}: ${t('e_' + r.errors[0].field)})`
                    )
                  toast(t('importDone', r))
                })
            }}
          />
        </>
      }
    >
      <div className="filters">
        <input
          className="search"
          name="q"
          autoFocus
          placeholder={t('searchName')}
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setPage(1)
          }}
        />
        <label className="check">
          <input
            type="checkbox"
            checked={debtors}
            onChange={(e) => {
              setDebtors(e.target.checked)
              setPage(1)
            }}
          />
          {t('debtorsOnly')}
        </label>
        <span className="grow" />
        {data && (
          <span className="summary">
            {t('totalDebt')}:{' '}
            <b>
              {num(data.debt.uzs)} {t('som')}
            </b>
            {!cust && (
              <>
                {' '}
                · <b>{num(data.debt.usd)} USD</b>
              </>
            )}
          </span>
        )}
      </div>
      <Table cols={cols} rows={data?.items} />
      <Pager page={page} setPage={setPage} total={data?.total} />
      {cust && <p className="hint">{t('advance')}</p>}
      {dialog?.type === 'edit' && (
        <PartnerForm kind={kind} partner={dialog.p} onClose={close} onDone={close} />
      )}
      {dialog?.type === 'pay' && <Pay kind={kind} partner={dialog.p} onClose={close} onDone={close} />}
      {dialog?.type === 'history' && <PartnerHistory kind={kind} partner={dialog.p} onClose={close} />}
      {dialog?.type === 'delete' && (
        <Modal title={t('del')} onClose={close}>
          <p>{t('confirmDel', { name: dialog.p.name })}</p>
          <div className="formfoot">
            <button onClick={close}>{t('no')}</button>
            <button
              className="danger"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  commit((copy) => remove(copy, kind, dialog.p.id))
                  close()
                }, t('saved'))
              }
            >
              {t('yes')}
            </button>
          </div>
        </Modal>
      )}
    </Page>
  )
}
