// One icon per verdict so meaning never rests on colour alone (critique:
// orange/red/dark red were hard to tell apart). 16×16 stroke paths, shared by
// the on-screen <VerdictIcon> and the canvas-drawn wishlist image.
export const VERDICT_ICON_PATHS = {
  miga: 'M1.5 8.5l3 3 6-6.5M7 11.5l7-7.5',
  adhishtam: 'M3 8.5l3 3 7-7',
  sumar: 'M3 8h10',
  dhuradhishtam: 'M8 3v10M4 9l4 4 4-4',
  sodhanai: 'M8 2.5l6 11H2zM8 7v2.5',
  abathu: 'M4 4l8 8M12 4l-8 8',
  unlisted: 'M5 8h6',
}

// Exports are always light, whatever theme the app is in — these mirror the
// light tokens in src/index.css (keep them in step).
export const LIGHT = {
  background: '#eef1f4',
  surface: '#ffffff',
  foreground: '#16181d',
  muted: '#545b66',
  border: '#e3e7ec',
  borderStrong: '#c9d0d8',
  fancy: '#0b4aa2',
  plateStrip: '#0b4aa2',
  bands: {
    miga: '#0e6b35',
    adhishtam: '#2f7d1f',
    sumar: '#7a5c00',
    dhuradhishtam: '#b4500b',
    sodhanai: '#b42318',
    abathu: '#7d1414',
    unlisted: '#545b66',
  },
}
