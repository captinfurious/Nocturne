import { useEffect, useRef, useState } from 'react'
import { Pencil } from 'lucide-react'
import { usePageTitle } from '../hooks/usePageTitle.js'
import { useI18n } from '../i18n/index.jsx'
import {
  DEFAULT_AVATARS,
  MAX_PROFILE_NAME,
  avatarSrc,
  profileDisplayName,
  selectProfile,
  updateProfile,
  useProfileState,
} from '../lib/profiles.js'

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const AVATAR_SIZE = 320

function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('read'))
    reader.onload = () => {
      const image = new Image()
      image.onerror = () => reject(new Error('decode'))
      image.onload = () => {
        const width = image.naturalWidth || image.width
        const height = image.naturalHeight || image.height
        if (!width || !height) {
          reject(new Error('empty'))
          return
        }
        const canvas = document.createElement('canvas')
        canvas.width = AVATAR_SIZE
        canvas.height = AVATAR_SIZE
        const context = canvas.getContext('2d')
        if (!context) {
          reject(new Error('canvas'))
          return
        }
        context.fillStyle = '#141414'
        context.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE)
        const scale = Math.max(AVATAR_SIZE / width, AVATAR_SIZE / height)
        const drawWidth = Math.round(width * scale)
        const drawHeight = Math.round(height * scale)
        const offsetX = Math.round((AVATAR_SIZE - drawWidth) / 2)
        const offsetY = Math.round((AVATAR_SIZE - drawHeight) / 2)
        context.drawImage(image, offsetX, offsetY, drawWidth, drawHeight)
        resolve(canvas.toDataURL('image/jpeg', 0.82))
      }
      image.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export function AccountPicker({ onSelected }) {
  const { t } = useI18n()
  usePageTitle(t('profiles.title'))
  const { profiles, activeId } = useProfileState()
  const [editing, setEditing] = useState(false)
  const [drafts, setDrafts] = useState({})
  const [errors, setErrors] = useState({})
  const firstProfileRef = useRef(null)
  const editButtonRef = useRef(null)
  const inputRefs = useRef({})

  useEffect(() => {
    firstProfileRef.current?.focus()
  }, [])

  const choose = (id) => {
    selectProfile(id)
    onSelected?.()
  }

  const handleGridKeyDown = (event) => {
    const keys = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End']
    if (!keys.includes(event.key)) return
    const buttons = Array.from(event.currentTarget.querySelectorAll('.account-picker__profile'))
    if (!buttons.length) return
    event.preventDefault()
    const current = buttons.indexOf(document.activeElement)
    let next = 0
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      next = (current + 1 + buttons.length) % buttons.length
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      next = current <= 0 ? buttons.length - 1 : current - 1
    }
    if (event.key === 'End') next = buttons.length - 1
    buttons[next].focus()
  }

  const startEditing = () => {
    const nextDrafts = {}
    profiles.forEach((profile, index) => {
      nextDrafts[profile.id] = {
        name: profile.name || t('profiles.defaultName', { number: index + 1 }),
        avatar: profile.avatar,
      }
    })
    setDrafts(nextDrafts)
    setErrors({})
    setEditing(true)
    const firstId = profiles[0]?.id
    window.requestAnimationFrame(() => {
      inputRefs.current[firstId]?.focus()
      inputRefs.current[firstId]?.select()
    })
  }

  const stopEditing = () => {
    setEditing(false)
    setDrafts({})
    setErrors({})
    window.requestAnimationFrame(() => editButtonRef.current?.focus())
  }

  const updateDraft = (id, patch) => {
    setDrafts((current) => ({ ...current, [id]: { ...current[id], ...patch } }))
    setErrors((current) => {
      if (!current[id]) return current
      const next = { ...current }
      delete next[id]
      return next
    })
  }

  const saveProfile = (id, event) => {
    event.preventDefault()
    const draft = drafts[id] || { name: '', avatar: id }
    const name = String(draft.name || '').trim().slice(0, MAX_PROFILE_NAME)
    if (!name) {
      setErrors((current) => ({ ...current, [id]: t('profiles.nameRequired') }))
      inputRefs.current[id]?.focus()
      return
    }
    const saved = updateProfile(id, { name, avatar: draft.avatar })
    if (!saved) {
      setErrors((current) => ({ ...current, [id]: t('profiles.quotaError') }))
      return
    }
    setDrafts((current) => ({ ...current, [id]: { ...current[id], name } }))
    setErrors((current) => {
      const next = { ...current }
      delete next[id]
      return next
    })
  }

  const cancelProfile = (profile, index) => {
    setDrafts((current) => ({
      ...current,
      [profile.id]: {
        name: profile.name || t('profiles.defaultName', { number: index + 1 }),
        avatar: profile.avatar,
      },
    }))
    setErrors((current) => {
      const next = { ...current }
      delete next[profile.id]
      return next
    })
    inputRefs.current[profile.id]?.focus()
  }

  const handleFile = async (id, file) => {
    if (!file) return
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setErrors((current) => ({ ...current, [id]: t('profiles.uploadError') }))
      return
    }
    try {
      const dataUrl = await resizeImage(file)
      updateDraft(id, { avatar: dataUrl })
    } catch {
      setErrors((current) => ({ ...current, [id]: t('profiles.uploadError') }))
    }
  }

  const handleEditKeyDown = (event) => {
    if (event.key !== 'Escape') return
    event.preventDefault()
    stopEditing()
  }

  return (
    <div className="account-picker">
      <div className="account-picker__inner">
        <header className="account-picker__header">
          <h1>{t('profiles.title')}</h1>
          <p>{t('profiles.hint')}</p>
        </header>

        {editing ? (
          <div className="account-picker__grid account-picker__grid--editing" onKeyDown={handleEditKeyDown}>
            {profiles.map((profile, index) => {
              const draft = drafts[profile.id] || { name: profile.name, avatar: profile.avatar }
              const error = errors[profile.id]
              const errorId = `profile-error-${index}`
              return (
                <form
                  key={profile.id}
                  className={`profile-editor${profile.id === activeId ? ' is-active' : ''}`}
                  onSubmit={(event) => saveProfile(profile.id, event)}
                  noValidate
                >
                  <div className="profile-editor__preview">
                    <img
                      key={draft.avatar}
                      src={avatarSrc(draft.avatar)}
                      width="96"
                      height="96"
                      alt=""
                    />
                    <span>{String(draft.name || '').trim() || t('profiles.defaultName', { number: index + 1 })}</span>
                  </div>

                  <label className="profile-editor__label" htmlFor={`profile-name-${index}`}>
                    {t('profiles.nameLabel')}
                  </label>
                  <input
                    ref={(node) => {
                      inputRefs.current[profile.id] = node
                    }}
                    id={`profile-name-${index}`}
                    className="profile-editor__input"
                    type="text"
                    value={draft.name}
                    maxLength={MAX_PROFILE_NAME}
                    autoComplete="off"
                    onChange={(event) => updateDraft(profile.id, { name: event.target.value })}
                    aria-invalid={error ? 'true' : undefined}
                    aria-describedby={error ? errorId : undefined}
                  />

                  {error ? (
                    <p id={errorId} className="profile-editor__error" role="alert">{error}</p>
                  ) : null}

                  <fieldset className="profile-editor__fieldset">
                    <legend>{t('profiles.avatarLabel')}</legend>
                    <div className="profile-editor__avatars">
                      {DEFAULT_AVATARS.map((filename, optionIndex) => (
                        <button
                          key={filename}
                          type="button"
                          className="profile-editor__avatar"
                          aria-pressed={draft.avatar === filename}
                          aria-label={t('profiles.avatarOption', { number: optionIndex + 1 })}
                          onClick={() => updateDraft(profile.id, { avatar: filename })}
                        >
                          <img src={`/netflix/avatars/${filename}`} width="40" height="40" alt="" />
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  <div className="profile-editor__media">
                    <label className="button button--secondary button--small profile-editor__upload">
                      {t('profiles.upload')}
                      <input
                        type="file"
                        className="sr-only"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(event) => {
                          const file = event.target.files?.[0]
                          event.target.value = ''
                          handleFile(profile.id, file)
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      className="button button--ghost button--small profile-editor__reset"
                      disabled={draft.avatar === profile.id}
                      onClick={() => updateDraft(profile.id, { avatar: profile.id })}
                    >
                      {t('profiles.resetAvatar')}
                    </button>
                  </div>

                  <div className="profile-editor__actions">
                    <button type="submit" className="button button--primary button--small">
                      {t('common.save')}
                    </button>
                    <button
                      type="button"
                      className="button button--secondary button--small"
                      onClick={() => cancelProfile(profile, index)}
                    >
                      {t('common.cancel')}
                    </button>
                  </div>
                </form>
              )
            })}
          </div>
        ) : (
          <div
            className="account-picker__grid"
            role="list"
            aria-label={t('profiles.title')}
            onKeyDown={handleGridKeyDown}
          >
            {profiles.map((profile, index) => (
              <div className="account-picker__cell" role="listitem" key={profile.id}>
                <button
                  ref={index === 0 ? firstProfileRef : undefined}
                  type="button"
                  className={`account-picker__profile${profile.id === activeId ? ' is-active' : ''}`}
                  onClick={() => choose(profile.id)}
                >
                  <span className="account-picker__avatar-frame">
                    <img
                      src={avatarSrc(profile.avatar)}
                      width="160"
                      height="160"
                      alt=""
                    />
                  </span>
                  <span className="account-picker__name">
                    {profileDisplayName(profile, index, t)}
                  </span>
                </button>
              </div>
            ))}
          </div>
        )}

        <button
          ref={editButtonRef}
          type="button"
          className="account-picker__edit button button--secondary"
          aria-pressed={editing}
          onClick={editing ? stopEditing : startEditing}
        >
          {editing ? null : <Pencil size={16} strokeWidth={2} aria-hidden="true" />}
          {editing ? t('profiles.done') : t('profiles.edit')}
        </button>
      </div>
    </div>
  )
}
