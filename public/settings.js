// إعدادات التطبيق: بتتحمّل من قاعدة البيانات، والمشرف يعدّلها من "حسابي ← إعدادات التطبيق"
(() => {
  const KEY = 'nbcfg';
  let cfg = {};
  try { cfg = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}

  // بنطبّق القيم على المتغيرات اللي التطبيق بيستخدمها (الافتراضي هو القيم اللي في index.html)
  function apply(c) {
    const h = c.header;
    if (h) {
      if (h.title) T = esc(h.title);
      if (h.sub != null) T2 = esc(h.sub);
      if (h.patron != null) SP = esc(h.patron);
    }
    if (c.services && Array.isArray(c.services.list) && c.services.list.length) SV = c.services.list.slice();
  }
  apply(cfg);
  // فتح/قفل التصدير اللي المشرف حدده لشهر معيّن
  window.exState = m => (cfg['export_' + m] || {}).state || 'auto';
  window.exRange = m => cfg['export_' + m] || {};

  // كتاب كل شهر: المحفوظ للشهر ده، أو آخر شهر قبله، أو الكتاب الأساسي
  const ym = () => (typeof D != 'undefined' && D && D.me ? D.me.today : new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })).slice(0, 7);
  const BASE = Object.assign({}, MB);
  function bookFor(m) {
    const k = Object.keys(cfg).filter(x => /^book_\d{4}-\d{2}$/.test(x) && x.slice(5) <= m).sort().pop();
    const b = (k && cfg[k]) || cfg.book;
    return b && b.title && /^https:\/\//.test(b.url || '') ? { title: b.title, author: b.author || '', url: b.url } : BASE;
  }
  const mName = m => MN[+m.slice(5) - 1] + ' ' + m.slice(0, 4);

  // لو القيم اتغيرت نعيد الرسم، ومنعيدش وإحنا بنكتب في صفحة الدخول
  async function refresh() {
    try {
      const n = await rpc('nb_settings_get');
      const changed = JSON.stringify(n) != JSON.stringify(cfg);
      cfg = n;
      try { localStorage.setItem(KEY, JSON.stringify(n)); } catch (e) {}
      apply(n);
      const typing = !D && document.activeElement && document.activeElement.tagName == 'INPUT';
      if (changed && !typing && !$('ac')) render();
    } catch (e) {}
  }
  window.cfgRefresh = refresh;
  if (T !== undefined && document.querySelector('.ah, header')) render();
  refresh();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

  // ---------- شاشة إعدادات المشرف ----------
  const css = document.createElement('style');
  css.textContent = `.sver{background:var(--card);border-radius:16px;padding:12px 14px;margin-bottom:8px;box-shadow:0 2px 10px rgba(15,52,96,.06);text-align:right;width:100%;border:0;font:inherit;color:var(--ink)}
.sver b{display:block;font-size:13px;color:var(--b);margin-bottom:4px}.sver span{display:block;font-size:14px;line-height:1.8}
.sadd{width:100%;border:2px dashed var(--b);background:none;color:var(--b);border-radius:16px;padding:12px;font:inherit;font-weight:800;margin:8px 0}
.asb textarea{width:100%;min-height:110px;font:inherit;border:2px solid var(--line);border-radius:12px;padding:10px;background:var(--card);color:var(--ink);box-sizing:border-box}
.hb:has(#seb){display:grid!important;grid-template-columns:repeat(2,auto);gap:6px!important}
.scards{display:flex;flex-direction:column;gap:14px;margin-top:8px}
.sdel{background:var(--chy)!important;color:var(--chyc)!important;margin-top:8px}`;
  document.head.appendChild(css);

  const row = (ic, label, val, k) => `<button class=arow data-k='${k}' onclick=setEdit(this.dataset.k)><span class=ai>${ic}</span><span class=at><small>${label}</small><b>${esc(val)}</b></span><span class=ac2>‹</span></button>`;
  const page = h => { const o = $('ac'); if (o) { o.innerHTML = '<div class=in>' + h + '</div>'; o.scrollTop = 0; } };
  const sheetClose = () => { const x = $('as'); if (x) x.remove(); };
  function sheet(title, body, save, del) {
    sheetClose();
    const s = document.createElement('div');
    s.id = 'as';
    s.onclick = e => { if (e.target == s) sheetClose(); };
    s.innerHTML = `<div class=asb><div class=agr></div><h3>${title}</h3>${body}<div class=er id=aer></div><button class=btn onclick=${save}()>حفظ</button>${del ? `<div class=acts><button class=sdel onclick=${del}()>🗑 حذف</button></div>` : ''}</div>`;
    document.body.appendChild(s);
    const i = s.querySelector('input,textarea');
    if (i) i.focus();
  }
  const cur2 = () => ({
    header: Object.assign({ title: '', sub: '', patron: '' }, cfg.header),
    book: Object.assign({ title: '', author: '', url: '' }, cfg.book)
  });
  async function save(key, val, after) {
    const er = $('aer');
    er.textContent = '...';
    try {
      await rpc('nb_settings_set', { tok: S.tok, p_key: key, p_value: val });
      await refresh();
      sheetClose();
      if (after) await after(); else settingsHome();
      toast('✓ تم الحفظ');
    } catch (e) { er.textContent = e.message == 'unauth' ? 'غير مسموح' : e.message; }
  }

  // ---------- فتح وقفل التصدير لكل شهر ----------
  const EXL = { auto: 'تلقائي', open: 'مفتوح', closed: 'مقفول', range: '📅 بالتاريخ' };
  function exSummary() {
    const o = exOpen();
    return o.length ? 'مفتوح دلوقتي: ' + o.map(mName).join('، ') : 'مقفول دلوقتي';
  }
  let exPick = 'auto';
  const nextMo = () => new Date(Date.UTC(+ym().slice(0, 4), +ym().slice(5), 1)).toISOString().slice(0, 7);
  function exSheet(m) {
    const list = [];
    let [y, n] = START.split('-').map(Number);
    for (;;) {
      const v = y + '-' + String(n).padStart(2, '0');
      if (v > nextMo()) break;
      list.unshift(v);
      if (++n > 12) { n = 1; y++; }
    }
    exPick = exState(m);
    const r = exRange(m), def = exAuto(m), from = r.from || def[0], to = r.to || def[1];
    sheet('تصدير النوتة', `<label>الشهر<select id=sxm onchange=exMonth(this.value) style='width:100%;font:inherit;padding:10px;border-radius:12px;border:2px solid var(--line);background:var(--card);color:var(--ink)'>${list.map(v => `<option value='${v}' ${v == m ? 'selected' : ''}>${mName(v)}${exState(v) == 'auto' ? '' : ' · ' + EXL[exState(v)]}</option>`).join('')}</select></label><div class=pills style='justify-content:center'>${Object.keys(EXL).map(k => `<button type=button class='pill ${k == exPick ? 'on' : ''}' data-v='${k}' onclick=exSet(this)>${EXL[k]}</button>`).join('')}</div><div id=sxr ${exPick == 'range' ? '' : 'hidden'}><label>من يوم<input type=date id=sxf value='${from}'></label><label>لحد يوم<input type=date id=sxt value='${to}'></label></div><p class=m>تلقائي: بيفتح من آخر جمعة في الشهر لأول جمعة في الشهر الجديد. "مفتوح" و"مقفول" بيفضلوا لحد ما تغيّرهم. "بالتاريخ": مفتوح في الأيام اللي تحددها بس (من الأول للآخر).</p>`, 'setSaveExport');
  }
  window.exMonth = m => exSheet(m);
  window.exSet = b => { exPick = b.dataset.v; document.querySelectorAll('#as .pill').forEach(p => p.classList.toggle('on', p == b)); $('sxr').hidden = exPick != 'range'; };
  window.setSaveExport = () => {
    const v = { state: exPick };
    if (exPick == 'range') {
      v.from = $('sxf').value;
      v.to = $('sxt').value;
      if (!v.from || !v.to) return $('aer').textContent = 'اختار تاريخ البداية والنهاية';
      if (v.from > v.to) return $('aer').textContent = 'تاريخ البداية لازم يكون قبل النهاية';
    }
    return save('export_' + $('sxm').value, v);
  };

  // ---------- إعلان المشرف ----------
  const nz = () => Object.assign({ on: '0', text: '', v: '0' }, cfg.notice);
  const hidden = () => { try { return localStorage.getItem('nbn_hide'); } catch (e) { return ''; } };
  function noticeHtml() {
    const n = nz();
    if (n.on != '1' || !n.text || hidden() == n.v) return '';
    return `<div class=card id=ntc style="border:2px solid var(--g);position:relative"><button onclick=noticeHide() aria-label='إخفاء' style="position:absolute;top:6px;inset-inline-start:8px;border:0;background:none;font-size:18px;color:var(--mut)">✕</button><div class=g style="margin:0">📢 إعلان</div><p style="margin:6px 0 0;line-height:2;font-weight:700;white-space:pre-line">${esc(n.text)}</p></div>`;
  }
  window.noticeHide = () => { try { localStorage.setItem('nbn_hide', nz().v); } catch (e) {} const c = $('ntc'); if (c) c.remove(); };
  const dayHtml5 = dayHtml;
  // الكتاب اللي بيظهر هو كتاب شهر اليوم المفتوح
  dayHtml = function () { MB = bookFor(String(sel || ym()).slice(0, 7)); return noticeHtml() + dayHtml5(); };

  // الصفحة الرئيسية للإعدادات
  window.settingsHome = function () {
    const c = cur2();
    page(`<div class=atop><button class=ab onclick=accBack() aria-label='رجوع'>→</button><b>إعدادات التطبيق</b><i></i></div>
<div class=scards><div class=alist>${row('👥', 'الحسابات والصلاحيات', 'تعيين مشرف أو أمين خدمة، ومسح حساب', 'people')}</div>
<div class=alist>${row('📖', 'الكتاب الروحي الشهري · ' + mName(ym()), bookFor(ym()).title + (bookFor(ym()).author ? ' - ' + bookFor(ym()).author : ''), 'book')}</div>
<div class=alist>${row('📥', 'تصدير النوتة', exSummary(), 'export')}</div>
<div class=alist>${row('📢', 'إعلان للخدام', nz().on == '1' && nz().text ? nz().text : 'مفيش إعلان', 'notice')}</div>
<div class=alist>${row('🧩', 'المراحل والخدمات', SV.length + ' خدمة', 'services')}</div>
<div class=alist>${row('📜', 'آية اليوم', 'عرض وتعديل وإضافة', 'verses')}</div></div>
<p class=m style='margin:14px 6px'>التعديلات بتظهر للخدام تلقائي عند فتح التطبيق.</p>`);
  };

  window.setEdit = function (k) {
    const c = cur2();
    if (k == 'book') bookSheet(ym());
    else if (k == 'export') exSheet((exOpen()[0]) || ym());
    else if (k == 'notice') { const n = nz(); sheet('إعلان للخدام', `<label>نص الإعلان<textarea id=sn1>${esc(n.text)}</textarea></label><label class=c4 style='margin-top:10px'><input type=checkbox id=sn2 ${n.on == '1' ? 'checked' : ''}>إظهار الإعلان للخدام</label><p class=m>بيظهر في أول صفحة اليوم، والخادم يقدر يخفيه من عنده. لو غيّرت النص بيظهر تاني للكل. للشيل: شيل علامة الإظهار واحفظ.</p>`, 'setSaveNotice'); }
    else if (k == 'services') svcPage();
    else if (k == 'people') peopleOpen();
    else versesOpen();
  };
  // اختيار الشهر: من أول شهر في النوتة لحد سنة قدام
  function bookSheet(m) {
    const now = ym(), list = [];
    let [y, n] = START.split('-').map(Number);
    const end = (+now.slice(0, 4) + 1) + now.slice(4);
    for (;;) {
      const v = y + '-' + String(n).padStart(2, '0');
      if (v > end) break;
      list.push(v);
      if (++n > 12) { n = 1; y++; }
    }
    const b = bookFor(m);
    sheet('الكتاب الروحي الشهري', `<label>الشهر<select id=sbm onchange=bookMonth(this.value) style='width:100%;font:inherit;padding:10px;border-radius:12px;border:2px solid var(--line);background:var(--card);color:var(--ink)'>${list.map(v => `<option value='${v}' ${v == m ? 'selected' : ''}>${mName(v)}${cfg['book_' + v] ? ' ✓' : ''}</option>`).join('')}</select></label><label>اسم الكتاب<input id=sb1 value='${esc(b.title)}'></label><label>المؤلف<input id=sb2 value='${esc(b.author)}'></label><label>لينك القراءة والتحميل<input id=sb3 dir=ltr value='${esc(b.url)}' placeholder='https://'></label><p class=m>انسخ لينك الملف من Google Drive (مشاركة ← أي شخص معه الرابط). لو شهر ملوش كتاب، بيفضل كتاب الشهر اللي قبله.</p>`, 'setSaveBook');
    const f = document.querySelector('#as input');
    if (f) f.blur();
  }
  window.bookMonth = m => bookSheet(m);
  window.setSaveBook = () => save('book_' + $('sbm').value, { title: $('sb1').value.trim(), author: $('sb2').value.trim(), url: $('sb3').value.trim() });

  window.setSaveNotice = () => save('notice', { on: $('sn2').checked ? '1' : '0', text: $('sn1').value.trim() });

  // ---------- المراحل والخدمات ----------
  const svList = () => (cfg.services && cfg.services.list && cfg.services.list.length ? cfg.services.list : SV).slice();
  function svcPage() {
    const L = svList();
    page(`<div class=atop><button class=ab onclick=settingsHome() aria-label='رجوع'>→</button><b>المراحل والخدمات</b><i></i></div>
<p class=m style='margin:0 6px 8px'>الترتيب هنا هو ترتيب الظهور في المتابعة والملخصات. "آباء" خدمة ثابتة بتفضل لوحدها.</p>
<button class=sadd onclick=svcEdit(-1)>＋ إضافة خدمة</button>` +
      L.map((x, i) => `<div class=sver style='display:flex;align-items:center;gap:6px'><span style='flex:1'>${esc(x)}</span><button class=ab data-i='${i}' onclick=svcMove(this.dataset.i,-1) ${i == 0 ? 'disabled style=opacity:.3' : ''}>↑</button><button class=ab data-i='${i}' onclick=svcMove(this.dataset.i,1) ${i == L.length - 1 ? 'disabled style=opacity:.3' : ''}>↓</button><button class=ab data-i='${i}' onclick=svcEdit(this.dataset.i)>✎</button></div>`).join(''));
  }
  async function svcSave(list, ren) {
    await rpc('nb_services_save', { tok: S.tok, p_list: list, p_rename: ren || {} });
    await refresh();
    if (D && S.role == 'supervisor') { try { await loadSup(); } catch (e) {} }
  }
  window.svcMove = async function (i, d) {
    i = +i; d = +d;
    const L = svList(), j = i + d;
    if (j < 0 || j >= L.length) return;
    [L[i], L[j]] = [L[j], L[i]];
    try { await svcSave(L); svcPage(); } catch (e) { toast(e.message); }
  };
  let si = -1;
  window.svcEdit = function (i) {
    si = +i;
    const L = svList();
    sheet(si < 0 ? 'خدمة جديدة' : 'تعديل الخدمة', `<label>اسم الخدمة<input id=sv1 value='${esc(si < 0 ? '' : L[si])}'></label>${si < 0 ? '' : '<p class=m>لو غيّرت الاسم، بيتغير عند كل الخدام المسجلين فيها.</p>'}`, 'svcSaveOne', si < 0 ? null : 'svcDel');
  };
  window.svcSaveOne = async function () {
    const v = $('sv1').value.trim(), L = svList(), er = $('aer');
    if (!v) return er.textContent = 'اكتب اسم الخدمة';
    er.textContent = '...';
    try {
      if (si < 0) L.push(v); else { const o = L[si]; L[si] = v; await svcSave(L, o == v ? {} : { [o]: v }); sheetClose(); svcPage(); return toast('✓ تم الحفظ'); }
      await svcSave(L);
      sheetClose();
      svcPage();
      toast('✓ تم الحفظ');
    } catch (e) { er.textContent = e.message; }
  };
  window.svcDel = async function () {
    const L = svList(), x = L[si];
    if (!confirm('حذف «' + x + '»؟ (مش هينفع لو فيه خدام مسجلين فيها)')) return;
    L.splice(si, 1);
    try { await svcSave(L); sheetClose(); svcPage(); toast('✓ تم الحذف'); } catch (e) { $('aer').textContent = e.message; }
  };

  // ---------- الحسابات والصلاحيات ----------
  let P = [], pq = '', pi = null;
  async function peopleOpen() {
    try { P = await rpc('nb_accounts', { tok: S.tok }); } catch (e) { return toast(e.message); }
    pq = '';
    peoplePage();
  }
  const peopleList = () => P.filter(x => arNorm(x.name + ' ' + x.phone).includes(arNorm(pq))).map(x => `<button class=sver data-i='${x.id}' onclick=personEdit(this.dataset.i)><b>${x.role == 'supervisor' ? '⭐ مشرف' : 'خادم'}${x.active ? '' : ' · موقوف'}${x.me ? ' · أنت' : ''}</b><span>${esc(x.name)}</span><span class=m><bdi dir=ltr>${esc(x.phone)}</bdi> · ${esc((x.services || []).join('، '))}</span>${x.amin && x.amin.length ? `<span class='chp y'>🔰 أمين خدمة: ${esc(x.amin.join('، '))}</span>` : ''}</button>`).join('') || '<p class=m>مفيش حساب بالاسم ده</p>';
  function peoplePage() {
    page(`<div class=atop><button class=ab onclick=settingsHome() aria-label='رجوع'>→</button><b>الحسابات (${P.length})</b><i></i></div>
<label>ابحث بالاسم أو الرقم<input id=pq value='${esc(pq)}' oninput=peopleFind(this.value)></label><div id=pl style='margin-top:10px'>${peopleList()}</div>`);
  }
  window.peopleFind = v => { pq = v.trim(); $('pl').innerHTML = peopleList(); };
  window.personEdit = function (i) {
    const x = P.find(y => y.id == i);
    if (!x) return;
    pi = x;
    const up = x.role != 'supervisor';
    sheetClose();
    const s = document.createElement('div');
    s.id = 'as';
    s.onclick = e => { if (e.target == s) sheetClose(); };
    // أمين الخدمة: ينفع لأي خادم أو مشرف (حتى نفسك) ما عدا الآباء
    const am = x.amin || [];
    const fathers = (x.services || []).every(v => v == 'آباء');
    const amin = x.active && !fathers ? `<button class=btn onclick=aminEdit()>🔰 ${am.length ? 'تعديل خدمات الأمانة' : 'تعيين أمين خدمة'}</button>` : '';
    const rest = x.me ? '' : (up && !x.active ? '<p class=m>الحساب موقوف. رجّعه الأول عشان تقدر تعينه مشرف أو أمين خدمة.</p>' : `<button class=btn onclick=personRole()>${up ? '⭐ تعيين مشرف' : 'شيل الإشراف'}</button>`) + (up ? '<div class=acts><button class=sdel onclick=personDel()>🗑 مسح الحساب نهائيًا</button></div>' : '<p class=m>عشان تمسح الحساب ده، شيل الإشراف الأول.</p>');
    s.innerHTML = `<div class=asb><div class=agr></div><h3>${esc(x.name)}</h3>${am.length ? `<p class=m style=text-align:center>🔰 أمين خدمة: ${esc(am.join('، '))}</p>` : ''}${(x.assist || []).length ? `<p class=m style=text-align:center>🤝 أمين مساعد: ${esc(x.assist.join('، '))}</p>` : ''}<div class=er id=aer></div>${amin}${am.length ? '<div class=acts><button class=stp onclick=aminDel()>شيل صفة أمين الخدمة</button></div>' : ''}${amin ? `<button class=btn onclick=assistEdit()>🤝 ${(x.assist || []).length ? 'تعديل الأمين المساعد' : 'تعيين أمين مساعد (اختياري)'}</button>` : ''}${(x.assist || []).length ? '<div class=acts><button class=stp onclick=assistDel()>شيل صفة الأمين المساعد</button></div>' : ''}${rest}</div>`;
    document.body.appendChild(s);
  };
  async function personDo(f, a, done) {
    const er = $('aer');
    er.textContent = '...';
    document.querySelectorAll('#as button').forEach(b => b.disabled = true);
    try {
      await rpc(f, Object.assign({ tok: S.tok, p_servant: pi.id }, a));
      P = await rpc('nb_accounts', { tok: S.tok });
      sheetClose();
      peoplePage();
      toast(done);
      try { if (pi.me) await load(); await loadSup(); render(); } catch (e) {}
    } catch (e) {
      er.textContent = e.message;
      document.querySelectorAll('#as button').forEach(b => b.disabled = false);
    }
  }
  window.aminEdit = function () {
    const am = pi.amin || [];
    sheet('أمين خدمة · ' + esc(pi.name), `<div class=pills>${svList().map(v => `<button type=button class='pill ${am.includes(v) ? 'on' : ''}' data-v='${esc(v)}' onclick="this.classList.toggle('on')">${esc(v)}</button>`).join('')}</div>`, 'aminSave');
  };
  window.aminSave = function () {
    const v = [...document.querySelectorAll('#as .pill.on')].map(x => x.dataset.v);
    if (!v.length) return $('aer').textContent = 'اختار خدمة واحدة على الأقل';
    personDo('nb_set_amin', { p_services: v }, '✓ تم تعيين أمين الخدمة');
  };
  window.aminDel = function () {
    if (!confirm('شيل صفة أمين الخدمة من ' + pi.name + '؟')) return;
    personDo('nb_set_amin', { p_services: [] }, '✓ تم شيل الصفة');
  };
  window.assistEdit = function () {
    const as = pi.assist || [];
    sheet('أمين مساعد · ' + esc(pi.name), `<p class=m>الأمين المساعد ليه نفس مهام أمين الخدمة. اختياري.</p><div class=pills>${svList().map(v => `<button type=button class='pill ${as.includes(v) ? 'on' : ''}' data-v='${esc(v)}' onclick="this.classList.toggle('on')">${esc(v)}</button>`).join('')}</div>`, 'assistSave');
  };
  window.assistSave = function () {
    const v = [...document.querySelectorAll('#as .pill.on')].map(x => x.dataset.v);
    personDo('nb_set_assist', { p_services: v }, '✓ تم تعيين الأمين المساعد');
  };
  window.assistDel = function () {
    if (!confirm('شيل صفة الأمين المساعد من ' + pi.name + '؟')) return;
    personDo('nb_set_assist', { p_services: [] }, '✓ تم شيل الصفة');
  };
  window.personRole = function () {
    const up = pi.role != 'supervisor';
    if (!confirm(up ? 'تعيين ' + pi.name + ' مشرف؟\nهيقدر يشوف نوت كل الخدام ويعدّل الإعدادات ويمسح حسابات.' : 'شيل الإشراف من ' + pi.name + '؟')) return;
    personDo('nb_set_role', { p_role: up ? 'supervisor' : 'servant' }, '✓ تم تغيير الصلاحية');
  };
  window.personDel = function () {
    if (!confirm('مسح حساب ' + pi.name + ' نهائيًا؟\nنوتته وتعليقاته وتسليماته كلها هتتمسح ومش هترجع.\nلو عايز توقفه بس، استخدم «إيقاف الخادم».')) return;
    const t = prompt('للتأكيد اكتب رقم تليفونه: ' + pi.phone);
    if (t === null) return;
    if (t.trim() != pi.phone) return toast('الرقم مش مطابق، ما اتمسحش حاجة');
    personDo('nb_delete_servant', {}, '✓ تم مسح الحساب');
  };

  // ---------- الآيات ----------
  let V = [];
  async function versesOpen() {
    try { V = await rpc('nb_verses_list', { tok: S.tok }); } catch (e) { return toast(e.message); }
    versesPage();
  }
  function versesPage() {
    page(`<div class=atop><button class=ab onclick=settingsHome() aria-label='رجوع'>→</button><b>آية اليوم (${V.length})</b><i></i></div>
<p class=m style='margin:0 6px 8px'>الآية بتتغير كل يوم بالترتيب. لو زوّدت أو شلت آيات الترتيب بيتغير.</p>
<button class=sadd onclick=verseEdit(-1)>＋ إضافة آية</button>` +
      V.map(v => `<button class=sver data-i='${v.i}' onclick=verseEdit(this.dataset.i)><b>${esc(v.ref)}</b><span>${esc(v.body)}</span></button>`).join(''));
  }
  let vi = null;
  window.verseEdit = function (i) {
    i = +i;
    vi = i < 0 ? null : i;
    const v = vi == null ? { body: '', ref: '' } : V.find(x => x.i == vi) || { body: '', ref: '' };
    sheet(vi == null ? 'آية جديدة' : 'تعديل الآية', `<label>نص الآية<textarea id=vb>${esc(v.body)}</textarea></label><label>مكانها (مثال: سفر المزامير 23: 1)<input id=vr value='${esc(v.ref)}'></label>`, 'verseSave', vi == null ? null : 'verseDel');
  };
  window.verseSave = async function () {
    const er = $('aer');
    er.textContent = '...';
    try {
      await rpc('nb_verse_save', { tok: S.tok, p_i: vi, p_body: $('vb').value.trim(), p_ref: $('vr').value.trim() });
      V = await rpc('nb_verses_list', { tok: S.tok });
      sheetClose();
      versesPage();
      toast('✓ تم الحفظ');
    } catch (e) { er.textContent = e.message; }
  };
  window.verseDel = async function () {
    if (!confirm('حذف الآية دي؟')) return;
    try {
      await rpc('nb_verse_delete', { tok: S.tok, p_i: vi });
      V = await rpc('nb_verses_list', { tok: S.tok });
      sheetClose();
      versesPage();
      toast('✓ تم الحذف');
    } catch (e) { $('aer').textContent = e.message; }
  };

  // أيقونة الترس في الهيدر (للمشرف بس)
  window.settingsOpen = () => { accOpen(); settingsHome(); };
  const render4 = render;
  render = function () {
    render4();
    const h = D && D.me.role == 'supervisor' && document.querySelector('header');
    if (h && !$('seb')) {
      const b = document.createElement('button');
      b.id = 'seb';
      b.className = 'th';
      b.style.marginInlineStart = '0';
      b.textContent = '⚙️';
      b.setAttribute('aria-label', 'إعدادات التطبيق');
      b.onclick = settingsOpen;
      (h.querySelector('.hb') || h).appendChild(b);
    }
  };
  if (D) render();
})();
