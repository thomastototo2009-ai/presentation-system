import * as T from '/three/three.module.js'
import { initial } from './controls.js'

export function view(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const scene = new T.Scene()
  scene.background = new T.Color(0x08111d)
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 50)
  camera.position.z = 10
  const mesh = new T.Mesh(
    new T.TorusKnotGeometry(0.58, 0.19, 180, 24),
    new T.MeshStandardMaterial({ roughness: 0.4, metalness: 0.2 }),
  )
  const key = new T.DirectionalLight(0xffffff, 3)
  key.position.set(3, 5, 4)
  scene.add(mesh, key, new T.HemisphereLight(0xedffff, 0x7197ca, 1.6))
  let state = initial
  function render(next) {
    state = next
    const { x, y, yaw, pitch, scale, stage } = next
    mesh.rotation.set(pitch + 0.3, yaw + 0.4, stage * 0.32)
    mesh.material.color.setHSL((0.48 + stage * 0.073) % 1, 0.72, 0.58)
    mesh.scale.setScalar(0.68 * scale)
    mesh.position.set(x * camera.right, y * camera.bottom, 0)
    document.querySelector('#number').textContent = String(stage).padStart(2, '0')
    renderer.render(scene, camera)
  }
  new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.right = Math.max(1, w / h)
    camera.left = -camera.right
    camera.top = Math.max(1, h / w)
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    render(state)
  }).observe(canvas)
  return render
}
