import type { Side, Stretch, StretchId } from '../types.ts'

/** 루틴 진행을 계산하는 순수 함수 모음. 화면과 3D는 이 결과를 읽기만 한다. */

export type Phase = 'ready' | 'switch' | 'next' | 'move' | 'hold' | 'return' | 'rest'

export interface Segment {
  phase: Phase
  start: number
  duration: number
  /** 어느 블록(동작 하나의 한쪽)에 속하는지 */
  block: number
  /** 1부터 세는 반복 번호 */
  rep: number
}

export interface Block {
  stretch: StretchId
  /** 늘어나는 쪽. 사용자 몸 기준이고, 좌우가 없는 동작은 null */
  side: Side | null
  reps: number
  hold: number
  start: number
  end: number
}

export interface Timeline { blocks: Block[]; segments: Segment[]; total: number }

export interface Run {
  /** 타임라인 위의 위치(초) */
  t: number
  playing: boolean
  finished: boolean
  /** 멈춘 시간을 뺀 실제 진행 시간 */
  active: number
  /** 끝까지 유지한 hold 구간 번호 */
  held: number[]
}

export const READY = 3
export const SWITCH = 3
export const NEXT = 5
export const MOVE = 2
/** 이보다 오래 멎었으면 노트북이 잠들었던 것으로 보고 멈춘다(초) */
export const LONG_GAP = 5

/** 클립 안의 구간. 0~2초 자세로 가기, 2~6초 유지, 6~8초 돌아오기 */
const HOLD_IN = 2
const HOLD_SPAN = 4
const RETURN_IN = 6
const IDLE_SPAN = 4

export type Item = Pick<Stretch, 'id' | 'sided' | 'holdSeconds' | 'reps'> & {
  /** 반복 사이 휴식 */
  restSeconds: number
}

export function buildTimeline(items: Item[]): Timeline {
  const blocks: Block[] = []
  const segments: Segment[] = []
  let at = 0
  const add = (phase: Phase, duration: number, block: number, rep: number) => {
    segments.push({ phase, start: at, duration, block, rep })
    at += duration
  }
  items.forEach((item, i) => {
    const sides: (Side | null)[] = item.sided ? ['R', 'L'] : [null]
    sides.forEach((side, s) => {
      const index = blocks.length
      const start = at
      if (index === 0) add('ready', READY, index, 1)
      else if (s > 0) add('switch', SWITCH, index, 1)
      else if (i > 0) add('next', NEXT, index, 1)
      for (let rep = 1; rep <= item.reps; rep++) {
        add('move', MOVE, index, rep)
        add('hold', item.holdSeconds, index, rep)
        add('return', MOVE, index, rep)
        if (rep < item.reps) add('rest', item.restSeconds, index, rep)
      }
      blocks.push({ stretch: item.id, side, reps: item.reps, hold: item.holdSeconds, start, end: at })
    })
  })
  return { blocks, segments, total: at }
}

export function indexAt(tl: Timeline, t: number): number {
  const last = tl.segments.length - 1
  for (let i = 0; i < last; i++) if (t < tl.segments[i + 1].start) return i
  return last
}

export function locate(tl: Timeline, t: number) {
  const index = indexAt(tl, t)
  const segment = tl.segments[index]
  const local = Math.min(Math.max(t - segment.start, 0), segment.duration)
  return { index, segment, block: tl.blocks[segment.block], local, left: segment.duration - local }
}

export const startRun = (): Run => ({ t: 0, playing: true, finished: false, active: 0, held: [] })

export function advance(tl: Timeline, run: Run, dt: number): Run {
  if (!run.playing || run.finished || dt <= 0) return run
  const step = Math.min(dt, tl.total - run.t)
  const t = run.t + step
  let held = run.held
  const from = indexAt(tl, run.t)
  for (let i = from; i < tl.segments.length; i++) {
    const s = tl.segments[i]
    const end = s.start + s.duration
    if (end > t) break
    if (s.phase === 'hold' && end > run.t && !held.includes(i)) held = [...held, i]
  }
  const finished = t >= tl.total
  return { t, active: run.active + step, held, finished, playing: !finished }
}

/** 화면이 멎었던 만큼 따라간다. 아주 긴 공백은 따라가지 않고 일시정지한다. */
export function catchUp(tl: Timeline, run: Run, gap: number): Run {
  if (!run.playing || run.finished) return run
  return gap > LONG_GAP ? { ...run, playing: false } : advance(tl, run, gap)
}

/** 쉬는 중이면 다음 회로, 아니면 다음 블록으로. 마지막 블록이면 마친다. */
export function skipNext(tl: Timeline, run: Run): Run {
  const { segment } = locate(tl, run.t)
  if (segment.phase === 'rest') return { ...run, t: segment.start + segment.duration }
  const next = tl.blocks[segment.block + 1]
  return next ? { ...run, t: next.start } : { ...run, t: tl.total, finished: true, playing: false }
}

/** 시작한 지 3초가 지났으면 이 블록을 처음부터, 아니면 이전 블록으로. */
export function skipPrev(tl: Timeline, run: Run): Run {
  const { segment, block } = locate(tl, run.t)
  const target = run.t - block.start > 3 ? block : tl.blocks[Math.max(0, segment.block - 1)]
  return { ...run, t: target.start }
}

/** 지금 보여 줄 클립과 클립 안의 시각. 쉬는 구간은 idle을 정수 번 돌려 끝이 0초 자세와 이어진다. */
export function clipAt(tl: Timeline, t: number, calm = false): { active: boolean; time: number } {
  const { segment: s, local } = locate(tl, t)
  switch (s.phase) {
    case 'move': return { active: true, time: local }
    case 'return': return { active: true, time: RETURN_IN + local }
    case 'hold': return { active: true, time: calm ? HOLD_IN : HOLD_IN + loop(local, s.duration, HOLD_SPAN) }
    default: return { active: false, time: calm ? 0 : loop(local, s.duration, IDLE_SPAN) }
  }
}

function loop(local: number, duration: number, span: number) {
  const rounds = Math.max(1, Math.round(duration / span))
  return ((local / duration) * rounds * span) % span
}

/** 강조 부위의 밝기 0~1 */
export function glowAt(tl: Timeline, t: number): number {
  const { segment: s, local } = locate(tl, t)
  const p = s.duration ? local / s.duration : 1
  const ease = (x: number) => x * x * (3 - 2 * x)
  if (s.phase === 'move') return 0.55 * ease(p)
  if (s.phase === 'hold') return 0.55 + 0.45 * ease(Math.min(1, local / Math.min(6, s.duration)))
  if (s.phase === 'return') return 1 - ease(p)
  return 0
}

/**
 * 인형은 사용자를 마주 보고 앉아 있다. 거울 모드에서는 사용자의 오른쪽이
 * 화면 오른쪽, 곧 인형의 왼쪽에 와야 하므로 반대쪽 클립을 고른다.
 */
export function coachSide(userSide: Side | null, mirror: boolean): Side | null {
  if (!userSide || !mirror) return userSide
  return userSide === 'R' ? 'L' : 'R'
}

export function summarize(tl: Timeline, run: Run) {
  const reps = new Map<StretchId, number>()
  for (const i of run.held) {
    const id = tl.blocks[tl.segments[i].block].stretch
    reps.set(id, (reps.get(id) ?? 0) + 1)
  }
  return { seconds: Math.round(run.active), reps }
}
