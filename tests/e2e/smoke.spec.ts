import { expect, test, type Page } from '@playwright/test';

/**
 * End-to-end tests proving boot, movement/dash/double-jump/pause/mute,
 * U judge unlock shortcut, boss arena, AI Glitch Sector offline fallback,
 * and level completion progression all run with zero console/page errors.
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
}

test('boots, starts 1-1, survives movement, double-jump, dash, pause, and mute', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(250);
  await page.keyboard.press('Space');
  await page.waitForTimeout(160);
  await page.keyboard.press('Space'); // double jump
  await page.keyboard.press('KeyX'); // dash
  await page.waitForTimeout(250);
  await page.keyboard.up('ArrowRight');

  await page.keyboard.press('KeyM'); // mute toggle
  await page.keyboard.press('KeyH'); // AI / fallback tactical hint
  await page.keyboard.press('Escape'); // pause
  await expect.poll(() => activeScenes(page)).toContain('Pause');
  await page.keyboard.press('Escape'); // resume
  await expect.poll(() => activeScenes(page)).not.toContain('Pause');

  expect(errors, errors.join('\n')).toEqual([]);
});

test('completing 1-1 unlocks 1-2 and Enter starts the next level', async ({ page }) => {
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

  expect(await activeScenes(page)).toContain('Hud');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('U judge shortcut unlocks all 6 stages including 2-3 Kernel Warden Boss Arena', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await bootToLevelSelect(page);

  await page.keyboard.press('KeyU');
  await page.waitForTimeout(300);

  const unlocked = await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('decodify.save.v1') ?? 'null');
    return save?.unlocked ?? [];
  });
  expect(unlocked).toEqual(expect.arrayContaining(['1-1', '1-2', '1-3', '2-1', '2-2', '2-3']));

  // Quick-play level 6 (2-3 Boss Arena)
  await page.keyboard.press('Digit6');
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      return game.scene.isActive('Game') && scene?.levelDef?.id === '2-3';
    },
    null,
    { timeout: 8000 },
  );

  const bossExists = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    return scene.groups.enemies.getChildren().some((e: any) => e.maxHp === 6);
  });
  expect(bossExists).toBe(true);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('AI Glitch Sector launches cleanly offline via deterministic fallback and is completable', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await bootToLevelSelect(page);

  // Enable offline simulation (KeyO) and press G to generate & play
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

  // Move to generated goal and verify completion works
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

test('all 6 stages boot cleanly and defeating Kernel Warden unlocks final Goal in 2-3', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await bootToLevelSelect(page);
  await page.keyboard.press('KeyU');
  await page.waitForTimeout(250);

  for (const [digit, expectedId] of [
    ['Digit3', '1-3'],
    ['Digit4', '2-1'],
    ['Digit5', '2-2'],
    ['Digit6', '2-3'],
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

    if (expectedId !== '2-3') {
      await page.keyboard.press('Escape');
      await expect.poll(() => activeScenes(page)).toContain('Pause');
      await page.keyboard.press('KeyQ');
      await expect.poll(() => activeScenes(page)).toContain('LevelSelect');
    }
  }

  // On 2-3 Boss Arena: verify Goal starts locked, defeat boss across 6 hits, verify Goal unlocks and completes!
  const goalInitiallyLocked = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    return Boolean(scene.level.goal?.locked);
  });
  expect(goalInitiallyLocked).toBe(true);

  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    const boss = scene.groups.enemies.getChildren().find((e: any) => e.maxHp === 6);
    for (let i = 0; i < 6; i++) {
      boss.takeStomp(i * 1500 + 5000);
    }
  });

  await page.waitForTimeout(350);

  const unlockedAfterBoss = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    return scene.level.goal?.locked === false;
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
