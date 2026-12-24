import gsap from 'gsap'
import { $, $$, clamp, lerp, calm, touch, store, on, stretch, vary, isSmall } from './util.js'
import { FILMS, byId } from './data.js'
import { punches, outline } from './paper.js'

/** Lights down. An usher's torch goes over the floor and finds what everybody dropped. */
export function initCredits () {
  const root = $('#end'); const lit = $('.lit', root); const cv = $('canvas', lit); const x = cv.getContext('2d')
  const roll = { film: $('.r-film', root), seat: $('.r-seat', root), time: $('.r-time', root) }
  let W = 0; let H = 0; let on1 = false; let t = 0; const P = { x: 0.7, y: 0.6, tx: 0.7, ty: 0.6, idle: 9 }

  function words () {
    const f = byId(store.film) || byId(store.world) || FILMS[0]
    roll.film.textContent = f.title; roll.seat.textContent = store.seat ? `You, in ${store.seat}` : 'You, somewhere good'; roll.time.textContent = store.time ? `${store.time}, on the dot` : 'On the dot'
  }
  // ---- the floor ------------------------------------------------------------------------
  let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  function corn (a, b, r, turn) {
    x.save(); x.translate(a, b); x.rotate(turn); x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.ellipse(r * 0.2, r * 0.42, r * 1.15, r * 0.9, 0, 0, 7); x.fill()
    const puff = (u, v, q, c) => { x.fillStyle = c; x.beginPath(); x.arc(u * r, v * r, q * r, 0, 7); x.fill() }
    puff(0.1, 0.34, 0.52, '#c97b2c'); puff(-0.48, 0.12, 0.55, '#f3cf86'); puff(0.5, 0.06, 0.58, '#f6d796'); puff(0, -0.42, 0.62, '#ffeec4'); puff(-0.42, -0.02, 0.45, '#fff6dc'); puff(0.42, -0.1, 0.46, '#fff8e4'); puff(0.02, -0.5, 0.42, '#fffdf3'); x.restore()
  }
  function giant () { // one row on a wide screen, two on a phone, always the full measure
    const small = isSmall(); const w = root.clientWidth - (small ? 28 : 2 * parseFloat(getComputedStyle(root).getPropertyValue('--g')))
    const rt = root.getBoundingClientRect().top; const a = $('.roll', root).getBoundingClientRect().bottom - rt + 18; const b = $('.fin-foot', root).getBoundingClientRect().top - rt - 6; const most = Math.min(root.clientHeight * 0.3, (b - a - 10) / 1.6)   // between the credits and the links
    $$('.giant', root).forEach(g => { g.style.top = small ? (a + b) / 2 + 'px' : ''; [...g.children].forEach((r, n) => { if (!small) { r.style.fontSize = ''; r.style.fontVariationSettings = ''; return } const q = stretch(r.textContent, w, most, n ? 430 : 900); r.style.fontSize = q.size + 'px'; vary(r, q.wdth, n ? 430 : 900) }) })
  }
  let keep = []; const free = (a, b, m = 16) => !keep.some(k => a > k.l - m && a < k.r + m && b > k.t - m && b < k.b + m)
  const spot = () => { let a; let b; let n = 0; do { a = rnd() * W; b = rnd() * H } while (!free(a, b) && ++n < 9); return n < 9 ? [a, b] : [-99, -99] }
  function floor () {
    giant(); const rb = root.getBoundingClientRect(); keep = $$('.roll, .fin-foot nav, .fin-foot p', root).map(n => { const q = n.getBoundingClientRect(); return { l: q.left - rb.left, r: q.right - rb.left, t: q.top - rb.top, b: q.bottom - rb.top } })
    W = root.clientWidth; H = root.clientHeight; const d = clamp(devicePixelRatio, 1, touch ? 1.5 : 1.5); cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); seed = 5
    const s = getComputedStyle(document.documentElement); const c = v => s.getPropertyValue(v).trim(); const k = clamp(W / 1440, 0.62, 1.2); const many = W * H / 1440 / 900
    const keys = ['film', 'time', 'seat']; const cols = [c('--stock'), c('--screen'), '#ffffff', c('--ink')]
    for (let i = 0; i < 70 * many + 14; i++) { x.save(); x.translate(...spot()); x.rotate(rnd() * 6.3); x.scale(1, 0.55 + rnd() * 0.45); x.fillStyle = cols[i % 4]; x.fill(new Path2D(punches[keys[i % 3]](0, 0, (7 + rnd() * 6) * k))); x.restore() }
    for (let i = 0; i < 5 * many + 2; i++) { // stubs
      const w = 62 * k; const h = 112 * k; x.save(); x.translate(...spot()); x.rotate(rnd() * 6.3); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 8; x.shadowOffsetY = 4; x.fillStyle = cols[i % 3]
      x.fill(new Path2D(outline({ x1: w, y1: h, left: { n: 9, r: 1.6, sharp: true }, right: { n: 6, r: 3.6 }, corner: 6 }))); x.shadowColor = 'transparent'; x.fillStyle = 'rgba(0,0,0,.55)'; for (let b = 0, y = h * 0.16; y < h * 0.84; b++) { const q = 1 + (b * 7) % 4; x.fillRect(w * 0.38, y, w * 0.32, q * k); y += (q + 2) * k } x.restore()
    }
    for (let i = 0; i < 90 * many + 20; i++) corn(...spot(), (9 + rnd() * 8) * k, rnd() * 6.3)
  }
  const io = new IntersectionObserver(e => { on1 = e[0].isIntersecting; if (on1) { words(); floor() } }, { rootMargin: '10%' }); io.observe(root)
  addEventListener('resize', () => { if (on1) floor() }); on(() => { words(); if (on1) setTimeout(floor, 750) })
  const aim = e => { const b = root.getBoundingClientRect(); P.tx = (e.clientX - b.left) / b.width; P.ty = (e.clientY - b.top) / b.height; P.idle = 0 }
  root.addEventListener('pointermove', aim); root.addEventListener('pointerdown', aim)
  gsap.ticker.add((_, ms) => {
    if (!on1) return
    const dt = Math.min(ms, 50) / 1000; t += dt; P.idle += dt
    if (P.idle > 2.6 && !calm) { P.tx = 0.5 + Math.sin(t * 0.52) * 0.4; P.ty = 0.62 + Math.sin(t * 0.83 + 1) * 0.27 } else if (calm && P.idle > 2.6) { P.tx = 0.5; P.ty = 0.72 }
    const k = calm ? 1 : 1 - Math.exp(-dt * (P.idle > 2.6 ? 1.6 : 7)); P.x = lerp(P.x, P.tx, k); P.y = lerp(P.y, P.ty, k)
    // held in somebody's hand
    const hx = calm ? 0 : Math.sin(t * 5.1) * 1.6 + Math.sin(t * 2.3) * 3; const hy = calm ? 0 : Math.cos(t * 4.3) * 1.6
    lit.style.setProperty('--tx', (P.x * W + hx).toFixed(1) + 'px'); lit.style.setProperty('--ty', (P.y * H + hy).toFixed(1) + 'px')
  })
  words()
  return { floor }
}
