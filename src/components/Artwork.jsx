import { useEffect, useState } from 'react'

export function Artwork({
  src,
  alt = '',
  className = '',
  loading = 'lazy',
  fetchPriority,
  fallbackLabel = '',
  width,
  height,
}) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [src])

  if (!src || failed) {
    return (
      <div className={`${className} artwork-fallback`.trim()} aria-hidden="true">
        <img
          className="artwork-fallback__logo"
          src="/netflix/n-icon.svg"
          width="40"
          height="73"
          alt=""
        />
        {fallbackLabel ? <span className="artwork-fallback__label">{fallbackLabel}</span> : null}
      </div>
    )
  }

  return (
    <img
      className={className}
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      onError={() => setFailed(true)}
    />
  )
}
