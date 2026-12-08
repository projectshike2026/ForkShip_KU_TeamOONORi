import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { audio } from '@/core/audio';
import { createBackground } from '@/core/background';
import {
  generateBonusSectorLevel,
  isOfflineSimulated,
  setOfflineSimulated,
} from '@/ai/service';
import { registerLevel, WORLDS, type World } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';
import type { LevelDef, ThemeName } from '@/types';

interface Card {
  level: LevelDef;
  container: Phaser.GameObjects.Container;
  frame: Phaser.GameObjects.Rectangle;
  locked: boolean;
}

const AI_THEMES: ThemeName[] = ['night', 'cave', 'dusk', 'meadow'];

/**
 * Multi-world Level Select with star ratings, judge `U` unlock-all shortcut,
 * and an interactive AI / Seeded Glitch Sector generator.
 */
export class LevelSelectScene extends Phaser.Scene {
  private cards: Card[] = [];
  private selected = 0;
  private aiThemeIndex = 0;
  private generating = false;
  private aiButtonText!: Phaser.GameObjects.Text;
  private aiThemeText!: Phaser.GameObjects.Text;
  private aiSimText!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.LEVEL_SELECT);
  }

  create(): void {
    this.cards = [];
    this.generating = false;
    audio.applyToScene(this);
    audio.playMusic(this, 'music');

    const theme = resolveTheme('dusk');
    createBackground(this, theme, GAME.WIDTH);

    this.add
      .text(GAME.WIDTH / 2, 36, 'Choose a Sector', {
        fontFamily: GAME.FONT,
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#0b1220',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    const totalPossible = WORLDS.reduce((acc, w) => acc + w.levels.length * 3, 0);
    this.add
      .text(GAME.WIDTH - 24, 36, `★ ${save.totalStars()} / ${totalPossible}`, {
        fontFamily: GAME.MONO,
        fontSize: '15px',
        color: '#ffd166',
      })
      .setOrigin(1, 0.5);

    this.add
      .text(GAME.WIDTH / 2, 68, 'Clear a stage to unlock the next · Collect 3 Data Shards & beat Par Time for 3★', {
        fontFamily: GAME.FONT,
        fontSize: '13px',
        color: '#e6f0ff',
      })
      .setOrigin(0.5);

    WORLDS.forEach((world, worldIndex) => {
      const headerY = 104 + worldIndex * 150;
      this.add
        .text(GAME.WIDTH / 2, headerY, world.name, {
          fontFamily: GAME.MONO,
          fontSize: '13px',
          color: '#ffe9a8',
        })
        .setOrigin(0.5);

      world.levels.forEach((level, localIndex) => {
        this.createCard(world, level, localIndex, headerY + 68);
      });
    });

    this.createAiPanel();

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 20,
        '← → ↑ ↓ select   ·   ENTER play   ·   1-6 quick play   ·   G AI sector   ·   U unlock all   ·   ESC back',
        { fontFamily: GAME.MONO, fontSize: '11.5px', color: '#dbe7ff' },
      )
      .setOrigin(0.5);

    this.select(0);

    this.input.keyboard?.on('keydown-LEFT', () => this.move(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.move(1));
    this.input.keyboard?.on('keydown-UP', () => this.move(-3));
    this.input.keyboard?.on('keydown-DOWN', () => this.move(3));
    this.input.keyboard?.on('keydown-ENTER', () => this.startSelected());
    this.input.keyboard?.on('keydown-SPACE', () => this.startSelected());
    this.input.keyboard?.on('keydown-G', () => void this.launchAiSector());
    this.input.keyboard?.on('keydown-O', () => this.toggleOfflineSim());
    this.input.keyboard?.on('keydown-M', () => audio.toggleMute(this));

    // Mandatory Judge Shortcut: U unlocks all campaign levels immediately
    this.input.keyboard?.on('keydown-U', () => {
      save.unlockAll(WORLDS.flatMap((w) => w.levels.map((l) => l.id)));
      audio.playSfx(this, 'unlock');
      this.scene.restart();
    });

    this.input.keyboard?.on('keydown-ESC', () => this.scene.start(SCENES.TITLE));
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      const match = /^Digit([1-9])$/.exec(event.code);
      if (!match) return;
      const index = Number(match[1]) - 1;
      if (index < this.cards.length) {
        this.select(index);
        this.startSelected();
      }
    });
  }

  private createCard(world: World, level: LevelDef, localIndex: number, y: number): void {
    const unlocked = save.isUnlocked(level.id);
    const width = 248;
    const height = 112;
    const gap = 24;
    const cols = world.levels.length;
    const total = cols * width + (cols - 1) * gap;
    const x = GAME.WIDTH / 2 - total / 2 + width / 2 + localIndex * (width + gap);

    const frame = this.add.rectangle(0, 0, width, height, 0x131d2b, 0.92).setOrigin(0.5);
    frame.setStrokeStyle(2, 0xffffff, 0.2);

    const idLabel = this.add
      .text(-width / 2 + 12, -height / 2 + 10, level.bossLevel ? `${level.id} · BOSS` : level.id, {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: level.bossLevel ? '#ff8ba5' : '#9fb4cc',
      })
      .setOrigin(0, 0);

    const best = save.bestFor(level.id);
    const starsCount = best?.stars ?? 0;
    const starText = '★'.repeat(starsCount) + '☆'.repeat(3 - starsCount);
    const stars = this.add
      .text(width / 2 - 12, -height / 2 + 10, best ? starText : '☆☆☆', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: starsCount > 0 ? '#ffd166' : '#475569',
      })
      .setOrigin(1, 0);

    const name = this.add
      .text(0, -10, level.name, {
        fontFamily: GAME.FONT,
        fontSize: '19px',
        fontStyle: 'bold',
        color: unlocked ? '#ffffff' : '#7d8ea6',
        align: 'center',
        wordWrap: { width: width - 24 },
      })
      .setOrigin(0.5);

    const timeSec = best?.bestTimeMs !== undefined ? `${(best.bestTimeMs / 1000).toFixed(1)}s` : '--';
    const stats = this.add
      .text(0, 20, best ? `${best.score} pts  ·  ${best.coins} coins  ·  ${timeSec}` : 'Not cleared yet', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#b9c9dd',
        align: 'center',
      })
      .setOrigin(0.5);

    const badge = this.add
      .text(0, height / 2 - 18, unlocked ? 'PLAY' : 'LOCKED', {
        fontFamily: GAME.FONT,
        fontSize: '13px',
        fontStyle: 'bold',
        color: unlocked ? '#7ef2d0' : '#c98a8a',
      })
      .setOrigin(0.5);

    const container = this.add.container(x, y, [frame, idLabel, stars, name, stats, badge]);
    container.setSize(width, height);
    container.setInteractive({ useHandCursor: true });

    const cardIndex = this.cards.length;
    container.on('pointerover', () => this.select(cardIndex));
    container.on('pointerdown', () => {
      this.select(cardIndex);
      this.startSelected();
    });

    this.cards.push({ level, container, frame, locked: !unlocked });
  }

  private createAiPanel(): void {
    const y = 456;
    const panel = this.add
      .rectangle(GAME.WIDTH / 2, y, 792, 74, 0x0e1929, 0.94)
      .setStrokeStyle(2, 0x38bdf8, 0.45);

    this.add
      .text(GAME.WIDTH / 2 - 376, y - 16, 'AI GLITCH SECTOR (BONUS MODE)', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#7ef2d0',
      })
      .setOrigin(0, 0.5);

    this.add
      .text(
        GAME.WIDTH / 2 - 376,
        y + 12,
        'Generates a validated custom stage via /llm/v1 (or seeded fallback offline).',
        {
          fontFamily: GAME.FONT,
          fontSize: '12px',
          color: '#cbd5e1',
        },
      )
      .setOrigin(0, 0.5);

    // Theme cycle pill
    const themeBtn = this.add
      .rectangle(GAME.WIDTH / 2 + 95, y - 14, 128, 26, 0x1e293b)
      .setStrokeStyle(1, 0x64748b)
      .setInteractive({ useHandCursor: true });
    this.aiThemeText = this.add
      .text(GAME.WIDTH / 2 + 95, y - 14, `Theme: ${AI_THEMES[this.aiThemeIndex]}`, {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#e2e8f0',
      })
      .setOrigin(0.5);
    themeBtn.on('pointerdown', () => {
      this.aiThemeIndex = (this.aiThemeIndex + 1) % AI_THEMES.length;
      this.aiThemeText.setText(`Theme: ${AI_THEMES[this.aiThemeIndex]}`);
    });

    // Offline simulation toggle pill (for testing offline resilience on demand)
    const simBtn = this.add
      .rectangle(GAME.WIDTH / 2 + 95, y + 16, 128, 24, 0x1e293b)
      .setStrokeStyle(1, 0x64748b)
      .setInteractive({ useHandCursor: true });
    this.aiSimText = this.add
      .text(GAME.WIDTH / 2 + 95, y + 16, '', {
        fontFamily: GAME.MONO,
        fontSize: '10.5px',
        color: '#ffd166',
      })
      .setOrigin(0.5);
    this.refreshOfflineSimLabel();
    simBtn.on('pointerdown', () => this.toggleOfflineSim());

    // Generate & Play button
    const genBtn = this.add
      .rectangle(GAME.WIDTH / 2 + 278, y, 198, 46, 0x0f766e)
      .setStrokeStyle(2, 0x5eead4, 0.7)
      .setInteractive({ useHandCursor: true });
    this.aiButtonText = this.add
      .text(GAME.WIDTH / 2 + 278, y, '⚡ GENERATE & PLAY [G]', {
        fontFamily: GAME.FONT,
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    genBtn.on('pointerover', () => genBtn.setFillStyle(0x115e59));
    genBtn.on('pointerout', () => genBtn.setFillStyle(0x0f766e));
    genBtn.on('pointerdown', () => void this.launchAiSector());

    void panel;
  }

  private refreshOfflineSimLabel(): void {
    const sim = isOfflineSimulated();
    this.aiSimText.setText(sim ? 'AI Sim: OFFLINE [O]' : 'AI Sim: AUTO [O]');
    this.aiSimText.setColor(sim ? '#fbbf24' : '#7ef2d0');
  }

  private toggleOfflineSim(): void {
    setOfflineSimulated(!isOfflineSimulated());
    this.refreshOfflineSimLabel();
  }

  private async launchAiSector(): Promise<void> {
    if (this.generating) return;
    this.generating = true;
    this.aiButtonText.setText('Synthesizing...');

    const theme = AI_THEMES[this.aiThemeIndex];
    const outcome = await generateBonusSectorLevel({ theme });
    if (!this.scene.isActive(SCENES.LEVEL_SELECT)) return;

    registerLevel(outcome.level);
    gameState.startRun(outcome.level.id);
    this.scene.start(SCENES.GAME, {
      levelId: outcome.level.id,
      aiSource: outcome.source,
    });
  }

  private select(index: number): void {
    if (this.cards.length === 0) return;
    this.selected = (index + this.cards.length) % this.cards.length;
    this.cards.forEach((card, i) => {
      const active = i === this.selected;
      card.frame.setStrokeStyle(active ? 3 : 2, active ? 0xffd166 : 0xffffff, active ? 0.95 : 0.2);
      card.frame.setFillStyle(active ? 0x1e2c42 : 0x131d2b, 0.94);
    });
  }

  private move(delta: number): void {
    this.select(this.selected + delta);
  }

  private startSelected(): void {
    const card = this.cards[this.selected];
    if (!card) return;

    if (card.locked) {
      audio.playSfx(this, 'hurt', { volume: 0.4 });
      this.cameras.main.shake(120, 0.004);
      return;
    }

    audio.playSfx(this, 'unlock', { volume: 0.45 });
    gameState.startRun(card.level.id);
    this.scene.start(SCENES.GAME, { levelId: card.level.id });
  }
}
