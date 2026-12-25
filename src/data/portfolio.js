// Single source of truth for site content.
// Facts, dates and metrics follow Yog's CV (Nov 2026). Keep numbers attached to the role/project they belong to.

export const PERSONAL = {
  name:      'Yog Golakiya',
  role:      'Full-Stack Software Engineer',
  location:  'Dubai, UAE',
  email:     'golakiyayog@gmail.com',
  phone:     '+971 50 307 8898',            // already published on the previous portfolio
  github:    'https://github.com/YogGolakiya',
  linkedin:  'https://www.linkedin.com/in/yog-golakiya-456b26238',
  site:      'https://yog-golakiya.vercel.app',
  cv:        '/Yog-Golakiya-CV.pdf',
  status:    'Open to Software Engineer roles in Dubai',
  pitch:     'I build production web products and AI-integrated systems — from the interface through the API and data layer to deployment.',
}

// Proof strip — every figure carries its source so numbers never blur together.
export const PROOF = [
  { value: '3+',   label: 'years shipping software', source: 'Goyani Technologies → freelance, since May 2023' },
  { value: '6+',   label: 'production web apps',      source: 'Self-employed, May 2024 – Jun 2026' },
  { value: '20K+', label: 'monthly users',            source: 'Across those 6+ self-employed apps' },
  { value: '25+',  label: 'CMS business websites',    source: 'Remote contract, Dubai, Jul – Sep 2026' },
]

// ─── Headline products (CV projects) ───────────────────────────────────────
// No public URLs were provided for these yet — `links` stays empty until Yog adds them.
export const FEATURED = [
  {
    id:       'bizforge',
    title:    'BizForge AI',
    type:     'Personal product',
    kicker:   'LLM-powered business advisory',
    role:     'Product design, brand identity, full-stack build',
    problem:  'Turn a plain description of a business into a structured plan, a current-state analysis, and concrete next steps.',
    solution: 'A React + Node.js platform that sends structured prompts to the Gemini API and stores results in MongoDB. I designed the brand identity and UI system — from logo to production front end — across web and mobile.',
    stack:    ['React', 'Node.js', 'Gemini API', 'MongoDB'],
    flow:     ['Business brief', 'Structured prompt', 'Gemini', 'Plan + analysis'],
    links:    [],
  },
  {
    id:       'menuverse',
    title:    'MenuVerse AI',
    type:     'Personal product',
    kicker:   'Restaurant billing & menu system',
    role:     'Full-stack build',
    problem:  'Restaurants juggle menu updates and billing in separate tools, and static menus show little of the actual dish.',
    solution: 'One platform for menu and billing management, with a photo-capture feature that generates a 3D view of any menu item. Built with Next.js and Python, containerised with Docker.',
    stack:    ['Next.js', 'Python', 'Docker'],
    flow:     ['Dish photo', 'Capture pipeline', '3D view', 'Menu + billing'],
    links:    [],
  },
  {
    id:       'urlscanner',
    title:    'AI URL Security Scanner',
    type:     'Personal product',
    kicker:   'LLM threat analysis',
    role:     'Full-stack build',
    problem:  'A risk score alone does not tell people why a link is dangerous.',
    solution: 'A Next.js + TypeScript tool that uses Gemini to score URL risk and explain the evidence behind it, presented in a terminal-inspired interface. Results persist in MongoDB.',
    stack:    ['Next.js', 'TypeScript', 'Gemini', 'MongoDB'],
    flow:     ['URL', 'Signals', 'Gemini analysis', 'Evidence + score'],
    links:    [],
  },
]

// ─── Shipped web work with real screenshots ────────────────────────────────
export const SHIPPED = [
  {
    title:  'Dr. Wall Care Products',
    type:   'Client',
    period: 'Feb – Apr 2026',
    image:  '/work/drwallcare.jpg',
    alt:    'Dr. Wall Care Products website home page',
    desc:   'Brand site for a construction-chemicals company: dynamic hero slider, animated product catalogue, and a mobile-first enquiry and booking flow.',
    stack:  ['React', 'Tailwind CSS', 'Framer Motion', 'EmailJS'],
    live:   'https://drwallcare.com',
    code:   null,
  },
  {
    title:  'Krishna Motors',
    type:   'Client',
    period: 'Aug – Sep 2025',
    image:  '/work/krishna.jpg',
    alt:    'Krishna Motors automotive workshop website',
    desc:   'Automotive workshop web app with a serverless EmailJS intake flow and a mobile-first Shadcn UI built for lead generation.',
    stack:  ['React', 'Tailwind CSS', 'Shadcn UI', 'EmailJS'],
    live:   'https://krishnamotorss.com',
    code:   'https://github.com/YogGolakiya/KrishnaMotors',
  },
  {
    title:  'E-Commerce Platform',
    type:   'Personal',
    period: '2023',
    image:  '/work/shopping.jpg',
    alt:    'E-commerce platform storefront',
    desc:   'MERN marketplace with product management, cart, Stripe checkout, an admin dashboard, and JWT authentication.',
    stack:  ['React', 'Node.js', 'Express', 'MongoDB', 'Stripe', 'JWT'],
    live:   'https://best-buy-04.vercel.app/',
    code:   'https://github.com/YogGolakiya/BestBuy-backend',
  },
]

// ─── Archive — completed work kept, clearly categorised ───────────────────
export const ARCHIVE = [
  {
    title:  'Coffee Shop App',
    type:   'Personal',
    period: '2023',
    image:  '/work/coffee.jpg',
    alt:    'Coffee shop ordering app menu screen',
    desc:   'React + Firebase realtime ordering with live order tracking and menu management.',
    stack:  ['React', 'Firebase', 'Tailwind CSS'],
    live:   'https://vi-cafe-b963a.web.app/',
    code:   'https://github.com/YogGolakiya/Cafe-shop',
  },
  {
    title:  'Dayly',
    type:   'Personal',
    period: '2026',
    image:  '/work/dayly.jpg',
    alt:    'Dayly habit and expense tracker app screens',
    desc:   'Offline-first Flutter app combining habit streaks and heatmaps with expense logging, budget alerts and charts. All data stays on-device.',
    stack:  ['Flutter', 'Hive', 'Provider', 'FL Chart'],
    live:   null,
    code:   'https://github.com/YogGolakiya/Apps/tree/main/dayly',
  },
  {
    title:  'Ad Management Platform',
    type:   'Client',
    period: '2024',
    image:  '/work/ad-managment.jpg',
    alt:    'Ad management platform admin panel',
    desc:   'PHP & MySQL AdSense management system with an admin panel for campaign control and placement analytics.',
    stack:  ['PHP', 'MySQL', 'JavaScript', 'Bootstrap'],
    live:   null,
    code:   null,
  },
  {
    title:  'Predictive Data Pipeline',
    type:   'Academic / R&D',
    period: '2026',
    image:  null,
    alt:    '',
    desc:   'MSc research project exploring IBM Watson AI Studio: predictive data streams, LLM orchestration, and vector-database retrieval.',
    stack:  ['IBM Cloud', 'Watson AI Studio', 'Python', 'Pinecone'],
    live:   null,
    code:   null,
  },
]

export const CAPABILITIES = [
  {
    group: 'Frontend & Product UI',
    core:  ['React', 'Next.js', 'TypeScript', 'JavaScript', 'Angular', 'Tailwind CSS', 'Shadcn UI', 'Framer Motion'],
    also:  ['Vue.js', 'Three.js', 'Flutter'],
  },
  {
    group: 'Backend & APIs',
    core:  ['Node.js', 'Express.js', 'Python', 'REST API design', 'JWT auth', 'Stripe', 'Razorpay', 'EmailJS', 'Booking APIs'],
    also:  ['PHP'],
  },
  {
    group: 'Data & Cloud',
    core:  ['MongoDB', 'MySQL', 'SQL', 'Docker', 'Vercel', 'GitHub Actions'],
    also:  ['PostgreSQL', 'Firebase'],
  },
  {
    group: 'AI Integration',
    core:  ['Generative AI', 'LLM integration — Gemini, GPT-4o, Claude', 'Prompt engineering', 'Claude Code, Cursor, Copilot'],
    also:  ['Data science (MSc coursework)'],
  },
  {
    group: 'Engineering Practice',
    core:  ['Performance optimisation', 'Automated testing', 'CI/CD', 'Code reviews', 'Code-splitting', 'Git', 'Postman'],
    also:  [],
  },
]

export const EXPERIENCE = [
  {
    role:    'Freelance Full Stack Developer',
    org:     'Remote contract via a freelance company',
    place:   'Dubai, UAE',
    period:  'Jul 2026 – Sep 2026',
    points: [
      'Developed and deployed 25+ CMS-based websites for e-commerce, construction/business, and service clients — product showcases, lead generation, and enquiry flows.',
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
    period:  'May 2024 – Jun 2026',
    points: [
      'Designed and delivered 6+ production web apps for e-commerce, automotive, and construction clients, serving 20K+ monthly users.',
      'Raised Lighthouse performance from 62 to 94 and cut Time-to-Interactive by 45%.',
      'Integrated Stripe, Razorpay, EmailJS, and booking APIs into client platforms.',
      'Automated build and deploy pipelines with GitHub Actions and Vercel, cutting deployment time by 60%.',
    ],
    stack: ['MERN / MEAN', 'TypeScript', 'REST', 'GitHub Actions', 'Vercel'],
  },
  {
    role:    'Full Stack Developer',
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
