import { Moon, Sun, Sunset } from 'lucide-react'
import { setTheme, THEMES, useTheme } from '../../lib/theme'

const LOOK = { day: [Sun, 'Day'], evening: [Sunset, 'Evening'], night: [Moon, 'Night'] }

export default function ThemeSwitch() {
  const theme = useTheme()
  return (
    <div role="group" aria-label="Light" className="theme-switch">
      {THEMES.map(t => {
        const [Icon, name] = LOOK[t]
        return (
          <button key={t} type="button" aria-pressed={t === theme} aria-label={name} title={name} onClick={() => setTheme(t)}>
            <Icon size={18} aria-hidden="true" />
          </button>
        )
      })}
    </div>
  )
}
