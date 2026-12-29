import { useState } from 'react'
import { Info, Play } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { formatRuntime, formatYear } from '../lib/format.js'
import { usePlayer } from '../player/PlayerProvider.jsx'
import { useI18n } from '../i18n/index.jsx'
import { Artwork } from './Artwork.jsx'
import { NetflixMark } from './Logo.jsx'
import { InlineSpinner } from './Skeleton.jsx'

function qualityLabel(resolution, t) {
  if (!resolution) return null
  const value = String(resolution).toLowerCase()
  if (value === '4k') return '4K'
  if (value === '1080') return t('media.quality.hd')
  if (value === '720') return t('media.quality.hd')
  return String(resolution).toUpperCase()
}

export function Hero({ hero }) {
  const { t } = useI18n()
  const { openPlayer } = usePlayer()
  const navigate = useNavigate()
  const [playPending, setPlayPending] = useState(false)

  if (!hero) return null

  const isMovie = hero.type === 'movie'
  const runtime = formatRuntime(hero.duration)
  const year = formatYear(hero.year)
  const maturity = hero.contentRating || t('media.rating_unrated')
  const episodeCount = hero.type === 'show' && hero.leafCount
    ? t(hero.leafCount === 1 ? 'hero.episodeCount' : 'hero.episodesCount', { count: hero.leafCount })
    : null
  const metadata = [
    year,
    isMovie ? runtime : episodeCount,
    <span className="chip hero__maturity" key="maturity">{maturity}</span>,
    qualityLabel(hero.videoResolution, t),
  ].filter(Boolean)

  const play = async () => {
    if (playPending) return
    if (isMovie) {
      openPlayer(hero)
      return
    }

    setPlayPending(true)
    try {
      const details = await api.title(hero.ratingKey)
      if (details?.resumeEpisode) {
        openPlayer(details.resumeEpisode)
        return
      }

      const seasons = [...(details?.seasons || [])]
        .sort((left, right) => (left.index ?? 999) - (right.index ?? 999))
      const firstSeason = seasons.find((season) => season.index > 0) || seasons[0]
      const seasonData = firstSeason ? await api.season(firstSeason.ratingKey) : null
      const firstEpisode = seasonData?.episodes?.find((episode) => episode.type === 'episode')

      if (firstEpisode) {
        openPlayer(firstEpisode)
        return
      }

      navigate(`/title/${hero.ratingKey}`)
    } catch {
      navigate(`/title/${hero.ratingKey}`)
    } finally {
      setPlayPending(false)
    }
  }

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero__backdrop">
        <Artwork
          src={hero.images?.hero || hero.images?.wide}
          alt=""
          className="hero__image"
          loading="eager"
          fetchPriority="high"
          width={1920}
          height={1080}
          fallbackLabel={hero.title}
        />
        <div className="hero__wash" aria-hidden="true" />
      </div>

      <div className="hero__content">
        <p className="hero__eyebrow">
          <NetflixMark size={26} />
          <span>{t(isMovie ? 'hero.film' : 'hero.series')}</span>
        </p>

        <h1 id="hero-title" className="hero__title">{hero.title}</h1>

        <div className="hero__meta">
          {metadata.map((entry, index) => (
            <span className="hero__meta-item" key={index}>
              {index > 0 ? <span className="meta-dot" aria-hidden="true" /> : null}
              {entry}
            </span>
          ))}
        </div>

        <p className="hero__summary">
          {hero.summary || t('hero.defaultSummary')}
        </p>

        <div className="hero__actions">
          <button
            type="button"
            className="button button--primary button--large"
            onClick={play}
            disabled={playPending}
            aria-busy={playPending}
          >
            {playPending ? (
              <InlineSpinner size={24} label={t('common.loading')} />
            ) : (
              <Play size={24} fill="currentColor" strokeWidth={2} aria-hidden="true" />
            )}
            {isMovie && hero.progress > 0 ? t('common.resume') : t('common.play')}
          </button>

          <Link className="button button--glass button--large" to={`/title/${hero.ratingKey}`}>
            <Info size={24} strokeWidth={2} aria-hidden="true" />
            {t('common.moreInfo')}
          </Link>
        </div>
      </div>

      <div className="hero__ratingbox" aria-label={t('hero.ratingAria')}>
        <span>{maturity}</span>
      </div>
    </section>
  )
}
