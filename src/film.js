import gsap from 'gsap'
import { $, el, clamp, calm, mix, set, store, on, goTo, stretch, vary, hasGL, isSmall, isLow } from './util.js'
import { FILMS, byId, runtime } from './data.js'
import { stage, viewH } from './scroll.js'
import { glide } from './main.js'

const ORDER = ['spider', 'gajah', 'baymax', 'satay', 'monkey', 'cat', 'cantiq', 'xatra', 'carbon', 'dark', 'jessy', 'sword']

export function initFilm ({ onWorld }) {
  const root = $('#film'); const stick = $('.stick', root); const canvas = $('canvas', root); const list = $('.film-list', root)
  const films = ORDER.map(byId); films.forEach(f => { f.wall = mix(f.screen, '#ffffff', 0.5) })
  const name = $('.film-name', root); const line = $('.film-line', root); const cap = $('.film-cap', root); const btn = $('.film-pick', root)
  let rw = root.clientWidth; addEventListener('resize', () => { rw = root.clientWidth })
  let C = null; let at = -1; let last = { p: 0, enter: 0, on: false }; const N = films.length - 1

  films.forEach((f, i) => {
    const li = el('li', '', `<button type="button"><img src="./img/poster/${f.id}.webp" alt="" loading="lazy" width="395" height="520"><span><b>${f.title}.</b> ${f.line}</span></button>`)
    li.firstChild.addEventListener('click', () => { if (C && i !== at) go(i); else choose(i) }); li.firstChild.addEventListener('focus', () => { if (C && li.firstChild.matches(':focus-visible')) go(i) }); list.append(li)
  })
  if (!hasGL) root.classList.add('no-gl'); else list.classList.add('sr')

  const go = i => { glide(S.top + S.len * i / N + 2, { duration: 1.1 }) }
  function choose (i) {
    const f = films[i]; set({ film: f.id }); C?.stamp(i); label()
    setTimeout(() => goTo('#time'), calm ? 0 : 760)
  }
  const label = () => { const f = films[Math.max(0, at)]; btn.textContent = store.film === f.id ? 'It is on your ticket' : 'This one, please' }
  function caption (i) {
    if (i === at) return
    const first = at < 0; at = i; const f = films[i]
    const w = Math.min(rw * (isSmall() ? 0.88 : 0.34), 520); const most = isSmall() ? 34 : isLow() ? 28 : 46
    const fill = () => { name.textContent = f.title; const q = stretch(f.title, w, most, 880); vary(name, Math.min(q.wdth, 132), 880); name.style.fontSize = Math.min(q.size, most) + 'px'; line.innerHTML = `${f.line} <span>${runtime(f.mins)}, ${f.note}</span>`; label() }
    if (first || calm) return fill()
    gsap.timeline().to([name, line], { yPercent: -40, autoAlpha: 0, duration: 0.14, ease: 'power2.in' }).add(fill).fromTo([name, line], { yPercent: 50, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.42, ease: 'expo.out', stagger: 0.05 })
    onWorld(f)
  }
  const lip = $('.lip path', root); const words = [$('h2', root), cap.firstElementChild]; let was = ''
  const paint = (a, b, t) => { const w = mix(a.wall, b.wall, t); if (w === was) return; was = w; stick.style.backgroundColor = w; lip.style.fill = w; const d = mix(a.room, b.room, t); for (const n of words) n.style.color = d }
  paint(films[0], films[0], 0)

  btn.addEventListener('click', () => choose(at))
  on(() => label())

  // drag the row sideways, or use the arrow keys
  let d = null
  stick.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !e.target.closest('button,a')) { d = { x: e.clientX, y: scrollY }; stick.classList.add('is-drag') } })
  addEventListener('pointermove', e => { if (d) glide(clamp(d.y - (e.clientX - d.x) * 1.5, S.top, S.top + S.len), { duration: 0.5 }) })
  addEventListener('pointerup', () => { d = null; stick.classList.remove('is-drag') })
  root.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); go(clamp(at + k, 0, N)) } })

  const S = stage(root, (p, enter, cover) => {
    last = { p, enter, on: enter > 0 && cover < 1 }
    if (C) { C.f = p * N; C.enter = Math.max(enter, p > 0 ? 1 : 0); C.st.on = last.on }
    cap.style.opacity = clamp((enter - 0.72) * 4, 0, 1)
  })
  async function load () {
    if (C || !hasGL) return
    const { makeCorridor } = await import('./corridor.js')
    const title = $('h2', root)
    C = makeCorridor(canvas, films, {
      edges: () => [title.offsetTop + title.offsetHeight, cap.offsetTop],
      onFocus: (i, bg, a, b, t) => { paint(films[a], films[b], t); if (i >= 0) caption(i) },
      onHover: i => { stick.style.cursor = i >= 0 ? 'pointer' : '' },
      onPress: i => { if (i === at) choose(i); else go(i) }
    })
    C.f = last.p * N; C.enter = last.enter; await C.st.warm(); C.st.on = last.on; canvas.classList.add('is-on')
  }
  caption(0)
  return { load, get c () { return C } }
}
