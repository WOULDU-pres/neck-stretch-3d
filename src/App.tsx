import { useEffect, useRef } from 'react'
import { useApp } from './store'
import { Home } from './ui/Home'
import { Plan } from './ui/Plan'
import { Routine } from './ui/Routine'
import { Done } from './ui/Done'

export function App() {
  const screen = useApp((s) => s.screen)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
  }, [screen])
  if (screen === 'home') return <Home />
  if (screen === 'plan') return <Plan />
  if (screen === 'routine') return <Routine />
  return <Done />
}
