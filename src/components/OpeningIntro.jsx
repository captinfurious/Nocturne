import { useEffect, useState } from 'react'

const STORAGE_KEY = 'netflix:intro-seen:v1'
const SOUND_SRC = '/netflix/intro-sound.mp3'
const SOUND_VOLUME = 0.8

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

    let active = true
    let played = false
    let fallbackAttached = false
    const audio = new Audio(SOUND_SRC)
    audio.preload = 'auto'
    audio.volume = SOUND_VOLUME

    function removeFallback() {
      window.removeEventListener('pointerdown', onGesture)
      window.removeEventListener('keydown', onGesture)
      fallbackAttached = false
    }

    function markStarted() {
      played = true
      removeFallback()
    }

    function attachFallback() {
      if (fallbackAttached || !active) return
      fallbackAttached = true
      window.addEventListener('pointerdown', onGesture, { once: true })
      window.addEventListener('keydown', onGesture, { once: true })
    }

    function tryPlay() {
      if (!active || played) return
      const attempt = audio.play()
      if (!attempt || typeof attempt.then !== 'function') {
        markStarted()
        return
      }
      attempt.then(markStarted, (error) => {
        if (!active) return
        if (error?.name === 'NotAllowedError') attachFallback()
      })
    }

    function onGesture() {
      removeFallback()
      tryPlay()
    }

    tryPlay()

    return () => {
      active = false
      window.clearTimeout(timer)
      removeFallback()
      audio.pause()
      audio.currentTime = 0
      audio.src = ''
    }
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
