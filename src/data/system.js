// The system graph shared by the 3D scene and the static SVG fallback.
// Positions are scene units; `svg` is the same layout projected into a 600×380 viewBox.

export const NODES = [
  { id: 'ui',   label: 'Interface', tech: 'React · Next.js · TS',     pos: [-2.7,  0.95,  0.0], svg: [80, 110] },
  { id: 'api',  label: 'API',       tech: 'Node · Express · REST',     pos: [-0.7, -0.15,  0.5], svg: [230, 200] },
  { id: 'data', label: 'Data',      tech: 'MongoDB · MySQL',           pos: [ 0.9, -1.35, -0.3], svg: [360, 315] },
  { id: 'ai',   label: 'AI',        tech: 'Gemini · GPT-4o · Claude',  pos: [ 1.1,  1.15,  0.2], svg: [380, 75] },
  { id: 'ship', label: 'Deploy',    tech: 'Docker · CI/CD · Vercel',   pos: [ 2.8, -0.05,  0.0], svg: [525, 190] },
]

// [from, to] by node index — the order in which the scroll story brings them live
export const EDGES = [
  [0, 1], // interface → API
  [1, 2], // API → data
  [1, 3], // API → AI
  [3, 4], // AI → deploy
  [2, 4], // data → deploy
]

export const STEPS = [
  {
    id: 'interface',
    n: '01',
    title: 'Interfaces people actually use',
    body: 'React, Next.js and TypeScript front ends — fast on mobile and accessible. In freelance work I raised Lighthouse performance from 62 to 94.',
    edges: [0],
    focus: 0,
  },
  {
    id: 'api',
    n: '02',
    title: 'APIs and data that hold up',
    body: 'Node, Express and Python services over MongoDB and MySQL, with payments and booking integrations wired in — Stripe, Razorpay, EmailJS.',
    edges: [1],
    focus: 2,
  },
  {
    id: 'ai',
    n: '03',
    title: 'AI where it earns its place',
    body: 'Structured prompting against Gemini, GPT-4o and Claude — behind three products: business planning, URL threat analysis, and a 3D menu system.',
    edges: [2],
    focus: 3,
  },
  {
    id: 'ship',
    n: '04',
    title: 'Shipped, not just built',
    body: 'Docker, GitHub Actions and Vercel pipelines that cut deploy time by 60% — and live products clients and users rely on.',
    edges: [3, 4],
    focus: 4,
  },
]
