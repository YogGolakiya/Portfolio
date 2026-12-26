import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { ArrowUp, Headset, Lock, RotateCcw } from 'lucide-react'
import { createDesk, direction, languageName } from './engine'
import './demo.css'

const PEOPLE = {
  'cu-sam':   { name: 'Sam', speaks: 'English', try: ['I think someone used my card without permission', 'Send $200 to Jo', 'How much does it cost to send money?', 'My password is hunter2', 'Can I pay with crypto?'] },
  'cu-layla': { name: 'Layla', speaks: 'Arabic', try: ['كم رسوم التحويل؟', 'أين طلبي؟', 'أرسل 50 دولار إلى كريم', 'أريد التحدث مع موظف'] },
  'cu-lucia': { name: 'Lucía', speaks: 'Spanish', try: ['¿Cuánto cuesta enviar dinero?', 'Quiero enviar 100 dólares a mi mamá', '¿Dónde está mi pedido?'] },
  'cu-arjun': { name: 'Arjun', speaks: 'Malayalam in Latin letters', try: ['ammakku 500 ayakkanam', 'paisa ethiyo?', 'fee ethra aanu?'] },
}

// The routing rules of the engine (policy.js), in plain words
const RULES = {
  R1: 'The customer asked for a person.',
  R2: 'A high-risk topic always goes to a person, whatever the score.',
  R3: 'The customer sounds frustrated, so a person takes over.',
  R4: 'This language cannot be answered yet.',
  R5: 'The best match is strong and clearly ahead.',
  R6: 'Two meanings are close, so it asks instead of guessing.',
  R7: 'The match is too weak, so a person answers.',
  R8: 'This company does not offer that, so a person answers.',
}
const ROUTES = { answer: 'Answer from an approved article', task: 'Prepare a task to confirm', lookup: 'Look it up', clarify: 'Ask a question', handoff: 'Hand over to a person', smalltalk: 'Reply', unsupported: 'Offer another language' }
const REMOVED = { password: 'password', card: 'card number', otp: 'one-time code', cvv: 'security code', phone: 'phone number', email: 'email address', iban: 'IBAN', govId: 'ID number', account: 'account number' }

function Trace({ trace }) {
  if (!trace) return <p className="bd-quiet">Send a message to see how BridgeDesk reads it and why it answers the way it does.</p>
  const { lang, candidates, decision: d, pii, entities } = trace
  const found = Object.values(entities)
  return (
    <ol className="bd-trace">
      <li><h4>1. Privacy</h4><p>{pii.length ? `Hidden before storing: ${[...new Set(pii)].map(x => REMOVED[x] ?? x).join(', ')}` : 'Nothing private found'}</p></li>
      <li><h4>2. Language</h4><p>{languageName(lang.code)}</p></li>
      <li>
        <h4>3. Likely meanings</h4>
        <ul>
          {candidates.map((c, i) => (
            <li key={c.intent} data-top={i === 0}><span>{c.label}</span><span>{c.score.toFixed(2)}</span><i style={{ '--v': Math.max(0.02, c.score) }} /></li>
          ))}
        </ul>
        {found.length > 0 && <p>Details found: {found.join(', ')}</p>}
      </li>
      {d && <li className="bd-decision" data-person={d.route === 'handoff'}><h4>4. Decision</h4><p><b>{ROUTES[d.route] ?? d.route}</b>{d.priority === 'urgent' && <em>Urgent</em>}</p><p>{RULES[d.rule]} <span className="bd-quiet">Rule {d.rule}</span></p></li>}
    </ol>
  )
}

export default function Demo() {
  const desk = useMemo(createDesk, [])
  const [who, setWho] = useState('cu-sam')
  const [ids, setIds] = useState({})
  const [text, setText] = useState('')
  const [, redraw] = useReducer(n => n + 1, 0)
  const log = useRef(null)
  const field = useRef(null)

  const talk = ids[who]
  const conv = talk && desk.conversation(talk)
  const messages = conv?.messages ?? []
  const last = messages.at(-1)
  const lastBot = messages.findLast(m => m.from === 'bot')
  const traced = messages.findLast(m => m.trace)

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: messages.length > 2 ? 'smooth' : 'instant' }) }, [last?.id])

  const send = said => {
    if (!said.trim()) return
    let id = talk
    if (!id) { id = desk.startConversation(who).id; setIds(x => ({ ...x, [who]: id })) }
    desk.receive(id, said.slice(0, desk.MAX_LEN))
    setText('')
    redraw()
    field.current?.focus()
  }
  const choose = option => { desk.choose(talk, option); redraw(); field.current?.focus() }
  const restart = () => { setIds(x => ({ ...x, [who]: undefined })); setText('') }

  const options = m => {
    if (m.id !== lastBot?.id) return []
    if (m.kind === 'review') return conv.pending?.msgId === m.id ? m.data.actions.map(a => ({ ...a, cardId: m.data.cardId })) : []
    return (m.data?.options ?? []).map(o => ({ ...o, msgId: m.id, intentId: o.intentId ?? m.data.intentId }))
  }

  return (
    <div className="bd">
      <div className="bd-chat">
        <header>
          <label>Customer
            <select value={who} onChange={e => setWho(e.target.value)}>
              {Object.entries(PEOPLE).map(([id, p]) => <option key={id} value={id}>{p.name}, writes {p.speaks}</option>)}
            </select>
          </label>
          <button type="button" onClick={restart} disabled={!talk}><RotateCcw size={15} aria-hidden="true" /> New chat</button>
        </header>

        <div ref={log} className="bd-log" role="log" aria-label="Conversation" tabIndex={0}>
          {!messages.length && <p className="bd-quiet">You are {PEOPLE[who].name}, a customer of a made-up company called Lumora. Choose a message below or write your own.</p>}
          {messages.map(m => (
            <div key={m.id} className="bd-message" data-from={m.from} data-kind={m.kind} dir={direction(m.lang)}>
              {m.kind === 'review' ? (
                <div className="bd-card">
                  <h4>{m.data.title}</h4>
                  <dl>{m.data.rows.map(([k, v, strong]) => <div key={k} data-strong={!!strong}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
                  <p>{m.data.consequence}</p>
                </div>
              ) : <p dir="auto">{m.kind === 'handoff' && <Headset size={16} aria-hidden="true" />}{m.text}</p>}
              {m.pii?.length > 0 && <small><Lock size={13} aria-hidden="true" /> Private details hidden</small>}
              {options(m).length > 0 && <div className="bd-options">{options(m).map(o => <button key={o.label} type="button" data-primary={!!o.primary} onClick={() => choose(o)}>{o.label}</button>)}</div>}
            </div>
          ))}
        </div>

        <div className="bd-try" role="group" aria-label="Example messages">
          {PEOPLE[who].try.map(t => <button key={t} type="button" dir="auto" onClick={() => send(t)}>{t}</button>)}
        </div>
        <form onSubmit={e => { e.preventDefault(); send(text) }}>
          <input ref={field} value={text} onChange={e => setText(e.target.value)} dir="auto" maxLength={desk.MAX_LEN} placeholder="Write as the customer" aria-label="Message" enterKeyHint="send" autoComplete="off" />
          <button type="submit" aria-label="Send" disabled={!text.trim()}><ArrowUp size={18} aria-hidden="true" /></button>
        </form>
      </div>

      <section className="bd-why" aria-labelledby="bd-why"><h3 id="bd-why">Why this answer</h3><Trace trace={traced?.trace} /></section>
    </div>
  )
}
