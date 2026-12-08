import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { audio } from '@/core/audio';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { getLevel } from '@/levels/worlds';
import type { GameScene } from '@/scenes/GameScene';
import { gameState } from '@/systems/GameState';
import { TouchControls } from '@/ui/TouchControls';

/**
 * Parallel HUD overlay: coins, shards, score, combo, dash status, key,
 * speedrun timer, boss HP bar, mute toggle, tactical hint trigger, and touch UI.
 */
export class HudScene extends Phaser.Scene {
  private coinsText!: Phaser.GameObjects.Text;
  private shardsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private dashText!: Phaser.GameObjects.Text;
  private keyText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private muteBtn!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;

  private bossContainer?: Phaser.GameObjects.Container;
  private bossFill?: Phaser.GameObjects.Rectangle;
  private bossLabel?: Phaser.GameObjects.Text;

  private touch?: TouchControls;
  private unsubscribers: Array<() => void> = [];
  private levelId = '';

  constructor() {
    super(SCENES.HUD);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? gameState.currentLevelId;
    const level = getLevel(this.levelId);

    this.add
      .rectangle(0, 0, GAME.WIDTH, 50, 0x090f1c, 0.7)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    this.add.image(24, 25, TEX.coin).setScrollFactor(0).setDepth(DEPTH.hud).setScale(0.9);
    this.coinsText = this.add
      .text(40, 25, '', { fontFamily: GAME.MONO, fontSize: '14px', color: '#ffe9a8' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.add.image(118, 25, TEX.shard).setScrollFactor(0).setDepth(DEPTH.hud).setScale(0.85);
    this.shardsText = this.add
      .text(133, 25, '', { fontFamily: GAME.MONO, fontSize: '14px', color: '#67e8f9' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(192, 17, '', { fontFamily: GAME.MONO, fontSize: '13px', color: '#dbe7ff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.comboText = this.add
      .text(192, 34, '', { fontFamily: GAME.MONO, fontSize: '11px', color: '#7ef2d0' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .text(GAME.WIDTH / 2, 16, level?.name ?? '', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(DEPTH.hud)
      .setShadow(0, 2, '#00000088', 3);

    this.timerText = this.add
      .text(GAME.WIDTH / 2, 35, '00:00.0', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#9fb4cc',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(DEPTH.hud);

    this.dashText = this.add
      .text(GAME.WIDTH - 244, 25, '⚡DASH', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#5eead4',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);

    this.keyText = this.add
      .text(GAME.WIDTH - 180, 25, '', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#ffd166',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);

    this.livesText = this.add
      .text(GAME.WIDTH - 102, 25, '', { fontFamily: GAME.FONT, fontSize: '19px', color: '#ff8ba5' })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    const hintBtn = this.add
      .text(GAME.WIDTH - 74, 25, '?', {
        fontFamily: GAME.MONO,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#7ef2d0',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true });
    hintBtn.on('pointerdown', () => {
      const gs = this.scene.get(SCENES.GAME) as GameScene | undefined;
      void gs?.requestTacticalHint();
    });

    this.muteBtn = this.add
      .text(GAME.WIDTH - 48, 25, audio.muted ? '🔇' : '🔊', {
        fontSize: '15px',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true });
    this.muteBtn.on('pointerdown', () => {
      audio.toggleMute(this);
    });

    this.add
      .text(GAME.WIDTH - 22, 25, '❚❚', {
        fontFamily: GAME.MONO,
        fontSize: '15px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pauseGame());

    this.toast = this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT - 74, '', {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        color: '#ffffff',
        backgroundColor: '#0b1220dd',
        padding: { x: 14, y: 8 },
        align: 'center',
        wordWrap: { width: 640 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    this.createBossBar();
    this.refreshStats();

    this.unsubscribers.push(
      bus.on('coins:changed', () => this.refreshStats()),
      bus.on('shards:changed', () => this.refreshStats()),
      bus.on('score:changed', () => this.refreshStats()),
      bus.on('lives:changed', () => this.refreshStats()),
      bus.on('key:collected', () => this.refreshStats()),
      bus.on('combo:changed', ({ combo, multiplier }) => {
        this.comboText.setText(combo > 1 ? `COMBO ${combo} (${multiplier}x)` : '');
      }),
      bus.on('dash:changed', ({ ready }) => {
        this.dashText
          .setText(ready ? '⚡DASH' : '·DASH')
          .setColor(ready ? '#5eead4' : '#475569');
      }),
      bus.on('audio:changed', ({ muted }) => {
        this.muteBtn.setText(muted ? '🔇' : '🔊');
      }),
      bus.on('boss:update', (payload) => this.updateBossBar(payload)),
      bus.on('toast', ({ text }) => {
        if (text) this.showToast(text);
        else this.toast.setAlpha(0);
      }),
      bus.on('level:started', ({ aiSource }) => {
        if (aiSource === 'ai' || aiSource === 'fallback') {
          this.showToast(
            aiSource === 'ai'
              ? '⚡ AI-Crafted Glitch Sector Loaded! Reach the portal.'
              : '⚡ Seeded Glitch Sector (Offline Fallback) Loaded!',
          );
        }
      }),
    );

    if (level?.hint) {
      this.time.delayedCall(380, () => {
        if (this.scene.isActive(SCENES.HUD)) this.showToast(level.hint ?? '');
      });
    }

    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
      this.touch = new TouchControls(this);
    }

    this.events.once('shutdown', () => {
      this.unsubscribers.forEach((off) => off());
      this.unsubscribers = [];
      this.touch?.destroy();
      this.touch = undefined;
    });
  }

  override update(): void {
    const game = this.scene.get(SCENES.GAME) as { elapsedMs?: number } | undefined;
    const ms = game?.elapsedMs ?? 0;
    const totalSec = ms / 1000;
    const mins = Math.floor(totalSec / 60);
    const secs = (totalSec % 60).toFixed(1).padStart(4, '0');
    this.timerText.setText(`${String(mins).padStart(2, '0')}:${secs}`);
  }

  private createBossBar(): void {
    const barW = 360;
    const bg = this.add.rectangle(0, 0, barW + 8, 22, 0x090f1c, 0.85).setStrokeStyle(2, 0xff4f94);
    this.bossFill = this.add
      .rectangle(-barW / 2, 0, barW, 12, 0xff4f94, 1)
      .setOrigin(0, 0.5);
    this.bossLabel = this.add
      .text(0, -22, 'KERNEL WARDEN', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fda4af',
      })
      .setOrigin(0.5);

    this.bossContainer = this.add
      .container(GAME.WIDTH / 2, GAME.HEIGHT - 30, [bg, this.bossFill, this.bossLabel])
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setVisible(false);
  }

  private updateBossBar(payload: {
    name: string;
    hp: number;
    maxHp: number;
    phase: number;
    active: boolean;
  }): void {
    if (!this.bossContainer || !this.bossFill || !this.bossLabel) return;
    this.bossContainer.setVisible(payload.active);
    if (!payload.active) return;

    const ratio = Phaser.Math.Clamp(payload.hp / Math.max(1, payload.maxHp), 0, 1);
    this.bossFill.width = 360 * ratio;
    this.bossLabel.setText(`${payload.name} · PHASE ${payload.phase} (${payload.hp}/${payload.maxHp})`);
  }

  private refreshStats(): void {
    const cTotal = gameState.levelTotalCoins;
    this.coinsText.setText(cTotal > 0 ? `${gameState.levelCoins}/${cTotal}` : `${gameState.coins}`);

    const sTotal = gameState.levelTotalShards;
    this.shardsText.setText(sTotal > 0 ? `${gameState.levelShards}/${sTotal}` : `${gameState.levelShards}`);

    this.scoreText.setText(`SCORE ${gameState.score}`);

    const filled = '♥'.repeat(gameState.lives);
    const empty = '♡'.repeat(Math.max(0, gameState.maxLives - gameState.lives));
    this.livesText.setText(filled + empty);

    const carriedKeys = [...gameState.keys];
    this.keyText.setText(carriedKeys.length > 0 ? `🔑${carriedKeys[0].toUpperCase()}` : '');
  }

  private showToast(text: string): void {
    this.tweens.killTweensOf(this.toast);
    this.toast.setText(text).setAlpha(0);

    this.tweens.add({
      targets: this.toast,
      alpha: 1,
      duration: 180,
      onComplete: () => {
        this.time.delayedCall(4200, () => {
          if (!this.scene.isActive(SCENES.HUD)) return;
          this.tweens.add({ targets: this.toast, alpha: 0, duration: 400 });
        });
      },
    });
  }

  private pauseGame(): void {
    if (this.scene.isPaused(SCENES.GAME)) return;
    this.scene.pause(SCENES.GAME);
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelId });
  }
}
