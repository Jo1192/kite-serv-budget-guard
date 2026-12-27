// Budget guard: the script step of the SERV graph.
// Pure, deterministic, no model call and no network. This is the step that
// must never be skipped: a paid tool may only be requested when the quote is
// inside both the per-session cap and the remaining monthly allowance.

export function evaluateBudget({ quoteUsdc, capUsdc, spentThisMonthUsdc = 0, monthlyCapUsdc }) {
  for (const [name, value] of Object.entries({ quoteUsdc, capUsdc, spentThisMonthUsdc, monthlyCapUsdc })) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      return { allowed: false, reason: `invalid_${name}` };
    }
  }
  if (quoteUsdc === 0) return { allowed: true, reason: 'free' };
  if (quoteUsdc > capUsdc) return { allowed: false, reason: 'over_session_cap' };
  if (spentThisMonthUsdc + quoteUsdc > monthlyCapUsdc) {
    return { allowed: false, reason: 'over_monthly_cap' };
  }
  return { allowed: true, reason: 'within_caps' };
}

export function remainingAllowance({ spentThisMonthUsdc = 0, monthlyCapUsdc }) {
  return Math.max(0, monthlyCapUsdc - spentThisMonthUsdc);
}
