import { useEffect, useState } from 'react'

const STORAGE_KEY = 'netflix:intro-seen:v1'

function alreadyPlayed() {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function markPlayed() {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, '1')
  } catch {
    // Session storage can be blocked; the intro still plays once this load.
  }
}

export function OpeningIntro() {
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined' || alreadyPlayed()) return false
    markPlayed()
    return true
  })

  useEffect(() => {
    if (!visible) return undefined
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(() => setVisible(false), reduced ? 520 : 3600)
    return () => window.clearTimeout(timer)
  }, [visible])

  if (!visible) return null

  return (
    <div className="opening-intro" aria-hidden="true">
      <img
        className="opening-intro__logo"
        src="/netflix/n-icon.svg"
        alt=""
        width="551"
        height="1000"
      />
    </div>
  )
}
