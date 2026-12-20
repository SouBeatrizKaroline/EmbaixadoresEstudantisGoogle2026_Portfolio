const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');

async function check() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const width of [390, 1366]) {
      const page = await browser.newPage({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
      page.setDefaultTimeout(10000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route(/^https:\/\//, route => route.abort());
      await page.goto(pathToFileURL(resolve('index.html')).href);
      if (width < 860) {
        await page.click('#menu-toggle');
        await page.waitForSelector('#nav-links.open');
        await page.keyboard.press('Escape');
        assert.equal(await page.getAttribute('#menu-toggle', 'aria-expanded'), 'false');
        assert.equal(await page.evaluate(() => document.activeElement.id), 'menu-toggle');
      }
      for (const category of ['ai', 'hackathons', 'sustentabilidade', 'all']) {
        const filter = page.locator('[data-filter="' + category + '"]');
        await filter.click();
        assert.equal(await filter.getAttribute('aria-pressed'), 'true');
        const visible = page.locator('.proj-card:visible');
        const expected = category === 'all' ? '.proj-card' : '[data-category="' + category + '"]';
        assert.ok(await visible.count() > 0);
        assert.equal(await visible.count(), await page.locator(expected).count());
      }
      await page.click('#back-to-top');
      assert.ok(await page.locator('.brand').evaluate(el => el === document.activeElement));
      assert.deepEqual(errors, []);
      console.log('OK', width);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

check().catch(error => { console.error(error); process.exitCode = 1; });
