import { Link } from 'react-router-dom'
import { MediaCard } from '../components/MediaCard.jsx'
import { usePageTitle } from '../hooks/usePageTitle.js'
import { useMyList } from '../lib/myList.js'
import { useI18n } from '../i18n/index.jsx'

export function MyListPage() {
  const { t } = useI18n()
  usePageTitle(t('myList.title'))
  const { items } = useMyList()

  return (
    <div className="page page--my-list">
      <header className="page-header">
        <h1>{t('myList.title')}</h1>
      </header>

      {items.length ? (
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
      ) : (
        <div className="state-panel my-list__empty">
          <h2>{t('myList.emptyTitle')}</h2>
          <p>{t('myList.emptyMessage')}</p>
          <Link className="button button--primary" to="/">
            {t('myList.browse')}
          </Link>
        </div>
      )}
    </div>
  )
}
