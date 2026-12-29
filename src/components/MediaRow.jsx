import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { MediaCard } from './MediaCard.jsx'
import { useI18n } from '../i18n/index.jsx'

const ROW_TITLE_KEYS = {
  'continue-watching': 'home.row.continue_watching',
  'recently-added': 'home.row.recently_added',
  'top-10': 'home.row.top_10',
  'popular-movies': 'home.row.popular_movies',
  'tv-shows': 'home.row.tv_shows',
  'top-rated': 'home.row.top_rated',
}

export function MediaRow({ row, viewAllHref = null }) {
  const { t } = useI18n()
  const railRef = useRef(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)
  const titleId = useId()
  const ranked = row.layout === 'ranked'
  const title = ROW_TITLE_KEYS[row.id] ? t(ROW_TITLE_KEYS[row.id]) : row.title

  const updateScrollState = useCallback(() => {
    const rail = railRef.current
    if (!rail) return
    setCanScrollLeft(rail.scrollLeft > 8)
    setCanScrollRight(rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 8)
  }, [])

  useEffect(() => {
    const rail = railRef.current
    if (!rail) return undefined

    updateScrollState()
    const observer = new ResizeObserver(updateScrollState)
    observer.observe(rail)
    return () => observer.disconnect()
  }, [row.items.length, updateScrollState])

  const scroll = (direction) => {
    const rail = railRef.current
    if (!rail) return
    rail.scrollBy({
      left: rail.clientWidth * 0.86 * direction,
      behavior: 'smooth',
    })
  }

  if (!row?.items?.length) return null

  return (
    <section
      className={`media-row${ranked ? ' media-row--ranked' : ''}`}
      aria-labelledby={titleId}
    >
      <div className="media-row__header">
        <h2 id={titleId}>{title}</h2>
        {viewAllHref ? (
          <Link to={viewAllHref} className="media-row__view-all">
            {t('common.exploreAll')}
            <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
          </Link>
        ) : null}
      </div>

      <div className="media-row__arrows">
        <button
          type="button"
          className="media-row__arrow media-row__arrow--left"
          onClick={() => scroll(-1)}
          disabled={!canScrollLeft}
          aria-label={t('row.scrollLeft', { title })}
        >
          <ChevronLeft size={36} strokeWidth={2} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="media-row__arrow media-row__arrow--right"
          onClick={() => scroll(1)}
          disabled={!canScrollRight}
          aria-label={t('row.scrollRight', { title })}
        >
          <ChevronRight size={36} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <div
        className={`media-row__rail${ranked ? ' media-row__rail--ranked' : ''}`}
        ref={railRef}
        onScroll={updateScrollState}
        tabIndex={0}
        aria-label={t('row.carousel', { title })}
      >
        {row.items.map((item, cardIndex) => (
          <MediaCard
            key={`${row.id}-${item.ratingKey}`}
            item={item}
            layout={ranked ? 'ranked' : 'landscape'}
            index={cardIndex}
            rank={ranked ? cardIndex + 1 : null}
          />
        ))}
      </div>
    </section>
  )
}
