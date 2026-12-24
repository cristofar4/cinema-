import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Group, Mesh, RepeatWrapping, ShaderMaterial, SRGBColorSpace, Vector3 } from 'three'
import gsap from 'gsap'
import { makeStage } from './gl.js'
import { calm, clamp, lerp, touch, isSmall } from './util.js'

const SEG = 300; const LEN = 22; const T0 = 9.6; const LOOP = 5.4; const TALL = 1.36
const FW = 504; const FH = 500; const FRAMES = 8                          // one frame on the texture
const REPS = LEN / (TALL * FW / FH * FRAMES)

const VERT = 'varying vec2 vUv; varying vec3 vP, vN; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }'
const FRAG = `uniform sampler2D map; uniform float off, reps; uniform vec3 sky, lit; varying vec2 vUv; varying vec3 vP, vN;
void main(){
  vec4 t = texture2D(map, vec2(vUv.x*reps-off, vUv.y));
  float a = clamp((t.a-.5)/max(fwidth(t.a),.0001)+.5,0.,1.); if(a<.03) discard;
  vec3 n = normalize(vN), v = normalize(cameraPosition-vP), c = t.rgb; bool back = !gl_FrontFacing; if(back) n=-n;
  if(back){ float g=dot(c,vec3(.3,.59,.11)); c = mix(vec3(g),c,.6)*.34 + sky*.05; }
  vec3 L = normalize(vec3(-.35,.75,.7)); float d = max(dot(n,L),0.);
  float s = pow(max(dot(n,normalize(L+v)),0.),70.);
  c = c*(.7+.4*d) + lit*s*.2;
  c = mix(c, sky, smoothstep(-1.2,-3.6,vP.z)*.3);
  gl_FragColor = vec4(c,a);
  #include <colorspace_fragment>
}`

/** Close-ups for each film: [centre x, centre y, width], as shares of the picture. */
const CUTS = {
  spider: ['cast', [0.5, 0.5, 1.16], [0.43, 0.21, 0.36], [0.33, 0.43, 0.36], [0.35, 0.9, 0.42]],
  baymax: ['cast', [0.5, 0.5, 2], [0.42, 0.1, 0.66], [0.76, 0.29, 0.6], [0.36, 0.42, 0.9]],
  monkey: ['cast', [0.5, 0.5, 0.98], [0.5, 0.27, 0.5], [0.5, 0.7, 0.5], [0.16, 0.24, 0.4]],
  cantiq: ['cast', [0.5, 0.52, 1.3], [0.31, 0.3, 0.52], [0.84, 0.3, 0.44], [0.5, 0.7, 0.8]],
  carbon: ['cast', [0.5, 0.52, 1.3], [0.62, 0.32, 0.5], [0.42, 0.84, 0.56], [0.36, 0.3, 0.5]],
  jessy: ['cast', [0.5, 0.5, 2.9], [0.44, 0.13, 0.95], [0.78, 0.56, 0.9], [0.5, 0.42, 1.2]],
  gajah: ['poster', [0.5, 0.5, 1], [0.3, 0.24, 0.56], [0.8, 0.68, 0.4], [0.56, 0.6, 0.4]],
  satay: ['poster', [0.5, 0.62, 1], [0.54, 0.42, 0.5], [0.18, 0.62, 0.36], [0.45, 0.6, 0.4]],
  cat: ['poster', [0.5, 0.5, 1], [0.51, 0.88, 0.36], [0.5, 0.42, 0.94], [0.86, 0.86, 0.3]],
  xatra: ['poster', [0.5, 0.6, 1], [0.47, 0.3, 0.42], [0.47, 0.56, 0.6], [0.8, 0.56, 0.4]],
  dark: ['poster', [0.5, 0.62, 1], [0.2, 0.68, 0.42], [0.8, 0.5, 0.44], [0.5, 0.86, 0.42]],
  sword: ['poster', [0.5, 0.7, 1], [0.5, 0.82, 0.6], [0.5, 0.34, 0.5], [0.76, 0.42, 0.5]]
}
const pics = new Map()
const pic = src => { if (!pics.has(src)) pics.set(src, new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src })); return pics.get(src) }

async function print (cv, f) {
  const [kind, ...cuts] = CUTS[f.id]; const img = await pic(`./img/${kind}/${f.id}.webp`)
  const x = cv.getContext('2d'); const W = cv.width; const m = 74; const ih = FH - m * 2; const pad = 15; const iw = FW - pad * 2
  x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, FH); x.fillStyle = '#17120f'; x.fillRect(0, 0, W, FH)
  // edge print, as on real stock
  x.fillStyle = '#f0a13c'; x.font = '640 14px Anybody'; x.textBaseline = 'middle'
  for (let i = 0; i < FRAMES; i++) { x.fillText('HUSH SAFETY FILM', i * FW + 30, 10); x.fillText(`${i + 12}`, i * FW + 30, FH - 9); x.fillText(`${i + 12}A`, i * FW + 270, FH - 9); x.fillText(f.title.toUpperCase(), i * FW + 270, 10) }
  const cell = (i, draw) => { x.save(); x.beginPath(); x.roundRect(i * FW + pad, m, iw, ih, 11); x.clip(); x.translate(i * FW + pad, m); draw(); x.restore() }
  const fill = c => { x.fillStyle = c; x.fillRect(0, 0, iw, ih) }
  const cut = (i, [cx, cy, w], flip) => cell(i, () => {
    const g = x.createRadialGradient(iw / 2, ih * 0.4, 20, iw / 2, ih * 0.4, iw * 0.7); g.addColorStop(0, '#ffffff'); g.addColorStop(0.16, f.wall || f.screen); g.addColorStop(1, f.screen); fill(kind === 'cast' ? f.screen : f.room)
    if (kind === 'cast') { x.globalAlpha = 0.5; x.fillStyle = g; x.fillRect(0, 0, iw, ih); x.globalAlpha = 1 }
    if (!img) return
    const k = iw / (w * img.width); if (flip) { x.translate(iw, 0); x.scale(-1, 1) }
    x.drawImage(img, iw / 2 - cx * img.width * k, ih / 2 - cy * img.height * k, img.width * k, img.height * k)
  })
  const card = (i, bg, ink, lines) => cell(i, () => {
    fill(bg); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'
    lines.forEach((l, n) => { let s = 92; x.font = `900 ${s}px Anybody`; const w = x.measureText(l).width; s = Math.min(118, s * (iw - 70) / w); x.font = `900 ${s}px Anybody`; x.fillText(l, iw / 2, ih / 2 + (n - (lines.length - 1) / 2) * Math.min(s * 0.98, 96) + 5) })
    x.textAlign = 'left'
  })
  cell(0, () => { fill('#f1eadb'); x.strokeStyle = '#17120f'; x.lineWidth = 3; for (const r of [146, 122]) { x.beginPath(); x.arc(iw / 2, ih / 2, r, 0, 7); x.stroke() } x.beginPath(); x.moveTo(0, ih / 2); x.lineTo(iw, ih / 2); x.moveTo(iw / 2, 0); x.lineTo(iw / 2, ih); x.stroke(); x.globalAlpha = 0.14; x.fillStyle = '#17120f'; x.beginPath(); x.moveTo(iw / 2, ih / 2); x.arc(iw / 2, ih / 2, 500, -1.57, 1); x.fill(); x.globalAlpha = 1; x.font = '900 210px Anybody'; x.textAlign = 'center'; x.fillText('2', iw / 2, ih / 2 + 10); x.textAlign = 'left' })
  card(1, f.room, f.screen, f.title.toUpperCase().split(' ').length > 1 ? f.title.toUpperCase().replace('BIG HERO 6', 'BIG HERO\n6').split(f.id === 'baymax' ? '\n' : ' ').filter(Boolean) : [f.title.toUpperCase()])
  cut(2, cuts[0]); cut(3, cuts[1]); cut(4, cuts[2]); cut(5, cuts[1], true); card(6, f.stock, f.ink, ['SCENE', 'MISSING']); cut(7, cuts[3])
  // punch the sprocket holes right through
  x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'
  for (let i = 0; i < FRAMES * 9; i++) { const px = i * FW / 9 + 13; for (const y of [22, FH - 58]) { x.beginPath(); x.roundRect(px, y, 30, 36, 7); x.fill() } }
  x.globalCompositeOperation = 'source-over'
}

export function makeStrip (canvas, { onPins, floor }) {
  const S = { p: 0, enter: 0, px: 0, py: 0, sx: 0, sy: 0, jog: 0 }
  const st = makeStage(canvas, { fov: 30, frame, resize })
  const { scene, camera, renderer } = st
  const cv = document.createElement('canvas'); cv.width = FW * FRAMES; cv.height = FH
  const tex = new CanvasTexture(cv); tex.colorSpace = SRGBColorSpace; tex.wrapS = RepeatWrapping; tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  const geo = new BufferGeometry(); const n = (SEG + 1) * 2; const pos = new BufferAttribute(new Float32Array(n * 3), 3); const nor = new BufferAttribute(new Float32Array(n * 3), 3); const uv = new Float32Array(n * 2); const idx = []
  for (let i = 0; i <= SEG; i++) { uv.set([i / SEG, 1, i / SEG, 0], i * 4); if (i < SEG) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } }
  geo.setAttribute('position', pos); geo.setAttribute('normal', nor); geo.setAttribute('uv', new BufferAttribute(uv, 2)); geo.setIndex(idx)
  const u = { map: { value: tex }, off: { value: 0 }, reps: { value: REPS }, sky: { value: new Color('#6a3fc4') }, lit: { value: new Color('#fff') } }
  const mesh = new Mesh(geo, new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, side: DoubleSide, alphaToCoverage: true })); mesh.frustumCulled = false
  const g = new Group(); g.add(mesh); scene.add(g)

  const X0 = -T0 + 1.62; const rows = []                                 // centre, top edge
  function bend (time) {
    let x = X0; let y = -1.3; let z = 0; const ds = LEN / SEG
    for (let i = 0; i <= SEG; i++) {
      const t = i * ds; const k = clamp((t - T0) / LOOP, 0, 1); const turn = k * k * (3 - 2 * k) * 0.55 + k * 0.45
      const sway = Math.sin(t * 0.62 + time * 0.5) * 0.3 + Math.sin(t * 0.23 - time * 0.33) * 0.16
      const th = sway * (1 - Math.sin(k * Math.PI)) - turn * Math.PI * 2
      const up = 0.09 + Math.sin(k * Math.PI) * 0.335 + Math.sin(t * 0.8 - time * 0.4) * 0.05
      const tl = Math.hypot(1, up); const tx = Math.cos(th) / tl; const ty = up / tl; const tz = Math.sin(th) / tl
      const roll = Math.sin(t * 0.42 + time * 0.36 + 1) * 0.16
      // width direction: upright, square to the path, then rolled a little
      let bx = -ty * tx; let by = 1 - ty * ty; let bz = -ty * tz; const bl = Math.hypot(bx, by, bz); bx /= bl; by /= bl; bz /= bl
      let nx = ty * bz - tz * by; let ny = tz * bx - tx * bz; let nz = tx * by - ty * bx
      const c = Math.cos(roll); const s = Math.sin(roll); const Bx = bx * c + nx * s; const By = by * c + ny * s; const Bz = bz * c + nz * s; nx = nx * c - bx * s; ny = ny * c - by * s; nz = nz * c - bz * s
      const h = TALL / 2; const a = i * 2
      pos.setXYZ(a, x + Bx * h, y + By * h, z + Bz * h); pos.setXYZ(a + 1, x - Bx * h, y - By * h, z - Bz * h); nor.setXYZ(a, nx, ny, nz); nor.setXYZ(a + 1, nx, ny, nz)
      rows[i] = [x, y, z, Bx * h * 0.93, By * h * 0.93, Bz * h * 0.93]
      x += tx * ds * tl; y += ty * ds * tl; z += tz * ds * tl + (k > 0 && k < 1 ? 0.55 * ds / LOOP : 0)
    }
    pos.needsUpdate = nor.needsUpdate = true
  }
  const WIDE = [T0 - 4.02, T0 - 2.62, T0 - 0.95, T0 + LOOP + 1.66]; const TALLP = [T0 - 2.05, T0 - 0.8, T0 + 0.36, T0 + LOOP + 1.4]; const v = new Vector3() // the last one hangs underneath

  function resize (s) {
    s.tall = isSmall() || s.w / s.h < 0.9; const low = floor(); const vis = s.tall ? 6.8 * clamp(0.63 / ((low - 90) / s.h), 1, 1.3) : Math.max(5.7, 8.1 / (s.w / s.h)); s.vis = vis; s.lift = 0
    camera.position.set(0, 0, vis / 2 / Math.tan(camera.fov * Math.PI / 360)); camera.lookAt(0, 0, 0)
    // the film slopes down to the left: keep that end off the words
    camera.updateMatrixWorld(); bend(0); place(s, 1); let deep = 0
    for (const r of rows) { v.set(r[0] - r[3], r[1] - r[4], r[2] - r[5]).applyMatrix4(g.matrixWorld).project(camera); if (v.x > -1.02 && v.x < (s.tall ? 0 : -0.4)) deep = Math.max(deep, (0.5 - v.y * 0.5) * s.h) }
    s.lift = clamp((deep - low + (s.tall ? 14 : 8)) / s.h * vis, 0, 0.8)
  }
  function place (s, e) {
    g.rotation.set(S.sy * 0.1, S.sx * 0.2, s.tall ? 0.38 : 0); g.position.set((1 - e) * -7 + (s.tall ? -0.95 : 0), (s.tall ? -0.13 : -0.12) + (s.lift || 0) + (1 - e) * -1.6, s.tall ? -0.4 : 0); g.updateMatrixWorld()
  }
  let clock = 0
  function frame (s, time, dt) {
    const k = 1 - Math.exp(-dt * 4); S.sx = lerp(S.sx, S.px, k); S.sy = lerp(S.sy, S.py, k)
    if (!calm) clock += dt
    bend(clock); const e = 1 - (1 - S.enter) ** 3
    u.off.value = -(S.p * 0.62 + (1 - e) * 0.9 + S.jog + clock * 0.006)
    place(s, e)
    onPins((s.tall ? TALLP : WIDE).map((t, n) => { const i = t / LEN * SEG; const a = rows[Math.floor(i)]; const b = rows[Math.floor(i) + 1]; const q = i % 1; const e = n === 3 ? -1 : 1; v.set(lerp(a[0], b[0], q) + a[3] * e, lerp(a[1], b[1], q) + a[4] * e, lerp(a[2], b[2], q) + a[5] * e).applyMatrix4(g.matrixWorld).project(camera); return [(v.x * 0.5 + 0.5) * s.w, (0.5 - v.y * 0.5) * s.h] }), e, s.tall)
    s.dirty = true
  }
  if (!touch) addEventListener('pointermove', e => { S.px = e.clientX / innerWidth - 0.5; S.py = e.clientY / innerHeight - 0.5 })
  st.begin()
  let job = 0
  return {
    st, S,
    async film (f) { const me = ++job; await document.fonts.ready; const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; await print(o, f); if (me !== job) return; const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(o, 0, 0); tex.needsUpdate = true; if (!calm) gsap.fromTo(S, { jog: S.jog }, { jog: S.jog + 0.5, duration: 1.4, ease: 'power3.out' }) },
    run () { if (!calm) gsap.to(S, { jog: S.jog + 0.42, duration: 1.3, ease: 'power3.inOut' }) },
    sky (c) { const to = new Color(c); gsap.to(u.sky.value, { r: to.r, g: to.g, b: to.b, duration: calm ? 0 : 1 }) }
  }
}
