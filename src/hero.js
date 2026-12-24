import gsap from 'gsap'
import { $, $$, el, clamp, calm, touch, store, set, stretch, vary, goTo, isSmall, isLow } from './util.js'
import { STARS, runtime } from './data.js'
import { veil } from './scroll.js'

// Where each lead stands on the screen, and how they arrive.
// h: height against the screen, w: width against the viewport on phones.
const CAST = {
  spider: { h: 1.13, x: 0.5, y: 0.075, clip: 'none', fx: 'swing', say: 'r', s: { w: 1.24, x: 0.5, y: 0.03 } },
  baymax: { h: 1.12, x: 0.5, y: 0.055, clip: 'none', fx: 'inflate', s: { w: 0.98, x: 0.53, y: 0.03 } },
  monkey: { h: 1.1, x: 0.725, y: 0, clip: 'in', fx: 'rise', stack: 0.485, edge: 0.1, s: { front: 1.05, x: 0.5, y: 0 } },
  cantiq: { h: 1.05, x: 'right', y: 0, clip: 'in', fx: 'flash', stack: 0.5, edge: 0.03, s: { w: 1.04, x: 'right', y: 0 } },
  carbon: { h: 1.1, x: 0.565, y: 0, clip: 'pop', fx: 'boot', s: { w: 1.2, x: 0.5, y: 0 } },
  jessy: { h: 1.2, x: 0.5, y: 0, clip: 'pop', fx: 'drop', s: { w: 0.74, x: 0.5, y: 0 } }
}
const HOLD = 6.6

export function initHero ({ ticket, onWorld }) {
  const root = $('#tonight .stick'); const stage = $('.hero-stage', root); const band = $('.hero-band', root); const roster = $('.roster', root)
  const G = {}; const small = () => G.small; const shade = veil(stage)
  let cur = -1; let busy = false; let seen = true; let held = false; let paused = calm; let zi = 1

  // ---- build --------------------------------------------------------------
  const scenes = STARS.map((f, i) => {
    const n = el('div', `scene fx-${CAST[f.id].fx}${CAST[f.id].say ? ' say-r' : ''}`); n.style.setProperty('--screen', f.screen); n.style.setProperty('--room', f.room)
    n.innerHTML = `
      <div class="ti ti-out"></div>
      <div class="scr">
        <svg class="leader"><circle/><circle/><path/></svg><div class="sweep"></div>
        <div class="ti ti-in"></div>
        <div class="blink"></div>
      </div>
      <div class="act-clip"><div class="act"><div class="act-fx"><img src="./img/cast/${f.id}.webp" alt="" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async" draggable="false">${f.id === 'spider' ? '<i class="web"></i>' : ''}</div></div></div>
      <p class="say"><span>${f.line}</span><small>${runtime(f.mins)}<i></i>${f.note}</small></p>`
    stage.append(n)
    return { f, c: CAST[f.id], n, out: $('.ti-out', n), inn: $('.ti-in', n), scr: $('.scr', n), clip: $('.act-clip', n), act: $('.act', n), fx: $('.act-fx', n), img: $('img', n), leader: $('.leader', n), sweep: $('.sweep', n), blink: $('.blink', n), say: $('.say', n), wd: [] }
  })
  const faces = STARS.map((f, i) => {
    const b = el('button', 'face', `<span class="face-i" style="background:${f.screen}"><img src="./img/face/${f.id}.webp" alt="" width="92" height="92"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" pathLength="100"/></svg></span><span class="face-t"><span><b>${f.title}</b><small>${runtime(f.mins)}</small></span></span>`)
    b.type = 'button'; b.setAttribute('aria-label', `Show ${f.title}`); vary($('b', b), Math.min(100, stretch(f.title, 116, 15.5, 740).wdth), 740); b.addEventListener('click', () => { show(i, true) }); roster.append(b); return b
  })

  // ---- measure ---------------------------------------------------------------
  function layout () {
    const vw = root.clientWidth; const vh = root.clientHeight; G.small = isSmall(); G.low = isLow(); G.vw = vw; G.vh = vh
    const bh = band.offsetHeight
    G.x = G.small ? 10 : vw * 0.085; G.w = vw - 2 * G.x
    G.y = G.small ? 84 : G.low ? 66 : clamp(vh * 0.145, 104, 150); G.h = vh - bh - G.y
    G.toe = G.small ? 14 : roster.offsetTop - 14      // how far a foot may step out of the screen before it lands on the buttons
    G.sag = G.small ? 10 : Math.min(34, G.w * 0.026)
    const { x, y, w, h, sag } = G; const m = x + w / 2
    const top = `M${x} ${y}Q${m} ${y + 2 * sag} ${x + w} ${y}`; const bot = `L${x + w} ${y + h}Q${m} ${y + h - 2 * sag} ${x} ${y + h}Z`
    root.style.setProperty('--in', `path("${top}${bot}")`)
    root.style.setProperty('--pop', `path("M${x} ${-vh}L${x + w} ${-vh}${bot}")`)
    root.style.setProperty('--sx', x + 'px'); root.style.setProperty('--sy', y + 'px'); root.style.setProperty('--sb', vh - y - h + 'px')
    G.cx = m; G.cy = y + h * 0.5; G.R = Math.hypot(vw, vh)
    scenes.forEach(place)
    if (cur >= 0) scenes[cur].wd.forEach((l, i) => setLine(scenes[cur], i, l.to))
  }
  function place (s) {
    const { vw, x, y, w, h } = G; const c = s.c; const p = G.small ? { ...c, ...c.s } : c
    // the lead
    const ratio = { spider: 1540 / 1120, baymax: 912 / 1200, monkey: 1522 / 1120, cantiq: 1224 / 1150, carbon: 981 / 885, jessy: 463 / 938 }[s.f.id]
    let ah = h * p.h; let aw = ah * ratio
    if (G.small) { aw = p.front ? h * p.front * ratio : Math.min(vw * p.w, h * 0.74 * ratio); ah = aw / ratio } else {
      ah = Math.min(ah, y + h + h * p.y - (G.low ? 60 : 92)); aw = ah * ratio      // heads stay under the ticket
      if (aw > w * 0.92) { aw = w * 0.92; ah = aw / ratio }
    }
    const ax = p.x === 'right' ? x + w - aw + 1 : x + w * p.x - aw / 2
    Object.assign(s.act.style, { width: aw + 'px', height: ah + 'px', left: ax + 'px', top: y + h - ah + Math.min(h * p.y, Math.max(G.toe, 8)) + 'px' })
    s.clip.style.clipPath = p.clip === 'in' ? 'var(--in)' : p.clip === 'pop' ? 'var(--pop)' : 'none'
    // giant title, twice: room colour on the screen, screen colour in the room
    const stack = G.small || c.stack; const lines = stack ? s.f.lines : [s.f.lines.join(s.f.lines[0].endsWith('-') || s.f.id === 'carbon' ? '' : ' ')]
    const sf = G.low ? 14 : clamp(vw * 0.013, 16, 20); const sayTop = y + h - (G.low ? 26 : 40) - sf * 2.44 - (G.low ? 19 : 26)      // the small line keeps its place: two rows and the running time
    const size = G.small ? h * 0.235 : stack ? Math.min(h * 0.4, (sayTop - 20 - y) / 1.545) : h * 0.47
    const left = G.small ? 4 : stack ? vw * 0.022 : vw * 0.0175
    const width = G.small ? vw - 8 : stack ? Math.min(vw * c.stack, ax + aw * c.edge + vw * 0.016 - left) : vw * 0.965      // it slips behind the figure, but no letter gets lost
    if (s.key !== lines.join('|')) { s.key = lines.join('|'); for (const t of [s.out, s.inn]) t.innerHTML = lines.map(l => `<span>${l}</span>`).join('') }
    s.wd = lines.map(l => { const q = stretch(l, width, size); return { to: q.wdth, size: q.size, now: q.wdth } })
    const lh = 0.735
    const tall = s.wd.reduce((a, l) => a + l.size * lh, 0) + (lines.length - 1) * size * 0.075
    const mid = G.small ? (p.front ? y + h * 0.76 : Math.max(y + h * 0.36, y + 68 + tall / 2)) : Math.min(y + h * (stack ? 0.5 : 0.55), sayTop - (G.low ? 9 : 16) - tall / 2)
    s.n.classList.toggle('is-front', !!(G.small && p.front))
    for (const t of [s.out, s.inn]) { t.style.left = left + 'px'; t.style.width = width + 'px'; t.style.top = mid - tall / 2 + 'px'; [...t.children].forEach((n, i) => { n.style.fontSize = s.wd[i].size + 'px'; n.style.height = s.wd[i].size * lh + 'px'; n.style.marginTop = i ? size * 0.075 + 'px' : 0; vary(n, s.wd[i].now) }) }
    // film leader rings
    const cs = $$('circle', s.leader); const r = h * 0.43
    cs.forEach((n, i) => { n.setAttribute('cx', G.cx); n.setAttribute('cy', G.cy); n.setAttribute('r', r * (i ? 0.84 : 1)) })
    $('path', s.leader).setAttribute('d', `M0 ${G.cy}H${vw}M${G.cx} 0V${G.vh}`)
  }
  const setLine = (s, i, v) => { s.wd[i].now = v; if (s.out.children[i]) { vary(s.out.children[i], v); vary(s.inn.children[i], v) } }

  /** Pie slice from twelve o'clock, as a clip-path. */
  function slice (a) {
    if (a <= 0) return 'polygon(0 0,0 0,0 0)'
    if (a >= 360) return 'none'
    const { cx, cy, R } = G; const p = [`${cx}px ${cy}px`]; const at = d => { const r = d * Math.PI / 180; return `${(cx + Math.sin(r) * R * 1.1).toFixed(1)}px ${(cy - Math.cos(r) * R * 1.1).toFixed(1)}px` }
    for (let t = 0; t < a; t += 15) p.push(at(t))
    p.push(at(a)); return `polygon(${p.join(',')})`
  }

  // ---- entrances -----------------------------------------------------------------
  const enter = {
    swing (s, tl, t) { tl.fromTo(s.fx, { rotation: 62 }, { rotation: 0, duration: 2.3, ease: 'elastic.out(1,0.62)' }, t).fromTo(s.fx, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, t) },
    inflate (s, tl, t) {
      tl.fromTo(s.fx, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, t)
        .fromTo(s.fx, { scaleY: 0.02 }, { scaleY: 1, duration: 1.7, ease: 'elastic.out(1,0.42)' }, t).fromTo(s.fx, { scaleX: 0.5 }, { scaleX: 1, duration: 1.9, ease: 'elastic.out(1,0.34)' }, t)
    },
    rise (s, tl, t) { tl.fromTo(s.fx, { autoAlpha: 1, yPercent: 104 }, { yPercent: 0, duration: 1.25, ease: 'expo.out' }, t) },
    flash (s, tl, t) {
      tl.set(s.fx, { autoAlpha: 0 }, 0).fromTo(s.blink, { opacity: 0 }, { opacity: 1, duration: 0.05 }, t).set(s.fx, { autoAlpha: 1 }, t + 0.06).to(s.blink, { opacity: 0, duration: 0.7, ease: 'power2.out' }, t + 0.1)
        .fromTo(s.fx, { scale: 1.12, transformOrigin: '70% 60%' }, { scale: 1, duration: 1.1, ease: 'expo.out' }, t + 0.06)
    },
    boot (s, tl, t) { tl.fromTo(s.fx, { opacity: 0, autoAlpha: 0 }, { keyframes: { autoAlpha: [0, 0.9, 0.08, 1, 0.3, 0.3, 1], ease: 'steps(1)' }, duration: 0.62 }, t).fromTo(s.fx, { x: 0 }, { keyframes: { x: [0, -10, 7, 0, 4, 0], ease: 'steps(1)' }, duration: 0.55 }, t) },
    drop (s, tl, t) {
      tl.set(s.fx, { autoAlpha: 1 }, t).fromTo(s.fx, { y: -G.vh * 1.1, scaleY: 1.12 }, { y: 0, duration: 0.36, ease: 'power3.in' }, t)
        .to(s.fx, { scaleY: 0.93, scaleX: 1.05, duration: 0.07 }, t + 0.36).to(s.fx, { scaleY: 1, scaleX: 1, duration: 0.9, ease: 'elastic.out(1,0.38)' }, t + 0.43)
        .fromTo(stage, { y: 0 }, { y: 11, duration: 0.05 }, t + 0.36).to(stage, { y: 0, duration: 0.9, ease: 'elastic.out(1.2,0.28)' }, t + 0.41)
    }
  }

  // ---- the show ----------------------------------------------------------------------
  const clock = { a: 0 }
  let timer
  function run () {
    timer?.kill(); clock.a = 0
    timer = gsap.to(clock, { a: 360, duration: HOLD, ease: 'none', paused: true, onUpdate: hand, onComplete: () => show((cur + 1) % scenes.length) })
    hand(); gate()
  }
  let lastA = -1
  function hand () {
    const a = Math.round(clock.a / 3) * 3; if (a === lastA) return; lastA = a
    const s = scenes[cur]; if (s) s.sweep.style.clipPath = slice(Math.min(a, 359))
    faces[cur]?.style.setProperty('--p', clock.a / 3.6)
  }
  const gate = () => { if (!timer) return; (seen && !held && !paused && !document.hidden) ? timer.play() : timer.pause() }

  function show (i, byHand) {
    if (i === cur || busy) return
    const s = scenes[i]; const old = scenes[cur]; const first = !old
    cur = i; busy = true; timer?.pause(); lastA = -1
    faces.forEach((b, n) => { b.classList.toggle('on', n === i); b.setAttribute('aria-pressed', n === i); b.style.setProperty('--p', 0) })
    s.n.style.zIndex = ++zi; s.n.style.display = 'block'; s.sweep.style.clipPath = slice(0)
    gsap.killTweensOf([s.fx, s.act, s.n])
    const d = calm ? 0 : byHand ? 0.62 : 0.8
    const tl = gsap.timeline({ onComplete: () => { if (old) old.n.style.display = 'none'; busy = false; run() } })
    const w = { a: 0 }
    s.n.style.clipPath = slice(0)
    if (!calm) gsap.set(s.fx, { autoAlpha: 0 })
    tl.to(w, { a: 360, duration: d, ease: 'power2.inOut', onUpdate: () => { s.n.style.clipPath = slice(w.a) }, onComplete: () => { s.n.style.clipPath = 'none' } }, 0)
    tl.add(() => onWorld(s.f), d * 0.35)
    if (calm) gsap.set(s.fx, { autoAlpha: 1, clearProps: 'transform' })
    else {
      s.wd.forEach((l, n) => { const o = { v: 50 }; setLine(s, n, 50); tl.to(o, { v: l.to, duration: 1.05, ease: 'expo.out', onUpdate: () => setLine(s, n, o.v) }, d * 0.42 + n * 0.08) })
      const sub = gsap.timeline(); enter[s.c.fx](s, sub, 0)
      tl.add(() => { sub.play() }, d * (s.c.fx === 'swing' ? 0.72 : 0.86)); sub.pause()
      tl.fromTo(s.say, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out' }, d + 0.15)
    }
    if (first) tl.add(() => root.classList.add('is-on'), 0)
    // warm up the next picture
    const nx = scenes[(i + 1) % scenes.length]; nx.img.loading = 'eager'
  }

  // ---- hands on ------------------------------------------------------------------------
  if (!touch && !calm) {
    const q = scenes.map(s => ({ x: gsap.quickTo(s.act, 'x', { duration: 0.9, ease: 'power3' }), y: gsap.quickTo(s.act, 'y', { duration: 0.9, ease: 'power3' }), t: [s.out, s.inn].map(t => gsap.quickTo(t, 'x', { duration: 1.1, ease: 'power3' })) }))
    root.addEventListener('pointermove', e => {
      const x = e.clientX / G.vw - 0.5; const y = e.clientY / G.vh - 0.5; const p = q[cur]; if (!p) return
      p.x(x * 46); p.y(y * 16); p.t.forEach(f => f(x * -26))
    })
  }
  roster.addEventListener('pointerenter', () => { if (!touch) { held = true; gate() } }); roster.addEventListener('pointerleave', () => { held = false; gate() })
  roster.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { held = true; gate() } }); roster.addEventListener('focusout', () => { held = false; gate() })
  roster.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const i = (faces.indexOf(document.activeElement) + d + faces.length) % faces.length; faces[i].focus(); show(i, true) } })
  let sx = null
  stage.addEventListener('pointerdown', e => { sx = e.clientX }); addEventListener('pointerup', e => { if (sx != null && Math.abs(e.clientX - sx) > 46) show((cur + (e.clientX < sx ? 1 : -1) + scenes.length) % scenes.length, true); sx = null })
  document.addEventListener('visibilitychange', gate)
  const pb = $('.pause', root)
  const pl = () => { pb.setAttribute('aria-label', paused ? 'Play the programme' : 'Pause the programme'); pb.classList.toggle('is-paused', paused) }
  pb.addEventListener('click', () => { paused = !paused; pl(); gate() }); pl()
  $('.pick', root).addEventListener('click', () => { set({ film: scenes[cur].f.id }, 'hero'); setTimeout(() => goTo('#time'), calm ? 0 : 620) })

  // ---- three, two, one ---------------------------------------------------------------------
  function intro (done) {
    const n = el('div', 'scene lead', '<div class="scr"><svg class="leader"><circle/><circle/><path/></svg><div class="sweep"></div><b class="count">3</b></div>')
    stage.append(n); n.style.display = 'block'
    const r = G.h * 0.43; $$('circle', n).forEach((c, i) => { c.setAttribute('cx', G.cx); c.setAttribute('cy', G.cy); c.setAttribute('r', r * (i ? 0.84 : 1)) }); $('path', n).setAttribute('d', `M0 ${G.cy}H${G.vw}M${G.cx} 0V${G.vh}`)
    const b = $('.count', n); const sw = $('.sweep', n); b.style.left = G.cx + 'px'; b.style.top = G.cy + 'px'; b.style.fontSize = G.h * 0.62 + 'px'
    const tl = gsap.timeline({ onComplete: () => { done(); setTimeout(() => n.remove(), 1400) } })
    ;[3, 2, 1].forEach((k, i) => { const o = { a: 0 }; tl.add(() => { b.textContent = k }, i * 0.42).to(o, { a: 359, duration: 0.42, ease: 'none', onUpdate: () => { sw.style.clipPath = slice(Math.round(o.a / 15) * 15) } }, i * 0.42) })
  }

  layout(); addEventListener('resize', layout)
  return {
    layout, start: skip => { if (skip || calm) { show(0) } else intro(() => show(0)) },
    visible: v => { if (v !== seen) { seen = v; gate() } },
    cover: p => { shade.style.opacity = (p * 0.72).toFixed(3); if (!calm) stage.style.transform = p > 0 && p < 1 ? `translate3d(0,${(-p * 11).toFixed(2)}%,0)` : '' ; root.style.visibility = p >= 1 ? 'hidden' : '' },
    current: () => scenes[cur]?.f || STARS[0]
  }
}
