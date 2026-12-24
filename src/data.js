// Tonight's programme. Colours come from the pictures:
// screen = the light, room = the dark, stock/ink = the ticket paper.
export const FILMS = [
  { id: 'spider', title: 'Spider-Man', lines: ['SPIDER-', 'MAN'], mins: 121, note: '2018', line: 'With great power comes great seats.', mid: 'Stuck to a ceiling', screen: '#6fc0f5', room: '#123a78', stock: '#ee3a2c', ink: '#fff4ec', star: true },
  { id: 'baymax', title: 'Big Hero 6', lines: ['BIG', 'HERO 6'], mins: 102, note: 'PG', line: 'On a scale of one to ten, how was your week?', mid: 'A very long hug', screen: '#35c2ae', room: '#0c4f53', stock: '#ffffff', ink: '#0c4f53', star: true },
  { id: 'monkey', title: 'Loetoeng Kasarung', lines: ['LOETOENG', 'KASARUNG'], mins: 97, note: '7.8', line: 'A prince, cursed into a monkey. He is handling it badly.', mid: 'He sees a mirror', screen: '#f2c84b', room: '#2d4a16', stock: '#ff8672', ink: '#2a1408', star: true },
  { id: 'cantiq', title: 'Hijaber Cantiq', lines: ['HIJABER', 'CANTIQ'], mins: 94, note: '6.1', line: 'One selfie. Eleven thousand opinions.', mid: 'Low battery', screen: '#ffab3d', room: '#8a2f0e', stock: '#8fd5ec', ink: '#4a1a08', star: true },
  { id: 'carbon', title: 'Carbon', lines: ['CAR', 'BON'], mins: 113, note: '15', line: 'Nobody built the off switch.', mid: 'It learns to knock', screen: '#ff6fb0', room: '#5a1145', stock: '#ff8a2b', ink: '#3a0a2c', star: true },
  { id: 'jessy', title: 'Badass Jessy', lines: ['BADASS', 'JESSY'], mins: 108, note: '12A', line: 'She does not do sequels.', mid: 'She does a sequel', screen: '#ffd733', room: '#4a1f73', stock: '#2fc98d', ink: '#1f0d38', star: true },
  { id: 'gajah', title: 'Gajah Langka', mins: 101, note: '6.0', line: 'One boy, one elephant, no boat big enough.', mid: 'The boat sinks', screen: '#8fd6dc', room: '#1c3f5c', stock: '#ffb26b', ink: '#1c2f45' },
  { id: 'satay', title: 'Si Kang Satay', mins: 88, note: '7.1', line: 'Small boy, very big skewer.', mid: 'You get hungry', screen: '#ffd9b0', room: '#8e2417', stock: '#e5502f', ink: '#fff1e2' },
  { id: 'cat', title: 'Mommy Cat', mins: 91, note: '7.8', line: 'Nine lives. Four kittens. No sleep.', mid: 'A glass is pushed', screen: '#c3ccd8', room: '#2b3440', stock: '#ffb9b0', ink: '#2b3440' },
  { id: 'xatra', title: 'Xatra-X', mins: 124, note: '6.5', line: 'Five heroes, one group chat.', mid: 'Someone leaves the chat', screen: '#d3cdea', room: '#3b3560', stock: '#e0262b', ink: '#fff3f0' },
  { id: 'dark', title: 'Dark Assassin', mins: 96, note: '8.2', line: 'A fox, a deer and a song nobody should know.', mid: 'The third verse', screen: '#57d6c2', room: '#141a4a', stock: '#ff9a4a', ink: '#141a4a' },
  { id: 'sword', title: 'Blue Sword', mins: 118, note: '7.4', line: 'One swordsman. A sky full of crows.', mid: 'The crows land', screen: '#a9cdec', room: '#143a66', stock: '#f4f8fc', ink: '#143a66' }
]
export const byId = id => FILMS.find(f => f.id === id)
export const STARS = FILMS.filter(f => f.star)
export const TIMES = [
  { id: '14:10', sky: '#a9dcff', low: '#e9f7ff', ink: '#0f3a63', note: 'Matinee' },
  { id: '16:45', sky: '#ffb765', low: '#ffe6b8', ink: '#6b2308', note: 'After school' },
  { id: '19:40', sky: '#6a3fc4', low: '#ff8fa3', ink: '#fff1ea', note: 'The big one' },
  { id: '22:15', sky: '#0b1138', low: '#2b3f94', ink: '#dfe6ff', note: 'Late' }
]
export const runtime = m => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`
export const addMins = (t, m) => { const [h, n] = t.split(':').map(Number); const x = (h * 60 + n + m + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}` }
