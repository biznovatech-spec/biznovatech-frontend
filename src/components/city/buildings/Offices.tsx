import type { Point } from '../../../data/cityModules'
import { ArchitectureMesh, type Part } from './ArchitectureMesh'

type Blueprint = { structure: Part[]; windows: Part[] }

type Wing = {
  x: number; z: number; width: number; depth: number; height: number
  floors: number; bays: number; sideBays: number; base?: number
}

const cladding = '#2a3b4b'
const aluminum = '#56697a'
const roof = '#384b5d'
const recess = '#0c1723'
const glass = ['#0c3959', '#136285', '#1e92af', '#194c6a', '#197895', '#32a5bc']
const lobbyGlass = ['#496571', '#93bdc5', '#c5e3df', '#759ba9']

function block(collection: Part[], at: Point, size: Point, color: string, yaw?: number) {
  collection.push({ at, size, color, yaw })
}

function wing(blueprint: Blueprint, { x, z, width, depth, height, floors, bays, sideBays, base = 0.18 }: Wing) {
  const { structure, windows } = blueprint
  const top = base + height
  block(structure, [x, base + height / 2, z], [width, height, depth], cladding)
  block(structure, [x, base + 0.065, z], [width + 0.05, 0.12, depth + 0.05], recess)
  block(structure, [x, top, z], [width + 0.09, 0.075, depth + 0.09], roof)
  for (const sign of [-1, 1]) {
    block(structure, [x, top + 0.048, z + sign * depth / 2], [width + 0.07, 0.087, 0.04], aluminum)
    block(structure, [x + sign * width / 2, top + 0.048, z], [0.04, 0.087, depth - 0.04], aluminum)
    block(structure, [x + sign * (width / 2 - 0.048), base + height / 2, z + depth / 2], [0.085, height, 0.07], aluminum)
    block(structure, [x + width / 2, base + height / 2, z + sign * (depth / 2 - 0.048)], [0.07, height, 0.085], aluminum)
  }

  const floorHeight = (height - 0.23) / floors
  for (let floor = 0; floor < floors; floor++) {
    const y = base + 0.125 + (floor + 0.5) * floorHeight
    for (const front of [true, false]) {
      const span = (front ? width : depth) - 0.21
      const columns = front ? bays : sideBays
      const pitch = span / columns
      const facade = (front ? z + depth / 2 : x + width / 2)
      const center = front ? x : z
      const facadePoint = (along: number, elevation: number, protrusion: number): Point =>
        front ? [along, elevation, facade + protrusion] : [facade + protrusion, elevation, along]
      const facadeSize = (length: number, tall: number, thickness: number): Point =>
        front ? [length, tall, thickness] : [thickness, tall, length]
      block(structure, facadePoint(center, y, 0.014), facadeSize(span, floorHeight * 0.82, 0.032), recess)
      block(structure, facadePoint(center, y - floorHeight * 0.39, 0.035), facadeSize(span, 0.024, 0.045), aluminum)
      for (let bay = 0; bay < columns; bay++) {
        const along = center - span / 2 + (bay + 0.5) * pitch
        const palette = floor === 0 ? lobbyGlass : glass
        const index = (bay * 7 + floor * 5 + (front ? 2 : 0)) % palette.length
        block(windows, facadePoint(along, y, 0.034), facadeSize(pitch - 0.024, floorHeight * 0.67, 0.012), palette[index])
        block(windows, facadePoint(along, y + 0.18 * floorHeight, 0.042), facadeSize(pitch - 0.035, floorHeight * 0.11, 0.008), palette[(index + 1) % palette.length])
      }
    }
  }
  return top
}

function mechanicalRoom({ structure }: Blueprint, x: number, y: number, z: number, width: number, depth: number) {
  block(structure, [x, y + 0.08, z], [width, 0.16, depth], '#46596b')
  block(structure, [x, y + 0.17, z], [width + 0.045, 0.035, depth + 0.04], aluminum)
  for (let vent = 0; vent < 6; vent++) {
    block(structure, [x - width * 0.34 + vent * width * 0.137, y + 0.192, z], [width * 0.065, 0.02, depth * 0.65], recess)
  }
}

function skylight({ structure, windows }: Blueprint, x: number, y: number, z: number, width: number, depth: number) {
  block(structure, [x, y + 0.05, z], [width + 0.12, 0.11, depth + 0.11], aluminum)
  block(windows, [x, y + 0.111, z], [width, 0.04, depth], '#146683')
  for (let pane = 0; pane < 5; pane++) {
    block(windows, [x - width * 0.39 + pane * width * 0.195, y + 0.137, z], [width * 0.15, 0.014, depth * 0.92], pane % 2 ? '#1b9eba' : '#29bbd3')
  }
}

function fins({ structure, windows }: Blueprint, x: number, z: number, base: number, height: number, span: number, count: number) {
  for (let rib = 0; rib < count; rib++) {
    const at = x - span / 2 + rib * span / (count - 1)
    block(structure, [at, base + height / 2, z], [0.047, height, 0.105], aluminum)
    if (rib % 2 === 0) block(windows, [at + 0.029, base + height * 0.54, z + 0.045], [0.013, height * 0.81, 0.022], '#21b9db')
  }
}

function entrance({ structure, windows }: Blueprint, x: number, z: number, width: number) {
  block(structure, [x, 0.23, z + 0.13], [width + 0.14, 0.11, 0.35], aluminum)
  block(windows, [x, 0.42, z + 0.025], [width - 0.04, 0.31, 0.06], '#92b9bf')
  for (const sign of [-1, 1]) {
    block(structure, [x + sign * width / 2, 0.419, z + 0.11], [0.06, 0.39, 0.13], roof)
    block(structure, [x + sign * width / 6, 0.42, z + 0.063], [0.016, 0.31, 0.018], recess)
  }
  block(structure, [x, 0.64, z + 0.19], [width + 0.17, 0.085, 0.43], roof)
  block(windows, [x, 0.605, z + 0.35], [width, 0.018, 0.055], '#74b5c2')
}

function tower(): Blueprint {
  const model = { structure: [], windows: [] } as Blueprint
  const main = wing(model, { x: 0.13, z: -0.16, width: 2.62, depth: 1.83, height: 1.76, floors: 5, bays: 13, sideBays: 9 })
  const left = wing(model, { x: -0.94, z: 0.19, width: 0.73, depth: 1.79, height: 2.02, floors: 5, bays: 4, sideBays: 8 })
  wing(model, { x: 1.17, z: -0.44, width: 0.49, depth: 1.52, height: 1.91, floors: 5, bays: 3, sideBays: 7 })
  fins(model, -0.94, 1.11, 0.26, 1.91, 0.60, 7)
  mechanicalRoom(model, 0.15, main, -0.28, 1.17, 0.86)
  mechanicalRoom(model, -0.94, left, 0.06, 0.34, 0.82)
  entrance(model, 0.45, 0.77, 0.86)
  return model
}

function laboratory(): Blueprint {
  const model = { structure: [], windows: [] } as Blueprint
  const back = wing(model, { x: 0.14, z: -0.37, width: 2.72, depth: 1.55, height: 1.77, floors: 4, bays: 13, sideBays: 8 })
  const annex = wing(model, { x: -0.29, z: 0.63, width: 1.9, depth: 0.79, height: 0.88, floors: 2, bays: 10, sideBays: 4 })
  const core = wing(model, { x: 0.47, z: 0.43, width: 0.58, depth: 1.06, height: 2.17, floors: 6, bays: 3, sideBays: 5 })
  fins(model, 0.47, 0.98, 0.25, 2.03, 0.46, 5)
  skylight(model, 0.47, core + 0.03, 0.43, 0.31, 0.72)
  skylight(model, 0.62, back + 0.03, -0.57, 0.69, 0.51)
  mechanicalRoom(model, -0.65, back, -0.52, 0.6, 0.49)
  mechanicalRoom(model, -0.71, annex, 0.63, 0.64, 0.41)
  entrance(model, 1.08, 0.44, 0.53)
  return model
}

const rotunda = { x: 0.89, z: 0.59, radius: 0.62, height: 0.96 }

function campus(): Blueprint {
  const model = { structure: [], windows: [] } as Blueprint
  const main = wing(model, { x: 0.07, z: -0.34, width: 2.56, depth: 1.68, height: 1.49, floors: 4, bays: 13, sideBays: 8 })
  const core = wing(model, { x: -0.91, z: -0.07, width: 0.69, depth: 1.57, height: 1.76, floors: 4, bays: 4, sideBays: 7 })
  const { x, z, radius } = rotunda
  for (let pane = 0; pane < 25; pane++) {
    const angle = pane * Math.PI * 2 / 25
    const cx = x + Math.sin(angle) * (radius + 0.009)
    const cz = z + Math.cos(angle) * (radius + 0.009)
    block(model.windows, [cx, 0.50, cz], [0.129, 0.40, 0.026], glass[(pane * 5) % glass.length], angle)
    block(model.windows, [cx, 0.91, cz], [0.129, 0.25, 0.026], glass[(pane + 2) % glass.length], angle)
    block(model.structure, [cx, 0.71, cz], [0.157, 0.033, 0.035], aluminum, angle)
  }
  fins(model, -0.91, 0.75, 0.27, 1.62, 0.55, 6)
  mechanicalRoom(model, -0.89, core, -0.04, 0.41, 0.8)
  skylight(model, 0.47, main + 0.03, -0.28, 0.91, 0.62)
  entrance(model, -0.16, 0.52, 0.64)
  return model
}

const models = { tower: tower(), laboratory: laboratory(), campus: campus() }

export function Offices({ architecture }: { architecture: keyof typeof models }) {
  return (
    <>
      <ArchitectureMesh {...models[architecture]} />
      {architecture === 'campus' && (
        <group position={[rotunda.x, 0.18, rotunda.z]}>
          <mesh position-y={rotunda.height / 2}>
            <cylinderGeometry args={[rotunda.radius, rotunda.radius, rotunda.height, 28]} />
            <meshStandardMaterial color="#263a4c" roughness={0.72} />
          </mesh>
          <mesh position-y={rotunda.height}>
            <cylinderGeometry args={[rotunda.radius + 0.04, rotunda.radius + 0.04, 0.078, 28]} />
            <meshStandardMaterial color="#56697a" roughness={0.72} />
          </mesh>
          <mesh position-y={rotunda.height + 0.04}>
            <cylinderGeometry args={[rotunda.radius - 0.09, rotunda.radius - 0.09, 0.04, 28]} />
            <meshStandardMaterial color="#354c61" roughness={0.72} />
          </mesh>
        </group>
      )}
    </>
  )
}
