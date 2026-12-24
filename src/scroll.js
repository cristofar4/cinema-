import gsap from 'gsap'
import { clamp } from './util.js'

// Every section is a pinned stage: it slides over the last one, plays, then gets covered.
// height of a section = 1 screen (itself) + its length + 1 screen (being covered)
const list = []
let vh = 1; let y = -1; let max = 1
export const stages = list
export const swell = (lip, t) => { if (lip) lip.style.transform = `scaleY(${(0.3 + 0.7 * clamp(t * 6, 0, 1)).toFixed(3)})` }
export function stage (el, fn) { const s = { el, fn, id: el.id, top: 0, len: 0, lip: el.querySelector('.lip') }; list.push(s); return s }
export function measure () {
  vh = document.querySelector('.stick').offsetHeight
  for (const s of list) { s.top = s.el.offsetTop; s.len = Math.max(0, s.el.offsetHeight - 2 * vh) }
  max = document.documentElement.scrollHeight - innerHeight; y = -1
}
export const total = () => clamp(scrollY / Math.max(1, max), 0, 1)
export const viewH = () => vh
let onTick
export function start (cb) {
  onTick = cb; measure()
  new ResizeObserver(measure).observe(document.body); addEventListener('resize', measure)
  gsap.ticker.add(() => {
    if (scrollY === y) return
    y = scrollY
    let here = null
    for (const s of list) {
      const enter = clamp((y - s.top + vh) / vh, 0, 1); const cover = clamp((y - s.top - s.len) / vh, 0, 1); const p = s.len ? clamp((y - s.top) / s.len, 0, 1) : +(y >= s.top)
      if (enter > 0.52) here = s.id
      const k = `${enter}|${p}|${cover}`; if (k !== s.k) { s.k = k; swell(s.lip, enter); s.fn(p, enter, cover) }
    }
    onTick(here, y)
  })
}
