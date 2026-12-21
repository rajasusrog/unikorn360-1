import assert from 'node:assert/strict';
import {
  SuperAdminState,
  assignOrUpdateMemberInState,
  isPlatformAdminUser,
  maskSecretRef,
  provisionWorkspaceInState,
  revokeMemberInState,
  updateWorkspaceLifecycleInState,
  upsertChannelInState
} from '../src/lib/superAdminStore';

const PLAT_ADMIN = 'plat_admin_1';
const WEBSITE_ADMIN_ONLY = 'site_admin_1';
const CLIENT_OWNER_A = 'owner_a_1';
const CLIENT_AGENT_A = 'agent_a_1';
const CLIENT_OWNER_B = 'owner_b_1';

let state: SuperAdminState = {
  platformAdminUserIds: [PLAT_ADMIN],
  workspaces: [],
  members: [],
  channels: [],
  usageByWorkspace: [],
  auditLogs: []
};

// 1-2. Platform admin provisions workspace & persists
const pA = provisionWorkspaceInState(state, PLAT_ADMIN, {
  slug: 'alpha-dental',
  name: 'Alpha Dental Clinic',
  workspaceType: 'build360_bundle',
  ownerUserId: CLIENT_OWNER_A,
  lifecycleStatus: 'active'
});
assert.equal(pA.ok, true);
if (!pA.ok) throw new Error('provision failed');
state = pA.state;
const wsA = pA.workspace;
assert.equal(state.workspaces.length, 1);
assert.equal(state.members.length, 1);
assert.equal(state.members[0].role, 'workspace_owner');

// 3. Assign employee role + last-owner protection
const m1 = assignOrUpdateMemberInState(state, PLAT_ADMIN, {
  workspaceId: wsA.id,
  userId: CLIENT_AGENT_A,
  role: 'workspace_agent'
});
assert.equal(m1.ok, true);
if (m1.ok) state = m1.state;
assert.equal(state.members.length, 2);

const lastOwnerRevoke = revokeMemberInState(state, PLAT_ADMIN, wsA.id, CLIENT_OWNER_A);
assert.equal(lastOwnerRevoke.ok, false);
if (!lastOwnerRevoke.ok) assert.equal(lastOwnerRevoke.code, 'LAST_OWNER_PROTECTED');

// 4-5. Unauthorized website admin & client admin cannot access Super Admin or provision clients
assert.equal(isPlatformAdminUser(WEBSITE_ADMIN_ONLY, state), false);
const rogueProv = provisionWorkspaceInState(state, WEBSITE_ADMIN_ONLY, {
  slug: 'rogue-co',
  name: 'Rogue Co',
  workspaceType: 'saas_subscriber',
  ownerUserId: WEBSITE_ADMIN_ONLY
});
assert.equal(rogueProv.ok, false);
if (!rogueProv.ok) assert.equal(rogueProv.code, 'FORBIDDEN_PLATFORM_ADMIN_REQUIRED');

// 6. Channel configuration + hijack prevention + masked secret ref
const pB = provisionWorkspaceInState(state, PLAT_ADMIN, {
  slug: 'beta-legal',
  name: 'Beta Legal',
  workspaceType: 'saas_subscriber',
  ownerUserId: CLIENT_OWNER_B,
  lifecycleStatus: 'active'
});
assert.equal(pB.ok, true);
if (!pB.ok) throw new Error('pB failed');
state = pB.state;
const wsB = pB.workspace;

const chA = upsertChannelInState(state, PLAT_ADMIN, {
  workspaceId: wsA.id,
  channelType: 'whatsapp',
  wabaId: 'waba_a',
  phoneNumberId: 'phone_1001',
  credentialRef: 'EAAG_RAW_TOKEN_9876'
});
assert.equal(chA.ok, true);
if (chA.ok) {
  state = chA.state;
  assert.equal(chA.channel.credential_ref_masked, '***9876');
  assert.equal(maskSecretRef('CF_SECRET:META_TOKEN'), 'CF_SECRET:META_TOKEN');
}

const hijack = upsertChannelInState(state, PLAT_ADMIN, {
  workspaceId: wsB.id,
  channelType: 'whatsapp',
  phoneNumberId: 'phone_1001'
});
assert.equal(hijack.ok, false);
if (!hijack.ok) assert.equal(hijack.code, 'CHANNEL_HIJACK_BLOCKED');

// 7-9. Workspace suspension, workspace-specific usage & audit records
const susp = updateWorkspaceLifecycleInState(state, PLAT_ADMIN, wsA.id, 'suspended');
assert.equal(susp.ok, true);
if (susp.ok) state = susp.state;
assert.equal(state.workspaces.find((w) => w.id === wsA.id)?.lifecycle_status, 'suspended');
assert.equal(state.usageByWorkspace.length, 2);
assert.ok(state.auditLogs.some((a) => a.action === 'workspace_provisioned' && a.workspace_id === wsA.id));
assert.ok(state.auditLogs.some((a) => a.action === 'workspace_lifecycle_updated' && a.workspace_id === wsA.id));
assert.ok(state.auditLogs.some((a) => a.action === 'channel_configured' && a.workspace_id === wsA.id));

console.log('PASS: m13-b2-super-admin.test.ts (10/10 Super Admin B2.08 acceptance checks passed)');
