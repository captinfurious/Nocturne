import { useEffect, useState } from 'react'
import { Film, House, ListPlus, RefreshCw, Search, Tv, WifiOff } from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useNocturne } from '../app-context.js'
import { useI18n } from '../i18n/index.jsx'
import { hasSelectedProfile } from '../lib/profiles.js'
import { AccountPicker } from './AccountPicker.jsx'
import { TopNav } from './TopNav.jsx'

const FOOTER_LINKS = [
  ['audioDescription', 'https://help.netflix.com/en/node/25079'],
  ['helpCenter', 'https://help.netflix.com/'],
  ['giftCards', 'https://www.netflix.com/gift-cards'],
  ['mediaCenter', 'https://media.netflix.com/'],
  ['investorRelations', 'https://ir.netflix.net/'],
  ['jobs', 'https://jobs.netflix.com/'],
  ['terms', 'https://help.netflix.com/legal/termsofuse'],
  ['privacy', 'https://help.netflix.com/legal/privacy'],
  ['legalNotices', 'https://help.netflix.com/legal/notices'],
  ['cookies', 'https://help.netflix.com/legal/privacy#cookies'],
  ['corporate', 'https://help.netflix.com/legal/corpinfo'],
  ['contact', 'https://help.netflix.com/en/contactus'],
]

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

function mobileNavClass({ isActive }) {
  return `mobile-nav__link${isActive ? ' is-active' : ''}`
}

export function AppShell() {
  const { t } = useI18n()
  const { health, reloadHealth } = useNocturne()
  const [profileChosen, setProfileChosen] = useState(hasSelectedProfile)

  if (!profileChosen) {
    return <AccountPicker onSelected={() => setProfileChosen(true)} />
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">{t('nav.skipToContent')}</a>
      <ScrollToTop />
      <TopNav onSwitchProfile={() => setProfileChosen(false)} />

      <main id="main-content" className="main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="site-footer__links">
          {FOOTER_LINKS.map(([key, href]) => (
            <a key={key} href={href} target="_blank" rel="noreferrer">
              {t(`footer.${key}`)}
            </a>
          ))}
        </div>
      </footer>

      {health?.configured && health.reachable === false ? (
        <div className="connection-banner" role="status">
          <WifiOff size={17} strokeWidth={2} aria-hidden="true" />
          <div>
            <strong>{t('shell.plexOfflineTitle')}</strong>
            <span>{health.connectionError || t('shell.plexOfflineBody')}</span>
          </div>
          <button type="button" className="button button--small button--secondary" onClick={reloadHealth}>
            <RefreshCw size={14} strokeWidth={2} aria-hidden="true" />
            {t('shell.retry')}
          </button>
        </div>
      ) : null}

      <nav className="mobile-nav" aria-label={t('nav.mobileNav')}>
        <NavLink to="/" end className={mobileNavClass}>
          <House size={20} strokeWidth={2} aria-hidden="true" />
          <span>{t('nav.home')}</span>
        </NavLink>
        <NavLink to="/shows" className={mobileNavClass}>
          <Tv size={20} strokeWidth={2} aria-hidden="true" />
          <span>{t('nav.tvShows')}</span>
        </NavLink>
        <NavLink to="/movies" className={mobileNavClass}>
          <Film size={20} strokeWidth={2} aria-hidden="true" />
          <span>{t('nav.movies')}</span>
        </NavLink>
        <NavLink to="/my-list" className={mobileNavClass}>
          <ListPlus size={20} strokeWidth={2} aria-hidden="true" />
          <span>{t('nav.myList')}</span>
        </NavLink>
        <NavLink to="/search" className={mobileNavClass}>
          <Search size={20} strokeWidth={2} aria-hidden="true" />
          <span>{t('nav.search')}</span>
        </NavLink>
      </nav>
    </div>
  )
}
