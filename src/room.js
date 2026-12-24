import { AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DataTexture, DoubleSide, Float32BufferAttribute, InstancedMesh, LinearFilter, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import gsap from 'gsap'
import { makeStage, picture, sheet } from './gl.js'
import { calm, clamp, lerp, smooth, touch, isSmall } from './util.js'
import { COLS, FRONT, HAT, PITCH, REGULARS, RISE, ROWS, SCREEN, STEP, code, place, taken } from './seats.js'

// Light comes from one place, the picture. Three points across it stand in for a soft box.
const LIGHT = `uniform vec3 beam; uniform float glow, house;
vec3 lit(vec3 base, vec3 p, vec3 n, float sheenAmt){
  float l=0.; for(int i=-1;i<=1;i++){ vec3 d=vec3(float(i)*4.4,3.9,.4)-p; float q=dot(d,d); l+=max(dot(n,d*inversesqrt(q))*.88+.12,0.)*70./(34.+q); } l/=3.;
  vec3 v=normalize(cameraPosition-p); float s=pow(1.-max(dot(n,v),0.),3.);
  vec3 warm=vec3(1.,.72,.46)*house*(.34+.5*max(n.y,0.)+.16*max(n.z,0.));
  return base*(vec3(.05)+beam*glow*l*1.75+warm) + (beam*glow*l*.55 + warm*.05)*s*sheenAmt;
}`
const SEAT_V = 'varying vec3 vN, vW, vC; varying float vA; void main(){ vA=smoothstep(.05,.95,position.y)*.75+.25; mat4 m=modelMatrix*instanceMatrix; vec4 w=m*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(m)*normal); vC=instanceColor; gl_Position=projectionMatrix*viewMatrix*w; }'
const SEAT_F = `varying vec3 vN, vW, vC; varying float vA; ${LIGHT} void main(){ gl_FragColor=vec4(lit(vC,vW,normalize(vN),1.9)*vA,1.);
#include <colorspace_fragment>
}`
const WALL_V = 'varying vec3 vN, vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }'
const WALL_F = `varying vec3 vN, vW; uniform vec3 base; uniform float ribs; ${LIGHT}
void main(){ vec3 n=normalize(vN); vec3 b=base; if(ribs>.5){ float r=fract(vW.z*1.55); float e=smoothstep(0.,.1,r)*smoothstep(1.,.62,r); n=normalize(n+vec3(0.,0.,(r-.5)*-1.1)); b*=.35+.8*e; b*=smoothstep(9.2,3.,vW.y)*.75+.35; }
  gl_FragColor=vec4(lit(b,vW,n,.25),1.);
#include <colorspace_fragment>
}`

/** Leads stand in front of the screen: [height against the screen, x -.5 to .5, drop below the edge]. */
const STAND = { spider: [1.12, -0.04, 0.05], baymax: [1.1, 0.02, 0.02], monkey: [1, 0.2, 0, 1], cantiq: [1, 0.215, 0, 1], carbon: [1.08, 0.06, 0], jessy: [1.16, 0.02, 0] }

export function makeRoom (canvas, { onFrame }) {
  const S = { enter: 0, p: 0, px: 0, py: 0, sx: 0, sy: 0, seat: null, eye: new Vector3(), from: new Vector3(), t: 1, bob: 0, shift: 0, pop: 1, box: null }
  const st = makeStage(canvas, { fov: 50, near: 0.05, far: 60, alpha: false, dpr: touch ? 1.6 : 1.75, frame, resize })
  const { scene, camera, renderer } = st
  const U = { beam: { value: new Color('#6fc0f5') }, glow: { value: 0 }, house: { value: 1 } }
  const wall = (base, ribs = 0) => new ShaderMaterial({ vertexShader: WALL_V, fragmentShader: WALL_F, side: DoubleSide, uniforms: { ...U, base: { value: base }, ribs: { value: ribs } } })
  const tone = { seat: new Color(), wall: new Color(), floor: new Color(), dark: new Color('#0a080d') }
  scene.background = new Color('#060509')

  // ---- the shell -----------------------------------------------------------------------
  const DEPTH = FRONT + ROWS.length * STEP + 1.6; const HALF = 7.7
  const steps = []
  ROWS.split('').forEach((_, r) => { const b = new BoxGeometry(HALF * 2, RISE + 0.6, STEP); b.translate(0, r * RISE - (RISE + 0.6) / 2, FRONT + r * STEP + 0.02); steps.push(b) })
  const pit = new BoxGeometry(HALF * 2, 0.6, FRONT - STEP / 2 + 2); pit.translate(0, -0.3, (FRONT - STEP / 2) / 2 - 1); steps.push(pit)
  scene.add(new Mesh(mergeGeometries(steps), wall(tone.floor)))
  for (const s of [-1, 1]) { const m = new Mesh(new PlaneGeometry(DEPTH + 2, 10), wall(tone.wall, 1)); m.position.set(s * HALF, 4.4, DEPTH / 2 - 1); m.rotation.y = -s * Math.PI / 2; scene.add(m) }
  const ceil = new Mesh(new PlaneGeometry(HALF * 2, DEPTH + 2), wall(tone.dark)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 9.2, DEPTH / 2 - 1); scene.add(ceil)
  const back = new Mesh(new PlaneGeometry(HALF * 2, 10), wall(tone.dark)); back.position.set(0, 4.4, -1.2); scene.add(back)
  // step lights down both aisles
  const dots = new InstancedMesh(new SphereGeometry(0.035, 8, 6), new MeshBasicMaterial({ color: '#ffc27a' }), ROWS.length * 2); const o = new Object3D(); let q = 0
  ROWS.split('').forEach((_, r) => { for (const s of [-1, 1]) { o.position.set(s * 5.62, r * RISE + 0.05, FRONT + r * STEP - STEP / 2 - 0.02); o.scale.set(3.2, 0.7, 1); o.updateMatrix(); dots.setMatrixAt(q++, o.matrix) } }); scene.add(dots)

  // ---- the seats -----------------------------------------------------------------------------
  const rb = (w, h, d, r, x, y, z, tilt = 0) => { const g = new RoundedBoxGeometry(w, h, d, 2, r); if (tilt) g.rotateX(tilt); g.translate(x, y, z); return g }
  const seatGeo = mergeGeometries([rb(0.6, 0.8, 0.15, 0.07, 0, 0.8, 0.26, 0.17), rb(0.55, 0.16, 0.52, 0.06, 0, 0.44, -0.03), rb(0.075, 0.08, 0.48, 0.032, -0.345, 0.64, 0), rb(0.075, 0.08, 0.48, 0.032, 0.345, 0.64, 0), rb(0.06, 0.6, 0.26, 0.02, -0.345, 0.3, 0.06), rb(0.06, 0.6, 0.26, 0.02, 0.345, 0.3, 0.06)])
  const mat = new ShaderMaterial({ vertexShader: SEAT_V, fragmentShader: SEAT_F, uniforms: U })
  const seats = new InstancedMesh(seatGeo, mat, ROWS.length * COLS); const index = {}; let i = 0
  const people = []
  for (let r = 0; r < ROWS.length; r++) for (let c = 0; c < COLS; c++) {
    const p = place(r, c); o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.turn, 0); o.scale.setScalar(1); o.updateMatrix(); seats.setMatrixAt(i, o.matrix); seats.setColorAt(i, tone.seat)
    const id = code(r, c); index[id] = i++; if (taken(id) && !REGULARS[id]?.two) people.push([id, p])
  }
  scene.add(seats)

  // ---- whoever is already sitting ---------------------------------------------------------------
  const ball = (sx, sy, sz, x, y, z) => { const g = new SphereGeometry(1, 18, 12); g.scale(sx, sy, sz); g.translate(x, y, z); return g }
  const bodyGeo = mergeGeometries([ball(0.115, 0.145, 0.125, 0, 1.24, 0.1), ball(0.06, 0.1, 0.06, 0, 1.08, 0.12), ball(0.235, 0.17, 0.13, 0, 0.93, 0.13)])
  const folk = new InstancedMesh(bodyGeo, mat, people.length); const hair = ['#2b1c18', '#6b4630', '#151217', '#8b6a48', '#3a2530', '#a98a63']; const col = new Color()
  people.forEach(([id, p], n) => {
    const reg = REGULARS[id]; const k = 0.95 + ((n * 37) % 11) / 90; o.position.set(p.x + (((n * 53) % 9) - 4) / 90, p.y, p.z); o.rotation.set(0, p.turn + (((n * 29) % 13) - 6) / 40, 0); o.scale.setScalar(k)
    if (reg?.who === 'baymax') { o.scale.set(0, 0, 0) } o.updateMatrix(); folk.setMatrixAt(n, o.matrix); folk.setColorAt(n, col.set(reg?.hue || hair[n % hair.length]))
  })
  scene.add(folk)
  const extra = (geo, colour, id, dx = 0) => { const m = new InstancedMesh(geo, mat, 1); const p = place(ROWS.indexOf(id[0]), +id.slice(1) - 1); o.position.set(p.x + dx, p.y, p.z); o.rotation.set(0, p.turn, 0); o.scale.setScalar(1); o.updateMatrix(); m.setMatrixAt(0, o.matrix); m.setColorAt(0, col.set(colour)); scene.add(m) }
  const cyl = (a, b, h, y) => { const g = new CylinderGeometry(a, b, h, 24); g.translate(0, y, 0.1); return g }
  extra(mergeGeometries([cyl(0.135, 0.125, 0.34, 1.52), cyl(0.24, 0.24, 0.022, 1.35)]), '#191419', HAT)
  extra(mergeGeometries([ball(0.27, 0.2, 0.2, 0, 1.62, 0.1), ball(0.6, 0.66, 0.36, 0, 0.98, 0.1)]), '#ffffff', 'C10', PITCH / 2)       // Baymax, across two seats
  extra(mergeGeometries([ball(0.05, 0.075, 0.03, -0.15, 1.27, 0.1), ball(0.05, 0.075, 0.03, 0.15, 1.27, 0.1)]), '#c9584c', 'D3')

  // ---- the picture: layers, so every seat really sees it differently ----------------------------------
  const curve = (w, h) => { const g = new PlaneGeometry(w, h, 48, 1); const a = g.attributes.position; for (let n = 0; n < a.count; n++) { const x = a.getX(n); a.setZ(n, SCREEN.bow * (x / (SCREEN.w / 2)) ** 2) } g.computeVertexNormals(); return g }
  const midY = SCREEN.y + SCREEN.h / 2
  const cv = document.createElement('canvas'); cv.width = touch ? 1024 : 2048; cv.height = Math.round(cv.width * SCREEN.h / SCREEN.w); const tex = new CanvasTexture(cv); tex.colorSpace = SRGBColorSpace; tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  const pictureMat = new MeshBasicMaterial({ map: tex }); const canvasM = new Mesh(curve(SCREEN.w, SCREEN.h), pictureMat); canvasM.position.set(0, midY, 0); scene.add(canvasM)
  const halo = new Mesh(new PlaneGeometry(SCREEN.w * 1.9, SCREEN.h * 2.5), new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: U, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform vec3 beam; uniform float glow; void main(){ vec2 a=max(abs(v)-vec2(.5,.38),0.); float d=length(a*vec2(1.,1.1)); gl_FragColor=vec4(beam*glow*.42*exp(-d*7.),1.); }' })); halo.position.set(0, midY, -0.4); scene.add(halo)
  const none = new DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true                  // stands in until a film is chosen, so the shaders are ready
  const lead = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: none, transparent: true, depthWrite: false })); lead.renderOrder = 3; lead.visible = false
  const shade = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: none, transparent: true, depthWrite: false, opacity: 0.32 })); shade.renderOrder = 2; shade.visible = false; scene.add(shade, lead)
  const face = new MeshBasicMaterial({ map: none }); const swap = (m, t) => { if (m.map !== none) m.map.dispose(); m.map = t }; const edge = new MeshBasicMaterial(); const slab = new Mesh(new BoxGeometry(1, 1, 1), [edge, edge, edge, edge, face, edge]); slab.visible = false; scene.add(slab)
  const wg = new PlaneGeometry(7, 0.032); wg.translate(3.5, 0, 0); const web = new Mesh(wg, new MeshBasicMaterial({ color: '#eef4f8' })); web.rotation.z = 41.85 * Math.PI / 180; web.visible = false; scene.add(web)
  // light from the box at the back, with a little dust in it
  const bg = new BufferGeometry(); const A = [0, 8.3, DEPTH - 0.4]; const w2 = SCREEN.w / 2 * 0.97; const y0 = SCREEN.y + 0.1; const y1 = SCREEN.y + SCREEN.h - 0.1; const P = [[-w2, y0, 0.7], [w2, y0, 0.7], [w2, y1, 0.7], [-w2, y1, 0.7]]; const vs = []; const al = []
  for (let n = 0; n < 4; n++) { vs.push(...A, ...P[n], ...P[(n + 1) % 4]); al.push(1, 0, 0) }
  bg.setAttribute('position', new Float32BufferAttribute(vs, 3)); bg.setAttribute('a', new Float32BufferAttribute(al, 1))
  const beam = new Mesh(bg, new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: U, vertexShader: 'attribute float a; varying float v; void main(){ v=a; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float v; uniform vec3 beam; uniform float glow; void main(){ gl_FragColor=vec4(mix(beam,vec3(1.),.4)*glow*(.016+.1*v*v),1.); }' })); scene.add(beam)

  const STRETCH = [['ultra-condensed', 50], ['extra-condensed', 62.5], ['condensed', 75], ['semi-condensed', 87.5], ['normal', 100], ['semi-expanded', 112.5], ['expanded', 125], ['extra-expanded', 150]]
  function wide (x, text, w, h) { // title on a canvas: nearest width, then a small squeeze to land exactly
    let best = 'normal'; let bw = 0
    x.font = '900 100px Anybody'
    for (const [k] of STRETCH) { if ('fontStretch' in x) x.fontStretch = k; const m = x.measureText(text).width * h / 72; if (!bw || Math.abs(m - w) < Math.abs(bw - w)) { bw = m; best = k } }
    if ('fontStretch' in x) x.fontStretch = best
    x.font = `900 ${h / 0.72}px Anybody`; if ('fontStretch' in x) x.fontStretch = best
    return w / x.measureText(text).width
  }
  let job = 0; let cur = null
  st.gone = () => { for (const m of [lead.material, face]) m.map = none; lead.visible = slab.visible = false }; st.back = () => { if (cur) film(cur) }
  async function film (f) {
    cur = f; const me = ++job; const x = cv.getContext('2d'); const W = cv.width; const H = cv.height; const star = STAND[f.id]
    const img = await picture(star ? `./img/cast/${f.id}.webp` : `./img/poster/${f.id}.webp`, touch ? 760 : 0); await document.fonts.ready; if (me !== job) return
    const col = new Color(f.screen); const to = { r: col.r, g: col.g, b: col.b }; gsap.to(U.beam.value, { ...to, duration: calm ? 0 : 0.8 })
    { const h = {}; const c = new Color(f.stock); c.getHSL(h); if (h.s < 0.15 || h.l > 0.9) c.set(f.screen); tone.seat.set(f.room).lerp(c, 0.6).multiplyScalar(0.8); tone.seat.getHSL(h); tone.seat.setHSL(h.h, Math.max(h.s, 0.42), Math.min(h.l, 0.4)) } tone.wall.set(f.room).multiplyScalar(0.55); tone.floor.set(f.room).multiplyScalar(0.3)
    for (const id in index) seats.setColorAt(index[id], S.seat === id ? col.set(f.stock) : tone.seat); seats.instanceColor.needsUpdate = true
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1
    const side = !star || star[3]; const cap = f.title.toUpperCase(); const sp = cap.lastIndexOf(' ')
    const lines = star ? (side ? f.lines : [f.lines.join(f.lines[0].endsWith('-') || f.id === 'carbon' ? '' : ' ')]) : sp > 0 ? [cap.slice(0, sp), cap.slice(sp + 1)] : [cap]
    const g = x.createRadialGradient(W / 2, H * 0.36, 40, W / 2, H * 0.4, W * 0.6); g.addColorStop(0, '#ffffff'); g.addColorStop(0.14, f.screen); g.addColorStop(1, f.screen)
    x.fillStyle = f.screen; x.fillRect(0, 0, W, H); x.globalAlpha = 0.45; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalAlpha = 0.28; x.strokeStyle = f.room; x.lineWidth = W * 0.0015
    for (const r of [0.43, 0.36]) { x.beginPath(); x.arc(W / 2, H / 2, H * r, 0, 7); x.stroke() } x.beginPath(); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.moveTo(W / 2, 0); x.lineTo(W / 2, H); x.stroke(); x.globalAlpha = 1
    x.fillStyle = f.room; x.textBaseline = 'alphabetic'
    const lw = side ? W * (star ? 0.5 : 0.545) : W * 0.94; const lh = side ? H * (lines.length > 1 ? 0.3 : 0.44) : H * 0.42; const top = H / 2 + (lines.length > 1 ? -lh * 1.06 : -lh / 2)
    lines.forEach((l, n) => { const k = wide(x, l, lw, lh); x.save(); x.translate(W * (side ? 0.035 : 0.03), top + lh + n * lh * 1.12); x.scale(k, 1); x.fillText(l, 0, 0); x.restore() })
    if ('fontStretch' in x) x.fontStretch = 'normal'
    tex.needsUpdate = true
    lead.visible = !!(star && img); slab.visible = !!(!star && img); shade.visible = !!img; web.visible = lead.visible && f.id === 'spider'
    if (img) {
      const [h, px, drop, inside] = star || [1.04, 0.265, 0.03, 0]; const hh = SCREEN.h * h; const ww = hh * img.width / img.height; const m = star ? lead.material : face
      const t = sheet(img); t.repeat.y = -1; t.offset.y = 1; swap(star ? face : lead.material, none); swap(m, t); renderer.initTexture(t); edge.userData = new Color(f.stock)
      const sc = document.createElement('canvas'); sc.width = 256; sc.height = Math.round(256 * img.height / img.width); const s2 = sc.getContext('2d'); s2.shadowColor = '#000'; s2.shadowBlur = 16; s2.shadowOffsetX = 600; s2.drawImage(img, 14 - 600, 14, 228, sc.height - 28); swap(shade.material, new CanvasTexture(sc)); shade.material.map.minFilter = LinearFilter; img.close?.()
      lead.userData = { x: px * SCREEN.w, y: SCREEN.y - drop * SCREEN.h + hh / 2, z: inside ? 0.7 : star ? 1.15 : 1.5, w: ww, h: hh, turn: star ? 0 : -0.2 }
      lead.scale.set(ww, hh, 1); slab.scale.set(ww, hh, 0.16); shade.scale.set(ww * 1.12, hh * 1.12, 1)
      if (!calm) gsap.fromTo(S, { pop: 0 }, { pop: 1, duration: 1.1, ease: 'back.out(1.5)' }); else S.pop = 1
    }
    st.dirty = true
  }

  // ---- where you are ------------------------------------------------------------------------------------
  const eyeOf = id => { const p = place(ROWS.indexOf(id[0]), +id.slice(1) - 1); return new Vector3(p.x, p.y + 1.17, p.z - 0.04) }
  function sit (id, quick) {
    if (id === S.seat) return
    const was = S.seat; S.seat = id
    if (was) seats.setColorAt(index[was], tone.seat); seats.setColorAt(index[id], col.set(S.stock || '#fff')); seats.instanceColor.needsUpdate = true
    S.from.copy(S.eye); S.to = eyeOf(id); S.t = 0; gsap.killTweensOf(S, 't')
    const d = S.from.distanceTo(S.to); gsap.to(S, { t: 1, duration: calm || quick ? 0 : clamp(0.55 + d * 0.09, 0.6, 1.5), ease: 'power3.inOut' }); if (calm || quick) S.eye.copy(S.to)
  }
  function resize (s) { s.tall = isSmall() || s.w / s.h < 1.05 }
  const look = new Vector3(); const pos = new Vector3(); const over = new Vector3(); const v = new Vector3()
  const project = (x, y, z) => { v.set(x, y, z).project(camera); return [(v.x * 0.5 + 0.5) * st.w, (0.5 - v.y * 0.5) * st.h, v.z] }
  function frame (s, time, dt) {
    const k = 1 - Math.exp(-dt * 4.5); S.sx = lerp(S.sx, S.px, k); S.sy = lerp(S.sy, S.py, k); if (!calm) S.bob += dt
    // over the heads in a small arc, never through them
    if (S.to) { S.eye.lerpVectors(S.from, S.to, S.t); S.eye.y += Math.sin(S.t * Math.PI) * Math.min(1.1, S.from.distanceTo(S.to) * 0.16) }
    const a = smooth(clamp(S.p / 0.72, 0, 1)); over.set(-4.6, 6.7, DEPTH - 2.4)
    pos.lerpVectors(over, S.eye, a); pos.y += Math.sin(a * Math.PI) * 0.5
    look.set(lerp(1.4, S.eye.x * 0.12, a), lerp(1.6, lerp(3.55, 3.3, clamp((S.eye.z - 6) / 10, 0, 1)), a), lerp(3.6, 0, a))
    camera.position.copy(pos); camera.lookAt(look); camera.rotateY(-S.sx * 0.13); camera.rotateX(-S.sy * 0.07)
    // on a tall screen the picture goes between the heading and the plan, whatever is left there
    const b = s.tall && S.box; const fill = b ? clamp((b[1] - b[0]) / (s.w * 0.47), 0.5, 1) : 1; const up = b ? 0.5 - (b[0] + b[1]) / 2 / s.h : 0.17
    camera.fov = lerp(s.tall ? 66 : 52, s.tall ? clamp(2 * Math.atan(0.548 / camera.aspect / fill) * 57.3, 50, 106) : clamp(2 * Math.atan(0.86 / camera.aspect) * 57.3, 54, 70), a)
    camera.setViewOffset(s.w, s.h, s.tall ? 0 : s.w * S.shift * a, s.tall ? s.h * up * a : 0, s.w, s.h)
    camera.updateProjectionMatrix()
    // lights down, picture up
    const l = smooth(clamp((S.p - 0.12) / 0.5, 0, 1)); U.house.value = (1 - l) * 0.8; U.glow.value = 0.14 + l * 0.9
    pictureMat.color.setScalar(0.16 + l * 0.84); lead.material.color.setScalar(0.16 + l * 0.84); web.material.color.setScalar(0.1 + l * 0.8); face.color.setScalar(0.16 + l * 0.84); if (edge.userData.isColor) edge.color.copy(edge.userData).multiplyScalar(0.12 + l * 0.5)
    if (shade.visible) { const d = lead.userData; const pop = S.pop ?? 1; const z = lerp(0.12, d.z, pop); lead.position.set(d.x, d.y + Math.sin(S.bob * 1.1) * 0.035 - (1 - pop) * 0.3, z); shade.position.set(d.x + 0.16, d.y - 0.2, SCREEN.bow * (d.x / (SCREEN.w / 2)) ** 2 + 0.08); slab.position.copy(lead.position); slab.rotation.y = d.turn + S.sx * 0.12 + Math.sin(S.bob * 0.7) * 0.03; web.position.set(lead.position.x + d.w * 0.474, lead.position.y + d.h * 0.475, z) }
    camera.updateMatrixWorld(); onFrame({ a, project, eye: S.eye, t: S.t })
    s.dirty = true
  }
  if (!touch) addEventListener('pointermove', e => { S.px = e.clientX / innerWidth - 0.5; S.py = e.clientY / innerHeight - 0.5 })
  return { st, S, film, sit, begin: () => st.begin() }
}
