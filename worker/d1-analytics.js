// Fixed global budgets intentionally avoid storing IP addresses or browser IDs.
const BUDGET = 'INSERT INTO analytics_budget (bucket,expires_at,count) VALUES (?,?,1) ON CONFLICT(bucket) DO UPDATE SET count=count+1 WHERE count<? RETURNING count';
const UPSERT = 'INSERT INTO analytics_counts (cohort_date,event,area,count) VALUES (?,?,?,1) ON CONFLICT(cohort_date,event,area) DO UPDATE SET count=count+1';
const REPORT = 'SELECT cohort_date,event,area,count FROM analytics_counts WHERE cohort_date>=? ORDER BY cohort_date,event,area';
export const analyticsLimits = Object.freeze({minute:120,day:5000});
export function createD1Analytics(db,{limits=analyticsLimits}={}) {
  const dayMs=86400000;
  const oldest=ms=>new Date(ms-90*dayMs).toISOString().slice(0,10);
  async function prune(ms){
    await db.prepare('DELETE FROM analytics_budget WHERE expires_at<=?').bind(ms).run();
    await db.prepare('DELETE FROM analytics_counts WHERE cohort_date<?').bind(oldest(ms)).run();
  }
  async function reserve(bucket,expires,limit){
    const result=await db.prepare(BUDGET).bind(bucket,expires,limit).all();
    return (result.results??[]).length===1;
  }
  return {
    async record(entry,ms){
      // Each reservation is an atomic SQLite statement. Fail closed if storage
      // fails; a rejected event may consume a minute slot but never increment a counter.
      const minute=Math.floor(ms/60000),day=Math.floor(ms/dayMs);
      if(!await reserve('minute:'+minute,(minute+1)*60000,limits.minute))return false;
      if(!await reserve('day:'+day,(day+1)*dayMs,limits.day))return false;
      await prune(ms);
      await db.prepare(UPSERT).bind(entry.cohort,entry.event,entry.area).run();
      return true;
    },
    async report(ms){await prune(ms);return (await db.prepare(REPORT).bind(oldest(ms)).all()).results??[];},
    prune
  };
}
