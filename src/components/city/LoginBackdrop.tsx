import { useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useReducedMotion } from 'framer-motion'
import { Group, OrthographicCamera } from 'three'
import { Block } from './buildings/Geometry'
import { CityGrid } from './CityGrid'
import { Trace } from './CityConnections'
import { SceneBoundary } from './SceneBoundary'
import { useWebGL } from '../../hooks/useWebGL'

const silhouettes = [
  [-5.9, 1.1, 2.9], [-7, 2.4, 1.2], [-4.1, 2.9, 1.6], [-4.9, 4.4, 0.9], [-6, 4.9, 0.7],
  [4.4, -3.3, 2.55], [6.3, -4.1, 1.55], [3.55, -5.8, 1.38], [5.3, -6.15, 0.84], [6.65, -6, 1.15],
]

function BackdropGeometry({ reduced }: { reduced: boolean }) {
  const { camera, size } = useThree()
  const beacon = useRef<Group>(null)
  const ortho = camera as OrthographicCamera
  ortho.zoom = Math.max(size.width / 17, size.height / 10)
  ortho.lookAt(0, 0.45, 0)
  ortho.updateProjectionMatrix()

  useFrame(({ clock }) => {
    if (beacon.current && !reduced) beacon.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 1.4) * 0.17)
  })

  return (
    <>
      <ambientLight intensity={1.2} color="#8bb7ea" />
      <directionalLight position={[-8, 10, 1]} intensity={1.9} color="#6ebaff" />
      <pointLight position={[-5.2, 0.4, 2.1]} intensity={9} distance={7} color="#16baf5" />
      <pointLight position={[5.2, 0.45, -2.8]} intensity={9} distance={7} color="#16baf5" />
      <CityGrid extent={58} />
      {silhouettes.map(([x, z, h], index) => (
        <group key={x} position={[x, 0, z]}>
          <Block size={[1.42, h, 1.27]} at={[0, h / 2, 0]} surface={index === 0 || index === 5 ? 'glass' : 'wall'} edge="#24587d" />
          {h > 2 && [0.27, 0.49, 0.71].map((lane) => <Block key={lane} size={[0.76, 0.028, 0.022]} at={[0, h - lane, 0.64]} surface="light" />)}
        </group>
      ))}
      <Trace points={[[-9, 0.02, 1], [-3.8, 0.02, 1], [-3.8, 0.02, 3.7], [-0.65, 0.02, 3.7], [-0.65, 0.02, 8]]} delay={0.1} reduced={reduced} />
      <Trace points={[[1.7, 0.02, -8], [1.7, 0.02, -2.5], [5.05, 0.02, -2.5], [5.05, 0.02, -5.35], [9, 0.02, -5.35]]} delay={0.25} reduced={reduced} />
      <Trace points={[[3.65, 0.02, 7], [3.65, 0.02, -0.8], [9, 0.02, -0.8]]} delay={0.4} reduced={reduced} />
      <group ref={beacon} position={[-0.65, 0.055, 3.7]}>
        <Block at={[0, 0, 0]} size={[0.18, 0.022, 0.18]} surface="light" />
      </group>
    </>
  )
}

export default function LoginBackdrop() {
  const available = useWebGL()
  const reduced = Boolean(useReducedMotion())
  if (!available) return null
  return (
    <SceneBoundary fallback={null}>
      <div className="login-scene" aria-hidden="true">
        <Canvas orthographic camera={{ position: [12, 10, 12], near: 0.1, far: 90 }} dpr={[1, 1.4]} gl={{ alpha: true, antialias: true }}>
          <BackdropGeometry reduced={reduced} />
        </Canvas>
      </div>
    </SceneBoundary>
  )
}
