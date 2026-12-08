import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { loadTuningOverrides } from '@/config/physics';
import { registerAnimations } from '@/core/animations';
import { audio } from '@/core/audio';
import { EnvironmentController } from '@/core/environment';
import { createGameTextures, HERO_IDS, TEX } from '@/core/textures';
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

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENES.PRELOAD);
  }

  preload(): void {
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

    new EnvironmentController(this, 'day', 'clear', GAME.WIDTH);

    // Classic Mario grass + brick floor with Warp Pipe, ? Blocks, and Flagpole
    for (let x = 16; x < GAME.WIDTH + 32; x += 32) {
      this.add.image(x, GAME.HEIGHT - 48, TEX.tileGrass);
      this.add.image(x, GAME.HEIGHT - 16, TEX.tileDirt);
    }
    this.add.image(88, GAME.HEIGHT - 96, TEX.pipe);
    this.add.image(154, GAME.HEIGHT - 148, TEX.brick);
    this.add.image(186, GAME.HEIGHT - 148, TEX.qblock, 0);
    this.add.image(218, GAME.HEIGHT - 148, TEX.mushroom);
    this.add.image(GAME.WIDTH - 96, GAME.HEIGHT - 128, TEX.goal);
    this.add.image(GAME.WIDTH - 168, GAME.HEIGHT - 148, TEX.qblock, 0);
    this.add.image(GAME.WIDTH - 200, GAME.HEIGHT - 148, TEX.fireflower);

    const centerX = GAME.WIDTH / 2;

    // Classic Mario plaque behind DECODIFY logo
    this.add
      .rectangle(centerX, 92, 470, 96, 0xc84c0c, 0.94)
      .setStrokeStyle(5, 0x121622);
    this.add
      .rectangle(centerX, 92, 456, 82, 0xd97706, 0.35)
      .setStrokeStyle(2, 0xfef08a, 0.6);

    this.add
      .text(centerX, 88, 'DECODIFY', {
        fontFamily: GAME.FONT,
        fontSize: '72px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#121622',
        strokeThickness: 12,
      })
      .setOrigin(0.5);

    this.add
      .text(centerX, 158, 'SUPER MARIO EDITION  ·  WORLD 1 (1-1 TO 1-6)', {
        fontFamily: GAME.MONO,
        fontSize: '13.5px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#090f1c',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    this.add
      .text(
        centerX,
        184,
        'Bump ? Blocks for Super Mushroom, Fire Flower & Star · Kick Shells · Clear the Flagpole!',
        {
          fontFamily: GAME.FONT,
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#090f1c',
          strokeThickness: 3,
        },
      )
      .setOrigin(0.5);

    // Classic Mario Hero Showcase
    const lineup = HERO_IDS.slice(0, 6);
    lineup.forEach((heroId, idx) => {
      const hx = centerX - 200 + idx * 80;
      const sprite = this.add.sprite(hx, 254, `hero-${heroId}`, 0).setScale(1.22);
      sprite.play(`hero-${heroId}-run`);
      this.tweens.add({
        targets: sprite,
        y: 246,
        duration: 420,
        delay: idx * 85,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });

    new Button(this, centerX, 336, 'START WORLD 1  [ENTER]', {
      width: 310,
      height: 48,
      primary: true,
      onClick: () => this.play(),
    });

    this.aiBadge = this.add
      .text(centerX, 392, 'Checking AI Story Director...', {
        fontFamily: GAME.MONO,
        fontSize: '11.5px',
        color: '#9fb4cc',
        backgroundColor: '#090f1cbb',
        padding: { x: 10, y: 5 },
      })
      .setOrigin(0.5);

    void probeAiGateway().then((online) => {
      if (!this.scene.isActive(SCENES.TITLE)) return;
      if (isOfflineSimulated()) {
        this.aiBadge
          .setText('AI Director: OFFLINE SIMULATED · Bilingual Fallback Active')
          .setColor('#ffd166');
      } else if (online) {
        this.aiBadge
          .setText('AI Director: CONNECTED · Dynamic Bilingual Story & Sectors Ready')
          .setColor('#7ef2d0');
      } else {
        this.aiBadge
          .setText('AI Director: OFFLINE FALLBACK READY · Full 6-Stage Story Playable')
          .setColor('#a5b4fc');
      }
    });

    this.add
      .text(
        centerX,
        430,
        'A/D Move · SPACE Double-Jump · Click/F Attack · E Superpower · Shift Dash · S Drop · H Tip · M Mute',
        {
          fontFamily: GAME.MONO,
          fontSize: '11px',
          color: '#e2e8f0',
        },
      )
      .setOrigin(0.5);

    const stars = save.totalStars();
    const starLabel = stars > 0 ? `★ ${stars}/18 Stars   ·   ` : '';
    this.footer = this.add
      .text(centerX, GAME.HEIGHT - 16, `${starLabel}R twice resets saved progress`, {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#f8fafc',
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
        this.footer.setText('R twice resets saved progress').setColor('#f8fafc');
      });
      return;
    }

    save.reset();
    this.resetArmed = false;
    this.footer.setText('Saved progress erased.').setColor('#b7f0c8');
  }
}
