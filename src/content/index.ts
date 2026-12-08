import { registerEntity } from '@/core/Registry';
import { CheckpointFlag } from '@/entities/CheckpointFlag';
import { CipherGate } from '@/entities/CipherGate';
import { CipherKey } from '@/entities/CipherKey';
import { Coin } from '@/entities/Coin';
import { CrumblePlatform } from '@/entities/CrumblePlatform';
import { DashCrystal } from '@/entities/DashCrystal';
import { DataShard } from '@/entities/DataShard';
import { Goal } from '@/entities/Goal';
import { HeartPickup } from '@/entities/HeartPickup';
import { MovingPlatform } from '@/entities/MovingPlatform';
import { Npc } from '@/entities/Npc';
import { HoverDrone } from '@/entities/enemies/HoverDrone';
import { KernelWarden } from '@/entities/enemies/KernelWarden';
import { PulseTurret } from '@/entities/enemies/PulseTurret';
import { VoltRam } from '@/entities/enemies/VoltRam';
import { Walker } from '@/entities/enemies/Walker';

/**
 * Every entity type usable in Decodify level JSONs is registered here.
 */

/* ------------------------------------------------------------ collectibles */

registerEntity('coin', (scene, spec) => {
  const coin = new Coin(scene, spec.x, spec.y);
  if (typeof spec.bonusScore === 'number') coin.bonusScore = spec.bonusScore;
  return coin;
});

registerEntity('shard', (scene, spec) => new DataShard(scene, spec.x, spec.y));

registerEntity('heart', (scene, spec) => new HeartPickup(scene, spec.x, spec.y));

registerEntity('key', (scene, spec) => {
  const color = typeof spec.color === 'string' ? spec.color : 'gold';
  return new CipherKey(scene, spec.x, spec.y, color);
});

/* ------------------------------------------------------ world mechanics */

registerEntity('gate', (scene, spec) => {
  const color = typeof spec.color === 'string' ? spec.color : 'gold';
  return new CipherGate(scene, spec.x, spec.y, color);
});

registerEntity('checkpoint', (scene, spec) => new CheckpointFlag(scene, spec.x, spec.y));

registerEntity('crystal.dash', (scene, spec) => new DashCrystal(scene, spec.x, spec.y));

registerEntity('goal', (scene, spec) => {
  return new Goal(scene, spec.x, spec.y, Boolean(spec.locked));
});

registerEntity('platform.moving', (scene, spec) => {
  return new MovingPlatform(scene, spec.x, spec.y, {
    dx: Number(spec.dx ?? 0),
    dy: Number(spec.dy ?? 0),
    speed: Number(spec.speed ?? 80),
  });
});

registerEntity('platform.crumble', (scene, spec) => new CrumblePlatform(scene, spec.x, spec.y));

/* --------------------------------------------------------------- enemies */

registerEntity('enemy.walker', (scene, spec) => new Walker(scene, spec.x, spec.y));

registerEntity('enemy.charger', (scene, spec) => new VoltRam(scene, spec.x, spec.y));

registerEntity('enemy.drone', (scene, spec) => {
  return new HoverDrone(scene, spec.x, spec.y, {
    rangeTiles: typeof spec.range === 'number' ? spec.range : 4,
    speed: typeof spec.speed === 'number' ? spec.speed : 82,
  });
});

registerEntity('enemy.turret', (scene, spec) => new PulseTurret(scene, spec.x, spec.y));

registerEntity('enemy.boss', (scene, spec) => new KernelWarden(scene, spec.x, spec.y));

/* ------------------------------------------------------------------ cast */

registerEntity('npc.keeper', (scene, spec) => {
  return new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Keeper'),
    lines: Array.isArray(spec.lines) ? spec.lines.map(String) : [],
    texture: typeof spec.texture === 'string' ? spec.texture : undefined,
  });
});

registerEntity('npc.oracle', (scene, spec) => {
  return new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Byte'),
    lines: Array.isArray(spec.lines)
      ? spec.lines.map(String)
      : ['Press SHIFT or X to Dash across wide gaps.', 'Double-jump with SPACE mid-air!'],
    texture: typeof spec.texture === 'string' ? spec.texture : undefined,
  }).setTint(0x7ef2d0);
});

registerEntity('npc.scout', (scene, spec) => {
  return new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Nova'),
    lines: Array.isArray(spec.lines)
      ? spec.lines.map(String)
      : ['Look for cyan Data Shards off the main path.', 'Press S or Down on bridges to drop through.'],
    texture: typeof spec.texture === 'string' ? spec.texture : undefined,
  }).setTint(0xffd166);
});

registerEntity('npc.cipher', (scene, spec) => {
  return new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Cipher'),
    lines: Array.isArray(spec.lines)
      ? spec.lines.map(String)
      : ['The Kernel Warden guards the exit core.', 'Stomp its glowing crown three phases to break the seal!'],
    texture: typeof spec.texture === 'string' ? spec.texture : undefined,
  }).setTint(0xc084fc);
});
