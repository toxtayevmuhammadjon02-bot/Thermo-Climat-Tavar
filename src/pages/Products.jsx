import { useRef, useState } from 'react'
import { searchProducts, remove, saveProduct } from '../data/inventory'
import { makeBarcode, validEan13, ean13Bits } from '../barcode'
import { paginate, num, qty, dec } from '../format'
import { useExcel } from '../excel'
import { prepareProducts, importProducts } from '../data/catalog'
import CatalogReview from '../components/CatalogReview'
import { t } from '../i18n'
import { Page, Table, Pager, Modal, Form, Field, useApp, useAction } from '../ui'
import { History } from './productShared'

const UNITS = ['pcs', 'm', 'set', 'box', 'kg']
const EMPTY = {
  article: '',
  barcode: '',
  name: '',
  category: '',
  unit: 'pcs',
  currency: 'UZS',
  dealer_price: '',
  min_stock: '0',
}

function Label({ product, onClose }) {
  const [n, setN] = useState(1)
  const bits = ean13Bits(product.barcode)
  const one = (i) => (
    <div className="label" key={i}>
      <b>{product.name}</b>
      <svg viewBox="0 0 115 50">
        {[...bits].map(
          (b, x) => b === '1' && <rect key={x} x={x + 10} y="0" width="1.02" height="50" />
        )}
      </svg>
      <span>{product.barcode}</span>
      <strong>
        {num(product.retail_uzs, 0)} {t('som')}
      </strong>
    </div>
  )
  return (
    <Modal title={t('printLabel')} onClose={onClose}>
      <Field label={t('count')}>
        <input
          type="number"
          min="1"
          max="200"
          value={n}
          onChange={(e) => setN(Math.min(200, Math.max(1, Number(e.target.value) || 1)))}
        />
      </Field>
      <div className="printarea labels">{Array.from({ length: n }, (_, i) => one(i))}</div>
      <div className="formfoot">
        <button onClick={onClose}>{t('close')}</button>
        <button className="primary" onClick={() => print()}>
          {t('printLabel')}
        </button>
      </div>
    </Modal>
  )
}

export function ProductForm({ product = {}, categories, onClose, onDone }) {
  const { user, toast, commit, db } = useApp()
  const choices = categories ?? [
    ...new Set(db.products.filter((p) => !p.archived && p.category).map((p) => p.category)),
  ]
  const [f, setF] = useState(
    product.id
      ? {
          ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, product[k] ?? ''])),
          dealer_price: String(Number(product.dealer_price)),
          min_stock: String(Number(product.min_stock)),
        }
      : { ...EMPTY, stock: '' }
  )
  const [busy, run] = useAction()
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const input = (k, props) => <input name={k} value={f[k]} onChange={set(k)} {...props} />
  const rate = f.currency === 'USD' ? Number(user.usd_rate) : 1
  const dealer = Number(dec(f.dealer_price || '0'))
  const preview = (divisor) =>
    rate && !Number.isNaN(dealer) ? `${num((dealer * rate) / divisor)} ${t('som')}` : '—'
  return (
    <Modal title={product.id ? t('edit') : t('addProduct')} onClose={onClose}>
      <Form
        onCancel={onClose}
        onSubmit={async () => {
          commit((db) => saveProduct(db, { ...f, id: product.id }, user.username))
          toast(t('saved'))
          onDone()
        }}
      >
        <div className="grid">
          <Field span label={t('name') + ' *'}>
            {input('name', { required: true, autoFocus: true, maxLength: 250 })}
          </Field>
          <Field label={t('article') + ' *'}>
            {input('article', { required: true, maxLength: 60 })}
          </Field>
          <Field label={t('barcode')}>
            <div className="row">
              {input('barcode', { maxLength: 60 })}
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    setF((x) => ({ ...x, barcode: makeBarcode(Date.now()) }))
                  })
                }
              >
                {t('generate')}
              </button>
            </div>
          </Field>
          <Field label={t('category')}>
            {input('category', { list: 'cats', maxLength: 100 })}
            <datalist id="cats">
              {choices.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <Field label={t('unit')}>
            <select name="unit" value={f.unit} onChange={set('unit')}>
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {t('u_' + u)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t('dealer') + ' *'}>
            <div className="row">
              {input('dealer_price', { required: true, inputMode: 'decimal' })}
              <select name="currency" value={f.currency} onChange={set('currency')}>
                <option value="UZS">UZS</option>
                <option value="USD">USD</option>
              </select>
            </div>
          </Field>
          {!product.id && (
            <Field label={t('initial')}>
              {input('stock', { inputMode: 'decimal', placeholder: '0' })}
            </Field>
          )}
          <Field label={t('minStock')}>{input('min_stock', { inputMode: 'decimal' })}</Field>
        </div>
        <div className="preview">
          <span>
            {t('wholesale')}: <b data-testid="pv-wholesale">{preview(0.8)}</b>
          </span>
          <span>
            {t('retail')}: <b data-testid="pv-retail">{preview(0.64)}</b>
          </span>
        </div>
      </Form>
    </Modal>
  )
}

export default function Products() {
  const { admin, user, toast, db, commit } = useApp()
  const { download } = useExcel()
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState(null)
  const data = paginate(searchProducts(db, { q, category }), page)
  const categories = [
    ...new Set(db.products.filter((p) => !p.archived && p.category).map((p) => p.category)),
  ]
  const file = useRef()
  const [busy, run] = useAction()
  const close = () => setDialog(null)

  const finishImport = (batch, options) => {
    const result = importProducts(commit, batch, user.username, options)
    if (!result.error_count) {
      setQ('')
      setCategory('')
      setPage(1)
    }
    setDialog({ type: 'import', result })
  }

  const importFile = (e) => {
    const f = e.target.files[0]
    e.target.value = ''
    if (f)
      run(async () => {
        const batch = await prepareProducts(f, db)
        if (batch.sample) setDialog({ type: 'review', batch })
        else finishImport(batch)
      })
  }

  const cols = [
    { title: t('article'), key: 'article', tight: true },
    {
      title: t('name'),
      render: (p) => (
        <>
          <b>{p.name}</b>
          <small className="sub">
            {p.category}
            {p.barcode && ' · ' + p.barcode}
          </small>
        </>
      ),
    },
    admin && {
      title: t('dealer'),
      num: true,
      render: (p) => (
        <>
          {num(p.dealer_price, 4)} <small>{p.currency}</small>
        </>
      ),
    },
    { title: t('wholesale'), num: true, render: (p) => num(p.wholesale_uzs) },
    { title: t('retail'), num: true, render: (p) => num(p.retail_uzs) },
    { title: t('balanceQty'), num: true, render: (p) => qty(p.stock) + ' ' + t('u_' + p.unit) },
    {
      title: '',
      tight: true,
      render: (p) => (
        <div className="rowbtns">
          <button onClick={() => setDialog({ type: 'history', p })}>{t('history')}</button>
          {validEan13(p.barcode) && (
            <button
              title={t('printLabel')}
              aria-label={t('printLabel')}
              onClick={() => setDialog({ type: 'label', p })}
            >
              ▥
            </button>
          )}
          {admin && (
            <>
              <button onClick={() => setDialog({ type: 'edit', p })}>{t('edit')}</button>
              <button className="danger" onClick={() => setDialog({ type: 'delete', p })}>
                {t('del')}
              </button>
            </>
          )}
        </div>
      ),
    },
  ].filter(Boolean)

  return (
    <Page
      title={t('products')}
      actions={
        admin && (
          <>
            <button onClick={() => download('products', null, true)}>{t('template')}</button>
            <button disabled={busy} onClick={() => file.current.click()}>
              {busy ? t('loading') : t('import')}
            </button>
            <button onClick={() => download('products')}>{t('export')}</button>
            <button className="primary" onClick={() => setDialog({ type: 'edit', p: {} })}>
              + {t('add')}
            </button>
            <input ref={file} type="file" accept=".xlsx,.zip" hidden onChange={importFile} />
          </>
        )
      }
    >
      <div className="filters">
        <input
          className="search"
          name="q"
          autoFocus
          placeholder={t('search')}
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setPage(1)
          }}
        />
        <select
          name="category"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value)
            setPage(1)
          }}
        >
          <option value="">
            {t('category')}: {t('all')}
          </option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <Table cols={cols} rows={data?.items} />
      <Pager page={page} setPage={setPage} total={data?.total} />

      {dialog?.type === 'edit' && (
        <ProductForm product={dialog.p} categories={categories} onClose={close} onDone={close} />
      )}
      {dialog?.type === 'history' && <History product={dialog.p} onClose={close} />}
      {dialog?.type === 'label' && <Label product={dialog.p} onClose={close} />}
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
                  commit((copy) => remove(copy, 'products', dialog.p.id))
                  close()
                  toast(t('saved'))
                })
              }
            >
              {t('yes')}
            </button>
          </div>
        </Modal>
      )}
      {dialog?.type === 'review' && (
        <CatalogReview
          batch={dialog.batch}
          onClose={close}
          onSave={(options) => finishImport(dialog.batch, options)}
        />
      )}
      {dialog?.type === 'import' && (
        <Modal title={t('import')} onClose={close}>
          {dialog.result.error_count ? (
            <>
              <p className="err">{t('importFailed', { n: dialog.result.error_count })}</p>
              <ul>
                {dialog.result.errors.map((e) => (
                  <li key={e.file + ':' + e.row}>
                    <b>{e.file}</b> · {e.row}-{t('row')} {e.article && ' · ' + e.article} —{' '}
                    {t('e_' + e.field)}
                    {e.detail && ' (' + e.detail + ')'}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>
              {t('importDone', dialog.result)}
              <br />
              <small>{t('importHint')}</small>
            </p>
          )}
          <div className="formfoot">
            <button className="primary" onClick={close}>
              {t('close')}
            </button>
          </div>
        </Modal>
      )}
    </Page>
  )
}
