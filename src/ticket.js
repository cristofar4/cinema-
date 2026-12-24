import gsap from 'gsap'
import { $, $$, el, clamp, calm, touch, store, on, stretch, vary, goTo, isSmall, isLow } from './util.js'
import { outline, punches, barcode } from './paper.js'
import { byId } from './data.js'
import { sy } from './scroll.js'

const KEYS = ['film', 'time', 'seat']
const BLANK = { film: '12 on tonight', time: '4 showings', seat: 'Try one out' }
const TITLES = { film: 'Film', time: 'Time', seat: 'Seat' }

export function initTicket () {
  const nav = $('#nav'); const body = $('.tk-body', nav); const stub = $('.tk-stub', nav)
  const shape = $('.tk-body .tk-shape'); const weave = $('.tk-body .tk-weave'); const sShape = $('.tk-stub .tk-shape'); const sWeave = $('.tk-stub .tk-weave')
  const marks = $('.tk-marks', nav); const fields = Object.fromEntries($$('.tk-f', nav).map(n => [n.dataset.k, n]))
  const logo = $('.tk-logo', nav); const sum = $('.tk-sum', nav); const fold = $('.tk-fold', nav); const menu = $('.tk-menu', nav)
  const S = { W: 0, H: 0, stub: 0, small: false, bend: 0, v: 0, target: 0, active: null, holes: {}, items: [], open: 0, hidden: false }

  // ---- measuring -------------------------------------------------------
  function layout () {
    const vw = document.documentElement.clientWidth
    S.small = isSmall() || vw < 760; S.low = isLow()
    nav.classList.toggle('is-small', S.small)
    S.W = S.small ? vw - 20 : Math.min(912, vw - 56); S.H = S.low ? 50 : S.small ? 58 : 66; S.stub = S.small ? 78 : 146
    nav.style.setProperty('--w', S.W + 'px'); nav.style.setProperty('--h', S.H + 'px'); nav.style.setProperty('--s', S.stub + 'px')
    const lw = S.small ? 92 : 134; const rest = S.W - S.stub - lw
    logo.style.width = lw + 'px'
    S.items = [{ n: logo, x: lw / 2 }]
    if (S.small) {
      sum.style.left = lw + 'px'; sum.style.width = rest - 62 + 'px'
      S.items.push({ n: sum, x: lw + (rest - 62) / 2 })
      KEYS.forEach((k, i) => { S.holes[k] = { ...S.holes[k], x: S.W - S.stub - 50 + i * 17, y: S.H / 2, r: 6 } })
    } else {
      const cols = [0.38, 0.29, 0.33]; let x = lw
      KEYS.forEach((k, i) => {
        const w = rest * cols[i]; const n = fields[k]; n.style.left = x + 'px'; n.style.width = w + 'px'
        S.items.push({ n, x: x + w / 2 }); S.holes[k] = { ...S.holes[k], x: x + w - 20, y: S.H / 2, r: 8.5 }; x += w
      })
    }
    S.items.push({ n: $('.tk-stub b', nav), x: S.W - S.stub / 2 }, { n: $('.tk-bar', nav), x: S.W - S.stub / 2 }, { n: menu, x: S.W - S.stub / 2 })
    fit(); draw(true)
  }

  // the field you are standing in goes widescreen, the others squeeze up
  function fit () {
    if (S.small) return
    KEYS.forEach(k => {
      const b = $('b', fields[k]); const room = parseFloat(fields[k].style.width) - 66
      const want = S.active === k ? 132 : S.active ? 78 : 96
      const most = stretch(b.textContent, room, 16, 760).wdth
      vary(b, Math.min(want, Math.max(50, most)), 760)
    })
  }

  // ---- drawing ---------------------------------------------------------
  let last = 1e9
  function draw (force) {
    if (!force && Math.abs(S.bend - last) < 0.04) return
    last = S.bend
    const { W, H, stub: s, bend } = S; const f = x => bend * (1 - (2 * x / W - 1) ** 2); const dv = x => -4 * bend / W * (2 * x / W - 1)
    const teeth = { n: S.small ? 4 : 5, r: 4 }; const perf = { n: S.small ? 7 : 8, r: 1.9, sharp: true }
    let d = outline({ x1: W - s, y1: H, left: teeth, right: perf, corner: 7, bend, W })
    let m = ''
    for (const k of KEYS) {
      const h = S.holes[k]; if (!h) continue
      const y = h.y + f(h.x)
      if (h.p > 0.02) d += punches[k](h.x, y, h.r * h.p); else m += punches[k](h.x, y, h.r)
    }
    shape.setAttribute('d', d); weave.setAttribute('d', d); marks.setAttribute('d', m)
    const e = outline({ x0: W - s, x1: W, y1: H, left: perf, right: teeth, corner: 7, bend, W, ox: W - s })
    sShape.setAttribute('d', e); sWeave.setAttribute('d', e)
    for (const i of S.items) i.n.style.transform = `translate3d(0,${f(i.x).toFixed(2)}px,0) rotate(${(Math.atan(dv(i.x)) * 57.3).toFixed(2)}deg)`
  }

  // ---- the paper is alive ----------------------------------------------
  let lastY = sy()
  gsap.ticker.add((t, dt) => {
    const y = sy(); const v = (y - lastY) / Math.max(dt, 8); lastY = y
    S.target = calm ? 0 : clamp(-v * 5.2, -15, 15)
    const n = Math.min(3, Math.round(dt / 8)) || 1
    for (let i = 0; i < n; i++) { S.v += (S.target - S.bend) * 0.055; S.v *= 0.84; S.bend += S.v }
    draw()
  })
  const kick = f => { if (!calm) S.v += f }
  if (!touch) nav.addEventListener('pointermove', e => { if (Math.abs(e.movementY) > 2) kick(clamp(e.movementY, -12, 12) * 0.09) })

  // ---- the punch -------------------------------------------------------
  function punch (k) {
    const h = S.holes[k]; if (!h || h.p) return
    h.p = 0.03
    gsap.to(h, { p: 1, duration: calm ? 0 : 0.09, ease: 'power3.in', onUpdate: () => draw(true) })
    if (calm) return
    kick(4.5)
    gsap.fromTo(nav, { scale: 1 }, { scale: 0.985, duration: 0.07, yoyo: true, repeat: 1, ease: 'power2.out' })
    const c = el('div', 'chad', `<svg viewBox="-12 -12 24 24"><path d="${punches[k](0, 0, 10)}"/></svg>`); nav.append(c)
    const dir = Math.random() < 0.5 ? -1 : 1
    gsap.set(c, { x: h.x - 9, y: h.y - 4, scale: h.r / 8.5 })
    gsap.timeline({ onComplete: () => c.remove() })
      .to(c, { x: `+=${dir * gsap.utils.random(24, 90)}`, duration: 1.7, ease: 'power1.out' }, 0)
      .to(c, { y: innerHeight * 0.75, duration: 1.7, ease: 'power2.in' }, 0)
      .to(c, { rotationZ: dir * gsap.utils.random(200, 560), rotationX: gsap.utils.random(300, 900), duration: 1.7, ease: 'none' }, 0)
      .to(c, { opacity: 0, duration: 0.25 }, 1.4)
  }
  function activate (k) {
    if (S.active === k) return
    S.active = k; KEYS.forEach(n => fields[n].toggleAttribute('aria-current', n === k)); if (k) punch(k)
    fit()
  }

  // ---- printing --------------------------------------------------------
  const value = k => (k === 'film' ? byId(store.film)?.title : store[k]) || null
  function print (k, live) {
    const v = value(k)
    const targets = [$('b', fields[k]), $(`.fold-p[data-k="${k}"] b`, nav)]
    targets.forEach(b => { b.textContent = v || BLANK[k]; b.classList.toggle('is-printed', !!v) })
    const all = KEYS.map(value).filter(Boolean)
    $('b', sum).textContent = all.length ? all.join(', ') : 'Blank so far'
    fit()
    if (live && v && !calm) {
      const n = S.small ? $('b', sum) : targets[0]
      gsap.fromTo(n, { clipPath: 'inset(-20% 100% -20% 0)' }, { clipPath: 'inset(-20% -5% -20% 0)', duration: 0.55, ease: 'steps(9)', clearProps: 'clipPath' })
      gsap.fromTo(S.small ? sum : fields[k], { '--fresh': 1 }, { '--fresh': 0, duration: 1.6, ease: 'power2.out' })
      kick(-2.4)
    }
  }
  on((p, why) => { KEYS.forEach(k => { if (k in p) print(k, why !== 'quiet') }) })

  // ---- stub: always takes you to the next blank ---------------------------
  const next = () => !store.film ? '#film' : !store.time ? '#time' : !store.seat ? '#seat' : '#ticket'
  stub.addEventListener('click', e => { e.preventDefault(); if (S.small) return toggle(); kick(5); goTo(next()) })

  // ---- small screens: the ticket unfolds like a concertina -------------------
  const panels = $$('.fold-p', fold)
  function unfold () {
    const a = (1 - S.open) * 89; const h = 74; const c = Math.cos(a * Math.PI / 180); let y = 0
    panels.forEach((p, i) => {
      const s = i % 2 ? 1 : -1
      p.style.transform = `translate3d(0,${y.toFixed(2)}px,0) rotateX(${(s * a).toFixed(2)}deg)`
      p.style.transformOrigin = '50% 0'
      p.style.setProperty('--shade', ((1 - S.open) * (i % 2 ? 0.5 : 0.18)).toFixed(3))
      y += h * c
      if (i % 2 === 0) p.style.zIndex = 1
    })
    fold.style.visibility = S.open > 0.01 ? 'visible' : 'hidden'
  }
  function toggle (v = !S.isOpen) {
    if (v === S.isOpen) return
    S.isOpen = v; menu.setAttribute('aria-expanded', v); nav.classList.toggle('is-open', v)
    menu.setAttribute('aria-label', v ? 'Close menu' : 'Open menu')
    gsap.to(S, { open: v ? 1 : 0, duration: calm ? 0 : v ? 0.75 : 0.42, ease: v ? 'back.out(1.25)' : 'power3.in', onUpdate: unfold, onComplete: unfold })
    kick(v ? 5 : -4)
  }
  menu.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); toggle() })
  panels.forEach(p => p.addEventListener('click', () => toggle(false)))
  addEventListener('keydown', e => { if (e.key === 'Escape' && S.isOpen) { toggle(false); menu.focus() } })
  document.addEventListener('pointerdown', e => { if (S.isOpen && !nav.contains(e.target)) toggle(false) })

  // ---- barcode shows how far down the evening you are --------------------------
  const bar = $('.tk-bar', nav); const code = barcode(56, 34, 11)
  bar.innerHTML = `<svg viewBox="0 0 56 34"><path d="${code}" opacity=".28"/><path class="tk-done" d="${code}"/></svg>`
  const done = $('.tk-done', bar)
  const progress = p => { done.style.clipPath = `inset(0 ${(100 - p * 100).toFixed(1)}% 0 0)` }

  // ---- feeds out of the printer ----------------------------------------------
  function feed () {
    nav.classList.add('is-in')
    if (calm) return
    const h = S.H + 40
    gsap.set(nav, { y: -h })
    const tl = gsap.timeline()
    for (let i = 1; i <= 6; i++) tl.to(nav, { y: -h * (1 - i / 6), duration: 0.075, ease: 'power1.inOut' }, '+=0.035').add(() => kick(0.9))
    tl.add(() => kick(5))
  }

  KEYS.forEach(k => print(k)); unfold(); layout(); addEventListener('resize', layout)
  return {
    S, layout, activate, punch, feed, kick, progress, next, toggle,
    hide (v) { if (v !== S.hidden) { S.hidden = v; nav.classList.toggle('is-away', v) } },
    rect: () => ({ x: (document.documentElement.clientWidth - S.W) / 2, y: parseFloat(getComputedStyle(nav).top), w: S.W, h: S.H, s: S.stub })
  }
}
export { TITLES }
