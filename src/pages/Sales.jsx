import { useState } from 'react'
import { cancelDoc } from '../data/trade'
import { paginate, inDates, num, qty, dt, monthStart, isoDate } from '../format'
import { useExcel } from '../excel'
import { t } from '../i18n'
import { Page, Table, Pager, Modal, useApp, useAction } from '../ui'

export function SaleView({ id, onClose }) {
  const { db, commit, user, admin } = useApp()
  const s = db.sales.find((r) => r.id === id)
  const [confirm, setConfirm] = useState(false)
  const [busy, run] = useAction()
  if (!s) return <p>{t('loading')}</p>
  return (
    <>
      <div className="printarea receipt">
        <h3>Thermo Climat</h3>
        <p>
          {t('cart')} №{s.id} · {dt(s.created_at)}
          <br />
          {t('seller')}: {s.username}
          {s.customer && (
            <>
              <br />
              {t('customer')}: {s.customer}
            </>
          )}
          {s.status === 'cancelled' && (
            <>
              <br />
              <b className="err">{t('cancelled')}</b>
            </>
          )}
        </p>
        <table>
          <thead>
            <tr>
              <th>{t('name')}</th>
              <th className="num">{t('qty')}</th>
              <th className="num">{t('price')}</th>
              <th className="num">{t('sum')}</th>
            </tr>
          </thead>
          <tbody>
            {s.items.map((i) => (
              <tr key={i.id}>
                <td>{i.name}</td>
                <td className="num">
                  {qty(i.qty)} {t('u_' + i.unit)}
                </td>
                <td className="num">{num(i.price)}</td>
                <td className="num">{num(i.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl>
          {Number(s.discount) > 0 && (
            <>
              <dt>{t('discount')}</dt>
              <dd>{num(s.discount)}</dd>
            </>
          )}
          <dt>
            <b>{t('total')}</b>
          </dt>
          <dd>
            <b>
              {num(s.total)} {t('som')}
            </b>
          </dd>
          <dt>
            {t('paid')} ({t(s.method)})
          </dt>
          <dd>{num(s.paid)}</dd>
          {Number(s.total) > Number(s.paid) && (
            <>
              <dt>{t('debt')}</dt>
              <dd>{num(Number(s.total) - Number(s.paid))}</dd>
            </>
          )}
        </dl>
      </div>
      <div className="formfoot">
        {admin &&
          s.status === 'done' &&
          (confirm ? (
            <>
              <span>{t('confirmCancel', { id })}</span>
              <button onClick={() => setConfirm(false)}>{t('no')}</button>
              <button
                className="danger"
                disabled={busy}
                onClick={() =>
                  run(() => {
                    commit((copy) => cancelDoc(copy, 'sales', id, user.username))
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
        <button className="primary" onClick={() => print()}>
          {t('printCheck')}
        </button>
      </div>
    </>
  )
}

export default function Sales() {
  const [f, setF] = useState({ date_from: monthStart(), date_to: isoDate() })
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(null)
  const { db } = useApp()
  const { download } = useExcel()
  const data = paginate(inDates(db.sales, f), page)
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
      title={t('sales')}
      actions={<button onClick={() => download('sales', f)}>{t('export')}</button>}
    >
      <div className="filters">
        {date('date_from', t('from'))}
        {date('date_to', t('to'))}
      </div>
      <Table
        rows={data?.items}
        onRow={(s) => setOpen(s.id)}
        rowClass={(s) => (s.status === 'cancelled' ? 'off' : '')}
        cols={[
          { title: '№', key: 'id' },
          { title: t('date'), render: (s) => dt(s.created_at) },
          { title: t('customer'), render: (s) => s.customer ?? '—' },
          { title: t('user'), key: 'username' },
          { title: t('method'), render: (s) => t(s.method) },
          { title: t('sum'), num: true, render: (s) => num(s.total) },
          { title: t('paid'), num: true, render: (s) => num(s.paid) },
          {
            title: t('status'),
            render: (s) => (
              <span className={'badge ' + (s.status === 'done' ? 'good' : 'bad')}>{t(s.status)}</span>
            ),
          },
          { title: '', tight: true, render: () => <button>{t('open')}</button> },
        ]}
      />
      <Pager page={page} setPage={setPage} total={data?.total} />
      {open && (
        <Modal wide title={`${t('sale')} №${open}`} onClose={() => setOpen(null)}>
          <SaleView id={open} onClose={() => setOpen(null)} />
        </Modal>
      )}
    </Page>
  )
}
