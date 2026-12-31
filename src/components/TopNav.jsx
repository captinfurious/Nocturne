import { useCallback, useEffect, useRef, useState } from 'react'
import { Bell, ChevronDown, Menu, Search, X } from 'lucide-react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { useNocturne } from '../app-context.js'
import { useI18n } from '../i18n/index.jsx'
import {
  DEFAULT_AVATARS as AVATARS,
  avatarSrc,
  clearSelectedProfile,
  profileDisplayName,
  updateProfile,
  useProfileState,
} from '../lib/profiles.js'
import { NetflixBrand } from './Logo.jsx'

const NAV_LINKS = [
  ['nav.home', '/'],
  ['nav.tvShows', '/shows'],
  ['nav.movies', '/movies'],
  ['nav.newPopular', '/new-popular'],
  ['nav.myList', '/my-list'],
  ['nav.browseLanguages', '/languages'],
]

function handleMenuKeyDown(event) {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
  const items = Array.from(event.currentTarget.querySelectorAll(
    '[role="menuitem"], [role="menuitemradio"]',
  )).filter((item) => !item.hasAttribute('disabled'))
  if (!items.length) return

  event.preventDefault()
  const current = items.indexOf(document.activeElement)
  let next = 0
  if (event.key === 'ArrowDown') next = (current + 1 + items.length) % items.length
  if (event.key === 'ArrowUp') next = current < 0 ? items.length - 1 : (current - 1 + items.length) % items.length
  if (event.key === 'End') next = items.length - 1
  items[next].focus()
}

export function TopNav({ onSwitchProfile }) {
  const { t } = useI18n()
  const { reloadHealth } = useNocturne()
  const { profiles, activeId } = useProfileState()
  const activeIndex = Math.max(0, profiles.findIndex((profile) => profile.id === activeId))
  const activeProfile = profiles[activeIndex] || profiles[0]
  const avatar = activeProfile?.avatar || AVATARS[0]
  const navigate = useNavigate()
  const location = useLocation()
  const searchRef = useRef(null)
  const searchTriggerRef = useRef(null)
  const browseRef = useRef(null)
  const browseButtonRef = useRef(null)
  const browseMenuRef = useRef(null)
  const profileRef = useRef(null)
  const profileButtonRef = useRef(null)
  const profileMenuRef = useRef(null)
  const notificationsRef = useRef(null)
  const notificationsButtonRef = useRef(null)
  const [scrolled, setScrolled] = useState(false)
  const [term, setTerm] = useState('')
  const [searchOpen, setSearchOpen] = useState(location.pathname === '/search')
  const [openMenu, setOpenMenu] = useState(null)
  const [browseOpen, setBrowseOpen] = useState(false)
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState(false)

  const openSearch = useCallback(() => {
    setSearchOpen(true)
    window.requestAnimationFrame(() => searchRef.current?.focus())
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setBrowseOpen(false)
    setOpenMenu(null)
    setAvatarPickerOpen(false)
    setSignOutError(false)
    if (location.pathname !== '/search') return
    setSearchOpen(true)
    setTerm(new URLSearchParams(location.search).get('q') || '')
  }, [location.pathname, location.search])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target
      const typing = target instanceof HTMLElement && (
        target.tagName === 'INPUT'
        || target.tagName === 'TEXTAREA'
        || target.tagName === 'SELECT'
        || target.isContentEditable
      )
      if (typing) return
      event.preventDefault()
      if (window.matchMedia('(min-width: 951px)').matches) {
        openSearch()
        return
      }
      navigate('/search')
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [navigate, openSearch])

  useEffect(() => {
    if (!browseOpen) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [browseOpen])

  useEffect(() => {
    const media = window.matchMedia('(min-width: 951px)')
    const onChange = (event) => {
      if (event.matches) setBrowseOpen(false)
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (openMenu !== 'profile' && !browseOpen) return undefined
    const frame = window.requestAnimationFrame(() => {
      if (browseOpen) {
        browseMenuRef.current?.querySelector('[role="menuitem"]')?.focus()
        return
      }
      profileMenuRef.current?.querySelector('[role="menuitem"]')?.focus()
    })
    return () => window.cancelAnimationFrame(frame)
  }, [openMenu, browseOpen])

  useEffect(() => {
    if (!openMenu && !browseOpen) return undefined

    const onPointerDown = (event) => {
      if (openMenu === 'profile' && !profileRef.current?.contains(event.target)) {
        setOpenMenu(null)
        setAvatarPickerOpen(false)
        profileButtonRef.current?.focus()
      }
      if (openMenu === 'notifications' && !notificationsRef.current?.contains(event.target)) {
        setOpenMenu(null)
        notificationsButtonRef.current?.focus()
      }
      if (browseOpen && !browseRef.current?.contains(event.target)) {
        setBrowseOpen(false)
        browseButtonRef.current?.focus()
      }
    }

    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      if (browseOpen) {
        setBrowseOpen(false)
        browseButtonRef.current?.focus()
        return
      }
      if (openMenu === 'profile') {
        setOpenMenu(null)
        setAvatarPickerOpen(false)
        profileButtonRef.current?.focus()
        return
      }
      if (openMenu === 'notifications') {
        setOpenMenu(null)
        notificationsButtonRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [openMenu, browseOpen])

  const closeSearch = () => {
    if (location.pathname === '/search') return
    setSearchOpen(false)
    window.requestAnimationFrame(() => searchTriggerRef.current?.focus())
  }

  const submitSearch = (event) => {
    event.preventDefault()
    const query = term.trim()
    setSearchOpen(true)
    navigate(query ? `/search?q=${encodeURIComponent(query)}` : '/search')
  }

  const toggleMenu = (menu) => {
    setOpenMenu(openMenu === menu ? null : menu)
    setBrowseOpen(false)
    setAvatarPickerOpen(false)
    setSignOutError(false)
  }

  const toggleBrowse = () => {
    setBrowseOpen(!browseOpen)
    setOpenMenu(null)
    setAvatarPickerOpen(false)
  }

  const selectAvatar = (filename) => {
    if (!AVATARS.includes(filename)) return
    updateProfile(activeId, { avatar: filename })
  }

  const switchProfile = () => {
    clearSelectedProfile()
    setOpenMenu(null)
    setAvatarPickerOpen(false)
    onSwitchProfile?.()
  }

  const signOut = async () => {
    if (signingOut) return
    setSigningOut(true)
    setSignOutError(false)
    try {
      await api.disconnect()
      await reloadHealth()
      setOpenMenu(null)
      setAvatarPickerOpen(false)
      setSigningOut(false)
      profileButtonRef.current?.focus()
    } catch {
      setSignOutError(true)
      setSigningOut(false)
    }
  }

  const navClass = (to) => ({ isActive }) => (
    `topnav__link${isActive && location.pathname === to ? ' is-active' : ''}`
  )

  return (
    <header className={`topnav${scrolled ? ' is-scrolled' : ''}`}>
      <Link to="/" className="topnav__brand" aria-label={t('nav.homeAria')}>
        <NetflixBrand />
      </Link>

      <div className="topnav__browse" ref={browseRef}>
        <button
          ref={browseButtonRef}
          type="button"
          className="topnav__browse-trigger"
          aria-expanded={browseOpen}
          aria-haspopup="menu"
          aria-controls={browseOpen ? 'browse-menu' : undefined}
          onClick={toggleBrowse}
        >
          {browseOpen ? (
            <X size={24} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Menu size={24} strokeWidth={2} aria-hidden="true" />
          )}
          <span>{t('nav.browse')}</span>
        </button>
        {browseOpen ? (
          <div
            ref={browseMenuRef}
            id="browse-menu"
            className="profile-menu topnav__browse-menu"
            role="menu"
            aria-label={t('nav.browse')}
            onKeyDown={handleMenuKeyDown}
          >
            {NAV_LINKS.map(([label, to]) => (
              <NavLink
                key={to}
                to={to}
                end
                role="menuitem"
                className={`profile-menu__item${location.pathname === to ? ' is-active' : ''}`}
              >
                {t(label)}
              </NavLink>
            ))}
          </div>
        ) : null}
      </div>

      <nav className="topnav__links" aria-label={t('nav.mainNav')}>
        {NAV_LINKS.map(([label, to]) => (
          <NavLink key={to} to={to} end className={navClass(to)}>{t(label)}</NavLink>
        ))}
      </nav>

      <div className="topnav__actions">
        {searchOpen ? (
          <form className="nav-search is-open" onSubmit={submitSearch} role="search">
            <Search size={24} className="nav-search__icon" strokeWidth={2} aria-hidden="true" />
            <label className="sr-only" htmlFor="netflix-search-input">{t('nav.searchAria')}</label>
            <input
              ref={searchRef}
              id="netflix-search-input"
              type="search"
              className="nav-search__input"
              placeholder={t('nav.searchPlaceholder')}
              aria-label={t('nav.searchAria')}
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => {
                if (!term.trim() && location.pathname !== '/search') setSearchOpen(false)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') closeSearch()
              }}
              autoComplete="off"
              spellCheck="false"
            />
          </form>
        ) : (
          <form className="nav-search" onSubmit={submitSearch} role="search">
            <button
              ref={searchTriggerRef}
              type="button"
              className="icon-button nav-search__trigger"
              aria-label={t('nav.searchAria')}
              onClick={openSearch}
              onFocus={openSearch}
            >
              <Search size={24} strokeWidth={2} aria-hidden="true" />
            </button>
          </form>
        )}

        <Link to="/search" className="nav-search__compact icon-button" aria-label={t('nav.searchAria')}>
          <Search size={24} strokeWidth={2} aria-hidden="true" />
        </Link>

        <Link
          to="/kids"
          className={`topnav__kids${location.pathname === '/kids' ? ' is-active' : ''}`}
        >
          {t('nav.kids')}
        </Link>

        <div className="notification-menu" ref={notificationsRef} style={{ position: 'relative' }}>
          <button
            ref={notificationsButtonRef}
            type="button"
            className="icon-button notification-button"
            aria-label={t('nav.notifications')}
            aria-expanded={openMenu === 'notifications'}
            aria-haspopup="dialog"
            aria-controls={openMenu === 'notifications' ? 'notification-panel' : undefined}
            onClick={() => toggleMenu('notifications')}
          >
            <Bell size={24} strokeWidth={2} aria-hidden="true" />
          </button>
          {openMenu === 'notifications' ? (
            <div
              id="notification-panel"
              className="notification-panel"
              role="dialog"
              aria-label={t('nav.notifications')}
            >
              <p>{t('nav.notificationsEmpty')}</p>
            </div>
          ) : null}
        </div>

        <div className="profile-button-wrapper" ref={profileRef} style={{ position: 'relative' }}>
          <button
            ref={profileButtonRef}
            type="button"
            className="profile-button"
            aria-label={t('nav.manageProfiles')}
            aria-expanded={openMenu === 'profile'}
            aria-haspopup="menu"
            aria-controls={openMenu === 'profile' ? 'profile-menu' : undefined}
            onClick={() => toggleMenu('profile')}
          >
            <img
              className="profile-button__avatar"
              src={avatarSrc(avatar)}
              width="32"
              height="32"
              alt=""
            />
            <ChevronDown className="profile-button__caret" size={14} strokeWidth={2} aria-hidden="true" />
          </button>

          {openMenu === 'profile' ? (
            <div
              ref={profileMenuRef}
              id="profile-menu"
              className="profile-menu"
              role="menu"
              aria-label={t('nav.account')}
              onKeyDown={handleMenuKeyDown}
            >
              <div className="profile-menu__identity">
                <img src={avatarSrc(avatar)} width="32" height="32" alt="" />
                <span>{profileDisplayName(activeProfile, activeIndex, t)}</span>
              </div>
              <button
                type="button"
                className="profile-menu__item"
                role="menuitem"
                aria-expanded={avatarPickerOpen}
                aria-controls={avatarPickerOpen ? 'profile-avatar-picker' : undefined}
                onClick={() => setAvatarPickerOpen(!avatarPickerOpen)}
              >
                {t('nav.manageProfiles')}
              </button>

              <button
                type="button"
                className="profile-menu__item"
                role="menuitem"
                onClick={switchProfile}
              >
                {t('profiles.switchProfile')}
              </button>

              {avatarPickerOpen ? (
                <div
                  id="profile-avatar-picker"
                  className="profile-menu__avatars"
                  role="group"
                  aria-label={t('nav.switchAvatar')}
                >
                  {AVATARS.map((filename, index) => (
                    <button
                      key={filename}
                      type="button"
                      className={`profile-menu__avatar${avatar === filename ? ' is-selected' : ''}`}
                      role="menuitemradio"
                      aria-checked={avatar === filename}
                      aria-label={`${t('nav.switchAvatar')} ${index + 1}`}
                      onClick={() => selectAvatar(filename)}
                    >
                      <img
                        src={`/netflix/avatars/${filename}`}
                        width="40"
                        height="40"
                        alt=""
                      />
                    </button>
                  ))}
                </div>
              ) : null}

              <NavLink
                to="/settings"
                className="profile-menu__item"
                role="menuitem"
                onClick={() => setOpenMenu(null)}
              >
                {t('nav.account')}
              </NavLink>
              <a
                className="profile-menu__item"
                href="https://help.netflix.com/"
                target="_blank"
                rel="noreferrer"
                role="menuitem"
              >
                {t('nav.helpCenter')}
              </a>
              <button
                type="button"
                className="profile-menu__item"
                role="menuitem"
                disabled={signingOut}
                aria-busy={signingOut}
                onClick={signOut}
              >
                {signingOut ? t('common.loading') : t('nav.signOut')}
              </button>
              {signOutError ? (
                <p className="profile-menu__error" role="alert">{t('state.defaultMessage')}</p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </header>
  )
}
