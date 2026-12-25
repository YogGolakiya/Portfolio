import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Edges, Html } from '@react-three/drei'
import * as THREE from 'three'
import { NODES, EDGES } from '../data/system'

const CYAN = new THREE.Color('#3ee0ff')
const ORANGE = new THREE.Color('#ff8a3d')
const DIM = new THREE.Color('#2a313b')
const PULSES_PER_EDGE = 3
const UP = new THREE.Vector3(0, 1, 0)

// Shared geometries/materials — created once for every node and edge
const nodeGeo = new THREE.BoxGeometry(0.44, 0.44, 0.44)
const coreGeo = new THREE.OctahedronGeometry(0.11, 0)
const edgeGeo = new THREE.CylinderGeometry(0.011, 0.011, 1, 6, 1)
const pulseGeo = new THREE.SphereGeometry(0.035, 10, 10)
const shellMat = new THREE.MeshStandardMaterial({ color: '#1b222c', metalness: 0.2, roughness: 0.4, transparent: true, opacity: 0.45, depthWrite: false })

function edgeInfo([a, b]) {
  const A = new THREE.Vector3(...NODES[a].pos)
  const B = new THREE.Vector3(...NODES[b].pos)
  const dir = B.clone().sub(A)
  const len = dir.length()
  dir.normalize()
  const quat = new THREE.Quaternion().setFromUnitVectors(UP, dir)
  return { A, B, dir, len, quat }
}

function Node({ node, index, story }) {
  const group = useRef()
  const core = useRef()
  const label = useRef()
  const coreMat = useMemo(() => new THREE.MeshBasicMaterial({ color: CYAN.clone() }), [])

  useFrame(({ clock }) => {
    const on = story[`on${index}`]
    const focused = Math.round(story.focus) === index
    const s = 0.001 + on * (focused ? 1.12 : 1)
    group.current.scale.setScalar(THREE.MathUtils.lerp(group.current.scale.x, s, 0.18))
    core.current.rotation.y = clock.elapsedTime * (focused ? 1.6 : 0.6)
    coreMat.color.lerp(focused ? ORANGE : CYAN, 0.12)
    if (label.current) {
      label.current.style.opacity = String(on)
      label.current.dataset.focus = focused ? 'true' : 'false'
    }
  })

  return (
    <group position={node.pos}>
      <group ref={group} scale={0.001}>
        <mesh geometry={nodeGeo} material={shellMat}>
          <Edges threshold={15} color="#9aa6b6" />
        </mesh>
        <mesh ref={core} geometry={coreGeo} material={coreMat} />
      </group>
      <Html position={[0, -0.52, 0]} center zIndexRange={[20, 10]} style={{ pointerEvents: 'none' }}>
        <div ref={label} aria-hidden="true" className="node-label" style={{ opacity: 0 }}>
          <span className="node-label__name">{node.label}</span>
          <span className="node-label__tech">{node.tech}</span>
        </div>
      </Html>
    </group>
  )
}

function Edge({ info, index, story }) {
  const base = useRef()
  const live = useRef()
  const baseMat = useMemo(() => new THREE.MeshBasicMaterial({ color: DIM, transparent: true, opacity: 0 }), [])
  const liveMat = useMemo(() => new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.95 }), [])

  useFrame(() => {
    const plan = story.plan
    const v = story[`live${index}`]
    baseMat.opacity = plan * 0.9
    base.current.scale.set(1, Math.max(0.0001, info.len * plan), 1)
    base.current.position.copy(info.A).addScaledVector(info.dir, (info.len * plan) / 2)

    live.current.visible = v > 0.001
    live.current.scale.set(1.6, Math.max(0.0001, info.len * v), 1.6)
    live.current.position.copy(info.A).addScaledVector(info.dir, (info.len * v) / 2)
  })

  return (
    <>
      <mesh ref={base} geometry={edgeGeo} material={baseMat} quaternion={info.quat} />
      <mesh ref={live} geometry={edgeGeo} material={liveMat} quaternion={info.quat} />
    </>
  )
}

function Pulses({ infos, story }) {
  const mesh = useRef()
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#c9f6ff' }), [])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    infos.forEach((info, e) => {
      const live = story[`live${e}`]
      for (let k = 0; k < PULSES_PER_EDGE; k++) {
        const i = e * PULSES_PER_EDGE + k
        const p = (t * 0.32 + k / PULSES_PER_EDGE + e * 0.17) % 1
        const visible = live >= 0.98 ? story.flow : 0
        dummy.position.copy(info.A).addScaledVector(info.dir, info.len * p)
        dummy.scale.setScalar(visible * (0.6 + 0.4 * Math.sin(p * Math.PI)))
        dummy.updateMatrix()
        mesh.current.setMatrixAt(i, dummy.matrix)
      }
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return <instancedMesh ref={mesh} args={[pulseGeo, mat, infos.length * PULSES_PER_EDGE]} frustumCulled={false} />
}

function Graph({ story, parallax, offsetX }) {
  const root = useRef()
  const pointer = useRef({ x: 0, y: 0 })
  const infos = useMemo(() => EDGES.map(edgeInfo), [])

  useEffect(() => {
    if (!parallax) return
    const onMove = e => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [parallax])

  useFrame(({ clock }) => {
    const g = root.current
    const idle = Math.sin(clock.elapsedTime * 0.25) * 0.05
    const ty = (parallax ? pointer.current.x * 0.12 : 0) + idle - 0.18 + story.focus * 0.05
    const tx = (parallax ? pointer.current.y * 0.06 : 0) + 0.12
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, ty, 0.04)
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, tx, 0.04)
  })

  return (
    <group ref={root} position={[offsetX, 0, 0]}>
      {infos.map((info, i) => <Edge key={i} info={info} index={i} story={story} />)}
      <Pulses infos={infos} story={story} />
      {NODES.map((n, i) => <Node key={n.id} node={n} index={i} story={story} />)}
      <gridHelper args={[14, 28, '#1d232b', '#151a20']} position={[0, -2.3, 0]} />
    </group>
  )
}

export default function SystemScene({ story, active = true, parallax = false, offsetX = 0, scale = 0.8 }) {
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 1.6]}
      camera={{ position: [0, 0.4, 7.4], fov: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      aria-hidden="true"
      role="presentation"
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[3, 5, 4]} intensity={1.1} />
      <group scale={scale}><Graph story={story} parallax={parallax} offsetX={offsetX} /></group>
    </Canvas>
  )
}
