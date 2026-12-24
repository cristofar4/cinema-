import gsap from 'gsap'
import Lenis from 'lenis'
import { $, $$, calm, touch, store, set, on, gauge, lazy } from './util.js'
import { FILMS, STARS, TIMES, byId } from './data.js'
import { start, stage, stages, total, measure, sy, moved, viewH } from './scroll.js'
import { initTicket } from './ticket.js'
import { initHero } from './hero.js'
import { initFilm } from './film.js'
import { initTime } from './time.js'
import { initSeat } from './seat.js'
import { initFinale } from './finale.js'
import { initCredits } from './credits.js'

gsap.ticker.lagSmoothing(500, 33)
history.scrollRestoration = 'auto'

const root = document.documentElement
// the ticket and the buttons take the colours of a film at once, the rest of the page when it comes to rest
const paper = $$('#nav, .pick, .film-pick')
const dress = lazy(() => { const f = byId(store.world); for (const k of ['screen', 'room', 'stock', 'ink']) root.style.setProperty('--' + k, f[k]) }, 420)
function world (f) {
  if (store.world === f.id) return
  store.world = f.id; dress.ask()
  for (const n of paper) { n.style.setProperty('--stock', f.stock); n.style.setProperty('--ink', f.ink) }
}
world(FILMS[0])

// ---- scrolling ----------------------------------------------------------
let lenis
if (!touch && !calm) { lenis = new Lenis({ lerp: 0.115 }); lenis.on('scroll', l => moved(l.scroll)); gsap.ticker.add(t => lenis.raf(t * 1000)) }
export function glide (t, o = {}) {
  const s = typeof t !== 'number' && stages.find(q => q.el === t)
  const y = typeof t === 'number' ? t : s ? (s.id === 'tonight' ? 0 : s.top + s.len * (parseFloat(t.dataset.land) || 0) + 2) : t.getBoundingClientRect().top + scrollY
  if (lenis) lenis.scrollTo(y, { duration: o.duration || gsap.utils.clamp(1.3, 2.6, Math.abs(y - scrollY) / innerHeight * 0.75), easing: x => 1 - (1 - x) ** 4, force: true })
  else scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' })
}
addEventListener('hush:go', e => glide(e.detail))
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented) return
  const t = $(a.getAttribute('href')); if (!t) return
  e.preventDefault(); glide(t); if (a.classList.contains('skip')) { t.tabIndex = -1; t.focus({ preventScroll: true }) }
})

// with the keyboard, the stage follows the focus
document.addEventListener('focusin', e => {
  const s = stages.find(q => q.el.contains(e.target)); if (!s || !e.target.matches(':focus-visible') || e.target.closest('.film-list.sr')) return
  const from = s.top + s.len * Math.max(0, (parseFloat(s.el.dataset.land) || 0) - 0.08) - 2; if (scrollY < from || scrollY > s.top + s.len + 4) glide(s.el)
})

document.fonts.load('900 40px Anybody').then(() => document.fonts.ready).then(() => {
  gauge([...FILMS.flatMap(f => [[f.title, 900], [f.title, 880], [f.title, 760]]), ...STARS.flatMap(f => f.lines.map(l => [l, 900])), ...TIMES.map(t => [t.id, 900])])
  const ticket = initTicket()
  const soft = f => { if (!store.film) world(f) }          // until something is chosen, the ticket takes the colour of whatever you look at
  let hero
  stage($('#tonight'), (p, enter, cover) => { hero.cover(cover); hero.visible(cover < 0.6) }, 0)
  hero = initHero({ ticket, onWorld: f => { if (sy() < viewH() * 0.6) soft(f) } })
  const film = initFilm({ onWorld: f => { if (sy() > viewH() * 0.6) { soft(f); time.film(f); seat.film(f); finale.film(f) } } })
  const time = initTime({})
  const seat = initSeat()
  const finale = initFinale({ ticket }); initCredits()
  on(p => { if (p.film) world(byId(p.film)) })

  let zone = null
  start((here) => {
    ticket.progress(total())
    if (here !== zone) { zone = here; dress.now(); ticket.activate(['film', 'time', 'seat'].includes(here) ? here : null); if (here === 'tonight') soft(hero.current()) }
  })
  const deep = scrollY > innerHeight * 0.5
  hero.start(deep)
  setTimeout(() => ticket.feed(), deep || calm ? 0 : 1450)
  // the 3D rooms load once the first film is up
  const quiet = () => new Promise(ok => { if (window.requestIdleCallback) requestIdleCallback(ok, { timeout: 900 }); else setTimeout(ok, 160) })
  setTimeout(async () => { for (const s of [film, time, seat, finale]) { await s.load(); await quiet() } }, deep ? 0 : 2600)
  window.hush = { store, set, ticket, hero, film, time, seat, finale, glide, stages, measure }
})
