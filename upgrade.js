// The upgrade brief the game ships with, so the project can be handed to an AI
// straight from the phone: a tap on the build number in the title screen puts the
// brief on the clipboard, ready to paste into a coding assistant.
//
// The brief itself is one plain document at the root (UPGRADE.md) rather than a
// copy of it inside the game, so there is a single text to keep up to date.

const BRIEF = 'UPGRADE.md';

// The brief as it was last fetched. Holding it means the copy happens inside the
// tap itself, which is the only moment the browser allows the clipboard.
let held = '';

/// Fetches the brief in the background. Called once when a menu opens, so a tap
/// later has something to copy already.
export function loadUpgradeBrief() {
  fetch(`${BRIEF}?ts=${Date.now()}`, { cache: 'no-store' })
    .then((response) => (response.ok ? response.text() : ''))
    .then((text) => {
      held = text;
    })
    .catch(() => {
      // Offline, or the brief is not in this build: the tap says so instead.
      held = '';
    });
}

/// Puts the brief on the clipboard, or opens it when it cannot be copied. Calls
/// `done(copied, text)` with what to tell the player either way.
export function copyUpgradeBrief(done) {
  const finish = (copied, text) => {
    if (done) done(copied, text);
  };

  if (held && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard
      .writeText(held)
      .then(() => finish(true, 'Upgrade brief copied'))
      .catch(() => finish(false, 'Could not copy the brief'));
    return;
  }

  // Nothing held yet, or no clipboard: fetch it once and copy in this tap.
  fetch(`${BRIEF}?ts=${Date.now()}`, { cache: 'no-store' })
    .then((response) => {
      if (!response.ok) throw new Error('no brief');
      return response.text();
    })
    .then((text) => {
      held = text;

      if (!navigator.clipboard || !navigator.clipboard.writeText) {
        throw new Error('no clipboard');
      }

      return navigator.clipboard
        .writeText(text)
        .then(() => finish(true, 'Upgrade brief copied'));
    })
    .catch(() => {
      // A browser without the clipboard can still show the document itself.
      const opened = window.open(BRIEF, '_blank');
      finish(false, opened ? 'Brief opened' : 'Could not copy the brief');
    });
}
