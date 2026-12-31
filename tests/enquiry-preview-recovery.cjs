/**
 * Reproducible, non-mutating regression check for DEFECT-004 + Step 06 across all 5 enquiry surfaces
 * (QuoteModal, ServiceDetailPage #package-inquiry-box, BusinessReviewModal, ProjectEnquirySection, ContactPage)
 * and 8 viewports.
 *
 * S06-09 safeguard: Blocks all mutating requests and external origins so zero enquiries or WhatsApp
 * messages are ever sent to production Supabase. Uses synthetic placeholder data only.
 */
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const assert = require('node:assert/strict');

const BASE = (process.argv[2] || 'http://127.0.0.1:4173').replace(/\/$/, '');
const IS_PROD_HOST = /^https?:\/\/(www\.)?unikorn360\.com$/i.test(BASE);
// S06-07: On registered production hosts, aborting challenges.cloudflare.com triggers waitForTurnstileApi(8000).
const ERROR_ALERT_TIMEOUT_MS = IS_PROD_HOST ? 11500 : 5000;
const CHANNELS = (process.env.TEST_CHANNELS || 'chrome,msedge').split(',').map((s) => s.trim()).filter(Boolean);

const VIEWPORTS = [
  { width: 320, height: 568, mobile: true },
  { width: 360, height: 640, mobile: true },
  { width: 390, height: 844, mobile: true },
  { width: 430, height: 932, mobile: true },
  { width: 768, height: 1024, mobile: true },
  { width: 1024, height: 768, mobile: false },
  { width: 1366, height: 768, mobile: false },
  { width: 1920, height: 1080, mobile: false },
];

const QA_NAME = 'Example QA Buyer';
const QA_PHONE = '9000000000';
const QA_EMAIL = 'qa-test@example.invalid';
const QA_NOTES = 'SYNTHETIC-REGRESSION-CHECK-NOT-A-LEAD';

async function verifyPreviewFlow(page, container, { nameLabel, phoneLabel, emailLabel, notesLabel, submitLocator, closeLabel, vp }) {
  // Invalid-input feedback (clear any shared sessionStorage draft first)
  await nameLabel.fill('');
  await phoneLabel.fill('');
  await submitLocator.click();
  await container.getByRole('alert').first().waitFor({ timeout: 3000 });

  // Populate fields (including valid email format!)
  await nameLabel.fill(QA_NAME);
  await phoneLabel.fill(QA_PHONE);
  if (emailLabel) await emailLabel.fill(QA_EMAIL);
  if (notesLabel) await notesLabel.fill(QA_NOTES);

  const t0 = Date.now();
  await submitLocator.click();

  // Immediate editable preview (< 2000ms; zero hidden Turnstile hang)
  const preview = container.getByTestId('whatsapp-message-preview');
  await preview.waitFor({ timeout: 2000 });
  const elapsed = Date.now() - t0;
  assert(elapsed < 2000, `Preview stalled: ${elapsed}ms at ${vp.width}x${vp.height}`);

  // Zero off-screen left:-9999px Turnstile containers
  const offscreen = await page.evaluate(() =>
    Array.from(document.body.children).filter((el) => el.style && el.style.left === '-9999px').length
  );
  assert.equal(offscreen, 0, 'Detected hidden off-screen Turnstile container');

  // Verify entered details reflected, clean default WhatsApp URL (ZERO PII!), and explicit opt-in pre-filled link
  const editor = container.getByTestId('prepared-whatsapp-text');
  const initialMsg = await editor.inputValue();
  assert(initialMsg.includes(QA_NAME) && initialMsg.includes(QA_PHONE), 'Entered details missing from preview');
  if (notesLabel) assert(initialMsg.includes(QA_NOTES), 'Notes missing from preview');
  await editor.fill(initialMsg + '\n[EDIT-CHECK]');

  const cleanHref = await container.getByTestId('open-whatsapp-link').getAttribute('href');
  assert(cleanHref && cleanHref.startsWith('https://wa.me/'), 'Invalid clean WhatsApp href');
  assert.equal(cleanHref.includes('?text='), false, 'Default WhatsApp link must NOT embed PII in URL query string');

  const prefilledHref = await container.getByTestId('open-whatsapp-prefilled-link').getAttribute('href');
  assert(prefilledHref && prefilledHref.startsWith('https://wa.me/'), 'Invalid opt-in pre-filled WhatsApp href');
  assert(decodeURIComponent(prefilledHref).includes('[EDIT-CHECK]'), 'Edited message not reflected in opt-in WhatsApp link');

  // S06-05: Provisional privacy notice visible with /privacy-policy link
  const privacyNotice = container.getByTestId('enquiry-privacy-notice');
  await privacyNotice.waitFor({ timeout: 2000 });
  assert.equal(await privacyNotice.locator('a[href="/privacy-policy"]').count(), 1, 'Missing /privacy-policy link in enquiry privacy notice');

  // Focus & keyboard trap inside dialogs
  assert(await editor.evaluate((el) => el === document.activeElement), 'Focus did not move to editable preview');
  if (closeLabel) {
    await page.keyboard.press('Tab');
    assert(await container.evaluate((el) => el.contains(document.activeElement)), 'Tab escaped dialog from preview');
  }

  // Backend failure feedback (POST /api/receptionist/enquiry mocked 503 — zero fake /quote-success!)
  const saveBtn = container.getByTestId('save-enquiry-to-desk-btn');
  if (await saveBtn.count()) {
    await saveBtn.click();
    const err = container.getByTestId('whatsapp-preview-error');
    await err.waitFor({ timeout: ERROR_ALERT_TIMEOUT_MS });
    assert(!new URL(page.url()).pathname.includes('quote-success'), 'False redirect to /quote-success on backend failure');
  }

  // Return-to-form preserves customer inputs
  await container.getByTestId('edit-enquiry-details-btn').click();
  assert.equal(await nameLabel.inputValue(), QA_NAME, 'Name lost on Edit details');
  assert.equal(await phoneLabel.inputValue(), QA_PHONE, 'Phone lost on Edit details');

  // Modal close button pinned & reachable on mobile
  if (closeLabel) {
    const closeBtn = container.getByRole('button', { name: closeLabel });
    const ok = await closeBtn.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return r.top >= 0 && r.bottom <= window.innerHeight && Boolean(hit && (hit === el || el.contains(hit)));
    });
    assert(ok, `Close button unreachable at ${vp.width}x${vp.height}`);
    await closeBtn.click();
    await container.waitFor({ state: 'hidden' });
  }
  return elapsed;
}

async function runForChannel(channel) {
  const browser = await chromium.launch({ channel, headless: true });
  try {
    const vps = channel === 'chrome' ? VIEWPORTS : [VIEWPORTS[2], VIEWPORTS[6]];
    for (const vp of vps) {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        hasTouch: vp.mobile,
        isMobile: vp.mobile,
      });
      await ctx.route('**/*', (route) => {
        const req = route.request();
        if (req.url().includes('/api/receptionist/enquiry') && req.method() === 'POST') {
          return route.fulfill({
            status: 503,
            contentType: 'application/json',
            body: JSON.stringify({ error: 'Simulated test outage', code: 'STORAGE_UNAVAILABLE' }),
          });
        }
        if (req.method() !== 'GET' && req.method() !== 'HEAD') return route.abort();
        if (req.url().startsWith(BASE) || req.url().startsWith('data:') || req.url().startsWith('blob:')) return route.continue();
        return route.abort();
      });

      const page = await ctx.newPage();
      page.setDefaultTimeout(12000);
      const pageErrs = [];
      page.on('pageerror', (e) => pageErrs.push(e.message));

      // 1. QuoteModal (via Service Finder)
      await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(500);
      await page.getByRole('button', { name: /Websites & Industrial Web Presence/i }).click();
      await page.getByRole('button', { name: /Leather, Tannery & Footwear/i }).click();
      await page.getByRole('button', { name: /Outdated or missing web presence/i }).click();
      await page.getByRole('button', { name: 'Get Quote', exact: true }).first().click();
      const qd = page.getByRole('dialog');
      await qd.waitFor();
      const qMs = await verifyPreviewFlow(page, qd, {
        nameLabel: qd.locator('#quote-modal-name'),
        phoneLabel: qd.locator('#quote-modal-phone'),
        emailLabel: qd.locator('#quote-modal-email'),
        notesLabel: qd.locator('#quote-modal-notes'),
        submitLocator: qd.locator('button[type="submit"]'),
        closeLabel: 'Close quote modal',
        vp,
      });

      // Reopen starts clean (not stale preview)
      await page.getByRole('button', { name: 'Get Quote', exact: true }).first().click();
      await qd.waitFor();
      assert.equal(await qd.getByTestId('whatsapp-message-preview').count(), 0);
      await page.keyboard.press('Escape');
      await qd.waitFor({ state: 'hidden' });

      // On 390px mobile & 1366px desktop, also verify the other 4 enquiry surfaces (incl. S06-01 ServiceDetailPage)
      if (vp.width === 390 || vp.width === 1366) {
        // 2. ProjectEnquirySection (#project-enquiry on homepage)
        const sec = page.locator('#project-enquiry');
        await sec.scrollIntoViewIfNeeded();
        await verifyPreviewFlow(page, sec, {
          nameLabel: sec.locator('#enquiry-full-name'),
          phoneLabel: sec.locator('#enquiry-phone'),
          emailLabel: sec.locator('#enquiry-email'),
          notesLabel: sec.locator('#enquiry-notes'),
          submitLocator: sec.locator('button[type="submit"]'),
          closeLabel: null,
          vp,
        });

        // 3. BusinessReviewModal (/build360)
        await page.goto(BASE + '/build360', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(450);
        await page.getByRole('button', { name: 'Request a scoped quotation', exact: true }).click();
        const bd = page.getByRole('dialog');
        await bd.waitFor();
        await verifyPreviewFlow(page, bd, {
          nameLabel: bd.locator('input[type="text"]').first(),
          phoneLabel: bd.locator('input[type="tel"]').first(),
          emailLabel: bd.locator('input[type="email"]').first(),
          notesLabel: bd.locator('textarea').last(),
          submitLocator: bd.locator('button[type="submit"]'),
          closeLabel: 'Close review modal',
          vp,
        });

        // 4. ContactPage (/contact)
        await page.goto(BASE + '/contact', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(450);
        const main = page.locator('main');
        await verifyPreviewFlow(page, main, {
          nameLabel: main.locator('input[type="text"]').first(),
          phoneLabel: main.locator('input[type="tel"]').first(),
          emailLabel: main.locator('input[type="email"]').first(),
          notesLabel: main.locator('textarea').first(),
          submitLocator: main.locator('button[type="submit"]'),
          closeLabel: null,
          vp,
        });

        // 5. S06-01: ServiceDetailPage (#package-inquiry-box)
        await page.goto(BASE + '/services/websites-software/website-development', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(450);
        await page.getByRole('button', { name: /Select Package/i }).first().click();
        await page.waitForTimeout(300);
        const pkgBox = page.locator('#package-inquiry-box');
        await pkgBox.waitFor();
        await verifyPreviewFlow(page, pkgBox, {
          nameLabel: pkgBox.locator('#service-detail-visitor-name'),
          phoneLabel: pkgBox.locator('#service-detail-visitor-phone'),
          emailLabel: pkgBox.locator('#service-detail-visitor-email'),
          notesLabel: null,
          submitLocator: pkgBox.getByTestId('service-detail-review-btn'),
          closeLabel: null,
          vp,
        });
      }

      assert.equal(pageErrs.filter((e) => e.includes('310')).length, 0, 'React #310 detected');
      console.log(`PASS ${channel} ${vp.width}x${vp.height} | quotePreviewMs=${qMs} | react310=0`);
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
}

(async () => {
  for (const ch of CHANNELS) await runForChannel(ch);
})().catch((e) => {
  console.error('ENQUIRY_PREVIEW_RECOVERY_FAILED:', e);
  process.exitCode = 1;
});
