// One palette for every sprite in the game, so the ninja and the palace guards
// look like they belong in the same world. Keys are the characters used in the
// pixel grids; '.' is never listed and therefore always transparent.
//
// The tones are held down a little: a night lit by one moon takes the brightness
// out of cloth and steel, and a saturated picture on a phone reads as a toy
// rather than as a place.

export const SPRITE_PALETTE = {
  a: '#0a0a11', // outline, the darkest ink
  b: '#232030', // dark cloth
  c: '#332f3f', // cloth highlight
  d: '#494455', // cloth light / mask band
  e: '#14131b', // deep shadow
  f: '#5f4a33', // leather
  g: '#c9a26a', // gold trim
  h: '#7a5c3a', // bronze armour
  i: '#c2a06a', // bronze highlight
  r: '#a8443f', // scarf red
  R: '#7a2c2c', // scarf red, shadowed
  s: '#a8b0bd', // steel
  w: '#e9e3d3' // eyes, cloth white
};
