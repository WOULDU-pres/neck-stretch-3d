import { useEffect } from 'react'
import { DISCLAIMER, FOCUSES, STOP, duration, orderOf } from '../data/routine'
import { openSound } from '../lib/sound'
import { useApp } from '../store'
import { Picture } from './Picture'
import { loadStage } from './StageFrame'

export function Plan() {
  const { focus, timeline, begin, go, sound } = useApp()
  const list = orderOf(focus)
  useEffect(() => { void loadStage().catch(() => {}) }, [])
  return (
    <main className="plan">
      <header className="plan-head">
        <button className="text-button" onClick={() => go('home')}>다시 고르기</button>
        <h1 tabIndex={-1}>{FOCUSES.find((f) => f.id === focus)!.ko}</h1>
        <p className="lead">동작 {list.length}개, 모두 {duration(timeline.total)}</p>
        <p>등받이에서 조금 떨어져 앉아 발바닥을 바닥에 붙입니다. 손은 머리에 무게만 살짝 얹고 당기지 않습니다.</p>
        <p className="stop">{STOP}</p>
        <button className="main-button" onClick={() => { if (sound) openSound(); begin() }}>시작하기</button>
        <p className="fine">{DISCLAIMER}</p>
      </header>
      <ol className="moves">
        {list.map((s) => (
          <li key={s.id}>
            <Picture name={s.id} alt="" className="move-art" eager />
            <div className="move-text">
              <h2>{s.ko}</h2>
              <p className="dose">{s.holdSeconds}초씩 {s.reps}회{s.sided ? ', 양쪽 모두' : ''}<br />반복 사이 {s.restSeconds}초 쉬기</p>
              <p>{s.summary}</p>
              <details>
                <summary>방법과 출처</summary>
                <ol className="steps">{s.steps.map((t) => <li key={t}>{t}</li>)}</ol>
                <p>{s.caution}</p>
                <ul className="sources">
                  {s.sources.map((x) => <li key={x.url}><a href={x.url} target="_blank" rel="noreferrer">{x.title}</a></li>)}
                </ul>
              </details>
            </div>
          </li>
        ))}
      </ol>
    </main>
  )
}
