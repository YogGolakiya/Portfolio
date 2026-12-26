import { CAREER } from './career'

// What the assistant says on the walk. `show` is a picture number or 'plan' (the blueprint).
// `tour` marks the lines of the 60-second tour. Facts come from portfolio.js and blueprints.js.
export const WALK = [
  { id: 'work', name: 'Entrance', lines: [
    { say: 'Welcome. I will show you three projects that Yog built. Where shall we start?', tour: 5, choices: true },
  ] },
  { id: 'bridgedesk', name: 'BridgeDesk', lines: [
    { show: 0, say: 'This is BridgeDesk, a support desk. An urgent card fraud case has just reached a person, with the whole conversation attached.', tour: 8 },
    { show: 1, say: 'Customers write in their own language. On the right you can read why each message was answered or passed on.', tour: 7 },
    { show: 2, say: 'Teams draw their own rules here, and test them on sample data first.' },
    { show: 'plan', say: 'Behind it there is no server at all. One JavaScript engine runs in your browser, so you can try it here.', demo: true },
  ] },
  { id: 'menuverse', name: 'MenuVerse AI', lines: [
    { show: 0, say: 'This is MenuVerse, for restaurants. A guest scans the table code, orders, and follows the food live.', tour: 8 },
    { show: 1, say: 'The kitchen sees the same order a moment later, and moves it from new to ready.', tour: 6, demo: true },
    { show: 2, say: 'The team manages every order from one list, with filters for each stage.' },
    { show: 'plan', say: 'This is the full stack: a Next.js app, a Python API, PostgreSQL, Redis and background workers.', tour: 7 },
  ] },
  { id: 'kgb-pravasi-companion', name: 'KGB Pravasi', lines: [
    { show: 0, say: 'This one is a student concept by a team of seven, for Keralites in the UAE who send money home.' },
    { show: 1, say: 'The largest number is what the family receives. Yog led the prototype and the user tests.', tour: 7 },
    { show: 2, say: 'Every step appears in UAE and India time, because testers asked for it.' },
  ] },
  ...CAREER.map(c => ({ id: c.id, name: `${c.year}, ${c.title}`, path: true, lines: [{ say: c.say, ...(c === CAREER.at(-1) && { tour: 7 }) }] })),
  { id: 'contact', name: 'Goodbye', lines: [
    { say: 'That is the walk. If you have a question about any of it, Yog\'s email and phone number are right here.', tour: 5 },
  ] },
]

export const TOUR_SECONDS = WALK.flatMap(s => s.lines).reduce((sum, l) => sum + (l.tour ?? 0), 0)
