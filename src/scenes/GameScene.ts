import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { TUNING } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { audio } from '@/core/audio';
import { createBackground } from '@/core/background';
import { bus } from '@/core/EventBus';
import { burstParticles, floatingPopup, hitstop } from '@/core/juice';
import { TEX } from '@/core/textures';
import { createPlayer } from '@/content/player';
import { fetchDynamicNpcLines, fetchTacticalHint } from '@/ai/service';
import type { CheckpointFlag } from '@/entities/CheckpointFlag';
import type { CipherGate } from '@/entities/CipherGate';
import type { CipherKey } from '@/entities/CipherKey';
import type { Coin } from '@/entities/Coin';
import type { CrumblePlatform } from '@/entities/CrumblePlatform';
import type { DashCrystal } from '@/entities/DashCrystal';
import type { DataShard } from '@/entities/DataShard';
import type { Enemy } from '@/entities/Enemy';
import { KernelWarden } from '@/entities/enemies/KernelWarden';
import type { HeartPickup } from '@/entities/HeartPickup';
import type { MovingPlatform } from '@/entities/MovingPlatform';
import type { Npc } from '@/entities/Npc';
import type { Player } from '@/entities/Player';
import type { Projectile } from '@/entities/Projectile';
import type { Spring } from '@/entities/Spring';
import { getLevel, isRuntimeLevel, nextLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { LevelManager } from '@/systems/LevelManager';
import { save } from '@/systems/SaveManager';
import { TuningPanel } from '@/ui/TuningPanel';
import type { LevelDef, RunResult } from '@/types';

export interface WorldGroups {
  coins: Phaser.Physics.Arcade.Group;
  shards: Phaser.Physics.Arcade.Group;
  pickups: Phaser.Physics.Arcade.Group;
  checkpoints: Phaser.Physics.Arcade.StaticGroup;
  crystals: Phaser.Physics.Arcade.StaticGroup;
  gates: Phaser.Physics.Arcade.StaticGroup;
  crumbles: Phaser.Physics.Arcade.StaticGroup;
  enemies: Phaser.Physics.Arcade.Group;
  projectiles: Phaser.Physics.Arcade.Group;
  npcs: Phaser.Physics.Arcade.StaticGroup;
  springs: Phaser.Physics.Arcade.StaticGroup;
  hazards: Phaser.Physics.Arcade.StaticGroup;
  platforms: Phaser.Physics.Arcade.Group;
}

interface GameSceneData {
  levelId?: string;
  aiSource?: 'handcrafted' | 'ai' | 'fallback';
  resetRun?: boolean;
  elapsedMs?: number;
}

/**
 * The main level scene: builds the world, manages collisions, game feel,
 * checkpoints, boss progression, audio, and asynchronous AI enrichment.
 */
export class GameScene extends Phaser.Scene {
  groups!: WorldGroups;
  level!: LevelManager;
  player!: Player;
  levelDef!: LevelDef;
  elapsedMs = 0;

  private finished = false;
  private dying = false;
  private aiSource: 'handcrafted' | 'ai' | 'fallback' = 'handcrafted';
  private tuning?: TuningPanel;
  private hintBusy = false;
  private platformPrev = new Map<MovingPlatform, { x: number; y: number }>();

  constructor() {
    super(SCENES.GAME);
  }

  create(data: GameSceneData): void {
    const levelId = data.levelId ?? gameState.currentLevelId;
    const def = getLevel(levelId);
    if (!def) {
      this.scene.start(SCENES.LEVEL_SELECT);
      return;
    }

    this.levelDef = def;
    this.finished = false;
    this.dying = false;
    this.hintBusy = false;
    this.platformPrev.clear();
    this.aiSource = data.aiSource ?? (isRuntimeLevel(def.id) ? 'fallback' : 'handcrafted');
    this.elapsedMs = data.elapsedMs ?? 0;

    gameState.startLevel(def.id, Boolean(data.resetRun));
    input.clearTransient();

    audio.applyToScene(this);
    audio.bindAutoplayUnlock(this);
    audio.playMusic(this, def.bossLevel ? 'boss' : 'music');

    this.physics.world.gravity.y = TUNING.gravity;

    const theme = resolveTheme(def.theme);
    createBackground(this, theme, (def.map[0]?.length ?? 0) * GAME.TILE_SIZE);

    this.groups = {
      coins: this.physics.add.group({ allowGravity: false }),
      shards: this.physics.add.group({ allowGravity: false }),
      pickups: this.physics.add.group({ allowGravity: false }),
      checkpoints: this.physics.add.staticGroup(),
      crystals: this.physics.add.staticGroup(),
      gates: this.physics.add.staticGroup(),
      crumbles: this.physics.add.staticGroup(),
      enemies: this.physics.add.group(),
      projectiles: this.physics.add.group({ allowGravity: false }),
      npcs: this.physics.add.staticGroup(),
      springs: this.physics.add.staticGroup(),
      hazards: this.physics.add.staticGroup(),
      platforms: this.physics.add.group({ allowGravity: false }),
    };

    this.level = new LevelManager(this, def);
    this.level.build();
    gameState.setLevelTotals(this.level.totalCoins, this.level.totalShards);

    const checkpoint =
      gameState.checkpoint?.levelId === def.id ? gameState.checkpoint : null;
    const spawn = checkpoint
      ? { x: checkpoint.x, y: checkpoint.y }
      : this.level.tileToWorld(def.playerStart.x, def.playerStart.y);

    this.player = createPlayer(this, spawn.x, spawn.y);

    this.setupCamera();
    this.setupCollisions();

    this.scene.launch(SCENES.HUD, { levelId: def.id });
    this.scene.bringToTop(SCENES.HUD);

    bus.emit('level:started', {
      levelId: def.id,
      name: def.name,
      hint: def.hint,
      lives: gameState.lives,
      coins: gameState.coins,
      levelCoins: gameState.levelCoins,
      totalCoins: this.level.totalCoins,
      levelShards: gameState.levelShards,
      totalShards: this.level.totalShards,
      score: gameState.score,
      parTimeSec: def.parTimeSec ?? 60,
      aiSource: this.aiSource,
    });

    bus.emit('dash:changed', { ready: true });

    // Notify HUD if a KernelWarden boss is present
    const boss = this.groups.enemies
      .getChildren()
      .find((e): e is KernelWarden => e instanceof KernelWarden);
    if (boss) {
      bus.emit('boss:update', {
        name: 'KERNEL WARDEN',
        hp: boss.hp,
        maxHp: boss.maxHp,
        phase: boss.phase,
        active: true,
      });
    } else {
      bus.emit('boss:update', { name: '', hp: 0, maxHp: 1, phase: 1, active: false });
    }

    this.bindKeys();
    this.enrichWorldWithAi();

    this.events.once('shutdown', () => {
      this.scene.stop(SCENES.HUD);
      this.tuning?.destroy();
      this.tuning = undefined;
    });
  }

  override update(time: number, delta: number): void {
    if (!this.level || !this.player) return;

    this.physics.world.gravity.y = TUNING.gravity;

    if (this.finished || this.dying) return;

    this.elapsedMs += delta;
    gameState.tickCombo(time);

    this.player.update(time, delta);
    this.carryRiders();

    if (this.player.y > this.level.heightPx + 120) this.killPlayer();
  }

  /* ------------------------------------------------------------- setup */

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.level.widthPx, Math.max(this.level.heightPx, GAME.HEIGHT));
    cam.startFollow(this.player, true, 0.15, 0.16);
    cam.setDeadzone(140, 84);
    cam.fadeIn(200, 0, 0, 0);
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.level.solids);
    this.physics.add.collider(
      this.player,
      this.level.oneways,
      undefined,
      () => this.time.now >= this.player.dropThroughUntil,
    );
    this.physics.add.collider(this.player, this.groups.platforms);
    this.physics.add.collider(
      this.player,
      this.groups.crumbles,
      (_p, object) => this.handleCrumble(object as CrumblePlatform),
    );
    this.physics.add.collider(
      this.player,
      this.groups.gates,
      (_p, object) => this.handleGate(object as CipherGate),
    );

    this.physics.add.collider(this.groups.enemies, this.level.solids);
    this.physics.add.collider(this.groups.enemies, this.level.oneways);
    this.physics.add.collider(this.groups.enemies, this.groups.platforms);
    this.physics.add.collider(this.groups.enemies, this.groups.crumbles);
    this.physics.add.collider(this.groups.enemies, this.groups.gates);
    this.physics.add.collider(this.groups.enemies, this.groups.enemies);

    this.physics.add.collider(this.groups.projectiles, this.level.solids, (proj) => {
      const p = proj as Projectile;
      burstParticles(this, p.x, p.y, TEX.particle, 0xf97316, 4, { lifespan: 200 });
      p.destroy();
    });

    this.physics.add.overlap(this.player, this.groups.coins, (_p, object) => {
      this.handleCoin(object as Coin);
    });

    this.physics.add.overlap(this.player, this.groups.shards, (_p, object) => {
      this.handleShard(object as DataShard);
    });

    this.physics.add.overlap(this.player, this.groups.pickups, (_p, object) => {
      this.handlePickup(object as HeartPickup | CipherKey);
    });

    this.physics.add.overlap(this.player, this.groups.checkpoints, (_p, object) => {
      this.handleCheckpoint(object as CheckpointFlag);
    });

    this.physics.add.overlap(this.player, this.groups.crystals, (_p, object) => {
      this.handleCrystal(object as DashCrystal);
    });

    this.physics.add.overlap(this.player, this.groups.enemies, (_p, object) => {
      this.handleEnemy(object as Enemy);
    });

    this.physics.add.overlap(this.player, this.groups.projectiles, (_p, object) => {
      this.handleProjectile(object as Projectile);
    });

    this.physics.add.overlap(this.player, this.groups.hazards, () => {
      this.killPlayer();
    });

    this.physics.add.overlap(this.player, this.groups.springs, (_p, object) => {
      this.handleSpring(object as Spring);
    });

    this.physics.add.overlap(this.player, this.groups.npcs, (_p, object) => {
      (object as Npc).talk(this.time.now);
    });

    if (this.level.goal) {
      this.physics.add.overlap(this.player, this.level.goal, () => {
        if (!this.level.goal?.locked) this.completeLevel();
      });
    }
  }

  private bindKeys(): void {
    this.input.keyboard?.on('keydown-ESC', () => this.pauseGame());
    this.input.keyboard?.on('keydown-P', () => this.pauseGame());
    this.input.keyboard?.on('keydown-R', () => {
      if (this.finished || this.dying) return;
      if (gameState.lives <= 0) gameState.startRun(this.levelDef.id);
      this.scene.restart({ levelId: this.levelDef.id, resetRun: true, elapsedMs: 0 });
    });
    this.input.keyboard?.on('keydown-M', () => {
      const muted = audio.toggleMute(this);
      bus.emit('toast', { text: muted ? 'Audio muted (M to unmute)' : 'Audio unmuted' });
    });
    this.input.keyboard?.on('keydown-H', () => void this.requestTacticalHint());
    this.input.keyboard?.on('keydown-BACKTICK', () => {
      if (!this.tuning) this.tuning = new TuningPanel(this);
      this.tuning.toggle();
    });
  }

  /* ------------------------------------------------------------------ AI */

  private enrichWorldWithAi(): void {
    // Auto-hint if struggling (2+ deaths on this level)
    if (gameState.deathsInLevel >= 2) {
      void this.requestTacticalHint();
    }

    // Dynamic contextual dialogue for NPCs (non-blocking, guarded by npc.active)
    const npcs = this.groups.npcs.getChildren() as Npc[];
    for (const npc of npcs) {
      void fetchDynamicNpcLines({
        levelId: this.levelDef.id,
        levelName: this.levelDef.name,
        theme: this.levelDef.theme ?? 'meadow',
        npcName: npc.npcName,
        deaths: gameState.deathsInLevel,
        lives: gameState.lives,
        coins: gameState.coins,
      }).then((lines) => {
        if (lines && npc.active && this.scene.isActive(SCENES.GAME)) {
          npc.setLines(lines);
        }
      });
    }
  }

  async requestTacticalHint(): Promise<void> {
    if (this.hintBusy) return;
    this.hintBusy = true;
    bus.emit('ai:status', { state: 'thinking', label: 'Oracle thinking...' });

    const outcome = await fetchTacticalHint({
      levelId: this.levelDef.id,
      levelName: this.levelDef.name,
      theme: this.levelDef.theme ?? 'meadow',
      deaths: gameState.deathsInLevel,
      bossLevel: this.levelDef.bossLevel,
    });

    this.hintBusy = false;
    if (!this.scene.isActive(SCENES.GAME)) return;

    bus.emit('ai:status', {
      state: outcome.source === 'ai' ? 'live' : 'fallback',
      label: outcome.source === 'ai' ? 'AI Tip' : 'Tactical Tip',
    });
    bus.emit('toast', {
      text: `${outcome.source === 'ai' ? '✦ AI Tip' : '💡 Tip'}: ${outcome.text}`,
    });
  }

  /* ------------------------------------------------------- interaction */

  private handleCoin(coin: Coin): void {
    if (!coin.collect()) return;
    const gained = gameState.addCoin(coin.bonusScore);
    audio.playSfx(this, 'coin', { rate: 0.96 + Math.random() * 0.14 });
    burstParticles(this, coin.x, coin.y, TEX.particle, 0xffd166, 6);
    floatingPopup(this, coin.x, coin.y - 10, `+${gained}`, '#ffe9a8', '12px');
  }

  private handleShard(shard: DataShard): void {
    if (!shard.collect()) return;
    const gained = gameState.addShard(this.time.now);
    this.player.refillMobility();
    audio.playSfx(this, 'shard');
    hitstop(this, 26);
    burstParticles(this, shard.x, shard.y, TEX.particle, 0x5eead4, 14, {
      speedMin: 60,
      speedMax: 220,
      angleMin: 0,
      angleMax: 360,
    });
    floatingPopup(this, shard.x, shard.y - 14, `SHARD +${gained}`, '#67e8f9', '14px');
  }

  private handlePickup(pickup: HeartPickup | CipherKey): void {
    if (!pickup.collect()) return;

    if (pickup.kind === 'heart') {
      const healed = gameState.healLife();
      if (!healed) gameState.addScore(150);
      audio.playSfx(this, 'checkpoint');
      burstParticles(this, pickup.x, pickup.y, TEX.particle, 0xfb7185, 10);
      floatingPopup(
        this,
        pickup.x,
        pickup.y - 12,
        healed ? '+1 LIFE ♥' : '+150 FULL ♥',
        '#fda4af',
        '13px',
      );
      return;
    }

    gameState.addKey(pickup.colorName);
    audio.playSfx(this, 'unlock');
    burstParticles(this, pickup.x, pickup.y, TEX.particle, 0xffd166, 12);
    floatingPopup(
      this,
      pickup.x,
      pickup.y - 14,
      `${pickup.colorName.toUpperCase()} KEY!`,
      '#ffd166',
      '13px',
    );
  }

  private handleGate(gate: CipherGate): void {
    if (gate.unlocked) return;
    if (gameState.consumeKey(gate.colorName)) {
      gate.open();
      audio.playSfx(this, 'unlock');
      this.cameras.main.shake(90, 0.004);
      burstParticles(this, gate.x, gate.y - 44, TEX.particle, 0xffd166, 14, {
        angleMin: 0,
        angleMax: 360,
      });
      floatingPopup(this, gate.x, gate.y - 68, 'GATE UNLOCKED!', '#7ef2d0', '14px');
      return;
    }

    if (this.time.now > gate.lastHintAt + 1200) {
      gate.lastHintAt = this.time.now;
      audio.playSfx(this, 'hurt', { rate: 1.4, volume: 0.25 });
      floatingPopup(
        this,
        gate.x,
        gate.y - 72,
        `NEEDS ${gate.colorName.toUpperCase()} KEY`,
        '#fbbf24',
        '12px',
      );
    }
  }

  private handleCheckpoint(flag: CheckpointFlag): void {
    if (!flag.activate()) return;
    gameState.setCheckpoint(this.levelDef.id, flag.x, flag.y - 24);
    audio.playSfx(this, 'checkpoint');
    burstParticles(this, flag.x, flag.y - 24, TEX.particle, 0x34d399, 14, {
      angleMin: 200,
      angleMax: 340,
    });
    floatingPopup(this, flag.x, flag.y - 44, 'CHECKPOINT!', '#6ee7b7', '14px');
  }

  private handleCrystal(crystal: DashCrystal): void {
    if (!crystal.consume()) return;
    this.player.refillMobility();
    audio.playSfx(this, 'shard', { rate: 1.25, volume: 0.45 });
    burstParticles(this, crystal.x, crystal.y, TEX.particle, 0x34d399, 10, {
      angleMin: 0,
      angleMax: 360,
    });
    floatingPopup(this, crystal.x, crystal.y - 12, 'DASH READY!', '#6ee7b7', '12px');
  }

  private handleCrumble(platform: CrumblePlatform): void {
    if (this.player.body.bottom <= platform.body.top + 8) {
      platform.trigger();
    }
  }

  private handleEnemy(enemy: Enemy): void {
    if (!enemy.alive || this.dying || this.finished) return;

    const player = this.player;
    const stomping = player.body.velocity.y >= -20 && player.body.bottom <= enemy.body.top + 22;

    if (stomping) {
      const defeated = enemy.takeStomp(this.time.now);
      player.bounce(enemy instanceof KernelWarden ? TUNING.stompBounce * 1.22 : TUNING.stompBounce);
      audio.playSfx(this, 'stomp');

      if (defeated) {
        const mult = gameState.registerCombo(this.time.now);
        const pts = enemy.points * mult;
        gameState.addScore(pts);
        hitstop(this, 32);
        burstParticles(this, enemy.x, enemy.y, TEX.particle, 0x9a6cff, 10);
        this.cameras.main.shake(70, 0.0038);
        floatingPopup(
          this,
          enemy.x,
          enemy.y - 18,
          mult > 1 ? `+${pts} (${mult}x!)` : `+${pts}`,
          mult > 1 ? '#67e8f9' : '#e9d5ff',
          '14px',
        );
      }
      return;
    }

    if (!player.hurt(enemy.x, this.time.now)) return;
    this.cameras.main.shake(100, 0.006);
    burstParticles(this, player.x, player.y, TEX.particle, 0xff6b6b, 7);
    if (!gameState.loseLife()) {
      this.dying = true;
      this.player.kill();
      this.time.delayedCall(620, () => this.finishRun('gameover'));
    }
  }

  private handleProjectile(proj: Projectile): void {
    if (this.dying || this.finished) return;

    // Dashing grants a slick dodge through energy orbs!
    if (this.player.isDashing) {
      floatingPopup(this, this.player.x, this.player.y - 18, 'DODGE!', '#5eead4', '12px');
      burstParticles(this, proj.x, proj.y, TEX.particle, 0x5eead4, 6);
      proj.destroy();
      return;
    }

    const fromX = proj.x;
    proj.destroy();
    if (!this.player.hurt(fromX, this.time.now)) return;
    this.cameras.main.shake(100, 0.006);
    burstParticles(this, this.player.x, this.player.y, TEX.particle, 0xf97316, 7);
    if (!gameState.loseLife()) {
      this.dying = true;
      this.player.kill();
      this.time.delayedCall(620, () => this.finishRun('gameover'));
    }
  }

  private handleSpring(spring: Spring): void {
    const player = this.player;
    if (player.body.velocity.y < -50 || !spring.canTrigger()) return;
    spring.trigger();
    player.springBounce();
    burstParticles(this, spring.x, spring.y - 8, TEX.particle, 0xff8ba5, 8);
  }

  /* ------------------------------------------------------------- state */

  private killPlayer(): void {
    if (this.dying || this.finished) return;
    this.dying = true;

    this.player.kill();
    const alive = gameState.loseLife();
    this.cameras.main.shake(140, 0.009);

    this.time.delayedCall(760, () => {
      if (alive) {
        this.scene.restart({
          levelId: this.levelDef.id,
          aiSource: this.aiSource,
          elapsedMs: this.elapsedMs,
        });
      } else {
        this.finishRun('gameover');
      }
    });
  }

  private completeLevel(): void {
    if (this.finished || this.dying) return;
    this.finished = true;

    this.player.body.setVelocity(0, 0);
    this.player.body.enable = false;
    audio.playSfx(this, 'win');

    const parSec = this.levelDef.parTimeSec ?? 60;
    const stars = gameState.computeStars(this.elapsedMs, parSec);
    const newBest = save.recordBest(this.levelDef.id, {
      coins: gameState.levelCoins,
      score: gameState.score,
      stars,
      bestTimeMs: Math.round(this.elapsedMs),
    });

    const next = nextLevel(this.levelDef.id);
    if (next) save.unlock(next.id);

    bus.emit('level:complete', {
      levelId: this.levelDef.id,
      coins: gameState.levelCoins,
      score: gameState.score,
      lives: gameState.lives,
    });

    burstParticles(this, this.player.x, this.player.y - 24, TEX.particle, 0x7ef2d0, 22, {
      speedMin: 80,
      speedMax: 260,
      angleMin: 0,
      angleMax: 360,
    });
    this.cameras.main.flash(180, 255, 255, 255);

    this.time.delayedCall(580, () => this.finishRun('complete', stars, newBest));
  }

  private finishRun(outcome: RunResult['outcome'], stars = 0, newBest = false): void {
    if (this.finished && outcome === 'gameover') return;
    this.finished = true;

    const result: RunResult = {
      outcome,
      levelId: this.levelDef.id,
      coins: gameState.coins,
      levelCoins: gameState.levelCoins,
      totalCoins: this.level.totalCoins,
      shards: gameState.levelShards,
      totalShards: this.level.totalShards,
      score: gameState.score,
      lives: outcome === 'gameover' ? 0 : gameState.lives,
      elapsedMs: Math.round(this.elapsedMs),
      stars,
      deaths: gameState.deathsInLevel,
      newBest,
    };

    this.scene.stop(SCENES.HUD);
    this.scene.start(SCENES.RESULT, result);
  }

  private pauseGame(): void {
    if (this.finished || this.dying) return;
    this.scene.pause();
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelDef.id });
  }

  /* -------------------------------------------------------- platform ride */

  private carryRiders(): void {
    const body = this.player.body;
    const seen = new Set<MovingPlatform>();

    for (const child of this.groups.platforms.getChildren()) {
      const platform = child as MovingPlatform;
      const platformBody = platform.body;
      if (!platformBody || !platformBody.enable) continue;

      seen.add(platform);
      const prev = this.platformPrev.get(platform);
      const dx = prev ? platform.x - prev.x : 0;
      const dy = prev ? platform.y - prev.y : 0;
      this.platformPrev.set(platform, { x: platform.x, y: platform.y });
      if (dx === 0 && dy === 0) continue;

      const standingOnTop =
        (body.blocked.down || body.velocity.y >= 0) &&
        Math.abs(body.bottom - platformBody.top) <= 14 &&
        body.right > platformBody.left + 2 &&
        body.left < platformBody.right - 2;

      if (!standingOnTop) continue;

      this.player.x += dx;
      this.player.y += dy;
    }

    for (const platform of this.platformPrev.keys()) {
      if (!seen.has(platform)) this.platformPrev.delete(platform);
    }
  }
}
