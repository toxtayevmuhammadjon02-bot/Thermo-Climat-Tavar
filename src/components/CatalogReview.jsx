import { useState } from 'react'
import { t } from '../i18n'
import { Modal, Field, Form } from '../ui'

export default function CatalogReview({ batch, onClose, onSave }) {
  const [priceType, setType] = useState('')
  const [withStock, setStock] = useState(false)
  const { rows, sample, count, updated, missing, withQty } = batch
  return (
    <Modal title={t('import')} onClose={onClose}>
      <Form
        submit={t('confirmImport')}
        onCancel={onClose}
        onSubmit={() => onSave({ priceType, withStock })}
      >
        <div className="preview">
          <b>{t('importCount', { count, n: rows.length })}</b>
          <span>{t('importChanges', { created: rows.length - updated, updated })}</span>
        </div>
        <p className="catalog-sample">
          <small>{sample.article}</small>
          <b>{sample.name}</b>
          <span>{sample.price || '—'}</span>
        </p>
        <Field label={t('catalogType')}>
          <select
            name="catalogPrice"
            required
            value={priceType}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="" disabled>
              {t('chooseType')}
            </option>
            {['dealer', 'wholesale', 'retail'].map((k) => (
              <option value={k} key={k}>
                {t(k)}
              </option>
            ))}
          </select>
        </Field>
        <p className="hint">{t('catalogHint')}</p>
        {withQty > 0 && (
          <label className="check">
            <input type="checkbox" checked={withStock} onChange={(e) => setStock(e.target.checked)} />
            {t('catalogQty', { n: withQty })}
          </label>
        )}
        <p className="hint">{t(withStock ? 'importHint' : 'catalogNoStock')}</p>
        {missing.length > 0 && (
          <div className="catalog-notice">
            <b>{t('catalogMissing', { n: missing.length })}</b>
            <div>
              {missing
                .slice(0, 12)
                .map((r) => r.cells.article)
                .join(' · ')}
              {missing.length > 12 ? ' …' : ''}
            </div>
            <div>{t('catalogMissingHint')}</div>
          </div>
        )}
      </Form>
    </Modal>
  )
}
