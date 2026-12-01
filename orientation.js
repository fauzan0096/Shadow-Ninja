// The game is played sideways and only sideways. The canvas always fills the
// panel exactly as it is, and nothing is ever laid out tall: while the phone is
// held upright a card covers the screen and asks for a turn, and the play scene
// is held so the ninja is not dying behind it.
//
// Nothing is rotated with CSS: a turned canvas confuses the pointer hit test on
// this runtime, which leaves every button dead, so the canvas always fills the
// panel exactly as it is. Turn the phone and the web view turns with it, and the
// game lays itself out again on the resize.

let styled = false;

function panelSize() {
  const view = window.visualViewport;

  const width = Math.round(
    view && view.width ? view.width : window.innerWidth || document.documentElement.clientWidth
  );
  const height = Math.round(
    view && view.height ? view.height : window.innerHeight || document.documentElement.clientHeight
  );

  return { width, height };
}

/// The one place the canvas box is described. It is pinned to the panel's top
/// left so Phaser's own inline sizing cannot leave a letterboxed strip behind.
function injectStyle() {
  if (styled || !document.head) return;
  styled = true;

  const style = document.createElement('style');
  style.textContent = [
    '#stage canvas {',
    '  position: fixed !important;',
    '  left: 0 !important;',
    '  top: 0 !important;',
    '  margin: 0 !important;',
    '  max-width: none !important;',
    '  max-height: none !important;',
    '  width: var(--game-width, 100%) !important;',
    '  height: var(--game-height, 100%) !important;',
    '  transform: none !important;',
    '}'
  ].join('\n');

  document.head.appendChild(style);
}

function styleCanvas(width, height) {
  const root = document.documentElement.style;
  root.setProperty('--game-width', `${width}px`);
  root.setProperty('--game-height', `${height}px`);
}

/// Holds the play scene while the phone is upright, so the ninja is not dying
/// behind a card nobody can see through.
function holdPlay(game, hold) {
  const scenes = game.scene;
  if (!scenes || !scenes.isActive || !scenes.isPaused) return;

  if (hold) {
    if (scenes.isActive('Game') && !scenes.isPaused('Game')) scenes.pause('Game');
    return;
  }

  if (scenes.isPaused('Game')) scenes.resume('Game');
}

/// Shows the card that asks for the phone to be turned, and holds the game
/// while it is up.
function applyUpright(game, upright) {
  const root = document.documentElement;
  if (root) root.classList.toggle('turn-phone', upright);

  holdPlay(game, upright);
}

/// Asks the phone itself to hold landscape where the browser allows it. iOS
/// ignores this, which is why the card above exists at all.
function requestLandscape() {
  const orientation = window.screen && window.screen.orientation;
  if (!orientation || typeof orientation.lock !== 'function') return;

  const attempt = () => {
    try {
      const locked = orientation.lock('landscape');
      if (locked && locked.catch) locked.catch(() => {});
    } catch (error) {
      // A browser that will not lock leaves the card to do the asking.
    }
  };

  attempt();

  // A lock asked for outside a gesture is refused on most browsers, so it is
  // asked again on the first press.
  window.addEventListener('pointerdown', attempt, { once: true });
}

/// Makes the game exactly the size of the panel, and asks for a turn whenever
/// the phone is standing upright.
export function applyOrientation(game) {
  if (!game || !game.canvas) return;

  const { width, height } = panelSize();
  if (!width || !height) return;

  injectStyle();

  const size = game.scale.gameSize;
  if (size.width !== width || size.height !== height) {
    game.scale.resize(width, height);
  }

  styleCanvas(width, height);

  // A hair of margin, so a panel that is only just square is not flashed back
  // and forth between the card and the game on every resize.
  applyUpright(game, height > width * 1.02);
}

/// Where a page point falls inside the canvas.
export function gamePoint(game, pageX, pageY) {
  const canvas = game.canvas;
  const rect = canvas.getBoundingClientRect();

  const cssWidth = canvas.offsetWidth || rect.width || 1;
  const cssHeight = canvas.offsetHeight || rect.height || 1;

  const scaleX = canvas.width / cssWidth;
  const scaleY = canvas.height / cssHeight;

  return {
    x: (pageX - rect.left) * scaleX,
    y: (pageY - rect.top) * scaleY
  };
}

export function watchOrientation(game) {
  // The phone is asked for landscape once, and again on the first press if the
  // browser refused the first ask.
  requestLandscape();

  const apply = () => {
    if (game.isBooted) applyOrientation(game);
  };

  if (game.isBooted) apply();
  else game.events.once('ready', apply);

  // The game only has a canvas once it has booted; these catch it whatever
  // order the boot and the ready event arrive in.
  window.setTimeout(apply, 60);
  window.setTimeout(apply, 400);

  window.addEventListener('resize', apply);
  window.addEventListener('orientationchange', () => {
    window.setTimeout(apply, 250);
  });

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', apply);
  }
}
