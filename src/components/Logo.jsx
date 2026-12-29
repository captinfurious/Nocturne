export function NetflixMark({ size = 30, className = '' }) {
  return (
    <img
      className={`netflix-mark ${className}`.trim()}
      src="/netflix/n-icon.svg"
      width={size * 0.551}
      height={size}
      alt=""
      aria-hidden="true"
    />
  )
}

export function NetflixBrand({ className = '' }) {
  return (
    <div className={`brand ${className}`.trim()}>
      <img
        className="brand__wordmark"
        src="/netflix/logo.svg"
        width="104"
        height="28"
        alt=""
        aria-hidden="true"
      />
      <img
        className="brand__symbol"
        src="/netflix/n-icon.svg"
        width="18"
        height="32"
        alt=""
        aria-hidden="true"
      />
      <span className="sr-only">Netflix</span>
    </div>
  )
}
