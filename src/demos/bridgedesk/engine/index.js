// The engine of BridgeDesk itself, copied unchanged from its repository (js/core). To update it, copy the files again.
// The files run in this order and add themselves to one global object, as they do in the product.
import './util.js'
import './i18n.js'
import './languages.js'
import './pii.js'
import './nlp.js'
import './policy.js'
import './seed.js'
import './adapters.js'
import './engine.js'

const { BD } = globalThis

/** A new, separate workspace. Nothing is saved or sent. */
export function createDesk() {
  const state = BD.seed.createState(Date.now())
  state.settings.simulateHours = 'open'
  const engine = BD.engine.createEngine(state)
  engine.retrain()
  return engine
}

export const languageName = code => BD.i18n.languageName(code, 'en')
export const direction = code => BD.languages.get(code, {})?.dir ?? 'ltr'
