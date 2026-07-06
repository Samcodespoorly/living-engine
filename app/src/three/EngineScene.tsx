import { Suspense, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, useGLTF, Center } from '@react-three/drei'
import * as THREE from 'three'
import { pistonPosition, ENGINE } from '@living-engine/engine-core'
import { useStore } from '../store'

const REAL_LENGTH_M = 0.72
const VIEW_SIZE = 0.6

// Geometry is baked at assembled positions with identity node transforms, so
// every rotation must be re-pivoted: x' = R(x - c) + c  →  quat = R,
// position = c - Rc (+ any translation).
interface Rig {
  fitScale: number
  unitsPerMeter: number
  crankAxis: THREE.Vector3
  boreDir: THREE.Vector3
  centers: Map<string, THREE.Vector3>
  rodSmallEnd: THREE.Vector3
}

function longestAxis(box: THREE.Box3): THREE.Vector3 {
  const size = new THREE.Vector3()
  box.getSize(size)
  if (size.x >= size.y && size.x >= size.z) return new THREE.Vector3(1, 0, 0)
  if (size.y >= size.z) return new THREE.Vector3(0, 1, 0)
  return new THREE.Vector3(0, 0, 1)
}

function buildRig(scene: THREE.Object3D): Rig {
  const centers = new Map<string, THREE.Vector3>()
  const boxes = new Map<string, THREE.Box3>()
  for (const name of ['Block', 'Crankshaft', 'Piston', 'ConRod', 'IntakeCam', 'ExhaustCam']) {
    const node = scene.getObjectByName(name)
    if (!node) continue
    const box = new THREE.Box3().setFromObject(node)
    boxes.set(name, box)
    centers.set(name, box.getCenter(new THREE.Vector3()))
  }
  const whole = new THREE.Box3().setFromObject(scene)
  const size = whole.getSize(new THREE.Vector3())
  const maxDim = Math.max(size.x, size.y, size.z)

  const crankBox = boxes.get('Crankshaft')!
  const crankAxis = longestAxis(crankBox)
  const boreDir = centers.get('Crankshaft')!.clone().sub(centers.get('Piston')!).normalize()

  const rodBox = boxes.get('ConRod')
  const rodSmallEnd = rodBox
    ? centers
        .get('ConRod')!
        .clone()
        .addScaledVector(boreDir, -rodBox.getSize(new THREE.Vector3()).length() / 2)
    : new THREE.Vector3()

  return {
    fitScale: VIEW_SIZE / maxDim,
    unitsPerMeter: maxDim / REAL_LENGTH_M,
    crankAxis,
    boreDir,
    centers,
    rodSmallEnd,
  }
}

function pivotRotate(node: THREE.Object3D, R: THREE.Quaternion, c: THREE.Vector3, offset?: THREE.Vector3) {
  node.quaternion.copy(R)
  node.position.copy(c).sub(c.clone().applyQuaternion(R))
  if (offset) node.position.add(offset)
}

function EngineModel() {
  const { scene } = useGLTF('/models/engine-2jz.glb')
  const theta = useRef(0)
  const fire = useRef<THREE.PointLight>(null)
  const rig = useMemo(() => buildRig(scene), [scene])
  const R = useMemo(() => new THREE.Quaternion(), [])
  const offset = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, dt) => {
    const { snapshot, slowMo } = useStore.getState()
    if (!snapshot) return
    const omega = (snapshot.rpm * 2 * Math.PI) / 60 / slowMo
    theta.current += omega * Math.min(dt, 0.05)
    const th = theta.current

    const crank = scene.getObjectByName('Crankshaft')
    const piston = scene.getObjectByName('Piston')
    const rod = scene.getObjectByName('ConRod')
    const intake = scene.getObjectByName('IntakeCam')
    const exhaust = scene.getObjectByName('ExhaustCam')

    if (crank) {
      R.setFromAxisAngle(rig.crankAxis, th)
      pivotRotate(crank, R, rig.centers.get('Crankshaft')!)
    }
    if (piston) {
      piston.position.copy(rig.boreDir).multiplyScalar(pistonPosition(th) * rig.unitsPerMeter)
    }
    if (rod) {
      const r = ENGINE.stroke / 2
      const phi = Math.asin((r * Math.sin(th)) / ENGINE.rod)
      R.setFromAxisAngle(rig.crankAxis, -phi)
      offset.copy(rig.boreDir).multiplyScalar(pistonPosition(th) * rig.unitsPerMeter)
      pivotRotate(rod, R, rig.rodSmallEnd, offset)
    }
    if (intake) {
      R.setFromAxisAngle(rig.crankAxis, th / 2)
      pivotRotate(intake, R, rig.centers.get('IntakeCam')!)
    }
    if (exhaust) {
      R.setFromAxisAngle(rig.crankAxis, th / 2)
      pivotRotate(exhaust, R, rig.centers.get('ExhaustCam')!)
    }

    if (fire.current) {
      // one ignition event per 120° of crank on an I6 — pulse decays over 60°
      const cyclePos = ((th * 180) / Math.PI) % 120
      const pulse = Math.exp(-cyclePos / 18)
      fire.current.intensity = 2 + pulse * 60 * snapshot.throttle * Math.min(1, snapshot.rpm / 3000)
    }
  })

  return (
    <Center>
      <group scale={rig.fitScale}>
        <primitive object={scene} />
      </group>
      <pointLight ref={fire} color="#ff7b39" position={[0, 0.12, 0]} distance={1.2} decay={2} />
    </Center>
  )
}

export function EngineScene() {
  return (
    <Canvas camera={{ position: [0.55, 0.35, 0.7], fov: 40, near: 0.01 }} dpr={[1, 2]}>
      <color attach="background" args={['#0d1117']} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[2, 3, 2]} intensity={2.2} />
      <directionalLight position={[-2, 1, -1]} intensity={0.6} color="#3f8fd2" />
      <Suspense fallback={null}>
        <EngineModel />
      </Suspense>
      <OrbitControls enableDamping makeDefault />
    </Canvas>
  )
}

useGLTF.preload('/models/engine-2jz.glb')
