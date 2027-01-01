// حسابي: الخادم يعدّل بياناته، والمشرف يعدّل ويوقف ويرجّع الخدام
(() => {
  const css = document.createElement('style');
  css.textContent = `#ac{position:fixed;inset:0;background:var(--bg);z-index:25;overflow:auto;padding:0 0 40px}
#ac .in{max-width:560px;margin:0 auto;padding:0 14px}
.atop{display:flex;align-items:center;justify-content:space-between;padding:14px 0 10px}.atop b{font-size:18px;color:var(--t)}.atop i{width:40px}
.ab{border:0;background:var(--card);color:var(--b);width:40px;height:40px;border-radius:50%;font-size:20px;font-weight:800;box-shadow:0 2px 10px rgba(15,52,96,.1)}
.ahero{background:linear-gradient(135deg,var(--d),var(--b) 60%,var(--b2));color:#fff;border-radius:24px;padding:24px 16px 20px;text-align:center;box-shadow:0 8px 24px rgba(15,52,96,.25)}
.av{width:78px;height:78px;border-radius:50%;margin:0 auto 10px;background:#fff;color:var(--d);border:3px solid var(--g);display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:800}
.ahero h2{margin:0;font-size:20px}.abadge{display:inline-block;margin:8px 0 4px;padding:2px 14px;border-radius:12px;background:rgba(255,255,255,.18);font-size:13px;font-weight:700}
.aph{font-size:14px;opacity:.85}
.asec{margin:20px 6px 8px;font-size:13px;font-weight:800;color:var(--mut)}
.alist{background:var(--card);border-radius:20px;overflow:hidden;box-shadow:0 4px 18px rgba(15,52,96,.08)}
.arow{display:flex;align-items:center;gap:12px;width:100%;border:0;border-bottom:1px solid var(--line);background:none;padding:13px 14px;font:inherit;color:var(--ink);text-align:right}
.arow:last-child{border-bottom:0}.arow:active{background:var(--soft)}
.ai{width:40px;height:40px;border-radius:12px;background:var(--chip);display:flex;align-items:center;justify-content:center;font-size:19px;flex:none}
.at{flex:1;min-width:0}.at small{display:block;color:var(--mut);font-size:12px;font-weight:700}.at b{display:block;font-size:15px;color:var(--ink);overflow-wrap:anywhere}
.ac2{color:var(--mut);font-size:22px;flex:none}
.alo{width:100%;margin-top:20px;border:0;border-radius:18px;padding:14px;background:var(--card);color:var(--errc);font:inherit;font-weight:800;font-size:16px;box-shadow:0 4px 18px rgba(15,52,96,.08)}
#as{position:fixed;inset:0;background:rgba(10,30,60,.5);z-index:30;display:flex;align-items:flex-end;animation:fi .2s}
.asb{background:var(--bg);width:100%;max-width:560px;margin:0 auto;max-height:90vh;overflow:auto;border-radius:24px 24px 0 0;padding:10px 18px 26px;animation:su .3s cubic-bezier(.2,.9,.3,1)}
.agr{width:44px;height:5px;border-radius:5px;background:var(--line);margin:0 auto 12px}
.asb h3{text-align:center;margin-bottom:4px}.asb .er{min-height:22px;margin-top:8px;font-weight:600}
.pills{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.pill{border:2px solid var(--line);background:var(--card);color:var(--ink);border-radius:20px;padding:8px 16px;font:inherit;font-weight:700;font-size:15px}
.pill.on{background:linear-gradient(135deg,var(--b),var(--b2));border-color:transparent;color:#fff}
.acts{display:flex;gap:8px;margin:10px 0}.acts button{flex:1;border:0;border-radius:14px;padding:10px 4px;font:inherit;font-weight:800;font-size:14px;background:var(--chip);color:var(--b)}
.acts .stp{background:var(--chy);color:var(--chyc)}
.off .row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid var(--line)}
.off .row button{border:0;border-radius:12px;padding:6px 14px;font:inherit;font-weight:800;font-size:13px;background:var(--chip);color:var(--b)}
.hb{display:flex;flex-direction:column;gap:6px;margin-inline-start:auto;flex:none;position:relative;z-index:1}.hb .bl,.hb .th{margin:0!important;width:38px;height:38px;font-size:18px}`;
  document.head.appendChild(css);

  const row = (ic, label, val, k) => `<button class=arow data-k='${k}' onclick=accEdit(this.dataset.k)><span class=ai>${ic}</span><span class=at><small>${label}</small><b>${esc(val)}</b></span><span class=ac2>‹</span></button>`;

  function accHtml() {
    const m = D.me;
    return `<div class=atop><button class=ab onclick=accBack() aria-label='رجوع'>→</button><b>حسابي</b><i></i></div>
<div class=ahero><div class=av>${esc((m.name || '?').trim().charAt(0))}</div><h2>${esc(m.name)}</h2><span class=abadge>${m.role == 'supervisor' ? 'مشرف' : 'خادم'}</span>${m.amin_of && m.amin_of.length ? `<br><span class=abadge>🔰 أمين خدمة: ${esc(m.amin_of.join('، '))}</span>` : ''}<div class=aph>📞 <bdi dir=ltr>${esc(m.phone)}</bdi></div></div>
<p class=asec>البيانات الشخصية</p>
<div class=alist>${row('👤', 'الاسم', m.name, 'name')}${row('⛪', 'أب الاعتراف', m.confession_father, 'father')}${row('📖', 'الخدمة', (m.services || []).join('، '), 'services')}${m.email || mailOn ? row('✉️', 'الإيميل', m.email || 'لسه ما اتسجلش', 'email') : ''}</div>
<p class=asec>الأمان</p>
<div class=alist>${row('🔑', 'كلمة المرور', '••••••••', 'pw')}</div>
<button class=alo onclick='accClose();history.state&&history.state.acc?history.replaceState(cur(),""):0;out()'>تسجيل الخروج</button>`;
  }

  function show() {
    let o = $('ac');
    if (!o) { o = document.createElement('div'); o.id = 'ac'; document.body.appendChild(o); }
    o.innerHTML = '<div class=in>' + accHtml() + '</div>';
  }
  window.accShow = show;
  window.accClose = () => { sheetClose(); const o = $('ac'); if (o) o.remove(); };
  window.accOpen = () => {
    // زرار الرجوع في الموبايل يقفل الصفحة بدل ما يخرج من التطبيق
    history.pushState(Object.assign(cur(), { d: (history.state && history.state.d || 0) + 1, acc: 1 }), '');
    show();
  };
  window.accBack = () => { if (history.state && history.state.acc) history.back(); else accClose(); };
  addEventListener('popstate', () => { if ($('ac')) accClose(); });

  // ورقة التعديل اللي بتطلع من تحت
  function sheetClose() { const x = $('as'); if (x) x.remove(); }
  function sheet(title, body, save) {
    sheetClose();
    const s = document.createElement('div');
    s.id = 'as';
    s.onclick = e => { if (e.target == s) sheetClose(); };
    s.innerHTML = `<div class=asb><div class=agr></div><h3>${title}</h3>${body}<div class=er id=aer></div>${save ? `<button class=btn onclick=${save}()>حفظ</button>` : ''}</div>`;
    document.body.appendChild(s);
    const i = s.querySelector('input');
    if (i) i.focus();
  }
  window.accEdit = function (k) {
    const m = D.me;
    if (k == 'name') sheet('الاسم', `<label>الاسم ثلاثي بالعربي<input id=an value='${esc(m.name)}'></label>`, 'accSaveName');
    else if (k == 'father') sheet('أب الاعتراف', `<label>اسم أب الاعتراف<input id=af value='${esc(m.confession_father)}'></label>`, 'accSaveFather');
    else if (k == 'services') sheet('الخدمة', `<p class=m style=text-align:center>اختار مرحلة أو أكتر</p><div class=pills>${SV.concat(['آباء']).map(s => `<button type=button class='pill ${(m.services || []).includes(s) ? 'on' : ''}' data-v='${s}' onclick="this.classList.toggle('on')">${s}</button>`).join('')}</div>`, 'accSaveServices');
    else if (k == 'email') sheet('الإيميل', `<div id=aem><label>الإيميل الجديد<input id=ae type=email dir=ltr autocomplete=email></label><button class=btn onclick=accMailSave()>حفظ</button></div>`);
    else sheet('كلمة المرور', `<label>الحالية<input id=po type=password></label><label>الجديدة<input id=p1 type=password></label><label>اكتبها تاني<input id=p2 type=password></label>`, 'accPw');
  };

  async function saveProfile(ch) {
    const m = D.me, n = Object.assign({ name: m.name, father: m.confession_father, services: m.services }, ch), er = $('aer');
    if (n.name.length < 3) return er.textContent = 'اكتب الاسم ثلاثي';
    if (!AR.test(n.name)) return er.textContent = 'الاسم لازم يكون بالعربي فقط';
    if (!n.father) return er.textContent = 'اكتب اسم أب الاعتراف';
    if (!n.services.length) return er.textContent = 'اختار خدمة واحدة على الأقل';
    er.textContent = '...';
    try {
      await rpc('nb_update_me', { tok: S.tok, p_name: n.name, p_father: n.father, p_services: n.services });
      await load();
      sheetClose();
      render();
      show();
      toast('✓ تم الحفظ');
    } catch (e) { er.textContent = e.message; }
  }
  window.accSaveName = () => saveProfile({ name: $('an').value.trim() });
  window.accSaveFather = () => saveProfile({ father: $('af').value.trim() });
  window.accSaveServices = () => saveProfile({ services: [...document.querySelectorAll('#as .pill.on')].map(x => x.dataset.v) });

  window.accPw = async function () {
    const o = $('po').value, a = $('p1').value, b = $('p2').value, er = $('aer');
    if (!o) return er.textContent = 'اكتب كلمة المرور الحالية';
    if (a.length < 4) return er.textContent = 'كلمة المرور الجديدة قصيرة (4 على الأقل)';
    if (a != b) return er.textContent = 'الكلمتين مش زي بعض';
    try {
      await rpc('nb_change_password_me', { tok: S.tok, p_old: o, p_new: a });
      sheetClose();
      toast('✓ تم تغيير كلمة المرور');
    } catch (e) { er.textContent = e.message; }
  };

  // تغيير الإيميل (من غير كود تأكيد)
  window.accMailSave = async function () {
    try {
      const ok = await rpc('nb_email_set', { tok: S.tok, p_email: $('ae').value.trim() });
      if (!ok) return $('aer').textContent = 'اكتب إيميل صحيح';
      await load();
      sheetClose();
      show();
      toast('✓ تم تغيير الإيميل');
    } catch (e) { $('aer').textContent = e.message; }
  };

  // إيقاف الخادم وإرجاعه
  window.svStop = async function () {
    const s = SV_D.servant;
    if (!confirm('إيقاف ' + s.name + '؟\nهيختفي من المتابعة والملخصات ومش هيقدر يدخل، وبياناته القديمة هتفضل محفوظة وتقدر ترجّعه.')) return;
    try {
      await rpc('nb_sup_set_active', { tok: S.tok, p_servant: s.id, p_active: false });
      S.sv.servant = null;
      SV_D = null;
      await loadSup();
      render();
      nav();
      toast('✓ تم إيقاف الخادم');
    } catch (e) { toast(e.message); }
  };
  window.svRestore = async function (id) {
    try {
      await rpc('nb_sup_set_active', { tok: S.tok, p_servant: id, p_active: true });
      await loadSup();
      render();
      toast('✓ تم إرجاع الخادم');
    } catch (e) { toast(e.message); }
  };

  // المشرف يشوف الموقوفين لوحدهم
  let supOff = [];
  const loadSup0 = loadSup;
  loadSup = async function () {
    await loadSup0();
    supOff = sup.filter(x => x.is_active === false);
    sup = sup.filter(x => x.is_active !== false);
  };

  const supHtml0 = supHtml;
  supHtml = function () {
    let h = supHtml0();
    if (!h) return h;
    if (S.sv.servant && SV_D) return h.replace('<div class=vw id=vw>', () => '<div class=acts><button class=stp onclick=svStop()>⏸ إيقاف الخادم</button></div><div class=vw id=vw>');
    if (!S.sv.stage && supOff.length) h += `<div class='card off'><h3>⏸ الموقوفون (${supOff.length})</h3>` + supOff.map(x => `<div class=row><span>${esc(x.name)}</span><button data-i='${x.id}' onclick=svRestore(this.dataset.i)>↩️ رجّعه</button></div>`).join('') + '</div>';
    return h;
  };

  // أيقونة الحساب في الهيدر
  const render3 = render;
  render = function () {
    render3();
    const h = D && document.querySelector('header');
    if (h && !$('acb')) {
      const b = document.createElement('button');
      b.id = 'acb';
      b.className = 'th';
      b.style.marginInlineStart = '0';
      b.textContent = '👤';
      b.setAttribute('aria-label', 'حسابي');
      b.onclick = accOpen;
      h.appendChild(b);
    }
    // الأيقونات تحت بعض عشان ما تاكلش عرض الهيدر
    if (h && !h.querySelector('.hb')) {
      const w = document.createElement('div');
      w.className = 'hb';
      h.querySelectorAll('.bl,.th').forEach(x => w.appendChild(x));
      h.appendChild(w);
    }
    if (!D) accClose();
  };
  if (D) render();
})();
