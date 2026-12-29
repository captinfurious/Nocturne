import { useCallback, useEffect, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api.js'
import { MediaCard } from '../components/MediaCard.jsx'
import { GridSkeleton } from '../components/Skeleton.jsx'
import { ErrorState } from '../components/StateMessage.jsx'
import { usePageTitle } from '../hooks/usePageTitle.js'
import { useRemote } from '../hooks/useRemote.js'
import { useI18n } from '../i18n/index.jsx'

export function SearchPage() {
  const { t } = useI18n()
  const [searchParams, setSearchParams] = useSearchParams()
  const q = (searchParams.get('q') || '').trim()
  const [term, setTerm] = useState(q)
  const inputRef = useRef(null)

  usePageTitle(q ? t('search.titleQuery', { query: q }) : t('search.title'))

  useEffect(() => {
    setTerm(q)
  }, [q])

  useEffect(() => {
    if (window.matchMedia('(max-width: 950px)').matches) inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = term.trim()
      if (next === q) return
      if (next) setSearchParams({ q: next }, { replace: true })
      else setSearchParams({}, { replace: true })
    }, 320)
    return () => window.clearTimeout(timer)
  }, [term, q, setSearchParams])

  const request = useCallback(
    (signal) => (q.length >= 2 ? api.search(q, signal) : Promise.resolve(null)),
    [q],
  )
  const { data, loading, error, reload } = useRemote(request)

  const resultsMatch = data?.query?.toLowerCase() === q.toLowerCase()
  const showLoading = q.length >= 2 && !error && (loading || !resultsMatch)
  const hasResults = Boolean(data && resultsMatch && data.total > 0)
  const results = hasResults ? [...(data.movies || []), ...(data.shows || [])] : []

  const submit = (event) => {
    event.preventDefault()
    const next = term.trim()
    if (next) setSearchParams({ q: next }, { replace: true })
  }

  const clear = () => {
    setTerm('')
    setSearchParams({}, { replace: true })
    inputRef.current?.focus()
  }

  return (
    <div className="page page--search">
      <h1 className="sr-only">{t('search.title')}</h1>
      <header className="search-header">
        <form className="search-form" onSubmit={submit} role="search">
          <Search size={23} className="search-form__icon" strokeWidth={2} aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            className="search-form__input"
            placeholder={t('search.placeholder')}
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            aria-label={t('search.aria')}
            autoComplete="off"
            spellCheck="false"
          />
          {term ? (
            <button
              type="button"
              className="search-form__clear"
              onClick={clear}
              aria-label={t('search.clear')}
            >
              <X size={19} strokeWidth={2} aria-hidden="true" />
            </button>
          ) : null}
        </form>
        <p className="search-header__status" aria-live="polite">
          {q.length >= 2
            ? error
              ? t('search.statusError')
              : showLoading
                ? t('search.statusSearching')
                : data?.total
                  ? t(data.total === 1 ? 'search.statusResultsOne' : 'search.statusResults', { count: data.total, query: data.query })
                  : t('search.statusNoResults', { query: q })
            : t('search.statusDefault')}
        </p>
      </header>

      {q.length < 2 ? (
        <nav className="search-suggestions" aria-label={t('search.title')}>
          <Link to="/movies" className="suggestion-card search-text-link">{t('nav.movies')}</Link>
          <Link to="/shows" className="suggestion-card search-text-link">{t('nav.tvShows')}</Link>
        </nav>
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : showLoading ? (
        <GridSkeleton count={10} />
      ) : hasResults ? (
        <div className="search-results">
          <div className="poster-grid search-results__grid">
            {results.map((item, index) => (
              <MediaCard
                key={`${item.type}-${item.ratingKey}`}
                item={item}
                layout="landscape"
                variant="grid"
                index={index}
              />
            ))}
          </div>
        </div>
      ) : (
        <section className="search-no-results" aria-labelledby="search-no-results-title">
          <h2 id="search-no-results-title">{t('search.noMatch', { query: q })}</h2>
          <p>{t('search.suggestions')}</p>
          <ul>
            <li>{t('search.suggestionKeywords')}</li>
            <li>{t('search.suggestionTitle')}</li>
            <li>{t('search.suggestionPerson')}</li>
          </ul>
        </section>
      )}
    </div>
  )
}
