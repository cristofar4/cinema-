import gsap from 'gsap'
import { $, el, clamp, lerp, smooth, calm, touch, store, set, on, goTo, stretch, vary, isSmall, isLow, lazy } from './util.js'
import { FILMS, byId, addMins } from './data.js'
import { stage, swell } from './scroll.js'
import { outline, punches, barcode } from './paper.js'

const KEYS = ['film', 'time', 'seat']; const FALL = { time: '19:40', seat: 'F7' }
const FRAMES = 58; const RATIO = 428 / 1080
/** How each lead climbs out of the ticket: [height against the ticket, x shift, drop, how much width the title gets]. */
const POP = { spider: [0.98, 0.055, 0.02], baymax: [1.36, 0.02, 0.12], cantiq: [1.12, 0.006, 0.02, 0.55], carbon: [1.16, 0.02, 0.02], jessy: [1.5, 0, 0.1] }

export function initFinale ({ ticket }) {
  const root = $('#ticket'); const stick = $('.stick', root); const bt = $('.bt', root); const body = $('.bt-body', bt); const stub = $('.bt-stub', bt)
  const shape = $('.tk-shape', body); const weave = $('.tk-weave', body); const marks = $('.tk-marks', body); const sShape = $('.tk-shape', stub); const sWeave = $('.tk-weave', stub)
  const pic = $('.bt-pic', bt); const img = $('img', pic); const h2 = $('h2', root); const note = $('.filled', root); const go = $('.end-go', root)
  const canvas = $('.crowd', root); const ctx = canvas.getContext('2d'); const rainC = $('.rain', root); const rx = rainC.getContext('2d')
  const lipE = $('#end .lip')
  const dress = lazy(() => layout(), 900)
  const S = { p: 0, enter: 0, cover: 0, t: 0, c: 0, on: false, small: false, torn: false, tear: 0, dx: 0, dy: 0, rot: 0, pop: 0, jump: 0, mid: 0 }
  let L = null; let E = []; let film = FILMS[0]

  // ---- two layouts: the ticket in the nav, and the ticket in the air ------------------------
  const node = q => $(q, bt)
  const nTitle = node('[data-k=film] b'); const nTime = node('[data-k=time] b'); const nSeat = node('[data-k=seat] b'); const nDoors = node('.bt-doors b'); const nHome = node('.bt-home b')
  function layout () {
    const vw = stick.clientWidth; const vh = stick.clientHeight; const small = S.small = isSmall(); const tight = isLow(); const N = ticket.rect(); const nav = ticket.S; const ns = nav.small
    const ch = small ? clamp(vh * 0.43, 230, vw * 1.1) : Math.min(vw * 0.93 * RATIO, vh * 0.64); const cw = ch / RATIO; const cy = vh - ch * 0.93; const hold = cy + ch * 0.245
    let w; let h; let s
    if (small) { w = Math.min(vw - 26, 520); s = 74; h = clamp(hold - vh * 0.37, 200, 300) } else { w = Math.min(vw * 0.84, cw * 0.96, 1520); s = clamp(w * 0.165, tight ? 92 : 140, 205); h = Math.min(hold - Math.max(tight ? 62 : 104, vh * 0.17), w * 0.305) }
    const B = { x: (vw - w) / 2, y: hold - h, w, h, s }; const k = small ? h / 290 : h / 340; const pad = small ? 20 : 38 * k; const bw = w - s
    L = { vw, vh, N, B, k, ch, cw, cy, cx: (vw - cw) / 2 - (small ? cw * 0.03 : -cw * 0.008), hold }
    // the words
    const v = { film: film.title, time: store.time || FALL.time, seat: store.seat || FALL.seat }
    nTitle.textContent = v.film; nTime.textContent = v.time; nSeat.textContent = v.seat; nDoors.textContent = addMins(v.time, -20); nHome.textContent = addMins(v.time, film.mins)
    const q = small ? stretch(v.film, bw - pad * 2, 72 * k, 900) : stretch(v.film, (bw - pad * 2) * (POP[film.id] ? POP[film.id][3] || 0.6 : 0.68), 156 * k, 900)
    const big = small ? 42 * k : 50 * k; const lab = small ? 13 : clamp(15 * k, 12.5, 17)
    nTitle.style.fontSize = q.size + 'px'; for (const n of [nTime, nSeat]) n.style.fontSize = big + 'px'; const low = small ? 25 * k : 33 * k; for (const n of [nDoors, nHome]) n.style.fontSize = low + 'px'
    const f = i => ({ x: nav.holes[KEYS[i]].x }); const fx = kk => (ns ? 96 : parseFloat($(`#nav .tk-f[data-k=${kk}]`).style.left) + 18)
    const nv = ns ? { l: N.h / 2 - 15.3, b: N.h / 2 + 0.2, s: 15 } : { l: N.h / 2 - 15.8, b: N.h / 2 - 0.3, s: 16 }
    const mid = small ? 62 * k : 86 * k; const cols = small ? [0, (bw - pad) * 0.56] : [0, 172 * k, 278 * k, 384 * k]; const y2 = small ? 158 * k : h - pad * 0.78 - big; const ly = y2 - lab - 6 * k; const y3 = small ? y2 + big + 32 * k : y2 + (big - low) * 0.86
    const lb = (sel, i, a, b, o = 1) => { const n = node(sel); n.style.fontSize = lab + 'px'; E.push({ n, a: { ...a, s: 11.5 / lab, o: ns ? 0 : 0.74 }, b: { ...b, s: 1, o }, hop: 0.45 + i * 0.07 }) }
    E = []
    E.push({ n: nTitle, a: { x: fx('film'), y: nv.b, s: nv.s / q.size, o: 1 }, b: { x: pad - q.size * 0.03, y: mid + (small ? 0 : (156 * k - q.size) * 0.55), s: 1, o: 1 }, va: [ns ? 84 : 78, 760], vb: [q.wdth, 900] })
    E.push({ n: nTime, a: { x: fx('time'), y: nv.b, s: nv.s / big, o: ns ? 0 : 1 }, b: { x: pad + cols[0], y: y2, s: 1, o: 1 }, va: [78, 760], vb: [small ? 88 : 92, 860], hop: 0.5 })
    E.push({ n: nSeat, a: { x: fx('seat'), y: nv.b, s: nv.s / big, o: ns ? 0 : 1 }, b: { x: pad + cols[1], y: y2, s: 1, o: 1 }, va: [78, 760], vb: [small ? 88 : 92, 860], hop: 0.6 })
    lb('[data-k=film] small', 0, { x: fx('film'), y: nv.l }, { x: pad, y: mid - 14 }, 0)
    lb('[data-k=time] small', 1, { x: fx('time'), y: nv.l }, { x: pad + cols[0], y: ly }); lb('[data-k=seat] small', 2, { x: fx('seat'), y: nv.l }, { x: pad + cols[1], y: ly })
    let order = 0.6; const late = (n, x, y, o = 1, at = 0) => { order += 0.03; E.push({ n, a: { x, y, s: 1, o: 0 }, b: { x, y, s: 1, o }, hop: at || order }) }
    late(nDoors, pad + (small ? 0 : cols[2]), y3); late(nHome, pad + (small ? cols[1] : cols[3]), y3)
    for (const [c, x] of [['.bt-doors small', small ? 0 : cols[2]], ['.bt-home small', small ? cols[1] : cols[3]]]) { const n = node(c); n.style.fontSize = lab + 'px'; late(n, pad + x, small ? y3 - lab - 5 * k : ly) }
    const ls = small ? 22 : 33 * k; const logo = node('.bt-logo'); logo.style.fontSize = ls + 'px'; E.push({ n: logo, a: { x: ns ? 17 : 25, y: N.h / 2 - (ns ? 21 : 27) / 2, s: (ns ? 21 : 27) / ls, o: 1 }, b: { x: pad, y: small ? 19 * k : 31 * k, s: 1, o: 1 } })
    const hx = small ? pad + 98 : pad + 122 * k; const hr = small ? 8.5 : 14.5 * k; L.holes = KEYS.map((kk, i) => ({ k: kk, a: { x: f(i).x, y: N.h / 2, r: ns ? 6 : 8.5 }, b: { x: hx + i * hr * 2.75, y: small ? 19 * k + ls * 0.5 : 31 * k + ls * 0.5, r: hr } }))
    const where = node('.bt-where'); where.style.fontSize = lab + 1 + 'px'; where.style.display = small ? 'none' : ''; late(where, hx + hr * 7.4, 31 * k + (ls - lab) / 2, 0.86, 0.84)
    // the stub, measured from its own left edge
    stub.style.setProperty('--s1', s + 'px'); stub.style.setProperty('--nh', N.h + 'px'); stub.classList.toggle('no-book', ns)
    const ad = node('.bt-admit'); const room = h - 2 * (small ? 20 : pad * 0.8); const aq = stretch('ADMIT ONE', room, small ? 34 : s * 0.33, 900); ad.style.fontSize = aq.size + 'px'; vary(ad, aq.wdth); ad.style.setProperty('--ah', aq.size * 0.74 + 'px')
    const bar = node('.bt-bar'); const bh = small ? 18 : s * 0.24; bar.setAttribute('viewBox', `0 0 ${room} ${bh}`); bar.style.width = room + 'px'; bar.style.height = bh + 'px'; $('path', bar).setAttribute('d', barcode(room, bh, 11, small ? 1.6 : 2.1))
    // whoever is in it climbs out of the top
    const c = POP[film.id]; pic.classList.toggle('is-card', !c); const src = `./img/${c ? 'cast' : 'poster'}/${film.id}.webp`; if (img.getAttribute('src') !== src) img.src = src
    const say = $('.end-say', root); const hh = small ? clamp(B.y - say.offsetTop - say.offsetHeight - 8, 90, vh * 0.29) : h * (c ? c[0] : 0.98)
    pic.style.height = (small ? hh + 34 : hh) + 'px'; pic.style.width = (small ? bw : bw * 0.46) + 'px'; pic.style.left = (small ? s * 0.4 + (film.id === 'cantiq' ? 46 : 0) : bw - bw * 0.46 + (c ? c[1] * bw : -28 * k)) + 'px'; pic.style.top = (small ? 34 - hh : h - hh) + 'px'; img.style.height = (small ? hh + 34 : hh) + 'px'; pic.style.setProperty('--drop', (c && !small ? c[2] * 100 : 0) + '%')
    // the people
    const d = clamp(devicePixelRatio, 1, touch ? 2 : 1.6); canvas.width = vw * d; canvas.height = Math.ceil((ch * 1.12) * d); canvas.style.height = ch * 1.12 + 'px'; L.d = d
    rainC.width = vw * Math.min(d, 1.5); rainC.height = vh * Math.min(d, 1.5)
    draw(true)
  }

  // ---- drawing the ticket -------------------------------------------------------------------
  function draw () {
    if (!L) return
    const t = S.t; const { N, B } = L; const w = lerp(N.w, B.w, t); const h = lerp(N.h, B.h, t); const s = lerp(N.s, B.s, t); const leaf = calm ? 0 : Math.sin(t * Math.PI * 2) * Math.sin(t * Math.PI) * (S.small ? 0.6 : 1) // paper never falls straight
    const x = lerp(N.x, B.x, t) + S.mid * s / 2 + leaf * L.vw * 0.03; const y = lerp(N.y, B.y, t)
    const bend = ticket.S.bend * lerp(1, 1.5, t); const f = q => bend * (1 - (2 * q / w - 1) ** 2); const dv = q => -4 * bend / w * (2 * q / w - 1)
    const sm = S.small; const n1 = Math.round(lerp(sm ? 4 : 5, sm ? 13 : 12, t)); const n2 = Math.round(lerp(sm ? 7 : 8, sm ? 22 : 24, t)); const teeth = { n: n1, r: lerp(4, sm ? 5.6 : 8, t) }; const perf = { n: n2, r: lerp(1.9, sm ? 2.8 : 3.7, t), sharp: true }; const corner = lerp(7, sm ? 10 : 15, t)
    let d = outline({ x1: w - s, y1: h, left: teeth, right: perf, corner, bend, W: w }); let m = ''
    for (const o of L.holes) { const p = ticket.S.holes[o.k].p || 0; const hx = lerp(o.a.x, o.b.x, t); const hy = lerp(o.a.y, o.b.y, t) + f(hx); const r = lerp(o.a.r, o.b.r, t); if (p > 0.02) d += punches[o.k](hx, hy, r * p); else m += punches[o.k](hx, hy, r) }
    shape.setAttribute('d', d); weave.setAttribute('d', d); marks.setAttribute('d', m)
    const e = outline({ x0: w - s, x1: w, y1: h, left: perf, right: teeth, corner, bend, W: w, ox: w - s }); sShape.setAttribute('d', e); sWeave.setAttribute('d', e)
    for (const o of E) {
      const far = o.hop ? +(t > 0.3) : t; const q = o.hop ? (far ? clamp((t - o.hop) / 0.16, 0, 1) : 1 - clamp(t / 0.09, 0, 1)) : 1
      const ex = lerp(o.a.x / N.w, o.b.x / B.w, far) * w; const ey = lerp(o.a.y / N.h, o.b.y / B.h, far) * h; const k = lerp(o.a.s, o.b.s, far)
      o.n.style.transform = `translate3d(${ex.toFixed(2)}px,${(ey + f(ex)).toFixed(2)}px,0) rotate(${(Math.atan(dv(ex)) * 57.3).toFixed(2)}deg) scale(${k.toFixed(4)})`; o.n.style.opacity = (lerp(o.a.o, o.b.o, far) * q).toFixed(3)
      if (o.va) vary(o.n, lerp(o.va[0], o.vb[0], far), Math.round(lerp(o.va[1], o.vb[1], far)))
    }
    const lift = held()
    S.rot = lerp(0, S.small ? -2.4 : -2, t) + lift.a * t - leaf * 5.5
    bt.style.transform = `translate3d(${x.toFixed(2)}px,${(y + lift.y * t).toFixed(2)}px,0) rotate(${S.rot.toFixed(3)}deg)`; bt.style.transformOrigin = `${(w / 2).toFixed(1)}px ${h.toFixed(1)}px`
    // tearing opens the perforation from the top, then the stub is yours
    const u = S.tear; stub.style.transformOrigin = `0 ${h}px`; stub.style.transform = `translate3d(${(w - s + S.dx).toFixed(2)}px,${S.dy.toFixed(2)}px,0) rotate(${(u * 15 + (S.spin || 0)).toFixed(2)}deg)`
    stub.style.setProperty('--sw', s + 'px'); stub.style.setProperty('--sh', h + 'px'); stub.style.setProperty('--k', (h / B.h).toFixed(4)); stub.style.setProperty('--on', clamp((t - 0.5) * 2.4, 0, 1)); stub.style.setProperty('--off', clamp(1 - t * 5, 0, 1))
    pic.style.setProperty('--up', S.pop)
  }

  // ---- the crowd: frames from the film, bent into waves ------------------------------------------
  const shots = []; let ready = 0; let step = touch ? 2 : 1; let loading
  function load () {
    if (loading) return loading
    const ids = []; for (let i = 0; i < FRAMES; i += step) ids.push(i)
    const one = i => new Promise(ok => { const n = new Image(); n.onload = () => { (n.decode ? n.decode().catch(() => {}) : Promise.resolve()).then(() => { shots[i] = n; ready++; ok() }) }; n.onerror = ok; n.src = `./img/crowd/${String(i).padStart(2, '0')}.webp` })
    // first a sketch of the whole movement, then the frames between
    loading = (async () => { const first = ids.filter((_, i) => i % 6 === 0); const rest = ids.filter((_, i) => i % 6); await Promise.all(first.map(one)); for (let i = 0; i < rest.length; i += 8) await Promise.all(rest.slice(i, i + 8).map(one)) })()
    return loading
  }
  const nearest = i => { i = clamp(Math.round(i), 0, FRAMES - 1); for (let d = 0; d < FRAMES; d++) { if (shots[i - d]) return shots[i - d]; if (shots[i + d]) return shots[i + d] } }
  const wave = { x: 2, a: 0 }; const hand = { x: 0.5, tx: 0.5, a: 0, ta: 0 }; let time = 0; let head = 0; let dir = 1
  const lift = u => { const g = (c, w) => Math.exp(-(((u - c) / w) ** 2)); return Math.sin(time * 2.1 + u * 8) * 0.007 + hand.a * 0.055 * g(hand.x, 0.075) + wave.a * 0.085 * g(wave.x, 0.1) + S.jump * 0.05 }
  function held () { // the ticket rests on whoever stands under it
    if (!L || S.t < 0.05) return { y: 0, a: 0 }
    const u = x => (x - L.cx) / L.cw; let a = 0; let b = 0; let n = 0
    for (let i = 0; i <= 8; i++) { const v = lift(u(L.B.x + L.B.w * i / 8)); if (i < 4) a += v / 4; if (i > 4) b += v / 4; n += v / 9 }
    return { y: -n * L.ch, a: clamp((a - b) * L.ch / (L.B.w * 0.55) * 57.3, -5, 5) }
  }
  function play (dt) { // arms go up with the crowd; once they hold the ticket, the film runs back and forth
    if (calm) { head = 5; return }
    if (S.t > 0.93 && S.c > 0.995) { head += dir * dt * (15 + S.jump * 14); if (head > (S.small ? 57 : 24)) dir = -1; else if (head < 7) dir = 1 } else head = lerp(head, S.c * (4.4 + Math.sin(time * 4.6) * 1.5), 1 - Math.exp(-dt * 9))
  }
  function people () {
    if (!L) return
    canvas.style.transform = S.enter < 0.999 ? `translate3d(0,${(-(1 - S.enter) * L.vh).toFixed(1)}px,0)` : ''   // they stand on the floor of the window, not of the section
    const { d, vw, ch, cw, cx } = L; const H = ch * 1.12; ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, vw, H)
    if (S.c < 0.004) return
    const fr = nearest(head); if (!fr) return
    const n = Math.ceil(Math.min(cw, vw) / 20); const x0 = Math.max(0, cx); const x1 = Math.min(vw, cx + cw); const y0 = ch * 0.19 + (1 - S.c) * ch * 1.02
    const sw = fr.naturalWidth / cw; ctx.imageSmoothingQuality = 'high'
    for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n; const b = x0 + (x1 - x0) * (i + 1) / n + 0.6; const u = ((a + b) / 2 - cx) / cw; ctx.drawImage(fr, (a - cx) * sw, 0, Math.min((b - a) * sw, fr.naturalWidth - (a - cx) * sw), fr.naturalHeight, a, y0 - lift(u) * ch, b - a, ch * 1.0) }
  }
  if (!touch) { stick.addEventListener('pointermove', e => { if (!L) return; hand.tx = (e.clientX - L.cx) / L.cw; hand.ta = e.clientY > L.cy + L.ch * 0.1 ? 1 : 0 }); stick.addEventListener('pointerleave', () => { hand.ta = 0 }) }

  // ---- what the punch left behind comes down ----------------------------------------------------------
  let chads = []; let raining = false
  const cut = {}; KEYS.forEach(k => { cut[k] = new Path2D(punches[k](0, 0, 1)) })
  function rain () {
    const s = getComputedStyle(document.documentElement); const c = ['--stock', '--room', '--ink'].map(v => s.getPropertyValue(v).trim()).concat('#ffffff')
    const { vw, vh } = L; const n = S.small ? 90 : 170
    for (let i = 0; i < n; i++) chads.push({ k: KEYS[i % 3], c: c[i % c.length], x: Math.random() * vw, y: -30 - Math.random() * vh * 1.1, v: 150 + Math.random() * 170, r: 6 + Math.random() * 8, a: Math.random() * 6.3, w: (Math.random() - 0.5) * 6, f: 2 + Math.random() * 5, s: Math.random() * 6 })
    raining = true
  }
  function fall (dt) {
    if (!raining) return
    const q = rainC.width / L.vw; rx.setTransform(1, 0, 0, 1, 0, 0); rx.clearRect(0, 0, rainC.width, rainC.height)
    chads = chads.filter(o => o.y < L.vh + 40)
    for (const o of chads) { o.y += o.v * dt; o.x += Math.sin(time * 1.6 + o.s) * 26 * dt; o.a += o.w * dt; const flip = Math.cos(time * o.f + o.s); rx.setTransform(q * o.r * Math.cos(o.a), q * o.r * Math.sin(o.a), -q * o.r * Math.sin(o.a) * flip, q * o.r * Math.cos(o.a) * flip, o.x * q, o.y * q); rx.fillStyle = o.c; rx.fill(cut[o.k]) }
    if (!chads.length) raining = false
  }

  // ---- tear here ------------------------------------------------------------------------------------------
  let drag = null
  function off (vx = 260, vy = -240, spin = 190) { // it lets go
    if (S.torn) return
    S.torn = true; root.classList.add('is-torn'); drag = null; ticket.kick(-7)
    const o = { x: S.dx, y: S.dy, r: S.spin || 0 }; const go2 = { t: 0 }
    if (calm) { S.dx = 4000 } else gsap.to(go2, { t: 1.5, duration: 1.5, ease: 'none', onUpdate: () => { const q = go2.t; S.dx = o.x + vx * q; S.dy = o.y + vy * q + 1150 * q * q; S.spin = o.r + spin * q }, onComplete: () => { stub.style.visibility = 'hidden' } })
    if (!calm) { rain(); gsap.timeline().fromTo(wave, { x: 1.15, a: 1 }, { x: -0.2, duration: 1.15, ease: 'none' }).fromTo(wave, { x: -0.2 }, { x: 1.2, duration: 1.15, ease: 'none' }).fromTo(wave, { x: 1.2 }, { x: -0.2, duration: 1.15, ease: 'none' }).set(wave, { a: 0 }); gsap.timeline().to(S, { jump: 1, duration: 0.25, ease: 'power2.out' }).to(S, { jump: 0, duration: 2.6, ease: 'elastic.out(1,0.3)' }) }
    if (S.small) gsap.to(S, { mid: 1, duration: calm ? 0 : 0.9, delay: calm ? 0 : 0.35, ease: 'back.out(1.4)' })
    says(`See you at ${store.time || FALL.time}.`); label()
  }
  function rip () { if (S.torn) return goTo('#end'); if (calm) return off(); gsap.killTweensOf(S, 'tear'); peel = -9; gsap.to(S, { tear: 1, duration: 0.62, ease: 'steps(12)', onComplete: () => off() }); ticket.kick(4) }
  let moved = false; let peel = 0
  go.addEventListener('click', rip)
  stub.addEventListener('pointerdown', e => { if (S.torn || S.t < 0.9) return; drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, vx: 0, vy: 0, t: performance.now() }; moved = false; gsap.killTweensOf(S, 'tear,dx,dy') })
  addEventListener('pointermove', e => {
    if (!drag) return
    const dx = e.clientX - drag.x; const dy = e.clientY - drag.y; const dist = Math.hypot(dx, dy); if (dist > 5) moved = true
    const now = performance.now(); const dt = Math.max(8, now - drag.t); drag.vx = lerp(drag.vx, (e.clientX - drag.lx) / dt * 1000, 0.4); drag.vy = lerp(drag.vy, (e.clientY - drag.ly) / dt * 1000, 0.4); drag.lx = e.clientX; drag.ly = e.clientY; drag.t = now
    const reach = S.small ? 90 : 150; S.tear = clamp(dist / reach, 0, 1)
    if (S.tear >= 1 || drag.free) { if (!drag.free) { drag.free = true; ticket.kick(-5) } S.dx = dx - (dx / dist) * reach * 0.6; S.dy = dy - (dy / dist) * reach * 0.6 }
  })
  const drop = () => { if (!drag) return; const g = drag; if (g.free) off(clamp(g.vx, -900, 900), clamp(g.vy, -900, 500), clamp(g.vx * 0.4, -260, 260) || 120); else if (!moved) rip(); else gsap.to(S, { tear: 0, dx: 0, dy: 0, duration: 0.5, ease: 'back.out(2)' }); drag = null }
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop)
  function whole () { S.torn = false; root.classList.remove('is-torn'); gsap.killTweensOf(S, 'tear,dx,dy,mid'); S.tear = S.dx = S.dy = S.spin = S.mid = 0; stub.style.visibility = ''; says('Look who got a ticket.'); label() }
  const label = () => { go.textContent = S.torn ? 'Dim the lights' : 'Tear the stub' }
  function says (s) { if (h2.textContent === s) return; if (calm || S.enter < 0.5) { h2.textContent = s; return } gsap.timeline().to(h2, { clipPath: 'inset(-10% 0 -10% 100%)', duration: 0.25, ease: 'power2.in' }).add(() => { h2.textContent = s }).fromTo(h2, { clipPath: 'inset(-10% 100% -10% 0)' }, { clipPath: 'inset(-10% -2% -10% 0)', duration: 0.6, ease: 'power3.out' }) }

  // ---- blanks get filled in, and we say so ----------------------------------------------------------------
  let filling = false
  function fill () {
    KEYS.forEach((k, i) => { if (store[k]) setTimeout(() => ticket.punch(k), calm ? 0 : i * 160) }); const miss = KEYS.filter(k => !store[k]); if (!miss.length || filling) return
    filling = true; note.hidden = false
    miss.forEach((k, i) => setTimeout(() => { set({ [k]: k === 'film' ? store.world : FALL[k] }, 'auto'); ticket.punch(k) }, calm ? 0 : 200 + i * 260))
    setTimeout(() => { filling = false }, 1400)
  }
  on((p, why) => {
    if (p.film) film = byId(p.film)
    if (KEYS.some(k => k in p)) { if (why !== 'auto') note.hidden = true; if (S.torn) whole(); if (p.film) S.pop = 0; if (S.on) layout(); else dress.ask() }
  })

  // ---- on stage ------------------------------------------------------------------------------------------------
  const st = stage(root, (p, enter, cover) => {
    S.p = p; S.enter = enter; S.cover = cover; S.on = enter > 0 && cover < 1; if (enter > 0) dress.now()
    if (cover > 0) ticket.hide(true)
    swell(lipE, cover)
    if (enter > 0) load(); if (enter > 0.6 && !S.met) { S.met = true; fill() } if (!enter) S.met = false
    if (enter < 0.999) { S.t = S.want = 0; bt.style.visibility = 'hidden'; ticket.hide(false) }
  }, 0.75)
  gsap.ticker.add((_, ms) => {
    if (!S.on) return
    const dt = Math.min(ms, 50) / 1000; if (!calm) time += dt
    const want = S.enter < 0.999 ? 0 : smooth(clamp(S.p / 0.62, 0, 1)); const k = calm ? 1 : 1 - Math.exp(-dt * 5.5)
    S.t = Math.abs(want - S.t) < 0.0008 ? want : lerp(S.t, want, k); const wc = S.enter ** 0.7 * 0.62 + (S.enter < 0.999 ? 0 : 0.38 * smooth(clamp(S.p / 0.5, 0, 1))); S.c = Math.abs(wc - S.c) < 0.0008 ? wc : lerp(S.c, wc, k * 0.9)
    const showing = S.enter >= 0.999 && (S.t > 0.0005 || want > 0); ticket.hide(showing || S.cover > 0); bt.style.visibility = showing ? 'visible' : 'hidden'; bt.classList.toggle('is-big', S.t > 0.9)
    const up = S.t > 0.86; if (up !== S.up) { S.up = up; gsap.to(S, { pop: up ? 1 : 0, duration: calm ? 0 : up ? 0.9 : 0.3, ease: up ? 'back.out(1.6)' : 'power2.in' }); stick.classList.toggle('is-in', up) } else if (up && !S.pop && !gsap.isTweening(S)) gsap.to(S, { pop: 1, duration: calm ? 0 : 0.9, ease: 'back.out(1.6)' })
    hand.x = lerp(hand.x, hand.tx, 0.12); hand.a = lerp(hand.a, hand.ta, 0.1)
    // it lifts a corner now and then, so you know it can be torn
    if (up && !S.torn && !drag && !calm && (peel += dt) > 3.4) { peel = 0; gsap.timeline().to(S, { tear: 0.3, duration: 0.3, ease: 'power2.out' }).to(S, { tear: 0, duration: 0.8, ease: 'elastic.out(1,0.35)' }) }
    if (S.cover < 1) { draw(); play(dt); people(); fall(dt) }
  })
  film = byId(store.film) || FILMS[0]; layout(); addEventListener('resize', layout); img.addEventListener('load', () => { bt.classList.add('has-pic') })
  return { S, st, load, layout, rip, whole, film: f => { if (!store.film) { film = f; dress.ask() } } }
}
