// Local runner: executes the graph's deterministic path end to end so the
// whole flow can be demoed and tested with no API keys and no funds.
// In production the agent/decision steps run on SERV (OpenServ Graphs API)
// and the tool step submits the session request to Kite Passport.

import { evaluateBudget } from './budget.js';
import { requestKiteSession } from './kite.js';
import { servGraph } from './graph.js';
import { createAuditLog, verifyAuditChain } from './audit.js';

export function runBudgetGuard({
  task,
  service,
  quoteUsdc,
  capUsdc = 0.1,
  monthlyCapUsdc = 1,
  spentThisMonthUsdc = 0,
} = {}) {
  if (!task) throw new TypeError('task is required');
  const auditLog = createAuditLog();
  const log = (step, detail) => auditLog.append(step, detail);

  log('plan_task', { task, service, quoteUsdc });
  const decision = evaluateBudget({ quoteUsdc, capUsdc, spentThisMonthUsdc, monthlyCapUsdc });
  log('check_budget', decision);

  let sessionRequest = null;
  let outcome;
  if (!decision.allowed) {
    outcome = 'blocked';
    log('explain_block', { reason: decision.reason });
  } else if (quoteUsdc === 0) {
    outcome = 'free';
    log('run_free_tool', { service });
  } else {
    outcome = 'session_requested_dry_run';
    sessionRequest = requestKiteSession({
      service,
      quoteUsdc,
      capUsdc,
      purpose: task,
    });
    log('request_kite_session', sessionRequest);
  }

  log('summarize', { outcome });
  const audit = auditLog.entries;
  return {
    graph: servGraph.name,
    outcome,
    decision,
    sessionRequest,
    audit,
    auditVerification: verifyAuditChain(audit),
  };
}
