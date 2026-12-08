import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { HERO_PROFILES, MAP1_STAGES } from '@/content/storyMap1';
import { audio } from '@/core/audio';
import { bus } from '@/core/EventBus';
import { getLevel, nextLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';
import { Button } from '@/ui/Button';
import type { RunResult } from '@/types';

/** End-of-stage / Relay Handover / Map 1 Climax summary screen. */
export class ResultScene extends Phaser.Scene {
  private result!: RunResult;

  constructor() {
    super(SCENES.RESULT);
  }

  create(data: RunResult): void {
    this.result = data;
    audio.applyToScene(this);
    const complete = data.outcome === 'complete';
    const level = getLevel(data.levelId);
    const stageMeta = MAP1_STAGES[data.levelId];
    const next = nextLevel(data.levelId);
    const best = save.bestFor(data.levelId);
    const isMap1Finale = complete && data.levelId === '1-6';

    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, complete ? 0x0a1e18 : 0x261219, 0.95)
      .setOrigin(0)
      .setDepth(DEPTH.background);

    const heading = !complete
      ? 'TIME OVER · GAME OVER'
      : isMap1Finale
        ? 'WORLD 1 CLEAR! · VICTORY!'
        : `WORLD ${data.levelId} COURSE CLEAR!`;

    this.add
      .text(GAME.WIDTH / 2, 56, heading, {
        fontFamily: GAME.FONT,
        fontSize: '40px',
        fontStyle: 'bold',
        color: complete ? '#7ef2d0' : '#ffb4b4',
        stroke: '#090f1c',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    const subName = stageMeta
      ? `${stageMeta.levelId} ${stageMeta.titleEn} · ${stageMeta.titleBn}`
      : (level?.name ?? data.levelId);
    this.add
      .text(GAME.WIDTH / 2, 98, subName, {
        fontFamily: GAME.FONT,
        fontSize: '18px',
        color: '#eaf3ff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    if (complete) {
      const starsStr = '★'.repeat(data.stars) + '☆'.repeat(Math.max(0, 3 - data.stars));
      const starDisplay = this.add
        .text(GAME.WIDTH / 2, 134, starsStr, {
          fontFamily: GAME.MONO,
          fontSize: '30px',
          color: '#ffd166',
          stroke: '#090f1c',
          strokeThickness: 5,
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay)
        .setScale(0.6);

      this.tweens.add({
        targets: starDisplay,
        scale: 1,
        duration: 300,
        ease: 'Back.easeOut',
      });
    }

    // Show Bilingual Handover / Map 2 Cliffhanger Story Box
    if (complete && stageMeta?.handoverLines?.[0]) {
      const line = stageMeta.handoverLines[0];
      const nextHeroId = stageMeta.nextHeroId ?? (isMap1Finale ? 'zara' : stageMeta.heroId);
      const nextProfile = HERO_PROFILES[nextHeroId];

      this.add
        .rectangle(GAME.WIDTH / 2, 204, 720, 74, 0x111b2b, 0.92)
        .setStrokeStyle(1.5, 0x10b981, 0.7)
        .setDepth(DEPTH.overlay);

      if (this.textures.exists(`hero-${nextHeroId}`)) {
        this.add
          .image(GAME.WIDTH / 2 - 318, 206, `hero-${nextHeroId}`, 0)
          .setScale(0.76)
          .setDepth(DEPTH.overlay);
      }

      this.add
        .text(GAME.WIDTH / 2 - 270, 182, `${line.speaker}  (Next: ${nextProfile.name})`, {
          fontFamily: GAME.MONO,
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#fbbf24',
        })
        .setOrigin(0, 0.5)
        .setDepth(DEPTH.overlay);

      this.add
        .text(GAME.WIDTH / 2 - 270, 200, line.en, {
          fontFamily: GAME.FONT,
          fontSize: '12.5px',
          color: '#ffffff',
          wordWrap: { width: 610 },
        })
        .setOrigin(0, 0.5)
        .setDepth(DEPTH.overlay);

      this.add
        .text(GAME.WIDTH / 2 - 270, 222, line.bn, {
          fontFamily: '"Noto Sans Bengali", "Nirmala UI", system-ui, sans-serif',
          fontSize: '12.5px',
          color: '#7ef2d0',
          wordWrap: { width: 610 },
        })
        .setOrigin(0, 0.5)
        .setDepth(DEPTH.overlay);
    }

    const timeSec = (data.elapsedMs / 1000).toFixed(1);
    const parSec = level?.parTimeSec ?? 60;
    const coinStat =
      data.totalCoins > 0 ? `${data.levelCoins} / ${data.totalCoins}` : `${data.levelCoins}`;
    const shardStat =
      data.totalShards > 0 ? `${data.shards} / ${data.totalShards}` : `${data.shards}`;

    const statsY = complete && stageMeta ? 258 : 184;
    const lines = [
      `Time ${timeSec}s (par ${parSec}s)   ·   Coins ${coinStat}   ·   Shards ${shardStat}`,
      `Score ${data.score}${data.newBest ? '  [NEW BEST!]' : ''}   ·   Lives ${data.lives}   ·   Deaths ${data.deaths}`,
    ];
    if (complete && best) {
      const bestSec = best.bestTimeMs !== undefined ? ` · ${(best.bestTimeMs / 1000).toFixed(1)}s` : '';
      lines.push(`Stage Best: ${best.score} pts · ${best.coins} coins${bestSec}`);
    }

    this.add
      .text(GAME.WIDTH / 2, statsY, lines.join('\n'), {
        fontFamily: GAME.MONO,
        fontSize: '13.5px',
        color: '#dbe7ff',
        align: 'center',
        lineSpacing: 8,
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.overlay);

    if (complete && next) {
      const nextMeta = MAP1_STAGES[next.id];
      const nextHero = nextMeta ? HERO_PROFILES[nextMeta.heroId].name : '';
      new Button(
        this,
        GAME.WIDTH / 2,
        398,
        `Next Stage: ${next.name}${nextHero ? ` (${nextHero})` : ''}`,
        {
          width: 360,
          primary: true,
          onClick: () => this.startNext(next.id),
        },
      );
      new Button(this, GAME.WIDTH / 2, 456, 'Replay stage', {
        width: 280,
        onClick: () => this.retry(),
      });
    } else {
      new Button(this, GAME.WIDTH / 2, 398, complete ? 'Map 1 Stage Select' : 'Try again', {
        width: 280,
        primary: !complete,
        onClick: () => (complete ? this.toSelect() : this.retry()),
      });
      new Button(this, GAME.WIDTH / 2, 456, 'Stage select', {
        width: 280,
        onClick: () => this.toSelect(),
      });
    }

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 20,
        complete && next
          ? 'ENTER  next stage      R  replay      ESC  stage select'
          : 'ENTER / ESC  stage select      R  retry',
        { fontFamily: GAME.MONO, fontSize: '12px', color: '#c9d6e8' },
      )
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.input.keyboard?.on('keydown-ENTER', () => {
      if (complete && next) this.startNext(next.id);
      else if (!complete) this.retry();
      else this.toSelect();
    });
    this.input.keyboard?.on('keydown-ESC', () => this.toSelect());
    this.input.keyboard?.on('keydown-R', () => this.retry());
  }

  private startNext(levelId: string): void {
    gameState.startLevel(levelId, true);
    this.scene.start(SCENES.GAME, { levelId, resetRun: true, elapsedMs: 0 });
  }

  private retry(): void {
    gameState.startRun(this.result.levelId);
    this.scene.start(SCENES.GAME, { levelId: this.result.levelId, resetRun: true, elapsedMs: 0 });
  }

  private toSelect(): void {
    bus.emit('toast', { text: '' });
    gameState.reset();
    this.scene.start(SCENES.LEVEL_SELECT);
  }
}
