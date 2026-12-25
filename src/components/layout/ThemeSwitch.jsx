import { Moon, Sun } from 'lucide-react'
import { setTheme, useTheme } from '../../lib/theme'

export default function ThemeSwitch() {
  const evening = useTheme() === 'evening'
  const Icon = evening ? Sun : Moon
  return (
    <button type="button" className="theme-switch" onClick={() => setTheme(evening ? 'day' : 'evening')} aria-label={evening ? 'Switch to daylight' : 'Switch to evening light'}>
      <Icon size={18} aria-hidden="true" /> <span>{evening ? 'Day' : 'Evening'}</span>
    </button>
  )
}
