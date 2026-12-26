// How each project is built, for the "How it's built" view. Every box and line was checked against the source:
// the BridgeDesk and MenuVerse repositories (Dec 2026) and the published KGB prototype. Do not add parts that are not there.
// A project has three layers of nodes, wires between them, and one real path to follow through the drawing.
export const BLUEPRINTS = {
  bridgedesk: {
    intro: 'BridgeDesk has no server. The whole product is plain JavaScript that runs in the browser, with one engine behind every screen.',
    layers: [
      { title: 'Screens', note: 'HTML and CSS, no framework', nodes: [
        { id: 'chat', name: 'Customer chat', sub: 'five reply languages', text: 'The chat a customer sees, in their own language and reading direction.' },
        { id: 'inbox', name: 'Agent inbox', sub: 'reply, assign, resolve', text: 'Agents see the conversation, its priority, a summary and the reason it reached them.' },
        { id: 'knowledge', name: 'Knowledge base', sub: 'review and approve', text: 'A reviewer approves an answer before the assistant may use it.' },
        { id: 'canvas', name: 'Workflow builder', sub: 'visual canvas', text: 'Teams connect triggers, checks, approvals and actions, then test-run them.' },
      ] },
      { title: 'Engine', note: 'Pure JavaScript, tested in Node', nodes: [
        { id: 'privacy', name: 'Privacy scan', sub: 'pii.js', text: 'Passwords, codes and card numbers are removed before anything else reads the message.' },
        { id: 'intent', name: 'Language and intent', sub: 'nlp.js, TF-IDF matching', text: 'Finds the language, scores the likely meanings and picks out names and amounts. No outside AI service.' },
        { id: 'policy', name: 'Routing rules', sub: 'policy.js, eight rules', text: 'The matcher only suggests. Fixed rules decide whether to answer, ask, act or call a person.' },
        { id: 'flows', name: 'Workflow engine', sub: 'workflows.js', text: 'Runs the automations as a local simulation. Outside connectors are mocks that send nothing.' },
      ] },
      { title: 'Data', note: 'Stays in the browser', nodes: [
        { id: 'store', name: 'Workspace', sub: 'localStorage, one document', text: 'Conversations, settings and customers. Real use would need a server and access control here.' },
        { id: 'articles', name: 'Approved articles', sub: 'a version per language', text: 'Answers come only from here, and only in a version that a person approved.' },
        { id: 'audit', name: 'Audit log', sub: 'every decision', text: 'Records hand-offs, approvals and removed secrets.' },
      ] },
    ],
    wires: [['chat', 'privacy'], ['privacy', 'intent'], ['intent', 'policy'], ['policy', 'inbox'], ['policy', 'articles'], ['policy', 'audit'], ['knowledge', 'articles'], ['canvas', 'flows'], ['privacy', 'store'], ['flows', 'store']],
    path: { label: 'Follow a message', steps: [
      { at: ['chat'], text: 'A customer writes: "I think someone used my card without permission."' },
      { at: ['privacy'], text: 'Card numbers and passwords are removed first.' },
      { at: ['intent'], text: 'The matcher suggests "fraud" and scores the alternatives.' },
      { at: ['policy'], text: 'Rule R2: a high-risk topic always goes to a person, whatever the score.' },
      { at: ['audit'], text: 'The decision and its reason are recorded.' },
      { at: ['inbox'], text: 'An agent receives it, marked urgent, with a summary.' },
    ] },
  },

  menuverse: {
    intro: 'MenuVerse is a full-stack product: a Next.js app, a Python API, a PostgreSQL database and background workers, all in Docker.',
    layers: [
      { title: 'Screens', note: 'Next.js 15 and TypeScript', nodes: [
        { id: 'menu', name: 'Guest menu', sub: '/menu/[restaurantId]', text: 'Opens from the table QR code. Guests filter by diet and allergens, then order.' },
        { id: 'track', name: 'Order tracking', sub: '/track/[orderId]', text: 'Follows one order live. It receives the status only, never another guest\'s details.' },
        { id: 'kitchen', name: 'Kitchen display', sub: '/kitchen', text: 'Orders in three columns: new, preparing and ready.' },
        { id: 'admin', name: 'Owner dashboard', sub: 'menu, tables, analytics', text: 'Menu and table management beside revenue, top dishes and peak hours.' },
      ] },
      { title: 'API', note: 'Python and FastAPI', nodes: [
        { id: 'orders', name: 'Orders', sub: 'POST /api/v1/orders', text: 'Prices come from the database, not from the phone. Status changes follow fixed rules.' },
        { id: 'live', name: 'Live updates', sub: 'WebSocket /ws/track', text: 'Pushes each status change. Redis passes it on to every running copy of the API.' },
        { id: 'ai', name: 'AI tools', sub: 'OpenAI and Gemini', text: 'Writes descriptions, estimates nutrition, detects allergens and reads food photos.' },
        { id: 'auth', name: 'Sign-in and roles', sub: 'JWT, owner and staff', text: 'Owners, staff and guests each reach only their own part.' },
      ] },
      { title: 'Data', note: 'Docker Compose', nodes: [
        { id: 'postgres', name: 'PostgreSQL', sub: 'SQLAlchemy, Alembic', text: 'Restaurants, menus, tables, orders and more, with versioned migrations.' },
        { id: 'redis', name: 'Redis', sub: 'cache, queue, pub/sub', text: 'Carries live events between API copies and holds the background queue.' },
        { id: 'worker', name: 'Celery worker', sub: 'email, SMS, webhooks', text: 'Slow jobs run here, so guests never wait for them.' },
      ] },
    ],
    wires: [['menu', 'orders'], ['orders', 'postgres'], ['orders', 'redis'], ['redis', 'live'], ['live', 'track'], ['kitchen', 'orders'], ['admin', 'auth'], ['admin', 'ai'], ['auth', 'postgres'], ['redis', 'worker']],
    path: { label: 'Follow an order', steps: [
      { at: ['menu'], text: 'A guest scans the table code and orders butter chicken.' },
      { at: ['orders'], text: 'The API checks the table, the stock and the price.' },
      { at: ['postgres'], text: 'The order is saved. Nobody is told until this succeeds.' },
      { at: ['kitchen'], text: 'It appears on the kitchen display, and a cook moves it along.' },
      { at: ['redis'], text: 'Each change is published once to every copy of the API.' },
      { at: ['live'], text: 'A WebSocket sends the new status out.' },
      { at: ['track'], text: 'The guest\'s phone shows "Preparing" without a refresh.' },
    ] },
  },

  'kgb-pravasi-companion': {
    intro: 'This is a clickable prototype for user tests. One web page holds every screen, and the bank behind it is simulated.',
    layers: [
      { title: 'Screens', note: 'HTML, CSS, JavaScript', nodes: [
        { id: 'signup', name: 'Sign-up', sub: 'UAE PASS or passport', text: 'Scans a sample ID and fills in the details. No real document is read.' },
        { id: 'assistant', name: 'Assistant', sub: 'prepares a transfer', text: 'Understands a request in English and shows what the family receives.' },
        { id: 'confirm', name: 'Confirm', sub: 'fingerprint', text: 'Nothing is sent until the customer confirms with a fingerprint.' },
        { id: 'tracker', name: 'Tracker', sub: 'UAE and India time', text: 'Shows every step in both time zones.' },
      ] },
      { title: 'Logic', note: 'In the same page', nodes: [
        { id: 'draft', name: 'Transfer draft', sub: 'limits, rate, duplicates', text: 'Checks the limits and warns about a second, identical transfer.' },
        { id: 'simulator', name: 'Transfer simulator', sub: 'sent, partner, credited', text: 'Moves a test transfer through its stages, including a lost signal.' },
        { id: 'officer', name: 'Officer summary', sub: 'issue and checks made', text: 'Collects what went wrong, so the customer does not start again.' },
      ] },
      { title: 'Data', note: 'Sample values only', nodes: [
        { id: 'account', name: 'Test account', sub: 'localStorage', text: 'Remembers the sign-up, so a tester can come back.' },
        { id: 'samples', name: 'Sample transfers', sub: 'fixed example rate', text: 'Every amount and rate is an example.' },
        { id: 'journeys', name: 'Test journeys', sub: 'numbered tasks', text: 'Step-by-step tasks, used to run the three user tests.' },
      ] },
    ],
    wires: [['signup', 'account'], ['assistant', 'draft'], ['draft', 'samples'], ['draft', 'confirm'], ['confirm', 'simulator'], ['simulator', 'tracker'], ['tracker', 'officer'], ['journeys', 'officer']],
    path: { label: 'Follow a transfer', steps: [
      { at: ['assistant'], text: 'The customer types: "Send 1,500 dirhams to Umma."' },
      { at: ['draft'], text: 'The draft checks the limits and works out the rupees.' },
      { at: ['confirm'], text: 'The amount the family receives is the largest number on screen.' },
      { at: ['simulator'], text: 'A fingerprint starts the simulated transfer.' },
      { at: ['tracker'], text: 'Each step appears in UAE and India time.' },
      { at: ['officer'], text: 'If something looks wrong, an officer gets the full story.' },
    ] },
  },
}

// One drawing for the wall texture, the page and the clickable layer: a 1600 × 1000 sheet.
export const SHEET = { w: 1600, h: 1000, pad: 64, top: 236, bottom: 838, node: { w: 400, h: 118 } }

export function layoutBlueprint(bp) {
  const { w, pad, top, bottom, node } = SHEET
  const gap = (w - 2 * pad - 3 * node.w) / 2
  const at = {}
  const layers = bp.layers.map((l, c) => {
    const x = pad + c * (node.w + gap)
    const n = l.nodes.length
    const step = n > 1 ? Math.min(168, (bottom - top - node.h) / (n - 1)) : 0
    const start = top + (bottom - top - node.h - step * (n - 1)) / 2
    return { ...l, x, nodes: l.nodes.map((d, r) => (at[d.id] = { ...d, c, r, x, y: start + r * step, w: node.w, h: node.h })) }
  })
  // Every wire gets its own point on the box and its own lane between the layers, so no two run on top of each other
  const ends = {}
  const across = bp.wires.map(([from, to]) => ({ from, to, a: at[from], b: at[to] }))
  across.forEach((x, i) => {
    if (x.a.c === x.b.c) return
    const [l, r] = x.a.c < x.b.c ? [x.a, x.b] : [x.b, x.a]
    ;(ends[`${l.id}>`] ??= []).push({ i, y: r.y })
    ;(ends[`<${r.id}`] ??= []).push({ i, y: l.y })
  })
  Object.values(ends).forEach(list => list.sort((p, q) => p.y - q.y))
  const port = (key, d, i) => d.y + node.h * ((ends[key].findIndex(p => p.i === i) + 1) / (ends[key].length + 1))
  const lanes = [0, 1].map(c => across.map((x, i) => ({ i, c: Math.min(x.a.c, x.b.c), y: Math.min(x.a.y, x.b.y), same: x.a.c === x.b.c })).filter(x => !x.same && x.c === c).sort((p, q) => q.y - p.y).map(x => x.i))
  const wires = across.map(({ from, to, a, b }, i) => {
    let d
    if (a.c === b.c) { // in one layer: straight down to the neighbour, otherwise around the side
      const x = a.x + node.w / 2, [t, u] = a.y < b.y ? [a, b] : [b, a]
      d = u.r - t.r === 1 ? `M${x} ${t.y + node.h}V${u.y}` : `M${t.x} ${t.y + node.h * 0.7}h${-gap * 0.12}V${u.y + node.h * 0.3}h${gap * 0.12}`
    } else {
      const [l, r] = a.c < b.c ? [a, b] : [b, a]
      const x1 = l.x + node.w, y1 = port(`${l.id}>`, l, i), y2 = port(`<${r.id}`, r, i)
      const lane = lanes[l.c], x = x1 + gap * ((lane.indexOf(i) + 1) / (lane.length + 1))
      d = r.c - l.c === 2 // past the middle layer: over the top of it
        ? `M${x1} ${y1}H${x}V${top - 16}H${r.x - gap * 0.14}V${y2}H${r.x}`
        : `M${x1} ${y1}H${x}V${y2}H${r.x}`
    }
    return { id: `${from}-${to}`, from, to, d }
  })
  return { layers, wires, at }
}
