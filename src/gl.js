import { WebGLRenderer, PerspectiveCamera, Scene, SRGBColorSpace, NoToneMapping, Texture } from 'three'
import gsap from 'gsap'
import { clamp, touch } from './util.js'

/** A picture, fetched and decoded away from the main thread. Where that is not possible, a plain image. */
export async function picture (src, width = 0) {
  try {
    const r = await fetch(src); if (!r.ok) throw new Error(r.status)
    return await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', ...(width && { resizeWidth: width, resizeQuality: 'high' }) })
  } catch { return new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src }) }
}
/** Decoded pictures cannot be flipped on upload, so these are upside down on purpose: v runs from top to bottom. */
export function sheet (img, aniso = 8) { const t = new Texture(img); t.flipY = false; t.colorSpace = SRGBColorSpace; t.anisotropy = aniso; t.needsUpdate = true; return t }

/** One canvas, one scene, drawn only while it is on the page and something moved. */
export function makeStage (canvas, { fov = 32, near = 0.1, far = 60, alpha = true, dpr = touch ? 1.75 : 2, frame, resize, shadows = false }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' })
  renderer.outputColorSpace = SRGBColorSpace; renderer.toneMapping = NoToneMapping
  renderer.shadowMap.enabled = shadows; renderer.debug.checkShaderErrors = import.meta.env.DEV
  const scene = new Scene(); const camera = new PerspectiveCamera(fov, 1, near, far)
  const st = { renderer, scene, camera, w: 0, h: 0, on: false, dirty: true, lost: false }
  st.size = () => {
    const b = canvas.parentElement; const w = b.clientWidth; const h = b.clientHeight; if (!w || !h) return
    st.w = w; st.h = h; renderer.setPixelRatio(clamp(devicePixelRatio, 1, dpr)); renderer.setSize(w, h, false)
    camera.aspect = w / h; resize?.(st); camera.updateProjectionMatrix(); st.dirty = true
  }
  const tick = (t, dt) => { if (!st.on || st.lost) return; frame?.(st, t, Math.min(dt, 50) / 1000); if (st.dirty) { st.dirty = false; renderer.render(scene, camera) } }
  st.begin = () => { st.size(); new ResizeObserver(st.size).observe(canvas.parentElement); gsap.ticker.add(tick) }
  // compile and upload while nobody is looking, not on the first frame that is seen
  st.warm = async () => { try { await renderer.compileAsync(scene, camera) } catch {} if (!st.on && !st.lost && st.w) { frame?.(st, 0, 0); renderer.render(scene, camera) } }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); st.lost = true; st.gone?.() }); canvas.addEventListener('webglcontextrestored', () => { st.lost = false; st.dirty = true; st.back?.() })
  return st
}
