import { Component } from 'react'
import { NetflixMark } from './Logo.jsx'
import { I18nContext } from '../i18n/index.jsx'

export class ErrorBoundary extends Component {
  static contextType = I18nContext

  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('[Nocturne] UI error:', error, info)
  }

  render() {
    const t = this.context?.t || ((key) => key)
    if (this.state.error) {
      return (
        <div className="fatal-screen">
          <NetflixMark size={54} />
          <p className="eyebrow">{t('errorBoundary.eyebrow')}</p>
          <h1>{t('errorBoundary.title')}</h1>
          <p>{t('errorBoundary.body')}</p>
          <button type="button" className="button button--primary" onClick={() => window.location.reload()}>
            {t('errorBoundary.reload')}
          </button>
        </div>
      )
    }

    return this.props.children
  }
}
