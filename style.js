// One palette and one set of drawing helpers for every screen outside the
// playfield, so the title, the scroll map, the stall and the records board all
// read as part of the same palace.
//
// The palace is near-black plum, ember red and aged gold on bone-white paper,
// with a single cool jade kept for gems and other good finds — one cool note
// against all the warmth is what makes the gold read as gold instead of as mud.
//
// Everything drawn here is lit from above and cast in shadow below, so the
// menus read as carved stone standing in a room rather than flat cards.

export const COLORS = {
  ink: 0x07060b,
  inkDeep: 0x0b0810,
  panel: 0x1b1116,
  panelDark: 0x120b0f,
  panelFace: 0x2a1b21,
  panelBase: 0x0b0609,
  ember: 0xc4463f,
  emberDim: 0x7a2b2c,
  emberSoft: 0xb2554f,
  gold: 0xc9a26a,
  goldLight: 0xe6c898,
  jade: 0x8fb8a5,
  jadeDeep: 0x3b6a5c,
  paper: 0xe9e3d3,
  muted: 0xb2a49f
};

export const TEXT = {
  paper: '#e9e3d3',
  paperDim: '#d8d0c1',
  muted: '#b2a49f',
  dim: '#8f8079',
  gold: '#c9a26a',
  goldLight: '#e6c898',
  jade: '#8fb8a5',
  ember: '#d97b74'
};

/// The type scale every screen draws from. Nothing in the game is set below the
/// caption size: text under twelve pixels is read by nobody on a phone, however
/// well it is laid out, and a label that cannot be read is a label that is not
/// there.
export const TYPE = {
  caption: 12,
  label: 14,
  body: 16,
  heading: 20,
  display: 44
};

/// The smallest target a thumb can reliably hit. Anything under this is a miss
/// on a phone, and a missed control reads to the player as a broken one.
export const TOUCH = 44;

/// A size held at or above the smallest touch target.
export function touchSize(size) {
  return Math.max(TOUCH, Math.round(size));
}

/// True when the player has asked the system to take the motion out. Every
/// decorative move in the game asks this before it plays.
export function reducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/// The night the menus stand in: black at the top, the palace's red low down.
export function drawScreenBackdrop(g, width, height) {
  g.clear();
  g.fillGradientStyle(COLORS.ink, COLORS.ink, 0x26090f, 0x120407, 1);
  g.fillRect(0, 0, width, height);

  // A warm floor bounce low on the screen, which is what gives the menus depth
  // instead of leaving them floating on a flat sheet of colour.
  g.fillStyle(0xff6a4a, 0.05);
  g.fillRect(0, height * 0.66, width, height * 0.34);

  // The frame edges held down in a handful of bands: a vignette without a
  // texture. It costs five rectangles at layout time and takes the eye to the
  // middle of the screen, which is what stops a menu looking flat on a phone.
  const bands = 5;
  const bandHeight = height * 0.13;

  for (let i = 0; i < bands; i += 1) {
    const edge = bandHeight * i;

    g.fillStyle(0x040209, 0.1 - i * 0.017);
    g.fillRect(0, edge, width, bandHeight);
    g.fillRect(0, height - edge - bandHeight, width, bandHeight);
  }
}

/// Leaves one screen and opens the next: the palace goes dark and the next
/// screen lights up out of it. One short beat, the same on every menu, so no
/// screen ever jumps out of the dark at the player.
export function openScene(scene, key, data) {
  const camera = scene.cameras.main;
  if (!camera || !camera.fadeOut) {
    scene.scene.start(key, data);
    return;
  }

  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    scene.scene.start(key, data);
  };

  camera.once('camerafadeoutcomplete', start);
  camera.fadeOut(160, 6, 4, 9);

  // A camera that never reports the fade must not leave the screen dark.
  scene.time.delayedCall(240, start);
}

/// The other half of it: the screen lights up out of the dark it was left in.
export function emergeScene(scene) {
  const camera = scene.cameras.main;
  if (camera && camera.fadeIn) camera.fadeIn(220, 6, 4, 9);
}

/// A dark stone button with a gold hairline and a lit top edge. `primary` marks
/// light, a groove where the face sits inside the rim and a foot in shadow, so it
/// reads as a button standing in a room rather than as a bar drawn on the screen.
/// `primary` marks the one the player most likely wants, so it alone carries the
/// full gold trim and a halo on the stone around it. `pressed` sinks it into the
/// floor: a menu that answers on the frame it is touched never feels late.
export function drawStoneButton(g, x, y, w, h, options = {}) {
  const primary = Boolean(options.primary);
  const pressed = Boolean(options.pressed);
  const radius = Math.min(18, h * 0.42);

  const left = x - w / 2;
  const top = y - h / 2;
  const depth = Math.max(3, h * 0.1);
  const lift = pressed ? depth : 0;
  const faceH = h - depth * 0.4 - lift;

  // The halo a live button throws onto the stone around it, so the one the
  // player most likely wants is already lit before the finger arrives.
  if (primary && !pressed) {
    g.fillStyle(COLORS.gold, 0.09);
    g.fillRoundedRect(left - 4, top - 4, w + 8, h + 8, radius + 4);
  }

  // The cast shadow under the stone, which shrinks as the stone sinks.
  g.fillStyle(0x000000, pressed ? 0.3 : 0.5);
  g.fillRoundedRect(left + 2, top + depth + 2, w, h, radius);

  // The rim, then the face set inside it: a plaque in a frame, not a slab.
  g.fillStyle(COLORS.panelBase, 1);
  g.fillRoundedRect(left, top + depth * 0.55, w, h, radius);
  g.fillStyle(pressed ? COLORS.panelDark : primary ? COLORS.panelFace : COLORS.panel, 0.98);
  g.fillRoundedRect(left + 2, top + 2 + lift, w - 4, faceH - 2, Math.max(5, radius - 2));

  if (pressed) {
    // Pressed: the crown is in shadow inside the hole the face sank into.
    g.fillStyle(0x000000, 0.34);
    g.fillRoundedRect(left + 5, top + lift + 4, w - 10, faceH * 0.42, Math.max(4, radius - 5));
  } else {
    // The face lit from above in two steps and shaded at the foot, which is the
    // curve the eye reads as a stone that has been carved round.
    g.fillStyle(0xffffff, primary ? 0.1 : 0.06);
    g.fillRoundedRect(left + 5, top + 5, w - 10, faceH * 0.34, Math.max(4, radius - 5));
    g.fillStyle(0xffffff, primary ? 0.05 : 0.03);
    g.fillRoundedRect(left + 5, top + 5 + faceH * 0.34, w - 10, faceH * 0.16, Math.max(3, radius - 6));

    g.fillStyle(0x000000, 0.22);
    g.fillRoundedRect(left + 4, top + faceH * 0.72, w - 8, faceH * 0.24, Math.max(4, radius - 4));

    // The groove where the face sits down inside its rim.
    g.fillStyle(0x000000, 0.3);
    g.fillRect(left + 5, top + 4, w - 10, 1.5);
  }

  // The gold hairline, inset so it reads as the inside of the frame.
  const line = pressed ? COLORS.emberDim : primary ? COLORS.gold : COLORS.emberDim;
  const lineAlpha = pressed ? 0.45 : primary ? 0.95 : 0.7;

  g.lineStyle(primary && !pressed ? 2 : 1.4, line, lineAlpha);
  g.strokeRoundedRect(left + 2, top + 2 + lift, w - 4, faceH - 2, Math.max(5, radius - 2));

  if (!pressed) {
    // One warm line along the top edge, where the lantern still reaches.
    g.fillStyle(COLORS.gold, primary ? 0.55 : 0.25);
    g.fillRect(left + w * 0.1, top + 4, w * 0.8, 1.5);
  }
}

/// A dark panel with the same hairline, for cards, boards and dialogs.
export function drawStonePanel(g, x, y, w, h, options = {}) {
  const radius = options.radius !== undefined ? options.radius : 14;
  const fill = options.fill !== undefined ? options.fill : COLORS.panelDark;
  const alpha = options.alpha !== undefined ? options.alpha : 0.96;
  const line = options.line !== undefined ? options.line : COLORS.emberDim;
  const lineAlpha = options.lineAlpha !== undefined ? options.lineAlpha : 0.55;
  const depth = options.depth !== undefined ? options.depth : Math.min(6, h * 0.05);

  // A shadow under the card, then the face sitting proud of its dark base.
  g.fillStyle(0x000000, 0.35);
  g.fillRoundedRect(x + 2, y + depth + 2, w, h, radius);
  g.fillStyle(COLORS.panelBase, 0.95);
  g.fillRoundedRect(x, y + depth * 0.5, w, h, radius);
  g.fillStyle(fill, alpha);
  g.fillRoundedRect(x, y, w, h - depth * 0.35, radius);

  // Top highlight and bottom shade, so the panel has a lit face and a dark foot.
  g.fillStyle(0xffffff, 0.045);
  g.fillRoundedRect(x + 3, y + 3, w - 6, (h - depth) * 0.4, Math.max(4, radius - 3));

  g.lineStyle(options.lineWidth !== undefined ? options.lineWidth : 2, line, lineAlpha);
  g.strokeRoundedRect(x, y, w, h - depth * 0.35, radius);
}
