import Phaser from 'phaser';
import { HERO_IDS, VILLAIN_IDS } from '@/core/textures';
import type { PlayerSpec } from '@/content/player';

/**
 * Registers animations for all 7 Bangladeshi HD heroes, all 6 villains,
 * and backward-compatible default player-* aliases.
 */
export function registerAnimations(scene: Phaser.Scene, spec: PlayerSpec): void {
  const framesFor = (key: string, indices: number[]) =>
    indices.map((frame) => ({ key, frame }));

  // Default aliases
  create(scene, 'player-idle', framesFor(spec.texture, spec.anims.idle), 3, -1);
  create(scene, 'player-run', framesFor(spec.texture, spec.anims.run), spec.runFrameRate, -1);
  create(scene, 'player-jump', framesFor(spec.texture, spec.anims.jump), 1, 0);
  create(scene, 'player-fall', framesFor(spec.texture, spec.anims.fall), 1, 0);
  create(scene, 'player-hurt', framesFor(spec.texture, spec.anims.hurt), 1, 0);

  // Per-hero animations
  for (const heroId of HERO_IDS) {
    const tex = `hero-${heroId}`;
    create(scene, `hero-${heroId}-idle`, framesFor(tex, spec.anims.idle), 3, -1);
    create(scene, `hero-${heroId}-run`, framesFor(tex, spec.anims.run), spec.runFrameRate, -1);
    create(scene, `hero-${heroId}-jump`, framesFor(tex, spec.anims.jump), 1, 0);
    create(scene, `hero-${heroId}-fall`, framesFor(tex, spec.anims.fall), 1, 0);
    create(scene, `hero-${heroId}-hurt`, framesFor(tex, spec.anims.hurt), 1, 0);
  }

  // Per-villain animations
  for (const vId of VILLAIN_IDS) {
    const tex = `villain-${vId}`;
    create(
      scene,
      `villain-${vId}-walk`,
      [
        { key: tex, frame: 0 },
        { key: tex, frame: 1 },
      ],
      vId === 'denguex' ? 12 : 6,
      -1,
    );
  }

  // Legacy key aliases
  create(
    scene,
    'walker-walk',
    [
      { key: 'villain-enforcer', frame: 0 },
      { key: 'villain-enforcer', frame: 1 },
    ],
    6,
    -1,
  );
  create(
    scene,
    'drone-hover',
    [
      { key: 'villain-denguex', frame: 0 },
      { key: 'villain-denguex', frame: 1 },
    ],
    10,
    -1,
  );

  // Classic Mario Beetle, Winged Hopper & Piranha Plant animations
  create(scene, 'shell-walk', [{ key: 'shell', frame: 0 }], 4, -1);
  create(
    scene,
    'flyer-flap',
    [
      { key: 'flyer', frame: 0 },
      { key: 'flyer', frame: 1 },
    ],
    8,
    -1,
  );
  create(
    scene,
    'flyer-walk',
    [{ key: 'flyer', frame: 1 }],
    4,
    -1,
  );
  create(
    scene,
    'piranha-chomp',
    [
      { key: 'piranha', frame: 0 },
      { key: 'piranha', frame: 1 },
    ],
    5,
    -1,
  );
}

function create(
  scene: Phaser.Scene,
  key: string,
  frames: Phaser.Types.Animations.AnimationFrame[],
  frameRate: number,
  repeat: number,
): void {
  if (scene.anims.exists(key)) return;
  scene.anims.create({ key, frames, frameRate, repeat });
}
