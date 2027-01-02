// الخلوات المختارة، البنود المخصصة، ومدة تذكير الاعتراف
// متوصلة بالـ RPCs الحقيقية في Supabase (nb_get, nb_save, nb_retreat_save, nb_set_confession_days,
// nb_custom_label_set, nb_service_custom_set)
(() => {
  const css = document.createElement('style');
  css.textContent = `
.ft .seg{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.ft .chip{flex:none;border:0;border-radius:12px;padding:7px 12px;font:inherit;font-size:13px;font-weight:700;background:var(--chip);color:var(--b)}
.ft .chip.on{background:linear-gradient(135deg,var(--b),var(--b2));color:#fff}
.ft .sm{margin-top:8px}
.ft .hint{font-size:12px;color:var(--mut);margin:4px 0 0}
.ft .rl{font-size:14px;margin:4px 0}
`;
  document.head.appendChild(css);

  const PRESETS = [[14, 'كل أسبوعين'], [30, 'كل شهر'], [45, 'كل شهر ونص']];
  const isSup = () => S.role === 'supervisor';
  const amins = () => D && D.me ? [...new Set([...(D.me.amin_of || []), ...(D.me.assist_of || [])])] : [];

  // تنفيذ RPC وتحديث البيانات
  async function run(fn, args, ok) {
    try {
      await rpc(fn, args);
      toast(ok);
      await load();
      render();
    } catch (e) {
      toast(e && e.message && e.message.length < 90 ? e.message : 'حصلت مشكلة، حاول تاني');
    }
  }

  // ---------- قائمة الأدمن للخلوات ----------
  let allR = null, allBusy = false;
  async function loadAllRetreats() {
    if (!isSup() || allBusy || allR) return;
    allBusy = true;
    try { allR = (await rpc('nb_retreats_all', { tok: S.tok })) || []; }
    catch (e) { allR = []; }
    allBusy = false;
    render();
  }
  window.ftToggle = (id, active) => {
    const r = allR.find(x => x.id === id);
    run('nb_retreat_save', { tok: S.tok, p_id: id, p_name: r.name, p_order: r.sort_order, p_active: active }, active ? '✓ الخلوة ظاهرة' : '✓ الخلوة اتخفت');
    allR = null;
  };
  window.ftRename = id => {
    const r = allR.find(x => x.id === id);
    const n = prompt('الاسم الجديد', r.name);
    if (!n || !n.trim() || n.trim() === r.name) return;
    run('nb_retreat_save', { tok: S.tok, p_id: id, p_name: n.trim(), p_order: r.sort_order, p_active: r.is_active }, '✓ اتعدّل الاسم');
    allR = null;
  };

  // ---------- تفاصيل اليوم: الخلوة والبنود ----------
  // ---------- الخلوات: شريط أرقام + ورقة قراءة ----------
  let RB = null, rbFail = false;
  async function rbLoad() {
    if (RB || rbFail) return RB;
    try { RB = await (await fetch('/data/retreats.json')).json(); }
    catch (e) { rbFail = true; }
    return RB;
  }
  const paras = t => esc(t || '').split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => `<p>${x}</p>`).join('');

  function dayCard() {
    if (!D || !sel) return '';
    const e = D.E[sel] || {};
    const svcLabel = Object.values((D.me && D.me.service_custom) || {}).find(Boolean);
    const myLabel = D.me && D.me.custom_label;
    return `
      <div class="ft-box" id="ftd">
        <div class=ft-head><h3>📝 تفاصيل اليوم</h3><span class=hint>الخلوة في تاب 📖</span></div>
        <div class=ft-row>
          <label class=ft-check><input type=checkbox id=ftV ${e.visitation ? 'checked' : ''}> الافتقاد</label>
          <label class=ft-grow>تدريب:<input id=ftTr value="${esc(e.training || '')}" placeholder="اكتب التدريب"></label>
        </div>
        ${myLabel ? `<label>${esc(myLabel)}<input id=ftC value="${esc(e.custom_value || '')}"></label>` : ''}
        ${svcLabel ? `<label>${esc(svcLabel)}<input id=ftS value="${esc(e.service_custom_value || '')}"></label>` : ''}
        <button class=btn onclick="ftSaveDay()">حفظ تفاصيل اليوم</button>
      </div>`;
  }

  // تاب الخلوة: اختيار الخلوة لليوم المختار + نصها
  window.rtHtml = () => {
    if (!D || !sel) return '<p class=hint style="text-align:center;padding:40px 0">اختار يوم من تاب اليوم الأول</p>';
    const e = D.E[sel] || {};
    const elsewhere = new Set((D.taken || []).filter(t => t.day !== sel).map(t => t.retreat_id));
    const cur = e.retreat_id || '';
    const discs = (D.retreats || []).map((r, i) => {
      const dis = elsewhere.has(r.id);
      return `<button type=button class="rt-disc${cur === r.id ? ' on' : ''}${dis ? ' done' : ''}" data-rid="${esc(r.id)}" title="${esc(r.name)}" ${dis ? 'disabled' : ''}>${i + 1}</button>`;
    }).join('');
    return `
      <div class="ft-box" id="ftd">
        <div class=ft-head><h3>📖 خلوة ${wf(sel)} ${fmt(sel)}</h3><span class=hint>اضغط رقم الخلوة عشان تشوف نصها</span></div>
        <div class=rt-strip id=ftRG>${discs || '<p class=hint>لسه مفيش خلوات، الأدمن هيضيفها</p>'}</div>
        <input type=hidden id=ftR value="${esc(cur)}">
        <div id=ftRead class=rt-sheet><p class=hint>اختار رقم الخلوة</p></div>
        <button class=btn onclick="rtSave()">حفظ اختيار الخلوة لليوم ده</button>
      </div>`;
  };

  window.rtSave = () => {
    const h = document.getElementById('ftR');
    if (!h) return;
    run('nb_save', { tok: S.tok, p_day: sel, d: { retreat_id: h.value || null } }, '✓ اتحفظت الخلوة');
  };

  // يرسم الورقة: التعليمات الأول، وبعدها نص الخلوة
  async function paintRead(rid) {
    const box = document.getElementById('ftRead');
    if (!box) return;
    const r = (D.retreats || []).find(x => x.id === rid);
    if (!r) { box.innerHTML = '<p class=hint>اختار رقم الخلوة</p>'; return; }
    box.innerHTML = '<p class=hint>جاري التحميل...</p>';
    const data = await rbLoad();
    if (!data) { box.innerHTML = '<p class=hint>مش قادر أحمّل نص الخلوة دلوقتي، جرّب النت</p>'; return; }
    const body = (data.retreats || {})[r.name] || '';
    box.innerHTML = `
      <h4 class=rt-title>${esc(r.name)}</h4>
      <details class=rt-ins open><summary>تعليمات الخلوة</summary><div class=rt-text>${paras(data.instructions)}</div></details>
      <div class=rt-text>${body ? paras(body) : '<p class=hint>نص الخلوة دي مش متاح</p>'}</div>`;
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('#ftRG .rt-disc');
    if (!b || b.disabled) return;
    const h = document.getElementById('ftR');
    h.value = b.dataset.rid;
    document.querySelectorAll('#ftRG .rt-disc').forEach(x => x.classList.toggle('on', x.dataset.rid === h.value));
    paintRead(b.dataset.rid);
  });

  window.ftSaveDay = () => {
    const r = document.getElementById('ftR');
    const c = document.getElementById('ftC');
    const s = document.getElementById('ftS');
    const d = {};
    if (r) d.retreat_id = r.value || null;
    const v = document.getElementById('ftV');
    const tr = document.getElementById('ftTr');
    if (v) d.visitation = v.checked;
    if (tr) d.training = tr.value.trim();
    if (c) d.custom_value = c.value.trim();
    if (s) d.service_custom_value = s.value.trim();
    run('nb_save', { tok: S.tok, p_day: sel, d }, '✓ اتحفظ اليوم');
  };

  // ---------- لوحتي: التذكير، البنود، الخلوات (أدمن) ----------
  function meCard() {
    if (!D) return '';
    const days = D.me.confession_days || 30;
    const chips = PRESETS.map(([v, l]) =>
      `<button class="chip ${days == v ? 'on' : ''}" onclick="ftConf(${v})">${l}</button>`).join('') +
      `<button class="chip ${PRESETS.some(p => p[0] == days) ? '' : 'on'}" onclick="ftConf('custom')">مخصص (${days} يوم)</button>`;

    const svcs = isSup() ? (D.me.services || []) : amins();
    const svcBlock = svcs.map(sv => `
      <label>بند لخدمة «${esc(sv)}» <span class=hint>(يظهر لكل خدام الخدمة)</span>
        <div style="display:flex;gap:8px"><input id="sc_${svcs.indexOf(sv)}" value="${esc((D.me.service_custom || {})[sv] || '')}" placeholder="مثال: تدريب روحي">
        <button class="chip on" onclick="ftSvc(${svcs.indexOf(sv)})">حفظ</button></div>
      </label>`).join('');

    const admin = isSup() ? `
      <h3 class=sm>⚙️ إدارة الخلوات (أدمن)</h3>
      ${(allR || []).map(r => `
        <div class=fr>
          <div class=fi><b>${esc(r.name)}</b><small>${r.is_active ? 'ظاهرة للخدام' : 'مخفية'}</small></div>
          <button class=chip onclick="ftRename('${r.id}')">تعديل</button>
          <button class="chip ${r.is_active ? 'on' : ''}" onclick="ftToggle('${r.id}', ${!r.is_active})">${r.is_active ? 'إخفاء' : 'إظهار'}</button>
        </div>`).join('') || '<p class=hint>لسه ماضافتش خلوات</p>'}
      <label class=sm>إضافة خلوة جديدة<input id=rtN placeholder="اسم الخلوة"></label>
      <button class=btn onclick="ftRetreat()">إضافة الخلوة</button>
      <label class=sm>إضافة عدة خلوات مرة واحدة <span class=hint>(كل خلوة في سطر)</span></label>
      <textarea id=rtBulk rows=6 placeholder="خلوة الصلاة&#10;خلوة التأمل&#10;..."></textarea>
      <button class=btn onclick="ftBulk()">إضافة الخلوات</button>` : '';

    return `
      <div class="ft-box" id="ftm">
        <h3>🔔 تذكير الاعتراف</h3>
        <p class=hint>كل كام يوم تحب تفتكر الاعتراف؟ آخر اعتراف: ${esc(D.me.last_confession || 'مسجلتش')}</p>
        <div class=seg>${chips}</div>
        <h3 class=sm>📋 بند شخصي</h3>
        <label>اسم البند<input id=ftPL value="${esc(D.me.custom_label || '')}" placeholder="مثال: تدريب روحي، قراءة..."></label>
        <button class=btn onclick="ftPersonal()">حفظ البند</button>
        ${svcBlock ? `<h3 class=sm>📋 بنود الخدمة</h3>${svcBlock}` : ''}
        ${admin}
      </div>`;
  }

  window.ftConf = v => {
    if (v === 'custom') {
      const n = +prompt('كل كام يوم؟ (من 1 لـ 365)', (D.me.confession_days || 30));
      if (!n || n < 1 || n > 365) return;
      return run('nb_set_confession_days', { tok: S.tok, p_days: n }, '✓ اتحفظت المدة');
    }
    run('nb_set_confession_days', { tok: S.tok, p_days: v }, '✓ اتحفظت المدة');
  };
  window.ftPersonal = () => run('nb_custom_label_set', { tok: S.tok, p_label: document.getElementById('ftPL').value }, '✓ اتحفظ البند');
  window.ftSvc = i => {
    const svcs = isSup() ? (D.me.services || []) : amins();
    run('nb_service_custom_set', { tok: S.tok, p_service: svcs[i], p_label: document.getElementById('sc_' + i).value }, '✓ اتحفظ بند الخدمة');
  };
  window.ftBulk = async () => {
    const lines = (document.getElementById('rtBulk').value || '').split('\n').map(x => x.trim()).filter(Boolean);
    if (!lines.length) return toast('اكتب خلوة واحدة على الأقل');
    let ok = 0;
    try {
      const base = (allR || []).length;
      for (let i = 0; i < lines.length; i++) {
        await rpc('nb_retreat_save', { tok: S.tok, p_id: null, p_name: lines[i], p_order: base + i, p_active: true });
        ok++;
      }
      toast('✓ اتضافت ' + ok + ' خلوة');
    } catch (e) {
      toast(ok ? 'اتضافت ' + ok + ' وحصلت مشكلة في الباقي' : (e.message || 'حصلت مشكلة'));
    }
    allR = null;
    await load();
    render();
  };
  window.ftRetreat = () => {
    const n = document.getElementById('rtN').value.trim();
    if (!n) return toast('اكتب اسم الخلوة');
    allR = null;
    run('nb_retreat_save', { tok: S.tok, p_id: null, p_name: n, p_order: 0, p_active: true }, '✓ اتضافت الخلوة');
  };

  // ---------- نحط الكروت في التابات الصح ----------
  const oldRender = window.render;
  const creditsHtml = () => `<div class=credits id=credits><span class=ttl>© حقوق النشر</span><b>يوسف سامح · جورج صموئيل سيداروس</b></div>`;
  window.render = function () {
    oldRender.apply(this, arguments);
    document.body.classList.toggle('nb-nonadmin', !!(D && D.me && !D.me.is_admin));
    if (A) {
      const old = document.getElementById('credits');
      if (old) old.remove();
      A.insertAdjacentHTML('beforeend', creditsHtml());
    }
    if (!D || !S.tok) return;
    const main = A.querySelector('main');
    if (!main) return;
    if (S.tab === 'day') {
      const html = dayCard();
      if (html) main.insertAdjacentHTML('beforeend', html);

    } else if (S.tab === 'rt') {
      const curR = D.E[sel] && D.E[sel].retreat_id;
      if (curR) paintRead(curR);
    } else if (S.tab === 'me') {
      main.insertAdjacentHTML('beforeend', meCard());
      if (isSup() && !allR) loadAllRetreats();
    }
  };
  if (D) render();

  // قايمة الخدمات في شاشة التسجيل بتيجي من قاعدة البيانات (اللي الأدمن والآباء بيضيفوها)
  (async () => {
    try {
      const c = await rpc('nb_settings_get', {});
      const list = c && c.services && c.services.list;
      if (Array.isArray(list) && list.length) {
        const changed = JSON.stringify(list) !== JSON.stringify(SV);
        SV = list.slice();
        if (changed && !D) render();
      }
    } catch (e) {}
  })();
})();
