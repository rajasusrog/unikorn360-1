import assert from 'node:assert/strict';
import { COMMERCIAL_PAGES, findCommercialPage } from '../src/data/commercialKnowledge';
import { assembleCentralBusinessKnowledge, buildUnikornKnowledgeContext, generateDemoReceptionistReply, inferReceptionistMetadataFromConversation, sanitizeRecommendedLinks } from '../src/lib/receptionistKnowledge';

const kb = assembleCentralBusinessKnowledge();
assert.equal(kb.commercialCatalogue.pageCount, 10);
assert.equal(kb.commercialCatalogue.packageCount, 35);
assert.equal(kb.counts.commercialPages, 10);
assert.equal(kb.counts.commercialPackages, 35);
assert.equal(kb.services.length, 37);
assert.equal(kb.products.length, 4);
assert.equal(new Set(kb.commercialCatalogue.pages.map(p => p.path)).size, 10);
assert.deepEqual(kb.commercialCatalogue.pages.map(p => p.code), COMMERCIAL_PAGES.map(p => p.code));

const context = buildUnikornKnowledgeContext();
let tested = 0;
for (const page of COMMERCIAL_PAGES) {
  const published = kb.commercialCatalogue.pages.find(p => p.code === page.code)!;
  assert.deepEqual(published.packages, page.packages);
  assert.equal(published.url, 'https://www.unikorn360.com' + page.path);
  assert.ok(kb.publicLinks.divisions.some(p => p.path === page.path));
  assert.equal(sanitizeRecommendedLinks([{ label: page.code, path: page.path }])[0]?.path, page.path);
  const projection = kb.divisions.find(d => d.path === page.path)!;
  assert.ok(projection.shortDescription);
  const meta = inferReceptionistMetadataFromConversation('Tell me about ' + page.code, '');
  assert.equal(meta.recommendedLinks[0]?.path, page.path);
  const demo = generateDemoReceptionistReply({ sessionId: 'commercial-page-test', mode: 'demo', message: 'Tell me about ' + page.code, history: [] });
  assert.ok(demo.recommendedLinks.some(l => l.path === page.path));
  for (const plan of page.packages) {
    tested++;
    assert.equal(findCommercialPage(page.code + ' ' + plan.name)?.code, page.code);
    assert.ok(context.includes(plan.name));
    for (const inclusion of plan.inclusions) assert.ok(context.includes(inclusion));
    assert.ok(projection.shortDescription.includes(plan.id.toUpperCase()));
    const reply = generateDemoReceptionistReply({ sessionId: 'commercial-package-test', mode: 'demo', message: page.code + ' ' + plan.name + ' price', history: [] });
    assert.ok(reply.recommendedLinks.some(l => l.path === page.path));
    if (page.pricingStatus === 'quotation') {
      assert.equal(plan.setup, undefined);
      assert.ok(/quote|quotation/i.test(reply.reply));
      assert.ok(!/₹\d/.test(reply.reply));
    } else {
      assert.ok(reply.reply.includes(plan.setup!));
      assert.ok(reply.reply.includes(plan.monthly!));
      assert.ok(projection.shortDescription.includes(plan.setup!.replace(/₹|,/g, '')));
      assert.ok(projection.shortDescription.includes(plan.monthly!.replace(/₹|,/g, '')));
    }
  }
}
assert.equal(tested, 35);
assert.equal(kb.commercialCatalogue.pages.find(p => p.code === 'SETUP360')?.pricingStatus, 'indicative');
assert.equal(kb.commercialCatalogue.pages.find(p => p.code === 'INFLUENCE360')?.pricingStatus, 'indicative');
assert.equal(kb.commercialPolicies.basic360Offer.promotionalInbox360Available, false);
assert.equal(sanitizeRecommendedLinks([{ label: 'bad', path: '/admin' }]).length, 0);
console.log('PASS: 10 service pages, 35 packages, full scope, public links, compact Worker projection, pricing safeguards and deterministic demo.');
