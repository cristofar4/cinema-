import { WebGLRenderer, PerspectiveCamera, Scene, SRGBColorSpace, NoToneMapping } from 'three'
import gsap from 'gsap'
import { clamp, touch } from './util.js'

/** One canvas, one scene, drawn only while it is on the page and something moved. */
export function makeStage (canvas, { fov = 32, near = 0.1, far = 60, alpha = true, dpr = touch ? 1.75 : 2, frame, resize, shadows = false }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' })
  renderer.outputColorSpace = SRGBColorSpace; renderer.toneMapping = NoToneMapping
  renderer.shadowMap.enabled = shadows
  const scene = new Scene(); const camera = new PerspectiveCamera(fov, 1, near, far)
  const st = { renderer, scene, camera, w: 0, h: 0, on: false, dirty: true, lost: false }
  st.size = () => {
    const b = canvas.parentElement; const w = b.clientWidth; const h = b.clientHeight; if (!w || !h) return
    st.w = w; st.h = h; renderer.setPixelRatio(clamp(devicePixelRatio, 1, dpr)); renderer.setSize(w, h, false)
    camera.aspect = w / h; resize?.(st); camera.updateProjectionMatrix(); st.dirty = true
  }
  const tick = (t, dt) => { if (!st.on || st.lost) return; frame?.(st, t, Math.min(dt, 50) / 1000); if (st.dirty) { st.dirty = false; renderer.render(scene, camera) } }
  st.begin = () => { st.size(); new ResizeObserver(st.size).observe(canvas.parentElement); gsap.ticker.add(tick) }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); st.lost = true }); canvas.addEventListener('webglcontextrestored', () => { st.lost = false; st.dirty = true })
  return st
}
export const hasGL = (() => { try { const c = document.createElement('canvas'); return !!c.getContext('webgl2') } catch { return false } })()
