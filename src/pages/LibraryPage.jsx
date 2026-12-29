import { useCallback, useEffect, useState } from 'react'
import { Languages, Library, LoaderCircle } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { api } from '../api.js'
import { usePageTitle } from '../hooks/usePageTitle.js'
import { MediaCard } from '../components/MediaCard.jsx'
import { GridSkeleton } from '../components/Skeleton.jsx'
import { EmptyState, ErrorState } from '../components/StateMessage.jsx'
import { useI18n } from '../i18n/index.jsx'

const SORT_OPTIONS = [
  { value: 'recent', labelKey: 'library.sortRecent' },
  { value: 'title', labelKey: 'library.sortTitle' },
  { value: 'rating', labelKey: 'library.sortRating' },
  { value: 'year', labelKey: 'library.sortYear' },
]

function appendUnique(current, incoming) {
  const seen = new Set(current.map((item) => item.ratingKey))
  return [...current, ...incoming.filter((item) => !seen.has(item.ratingKey))]
}

export function LibraryPage({ mode = 'section' }) {
  const { t } = useI18n()
  const { key } = useParams()
  const [sort, setSort] = useState('recent')
  const [page, setPage] = useState(null)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [loadMoreError, setLoadMoreError] = useState(null)
  const catalogMode = mode === 'show' || mode === 'movie'
  const title = catalogMode
    ? t(mode === 'show' ? 'nav.tvShows' : 'nav.movies')
    : page?.library?.title || t('library.title')

  usePageTitle(title)

  const requestPage = useCallback((start, signal) => {
    if (catalogMode) return api.homeAll(mode, { sort, start, size: 60 }, signal)
    if (!key) return Promise.resolve(null)
    return api.library(key, { sort, start, size: 60 }, signal)
  }, [catalogMode, key, mode, sort])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setLoading(true)
    setError(null)
    setLoadMoreError(null)
    setItems([])
    setPage(null)

    if (mode === 'section' && !key) {
      setLoading(false)
      return () => {
        active = false
        controller.abort()
      }
    }

    requestPage(0, controller.signal)
      .then((result) => {
        if (!active) return
        setPage(result)
        setItems(result?.items || [])
        setLoading(false)
      })
      .catch((failure) => {
        if (!active || failure?.name === 'AbortError') return
        setError(failure)
        setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [key, mode, reloadToken, requestPage])

  const loadMore = useCallback(async () => {
    if (loadingMore || !page) return
    setLoadingMore(true)
    setLoadMoreError(null)
    const start = page.nextStart ?? items.length

    try {
      const result = await requestPage(start)
      setItems((current) => appendUnique(current, result?.items || []))
      setPage(result)
    } catch (failure) {
      setLoadMoreError(failure)
    } finally {
      setLoadingMore(false)
    }
  }, [items.length, loadingMore, page, requestPage])

  const total = page?.totalSize ?? items.length
  const hasMore = Boolean(page?.hasMore ?? (items.length < total))
  const isShow = catalogMode ? mode === 'show' : page?.library?.type === 'show'

  if (loading) {
    return (
      <div className="page page--library">
        <header className="page-header">
          <h1>{title}</h1>
        </header>
        <GridSkeleton count={12} />
      </div>
    )
  }

  if (error) {
    return (
      <div className="page page--state">
        <ErrorState error={error} onRetry={() => setReloadToken((value) => value + 1)} />
      </div>
    )
  }

  return (
    <div className="page page--library">
      <header className="page-header page-header--split">
        <div>
          <h1>{title}</h1>
          <p className="page-header__meta">
            {total ? `${total.toLocaleString()} ${isShow ? t('common.series') : t('common.films')}` : t('library.noTitles')}
          </p>
        </div>
        <label className="select-wrap">
          <span className="sr-only">{t('library.sortAria')}</span>
          <select
            className="select"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
            ))}
          </select>
        </label>
      </header>

      {items.length ? (
        <>
          <div className="poster-grid">
            {items.map((item, index) => (
              <MediaCard
                key={item.ratingKey}
                item={item}
                layout="landscape"
                variant="grid"
                index={index}
              />
            ))}
          </div>

          <div className="library-footer">
            <p>
              {t('library.showing', { shown: items.length.toLocaleString(), total: total.toLocaleString() })}
            </p>
            {hasMore ? (
              <button
                type="button"
                className="button button--secondary"
                onClick={loadMore}
                disabled={loadingMore}
              >
                {loadingMore ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : null}
                {loadingMore ? t('common.loadingMore') : t('common.loadMore')}
              </button>
            ) : null}
            {loadMoreError ? (
              <p className="form-error" role="alert">{loadMoreError.message}</p>
            ) : null}
          </div>
        </>
      ) : (
        <EmptyState
          icon={Library}
          title={t(isShow ? 'library.emptyTitleSeries' : 'library.emptyTitleFilm')}
          message={t('library.emptyMessage')}
        />
      )}
    </div>
  )
}

export function LanguagesPage() {
  const { t } = useI18n()
  const [language, setLanguage] = useState('')
  const [page, setPage] = useState(null)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState(null)
  const [loadMoreError, setLoadMoreError] = useState(null)
  const [reloadToken, setReloadToken] = useState(0)

  usePageTitle(t('languages.title'))

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setLoading(true)
    setError(null)
    setLoadMoreError(null)
    setItems([])
    setPage(null)

    api.languages({ language, start: 0, size: 60 }, controller.signal)
      .then((result) => {
        if (!active) return
        setPage(result)
        setItems(result.items || [])
        setLoading(false)
      })
      .catch((failure) => {
        if (!active || failure?.name === 'AbortError') return
        setError(failure)
        setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [language, reloadToken])

  const loadMore = useCallback(async () => {
    if (loadingMore || !page) return
    setLoadingMore(true)
    setLoadMoreError(null)
    const start = page.nextStart ?? items.length

    try {
      const result = await api.languages({ language, start, size: 60 })
      setItems((current) => appendUnique(current, result.items || []))
      setPage(result)
    } catch (failure) {
      setLoadMoreError(failure)
    } finally {
      setLoadingMore(false)
    }
  }, [items.length, language, loadingMore, page])

  const hasLanguageData = Boolean(page?.languages?.length)
  const total = hasLanguageData ? page?.totalSize ?? items.length : 0
  const hasMore = hasLanguageData && Boolean(page?.hasMore ?? (items.length < total))

  if (loading) {
    return (
      <div className="page page--languages">
        <header className="page-header"><h1>{t('languages.title')}</h1></header>
        <GridSkeleton count={12} />
      </div>
    )
  }

  if (error) {
    return (
      <div className="page page--state">
        <ErrorState error={error} onRetry={() => setReloadToken((value) => value + 1)} />
      </div>
    )
  }

  return (
    <div className="page page--languages">
      <header className="page-header page-header--split">
        <div>
          <h1>{t('languages.title')}</h1>
          <p className="page-header__meta">
            {total ? `${total.toLocaleString()} ${t('common.titles')}` : t('library.noTitles')}
          </p>
        </div>
        <label className="select-wrap languages-select">
          <span>{t('languages.label')}</span>
          <select
            className="select"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
          >
            <option value="">{t('languages.all')}</option>
            {(page?.languages || []).map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </label>
      </header>

      {hasLanguageData && items.length ? (
        <>
          <div className="poster-grid">
            {items.map((item, index) => (
              <MediaCard
                key={item.ratingKey}
                item={item}
                layout="landscape"
                variant="grid"
                index={index}
              />
            ))}
          </div>
          <div className="library-footer">
            <p>
              {t('library.showing', { shown: items.length.toLocaleString(), total: total.toLocaleString() })}
            </p>
            {hasMore ? (
              <button
                type="button"
                className="button button--secondary"
                onClick={loadMore}
                disabled={loadingMore}
              >
                {loadingMore ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : null}
                {loadingMore ? t('common.loadingMore') : t('common.loadMore')}
              </button>
            ) : null}
            {loadMoreError ? <p className="form-error" role="alert">{loadMoreError.message}</p> : null}
          </div>
        </>
      ) : (
        <EmptyState
          icon={Languages}
          title={t('languages.emptyTitle')}
          message={t('languages.emptyMessage')}
        />
      )}
    </div>
  )
}
