import { useCallback, useEffect, useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Route, Routes } from 'react-router-dom'
import { api } from './api.js'
import { NocturneContext } from './app-context.js'
import { AppShell } from './components/AppShell.jsx'
import { NetflixMark } from './components/Logo.jsx'
import { useRemote } from './hooks/useRemote.js'
import { useI18n } from './i18n/index.jsx'
import { HomePage } from './pages/HomePage.jsx'
import { LanguagesPage, LibraryPage } from './pages/LibraryPage.jsx'
import { MyListPage } from './pages/MyListPage.jsx'
import { NotFoundPage } from './pages/NotFoundPage.jsx'
import { PlayerProvider } from './player/PlayerProvider.jsx'
import { SearchPage } from './pages/SearchPage.jsx'
import { SettingsPage } from './pages/SettingsPage.jsx'
import { SetupPage } from './pages/SetupPage.jsx'
import { TitlePage } from './pages/TitlePage.jsx'

function Splash() {
  const { t } = useI18n()
  return (
    <div className="boot-screen" role="status" aria-live="polite">
      <div className="boot-screen__halo" aria-hidden="true">
        <NetflixMark size={58} />
      </div>
      <p className="boot-screen__word">{t('app.brand_word')}</p>
      <p className="boot-screen__label">{t('app.preparing')}<span className="boot-screen__dots" aria-hidden="true">…</span></p>
    </div>
  )
}

function BootError({ error, onRetry }) {
  const { t } = useI18n()
  return (
    <div className="boot-screen boot-screen--error">
      <div className="boot-screen__halo" aria-hidden="true">
        <NetflixMark size={50} />
      </div>
      <p className="eyebrow">{t('app.serverOffline')}</p>
      <h1>{t('app.bootErrorTitle')}</h1>
      <p>{error?.message || t('app.bootErrorBody')}</p>
      <div className="boot-error__help">
        <p>{t('app.bootErrorHelp')}</p>
        <code>npm run dev</code>
        <p>{t('app.bootErrorOpen', { url: 'http://127.0.0.1:5174' })}</p>
      </div>
      <button type="button" className="button button--primary" onClick={onRetry}>
        <RefreshCw size={16} aria-hidden="true" />
        {t('app.tryAgain')}
      </button>
    </div>
  )
}

export default function App() {
  const { t } = useI18n()
  const healthRequest = useCallback((signal) => api.health(signal), [])
  const {
    data: health,
    error: healthError,
    loading: healthLoading,
    reload: reloadHealth,
  } = useRemote(healthRequest)
  const [libraries, setLibraries] = useState([])
  const [librariesNonce, setLibrariesNonce] = useState(0)

  const reloadLibraries = useCallback(() => {
    setLibrariesNonce((value) => value + 1)
  }, [])

  useEffect(() => {
    if (!health?.configured || !health?.reachable) {
      setLibraries([])
      return undefined
    }

    const controller = new AbortController()
    let active = true
    api.libraries(controller.signal)
      .then((result) => {
        if (!active) return
        setLibraries(result.libraries || [])
      })
      .catch((failure) => {
        if (!active || failure?.name === 'AbortError') return
        setLibraries([])
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [health?.configured, health?.reachable, librariesNonce])

  const contextValue = useMemo(() => ({
    health,
    healthError,
    healthLoading,
    reloadHealth,
    libraries,
    reloadLibraries,
  }), [health, healthError, healthLoading, reloadHealth, libraries, reloadLibraries])

  if (!health && healthLoading) return <Splash />

  if (!health && healthError) {
    return <BootError error={healthError} onRetry={reloadHealth} />
  }

  if (!health) return <Splash />

  if (!health.configured) {
    return <SetupPage onConnected={reloadHealth} />
  }

  if (health.authError) {
    return (
      <SetupPage
        onConnected={reloadHealth}
        reason={health.connectionError || t('app.tokenRejected')}
      />
    )
  }

  return (
    <NocturneContext.Provider value={contextValue}>
      <PlayerProvider>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<HomePage />} />
            <Route path="shows" element={<LibraryPage mode="show" />} />
            <Route path="movies" element={<LibraryPage mode="movie" />} />
            <Route path="new-popular" element={<HomePage variant="new-popular" />} />
            <Route path="kids" element={<HomePage variant="kids" />} />
            <Route path="languages" element={<LanguagesPage />} />
            <Route path="library/:key" element={<LibraryPage />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="my-list" element={<MyListPage />} />
            <Route path="title/:key" element={<TitlePage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </PlayerProvider>
    </NocturneContext.Provider>
  )
}
