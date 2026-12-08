import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { audio } from '@/core/audio';
import { bus } from '@/core/EventBus';
import { getLevel, nextLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';
import { Button } from '@/ui/Button';
import type { RunResult } from '@/types';

/** End-of-level / game-over summary with star rating, par time, and navigation. */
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
    const next = nextLevel(data.levelId);
    const best = save.bestFor(data.levelId);

    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, complete ? 0x0c211a : 0x261219, 0.94)
      .setOrigin(0)
      .setDepth(DEPTH.background);

    this.add
      .text(GAME.WIDTH / 2, 74, complete ? 'SECTOR DECODED' : 'SIGNAL LOST', {
        fontFamily: GAME.FONT,
        fontSize: '48px',
        fontStyle: 'bold',
        color: complete ? '#7ef2d0' : '#ffb4b4',
        stroke: '#0b1220',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.add
      .text(GAME.WIDTH / 2, 122, level?.name ?? data.levelId, {
        fontFamily: GAME.FONT,
        fontSize: '20px',
        color: '#eaf3ff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    if (complete) {
      const starsStr = '★'.repeat(data.stars) + '☆'.repeat(Math.max(0, 3 - data.stars));
      const starDisplay = this.add
        .text(GAME.WIDTH / 2, 162, starsStr, {
          fontFamily: GAME.MONO,
          fontSize: '34px',
          color: '#ffd166',
          stroke: '#0b1220',
          strokeThickness: 5,
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay)
        .setScale(0.6);

      this.tweens.add({
        targets: starDisplay,
        scale: 1,
        duration: 320,
        ease: 'Back.easeOut',
      });
    }

    const timeSec = (data.elapsedMs / 1000).toFixed(1);
    const parSec = level?.parTimeSec ?? 60;
    const coinStat =
      data.totalCoins > 0 ? `${data.levelCoins} / ${data.totalCoins}` : `${data.levelCoins}`;
    const shardStat =
      data.totalShards > 0 ? `${data.shards} / ${data.totalShards}` : `${data.shards}`;

    const lines = complete
      ? [
          `Time         ${timeSec}s  (par ${parSec}s)`,
          `Coins        ${coinStat}`,
          `Data Shards  ${shardStat}`,
          `Score        ${data.score}${data.newBest ? '  [NEW BEST!]' : ''}`,
          `Lives / Hits ${data.lives} left  ·  ${data.deaths} deaths`,
        ]
      : [
          `Time         ${timeSec}s`,
          `Coins        ${coinStat}`,
          `Data Shards  ${shardStat}`,
          `Score        ${data.score}`,
        ];

    this.add
      .text(GAME.WIDTH / 2, complete ? 202 : 178, lines.join('\n'), {
        fontFamily: GAME.MONO,
        fontSize: '15px',
        color: '#dbe7ff',
        align: 'center',
        lineSpacing: 8,
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.overlay);

    if (complete && best) {
      const bestSec = best.bestTimeMs !== undefined ? `  ·  ${(best.bestTimeMs / 1000).toFixed(1)}s` : '';
      this.add
        .text(
          GAME.WIDTH / 2,
          342,
          `Sector Best: ${best.score} pts  ·  ${best.coins} coins${bestSec}`,
          {
            fontFamily: GAME.MONO,
            fontSize: '12.5px',
            color: '#9fb4cc',
          },
        )
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);
    }

    if (complete && next) {
      new Button(this, GAME.WIDTH / 2, 404, `Next: ${next.name}`, {
        width: 280,
        primary: true,
        onClick: () => this.startNext(next.id),
      });
      new Button(this, GAME.WIDTH / 2, 460, 'Replay sector', {
        width: 280,
        onClick: () => this.retry(),
      });
    } else {
      new Button(this, GAME.WIDTH / 2, 404, complete ? 'Sector select' : 'Try again', {
        width: 280,
        primary: !complete,
        onClick: () => (complete ? this.toSelect() : this.retry()),
      });
      new Button(this, GAME.WIDTH / 2, 460, 'Sector select', {
        width: 280,
        onClick: () => this.toSelect(),
      });
    }

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 20,
        complete && next
          ? 'ENTER  next sector      R  replay      ESC  sector select'
          : 'ENTER / ESC  sector select      R  retry',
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
