import { useState } from 'react'
import { saveExpense } from '../data/inventory'
import { sum, paginate, inDates, num, monthStart, isoDate } from '../format'
import { useExcel } from '../excel'
import { t } from '../i18n'
import { Page, Table, Pager, Modal, Form, Field, useApp, useAction } from '../ui'

function Edit({ item, onClose, onDone }) {
  const { toast, commit } = useApp()
  const [f, setF] = useState({
    spent_on: item.spent_on ?? isoDate(),
    category: item.category ?? '',
    currency: item.currency ?? 'UZS',
    amount: item.amount ? String(Number(item.amount)) : '',
    note: item.note ?? '',
  })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  return (
    <Modal title={item.id ? t('edit') : t('add')} onClose={onClose}>
      <Form
        onCancel={onClose}
        onSubmit={() => {
          commit((db) => saveExpense(db, { ...f, id: item.id }))
          toast(t('saved'))
          onDone()
        }}
      >
        <Field label={t('date')}>
          <input type="date" name="spent_on" required value={f.spent_on} onChange={set('spent_on')} />
        </Field>
        <Field label={t('category')}>
          <input
            name="category"
            required
            autoFocus
            maxLength={100}
            value={f.category}
            onChange={set('category')}
          />
        </Field>
        <Field label={t('amount')}>
          <div className="row">
            <input
              name="amount"
              required
              inputMode="decimal"
              value={f.amount}
              onChange={set('amount')}
            />
            <select name="currency" value={f.currency} onChange={set('currency')}>
              <option>UZS</option>
              <option>USD</option>
            </select>
          </div>
        </Field>
        <Field label={t('note')}>
          <input name="note" maxLength={300} value={f.note} onChange={set('note')} />
        </Field>
      </Form>
    </Modal>
  )
}

export default function Expenses() {
  const [range, setRange] = useState({ date_from: monthStart(), date_to: isoDate() })
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState(null)
  const { db, commit } = useApp()
  const { download } = useExcel()
  const rows = inDates(db.expenses, range)
  const data = paginate(rows, page)
  data.sum_uzs = sum(rows, (r) => r.amount_uzs)
  const [busy, run] = useAction()
  const close = () => setDialog(null)
  const date = (k, label) => (
    <label className="check">
      {label}
      <input
        type="date"
        name={k}
        value={range[k]}
        onChange={(e) => {
          if (e.target.value) {
            setRange({ ...range, [k]: e.target.value })
            setPage(1)
          }
        }}
      />
    </label>
  )
  return (
    <Page
      title={t('expenses')}
      actions={
        <>
          <button onClick={() => download('expenses', range)}>{t('export')}</button>
          <button className="primary" onClick={() => setDialog({ type: 'edit', p: {} })}>
            + {t('add')}
          </button>
        </>
      }
    >
      <div className="filters">
        {date('date_from', t('from'))}
        {date('date_to', t('to'))}
        <span className="grow" />
        {data && (
          <span className="summary">
            {t('total')}:{' '}
            <b>
              {num(data.sum_uzs)} {t('som')}
            </b>
          </span>
        )}
      </div>
      <Table
        rows={data?.items}
        cols={[
          { title: t('date'), key: 'spent_on' },
          { title: t('category'), key: 'category' },
          { title: t('note'), key: 'note' },
          { title: t('amount'), num: true, render: (e) => `${num(e.amount)} ${e.currency}` },
          { title: `${t('sum')} (${t('som')})`, num: true, render: (e) => num(e.amount_uzs) },
          {
            title: '',
            tight: true,
            render: (p) => (
              <div className="rowbtns">
                <button onClick={() => setDialog({ type: 'edit', p })}>{t('edit')}</button>
                <button className="danger" onClick={() => setDialog({ type: 'delete', p })}>
                  {t('del')}
                </button>
              </div>
            ),
          },
        ]}
      />
      <Pager page={page} setPage={setPage} total={data?.total} />
      {dialog?.type === 'edit' && <Edit item={dialog.p} onClose={close} onDone={close} />}
      {dialog?.type === 'delete' && (
        <Modal title={t('del')} onClose={close}>
          <p>{t('confirmDel', { name: dialog.p.category })}</p>
          <div className="formfoot">
            <button onClick={close}>{t('no')}</button>
            <button
              className="danger"
              disabled={busy}
              onClick={() =>
                run(() => {
                  commit((copy) => {
                    copy.expenses = copy.expenses.filter((x) => x.id !== dialog.p.id)
                  })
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
