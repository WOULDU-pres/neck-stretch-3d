import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import type { OrbitControls as Controls } from 'three-stdlib'
import { coachSide, locate } from '../lib/engine'
import { useApp } from '../store'
import { calm, restNeck } from './model'

interface Shot { azimuth: number; polar: number; height: number; width: number; y: number }

/** 동작이 가장 잘 보이는 각도. height와 width는 화면에 들어와야 할 범위(m). */
function shotOf(): Shot {
  const { timeline, run, mirror } = useApp.getState()
  const { block, segment } = locate(timeline, run.t)
  const top = restNeck.y
  if (segment.phase === 'ready') return { azimuth: 0.4, polar: 1.42, height: top + 0.62, width: 1, y: (top + 0.22) / 2 }
  const side = coachSide(block.side, mirror)
  const out = side === 'L' ? 1 : -1
  if (block.stretch === 'side_bend') return { azimuth: out * 0.16, polar: 1.46, height: 1.12, width: 0.9, y: top - 0.16 }
  if (block.stretch === 'diagonal_nod') return { azimuth: out * 0.95, polar: 1.36, height: 1.0, width: 0.8, y: top - 0.12 }
  return { azimuth: 1.12, polar: 1.48, height: 0.98, width: 0.8, y: top - 0.12 }
}

export function Rig() {
  const controls = useRef<Controls>(null)
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  const invalidate = useThree((s) => s.invalidate)
  const still = useMemo(calm, [])
  const now = useRef<{ azimuth: number; polar: number; distance: number; y: number } | null>(null)
  const orbited = useApp((s) => s.orbited)
  const at = useMemo(() => new Vector3(), [])

  useEffect(() => { invalidate() }, [orbited, size, invalidate])

  useFrame((_, delta) => {
    const c = controls.current
    if (!c) return
    if (useApp.getState().orbited) {
      // 사용자가 돌린 각도에서 다시 이어 가도록 지금 위치를 기억한다
      now.current = { azimuth: c.getAzimuthalAngle(), polar: c.getPolarAngle(), distance: c.getDistance(), y: c.target.y }
      return
    }
    const shot = shotOf()
    const tan = Math.tan(MathUtils.degToRad(camera.fov / 2))
    const distance = Math.max(shot.height / 2 / tan, shot.width / 2 / (tan * camera.aspect))
    const goal = { azimuth: shot.azimuth, polar: shot.polar, distance, y: shot.y }
    const cur = now.current ?? { ...goal }
    const k = still || !now.current ? 1 : 1 - Math.exp(-2.6 * Math.min(delta, 0.05))
    let far = 0
    for (const key of ['azimuth', 'polar', 'distance', 'y'] as const) {
      cur[key] = MathUtils.lerp(cur[key], goal[key], k)
      far = Math.max(far, Math.abs(cur[key] - goal[key]))
    }
    now.current = cur
    c.target.set(0, cur.y, 0)
    camera.position.copy(at.setFromSphericalCoords(cur.distance, cur.polar, cur.azimuth)).add(c.target)
    c.update()
    if (far > 0.0008) invalidate()
  }, -2)

  return (
    <OrbitControls ref={controls} makeDefault enableZoom={false} enablePan={false} enableDamping={!still} dampingFactor={0.12}
      minPolarAngle={0.75} maxPolarAngle={1.58} minAzimuthAngle={-1.9} maxAzimuthAngle={1.9}
      onStart={() => useApp.getState().setOrbited(true)} />
  )
}
