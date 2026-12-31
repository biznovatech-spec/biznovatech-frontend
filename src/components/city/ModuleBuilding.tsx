import { useRef, useState, type RefObject } from 'react'
import { useCursor } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Group, MathUtils, Vector3 } from 'three'
import type { CityModule } from '../../data/cityModules'
import { Block } from './buildings/Geometry'
import { Offices } from './buildings/Offices'
import { PlatformOutline } from './CityGrid'
import { BuildingSite, GroundGlow } from './SiteDetails'

export function ModuleBuilding({ module, index, selected, labelActive, labels, reduced, onSelect }: {
  module: CityModule; index: number; selected: boolean; labelActive: boolean
  labels: RefObject<Record<string, HTMLDivElement>>; reduced: boolean; onSelect: () => void
}) {
  const group = useRef<Group>(null)
  const elapsed = useRef(0)
  const [hovered, setHovered] = useState(false)
  const labelPosition = useRef(new Vector3())
  const plot = module.architecture === 'plot'
  const active = hovered || labelActive || selected
  const width = 2.8
  const depth = 2.08
  const outline = active ? '#a1faff' : module.color
  useCursor(hovered)

  useFrame(({ camera, size }, delta) => {
    if (!group.current) return
    elapsed.current += delta
    const delay = Math.min(index, 7) * 0.13
    const arrival = MathUtils.smoothstep(elapsed.current, delay, 0.65 + delay)
    const target = (active && !plot ? 0.15 : 0) - (1 - arrival) * 0.3
    group.current.position.y = reduced ? 0 : MathUtils.damp(group.current.position.y, target, 9, delta)
    group.current.scale.setScalar(reduced ? 1 : 0.9 + arrival * 0.1)

    const element = labels.current[module.id]
    if (element) {
      camera.updateMatrixWorld()
      const compact = size.width < 760
      const anchor = compact
        ? labelPosition.current.set(plot ? 0 : 1.25, plot ? 0.5 : 0.25, plot ? -0.4 : 1.17)
        : labelPosition.current.set(...module.roofAnchor)
      group.current.localToWorld(anchor).project(camera)
      const x = (anchor.x + 1) * size.width / 2
      const y = (1 - anchor.y) * size.height / 2
      element.style.transform = `translate3d(${x}px, ${y}px, 0)`
      element.classList.toggle('compact-label', compact)
      if (!compact) {
        const span = module.labelSide === 'left' ? -48 : 48
        const rise = MathUtils.clamp(y - 48, 0, 48)
        element.style.setProperty('--anchor-rise', `${-rise}px`)
        element.style.setProperty('--leader-length', `${Math.hypot(span, rise)}px`)
        element.style.setProperty('--leader-angle', `${Math.atan2(-rise, span)}rad`)
      }
    }
  })

  return (
    <group position={module.position}>
      <group ref={group} position-y={reduced ? 0 : -0.3}
        onPointerOver={(event) => { event.stopPropagation(); setHovered(true) }}
        onPointerOut={() => setHovered(false)}
        onClick={(event) => { event.stopPropagation(); if (event.delta < 5) onSelect() }}>
        {module.architecture !== 'plot' ? (
          <>
            <BuildingSite active={active} />
            <group scale={module.scale ?? 1}><Offices architecture={module.architecture} /></group>
            <pointLight position={[0.42, 0.47, 1.56]} distance={3.1} intensity={active ? 3.7 : 1.5} color={module.color} />
          </>
        ) : (
          <>
            <mesh rotation-x={-Math.PI / 2} position-y={0.05}>
              <planeGeometry args={[width, depth]} />
              <meshBasicMaterial color={active ? '#12465a' : '#0d283a'} transparent opacity={0.55} />
            </mesh>
            <GroundGlow at={[0, 0.063, 0]} width={3.6} depth={3.1} opacity={active ? 0.55 : 0.26} />
            <PlatformOutline width={width} depth={depth} height={0.058} color={outline} dashed />
            <Block size={[0.65, 0.035, 0.085]} at={[0, 0.09, 0]} surface="light" />
            <Block size={[0.085, 0.035, 0.65]} at={[0, 0.09, 0]} surface="light" />
          </>
        )}
      </group>
    </group>
  )
}
