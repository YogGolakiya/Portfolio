import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'

// Register once; useGSAP handles context cleanup (incl. StrictMode / HMR double-mounts).
gsap.registerPlugin(ScrollTrigger, useGSAP)
gsap.defaults({ ease: 'power3.out' })

export { gsap, ScrollTrigger, useGSAP }
