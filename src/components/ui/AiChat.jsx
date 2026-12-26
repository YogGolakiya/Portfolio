import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence, MotionConfig } from 'framer-motion'
import { ArrowRight, X, Send, Gamepad2, MessageSquare } from 'lucide-react'
import MiniGame from './MiniGame'
import { Face } from '../brand/Logo'
import { answer } from '../../lib/answers'
import { visit } from '../../lib/guide'
import { PROJECTS } from '../../data/portfolio'

// ─── Component ────────────────────────────────────────────────────────────────

const GREETING = {
  role: 'assistant',
  content: "Quick, prewritten answers about Yog's work. Ask about projects, expertise, experience, or how to get in touch.",
}

const CHIPS = [
  { label: 'Projects',     q: 'What are the main projects?' },
  { label: 'Expertise',    q: 'What does Yog build?' },
  { label: 'Experience',   q: 'Where has Yog worked so far?' },
  { label: 'Skills',       q: 'What is the tech stack?' },
]

const SECTIONS = { 'path-studies': 'the career path', 'other-work': 'Other work', expertise: 'Expertise', experience: 'Experience', about: 'About', contact: 'Contact' }
const placeName = go => (go.project ? PROJECTS.find(p => p.id === go.project).title : SECTIONS[go.section])

export default function AiChat() {
  const [open,      setOpen]      = useState(false)
  const [view,      setView]      = useState('chat')
  const [messages,  setMessages]  = useState([GREETING])
  const [input,     setInput]     = useState('')
  const [chipsUsed, setChipsUsed] = useState(false)
  const endRef   = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (view === 'chat') endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, view])

  useEffect(() => {
    if (open && view === 'chat') setTimeout(() => inputRef.current?.focus(), 300)
  }, [open, view])

  useEffect(() => {
    if (!open) return
    const onKey = e => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  function send(content) {
    if (!content.trim()) return
    setInput('')
    setChipsUsed(true)

    const { say, go } = answer(content)
    setMessages(m => [...m, { role: 'user', content }, { role: 'assistant', content: say, go }])
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="chat-dock fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3 md:bottom-6 md:right-6">

      {/* ── Panel ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0,  scale: 1    }}
            exit={{    opacity: 0, y: 16, scale: 0.95 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="w-[min(340px,calc(100vw-32px))] rounded-[4px] overflow-hidden shadow-2xl flex flex-col"
            style={{
              height: 'min(500px, calc(100svh - 160px))',
              background: 'var(--bg)',
              border: '1px solid var(--border2)',
            }}
          >
            {/* Header */}
            <div
              className="flex items-center gap-2.5 px-4 py-3 flex-shrink-0"
              style={{ borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}
            >
              <div
                className="w-8 h-8 rounded-[8px] flex items-center justify-center flex-shrink-0"
                style={{ background: view === 'game' ? 'var(--a1t)' : 'transparent' }}
              >
                {view === 'game'
                  ? <Gamepad2 size={15} style={{ color: 'var(--a1)' }} />
                  : <Face size={32} />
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
                            >
                            <Face size={24} still />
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
                          {m.go && (
                            <button type="button" className="chat-go" onClick={() => { setOpen(false); visit(m.go) }}>
                              Show me {placeName(m.go)} <ArrowRight size={14} aria-hidden="true" />
                            </button>
                          )}
                        </motion.div>
                      </div>
                    ))}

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
                      className="flex-1 bg-transparent text-[16px] outline-none placeholder:text-[var(--text-3)] disabled:opacity-40"
                      style={{ color: 'var(--text)' }}
                    />
                    <button
                      onClick={() => send(input)}
                      aria-label="Send question"
                      disabled={!input.trim()}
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
        className="w-[52px] h-[52px] rounded-full flex items-center justify-center shadow-lg relative overflow-hidden"
        style={open ? { background: 'var(--surface-2)', color: 'var(--text)', border: '1px solid var(--line-3)' } : { color: 'var(--text)' }}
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
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
            >
              <Face size={52} />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
    </MotionConfig>
  )
}
