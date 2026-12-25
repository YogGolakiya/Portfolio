import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bot, X, Send, Sparkles, Zap, Gamepad2, MessageSquare } from 'lucide-react'
import MiniGame from './MiniGame'

// ─── Quick-answer engine — keyword matching over CV facts, no API key needed ──

// `has` matches word starts ("opportunit" → opportunity); `word` matches whole words only ("hi" ≠ "hire")
const has  = (text, ...words) => words.some(w => new RegExp(`(^|[^a-z])${w}`).test(text))
const word = (text, ...words) => words.some(w => new RegExp(`(^|[^a-z])${w}([^a-z]|$)`).test(text))

const RESPONSES = [
  {
    when: t => word(t, 'hi', 'hello', 'hey', 'good morning', 'good evening'),
    say:  "Hi! These are quick answers drawn from Yog's CV — ask about his stack, projects, experience, or how to reach him.",
  },
  {
    when: t => word(t, 'ai') || has(t, 'llm', 'gemini', 'gpt', 'claude', 'prompt', 'generative'),
    say:  "Yog has built three AI products on the Gemini API: BizForge AI (business plans and analysis), MenuVerse AI (restaurant billing with 3D menu views) and an AI URL Security Scanner. He works with Gemini, GPT-4o and Claude, and uses Claude Code, Cursor and Copilot day to day.",
  },
  {
    when: t => has(t, 'stack', 'tech', 'technology', 'language', 'framework', 'skill', 'tools', 'react', 'node', 'python', 'typescript', 'next'),
    say:  "Core stack: TypeScript, React, Next.js, Node.js, Express and Python, with MongoDB and MySQL. Integrations include Stripe, Razorpay, EmailJS and booking APIs; delivery uses Docker, GitHub Actions and Vercel.",
  },
  {
    when: t => has(t, 'project', 'built', 'portfolio', 'work', 'app', 'drwall', 'krishna', 'ecommerce', 'e-commerce', 'dayly', 'coffee'),
    say:  "Headline products: BizForge AI, MenuVerse AI and the AI URL Security Scanner. Live web work includes Dr. Wall Care Products (drwallcare.com), Krishna Motors (krishnamotorss.com) and a MERN e-commerce platform with Stripe. See the Work section for the full list.",
  },
  {
    when: t => has(t, 'experience', 'years', 'background', 'career', 'goyani', 'company', 'role', 'worked'),
    say:  "3+ years: Full Stack Developer at Goyani Technologies (May 2023 – Apr 2024), self-employed freelance with 6+ production apps serving 20K+ monthly users (May 2024 – Jun 2026), then a remote contract via a Dubai freelance company delivering 25+ CMS websites (Jul – Sep 2026).",
  },
  {
    when: t => has(t, 'result', 'impact', 'metric', 'performance', 'lighthouse', 'speed', 'test'),
    say:  "A few outcomes from the CV: Lighthouse 62 → 94 and 45% faster Time-to-Interactive (freelance); deploy time cut 60% with CI/CD; at Goyani, bundle size −38%, mobile load 4.2s → 1.9s, and test coverage 45% → 82%.",
  },
  {
    when: t => has(t, 'available', 'hire', 'hiring', 'job', 'position', 'open to', 'looking', 'opportunit'),
    say:  "Yog is looking for Software Engineer roles in Dubai and is open to freelance product work. The fastest route is email: golakiyayog@gmail.com.",
  },
  {
    when: t => has(t, 'salary', 'pay', 'compensation', 'package', 'rate'),
    say:  "That's best discussed directly — email golakiyayog@gmail.com.",
  },
  {
    when: t => has(t, 'education', 'degree', 'university', 'uowd', 'msc', 'bca', 'study', 'master'),
    say:  "BCA from Veer Narmad South Gujarat University (2020–2023). Currently pursuing a Master of Digital Transformation at the University of Wollongong in Dubai (since Apr 2026), with Data Science and Cybersecurity coursework.",
  },
  {
    when: t => has(t, 'location', 'based', 'where', 'dubai', 'uae', 'remote'),
    say:  "Yog is based in Dubai, UAE.",
  },
  {
    when: t => has(t, 'contact', 'email', 'phone', 'reach', 'linkedin', 'github'),
    say:  "Email golakiyayog@gmail.com · phone +971 50 307 8898 · GitHub YogGolakiya · LinkedIn yog-golakiya-456b26238.",
  },
  {
    when: t => has(t, 'cv', 'resume', 'download', 'pdf'),
    say:  "Use the Resume button in the navigation or the hero to download the PDF.",
  },
  {
    when: t => has(t, 'thank', 'thanks', 'great', 'awesome', 'helpful'),
    say:  "Glad that helped. For anything else, email golakiyayog@gmail.com.",
  },
]

const FALLBACK = "I can answer questions about Yog's stack, projects, experience, results, education, or contact details. Try one of those."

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
  content: "Quick answers about Yog, drawn from his CV. Ask about his stack, projects, experience, or how to reach him.",
}

const CHIPS = [
  { label: 'Tech Stack',    q: "What is Yog's tech stack?" },
  { label: 'Key Projects',  q: "Tell me about Yog's key projects." },
  { label: 'Results',       q: "What results has Yog delivered?" },
  { label: 'AI Products',   q: "What AI products has Yog built?" },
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
    <div className="fixed bottom-6 right-6 z-[200] flex flex-col items-end gap-3">

      {/* ── Panel ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0,  scale: 1    }}
            exit={{    opacity: 0, y: 16, scale: 0.95 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="w-[340px] rounded-[18px] overflow-hidden shadow-2xl flex flex-col"
            style={{
              height: 500,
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
                <p className="text-[13px] font-semibold leading-tight" style={{ color: 'var(--text)' }}>
                  {view === 'game' ? 'Mini Game' : 'Ask about Yog'}
                </p>
                <div className="flex items-center gap-1">
                  <Sparkles size={9} style={{ color: 'var(--a3)' }} />
                  <p className="font-mono text-[9px] tracking-[.12em]" style={{ color: 'var(--muted)' }}>
                    {view === 'game' ? 'MEMORY MATCH · TECH EDITION' : 'QUICK ANSWERS · FROM THE CV'}
                  </p>
                </div>
              </div>

              {/* Online dot */}
              {view === 'chat' && (
                <div className="flex items-center gap-1.5 mr-1">
                  <motion.div
                    className="w-2 h-2 rounded-full"
                    style={{ background: 'var(--a2)' }}
                    animate={{ opacity: [1, 0.4, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                  <span className="font-mono text-[9px]" style={{ color: 'var(--muted)' }}>ONLINE</span>
                </div>
              )}

              {/* Game toggle */}
              <button
                onClick={() => setView(v => v === 'chat' ? 'game' : 'chat')}
                title={view === 'game' ? 'Back to chat' : 'Play a game'}
                className="w-7 h-7 rounded-full flex items-center justify-center border transition-all hover:scale-110 mr-1"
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
                className="w-7 h-7 rounded-full flex items-center justify-center transition-all hover:scale-110"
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
                          className="max-w-[232px] px-3.5 py-2.5 text-[12.5px] leading-[1.68]"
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
                            className="font-mono text-[9px] tracking-[.1em] px-2.5 py-1 rounded-[20px] border transition-all hover:-translate-y-0.5 disabled:opacity-40"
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
                      className="flex-1 bg-transparent text-[12.5px] outline-none placeholder:opacity-40 disabled:opacity-40"
                      style={{ color: 'var(--text)' }}
                    />
                    <button
                      onClick={() => send(input)}
                      disabled={!input.trim() || loading}
                      className="w-7 h-7 rounded-full flex items-center justify-center transition-all hover:scale-110 disabled:opacity-30"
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
        className="w-14 h-14 rounded-full flex items-center justify-center shadow-lg relative overflow-hidden"
        style={{ background: 'var(--a1)', color: 'var(--btnt)', border: 'none', cursor: 'pointer' }}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.93 }}
        title="Quick answers about Yog" aria-label="Open quick answers about Yog"
      >
        {!open && (
          <motion.div
            className="absolute inset-0 rounded-full"
            style={{ border: '2px solid var(--a1)' }}
            animate={{ scale: [1, 1.6], opacity: [0.5, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
          />
        )}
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
              <Zap size={20} />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  )
}
