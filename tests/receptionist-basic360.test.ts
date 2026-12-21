import assert from 'node:assert/strict';
import {
  APPROVED_BASIC360_OFFER,
  assembleCentralBusinessKnowledge,
  buildReceptionistSystemPrompt,
  buildUnikornKnowledgeContext,
  generateDemoReceptionistReply,
  validateEnquirySubmissionPayload,
  validatePersistMessagesPayload
} from '../src/lib/receptionistKnowledge.ts';
import { fetchCentralBusinessKnowledge } from '../src/lib/receptionistServerCore.ts';

async function runM03Tests() {
  // A & B: Correct BASIC360 setup price & monthly management price
  const kb = assembleCentralBusinessKnowledge();
  assert.equal(APPROVED_BASIC360_OFFER.websiteDevelopmentPrice, 14999);
  assert.equal(APPROVED_BASIC360_OFFER.monthlyManagementPrice, 1999);
  assert.equal(APPROVED_BASIC360_OFFER.promotionalInbox360Available, false);
  assert.equal(kb.commercialPolicies.basic360Offer?.websiteDevelopmentPrice, 14999);
  assert.equal(kb.commercialPolicies.basic360Offer?.monthlyManagementPrice, 1999);

  // J: Existing business knowledge & service catalogue preservation
  assert.equal(kb.divisions.length, 16);
  assert.equal(kb.services.length, 37);
  assert.equal(kb.products.length, 4);

  const prompt = buildReceptionistSystemPrompt('/', {});
  assert.ok(prompt.includes('₹14,999'));
  assert.ok(prompt.includes('₹1,999'));
  assert.ok(prompt.includes('NOT currently available for public commitment'));

  // C: English website development enquiry (Demo/offline deterministic simulator)
  const enReply = generateDemoReceptionistReply({
    sessionId: 'rec-web-demo-m03-en',
    mode: 'demo',
    message: 'I want a BASIC360 business website. What is the price?',
    history: []
  });
  assert.equal(enReply.mode, 'demo');
  assert.equal(enReply.simulated, true);
  assert.equal(enReply.detectedLanguage, 'en');
  assert.ok(enReply.reply.includes('₹14,999'));
  assert.ok(enReply.reply.includes('₹1,999'));

  // D: Tamil website development enquiry
  const taReply = generateDemoReceptionistReply({
    sessionId: 'rec-web-demo-m03-ta',
    mode: 'demo',
    message: 'வணக்கம், எங்கள் கடைக்கு website உருவாக்க வேண்டும், கட்டணம் என்ன?',
    history: []
  });
  assert.equal(taReply.detectedLanguage, 'ta');
  assert.ok(taReply.reply.includes('₹14,999'));
  assert.ok(taReply.reply.includes('₹1,999'));

  // E: Tanglish website development enquiry
  const tanglishReply = generateDemoReceptionistReply({
    sessionId: 'rec-web-demo-m03-tanglish',
    mode: 'demo',
    message: 'Vanakkam, enaku business website venum, details sollunga',
    history: []
  });
  assert.equal(tanglishReply.detectedLanguage, 'tanglish');
  assert.ok(tanglishReply.reply.includes('₹14,999'));
  assert.ok(tanglishReply.reply.includes('₹1,999'));

  // F: Hindi compatibility
  const hiReply = generateDemoReceptionistReply({
    sessionId: 'rec-web-demo-m03-hi',
    mode: 'demo',
    message: 'नमस्ते, मुझे अपने बिज़नेस के लिए वेबसाइट बनवानी है।',
    history: []
  });
  assert.equal(hiReply.detectedLanguage, 'hi');
  assert.ok(hiReply.reply.includes('₹14,999'));
  assert.ok(hiReply.reply.includes('₹1,999'));

  // G: Multi-turn enquiry qualification (gradual 8-field extraction)
  const turn2 = generateDemoReceptionistReply({
    sessionId: 'rec-web-demo-m03-en',
    mode: 'demo',
    message:
      'My name is Karthik from Apex Traders, phone 9876543210, email karthik@example.com, need it within 2 weeks',
    history: [{ role: 'user', content: 'I want a BASIC360 website' }],
    collectedDraft: { serviceRequired: 'Website Development' }
  });
  assert.equal(turn2.extractedFields?.customerName, 'Karthik');
  assert.equal(turn2.extractedFields?.contactNumber, '9876543210');
  assert.equal(turn2.extractedFields?.email, 'karthik@example.com');
  assert.equal(turn2.extractedFields?.expectedTimeline, 'within 2 weeks');
  assert.equal(turn2.suggestEnquiryForm, true);

  // H & I: Unapproved discount rejection + no premature promise of free Inbox360 access
  const discountReply = generateDemoReceptionistReply({
    sessionId: 'rec-web-demo-m03-disc',
    mode: 'demo',
    message: 'Can you give a 50% discount and 12 months free Inbox360 subscription?',
    history: []
  });
  assert.equal(discountReply.suggestHumanHandover, true);
  assert.ok(discountReply.reply.includes('₹14,999'));
  assert.ok(discountReply.reply.includes('₹1,999'));
  assert.ok(/cannot|not/i.test(discountReply.reply));

  // K & L: Demo/Live isolation & Enquiry/Conversation CRM payload compatibility
  const demoPersist = validatePersistMessagesPayload({
    sessionId: 'rec-web-demo-m03-en',
    sessionToken: 'tok_demo_m03_1234567890abcdef',
    sourceChannel: 'website',
    sourceMode: 'demo',
    currentPage: '/',
    detectedLanguage: 'en',
    messages: [{ messageId: 'usr_1', senderType: 'customer', messageContent: 'Hi' }]
  });
  assert.equal(demoPersist.ok, true);

  const crossModeBlocked = validatePersistMessagesPayload({
    sessionId: 'rec-web-demo-m03-en',
    sessionToken: 'tok_demo_m03_1234567890abcdef',
    sourceChannel: 'website',
    sourceMode: 'live',
    currentPage: '/',
    detectedLanguage: 'en',
    messages: [{ messageId: 'usr_2', senderType: 'customer', messageContent: 'Hi' }]
  });
  assert.equal(crossModeBlocked.ok, false);

  const enquiryValid = validateEnquirySubmissionPayload({
    sessionId: 'rec-web-live-m03-1',
    sourceMode: 'live',
    detectedLanguage: 'en',
    enquiry: {
      customerName: 'Karthik',
      businessName: 'Apex Traders',
      contactNumber: '+91 9876543210',
      email: 'karthik@example.com',
      serviceRequired: 'Website Development',
      projectDescription: 'Interested in BASIC360 website development.',
      budgetRange: 'Under ₹25,000',
      expectedTimeline: '1 Month'
    },
    conversationHistory: []
  });
  assert.equal(enquiryValid.ok, true);

  // Schema regression check: icon_name / service_type removed from Supabase REST queries
  const requestedUrls: string[] = [];
  const mockFetch = (async (url: string | URL) => {
    const u = String(url);
    requestedUrls.push(u);
    if (u.includes('/rest/v1/service_divisions')) {
      return new Response(
        JSON.stringify([
          {
            id: 'div-1',
            name: 'Websites & Software',
            slug: 'websites-software',
            short_description: 'Websites',
            full_description: 'Websites full',
            seo_title: null,
            seo_description: null,
            status: 'published',
            display_order: 1,
            created_at: '2026-12-01T00:00:00Z',
            updated_at: '2026-12-01T00:00:00Z'
          }
        ]),
        { status: 200 }
      );
    }
    return new Response(
      JSON.stringify([
        {
          id: 'svc-1',
          division_id: 'div-1',
          service_name: 'Website Development',
          slug: 'website-development',
          short_description: 'Web dev',
          full_description: 'Web dev full',
          problems_solved: [],
          target_customers: [],
          benefits: [],
          deliverables: [],
          packages: [],
          faqs: [],
          status: 'published',
          display_order: 1,
          published_at: '2026-12-01T00:00:00Z',
          created_at: '2026-12-01T00:00:00Z',
          updated_at: '2026-12-01T00:00:00Z'
        }
      ]),
      { status: 200 }
    );
  }) as typeof fetch;

  const liveResult = await fetchCentralBusinessKnowledge(
    {
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test_key_123456'
    },
    mockFetch
  );
  assert.equal(liveResult.catalogSource, 'supabase_published');
  assert.ok(requestedUrls.every((u) => !u.includes('icon_name') && !u.includes('service_type')));

  // Context sync check
  const ctx = buildUnikornKnowledgeContext();
  assert.ok(ctx.includes('BASIC360'));

  // Production presentation & Tamil script regression checks (offline, zero paid calls)
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { renderSafeMarkdown } = await import('../src/lib/safeMarkdown');

  const mdSample =
    'Here are **BASIC360** rates:\n\n* **Website Development:** ₹14,999\n* *Monthly Management:* ₹1,999/month\n\nLine 1\nLine 2\n\n<script>alert(1)</script> <img src=x onerror=alert(2)>';
  const html = renderToStaticMarkup(renderSafeMarkdown(mdSample) as any);
  assert.ok(html.includes('<strong class="font-semibold">BASIC360</strong>'));
  assert.ok(html.includes('<em class="italic">Monthly Management:</em>'));
  assert.ok(html.includes('<ul class="list-disc pl-4 space-y-1">'));
  assert.ok(html.includes('<br/>'));
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('<img '));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));

  assert.ok(buildReceptionistSystemPrompt().includes('pure Tamil script'));

  console.log('PASS: All 12 M03 BASIC360 acceptance checks (A-L) & presentation/XSS regression verified offline.');
}

runM03Tests();
