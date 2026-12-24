import gsap from 'gsap'
import { $, $$, el, clamp, calm, store, set, on, goTo, stretch, vary, hasGL, isSmall, isLow, lazy } from './util.js'
import { FILMS, TIMES, byId, addMins } from './data.js'
import { stage } from './scroll.js'

export function initTime ({ film }) {
  const root = $('#time'); const stick = $('.stick', root); const canvas = $('canvas', root); const bigs = $$('.big', root); const box = $('.times', root); const go = $('.time-go', root); const live = $('.time-live', root)
  let C = null; let now = TIMES[2]; let last = { p: 0, enter: 0, on: false }; let f = byId(store.film) || FILMS[0]

  TIMES.forEach(t => {
    const l = el('label', 'slot', `<input type="radio" name="time" value="${t.id}"><b>${t.id}</b><small>${t.note}</small>`)
    $('input', l).addEventListener('change', () => { show(t); set({ time: t.id }) }); box.append(l)
  })
  const pins = [0, 1, 2, 3].map(i => { const n = el('div', i === 3 ? 'pin down' : 'pin', '<i></i><span><b></b><em></em></span>'); $('.pins', root).append(n); return n })

  // ---- the big numerals: each digit rolls, the whole time restretches to fit --------------
  // two copies: the first and last digit stand in front of the film, the rest behind it
  const chars = bigs.flatMap(b => [...'19:40'].map((c, i) => { const s = el('span', 'ch', `<i>${c}</i>`); s.at = i; b.append(s); return s }))
  const varyBig = v => bigs.forEach(b => vary(b, v))
  let wd = 100
  const fitBig = (text, live) => {
    const vw = root.clientWidth; const small = isSmall(); const q = stretch(text, vw * (small ? 0.94 : 0.93), Math.min(stick.clientHeight * (small ? 0.3 : isLow() ? 0.58 : 0.65), vw * 0.5))
    bigs.forEach(b => { b.style.fontSize = q.size + 'px' }); const o = { v: live ? Math.max(50, q.wdth * 0.62) : wd }
    if (!live || calm) { wd = q.wdth; varyBig(wd) } else gsap.to(o, { v: q.wdth, duration: 1.1, ease: 'expo.out', onUpdate: () => { wd = o.v; varyBig(wd) } })
  }
  function roll (text) {
    chars.forEach(s => {
      const i = s.at; const old = s.lastElementChild; if (old.textContent === text[i]) return
      const n = el('i', '', text[i]); s.append(n)
      gsap.fromTo(n, { yPercent: 100 }, { yPercent: 0, duration: calm ? 0 : 0.8, delay: i * 0.05, ease: 'expo.out' }); gsap.to(old, { yPercent: -100, duration: calm ? 0 : 0.8, delay: i * 0.05, ease: 'expo.out', onComplete: () => old.remove() })
    })
    fitBig(text, true)
  }

  const wide = []; let th = 0
  function labels () {
    const t = now.id; const rows = [[addMins(t, -20), 'Doors'], [t, isSmall() ? 'The film' : 'The film. No adverts.'], [addMins(t, Math.round(f.mins * 0.44)), f.mid], [addMins(t, f.mins), 'Home time']]
    rows.forEach(([a, b], i) => { $('b', pins[i]).textContent = a; $('em', pins[i]).textContent = b; wide[i] = 0 })
    live.textContent = `${f.title} at ${t}. Doors ${rows[0][0]}, ends ${rows[3][0]}.`
    go.textContent = store.time === t ? 'Now, a seat' : `Take the ${t}`
  }
  function show (t) {
    if (t !== now) { now = t; roll(t.id); C?.run(); C?.sky(t.sky) }
    const s = root.style; s.setProperty('--sky', t.sky); s.setProperty('--low', t.low); s.setProperty('--tink', t.ink); root.dataset.t = t.id.slice(0, 2)
    $$('.slot', box).forEach(l => l.classList.toggle('on', $('input', l).value === t.id)); labels()
  }
  go.addEventListener('click', () => { if (store.time !== now.id) { set({ time: now.id }); $(`input[value="${now.id}"]`, box).checked = true; labels(); setTimeout(() => goTo('#seat'), calm ? 0 : 620) } else goTo('#seat') })
  const reel = lazy(() => { labels(); C?.film(f) }, 380)
  on(p => { if (p.film && f !== byId(p.film)) { f = byId(p.film); reel.ask() } if ('time' in p) labels() })

  const S = stage(root, (p, enter, cover) => {
    last = { p, enter, on: enter > 0 && cover < 1 }; if (enter > 0) reel.now()
    if (C) { C.S.p = p; C.S.enter = enter; C.st.on = last.on }
    if (!calm) bigs.forEach(b => { b.style.transform = `translate3d(0,${((1 - enter) * 34).toFixed(2)}%,0)` })
  })
  async function load () {
    if (C || !hasGL) return
    const { makeStrip } = await import('./strip.js'); FILMS.forEach(x => { x.wall ||= x.screen })
    const bar = $('.time-bar', root)
    C = makeStrip(canvas, {
      floor: () => bar.offsetTop,
      onPins (pts, e, tall, vw, vh) {
        pts.forEach(([x, y], i) => {
          let h = (tall ? [36, 52, 96, 0][i] : [84, 150, 78, 44][i]) * Math.min(1, vh / 780); const n = pins[i]; const show = (tall && i === 3) || x < 6 || x > vw - 6 ? 0 : clamp((e - 0.62 - i * 0.07) * 5, 0, 1); const tag = n.lastElementChild; const w = wide[i] ||= tag.offsetWidth; th ||= tag.offsetHeight
          const want = i === 3 ? 19 - w : -19; let left = clamp(x + want, 10, vw - w - 10)
          if (i < 2) { // stay on this side of the next line; with no room for that, sit low enough to pass under its dot
            const [nx, ny] = pts[i + 1]; const free = nx - 14 - w; const low = Math.max(9, Math.min(h, y - ny - th - 11))
            if (left > free) { left = Math.max(10, free); h += (low - h) * clamp((10 - free) / 6, 0, 1) }
          }
          tag.style.transform = `translateX(${(left - x - want).toFixed(1)}px)`
          n.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; n.style.setProperty('--h', h * show + 'px'); n.style.opacity = show
        })
      }
    })
    C.S.p = last.p; C.S.enter = last.enter; C.sky(now.sky); await C.film(f); await C.st.warm(); C.st.on = last.on; canvas.classList.add('is-on')
  }
  root.style.setProperty('--sky', now.sky)
  fitBig(now.id); show(now); addEventListener('resize', () => { th = 0; fitBig(now.id); labels() })
  return { load, S, get c () { return C }, film: x => { if (!store.film && x !== f) { f = x; reel.ask() } } }
}
