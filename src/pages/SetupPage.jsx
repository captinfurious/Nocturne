import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CircleAlert,
  Copy,
  ExternalLink,
  KeyRound,
  LoaderCircle,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from 'lucide-react'
import { api } from '../api.js'
import { NetflixBrand, NetflixMark } from '../components/Logo.jsx'
import { usePageTitle } from '../hooks/usePageTitle.js'
import { useI18n } from '../i18n/index.jsx'

const TOKEN_HELP_URL = 'https://support.plex.tv/articles/204059436-finding-an-authentication-token-x-plex-token/'

function Stepper({ phase }) {
  const { t } = useI18n()
  const connected = phase === 'connected'
  const steps = [
    { label: t('setup.stepSignIn'), active: !connected, done: connected },
    { label: t('setup.stepFind'), active: connected, done: false },
    { label: t('setup.stepOpen'), active: false, done: false },
  ]

  return (
    <ol className="setup-steps" aria-label={t('setup.stepsAria')}>
      {steps.map((step, index) => (
        <li
          key={step.label}
          className={step.done ? 'is-done' : step.active ? 'is-active' : ''}
        >
          <span className="setup-steps__number">
            {step.done ? <Check size={12} /> : `0${index + 1}`}
          </span>
          {step.label}
        </li>
      ))}
    </ol>
  )
}

export function SetupPage({ onConnected, reason = null }) {
  const { t } = useI18n()
  usePageTitle(t('setup.title'))

  const [pin, setPin] = useState(null)
  const [phase, setPhase] = useState('starting')
  const [error, setError] = useState(null)
  const [pollIssue, setPollIssue] = useState(null)
  const [pinNonce, setPinNonce] = useState(0)
  const [copied, setCopied] = useState(false)
  const [connectedServer, setConnectedServer] = useState(null)
  const [manualOpen, setManualOpen] = useState(false)
  const [manualToken, setManualToken] = useState('')
  const [manualServer, setManualServer] = useState('')
  const [manualBusy, setManualBusy] = useState(false)
  const [manualError, setManualError] = useState(null)
  const copyTimer = useRef(null)
  const failureCount = useRef(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setPhase('starting')
    setPin(null)
    setError(null)
    setPollIssue(null)
    setCopied(false)
    failureCount.current = 0

    api.startPin(controller.signal)
      .then((result) => {
        if (!active) return
        setPin(result.pin)
        setPhase('pending')
      })
      .catch((failure) => {
        if (!active || failure?.name === 'AbortError') return
        setError(failure)
        setPhase('error')
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [pinNonce])

  useEffect(() => {
    if (phase !== 'pending' || !pin?.id) return undefined

    let cancelled = false
    const check = async () => {
      try {
        const result = await api.checkPin(pin.id)
        if (cancelled) return
        failureCount.current = 0
        setPollIssue(null)

        if (result.status === 'expired') {
          setPhase('expired')
        } else if (result.status === 'connected') {
          setConnectedServer(result.server)
          setPhase('connected')
        }
      } catch (failure) {
        if (cancelled) return
        failureCount.current += 1
        setPollIssue(failure)
        if (failureCount.current >= 4) {
          setError(failure)
          setPhase('error')
        }
      }
    }

    const timer = window.setInterval(check, 2200)
    window.setTimeout(check, 400)

    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [phase, pin?.id])

  useEffect(() => {
    if (phase !== 'connected') return undefined
    const timer = window.setTimeout(() => onConnected(), 1100)
    return () => window.clearTimeout(timer)
  }, [phase, onConnected])

  useEffect(() => () => window.clearTimeout(copyTimer.current), [])

  const startOver = () => {
    setPinNonce((value) => value + 1)
    setManualError(null)
  }

  const copyCode = async () => {
    if (!pin?.code) return
    try {
      await navigator.clipboard.writeText(pin.code)
      setCopied(true)
      window.clearTimeout(copyTimer.current)
      copyTimer.current = window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  const submitManual = async (event) => {
    event.preventDefault()
    setManualError(null)
    setManualBusy(true)
    try {
      const result = await api.manualConnect({
        token: manualToken.trim(),
        serverUrl: manualServer.trim(),
      })
      setConnectedServer(result.server)
      setManualToken('')
      setManualServer('')
      setPhase('connected')
    } catch (failure) {
      setManualError(failure)
    } finally {
      setManualBusy(false)
    }
  }

  const busy = phase === 'starting'
  const showSignIn = phase === 'pending' && pin
  const showError = ['error', 'expired'].includes(phase)

  return (
    <div className="setup">
      <section className="setup__stage" aria-labelledby="setup-stage-title">
        <div className="setup__stage-top">
          <NetflixBrand />
          <span className="setup__edition">{t('setup.edition')}</span>
        </div>

        <div className="setup__stage-content">
          <p className="eyebrow">
            <Sparkles size={14} />
            {t('setup.stageEyebrow')}
          </p>
          <h1 id="setup-stage-title">
            {t('setup.stageTitle1')}
            <br />
            <span>{t('setup.stageTitle2')}</span>
          </h1>
          <p className="setup__lede">
            {t('setup.lede')}
          </p>
          <ul className="setup__features">
            <li><span />{t('setup.feature1')}</li>
            <li><span />{t('setup.feature2')}</li>
            <li><span />{t('setup.feature3')}</li>
          </ul>
        </div>

        <div className="setup__stage-footer">
          <span><ShieldCheck size={14} /> {t('setup.footerLocal')}</span>
          <span>{t('setup.footerNoCopy')}</span>
          <span>{t('setup.footerPlex')}</span>
        </div>
      </section>

      <section className="setup__panel" aria-labelledby="setup-card-title">
        <div className="setup__card">
          <div className="setup__card-head">
            <NetflixMark size={40} />
            <div>
              <p className="eyebrow">{t('setup.oneTime')}</p>
              <h2 id="setup-card-title">{t('setup.connectTitle')}</h2>
            </div>
          </div>

          <Stepper phase={phase} />

          {reason && phase !== 'connected' ? (
            <div className="alert alert--warning alert--compact" role="status">
              <CircleAlert size={16} />
              <div>
                <strong>{t('setup.expiredTitle')}</strong>
                <p>{t('setup.expiredBody', { reason })}</p>
              </div>
            </div>
          ) : null}

          {busy ? (
            <div className="setup-state setup-state--center" role="status" aria-live="polite">
              <LoaderCircle size={26} className="spin" />
              <div>
                <strong>{t('setup.preparing')}</strong>
                <p>{t('setup.preparingBody')}</p>
              </div>
            </div>
          ) : null}

          {showSignIn ? (
            <div className="setup-state">
              <p className="setup-state__copy">
                {t('setup.signInCopy')}
              </p>

              <a
                className="button button--primary button--large button--full"
                href={pin.authUrl}
                target="_blank"
                rel="noreferrer"
              >
                {t('setup.signInButton')}
                <ExternalLink size={16} />
              </a>

              <button type="button" className="pin-code" onClick={copyCode}>
                <span className="pin-code__label">{t('setup.oneTimeCode')}</span>
                <span className="pin-code__value">{pin.code}</span>
                <span className="pin-code__copy">
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? t('setup.copied') : t('setup.copyCode')}
                </span>
              </button>

              <div className="setup-wait" role="status" aria-live="polite">
                <span className="setup-wait__pulse" aria-hidden="true" />
                {t('setup.waiting')}
              </div>
              <p className="setup-state__hint">
                {t('setup.signInHint')}
              </p>

              {pollIssue ? (
                <p className="inline-warning">
                  <CircleAlert size={14} />
                  {pollIssue.message} {t('setup.stillTrying')}
                </p>
              ) : null}
            </div>
          ) : null}

          {phase === 'connected' ? (
            <div className="setup-state setup-state--success" role="status" aria-live="polite">
              <div className="success-ring"><CheckCircle2 size={32} /></div>
              <strong>{t('setup.youreIn')}</strong>
              <p>
                {t('setup.connectedTo', { server: connectedServer?.name || t('setup.yourPlexServer') })} {t('setup.openingCinema')}
              </p>
              <LoaderCircle size={18} className="spin" />
            </div>
          ) : null}

          {phase === 'expired' ? (
            <div className="setup-state">
              <div className="alert alert--warning">
                <CircleAlert size={18} />
                <div>
                  <strong>{t('setup.codeExpiredTitle')}</strong>
                  <p>{t('setup.codeExpiredBody')}</p>
                </div>
              </div>
              <button type="button" className="button button--primary button--full" onClick={startOver}>
                <RefreshCw size={16} />
                {t('setup.getNewCode')}
              </button>
            </div>
          ) : null}

          {phase === 'error' ? (
            <div className="setup-state">
              <div className="alert alert--error">
                <CircleAlert size={18} />
                <div>
                  <strong>{error?.message || t('setup.connectError')}</strong>
                  {error?.detail ? <p>{error.detail}</p> : null}
                </div>
              </div>
              <button type="button" className="button button--primary button--full" onClick={startOver}>
                <RefreshCw size={16} />
                {t('setup.trySignInAgain')}
              </button>
              {error?.attempts ? (
                <details className="technical-details">
                  <summary>{t('setup.connectionDetails')}</summary>
                  <pre>{error.attempts}</pre>
                </details>
              ) : null}
            </div>
          ) : null}

          {!showError && phase !== 'connected' ? (
            <button
              type="button"
              className="text-button setup__manual-toggle"
              onClick={() => setManualOpen((open) => !open)}
            >
              <KeyRound size={15} />
              {manualOpen ? t('setup.hideTokenSignIn') : t('setup.useToken')}
            </button>
          ) : null}

          {showError ? (
            <button
              type="button"
              className="text-button setup__manual-toggle"
              onClick={() => setManualOpen((open) => !open)}
            >
              <KeyRound size={15} />
              {manualOpen ? t('setup.hideManual') : t('setup.useManual')}
            </button>
          ) : null}

          {manualOpen && phase !== 'connected' ? (
            <form className="manual-form" onSubmit={submitManual}>
              <div className="manual-form__head">
                <Server size={17} />
                <div>
                  <strong>{t('setup.manualTitle')}</strong>
                  <p>{t('setup.manualCopy')}</p>
                </div>
              </div>

              <label className="field">
                <span>{t('setup.plexToken')}</span>
                <input
                  type="password"
                  value={manualToken}
                  onChange={(event) => setManualToken(event.target.value)}
                  placeholder={t('setup.tokenPlaceholder')}
                  autoComplete="off"
                  spellCheck="false"
                  required
                />
              </label>

              <label className="field">
                <span>{t('setup.serverAddress')} <small>{t('common.optional')}</small></span>
                <input
                  type="url"
                  value={manualServer}
                  onChange={(event) => setManualServer(event.target.value)}
                  placeholder="http://127.0.0.1:32400"
                  autoComplete="off"
                  spellCheck="false"
                />
              </label>

              <a className="small-link" href={TOKEN_HELP_URL} target="_blank" rel="noreferrer">
                {t('setup.tokenHelp')}
                <ExternalLink size={12} />
              </a>

              {manualError ? (
                <div className="alert alert--error alert--compact">
                  <CircleAlert size={16} />
                  <div>
                    <strong>{manualError.message}</strong>
                    {manualError.detail ? <p>{manualError.detail}</p> : null}
                  </div>
                </div>
              ) : null}

              <button
                className="button button--secondary button--full"
                type="submit"
                disabled={manualBusy || !manualToken.trim()}
              >
                {manualBusy ? <LoaderCircle size={16} className="spin" /> : <ArrowRight size={16} />}
                {manualBusy ? t('setup.connecting') : t('setup.connectWithToken')}
              </button>
            </form>
          ) : null}

          <div className="setup__privacy">
            <ShieldCheck size={16} />
            <p>
              {t('setup.privacy')}
            </p>
          </div>
        </div>

        <p className="setup__panel-foot">
          <WifiOff size={13} />
          {t('setup.plexMustRun')}
        </p>
      </section>
    </div>
  )
}
