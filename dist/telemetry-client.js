/**
 * thenwhat. optional aggregate product analytics.
 * No URLs, query strings, goals, search text, resource IDs, preferences or
 * persistent visitor identifiers are transmitted. All flags remain local.
 */
const STORAGE_KEY = 'thenwhat.analytics.v1';
const DAY_MS = 86_400_000;
const MAX_COHORT_DAYS = 90;
const AREA_IDS = new Set(['gaming', 'health', 'finance', 'robotics', 'social', 'identity']);
const dateKey = (ms) => new Date(ms).toISOString().slice(0, 10);
const epochDay = (s) => Date.parse(s + 'T00:00:00.000Z') / DAY_MS;
const validDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(epochDay(s)) && dateKey(epochDay(s) * DAY_MS) === s;
const blank = (consent = 'unset') => ({
  consent, cohort: null, registered: false, flags: {},
});

export function createTelemetry(options = {}) {
  const clock = options.now ?? (() => Date.now());
  const nav = options.navigator ?? (typeof navigator === 'undefined' ? null : navigator);
  const endpoint = options.endpoint ?? '/api/telemetry';
  if (typeof endpoint !== 'string' || !/^\/[a-zA-Z0-9_/-]+$/.test(endpoint) || endpoint.startsWith('//'))
    throw new TypeError('Telemetry endpoint must be a same-origin path.');
  const fetcher = options.fetch ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  // A blocked localStorage must never result in analytics without saved consent.
  let storage = options.storage;
  if (!storage) {
    try { storage = globalThis.localStorage; } catch { storage = null; }
  }
  let consentGeneration = 0, disabledBySession = false;

  function read() {
    try {
      const raw = JSON.parse(storage?.getItem(STORAGE_KEY) ?? 'null');
      if (!raw || !['enabled','disabled'].includes(raw.consent)) return blank();
      if (raw.consent === 'disabled') return blank('disabled');
      if (!validDay(raw.cohort)) return blank();
      return { consent: 'enabled', cohort: raw.cohort,
        registered: raw.registered === true,
        flags: raw.flags && typeof raw.flags === 'object' && !Array.isArray(raw.flags) ? raw.flags : {} };
    } catch { return blank(); }
  }
  function write(record) {
    try {
      if (!storage) return false;
      storage.setItem(STORAGE_KEY, JSON.stringify(record));
      return true;
    } catch { return false; }
  }
  function disableLocal() {
    disabledBySession = true;
    // Even if storage is no longer writable, disable this live tab immediately.
    // Removal also avoids leaving an old enabled setting behind when possible.
    const stored = write(blank('disabled'));
    if (!stored) { try { storage?.removeItem(STORAGE_KEY); } catch {} }
    return stored;
  }
  function gpc() { return nav?.globalPrivacyControl === true; }
  function activeRecord() {
    const record = read();
    if (gpc()) {
      if (record.consent === 'enabled') disableLocal();
      return null;
    }
    if (disabledBySession || record.consent !== 'enabled' || !record.registered) return null;
    const age = epochDay(dateKey(clock())) - epochDay(record.cohort);
    if (!Number.isInteger(age) || age < 0 || age > MAX_COHORT_DAYS) return null;
    return record;
  }
  function getConsent() {
    if (gpc()) {
      if (read().consent === 'enabled') disableLocal();
      return 'disabled';
    }
    return disabledBySession ? 'disabled' : read().consent; // unset, enabled, disabled
  }

  async function send(record, event, area) {
    if (!fetcher || gpc() || disabledBySession) return false;
    const current = read();
    if (current.consent !== 'enabled' || current.cohort !== record.cohort) return false;
    const payload = { event, cohort: record.cohort };
    if (area !== undefined) payload.area = area;
    try {
      const result = await fetcher(endpoint, {
        method: 'POST',
        credentials: 'same-origin', // private preview's hosting authorization; app does not read it.
        redirect: 'error',
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      });
      return result?.status === 204;
    } catch { return false; }
  }

  /**
   * Only called by explicit user choice. On opt-out we erase cohort/flags and
   * make no network request, including for the opt-out itself. No replay.
   */
  async function setConsent(enabled) {
    consentGeneration += 1;
    const generation = consentGeneration;
    if (enabled !== true || gpc()) {
      disableLocal();
      return false;
    }
    const existing = read();
    if (!disabledBySession && existing.consent === 'enabled') return true;
    const record = { consent: 'enabled', cohort: dateKey(clock()), registered: false, flags: {} };
    if (!write(record)) return false;
    disabledBySession = false;
    // Do not retry ambiguous failures: an accepted request could have already
    // incremented the aggregate counter. Subsequent events stay disabled if
    // the cohort registration wasn't acknowledged.
    const ok = await send(record, 'cohort_start');
    const current = read();
    if (ok && generation === consentGeneration && !gpc() &&
        current.consent === 'enabled' && current.cohort === record.cohort) {
      write({ ...current, registered: true });
    }
    return getConsent() === 'enabled';
  }

  function reserve(name) {
    const record = activeRecord();
    if (!record || record.flags[name] === true) return null;
    // Reserve before fetch, so rerenders/clicks/reload cannot double-count on
    // the normal single-browser path. Ambiguous failures aren't retried.
    return write({ ...record, flags: { ...record.flags, [name]: true } }) ? record : null;
  }
  // Serialize ordinary same-origin multi-tab reservations where Web Locks is
  // supported. On other browsers synchronous localStorage remains best effort.
  function lock(fn) {
    try {
      if (nav?.locks?.request) return nav.locks.request(STORAGE_KEY, fn).catch(() => false);
    } catch { /* fall back */ }
    return Promise.resolve().then(fn);
  }

  async function once(event, flag, area) {
    return lock(async () => {
      const record = reserve(flag);
      return record ? send(record, event, area) : false;
    });
  }

  /**
   * Accepted calls only: journey_started, task_done, stuck, upcoming_interest.
   * A journey browser counts once. First task is once; task_done/stuck count
   * actual explicitly triggered actions. Upcoming interest counts once per
   * broad category per consenting enrollment. No arbitrary metadata accepted.
   */
  async function event(name, area) {
    if (name === 'journey_started' && area === undefined)
      return once('journey_started','journey_started');
    if (name === 'upcoming_interest' && AREA_IDS.has(area))
      return once('upcoming_interest','upcoming_' + area,area);
    if (name === 'task_done' && area === undefined) {
      const record = activeRecord();
      if (!record) return false;
      const aggregate = send(record,'task_done');
      const first = once('first_task_done','first_task_done');
      const result = await Promise.all([aggregate, first]);
      return result[0];
    }
    if (name === 'stuck' && area === undefined) {
      const record = activeRecord();
      return record ? send(record,'stuck') : false;
    }
    return false;
  }

  /** On a fresh page visit or visibility returning to foreground, UTC days. */
  async function checkReturn() {
    const record = activeRecord();
    if (!record) return false;
    const days = epochDay(dateKey(clock())) - epochDay(record.cohort);
    const sends = [];
    if (days === 1) sends.push(once('returned_d1','returned_d1'));
    if (days >= 1 && days <= 7) sends.push(once('returned_within7','returned_within7'));
    return (await Promise.all(sends)).some(Boolean);
  }

  return Object.freeze({ getConsent, setConsent, event, checkReturn,
    isCollecting: () => activeRecord() !== null });
}

// Factory avoids reading persistent state on module import. The app may call
// createTelemetry() once after page load or lazily render consent controls.
