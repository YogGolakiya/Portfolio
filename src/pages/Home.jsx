import Exhibition from '../components/gallery/Exhibition'
import { HeroBody, HeroHead } from '../components/gallery/HeroText'
import WavingPicture from '../components/gallery/WavingPicture'
import Proof from '../components/sections/Proof'
import Work from '../components/sections/Work'
import Expertise from '../components/sections/Expertise'
import Experience from '../components/sections/Experience'
import About from '../components/sections/About'
import OtherWork from '../components/sections/OtherWork'
import Guestbook from '../components/sections/Guestbook'
import Contact from '../components/sections/Contact'

/** Phones, reduced motion, no WebGL, or by choice: the assistant as a short film, then a regular project list. */
function StillHero({ reduced }) {
  return (
    <section id="top" aria-label="Introduction" className="wrap still-hero">
      <HeroHead />
      <WavingPicture still={reduced} />
      <HeroBody exploreLabel="See the projects" />
    </section>
  )
}

export default function Home({ motion }) {
  return (
    <>
      {motion.gallery
        ? <Exhibition onUnavailable={motion.giveUp} onList={() => { motion.setView('list'); requestAnimationFrame(() => document.getElementById('work')?.scrollIntoView({ behavior: 'instant' })) }} />
        : <><StillHero reduced={motion.reduced} /><Work onWalk={motion.canWalk ? () => { motion.setView('walk'); window.scrollTo({ top: 0, behavior: 'instant' }) } : null} /></>}
      <Proof />
      <Expertise />
      <Experience />
      <About />
      <OtherWork />
      <Guestbook />
      <Contact />
    </>
  )
}
