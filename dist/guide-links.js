// Only curated route IDs are sent in a PDF request. No checklist state,
// goals typed by the visitor, preferences object, account or history.
export const guideRouteKey=s=>['category','goal','stage','choice','context','region','platform','focus'].map(f=>s[f]||'_').join('~');
export const guidePath=(s,download=false)=>'/guides/roadmap/'+encodeURIComponent(guideRouteKey(s))+'.pdf'+(download?'?download=1':'');
export const resourceGuidePath=(id,download=false)=>'/guides/tool/'+encodeURIComponent(id)+'.pdf'+(download?'?download=1':'');

export const guidePathForPlan=(p,download=false)=>guidePath(Object.fromEntries(['category','goal','stage','choice','context','region','platform','focus'].map(f=>[f,p[f]?.id])),download);
