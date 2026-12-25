// The system graph shared by the 3D scene and the static SVG fallback.
// Positions are scene units; `svg` is the same layout projected into a 600×380 viewBox.

export const NODES = [
  { id: 'ui',   label: 'Interface', tech: 'React · Next.js · TS',     pos: [-2.7,  0.95,  0.0], svg: [95, 110] },
  { id: 'api',  label: 'API',       tech: 'Node · Express · REST',     pos: [-0.7, -0.15,  0.5], svg: [230, 200] },
  { id: 'data', label: 'Data',      tech: 'PostgreSQL · MongoDB',           pos: [ 0.9, -1.35, -0.3], svg: [360, 315] },
  { id: 'ai', above: true,   label: 'AI',        tech: 'OpenAI · Gemini · Claude',  pos: [ 1.1,  1.15,  0.2], svg: [380, 95] },
  { id: 'ship', label: 'Deploy',    tech: 'Docker · CI/CD · Vercel',   pos: [ 2.8, -0.05,  0.0], svg: [505, 190] },
]

// [from, to] by node index — the order in which the hero entrance brings them live
export const EDGES = [
  [0, 1], // interface → API
  [1, 2], // API → data
  [1, 3], // API → AI
  [3, 4], // AI → deploy
  [2, 4], // data → deploy
]
