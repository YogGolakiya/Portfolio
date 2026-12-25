// "Hello": the first name, with the assistant's face as the o. The face alone is the small mark.
export function Face({ size = 24, className = '' }) {
  return (
    <svg viewBox="0 0 70 70" width={size} height={size} className={className} aria-hidden="true" focusable="false">
      <path fill="currentColor" fillRule="evenodd" d="M35 0a35 35 0 1 1 0 70a35 35 0 1 1 0-70ZM27 19v18a4.2 4.2 0 0 0 8.4 0v-18a4.2 4.2 0 0 0-8.4 0ZM46.5 19v18a4.2 4.2 0 0 0 8.4 0v-18a4.2 4.2 0 0 0-8.4 0Z" />
    </svg>
  )
}

export default function Logo({ height = 40, className = '' }) {
  return (
    <svg viewBox="0 7 221 126" height={height} width={(height * 221) / 126} className={`logo ${className}`} aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="15">
        <path d="M9.5 9V44A27.5 27.5 0 0 0 64.5 44V9" />
        <path d="M64.5 40V96A27.5 27.5 0 0 1 12 108" />
        <circle cx="184" cy="44" r="27.5" />
        <path d="M211.5 9V96A27.5 27.5 0 0 1 159 108" />
      </g>
      <path fill="currentColor" d="M110.5 9a35 35 0 1 1 0 70a35 35 0 1 1 0-70Z" />
      <path className="logo-eyes" d="M103 28v17a3.7 3.7 0 0 0 7.4 0v-17a3.7 3.7 0 0 0-7.4 0ZM122 28v17a3.7 3.7 0 0 0 7.4 0v-17a3.7 3.7 0 0 0-7.4 0Z" />
    </svg>
  )
}
