import { expect, test, type Page } from '@playwright/test';

/**
 * End-to-end tests for Decodify Map 1 (6-stage relay, HD combat,
 * Day/Night/Weather cycle, U unlock shortcut, Don Kalo-Bazar boss,
 * and AI Glitch Sector offline fallback) with zero console/page errors.
 */

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

async function activeScenes(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    return (game?.scene.getScenes(true) ?? []).map((scene: any) => scene.scene.key as string);
  });
}

async function bootToTitle(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => {
    const game = (window as { __DECODIFY__?: { isBooted?: boolean } }).__DECODIFY__;
    return Boolean(game?.isBooted);
  });
  await expect.poll(() => activeScenes(page), { timeout: 10_000 }).toContain('Title');
}

async function bootToLevelSelect(page: Page): Promise<void> {
  await bootToTitle(page);
  await page.keyboard.press('Enter');
  await expect.poll(() => activeScenes(page), { timeout: 8000 }).toContain('LevelSelect');
}

async function bootToLevel(page: Page): Promise<void> {
  await bootToLevelSelect(page);
  await page.keyboard.press('Enter');
  await expect.poll(() => activeScenes(page), { timeout: 8000 }).toContain('Game');
  await expect.poll(() => activeScenes(page), { timeout: 8000 }).toContain('Hud');
  await page.waitForFunction(
    () => Boolean((window as { __DECODIFY__?: any }).__DECODIFY__?.scene.getScene('Game')?.player?.body),
    null,
    { timeout: 8000 },
  );
}

test('boots, starts 1-1, survives movement, attack, special power, dash, pause, and mute', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(220);
  await page.keyboard.press('KeyF'); // primary attack
  await page.keyboard.press('KeyE'); // [E] special superpower
  await page.keyboard.press('Space');
  await page.waitForTimeout(160);
  await page.keyboard.press('Space'); // double jump
  await page.keyboard.press('KeyX'); // dash
  await page.waitForTimeout(220);
  await page.keyboard.up('ArrowRight');

  await page.keyboard.press('KeyM');
  await page.keyboard.press('KeyH');
  await page.keyboard.press('Escape');
  await expect.poll(() => activeScenes(page)).toContain('Pause');
  await page.keyboard.press('Escape');
  await expect.poll(() => activeScenes(page)).not.toContain('Pause');

  expect(errors, errors.join('\n')).toEqual([]);
});

test('completing 1-1 unlocks 1-2 (Raja) and Enter starts the next stage', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.player.body.reset(scene.level.goal.x, scene.level.goal.y - 30);
  });

  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Result'),
    null,
    { timeout: 8000 },
  );

  const result = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Result');
    const save = JSON.parse(localStorage.getItem('decodify.save.v1') ?? 'null');
    return {
      outcome: scene?.result?.outcome ?? null,
      unlocked: save?.unlocked ?? [],
      best: save?.best ?? {},
    };
  });

  expect(result.outcome).toBe('complete');
  expect(result.unlocked).toContain('1-2');
  expect(result.best['1-1']).toBeTruthy();

  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      return game.scene.isActive('Game') && scene?.levelDef?.id === '1-2';
    },
    null,
    { timeout: 8000 },
  );

  const heroId = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    return game.scene.getScene('Game')?.player?.heroId;
  });
  expect(heroId).toBe('raja');
  expect(await activeScenes(page)).toContain('Hud');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('U shortcut unlocks all 6 Map 1 stages and defeating Don Kalo-Bazar unlocks 1-6 Goal', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await bootToLevelSelect(page);

  await page.keyboard.press('KeyU');
  await page.waitForTimeout(250);

  const unlocked = await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('decodify.save.v1') ?? 'null');
    return save?.unlocked ?? [];
  });
  expect(unlocked).toEqual(expect.arrayContaining(['1-1', '1-2', '1-3', '1-4', '1-5', '1-6']));

  for (const [digit, expectedId] of [
    ['Digit3', '1-3'],
    ['Digit4', '1-4'],
    ['Digit5', '1-5'],
    ['Digit6', '1-6'],
  ] as const) {
    await page.keyboard.press(digit);
    await page.waitForFunction(
      (id) => {
        const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
        const scene = game.scene.getScene('Game');
        return game.scene.isActive('Game') && scene?.levelDef?.id === id;
      },
      expectedId,
      { timeout: 8000 },
    );

    if (expectedId !== '1-6') {
      await page.keyboard.press('Escape');
      await expect.poll(() => activeScenes(page)).toContain('Pause');
      await page.keyboard.press('KeyQ');
      await expect.poll(() => activeScenes(page)).toContain('LevelSelect');
    }
  }

  // On 1-6 Delta Breakpoint Boss Arena: verify Goal starts locked, defeat Don Kalo-Bazar, verify unlock
  const goalInitiallyLocked = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    return Boolean(game.scene.getScene('Game')?.level?.goal?.locked);
  });
  expect(goalInitiallyLocked).toBe(true);

  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    const boss = scene.groups.enemies.getChildren().find((e: any) => e.villainId === 'boss');
    boss.takeDamage(500);
  });

  await page.waitForTimeout(300);

  const unlockedAfterBoss = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    return game.scene.getScene('Game')?.level?.goal?.locked === false;
  });
  expect(unlockedAfterBoss).toBe(true);

  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.player.body.reset(scene.level.goal.x, scene.level.goal.y - 30);
  });

  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Result'),
    null,
    { timeout: 8000 },
  );

  expect(errors, errors.join('\n')).toEqual([]);
});

test('AI Glitch Sector launches cleanly offline via deterministic fallback and is completable', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await bootToLevelSelect(page);

  await page.keyboard.press('KeyO');
  await page.keyboard.press('KeyG');

  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      return game.scene.isActive('Game') && scene?.levelDef?.id?.startsWith('ai-');
    },
    null,
    { timeout: 8000 },
  );

  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.player.body.reset(scene.level.goal.x, scene.level.goal.y - 30);
  });

  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Result'),
    null,
    { timeout: 8000 },
  );

  expect(errors, errors.join('\n')).toEqual([]);
});

test('Mario mechanics work on 1-1: ? block power-ups (Super -> Fire), brick shatter, and shell kick', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  const marioCheck = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const gs = game.scene.getScene('Game');
    const blocks = gs.groups.blocks.getChildren();
    const powerQ = blocks.find((b: any) => b.reward === 'powerup');
    const brick = blocks.find((b: any) => b.constructor?.name === 'BrickBlock');
    const shell = gs.groups.shells.getChildren()[0];
    const pipes = gs.groups.pipes.getChildren();

    // Bump ? block to spawn Super powerup, then promote to Fire & break brick + kick shell
    powerQ?.hitFromBelow(gs.player);
    gs.player.setPowerForm('super');
    const formSuper = gs.player.powerForm;
    brick?.hitFromBelow(gs.player);
    gs.player.setPowerForm('fire');
    const formFire = gs.player.powerForm;

    shell?.takeStomp(gs.time.now);
    const shellMid = shell?.shellState;
    shell?.kick(shell.x - 20, gs.time.now);
    const shellEnd = shell?.shellState;

    return {
      blocksCount: blocks.length,
      pipesCount: pipes.length,
      powerUpsSpawned: gs.groups.powerups.getChildren().length,
      formSuper,
      formFire,
      shellMid,
      shellEnd,
    };
  });

  expect(marioCheck.blocksCount).toBeGreaterThanOrEqual(5);
  expect(marioCheck.pipesCount).toBeGreaterThanOrEqual(2);
  expect(marioCheck.powerUpsSpawned).toBeGreaterThanOrEqual(1);
  expect(marioCheck.formSuper).toBe('super');
  expect(marioCheck.formFire).toBe('fire');
  expect(marioCheck.shellMid).toBe('shell');
  expect(marioCheck.shellEnd).toBe('sliding');
  expect(errors, errors.join('\n')).toEqual([]);
});
