import { useState } from 'react'
import { savePartner, active } from '../data/inventory'
import { t } from '../i18n'
import { Modal, Form, Field, useApp } from '../ui'

export function PartnerForm({ kind, partner = {}, onClose, onDone }) {
  const { toast, commit } = useApp()
  const [f, setF] = useState({
    name: partner.name ?? '',
    phone: partner.phone ?? '',
    address: partner.address ?? '',
    note: partner.note ?? '',
  })
  const input = (k, label, props) => (
    <Field label={label}>
      <input name={k} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...props} />
    </Field>
  )
  return (
    <Modal
      title={`${partner.id ? t('edit') : t('add')}: ${t(kind === 'customers' ? 'customer' : 'supplier')}`}
      onClose={onClose}
    >
      <Form
        onCancel={onClose}
        onSubmit={() => {
          const res = commit((db) => savePartner(db, kind, { ...f, id: partner.id }))
          toast(t('saved'))
          onDone({ ...f, ...res })
        }}
      >
        {input('name', t('name'), { required: true, autoFocus: true, maxLength: 200 })}
        {input('phone', t('phone'), { maxLength: 50 })}
        {input('address', t('address'), { maxLength: 200 })}
        {input('note', t('note'), { maxLength: 300 })}
      </Form>
    </Modal>
  )
}

/** Ro'yxatdan qidirib tanlash (mijoz / yetkazib beruvchi). */
export function PartnerSelect({ kind, value, onChange, empty, canAdd }) {
  const [q, setQ] = useState('')
  const [items, setItems] = useState(null)
  const [adding, setAdding] = useState(false)
  const { db } = useApp()
  const search = (v) => {
    setQ(v)
    setItems(
      active(db[kind])
        .filter((p) => (p.name + ' ' + p.phone).toLowerCase().includes(v.toLowerCase()))
        .slice(0, 10)
    )
  }
  const pick = (p) => {
    onChange(p)
    setItems(null)
    setQ('')
  }
  return (
    <div className="row">
      <div className="picker">
        <input
          name={kind}
          value={value ? value.name : q}
          placeholder={empty}
          readOnly={!!value}
          onFocus={() => !value && search(q)}
          onBlur={() => setItems(null)}
          onChange={(e) => search(e.target.value)}
        />
        {items && !value && (
          <ul>
            {items.length === 0 ? (
              <li>{t('noData')}</li>
            ) : (
              items.map((p) => (
                <li key={p.id} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(p)}>
                  <span>
                    <b>{p.name}</b>
                    <small>{p.phone}</small>
                  </span>
                </li>
              ))
            )}
          </ul>
        )}
      </div>
      {value && (
        <button type="button" aria-label={t('clear')} onClick={() => onChange(null)}>
          ×
        </button>
      )}
      {canAdd && !value && (
        <button type="button" title={t('add')} onClick={() => setAdding(true)}>
          +
        </button>
      )}
      {adding && (
        <PartnerForm
          kind={kind}
          onClose={() => setAdding(false)}
          onDone={(p) => {
            setAdding(false)
            pick(p)
          }}
        />
      )}
    </div>
  )
}
