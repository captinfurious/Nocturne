import { useEffect, useRef, useState } from 'react'
import {
  Check,
  CircleAlert,
  Download,
  ExternalLink,
  Laptop,
  Languages,
  LoaderCircle,
  MonitorPlay,
  Power,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Server,
  ShieldCheck,
  Unplug,
  Upload,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react'
import { api } from '../api.js'
import { useNocturne } from '../app-context.js'
import { usePageTitle } from '../hooks/usePageTitle.js'
import { useI18n } from '../i18n/index.jsx'

async function waitForServer(timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const response = await fetch('/api/health', { cache: 'no-store' })
      if (response.ok) {
        const body = await response.json()
        if (body?.product === 'Nocturne') return true
      }
    } catch {
      // The server is expected to be down for a moment during a restart.
    }
    await new Promise((resolve) => setTimeout(resolve, 750))
  }
  return false
}

export function SettingsPage() {
  const { t, locale, setLocale, languages } = useI18n()
  usePageTitle(t('settings.title'))
  const { health, reloadHealth } = useNocturne()
  const [busy, setBusy] = useState(null)
  const [notice, setNotice] = useState(null)
  const [problem, setProblem] = useState(null)
  const [confirmDisconnect, setConfirmDisconnect] = useState(false)
  const [confirmStopServer, setConfirmStopServer] = useState(false)
  const [update, setUpdate] = useState(null)
  const [updateFile, setUpdateFile] = useState(null)
  const [updateAddress, setUpdateAddress] = useState('')
  const updateFileRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    api.updateInfo()
      .then((info) => {
        if (cancelled) return
        setUpdate(info)
        setUpdateAddress(info?.source?.url || '')
      })
      .catch(() => {
        if (!cancelled) setUpdate(null)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const run = async (action, task, successMessage) => {
    setBusy(action)
    setNotice(null)
    setProblem(null)
    try {
      const result = await task()
      if (successMessage) setNotice(successMessage)
      reloadHealth()
      return result
    } catch (failure) {
      setProblem(failure)
      return null
    } finally {
      setBusy(null)
    }
  }

  const testConnection = () => run('test', async () => {
    const result = await api.health()
    if (!result.reachable) {
      throw new Error(result.connectionError || t('settings.errorConnectionTest'))
    }
    return result
  }, t('settings.noticeTest'))

  const rediscover = () => run('rediscover', async () => {
    const result = await api.rediscover()
    return result
  }, t('settings.noticeRediscover'))

  const refreshLibrary = () => run('refresh', async () => {
    await api.home(undefined, { refresh: true })
    return true
  }, t('settings.noticeRefresh'))

  const disconnect = () => run('disconnect', async () => {
    await api.disconnect()
    return true
  }, null)

  const toggleLan = () => run('lan', async () => {
    const next = !health?.network?.lanEnabled
    await api.setLan(next)
    return next
  }, health?.network?.lanEnabled
    ? t('settings.noticeLanOff')
    : t('settings.noticeLanOn'))

  const restartServer = async () => {
    setBusy('restart-server')
    setNotice(t('settings.noticeRestarting'))
    setProblem(null)
    try {
      await api.restartServer()
      const returned = await waitForServer()
      if (!returned) {
        throw new Error(t('settings.errorNoReturn'))
      }
      window.location.reload()
    } catch (failure) {
      setProblem(failure)
      setBusy(null)
    }
  }

  const stopServer = async () => {
    setBusy('stop-server')
    setProblem(null)
    try {
      const result = await api.stopServer()
      setConfirmStopServer(false)
      setNotice(t('settings.noticeStopping'))
      window.setTimeout(() => {
        window.location.href = result.controlUrl
      }, 450)
    } catch (failure) {
      setProblem(failure)
      setBusy(null)
    }
  }

  const saveUpdateAddress = () => run('update-source', async () => {
    const result = await api.setUpdateSource(updateAddress.trim())
    setUpdate((current) => (current ? { ...current, source: result.source } : current))
    setUpdateAddress(result.source?.url || '')
    return result
  }, t('settings.noticeUpdateSource'))

  const installUpdate = async () => {
    if (!updateFile && !updateAddress.trim()) return
    setBusy('update')
    setProblem(null)
    setNotice(t('settings.noticeInstalling'))

    try {
      const result = await api.installUpdate(
        updateFile ? { file: updateFile } : { url: updateAddress.trim() },
      )
      setUpdateFile(null)
      if (updateFileRef.current) updateFileRef.current.value = ''
      setNotice(t('settings.noticeInstalledRestarting', { version: result.toVersion }))

      const returned = await waitForServer(60_000)
      if (returned) {
        window.location.reload()
        return
      }

      setNotice(
        t('settings.noticeInstalledManual', { version: result.toVersion }),
      )
      setBusy(null)
    } catch (failure) {
      setProblem(failure)
      setBusy(null)
    }
  }

  const network = health?.network
  const lanUrls = network?.urls || []
  const canShare = Boolean(network?.lanEnabled && lanUrls.length)
  const localClient = network?.localClient !== false
  const control = health?.control
  const controlsAvailable = Boolean(control?.available)
  const online = health?.reachable
  const serverName = health?.server?.name || t('home.serverFallback')
  const accountName = health?.account?.username || health?.account?.title
  const tokenPath = health?.install
    ? '%LOCALAPPDATA%\\Nocturne\\data\\config.json'
    : 'data/config.json'

  return (
    <div className="page page--settings">
      <header className="page-header page-header--settings">
        <p className="eyebrow">{t('settings.eyebrow')}</p>
        <h1>{t('settings.heading')}</h1>
        <p className="page-header__lede">
          {t('settings.lede')}
        </p>
      </header>

      {!localClient ? (
        <div className="alert alert--info" role="status">
          <ShieldCheck size={17} />
          <div>
            <strong>{t('settings.remoteTitle')}</strong>
            <p>
              {t('settings.remoteBody')}
            </p>
          </div>
        </div>
      ) : null}

      {notice ? (
        <div className="alert alert--success alert--dismissible" role="status">
          <Check size={17} />
          <p>{notice}</p>
          <button type="button" onClick={() => setNotice(null)} aria-label={t('settings.dismiss')}>
            <X size={15} />
          </button>
        </div>
      ) : null}

      {problem ? (
        <div className="alert alert--error alert--dismissible" role="alert">
          <CircleAlert size={17} />
          <div>
            <p>{problem.message}</p>
            {problem.detail ? <small>{problem.detail}</small> : null}
          </div>
          <button type="button" onClick={() => setProblem(null)} aria-label={t('settings.dismissError')}>
            <X size={15} />
          </button>
        </div>
      ) : null}

      <div className="settings-grid">
        <section className="settings-card settings-card--language">
          <div className="settings-card__heading">
            <span className="settings-icon"><Languages size={19} /></span>
            <div>
              <p className="eyebrow">{t('settings.languageEyebrow')}</p>
              <h2>{t('settings.languageTitle')}</h2>
            </div>
          </div>
          <p className="settings-card__copy">{t('settings.languageCopy')}</p>
          <label className="field settings-language">
            <span>{t('settings.languageLabel')}</span>
            <select
              className="select"
              value={locale}
              onChange={(event) => setLocale(event.target.value)}
              aria-label={t('settings.languageLabel')}
            >
              {languages.map((language) => (
                <option key={language.code} value={language.code}>{language.name}</option>
              ))}
            </select>
          </label>
        </section>

        <section className="settings-card settings-card--connection">
          <div className="settings-card__heading">
            <span className="settings-icon"><Server size={19} /></span>
            <div>
              <p className="eyebrow">{t('settings.connection')}</p>
              <h2>{serverName}</h2>
            </div>
            <span className={`status-pill ${online ? 'is-online' : 'is-offline'}`}>
              <span className={`status-dot ${online ? 'status-dot--online' : 'status-dot--offline'}`} />
              {online ? t('settings.online') : t('settings.offline')}
            </span>
          </div>

          <dl className="settings-details">
            <div>
              <dt>{t('settings.account')}</dt>
              <dd>{accountName || t('settings.accountConnected')}</dd>
            </div>
            <div>
              <dt>{t('settings.serverVersion')}</dt>
              <dd>{health?.server?.version || t('common.unknown')}</dd>
            </div>
            <div>
              <dt>{t('settings.localAddress')}</dt>
              <dd className="mono">{health?.server?.uri || t('common.notAvailable')}</dd>
            </div>
            <div>
              <dt>{t('settings.authentication')}</dt>
              <dd className="settings-detail__secure">
                <ShieldCheck size={14} />
                {t('settings.tokenKept')}
              </dd>
            </div>
          </dl>

          <div className="settings-actions">
            <button
              type="button"
              className="button button--secondary button--small"
              onClick={testConnection}
              disabled={Boolean(busy)}
            >
              {busy === 'test' ? <LoaderCircle size={15} className="spin" /> : <RefreshCw size={15} />}
              {t('settings.testConnection')}
            </button>
            <button
              type="button"
              className="button button--secondary button--small"
              onClick={rediscover}
              disabled={Boolean(busy) || !localClient}
              title={localClient ? undefined : t('settings.changeOnPc')}
            >
              {busy === 'rediscover' ? <LoaderCircle size={15} className="spin" /> : <RotateCcw size={15} />}
              {t('settings.rediscover')}
            </button>
            <button
              type="button"
              className="button button--secondary button--small"
              onClick={refreshLibrary}
              disabled={Boolean(busy)}
            >
              {busy === 'refresh' ? <LoaderCircle size={15} className="spin" /> : <RefreshCw size={15} />}
              {t('settings.refreshLibrary')}
            </button>
          </div>
        </section>

        <section className="settings-card settings-card--network">
          <div className="settings-card__heading">
            <span className="settings-icon">
              {network?.lanEnabled ? <Wifi size={19} /> : <WifiOff size={19} />}
            </span>
            <div>
              <p className="eyebrow">{t('settings.network')}</p>
              <h2>{t('settings.networkTitle')}</h2>
            </div>
            <button
              type="button"
              className={`settings-switch${network?.lanEnabled ? ' is-on' : ''}`}
              role="switch"
              aria-checked={Boolean(network?.lanEnabled)}
              aria-label={t('settings.allowLanAria')}
              onClick={toggleLan}
              disabled={Boolean(busy) || !localClient}
              title={localClient ? undefined : t('settings.changeOnPc')}
            >
              <span className="settings-switch__knob" />
            </button>
          </div>
          <p className="settings-card__copy">
            {t('settings.networkCopy')}
          </p>
          {network?.lanEnabled ? (
            canShare ? (
              <>
                <p className="settings-card__label">{t('settings.lanAddresses')}</p>
                <ul className="settings-urls">
                  {lanUrls.map((url) => (
                    <li key={url}>
                      <a href={url} target="_blank" rel="noreferrer">{url}</a>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="settings-card__footnote">
                {t('settings.lanNoAddress')}
              </p>
            )
          ) : (
            <p className="settings-card__footnote">
              {t('settings.lanOffNote')}
            </p>
          )}
          <p className="settings-card__footnote">
            {t('settings.lanTrustNote')}
          </p>
        </section>

        <section className="settings-card">
          <div className="settings-card__heading">
            <span className="settings-icon"><MonitorPlay size={19} /></span>
            <div>
              <p className="eyebrow">{t('settings.playback')}</p>
              <h2>{t('settings.playbackTitle')}</h2>
            </div>
          </div>
          <p className="settings-card__copy">
            {t('settings.playbackCopy')}
          </p>
          <ul className="settings-list">
            <li>{t('settings.playbackList1')}</li>
            <li>{t('settings.playbackList2')}</li>
            <li>{t('settings.playbackList3')}</li>
          </ul>
          <a
            className="small-link"
            href={health?.server?.uri ? `${health.server.uri}/web` : 'http://127.0.0.1:32400/web'}
            target="_blank"
            rel="noreferrer"
          >
            {t('settings.openPlexWeb')}
            <ExternalLink size={12} />
          </a>
        </section>

        <section className="settings-card">
          <div className="settings-card__heading">
            <span className="settings-icon"><ShieldCheck size={19} /></span>
            <div>
              <p className="eyebrow">{t('settings.privacy')}</p>
              <h2>{t('settings.privacyTitle')}</h2>
            </div>
          </div>
          <p className="settings-card__copy">
            {t('settings.privacyCopy', { path: tokenPath })}
          </p>
          <p className="settings-card__footnote">
            {t('settings.privacyNote')}
          </p>
        </section>

        <section className="settings-card">
          <div className="settings-card__heading">
            <span className="settings-icon"><Laptop size={19} /></span>
            <div>
              <p className="eyebrow">{t('settings.desktop')}</p>
              <h2>{t('settings.desktopTitle')}</h2>
            </div>
          </div>
          {health?.install ? (
            <>
              <p className="settings-card__copy">
                {t('settings.desktopInstalledCopy')}
              </p>
              <dl className="settings-details">
                <div>
                  <dt>{t('settings.version')}</dt>
                  <dd>{health.install.version || t('common.unknown')}</dd>
                </div>
                <div>
                  <dt>{t('settings.startsWithWindows')}</dt>
                  <dd>{health.install.runAtLogin ? t('common.yes') : t('common.no')}</dd>
                </div>
                <div>
                  <dt>{t('settings.localPort')}</dt>
                  <dd>{health.install.port || t('settings.defaultPort')}</dd>
                </div>
                <div>
                  <dt>{t('settings.appData')}</dt>
                  <dd className="mono">{health.install.dataDir || t('common.notAvailable')}</dd>
                </div>
              </dl>
              <p className="settings-card__footnote">
                {t('settings.desktopInstalledNote', { dir: health.install.dataDir || t('settings.desktop_app_data_fallback') })}
              </p>
            </>
          ) : (
            <>
              <p className="settings-card__copy">
                {t('settings.desktopCopy')}
              </p>
              <ol className="settings-steps">
                <li>{t('settings.step1')}</li>
                <li>{t('settings.step2')}</li>
                <li>{t('settings.step3')}</li>
                <li>{t('settings.step4')}</li>
              </ol>
              <p className="settings-card__footnote">
                {t('settings.desktopNote')}
              </p>
            </>
          )}
        </section>
        <section className="settings-card settings-card--server">
          <div className="settings-card__heading">
            <span className="settings-icon"><Power size={19} /></span>
            <div>
              <p className="eyebrow">{t('settings.localServer')}</p>
              <h2>{t('settings.serverControls')}</h2>
            </div>
            <span className={`status-pill ${controlsAvailable ? 'is-online' : 'is-offline'}`}>
              <span className={`status-dot ${controlsAvailable ? 'status-dot--online' : 'status-dot--offline'}`} />
              {controlsAvailable ? t('settings.running') : t('settings.notManaged')}
            </span>
          </div>
          <p className="settings-card__copy">
            {t('settings.serverCopy')}
          </p>
          {controlsAvailable ? (
            <>
              <div className="settings-actions">
                <button
                  type="button"
                  className="button button--secondary button--small"
                  onClick={restartServer}
                  disabled={Boolean(busy) || !localClient}
                  title={localClient ? undefined : t('settings.restartOnPc')}
                >
                  {busy === 'restart-server'
                    ? <LoaderCircle size={15} className="spin" />
                    : <RotateCw size={15} />}
                  {t('settings.restartServer')}
                </button>
                <button
                  type="button"
                  className="button button--danger-outline button--small"
                  onClick={() => setConfirmStopServer(true)}
                  disabled={Boolean(busy) || !localClient}
                  title={localClient ? undefined : t('settings.stopOnPc')}
                >
                  <Power size={15} />
                  {t('settings.stopServer')}
                </button>
              </div>
              {confirmStopServer ? (
                <div className="settings-confirm">
                  <p>{t('settings.stopConfirm')}</p>
                  <div>
                    <button
                      type="button"
                      className="button button--danger button--small"
                      onClick={stopServer}
                      disabled={busy === 'stop-server'}
                    >
                      {busy === 'stop-server'
                        ? <LoaderCircle size={15} className="spin" />
                        : <Power size={15} />}
                      {t('settings.stopYes')}
                    </button>
                    <button
                      type="button"
                      className="button button--ghost button--small"
                      onClick={() => setConfirmStopServer(false)}
                      disabled={busy === 'stop-server'}
                    >
                      {t('common.cancel')}
                    </button>
                  </div>
                </div>
              ) : null}
              <p className="settings-card__footnote">
                {t('settings.controlPage', { url: control.url })}
              </p>
            </>
          ) : (
            <p className="settings-card__footnote">
              {t('settings.serverControlsUnavailable')}
            </p>
          )}
        </section>
        <section className="settings-card settings-card--updates">
          <div className="settings-card__heading">
            <span className="settings-icon"><Download size={19} /></span>
            <div>
              <p className="eyebrow">{t('settings.updates')}</p>
              <h2>{t('settings.updatesTitle')}</h2>
            </div>
            <span className="settings-card__label">
              {update?.version ? `v${update.version}` : t('settings.versionUnknown')}
            </span>
          </div>
          <p className="settings-card__copy">
            {t('settings.updatesCopy')}
          </p>
          {update?.canInstall ? (
            <>
              <div className="settings-actions">
                <label className="button button--secondary button--small settings-update-pick">
                  <Upload size={15} />
                  {updateFile
                    ? (updateFile.name.length > 28
                      ? `${updateFile.name.slice(0, 26)}…`
                      : updateFile.name)
                    : t('settings.choosePackage')}
                  <input
                    ref={updateFileRef}
                    type="file"
                    accept=".zip,application/zip,application/x-zip-compressed"
                    onChange={(event) => {
                      setUpdateFile(event.target.files?.[0] || null)
                      setNotice(null)
                      setProblem(null)
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="button button--primary button--small"
                  onClick={installUpdate}
                  disabled={Boolean(busy) || (!updateFile && !updateAddress.trim())}
                >
                  {busy === 'update'
                    ? <LoaderCircle size={15} className="spin" />
                    : <Download size={15} />}
                  {t('settings.installUpdate')}
                </button>
              </div>
              <div className="settings-update-source">
                <label htmlFor="update-address">
                  {t('settings.updateAddress')} <small>{t('common.optional')}</small>
                </label>
                <div>
                  <input
                    id="update-address"
                    type="url"
                    inputMode="url"
                    spellCheck={false}
                    placeholder={t('settings.updates_address_placeholder')}
                    value={updateAddress}
                    onChange={(event) => setUpdateAddress(event.target.value)}
                    disabled={Boolean(busy)}
                  />
                  <button
                    type="button"
                    className="button button--ghost button--small"
                    onClick={saveUpdateAddress}
                    disabled={Boolean(busy) || updateAddress.trim() === (update?.source?.url || '')}
                  >
                    {busy === 'update-source'
                      ? <LoaderCircle size={15} className="spin" />
                      : <Check size={15} />}
                    {t('common.save')}
                  </button>
                </div>
              </div>
              <p className="settings-card__footnote">
                {t('settings.updatePackagesNote')}
              </p>
            </>
          ) : (
            <p className="settings-card__footnote">
              {update?.reason
                || t('settings.updateFallback')}
            </p>
          )}
        </section>
      </div>

      <section className="settings-danger">
        <div>
          <p className="eyebrow">{t('settings.dangerZone')}</p>
          <h2>{t('settings.disconnectTitle')}</h2>
          <p>
            {t('settings.disconnectCopy')}
          </p>
        </div>
        {confirmDisconnect ? (
          <div className="settings-confirm">
            <p>{t('settings.disconnectConfirm')}</p>
            <div>
              <button
                type="button"
                className="button button--danger button--small"
                onClick={disconnect}
                disabled={busy === 'disconnect' || !localClient}
              >
                {busy === 'disconnect' ? <LoaderCircle size={15} className="spin" /> : <Unplug size={15} />}
                {t('settings.disconnectYes')}
              </button>
              <button
                type="button"
                className="button button--ghost button--small"
                onClick={() => setConfirmDisconnect(false)}
                disabled={busy === 'disconnect'}
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="button button--danger-outline button--small"
            onClick={() => setConfirmDisconnect(true)}
            disabled={!localClient}
            title={localClient ? undefined : t('settings.changeOnPc')}
          >
            <Unplug size={15} />
            {t('settings.disconnectPlex')}
          </button>
        )}
      </section>

    </div>
  )
}
