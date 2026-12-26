import { useEffect, useState } from 'react'
import { App } from './ui'
import { setLang, t } from './i18n'
import { accounts } from './data/initial'
import { readStore, saveStore } from './data/storage'
import { emptyCart } from './pages/NewSale'
import Login from './pages/Login'
import Layout from './components/Layout'

export default function Application() {
  const [db, setDb] = useState(readStore)
  const [role, setRole] = useState(() => sessionStorage.getItem('tc.profile'))
  const [lang, setLanguage] = useState(() => localStorage.getItem('tc.lang') || 'uz')
  const [message, setMessage] = useState(null)
  const [draft, setDraft] = useState(emptyCart)
  const profile = accounts.find((a) => a.role === role)
  const user = profile && { id: profile.id, role, username: profile.username, usd_rate: db.rate, lang }
  setLang(lang)
  const toast = (text, error = false) => setMessage({ text, error })
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(null), message.error ? 5500 : 2500)
    return () => clearTimeout(timer)
  }, [message])

  function changeLang(value) {
    localStorage.setItem('tc.lang', value)
    setLanguage(value)
  }
  function login(value) {
    sessionStorage.setItem('tc.profile', value)
    setRole(value)
  }
  function logout() {
    sessionStorage.removeItem('tc.profile')
    location.hash = '/dashboard'
    setDraft(emptyCart())
    setRole(null)
  }
  // Yangi nusxada hisoblaymiz. Xato bo‘lsa React holati ham o‘zgarmaydi.
  function commit(change) {
    const copy = structuredClone(db)
    const result = change(copy)
    saveStore(copy, db.revision)
    setDb(copy)
    return result
  }
  function replaceStore(next) {
    saveStore(next, db.revision)
    setDb(next)
    setDraft(emptyCart())
    toast(t('saved'))
  }
  if (!user) return <Login onLogin={login} lang={lang} changeLang={changeLang} />
  return (
    <App.Provider
      value={{
        db,
        commit,
        replaceStore,
        draft,
        setDraft,
        user,
        admin: role === 'admin',
        toast,
        lang,
        changeLang,
        logout,
      }}
    >
      <Layout />
      {message && (
        <div
          className={'toast' + (message.error ? ' error' : '')}
          role="status"
          onClick={() => setMessage(null)}
        >
          {message.text}
        </div>
      )}
    </App.Provider>
  )
}
