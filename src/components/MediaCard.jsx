import { Check, Info, Play, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  detailHref,
  formatEpisodeCode,
  formatRemaining,
  formatRuntime,
  formatYear,
  initials,
  isPlayable,
} from '../lib/format.js'
import { useMyList } from '../lib/myList.js'
import { usePlayer } from '../player/PlayerProvider.jsx'
import { Artwork } from './Artwork.jsx'
import { useI18n } from '../i18n/index.jsx'

export function MediaCard({ item, layout = 'landscape', variant = 'rail', rank = null }) {
  const { t } = useI18n()
  const { openPlayer } = usePlayer()
  const { has, toggle } = useMyList()
  const playable = isPlayable(item)
  const href = detailHref(item)
  const episodeCode = formatEpisodeCode(item, t)
  const remaining = formatRemaining(item, t)
  const runtime = remaining || formatRuntime(item.duration)
  const progress = item.type === 'show' ? item.showProgress : item.progress
  const saved = has(item.ratingKey)
  const label = item.type === 'episode'
    ? t('card.episodeLabel', { title: item.title, meta: [episodeCode, item.episodeTitle].filter(Boolean).join(', ') })
    : item.title
  const ranked = layout === 'ranked'
  const image = ranked
    ? item.images?.poster
    : item.images?.wide || item.images?.poster
  const metadata = item.type === 'episode'
    ? [formatYear(item.year) || episodeCode, item.contentRating, runtime]
    : [formatYear(item.year), item.contentRating, runtime]

  const actions = (
    <div className="media-card__actions">
      {playable ? (
        <button
          type="button"
          className="media-card__action media-card__action--play"
          onClick={() => openPlayer(item)}
          aria-label={t(item.progress > 0 ? 'card.resumeAria' : 'card.playAria', { label })}
          title={item.progress > 0 ? t('common.resume') : t('common.play')}
        >
          <Play size={20} fill="currentColor" strokeWidth={2} aria-hidden="true" />
        </button>
      ) : null}

      <button
        type="button"
        className={`media-card__action media-card__action--list${saved ? ' is-saved' : ''}`}
        onClick={() => toggle(item)}
        aria-label={saved ? t('card.removeAria', { label }) : t('card.addAria', { label })}
        aria-pressed={saved}
        title={saved ? t('hero.removeFromList') : t('hero.addToList')}
      >
        {saved ? (
          <Check size={20} strokeWidth={2} aria-hidden="true" />
        ) : (
          <Plus size={20} strokeWidth={2} aria-hidden="true" />
        )}
      </button>

      <Link
        className="media-card__action media-card__action--info"
        to={href}
        aria-label={t('card.moreInfoAria', { label })}
        title={t('card.moreInfoTitle')}
      >
        <Info size={20} strokeWidth={2} aria-hidden="true" />
      </Link>
    </div>
  )

  return (
    <article
      className={[
        'media-card',
        `media-card--${layout}`,
        `media-card--${variant}`,
        rank ? 'media-card--ranked' : '',
        progress > 0 && progress < 0.995 ? 'has-progress' : '',
        item.type === 'episode' ? 'is-episode' : '',
      ].filter(Boolean).join(' ')}
    >
      {rank ? <span className="media-card__rank" aria-hidden="true">{rank}</span> : null}

      <Link className="media-card__main" to={href} aria-label={t('card.openAria', { label })}>
        <Artwork
          src={image}
          alt=""
          className="media-card__image"
          fallbackLabel={initials(item.title)}
          width={ranked ? 400 : 960}
          height={ranked ? 600 : 540}
        />
      </Link>

      {progress > 0 && progress < 0.995 ? (
        <span
          className="media-card__progress"
          aria-label={t('common.watchedPercent', { percent: Math.round(progress * 100) })}
        >
          <span style={{ width: `${Math.min(100, Math.max(2, progress * 100))}%` }} />
        </span>
      ) : null}

      {variant === 'grid' ? actions : null}

      <div className="media-card__overlay">
        {variant === 'rail' ? actions : null}
        <div className="media-card__info">
          <span className="media-card__meta">
            {metadata.filter(Boolean).map((entry) => (
              <span key={entry}>{entry}</span>
            ))}
          </span>
          {item.genres?.length ? (
            <span className="media-card__meta media-card__genres">
              <span>{item.genres.slice(0, 3).join(' · ')}</span>
            </span>
          ) : null}
        </div>
      </div>

      {variant === 'grid' ? (
        <div className="media-card__caption">
          <span className="media-card__caption-title">{item.title}</span>
          <span className="media-card__caption-meta">
            {item.type === 'episode'
              ? [episodeCode, item.episodeTitle].filter(Boolean).join(' · ')
              : [formatYear(item.year), item.contentRating].filter(Boolean).join(' · ')}
          </span>
        </div>
      ) : null}
    </article>
  )
}
