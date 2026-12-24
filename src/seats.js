// The plan of Screen One. Shared by the map and the 3D room, so they always agree.
export const ROWS = 'ABCDEFGHIJ'; export const COLS = 14; export const PITCH = 0.7; export const STEP = 1.25; export const RISE = 0.44; export const FRONT = 5.4; const R = 26
export const SCREEN = { w: 12.6, h: 5.75, y: 1.05, bow: 0.85 }
export function place (r, c) { // metres, the screen stands at z = 0
  const a = (c - (COLS - 1) / 2) * PITCH / R
  return { x: R * Math.sin(a), y: r * RISE, z: FRONT + r * STEP - R * (1 - Math.cos(a)), turn: a }
}
export const code = (r, c) => ROWS[r] + (c + 1)
// six regulars already have their seats
export const REGULARS = {
  C10: { who: 'baymax', say: 'Taken. He needs both.', hue: '#f4f6f7' }, C11: { who: 'baymax', say: 'Taken. He needs both.', two: true },
  E5: { who: 'spider', say: 'Taken. He prefers the ceiling, but still.', hue: '#e0332a' },
  D3: { who: 'monkey', say: 'Taken. Please do not stare.', hue: '#5b3a2a' },
  B7: { who: 'cantiq', say: 'Taken. She is filming the trailers.', hue: '#6a4046' },
  G12: { who: 'carbon', say: 'Taken. It has not stood up since March.', hue: '#3a3d44' },
  H4: { who: 'jessy', say: 'Taken. Nobody has asked her to move.', hue: '#a52a5c' }
}
export const HAT = 'E9'                                                   // a gentleman in a tall hat
const CROWD = new Set(['A3', 'A12', 'B2', 'B12', 'B13', 'C5', 'D8', 'D13', 'E2', 'E12', 'E9', 'F2', 'F13', 'G3', 'G6', 'G9', 'H10', 'H11', 'I2', 'I6', 'I13', 'J4', 'J8', 'J9', 'J12'])
export const taken = id => CROWD.has(id) || id in REGULARS
export function measureSeat (r, c) {
  const p = place(r, c); const eye = { x: p.x, z: p.z, y: p.y + 1.16 }; const mid = SCREEN.y + SCREEN.h / 2; const half = SCREEN.w / 2
  const metres = Math.hypot(eye.x, eye.z, eye.y - mid)
  const wide = (Math.atan2(half - eye.x, eye.z) + Math.atan2(half + eye.x, eye.z)) * 180 / Math.PI
  return { metres, wide }
}
const BEHIND = { D10: 'Behind Baymax. Cosy, but wide.', D11: 'Behind Baymax. Cosy, but wide.', F5: 'He will keep turning round to say hello.', E3: 'Mostly ears, from here.', C7: 'You will be in every selfie.', H12: 'Do not kick the seat in front.', I4: 'Really do not kick the seat in front.', F9: 'The gentleman in front is keeping his hat on.' }
export function verdict (r, c) {
  const id = code(r, c); const side = Math.abs(c - 6.5)
  if (REGULARS[id]) return REGULARS[id].say
  if (id === HAT) return 'Taken. He is not removing the hat.'
  if (taken(id)) return 'Taken. They got here first.'
  if (BEHIND[id]) return BEHIND[id]
  if (r && taken(code(r - 1, c))) return 'There will be a head in it. A friendly one.'
  if (r === 0) return side < 3 ? 'You will count every pore.' : 'Front row, far end. Bring a neck.'
  if (side > 5.4) return r > 6 ? 'First out, last to know.' : 'Everyone will look slightly thinner.'
  if (r <= 2) return 'Close. You may get wet.'
  if (r === 5 && side < 1) return 'This is the one. Tell nobody.'
  if (r <= 6) return side < 2.6 ? 'Right in the middle of it.' : 'Good angle, easy exit.'
  if (r === 9) return 'Back row. We are not asking.'
  return side < 3 ? 'Popcorn distance. Safe from jump scares.' : 'Near the door, far from the shouting.'
}
