import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { HERO_PROFILES, MAP1_STAGES, WEAPON_SPECS, type BilingualLine } from '@/content/storyMap1';
import { audio } from '@/core/audio';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { getLevel } from '@/levels/worlds';
import type { GameScene } from '@/scenes/GameScene';
import { gameState } from '@/systems/GameState';
import { TouchControls } from '@/ui/TouchControls';

/**
 * Clean, modern, low-clutter HUD + Bilingual Story Banner (English + বাংলা)
 * + Boss HP Bar + Touch Controls.
 */
export class HudScene extends Phaser.Scene {
  private hpFill!: Phaser.GameObjects.Rectangle;
  private powerFill!: Phaser.GameObjects.Rectangle;
  private powerLabel!: Phaser.GameObjects.Text;
  private formBadge!: Phaser.GameObjects.Text;
  private coinsText!: Phaser.GameObjects.Text;
  private shardsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private muteBtn!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;

  private storyContainer!: Phaser.GameObjects.Container;
  private storyPortrait!: Phaser.GameObjects.Image;
  private storySpeaker!: Phaser.GameObjects.Text;
  private storyEn!: Phaser.GameObjects.Text;
  private storyBn!: Phaser.GameObjects.Text;
  private storyHideTimer?: Phaser.Time.TimerEvent;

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
    const stageMeta = MAP1_STAGES[this.levelId];
    const heroId = level?.heroId ?? stageMeta?.heroId ?? 'morog';
    const profile = HERO_PROFILES[heroId];
    const weapon = WEAPON_SPECS[profile.weapon];

    // Top sleek translucent bar
    this.add
      .rectangle(0, 0, GAME.WIDTH, 52, 0x090f1c, 0.78)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    // Left: Hero Portrait + HP Bar + Special Power [E] Bar
    const portraitKey = this.textures.exists(`hero-${heroId}`) ? `hero-${heroId}` : TEX.hero;
    this.add
      .image(26, 26, portraitKey, 0)
      .setScale(0.55)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);

    this.add
      .text(50, 12, `${profile.name} · ${weapon.name}`, {
        fontFamily: GAME.FONT,
        fontSize: '11.5px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    // HP Bar
    this.add.rectangle(50, 27, 108, 9, 0x1e293b).setOrigin(0, 0.5).setDepth(DEPTH.hud);
    this.hpFill = this.add
      .rectangle(51, 27, 106, 7, 0xf43f5e)
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud + 1);

    // Special [E] Bar
    this.add.rectangle(166, 27, 84, 9, 0x1e293b).setOrigin(0, 0.5).setDepth(DEPTH.hud);
    this.powerFill = this.add
      .rectangle(167, 27, 82, 7, 0x38f3ff)
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud + 1);
    this.powerLabel = this.add
      .text(50, 41, `[E] ${profile.powerName} READY`, {
        fontFamily: GAME.MONO,
        fontSize: '10px',
        color: '#38f3ff',
      })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.formBadge = this.add
      .text(258, 27, '', {
        fontFamily: GAME.MONO,
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fde047',
        backgroundColor: '#1e293b',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud)
      .setVisible(false);

    // Center: Classic Mario WORLD & TIME Readout
    const worldName = level?.name ?? (stageMeta?.titleEn ?? '');
    this.add
      .text(GAME.WIDTH / 2, 14, `WORLD ${this.levelId}  ·  ${worldName.toUpperCase()}`, {
        fontFamily: GAME.MONO,
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);

    this.timerText = this.add
      .text(GAME.WIDTH / 2, 34, 'TIME 400', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);

    // Right: Coins, Shards, Score, Lives, Hint, Mute, Pause
    this.add.image(GAME.WIDTH - 275, 16, TEX.coin).setScale(0.75).setDepth(DEPTH.hud);
    this.coinsText = this.add
      .text(GAME.WIDTH - 262, 16, '', { fontFamily: GAME.MONO, fontSize: '12px', color: '#ffe9a8' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.add.image(GAME.WIDTH - 202, 16, TEX.shard).setScale(0.75).setDepth(DEPTH.hud);
    this.shardsText = this.add
      .text(GAME.WIDTH - 190, 16, '', { fontFamily: GAME.MONO, fontSize: '12px', color: '#67e8f9' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(GAME.WIDTH - 275, 36, '', { fontFamily: GAME.MONO, fontSize: '11.5px', color: '#dbe7ff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.livesText = this.add
      .text(GAME.WIDTH - 96, 26, '', { fontFamily: GAME.FONT, fontSize: '18px', color: '#ff8ba5' })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    const hintBtn = this.add
      .text(GAME.WIDTH - 72, 26, '?', {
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
      .text(GAME.WIDTH - 46, 26, audio.muted ? '🔇' : '🔊', { fontSize: '15px' })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true });
    this.muteBtn.on('pointerdown', () => audio.toggleMute(this));

    this.add
      .text(GAME.WIDTH - 20, 26, '❚❚', {
        fontFamily: GAME.MONO,
        fontSize: '15px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pauseGame());

    // Toast bar
    this.toast = this.add
      .text(GAME.WIDTH / 2, 72, '', {
        fontFamily: GAME.FONT,
        fontSize: '13px',
        color: '#ffffff',
        backgroundColor: '#0b1220dd',
        padding: { x: 12, y: 6 },
        align: 'center',
        wordWrap: { width: 680 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    this.createStoryBanner();
    this.createBossBar();
    this.refreshStats();

    this.unsubscribers.push(
      bus.on('coins:changed', () => this.refreshStats()),
      bus.on('shards:changed', () => this.refreshStats()),
      bus.on('score:changed', () => this.refreshStats()),
      bus.on('lives:changed', () => this.refreshStats()),
      bus.on('hp:changed', ({ hp, maxHp }) => {
        this.hpFill.width = 106 * Phaser.Math.Clamp(hp / Math.max(1, maxHp), 0, 1);
      }),
      bus.on('power:changed', ({ readyRatio, ready, label }) => {
        this.powerFill.width = 82 * readyRatio;
        this.powerFill.setFillStyle(ready ? 0x38f3ff : 0x64748b);
        this.powerLabel
          .setText(ready ? `[E] ${label} READY` : `[E] Charging...`)
          .setColor(ready ? '#38f3ff' : '#94a3b8');
      }),
      bus.on('form:changed', ({ form, starMs }) => {
        if (starMs > 0) {
          this.formBadge
            .setText(`★ ${(starMs / 1000).toFixed(1)}s`)
            .setColor('#fef08a')
            .setVisible(true);
        } else if (form === 'fire') {
          this.formBadge.setText('FIRE').setColor('#fb923c').setVisible(true);
        } else if (form === 'super') {
          this.formBadge.setText('SUPER').setColor('#fca5a5').setVisible(true);
        } else {
          this.formBadge.setVisible(false);
        }
      }),
      bus.on('audio:changed', ({ muted }) => {
        this.muteBtn.setText(muted ? '🔇' : '🔊');
      }),
      bus.on('boss:update', (payload) => this.updateBossBar(payload)),
      bus.on('story:show', (payload) => this.showStory(payload)),
      bus.on('toast', ({ text }) => {
        if (text) this.showToast(text);
        else this.toast.setAlpha(0);
      }),
      bus.on('level:started', ({ aiSource }) => {
        if (aiSource === 'ai' || aiSource === 'fallback') {
          this.showToast(
            aiSource === 'ai'
              ? '⚡ AI-Crafted Glitch Sector Loaded!'
              : '⚡ Seeded Glitch Sector (Offline Fallback) Loaded!',
          );
        }
      }),
    );

    if (level?.hint) {
      this.time.delayedCall(350, () => {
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
    const secElapsed = ms / 1000;
    const marioTimeLeft = Math.max(0, Math.ceil(400 - secElapsed));
    this.timerText.setText(
      `TIME ${String(marioTimeLeft).padStart(3, '0')}  ·  ${secElapsed.toFixed(1)}s`,
    );
  }

  private createStoryBanner(): void {
    const w = 780;
    const h = 88;
    const bg = this.add
      .rectangle(0, 0, w, h, 0x090f1c, 0.9)
      .setStrokeStyle(2, 0x10b981, 0.85);

    this.storyPortrait = this.add.image(-w / 2 + 44, 2, TEX.hero, 0).setScale(0.85);
    this.storySpeaker = this.add
      .text(-w / 2 + 88, -28, '', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fbbf24',
      })
      .setOrigin(0, 0.5);

    this.storyEn = this.add
      .text(-w / 2 + 88, -8, '', {
        fontFamily: GAME.FONT,
        fontSize: '13.5px',
        color: '#ffffff',
        wordWrap: { width: w - 115 },
      })
      .setOrigin(0, 0.5);

    this.storyBn = this.add
      .text(-w / 2 + 88, 20, '', {
        fontFamily: '"Noto Sans Bengali", "Nirmala UI", system-ui, sans-serif',
        fontSize: '13.5px',
        color: '#7ef2d0',
        wordWrap: { width: w - 115 },
      })
      .setOrigin(0, 0.5);

    this.storyContainer = this.add
      .container(GAME.WIDTH / 2, GAME.HEIGHT - 56, [
        bg,
        this.storyPortrait,
        this.storySpeaker,
        this.storyEn,
        this.storyBn,
      ])
      .setScrollFactor(0)
      .setDepth(DEPTH.hud + 5)
      .setAlpha(0)
      .setVisible(false);

    bg.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.hideStory());
  }

  private showStory(payload: {
    lines: BilingualLine[];
    mode: 'intro' | 'handover' | 'alert';
    source?: 'ai' | 'fallback';
  }): void {
    const line = payload.lines[0];
    if (!line) return;

    const tex =
      line.heroId && this.textures.exists(`hero-${line.heroId}`)
        ? `hero-${line.heroId}`
        : TEX.hero;
    this.storyPortrait.setTexture(tex, 0);
    const badge = payload.source === 'ai' ? '  [✦ AI STORY]' : '';
    this.storySpeaker.setText(`${line.speaker}${badge}`);
    this.storyEn.setText(line.en);
    this.storyBn.setText(line.bn);

    this.storyContainer.setVisible(true);
    this.tweens.killTweensOf(this.storyContainer);
    this.tweens.add({
      targets: this.storyContainer,
      alpha: 1,
      duration: 200,
    });

    this.storyHideTimer?.remove();
    this.storyHideTimer = this.time.delayedCall(payload.mode === 'handover' ? 2200 : 5200, () => {
      this.hideStory();
    });
  }

  private hideStory(): void {
    if (!this.scene.isActive(SCENES.HUD)) return;
    this.tweens.add({
      targets: this.storyContainer,
      alpha: 0,
      duration: 240,
      onComplete: () => {
        if (this.scene.isActive(SCENES.HUD)) this.storyContainer.setVisible(false);
      },
    });
  }

  private createBossBar(): void {
    const barW = 380;
    const bg = this.add
      .rectangle(0, 0, barW + 8, 22, 0x090f1c, 0.88)
      .setStrokeStyle(2, 0xf59e0b);
    this.bossFill = this.add
      .rectangle(-barW / 2, 0, barW, 12, 0xe11d48, 1)
      .setOrigin(0, 0.5);
    this.bossLabel = this.add
      .text(0, -20, 'DON KALO-BAZAR', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fbbf24',
      })
      .setOrigin(0.5);

    this.bossContainer = this.add
      .container(GAME.WIDTH / 2, GAME.HEIGHT - 22, [bg, this.bossFill, this.bossLabel])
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
    this.bossFill.width = 380 * ratio;
    this.bossLabel.setText(`${payload.name} · PHASE ${payload.phase} (${payload.hp}/${payload.maxHp})`);
  }

  private refreshStats(): void {
    const cTotal = gameState.levelTotalCoins;
    const req = gameState.requiredCoins;
    const coinStr =
      req > 0
        ? `${gameState.levelCoins}/${req}`
        : cTotal > 0
          ? `${gameState.levelCoins}/${cTotal}`
          : `${gameState.coins}`;
    this.coinsText.setText(coinStr);

    const sTotal = gameState.levelTotalShards;
    this.shardsText.setText(sTotal > 0 ? `${gameState.levelShards}/${sTotal}` : `${gameState.levelShards}`);

    this.scoreText.setText(`SCORE ${String(gameState.score).padStart(6, '0')}`);

    const filled = '♥'.repeat(gameState.lives);
    const empty = '♡'.repeat(Math.max(0, gameState.maxLives - gameState.lives));
    this.livesText.setText(filled + empty);
  }

  private showToast(text: string): void {
    this.tweens.killTweensOf(this.toast);
    this.toast.setText(text).setAlpha(0);

    this.tweens.add({
      targets: this.toast,
      alpha: 1,
      duration: 180,
      onComplete: () => {
        this.time.delayedCall(2200, () => {
          if (!this.scene.isActive(SCENES.HUD)) return;
          this.tweens.add({ targets: this.toast, alpha: 0, duration: 350 });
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
