import { useEffect, useMemo, type RefObject } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { AnimationMixer, Color, LoopOnce, MathUtils, Mesh, MeshStandardMaterial, SkinnedMesh, Vector3, type AnimationAction, type Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { partOf, roleOf } from '../data/routine'
import { clipAt, coachSide, glowAt, locate } from '../lib/engine'
import { useApp } from '../store'
import { skinGlow } from './glow'
import type { StretchId } from '../types'
import { MODEL_URL, calm, clipName, neck, restNeck, zoneName } from './model'

const DIM = new Color('#f0b7a2')
const LIT = new Color('#e4472b')

export function Coach({ tag }: { tag: RefObject<HTMLDivElement | null> }) {
  const gltf = useLoader(GLTFLoader, MODEL_URL)
  const invalidate = useThree((s) => s.invalidate)
  const still = useMemo(calm, [])

  const { mixer, actions, zones, neckBone, skin, anchor } = useMemo(() => {
    const zones = new Map<string, { meshes: Mesh[]; material: MeshStandardMaterial }>()
    const bones: Record<string, Object3D> = {}
    gltf.scene.traverse((o) => {
      bones[o.name.toLowerCase()] ??= o
      if (!(o instanceof Mesh)) return
      o.frustumCulled = false
      const source = Array.isArray(o.material) ? o.material[0] : o.material
      const name = [o.name, o.parent?.name ?? '', source?.name ?? ''].map((n) => n.match(/zone_neck_(?:side_[LR]|back_[LR]|deep)/)?.[0]).find(Boolean)
      if (name) {
        const zone = zones.get(name) ?? {
          meshes: [],
          material: new MeshStandardMaterial({ roughness: 0.6, transparent: true, depthWrite: false }),
        }
        o.material = zone.material
        o.castShadow = false
        o.receiveShadow = true
        o.visible = false
        zone.meshes.push(o)
        zones.set(name, zone)
      } else {
        o.castShadow = true
        o.receiveShadow = true
      }
    })
    const mixer = new AnimationMixer(gltf.scene)
    const actions = new Map<string, AnimationAction>()
    for (const clip of gltf.animations) {
      const a = mixer.clipAction(clip)
      // 끝 시각에서 처음으로 되감기지 않게 한다. 시간은 아래에서 직접 넣는다.
      a.setLoop(LoopOnce, 1)
      a.clampWhenFinished = true
      a.setEffectiveWeight(clip.name === 'idle' ? 1 : 0)
      a.play()
      actions.set(clip.name, a)
    }
    mixer.update(0)
    gltf.scene.updateMatrixWorld(true)
    const neckBone = bones.neck ?? bones.head ?? null
    if (neckBone) { neckBone.getWorldPosition(restNeck); neck.copy(restNeck) }
    const body = gltf.scene.getObjectByName('body')
    let skin: ReturnType<typeof skinGlow> | null = null
    if (body instanceof Mesh && !Array.isArray(body.material)) {
      skin = skinGlow((body.userData.source ??= body.material), LIT, restNeck.y)
      body.material = skin.material
    }
    const anchor = body instanceof SkinnedMesh ? neckAnchors(body) : null
    return { mixer, actions, zones, neckBone, skin, anchor }
  }, [gltf])

  useEffect(() => {
    useApp.getState().setStageReady(true)
    invalidate()
    return () => { mixer.stopAllAction() ; actions.forEach((a) => a.play()) }
  }, [mixer, actions, invalidate])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const { timeline, run, mirror } = useApp.getState()
    const { block } = locate(timeline, run.t)
    const side = coachSide(block.side, mirror)
    const clip = clipAt(timeline, run.t, still)
    const wanted = clip.active ? clipName(block.stretch, side) : 'idle'
    const target = actions.has(wanted) ? wanted : 'idle'

    // 구간이 이어질 때는 자세가 같고, 건너뛰거나 좌우를 바꿀 때만 섞이는 모습이 보인다
    const follow = 1 - Math.exp(-7 * dt)
    let moving = false
    let sum = 0
    actions.forEach((a, name) => {
      const goal = name === target ? 1 : 0
      let w = MathUtils.lerp(a.getEffectiveWeight(), goal, follow)
      if (Math.abs(w - goal) < 0.002) w = goal
      else moving = true
      a.weight = w
      sum += w
      if (goal) {
        const gap = clip.time - a.time
        // 유지 구간의 6초에서 2초로 넘어가는 순간은 같은 자세이므로 그대로 옮긴다
        const wrap = gap < 0 && a.time > 3.5 && w > 0.9 && (name === 'idle' || Math.abs(a.time - 6) < 0.2)
        if (w < 0.05 || wrap || Math.abs(gap) < 0.25) a.time = clip.time
        else { a.time += gap * follow; moving = true }
      }
    })
    actions.forEach((a) => a.setEffectiveWeight(sum ? a.weight / sum : 0))
    mixer.update(0)

    const glow = glowAt(timeline, run.t)
    const lit = zoneName(block.stretch, side)
    // 피부를 직접 물들일 수 있으면 부위 메시는 숨긴다. 몸 메시를 찾지 못한 모델에서만 부위 메시를 켠다.
    let top = 0
    zones.forEach((zone, name) => {
      const goal = name === lit ? glow : 0
      const m = zone.material
      let v = MathUtils.lerp((m.userData.v as number) ?? 0, goal, follow)
      if (Math.abs(v - goal) < 0.004) v = goal
      else moving = true
      m.userData.v = v
      if (skin && v > top) {
        top = v
        skin.uniforms.uKind.value = name.includes('side') ? 0 : name.includes('back') ? 1 : 2
        skin.uniforms.uSide.value = name.endsWith('_R') ? -1 : 1
      }
      m.color.lerpColors(DIM, LIT, v)
      m.emissive.copy(LIT)
      m.emissiveIntensity = 0.28 * v
      m.opacity = Math.min(1, v * 1.7)
      zone.meshes.forEach((o) => { o.visible = !skin && v > 0.01 })
    })
    if (skin) skin.uniforms.uGlow.value = top
    neckBone?.getWorldPosition(neck)
    if (moving) invalidate()
  }, -3)

  return <>
    <primitive object={gltf.scene} />
    <Pin tag={tag} anchor={anchor} />
  </>
}

const spot = new Vector3()

/** 이름표 점을 붙일 방향. 처음 자세의 목 중심에서 본 [옆, 앞]이고, 그 동작의 카메라에서 보이는 면이다. */
const FACING: Record<StretchId, [number, number]> = { side_bend: [0.86, 0.5], diagonal_nod: [0.93, -0.37], chin_tuck: [0.4, 0.92] }
const HEIGHT: Record<StretchId, number> = { side_bend: 0.04, diagonal_nod: 0.05, chin_tuck: 0.035 }

/** 목 피부에서 그 방향에 가장 가까운 꼭짓점을 찾아 두고, 자세가 바뀌면 그 꼭짓점의 위치를 따라간다. */
function neckAnchors(body: SkinnedMesh) {
  const points = body.geometry.attributes.position
  const found = new Map<string, number>()
  return (id: StretchId, s: number, out: Vector3) => {
    const key = id + s
    let index = found.get(key)
    if (index === undefined) {
      const [side, front] = FACING[id]
      let best = Infinity
      index = 0
      for (let i = 0; i < points.count; i++) {
        const x = points.getX(i), y = points.getY(i) - restNeck.y - HEIGHT[id], z = points.getZ(i) + 0.01
        const r = Math.hypot(x, z)
        if (r < 0.03 || Math.abs(y) > 0.03) continue
        const miss = 1 - (x * s * side + z * front) / r + Math.abs(y) * 12
        if (miss < best) { best = miss; index = i }
      }
      found.set(key, index)
    }
    body.updateWorldMatrix(true, false)
    return body.localToWorld(body.getVertexPosition(index, out))
  }
}

/** 강조 부위의 화면 위치를 이름표 요소에 넣는다. */
function Pin({ tag, anchor }: { tag: RefObject<HTMLDivElement | null>; anchor: ReturnType<typeof neckAnchors> | null }) {
  useFrame(({ camera, size, scene }) => {
    if (!tag.current) return
    const { timeline, run, mirror } = useApp.getState()
    const { block } = locate(timeline, run.t)
    const s = coachSide(block.side, mirror) === 'R' ? -1 : 1
    const [side, front] = FACING[block.stretch]
    scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    if (anchor) anchor(block.stretch, s, spot)
    else spot.set(neck.x + s * side * 0.055, neck.y + HEIGHT[block.stretch], neck.z + front * 0.055)
    // 이름표는 몸 바깥으로 뻗는다. 턱 당기기는 얼굴 앞쪽이 바깥이다.
    const e = camera.matrixWorld.elements
    const outward = block.stretch === 'chin_tuck' ? e[2] : s * side * e[0] + Math.min(0, front) * e[2]
    tag.current.classList.toggle('to-left', outward < 0)
    spot.project(camera)
    tag.current.style.transform = `translate(${((spot.x + 1) / 2) * size.width}px, ${((1 - spot.y) / 2) * size.height}px)`
  }, -0.5)
  return null
}

/** 강조 부위 옆에 붙는 이름표. 좌우는 사용자 몸 기준이다. */
export function Tag({ ref }: { ref: RefObject<HTMLDivElement | null> }) {
  const index = useApp((s) => locate(s.timeline, s.run.t).index)
  const timeline = useApp((s) => s.timeline)
  const ready = useApp((s) => s.stageReady)
  const seg = timeline.segments[index]
  const show = ready && (seg.phase === 'move' || seg.phase === 'hold')
  const block = timeline.blocks[seg.block]
  return <div ref={ref} className={`tag ${show ? 'on' : ''}`} aria-hidden="true"><div><i /><span><small>{roleOf(block)}</small>{partOf(block)}</span></div></div>
}
