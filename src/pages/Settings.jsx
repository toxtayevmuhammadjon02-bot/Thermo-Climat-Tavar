import { useRef, useState } from 'react'
import { Download, Upload, Database, Languages, BadgeDollarSign, UsersRound } from 'lucide-react'
import { t } from '../i18n'
import { saveFile, isoDate } from '../format'
import { number, fail } from '../data/inventory'
import { accounts, emptyStore } from '../data/initial'
import { parseBackup } from '../data/storage'
import { Page, useApp, useAction } from '../ui'

export default function Settings() {
  const { admin, db, commit, replaceStore, lang, changeLang } = useApp()
  const [rate, setRate] = useState(String(db.rate))
  const [busy, run] = useAction()
  const file = useRef()

  function replace(next) {
    if (window.confirm(t('replace'))) {
      replaceStore(next)
      setRate(String(next.rate))
    }
  }
  function restore(e) {
    const input = e.target.files[0]
    e.target.value = ''
    if (input) run(async () => replace(parseBackup(await input.text())))
  }
  function changeRate(e) {
    e.preventDefault()
    run(() => {
      const usd = number(rate, 4)
      if (!usd) fail('no_rate')
      commit((copy) => {
        copy.rate = usd
      })
    }, t('saved'))
  }
  return (
    <Page title={t('settings')}>
      <div className="settings">
        <section className="card">
          <h2>
            <Languages />
            {t('language')}
          </h2>
          <div className="seg">
            {[
              ['uz', 'O‘zbekcha'],
              ['ru', 'Русский'],
            ].map(([k, name]) => (
              <button key={k} className={lang === k ? 'on' : ''} onClick={() => changeLang(k)}>
                {name}
              </button>
            ))}
          </div>
        </section>
        {admin && (
          <>
            <form className="card" onSubmit={changeRate}>
              <h2>
                <BadgeDollarSign />
                {t('rate')}
              </h2>
              <div className="row">
                <input
                  name="usd_rate"
                  required
                  inputMode="decimal"
                  value={rate}
                  onChange={(e) => setRate(e.target.value)}
                />
                <button className="primary" disabled={busy}>
                  {t('save')}
                </button>
              </div>
            </form>
            <section className="card span2">
              <h2>
                <Database />
                {t('localData')}
              </h2>
              <p>{t('dataHint')}</p>
              <div className="actions">
                <button
                  className="primary"
                  onClick={() =>
                    saveFile(
                      'Thermo-Climat-' + isoDate() + '.json',
                      new Blob([JSON.stringify(db)], { type: 'application/json' })
                    )
                  }
                >
                  <Download size={16} />
                  {t('saveCopy')}
                </button>
                <button onClick={() => file.current.click()}>
                  <Upload size={16} />
                  {t('restore')}
                </button>
                <input type="file" accept=".json" hidden ref={file} onChange={restore} />
                <button className="danger" onClick={() => replace({ ...emptyStore(), rate: db.rate })}>
                  {t('empty')}
                </button>
              </div>
            </section>
            <section className="card span2">
              <h2>
                <UsersRound />
                {t('demo')}
              </h2>
              <p>{t('demoHint')}</p>
              <div className="actions">
                {accounts.map((a) => (
                  <span key={a.id}>
                    {t(a.role)} · <b>{a.username}</b> / {a.password}
                  </span>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </Page>
  )
}
