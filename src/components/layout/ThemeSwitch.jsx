import { Clock, Moon, Sun, Sunset } from 'lucide-react'
import { setTheme, THEMES, useDubai, useTheme } from '../../lib/theme'

const LOOK = { day: [Sun, 'Day'], evening: [Sunset, 'Evening'], night: [Moon, 'Night'] }

export default function ThemeSwitch() {
  const theme = useTheme()
  const { time, live } = useDubai()
  return (
    <div role="group" aria-label="Light" className="theme-switch">
      <button type="button" className="theme-live" aria-pressed={live} aria-label={`Follow the light in Dubai, now ${time}`} title="Follow the real light in Dubai" onClick={() => setTheme('dubai')}>
        <Clock size={18} aria-hidden="true" /><span>{time} in Dubai</span>
      </button>
      {THEMES.map(t => {
        const [Icon, name] = LOOK[t]
        return (
          <button key={t} type="button" aria-pressed={!live && t === theme} data-now={t === theme} aria-label={name} title={name} onClick={() => setTheme(t)}>
            <Icon size={18} aria-hidden="true" />
          </button>
        )
      })}
    </div>
  )
}
