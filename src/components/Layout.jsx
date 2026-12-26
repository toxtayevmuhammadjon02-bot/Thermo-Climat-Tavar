import { useEffect, useState, useRef } from 'react'
import {
  LayoutGrid,
  ShoppingCart,
  ReceiptText,
  UsersRound,
  Package,
  Warehouse,
  PackagePlus,
  Truck,
  Wallet,
  ChartNoAxesCombined,
  Settings2,
  LogOut,
  Menu,
  X,
  Globe2,
  Search,
  ArrowUpDown,
  ChevronDown,
} from 'lucide-react'
import { useApp } from '../ui'
import { num } from '../format'
import { t } from '../i18n'
import { Brand } from './Brand'
import Dashboard from '../pages/Dashboard'
import Products from '../pages/Products'
import Stock from '../pages/Stock'
import NewSale from '../pages/NewSale'
import Sales from '../pages/Sales'
import Receipts from '../pages/Receipts'
import Partners from '../pages/Partners'
import Expenses from '../pages/Expenses'
import Reports from '../pages/Reports'
import Settings from '../pages/Settings'

const pages = [
  { key: 'dashboard', group: 'g_main', icon: LayoutGrid, screen: Dashboard },
  { key: 'newSale', group: 'g_trade', icon: ShoppingCart, screen: NewSale },
  { key: 'sales', group: 'g_trade', icon: ReceiptText, screen: Sales },
  { key: 'customers', group: 'g_trade', icon: UsersRound, screen: Partners },
  { key: 'products', group: 'g_wh', icon: Package, screen: Products },
  { key: 'stock', group: 'g_wh', icon: Warehouse, screen: Stock },
  { key: 'receipts', group: 'g_wh', icon: PackagePlus, screen: Receipts, admin: true },
  { key: 'suppliers', group: 'g_wh', icon: Truck, screen: Partners, admin: true },
  { key: 'expenses', group: 'g_fin', icon: Wallet, screen: Expenses, admin: true },
  { key: 'reports', group: 'g_fin', icon: ChartNoAxesCombined, screen: Reports, admin: true },
  { key: 'settings', group: 'settings', icon: Settings2, screen: Settings },
]
function MenuSearch({ links }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const input = useRef()
  const results = links.filter((p) => t(p.key).toLowerCase().includes(q.toLowerCase().trim()))
  useEffect(() => {
    function onKey(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        input.current.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div className="finder">
      <Search size={17} />
      <input
        ref={input}
        placeholder={t('searchMenu')}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setOpen(false)
          setQ('')
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') input.current.blur()
          if (e.key === 'Enter' && results[0]) {
            location.hash = '/' + results[0].key
            input.current.blur()
          }
        }}
      />
      <kbd>⌘ K</kbd>
      {open && (
        <div>
          {results.map(({ key, icon: Icon }) => (
            <a
              href={'#/' + key}
              key={key}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => input.current.blur()}
            >
              <Icon size={16} />
              {t(key)}
            </a>
          ))}
          {!results.length && <p>{t('not_found')}</p>}
        </div>
      )}
    </div>
  )
}
export default function Layout() {
  const { user, admin, db, logout, lang, changeLang, draft } = useApp()
  const [route, setRoute] = useState(location.hash)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    function onHash() {
      setRoute(location.hash)
      setOpen(false)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const links = pages.filter((p) => !p.admin || admin)
  const current = links.find((p) => p.key === route.slice(2).split('?')[0]) || links[0]
  const Screen = current.screen
  return (
    <div className="shell" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <nav className={open ? 'opened' : ''}>
        <div className="brandBox">
          <a href="#/dashboard" onClick={() => setOpen(false)}>
            <Brand />
          </a>
          <button className="mobile" aria-label={t('close')} onClick={() => setOpen(false)}>
            <X />
          </button>
        </div>
        <div className="menu">
          {['g_main', 'g_trade', 'g_wh', 'g_fin', 'settings'].map((group) => {
            const items = links.filter((p) => p.group === group)
            if (!items.length) return null
            return (
              <div className={group} key={group}>
                {group !== 'settings' && <h3>{t(group)}</h3>}
                {items.map(({ key, icon: Icon }) => (
                  <a
                    key={key}
                    className={key === current.key ? 'on' : ''}
                    href={'#/' + key}
                    onClick={() => setOpen(false)}
                  >
                    <Icon size={18} />
                    {t(key)}
                    {key === 'newSale' && draft.cart.length > 0 && <small>{draft.cart.length}</small>}
                  </a>
                ))}
              </div>
            )
          })}
        </div>
        <div className="profile">
          <div>{user.username[0].toUpperCase()}</div>
          <span>
            <b>{user.username}</b>
            <small>{t(user.role)}</small>
          </span>
          <button title={t('logout')} aria-label={t('logout')} onClick={logout}>
            <LogOut size={18} />
          </button>
        </div>
      </nav>
      <div className="main">
        <div className="topbar">
          <button className="mobile" aria-label={t('appMenu')} onClick={() => setOpen(true)}>
            <Menu size={22} />
          </button>
          <MenuSearch links={links} />
          <span className="grow" />
          <span className="mode">
            <i />
            {t('local')}
          </span>
          <span className="exchange">
            <ArrowUpDown size={15} />1 USD = {num(db.rate)} {t('som')}
          </span>
          <label className="lang">
            <Globe2 size={16} />
            {lang.toUpperCase()}
            <ChevronDown size={14} />
            <select aria-label={t('language')} value={lang} onChange={(e) => changeLang(e.target.value)}>
              <option value="uz">O‘zbekcha</option>
              <option value="ru">Русский</option>
            </select>
          </label>
        </div>
        <main className="workspace">
          <Screen key={route} kind={current.key} />
        </main>
      </div>
    </div>
  )
}
