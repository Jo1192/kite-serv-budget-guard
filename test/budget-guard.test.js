import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateBudget, remainingAllowance } from '../src/budget.js';
import { buildSessionRequest, requestKiteSession } from '../src/kite.js';
import { servGraph, validateGraph } from '../src/graph.js';
import { runBudgetGuard } from '../src/runner.js';

test('budget: within caps is allowed', () => {
  assert.deepEqual(
    evaluateBudget({ quoteUsdc: 0.05, capUsdc: 0.1, monthlyCapUsdc: 1 }),
    { allowed: true, reason: 'within_caps' },
  );
});

test('budget: over session cap is blocked', () => {
  assert.equal(
    evaluateBudget({ quoteUsdc: 0.5, capUsdc: 0.1, monthlyCapUsdc: 1 }).reason,
    'over_session_cap',
  );
});

test('budget: over monthly cap is blocked even under session cap', () => {
  assert.equal(
    evaluateBudget({ quoteUsdc: 0.08, capUsdc: 0.1, spentThisMonthUsdc: 0.95, monthlyCapUsdc: 1 }).reason,
    'over_monthly_cap',
  );
});

test('budget: free quote and invalid input', () => {
  assert.equal(evaluateBudget({ quoteUsdc: 0, capUsdc: 0, monthlyCapUsdc: 0 }).allowed, true);
  assert.equal(evaluateBudget({ quoteUsdc: -1, capUsdc: 0.1, monthlyCapUsdc: 1 }).allowed, false);
  assert.equal(remainingAllowance({ spentThisMonthUsdc: 0.25, monthlyCapUsdc: 1 }), 0.75);
});

test('kite: dry-run request is bounded and never pays', () => {
  const req = buildSessionRequest({ service: 'example-api', quoteUsdc: 0.05, capUsdc: 0.1, purpose: 'demo' });
  assert.equal(req.mode, 'dry-run');
  assert.equal(req.paymentExecuted, false);
  assert.equal(req.humanApprovalRequired, true);
  assert.equal(req.hardCapUsdc, 0.1);
  assert.throws(() => requestKiteSession({ service: 'x', quoteUsdc: 0.01, capUsdc: 0.1, purpose: 'y' }, { live: true }));
  assert.throws(() => buildSessionRequest({ service: 'x', quoteUsdc: 1, capUsdc: 0.1, purpose: 'y' }));
});

test('graph: valid, typed steps, budget check is a script step', () => {
  assert.deepEqual(validateGraph(), []);
  const check = servGraph.steps.find((s) => s.id === 'check_budget');
  assert.equal(check.type, 'script');
});

test('runner: within-cap quote yields dry-run session request + audit trail', () => {
  const result = runBudgetGuard({ task: 'fetch market snapshot', service: 'example-api', quoteUsdc: 0.05 });
  assert.equal(result.outcome, 'session_requested_dry_run');
  assert.equal(result.sessionRequest.paymentExecuted, false);
  assert.deepEqual(result.audit.map((a) => a.step), ['plan_task', 'check_budget', 'request_kite_session', 'summarize']);
});

test('runner: over-cap quote is blocked before any session request', () => {
  const result = runBudgetGuard({ task: 'expensive call', service: 'example-api', quoteUsdc: 5 });
  assert.equal(result.outcome, 'blocked');
  assert.equal(result.sessionRequest, null);
});
