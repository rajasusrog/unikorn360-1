import assert from 'node:assert/strict';
import {
  SYNTHETIC_CLIENT_FIXTURES,
  generateWidgetInstallSnippet,
  mutateWorkspaceTeamMember,
  resolvePublicWidgetConfigFromStore,
  validateShowroomSpec
} from '../src/lib/workspacePortalStore';

// 1. Showroom Meta schema validation
{
  const wsA = SYNTHETIC_CLIENT_FIXTURES.workspaces[1];
  assert.equal(validateShowroomSpec(wsA.showroom).valid, true);
  assert.equal(
    validateShowroomSpec({
      welcomeMessage: 'Hi',
      quickReplyButtons: [{ id: '1', title: 'This button title is way too long for Meta' }],
      categories: ['A'],
      status: 'draft'
    }).valid,
    false
  );
  console.log('PASS M13C-01: Showroom Meta interactive schema validator verified');
}

// 2. Widget isolation & cross-tenant origin rejection
{
  const wsList = SYNTHETIC_CLIENT_FIXTURES.workspaces;
  const okA = resolvePublicWidgetConfigFromStore(wsList, 'wk_alpha_dental', 'https://alphadental.example');
  assert.equal(okA.ok, true);
  if (okA.ok) {
    assert.equal(okA.config.branding.businessName, 'Alpha Dental Care');
    assert.equal(okA.config.catalogue.length, 1); // Only published items!
  }

  const badOrigin = resolvePublicWidgetConfigFromStore(wsList, 'wk_alpha_dental', 'https://betalegal.example');
  assert.equal(badOrigin.ok, false);
  if (!badOrigin.ok) assert.equal(badOrigin.code, 'ORIGIN_NOT_ALLOWED');

  const snippet = generateWidgetInstallSnippet('wk_alpha_dental');
  assert.ok(snippet.includes('data-inbox360-widget="wk_alpha_dental"'));
  console.log('PASS M13C-02: Widget branding/catalogue isolation & origin enforcement verified');
}

// 3. Team RBAC: agent blocked from managing team, admin blocked from assigning owner, last owner protected
{
  const wsA = SYNTHETIC_CLIENT_FIXTURES.workspaces[1];
  const agentAttempt = mutateWorkspaceTeamMember(wsA, 'workspace_agent', 'add', { userId: 'u2', role: 'workspace_agent' });
  assert.equal(agentAttempt.ok, false);
  if (!agentAttempt.ok) assert.equal(agentAttempt.code, 'FORBIDDEN_ROLE');

  const escalAttempt = mutateWorkspaceTeamMember(wsA, 'workspace_admin', 'add', { userId: 'u2', role: 'workspace_owner' });
  assert.equal(escalAttempt.ok, false);
  if (!escalAttempt.ok) assert.equal(escalAttempt.code, 'ROLE_ESCALATION_BLOCKED');

  const lastOwner = mutateWorkspaceTeamMember(wsA, 'workspace_owner', 'remove', { userId: 'owner-a' });
  assert.equal(lastOwner.ok, false);
  if (!lastOwner.ok) assert.equal(lastOwner.code, 'LAST_OWNER_PROTECTED');
  console.log('PASS M13C-03: Workspace team RBAC & last-owner protection verified');
}

console.log('PASS: m13-c-workspace-portal.test.ts (3/3 groups passed)');
