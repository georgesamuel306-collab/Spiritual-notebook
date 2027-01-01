const cday = t => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const PS = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const IOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
let pKey = null, pOn = false, pSaved = '';
const b64 = s => Uint8Array.from(atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
function bellIcon() {
  const b = $('bl');
  if (b) b.textContent = pOn ? '🔔' : '🔕';
  const c = $('cmn');
  if (c) c.hidden = pOn;
}
async function pushSync() {
  if (!PS || !D) return;
  try {
    const reg = await navigator.serviceWorker.register('/sw.js');
    if (!pKey) pKey = await rpc('nb_push_key');
    const sub = await reg.pushManager.getSubscription();
    pOn = !!sub && Notification.permission == 'granted';
    if (pOn && pSaved != S.tok) {
      await rpc('nb_push_save', { tok: S.tok, p_sub: sub.toJSON() });
      pSaved = S.tok;
    }
  } catch (e) {}
  bellIcon();
}
function bellClose() {
  const x = $('rm');
  if (x) x.remove();
}
async function bellOpen() {
  let t;
  try {
    t = await rpc('nb_remind_get', { tok: S.tok });
  } catch (e) {
    return toast('تعذر فتح التذكير، حاول مرة أخرى');
  }
  bellClose();
  const s = document.createElement('div');
  s.id = 'rm';
  s.style.cssText = 'position:fixed;inset:0;background:rgba(10,30,60,.5);z-index:10;display:flex;align-items:flex-end';
  s.onclick = e => { if (e.target == s) bellClose(); };
  let body;
  if (PS) body = '<p style="margin:0;font-weight:700">' + (pOn ? '🔔 التذكير شغال' : '🔕 التذكير مقفول') + '</p><label>ميعاد التذكير (بتوقيت القاهرة)<input type=time id=rt onchange=bellTime()></label><button class=btn id=rb onclick=' + (pOn ? 'pushOff()' : 'pushOn()') + '>' + (pOn ? 'إيقاف التذكير' : 'تشغيل التذكير') + '</button><p class=m>مش هيوصلك تذكير لو سجلت في نوتة اليوم قبل الميعاد.</p><p class=m>وهيوصلك كمان إشعار لما المشرف يكتبلك تعليق 💬</p>';
  else body = '<p class=m>' + (IOS ? 'لتفعيل التذكير على الآيفون: من زر المشاركة اختر «إضافة إلى الشاشة الرئيسية» ثم افتح التطبيق من هناك' : 'المتصفح ده لا يدعم الإشعارات، افتح التطبيق من Chrome') + '</p>';
  s.innerHTML = '<div class=sb><div class=sh><button onclick=bellClose()>✕</button><b>تذكير النوتة</b><button onclick=bellClose()>تم</button></div><div class=sc>' + body + '</div></div>';
  document.body.appendChild(s);
  if ($('rt')) $('rt').value = t;
}
async function bellTime() {
  const v = $('rt').value;
  if (!v) return;
  try {
    await rpc('nb_remind_set', { tok: S.tok, p_time: v });
    toast('تم حفظ الميعاد ✓');
  } catch (e) {
    toast('تعذر حفظ الميعاد');
  }
}
async function pushOn() {
  try {
    if (await Notification.requestPermission() != 'granted') return toast('لازم تسمح بالإشعارات من إعدادات الموبايل');
    await navigator.serviceWorker.register('/sw.js');
    const reg = await navigator.serviceWorker.ready;
    if (!pKey) pKey = await rpc('nb_push_key');
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(pKey) });
    await rpc('nb_push_save', { tok: S.tok, p_sub: sub.toJSON() });
    pOn = true;
    pSaved = S.tok;
    bellIcon();
    bellOpen();
    toast('تم تشغيل التذكير ❤️');
  } catch (e) {
    toast('تعذر تشغيل التذكير، حاول مرة أخرى');
  }
}
async function pushDrop() {
  const reg = PS && await navigator.serviceWorker.getRegistration();
  const sub = reg && await reg.pushManager.getSubscription();
  if (sub) {
    await rpc('nb_push_off', { tok: S.tok, p_endpoint: sub.endpoint });
    await sub.unsubscribe();
  }
  pOn = false;
  pSaved = '';
}
async function pushOff() {
  try {
    await pushDrop();
    bellIcon();
    bellOpen();
    toast('تم إيقاف التذكير');
  } catch (e) {
    toast('تعذر إيقاف التذكير، حاول مرة أخرى');
  }
}
const render0 = render;
render = function () {
  render0();
  if (!D) return;
  bellIcon();
  if (pSaved != S.tok) pushSync();
  if (wantCm) setTimeout(openCm);
};
const out0 = out;
out = async function () {
  bellClose();
  try {
    await pushDrop();
  } catch (e) {}
  pOn = false;
  pSaved = '';
  out0();
};
addEventListener('popstate', bellClose);

// إشعار التعليقات
const cmHtml0 = cmHtml;
cmHtml = function () {
  return '<div class=card id=cmn' + (pOn ? ' hidden' : '') + '><p class=m style="margin:0">عايز يوصلك إشعار أول ما يتكتبلك تعليق؟</p><button class="btn s" onclick=bellOpen()>🔔 تفعيل الإشعارات</button></div>' + cmHtml0();
};
let wantCm = new URLSearchParams(location.search).get('tab') == 'cm';
function openCm() {
  if (!wantCm || !D) return;
  wantCm = false;
  if (location.search) history.replaceState(cur(), '', '/');
  go('cm');
}
async function cmRefresh() {
  if (!D) return;
  try {
    const t = D.me.today;
    const r = await rpc('nb_get', { tok: S.tok, p_from: t, p_to: t });
    D.comments = r.comments;
  } catch (e) {
    return;
  }
  // ما نعيدش رسم الصفحة والخادم بيكتب أو فاتح قائمة الإصحاحات
  const el = document.activeElement;
  if (wantCm) return openCm();
  if ($('sh') || (el && /^(TEXTAREA|INPUT)$/.test(el.tagName))) return;
  if (S.tab == 'cm') go('cm');
  else render();
}
if (PS) navigator.serviceWorker.addEventListener('message', e => {
  const m = e.data && e.data.nb;
  if (m == 'open-comments') wantCm = true;
  if (m) cmRefresh();
});
if (PS) navigator.serviceWorker.startMessages();
if (D) render();
