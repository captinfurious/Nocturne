import { Link } from 'react-router-dom'
import { usePageTitle } from '../hooks/usePageTitle.js'
import { useI18n } from '../i18n/index.jsx'

export function NotFoundPage() {
  const { t } = useI18n()
  usePageTitle(t('notFound.title'))

  return (
    <div className="page page--state">
      <div className="state-panel not-found">
        <p className="eyebrow">{t('notFound.eyebrow')}</p>
        <h1>{t('notFound.heading')}</h1>
        <p className="state-panel__message">{t('notFound.message')}</p>
        <div className="state-panel__actions">
          <Link className="button button--primary" to="/">{t('notFound.returnHome')}</Link>
        </div>
      </div>
    </div>
  )
}
