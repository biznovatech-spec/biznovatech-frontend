import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, Group, MeshBasicMaterial } from 'three'
import type { CityModule, Point } from '../../data/cityModules'
import { GroundGlow, hubBaseWidth, hubPosition } from './SiteDetails'

const traceGeometry = new BoxGeometry(1, 1, 1)
const cableMaterial = new MeshBasicMaterial({ color: '#13596e' })
const signalMaterial = new MeshBasicMaterial({ color: '#26e5ff', toneMapped: false })
const portMaterial = new MeshBasicMaterial({ color: '#73eeff', toneMapped: false })
const roadOverlap = 0.075

export function Trace({ points, delay = 0, reduced = false, road = false, port = false }: {
  points: Point[]; delay?: number; reduced?: boolean; road?: boolean; port?: boolean
}) {
  const signal = useRef<Group>(null)
  const elapsed = useRef(0)
  const overlap = road ? roadOverlap : 0
  const segments = points.slice(1).map((end, index) => {
    const start = points[index]
    const x = end[0] - start[0]
    const z = end[2] - start[2]
    return {
      center: [(start[0] + end[0]) / 2, start[1], (start[2] + end[2]) / 2] as Point,
      length: Math.hypot(x, z),
      rotation: -Math.atan2(z, x),
    }
  }).filter((segment) => segment.length > 0.001)

  useFrame((_, delta) => {
    if (!signal.current || reduced || elapsed.current > delay + segments.length * 0.15 + 0.25) return
    elapsed.current += delta
    signal.current.children.forEach((mesh, index) => {
      mesh.scale.x = (segments[index].length + overlap) * Math.min(1, Math.max(0, (elapsed.current - delay - index * 0.15) / 0.25))
    })
  })

  return (
    <group>
      {segments.map(({ center, rotation, length }, index) =>
        <group key={index} position={center} rotation-y={rotation}>
          <mesh scale={[length + (road ? 0.19 : 0.05), 0.015, road ? 0.19 : 0.11]} geometry={traceGeometry} material={cableMaterial} />
          {road && <GroundGlow at={[0, 0.007, 0]} width={length + 1.6} depth={1.15} opacity={0.52} />}
          {port && index === 0 && <group position={[-length / 2 + 0.09, 0.04, 0]}>
            <mesh scale={[0.22, 0.04, 0.22]} geometry={traceGeometry} material={portMaterial} />
            <GroundGlow at={[0, 0.009, 0]} width={0.95} depth={0.95} opacity={0.65} />
          </group>}
        </group>)}
      <group ref={signal}>
        {segments.map(({ center, rotation, length }, index) =>
          <mesh key={index} position={[center[0], center[1] + 0.012, center[2]]} rotation-y={rotation} scale={[reduced ? length + overlap : 0, 0.018, road ? 0.074 : 0.035]} geometry={traceGeometry} material={signalMaterial} />)}
      </group>
    </group>
  )
}

type GridPoint = [x: number, z: number]
const [hx, , hz] = hubPosition
// Slightly inset so the lit trace touches the platform instead of leaving a gap.
const edge = hubBaseWidth / 2 - 0.025
const launch = edge + 0.48
const onGround = ([x, z]: GridPoint): Point => [x, 0.033, z]

function routeFor(module: CityModule): GridPoint[] {
  const [x, , z] = module.position
  switch (module.id) {
    case 'gestion':
      return [[hx, hz + edge], [hx, z - 0.64], [x, z - 0.64], [x, z]]
    case 'proyectos':
      return [[hx - edge, hz - edge], [hx - launch, hz - launch], [x, hz - launch], [x, z]]
    case 'practicantes':
      return [[hx + edge, hz], [x - 0.40, hz], [x - 0.40, z], [x, z]]
    case 'nueva-app':
      return [[hx + edge, hz + edge], [hx + launch, hz + launch], [x, hz + launch], [x, z]]
    default:
      return Math.abs(x - hx) > Math.abs(z - hz)
        ? [[hx + Math.sign(x - hx) * edge, hz], [x, hz], [x, z]]
        : [[hx, hz + Math.sign(z - hz) * edge], [hx, z], [x, z]]
  }
}

export function CityConnections({ reduced, modules }: { reduced: boolean; modules: CityModule[] }) {
  return (
    <>
      {modules.map((module, index) => {
        const road = module.status === 'planned'
        return <Trace key={module.id} points={routeFor(module).map(onGround)}
          road={road} port={road && !module.published} delay={0.19 + 0.16 * Math.min(index, 7)} reduced={reduced} />
      })}
    </>
  )
}
