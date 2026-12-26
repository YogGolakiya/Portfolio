import { EDUCATION, EXPERIENCE, EXPERTISE, OTHER_WORK, PERSONAL, PROJECTS, SKILLS } from '../data/portfolio'

// Prewritten answers for the guide and the message button. An answer may also know where to go:
// `go` is { project, show } for a wall in the gallery, or { section } for a part of the page.

// `has` matches word starts ("opportunit" → opportunity); `word` matches whole words only ("hi" ≠ "hire")
const has  = (text, ...words) => words.some(w => new RegExp(`(^|[^a-z])${w}`).test(text))
const word = (text, ...words) => words.some(w => new RegExp(`(^|[^a-z])${w}([^a-z]|$)`).test(text))

const CONTACT = `Email ${PERSONAL.email}, call ${PERSONAL.phone}, or use the form at the bottom of the home page.`
const roles = EXPERIENCE.map(x => `${x.role}, ${x.org} (${x.period})`).join('; ')
const featured = PROJECTS.map(p => p.title).join(', ')
const about = id => { const p = PROJECTS.find(x => x.id === id); return `${p.title}: ${p.summary} ${p.note}` }

// ── Technologies: what the visitor may type, and the names used in portfolio.js ──
const TECH = [
  { ask: ['react'], names: ['React', 'Next.js'], because: { 'Next.js': 'Next.js, which is built on React' } },
  { ask: ['next.js', 'nextjs', 'next js'], names: ['Next.js'] },
  { ask: ['typescript'], names: ['TypeScript'] },
  { ask: ['javascript', 'js'], names: ['JavaScript'] },
  { ask: ['node', 'node.js', 'nodejs', 'express', 'mern'], names: ['Node.js', 'MERN / MEAN'] },
  { ask: ['python', 'fastapi', 'fast api'], names: ['Python', 'FastAPI'] },
  { ask: ['postgres', 'postgresql', 'sql', 'database', 'databases', 'redis'], names: ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis'] },
  { ask: ['mongodb', 'mongo'], names: ['MongoDB'] },
  { ask: ['docker', 'devops'], names: ['Docker'] },
  { ask: ['openai', 'gpt', 'gemini', 'llm'], names: ['OpenAI', 'Gemini', 'Gemini API'] },
  { ask: ['stripe', 'payments', 'payment', 'checkout'], names: ['Stripe'] },
  { ask: ['firebase'], names: ['Firebase'] },
  { ask: ['flutter', 'mobile app', 'mobile apps'], names: ['Flutter'] },
  { ask: ['php', 'mysql'], names: ['PHP', 'MySQL'] },
  { ask: ['tailwind'], names: ['Tailwind CSS'] },
  { ask: ['figma'], names: ['Figma'] },
  { ask: ['machine learning', 'scikit-learn', 'data science'], names: ['scikit-learn'] },
]
const list = items => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)

function byTechnology(t) {
  const tech = TECH.find(x => word(t, ...x.ask.map(a => a.replace('.', '\\.'))))
  if (!tech) return null
  const used = item => item.stack.filter(s => tech.names.includes(s))
  const walls = PROJECTS.filter(p => used(p).length)
  const others = OTHER_WORK.filter(w => used(w).length)
  if (!walls.length && !others.length) return null
  if (!walls.length) return { say: `Yog used ${used(others[0])[0]} in ${list(others.map(w => w.title))}, under Other work.`, go: { section: 'other-work' } }
  const p = walls[0]
  const say = `${p.title} uses ${list(used(p).map(n => tech.because?.[n] ?? n))}.${others.length ? ` There is more in ${list(others.slice(0, 3).map(w => w.title))}.` : ''}`
  return { say, go: { project: p.id, show: p.id === 'menuverse' ? 'plan' : 0 } }
}

const RULES = [
  { when: t => word(t, 'hi', 'hello', 'hey', 'good morning', 'good evening'),
    say: 'Hi! Ask about Yog\'s projects, expertise, experience, or how to get in touch.' },
  { when: t => has(t, 'bridgedesk', 'bridge desk'), say: about('bridgedesk'), go: { project: 'bridgedesk', show: 0 } },
  { when: t => has(t, 'menuverse', 'menu verse', 'restaurant'), say: about('menuverse'), go: { project: 'menuverse', show: 0 } },
  { when: t => has(t, 'kgb', 'pravasi', 'bank'), say: about('kgb-pravasi-companion'), go: { project: 'kgb-pravasi-companion', show: 0 } },
  { when: t => has(t, 'cost', 'price', 'pricing', 'budget', 'quote', 'salary', 'compensation') || word(t, 'pay', 'rate', 'rates'),
    say: `Yog is not taking on freelance projects, so there are no prices here. For anything else: ${CONTACT}`, go: { section: 'contact' } },
  { when: t => has(t, 'available', 'availability', 'hire', 'hiring', 'freelanc', 'job', 'opportunit', 'start a project', 'contract', 'work with', 'work for', 'build me', 'build my', 'make me', 'make my'),
    say: `Yog is ${PERSONAL.availability.replace('Working', 'working')}. For anything else: ${CONTACT}`, go: { section: 'contact' } },
  { find: byTechnology },
  { when: t => has(t, 'full-stack', 'full stack', 'fullstack', 'backend', 'back-end', 'back end', 'server', 'architecture', 'how it is built', "how it's built") || word(t, 'api', 'apis'),
    say: 'MenuVerse shows the full stack best: a Next.js app, a Python API, a PostgreSQL database and background workers.', go: { project: 'menuverse', show: 'plan' } },
  { when: t => has(t, 'language', 'arabic', 'multilingual', 'translat', 'support desk', 'chatbot'),
    say: 'BridgeDesk answers customers in English, Spanish, Arabic, Malayalam and Hindi, and shows why it chose each reply.', go: { project: 'bridgedesk', show: 1 } },
  { when: t => has(t, 'user test', 'user research', 'research', 'survey', 'design thinking', 'prototyp', 'fintech', 'money'),
    say: 'The KGB Pravasi Companion began with a survey of 43 people and changed after three user tests.', go: { project: 'kgb-pravasi-companion', show: 1 } },
  { when: t => word(t, 'ai') || has(t, 'claude', 'automation', 'artificial'),
    say: 'BridgeDesk is a multilingual support assistant with safe hand-off to a person. MenuVerse uses OpenAI and Gemini to help restaurants write menus and flag allergens. Yog has also built a support-ticket classifier and a link-safety scanner.', go: { project: 'bridgedesk', show: 1 } },
  { when: t => has(t, 'expertise', 'service', 'offer', 'help with', 'what do you build', 'what does yog build'),
    say: EXPERTISE.map(s => `${s.title}: ${s.text}`).join(' '), go: { section: 'expertise' } },
  { when: t => has(t, 'result', 'impact', 'metric', 'performance', 'lighthouse', 'speed'),
    say: 'From the CV: in self-employed work, Lighthouse went from 62 to 94 and deployment time fell by 60%. During the internship at Goyani Technologies, mobile load time went from 4.2s to 1.9s and test coverage from 45% to 82%.', go: { section: 'experience' } },
  { when: t => has(t, 'career', 'story', 'journey', 'timeline', 'path'),
    say: 'Yog\'s path runs from his studies in Surat to Danube Group in Dubai, with four stops on the way.', go: { section: 'path-studies' } },
  { when: t => has(t, 'experience', 'years', 'background', 'goyani', 'company', 'role', 'worked', 'intern', 'danube'),
    say: `Yog has built for the web since May 2023. ${roles}.`, go: { section: 'experience' } },
  { when: t => has(t, 'client', 'website', 'e-commerce', 'ecommerce', 'shop'),
    say: 'Client websites and an e-commerce platform are under Other work, with live links.', go: { section: 'other-work' } },
  { when: t => has(t, 'project', 'built', 'portfolio', 'work', 'app'),
    say: `The main projects are ${featured}. Each has its own page under Work, and client websites are under Other work.`, go: { project: PROJECTS[0].id, show: 0 } },
  { when: t => has(t, 'stack', 'tech', 'framework', 'skill', 'tool'),
    say: SKILLS.map(s => `${s.group}: ${s.items.join(', ')}.`).join(' '), go: { project: 'menuverse', show: 'plan' } },
  { when: t => has(t, 'education', 'degree', 'university', 'uowd', 'bca', 'study', 'master'),
    say: EDUCATION.map(e => `${e.degree}, ${e.school} (${e.period}).`).join(' '), go: { section: 'experience' } },
  { when: t => has(t, 'location', 'based', 'where', 'dubai', 'uae', 'remote'), say: `Yog is based in ${PERSONAL.location}.`, go: { section: 'about' } },
  { when: t => has(t, 'contact', 'email', 'phone', 'reach', 'linkedin', 'github'), say: CONTACT, go: { section: 'contact' } },
  { when: t => has(t, 'cv', 'resume', 'download', 'pdf'), say: 'You can download the resume from the About section or the footer.', go: { section: 'about' } },
  { when: t => has(t, 'thank', 'great', 'awesome', 'helpful'), say: `Glad that helped. ${CONTACT}` },
]

const FALLBACK = { say: "I can answer questions about Yog's projects, expertise, experience, skills or contact details. Try one of those." }

export function answer(text) {
  const t = text.toLowerCase()
  for (const r of RULES) {
    const found = r.find ? r.find(t) : r.when(t) && { say: r.say, go: r.go }
    if (found) return found
  }
  return FALLBACK
}
