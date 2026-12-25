import Exhibition from '../components/gallery/Exhibition'
import HeroText from '../components/gallery/HeroText'
import Proof from '../components/sections/Proof'
import Work from '../components/sections/Work'
import Services from '../components/sections/Services'
import Experience from '../components/sections/Experience'
import About from '../components/sections/About'
import OtherWork from '../components/sections/OtherWork'
import Contact from '../components/sections/Contact'

/** Phones, reduced motion, no WebGL, or by choice: the same hall as a picture, then a regular project list. */
function StillHero() {
  return (
    <section id="top" aria-label="Introduction" className="wrap still-hero">
      <div><HeroText exploreLabel="See the projects" /></div>
      <div className="hero-picture">
        {['day', 'evening'].map(t => (
          <img key={t} className={`only-${t}`} src={`/gallery/hero-${t}.webp`} width="1400" height="1400" alt="A white AI assistant waving in the gallery hall" loading="lazy" decoding="async" />
        ))}
      </div>
    </section>
  )
}

export default function Home({ motion }) {
  return (
    <>
      {motion.gallery
        ? <Exhibition onUnavailable={motion.giveUp} onList={() => { motion.setView('list'); requestAnimationFrame(() => document.getElementById('work')?.scrollIntoView({ behavior: 'instant' })) }} />
        : <><StillHero /><Work onWalk={motion.canWalk ? () => { motion.setView('walk'); window.scrollTo({ top: 0, behavior: 'instant' }) } : null} /></>}
      <Proof />
      <Services />
      <Experience />
      <About />
      <OtherWork />
      <Contact />
    </>
  )
}
