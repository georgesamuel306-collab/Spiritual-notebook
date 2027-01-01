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
  const amins = () => (D && D.me && D.me.amin_of) || [];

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

  // ---------- تفاصيل اليوم: الخلوة والبنود ----------
  function dayCard() {
    if (!D || !sel) return '';
    const e = D.E[sel] || {};
    const taken = (D.taken || []).filter(t => t.day !== sel).map(t => t.retreat_id);
    const opts = (D.retreats || []).map(r => {
      const dis = taken.includes(r.id);
      return `<option value="${esc(r.id)}" ${e.retreat_id === r.id ? 'selected' : ''} ${dis ? 'disabled' : ''}>${esc(r.name)}${dis ? ' (اتسجلت قبل كده)' : ''}</option>`;
    }).join('');
    const svcLabel = Object.values((D.me && D.me.service_custom) || {}).find(Boolean);
    const myLabel = D.me && D.me.custom_label;
    return `
      <div class="card ft" id="ftd">
        <h3>🕊️ تفاصيل اليوم</h3>
        <label>الخلوة الروحية${(D.retreats || []).length ? '' : ' <span class=hint>(مفيش خلوات مسجلة بعد)</span>'}
          <select id=ftR style="width:100%;padding:11px;border:2px solid var(--line);border-radius:14px;font:inherit;background:var(--card);color:var(--ink);margin-top:4px">
            <option value="">— من غير خلوة —</option>${opts}
          </select>
        </label>
        ${myLabel ? `<label>${esc(myLabel)}<input id=ftC value="${esc(e.custom_value || '')}"></label>` : ''}
        ${svcLabel ? `<label>${esc(svcLabel)}<input id=ftS value="${esc(e.service_custom_value || '')}"></label>` : ''}
        <button class=btn onclick="ftSaveDay()">حفظ تفاصيل اليوم</button>
      </div>`;
  }

  window.ftSaveDay = () => {
    const r = document.getElementById('ftR');
    const c = document.getElementById('ftC');
    const s = document.getElementById('ftS');
    const d = { retreat_id: r ? (r.value || null) : null };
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
      <h3 class=sm>⚙️ إضافة خلوة (أدمن)</h3>
      <label>اسم الخلوة<input id=rtN placeholder="مثال: خلوة الصلاة"></label>
      <button class=btn onclick="ftRetreat()">إضافة الخلوة</button>
      <p class=hint>الخلوات المتاحة حالياً: ${(D.retreats || []).map(r => esc(r.name)).join('، ') || 'لسه ماضافتش'}</p>` : '';

    return `
      <div class="card ft" id="ftm">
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
  window.ftRetreat = () => {
    const n = document.getElementById('rtN').value.trim();
    if (!n) return toast('اكتب اسم الخلوة');
    run('nb_retreat_save', { tok: S.tok, p_id: null, p_name: n, p_order: 0, p_active: true }, '✓ اتضافت الخلوة');
  };

  // ---------- نحط الكروت في التابات الصح ----------
  const oldRender = window.render;
  window.render = function () {
    oldRender.apply(this, arguments);
    if (!D || !S.tok) return;
    const main = A.querySelector('main');
    if (!main) return;
    if (S.tab === 'day') {
      const html = dayCard();
      if (html) main.insertAdjacentHTML('beforeend', html);
    } else if (S.tab === 'me') {
      main.insertAdjacentHTML('beforeend', meCard());
    }
  };
  if (D) render();
})();
