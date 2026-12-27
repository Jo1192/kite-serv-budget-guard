// Kite Passport x402 session request builder.
//
// Dry-run is the default and the only mode this repository ships enabled:
// it builds the exact session request an agent would hand to Kite Passport
// (bounded amount, named service, expiry, human approval required) and
// returns it for review. It never signs, never deposits and never pays.
// A live integration would submit this payload through the Kite Passport
// CLI / x402 flow, where the human approves with a passkey before any
// USDC can move; that step is deliberately not automated here.

export function buildSessionRequest({ service, quoteUsdc, capUsdc, purpose, ttlMinutes = 15 }) {
  if (!service || typeof service !== 'string') throw new TypeError('service is required');
  if (!purpose || typeof purpose !== 'string') throw new TypeError('purpose is required');
  if (!(quoteUsdc >= 0) || !(capUsdc >= quoteUsdc)) {
    throw new RangeError('capUsdc must be >= quoteUsdc >= 0');
  }
  return {
    kind: 'kite-passport-session-request',
    mode: 'dry-run',
    service,
    purpose,
    currency: 'USDC',
    quoteUsdc,
    hardCapUsdc: capUsdc,
    ttlMinutes,
    humanApprovalRequired: true,
    paymentExecuted: false,
    note: 'Dry-run only: submit via Kite Passport and approve with passkey to pay via x402.',
  };
}

export function requestKiteSession(input, { live = false } = {}) {
  if (live) {
    throw new Error(
      'Live payment is disabled in this repo. Review the dry-run request, ' +
        'then approve the session yourself in Kite Passport.',
    );
  }
  return buildSessionRequest(input);
}
