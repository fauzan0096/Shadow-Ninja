// The front screen: a dark palace gate at night, the game's title, the ninja
// standing by the lantern, and the two ways in — continue at the furthest roof
// unlocked, or start again from nothing.

import { registerIcons } from './icons.js';
import { buildWorldTextures } from './textures.js';
import { buildSpriteTextures } from './sprites.js';
import { LEVELS } from './levels.js';
import { loadProgress, isUnlocked, resetProgress } from './progress.js';
import { watchPress, inRect, inCircle } from './press.js';
import { copyUpgradeBrief, loadUpgradeBrief } from './upgrade.js';
import { haptic } from './haptics.js';
import { safeInsets } from './layout.js';
import { COLORS, drawStoneButton, touchSize, reducedMotion, openScene, emergeScene } from './style.js';
import { sound } from './sound.js';

const FONT = '-apple-system, system-ui, sans-serif';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    if (this.scene.isActive('Game')) this.scene.stop('Game');
    if (this.scene.isActive('Hud')) this.scene.stop('Hud');

    buildWorldTextures(this);
    buildSpriteTextures(this);
    registerIcons(this, ['volume-2', 'volume-x', 'settings', 'share-2']);

    // The upgrade brief is pulled in while the menu sits idle, so a tap on the
    // build number can copy it without waiting for the network.
    loadUpgradeBrief();

    this.confirmNew = false;

    this.backdrop = this.add.graphics().setDepth(0);
    this.gate = this.add.graphics().setDepth(1);
    this.moon = this.add.image(0, 0, 'glow').setDepth(0).setAlpha(0.35).setTint(0xff8a90);

    // The fighter the player last chose stands by the gate.
    const save = loadProgress();
    const hero = save.hero === 'kunoichi' ? 'kunoichi' : 'ninja';
    this.bestEndless = save.endless || { score: 0, roofs: 0, metres: 0 };

    this.ninja = this.add.sprite(0, 0, hero, 0).setOrigin(0.5, 1).setScale(2.4).setDepth(2);
    this.tweens.add({
      targets: this.ninja,
      y: '-=6',
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    this.title = this.add
      .text(0, 0, 'SHADOW NINJA', {
        fontFamily: FONT,
        fontSize: '44px',
        fontStyle: 'bold',
        color: '#f7ecdd'
      })
      .setOrigin(0.5)
      .setDepth(3);

    this.title.setInteractive();
    this.title.on('pointerdown', () => {
      sound.play('clear');
      this.tweens.add({ targets: this.title, scale: 1.06, duration: 120, yoyo: true });
    });

    this.buttons = this.add.graphics().setDepth(2);
    this.titleRule = this.add.graphics().setDepth(3);

    // One line of what the game is, for the first thirty seconds on the phone.
    // A title screen that says nothing about where the player is going holds
    // nobody, whatever the game behind it does.
    this.tagline = this.add
      .text(0, 0, 'TWELVE ROOFS BETWEEN YOU AND THE WARLORD', {
        fontFamily: FONT,
        fontSize: '12px',
        color: '#8f8079'
      })
      .setOrigin(0.5)
      .setDepth(3);

    this.continueText = this.add
      .text(0, 0, 'CONTINUE', {
        fontFamily: FONT,
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#f7ecdd'
      })
      .setOrigin(0.5)
      .setDepth(3);

    this.newText = this.add
      .text(0, 0, 'NEW GAME', {
        fontFamily: FONT,
        fontSize: '13px',
        color: '#cdb6b6'
      })
      .setOrigin(0.5)
      .setDepth(3);

    // The second way to play, and the best run it has ever had.
    this.endlessText = this.add
      .text(0, 0, 'ENDLESS', {
        fontFamily: FONT,
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#f7ecdd'
      })
      .setOrigin(0.5)
      .setDepth(3);

    this.bestText = this.add
      .text(0, 0, this.bestLine(), {
        fontFamily: FONT,
        fontSize: '12px',
        color: '#a98f95'
      })
      .setOrigin(0.5)
      .setDepth(3);

    this.endlessZone = this.add.zone(0, 0, 10, 10).setInteractive();
    this.endlessZone.on('pointerdown', () =>
      this.pressButton('endless', () => this.startEndless())
    );

    this.continueZone = this.add.zone(0, 0, 10, 10).setInteractive();
    this.continueZone.on('pointerdown', () =>
      this.pressButton('continue', () => this.startContinue())
    );

    this.newZone = this.add.zone(0, 0, 10, 10).setInteractive();
    this.newZone.on('pointerdown', () => this.pressButton('new', () => this.startNewGame()));

    // Settings, written out under the menu so it is never hard to find.
    this.settingsButton = this.add.graphics().setDepth(2);
    this.settingsMenuIcon = this.add.image(0, 0, 'icon-settings').setDepth(3).setTint(0xf4efe2);
    this.settingsMenuText = this.add
      .text(0, 0, 'SETTINGS', {
        fontFamily: FONT,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#cdb6b6'
      })
      .setOrigin(0.5)
      .setDepth(3);

    this.settingsMenuZone = this.add.zone(0, 0, 10, 10).setInteractive();
    this.settingsMenuZone.on('pointerdown', () =>
      this.pressButton('settings', () => this.openSettings())
    );

    // Menus also read the raw press, so a button answers even if Phaser's own
    // pointer hit test misses it on the turned screen.
    watchPress(this, (x, y) => this.pressAt(x, y));

    this.mutePad = this.add.image(0, 0, 'pad').setDepth(4).setAlpha(0.65);
    this.mutePad.setInteractive(new Phaser.Geom.Circle(64, 64, 64), Phaser.Geom.Circle.Contains);
    this.muteIcon = this.add.image(0, 0, 'icon-volume-2').setDepth(5).setTint(0xf4efe2);
    this.mutePad.on('pointerdown', () => this.pressPad(this.mutePad, () => this.toggleMute()));

    // Settings and share sit above the speaker, in the same corner.
    this.settingsPad = this.add.image(0, 0, 'pad').setDepth(4).setAlpha(0.6);
    this.settingsPad.setInteractive(new Phaser.Geom.Circle(64, 64, 64), Phaser.Geom.Circle.Contains);
    this.settingsIcon = this.add.image(0, 0, 'icon-settings').setDepth(5).setTint(0xf4efe2);
    this.settingsPad.on('pointerdown', () =>
      this.pressPad(this.settingsPad, () => this.openSettings())
    );

    if (!this.textures.exists('icon-settings')) this.settingsIcon.setVisible(false);
    if (!this.textures.exists('icon-settings')) this.settingsMenuIcon.setVisible(false);

    this.sharePad = this.add.image(0, 0, 'pad').setDepth(4).setAlpha(0.6);
    this.sharePad.setInteractive(new Phaser.Geom.Circle(64, 64, 64), Phaser.Geom.Circle.Contains);
    this.shareIcon = this.add.image(0, 0, 'icon-share-2').setDepth(5).setTint(0xf4efe2);
    this.sharePad.on('pointerdown', () => this.pressPad(this.sharePad, () => this.shareGame()));

    this.toast = this.add
      .text(0, 0, '', {
        fontFamily: FONT,
        fontSize: '11px',
        color: '#ffd98a'
      })
      .setOrigin(0.5)
      .setDepth(6)
      .setAlpha(0);

    // What a pressed button is doing while the next screen is built: a press
    // that shows nothing happening is a press the player makes again.
    this.loadingText = this.add
      .text(0, 0, 'OPENING…', {
        fontFamily: FONT,
        fontSize: '12px',
        color: '#8f8079'
      })
      .setOrigin(0.5)
      .setDepth(6)
      .setAlpha(0);

    // The build running on screen, in the corner: if this is missing from the
    // title, the game being played is not this copy. Tapping it copies the
    // project's upgrade brief, which is how this game is handed to an AI from
    // the phone itself.
    this.buildText = this.add
      .text(0, 0, 'v0.21.0', {
        fontFamily: FONT,
        fontSize: '12px',
        color: '#8f8079'
      })
      .setOrigin(0, 0.5)
      .setDepth(6)
      .setInteractive();

    this.buildText.on('pointerdown', () => this.copyBrief());

    this.applyMute(sound.isMuted());

    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.layout, this);
    });

    this.layout(this.scale.gameSize);
    emergeScene(this);
    this.playIntro();
    sound.playMusic('palace');
  }

  update() {
    sound.update();
  }

  layout(gameSize) {
    const { width, height } = gameSize;
    if (!width || !height) return;

    const insets = safeInsets();
    const portrait = height > width * 1.05;
    const top = insets.top;
    const groundY = Math.round(height * (portrait ? 0.87 : 0.78));

    this.backdrop.clear();
    this.backdrop.fillGradientStyle(0x08040a, 0x08040a, 0x26090f, 0x120407, 1);
    this.backdrop.fillRect(0, 0, width, height);

    this.backdrop.fillStyle(0x0d0508, 1);
    this.backdrop.fillRect(0, groundY, width, height - groundY);
    this.backdrop.fillStyle(COLORS.gold, 0.3);
    this.backdrop.fillRect(0, groundY, width, 2);

    this.moon
      .setPosition(width * (portrait ? 0.78 : 0.84), top + height * 0.1)
      .setScale(Math.max(2, width / 320));

    // The gate the ninja stands by, kept off the column of buttons.
    const gx = width * (portrait ? 0.85 : 0.64);
    const gateScale = portrait ? 0.7 : 1;
    const gateTop = groundY - Math.min(height * (portrait ? 0.34 : 0.62), 260);

    this.gate.clear();
    this.gate.fillStyle(0x1a060b, 1);
    this.gate.fillRect(gx - 82 * gateScale, gateTop, 16 * gateScale, groundY - gateTop);
    this.gate.fillRect(gx + 66 * gateScale, gateTop, 16 * gateScale, groundY - gateTop);
    this.gate.fillRect(gx - 108 * gateScale, gateTop - 8, 216 * gateScale, 14);
    this.gate.fillRect(gx - 92 * gateScale, gateTop + 32, 184 * gateScale, 10);
    this.gate.fillStyle(COLORS.ember, 0.2);
    this.gate.fillRect(gx - 108 * gateScale, gateTop - 8, 216 * gateScale, 3);

    this.ninja
      .setScale(portrait ? 1.7 : 2.4)
      .setPosition(width * (portrait ? 0.22 : 0.2), groundY + 4);

    const titleSize = Math.round(
      Math.min(portrait ? 44 : 56, Math.max(24, width * (portrait ? 0.115 : 0.082)))
    );
    this.title.setFontSize(titleSize).setPosition(width / 2, top + titleSize * 1.2);

    // A thin gold rule under the title, so the top of the screen has weight.
    this.titleRule.clear();
    const ruleW = Math.min(width * 0.5, 220);
    this.titleRule.fillStyle(COLORS.gold, 0.5);
    this.titleRule.fillRect(width / 2 - ruleW / 2, this.title.y + titleSize * 0.72, ruleW, 1.5);

    this.tagline
      .setFontSize(Math.max(12, Math.round(titleSize * 0.24)))
      .setPosition(width / 2, this.title.y + titleSize * 0.72 + Math.max(15, titleSize * 0.32));

    // Buttons: one wide way in, then the two runs side by side under it, then the
    // settings row. Four bars stacked in one column read as a list; two choices
    // held in a row read as a menu, which is what this screen is.
    const primaryW = Math.min(portrait ? 320 : 300, width * (portrait ? 0.82 : 0.44));
    const primaryH = Math.max(48, Math.min(height * (portrait ? 0.11 : 0.136), 78));

    const pairW = Math.min(portrait ? 150 : 156, width * (portrait ? 0.38 : 0.2));
    const pairH = Math.max(40, Math.min(height * (portrait ? 0.085 : 0.115), 62));

    const gap = Math.max(9, Math.min(18, height * 0.022));
    const pairGap = Math.max(10, Math.min(18, width * 0.025));
    const continueY = Math.round(height * (portrait ? 0.46 : 0.44));
    const pairY = continueY + primaryH / 2 + gap + pairH / 2;

    const setW = Math.min(portrait ? 200 : 176, width * (portrait ? 0.52 : 0.28));
    const setH = Math.max(32, Math.min(height * (portrait ? 0.062 : 0.085), 46));
    const settingsY = pairY + pairH / 2 + gap + setH / 2;

    const endlessX = width / 2 - pairW / 2 - pairGap / 2;
    const newX = width / 2 + pairW / 2 + pairGap / 2;

    // The buttons are kept as shapes so a press can sink one of them into the
    // stone on the frame it happens, before the next screen is built.
    this.buttonShapes = [
      ['continue', width / 2, continueY, primaryW, primaryH, true],
      ['endless', endlessX, pairY, pairW, pairH, false],
      ['new', newX, pairY, pairW, pairH, false]
    ];
    this.settingsShape = [width / 2, settingsY, setW, setH];

    this.paintButtons();

    const settingsFont = Math.max(12, Math.round(Math.min(setH * 0.36, setW * 0.16)));
    this.settingsMenuText.setFontSize(settingsFont).setPosition(width / 2 + setH * 0.3, settingsY);
    this.settingsMenuIcon
      .setScale((setH * 0.42) / 96)
      .setPosition(width / 2 - this.settingsMenuText.width / 2 - setH * 0.36, settingsY);

    this.settingsMenuZone.setPosition(width / 2, settingsY).setSize(setW, setH);

    this.continueText
      .setFontSize(Math.round(Math.min(primaryH * 0.42, primaryW * 0.17)))
      .setPosition(width / 2, continueY);

    this.endlessText
      .setFontSize(Math.max(12, Math.round(Math.min(pairH * 0.4, pairW * 0.17))))
      .setPosition(endlessX, pairY);

    this.newText
      .setFontSize(Math.max(12, Math.round(Math.min(pairH * 0.4, pairW * 0.18))))
      .setPosition(newX, pairY);

    this.bestText
      .setFontSize(Math.max(12, Math.min(14, Math.round(width * 0.03))))
      .setPosition(width / 2, settingsY + setH / 2 + Math.max(10, height * 0.018));

    this.continueZone.setPosition(width / 2, continueY).setSize(primaryW, primaryH);
    this.endlessZone.setPosition(endlessX, pairY).setSize(pairW, pairH);
    this.newZone.setPosition(newX, pairY).setSize(pairW, pairH);

    // The corner controls are held at the smallest target a thumb can hit, so
    // none of them is ever a near miss.
    const muteSize = touchSize(Math.min(48, Math.max(44, width * 0.06)));
    const corner = touchSize(Math.min(48, Math.max(44, width * 0.07)));
    const cornerX = width - Math.max(muteSize, corner) - 8;
    const muteY = height - insets.bottom - muteSize - 10;
    const cornerSettingsY = muteY - muteSize * 2.05;
    const shareY = cornerSettingsY - corner * 2.05;

    this.mutePad.setPosition(cornerX, muteY).setScale((muteSize * 2) / 128);
    this.muteIcon.setScale((muteSize * 0.95) / 96).setPosition(cornerX, muteY);

    this.settingsPad.setPosition(cornerX, cornerSettingsY).setScale((corner * 2) / 128);
    this.settingsIcon
      .setScale((corner * 1.05) / 96)
      .setPosition(cornerX, cornerSettingsY);

    this.sharePad.setPosition(cornerX, shareY).setScale((corner * 2) / 128);
    this.shareIcon.setScale((corner * 1.0) / 96).setPosition(cornerX, shareY);

    this.toast.setFontSize(Math.max(12, Math.round(width * 0.03)));
    this.toast.setPosition(width / 2, muteY - 18);

    this.buildText.setFontSize(Math.max(12, Math.round(width * 0.026)));
    this.buildText.setPosition(14, height - insets.bottom - 14);

    // What the pressed button is doing while the next screen is built: a press
    // that shows nothing happening is a press the player makes again.
    this.loadingText.setFontSize(Math.max(12, Math.round(width * 0.03)));
    this.loadingText.setPosition(width / 2, muteY - 44);
  }

  /// Draws the menu, with one button sunk into the stone if it is: a button
  /// that answers on the frame it is touched never feels late, however much work
  /// the next roof has to do before it can appear.
  paintButtons(pressed) {
    this.buttons.clear();

    for (const [key, x, y, w, h, primary] of this.buttonShapes || []) {
      drawStoneButton(this.buttons, x, y, w, h, {
        primary,
        pressed: pressed === key
      });
    }

    if (this.settingsShape) {
      const [x, y, w, h] = this.settingsShape;
      drawStoneButton(this.settingsButton, x, y, w, h, { pressed: pressed === 'settings' });
    }
  }

  /// Holds the button down for a moment, then does what it does. The press comes
  /// first because that is the half of it the hand reads.
  pressButton(key, action) {
    if (this.pressedKey) return;

    this.pressedKey = key;
    this.paintButtons(key);
    haptic('tick');
    this.tweens.add({ targets: this.loadingText, alpha: 1, duration: 80 });

    this.time.delayedCall(85, () => {
      this.pressedKey = null;
      this.paintButtons();
      action();
    });
  }

  /// The same short answer for a round pad in the corner of the screen.
  pressPad(pad, action) {
    if (!pad || pad.pressedAt) return;

    pad.pressedAt = true;
    const scale = pad.scaleX;
    pad.setScale(scale * 0.86);
    haptic('tick');

    this.time.delayedCall(85, () => {
      pad.pressedAt = false;
      pad.setScale(scale);
      action();
    });
  }

  /// The best endless run so far, or a word saying there has not been one.
  bestLine() {
    if (!this.bestEndless || !this.bestEndless.score) return 'No run yet';
    return (
      `Best ${this.bestEndless.score}  ·  ${this.bestEndless.roofs} roofs` +
      `  ·  ${this.bestEndless.metres} m`
    );
  }

  /// The rectangle a button zone covers, for the raw press check.
  rectOf(zone) {
    return {
      x: zone.x - zone.width / 2,
      y: zone.y - zone.height / 2,
      w: zone.width,
      h: zone.height
    };
  }

  /// One action per press, whichever path of input reported it.
  guardTap() {
    const now = Date.now();
    if (now - (this.lastTapAt || 0) < 90) return false;
    this.lastTapAt = now;
    return true;
  }

  /// The reach of a round pad, taken from the pad the scene actually drew. A hit
  /// area smaller than the stone is a tap that lands on its edge and does
  /// nothing, which the player reads as a button that missed.
  padReach(pad) {
    return (pad.displayWidth || 0) / 2 + 6;
  }

  pressAt(x, y) {
    if (!this.mutePad) return;

    const muteRadius = this.padReach(this.mutePad);

    if (inCircle(x, y, this.mutePad.x, this.mutePad.y, muteRadius)) {
      this.pressPad(this.mutePad, () => this.toggleMute());
      return;
    }

    if (inRect(x, y, this.rectOf(this.continueZone), 16)) {
      this.pressButton('continue', () => this.startContinue());
      return;
    }

    if (inRect(x, y, this.rectOf(this.endlessZone), 16)) {
      this.pressButton('endless', () => this.startEndless());
      return;
    }

    if (inRect(x, y, this.rectOf(this.newZone), 16)) {
      this.pressButton('new', () => this.startNewGame());
      return;
    }

    if (this.settingsMenuZone && inRect(x, y, this.rectOf(this.settingsMenuZone), 16)) {
      this.pressButton('settings', () => this.openSettings());
      return;
    }

    if (this.settingsPad && inCircle(x, y, this.settingsPad.x, this.settingsPad.y, this.padReach(this.settingsPad))) {
      this.pressPad(this.settingsPad, () => this.openSettings());
      return;
    }

    if (this.sharePad && inCircle(x, y, this.sharePad.x, this.sharePad.y, this.padReach(this.sharePad))) {
      this.pressPad(this.sharePad, () => this.shareGame());
      return;
    }

    // The build number in the corner hands the upgrade brief to the clipboard.
    const build = this.buildText;
    if (
      build &&
      inRect(
        x,
        y,
        { x: build.x, y: build.y - build.height / 2, w: build.width, h: build.height },
        14
      )
    ) {
      this.copyBrief();
    }
  }

  startContinue() {
    if (!this.guardTap()) return;

    const progress = loadProgress();
    let target = 0;

    for (let i = 0; i < LEVELS.length; i += 1) {
      if (isUnlocked(i, progress.cleared)) target = i;
    }

    sound.play('jump');
    openScene(this, 'Game', { level: target });
  }

  startEndless() {
    if (!this.guardTap()) return;

    sound.play('jump');
    openScene(this, 'Game', { endless: true, roof: 0, metres: 0 });
  }

  startNewGame() {
    if (!this.guardTap()) return;

    if (!this.confirmNew) {
      this.confirmNew = true;
      this.newText.setText('TAP AGAIN TO ERASE');
      this.newText.setColor('#ff8b98');
      this.time.delayedCall(3000, () => this.resetNewGame());
      return;
    }

    resetProgress();
    this.resetNewGame();
    sound.play('trap');
  }

  resetNewGame() {
    this.confirmNew = false;
    this.newText.setText('NEW GAME');
    this.newText.setColor('#cdb6b6');
    this.loadingText.setAlpha(0);
  }

  toggleMute() {
    if (!this.guardTap()) return;

    this.applyMute(sound.toggleMuted());
  }

  applyMute(muted) {
    this.muteIcon.setTexture(muted ? 'icon-volume-x' : 'icon-volume-2');
    this.muteIcon.setAlpha(muted ? 0.4 : 1);
    this.mutePad.setAlpha(muted ? 0.4 : 0.65);
  }

  openSettings() {
    if (!this.guardTap()) return;

    sound.play('jump');
    openScene(this, 'Settings');
  }

  /// Hands the game to the phone's own share sheet, or copies the link.
  shareGame() {
    if (!this.guardTap()) return;

    const url = window.location.href;
    const data = {
      title: 'Shadow Ninja',
      text: 'Shadow Ninja — a rooftop ninja platformer.',
      url
    };

    if (navigator.share) {
      navigator.share(data).catch(() => {
        // A cancelled share is not worth reporting.
      });
      return;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(() => this.showToast('Link copied'))
        .catch(() => this.showToast('Copy it from the address bar'));
      return;
    }

    this.showToast(url);
  }

  showToast(message) {
    this.toast.setText(message).setAlpha(0);
    this.tweens.killTweensOf(this.toast);
    this.tweens.add({ targets: this.toast, alpha: 1, duration: 180, hold: 1500, yoyo: true });
  }

  /// Copies the project's upgrade brief, so it can be pasted into an AI. The
  /// brief is the document at the root of the game (UPGRADE.md).
  copyBrief() {
    if (!this.guardTap()) return;

    copyUpgradeBrief((copied, message) => {
      if (copied) sound.play('clear');
      this.showToast(message);
    });
  }

  /// The opening shot: the dark lifts off the gate, the title settles into
  /// place, and the menu rises under it. It plays once per session.
  playIntro() {
    if (this.registry.get('introPlayed')) return;
    this.registry.set('introPlayed', true);

    // A player who has asked the system for less motion gets the screen as it
    // already is: skipping the sweep hides nothing, so nothing is lost by it.
    if (reducedMotion()) return;

    const { width, height } = this.scale.gameSize;

    const veil = this.add.graphics().setDepth(92);
    veil.fillStyle(0x040206, 1);
    veil.fillRect(0, 0, width, height);

    const titleScale = this.title.scaleX || 1;
    this.title.setAlpha(0).setScale(titleScale * 1.35);
    this.tweens.add({
      targets: this.title,
      alpha: 1,
      scale: titleScale,
      duration: 900,
      delay: 320,
      ease: 'Cubic.easeOut'
    });

    this.ninja.setAlpha(0);
    this.tweens.add({ targets: this.ninja, alpha: 1, duration: 500, delay: 420 });

    const rising = [
      this.continueText,
      this.endlessText,
      this.newText,
      this.bestText,
      this.tagline,
      this.buttons,
      this.titleRule,
      this.settingsButton,
      this.settingsMenuText,
      this.settingsMenuIcon
    ];

    for (const object of rising) object.setAlpha(0);
    this.tweens.add({
      targets: rising,
      alpha: 1,
      duration: 800,
      delay: 720,
      ease: 'Sine.easeOut'
    });

    // A lantern bloom behind the palace as the dark lifts, then a soft glow.
    const bloom = this.add
      .image(width / 2, height * 0.55, 'glow')
      .setDepth(1)
      .setTint(0xffb066)
      .setScale(0.4)
      .setAlpha(0);

    this.tweens.add({
      targets: bloom,
      alpha: 0.32,
      scale: 2.4,
      duration: 1300,
      delay: 200,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.tweens.add({ targets: bloom, alpha: 0.1, duration: 900 });
      }
    });

    this.tweens.add({
      targets: veil,
      alpha: 0,
      duration: 900,
      delay: 160,
      ease: 'Sine.easeIn',
      onComplete: () => veil.destroy()
    });
  }
}
