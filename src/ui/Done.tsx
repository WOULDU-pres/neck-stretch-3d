import { DISCLAIMER, duration, orderOf } from '../data/routine'
import { summarize } from '../lib/engine'
import { openSound } from '../lib/sound'
import { useApp } from '../store'
import { Picture } from './Picture'

export function Done() {
  const { timeline, run, focus, begin, go, sound } = useApp()
  const { seconds, reps } = summarize(timeline, run)
  const list = orderOf(focus)
  return (
    <main className="done">
      <div className="done-text">
        <h1 tabIndex={-1}>마침</h1>
        <p className="done-time">{duration(seconds)}</p>
        <p className="lead">{reps.size ? '수고하셨습니다. 어깨를 내리고 숨을 한 번 고르세요.' : '이번에는 끝까지 머문 동작이 없습니다.'}</p>
        <table>
          <caption className="sr">한 동작</caption>
          <tbody>
            {list.map((s) => {
              const goal = s.reps * (s.sided ? 2 : 1)
              const n = reps.get(s.id) ?? 0
              return <tr key={s.id} className={n ? '' : 'skipped'}><th scope="row">{s.ko}</th><td>{n ? `${goal}회 중 ${n}회` : '건너뜀'}</td></tr>
            })}
          </tbody>
        </table>
        <div className="done-actions">
          <button className="main-button" onClick={() => { if (sound) openSound(); begin() }}>다시 하기</button>
          <button className="text-button" onClick={() => go('home')}>다른 곳 고르기</button>
        </div>
        <p className="fine">기록은 저장하거나 보내지 않습니다. {DISCLAIMER}</p>
      </div>
      <Picture name={list[0].id} alt="" className="done-art" eager />
    </main>
  )
}
