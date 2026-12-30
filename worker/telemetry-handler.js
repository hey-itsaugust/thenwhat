import {createD1Analytics} from "./d1-analytics.js";
/**
 * Same-origin aggregate telemetry endpoint for Cloudflare Worker + D1.
 * No raw event records; only cohort/day-independent aggregate counters.
 * Wire through your main fetch handler for /api/telemetry paths.
 */
const EVENTS = new Set(['cohort_start','journey_started','task_done','first_task_done',
  'stuck','returned_d1','returned_within7','upcoming_interest']);
const AREAS = new Set(['gaming','health','finance','robotics','social','identity']);
const DAY_MS = 86_400_000;
const MAX_COHORT_DAYS = 90;
const MAX_BODY_BYTES = 384;
const dateKey = ms => new Date(ms).toISOString().slice(0,10);
function epochDay(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return NaN;
  const ms = Date.parse(s+'T00:00:00.000Z');
  return Number.isFinite(ms) && dateKey(ms) === s ? ms/DAY_MS : NaN;
}
function response(status,body=null,additional={}) {
  return new Response(body,{status,headers:{
    'Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff',
    'Content-Security-Policy': "default-src 'none'",
    'Referrer-Policy':'no-referrer',
    ...additional
  }});
}
function validate(data, now) {
  if (!data || typeof data !== 'object' || Array.isArray(data) ||
      !EVENTS.has(data.event) || typeof data.cohort !== 'string') return null;
  const isInterest = data.event === 'upcoming_interest';
  const expected = isInterest ? 'area,cohort,event' : 'cohort,event';
  if (Object.keys(data).sort().join(',') !== expected) return null;
  if (isInterest && !AREAS.has(data.area)) return null;
  const cohortDay = epochDay(data.cohort);
  const today = epochDay(dateKey(now));
  const age = today - cohortDay;
  if (!Number.isInteger(age)||age<0||age>MAX_COHORT_DAYS) return null;
  if (data.event === 'cohort_start' && age !== 0) return null;
  if (data.event === 'returned_d1' && age !== 1) return null;
  if (data.event === 'returned_within7' && (age<1||age>7)) return null;
  return {cohort:data.cohort,event:data.event,area:isInterest?data.area:''};
}
async function limitedJson(request) {
  const len = request.headers.get('content-length');
  if (len !== null && (!/^\d+$/.test(len)||Number(len)>MAX_BODY_BYTES)) return {tooLarge:true};
  if (!request.body) return {invalid:true};
  const chunks = [], reader=request.body.getReader();
  let count=0;
  try {
    while (true) {
      const {value,done} = await reader.read();
      if (done) break;
      count += value.byteLength;
      if (count > MAX_BODY_BYTES) {
        await reader.cancel();
        return {tooLarge:true};
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(count); let offset=0;
    for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
    return {data:JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))};
  } catch { return {invalid:true}; }
  finally {try {reader.releaseLock();} catch {}}
}
async function tokenMatches(header,token) {
  if (typeof token !== 'string' || token.length < 24 || typeof header !== 'string' ||
      header.length > 512 || !header.startsWith('Bearer ')) return false;
  const encode = s => new TextEncoder().encode(s);
  const [a,b] = await Promise.all([crypto.subtle.digest('SHA-256',encode(header.slice(7))),
    crypto.subtle.digest('SHA-256',encode(token))]);
  const aa=new Uint8Array(a),bb=new Uint8Array(b);
  let diff=0;for(let i=0;i<aa.length;i++) diff|=aa[i]^bb[i];
  return diff===0;
}


/** Return null for non-analytics paths, suitable as first dispatch in Worker. */
export async function handleTelemetry(request,env,{ now = Date.now } = {}) {
  const url = new URL(request.url);
  if (url.pathname !== '/api/telemetry' && url.pathname !== '/api/telemetry/report') return null;
  // Prohibit query params, both to avoid accidental sensitive event metadata
  // and because the report is intentionally fixed/bounded.
  if (url.search) return response(400);
  const storage=env?.ANALYTICS_STORE??(env?.DB?createD1Analytics(env.DB):null);
  if (url.pathname === '/api/telemetry/report') {
    // No credentials => no report route. Set a strong server-only secret if
    // and only if the owner needs CLI/report access; do NOT add it to the UI.
    if (!env?.ANALYTICS_ADMIN_TOKEN) return response(404);
    if (request.method !== 'GET') return response(405,null,{'Allow':'GET'});
    // The hosting gateway may reserve the HTTP Authorization header for its own sign-in.
    // A separate secret-bearing application header preserves both access checks.
    const auth=request.headers.get('x-thenwhat-report-authorization')||request.headers.get('authorization');
    if (!(await tokenMatches(auth,env.ANALYTICS_ADMIN_TOKEN))) return response(401);
    if (!storage) return response(503);
    try {
      const rows = await storage.report(now());
      return response(200,JSON.stringify({cohort_basis:'UTC date of consenting browser enrollment; not identifiable people',
        rows}),{'Content-Type':'application/json; charset=utf-8'});
    } catch{return response(503);}
  }
  if (request.method !== 'POST') return response(405,null,{'Allow':'POST'});
  // Browser-generated Origin must exactly match public request origin.
  // Missing, null and cross-site origins are rejected; no CORS support.
  if (request.headers.get('origin') !== url.origin) return response(403);
  const site = request.headers.get('sec-fetch-site');
  if (site !== null && site !== 'same-origin') return response(403);
  if (request.headers.get('sec-gpc') === '1') return response(403);
  if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get('content-type')??'')) return response(415);
  const parsed = await limitedJson(request);
  if (parsed.tooLarge) return response(413);
  if (parsed.invalid) return response(400);
  const entry = validate(parsed.data,now());
  if (!entry) return response(400);
  if (!storage) return response(503);
  try {
    // Only the three allowlisted aggregate values reach storage.
    // Never access/log IP, user-agent, cookies, referer or other identity.
    const accepted=await storage.record(entry,now());
    return accepted?response(204):response(429,null,{'Retry-After':'60'});
  } catch{return response(503);}
}
