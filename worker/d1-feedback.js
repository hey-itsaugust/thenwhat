// Feedback is deliberately separate from the aggregate event collector.
export const feedbackLimits=Object.freeze({minute:20,day:250});
export function createD1Feedback(db,{limits=feedbackLimits}={}){
 const dayms=86400000,format=ms=>new Date(ms).toISOString().slice(0,10);
 const reserveSql='INSERT INTO analytics_budget (bucket,expires_at,count) VALUES (?,?,1) ON CONFLICT(bucket) DO UPDATE SET count=count+1 WHERE count<? RETURNING count';
 async function reserve(bucket,expires,limit){
   return ((await db.prepare(reserveSql).bind(bucket,expires,limit).all()).results??[]).length===1;
 }
 async function prune(ms){
  await db.prepare('DELETE FROM visitor_feedback WHERE day<?').bind(format(ms-90*dayms)).run();
  await db.prepare('DELETE FROM analytics_budget WHERE expires_at<=?').bind(ms).run();
 }
 return {
  async record(entry,ms){
   const minute=Math.floor(ms/60000),day=Math.floor(ms/dayms);
   if(!await reserve('feedback-minute:'+minute,(minute+1)*60000,limits.minute))return false;
   if(!await reserve('feedback-day:'+day,(day+1)*dayms,limits.day))return false;
   await prune(ms);
   await db.prepare('INSERT INTO visitor_feedback(day,answer,comment) VALUES (?,?,?)').bind(format(ms),entry.answer,entry.comment).run();
   return true;
  },
  async report(day,ms){
   await prune(ms);
   return (await db.prepare('SELECT answer,comment FROM visitor_feedback WHERE day=? ORDER BY id DESC LIMIT 250').bind(day).all()).results??[];
  },prune
 };
}
