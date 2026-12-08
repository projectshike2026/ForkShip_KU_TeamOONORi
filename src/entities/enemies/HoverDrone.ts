import { GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

export interface HoverDroneOptions {
  rangeTiles?: number;
  speed?: number;
}

/**
 * Airborne Hover Drone: weaves in a smooth sine wave over gaps and platforms.
 * Stomping it awards 200 pts and launches the player for aerial bounce chains.
 */
export class HoverDrone extends Enemy {
  private dir = -1;
  private startX: number;
  private startY: number;
  private maxOffset: number;
  private phaseOffset: number;

  constructor(scene: GameScene, x: number, y: number, options: HoverDroneOptions = {}) {
    super(scene, x, y, TEX.drone, 0);
    this.startX = x;
    this.startY = y;
    this.maxOffset = Math.max(2, options.rangeTiles ?? 4) * GAME.TILE_SIZE;
    this.speed = options.speed ?? 82;
    this.points = 200;
    this.phaseOffset = Math.random() * Math.PI * 2;

    scene.groups.enemies.add(this);
    this.body.setAllowGravity(false);
    this.body.setSize(22, 20);
    this.body.setOffset(5, 6);
    this.play('drone-hover');
  }

  protected tick(time: number, _delta: number): void {
    if (this.body.blocked.left || this.x <= this.startX - this.maxOffset) this.dir = 1;
    if (this.body.blocked.right || this.x >= this.startX + this.maxOffset) this.dir = -1;

    this.setVelocityX(this.dir * this.speed);
    const targetY = this.startY + Math.sin(time / 340 + this.phaseOffset) * 18;
    this.setVelocityY((targetY - this.y) * 5);
    this.setFlipX(this.dir > 0);
  }
}
