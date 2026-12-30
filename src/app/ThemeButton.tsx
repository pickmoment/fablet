import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'

export default function ThemeButton() {
  const [light, setLight] = useState(() => document.documentElement.dataset.theme === 'light')
  const label = light ? '다크 테마로 전환' : '라이트 테마로 전환'

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === 'fablet-theme') setLight(event.newValue === 'light')
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = light ? 'light' : 'dark'
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (meta) meta.content = light ? '#ffffff' : '#17181e'
  }, [light])

  function toggle() {
    setLight(!light)
    localStorage.setItem('fablet-theme', light ? 'dark' : 'light')
  }

  return (
    <button className="icon-btn" title={label} aria-label={label} onClick={toggle}>
      {light ? <Moon /> : <Sun />}
    </button>
  )
}
