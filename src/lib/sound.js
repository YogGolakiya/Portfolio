import { useSyncExternalStore } from 'react'

// The sound of the hall, made in the browser: quiet air, and the visitor's own footsteps with the echo of the room.
// Off on every visit until the visitor turns it on. Nothing is created before that.
const STRIDE = 0.78     // metres between two footsteps
const FASTEST = 0.29    // seconds: a quick scroll is a brisk walk, not a drum roll
const ROOM = 0.05

function noise(ctx, seconds, shape) {
  const n = Math.round(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(2, n, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c)
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (shape ? shape(i / n) : 1)
  }
  return buffer
}

function filter(ctx, type, frequency, Q = 0.7) {
  const f = ctx.createBiquadFilter()
  f.type = type
  f.frequency.value = frequency
  f.Q.value = Q
  return f
}

const chain = (...nodes) => nodes.reduce((a, b) => (a.connect(b), b))

/** Works with a live or an offline audio context. */
export function createRoom(ctx) {
  const out = ctx.createGain()
  out.gain.value = 0
  out.connect(ctx.destination)

  // Air: a loop of noise with only its lowest part left
  const air = ctx.createBufferSource()
  air.buffer = noise(ctx, 6)
  air.loop = true
  const airLevel = ctx.createGain()
  airLevel.gain.value = ROOM
  chain(air, filter(ctx, 'lowpass', 190), filter(ctx, 'highpass', 45), airLevel, out)
  air.start()

  const echo = ctx.createConvolver()
  echo.buffer = noise(ctx, 1.7, t => (1 - t) ** 4)
  const echoLevel = ctx.createGain()
  echoLevel.gain.value = 0.32
  chain(echo, filter(ctx, 'lowpass', 1800), echoLevel, out)

  const dust = noise(ctx, 0.3)
  let left = false

  function tap(at, tone, level, length, side) {
    const src = ctx.createBufferSource()
    src.buffer = dust
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(level, at + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, at + length)
    chain(src, filter(ctx, 'bandpass', tone, 1.1), g, side)
    src.start(at, Math.random() * 0.1, length + 0.02)
  }

  return {
    out,
    /** One footstep: the heel, its weight on the stone, then the sole. No two are quite the same. */
    step(at = ctx.currentTime) {
      left = !left
      const vary = 0.88 + Math.random() * 0.24
      const side = ctx.createStereoPanner()
      side.pan.value = left ? -0.16 : 0.16
      side.connect(out)
      side.connect(echo)
      tap(at, 620 * vary, 0.5 * vary, 0.06, side)
      tap(at + 0.075, 1150 * vary, 0.15, 0.08, side)
      const body = ctx.createOscillator()
      const g = ctx.createGain()
      body.frequency.setValueAtTime(118 * vary, at)
      body.frequency.exponentialRampToValueAtTime(58, at + 0.09)
      g.gain.setValueAtTime(0.0001, at)
      g.gain.exponentialRampToValueAtTime(0.16, at + 0.006)
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.11)
      chain(body, g, side)
      body.start(at)
      body.stop(at + 0.13)
      body.onended = () => side.disconnect()
    },
  }
}

let on = false
let inHall = false
let ctx, room, last, walked = 0, stepped = 0
const listeners = new Set()

function level() {
  if (!room) return
  const heard = on && inHall && !document.hidden
  if (heard) ctx.resume()
  room.out.gain.cancelScheduledValues(ctx.currentTime)
  room.out.gain.setTargetAtTime(heard ? 1 : 0, ctx.currentTime, heard ? 0.5 : 0.15)
  clearTimeout(level.rest)
  if (!heard) level.rest = setTimeout(() => ctx.suspend(), 1200)
}

export function setSound(value) {
  on = value
  if (on && !room) {
    ctx = new (window.AudioContext ?? window.webkitAudioContext)()
    room = createRoom(ctx)
    document.addEventListener('visibilitychange', level)
  }
  level()
  listeners.forEach(fn => fn())
}

/** The hall says whether it is on screen. */
export function setInHall(value) { inHall = value; last = null; level() }

/** Called with the camera's place on every frame, so the steps keep the pace of the visitor. */
export function walkTo({ x, z }) {
  if (!on || !inHall) return
  const moved = last ? Math.hypot(x - last.x, z - last.z) : 0
  last = { x, z }
  if (moved > 1.5) return // a jump, not a walk
  walked += moved
  if (walked < STRIDE || ctx.currentTime - stepped < FASTEST) return
  walked = 0
  stepped = ctx.currentTime
  room.step()
}

const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn) }
export const useSound = () => useSyncExternalStore(subscribe, () => on)
