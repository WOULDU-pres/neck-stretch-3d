import { DISCLAIMER, FOCUSES } from '../data/routine'
import { useApp } from '../store'
import { Picture } from './Picture'

export function Home() {
  const choose = useApp((s) => s.choose)
  return (
    <main className="home">
      <Picture name="hero" className="home-art" alt="햇빛이 드는 방에서 스툴에 앉은 도자기 인형" eager />
      <div className="home-text">
        <h1 tabIndex={-1}>앉아서 <br />목 풀기</h1>
        <p className="lead">3D 인형을 마주 보고 그대로 따라 하세요.</p>
        <h2 id="pick">어디가 뻐근한가요</h2>
        <ul className="picks" aria-labelledby="pick">
          {FOCUSES.map((f) => (
            <li key={f.id}>
              <button onClick={() => choose(f.id)}>
                <span className="pick-name">{f.ko}</span>
                <span className="pick-note">{f.note}</span>
                <Arrow />
              </button>
            </li>
          ))}
        </ul>
        <p className="fine">{DISCLAIMER}</p>
      </div>
    </main>
  )
}

const Arrow = () => (
  <svg className="arrow" viewBox="0 0 32 16" aria-hidden="true"><path d="M0 8h30M23 1l7 7-7 7" /></svg>
)
