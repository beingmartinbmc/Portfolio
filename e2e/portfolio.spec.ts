import { expect, test } from '@playwright/test';
import { TRAVEL_STAMPS } from '../src/app/profile/travel/travel.data';

test('renders the portfolio immediately with optimized hero media @smoke', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/Ankit Sharma/);
  await expect(page.locator('app-loader')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Ankit Sharma');

  const portrait = page.getByAltText('Ankit Sharma');
  await expect(portrait).toBeVisible();
  await expect(portrait).toHaveAttribute('src', /ankit-desk\.webp$/);
  await expect(portrait).toHaveAttribute('srcset', /650w, .*1060w/);
  await expect(page.locator('app-avatar-3d, app-ai-quiz-game, app-code-world')).toHaveCount(0);
  await expect.poll(() => portrait.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
});

test('starts in play mode and remembers the keyboard toggle', async ({ page }) => {
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Play mode' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveClass(/play-mode/);
  await expect(page.locator('app-mini-map')).toHaveCount(1);
  await expect(page.locator('.world-map')).toBeVisible();
  await expect(page.locator('.quest-status').first()).toBeVisible();
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('app-mini-map, .world-map')).toHaveCount(0);
  await expect(page.locator('.quest-status').first()).toBeHidden();
  await page.reload();
  await expect(page.locator('html')).not.toHaveClass(/play-mode/);
  await page.getByRole('button', { name: /Games24x7/ }).click();
  await expect(page.locator('.role-tabs button')).toHaveCount(2);
});

test('turns pixel tips into extra lives and plays a local course without the AI gateway', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/api/v1/openai-proxy', route => route.fulfill({ json: { choices: [] } }));
  await page.goto('/');
  await page.getByRole('button', {name: 'Toss $1'}).click();
  await page.locator('.wallet').click();
  await page.getByRole('button', {name: /Start run/}).click();
  await expect(page.locator('.lives')).toHaveAttribute('aria-label', '4 lives');
  await expect(page.getByRole('application', {name: /Lantern Run/})).toBeFocused();
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('Space');
  await expect(page.locator('.coins')).not.toHaveText('0');
  await page.keyboard.up('Space');
  await page.keyboard.up('ArrowRight');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', {name: 'Paused'})).toBeVisible();
  await page.getByRole('button', {name: 'Quit run'}).click();
  await expect(page.getByRole('heading', {name: 'Lantern Run'})).toBeVisible();
});

test('explores projects, skills and Code world', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('link', { name: 'View projects' }).click();
  const project = page.locator('.quest-card').first();
  await project.locator('summary').click();
  await expect(project.getByRole('link')).toHaveAttribute('href', 'https://www.salesforce.com/');
  const pocketOrbit = page.getByRole('link', { name: /Pocket Orbit/i });
  await expect(pocketOrbit).toHaveCount(2);
  for (const link of await pocketOrbit.all()) {
    await expect(link).toHaveAttribute('href', 'https://beingmartinbmc.github.io/pocket-orbit');
  }
  await page.getByRole('button', { name: 'Maven Central' }).click();
  await expect(page.locator('.powerup-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Databases' }).click();
  await expect(page.locator('.skill-name').filter({ hasText: 'MySQL' })).toBeVisible();
  await page.getByRole('button', { name: 'Architecture route' }).click();
  await expect(page.locator('.arch-map')).toBeVisible();
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('button', { name: 'Code world' }).click();
  await expect(page.locator('.code-world')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.code-world')).toHaveCount(0);
});

test('exposes semantic navigation and SEO discovery files', async ({ page, request }) => {
  await page.goto('/');

  await expect(page.locator('.skip-link')).toHaveAttribute('href', '#main-content');
  await expect(page.locator('.nav-link').first()).toHaveAttribute('href', '#about');

  const robots = await request.get('/robots.txt');
  expect(robots.ok()).toBeTruthy();
  expect(await robots.text()).toContain('/Portfolio/sitemap.xml');

  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBeTruthy();
  expect(await sitemap.text()).toContain('beingmartinbmc.github.io/Portfolio/');
});

test.describe('mobile and accessibility preferences', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('touch sound control shares the game preference and survives reload @smoke', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/api/v1/openai-proxy', route => route.fulfill({ json: { choices: [] } }));
    await page.goto('/');
    const sound = page.getByRole('button', { name: 'Sound effects', exact: true });
    await expect(sound).toHaveAttribute('aria-pressed', 'false');
    await sound.tap();
    await expect(sound).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await expect(sound).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', {name: 'Toss $1'}).tap();
    await page.locator('.wallet').tap();
    await page.getByRole('button', { name: /Start run/ }).tap();
    const gameSound = page.getByRole('button', { name: 'Game sound' });
    await expect(gameSound).toHaveAttribute('aria-pressed', 'true');
    await gameSound.tap();
    await expect(sound).toHaveAttribute('aria-pressed', 'false');
  });

  test('opens mobile navigation and honors reduced motion', async ({ page }) => {
    // `test.use({ reducedMotion })` is not applied by the installed Playwright, so emulate explicitly.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    const menuButton = page.getByRole('button', { name: 'Toggle navigation menu' });
    await menuButton.click();
    await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.nav-links')).toHaveClass(/active/);

    // The global rule must collapse EVERY animated element, not just one component's local override.
    const longAnimations = await page.evaluate(() =>
      Array.from(document.querySelectorAll('*'))
        .map(element => ({
          selector: element.tagName.toLowerCase() + '.' + element.className.toString().split(/\s+/)[0],
          name: getComputedStyle(element).animationName,
          duration: Number.parseFloat(getComputedStyle(element).animationDuration),
        }))
        .filter(entry => entry.name !== 'none' && entry.duration > 0.001),
    );
    expect(longAnimations).toEqual([]);
  });
});

test('pauses decorative animation while the tab is backgrounded', async ({ page }) => {
  await page.goto('/');

  // The sprite animates forever, so never wait for it to be "stable" — read computed style directly.
  const playState = () =>
    page.evaluate(() => getComputedStyle(document.querySelector('.footer-mario')!).animationPlayState);

  await expect.poll(playState).toBe('running');

  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(playState).toBe('paused');
});

test('the travel plane arcs between pins and can change course mid-flight', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#travel');
  const travel = page.locator('#travel');
  const plane = travel.locator('.plane');
  await travel.getByRole('button', { name: 'Visit China' }).click();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await travel.getByRole('button', { name: 'Next stop' }).click();
  await expect(plane).toHaveClass(/flying/);
  const {start, middle, end} = await plane.evaluate(el => {
    const flight = el.getAnimations()[0]!;
    flight.pause();
    const duration = Number(flight.effect!.getTiming().duration);
    const position = (progress: number) => {
      flight.currentTime = duration * progress;
      const rect = el.getBoundingClientRect();
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    };
    return { start: position(0), end: position(1), middle: position(.5) };
  });
  expect(middle.x).toBeCloseTo((start.x + end.x) / 2, 0);
  expect(middle.y).toBeLessThan((start.y + end.y) / 2 - 10);
  await travel.getByRole('button', { name: 'Visit India' }).click();
  await expect(plane).toHaveClass(/westbound/);
  await expect(plane).not.toHaveClass(/flying/);
  const pin = await travel.getByRole('button', { name: 'Visit India' }).boundingBox();
  const parked = await plane.boundingBox();
  expect(parked!.x + parked!.width / 2).toBeCloseTo(pin!.x + pin!.width / 2, 0);
  expect(parked!.y + parked!.height).toBeLessThan(pin!.y);
});

test('travel opens each postcard and awards the journal achievement', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('app-travel')).toHaveCount(0);
  await page.getByRole('link', { name: 'Travel', exact: true }).click();
  const travel = page.locator('#travel');
  const names = new Intl.DisplayNames(['en'], { type: 'region' });
  const countries = TRAVEL_STAMPS.map(stamp => names.of(stamp.code)!);
  expect(new Set(countries).size).toBe(countries.length);
  await expect(travel.locator('.passport button')).toHaveCount(countries.length);
  const postcard = travel.locator('.postcard');
  const tiles = ['0% 0%', '50% 0%', '100% 0%', '0% 50%', '50% 50%', '100% 50%', '0% 100%', '50% 100%', '100% 100%'];
  for (const [i, {art}] of TRAVEL_STAMPS.entries()) {
    const name = countries[i]!;
    await expect(travel.locator('h3')).toContainText(name);
    await expect(travel.getByRole('button', { name: 'Visit ' + name })).toHaveAttribute('aria-pressed', 'true');
    if (art === undefined) {
      await expect(postcard).toHaveCSS('background-image', /valley/);
    } else {
      await expect.poll(() => postcard.evaluate(el => getComputedStyle(el, '::before').backgroundPosition)).toBe(tiles[art]);
    }
    if (i < countries.length - 1) await travel.getByRole('button', { name: 'Next stop' }).click();
  }
  await expect(page.getByText('Globetrotter', { exact: true })).toBeVisible();
  await travel.getByRole('button', { name: 'Start again' }).click();
  await expect(travel.locator('h3')).toContainText(countries[0]!);
  await travel.getByRole('button', { name: 'Previous stamp' }).click();
  await expect(travel.locator('h3')).toContainText(countries[countries.length - 1]!);
  await travel.getByRole('button', { name: 'World view' }).click();
  await travel.locator('.passport').getByRole('button', { name: 'Japan' }).click();
  await expect(travel.locator('h3')).toContainText('Japan');
  await travel.getByRole('button', { name: 'Region view' }).click();
  await expect(travel.getByRole('button', { name: 'Visit Indonesia' })).toBeVisible();
  await travel.getByRole('button', { name: 'Visit Singapore' }).click();
  await expect(travel.locator('h3')).toContainText('Singapore');
  await expect(travel.locator('.plane')).not.toHaveClass(/flying/);
});

test('mobile menu and career map fit the narrowest layout', async ({ page }) => {
  await page.setViewportSize({width: 320, height: 700});
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const menu = page.getByRole('button', { name: 'Toggle navigation menu' });
  await menu.click();
  await page.getByRole('link', {name: 'Experience', exact: true}).click();
  await expect(page.locator('.world-map')).toBeInViewport();
  expect(await page.locator('.world-map').evaluate(el => el.scrollWidth <= el.clientWidth)).toBeTruthy();
  await page.getByRole('button', {name: 'View experience at Games24x7'}).click();
  await expect(page.locator('.role-tabs button')).toHaveCount(2);
  await menu.click();
  await page.getByRole('link', {name: 'Travel', exact: true}).click();
  await expect(page.locator('#travel .map')).toBeInViewport();
  await page.getByRole('button', {name: 'Visit Vietnam'}).click();
  await expect(page.locator('#travel h3')).toContainText('Vietnam');
});
