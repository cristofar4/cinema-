import gsap from 'gsap'
export const $ = (s, c = document) => c.querySelector(s)
export const $$ = (s, c = document) => [...c.querySelectorAll(s)]
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = t => t * t * (3 - 2 * t)
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
export const touch = matchMedia('(hover: none)').matches
// Tall and narrow gets the phone layout. Anything wide gets the big one, even a phone on its side.
const narrow = matchMedia('(max-width: 859px) and (max-aspect-ratio: 5/4), (max-aspect-ratio: 9/10)')
export const isSmall = () => narrow.matches
export const isLow = () => !narrow.matches && innerHeight < 520
export const hasGL = (() => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } })()
export const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n }
export const asset = p => new URL(p, document.baseURI).href

// One small store. Everything listens to it, nobody owns it.
const subs = new Set()
export const store = { film: null, time: null, seat: null, world: null }
export const on = fn => (subs.add(fn), () => subs.delete(fn))
export function set (patch, why = '') { Object.assign(store, patch); subs.forEach(f => f(patch, why)) }

// The page has one typeface with a width axis, so any title can be stretched
// to any measure, like a picture through a CinemaScope lens.
const STOPS = [50, 75, 100, 125, 150]
const cache = new Map()
let ruler
function widths (text, wght) {
  const k = text + wght
  if (cache.has(k)) return cache.get(k)
  if (!ruler) { ruler = el('span', 'ruler'); ruler.setAttribute('aria-hidden', 'true'); document.body.append(ruler) }
  ruler.textContent = text
  const w = STOPS.map(s => { ruler.style.fontVariationSettings = `"wdth" ${s}, "wght" ${wght}`; return ruler.getBoundingClientRect().width / 200 })
  cache.set(k, w)
  return w
}
/** Find the width-axis value that makes `text` exactly `target` px wide near font size `size`. */
export function stretch (text, target, size, wght = 900) {
  const w = widths(text, wght)
  size = clamp(size, target / w[4], target / w[0])
  const need = target / size
  let i = 0; while (i < 3 && w[i + 1] < need) i++
  const t = clamp((need - w[i]) / (w[i + 1] - w[i]), 0, 1)
  return { size, wdth: lerp(STOPS[i], STOPS[i + 1], t) }
}
export const vary = (n, wdth, wght = 900) => { n.style.fontVariationSettings = `"wdth" ${wdth.toFixed(2)}, "wght" ${wght}` }

/** Mix two hex colours. */
export const mix = (a, b, t) => gsap.utils.interpolate(a, b, t)
export function goTo (id) { const t = typeof id === 'string' ? $(id) : id; if (t) window.dispatchEvent(new CustomEvent('hush:go', { detail: t })) }
