// Everything cut from ticket paper on this page comes out of this file.

/** Concave bites down one vertical edge. dir 1 = travelling down, -1 = up. */
function bites (x, ya, yb, n, r, dir) {
  const len = Math.abs(yb - ya); const step = len / n; let s = ''
  for (let i = 0; i < n; i++) {
    const c = ya + dir * step * (i + 0.5)
    s += `L${x} ${(c - dir * r).toFixed(2)}A${r} ${r} 0 0 0 ${x} ${(c + dir * r).toFixed(2)}`
  }
  return s
}

/**
 * Outline of a (bent) ticket.
 * edge: { n, r } number and radius of bites. ox shifts the drawing left, W is the width the bend is measured on.
 */
export function outline ({ x0 = 0, x1, y0 = 0, y1, left, right, corner = 0, bend = 0, W = x1, ox = 0 }) {
  const f = x => bend * (1 - (2 * x / W - 1) ** 2)
  const d = x => -4 * bend / W * (2 * x / W - 1)
  const X = x => +(x - ox).toFixed(2); const Y = y => +y.toFixed(2)
  const c = corner; const a = x0 + (left?.sharp ? 0 : c); const b = x1 - (right?.sharp ? 0 : c); const mid = (a + b) / 2
  const cy = f(a) + d(a) * (b - a) / 2
  const cl = left?.sharp ? 0 : c; const cr = right?.sharp ? 0 : c
  let s = `M${X(a)} ${Y(y0 + f(a))}Q${X(mid)} ${Y(y0 + cy)} ${X(b)} ${Y(y0 + f(b))}`
  const fr = f(x1); const fl = f(x0)
  if (cr) s += `A${cr} ${cr} 0 0 0 ${X(x1)} ${Y(y0 + cr + fr)}`
  if (right?.n) s += bites(X(x1), y0 + cr + fr, y1 - cr + fr, right.n, right.r, 1)
  s += `L${X(x1)} ${Y(y1 - cr + fr)}`
  if (cr) s += `A${cr} ${cr} 0 0 0 ${X(b)} ${Y(y1 + f(b))}`
  s += `Q${X(mid)} ${Y(y1 + cy)} ${X(a)} ${Y(y1 + f(a))}`
  if (cl) s += `A${cl} ${cl} 0 0 0 ${X(x0)} ${Y(y1 - cl + fl)}`
  if (left?.n) s += bites(X(x0), y1 - cl + fl, y0 + cl + fl, left.n, left.r, -1)
  return s + `L${X(x0)} ${Y(y0 + cl + fl)}Z`
}

/** Punch shapes, as every inspector has their own. */
export const punches = {
  film (x, y, r) { // star
    let s = ''
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const q = i % 2 ? r * 0.46 : r * 1.08; s += `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(2)} ${(y + Math.sin(a) * q).toFixed(2)}` }
    return s + 'Z'
  },
  time (x, y, r) { // moon
    const p = (a, b) => `${(x + a * r).toFixed(2)} ${(y + b * r).toFixed(2)}`
    return `M${p(0.38, -0.96)}A${r} ${r} 0 1 0 ${p(0.96, 0.4)}A${r * 0.86} ${r * 0.86} 0 0 1 ${p(0.38, -0.96)}Z`
  },
  seat (x, y, r) { // heart
    const p = (a, b) => `${(x + a * r).toFixed(2)} ${(y + b * r).toFixed(2)}`
    return `M${p(0, 1)}C${p(-1.5, 0)} ${p(-0.95, -1.15)} ${p(0, -0.42)}C${p(0.95, -1.15)} ${p(1.5, 0)} ${p(0, 1)}Z`
  }
}

/** A stable barcode, bar widths from a seed. */
export function barcode (w, h, seed = 7, unit = 1.6) {
  let x = 0; let s = seed; let d = ''
  while (x < w) { s = (s * 1103515245 + 12345) & 0x7fffffff; const b = unit * (1 + (s >> 8) % 3); s = (s * 1103515245 + 12345) & 0x7fffffff; const g = unit * (1 + (s >> 9) % 2); if (x + b > w) break; d += `M${x.toFixed(1)} 0h${b.toFixed(1)}v${h}h-${b.toFixed(1)}z`; x += b + g }
  return d
}
