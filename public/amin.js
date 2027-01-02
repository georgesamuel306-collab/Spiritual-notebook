// تاب "خدمتي" للأمين والأمين المساعد: خدام الخدمة وحالة تقديمهم (من غير فصول)
(() => {
  const css = document.createElement('style');
  css.textContent = `.sv-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--line)}
.sv-row:last-child{border-bottom:0}.sv-row .fi{flex:1;min-width:0}.sv-row b{display:block;font-size:15px}
.sv-role{display:inline-block;font-size:12px;font-weight:700;color:var(--chyc);background:var(--chy);border-radius:8px;padding:2px 8px;margin-top:4px}`;
  document.head.appendChild(css);

  const ST = ['لم يصدّر', 'صدّر · في الانتظار', 'قدّم'], SC = ['', 'w', 'y'];
  const stOf = x => x.received ? 2 : x.exported ? 1 : 0;

  // كل الخدمات اللي الخادم أمين أو أمين مساعد فيها
  const mySvcs = () => {
    if (!D || !D.me) return [];
    return [...new Set([...(D.me.amin_of || []), ...(D.me.assist_of || [])])];
  };
  const isAmin = () => mySvcs().length > 0;
  const roleOf = sv => (D.me.amin_of || []).includes(sv) ? 'أمين الخدمة' : 'أمين مساعد';

  let data = null, err = '', month = '', svc = '', busy = false, key = '';
  const firstMonth = () => { const w = exWin(); return w.month && w.month >= START ? w.month : D.me.today.slice(0, 7); };
  const myKey = () => (D.me.phone || D.me.name) + '|' + mySvcs().join();

  async function load2() {
    if (busy) return;
    busy = true;
    const m = month, k = key;
    try {
      const r = await rpc('nb_my_service', { tok: S.tok, p_month: m + '-01' });
      if (m == month && k == key) { data = r || []; err = ''; }
    } catch (e) { err = e.message; }
    busy = false;
    if (D && S.tab == 'svc') { if (!err && !data) load2(); else render(); }
  }
  const reset = () => { data = null; err = ''; };

  window.svcMonth = d => {
    const [y, m] = month.split('-').map(Number);
    const n = new Date(Date.UTC(y, m - 1 + +d, 1)).toISOString().slice(0, 7);
    if (n < START || n > D.me.today.slice(0, 7)) return;
    month = n; reset(); render();
  };
  window.svcPick = i => { svc = mySvcs()[+i]; render(); };
  window.svcRetry = () => { reset(); render(); };

  function row(x) {
    const wa = nd(x.phone || '').replace(/\D/g, '').replace(/^0(?=1)/, '20');
    return `<div class=sv-row><i class=fv>${esc(x.name.trim().charAt(0))}</i><div class=fi><b>${esc(x.name)}</b><em class='${SC[stOf(x)]}'>${ST[stOf(x)]}</em></div>${stOf(x) == 2 ? '' : `<a class=fa href='https://wa.me/${wa}' target=_blank rel=noopener>💬 واتساب</a>`}</div>`;
  }

  function html() {
    if (!month) month = firstMonth();
    if (key != myKey()) { key = myKey(); reset(); }
    const list = mySvcs();
    if (!list.includes(svc)) svc = list[0];
    let h = '';
    if (list.length > 1) h += `<div class=pills style='justify-content:center;margin-top:28px'>${list.map((v, i) => `<button class='pill ${v == svc ? 'on' : ''}' onclick=svcPick(${i})>${esc(v)}</button>`).join('')}</div>`;
    else h += `<h3 class=cmt style='padding-top:32px'>${esc(svc)}</h3>`;
    h += `<p class=m style='text-align:center'><span class=sv-role>${esc(roleOf(svc))}</span></p>`;
    if (err) return h + `<div class=card style='text-align:center'><p>${esc(err)}</p><button class='btn s' onclick=svcRetry()>إعادة المحاولة</button></div>`;
    if (!data) { load2(); return h + '<p class=m style=text-align:center>جاري التحميل...</p>'; }
    const g = data.find(x => x.service == svc) || data[0];
    if (!g) return h;
    const [y, m] = month.split('-').map(Number);
    const c = [0, 1, 2].map(k => g.servants.filter(x => stOf(x) == k).length);
    return h + `<div class=mn><button ${month > START ? '' : 'disabled'} onclick=svcMonth(-1)>›</button><b>${MN[m - 1]} ${y}</b><button ${month < D.me.today.slice(0, 7) ? '' : 'disabled'} onclick=svcMonth(1)>‹</button></div>`
      + `<div class=fs><span class=y><b>${c[2]}</b>قدّم</span><span class=w><b>${c[1]}</b>في الانتظار</span><span><b>${c[0]}</b>لم يصدّر</span></div>`
      + `<div class=fl>${g.servants.map(row).join('') || '<p class=m>لسه مفيش خدام مسجلين في الخدمة</p>'}</div>`;
  }

  // ---------- التاب ----------
  window.svcHtml = () => isAmin() ? html() : '';
  const go1 = go;
  go = function (t) {
    const r = go1(t);
    if (t == 'svc' && isAmin()) { err = ''; if (data) load2(); else render(); }
    return r;
  };
  const render5 = render;
  render = function () {
    if (D && S.tab == 'svc' && !isAmin()) S.tab = 'day';
    render5();
    const bar = isAmin() && document.querySelector('nav');
    if (bar && !bar.querySelector('[data-t=svc]')) {
      const b = document.createElement('button');
      b.dataset.t = 'svc';
      b.className = S.tab == 'svc' ? 'on' : '';
      b.innerHTML = '<span>🏫</span>خدمتي';
      b.onclick = () => go('svc');
      bar.appendChild(b);
    }
  };
  if (D) render();
})();
