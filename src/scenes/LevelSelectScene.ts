import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { HERO_PROFILES, MAP1_STAGES } from '@/content/storyMap1';
import { audio } from '@/core/audio';
import { EnvironmentController } from '@/core/environment';
import {
  generateBonusSectorLevel,
  isOfflineSimulated,
  setOfflineSimulated,
} from '@/ai/service';
import { registerLevel, WORLDS } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';
import type { LevelDef, ThemeName } from '@/types';

interface Card {
  level: LevelDef;
  container: Phaser.GameObjects.Container;
  frame: Phaser.GameObjects.Rectangle;
  locked: boolean;
}

const AI_THEMES: ThemeName[] = ['meadow', 'dusk', 'night', 'cave'];

/**
 * Clean Map 1 Relay Stage Select (3x2 grid for the 6 Story States)
 * + AI Glitch Sector generator [G] + Judge [U] unlock-all shortcut.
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

    new EnvironmentController(this, 'day', 'clear', GAME.WIDTH);

    this.add
      .text(GAME.WIDTH / 2, 30, 'WORLD 1  ·  SUPER MARIO STAGE SELECT', {
        fontFamily: GAME.FONT,
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#090f1c',
        strokeThickness: 7,
      })
      .setOrigin(0.5);

    const levels = WORLDS[0]?.levels ?? [];
    const totalPossible = levels.length * 3;
    this.add
      .text(GAME.WIDTH - 20, 30, `★ ${save.totalStars()} / ${totalPossible}`, {
        fontFamily: GAME.MONO,
        fontSize: '14px',
        color: '#fef08a',
        stroke: '#090f1c',
        strokeThickness: 4,
      })
      .setOrigin(1, 0.5);

    this.add
      .text(
        GAME.WIDTH / 2,
        58,
        'Overworld -> Sky Hills -> Sunset -> Starlight -> Underground -> Boss Castle  ·  Reach each Flagpole!',
        {
          fontFamily: GAME.FONT,
          fontSize: '12.5px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#090f1c',
          strokeThickness: 3,
        },
      )
      .setOrigin(0.5);

    levels.forEach((level, idx) => {
      this.createCard(level, idx);
    });

    this.createAiPanel();

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 16,
        '← → ↑ ↓ select   ·   ENTER play   ·   1-6 quick play   ·   G AI sector   ·   U unlock all   ·   ESC back',
        { fontFamily: GAME.MONO, fontSize: '11px', color: '#dbe7ff' },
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

    // Mandatory Judge Shortcut: U unlocks all stages immediately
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

  private createCard(level: LevelDef, index: number): void {
    const unlocked = save.isUnlocked(level.id);
    const col = index % 3;
    const row = Math.floor(index / 3);

    const width = 266;
    const height = 142;
    const gapX = 24;
    const gapY = 18;
    const totalW = 3 * width + 2 * gapX;
    const x = GAME.WIDTH / 2 - totalW / 2 + width / 2 + col * (width + gapX);
    const y = 158 + row * (height + gapY);

    const frame = this.add.rectangle(0, 0, width, height, 0x101827, 0.92).setOrigin(0.5);
    frame.setStrokeStyle(2, 0xffffff, 0.2);

    const stageMeta = MAP1_STAGES[level.id];
    const heroId = level.heroId ?? stageMeta?.heroId ?? 'morog';
    const profile = HERO_PROFILES[heroId];

    const portrait = this.add
      .image(-width / 2 + 34, -6, `hero-${heroId}`, 0)
      .setScale(0.75)
      .setAlpha(unlocked ? 1 : 0.4);

    const worldTags: Record<string, string> = {
      '1-1': 'OVERWORLD',
      '1-2': 'SKY HILLS',
      '1-3': 'SUNSET',
      '1-4': 'STARLIGHT',
      '1-5': 'UNDERGROUND',
      '1-6': 'BOSS CASTLE',
    };

    const idText = this.add
      .text(-width / 2 + 12, -height / 2 + 10, `WORLD ${level.id}  ·  ${worldTags[level.id] ?? 'BONUS'}`, {
        fontFamily: GAME.MONO,
        fontSize: '10.5px',
        color: level.bossLevel ? '#fb7185' : '#fde047',
      })
      .setOrigin(0, 0);

    const best = save.bestFor(level.id);
    const starsCount = best?.stars ?? 0;
    const starText = '★'.repeat(starsCount) + '☆'.repeat(3 - starsCount);
    const stars = this.add
      .text(width / 2 - 12, -height / 2 + 10, best ? starText : '☆☆☆', {
        fontFamily: GAME.MONO,
        fontSize: '12.5px',
        color: starsCount > 0 ? '#ffd166' : '#475569',
      })
      .setOrigin(1, 0);

    const title = this.add
      .text(-width / 2 + 66, -24, stageMeta ? `${stageMeta.titleEn}\n${stageMeta.titleBn}` : level.name, {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        color: unlocked ? '#ffffff' : '#7d8ea6',
        lineSpacing: 2,
      })
      .setOrigin(0, 0);

    const heroTag = this.add
      .text(-width / 2 + 66, 22, `Hero: ${profile.name}`, {
        fontFamily: GAME.MONO,
        fontSize: '10.5px',
        color: '#fbbf24',
      })
      .setOrigin(0, 0);

    const timeSec = best?.bestTimeMs !== undefined ? `${(best.bestTimeMs / 1000).toFixed(1)}s` : '--';
    const stats = this.add
      .text(
        0,
        height / 2 - 18,
        unlocked
          ? best
            ? `PLAY  ·  ${best.score} pts (${timeSec})`
            : 'PLAY STAGE'
          : 'LOCKED (Clear previous)',
        {
          fontFamily: GAME.MONO,
          fontSize: '11px',
          fontStyle: 'bold',
          color: unlocked ? '#7ef2d0' : '#c98a8a',
        },
      )
      .setOrigin(0.5);

    const container = this.add.container(x, y, [
      frame,
      portrait,
      idText,
      stars,
      title,
      heroTag,
      stats,
    ]);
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
    const y = 460;
    this.add
      .rectangle(GAME.WIDTH / 2, y, 846, 66, 0x0b1322, 0.94)
      .setStrokeStyle(2, 0x10b981, 0.55);

    this.add
      .text(GAME.WIDTH / 2 - 404, y - 13, 'AI BONUS SECTOR GENERATOR', {
        fontFamily: GAME.MONO,
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: '#7ef2d0',
      })
      .setOrigin(0, 0.5);

    this.add
      .text(
        GAME.WIDTH / 2 - 404,
        y + 12,
        'Play an AI-crafted bonus map (or deterministic offline fallback when disconnected).',
        {
          fontFamily: GAME.FONT,
          fontSize: '12px',
          color: '#cbd5e1',
        },
      )
      .setOrigin(0, 0.5);

    const themeBtn = this.add
      .rectangle(GAME.WIDTH / 2 + 125, y - 14, 126, 24, 0x1e293b)
      .setStrokeStyle(1, 0x64748b)
      .setInteractive({ useHandCursor: true });
    this.aiThemeText = this.add
      .text(GAME.WIDTH / 2 + 125, y - 14, `Theme: ${AI_THEMES[this.aiThemeIndex]}`, {
        fontFamily: GAME.MONO,
        fontSize: '10.5px',
        color: '#e2e8f0',
      })
      .setOrigin(0.5);
    themeBtn.on('pointerdown', () => {
      this.aiThemeIndex = (this.aiThemeIndex + 1) % AI_THEMES.length;
      this.aiThemeText.setText(`Theme: ${AI_THEMES[this.aiThemeIndex]}`);
    });

    const simBtn = this.add
      .rectangle(GAME.WIDTH / 2 + 125, y + 14, 126, 22, 0x1e293b)
      .setStrokeStyle(1, 0x64748b)
      .setInteractive({ useHandCursor: true });
    this.aiSimText = this.add
      .text(GAME.WIDTH / 2 + 125, y + 14, '', {
        fontFamily: GAME.MONO,
        fontSize: '10px',
        color: '#ffd166',
      })
      .setOrigin(0.5);
    this.refreshOfflineSimLabel();
    simBtn.on('pointerdown', () => this.toggleOfflineSim());

    const genBtn = this.add
      .rectangle(GAME.WIDTH / 2 + 305, y, 200, 42, 0x059669)
      .setStrokeStyle(2, 0x34d399, 0.75)
      .setInteractive({ useHandCursor: true });
    this.aiButtonText = this.add
      .text(GAME.WIDTH / 2 + 305, y, '⚡ GENERATE SECTOR [G]', {
        fontFamily: GAME.FONT,
        fontSize: '13.5px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    genBtn.on('pointerover', () => genBtn.setFillStyle(0x047857));
    genBtn.on('pointerout', () => genBtn.setFillStyle(0x059669));
    genBtn.on('pointerdown', () => void this.launchAiSector());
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
      card.frame.setStrokeStyle(active ? 3 : 2, active ? 0xfbbf24 : 0xffffff, active ? 0.95 : 0.2);
      card.frame.setFillStyle(active ? 0x19283e : 0x101827, 0.95);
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
