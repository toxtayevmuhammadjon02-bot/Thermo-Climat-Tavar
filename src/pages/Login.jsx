import { useState } from 'react'
import {
  ArrowRight,
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  Store,
  HardDrive,
  Languages,
} from 'lucide-react'
import { accounts } from '../data/initial'
import { t } from '../i18n'
import { Brand } from '../components/Brand'
import CoolingUnit from '../components/CoolingUnit'

export default function Login({ onLogin, lang, changeLang }) {
  const [name, setName] = useState(accounts[0].username)
  const [password, setPassword] = useState(accounts[0].password)
  const [show, setShow] = useState(false)
  const [error, setError] = useState(false)
  function submit(e) {
    e.preventDefault()
    const user = accounts.find((a) => a.username === name.trim() && a.password === password)
    if (user) onLogin(user.role)
    else setError(true)
  }
  return (
    <main className="login">
      <section className="poster">
        <Brand />
        <div className="scene">
          <h1>
            {t('titlePart1')}
            <br />
            {t('titlePart2')}
          </h1>
          <CoolingUnit />
        </div>
        <div className="posterFoot">
          <HardDrive size={16} />
          {t('storage')}
        </div>
      </section>
      <section className="loginBody">
        <div className="loginTop">
          <Brand />
          <div className="languages">
            <Languages size={17} />
            {['uz', 'ru'].map((k) => (
              <button
                key={k}
                type="button"
                className={k === lang ? 'on' : ''}
                onClick={() => changeLang(k)}
              >
                {k === 'uz' ? 'O‘zbekcha' : 'Русский'}
              </button>
            ))}
          </div>
        </div>
        <form onSubmit={submit} autoComplete="off">
          <h1>{t('headline')}</h1>
          <p>{t('intro')}</p>
          <label>
            {t('username')}
            <span className="loginField">
              <UserRound size={18} />
              <input
                name="username"
                value={name}
                required
                autoCapitalize="none"
                spellCheck="false"
                onChange={(e) => {
                  setName(e.target.value)
                  setError(false)
                }}
              />
            </span>
          </label>
          <label>
            {t('password')}
            <span className="loginField">
              <LockKeyhole size={18} />
              <input
                name="password"
                type={show ? 'text' : 'password'}
                value={password}
                required
                onChange={(e) => {
                  setPassword(e.target.value)
                  setError(false)
                }}
              />
              <button
                type="button"
                aria-label={t(show ? 'hidePass' : 'showPass')}
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </span>
          </label>
          {error && (
            <p role="alert" className="err">
              {t('bad_login')}
            </p>
          )}
          <button className="primary enter">
            {t('login')}
            <ArrowRight size={18} />
          </button>
          <div className="demoTitle">{t('demo')}</div>
          <div className="roles">
            {accounts.map((a) => {
              const Icon = a.role === 'admin' ? ShieldCheck : Store
              return (
                <button
                  key={a.id}
                  type="button"
                  className={name === a.username && password === a.password ? 'chosen' : ''}
                  onClick={() => {
                    setName(a.username)
                    setPassword(a.password)
                    setError(false)
                  }}
                >
                  <Icon size={19} />
                  <span>
                    <b>{t(a.role)}</b>
                    <small>
                      {a.username} / {a.password}
                    </small>
                  </span>
                </button>
              )
            })}
          </div>
        </form>
      </section>
    </main>
  )
}
