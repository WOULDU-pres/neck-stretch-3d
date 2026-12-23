import { create } from 'zustand'
import type { FocusId } from './types'
import { buildTimeline, catchUp, skipNext, skipPrev, startRun, type Run, type Timeline } from './lib/engine'
import { orderOf } from './data/routine'

export type Screen = 'home' | 'plan' | 'routine' | 'done'

interface State {
  screen: Screen
  focus: FocusId
  timeline: Timeline
  run: Run
  mirror: boolean
  sound: boolean
  /** 사용자가 3D를 직접 돌렸는지 */
  orbited: boolean
  /** 3D(또는 대신 보여 줄 그림)가 준비돼야 시간이 흐른다 */
  stageReady: boolean
  choose: (f: FocusId) => void
  go: (s: Screen) => void
  begin: () => void
  tick: (dt: number) => void
  toggle: () => void
  pause: () => void
  next: () => void
  prev: () => void
  setMirror: (v: boolean) => void
  setSound: (v: boolean) => void
  setOrbited: (v: boolean) => void
  setStageReady: (v: boolean) => void
}

const settle = (run: Run) => (run.finished ? { run, screen: 'done' as const } : { run })

export const useApp = create<State>((set, get) => ({
  screen: 'home',
  focus: 'side',
  timeline: buildTimeline(orderOf('side')),
  run: { ...startRun(), playing: false },
  mirror: true,
  sound: false,
  orbited: false,
  stageReady: false,
  choose: (focus) => set({ focus, timeline: buildTimeline(orderOf(focus)), screen: 'plan' }),
  go: (screen) => set((s) => ({ screen, run: { ...s.run, playing: false } })),
  begin: () => set({ run: startRun(), screen: 'routine', orbited: false }),
  tick: (dt) => {
    const { run, timeline, stageReady } = get()
    if (!stageReady) return
    const next = catchUp(timeline, run, dt)
    if (next !== run) set(settle(next))
  },
  toggle: () => set((s) => ({ run: { ...s.run, playing: !s.run.playing } })),
  pause: () => set((s) => (s.run.playing ? { run: { ...s.run, playing: false } } : s)),
  next: () => set((s) => ({ ...settle(skipNext(s.timeline, s.run)), orbited: false })),
  prev: () => set((s) => ({ run: skipPrev(s.timeline, s.run), orbited: false })),
  setMirror: (mirror) => set({ mirror }),
  setSound: (sound) => set({ sound }),
  setOrbited: (orbited) => set({ orbited }),
  setStageReady: (stageReady) => set({ stageReady }),
}))

if (import.meta.env.DEV) Object.assign(window, { app: useApp })
