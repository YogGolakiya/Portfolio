import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence, MotionConfig } from 'framer-motion'
import { Bot, X, Send, Gamepad2, MessageSquare } from 'lucide-react'
import MiniGame from './MiniGame'
import { EDUCATION, EXPERIENCE, PERSONAL, PROJECTS, SERVICES, SKILLS } from '../../data/portfolio'

// ─── Quick-answer engine — keyword matching over src/data/portfolio.js, no API key needed ──

// `has` matches word starts ("opportunit" → opportunity); `word` matches whole words only ("hi" ≠ "hire")
const has  = (text, ...words) => words.some(w => new RegExp(`(^|[^a-z])${w}`).test(text))
const word = (text, ...words) => words.some(w => new RegExp(`(^|[^a-z])${w}([^a-z]|$)`).test(text))

const CONTACT = `Email ${PERSONAL.email}, call ${PERSONAL.phone}, or use the form at the bottom of the home page.`
const roles = EXPERIENCE.map(x => `${x.role}, ${x.org} (${x.period})`).join('; ')
const featured = PROJECTS.map(p => p.title).join(', ')
const about = id => { const p = PROJECTS.find(x => x.id === id); return `${p.title}: ${p.summary} ${p.note}` }

const RESPONSES = [
  { when: t => word(t, 'hi', 'hello', 'hey', 'good morning', 'good evening'),
    say: "Hi! Ask about Yog's projects, services, experience, or how to start a project." },
  { when: t => has(t, 'bridgedesk', 'bridge desk'), say: about('bridgedesk') },
  { when: t => has(t, 'menuverse', 'restaurant'), say: about('menuverse') },
  { when: t => has(t, 'kgb', 'pravasi', 'bank'), say: about('kgb-pravasi-companion') },
  { when: t => has(t, 'cost', 'price', 'pricing', 'budget', 'quote', 'salary', 'compensation') || word(t, 'pay', 'rate', 'rates'),
    say: `That depends on the scope, so it is best discussed directly. ${CONTACT}` },
  { when: t => has(t, 'available', 'availability', 'hire', 'hiring', 'freelanc', 'job', 'opportunit', 'start a project'),
    say: `Yog is ${PERSONAL.availability.toLowerCase()}, in Dubai or remote. ${CONTACT}` },
  { when: t => has(t, 'service', 'offer', 'help with', 'build for'),
    say: SERVICES.map(s => `${s.title}: ${s.text}`).join(' ') },
  { when: t => word(t, 'ai') || has(t, 'llm', 'gemini', 'gpt', 'claude', 'automation'),
    say: 'BridgeDesk is a multilingual support assistant with safe hand-off to a person. MenuVerse uses OpenAI and Gemini to help restaurants write menus and flag allergens. Yog has also built a support-ticket classifier and a link-safety scanner.' },
  { when: t => has(t, 'result', 'impact', 'metric', 'performance', 'lighthouse', 'speed'),
    say: 'From the CV: in freelance work, Lighthouse went from 62 to 94 and deployment time fell by 60%. At Goyani Technologies, mobile load time went from 4.2s to 1.9s and test coverage from 45% to 82%.' },
  { when: t => has(t, 'experience', 'years', 'background', 'career', 'goyani', 'company', 'role'),
    say: `Yog has built for the web since May 2023. ${roles}.` },
  { when: t => has(t, 'project', 'built', 'portfolio', 'work', 'app'),
    say: `The main projects are ${featured}. Each has its own page under Work, and client websites are under Other work.` },
  { when: t => has(t, 'stack', 'tech', 'framework', 'skill', 'tool', 'react', 'node', 'python', 'typescript', 'next'),
    say: SKILLS.map(s => `${s.group}: ${s.items.join(', ')}.`).join(' ') },
  { when: t => has(t, 'education', 'degree', 'university', 'uowd', 'bca', 'study', 'master'),
    say: EDUCATION.map(e => `${e.degree}, ${e.school} (${e.period}).`).join(' ') },
  { when: t => has(t, 'location', 'based', 'where', 'dubai', 'uae', 'remote'), say: `Yog is based in ${PERSONAL.location} and works remotely too.` },
  { when: t => has(t, 'contact', 'email', 'phone', 'reach', 'linkedin', 'github'), say: CONTACT },
  { when: t => has(t, 'cv', 'resume', 'download', 'pdf'), say: 'You can download the resume from the About section or the footer.' },
  { when: t => has(t, 'thank', 'great', 'awesome', 'helpful'), say: `Glad that helped. ${CONTACT}` },
]

const FALLBACK = "I can answer questions about Yog's projects, services, experience, skills or contact details. Try one of those."

function getResponse(text) {
  const t = text.toLowerCase()
  const rule = RESPONSES.find(r => r.when(t))
  return rule ? rule.say : FALLBACK
}

// Answers are instant — no simulated "thinking"
const thinkDelay = () => Promise.resolve()

// ─── Component ────────────────────────────────────────────────────────────────

const GREETING = {
  role: 'assistant',
  content: "Quick, prewritten answers about Yog's work. Ask about projects, services, experience, or how to start.",
}

const CHIPS = [
  { label: 'Projects',     q: 'What are the main projects?' },
  { label: 'Services',     q: 'What services do you offer?' },
  { label: 'Availability', q: 'Is Yog available for freelance work?' },
  { label: 'Skills',       q: 'What is the tech stack?' },
]

function Dots() {
  return (
    <div className="flex items-center gap-1 px-4 py-3">
      {[0, 1, 2].map(i => (
        <motion.span
          key={i}
          style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--a1)', display: 'block' }}
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 0.6, delay: i * 0.15, repeat: Infinity }}
        />
      ))}
    </div>
  )
}

export default function AiChat() {
  const [open,      setOpen]      = useState(false)
  const [view,      setView]      = useState('chat')
  const [messages,  setMessages]  = useState([GREETING])
  const [input,     setInput]     = useState('')
  const [loading,   setLoading]   = useState(false)
  const [chipsUsed, setChipsUsed] = useState(false)
  const endRef   = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (view === 'chat') endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading, view])

  useEffect(() => {
    if (open && view === 'chat') setTimeout(() => inputRef.current?.focus(), 300)
  }, [open, view])

  useEffect(() => {
    if (!open) return
    const onKey = e => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  async function send(content) {
    if (!content.trim() || loading) return
    setInput('')
    setChipsUsed(true)

    setMessages(m => [...m, { role: 'user', content }])
    setLoading(true)

    await thinkDelay()

    setMessages(m => [...m, { role: 'assistant', content: getResponse(content) }])
    setLoading(false)
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3 md:bottom-6 md:right-6">

      {/* ── Panel ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0,  scale: 1    }}
            exit={{    opacity: 0, y: 16, scale: 0.95 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="w-[min(340px,calc(100vw-32px))] rounded-[18px] overflow-hidden shadow-2xl flex flex-col"
            style={{
              height: 'min(500px, calc(100svh - 160px))',
              background: 'var(--nav-bg)',
              border: '1px solid var(--border2)',
              backdropFilter: 'blur(24px)',
            }}
          >
            {/* Header */}
            <div
              className="flex items-center gap-2.5 px-4 py-3 flex-shrink-0"
              style={{ borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}
            >
              <div
                className="w-8 h-8 rounded-[8px] flex items-center justify-center flex-shrink-0"
                style={{ background: 'var(--a1t)' }}
              >
                {view === 'game'
                  ? <Gamepad2 size={15} style={{ color: 'var(--a1)' }} />
                  : <Bot      size={15} style={{ color: 'var(--a1)' }} />
                }
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-semibold leading-tight" style={{ color: 'var(--text)' }}>
                  {view === 'game' ? 'Mini Game' : 'Ask about Yog'}
                </p>
                <div className="flex items-center gap-1">
                  <p className="text-[13px]" style={{ color: 'var(--muted)' }}>
                    {view === 'game' ? 'Memory match' : 'Quick answers'}
                  </p>
                </div>
              </div>

              {/* Game toggle */}
              <button
                onClick={() => setView(v => v === 'chat' ? 'game' : 'chat')}
                aria-label={view === 'game' ? 'Back to quick answers' : 'Play a memory game'}
                className="w-9 h-9 rounded-full flex items-center justify-center border transition-all hover:scale-110 mr-1"
                style={{
                  borderColor: 'var(--border2)',
                  background:  view === 'game' ? 'var(--a1t)' : 'transparent',
                  color:       view === 'game' ? 'var(--a1)' : 'var(--sub)',
                }}
              >
                {view === 'game' ? <MessageSquare size={12} /> : <Gamepad2 size={12} />}
              </button>

              {/* Close */}
              <button
                onClick={() => setOpen(false)}
                aria-label="Close quick answers"
                className="w-9 h-9 rounded-full flex items-center justify-center transition-all hover:scale-110"
                style={{ background: 'var(--border)', color: 'var(--sub)' }}
              >
                <X size={13} />
              </button>
            </div>

            {/* Content area */}
            <AnimatePresence mode="wait">
              {view === 'game' ? (
                <motion.div key="game" className="flex-1 min-h-0"
                  initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 30 }} transition={{ duration: 0.22 }}
                >
                  <MiniGame />
                </motion.div>
              ) : (
                <motion.div key="chat" className="flex flex-col flex-1 min-h-0"
                  initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.22 }}
                >
                  {/* Messages */}
                  <div
                    className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5"
                    style={{ scrollbarWidth: 'none' }}
                  >
                    {messages.map((m, i) => (
                      <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        {m.role === 'assistant' && (
                          <div
                            className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mr-2 mt-0.5"
                            style={{ background: 'var(--a1t)' }}
                          >
                            <Bot size={11} style={{ color: 'var(--a1)' }} />
                          </div>
                        )}
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.22 }}
                          className="max-w-[232px] px-3.5 py-2.5 text-[14px] leading-[1.68]"
                          style={
                            m.role === 'user'
                              ? { background: 'var(--a1)', color: 'var(--btnt)', borderRadius: '14px 14px 4px 14px' }
                              : { background: 'var(--surface)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: '14px 14px 14px 4px' }
                          }
                        >
                          {m.content}
                        </motion.div>
                      </div>
                    ))}

                    {loading && (
                      <div className="flex justify-start">
                        <div
                          className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mr-2 mt-0.5"
                          style={{ background: 'var(--a1t)' }}
                        >
                          <Bot size={11} style={{ color: 'var(--a1)' }} />
                        </div>
                        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '14px 14px 14px 4px' }}>
                          <Dots />
                        </div>
                      </div>
                    )}
                    <div ref={endRef} />
                  </div>

                  {/* Quick chips */}
                  <AnimatePresence>
                    {!chipsUsed && (
                      <motion.div
                        initial={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="px-3 pb-2 flex flex-wrap gap-1.5 overflow-hidden"
                      >
                        {CHIPS.map(c => (
                          <button
                            key={c.label}
                            onClick={() => send(c.q)}
                            disabled={loading}
                            className="text-[13px] px-3 py-1.5 rounded-[20px] border transition-all hover:-translate-y-0.5 disabled:opacity-40"
                            style={{
                              color:       'var(--a1)',
                              background:  'var(--a1t)',
                              borderColor: 'color-mix(in srgb,var(--a1) 30%,transparent)',
                              cursor:      'pointer',
                            }}
                          >
                            {c.label}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Input row */}
                  <div
                    className="flex items-center gap-2 px-3 py-2.5 flex-shrink-0"
                    style={{ borderTop: '1px solid var(--border)' }}
                  >
                    <input
                      ref={inputRef}
                      value={input}
                      onChange={e => setInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send(input)}
                      placeholder="Ask about Yog's experience…" aria-label="Your question"
                      disabled={loading}
                      className="flex-1 bg-transparent text-[14px] outline-none placeholder:opacity-40 disabled:opacity-40"
                      style={{ color: 'var(--text)' }}
                    />
                    <button
                      onClick={() => send(input)}
                      aria-label="Send question"
                      disabled={!input.trim() || loading}
                      className="w-9 h-9 rounded-full flex items-center justify-center transition-all hover:scale-110 disabled:opacity-30"
                      style={{ background: 'var(--a1)', color: 'var(--btnt)', border: 'none', cursor: 'pointer' }}
                    >
                      <Send size={12} />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toggle button */}
      <motion.button
        onClick={() => setOpen(p => !p)}
        className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg relative overflow-hidden"
        style={{ background: 'var(--surface-2)', color: 'var(--text)', border: '1px solid var(--line-3)', cursor: 'pointer' }}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.93 }}
        aria-expanded={open} aria-label={open ? 'Close quick answers' : 'Open quick answers about Yog'}
      >
        <AnimatePresence mode="wait">
          {open ? (
            <motion.div key="x"
              initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.18 }}
            >
              <X size={20} />
            </motion.div>
          ) : (
            <motion.div key="bot"
              initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.18 }}
            >
              <MessageSquare size={20} />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
    </MotionConfig>
  )
}
