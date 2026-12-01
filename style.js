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

/// A dark stone button with a gold hairline and a lit top edge. `primary` marks
/// the one the player most likely wants, so it alone carries the full gold trim.
/// `pressed` sinks it into the floor: a menu that answers on the frame it is
/// touched never feels late, whatever the next screen has to build first.
export function drawStoneButton(g, x, y, w, h, options = {}) {
  const primary = Boolean(options.primary);
  const pressed = Boolean(options.pressed);
  const radius = Math.min(14, h * 0.3);

  const left = x - w / 2;
  const top = y - h / 2;
  const depth = Math.max(3, h * 0.09);
  const lift = pressed ? depth : 0;
  const faceH = h - depth * 0.4 - lift;

  const face = pressed ? COLORS.panelDark : primary ? COLORS.panelFace : COLORS.panel;
  const faceAlpha = primary && !pressed ? 0.99 : 0.97;

  // The cast shadow under the stone, which shrinks as the stone sinks.
  g.fillStyle(0x000000, pressed ? 0.28 : 0.45);
  g.fillRoundedRect(left + 2, top + depth + 2, w, h, radius);

  // The block itself, with a darker base under it so the face is raised.
  g.fillStyle(COLORS.panelBase, 1);
  g.fillRoundedRect(left, top + depth * 0.6, w, h, radius);
  g.fillStyle(face, faceAlpha);
  g.fillRoundedRect(left, top + lift, w, faceH, radius);

  if (pressed) {
    // Pressed: the crown is in shadow inside the hole it just sank into.
    g.fillStyle(0x000000, 0.32);
    g.fillRoundedRect(left + 3, top + lift + 2, w - 6, faceH * 0.42, Math.max(4, radius - 3));
  } else {
    // A lighter crown and a shaded foot: the bevel that reads as thickness.
    g.fillStyle(0xffffff, primary ? 0.08 : 0.05);
    g.fillRoundedRect(left + 3, top + 3, w - 6, faceH * 0.44, Math.max(4, radius - 3));
    g.fillStyle(0x000000, 0.2);
    g.fillRoundedRect(left + 3, top + faceH * 0.62, w - 6, faceH * 0.3, Math.max(4, radius - 3));
  }

  const line = pressed ? COLORS.emberDim : primary ? COLORS.gold : COLORS.emberDim;
  const lineAlpha = pressed ? 0.5 : primary ? 0.95 : 0.72;

  g.lineStyle(primary && !pressed ? 2 : 1.5, line, lineAlpha);
  g.strokeRoundedRect(left, top + lift, w, faceH, radius);

  if (pressed) {
    // One warm line low in the hole, where the lantern still reaches.
    g.fillStyle(COLORS.ember, 0.16);
    g.fillRect(left + w * 0.09, top + faceH - 3, w * 0.82, 1.5);
  } else {
    // A warm line along the top edge and a soft ember wash under it.
    g.fillStyle(COLORS.gold, primary ? 0.6 : 0.3);
    g.fillRect(left + w * 0.09, top + 2, w * 0.82, 1.5);
    g.fillStyle(COLORS.ember, primary ? 0.13 : 0.07);
    g.fillRoundedRect(left + 6, top + 5, w - 12, Math.max(3, faceH * 0.2), radius * 0.5);
  }
}

  const left = x - w / 2;
  const top = y - h / 2;
  const depth = Math.max(3, h * 0.09);

  // The cast shadow under the stone.
  g.fillStyle(0x000000, 0.45);
  g.fillRoundedRect(left + 2, top + depth + 2, w, h, radius);

  // The block itself, with a darker base under it so the face is raised.
  g.fillStyle(COLORS.panelBase, 1);
  g.fillRoundedRect(left, top + depth * 0.6, w, h, radius);
  g.fillStyle(primary ? COLORS.panelFace : COLORS.panel, primary ? 0.99 : 0.96);
  g.fillRoundedRect(left, top, w, h - depth * 0.4, radius);

  // A lighter crown and a shaded foot: the bevel that reads as thickness.
  g.fillStyle(0xffffff, primary ? 0.08 : 0.05);
  g.fillRoundedRect(left + 3, top + 3, w - 6, (h - depth) * 0.44, Math.max(4, radius - 3));
  g.fillStyle(0x000000, 0.2);
  g.fillRoundedRect(left + 3, top + (h - depth) * 0.62, w - 6, (h - depth) * 0.3, Math.max(4, radius - 3));

  g.lineStyle(primary ? 2 : 1.5, primary ? COLORS.gold : COLORS.emberDim, primary ? 0.95 : 0.72);
  g.strokeRoundedRect(left, top, w, h - depth * 0.4, radius);

  // A warm line along the top edge and a soft ember wash under it.
  g.fillStyle(COLORS.gold, primary ? 0.6 : 0.3);
  g.fillRect(left + w * 0.09, top + 2, w * 0.82, 1.5);
  g.fillStyle(COLORS.ember, primary ? 0.13 : 0.07);
  g.fillRoundedRect(left + 6, top + 5, w - 12, Math.max(3, (h - depth) * 0.2), radius * 0.5);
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
