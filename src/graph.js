// SERV Graph definition for the budget-guard agent.
//
// The graph mirrors how SERV compiles a system prompt into typed steps:
// agent steps reason, a decision step routes, a script step enforces the
// budget deterministically, and a tool step talks to Kite. Keeping the
// money check in a script step (not a model step) is the core design
// choice: caps are exact and auditable, never a model's judgement call.
//
// This definition is plain data so it can be pasted into the OpenServ
// console / Graphs API, rendered for progress posts, and unit-tested
// locally without any API key.

export const SYSTEM_PROMPT = [
  'You are a research agent that may buy small paid data/tool calls.',
  'Plan first, quote the price, and never request a payment session',
  'above the hard cap. A human must approve every Kite Passport session.',
].join(' ');

export const servGraph = {
  name: 'kite-serv-budget-guard',
  systemPrompt: SYSTEM_PROMPT,
  steps: [
    {
      id: 'plan_task',
      type: 'agent',
      goal: 'Break the user request into steps and name any paid tool it needs, with an estimated quote.',
      next: ['check_budget'],
    },
    {
      id: 'check_budget',
      type: 'script',
      goal: 'Evaluate quote against per-session and monthly USDC caps (src/budget.js).',
      next: ['route_on_budget'],
    },
    {
      id: 'route_on_budget',
      type: 'decision',
      cases: ['within_caps', 'over_cap', 'free'],
      goal: 'Route: within caps -> request Kite session; over cap -> stop and explain; free -> run directly.',
      next: ['request_kite_session', 'explain_block', 'run_free_tool'],
    },
    {
      id: 'request_kite_session',
      type: 'tool',
      goal: 'Build a bounded Kite Passport x402 session request (src/kite.js). Human passkey approval required; dry-run by default.',
      next: ['summarize'],
    },
    {
      id: 'run_free_tool',
      type: 'tool',
      goal: 'Run the zero-cost tool path; no payment session is created.',
      next: ['summarize'],
    },
    {
      id: 'explain_block',
      type: 'agent',
      goal: 'Explain which cap blocked the purchase and offer a cheaper alternative. Never retry above the cap.',
      next: ['summarize'],
    },
    {
      id: 'summarize',
      type: 'agent',
      goal: 'Summarize the result, the quote, the cap decision and the audit entry for the user.',
      next: [],
    },
  ],
};

export function validateGraph(graph = servGraph) {
  const ids = new Set(graph.steps.map((s) => s.id));
  const problems = [];
  for (const step of graph.steps) {
    for (const target of step.next) {
      if (!ids.has(target)) problems.push(`${step.id} -> missing ${target}`);
    }
  }
  const types = new Set(graph.steps.map((s) => s.type));
  for (const required of ['agent', 'decision', 'script', 'tool']) {
    if (!types.has(required)) problems.push(`missing step type ${required}`);
  }
  return problems;
}
