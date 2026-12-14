import {expect, test, type Page} from '@playwright/test';

const STATE_KEY = 'f2lTrainerState';

async function boot(page: Page, errors: string[], skipOnboarding = true) {
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('./');
  await expect(page.locator('#root[data-f2l-runtime-mounted="true"]')).toBeAttached({timeout: 20_000});
  if (skipOnboarding) {
    const skipBtn = page.getByRole('button', {name: /Skip setup/i});
    if (await skipBtn.isVisible().catch(() => false)) {
      await skipBtn.click();
    }
  }
}

async function openFirstCase(page: Page) {
  await page.getByRole('button', {name: 'Learn', exact: true}).last().click();
  await page.getByText('F2L-1', {exact: true}).first().click();
  await expect(page.locator('.cd-screen')).toBeVisible();
}

test.describe('F2L Flow', () => {
  let errors: string[];
  test.beforeEach(async ({page}) => {
    errors = [];
  });
  test.afterEach(() => expect(errors, 'uncaught page errors').toEqual([]));

  test('starts fresh with no seeded progress and skippable onboarding', async ({page}) => {
    await boot(page, errors, false);
    await expect(page.getByRole('dialog', {name: /Pick your bottom cross color/i})).toBeVisible();
    const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? 'null'), STATE_KEY);
    const learned = Object.values((saved?.learnStatus ?? {}) as Record<string, string>).filter(value => value === 'learned');
    expect(learned).toEqual([]);
    expect(await page.evaluate(() => (window as unknown as {__F2L_SEED_STATE__: unknown}).__F2L_SEED_STATE__)).toBeNull();

    // Complete 3-step onboarding with Yellow cross + 35 daily goal
    await page.getByRole('button', {name: /Yellow/i}).click();
    await page.getByRole('button', {name: 'Continue'}).click();
    await expect(page.getByRole('heading', {name: /Choose a theme/i})).toBeVisible();
    await page.getByRole('button', {name: 'Continue'}).click();
    await expect(page.getByRole('heading', {name: /Set your daily rep goal/i})).toBeVisible();
    await page.getByRole('button', {name: /35.*Focused/i}).click();
    await page.getByRole('button', {name: /Start Training/i}).click();
    await expect(page.getByText('/35 reps')).toBeVisible();
  });

  test('case screen: header, status, player and algorithms', async ({page}) => {
    await boot(page, errors);
    await openFirstCase(page);
    await expect(page.getByRole('heading', {name: 'F2L-1', level: 1})).toBeVisible();
    await expect(page.getByText('of 41')).toBeVisible();
    await expect(page.getByRole('button', {name: 'Previous case'})).toBeDisabled();

    const status = page.getByRole('radiogroup', {name: 'Learning status'});
    await status.getByRole('radio', {name: 'Learning'}).click();
    await expect(status.getByRole('radio', {name: 'Learning'})).toHaveAttribute('aria-checked', 'true');

    const mode = page.getByRole('radiogroup', {name: 'Sequence to play'});
    await expect(mode.getByRole('radio', {name: 'Solve'})).toHaveAttribute('aria-checked', 'true');
    await mode.getByRole('radio', {name: 'Setup'}).click();
    await expect(mode.getByRole('radio', {name: 'Setup'})).toHaveAttribute('aria-checked', 'true');
    await mode.getByRole('radio', {name: 'Solve'}).click();

    await page.getByRole('button', {name: 'Play', exact: true}).click();
    await expect(page.getByRole('button', {name: 'Pause', exact: true})).toBeVisible();
    await expect(page.locator('.cd-meta')).toContainText('/4', {timeout: 10_000});

    const rows = page.locator('.cd-alg');
    await expect(rows).toHaveCount(2);
    const second = rows.nth(1);
    const secondAlg = (await second.locator('.cd-alg-text').textContent())!.trim();
    await page.getByRole('button', {name: `Play ${secondAlg} on the cube`}).click();
    await expect(page.locator('.cd-moves')).toContainText(secondAlg.split(' ')[0]);

    await page.getByRole('radio', {name: `Make ${secondAlg} your preferred algorithm`}).click();
    await expect(second).toHaveClass(/is-active/);
    await expect(page.getByRole('button', {name: 'Restore originals'})).toBeVisible();

    await page.getByRole('button', {name: 'Next case'}).click();
    await expect(page.getByRole('heading', {name: 'F2L-2', level: 1})).toBeVisible();
    await expect(page.getByRole('button', {name: 'Previous case'})).toBeEnabled();
  });

  test('case, Notation Guide and Practice share one cube box size', async ({page}) => {
    await boot(page, errors);
    const stageSize = async () => {
      await page.waitForTimeout(700);
      const box = (await page.locator('.t-stage').first().boundingBox())!;
      return [Math.round(box.width / 4), Math.round(box.height)];
    };
    await openFirstCase(page);
    const caseSize = await stageSize();
    await page.getByRole('button', {name: 'Back to case library'}).click();
    await page.getByRole('tab', {name: 'Notation Guide'}).click();
    await expect.poll(stageSize).toEqual(caseSize);
    await page.getByRole('button', {name: 'Practice', exact: true}).last().click();
    await page.getByText('Smart Drill').first().click();
    await expect.poll(stageSize).toEqual(caseSize);
  });

  test('custom algorithms validate notation', async ({page}) => {
    await boot(page, errors);
    await openFirstCase(page);
    await page.getByRole('button', {name: 'Add custom algorithm'}).click();
    const input = page.getByLabel('Custom algorithm');
    await input.fill('Q W E');
    await page.getByRole('button', {name: 'Add', exact: true}).click();
    await expect(page.locator('.cd-error')).toBeVisible();
    await input.fill("y U' L' U L");
    await page.getByRole('button', {name: 'Add', exact: true}).click();
    await expect(page.locator('.cd-alg')).toHaveCount(3);
    await expect(page.getByRole('button', {name: 'Delete custom algorithm'})).toBeVisible();
  });

  test('metronome scramble and tempo', async ({page}) => {
    await boot(page, errors);
    await page.getByRole('button', {name: 'Metronome', exact: true}).last().click();
    await page.getByRole('button', {name: 'Generate new scramble'}).click();
    const scramble = (await page.getByLabel('Current 3 by 3 scramble').textContent())!.trim().split(/\s+/);
    expect(scramble).toHaveLength(20);
    for (const [index, move] of scramble.entries()) {
      expect(move).toMatch(/^[URFDLB](2|')?$/);
      if (index > 0) expect(move[0]).not.toBe(scramble[index - 1][0]);
    }
    const bpm = page.getByLabel('Metronome tempo in BPM (1 to 999)');
    await bpm.fill('90');
    await bpm.blur();
    await expect(page.getByText('1.50 TPS')).toBeVisible();
    await page.getByRole('button', {name: 'Increase tempo by 5 BPM'}).click();
    await expect(bpm).toHaveValue('95');
  });

  test('keyboard shortcuts cheat sheet, Progress PNG share modal, and Settings About/Backup', async ({page}) => {
    await boot(page, errors);

    await page.keyboard.press('?');
    await expect(page.getByRole('dialog', {name: /Keyboard Shortcuts/i})).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', {name: /Keyboard Shortcuts/i})).toBeHidden();

    await page.getByRole('button', {name: 'Progress', exact: true}).last().click();
    await page.getByRole('button', {name: /Share Card/i}).click();
    await expect(page.getByRole('dialog', {name: /Share Progress Card/i})).toBeVisible();
    await expect(page.getByRole('button', {name: /Download PNG/i})).toBeVisible();
    await page.getByRole('button', {name: 'Close share preview'}).click();

    await page.getByRole('button', {name: 'Settings'}).click();
    await expect(page.getByText('Backup & Restore')).toBeVisible();
    await expect(page.getByText('v1.0.0').first()).toBeVisible();
    await expect(page.getByRole('link', {name: /Send Feedback on GitHub/i})).toHaveAttribute(
      'href',
      'https://github.com/Soloveterann/Flow/issues',
    );
  });

  test('Strict Blind mode with Solution Lock and Recognition Flashcard Quiz', async ({page}) => {
    await boot(page, errors);
    await page.getByRole('button', {name: 'Practice', exact: true}).last().click();

    await page.getByRole('button', {name: /Strict Blind:/i}).click();
    await page.getByRole('button', {name: /Solution Lock:/i}).click();
    await page.getByText('Smart Drill').first().click();

    await expect(page.getByText('Blind recognition active — setup notation hidden')).toBeVisible();
    const lockedBtn = page.getByRole('button', {name: /Solution locked/i});
    await expect(lockedBtn).toBeDisabled();
    await page.getByRole('button', {name: /Pause \/ Exit/i}).click();
    await page.getByRole('button', {name: /End Session/i}).click();

    await page.getByRole('button', {name: /Recognition Quiz/i}).click();
    await page.getByRole('button', {name: /Start Recognition Quiz/i}).click();
    await expect(page.getByRole('heading', {name: 'Recognition Quiz', level: 1})).toBeVisible();

    const firstChoice = page.getByLabel('Case choices').getByRole('button').first();
    await firstChoice.click();
    await expect(page.getByRole('button', {name: /Next Card/i})).toBeVisible();
    await page.getByRole('button', {name: /Finish Round/i}).click();
    await expect(page.getByRole('heading', {name: 'Recognition Complete', level: 1})).toBeVisible();
    await expect(page.getByText('Round PB')).toBeVisible();

    await page.getByRole('button', {name: 'Progress', exact: true}).last().click();
    await expect(page.getByText('Recognition flashcard speed')).toBeVisible();
    await expect(page.getByText('Recognition PB')).toBeVisible();
  });
});
