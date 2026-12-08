import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { AdaptiveDpr, Environment, Html, Lightformer, OrbitControls, useGLTF } from '@react-three/drei'
import { Color, Mesh, MeshStandardMaterial, PerspectiveCamera } from 'three'
import SceneErrorBoundary from './SceneErrorBoundary'
import type { DirectionalLight, Group, Material, Object3D, PointLight } from 'three'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// FORM01_PHASE7_SMOOTH: fluid model dolly, responsive scrub, and original exploded animation.
const MODEL_URL = '/models/form-01-premium-v4.glb'

export type HeadphoneFinish = 'graphite' | 'titanium' | 'champagne'
type FinishRole = 'housing' | 'faceplate' | 'frame' | 'edge' | 'control'
type SceneQuality = 'high' | 'balanced' | 'low'

// Keep leather, acoustic fabric and stitching unchanged; only refinish the metalwork.
const FINISH_PALETTES: Record<HeadphoneFinish, Record<FinishRole, { color: string; roughness: number; metalness: number }>> = {
  graphite: {
    housing: { color: '#45484c', roughness: 0.32, metalness: 0.78 },
    faceplate: { color: '#272a2e', roughness: 0.28, metalness: 0.56 },
    frame: { color: '#83878c', roughness: 0.25, metalness: 0.88 },
    edge: { color: '#a17c60', roughness: 0.27, metalness: 0.85 },
    control: { color: '#b18a69', roughness: 0.27, metalness: 0.85 },
  },
  titanium: {
    housing: { color: '#a1a9ae', roughness: 0.29, metalness: 0.86 },
    faceplate: { color: '#667078', roughness: 0.31, metalness: 0.73 },
    frame: { color: '#c1c6ca', roughness: 0.25, metalness: 0.89 },
    edge: { color: '#b8c1c8', roughness: 0.24, metalness: 0.85 },
    control: { color: '#a9b5c0', roughness: 0.29, metalness: 0.82 },
  },
  champagne: {
    housing: { color: '#947964', roughness: 0.31, metalness: 0.77 },
    faceplate: { color: '#5d4c45', roughness: 0.31, metalness: 0.64 },
    frame: { color: '#b29b87', roughness: 0.26, metalness: 0.88 },
    edge: { color: '#d4af80', roughness: 0.26, metalness: 0.82 },
    control: { color: '#d1ac7b', roughness: 0.26, metalness: 0.84 },
  },
}

function metalRole(name: string): FinishRole | null {
  if (name.includes('Satin graphite anodized')) return 'housing'
  if (name.includes('Deep graphite ceramic')) return 'faceplate'
  if (name.includes('Dark aerospace titanium')) return 'frame'
  if (name.includes('Warm champagne anodized')) return 'edge'
  if (name.includes('Soft bronze control')) return 'control'
  return null
}

function chooseQuality(): SceneQuality {
  if (typeof window === 'undefined') return 'balanced'
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const cores = navigator.hardwareConcurrency ?? 8
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
  if (reduced || cores <= 4 || memory <= 3 || (coarse && window.innerWidth < 640)) return 'low'
  if (coarse || window.innerWidth < 1100 || cores <= 6 || memory <= 5) return 'balanced'
  return 'high'
}


// Staggered, reversible separation: the frame releases before the pads.
function partRelease(name: string, progress: number): number {
  const delay = name.startsWith('Headband') ? 0.02
    : name.startsWith('Hinge') ? 0.13
    : name.startsWith('Earcup') ? 0.24
    : name.startsWith('Cushion') ? 0.38 : 0.44
  const t = Math.min(1, Math.max(0, (progress - delay) / (1 - delay)))
  return t * t * (3 - 2 * t)
}

type ExplodablePart = {
  object: Object3D
  original: [number, number, number]
  offset: [number, number, number]
  originalRotation: [number, number, number]
  rotationOffset: number
}

type Shot = {
  x: number
  y: number
  z: number
  scale: number
  rotationY: number
  rotationX: number
  rotationZ: number
  fov: number
  explode: number
  warm: number
  cool: number
  keyX: number
  keyY: number
  keyZ: number
  keyIntensity: number
}

function explodeDirection(name: string): [number, number, number] {
  const side = /(?:\sL\s|\sL\s*\|)/.test(name) ? -1 : /(?:\sR\s|\sR\s*\|)/.test(name) ? 1 : 0
  if (name.startsWith('Headband')) return [0, 1.75, -0.25]
  if (name.startsWith('Hinge')) return [side * 0.62, 0.83, 0.10]
  if (name.startsWith('Earcup')) return [side * 1.08, -0.16, 0.28]
  if (name.startsWith('Cushion')) return [side * 1.25, -0.16, -1.30]
  if (name.startsWith('Detail')) return [side * 1.32, -0.16, 0.62]
  if (name.startsWith('Brand')) return [-1.16, -0.12, 0.58]
  return [0, 0, 0]
}

const DESKTOP_SHOTS: Shot[] = [
  // x/y/z staging is the virtual camera dolly: the product moves around a stable orbital camera.
  { x: 1.88, y: -0.14, z: 0, scale: 1.30, rotationY: -0.38, rotationX: 0.03, rotationZ: -0.025, fov: 35, explode: 0, warm: 3.0, cool: 0.6, keyX: 0, keyY: 3, keyZ: 4.1, keyIntensity: 9 },
  { x: 1.96, y: -0.41, z: 0.31, scale: 1.98, rotationY: -1.47, rotationX: 0.20, rotationZ: -0.1, fov: 34, explode: 0, warm: 4.1, cool: 0.28, keyX: -2, keyY: 3.8, keyZ: 2.8, keyIntensity: 12 },
  { x: -1.64, y: -0.25, z: -0.18, scale: 1.72, rotationY: -3.22, rotationX: -0.18, rotationZ: 0.045, fov: 35, explode: 0, warm: 0.28, cool: 4.1, keyX: 3, keyY: 1.8, keyZ: 4.7, keyIntensity: 6 },
  { x: 1.98, y: -0.48, z: 0.31, scale: 2.18, rotationY: -4.82, rotationX: 0.13, rotationZ: 0.07, fov: 33, explode: 0, warm: 4.7, cool: 0.32, keyX: -1.5, keyY: 4.2, keyZ: 2.6, keyIntensity: 14 },
  { x: 1.94, y: -0.27, z: -0.40, scale: 1.23, rotationY: -6.26, rotationX: 0.04, rotationZ: 0, fov: 36, explode: 0, warm: 1.2, cool: 1.8, keyX: 3, keyY: 2.8, keyZ: 4.0, keyIntensity: 7 },
  { x: 1.70, y: -0.22, z: -0.60, scale: 0.74, rotationY: -8.91, rotationX: -0.09, rotationZ: -0.03, fov: 38, explode: 1.55, warm: 3.35, cool: 2.45, keyX: 0, keyY: 5, keyZ: 3.4, keyIntensity: 12 },
  { x: 1.81, y: -0.17, z: 0.06, scale: 1.40, rotationY: -12.89, rotationX: 0.08, rotationZ: 0, fov: 34, explode: 0, warm: 3.35, cool: 0.65, keyX: -2, keyY: 3.8, keyZ: 4.1, keyIntensity: 10 },
]

const MOBILE_SHOTS: Shot[] = [
  { x: 0, y: 1.07, z: 0, scale: 0.74, rotationY: -0.38, rotationX: 0.02, rotationZ: 0, fov: 39, explode: 0, warm: 2.6, cool: 0.6, keyX: 0, keyY: 3, keyZ: 4.0, keyIntensity: 7 },
  { x: 0, y: 1.07, z: 0.10, scale: 1.02, rotationY: -1.37, rotationX: 0.16, rotationZ: -0.04, fov: 38, explode: 0, warm: 3.7, cool: 0.2, keyX: -2, keyY: 3.8, keyZ: 3.2, keyIntensity: 8 },
  { x: 0, y: 1.07, z: -0.08, scale: 0.84, rotationY: -3.22, rotationX: -0.16, rotationZ: 0.02, fov: 40, explode: 0, warm: 0.3, cool: 3.3, keyX: 3, keyY: 1.8, keyZ: 4.4, keyIntensity: 6 },
  { x: 0, y: 1.07, z: 0.12, scale: 1.09, rotationY: -4.85, rotationX: 0.11, rotationZ: 0.03, fov: 38, explode: 0, warm: 3.8, cool: 0.4, keyX: -1.5, keyY: 4.2, keyZ: 3.0, keyIntensity: 9 },
  { x: 0, y: 1.07, z: -0.08, scale: 0.69, rotationY: -6.26, rotationX: 0.04, rotationZ: 0, fov: 40, explode: 0, warm: 1.2, cool: 1.3, keyX: 3, keyY: 2.8, keyZ: 4.0, keyIntensity: 6 },
  { x: 0, y: 1.08, z: -0.2, scale: 0.43, rotationY: -8.91, rotationX: -0.08, rotationZ: 0, fov: 41, explode: 1.18, warm: 2.5, cool: 2.2, keyX: 0, keyY: 5, keyZ: 3.8, keyIntensity: 7 },
  { x: 0, y: 1.07, z: 0, scale: 0.75, rotationY: -12.89, rotationX: 0.05, rotationZ: 0, fov: 39, explode: 0, warm: 3.3, cool: 0.6, keyX: -2, keyY: 3.8, keyZ: 4.1, keyIntensity: 7 },
]


// iPad/tablet framing is intentionally separate from wide desktop cinematography.
// Portrait tablets use the upper stage for the product; landscape tablets keep
// the product opposite the editorial copy. The V4 model and materials are unchanged.
const TABLET_PORTRAIT_SHOTS: Shot[] = MOBILE_SHOTS.map((shot, index) => ({
  ...shot,
  x: index === 2 ? -0.14 : 0.04,
  y: 1.14,
  scale: shot.scale * 1.12,
  explode: shot.explode * 0.88,
  fov: shot.fov + 1,
}))

const TABLET_LANDSCAPE_SHOTS: Shot[] = DESKTOP_SHOTS.map((shot) => ({
  ...shot,
  x: shot.x * 0.68,
  y: shot.y * 0.68,
  z: shot.z * 0.7,
  scale: shot.scale * 0.72,
  explode: shot.explode * 0.82,
  fov: shot.fov + 2,
}))

const SMALL_MOBILE_SHOTS: Shot[] = MOBILE_SHOTS.map((shot) => ({
  ...shot,
  scale: shot.scale * 0.89,
  y: 1.05,
  explode: shot.explode * 0.87,
}))

function CinematicProduct({ finish, inspectionMode, zoom }: { finish: HeadphoneFinish; inspectionMode: boolean; zoom: number }) {
  const { scene } = useGLTF(MODEL_URL, false)
  const modelRef = useRef<Group>(null)
  const warmRef = useRef<DirectionalLight>(null)
  const coolRef = useRef<DirectionalLight>(null)
  const rimRef = useRef<DirectionalLight>(null)
  const keyRef = useRef<PointLight>(null)
  const invalidate = useThree((state) => state.invalidate)
  const getThreeState = useThree((state) => state.get)

  // Don't modify the GLTFLoader cache: these offsets are confined to this instance.
  const { modelScene, parts, finishMaterials } = useMemo(() => {
    const modelScene = scene.clone(true)
    const parts: ExplodablePart[] = []
    const owned = new Map<Material, Material>()
    const finishMaterials = new Map<FinishRole, MeshStandardMaterial[]>()
    const cloneMaterial = (source: Material): Material => {
      const cached = owned.get(source)
      if (cached) return cached
      const cloned = source.clone()
      owned.set(source, cloned)
      if (cloned instanceof MeshStandardMaterial) {
        const role = metalRole(cloned.name)
        if (role) finishMaterials.set(role, [...(finishMaterials.get(role) ?? []), cloned])
      }
      return cloned
    }
    modelScene.traverse((object) => {
      if (!(object instanceof Mesh)) return
      object.material = Array.isArray(object.material)
        ? object.material.map(cloneMaterial)
        : cloneMaterial(object.material)
      const offset = explodeDirection(object.name)
      if (offset.every((component) => component === 0)) return
      parts.push({
        object,
        original: [object.position.x, object.position.y, object.position.z],
        offset,
        originalRotation: [object.rotation.x, object.rotation.y, object.rotation.z],
        rotationOffset: object.name.startsWith('Cushion') ? (offset[0] < 0 ? -0.19 : 0.19) : object.name.startsWith('Earcup') ? (offset[0] < 0 ? 0.08 : -0.08) : 0,
      })
    })
    return { modelScene, parts, finishMaterials }
  }, [scene])

  // Animate only independent material clones; keep cached GLB textures untouched.
  useEffect(() => {
    const tweens: gsap.core.Tween[] = []
    for (const [role, materials] of finishMaterials) {
      const look = FINISH_PALETTES[finish][role]
      const targetColor = new Color(look.color)
      for (const material of materials) {
        gsap.killTweensOf(material.color)
        gsap.killTweensOf(material)
        tweens.push(gsap.to(material.color, {
          r: targetColor.r, g: targetColor.g, b: targetColor.b,
          duration: 0.78, ease: 'power2.inOut', onUpdate: invalidate,
        }))
        tweens.push(gsap.to(material, {
          roughness: look.roughness, metalness: look.metalness,
          duration: 0.78, ease: 'power2.inOut', onUpdate: invalidate,
        }))
      }
    }
    invalidate()
    return () => tweens.forEach((tween) => tween.kill())
  }, [finish, finishMaterials, invalidate])

  useEffect(() => {
    const root = modelRef.current
    const warm = warmRef.current
    const cool = coolRef.current
    const rim = rimRef.current
    const key = keyRef.current
    // Read the live R3F camera inside the effect, not as a hook-returned render snapshot.
    // This keeps GSAP camera-FOV animation while respecting React Hooks immutability.
    const camera = getThreeState().camera
    const story = document.getElementById('scroll-experience')
    if (!root || !warm || !cool || !rim || !key || !story) return

    // Dedicated inspection view: do not bind its camera to scrolling.
    if (inspectionMode) {
      root.position.set(0, -0.24, 0)
      root.rotation.set(0, -0.34, 0)
      root.scale.setScalar(1.08)
      if (camera instanceof PerspectiveCamera) { camera.fov = 37; camera.updateProjectionMatrix() }
      for (const part of parts) {
        part.object.position.set(...part.original)
        part.object.rotation.set(...part.originalRotation)
      }
      warm.intensity = 2.3
      cool.intensity = 0.95
      rim.intensity = 1.5
      key.intensity = 8
      invalidate()
      return
    }

    gsap.registerPlugin(ScrollTrigger)
    const effect = { explode: 0 }
    const paint = () => {
      const separation = Math.min(1, Math.max(0, effect.explode / 1.55))
      for (const part of parts) {
        const amount = effect.explode * partRelease(part.object.name, separation)
        part.object.position.set(
          part.original[0] + part.offset[0] * amount,
          part.original[1] + part.offset[1] * amount,
          part.original[2] + part.offset[2] * amount,
        )
        part.object.rotation.y = part.originalRotation[1] + part.rotationOffset * amount
      }
      if (camera instanceof PerspectiveCamera) camera.updateProjectionMatrix()
      invalidate()
    }
    const media = gsap.matchMedia()

    const mountTimeline = (shots: Shot[]) => {
      const first = shots[0]
      root.position.set(first.x, first.y, first.z)
      root.rotation.set(first.rotationX, first.rotationY, first.rotationZ)
      if (camera instanceof PerspectiveCamera) { camera.fov = first.fov; camera.updateProjectionMatrix() }
      root.scale.setScalar(first.scale)
      effect.explode = first.explode
      warm.intensity = first.warm
      cool.intensity = first.cool
      key.position.x = first.keyX
      key.position.y = first.keyY
      key.position.z = first.keyZ
      key.intensity = first.keyIntensity
      rim.position.set(-first.keyX * 0.48 + 2, first.keyY + 1.2, -4)
      rim.intensity = Math.min(2.7, 0.5 + first.cool * 0.35 + first.warm * 0.11)
      paint()

      const timeline = gsap.timeline({
        defaults: { ease: 'none' },
        onUpdate: paint,
        scrollTrigger: {
          trigger: story,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.34,
          invalidateOnRefresh: true,
        },
      })
      for (let index = 1; index < shots.length; index++) {
        const shot = shots[index]
        const at = index - 1
        // Continuous dolly and rotation: avoid the abrupt mid-shot overshoot.
        timeline.to(root.position, { x: shot.x, y: shot.y, z: shot.z, duration: 1, ease: 'power2.inOut' }, at)
        timeline.to(root.rotation, { x: shot.rotationX, y: shot.rotationY, z: shot.rotationZ, duration: 1, ease: 'power2.inOut' }, at)
        if (camera instanceof PerspectiveCamera) timeline.to(camera, { fov: shot.fov, duration: 1 }, at)
        timeline.to(root.scale, { x: shot.scale, y: shot.scale, z: shot.scale, duration: 1 }, at)
        timeline.to(effect, { explode: shot.explode, duration: 1 }, at)
        timeline.to(warm, { intensity: shot.warm, duration: 1 }, at)
        timeline.to(cool, { intensity: shot.cool, duration: 1 }, at)
        timeline.to(key.position, { x: shot.keyX, y: shot.keyY, z: shot.keyZ, duration: 1, ease: 'power2.inOut' }, at)
        timeline.to(key, { intensity: shot.keyIntensity, duration: 1 }, at)
        // Independent rim-light travel helps the brushed metal read as a sculpted object.
        timeline.to(rim.position, { x: -shot.keyX * 0.48 + 2, y: shot.keyY + 1.2,
          z: -4, duration: 1, ease: 'power2.inOut' }, at)
        timeline.to(rim, { intensity: Math.min(2.7, 0.5 + shot.cool * 0.35 + shot.warm * 0.11),
          duration: 1 }, at)
      }
      return () => {
        timeline.scrollTrigger?.kill()
        timeline.kill()
        effect.explode = 0
        paint()
      }
    }

    media.add('(min-width: 1200px) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => mountTimeline(DESKTOP_SHOTS))
    media.add('(min-width: 1536px) and (pointer: coarse) and (prefers-reduced-motion: no-preference)', () => mountTimeline(DESKTOP_SHOTS))
    media.add('(min-width: 1200px) and (max-width: 1535px) and (pointer: coarse) and (prefers-reduced-motion: no-preference)', () => mountTimeline(TABLET_LANDSCAPE_SHOTS))
    media.add('(min-width: 768px) and (max-width: 1199px) and (orientation: portrait) and (prefers-reduced-motion: no-preference)', () => mountTimeline(TABLET_PORTRAIT_SHOTS))
    media.add('(min-width: 768px) and (max-width: 1199px) and (orientation: landscape) and (prefers-reduced-motion: no-preference)', () => mountTimeline(TABLET_LANDSCAPE_SHOTS))
    media.add('(min-width: 391px) and (max-width: 767px) and (prefers-reduced-motion: no-preference)', () => mountTimeline(MOBILE_SHOTS))
    media.add('(max-width: 390px) and (prefers-reduced-motion: no-preference)', () => mountTimeline(SMALL_MOBILE_SHOTS))
    media.add('(prefers-reduced-motion: reduce)', () => {
      const width = window.innerWidth
      const portrait = window.matchMedia('(orientation: portrait)').matches
      const first = width <= 390 ? SMALL_MOBILE_SHOTS[0] : width < 768 ? MOBILE_SHOTS[0] : width < 1200 ? (portrait ? TABLET_PORTRAIT_SHOTS[0] : TABLET_LANDSCAPE_SHOTS[0]) : (window.matchMedia('(pointer: coarse)').matches && width < 1536 ? TABLET_LANDSCAPE_SHOTS[0] : DESKTOP_SHOTS[0])
      root.position.set(first.x, first.y, first.z)
      root.rotation.set(first.rotationX, first.rotationY, first.rotationZ)
      if (camera instanceof PerspectiveCamera) { camera.fov = first.fov; camera.updateProjectionMatrix() }
      root.scale.setScalar(first.scale)
      effect.explode = 0
      key.position.x = first.keyX
      key.position.y = first.keyY
      key.position.z = first.keyZ
      key.intensity = first.keyIntensity
      warm.intensity = first.warm
      cool.intensity = first.cool
      rim.position.set(-first.keyX * 0.48 + 2, first.keyY + 1.2, -4)
      rim.intensity = Math.min(2.7, 0.5 + first.cool * 0.35 + first.warm * 0.11)
      paint()
    })
    ScrollTrigger.refresh()
    return () => {
      media.revert()
      effect.explode = 0
      paint()
    }
  }, [getThreeState, invalidate, parts, inspectionMode])

  return (
    <>
      {/* Inspector slider changes model scale declaratively; no camera mutation. */}
      <group scale={inspectionMode ? 0.82 + zoom * 0.18 : 1}>
        <group ref={modelRef}>
          <primitive object={modelScene} />
        </group>
      </group>
      <ambientLight intensity={0.7} />
      <directionalLight ref={warmRef} position={[-4, 4, 5]} intensity={2.1} color="#ffc59a" />
      <directionalLight ref={coolRef} position={[4, -1, -3]} intensity={1} color="#9bc7ff" />
      <directionalLight ref={rimRef} position={[2, 5, -4]} intensity={0.85} color="#e3d5c3" />
      <pointLight ref={keyRef} position={[0, 3, 3]} intensity={9} distance={13} color="#ffffff" />
    </>
  )
}

function CinematicEnvironment({ quality }: { quality: SceneQuality }) {
  return (
    <Environment
      frames={1}
      resolution={quality === 'high' ? 256 : quality === 'balanced' ? 128 : 64}
      environmentIntensity={quality === 'low' ? 0.82 : 0.92}
    >
      <Lightformer form="rect" position={[-4, 3, 4]} rotation={[0, -0.6, 0]} scale={[4, 7]} intensity={3.2} color="#ffffff" />
      <Lightformer form="rect" position={[5, 1, 2]} rotation={[0, 0.55, 0]} scale={[2, 6]} intensity={2.6} color="#ffd0a5" />
      {quality !== 'low' && (
        <Lightformer form="rect" position={[0, 5, -1]} rotation={[Math.PI / 2, 0, 0]} scale={[8, 3]} intensity={1.8} color="#ffffff" />
      )}
    </Environment>
  )
}

function ResponsiveOrbitControls({ inspectionMode }: { inspectionMode: boolean }) {
  const regress = useThree((state) => state.performance.regress)
  const [mouseInput, setMouseInput] = useState(() => !window.matchMedia('(pointer: coarse)').matches)
  useEffect(() => {
    const pointer = window.matchMedia('(pointer: coarse)')
    const update = () => setMouseInput(!pointer.matches)
    pointer.addEventListener('change', update)
    return () => pointer.removeEventListener('change', update)
  }, [])
  return (
    <OrbitControls
      enabled={inspectionMode || mouseInput}
      enablePan={false}
      enableZoom={inspectionMode}
      minDistance={3.4}
      maxDistance={9.8}
      enableDamping
      dampingFactor={0.075}
      rotateSpeed={0.6}
      minPolarAngle={0.38}
      maxPolarAngle={2.75}
      onChange={regress}
    />
  )
}


export default function HeadphoneScene({ finish, inspectionMode = false, zoom = 1 }: {
  finish: HeadphoneFinish
  inspectionMode?: boolean
  zoom?: number
}) {
  const [quality, setQuality] = useState<SceneQuality>(chooseQuality)
  useEffect(() => {
    const onChange = () => setQuality(chooseQuality())
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    window.addEventListener('resize', onChange, { passive: true })
    media.addEventListener('change', onChange)
    return () => {
      window.removeEventListener('resize', onChange)
      media.removeEventListener('change', onChange)
    }
  }, [])
  return (
    <div className="h-full w-full" role="region" aria-label={inspectionMode ? "360-degree headphone inspector; drag to rotate and use the wheel or pinch to zoom" : "Scroll-directed 3D FORM/01 headphones"}>
      <SceneErrorBoundary>
      <Canvas
        camera={{ position: [0, 0, 8], fov: 36, near: 0.1, far: 100 }}
        frameloop="demand"
        dpr={quality === 'high' ? [1, 1.7] : quality === 'balanced' ? [1, 1.3] : [1, 1]}
        performance={{ min: quality === 'low' ? 0.9 : 0.65, debounce: 300 }}
        gl={{ alpha: true, antialias: quality !== 'low', powerPreference: 'high-performance' }}
        style={{ touchAction: inspectionMode ? 'none' : 'pan-y' }}
        fallback={<p className="p-4 text-sm text-white/60">3D preview is unavailable on this device.</p>}
      >
        <Suspense fallback={<Html center><span style={{ color: '#f4e9dc', fontSize: 11, whiteSpace: 'nowrap', letterSpacing: 2 }}>LOADING FORM/01</span></Html>}>
          <CinematicProduct finish={finish} inspectionMode={inspectionMode} zoom={zoom} />
          <CinematicEnvironment quality={quality} />
        </Suspense>
        <AdaptiveDpr />
        <ResponsiveOrbitControls inspectionMode={inspectionMode} />
      </Canvas>
      </SceneErrorBoundary>
    </div>
  )
}

useGLTF.preload(MODEL_URL)
