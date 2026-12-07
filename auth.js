const base='https://pwcqjjsxzquowtsmjrte.supabase.co';
const key='sb_publishable_3hVvR95mLQaFHWn1hTVQiQ_2nrevUdi';
export const cookieName='__Host-flat_session';
export function cookie(value,age){return `${cookieName}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;}
export function tokenFrom(req){return (req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1);}
export async function approved(token){if(typeof token!=='string'||token.length>3500||!(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/).test(token))return false;
const headers={apikey:key,Authorization:`Bearer ${token}`};
const u=await fetch(base+'/auth/v1/user',{headers,signal:AbortSignal.timeout(8000)});if(!u.ok)return false;const user=await u.json();if(!user.id)return false;
const p=await fetch(base+'/rest/v1/profiles?select=status&id=eq.'+encodeURIComponent(user.id),{headers,signal:AbortSignal.timeout(8000)});if(!p.ok)return false;const rows=await p.json();return Array.isArray(rows)&&rows.length===1&&rows[0].status==='approved';}
export function noCache(res){res.setHeader('Cache-Control','private, no-store, max-age=0');res.setHeader('X-Robots-Tag','noindex, nofollow');}
export const TRAINING_ONLY_RANKS=['알바','현장팀장'];
// public/config.js의 courseVersion과 같게 유지
export const COURSE_VERSION='202612_v1';
export async function access(token){if(typeof token!=='string'||token.length>3500||!(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/).test(token))return false;
const headers={apikey:key,Authorization:`Bearer ${token}`};
const u=await fetch(base+'/auth/v1/user',{headers,signal:AbortSignal.timeout(8000)});if(!u.ok)return false;const user=await u.json();if(!user.id)return false;
const p=await fetch(base+'/rest/v1/profiles?select=status,role,staff_rank&id=eq.'+encodeURIComponent(user.id),{headers,signal:AbortSignal.timeout(8000)});if(!p.ok)return false;const rows=await p.json();if(!Array.isArray(rows)||rows.length!==1||rows[0].status!=='approved')return false;
const r=rows[0];if(r.role==='admin'||(r.staff_rank&&!TRAINING_ONLY_RANKS.includes(r.staff_rank)))return 'manual';
const t=await fetch(base+'/rest/v1/training_completions?select=id&limit=1&user_id=eq.'+encodeURIComponent(user.id)+'&course_version=eq.'+encodeURIComponent(COURSE_VERSION),{headers,signal:AbortSignal.timeout(8000)});if(!t.ok)return 'training';const done=await t.json();return Array.isArray(done)&&done.length?'trained':'training';}
