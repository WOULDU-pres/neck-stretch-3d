import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useLoader, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { NeutralToneMapping, PCFShadowMap } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { useApp } from '../store'
import { Coach, Tag } from './Coach'
import { Rig } from './Rig'
import { MODEL_URL } from './model'

useLoader.preload(GLTFLoader, MODEL_URL)

export default function Stage({ onLost }: { onLost: () => void }) {
  const tag = useRef<HTMLDivElement>(null)
  return <>
    <Canvas frameloop="demand" dpr={[1, 2]} shadows={{ type: PCFShadowMap }}
      camera={{ fov: 28, near: 0.1, far: 20, position: [1.2, 1.2, 4] }}
      gl={{ antialias: true, alpha: true, toneMapping: NeutralToneMapping }}
      onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onLost() }, { once: true })}>
      <Wake />
      <hemisphereLight args={['#ffffff', '#c9b8a0', 0.6]} />
      <directionalLight position={[-2.2, 3.4, 2.6]} intensity={1.9} color="#fff7ec" castShadow
        shadow-mapSize={[2048, 2048]} shadow-radius={5} shadow-bias={-0.0004} shadow-normalBias={0.012}
        shadow-camera-left={-1.1} shadow-camera-right={1.1} shadow-camera-top={1.3} shadow-camera-bottom={-1.1}
        shadow-camera-near={1} shadow-camera-far={8} />
      <Environment resolution={256} environmentIntensity={0.72}>
        <color attach="background" args={['#cfc8bc']} />
        <Lightformer form="rect" intensity={3.2} color="#fff3e2" position={[-4, 3, 2]} scale={[4, 4, 1]} target={[0, 1, 0]} />
        <Lightformer form="rect" intensity={1.4} color="#dfeaea" position={[4, 2, 1]} scale={[3, 4, 1]} target={[0, 1, 0]} />
        <Lightformer form="rect" intensity={2.4} color="#ffffff" position={[0, 3, -4]} scale={[5, 1.5, 1]} target={[0, 1, 0]} />
        <Lightformer form="circle" intensity={1.2} color="#fff6ea" position={[0, 5, 0]} scale={3} target={[0, 0, 0]} />
      </Environment>
      <Suspense fallback={null}>
        <Coach tag={tag} />
        <ContactShadows position={[0, 0.002, 0]} scale={2.4} far={0.5} blur={2.2} opacity={0.42} resolution={512} color="#3a2a18" frames={2} />
      </Suspense>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[3, 64]} />
        <shadowMaterial transparent opacity={0.2} color="#3a2a18" />
      </mesh>
      <Rig />
    </Canvas>
    <Tag ref={tag} />
  </>
}

/** 시간이 흐르거나 설정이 바뀔 때만 다시 그린다. */
function Wake() {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => useApp.subscribe(() => invalidate()), [invalidate])
  return null
}
