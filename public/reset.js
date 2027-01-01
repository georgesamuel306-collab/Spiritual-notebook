let mcTok = '';

const authHtml0 = authHtml;
authHtml = function () {
  const h = authHtml0();
  if (S.mode != 'login') return h;
  return h.replace('<div class=er id=er></div>', '<p class=m style="text-align:center;margin:10px 0 0"><a style="color:var(--b);font-weight:700" onclick=forgot()>نسيت كلمة المرور؟</a></p><div class=er id=er></div>');
};
function forgot() {
  $('er').textContent = 'استرجاع كلمة المرور مش متاح دلوقتي، حاول بعدين';
}

function newPwShow() {
  if ($('np')) return;
  const s = document.createElement('div');
  s.id = 'np';
  s.style.cssText = 'position:fixed;inset:0;background:var(--bg);z-index:25;overflow:auto;padding:30px 14px';
  s.innerHTML = '<div class=card style="max-width:560px;margin:0 auto"><h3>اختار كلمة مرور جديدة</h3><label>كلمة المرور الجديدة<input id=n1 type=password></label><label>اكتبها تاني<input id=n2 type=password></label><div class=er id=ne></div><button class=btn onclick=newPwSave()>حفظ</button></div>';
  document.body.appendChild(s);
}
async function newPwSave() {
  const a = $('n1').value, b = $('n2').value;
  if (a.length < 4) return $('ne').textContent = 'كلمة المرور قصيرة (4 على الأقل)';
  if (a != b) return $('ne').textContent = 'الكلمتين مش زي بعض';
  try {
    await rpc('nb_change_password', { tok: S.tok, p_password: a });
    $('np').remove();
    toast('تم تغيير كلمة المرور ✓');
  } catch (e) {
    $('ne').textContent = e.message;
  }
}

const render1 = render;
render = function () {
  render1();
  if (!D) {
    mcTok = '';
    const x = $('np');
    if (x) x.remove();
    return;
  }
  if (mcTok != S.tok) {
    mcTok = S.tok;
    rpc('nb_must_change', { tok: S.tok }).then(m => { if (m && D) newPwShow(); }).catch(() => { mcTok = ''; });
  }
};
if (D) render();

// حفظ النوتة: يتحدث فوراً مع كل تعديل، واليوم الفاضي ما يتحسبش
const pend = {};
let saveQ = Promise.resolve();
save = function () {
  const day = sel, old = D.E[day] || {}, d = {};
  ['fasting', 'bakir', 'ghroub', 'nom', 'other_prayer', 'mass', 'communion', 'confession'].forEach(k => d[k] = $(k).checked);
  d.metanoias = $('met') ? +($('met').value || 0) : (old.metanoias || 0);
  d.bible = cnt('ot') + cnt('nt') > 0 ? JSON.stringify(B) : leg;
  d.books = $('bookck').checked ? (old.books || '').trim() || bkName() : '';
  const empty = !Object.keys(d).some(k => typeof d[k] == 'string' ? d[k].trim() : d[k]);
  // نحدث الصفحة على طول من غير ما نستنى السيرفر
  if (empty) delete D.E[day];
  else D.E[day] = Object.assign({ day: day }, d);
  const b = document.querySelectorAll('.d')[+day.slice(8) - 1];
  if (b) b.classList.toggle('has', !empty);
  $('st').textContent = '...';
  const p = pend[day] || (pend[day] = { wasB: !!old.bible });
  clearTimeout(p.tmr);
  p.d = d;
  NB.put(day, d); // يتحفظ على الموبايل فوراً
  p.tmr = setTimeout(() => saveSend(day), 500);
};
function saveSend(day) {
  const p = pend[day];
  if (!p) return;
  clearTimeout(p.tmr);
  delete pend[day];
  // الطلبات بتتبعت بالترتيب عشان تعديل قديم ما يغطيش على الجديد
  saveQ = saveQ.then(async () => {
    try {
      const bad = await NB.flush(U, K), no = bad.find(x => x.day == day);
      bad.filter(x => x.day != day).forEach(x => toast('تعذر حفظ يوم ' + fmt(x.day)));
      if (no) throw new Error(no.message);
      if ($('st') && day == sel && !pend[day]) $('st').textContent = NB.count() ? '📱 محفوظ على الموبايل، هيترفع لما النت يرجع' : '✓ تم الحفظ';
      if (!p.wasB && p.d.bible) {
        conf();
        toast('تعيش وتقرأ ❤️📖');
      }
    } catch (e) {
      if ($('st') && day == sel) $('st').textContent = 'تعذر الحفظ: ' + e.message;
      else toast('تعذر حفظ يوم ' + fmt(day));
    }
  });
}
const saveFlush = () => Object.keys(pend).forEach(saveSend);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveFlush(); });
const go0 = go;
go = async function (t) {
  saveFlush();
  await saveQ;
  return go0(t);
};
