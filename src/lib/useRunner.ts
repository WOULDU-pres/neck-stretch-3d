import { useEffect } from 'react'
import { useApp } from '../store'
import { LONG_GAP, locate } from './engine'
import { chime } from './sound'

/** 시간을 흘려보내고, 탭 숨김과 키보드와 신호음을 처리한다. */
export function useRunner() {
  const playing = useApp((s) => s.run.playing)

  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    let wall = Date.now()
    let id = requestAnimationFrame(function loop(now) {
      // 기기가 잠든 동안 performance 시계가 서는 브라우저가 있어 벽시계로도 공백을 잰다
      const slept = Date.now() - wall > LONG_GAP * 1000
      useApp.getState().tick(Math.max(0, slept ? Date.now() - wall : now - last) / 1000)
      last = Math.max(last, now)
      wall = Date.now()
      id = requestAnimationFrame(loop)
    })
    return () => cancelAnimationFrame(id)
  }, [playing])

  useEffect(() => {
    const hide = () => { if (document.hidden) useApp.getState().pause() }
    let clicked: Element | null = null
    const pointer = (e: PointerEvent) => { clicked = (e.target as Element).closest('button') }
    // 버튼은 스페이스를 뗄 때 눌리므로 그것도 막는다
    const keyup = (e: KeyboardEvent) => { if (e.code === 'Space' && clicked && e.target === clicked) e.preventDefault() }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Tab') clicked = null
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const s = useApp.getState()
      const el = e.target as HTMLElement
      if (e.code === 'Space') {
        // 키보드로 고른 버튼에서는 스페이스가 그 버튼을 누른다. 마우스로 누른 버튼에 남은 초점은 멈춤으로 쓴다.
        const button = el.closest('button, a, summary')
        if (button && button !== clicked) return
        e.preventDefault()
        if (!e.repeat) s.toggle()
      } else if (e.key === 'ArrowRight') { e.preventDefault(); if (!e.repeat) s.next() }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); if (!e.repeat) s.prev() }
    }
    const off = useApp.subscribe((s, p) => {
      if (!s.sound) return
      if (s.run.finished && !p.run.finished) return chime('done')
      const now = locate(s.timeline, s.run.t)
      if (now.index !== locate(p.timeline, p.run.t).index) chime(now.segment.phase)
    })
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', keyup)
    window.addEventListener('pointerdown', pointer, true)
    return () => {
      off()
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('pointerdown', pointer, true)
    }
  }, [])
}
