# thenwhat. aggregate analytics

## What to copy
- `telemetry-client.js` into the browser's existing static directory (e.g. `dist/`).
- `telemetry-handler.js` into the private Worker source; import `handleTelemetry`.
- `drizzle/0000_analytics_counts.sql` as the next ordered, schema-only D1 migration. Preserve the single SQL statement and existing migration order.
- `telemetry.test.js` is an isolated test harness using Node 24's local in-memory SQLite wrapped in a D1-like interface. Do not deploy test fixtures or their dummy secret. Do not overwrite the root package.json.

## Client integration
Only explicit opt-in in About / Dashboard, with equally accessible No thanks / opt-out. No modal or analytics prompt needed on the Explore homepage. Do not auto-enable. Example:
```js
import {createTelemetry} from './telemetry-client.js';
const analytics = createTelemetry();
// On initial app load, this sends nothing unless prior consent AND a valid
// successfully enrolled cohort exist.
void analytics.checkReturn();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void analytics.checkReturn();
});
// On affirmative explicit consent:
await analytics.setConsent(true);
// On explicit opt-out:
await analytics.setConsent(false);
// On the verified action, not on render:
// User actually starts a valid journey:
void analytics.event('journey_started');
// User actually marks a step complete, never on reopen/refresh:
void analytics.event('task_done');
// User explicitly asks for help when stuck:
void analytics.event('stuck');
// User chooses an upcoming area:
void analytics.event('upcoming_interest', category.id);
```
The latter accepts only gaming, health, finance, robotics, social, identity. It refuses arbitrary IDs. Never pass the goal, task, search, preferences, route, profile or any other data.

`analytics.getConsent()`: `unset`, `enabled`, or `disabled`.
`analytics.isCollecting()`: true only if opt-in was saved, the server acknowledged cohort enrollment with HTTP 204, no global privacy control blocks it, and the cohort is within 90 UTC days. UI must distinguish opted-in-but-not-active/unavailable from actual collection. If opted in while the server is unavailable, no retries or numerator sends occur; the visitor can explicitly opt out and consent again after service is ready. If local persistence is unavailable, the app will not enroll; opting out disables the live tab immediately even if storage writes fail.

The helper deliberately refuses external origins. Same-origin fetch uses existing platform-auth credentials for the owner-private preview; the app endpoint doesn't read auth cookies or headers. In a public deployment normal host network/security infrastructure may process network metadata, so don't claim absolute anonymity or that nobody receives IP addresses.

## Server integration
For the current Sites Cloudflare Worker, configure the D1 binding using the supported `"d1": "DB"` setting as described by Sites capability guidance. Build the Worker with other static serving logic separately, leaving existing app route behavior intact. For a browser static app hosted through a Worker, change CSP narrowly from `connect-src 'none'` to `connect-src 'self'` to permit this optional endpoint. Don't permit wildcard or third-party connections.

```js
import {handleTelemetry} from './telemetry-handler.js';
export default {
  async fetch(request, env, ctx) {
    const handled = await handleTelemetry(request, env);
    if (handled !== null) return handled;
    return serveExistingApp(request, env, ctx);
  }
};
```
Server does not store raw events, visitor IDs, goal text, search, preferences, IP, UA, cookie or fingerprint. D1 stores just one aggregate counter keyed by UTC opt-in cohort date + allowlisted event + optional upcoming-area enum. JSON body is under 384 bytes. Strict same-origin browser POST requires matching Origin, rejects cross-site fetch and Sec-GPC, extra fields, invalid dates, unsupported events/areas and malformed bodies. No analytics logs. Test data stays local/mocked.

The reporting route GET /api/telemetry/report is disabled unless the server-only secret `ANALYTICS_ADMIN_TOKEN` is configured (minimum 24 chars, use a securely generated value). If configured, owner-only report reads use X-Thenwhat-Report-Authorization: Bearer secret (or Authorization on hosts that pass it through) over HTTPS, never query strings, client source, localStorage or public webpages. Without token report is 404; incorrect token 401. It only returns aggregated rows of the active UTC cohort window, `Cache-Control: no-store`. Owner can also use D1's authorized administrative capabilities when available. Do not enable public reporting or send secrets.

The Redis-backed adapter uses the same validation and report protection. Without configured server-side storage, collection is unavailable. No AI API or third-party SDK is required.

## Interpreting the counts
- `cohort_start`: consented browser enrollments, not all unique visitors.
- `journey_started`: once per enrolled browser, after a journey-start action.
- `first_task_done`: once per enrolled browser, first completion action.
- `task_done`: aggregate completion actions, not unique users.
- `stuck`: explicit help actions, not unique users.
- `returned_d1`: once if that browser returns on UTC day after enrollment.
- `returned_within7`: once if that browser returns on any of the following 1–7 UTC days, including day 1.
- `upcoming_interest`: once per browser/approved broad category after opt-in per enrollment.

Activation = sum(journey_started) / sum(cohort_start); first-task conversion = sum(first_task_done) / sum(cohort_start), or conditional on starts if all completion paths include a start event. D1 return = numerator returned_d1 / enrolled cohort count, for completed day-1 observation windows. Within-7-day return = returned_within7 / enrolled cohort count, excluding cohorts younger than seven completed days. These are approximate percentages of opted-in browser enrollments only. Do not extrapolate to all users. Each opt-out erases local cohort/flags; a later opt-in counts as a fresh enrollment. Clearing storage, private mode, cross-device use, competing tabs on browsers without Web Locks, and blocked/failed network requests can over/undercount. Failed ambiguous requests are not retried. Cohort expiration or clock/DST/UTC edge cases can undercount; day 0 starts on UTC midnight boundaries, not 24 hours after enrollment. The server accepts events from up to 90-day-old cohorts (UTC dates today through day 90). Redis keys expire after the end of that window, even during inactivity. Cloudflare D1 deletes expired aggregate rows and budget buckets on the next accepted event or authenticated report; an idle deployment does not run a guaranteed calendar-based cleanup unless its operator configures a scheduled trigger.

No unique identifiers or stateful server dedup are used; same-origin browser checks don't prevent a non-browser forged request. Both adapters apply persistent global budgets of 120 events per minute and 5,000 per UTC day. Over-budget traffic returns 429. No IP or identifying rate key is stored by the app. These bounds reduce amplification but cannot identify forged enrollments or prevent an attacker using the shared budget; enable host-level protections before broad public traffic. Treat metrics as directional. Tests use only local mocked events.

Suggested visitor copy: “Help us understand whether thenwhat. is useful. If you opt in, this browser reports aggregate actions (starts, task completions, stuck clicks, return days, and interest in planned areas). Goal text, searches and personal preferences are never sent. No visitor IDs or browser fingerprint are stored by the app. You can opt out anytime from this setting. Counts describe consenting browsers, not people.”
