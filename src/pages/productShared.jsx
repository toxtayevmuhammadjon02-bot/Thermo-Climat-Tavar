import { useState } from 'react'
import { changeStock } from '../data/inventory'
import { qty, dt } from '../format'
import { t } from '../i18n'
import { Modal, Table, Form, Field, useApp } from '../ui'

export function History({ product, onClose }) {
  const rows = useApp().db.moves.filter((m) => m.product_id === product.id)
  const kinds = {
    receipt: t('receipt'),
    sale: t('sale'),
    adjust: t('adjust'),
    import: t('import'),
    initial: t('initial'),
    receipt_cancel: `${t('receipt')} — ${t('cancelled')}`,
    sale_cancel: `${t('sale')} — ${t('cancelled')}`,
  }
  return (
    <Modal wide title={`${t('history')}: ${product.name}`} onClose={onClose}>
      <Table
        rows={rows}
        cols={[
          { title: t('date'), render: (r) => dt(r.created_at) },
          { title: t('status'), render: (r) => kinds[r.kind] + (r.ref_id ? ` №${r.ref_id}` : '') },
          { title: t('qty'), num: true, render: (r) => (Number(r.qty) > 0 ? '+' : '') + qty(r.qty) },
          { title: t('balanceQty'), num: true, render: (r) => qty(r.balance) },
          { title: t('user'), key: 'username' },
          { title: t('note'), key: 'note' },
        ]}
      />
    </Modal>
  )
}

export function Adjust({ product, onClose, onDone }) {
  const { toast, commit, user } = useApp()
  const [f, setF] = useState({ new_stock: String(Number(product.stock)), note: '' })
  return (
    <Modal title={`${t('adjust')}: ${product.name}`} onClose={onClose}>
      <Form
        onCancel={onClose}
        onSubmit={() => {
          commit((db) => changeStock(db, product.id, f, user.username))
          toast(t('saved'))
          onDone()
        }}
      >
        <Field label={`${t('newStock')} (${t('u_' + product.unit)})`}>
          <input
            name="new_stock"
            required
            inputMode="decimal"
            value={f.new_stock}
            onChange={(e) => setF({ ...f, new_stock: e.target.value })}
          />
        </Field>
        <Field label={t('reason')}>
          <input
            name="note"
            required
            maxLength={200}
            value={f.note}
            onChange={(e) => setF({ ...f, note: e.target.value })}
          />
        </Field>
      </Form>
    </Modal>
  )
}
