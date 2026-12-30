# Security and privacy

If you find a vulnerability, do not post credentials, sensitive records or exploit details into a public issue. Use the repository's private security reporting option when enabled, or request a private contact channel without disclosing sensitive details.

Optional feedback is off by default. It accepts only fixed event names, UTC cohort dates and a short category allowlist; no user identifiers or goal text. The collector uses global minute/day limits, restricted reporting and retention cleanup. Anonymous aggregate counts are directional, not a fraud-resistant unique-visitor system. Production operators should turn on host-level rate limiting and abuse monitoring before broad traffic.

Run `npm test` and use synthetic local data for verification. Never send test traffic to production analytics. No production credentials belong in source.
