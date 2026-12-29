import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAuditLog, verifyAuditChain, GENESIS_HASH } from '../src/audit.js';
import { runBudgetGuard } from '../src/runner.js';

test('audit: entries chain from genesis and verify', () => {
  const log = createAuditLog();
  log.append('plan_task', { task: 'demo' });
  log.append('check_budget', { allowed: true, reason: 'within_caps' });
  assert.equal(log.entries[0].prevHash, GENESIS_HASH);
  assert.equal(log.entries[1].prevHash, log.entries[0].hash);
  const result = verifyAuditChain(log.entries);
  assert.equal(result.ok, true);
  assert.equal(result.entries, 2);
  assert.equal(result.headHash, log.entries[1].hash);
});

test('audit: tampering with a detail breaks verification', () => {
  const log = createAuditLog();
  log.append('check_budget', { allowed: false, reason: 'over_session_cap' });
  log.append('summarize', { outcome: 'blocked' });
  const tampered = structuredClone(log.entries);
  tampered[0].detail.allowed = true;
  assert.equal(verifyAuditChain(tampered).ok, false);
});

test('audit: dropping or reordering entries breaks verification', () => {
  const log = createAuditLog();
  log.append('plan_task', {});
  log.append('check_budget', {});
  log.append('summarize', {});
  assert.equal(verifyAuditChain(log.entries.slice(1)).ok, false);
  assert.equal(verifyAuditChain([log.entries[1], log.entries[0], log.entries[2]]).ok, false);
  assert.equal(verifyAuditChain('nope').ok, false);
});

test('runner: audit trail is hash-chained and self-verifies', () => {
  const result = runBudgetGuard({ task: 'fetch snapshot', service: 'example-api', quoteUsdc: 0.05 });
  assert.equal(result.auditVerification.ok, true);
  assert.equal(result.audit[0].seq, 0);
  assert.equal(verifyAuditChain(result.audit).ok, true);
});
