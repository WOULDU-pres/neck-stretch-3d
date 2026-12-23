import { useEffect, useRef } from 'react'
import { PHASE_KO, STOP, cueOf, partOf, roleOf, sideKo } from '../data/routine'
import { STRETCHES } from '../data/stretches'
import { locate } from '../lib/engine'
import { openSound } from '../lib/sound'
import { useRunner } from '../lib/useRunner'
import { useApp } from '../store'
import { StageFrame } from './StageFrame'

const R = 92
const LENGTH = 2 * Math.PI * R

export function Routine() {
  useRunner()
  const timeline = useApp((s) => s.timeline)
  const index = useApp((s) => locate(s.timeline, s.run.t).index)
  const playing = useApp((s) => s.run.playing)
  const mirror = useApp((s) => s.mirror)
  const sound = useApp((s) => s.sound)
  const orbited = useApp((s) => s.orbited)
  const { toggle, next, prev, go, setMirror, setSound, setOrbited } = useApp.getState()

  const seg = timeline.segments[index]
  const block = timeline.blocks[seg.block]
  const stretch = STRETCHES[block.stretch]
  const cue = cueOf(seg.phase, block)
  const lastBlock = seg.block === timeline.blocks.length - 1

  return (
    <main className="routine">
      <StageFrame />
      <section className="guide" aria-label="동작 안내">
        <Track />
        <div className="guide-title">
          <h1 tabIndex={-1}>{stretch.ko}</h1>
          <p className="part">
            <span>{block.side ? `${sideKo(block.side)} 늘리기` : '목 앞 힘 쓰기'}</span>
            <span>{seg.rep} / {block.reps}회</span>
          </p>
        </div>
        <Clock phase={PHASE_KO[seg.phase]} />
        <p className="cue">{cue}</p>
        <div className="controls">
          <button onClick={prev}><Icon d="M15 4 7 12l8 8" />이전</button>
          <button className="main-button" onClick={toggle}>
            <Icon d={playing ? 'M8 5v14M16 5v14' : 'M8 5l11 7-11 7z'} fill={!playing} />{playing ? '멈춤' : '계속'}
          </button>
          <button onClick={next}>{seg.phase === 'rest' ? '다음 회' : lastBlock ? '마치기' : '다음'}<Icon d="m9 4 8 8-8 8" /></button>
        </div>
        <p className="stop">{STOP}</p>
        <p className="sr" aria-live="polite">
          {`${PHASE_KO[seg.phase]}. ${seg.phase === 'hold' ? `${seg.duration}초.` : ''} ${seg.phase === 'move' || seg.phase === 'return' ? '' : `${stretch.ko}, ${roleOf(block)} ${partOf(block)}.`} ${cue}`}
        </p>
      </section>
      <div className="settings">
        <Switch on={mirror} onChange={setMirror} label="거울 모드" />
        <Switch on={sound} onChange={(v) => { if (v) openSound(); setSound(v) }} label="소리" />
        {orbited && <button className="text-button" onClick={() => {
          setOrbited(false)
          // 이 버튼은 곧 사라지므로 초점을 제목으로 옮긴다
          document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
        }}>각도 되돌리기</button>}
      </div>
      <button className="text-button quit" onClick={() => go('plan')}>그만하기</button>
    </main>
  )
}

function Clock({ phase }: { phase: string }) {
  const count = useApp((s) => Math.max(1, Math.ceil(locate(s.timeline, s.run.t).left - 1e-6)))
  const playing = useApp((s) => s.run.playing)
  const holding = useApp((s) => locate(s.timeline, s.run.t).segment.phase === 'hold')
  const ring = useRef<SVGCircleElement>(null)
  useEffect(() => {
    const draw = () => {
      const s = useApp.getState()
      const { local, segment } = locate(s.timeline, s.run.t)
      ring.current?.setAttribute('stroke-dashoffset', String(LENGTH * (1 - local / segment.duration)))
    }
    draw()
    return useApp.subscribe(draw)
  }, [])
  return (
    <div className={`clock ${holding ? 'holding' : ''}`} role="timer" aria-live="off" aria-label={`${phase} ${count}초 남음`}>
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <circle className="ring-base" cx="100" cy="100" r={R} />
        <circle className="ring" ref={ring} cx="100" cy="100" r={R} strokeDasharray={LENGTH} strokeDashoffset={LENGTH} transform="rotate(-90 100 100)" />
      </svg>
      <span className="count">{count}</span>
      <span className="phase">{playing ? phase : '잠시 멈춤'}</span>
    </div>
  )
}

function Track() {
  const blocks = useApp((s) => s.timeline.blocks)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const draw = () => {
      const { timeline, run } = useApp.getState()
      timeline.blocks.forEach((b, i) => {
        const p = Math.min(1, Math.max(0, (run.t - b.start) / (b.end - b.start)))
        const el = root.current?.children[i]?.firstElementChild as HTMLElement | null
        if (el) el.style.transform = `scaleX(${p})`
      })
    }
    draw()
    return useApp.subscribe(draw)
  }, [])
  return (
    <div className="track" ref={root} aria-hidden="true">
      {blocks.map((b, i) => <span key={i} style={{ flexGrow: b.end - b.start }}><i /></span>)}
    </div>
  )
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button className="switch" role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      <span className="switch-track" aria-hidden="true"><i /></span>{label}
    </button>
  )
}

const Icon = ({ d, fill }: { d: string; fill?: boolean }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={d} fill={fill ? 'currentColor' : 'none'} /></svg>
)
