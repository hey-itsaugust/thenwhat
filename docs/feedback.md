# Visitor feedback

The Feedback utility opens a two-question form. A visitor selects Yes, Partly or No and can write up to 300 characters about what could improve. No email, account, name, goal, preferences or visitor ID is requested. The form sends only the two declared fields after a deliberate Send feedback action. It is independent of optional analytics consent. Never solicit sensitive personal details.

Submissions are stored separately from analytics. The app returns a success message only after storage acknowledges. The database records UTC day, answer and optional note, not a person or session identifier. The hosting provider may process ordinary connection metadata. Text the visitor volunteers can contain personal information despite the warning; keep submissions private.

Owner access: `/feedback-inbox.html` accepts the server-only owner report key and a UTC date. The key is never placed in the URL or browser storage. `GET /api/feedback/report?day=YYYY-MM-DD` requires the same strong `ANALYTICS_ADMIN_TOKEN` as the separate aggregate report in the X-Thenwhat-Report-Authorization header. The dashboard is a protected data viewer, not a public comments page. The access key is configured by the operator, not built into the frontend. Do not share the key or feedback with third parties. The browser renders comments only as text.

Storage: on private Sites D1, apply ordered migrations through 0002_feedback.sql. The Redis-backed adapter also maintains both independent stores. With no credentials, submissions fail closed; the rest of thenwhat. still works. Feedback uses independent anonymous global budgets (20/minute, 250/UTC day) to reduce spam. It does not block a determined malicious actor, and host-level rate protection remains recommended. Redis entries automatically expire after the 90-day UTC window; D1 prunes old entries on the next accepted submission or authorized report. Do not claim idle D1 has a scheduled cleanup.

Test using the isolated local DB or mock store, not production. Keep test submissions out of actual visitor counts.
