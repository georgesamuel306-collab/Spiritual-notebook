// الإيميل: بيتكتب وقت التسجيل (من غير كود تأكيد)، واسترجاع كلمة المرور بيوصل عليه
let mailOn = false, emTok = '';

async function mail(body) {
  const r = await fetch(U.replace('/rest/v1/rpc/', '/functions/v1/nb-mail'), { method: 'POST', headers: { apikey: K, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error((j && j.error) || 'تعذر الإرسال، حاول تاني');
}

const authHtmlM = authHtml;
authHtml = function () {
  let h = authHtmlM();
  if (!mailOn || S.mode == 'login') return h;
  return h.replace('<label>أب الاعتراف', '<label>الإيميل الشخصي<input id=em type=email dir=ltr autocomplete=email></label><label>أب الاعتراف')
    ;
};

const doAuthM = doAuth;
let busy = false;
doAuth = async function () {
  if (!mailOn || S.mode == 'login') return doAuthM();
  if (busy) return;
  busy = true;
  const g = i => ($(i) || {}).value || '';
  const em = g('em').trim().toLowerCase(), ph = nd(g('ph').trim());
  const sv = [...document.querySelectorAll('input.sv:checked')].map(x => x.value);
  try {
    const bad = nameErr();
    if (bad) throw new Error(bad);
    if ( ph.length < 8 || g('pw').length < 4 || !sv.length || !em) throw new Error('بيانات ناقصة');
    $('er').textContent = '';
    const r = await rpc('nb_signup', { p_name: g('nm'), p_phone: ph, p_father: g('fa'), p_services: sv, p_password: g('pw'), p_email: em });
    if (r.error) throw new Error(r.error);
    S.tok = r.token;
    localStorage.nbt = r.token;
    await load();
    S.tab = 'day';
    S.sv = { stage: null, servant: null };
    history.replaceState(cur(), '');
    render();
  } catch (e) {
    $('er').textContent = e.message;
  } finally {
    busy = false;
  }
};

const forgotM = forgot;
forgot = async function () {
  if (!mailOn) return forgotM();
  const ph = nd(($('ph').value || '').trim());
  if (ph.length < 8) return $('er').textContent = 'اكتب رقم الهاتف الأول، وبعدين دوس «نسيت كلمة المرور»';
  if (busy) return;
  busy = true;
  $('er').textContent = '...';
  try {
    await mail({ action: 'forgot', phone: ph });
    $('er').textContent = 'لو الرقم مسجل وله إيميل، هتوصلك كلمة مرور مؤقتة (بص كمان في Spam).';
  } catch (e) {
    $('er').textContent = e.message;
  }
  busy = false;
};

// الخدام المسجلين قبل كده يضيفوا الإيميل مرة واحدة
function emailShow() {
  if ($('ne1')) return;
  const s = document.createElement('div');
  s.id = 'ne1';
  s.style.cssText = 'position:fixed;inset:0;background:var(--bg);z-index:24;overflow:auto;padding:30px 14px';
  s.innerHTML = '<div class=card style="max-width:560px;margin:0 auto"><h3>ضيف الإيميل بتاعك</h3><p class=m>عشان لو نسيت كلمة المرور توصلك عليه.</p><label>الإيميل الشخصي<input id=em2 type=email dir=ltr autocomplete=email></label><div class=er id=ee></div><button class=btn onclick=emailSave()>حفظ</button><p class=m style="text-align:center"><a onclick="$(\'ne1\').remove()">بعدين</a></p></div>';
  document.body.appendChild(s);
}
async function emailSave() {
  try {
    const ok = await rpc('nb_email_set', { tok: S.tok, p_email: $('em2').value.trim() });
    if (!ok) return $('ee').textContent = 'اكتب إيميل صحيح';
    $('ne1').remove();
    toast('تم حفظ الإيميل ✓');
  } catch (e) {
    $('ee').textContent = e.message;
  }
}

const renderM = render;
render = function () {
  renderM();
  if (!D) {
    emTok = '';
    const x = $('ne1');
    if (x) x.remove();
    return;
  }
  if (emTok != S.tok) {
    emTok = S.tok;
    rpc('nb_need_email', { tok: S.tok }).then(m => { if (m && D) emailShow(); }).catch(() => { emTok = ''; });
  }
};
rpc('nb_mail_on').then(v => {
  mailOn = v;
  if (v && !D && S.mode != 'login') render();
}).catch(() => {});
// أول عرض لصفحة الدخول بيحصل قبل تحميل الملف ده، فبنعيده عشان «نسيت كلمة المرور» تظهر
if (D || !S.tok) render();
