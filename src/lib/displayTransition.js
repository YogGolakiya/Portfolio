import { navigate } from './router'

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Open a case study with the wall display growing into the case-study image. */
export function openCase(to, display) {
  if (!document.startViewTransition || reduced()) { navigate(to); return }
  if (display) { display.dataset.shown = 'true'; display.style.viewTransitionName = 'display' }
  document.startViewTransition(() => {
    if (display) display.style.viewTransitionName = ''
    navigate(to)
  })
}

/** Return to the same place in the gallery, with the image settling back on the wall. */
export function returnToGallery(id) {
  const to = `/#${id}`
  if (!document.startViewTransition || reduced()) { navigate(to); return }
  let display
  const t = document.startViewTransition(() => {
    navigate(to)
    window.dispatchEvent(new Event('scroll')) // place the camera before the new picture is taken
    display = document.querySelector(`[data-display="${id}"]`)
    if (display) { display.dataset.shown = 'true'; display.style.viewTransitionName = 'display' }
  })
  t.finished.finally(() => { if (display) { delete display.dataset.shown; display.style.viewTransitionName = '' } })
}
