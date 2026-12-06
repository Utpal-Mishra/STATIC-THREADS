// Browser regression checks for the mobile-only dock. CI supplies Playwright;
// it is a QA dependency, not part of the application bundle.
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '../out');
const screenshots = '/tmp/mobile-dock-qa';
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\/STATIC-THREADS(?=\/|$)/, '') || '/';
  let file = path.resolve(root, `.${pathname}`);
  if (!file.startsWith(root + path.sep) && file !== root) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) { res.writeHead(404).end(); return; }
  res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});

async function until(check, message) {
  for (let attempt = 0; attempt < 50; attempt++) {
    if (await check()) return;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(message);
}

(async () => {
  fs.mkdirSync(screenshots, { recursive: true });
  await new Promise(resolve => server.listen(4174, '127.0.0.1', resolve));
  const runnerChrome = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable'].find(file => fs.existsSync(file));
  const browser = await chromium.launch({ headless: true, ...(runnerChrome ? { executablePath: runnerChrome } : {}) });
  let page;
  let closetPage;
  try {
    page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(process.env.TEST_BASE_URL || 'http://127.0.0.1:4174/STATIC-THREADS/', { waitUntil: 'load' });
    assert.equal(await page.title(), 'Static Threads');
    await page.getByRole('heading', { level: 1 }).waitFor();
    assert.ok(!/Application error|Internal Server Error/.test(await page.locator('body').innerText()));
    const dock = page.getByRole('navigation', { name: 'Mobile navigation', exact: true });
    await dock.waitFor({ state: 'visible' });
    assert.equal(await page.getByRole('navigation', { name: 'Primary navigation', exact: true }).isVisible(), false);
    assert.equal(await page.locator('.mobile-account-link').count(), 0);
    assert.equal(await page.locator('dialog').count(), 0);
    assert.deepEqual(await dock.getByRole('link').allTextContents(), ['Style', 'Decide', 'Wardrobe', 'Similar', 'Radar', 'Account']);
    assert.equal(await dock.getByRole('button').count(), 0);
    for (const width of [320, 360, 390, 430, 680]) {
      await page.setViewportSize({ width, height: 844 });
      const box = await dock.boundingBox();
      assert.ok(box.x >= 6 && box.x + box.width <= width - 6, `Dock overflows ${width}px`);
      for (const target of await dock.getByRole('link').all()) {
        const hit = await target.boundingBox();
        assert.ok(hit.width >= 44 && hit.height >= 44, `Tap target too small at ${width}px: ${JSON.stringify(hit)}`);
        const label = await target.locator('span').evaluate(e => ({ fits: e.scrollWidth <= e.clientWidth, text: e.textContent, content: e.scrollWidth, available: e.clientWidth }));
        assert.ok(label.fits, `Label clipped at ${width}px: ${JSON.stringify(label)}`);
      }
      if (width === 320) await page.screenshot({ path: `${screenshots}/mobile-dock-320.png` });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('link', { name: 'Static Threads home' }).click();
    await until(() => page.locator('#top').evaluate(e => e.getBoundingClientRect().top >= 85), 'Home anchor obscured by header');
    await page.screenshot({ path: `${screenshots}/mobile-dock.png` });
    for (const [label, id] of [['Style', 'style-studio'], ['Decide', 'decision-lab'], ['Wardrobe', 'wardrobe'], ['Similar', 'shop-similar'], ['Radar', 'sale-radar']]) {
      await dock.getByRole('link', { name: label, exact: true }).click();
      await until(() => dock.getByRole('link', { name: label, exact: true }).getAttribute('aria-current').then(x => x === 'location'), `${label} active state incorrect`);
      await until(() => page.locator(`#${id}`).evaluate(e => Math.abs(e.getBoundingClientRect().top - 92) < 20), `${label} anchor obscured`);
      assert.equal(await page.locator('body').evaluate(e => e.style.overflow === 'hidden'), false);
    }
    await dock.getByRole('link', { name: 'Decide', exact: true }).click();
    const decide = page.locator('#decision-lab');
    const occasion = decide.getByLabel('Occasion');
    const anchor = decide.getByLabel('Build around');
    await decide.getByRole('region', { name: /City Minimal.*mannequin views/ }).waitFor();
    for (const [label, look] of [
      ['Office', 'City Minimal'], ['Weekend', 'Weekend Ease'], ['Dinner', 'City Minimal'],
      ['Travel', 'Weekend Ease'], ['Date', 'City Minimal'], ['Casual', 'Weekend Ease']
    ]) {
      await occasion.selectOption(label);
      const gallery = decide.getByRole('region', { name: new RegExp(look + '.*mannequin views') });
      await gallery.getByRole('img', { name: /Front$/ }).waitFor();
      assert.equal(await gallery.getByRole('button', { name: /Show .* mannequin view/ }).count(), 5);
    }
    await occasion.selectOption('Weekend');
    await decide.getByLabel('Build around').selectOption({ label: 'White Tee' });
    const layered = decide.getByRole('region', { name: /Layered Neutral.*mannequin views/ });
    await layered.getByRole('img', { name: /Front$/ }).waitFor();
    await layered.getByRole('button', { name: 'Show side mannequin view' }).click();
    await layered.getByRole('img', { name: /Side$/ }).waitFor();
    await layered.getByRole('button', { name: 'Show complete image board' }).click();
    const board = layered.getByRole('img', { name: /complete five-view board/ });
    await until(() => board.evaluate(img => img.complete && img.naturalWidth > 0), 'Weekend mannequin board failed to load');
    assert.match(await board.getAttribute('src'), /layered-neutral-beige-black\.webp$/);
    assert.equal(await decide.locator('.decision-outfit-list').getByText('Adidas Handball Spezial', { exact: true }).count(), 1);
    await decide.getByLabel('Build around').selectOption({ label: 'Cream Pocket Tee' });
    const utility = decide.getByRole('region', { name: /Utility Travel.*mannequin views/ });
    await utility.getByRole('img', { name: /Front$/ }).waitFor();
    // Every recommended combination, including ones without a dedicated board, is shown on a mannequin.
    await decide.getByLabel('Build around').selectOption({ label: 'Taupe Tee' });
    await decide.getByRole('region', { name: /Dark Earth City.*mannequin views/ }).getByRole('img', { name: /Front$/ }).waitFor();
    await occasion.selectOption('Office');
    await decide.getByRole('region', { name: /Dark Earth City.*mannequin views/ }).getByRole('img', { name: /Front$/ }).waitFor();
    assert.equal(await decide.getByText('A mannequin preview isn’t available for this outfit yet.', { exact: true }).count(), 0);
    await anchor.selectOption('none');
    for (const [label, looks] of [
      ['Weekend', ['Weekend Ease', 'Layered Neutral', 'Utility Travel', 'Green Grey Tonal']],
      ['Dinner', ['City Minimal', 'Layered Neutral', 'Dark Earth City']]
    ]) {
      await occasion.selectOption(label);
      const combinations = decide.locator('.decision-combinations > button');
      assert.deepEqual(await combinations.locator('strong').allTextContents(), looks);
      assert.equal(await combinations.locator(':scope > svg').count(), looks.length);
      await combinations.nth(looks.length - 1).click();
      await decide.getByRole('region', { name: new RegExp(looks[looks.length - 1] + '.*mannequin views') }).getByRole('img', { name: /Front$/ }).waitFor();
    }
    await occasion.selectOption('Office');
    await anchor.selectOption({ label: 'Black Tee' });
    await decide.getByRole('region', { name: /City Minimal.*mannequin views/ }).getByRole('img', { name: /Front$/ }).waitFor();
    // Scroll without using a dock link to check the live section indicator.
    await page.locator('#decision-lab').evaluate(e => e.scrollIntoView({ block: 'start' }));
    await until(() => dock.getByRole('link', { name: 'Decide', exact: true }).getAttribute('aria-current').then(x => x === 'location'), 'Scroll-based active state failed');
    await dock.getByRole('link', { name: 'Account', exact: true }).click();
    await page.waitForURL(/\/account\/?$/);
    await until(() => dock.getByRole('link', { name: 'Account', exact: true }).getAttribute('aria-current').then(x => x === 'page'), 'Account not highlighted');
    await page.getByRole('heading', { name: 'Your wardrobe should belong to you.', exact: true }).waitFor();
    assert.equal(await dock.getByRole('link').count(), 6);
    await page.screenshot({ path: `${screenshots}/mobile-account.png` });
    await dock.getByRole('link', { name: 'Wardrobe', exact: true }).click();
    await page.waitForURL(/#wardrobe$/);
    await until(() => dock.getByRole('link', { name: 'Wardrobe', exact: true }).getAttribute('aria-current').then(x => x === 'location'), 'Return from Account failed');
    await page.getByRole('link', { name: 'Static Threads home' }).click();
    await page.setViewportSize({ width: 1280, height: 900 });
    assert.equal(await dock.isVisible(), false);
    const desktop = page.getByRole('navigation', { name: 'Primary navigation', exact: true });
    await desktop.waitFor({ state: 'visible' });
    assert.deepEqual(await desktop.getByRole('link').allTextContents(), ['Style', 'Decide', 'Wardrobe', 'Similar', 'Radar', 'Account']);
    assert.equal(await desktop.locator('svg[aria-hidden="true"]').count(), 6);
    for (const width of [681, 768, 920, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const layout = await desktop.evaluate(nav => {
        const header = nav.closest('.site-header').getBoundingClientRect();
        const logo = nav.closest('.site-header').querySelector('.wordmark').getBoundingClientRect();
        const bounds = nav.getBoundingClientRect();
        return { fits: bounds.right <= header.right - 8 && bounds.left >= logo.right + 4, width: innerWidth, headerRight: header.right, logoRight: logo.right, navLeft: bounds.left, navRight: bounds.right };
      });
      assert.ok(layout.fits, `Desktop navigation overlaps or overflows: ${JSON.stringify(layout)}`);
      for (const link of await desktop.getByRole('link').all()) {
        const boxes = await link.evaluate(e => {
          const icon = e.querySelector('svg').getBoundingClientRect();
          const text = e.querySelector('span').getBoundingClientRect();
          return { correctOrder: icon.width >= 16 && icon.right <= text.left + 1, fits: e.scrollWidth <= e.clientWidth };
        });
        assert.ok(boxes.correctOrder && boxes.fits, `Desktop icon/label clipped at ${width}px`);
      }
      if (width === 681) await page.screenshot({ path: `${screenshots}/desktop-header-681.png` });
    }
    await page.screenshot({ path: `${screenshots}/desktop-header.png` });
    // Hover must run in a desktop context: changing a touch viewport alone
    // retains mobile input semantics and suppresses genuine hover.
    closetPage = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    closetPage.on('pageerror', error => errors.push(error.message));
    await closetPage.goto(process.env.TEST_BASE_URL || 'http://127.0.0.1:4174/STATIC-THREADS/', { waitUntil: 'load' });
    const garments = closetPage.locator('.closet-garment');
    const preview = closetPage.locator('#closet-preview');
    assert.equal(await garments.count(), 26);
    await until(() => garments.locator('img').evaluateAll(images => images.every(i => i.complete && i.naturalWidth === 1254)), 'Closet images did not load');
    assert.equal(await closetPage.locator('.catalog-source-badge').count(), 0);
    assert.equal(await garments.locator('img').evaluateAll(images => new Set(images.map(i => i.src)).size), 26);
    await garments.nth(3).hover();
    await until(() => preview.getByRole('heading', { name: 'White Navy Raglan', exact: true }).isVisible(), 'Hover did not update preview');
    await closetPage.mouse.move(0, 0);
    assert.equal(await garments.nth(3).getAttribute('aria-pressed'), 'true');
    await garments.nth(5).focus();
    await until(() => preview.getByRole('heading', { name: 'Green Tee', exact: true }).isVisible(), 'Focus did not update preview');
    await closetPage.getByRole('button', { name: 'Next garment', exact: true }).click();
    await until(() => preview.getByRole('heading', { name: 'Lilac Pocket Tee', exact: true }).isVisible(), 'Arrow did not update preview');
    await closetPage.locator('.closet-stage').scrollIntoViewIfNeeded();
    await closetPage.screenshot({ path: `${screenshots}/closet-desktop.png` });
    // Regression: native 1254px product images must fit compact square cards.
    for (const width of [320, 390, 680, 1280]) {
      await closetPage.setViewportSize({ width, height: 900 });
      const images = await closetPage.locator('.item-image').evaluateAll(elements => elements.map(image => {
        const frame = image.parentElement.getBoundingClientRect();
        const box = image.getBoundingClientRect();
        return { alt: image.alt, width: box.width, height: box.height, frameWidth: frame.width, frameHeight: frame.height, fits: box.left >= frame.left - 1 && box.right <= frame.right + 1 && box.top >= frame.top - 1 && box.bottom <= frame.bottom + 1, fit: getComputedStyle(image).objectFit, loaded: image.complete && image.naturalWidth > 0 };
      }));
      assert.equal(images.length, 26);
      for (const image of images) {
        assert.ok(image.loaded && image.fits, `Product image overflow at ${width}px: ${JSON.stringify(image)}`);
        assert.ok(Math.abs(image.frameHeight - image.frameWidth) < 2, `Non-square image frame at ${width}px: ${JSON.stringify(image)}`);
        assert.ok(Math.abs(image.height - image.frameHeight) < 2 && image.height < 400, `Oversized product image at ${width}px: ${JSON.stringify(image)}`);
        assert.equal(image.fit, 'contain');
      }
      assert.equal(await closetPage.locator('.wardrobe-group').count(), 6);
      if (width === 390 || width === 1280) {
        await closetPage.locator('.wardrobe-group').first().scrollIntoViewIfNeeded();
        await closetPage.screenshot({ path: `${screenshots}/catalog-${width}.png` });
      }
    }
    await closetPage.getByRole('textbox', { name: 'Search wardrobe', exact: true }).fill('jeans');
    assert.equal(await closetPage.locator('.item-card').count(), 2);
    await closetPage.getByRole('textbox', { name: 'Search wardrobe', exact: true }).fill('');
    assert.equal(await closetPage.locator('.item-card').count(), 26);
    await closetPage.close();
    const mobileGarments = page.locator('.closet-garment');
    const mobilePreview = page.locator('#closet-preview');
    await page.setViewportSize({ width: 390, height: 844 });
    await mobileGarments.first().tap();
    assert.equal(await mobileGarments.first().getAttribute('aria-pressed'), 'true');
    await page.getByRole('button', { name: 'Previous garment', exact: true }).tap();
    await until(() => mobilePreview.getByRole('heading', { name: 'Navy Mesh Cap', exact: true }).isVisible(), 'Mobile wrap-around failed');
    await mobilePreview.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${screenshots}/closet-mobile.png` });
    for (const width of [320, 390, 680, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      assert.ok(await mobilePreview.evaluate(e => e.scrollWidth <= e.clientWidth), `Closet preview clipped at ${width}px`);
      assert.equal(await mobilePreview.locator('img').evaluate(e => e.complete && e.naturalWidth > 0), true);
    }
    await page.setViewportSize({ width: 681, height: 900 });
    assert.equal(await dock.isVisible(), false);
    assert.deepEqual(errors, []);
    console.log('PASS: all 26 catalogue cards fit square frames at 320/390/680/1280px; search filtering; closet desktop hover/focus, mobile tap, wrap-around, responsive preview, all 26 items; six direct links at 320/360/390/430/680px, 44px tap targets, unclipped labels, all five anchors, scroll-based active state, Account navigation/return and desktop 681/1280px. No app errors.');
  } catch (error) {
    if (closetPage && !closetPage.isClosed()) {
      console.error('Closet state:', await closetPage.locator('.closet-garment[aria-pressed=true]').getAttribute('aria-label'));
      await closetPage.screenshot({ path: `${screenshots}/closet-failure.png` });
    }
    if (page) {
      console.error('Failure state:', await page.evaluate(() => ({ width: innerWidth, css: Array.from(document.styleSheets).map(s => s.href), scroll: scrollY })));
      await page.screenshot({ path: `${screenshots}/failure.png` });
    }
    throw error;
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
