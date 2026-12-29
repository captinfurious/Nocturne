import { useCallback } from 'react'
import { Clapperboard, Settings2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { usePageTitle } from '../hooks/usePageTitle.js'
import { useRemote } from '../hooks/useRemote.js'
import { useMyList } from '../lib/myList.js'
import { useI18n } from '../i18n/index.jsx'
import { Hero } from '../components/Hero.jsx'
import { MediaRow } from '../components/MediaRow.jsx'
import { HomeSkeleton } from '../components/Skeleton.jsx'
import { EmptyState, ErrorState } from '../components/StateMessage.jsx'

const NEW_POPULAR_ROWS = new Set([
  'recently-added',
  'top-10',
  'popular-movies',
  'tv-shows',
  'top-rated',
])

const KIDS_RATINGS = new Set(['G', 'TV-Y', 'TV-Y7', 'TV-Y7-FV', 'TV-G', 'PG', 'TV-PG'])

export function HomePage({ variant = 'home' }) {
  const { t } = useI18n()
  const pageTitle = variant === 'home'
    ? undefined
    : t(variant === 'kids' ? 'nav.kids' : 'nav.newPopular')
  usePageTitle(pageTitle)
  const request = useCallback((signal) => api.home(signal), [])
  const { data, loading, error, reload } = useRemote(request)
  const { items: myList } = useMyList()

  if (loading && !data) return <HomeSkeleton />

  if (error && !data) {
    return (
      <div className="page page--state">
        <ErrorState error={error} onRetry={reload} />
      </div>
    )
  }

  if (!data) return <HomeSkeleton />

  const sourceRows = variant === 'new-popular'
    ? (data.rows || []).filter((row) => NEW_POPULAR_ROWS.has(row.id))
    : data.rows || []
  const rows = variant === 'kids'
    ? sourceRows
      .map((row) => ({
        ...row,
        items: row.items.filter((item) => KIDS_RATINGS.has(item.contentRating)),
      }))
      .filter((row) => row.items.length)
    : [...sourceRows]
  const hero = variant === 'kids'
    ? rows.flatMap((row) => row.items).find((item) => item.images?.hero || item.images?.wide) || null
    : data.hero

  if (!rows.length && !hero) {
    if (variant === 'kids') {
      return (
        <div className="page page--state">
          <EmptyState
            icon={Clapperboard}
            title={t('home.kidsEmptyTitle')}
            message={t('home.kidsEmptyMessage')}
          />
        </div>
      )
    }

    return (
      <div className="page page--state">
        <EmptyState
          icon={Clapperboard}
          eyebrow={t('home.emptyEyebrow')}
          title={t('home.emptyTitle')}
          message={t('home.emptyMessage')}
          action={
            <Link className="button button--secondary" to="/settings">
              <Settings2 size={16} aria-hidden="true" />
              {t('state.openSettings')}
            </Link>
          }
        />
      </div>
    )
  }

  const movieLibrary = data.libraries?.find((library) => library.type === 'movie')
  const showLibrary = data.libraries?.find((library) => library.type === 'show')

  if (variant === 'home' && myList.length) {
    const continueIndex = rows.findIndex((row) => row.id === 'continue-watching')
    rows.splice(continueIndex >= 0 ? continueIndex + 1 : 0, 0, {
      id: 'my-list',
      title: t('home.myList'),
      layout: 'landscape',
      items: myList.slice(0, 20),
    })
  }

  return (
    <div className="page page--home">
      {hero ? (
        <Hero hero={hero} />
      ) : (
        <header className="page-header page-header--home-fallback">
          <h1>{variant === 'home' ? t('home.welcome') : pageTitle}</h1>
          {variant === 'home' ? <p>{t('home.welcomeBody')}</p> : null}
        </header>
      )}

      <div className="home-rows">
        {rows.map((row, index) => {
          let viewAllHref = null
          if (variant !== 'kids' && (row.id === 'popular-movies' || row.id === 'top-rated')) {
            viewAllHref = movieLibrary ? '/movies' : null
          }
          if (variant !== 'kids' && row.id === 'tv-shows') {
            viewAllHref = showLibrary ? '/shows' : null
          }
          if (row.id === 'my-list') {
            viewAllHref = '/my-list'
          }
          return (
            <MediaRow
              key={row.id}
              row={row}
              index={index}
              viewAllHref={viewAllHref}
            />
          )
        })}
      </div>
    </div>
  )
}
