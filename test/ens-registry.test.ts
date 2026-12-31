import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AbstractProvider } from 'ethers';
import { EnsRegistry } from '../lib/partner/EnsRegistry.js';

test('DreamNet example names are explicitly marked as simulated', async () => {
  const profile = await new EnsRegistry().resolveAgentProfile('neyclaw.dreamnet.eth');
  assert.equal(profile.isMocked, true);
  assert.equal(profile.ensName, 'neyclaw.dreamnet.eth');
  assert.ok(profile.address.startsWith('0x'));
});

test('live resolution returns resolver records without simulation', async () => {
  const records: Record<string, string> = {
    capabilities: 'read, attest',
    endpoint: 'https://agent.example.test/mcp',
    operator: 'operator.example'
  };
  const provider = {
    resolveName: async () => '0x0000000000000000000000000000000000000001',
    getResolver: async () => ({ getText: async (key: string) => records[key] ?? null })
  } as unknown as AbstractProvider;

  const profile = await new EnsRegistry().resolveAgentProfile('agent.example', provider);
  assert.equal(profile.isMocked, false);
  assert.equal(profile.address, '0x0000000000000000000000000000000000000001');
  assert.deepEqual(profile.capabilities, ['read', 'attest']);
  assert.equal(profile.endpoint, 'https://agent.example.test/mcp');
  assert.equal(profile.operator, 'operator.example');
});

test('an unresolved live name fails closed instead of returning a mock identity', async () => {
  const provider = { resolveName: async () => null } as unknown as AbstractProvider;
  await assert.rejects(
    () => new EnsRegistry().resolveAgentProfile('missing.example', provider),
    /NAME_NOT_RESOLVED/
  );
});

test('a live name without a resolver fails closed', async () => {
  const provider = {
    resolveName: async () => '0x0000000000000000000000000000000000000002',
    getResolver: async () => null
  } as unknown as AbstractProvider;
  await assert.rejects(
    () => new EnsRegistry().resolveAgentProfile('no-resolver.example', provider),
    /RESOLVER_NOT_FOUND/
  );
});
