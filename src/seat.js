import gsap from 'gsap'
import { $, $$, el, clamp, calm, store, set, on, goTo, hasGL, isSmall, lazy } from './util.js'
import { FILMS, STARS, byId } from './data.js'
import { stage } from './scroll.js'
import { punches } from './paper.js'
import { COLS, REGULARS, ROWS, SCREEN, code, measureSeat, taken, verdict } from './seats.js'

export function initSeat () {
  const root = $('#seat'); const stick = $('.stick', root); const canvas = $('canvas', root); const map = $('.map-rows', root); const say = $('.verdict', root); const id = $('.seat-id', root); const go = $('.seat-go', root); const ar = $('.ar', root)
  let R = null; let f = byId(store.film) || FILMS[0]; let last = { p: 0, enter: 0, on: false }; let now = 'F7'; let numbers = measureSeat(5, 6)

  // ---- the map ------------------------------------------------------------------------
  const cell = {}
  ROWS.split('').forEach((l, r) => {
    const row = el('div', 'row', `<i>${l}</i>`)
    for (let c = 0; c < COLS; c++) {
      const s = code(r, c); const b = el('button', 's'); b.type = 'button'; b.dataset.s = s; b.tabIndex = s === now ? 0 : -1; b.style.setProperty('--y', ((c - 6.5) ** 2 * -0.16).toFixed(2) + 'px')
      const m = measureSeat(r, c); b.style.setProperty('--l', Math.round(clamp(118 - m.metres * 5.1, 16, 78)) + '%')
      const g = REGULARS[s]; if (taken(s)) { b.classList.add('is-taken'); b.setAttribute('aria-disabled', 'true') }
      if (g && !g.two) { b.classList.add('is-reg'); b.innerHTML = `<img src="./img/face/${g.who}.webp" alt="" style="background:${byId(g.who).screen}">`; if (g.who === 'baymax') b.classList.add('is-wide') } else if (g?.two) b.classList.add('is-gone')
      b.setAttribute('aria-label', `${s}, ${taken(s) ? 'taken' : 'free'}`); row.append(b); cell[s] = b
    }
    map.append(row)
  })
  const mark = el('span', 'here', `<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="${punches.seat(0, -1, 10)}"/></svg>`); map.append(mark)
  let at = null
  function put (quick) { // the marker hops from seat to seat
    const b = cell[now]; const x = b.offsetLeft + b.parentElement.offsetLeft + b.offsetWidth / 2; const y = b.offsetTop + b.parentElement.offsetTop + b.offsetHeight / 2
    if (!at || quick || calm) { at = { x, y }; gsap.killTweensOf(mark); gsap.set(mark, { x, y, scale: 1 }); return }
    const far = Math.hypot(x - at.x, y - at.y); at = { x, y }
    gsap.to(mark, { x, duration: 0.42, ease: 'power2.out', overwrite: 'auto' }); gsap.to(mark, { y, duration: 0.42, ease: 'power2.out', overwrite: 'auto' })
    gsap.fromTo($('svg', mark), { scale: 1 }, { keyframes: [{ scale: 1.3 + Math.min(0.7, far / 160), y: -Math.min(20, far * 0.2), duration: 0.18 }, { scale: 1, y: 0, duration: 0.3, ease: 'bounce.out' }], overwrite: true })
  }
  const rc = s => [ROWS.indexOf(s[0]), +s.slice(1) - 1]
  function words (text) { if (say.textContent === text) return; say.textContent = text; if (!calm) gsap.fromTo(say, { clipPath: 'inset(-10% 100% -10% 0)' }, { clipPath: 'inset(-10% -2% -10% 0)', duration: 0.5, ease: 'steps(14)' }) }
  function choose (s, quick) {
    const [r, c] = rc(s)
    if (taken(s)) { words(verdict(r, c)); if (!calm) gsap.fromTo(cell[s], { x: -2 }, { x: 0, duration: 0.5, ease: 'elastic.out(2,0.25)' }); return }
    cell[now].classList.remove('on'); cell[now].tabIndex = -1; now = s; cell[s].classList.add('on'); cell[s].tabIndex = 0
    numbers = measureSeat(r, c); words(verdict(r, c)); id.textContent = s; R?.sit(s, quick); put(quick); label()
  }
  const label = () => { go.textContent = store.seat === now ? 'Get the ticket' : 'I will sit here' }
  // slide over the plan and the room follows
  let held = false
  const under = e => { const t = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.s'); if (t && t.dataset.s !== now && (held || t.dataset.s)) return t.dataset.s }
  map.addEventListener('pointerdown', e => { held = true; const s = e.target.closest('.s')?.dataset.s; if (s && e.pointerType === 'mouse') choose(s) })
  map.addEventListener('pointermove', e => { if (!held) return; const s = under(e); if (s && !taken(s)) choose(s) })
  addEventListener('pointerup', () => { held = false }); addEventListener('pointercancel', () => { held = false })
  map.addEventListener('click', e => { const s = e.target.closest('.s')?.dataset.s; if (s && s !== now && (e.pointerType !== 'mouse' || !e.detail)) choose(s) })
  map.addEventListener('keydown', e => {
    const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]; if (!d) return
    e.preventDefault(); let [r, c] = rc(now); do { r += d[0]; c += d[1] } while (ROWS[r] && c >= 0 && c < COLS && taken(code(r, c)))
    if (ROWS[r] && c >= 0 && c < COLS) { choose(code(r, c)); cell[now].focus() }
  })
  go.addEventListener('click', () => { if (store.seat !== now) { set({ seat: now }); setTimeout(() => goTo('#ticket'), calm ? 0 : 620) } else goTo('#ticket') })
  const reel = lazy(() => paint(), 640)
  on(p => { if (p.film && f !== byId(p.film)) { f = byId(p.film); reel.ask() } if ('seat' in p) label() })
  const flat = hasGL ? null : el('img', 'flat'); if (flat) { flat.alt = ''; canvas.replaceWith(flat) }
  const paint = () => { if (flat) flat.src = `./img/poster/${f.id}.webp`; root.style.setProperty('--s-screen', f.screen); root.style.setProperty('--s-room', f.room); if (R) { R.S.stock = f.stock; R.film(f) } }

  // ---- measured in the room, drawn over it ------------------------------------------------------
  const wedge = $('.ar-wedge', ar); const ln = $('.ar-line', ar); const la = $('.ar-m', root); const lb = $('.ar-a', root); let half = 60
  const title = $('h2', root); let tb = null; const clear = (x, y, w) => { if (isSmall()) return R?.S.box ? Math.min(y, R.S.box[2]) : y; tb ||= { r: title.offsetLeft + title.offsetWidth + 12, t: title.offsetTop - 26 }; return x - w < tb.r ? Math.min(y, tb.t) : y }   // tags stay off the words
  function measure ({ a, project, eye }) {
    const show = clamp((a - 0.86) * 8, 0, 1); ar.style.opacity = show; la.style.opacity = lb.style.opacity = show; if (!show) return
    const w = SCREEN.w / 2; const y = SCREEN.y; const L = project(-w, y, SCREEN.bow); const Q = project(w, y, SCREEN.bow); const M = project(0, y, 0); const me = project(eye.x, eye.y - 0.62, eye.z - 1.25)
    wedge.setAttribute('d', `M${L[0].toFixed(1)} ${L[1].toFixed(1)}L${me[0].toFixed(1)} ${me[1].toFixed(1)}L${Q[0].toFixed(1)} ${Q[1].toFixed(1)}`); ln.setAttribute('d', `M${M[0].toFixed(1)} ${M[1].toFixed(1)}L${me[0].toFixed(1)} ${me[1].toFixed(1)}`)
    const mx = (M[0] + me[0]) / 2; const my = clear(mx, (M[1] + me[1]) / 2, 34); la.style.transform = `translate3d(${mx}px,${my}px,0) translate(-50%,-50%)`; la.textContent = numbers.metres.toFixed(1) + ' m'
    const t = Math.round(numbers.wide) + (isSmall() ? ' degrees' : ' degrees of film'); if (lb.textContent !== t) { lb.textContent = t; half = lb.offsetWidth / 2 }
    const ax = Math.max(L[0] * 0.7 + me[0] * 0.3, half + 10); const ay = clear(ax, L[1] * 0.7 + me[1] * 0.3, half); lb.style.transform = `translate3d(${ax}px,${ay}px,0) translate(-50%,-50%)`
  }

  // the picture moves over for the plan
  const plan = $('.plan', root); const aside = () => { const low = plan.offsetTop + map.offsetTop; if (R) R.S.box = isSmall() ? [title.offsetTop + title.offsetHeight + 14, low - clamp(58 + (stick.clientHeight - 660) / 2, 58, 88), low - 54] : null; if (R) R.S.shift = clamp((root.clientWidth - plan.offsetLeft) / root.clientWidth * 0.32, 0.085, 0.15) }
  addEventListener('resize', () => { tb = null; aside() })
  const S = stage(root, (p, enter, cover) => {
    last = { p, enter, on: enter > 0 && cover < 1 }; if (enter > 0) reel.now(); if (R) { R.S.p = calm ? 1 : p; R.S.enter = enter; R.st.on = last.on }
    stick.classList.toggle('is-in', p > 0.5)
  })
  async function load () {
    if (R || !hasGL) return
    const { makeRoom } = await import('./room.js')
    R = makeRoom(canvas, { onFrame: measure }); aside(); R.S.stock = f.stock; R.S.p = last.p; R.sit(now, true); R.begin(); await R.film(f); await R.st.warm(); R.st.on = last.on; canvas.classList.add('is-on')
  }
  choose(now, true); paint(); new ResizeObserver(() => put(true)).observe(map)
  return { load, S, choose, get c () { return R }, film: x => { if (!store.film && x !== f) { f = x; reel.ask() } } }
}
