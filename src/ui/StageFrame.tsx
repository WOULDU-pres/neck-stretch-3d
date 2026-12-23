import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from 'react'
import { useApp } from '../store'
import { locate } from '../lib/engine'
import { Picture } from './Picture'

export const loadStage = () => import('../scene/Stage')
const Stage = lazy(loadStage)

class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

function hasWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch { return false }
}

function Still() {
  const id = useApp((s) => locate(s.timeline, s.run.t).block.stretch)
  useEffect(() => useApp.getState().setStageReady(true), [])
  return (
    <div className="still">
      <Picture key={id} name={id} alt="" eager />
      <p>3D 인형을 불러오지 못해 그림으로 보여 드립니다. 안내와 타이머는 그대로 쓸 수 있습니다.</p>
    </div>
  )
}

export function StageFrame() {
  const [ok, setOk] = useState(hasWebGL)
  useEffect(() => {
    // 너무 오래 걸리면 안내와 타이머부터 시작한다
    const id = setTimeout(() => useApp.getState().setStageReady(true), 12000)
    return () => { clearTimeout(id); useApp.getState().setStageReady(false) }
  }, [])
  return (
    <div className="stage">
      {ok
        ? <Guard fallback={<Still />}>
            <Suspense fallback={null}><Stage onLost={() => setOk(false)} /></Suspense>
            <Loading />
          </Guard>
        : <Still />}
    </div>
  )
}

const Loading = () => useApp((s) => s.stageReady) ? null : <p className="loading">인형을 불러오는 중입니다.</p>
