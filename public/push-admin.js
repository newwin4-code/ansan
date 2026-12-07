export async function initAdminPush(supa,userId,cfg){
const el=id=>document.getElementById(id);
const status=el('pushStatus'), enable=el('pushEnable'), disable=el('pushDisable'), test=el('pushTest');
if(!status||!enable)return;
const set=s=>status.textContent=s;
if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){
set('이 브라우저는 웹 푸시를 지원하지 않습니다. 아이폰은 Safari에서 홈 화면에 추가한 뒤 실행하세요.');return;}
let reg;
try{await navigator.serviceWorker.register('/push-sw.js',{scope:'/'});reg=await navigator.serviceWorker.ready;}catch{set('알림 구성 파일을 불러오지 못했습니다.');return;}
async function call(action){
const {data:{session}}=await supa.auth.getSession();if(!session)throw Error('관리자 로그인이 필요합니다.');
const res=await fetch(cfg.supabaseUrl+'/functions/v1/admin-web-push',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token,'apikey':cfg.supabaseAnonKey},body:JSON.stringify({action})});
const data=await res.json();if(!res.ok)throw Error('알림 서버 요청 실패 ('+res.status+')');return data;
}
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
let busy=false;
async function refresh(){
const sub=await reg.pushManager.getSubscription();
let registered=false;
if(sub){const {data,error}=await supa.from('admin_push_subscriptions').select('endpoint').eq('endpoint',sub.endpoint).eq('user_id',userId).maybeSingle();if(error)throw error;registered=!!data;}
enable.disabled=busy||Notification.permission==='denied'||registered;
disable.disabled=busy||!sub;
test.disabled=busy||!registered;
set(Notification.permission==='denied'?'브라우저 또는 휴대폰 설정에서 알림 권한을 허용해 주세요.':registered?'이 기기에 가입 승인 알림이 활성화되어 있습니다.':'이 기기의 가입 승인 알림이 꺼져 있습니다.');
}
async function run(fn){if(busy)return;busy=true;enable.disabled=disable.disabled=test.disabled=true;try{const message=await fn();busy=false;await refresh();if(message)set(message);}catch(e){busy=false;try{await refresh();}catch{}set('알림 설정 오류: '+(e.message||'다시 시도해 주세요.'));}}
enable.addEventListener('click',()=>run(async()=>{
const permission=await Notification.requestPermission();if(permission!=='granted')throw Error('알림 권한이 허용되지 않았습니다.');
const {publicKey}=await call('key');const key=bytes(publicKey);let sub=await reg.pushManager.getSubscription();
if(sub){const existing=sub.options.applicationServerKey;const old=existing?new Uint8Array(existing):null;if(!old||old.length!==key.length||old.some((v,i)=>v!==key[i])){await sub.unsubscribe();sub=null;}}
if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
const j=sub.toJSON();const {error}=await supa.from('admin_push_subscriptions').upsert({endpoint:j.endpoint,user_id:userId,p256dh:j.keys.p256dh,auth:j.keys.auth},{onConflict:'endpoint'});if(error)throw error;
return '알림 활성화 완료. 테스트 알림 버튼으로 확인하세요.';
}));
disable.addEventListener('click',()=>run(async()=>{const sub=await reg.pushManager.getSubscription();if(sub){const {error}=await supa.from('admin_push_subscriptions').delete().eq('endpoint',sub.endpoint).eq('user_id',userId);if(error)throw error;await sub.unsubscribe();}return '이 기기 알림을 해제했습니다.';}));
test.addEventListener('click',()=>run(async()=>{const result=await call('test');return result.sent>0?'테스트 알림을 전송했습니다. 휴대폰 알림창을 확인하세요.':'테스트 알림 전송 실패. 알림을 해제한 뒤 다시 활성화하세요.';}));
try{await refresh();}catch{set('등록 상태를 조회하지 못했습니다.');}
}