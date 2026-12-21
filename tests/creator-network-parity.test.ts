process.env.NODE_ENV = 'test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {
  CREATOR_CATEGORIES,
  CREATOR_DISTRICTS,
  normalizeCreatorStatusFilter,
  normalizeCreatorStatusForWrite,
  matchesFollowerRange,
  projectCreatorRecordForRole,
  normalizeInrDisplay,
  mapWorkflowStatusToPublicStage
} from '../src/lib/creatorShared.js';
import { validateCreatorFileConstraints } from '../functions/_lib/edgeSecurity.js';
import { onRequestGet as cfCatalogGet } from '../functions/api/creators/catalog.js';
import { onRequestPost as cfStatusPost } from '../functions/api/creators/status.js';
import { onRequestPost as cfApplyPost } from '../functions/api/creators/apply.js';
import { mapBackendCreatorRecord, creatorService } from '../src/services/creatorService.js';
import { app, memoryApplications } from '../server.js';
import { resolvePublicRouteMeta } from '../src/lib/seo.js';
import {
  CREATOR_ELIGIBILITY_LEVELS,
  CREATOR_LANDING_FAQS,
  CREATOR_NETWORK_SEO,
  buildCreatorNetworkSchema
} from '../src/data/creatorNetworkSeoData.js';
import {
  sanitizeCreatorAnalyticsPayload,
  trackCreatorFunnelEvent,
  CreatorFunnelEventName
} from '../src/lib/creatorAnalytics.js';
import {
  bootstrapSupabaseCompatiblePostgres,
  DETERMINISTIC_MIGRATION_ORDER
} from './db-evaluator-privacy.test.js';

async function withMockedFetch(
  handler: (url: string, init?: RequestInit) => Promise<Response>,
  fn: () => Promise<void>
) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    return handler(url, init);
  }) as typeof fetch;
  try {
    await fn();
  } finally {
    globalThis.fetch = originalFetch;
  }
}

async function runCreatorNetworkParityTests() {
  let passed = 0;

  async function test(name: string, fn: () => Promise<void> | void) {
    await fn();
    passed += 1;
    console.log(`  PASS: ${name}`);
  }

  console.log('\nUNIKORN360 CREATOR NETWORK PARITY, RELIABILITY & SECURITY TESTS\n');

  await test('Taxonomy exports full 18 categories and 39 districts', () => {
    assert.equal(CREATOR_CATEGORIES.length, 18);
    assert.equal(CREATOR_DISTRICTS.length, 39);
    assert.ok(CREATOR_DISTRICTS.includes('Chennai'));
    assert.ok(CREATOR_DISTRICTS.includes('Tirupathur'));
    assert.ok(CREATOR_DISTRICTS.includes('Other State / UT'));
  });

  await test('Cloudflare catalog edge handler returns full taxonomy', async () => {
    const res = await cfCatalogGet();
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.categories.length, 18);
    assert.equal(body.districts.length, 39);
  });

  await test('Edge file constraints enforce strict MIME and size caps for video, insights, and media kits', () => {
    assert.equal(validateCreatorFileConstraints('video/mp4', 30 * 1024 * 1024, 'video_sample').valid, true);
    assert.equal(validateCreatorFileConstraints('video/mp4', 30 * 1024 * 1024 + 1, 'video_sample').valid, false);
    assert.equal(validateCreatorFileConstraints('text/html', 1024, 'video_sample').valid, false);
    assert.equal(validateCreatorFileConstraints('application/x-msdownload', 1024, 'video_sample').valid, false);

    assert.equal(validateCreatorFileConstraints('image/png', 5 * 1024 * 1024, 'audience_insight').valid, true);
    assert.equal(validateCreatorFileConstraints('image/png', 5 * 1024 * 1024 + 1, 'audience_insight').valid, false);

    assert.equal(validateCreatorFileConstraints('application/pdf', 10 * 1024 * 1024, 'media_kit').valid, true);
    assert.equal(validateCreatorFileConstraints('application/pdf', 10 * 1024 * 1024 + 1, 'media_kit').valid, false);
    assert.equal(validateCreatorFileConstraints('image/jpeg', 1024, 'media_kit').valid, false);
  });

  await test('Workflow status filter and write normalization cover all canonical & legacy states', () => {
    assert.deepEqual(normalizeCreatorStatusFilter('new'), ['new', 'pending']);
    assert.deepEqual(normalizeCreatorStatusFilter('reviewing'), ['reviewing', 'reviewed']);
    assert.equal(normalizeCreatorStatusForWrite('new'), 'new');
    assert.equal(normalizeCreatorStatusForWrite('reviewing'), 'reviewing');
    assert.equal(normalizeCreatorStatusForWrite('under_review'), 'reviewing');
    assert.equal(normalizeCreatorStatusForWrite('shortlisted'), 'shortlisted');
    assert.equal(normalizeCreatorStatusForWrite('invalid_xyz'), null);
  });

  await test('Follower range parser handles K/M/L suffixes and subscriberCount fallback', () => {
    assert.equal(matchesFollowerRange('15K', '', '10k-50k'), true);
    assert.equal(matchesFollowerRange('1.2M', '', '500k+'), true);
    assert.equal(matchesFollowerRange('800', '', '<10k'), true);
    assert.equal(matchesFollowerRange('', '75,000', '50k-100k'), true);
    assert.equal(matchesFollowerRange('2.5L', '', '100k-500k'), true);
  });

  await test('INR formatter prevents duplicate ₹ prefix', () => {
    assert.equal(normalizeInrDisplay('₹1,500', 'Fallback'), '₹1,500');
    assert.equal(normalizeInrDisplay('1500', 'Fallback'), '₹1500');
    assert.equal(normalizeInrDisplay('Rs. 2,000', 'Fallback'), '₹2,000');
    assert.equal(normalizeInrDisplay('Negotiable', 'Fallback'), 'Negotiable');
    assert.equal(normalizeInrDisplay('', 'Fallback'), 'Fallback');
  });

  await test('projectCreatorRecordForRole strips payments, admin_notes, ip_hash, and financial activity_log for evaluator', () => {
    const raw = {
      id: 'app-1',
      full_name: 'Test Creator',
      payments: [{ id: 'pay1', amount: 50000, reference_utr: 'UTR999' }],
      admin_notes: 'SECRET_NOTE_999',
      ip_hash: 'hash_secret',
      activity_log: [
        { id: '1', event_type: 'payment_recorded', action: 'Payment Recorded: ₹50,000', details: 'UTR999' },
        { id: '2', event_type: 'status_updated', action: 'Status Changed to SHORTLISTED', details: 'Looks great' },
        { id: '3', action: 'Paid 50000 via UPI', details: 'Legacy payment entry' }
      ]
    };

    const evalView = projectCreatorRecordForRole(raw, 'evaluator');
    assert.equal('payments' in evalView, false);
    assert.equal('admin_notes' in evalView, false);
    assert.equal('ip_hash' in evalView, false);
    assert.equal(evalView.activity_log.length, 1);
    assert.equal(evalView.activity_log[0].id, '2');

    const superView = projectCreatorRecordForRole(raw, 'superadmin');
    assert.equal(superView.payments.length, 1);
    assert.equal(superView.admin_notes, 'SECRET_NOTE_999');
    assert.equal(superView.activity_log.length, 3);
  });

  await test('mapBackendCreatorRecord restores all persisted audience_insights fields & uses UNIKORN360 Creator Score', () => {
    const mapped = mapBackendCreatorRecord({
      id: 'c-1',
      application_reference: 'U360-CR-TEST99',
      full_name: 'Priya Karthik',
      whatsapp_number: '+919876543210',
      email: 'priya@example.com',
      district: 'Madurai',
      town: 'KK Nagar',
      creator_classification: 'l3_micro',
      application_status: 'shortlisted',
      audience_insights: {
        genderBreakdown: '65% Female',
        topAgeGroup: '18-30',
        is18Plus: true,
        otherCategoryText: 'Regional Crafts',
        preferredCampaignLocations: 'Madurai & Trichy',
        equipmentSummary: ['Mirrorless / DSLR Camera', 'Wireless Lavalier Microphone'],
        equipmentOther: 'Rode Wireless Pro',
        additionalNotes: 'Available on weekends'
      },
      created_at: '2026-12-01T10:00:00.000Z'
    });

    assert.equal(mapped.genderBreakdown, '65% Female');
    assert.equal(mapped.topAgeGroup, '18-30');
    assert.equal(mapped.otherCategoryText, 'Regional Crafts');
    assert.equal(mapped.preferredCampaignLocations, 'Madurai & Trichy');
    assert.deepEqual(mapped.equipmentSummary, ['Mirrorless / DSLR Camera', 'Wireless Lavalier Microphone']);
    assert.equal(mapped.equipmentOther, 'Rode Wireless Pro');
    assert.equal(mapped.additionalNotes, 'Available on weekends');

    const csv = creatorService.buildCSVContent([mapped]);
    assert.ok(csv.includes('UNIKORN360 Creator Score / 100'));
    assert.ok(!csv.includes('Unicorn Score'));
  });

  await test('Public status stage mapping never exposes internal admin terms', () => {
    assert.equal(mapWorkflowStatusToPublicStage('pending').stageKey, 'submitted');
    assert.equal(mapWorkflowStatusToPublicStage('new').stageKey, 'submitted');
    assert.equal(mapWorkflowStatusToPublicStage('reviewing').stageKey, 'under_review');
    assert.equal(mapWorkflowStatusToPublicStage('shortlisted').stageKey, 'shortlisted');
    assert.equal(mapWorkflowStatusToPublicStage('approved').stageKey, 'approved');
    assert.equal(mapWorkflowStatusToPublicStage('rejected').stageKey, 'closed');
  });

  await test('SEO metadata & structured data for /creators and utility sub-routes comply with Google guidelines', () => {
    const landingMeta = resolvePublicRouteMeta('/creators');
    assert.equal(landingMeta.statusCode, 200);
    assert.equal(landingMeta.isIndexable, true);
    assert.equal(landingMeta.canonicalUrl, 'https://www.unikorn360.com/creators');
    assert.ok(landingMeta.title.includes('UNIKORN360'));

    const schema = buildCreatorNetworkSchema();
    const graph = schema['@graph'];
    assert.ok(Array.isArray(graph));
    const types = graph.map((node: any) => node['@type']);
    assert.ok(types.includes('WebPage'));
    assert.ok(types.includes('BreadcrumbList'));
    assert.ok(types.includes('FAQPage'));
    assert.ok(!types.includes('JobPosting'), 'Must not emit JobPosting schema');
    assert.ok(!types.includes('AggregateRating'), 'Must not emit fabricated AggregateRating');
    assert.ok(!types.includes('Review'), 'Must not emit fabricated Review');

    const faqNode = graph.find((node: any) => node['@type'] === 'FAQPage') as any;
    assert.equal(faqNode.mainEntity.length, CREATOR_LANDING_FAQS.length);
    assert.equal(CREATOR_ELIGIBILITY_LEVELS.length, 6);
    assert.ok(!CREATOR_NETWORK_SEO.description.includes('₹'), 'Meta description must avoid hardcoded rupee brackets');

    for (const utilityPath of ['/creators/apply', '/creators/success', '/creators/status']) {
      const meta = resolvePublicRouteMeta(utilityPath);
      assert.equal(meta.statusCode, 200);
      assert.equal(meta.isIndexable, false);
      assert.ok(meta.robots.includes('noindex'), `${utilityPath} must be noindex`);
    }
  });

  await test('Privacy-safe creator funnel analytics supports all 10 events and strips PII, URLs, and references', () => {
    const allEvents: CreatorFunnelEventName[] = [
      'creator_landing_view',
      'creator_apply_click',
      'creator_application_started',
      'creator_step_completed',
      'creator_upload_started',
      'creator_upload_success',
      'creator_upload_failed',
      'creator_submission_success',
      'creator_submission_failed',
      'creator_status_view'
    ];
    assert.equal(allEvents.length, 10);

    const sanitized = sanitizeCreatorAnalyticsPayload({
      ctaLocation: 'hero_primary',
      step: 2,
      assetCategory: 'video_sample',
      tierLevel: 'l1_community',
      errorCode: 'UPLOAD_FAILED',
      // Disallowed PII fields that must be stripped
      fullName: 'Karthik S',
      email: 'karthik@example.com',
      whatsapp: '+919884824360',
      referenceNumber: 'U360-CR-ABC123',
      signedUrl: 'https://supabase.co/storage/signed?token=secret',
      submissionSecret: 'super-secret'
    });
    assert.deepEqual(sanitized, {
      ctaLocation: 'hero_primary',
      step: 2,
      assetCategory: 'video_sample',
      tierLevel: 'l1_community',
      errorCode: 'UPLOAD_FAILED'
    });

    // Even inside allowlisted string keys, emails, URLs, and reference IDs must be rejected
    const poisoned = sanitizeCreatorAnalyticsPayload({
      ctaLocation: 'user@example.com',
      tierLevel: 'https://instagram.com/secret',
      errorCode: 'U360-CR-999999'
    });
    assert.deepEqual(poisoned, {});

    const emitted = trackCreatorFunnelEvent('creator_step_completed', { step: 3 });
    assert.equal(emitted.event, 'creator_step_completed');
    assert.deepEqual(emitted.params, { step: 3 });
  });

  await test('Source guards verify zero ?ref= leaks, zero rupee bracket contradictions, and lazy admin isolation', () => {
    const applySrc = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/creators/CreatorApplyPage.tsx'), 'utf8');
    const successSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/creators/CreatorSuccessPage.tsx'), 'utf8');
    const statusSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/creators/CreatorStatusPage.tsx'), 'utf8');
    const landingSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/creators/CreatorLandingPage.tsx'), 'utf8');

    assert.ok(!applySrc.includes('/creators/success?ref='), 'CreatorApplyPage must not pass ?ref= in URL');
    assert.ok(!successSrc.includes('/creators/status?ref='), 'CreatorSuccessPage must not link to /creators/status?ref=');
    assert.ok(!statusSrc.includes("searchParams.get('ref')"), 'CreatorStatusPage must not prefill ref from URL');
    assert.ok(!landingSrc.includes('₹1,000'), 'CreatorLandingPage must not show contradictory fixed rupee brackets');
    assert.ok(!landingSrc.includes('₹8,000'), 'CreatorLandingPage must not show contradictory fixed rupee brackets');
    assert.ok(!successSrc.includes('₹1,000'), 'CreatorSuccessPage must not show hardcoded rupee brackets');
    assert.ok(!landingSrc.includes('AdminCreatorManager'), 'Public /creators must not import AdminCreatorManager');
  });

  // Express end-to-end tests covering Stage 9 scenarios
  await test('Express end-to-end: L1 0-follower creator, L6 multi-platform creator with upload, invalid links, duplicates, and status anti-enumeration', async () => {
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const port = (server.address() as any).port;
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      // 1. Emerging creator with 0 followers (l1_community)
      const s1Res = await fetch(`${baseUrl}/api/creators/upload-session`, { method: 'POST' });
      assert.equal(s1Res.status, 200);
      const s1 = await s1Res.json();
      assert.ok(s1.uploadSessionId);
      assert.ok(s1.submissionSecret);

      const emergingPayload = {
        uploadSessionId: s1.uploadSessionId,
        submissionSecret: s1.submissionSecret,
        fullName: 'Ananya Sundaram',
        whatsapp: '+91 98401 11223',
        email: `ananya.ugc.${Date.now()}@example.com`,
        state: 'Tamil Nadu',
        district: 'Tirupathur',
        cityTown: 'Vaniyambadi',
        contactLanguage: 'Tamil',
        is18Plus: true,
        primaryPlatform: 'Instagram',
        instagramUrl: 'https://www.instagram.com/ananya_ugc_tn/',
        followerCount: '0',
        categories: ['Food & Culinary', 'Fashion & Lifestyle'],
        primaryLanguage: 'Tamil',
        regionalDialects: ['Standard / Neutral Tamil'],
        classification: 'l1_community',
        sampleLinks: [
          'https://www.instagram.com/reel/sample1/',
          'https://www.instagram.com/reel/sample2/'
        ],
        collaborationTypes: ['UGC Video Creation Only'],
        consentAccuracy: true,
        consentProcessing: true,
        consentContact: true,
        consentBrandSharing: true
      };

      const apply1 = await fetch(`${baseUrl}/api/creators/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(emergingPayload)
      });
      assert.equal(apply1.status, 201);
      const apply1Body = await apply1.json();
      assert.equal(apply1Body.success, true);
      assert.match(apply1Body.referenceNumber, /^U360-CR-[A-Z0-9-]{4,24}$/);

      // 2. Duplicate email/phone check on new session
      const sDup = await (await fetch(`${baseUrl}/api/creators/upload-session`, { method: 'POST' })).json();
      const dupRes = await fetch(`${baseUrl}/api/creators/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...emergingPayload,
          uploadSessionId: sDup.uploadSessionId,
          submissionSecret: sDup.submissionSecret
        })
      });
      assert.equal(dupRes.status, 409);

      // 3. Invalid social link (javascript:) and invalid sample URL rejected with 400
      const sBadUrl = await (await fetch(`${baseUrl}/api/creators/upload-session`, { method: 'POST' })).json();
      const badSocialRes = await fetch(`${baseUrl}/api/creators/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...emergingPayload,
          email: `badurl.${Date.now()}@example.com`,
          whatsapp: '+91 98401 33445',
          instagramUrl: 'javascript:alert(1)',
          uploadSessionId: sBadUrl.uploadSessionId,
          submissionSecret: sBadUrl.submissionSecret
        })
      });
      assert.equal(badSocialRes.status, 400);

      // 4. Honeypot triggered rejected with 400
      const hpRes = await fetch(`${baseUrl}/api/creators/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...emergingPayload,
          email: `hp.${Date.now()}@example.com`,
          whatsapp: '+91 98401 55667',
          website_hp: 'https://bot-spam.example',
          uploadSessionId: sBadUrl.uploadSessionId,
          submissionSecret: sBadUrl.submissionSecret
        })
      });
      assert.equal(hpRes.status, 400);

      // 5. Established L6 multi-platform creator with signed upload + interrupted/spoofed checks + valid relay
      const s2 = await (await fetch(`${baseUrl}/api/creators/upload-session`, { method: 'POST' })).json();
      const signRes = await fetch(`${baseUrl}/api/creators/upload-sign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uploadSessionId: s2.uploadSessionId,
          submissionSecret: s2.submissionSecret,
          filename: 'reel_sample.mp4',
          fileType: 'video/mp4',
          fileSize: 24,
          category: 'video_sample'
        })
      });
      assert.equal(signRes.status, 200);
      const signJson = await signRes.json();
      assert.ok(signJson.storagePath);

      const l6Payload = {
        ...emergingPayload,
        uploadSessionId: s2.uploadSessionId,
        submissionSecret: s2.submissionSecret,
        fullName: 'Karthikeyan Rajan',
        email: `karthik.l6.${Date.now()}@example.com`,
        whatsapp: '+91 98401 99887',
        district: 'Chennai',
        cityTown: 'Anna Nagar',
        primaryPlatform: 'YouTube',
        youtubeUrl: 'https://www.youtube.com/@karthiktechtn',
        instagramUrl: 'https://www.instagram.com/karthiktechtn/',
        followerCount: '620000',
        subscriberCount: '540000',
        classification: 'l6_established',
        sampleLinks: ['https://www.youtube.com/shorts/abc12345'],
        uploadedVideos: [
          {
            storagePath: signJson.storagePath,
            name: 'reel_sample.mp4',
            size: 24,
            type: 'video/mp4'
          }
        ]
      };

      // 5a. Interrupted/un-uploaded video must be rejected before relay completes
      const interruptedRes = await fetch(`${baseUrl}/api/creators/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(l6Payload)
      });
      assert.equal(interruptedRes.status, 400);

      // 5b. Spoofed HTML bytes disguised as video/mp4 must fail magic-byte validation
      const spoofRelayRes = await fetch(`${baseUrl}/api/creators/upload-relay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uploadSessionId: s2.uploadSessionId,
          submissionSecret: s2.submissionSecret,
          storagePath: signJson.storagePath,
          fileData: Buffer.from('<html><script>alert(1)</script></html>').toString('base64'),
          fileType: 'video/mp4',
          originalFilename: 'reel_sample.mp4',
          category: 'video_sample'
        })
      });
      assert.equal(spoofRelayRes.status, 400);

      // 5c. Valid MP4 header (ftypmp42) passes relay verification
      const validMp4Header = Buffer.from([
        0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70,
        0x6d, 0x70, 0x34, 0x32, 0x00, 0x00, 0x00, 0x00,
        0x6d, 0x70, 0x34, 0x32, 0x69, 0x73, 0x6f, 0x6d
      ]);
      const validRelayRes = await fetch(`${baseUrl}/api/creators/upload-relay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uploadSessionId: s2.uploadSessionId,
          submissionSecret: s2.submissionSecret,
          storagePath: signJson.storagePath,
          fileData: validMp4Header.toString('base64'),
          fileType: 'video/mp4',
          originalFilename: 'reel_sample.mp4',
          category: 'video_sample'
        })
      });
      assert.equal(validRelayRes.status, 200);

      // 5d. Now full L6 creator submission succeeds with 201
      const apply2 = await fetch(`${baseUrl}/api/creators/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(l6Payload)
      });
      assert.equal(apply2.status, 201);
      const apply2Body = await apply2.json();
      assert.match(apply2Body.referenceNumber, /^U360-CR-[A-Z0-9-]{4,24}$/);

      // 6. Status tracker: authorized lookup, anti-enumeration parity, headers, and zero PII
      const okStatusRes = await fetch(`${baseUrl}/api/creators/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceNumber: apply1Body.referenceNumber,
          contact: emergingPayload.email
        })
      });
      assert.equal(okStatusRes.status, 200);
      assert.equal(okStatusRes.headers.get('cache-control'), 'no-store');
      assert.equal(okStatusRes.headers.get('x-robots-tag'), 'noindex, nofollow');
      const okStatusBody = await okStatusRes.json();
      assert.equal(okStatusBody.success, true);
      assert.equal(okStatusBody.application.referenceNumber, apply1Body.referenceNumber);
      assert.equal(okStatusBody.application.firstName, 'Ananya');
      assert.equal('email' in okStatusBody.application, false);
      assert.equal('whatsapp_number' in okStatusBody.application, false);
      assert.equal('admin_notes' in okStatusBody.application, false);
      assert.equal('payments' in okStatusBody.application, false);
      assert.equal('latest_score' in okStatusBody.application, false);

      // Anti-enumeration: wrong contact vs non-existent reference return IDENTICAL 404 body
      const wrongContactRes = await fetch(`${baseUrl}/api/creators/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceNumber: apply1Body.referenceNumber,
          contact: 'wrong@example.com'
        })
      });
      const unknownRefRes = await fetch(`${baseUrl}/api/creators/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceNumber: 'U360-CR-ZZZZZZ',
          contact: emergingPayload.email
        })
      });
      assert.equal(wrongContactRes.status, 404);
      assert.equal(unknownRefRes.status, 404);
      assert.deepEqual(await wrongContactRes.json(), await unknownRefRes.json());
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  // Cloudflare Worker edge parity + Turnstile fail-closed + DB fail-closed tests
  await test('Cloudflare /api/creators/status enforces Turnstile fail-closed, anti-enumeration, and matches Express response contract', async () => {
    // 1. Missing TURNSTILE_SECRET_KEY on production host fails closed with 503
    const unconfiguredRes = await cfStatusPost({
      request: new Request('https://www.unikorn360.com/api/creators/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.11' },
        body: JSON.stringify({ referenceNumber: 'U360-CR-AB12CD', contact: 'creator@example.com' })
      }),
      env: {}
    });
    assert.equal(unconfiguredRes.status, 503);
    assert.equal((await unconfiguredRes.json()).code, 'TURNSTILE_NOT_CONFIGURED');

    // 2. Missing Turnstile token when secret is set fails closed with 400
    const missingTokenRes = await cfStatusPost({
      request: new Request('https://www.unikorn360.com/api/creators/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.12' },
        body: JSON.stringify({ referenceNumber: 'U360-CR-AB12CD', contact: 'creator@example.com' })
      }),
      env: { TURNSTILE_SECRET_KEY: 'test-secret' }
    });
    assert.equal(missingTokenRes.status, 400);
    assert.equal((await missingTokenRes.json()).code, 'TURNSTILE_TOKEN_REQUIRED');

    // 3. Replayed/expired Turnstile token returns 403 TURNSTILE_EXPIRED_OR_REPLAYED
    await withMockedFetch(
      async (url) => {
        if (url.includes('turnstile/v0/siteverify')) {
          return new Response(
            JSON.stringify({ success: false, 'error-codes': ['timeout-or-duplicate'] }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        throw new Error(`Unexpected fetch URL: ${url}`);
      },
      async () => {
        const replayRes = await cfStatusPost({
          request: new Request('https://www.unikorn360.com/api/creators/status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.13' },
            body: JSON.stringify({
              referenceNumber: 'U360-CR-AB12CD',
              contact: 'creator@example.com',
              turnstileToken: 'replayed-token'
            })
          }),
          env: { TURNSTILE_SECRET_KEY: 'test-secret' }
        });
        assert.equal(replayRes.status, 403);
        assert.equal((await replayRes.json()).code, 'TURNSTILE_EXPIRED_OR_REPLAYED');
      }
    );

    // 4. Valid Turnstile + matched DB row returns exact Express-compatible { success: true, application } shape
    await withMockedFetch(
      async (url) => {
        if (url.includes('turnstile/v0/siteverify')) {
          return new Response(JSON.stringify({ success: true }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        if (url.includes('/rest/v1/creator_applications')) {
          return new Response(
            JSON.stringify([
              {
                application_reference: 'U360-CR-AB12CD',
                full_name: 'Deepa Narayanan',
                email: 'deepa@example.com',
                whatsapp_number: '+91 98401 00001',
                district: 'Coimbatore',
                creator_classification: 'l2_nano',
                application_status: 'shortlisted',
                created_at: '2026-12-01T10:00:00.000Z',
                updated_at: '2026-12-02T12:00:00.000Z'
              }
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        throw new Error(`Unexpected fetch URL: ${url}`);
      },
      async () => {
        const matchedRes = await cfStatusPost({
          request: new Request('https://www.unikorn360.com/api/creators/status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.14' },
            body: JSON.stringify({
              referenceNumber: 'U360-CR-AB12CD',
              contact: 'deepa@example.com',
              turnstileToken: 'valid-token'
            })
          }),
          env: {
            TURNSTILE_SECRET_KEY: 'test-secret',
            SUPABASE_URL: 'https://demo.supabase.co',
            SUPABASE_SERVICE_ROLE_KEY: 'service-role-key'
          }
        });
        assert.equal(matchedRes.status, 200);
        const body = await matchedRes.json();
        assert.equal(body.success, true);
        assert.equal(body.application.referenceNumber, 'U360-CR-AB12CD');
        assert.equal(body.application.firstName, 'Deepa');
        assert.equal(body.application.stage.stageKey, 'shortlisted');
        assert.equal('email' in body.application, false);
        assert.equal('whatsapp_number' in body.application, false);
      }
    );
  });

  await test('Cloudflare /api/creators/apply fails closed on missing Turnstile secret, DB outage, expired session, and invalid URLs', async () => {
    const validBody = {
      uploadSessionId: 'upsess_1733600000000_abcdef0123456789',
      submissionSecret: 'secret_1234567890',
      fullName: 'Meenakshi Sundaram',
      whatsapp: '+91 98401 44556',
      email: 'meenakshi@example.com',
      district: 'Madurai',
      cityTown: 'Anna Nagar',
      is18Plus: true,
      instagramUrl: 'https://www.instagram.com/meenakshi_tn/',
      sampleLinks: [
        'https://www.instagram.com/reel/1/',
        'https://www.instagram.com/reel/2/'
      ],
      consentAccuracy: true,
      consentProcessing: true,
      consentContact: true,
      consentBrandSharing: true,
      turnstileToken: 'valid-token'
    };

    // 1. Missing TURNSTILE_SECRET_KEY on production fails closed 503
    const noTurnstile = await cfApplyPost({
      request: new Request('https://www.unikorn360.com/api/creators/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.21' },
        body: JSON.stringify(validBody)
      }),
      env: {}
    });
    assert.equal(noTurnstile.status, 503);
    assert.equal((await noTurnstile.json()).code, 'TURNSTILE_NOT_CONFIGURED');

    // 2. DB unconfigured fails closed 503
    await withMockedFetch(
      async (url) => {
        if (url.includes('turnstile/v0/siteverify')) {
          return new Response(JSON.stringify({ success: true }), { status: 200 });
        }
        throw new Error(`Unexpected URL: ${url}`);
      },
      async () => {
        const noDb = await cfApplyPost({
          request: new Request('https://www.unikorn360.com/api/creators/apply', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.22' },
            body: JSON.stringify(validBody)
          }),
          env: { TURNSTILE_SECRET_KEY: 'test-secret' }
        });
        assert.equal(noDb.status, 503);
        assert.equal((await noDb.json()).code, 'DATABASE_TRANSACTION_UNAVAILABLE');
      }
    );

    // 3. Invalid social URL rejected with 400
    await withMockedFetch(
      async (url) => {
        if (url.includes('turnstile/v0/siteverify')) {
          return new Response(JSON.stringify({ success: true }), { status: 200 });
        }
        throw new Error(`Unexpected URL: ${url}`);
      },
      async () => {
        const badUrl = await cfApplyPost({
          request: new Request('https://www.unikorn360.com/api/creators/apply', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.23' },
            body: JSON.stringify({ ...validBody, instagramUrl: 'javascript:alert(1)' })
          }),
          env: {
            TURNSTILE_SECRET_KEY: 'test-secret',
            SUPABASE_URL: 'https://demo.supabase.co',
            SUPABASE_SERVICE_ROLE_KEY: 'service-role-key'
          }
        });
        assert.equal(badUrl.status, 400);
      }
    );

    // 4. Expired upload session RPC error maps cleanly to 400 EXPIRED_SESSION
    await withMockedFetch(
      async (url) => {
        if (url.includes('turnstile/v0/siteverify')) {
          return new Response(JSON.stringify({ success: true }), { status: 200 });
        }
        if (url.includes('/rest/v1/rpc/submit_creator_application')) {
          return new Response(JSON.stringify({ message: 'EXPIRED_SESSION' }), { status: 400 });
        }
        throw new Error(`Unexpected URL: ${url}`);
      },
      async () => {
        const expiredRes = await cfApplyPost({
          request: new Request('https://www.unikorn360.com/api/creators/apply', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.24' },
            body: JSON.stringify(validBody)
          }),
          env: {
            TURNSTILE_SECRET_KEY: 'test-secret',
            SUPABASE_URL: 'https://demo.supabase.co',
            SUPABASE_SERVICE_ROLE_KEY: 'service-role-key'
          }
        });
        assert.equal(expiredRes.status, 400);
        assert.equal((await expiredRes.json()).code, 'EXPIRED_SESSION');
      }
    );
  });

  await test('SQL migrations 20261104–20261207 enforce RLS, private bucket, concurrent upload dedupe, and idempotent retry', async () => {
    const db = await bootstrapSupabaseCompatiblePostgres();
    const migrationsDir = path.resolve(process.cwd(), 'supabase/migrations');
    for (const file of DETERMINISTIC_MIGRATION_ORDER) {
      await db.exec(fs.readFileSync(path.join(migrationsDir, file), 'utf8'));
    }
    const patchSql = fs.readFileSync(
      path.join(migrationsDir, '20261207_creator_upload_session_dedupe_fix.sql'),
      'utf8'
    );
    await db.exec(patchSql);

    // Verify RLS is enabled on all 3 creator tables
    const rlsCheck = await db.query<{ relname: string; relrowsecurity: boolean }>(
      `SELECT relname, relrowsecurity FROM pg_class
       WHERE relname IN ('creator_applications', 'creator_assets', 'creator_upload_sessions')`
    );
    assert.equal(rlsCheck.rows.length, 3);
    for (const row of rlsCheck.rows) {
      assert.equal(row.relrowsecurity, true, `RLS must be enabled on ${row.relname}`);
    }

    // Verify private storage bucket
    const bucketCheck = await db.query<{ id: string; public: boolean }>(
      `SELECT id, public FROM storage.buckets WHERE id = 'creator-submissions'`
    );
    assert.equal(bucketCheck.rows.length, 1);
    assert.equal(bucketCheck.rows[0].public, false, 'creator-submissions bucket must remain private');

    // Re-run 20261207 patch to verify idempotency
    await db.exec(patchSql);

    // Verify single protection trigger on creator_upload_sessions (no duplicate triggers)
    const triggerCheck = await db.query<{ tgname: string }>(
      `SELECT tgname FROM pg_trigger
       WHERE tgrelid = 'public.creator_upload_sessions'::regclass
         AND NOT tgisinternal`
    );
    assert.equal(triggerCheck.rows.length, 1);
    assert.equal(triggerCheck.rows[0].tgname, 'trg_protect_creator_upload_session');

    // Seed session & execute concurrent parallel asset updates
    await db.query(
      `INSERT INTO public.creator_upload_sessions (id, submission_secret, status, assets, expires_at)
       VALUES ($1, $2, 'registered', $3::jsonb, now() + interval '1 hour')`,
      [
        'sess_dedupe_test_1',
        'secret_123',
        JSON.stringify([
          ['sessions/s1/a.mp4', { storagePath: 'sessions/s1/a.mp4', category: 'video_sample' }],
          { storagePath: 'sessions/s1/b.png', category: 'audience_insight' },
          { storagePath: 'sessions/s1/d.png', category: 'audience_insight' }
        ])
      ]
    );

    await Promise.all([
      db.query(
        `UPDATE public.creator_upload_sessions SET assets = $2::jsonb WHERE id = $1`,
        [
          'sess_dedupe_test_1',
          JSON.stringify([
            ['sessions/s1/a.mp4', { storagePath: 'sessions/s1/a.mp4', category: 'video_sample', verified: true }],
            ['sessions/s1/b.png', { storagePath: 'sessions/s1/b.png', category: 'audience_insight', verified: true }]
          ])
        ]
      ),
      db.query(
        `UPDATE public.creator_upload_sessions SET assets = $2::jsonb WHERE id = $1`,
        [
          'sess_dedupe_test_1',
          JSON.stringify([
            ['sessions/s1/c.pdf', { storagePath: 'sessions/s1/c.pdf', category: 'media_kit' }],
            ['sessions/s1/a.mp4', { storagePath: 'sessions/s1/a.mp4', category: 'video_sample', verified: true }]
          ])
        ]
      )
    ]);

    const check = await db.query<{ assets: any[] }>(
      `SELECT assets FROM public.creator_upload_sessions WHERE id = $1`,
      ['sess_dedupe_test_1']
    );
    // Should contain a.mp4, b.png, c.pdf, and d.png with zero duplicates
    assert.equal(check.rows[0].assets.length, 4);
    await db.close();
  });

  console.log(`\nALL ${passed} CREATOR NETWORK PARITY, RELIABILITY & SECURITY TESTS PASSED.\n`);
  process.exit(0);
}

runCreatorNetworkParityTests().catch((err) => {
  console.error('Creator network parity test failed:', err);
  process.exit(1);
});
