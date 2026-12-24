import gsap from 'gsap'
import { clamp } from './util.js'

// Every section is a pinned stage: it slides over the last one, plays, then gets covered.
// height of a section = 1 screen (itself) + its length + 1 screen (being covered)
const list = []
let vh = 1; let y = -1; let max = 1
// asking the window for its scroll position in the middle of a frame forces a layout, so it is kept here
let at = scrollY
addEventListener('scroll', () => { at = scrollY }, { passive: true })
export const sy = () => at
export const moved = v => { at = v }
export const stages = list
export const swell = (lip, t) => { if (lip) lip.style.transform = `scaleY(${(0.3 + 0.7 * clamp(t * 6, 0, 1)).toFixed(3)})` }
export function veil (box) { const v = document.createElement('i'); v.className = 'veil'; box.append(v); return v }
export function stage (el, fn, shade = 0.6) { const s = { el, fn, id: el.id, top: 0, len: 0, lip: el.querySelector('.lip'), veil: shade && veil(el.querySelector('.stick')) }; list.push(s); s.shade = shade; return s }
export function measure () {
  vh = document.querySelector('.stick').offsetHeight
  for (const s of list) { s.top = s.el.offsetTop; s.len = Math.max(0, s.el.offsetHeight - 2 * vh) }
  max = document.documentElement.scrollHeight - innerHeight; y = -1
}
export const total = () => clamp(at / Math.max(1, max), 0, 1)
export const viewH = () => vh
let onTick
export function start (cb) {
  onTick = cb; measure()
  new ResizeObserver(measure).observe(document.body); addEventListener('resize', measure)
  gsap.ticker.add(() => {
    if (at === y) return
    y = at
    let here = null
    for (const s of list) {
      const enter = clamp((y - s.top + vh) / vh, 0, 1); const cover = clamp((y - s.top - s.len) / vh, 0, 1); const p = s.len ? clamp((y - s.top) / s.len, 0, 1) : +(y >= s.top)
      if (enter > 0.52) here = s.id
      const k = `${enter}|${p}|${cover}`; if (k !== s.k) { s.k = k; swell(s.lip, enter); if (s.veil) s.veil.style.opacity = (cover * s.shade).toFixed(3); s.fn(p, enter, cover) }
    }
    onTick(here, y)
  })
}
