import { useId } from 'react'

// "Hello": the first name, with the assistant's face as the o. The face alone is the small mark.
// Every few seconds the eyes glance left and right and the face smiles (see .face in index.css).

function Features({ colour }) {
  return (
    <>
      <g fill={colour}>
        <rect x="-8" y="-16" width="8" height="25" rx="4" />
        <rect x="11.5" y="-16" width="8" height="25" rx="4" />
      </g>
      <path className="face-smile" d="M-9 14.5C-2 23 13.5 23 20.5 14.5" fill="none" stroke={colour} strokeWidth="5" strokeLinecap="round" pathLength="1" />
    </>
  )
}

/**
 * The face, drawn around 0,0 with radius 35, so the logo and the small mark share one drawing.
 * In the logo it `glows`: the eyes and the smile are small lamps behind dark glass (see .face-glow in index.css).
 */
function FaceShape({ glows = false }) {
  const blur = useId()
  return (
    <>
      <circle r="35" fill="currentColor" />
      {glows && <circle className="face-glass" r="30.5" />}
      <g className="face-look">
        {glows && (
          <g className="face-glow">
            <filter id={blur} x="-60" y="-60" width="120" height="120" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="5.5" /></filter>
            <g className="face-warmth" filter={`url(#${blur})`}><Features colour="var(--lamp)" /></g>
          </g>
        )}
        <Features colour="var(--logo-eyes, var(--bg))" />
      </g>
    </>
  )
}

export function Face({ size = 24, className = '', still = false }) {
  return (
    <svg viewBox="-35 -35 70 70" width={size} height={size} className={`${still ? '' : 'face'} ${className}`} aria-hidden="true" focusable="false">
      <FaceShape />
    </svg>
  )
}

export default function Logo({ height = 40, className = '' }) {
  return (
    <svg viewBox="0 7 221 126" height={height} width={(height * 221) / 126} className={`face logo ${className}`} aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="15">
        <path d="M9.5 9V44A27.5 27.5 0 0 0 64.5 44V9" />
        <path d="M64.5 40V96A27.5 27.5 0 0 1 12 108" />
        <circle cx="184" cy="44" r="27.5" />
        <path d="M211.5 9V96A27.5 27.5 0 0 1 159 108" />
      </g>
      <g transform="translate(110.5 44)"><FaceShape glows /></g>
    </svg>
  )
}
