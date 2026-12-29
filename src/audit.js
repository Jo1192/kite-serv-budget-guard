// Tamper-evident audit log for the budget-guard graph.
//
// Every step the runner takes is appended as an entry chained to the
// previous one with SHA-256: entry.hash covers its sequence number, step,
// detail and the previous entry's hash. Editing, reordering or dropping
// an entry after the fact breaks verifyAuditChain(), so the audit trail
// attached to a Kite Passport session request can be checked by the human
// approver instead of trusted blindly. Pure local computation: no
// network, no keys, no funds.

import { createHash } from 'node:crypto';

export const GENESIS_HASH = '0'.repeat(64);

function hashEntry({ seq, step, detail, prevHash }) {
  const payload = JSON.stringify({ seq, step, detail, prevHash });
  return createHash('sha256').update(payload).digest('hex');
}

export function createAuditLog() {
  const entries = [];
  return {
    entries,
    append(step, detail) {
      const prevHash = entries.length ? entries[entries.length - 1].hash : GENESIS_HASH;
      const entry = { seq: entries.length, step, detail, prevHash };
      entry.hash = hashEntry(entry);
      entries.push(entry);
      return entry;
    },
  };
}

export function verifyAuditChain(entries) {
  if (!Array.isArray(entries)) return { ok: false, reason: 'not_an_array' };
  let prevHash = GENESIS_HASH;
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (entry.seq !== i) return { ok: false, reason: `seq_mismatch_at_${i}` };
    if (entry.prevHash !== prevHash) return { ok: false, reason: `prev_hash_mismatch_at_${i}` };
    if (entry.hash !== hashEntry(entry)) return { ok: false, reason: `hash_mismatch_at_${i}` };
    prevHash = entry.hash;
  }
  return { ok: true, entries: entries.length, headHash: prevHash };
}
