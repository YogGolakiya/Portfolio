// Single source of truth for site content. The page, the quick-answer widget and api/chat.js all read from here.
// Facts and metrics follow Yog's CV (Nov 2026) and the project repositories. Where they differ, Yog's LinkedIn draft
// (Dec 2026) wins: Goyani was an internship and self-employment ended in April 2026. The site must not offer freelance work.
// Keep numbers attached to the role or project they belong to, and never add a figure without a source.

// The job in progress. It leads the timeline and the chat answers. Add `place` and `stack` once confirmed.
export const CURRENT_ROLE = { role: 'Full-Stack Web Developer', org: 'Danube Group', period: 'Dec 2026 – Present', points: ['Web design and web development', 'Analysis and configuration', 'Product handling'], stack: [] }

export const PERSONAL = {
  name:         'Yog Golakiya',
  role:         'Full-stack web developer',
  location:     'Dubai, UAE',
  email:        'golakiyayog@gmail.com',
  phone:        '+971 50 307 8898',
  github:       'https://github.com/YogGolakiya',
  linkedin:     'https://www.linkedin.com/in/yog-golakiya-456b26238',
  site:         'https://yog-golakiya.vercel.app',
  cv:           '/Yog-Golakiya-CV.pdf',
  availability: 'Working at Danube Group and not taking on freelance projects',
  headline:     ['Building digital', 'experiences with', 'intelligence.'],
  pitch:        "I'm Yog, a Dubai-based full-stack developer building modern web applications, AI-powered products, and digital experiences.",
}

// Every figure carries its source so numbers never blur together.
export const PROOF = [
  { value: '3+',   label: 'years building for the web', source: 'Since May 2023' },
  { value: '6+',   label: 'production web apps',        source: 'Self-employed, 2024 to 2026' },
  { value: '20K+', label: 'monthly users',              source: 'Across those 6+ apps' },
  { value: '25+',  label: 'business websites',          source: 'Remote contract, 2026' },
]

// ─── Featured projects: each has a page at /projects/<id> ─────────────────
export const PROJECTS = [
  {
    id:      'bridgedesk',
    title:   'BridgeDesk',
    type:    'Personal product demo',
    summary: 'A support desk that answers customers in their own language, and knows when to hand over to a person.',
    problem: 'Automated support often guesses when it is unsure, and makes customers repeat everything once a person finally joins.',
    solution: 'BridgeDesk answers only from approved articles, asks when a question is unclear, and passes risky or uncertain conversations to an agent with a written summary. Every routing decision can be inspected.',
    role:    'Sole developer: product design, interface, language engine, workflow builder and tests.',
    stack:   ['JavaScript', 'HTML', 'CSS', 'Node.js test runner', 'Vercel'],
    features: [
      { title: 'Safe hand-off',      text: 'Fraud, a lost card or a frustrated customer goes to a person, with the reason, priority and a summary attached.' },
      { title: 'Confirmed actions',  text: 'Tasks such as freezing a card run only after the customer confirms a review card.' },
      { title: 'Visible reasoning',  text: 'A trace shows the language, the likely intents and the rule behind each reply.' },
      { title: 'Workflow builder',   text: 'Teams connect triggers, checks, approvals and actions on a canvas, then test-run them on sample data.' },
      { title: 'Five languages',     text: 'Customer replies in English, Spanish, Arabic, Malayalam and Hindi, including right-to-left layout.' },
      { title: 'Privacy first',      text: 'Passwords, codes and card numbers are removed before a message is stored.' },
    ],
    steps: [
      { title: 'A customer writes', text: 'In English, Spanish, Arabic, Malayalam or Hindi. Private details are removed first.' },
      { title: 'BridgeDesk finds the intent', text: 'It compares the likely meanings and asks a question when two are close.' },
      { title: 'It answers or acts', text: 'Answers come from approved articles. Actions wait for the customer to confirm.' },
      { title: 'A person takes over', text: 'Risky or unclear cases reach an agent with the reason and a summary.' },
    ],
    highlights: ['Hands risky conversations to a person with a summary', 'Runs tasks only after the customer confirms', 'Includes a visual workflow builder'],
    note:    'This is a demo for a fictional company. It runs entirely in the browser, and every customer, balance and integration is simulated.',
    slides:  [
      { title: 'Agent inbox', shots: [{ src: 'bridgedesk-inbox', w: 1600, h: 1000, alt: 'BridgeDesk agent inbox: an urgent card fraud case is open, with the conversation and a reply being written' }] },
      { title: 'Customer chat', shots: [{ src: 'bridgedesk-chat', w: 1600, h: 1000, alt: 'BridgeDesk customer chat beside a trace of how the message was understood' }] },
      { title: 'Workflow builder', shots: [{ src: 'bridgedesk-flow', w: 1600, h: 1000, alt: 'BridgeDesk workflow canvas for high-risk hand-offs' }] },
    ],
    gallery: [
      { slide: 1, caption: 'A fraud report goes straight to a person. The trace shows why.' },
      { slide: 2, caption: 'The hand-off workflow, built on the visual canvas.' },
      { shots: [{ src: 'bridgedesk-knowledge', w: 1600, h: 1000, alt: 'BridgeDesk knowledge base with the language versions of each article' }], caption: 'Approved articles, with the languages that are ready for each one.' },
    ],
    demo:    'The real BridgeDesk engine, with made-up customers. Nothing you type leaves this page.',
    live:    'https://bridgedesk-neon.vercel.app',
    code:    null,
  },
  {
    id:      'menuverse',
    title:   'MenuVerse AI',
    type:    'Personal product',
    summary: 'QR menus, live ordering and the back office for restaurants, in one platform.',
    problem: 'Restaurants often run menus, orders, the kitchen and reporting in separate tools, so staff copy the same information between them.',
    solution: 'Guests scan a table code, browse and order from their phone. The order appears in the kitchen view, and the owner sees it in the dashboard. AI tools help write descriptions and flag allergens.',
    role:    'Sole developer: product design, customer and admin apps, API, database and deployment setup.',
    stack:   ['Next.js', 'TypeScript', 'Python', 'FastAPI', 'PostgreSQL', 'Redis', 'Docker', 'OpenAI', 'Gemini'],
    features: [
      { title: 'Order from the table', text: 'Guests scan a QR code, filter dishes by diet and allergens, order, and follow progress live.' },
      { title: 'Kitchen display',      text: 'New orders move through clear stages, from confirmed to ready.' },
      { title: 'Owner dashboard',      text: 'Revenue, top dishes and peak hours sit beside menu and table management.' },
      { title: 'AI menu tools',        text: 'Drafts dish descriptions, estimates nutrition, flags allergens and answers guest questions.' },
      { title: 'Room to grow',         text: 'Staff roles, branches, reservations, loyalty and promotions are part of the same system.' },
      { title: 'Dish viewer',          text: 'A dish photo can be shown in an interactive 3D viewer on the menu.' },
    ],
    steps: [
      { title: 'Scan', text: 'A guest scans the code on the table and opens the menu on their phone.' },
      { title: 'Order', text: 'They filter by diet or allergen, order, and follow the progress.' },
      { title: 'Cook', text: 'The kitchen screen shows the order and moves it from confirmed to ready.' },
      { title: 'Review', text: 'The owner sees revenue, top dishes and busy hours in the dashboard.' },
    ],
    highlights: ['Guests order and track from a table QR code', 'Kitchen, tables, menu and analytics share one system', 'AI drafts descriptions and flags allergens'],
    note:    'MenuVerse has no public demo yet. The screens use sample restaurant data.',
    slides:  [
      { title: 'Ordering by phone', shots: [{ src: 'menuverse-guest', w: 1600, h: 1000, alt: 'Three MenuVerse guest screens: the menu, a dish, and an order being prepared' }] },
      { title: 'Kitchen display', shots: [{ src: 'menuverse-kitchen', w: 1600, h: 1000, alt: 'MenuVerse kitchen display with orders grouped into new, preparing and ready' }] },
      { title: 'Live orders', shots: [{ src: 'menuverse-orders', w: 1600, h: 1000, alt: 'MenuVerse order list with status filters and actions' }] },
    ],
    gallery: [
      { slide: 1, caption: 'The kitchen screen: each order moves from new to ready.' },
      { slide: 2, caption: 'Live order management for the restaurant team.' },
    ],
    // Photos in the sample menu, all from Wikimedia Commons
    photos:  [
      { title: 'Restaurant kitchen', by: 'Michael Browning', licence: 'CC0 1.0', terms: 'https://creativecommons.org/publicdomain/zero/1.0/', file: 'Chefs_at_Work_(Unsplash).jpg' },
      { title: 'Paneer tikka', by: 'Sonja Pauen', licence: 'CC BY 2.0 DE', terms: 'https://creativecommons.org/licenses/by/2.0/de/', file: 'Panir_Tikka_Indian_cheese_grilled.jpg' },
      { title: 'Samosas', by: 'kspoddar', licence: 'CC BY-SA 2.0', terms: 'https://creativecommons.org/licenses/by-sa/2.0/', file: 'Samosachutney.jpg' },
      { title: 'Butter chicken', by: 'stu_spivack', licence: 'CC BY-SA 2.0', terms: 'https://creativecommons.org/licenses/by-sa/2.0/', file: 'Chicken_makhani.jpg' },
    ],
    demo:    'A small model of MenuVerse for this page: the same menu, order stages and kitchen screen, with sample data and no server.',
    live:    null,
    code:    null,
  },
  {
    id:      'kgb-pravasi-companion',
    title:   'KGB Pravasi Companion',
    short:   'KGB Pravasi',
    type:    'Student concept, team of 7',
    summary: 'A money-transfer concept for Keralites in the UAE, built around one question: did it reach home?',
    problem: 'In our survey of 43 Keralites in the UAE, 37% had SIM or one-time-code problems with Indian banking apps, and a third did not always know the fee and rate before sending money.',
    solution: 'The prototype shows exactly what the family receives before anything is sent, then tracks each step in both time zones. If something looks wrong, an officer gets a summary so the customer does not start again.',
    role:    'Ideas and prototype lead: idea workshops, screen design, the clickable web prototype and user tests.',
    stack:   ['HTML', 'CSS', 'JavaScript', 'Figma', 'Design thinking', 'Vercel'],
    features: [
      { title: 'The amount that matters', text: 'The largest number on the confirm screen is what the family receives, with the fee and rate below it.' },
      { title: 'The customer decides',    text: 'The assistant prepares a transfer, but only a fingerprint can send it.' },
      { title: 'Step-by-step tracking',   text: 'Each stage is shown in UAE and India time, with a Malayalam message on arrival.' },
      { title: 'Calm when offline',       text: 'A lost signal explains that the money is safe, which helps prevent a second transfer.' },
      { title: 'Help that remembers',     text: 'A branch officer receives the issue, the checks already made and a preferred call-back time.' },
      { title: 'Changed by testing',      text: 'Three user tests led to India time on every step and plainer words for each stage.' },
    ],
    steps: [
      { title: 'Ask', text: 'A survey of 43 Keralites in the UAE showed where sending money goes wrong.' },
      { title: 'Shape', text: 'Idea workshops narrowed the problem to one question: did it reach home?' },
      { title: 'Build', text: 'I turned the screens into a clickable web prototype in English and Malayalam.' },
      { title: 'Test', text: 'Three user tests led to India time on every step and plainer words.' },
    ],
    highlights: ['Shows what the family receives before you send', 'Tracks every step in UAE and India time', 'Revised after three user tests and a 43-response survey'],
    note:    'A Master of Digital Transformation project at the University of Wollongong in Dubai. It is not affiliated with Kerala Gramin Bank. Sign-up and transfers are simulated, and amounts are examples.',
    slides:  [
      { title: 'Sign up with an ID scan', narrow: 0, shots: [
        { src: 'kgb-start', phone: true, alt: 'Prototype welcome screen with sign-up by UAE PASS or passport' },
        { src: 'kgb-passport', phone: true, alt: 'Prototype screen scanning a sample passport' },
        { src: 'kgb-emirates', phone: true, alt: 'Prototype screen with a sample Emirates ID read and its details filled in' },
      ] },
      { title: 'Home and sending money', narrow: 1, shots: [
        { src: 'kgb-home', phone: true, alt: 'Prototype home screen showing that the last transfer arrived' },
        { src: 'kgb-review', phone: true, alt: 'Prototype assistant showing the amount the family receives, the fee and the rate' },
        { src: 'kgb-confirm', phone: true, alt: 'Prototype confirm screen waiting for a fingerprint' },
      ] },
      { title: 'Tracking and help', narrow: 2, shots: [
        { src: 'kgb-track', phone: true, alt: 'Prototype tracker with each transfer step in UAE and India time' },
        { src: 'kgb-officer', phone: true, alt: 'Prototype help screen with the summary a branch officer receives and call-back times' },
        { src: 'kgb-callback', phone: true, alt: 'Prototype screen confirming a call-back from a branch officer' },
      ] },
    ],
    gallery: [
      { slide: 1, caption: 'The family sees the exact amount before anything is sent, and only a fingerprint can send it.' },
      { slide: 2, caption: 'Each step is tracked in both time zones. If something is wrong, an officer gets the full story.' },
    ],
    live:    'https://kgb-demo.vercel.app',
    code:    null,
  },
]

// ─── Expertise: each area points at work that backs it up ─────────────────
export const EXPERTISE = [
  { title: 'Full-stack web applications', text: 'Customer portals, booking flows and internal tools, from the first screen to the database.', proof: 'Self-employed work, 2024 to 2026', to: '/#experience', image: 'ad-managment' },
  { title: 'SaaS products and dashboards', text: 'Accounts, roles, live data and reporting, designed and built as one product.', proof: 'MenuVerse AI', to: '/projects/menuverse', image: 'menuverse-kitchen-800' },
  { title: 'AI assistants and automation', text: 'Assistants that answer from approved content, and hand over to a person when they should.', proof: 'BridgeDesk', to: '/projects/bridgedesk', image: 'bridgedesk-chat-800' },
  { title: 'E-commerce platforms', text: 'Product catalogues, checkout and payment integration with Stripe or Razorpay.', proof: 'E-commerce platform', to: '/#other-work', image: 'shopping' },
  { title: 'Custom business websites', text: 'Fast, mobile-first sites with enquiry forms, hosting, domain setup and launch.', proof: 'Dr. Wall Care and Krishna Motors', to: '/#other-work', image: 'krishna' },
]

export const PROCESS = [
  { title: 'Understand', text: 'I start with the goal, the users and what the first version must do.' },
  { title: 'Design and build', text: 'I share working screens as they are ready, not only at the end.' },
  { title: 'Test and launch', text: 'I check phones, speed and forms, then set up hosting and the domain.' },
  { title: 'Hand over', text: 'I leave clear code, working accounts and notes for whoever runs it next.' },
]

// ─── Other work ───────────────────────────────────────────────────────────
export const OTHER_WORK = [
  { title: 'Support Ticket Triage AI', type: 'Academic', period: '2026', image: null,
    desc: 'Reads a support message, finds the intent and decides whether it is safe to answer automatically. 91.4% accuracy on 3,080 held-out banking queries.',
    stack: ['Python', 'scikit-learn', 'Streamlit'], live: null, code: null },
  { title: 'AI URL Security Scanner', type: 'Personal', period: '2026', image: null,
    desc: 'Scores how risky a link looks and explains the evidence behind the score.',
    stack: ['Next.js', 'TypeScript', 'Gemini', 'MongoDB'], live: null, code: 'https://github.com/YogGolakiya/url-security-scanner' },
  { title: 'BizForge AI', type: 'Personal', period: null, image: null,
    desc: 'Turns a plain description of a business into a structured plan, an analysis and next steps.',
    stack: ['React', 'Node.js', 'Gemini API', 'MongoDB'], live: null, code: null },
  { title: 'Dr. Wall Care Products', type: 'Client', period: 'Feb to Apr 2026', image: 'drwallcare', alt: 'Dr. Wall Care Products home page',
    desc: 'Brand site for a construction-chemicals company, with a product catalogue and enquiry flow.',
    stack: ['React', 'Tailwind CSS', 'Framer Motion', 'EmailJS'], live: 'https://drwallcare.com', code: null },
  { title: 'Krishna Motors', type: 'Client', period: 'Aug to Sep 2025', image: 'krishna', alt: 'Krishna Motors workshop website',
    desc: 'Mobile-first website and enquiry form for an automotive workshop.',
    stack: ['React', 'Tailwind CSS', 'Shadcn UI', 'EmailJS'], live: 'https://krishnamotorss.com', code: 'https://github.com/YogGolakiya/KrishnaMotors' },
  { title: 'Dayly', type: 'Personal', period: '2026', image: 'dayly', alt: 'Dayly habit and expense tracker screens',
    desc: 'Offline-first mobile app for habits and expenses. All data stays on the device.',
    stack: ['Flutter', 'Hive'], live: null, code: 'https://github.com/YogGolakiya/Apps/tree/main/dayly' },
  { title: 'E-commerce platform', type: 'Personal', period: '2023', image: 'shopping', alt: 'E-commerce storefront', older: true,
    desc: 'Marketplace with product management, a cart, Stripe checkout and an admin dashboard.',
    stack: ['React', 'Node.js', 'Express', 'MongoDB', 'Stripe'], live: 'https://best-buy-04.vercel.app/', code: 'https://github.com/YogGolakiya/BestBuy-backend' },
  { title: 'Coffee shop app', type: 'Personal', period: '2023', image: 'coffee', alt: 'Coffee shop ordering app', older: true,
    desc: 'Ordering app with live order tracking and menu management.',
    stack: ['React', 'Firebase', 'Tailwind CSS'], live: 'https://vi-cafe-b963a.web.app/', code: 'https://github.com/YogGolakiya/Cafe-shop' },
  { title: 'Ad management platform', type: 'Client', period: '2024', image: 'ad-managment', alt: 'Ad management admin panel', older: true,
    desc: 'Admin panel for advertising campaigns and placement analytics.',
    stack: ['PHP', 'MySQL', 'JavaScript', 'Bootstrap'], live: null, code: null },
]

export const SKILLS = [
  { group: 'Interface',  items: ['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Framer Motion', 'Three.js'] },
  { group: 'Server',     items: ['Node.js', 'Express', 'Python', 'FastAPI', 'REST APIs'] },
  { group: 'Data',       items: ['PostgreSQL', 'MongoDB', 'MySQL', 'Redis'] },
  { group: 'AI',         items: ['OpenAI', 'Gemini', 'Claude', 'Prompt design'] },
  { group: 'Delivery',   items: ['Docker', 'GitHub Actions', 'Vercel', 'Stripe', 'Razorpay'] },
]

const PAST_ROLES = [
  {
    role:    'Freelance Full Stack Developer',
    org:     'Remote contract via a freelance company',
    place:   'Dubai, UAE',
    period:  'Jul 2026 – Sep 2026',
    points: [
      'Developed and deployed 25+ CMS-based websites for e-commerce, construction and service clients, with product showcases and enquiry flows.',
      'Owned the full delivery lifecycle per site: database configuration, data handling, hosting/domain setup, and production deployment.',
      'Used AI-assisted development to speed up implementation, configuration, and debugging while handling core development myself.',
      'Ran functionality, responsiveness, and performance/load testing to catch scalability issues before release.',
    ],
    stack: ['CMS', 'Hosting & DNS', 'AI-assisted dev', 'Load testing'],
  },
  {
    role:    'Freelance Full Stack Developer',
    org:     'Self-employed',
    place:   'Surat, India',
    period:  'May 2024 – Apr 2026',
    points: [
      'Designed and delivered 6+ production web apps for e-commerce, automotive, and construction clients, serving 20K+ monthly users.',
      'Raised Lighthouse performance from 62 to 94 and cut Time-to-Interactive by 45%.',
      'Integrated Stripe, Razorpay, EmailJS, and booking APIs into client platforms.',
      'Automated build and deploy pipelines with GitHub Actions and Vercel, cutting deployment time by 60%.',
    ],
    stack: ['MERN / MEAN', 'TypeScript', 'REST', 'GitHub Actions', 'Vercel'],
  },
  {
    role:    'Full Stack Developer Intern',
    org:     'Goyani Technologies',
    place:   'Surat, India',
    period:  'May 2023 – Apr 2024',
    points: [
      'Engineered and maintained React, Node.js, Express, and MongoDB applications serving 10K+ monthly active users.',
      'Cut bundle size by 38% and mobile load time from 4.2s to 1.9s with code-splitting and lazy loading.',
      'Raised test coverage from 45% to 82% (30% fewer post-release bugs) and completed 50+ peer code reviews.',
    ],
    stack: ['React', 'Node.js', 'Express', 'MongoDB', 'Testing'],
  },
]

export const EXPERIENCE = CURRENT_ROLE ? [CURRENT_ROLE, ...PAST_ROLES] : PAST_ROLES

export const EDUCATION = [
  {
    degree:  'Master of Digital Transformation',
    school:  'University of Wollongong in Dubai',
    period:  'Apr 2026 – Present',
    status:  'Pursuing',
    note:    'Coursework: Data Science Practitioner, Cybersecurity Practitioner',
  },
  {
    degree:  'Bachelor of Computer Application (BCA)',
    school:  'Veer Narmad South Gujarat University, Surat',
    period:  'Jun 2020 – Apr 2023',
    status:  'Completed',
    note:    null,
  },
]
