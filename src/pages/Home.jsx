import HeroStage from '../components/hero/HeroStage'
import Proof from '../components/sections/Proof'
import Work from '../components/sections/Work'
import Services from '../components/sections/Services'
import Experience from '../components/sections/Experience'
import About from '../components/sections/About'
import OtherWork from '../components/sections/OtherWork'
import Contact from '../components/sections/Contact'

export default function Home({ mode, reduced }) {
  return (
    <>
      <HeroStage key={mode} mode={mode} reduced={reduced} />
      <Proof />
      <Work />
      <Services />
      <Experience />
      <About />
      <OtherWork />
      <Contact />
    </>
  )
}
