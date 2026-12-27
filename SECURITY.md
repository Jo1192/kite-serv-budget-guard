# Security

- This repository never holds keys, seed phrases or funds, and never signs
  or broadcasts a transaction.
- The Kite Passport step is dry-run only: it builds a bounded session
  request for human review. Live payment requires the account holder to
  submit and passkey-approve the session in Kite Passport themselves.
- Budget caps are enforced in a deterministic script step
  (`src/budget.js`), not by a model. Quotes above the per-session or
  monthly cap are blocked before any session request is built.
- Do not commit `.env` files or API keys. `.gitignore` excludes them.
- Report issues via GitHub issues on this repository. Never share a
  private key or seed phrase in an issue.
