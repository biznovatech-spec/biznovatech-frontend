import { useLayoutEffect, useRef } from 'react'
import {
  BoxGeometry, Color, IcosahedronGeometry, InstancedMesh, MeshBasicMaterial,
  MeshStandardMaterial, Object3D, type BufferGeometry, type Material,
} from 'three'
import type { Point } from '../../../data/cityModules'

export type Part = { at: Point; size: Point; color: string; yaw?: number }

const box = new BoxGeometry(1, 1, 1)
const crown = new IcosahedronGeometry(0.5, 1)
const stone = new MeshStandardMaterial({ roughness: 0.77 })
const leaves = new MeshStandardMaterial({ roughness: 0.96, flatShading: true })
const luminous = new MeshBasicMaterial({ toneMapped: false })

function PartInstances({ parts, geometry, material }: {
  parts: Part[]; geometry: BufferGeometry; material: Material
}) {
  const instances = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    const mesh = instances.current
    if (!mesh) return
    const transform = new Object3D()
    const color = new Color()
    parts.forEach((part, index) => {
      transform.position.set(...part.at)
      transform.scale.set(...part.size)
      transform.rotation.y = part.yaw ?? 0
      transform.updateMatrix()
      mesh.setMatrixAt(index, transform.matrix)
      mesh.setColorAt(index, color.set(part.color))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [parts])

  return <instancedMesh ref={instances} args={[geometry, material, parts.length]} dispose={null} />
}

export function ArchitectureMesh({ structure, windows, trees }: {
  structure: Part[]; windows?: Part[]; trees?: Part[]
}) {
  return (
    <>
      <PartInstances parts={structure} geometry={box} material={stone} />
      {windows?.length ? <PartInstances parts={windows} geometry={box} material={luminous} /> : null}
      {trees?.length ? <PartInstances parts={trees} geometry={crown} material={leaves} /> : null}
    </>
  )
}
