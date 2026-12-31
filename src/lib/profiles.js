import { useSyncExternalStore } from 'react'

export const DEFAULT_AVATARS = ['avatar-1.png', 'avatar-2.png', 'avatar-3.png', 'avatar-4.png']
export const PROFILE_IDS = DEFAULT_AVATARS
export const MAX_PROFILE_NAME = 24

const PROFILES_KEY = 'netflix:profiles:v1'
const ACTIVE_KEY = 'netflix:avatar:v1'
const SESSION_KEY = 'netflix:profile-selected:v1'

const listeners = new Set()

function storageGet(storage, key) {
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}

function storageSet(storage, key, value) {
  try {
    storage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

function normalizeProfiles(input) {
  const byId = new Map()
  if (Array.isArray(input)) {
    input.forEach((item) => {
      if (item && typeof item.id === 'string') byId.set(item.id, item)
    })
  }
  return DEFAULT_AVATARS.map((id) => {
    const raw = byId.get(id)
    const rawName = typeof raw?.name === 'string' ? raw.name.trim().slice(0, MAX_PROFILE_NAME) : ''
    const rawAvatar = typeof raw?.avatar === 'string' ? raw.avatar : ''
    const avatar = rawAvatar.startsWith('data:image/') || DEFAULT_AVATARS.includes(rawAvatar)
      ? rawAvatar
      : id
    return { id, name: rawName, avatar }
  })
}

function loadState() {
  if (typeof window === 'undefined') {
    return { profiles: normalizeProfiles(null), activeId: DEFAULT_AVATARS[0] }
  }
  let profiles = normalizeProfiles(null)
  const stored = storageGet(window.localStorage, PROFILES_KEY)
  if (stored) {
    try {
      profiles = normalizeProfiles(JSON.parse(stored))
    } catch {
      // Corrupt profile data falls back to defaults.
    }
  }
  const active = storageGet(window.localStorage, ACTIVE_KEY)
  const activeId = DEFAULT_AVATARS.includes(active) ? active : DEFAULT_AVATARS[0]
  return { profiles, activeId }
}

let state = loadState()

function emit() {
  listeners.forEach((listener) => listener())
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== PROFILES_KEY && event.key !== ACTIVE_KEY) return
    state = loadState()
    emit()
  })
}

function persistProfiles(profiles) {
  if (typeof window === 'undefined') return true
  try {
    window.localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles))
    return true
  } catch {
    return false
  }
}

export function useProfileState() {
  return useSyncExternalStore(subscribe, () => state, () => state)
}

export function hasSelectedProfile() {
  if (typeof window === 'undefined') return false
  return storageGet(window.sessionStorage, SESSION_KEY) === '1'
}

export function clearSelectedProfile() {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.removeItem(SESSION_KEY)
  } catch {
    // Session storage may be blocked; the in-memory gate still resets.
  }
}

export function selectProfile(id) {
  if (!DEFAULT_AVATARS.includes(id)) return false
  if (typeof window !== 'undefined') {
    storageSet(window.localStorage, ACTIVE_KEY, id)
    storageSet(window.sessionStorage, SESSION_KEY, '1')
  }
  state = { ...state, activeId: id }
  emit()
  return true
}

export function updateProfile(id, patch) {
  const index = state.profiles.findIndex((profile) => profile.id === id)
  if (index < 0) return false
  const current = state.profiles[index]
  const next = { ...current }
  if (Object.prototype.hasOwnProperty.call(patch, 'name')) {
    next.name = String(patch.name || '').trim().slice(0, MAX_PROFILE_NAME)
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'avatar')) {
    const avatar = String(patch.avatar || '')
    if (!avatar.startsWith('data:image/') && !DEFAULT_AVATARS.includes(avatar)) return false
    next.avatar = avatar
  }
  const profiles = state.profiles.map((profile, position) => (position === index ? next : profile))
  if (!persistProfiles(profiles)) return false
  state = { ...state, profiles }
  emit()
  return true
}

export function avatarSrc(avatar) {
  if (typeof avatar !== 'string' || !avatar) return `/netflix/avatars/${DEFAULT_AVATARS[0]}`
  if (avatar.startsWith('data:') || avatar.startsWith('/')) return avatar
  return `/netflix/avatars/${avatar}`
}

export function profileDisplayName(profile, index, t) {
  if (profile?.name) return profile.name
  return t('profiles.defaultName', { number: index + 1 })
}
