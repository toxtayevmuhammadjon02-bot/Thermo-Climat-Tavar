import { useState } from 'react'
import { searchProducts } from '../data/inventory'
import { paginate, num, qty } from '../format'
import { useExcel } from '../excel'
import { t } from '../i18n'
import { Page, Table, Pager, useApp } from '../ui'
import { Plus, PackagePlus } from 'lucide-react'
import { ProductForm } from './Products'
import { NewReceipt } from './Receipts'
import { History, Adjust } from './productShared'

export default function Stock() {
  const { admin, db } = useApp()
  const { download } = useExcel()
  const [q, setQ] = useState('')
  const [low, setLow] = useState(location.hash.endsWith('?low'))
  const [inStock, setInStock] = useState(false)
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState(null)
  const data = paginate(searchProducts(db, { q, low, inStock }), page)
  const close = () => setDialog(null)
  const saved = () => {
    close()
    setPage(1)
    setQ('')
    setLow(false)
    setInStock(false)
  }
  const cols = [
    { title: t('article'), key: 'article', tight: true },
    { title: t('name'), render: (p) => <b>{p.name}</b> },
    { title: t('category'), key: 'category' },
    {
      title: t('balanceQty'),
      num: true,
      render: (p) => (
        <span
          className={
            'badge ' + (Number(p.min_stock) > 0 && Number(p.stock) <= Number(p.min_stock) ? 'bad' : '')
          }
        >
          {qty(p.stock)} {t('u_' + p.unit)}
        </span>
      ),
    },
    { title: t('minStock'), num: true, render: (p) => qty(p.min_stock) },
    admin && { title: t('cost'), num: true, render: (p) => num(p.avg_cost_uzs) },
    admin && {
      title: t('sum'),
      num: true,
      render: (p) => num(Number(p.avg_cost_uzs) * Number(p.stock)),
    },
    {
      title: '',
      tight: true,
      render: (p) => (
        <div className="rowbtns">
          <button onClick={() => setDialog({ type: 'history', p })}>{t('history')}</button>
          {admin && <button onClick={() => setDialog({ type: 'adjust', p })}>{t('adjust')}</button>}
        </div>
      ),
    },
  ].filter(Boolean)
  return (
    <Page
      title={t('stock')}
      actions={
        <>
          <button onClick={() => download('stock')}>{t('export')}</button>
          {admin && db.products.some((p) => !p.archived) && (
            <button onClick={() => setDialog({ type: 'receive' })}>
              <PackagePlus size={16} />
              {t('newReceipt')}
            </button>
          )}
          {admin && (
            <button className="primary" onClick={() => setDialog({ type: 'create' })}>
              <Plus size={16} />
              {t('addProduct')}
            </button>
          )}
        </>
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
        <label className="check">
          <input
            type="checkbox"
            checked={low}
            onChange={(e) => {
              setLow(e.target.checked)
              setPage(1)
            }}
          />
          {t('lowOnly')}
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => {
              setInStock(e.target.checked)
              setPage(1)
            }}
          />
          {t('inStock')}
        </label>
      </div>
      <Table cols={cols} rows={data?.items} />
      {admin && dialog?.type === 'create' && <ProductForm onClose={close} onDone={saved} />}
      {admin && dialog?.type === 'receive' && <NewReceipt onClose={close} onDone={saved} />}
      <Pager page={page} setPage={setPage} total={data?.total} />
      {dialog?.type === 'history' && <History product={dialog.p} onClose={close} />}
      {dialog?.type === 'adjust' && <Adjust product={dialog.p} onClose={close} onDone={close} />}
    </Page>
  )
}
