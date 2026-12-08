import { registerEntity } from '@/core/Registry';
import type { PropId } from '@/core/hdArt';
import { CheckpointFlag } from '@/entities/CheckpointFlag';
import { CipherGate } from '@/entities/CipherGate';
import { CipherKey } from '@/entities/CipherKey';
import { Coin } from '@/entities/Coin';
import { CrumblePlatform } from '@/entities/CrumblePlatform';
import { DashCrystal } from '@/entities/DashCrystal';
import { DataShard } from '@/entities/DataShard';
import { ExplosiveDrum } from '@/entities/ExplosiveDrum';
import { Goal } from '@/entities/Goal';
import { HeartPickup } from '@/entities/HeartPickup';
import { MovingPlatform } from '@/entities/MovingPlatform';
import { Npc } from '@/entities/Npc';
import { BrickBlock } from '@/entities/BrickBlock';
import { PowerUpItem, type PowerUpKind } from '@/entities/PowerUpItem';
import { QuestionBlock, type QuestionReward } from '@/entities/QuestionBlock';
import { SceneryProp } from '@/entities/SceneryProp';
import { WarpPipe } from '@/entities/WarpPipe';
import { HdVillain } from '@/entities/enemies/HdVillain';
import { HoverDrone } from '@/entities/enemies/HoverDrone';
import { KernelWarden } from '@/entities/enemies/KernelWarden';
import { PulseTurret } from '@/entities/enemies/PulseTurret';
import { ShellBeetle } from '@/entities/enemies/ShellBeetle';
import { WingedHopper } from '@/entities/enemies/WingedHopper';
import { VoltRam } from '@/entities/enemies/VoltRam';
import { Walker } from '@/entities/enemies/Walker';

/**
 * Registers all collectibles, world mechanics, HD enemies, props, and NPCs.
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

registerEntity('qblock', (scene, spec) => {
  const reward = (typeof spec.reward === 'string' ? spec.reward : 'coin') as QuestionReward;
  return new QuestionBlock(scene, spec.x, spec.y, reward, Boolean(spec.hidden));
});

registerEntity('brick', (scene, spec) => new BrickBlock(scene, spec.x, spec.y));

registerEntity('pipe', (scene, spec) => {
  return new WarpPipe(scene, spec.x, spec.y, {
    hasPiranha: Boolean(spec.piranha),
    warpTileX: typeof spec.warpX === 'number' ? spec.warpX : undefined,
    warpTileY: typeof spec.warpY === 'number' ? spec.warpY : undefined,
    label: typeof spec.label === 'string' ? spec.label : undefined,
  });
});

registerEntity('powerup', (scene, spec) => {
  const kind = (typeof spec.kind === 'string' ? spec.kind : 'super') as PowerUpKind;
  return new PowerUpItem(scene, spec.x, spec.y, kind, false);
});

registerEntity('prop.drum', (scene, spec) => {
  const tex = typeof spec.texture === 'string' ? spec.texture : 'prop-ctg_drum';
  return new ExplosiveDrum(scene, spec.x, spec.y, tex);
});

registerEntity('prop.scenery', (scene, spec) => {
  const propId = (typeof spec.propId === 'string' ? spec.propId : 'barishal_palm') as PropId;
  const scale = typeof spec.scale === 'number' ? spec.scale : 0.95;
  return new SceneryProp(scene, spec.x, spec.y, propId, scale);
});

/* ------------------------------------------------------------ HD villains */

registerEntity('enemy.enforcer', (scene, spec) => new HdVillain(scene, spec.x, spec.y, 'enforcer'));
registerEntity('enemy.smuggler', (scene, spec) => new HdVillain(scene, spec.x, spec.y, 'smuggler'));
registerEntity('enemy.boneraider', (scene, spec) => new HdVillain(scene, spec.x, spec.y, 'boneraider'));
registerEntity('enemy.jolodoshu', (scene, spec) => new HdVillain(scene, spec.x, spec.y, 'jolodoshu'));
registerEntity('enemy.denguex', (scene, spec) => new HdVillain(scene, spec.x, spec.y, 'denguex'));
registerEntity('enemy.boss_bd', (scene, spec) => new HdVillain(scene, spec.x, spec.y, 'boss'));
registerEntity('enemy.shell', (scene, spec) => new ShellBeetle(scene, spec.x, spec.y));
registerEntity('enemy.flyer', (scene, spec) => new WingedHopper(scene, spec.x, spec.y));

// Legacy aliases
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

registerEntity('npc.handover', (scene, spec) => {
  const heroId = typeof spec.heroId === 'string' ? spec.heroId : 'raja';
  const tex = scene.textures.exists(`hero-${heroId}`) ? `hero-${heroId}` : undefined;
  return new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Relay Partner'),
    lines: Array.isArray(spec.lines)
      ? spec.lines.map(String)
      : ['Pass the Pran-Cipher Core to me at the Beacon!'],
    texture: tex,
  });
});

registerEntity('npc.oracle', (scene, spec) => {
  return new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Raja'),
    lines: Array.isArray(spec.lines)
      ? spec.lines.map(String)
      : ['Press F or Click to attack, and E for your Special Power!'],
    texture: scene.textures.exists('hero-raja') ? 'hero-raja' : undefined,
  });
});

registerEntity('npc.scout', (scene, spec) => {
  return new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Majhi Babu'),
    lines: Array.isArray(spec.lines)
      ? spec.lines.map(String)
      : ['Watch the rain and use your Cryo shots on river pirates!'],
    texture: scene.textures.exists('hero-babu') ? 'hero-babu' : undefined,
  });
});

registerEntity('npc.cipher', (scene, spec) => {
  return new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Zara'),
    lines: Array.isArray(spec.lines)
      ? spec.lines.map(String)
      : ['Defeat Don Kalo-Bazar to unlock the highway to Map 2!'],
    texture: scene.textures.exists('hero-zara') ? 'hero-zara' : undefined,
  });
});
