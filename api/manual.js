import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {approved,tokenFrom,noCache,cookie} from '../auth.js';
const pages={pc:'pc.html',mobile:'mobile.html',legacy:'Index.html'};
export default async function handler(req,res){noCache(res);if(!['GET','HEAD'].includes(req.method))return res.status(405).end();
const view=req.query.view;if(typeof view!=='string'||!Object.hasOwn(pages,view))return res.status(404).end();
const dest='/staff.html?next='+encodeURIComponent('/'+pages[view]);
try{if(!await approved(tokenFrom(req))){res.setHeader('Set-Cookie',cookie('',0));res.setHeader('Location',dest);return res.status(302).end();}
const manualVersion='2026.12.01';
const html=(await readFile(path.join(process.cwd(),'private',pages[view]),'utf8'))
.replace(/현장 운영 기준 · \d{4}\.\d{2}\.\d{2}/g,'현장 운영 기준 · '+manualVersion)
.replace(/<div class="version">(?:현장 열람용|모바일 전용)<\/div>/g,'<div class="version" title="현장 운영 기준 · '+manualVersion+'">'+manualVersion+'</div>')
.replace('</head>','<style>.mobile-header .version{display:block!important;white-space:nowrap;flex-shrink:0;font-size:10px!important}</style></head>');
res.setHeader('Content-Type','text/html; charset=utf-8');
return res.status(200).send(req.method==='HEAD'?'':html.replace('</body>','<div style="position:fixed;right:12px;bottom:12px;z-index:9999;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end"><a href="/staff.html?view=training" style="background:#26343b;color:white;padding:8px 12px;border-radius:6px;text-decoration:none;font-size:13px">직원 교육·관리</a><a href="/staff.html?logout=1" style="background:#26343b;color:white;padding:8px 12px;border-radius:6px;text-decoration:none;font-size:13px">로그아웃</a></div></body>'));}
catch(e){return res.status(503).send('인증 또는 페이지 연결 오류. 잠시 후 다시 시도하세요.');}}