import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { loadTuningOverrides } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { registerAnimations } from '@/core/animations';
import { audio } from '@/core/audio';
import { createBackground } from '@/core/background';
import { createGameTextures, TEX } from '@/core/textures';
import { PLAYER_SPEC } from '@/content/player';
import { isOfflineSimulated, probeAiGateway } from '@/ai/service';
import { save } from '@/systems/SaveManager';
import { Button } from '@/ui/Button';

const AUDIO_FILES: Array<[string, string]> = [
  ['jump', 'audio/jump.wav'],
  ['doublejump', 'audio/doublejump.wav'],
  ['dash', 'audio/dash.wav'],
  ['coin', 'audio/coin.wav'],
  ['shard', 'audio/shard.wav'],
  ['stomp', 'audio/stomp.wav'],
  ['spring', 'audio/spring.wav'],
  ['hurt', 'audio/hurt.wav'],
  ['checkpoint', 'audio/checkpoint.wav'],
  ['unlock', 'audio/unlock.wav'],
  ['win', 'audio/win.wav'],
  ['music', 'audio/music.wav'],
  ['boss', 'audio/boss.wav'],
];

/**
 * Boot: restore tuning overrides, generate procedural textures, advance to Preload.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  create(): void {
    loadTuningOverrides();
    createGameTextures(this);
    this.scene.start(SCENES.PRELOAD);
  }
}

/**
 * Preload: load WAV audio safely (silently tolerates missing audio files).
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENES.PRELOAD);
  }

  preload(): void {
    // Missing optional audio files should never crash or emit hard errors.
    this.load.on('loaderror', (file: { key?: string }) => {
      if (import.meta.env?.DEV) {
        console.warn(`[audio] Optional asset skipped: ${file?.key ?? 'unknown'}`);
      }
    });

    for (const [key, path] of AUDIO_FILES) {
      this.load.audio(key, path);
    }
  }

  create(): void {
    registerAnimations(this, PLAYER_SPEC);
    audio.applyToScene(this);
    this.scene.start(SCENES.TITLE);
  }
}

export class TitleScene extends Phaser.Scene {
  private resetArmed = false;
  private footer!: Phaser.GameObjects.Text;
  private aiBadge!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.TITLE);
  }

  create(): void {
    audio.applyToScene(this);
    audio.bindAutoplayUnlock(this);
    audio.playMusic(this, 'music');

    const theme = resolveTheme('night');
    createBackground(this, theme, GAME.WIDTH);

    // Decorative cyber terrain floor strip on the Title screen
    for (let x = 16; x < GAME.WIDTH + 32; x += 32) {
      this.add.image(x, GAME.HEIGHT - 48, TEX.tileGrass).setTint(theme.tileTopTint);
      this.add.image(x, GAME.HEIGHT - 16, TEX.tileDirt).setTint(theme.tileBodyTint);
    }

    const centerX = GAME.WIDTH / 2;

    this.add
      .text(centerX, 118, 'DECODIFY', {
        fontFamily: GAME.FONT,
        fontSize: '78px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#0b1220',
        strokeThickness: 12,
      })
      .setOrigin(0.5)
      .setShadow(0, 8, '#5eead455', 16);

    this.add
      .text(centerX, 174, 'SIGNAL BREACH · 2 WORLDS · BOSS ARENA · AI SECTORS', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#7ef2d0',
      })
      .setOrigin(0.5);

    // Animated hero + collectible showcase
    const hero = this.add.sprite(centerX - 44, 250, PLAYER_SPEC.texture, 0).setScale(2.8);
    hero.play('player-run');
    this.tweens.add({
      targets: hero,
      y: 238,
      duration: 420,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const shard = this.add.image(centerX + 44, 248, TEX.shard).setScale(2.1);
    this.tweens.add({
      targets: shard,
      y: 234,
      angle: 12,
      duration: 680,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    new Button(this, centerX, 336, 'ENTER CAMPAIGN  [ENTER]', {
      width: 290,
      height: 48,
      primary: true,
      onClick: () => this.play(),
    });

    this.aiBadge = this.add
      .text(centerX, 392, 'Checking AI gateway...', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#9fb4cc',
        backgroundColor: '#0b1220aa',
        padding: { x: 10, y: 5 },
      })
      .setOrigin(0.5);

    void probeAiGateway().then((online) => {
      if (!this.scene.isActive(SCENES.TITLE)) return;
      if (isOfflineSimulated()) {
        this.aiBadge.setText('AI: OFFLINE SIMULATED · Procedural Fallback Active').setColor('#ffd166');
      } else if (online) {
        this.aiBadge.setText('AI: GATEWAY CONNECTED · Dynamic Cast & Levels Ready').setColor('#7ef2d0');
      } else {
        this.aiBadge.setText('AI: OFFLINE FALLBACK READY · Full Game Playable').setColor('#a5b4fc');
      }
    });

    this.add
      .text(
        centerX,
        432,
        'A/D Move  ·  SPACE Double-Jump  ·  SHIFT/X Dash  ·  S Drop  ·  H AI Hint  ·  M Mute  ·  ~ Tune',
        {
          fontFamily: GAME.MONO,
          fontSize: '11.5px',
          color: '#dbe7ff',
        },
      )
      .setOrigin(0.5);

    const stars = save.totalStars();
    const starLabel = stars > 0 ? `★ ${stars}/18 Stars   ·   ` : '';
    this.footer = this.add
      .text(centerX, GAME.HEIGHT - 16, `${starLabel}R twice resets save progress`, {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#e2e8f0',
      })
      .setOrigin(0.5);

    this.input.keyboard?.on('keydown-ENTER', () => this.play());
    this.input.keyboard?.on('keydown-SPACE', () => this.play());
    this.input.keyboard?.on('keydown-R', () => this.resetProgress());
    this.input.keyboard?.on('keydown-M', () => audio.toggleMute(this));
  }

  private play(): void {
    audio.playSfx(this, 'unlock', { volume: 0.5 });
    this.scene.start(SCENES.LEVEL_SELECT);
  }

  private resetProgress(): void {
    if (!this.resetArmed) {
      this.resetArmed = true;
      this.footer.setText('Press R again within 2.5s to erase saved progress').setColor('#ffb4b4');
      this.time.delayedCall(2500, () => {
        if (!this.scene.isActive(SCENES.TITLE)) return;
        this.resetArmed = false;
        this.footer.setText('R twice resets save progress').setColor('#e2e8f0');
      });
      return;
    }

    save.reset();
    this.resetArmed = false;
    this.footer.setText('Saved progress erased.').setColor('#b7f0c8');
  }
}
