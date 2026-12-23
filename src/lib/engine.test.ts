import test from 'node:test'
import assert from 'node:assert/strict'
import { STRETCHES } from '../data/stretches.ts'
import { FOCUSES, REST_SECONDS, cueOf, orderOf } from '../data/routine.ts'
import { LONG_GAP, MOVE, NEXT, READY, SWITCH, advance, buildTimeline, catchUp, clipAt, coachSide, glowAt, locate, skipNext, skipPrev, startRun, summarize, type Item } from './engine.ts'

const items = [
  { id: 'side_bend', sided: true, holdSeconds: 15, reps: 2, restSeconds: 8 },
  { id: 'chin_tuck', sided: false, holdSeconds: 5, reps: 3, restSeconds: 3 },
] as const
const tl = buildTimeline([...items])

test('구간이 빈틈없이 이어지고 좌우와 반복 수가 맞다', () => {
  let at = 0
  for (const s of tl.segments) { assert.equal(s.start, at); at += s.duration }
  assert.equal(at, tl.total)
  const block = (i: Item) => i.reps * (i.holdSeconds + 2 * MOVE) + (i.reps - 1) * i.restSeconds
  assert.equal(tl.total, READY + 2 * block(items[0]) + SWITCH + NEXT + block(items[1]))
  assert.deepEqual(tl.blocks.map((b) => [b.stretch, b.side]), [['side_bend', 'R'], ['side_bend', 'L'], ['chin_tuck', null]])
  assert.equal(tl.segments.filter((s) => s.phase === 'hold').length, 7)
})

test('준비 뒤 자세로 가고, 경계에서는 다음 구간에 속한다', () => {
  assert.equal(locate(tl, 0).segment.phase, 'ready')
  assert.equal(locate(tl, 3).segment.phase, 'move')
  assert.equal(locate(tl, 5).segment.phase, 'hold')
  assert.equal(locate(tl, 5).left, 15)
  assert.equal(locate(tl, 20).segment.phase, 'return')
})

test('클립 시각이 모든 경계에서 이어진다', () => {
  const e = 1e-6
  // 유지 구간은 2초와 6초의 자세가 같고, 0초와 8초와 idle 0초의 자세가 같다
  const pose = (x: { active: boolean; time: number }) => {
    if (!x.active) return Math.min(x.time, 4 - x.time) < 1e-3 ? 'rest' : `idle${x.time}`
    if (x.time < 1e-3 || x.time > 8 - 1e-3) return 'rest'
    if (Math.abs(x.time - 2) < 1e-3 || Math.abs(x.time - 6) < 1e-3) return 'held'
    return `clip${x.time}`
  }
  for (const s of tl.segments.slice(1)) assert.equal(pose(clipAt(tl, s.start - e)), pose(clipAt(tl, s.start + e)), `${s.phase} ${s.start}`)
  for (let t = 0; t < tl.total; t += 0.05) {
    const c = clipAt(tl, t)
    assert.ok(c.time >= 0 && c.time <= 8)
  }
})

test('한꺼번에 많은 시간이 지나도 유지 기록과 마침이 맞다', () => {
  const jump = advance(tl, startRun(), 1e4)
  assert.equal(jump.finished, true)
  assert.equal(jump.playing, false)
  assert.equal(jump.active, tl.total)
  assert.equal(jump.held.length, 7)
  let run = startRun()
  while (!run.finished) run = advance(tl, run, 1 / 60)
  assert.deepEqual(run.held, jump.held)
  assert.ok(Math.abs(run.active - tl.total) < 1e-6)
})

test('멈추면 시간이 흐르지 않는다', () => {
  const paused = { ...advance(tl, startRun(), 4), playing: false }
  assert.equal(advance(tl, paused, 10), paused)
})

test('건너뛴 동작은 한 것으로 세지 않는다', () => {
  let run = skipNext(tl, startRun())
  assert.equal(locate(tl, run.t).block.side, 'L')
  run = skipNext(tl, run)
  assert.equal(locate(tl, run.t).segment.phase, 'next')
  run = advance(tl, run, 5 + 9)
  run = skipNext(tl, run) // 휴식만 건너뛴다
  assert.equal(run.finished, false)
  run = skipNext(tl, run)
  assert.equal(run.finished, true)
  const s = summarize(tl, run)
  assert.equal(s.seconds, 14)
  assert.equal(s.reps.get('side_bend'), undefined)
  assert.equal(s.reps.get('chin_tuck'), 1)
})

test('이전은 진행 중이면 처음으로, 막 시작했으면 앞 블록으로 간다', () => {
  const second = tl.blocks[1]
  assert.equal(skipPrev(tl, { ...startRun(), t: second.start + 10 }).t, second.start)
  assert.equal(skipPrev(tl, { ...startRun(), t: second.start + 1 }).t, 0)
  assert.equal(skipPrev(tl, startRun()).t, 0)
})

test('거울 모드는 인형의 반대쪽을 고르고 좌우 없는 동작은 그대로 둔다', () => {
  assert.equal(coachSide('R', true), 'L')
  assert.equal(coachSide('L', true), 'R')
  assert.equal(coachSide('R', false), 'R')
  assert.equal(coachSide(null, true), null)
})

test('강조는 쉬는 동안 꺼지고 유지하는 동안 커진다', () => {
  assert.equal(glowAt(tl, 1), 0)
  assert.ok(glowAt(tl, 6) < glowAt(tl, 12))
  for (let t = 0.02; t < tl.total; t += 0.02) assert.ok(Math.abs(glowAt(tl, t) - glowAt(tl, t - 0.02)) < 0.05, `${t}`)
})

test('반복 사이에만 쉰다', () => {
  for (const [i, b] of tl.blocks.entries()) {
    const own = tl.segments.filter((s) => s.block === i)
    assert.equal(own.filter((s) => s.phase === 'rest').length, b.reps - 1)
    assert.equal(own.at(-1)!.phase, 'return')
  }
})

test('멎었던 시간은 따라가고, 아주 긴 공백은 일시정지한다', () => {
  const run = advance(tl, startRun(), 1)
  assert.equal(catchUp(tl, run, 3).t, 4)
  assert.equal(catchUp(tl, run, LONG_GAP).t, 1 + LONG_GAP)
  const slept = catchUp(tl, run, LONG_GAP + 0.1)
  assert.equal(slept.playing, false)
  assert.equal(slept.t, run.t)
  assert.equal(slept.active, run.active)
})

test('실제 루틴의 유지 시간과 횟수가 동작 데이터와 같다', () => {
  for (const f of FOCUSES) {
    const real = buildTimeline(orderOf(f.id))
    for (const [i, b] of real.blocks.entries()) {
      const holds = real.segments.filter((s) => s.block === i && s.phase === 'hold')
      assert.equal(holds.length, STRETCHES[b.stretch].reps)
      assert.ok(holds.every((s) => s.duration === STRETCHES[b.stretch].holdSeconds))
      assert.ok(real.segments.filter((s) => s.block === i && s.phase === 'rest').every((s) => s.duration === REST_SECONDS[b.stretch]))
    }
  }
})

test('준비와 이동 문구에 머리에 얹는 손이 있고, 늘리는 쪽의 반대 손이다', () => {
  for (const b of buildTimeline(orderOf('side')).blocks) {
    if (!b.side) continue
    const far = b.side === 'R' ? '왼손' : '오른손'
    for (const phase of ['ready', 'switch', 'next', 'move'] as const) {
      assert.match(cueOf(phase, b), new RegExp(`${far}[은을] (머리|뒤통수)`))
    }
  }
})

test('쉬는 중에 다음을 누르면 같은 동작의 다음 회로 간다', () => {
  for (const rest of tl.segments.filter((s) => s.phase === 'rest')) {
    const run = skipNext(tl, { ...startRun(), t: rest.start + 1 })
    const { segment } = locate(tl, run.t)
    assert.deepEqual([segment.phase, segment.block, segment.rep], ['move', rest.block, rest.rep + 1])
    assert.equal(run.finished, false)
  }
})
