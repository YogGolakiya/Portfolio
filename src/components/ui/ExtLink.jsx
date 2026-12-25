import { ArrowUpRight } from 'lucide-react'

export default function ExtLink({ href, children, icon: Icon = ArrowUpRight, label }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="link-ext" aria-label={label}>
      {children} <Icon size={16} aria-hidden="true" />
    </a>
  )
}
