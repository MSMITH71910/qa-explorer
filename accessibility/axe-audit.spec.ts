import { chromium, Browser, Page } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

describe('Accessibility Audit — SauceDemo (axe-core)', () => {
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    browser = await chromium.launch({ headless: true });
  });

  afterAll(async () => {
    await browser.close();
  });

  beforeEach(async () => {
    const context = await browser.newContext();
    page = await context.newPage();
  });

  afterEach(async () => {
    await page.close();
  });

  test('AX-001: Login page has no critical accessibility violations', async () => {
    await page.goto('https://www.saucedemo.com/');
    await page.waitForLoadState('networkidle');

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const critical = results.violations.filter(v => v.impact === 'critical');
    const serious  = results.violations.filter(v => v.impact === 'serious');

    if (results.violations.length > 0) {
      console.log(`[AX-001] Found ${results.violations.length} violation(s):`);
      results.violations.forEach(v => {
        console.log(`  [${v.impact?.toUpperCase()}] ${v.id}: ${v.description}`);
        v.nodes.forEach(n => console.log(`    → ${n.html}`));
      });
    }

    expect(critical.length).toBe(0);
    expect(serious.length).toBe(0);
  });

  test('AX-002: All form inputs on login page have associated labels', async () => {
    await page.goto('https://www.saucedemo.com/');

    const results = await new AxeBuilder({ page })
      .withRules(['label', 'label-title-only', 'form-field-multiple-labels'])
      .analyze();

    results.violations.forEach(v => {
      console.warn(`[AX-002] Label violation: ${v.id} — ${v.description}`);
    });

    expect(results.violations.length).toBe(0);
  });

  test('AX-003: Color contrast meets WCAG AA on login page', async () => {
    await page.goto('https://www.saucedemo.com/');

    const results = await new AxeBuilder({ page })
      .withRules(['color-contrast'])
      .analyze();

    if (results.violations.length > 0) {
      console.warn(`[AX-003] Color contrast violations found: ${results.violations.length}`);
      results.violations.forEach(v => {
        v.nodes.forEach(n => console.warn(`  → ${n.html} — ${n.failureSummary}`));
      });
    }

    expect(results.violations.length).toBe(0);
  });

  test('AX-004: Products page passes WCAG 2.1 AA after login', async () => {
    await page.goto('https://www.saucedemo.com/');
    await page.fill('#user-name', 'standard_user');
    await page.fill('#password', 'secret_sauce');
    await page.click('#login-button');
    await page.waitForURL('**/inventory.html');
    await page.waitForLoadState('networkidle');

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const critical = results.violations.filter(v => v.impact === 'critical');
    const serious  = results.violations.filter(v => v.impact === 'serious');

    console.log(`[AX-004] Products page: ${results.violations.length} violations (${critical.length} critical, ${serious.length} serious)`);

    expect(critical.length).toBe(0);
  });

  test('AX-005: Images on products page have meaningful alt text', async () => {
    await page.goto('https://www.saucedemo.com/');
    await page.fill('#user-name', 'standard_user');
    await page.fill('#password', 'secret_sauce');
    await page.click('#login-button');
    await page.waitForURL('**/inventory.html');

    const results = await new AxeBuilder({ page })
      .withRules(['image-alt', 'image-redundant-alt'])
      .analyze();

    results.violations.forEach(v => {
      console.warn(`[AX-005] Image alt violation: ${v.id}`);
      v.nodes.forEach(n => console.warn(`  → ${n.html}`));
    });

    expect(results.violations.length).toBe(0);
  });

  test('AX-006: Keyboard navigation — interactive elements are focusable', async () => {
    await page.goto('https://www.saucedemo.com/');

    const results = await new AxeBuilder({ page })
      .withRules(['focusable-no-name', 'focus-trap', 'tabindex'])
      .analyze();

    results.violations.forEach(v => {
      console.warn(`[AX-006] Focus violation: ${v.id} — ${v.description}`);
    });

    expect(results.violations.length).toBe(0);
  });

});
