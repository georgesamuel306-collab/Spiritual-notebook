// العمل من غير نت: آخر نسخة من النوتة محفوظة على الموبايل، والتعديلات بتستنى في طابور لحد ما النت يرجع
(() => {
  const CK = 'nbc', QK = 'nbq';
  const NET = 'مفيش نت، حاول تاني لما النت يرجع';
  const read = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) || f; } catch (e) { return f; } };
  const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  let down = false, chain = Promise.resolve();

  // طلب للسيرفر؛ net=true معناها مشكلة اتصال مؤقتة مش رفض من السيرفر
  async function send(url, key, f, a) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 8000);
    const fail = () => { const e = new Error(NET); e.net = true; return e; };
    try {
      let r, j;
      try {
        r = await fetch(url + f, { method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify(a || {}), signal: c.signal });
        j = await r.json().catch(() => null);
      } catch (e) { setDown(true); throw fail(); }
      if (r.status >= 500 || r.status == 408 || r.status == 429) { setDown(true); throw fail(); }
      // صفحة شبكة (واي فاي محتاج تسجيل دخول) مش رد من السيرفر
      if (r.ok && r.status != 204 && !/json/.test(r.headers.get('content-type') || '')) { setDown(true); throw fail(); }
      setDown(false);
      if (!r.ok) throw new Error((j && j.message) || 'حدث خطأ، حاول مرة أخرى');
      return j;
    } finally { clearTimeout(t); }
  }

  const cached = tok => { const c = read(CK, null); return c && c.tok == tok ? c.data : null; };
  const owner = () => { const d = (typeof D != 'undefined' && D) || cached(S.tok); return d && d.me ? d.me.phone || d.me.name : ''; };
  const queue = who => read(QK, {})[who] || {};
  const count = () => Object.keys(queue(owner())).length;
  const empty = d => !Object.keys(d).some(k => typeof d[k] == 'string' ? d[k].trim() : d[k]);

  function drop(who, day, sent) {
    const q = read(QK, {});
    // لو اليوم اتعدل تاني وإحنا بنرفع، نسيبه للرفعة الجاية
    if (!q[who] || JSON.stringify(q[who][day]) != sent) return;
    delete q[who][day];
    if (!Object.keys(q[who]).length) delete q[who];
    write(QK, q);
  }

  // التعديل بيتكتب على الموبايل على طول قبل أي محاولة رفع
  function put(day, d) {
    const q = read(QK, {}), who = owner();
    (q[who] || (q[who] = {}))[day] = d;
    write(QK, q);
    badge();
  }

  // رفع الطابور بالترتيب؛ بترجّع الأيام اللي السيرفر رفضها
  function flush(url, key) {
    const run = chain.then(async () => {
      const tok = S.tok, who = owner(), bad = [];
      if (!tok || !who) return bad;
      const tried = {};
      for (;;) {
        const q = queue(who), day = Object.keys(q).sort().find(k => tried[k] != JSON.stringify(q[k]));
        if (!day || S.tok != tok) break;
        const sent = tried[day] = JSON.stringify(q[day]);
        try {
          await send(url, key, 'nb_save', { tok: tok, p_day: day, d: q[day] });
          // النسخة المحفوظة تتحدث كمان عشان اليوم ما يرجعش قديم من غير نت
          const data = cached(tok);
          if (data) write(CK, { tok: tok, data: merge(data, { [day]: q[day] }) });
          drop(who, day, sent);
        } catch (e) {
          if (e.net || e.message == 'unauth') break;
          drop(who, day, sent);
          bad.push({ day: day, message: e.message });
        }
      }
      badge();
      return bad;
    });
    chain = run.catch(() => {});
    return run;
  }

  function merge(data, q) {
    const E = {};
    (data.entries || []).forEach(e => E[e.day] = e);
    Object.keys(q).forEach(day => {
      if (empty(q[day])) delete E[day];
      else E[day] = Object.assign({ day: day }, q[day]);
    });
    return Object.assign({}, data, { entries: Object.values(E) });
  }

  // الدالة اللي التطبيق بينادي بيها السيرفر
  async function call(url, key, f, a) {
    if (f == 'nb_get') {
      const full = a.p_from != a.p_to && a.tok == S.tok;
      if (full) await flush(url, key).catch(() => {});
      let data;
      try {
        data = await send(url, key, f, a);
        if (full) try { write(CK, { tok: a.tok, data: data }); } catch (e) {}
      } catch (e) {
        data = e.net && cached(a.tok);
        if (!data) throw e;
        const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
        if (today > data.me.today) data.me.today = today;
      }
      const who = data.me.phone || data.me.name;
      return merge(data, queue(who));
    }
    if (f == 'nb_verse') {
      try {
        const v = await send(url, key, f, a);
        try { write('nbv', v); } catch (e) {}
        return v;
      } catch (e) {
        const v = e.net && read('nbv', null);
        if (v) return v;
        throw e;
      }
    }
    return send(url, key, f, a);
  }

  // شريط صغير يقول للخادم حالة التعديلات
  function badge() {
    if (!document.body) return;
    const off = down || !navigator.onLine;
    const n = S.tok ? count() : 0;
    let b = document.getElementById('net');
    if (!off && !n) { if (b) b.remove(); return; }
    if (!b) {
      b = document.createElement('div');
      b.id = 'net';
      b.setAttribute('role', 'status');
      b.style.cssText = 'position:fixed;bottom:calc(88px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:max-content;max-width:92vw;background:#8a5a00;color:#fff;border-radius:16px;padding:5px 14px;font-size:12px;font-weight:700;text-align:center;z-index:6;pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,.25)';
      document.body.appendChild(b);
    }
    b.textContent = off
      ? '📴 من غير نت' + (n ? ' · تعديلاتك محفوظة على الموبايل' : '')
      : '⏳ في تعديلات مستنية الرفع';
  }
  function setDown(v) { down = v; badge(); }

  window.NB = {
    call, put, flush, count,
    forget: () => localStorage.removeItem(CK)
  };

  // أول ما النت يرجع (أو التطبيق يتفتح تاني) نرفع التعديلات ونجيب الجديد
  let syncing = false;
  async function sync() {
    if (syncing || !S.tok || !navigator.onLine) return;
    const had = D ? count() : 0;
    if (D && !had && !down) return;
    syncing = true;
    try {
      const bad = D ? await flush(U, K) : [];
      bad.forEach(x => toast('تعذر حفظ يوم ' + fmt(x.day) + ': ' + x.message));
      await load();
      S.netFail = false;
      const el = document.activeElement;
      if (!document.getElementById('sh') && !(el && /^(TEXTAREA|INPUT)$/.test(el.tagName))) render();
      if (had && !count()) toast('✓ تعديلاتك اترفعت');
    } catch (e) {}
    syncing = false;
    badge();
  }
  addEventListener('online', () => { down = true; sync(); });
  addEventListener('offline', badge);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  setInterval(sync, 30000);

  addEventListener('load', () => {
    const out0 = out;
    out = function () {
      if (count() && !confirm('في تعديلات لسه ما اترفعتش. هتفضل على الموبايل وتترفع لما تسجل دخول تاني. تخرج؟')) return;
      NB.forget();
      return out0();
    };
    badge();
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
})();
