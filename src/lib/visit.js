/** True the first time it is asked in a visit. The suit comes together only then. */
export function firstTime() {
  try {
    if (sessionStorage.getItem('yog-1')) return false
    sessionStorage.setItem('yog-1', '1')
  } catch { /* no storage: play it */ }
  return true
}
