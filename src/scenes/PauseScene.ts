import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { audio } from '@/core/audio';
import { isOfflineSimulated, setOfflineSimulated } from '@/ai/service';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { Button } from '@/ui/Button';

/**
 * Pause overlay with keyboard navigation, audio mixer, and AI offline simulator toggle.
 */
export class PauseScene extends Phaser.Scene {
  private levelId = '1-1';
  private buttons: Button[] = [];
  private selected = 0;
  private audioText!: Phaser.GameObjects.Text;
  private simText!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.PAUSE);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? '1-1';
    this.buttons = [];
    this.selected = 0;
    input.clearTransient();
    audio.duckMusic(true);

    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x05080d, 0.78)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay - 1);

    this.add
      .text(GAME.WIDTH / 2, 86, 'PAUSED', {
        fontFamily: GAME.FONT,
        fontSize: '48px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#0b1220',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    const actions = [
      () => this.resume(),
      () => this.restart(),
      () => this.quit(),
    ];

    this.buttons.push(
      new Button(this, GAME.WIDTH / 2, 168, 'Resume', { primary: true, onClick: actions[0] }).setDepth(DEPTH.overlay),
      new Button(this, GAME.WIDTH / 2, 224, 'Restart level', { onClick: actions[1] }).setDepth(DEPTH.overlay),
      new Button(this, GAME.WIDTH / 2, 280, 'Quit to sector select', { onClick: actions[2] }).setDepth(DEPTH.overlay),
    );
    this.selectButton(0);

    // Quick audio & AI toggles
    this.audioText = this.add
      .text(GAME.WIDTH / 2, 344, '', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#7ef2d0',
        backgroundColor: '#131d2b',
        padding: { x: 14, y: 7 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay)
      .setInteractive({ useHandCursor: true });
    this.audioText.on('pointerdown', () => {
      audio.toggleMute(this);
      this.refreshLabels();
    });

    const sfxDown = this.makeMiniBtn(GAME.WIDTH / 2 - 140, 386, 'SFX -', () => {
      audio.setSfxVolume(audio.sfxVolume - 0.15);
      this.refreshLabels();
    });
    const sfxUp = this.makeMiniBtn(GAME.WIDTH / 2 - 64, 386, 'SFX +', () => {
      audio.setSfxVolume(audio.sfxVolume + 0.15);
      this.refreshLabels();
    });
    const musDown = this.makeMiniBtn(GAME.WIDTH / 2 + 64, 386, 'BGM -', () => {
      audio.setMusicVolume(audio.musicVolume - 0.1);
      this.refreshLabels();
    });
    const musUp = this.makeMiniBtn(GAME.WIDTH / 2 + 140, 386, 'BGM +', () => {
      audio.setMusicVolume(audio.musicVolume + 0.1);
      this.refreshLabels();
    });
    void sfxDown;
    void sfxUp;
    void musDown;
    void musUp;

    this.simText = this.add
      .text(GAME.WIDTH / 2, 430, '', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#ffd166',
        backgroundColor: '#131d2b',
        padding: { x: 12, y: 6 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay)
      .setInteractive({ useHandCursor: true });
    this.simText.on('pointerdown', () => {
      setOfflineSimulated(!isOfflineSimulated());
      this.refreshLabels();
    });

    this.refreshLabels();

    this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT - 28, '↑ ↓ select   ·   ENTER confirm   ·   ESC/P resume   ·   R restart   ·   Q quit   ·   M mute', {
        fontFamily: GAME.MONO,
        fontSize: '11.5px',
        color: '#c9d6e8',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.input.keyboard?.on('keydown-UP', () => this.selectButton(this.selected - 1));
    this.input.keyboard?.on('keydown-DOWN', () => this.selectButton(this.selected + 1));
    this.input.keyboard?.on('keydown-ENTER', () => actions[this.selected]?.());
    this.input.keyboard?.on('keydown-ESC', () => this.resume());
    this.input.keyboard?.on('keydown-P', () => this.resume());
    this.input.keyboard?.on('keydown-R', () => this.restart());
    this.input.keyboard?.on('keydown-Q', () => this.quit());
    this.input.keyboard?.on('keydown-M', () => {
      audio.toggleMute(this);
      this.refreshLabels();
    });
  }

  private makeMiniBtn(x: number, y: number, label: string, onClick: () => void): Phaser.GameObjects.Text {
    return this.add
      .text(x, y, label, {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#dbe7ff',
        backgroundColor: '#1e293b',
        padding: { x: 8, y: 5 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', onClick);
  }

  private refreshLabels(): void {
    const sfxPct = Math.round(audio.sfxVolume * 100);
    const musPct = Math.round(audio.musicVolume * 100);
    this.audioText.setText(
      `${audio.muted ? '🔇 MUTED' : '🔊 SOUND ON'}  ·  SFX ${sfxPct}%  ·  BGM ${musPct}%  (click or M)`,
    );
    this.simText.setText(
      isOfflineSimulated()
        ? 'AI Mode: OFFLINE SIMULATED (click to restore Auto)'
        : 'AI Mode: AUTO WITH FALLBACK (click to simulate Offline)',
    );
  }

  private selectButton(idx: number): void {
    if (this.buttons.length === 0) return;
    this.selected = (idx + this.buttons.length) % this.buttons.length;
    this.buttons.forEach((btn, i) => btn.setSelected(i === this.selected));
  }

  private resume(): void {
    audio.duckMusic(false);
    this.scene.resume(SCENES.GAME);
    this.scene.stop();
  }

  private restart(): void {
    audio.duckMusic(false);
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    gameState.startLevel(this.levelId, true);
    manager.start(SCENES.GAME, { levelId: this.levelId, resetRun: true, elapsedMs: 0 });
  }

  private quit(): void {
    audio.duckMusic(false);
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    gameState.reset();
    manager.start(SCENES.LEVEL_SELECT);
  }
}
