import { BoxGeometry, CanvasTexture, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Raycaster, ShaderMaterial, SRGBColorSpace, Vector2 } from 'three'
import gsap from 'gsap'
import { makeStage, picture, sheet } from './gl.js'
import { clamp, lerp, smooth, calm, touch, isSmall } from './util.js'

const H = 3; const W = 2.279; const T = 0.17; const GAP = 0.74

const VERT = `varying vec2 vUv; varying vec3 vW; varying vec3 vN;
void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`
const FRAG = `uniform sampler2D map; uniform vec3 bg, tint; uniform float useMap, mirror, ready; varying vec2 vUv; varying vec3 vW; varying vec3 vN;
void main(){
  vec3 c = tint; if(useMap>.5) c = mix(tint, texture2D(map,vUv).rgb, ready);
  c *= .74 + .26*abs(normalize(vN).z);
  float deep = smoothstep(-.55,-2.5,vW.z);
  c = mix(c,bg,deep*.96);
  if(mirror>.5) c = mix(c,bg,clamp(.66 - vW.y*.62,0.,1.));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`

function spine (f, aniso) {
  const c = document.createElement('canvas'); c.width = 112; c.height = 1976; const x = c.getContext('2d')
  x.fillStyle = f.stock; x.fillRect(0, 0, c.width, c.height)
  x.translate(56, 0); x.rotate(Math.PI / 2); x.fillStyle = f.ink; x.textBaseline = 'middle'
  x.font = '850 66px Anybody'; x.fillText(f.title, 70, 3)
  x.font = '650 40px Anybody'; x.textAlign = 'right'; x.fillText(f.note, c.height - 64, 3)
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = aniso; return t
}

export function makeCorridor (canvas, films, { onFocus, onHover, onPress, edges }) {
  const n = films.length
  const S = { f: 0, enter: 0, px: 0, py: 0, sx: 0, sy: 0, hover: -1, tap: 0, stampAt: -1 }
  const st = makeStage(canvas, { fov: 32, frame, resize })
  const { scene, camera, renderer } = st
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  const bg = new Color('#cfe9fb'); const walls = films.map(f => new Color(f.wall))
  const shared = { bg: { value: bg } }
  const mat = (tint, map, mirror) => new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: mirror ? DoubleSide : 0, uniforms: { ...shared, map: { value: map }, tint: { value: new Color(tint) }, useMap: { value: map === undefined ? 0 : 1 }, mirror: { value: mirror ? 1 : 0 }, ready: { value: 0 } } })

  // box faces: 0 spine (+x), 1 far edge, 2 top, 3 bottom, 4 front, 5 back
  const box = new BoxGeometry(W, H, T); box.translate(-W / 2, H / 2, 0)
  box.groups = box.groups.filter(g => g.materialIndex !== 2 && g.materialIndex !== 3)              // eye level is below the top edge: nobody sees those
  const uv = box.attributes.uv; for (let i = 16; i < 24; i++) uv.setY(i, 1 - uv.getY(i))              // the poster faces read from the top down
  // soft contact shadow, drawn once and shared
  const sc = document.createElement('canvas'); sc.width = 256; sc.height = 64; const sx = sc.getContext('2d'); sx.shadowColor = '#000'; sx.shadowBlur = 20; sx.shadowOffsetX = 600; sx.fillRect(24 - 600, 24, 208, 16)
  const shTex = new CanvasTexture(sc); const shGeo = new PlaneGeometry(W + 0.5, 0.95); shGeo.rotateX(-Math.PI / 2); shGeo.translate(-W / 2, 0.004, 0)

  const slabs = films.map((f, i) => {
    const g = new Group(); const sp = spine(f, aniso)
    const poster = mat(f.screen, null); const posterM = mat(f.screen, null, true)
    const edge = mat(f.room); const sm = mat(f.stock, sp); sm.uniforms.ready.value = 1; const smM = mat(f.stock, sp, true); smM.uniforms.ready.value = 1; const edgeM = mat(f.room, undefined, true); const top = mat(f.stock); const topM = mat(f.stock, undefined, true)
    const a = new Mesh(box, [sm, edge, top, edge, poster, poster]); const b = new Mesh(box, [smM, edgeM, topM, edgeM, posterM, posterM]); b.scale.y = -1
    const sh = new Mesh(shGeo, new MeshBasicMaterial({ map: shTex, color: f.room, transparent: true, opacity: 0.34, depthWrite: false })); sh.renderOrder = 2
    a.userData.i = i; g.add(a, b, sh); scene.add(g)
    return { f, g, a, sh, poster, posterM, open: 0, lift: 0, peek: 0, x: 0 }
  })
  // load from the middle of the view outwards
  const hang = async s => {
    const p = await picture(`./img/poster/${s.f.id}.webp`, touch ? 640 : 0); if (!p) return
    const t = sheet(p, aniso); renderer.initTexture(t); p.close?.()
    for (const m of [s.poster, s.posterM]) { m.uniforms.map.value = t; gsap.to(m.uniforms.ready, { value: 1, duration: 0.5, onUpdate: () => { st.dirty = true } }) }
  }
  slabs.forEach((s, i) => setTimeout(hang, i * 60, s))
  st.gone = () => slabs.forEach(s => { for (const m of [s.poster, s.posterM]) { gsap.killTweensOf(m.uniforms.ready); m.uniforms.ready.value = 0; m.uniforms.map.value = null } }); st.back = () => slabs.forEach(hang)

  function resize (s) {
    // wide: posters take 63% of the height. tall: the open poster fits the width.
    const tall = isSmall() || s.w / s.h < 0.9; const [under, over] = edges()                // the row stands between the title and the caption
    s.foot = Math.min(tall ? 0.716 : 0.832, (over - (tall ? 12 : 8)) / s.h)                  // where the floor line sits, as a share of the height
    const vis = Math.max(tall ? 4.6 : 4.92, (tall ? 2.86 : 3.5) / (s.w / s.h), 3.1 * s.h / (s.foot * s.h - under - (tall ? 16 : 8)))
    s.dist = vis / 2 / Math.tan(s.camera.fov * Math.PI / 360); s.vis = vis
  }

  const ray = new Raycaster(); const mouse = new Vector2()
  function pick (e) {
    const r = canvas.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1)
    ray.setFromCamera(mouse, camera); const h = ray.intersectObjects(slabs.map(s => s.a)); return h.length ? h[0].object.userData.i : -1
  }
  if (!touch) {
    canvas.parentElement.addEventListener('pointermove', e => { S.px = e.clientX / innerWidth - 0.5; S.py = e.clientY / innerHeight - 0.5; const h = e.target.closest('a,button') ? -1 : pick(e); if (h !== S.hover) { S.hover = h; onHover(h) } })
    canvas.parentElement.addEventListener('pointerleave', () => { S.hover = -1; onHover(-1) })
  }
  let down = null
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY] })
  canvas.addEventListener('click', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return; const i = pick(e); if (i >= 0) onPress(i) })

  let shown = -1; let key = ''
  function frame (s, time, dt) {
    const k = 1 - Math.exp(-dt * 5)
    S.sx = lerp(S.sx, S.px, k); S.sy = lerp(S.sy, S.py, k)
    // each film holds the middle for a moment before the next one swings in
    const i0 = Math.floor(S.f); const t = S.f - i0; const e = clamp((t - 0.2) / 0.6, 0, 1); const f = i0 + smooth(e)
    let moving = false
    slabs.forEach((b, i) => { const p = S.hover === i ? 1 : 0; const v = lerp(b.peek, p, 1 - Math.exp(-dt * 9)); if (Math.abs(v - b.peek) > 0.0005) moving = true; b.peek = v })
    const now = `${f.toFixed(4)}|${S.enter.toFixed(3)}|${S.sx.toFixed(4)}|${S.sy.toFixed(4)}|${S.tap.toFixed(3)}`
    if (now === key && !moving) return
    key = now; s.dirty = true

    // the row is a loop: whatever is far off to one side waits on the other
    const j0 = Math.floor(f); let x = 0; const mid = {}; const half = n >> 1
    for (let k = -half; k < n - half; k++) {
      const i = (j0 + k + n * 2) % n; const b = slabs[i]; const away = Math.abs(j0 + k - f)
      const o = smooth(clamp(1 - away, 0, 1)); const peek = b.peek * (1 - o)
      const a = lerp(90, 7, o) - peek * 26; const c = Math.cos(a * Math.PI / 180) * W
      b.g.rotation.y = -a * Math.PI / 180; x += GAP + c * 1.05; b.x = x; mid[k] = x - c / 2
      const rise = calm ? 0 : 1 - smooth(clamp(S.enter * 1.9 - Math.min(away, 5) * 0.16, 0, 1))
      b.g.position.set(0, -rise * 3.6, o * 0.42 + peek * 0.4 + (S.stampAt === i ? S.tap * 0.35 : 0))
      b.sh.material.opacity = 0.34 * (1 - rise); b.g.visible = away < half - 0.4
    }
    const fr = f - j0; const j = j0 % n; const q = (j + 1) % n; const cam = lerp(mid[0], mid[1], fr)
    slabs.forEach(b => { b.g.position.x = b.x - cam })
    bg.copy(walls[j]).lerp(walls[q], fr)
    // eye level is off centre so the floor shows
    const eye = 1.62; camera.position.set(S.sx * 0.95, eye - S.sy * 0.35, s.dist)
    camera.lookAt(S.sx * 0.25, eye, 0)
    camera.setViewOffset(s.w, s.h, 0, -(s.foot - 0.5 - eye / s.vis) * s.h, s.w, s.h)
    const nr = Math.round(f) % n; onFocus(nr !== shown ? nr : -1, bg, j, q, fr); shown = nr
  }
  st.begin()
  return {
    st, S, stamp (i) { S.stampAt = i; gsap.fromTo(S, { tap: 0 }, { tap: 1, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out' }) },
    set f (v) { S.f = v }, get f () { return S.f }, set enter (v) { S.enter = v }
  }
}
