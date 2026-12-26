# Yog Golakiya: portfolio

React 18, Vite 5, Tailwind CSS 3, GSAP and Three.js.

## Run it

```sh
npm install
npm run dev      # local development
npm run build    # production build in dist/
npm run preview  # serve the build
```

## Edit the content

All text, links and project data live in `src/data/portfolio.js`.

- `CURRENT_ROLE`: `null` hides the current job. Set it to show the job at the top of Experience.
- `PROJECTS`: featured projects. Each `id` becomes a page at `/projects/<id>`.
- `OTHER_WORK`: smaller projects and client websites.
- `EXPERTISE`, `PROCESS`, `SKILLS`, `EXPERIENCE`, `EDUCATION`: the remaining sections.

Images are in `assets/work/` and are served from `/work/`.

## Contact form

Copy `.env.example` to `.env.local` (or set the same names in Vercel) with your EmailJS IDs.
The template variables are listed in `src/lib/sendMessage.js`.
Without them the form opens the visitor's email app with the message filled in.

## Guestbook

Hidden on the live site until it is set up. Add Upstash Redis to the Vercel project (Storage), set `GUESTBOOK_KEY` to a secret of at least 16 characters, and redeploy.
Notes wait for approval at `/guestbook`. Previews without a database offer a trial that stays in the browser.

## Structure

```
api/chat.js              Claude chat endpoint (optional, not used by the page)
src/data/                content
src/pages/               home and project pages
src/components/gallery/  hero and gallery labels (HTML)
src/components/sections/ page sections
src/components/work/     project visuals
src/components/ui/       shared parts, quick answers and mini game
src/gallery/             3D hall: path.js (camera), engine.js (loop, loading), projector.js (picture changes, night beams), figure.js (assistant), materials.js
src/lib/                 router and contact form
src/styles/tokens.css    colours, type scale and spacing
```

## Motion

The gallery runs on screens from 1024 px with WebGL 2. Phones, visitors who prefer reduced
motion and anyone who picks "View as list" get a picture of the hall and a regular project list.

The light in the hall is calculated in Blender and stored in `assets/gallery/day`, `evening` (sunset) and `night`.
Their colours, exposure and projector beams are set in `LIGHTS` (`engine.js`) and `PAINT` (`materials.js`).
Camera, labels and progress all come from one number, the scroll position (`settle()` in `src/gallery/path.js`).
To add a project to the hall, add it to `PROJECTS`; a fifth bay needs a longer hall model.
