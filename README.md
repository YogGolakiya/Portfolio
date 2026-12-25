# Yog Golakiya: portfolio

React 18, Vite 5, Tailwind CSS 3, GSAP ScrollTrigger and a React Three Fiber hero.

## Run it

```sh
npm install
npm run dev      # local development
npm run build    # production build in dist/
npm run preview  # serve the build
```

## Edit the content

All text, links and project data live in `src/data/portfolio.js`.

- `CURRENT_ROLE`: `null` hides the current job. Set it to show the job in the hero and at the top of Experience.
- `PROJECTS`: featured projects. Each `id` becomes a page at `/projects/<id>`.
- `OTHER_WORK`: smaller projects and client websites.
- `SERVICES`, `PROCESS`, `SKILLS`, `EXPERIENCE`, `EDUCATION`: the remaining sections.

Images are in `assets/work/` and are served from `/work/`.

## Contact form

Copy `.env.example` to `.env.local` (or set the same names in Vercel) with your EmailJS IDs.
The template variables are listed in `src/lib/sendMessage.js`.
Without them the form opens the visitor's email app with the message filled in.

## Structure

```
api/chat.js              Claude chat endpoint (optional, not used by the page)
src/data/                content and the hero diagram
src/pages/               home and project pages
src/components/hero/     hero copy, 3D stage and static fallback
src/components/sections/ page sections
src/components/work/     project visuals
src/components/ui/       shared parts, quick answers and mini game
src/three/               3D scene
src/lib/                 router and contact form
src/styles/tokens.css    colours, type scale and spacing
```

## Motion

The 3D scene loads only on larger screens with WebGL. Phones and visitors who prefer
reduced motion get a static diagram and no scroll animation.
