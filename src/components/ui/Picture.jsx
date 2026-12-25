// Project images live in assets/work as <name>-800.webp and <name>-1600.webp
export default function Picture({ name, alt, w, h, sizes, eager = false, className = '' }) {
  return (
    <img
      src={`/work/${name}-800.webp`}
      srcSet={`/work/${name}-800.webp 800w, /work/${name}-1600.webp 1600w`}
      sizes={sizes}
      alt={alt}
      width={w}
      height={h}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={className}
    />
  )
}

export function Phone({ name, alt, className = '', eager = false }) {
  return (
    <img
      src={`/work/${name}.webp`}
      alt={alt}
      width="585"
      height="1266"
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={`h-auto rounded-[9.2%/4.3%] shadow-[0_24px_48px_-24px_rgba(8,40,30,0.55)] ${className}`}
    />
  )
}
