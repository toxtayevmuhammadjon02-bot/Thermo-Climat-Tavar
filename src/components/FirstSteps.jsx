import { useState } from 'react'
import { PackagePlus, UserRoundPlus, PackageOpen, ChevronRight, Warehouse } from 'lucide-react'
import { t } from '../i18n'
import { useApp } from '../ui'
import { ProductForm } from '../pages/Products'
import { PartnerForm } from '../pages/partnerShared'
import { NewReceipt } from '../pages/Receipts'

export function FirstSteps({ hasProducts }) {
  const { admin } = useApp()
  const [form, setForm] = useState(null)
  const close = () => setForm(null)
  const options = [
    { key: 'addProduct', description: 'productTip', icon: PackagePlus, visible: admin },
    { key: 'addCustomer', description: 'customerTip', icon: UserRoundPlus, visible: true },
    { key: 'newReceipt', description: 'receiptTip', icon: Warehouse, visible: admin && hasProducts },
  ]
  return (
    <section className="card firstSteps">
      <h2>{t('start')}</h2>
      {options
        .filter((item) => item.visible)
        .map(({ key, description, icon: Icon }) => (
          <button key={key} onClick={() => setForm(key)}>
            <span>
              <Icon size={21} />
            </span>
            <div>
              <b>{t(key)}</b>
              <small>{t(description)}</small>
            </div>
            <ChevronRight size={17} />
          </button>
        ))}
      {admin && form === 'addProduct' && <ProductForm onClose={close} onDone={close} />}
      {form === 'addCustomer' && <PartnerForm kind="customers" onClose={close} onDone={close} />}
      {admin && form === 'newReceipt' && <NewReceipt onClose={close} onDone={close} />}
    </section>
  )
}

export function EmptyWarehouse() {
  return (
    <section className="card emptyWarehouse">
      <PackageOpen size={42} strokeWidth={1.5} />
      <h2>{t('emptyStock')}</h2>
      <p>{t('stockTip')}</p>
      <a href="#/stock">
        {t('openStock')} <ChevronRight size={16} />
      </a>
    </section>
  )
}
