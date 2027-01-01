// صفحة الخادم عند المشرف: صلوات وقراءات ونشاط بشكل تفاعلي
(() => {
  const css = document.createElement('style');
  css.textContent = `.vw .seg{display:flex;gap:6px;background:var(--card);border-radius:18px;padding:5px;margin:12px 0;box-shadow:0 4px 16px rgba(15,52,96,.09)}
.vw .seg button{flex:1;border:0;background:none;border-radius:14px;padding:9px 2px;font:inherit;font-weight:800;font-size:14px;color:var(--mut)}
.vw .seg button.on{background:linear-gradient(135deg,var(--b),var(--b2));color:#fff}
.vw .top{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}
.vw .top div{background:var(--card);border-radius:18px;text-align:center;padding:10px 4px;box-shadow:0 4px 16px rgba(15,52,96,.08)}
.vw .top b{display:block;font-size:22px;color:var(--b);line-height:1.3}.vw .top span{font-size:12px;color:var(--mut);font-weight:700}
.vw .cal{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;text-align:center}
.vw .cal small{font-size:10px;color:var(--mut);font-weight:700}
.vw .cal button{aspect-ratio:1;border:2px solid transparent;border-radius:12px;background:var(--soft);color:var(--ink);font:inherit;font-weight:800;font-size:14px;padding:0}
.vw .cal .l1{background:#cfe2f7;color:#0f3460}.vw .cal .l2{background:#8dbbea;color:#0f3460}.vw .cal .l3{background:#3a86d1;color:#fff}.vw .cal .l4{background:#14406f;color:#fff}
.vw .cal button.on{border-color:var(--g);box-shadow:0 0 0 2px var(--g)}
.vw .rw{display:block;width:100%;border:2px solid transparent;background:none;font:inherit;color:var(--ink);text-align:right;padding:4px 8px;border-radius:14px}
.vw .rw.on{border-color:var(--g);background:var(--new)}
.vw .rw div{display:flex;justify-content:space-between;font-weight:700;font-size:14px}.vw .rw div span{color:var(--mut);font-size:13px}.vw .rw .bar{display:block;margin:3px 0}
.vw .bk3{display:flex;gap:8px;align-items:baseline;padding:6px 0;border-bottom:1px solid var(--line)}.vw .bk3 b{flex:0 0 96px;font-size:14px}.vw .bk3 div{flex:1}`;
  document.head.appendChild(css);

  const PR = [['bakir', 'باكر'], ['ghroub', 'غروب'], ['nom', 'نوم'], ['other_prayer', 'أجبية أخرى']];
  const AC = [['mass', '⛪ قداس'], ['communion', '✝️ تناول'], ['confession', '🕊️ اعتراف'], ['fasting', '🌿 صوم'], ['metanoias', '🙏 ميطانيات']];
  let st = { id: '', mon: '', tab: 'pr', day: '', key: '' };

  const read = e => {
    const r = { ot: {}, nt: {}, free: '' };
    if (e && e.bible) try { const j = JSON.parse(e.bible); r.ot = j.ot || {}; r.nt = j.nt || {}; } catch (x) { r.free = e.bible; }
    return r;
  };
  const chapters = e => { const r = read(e); return Object.values(r.ot).concat(Object.values(r.nt)).reduce((a, l) => a + l.length, 0) || (r.free ? 1 : 0); };

  // درجة لون اليوم في التقويم (0 لحد 4)
  function level(e) {
    if (!e) return 0;
    if (st.key) return e[st.key] ? 3 : 0;
    if (st.tab == 'pr') return PR.filter(k => e[k[0]]).length;
    if (st.tab == 'bi') { const n = chapters(e); return n ? Math.min(4, n) : (e.books || '').trim() ? 1 : 0; }
    return Math.min(4, AC.filter(k => e[k[0]]).length);
  }

  function days() {
    const [y, m] = mon.split('-').map(Number);
    const last = mon == D.me.today.slice(0, 7) ? +D.me.today.slice(8) : new Date(Date.UTC(y, m, 0)).getUTCDate();
    return Array.from({ length: last }, (_, i) => mon + '-' + pad(i + 1));
  }

  function bars(list, L, total) {
    return list.map(k => {
      const n = L.filter(e => e[k[0]]).length;
      const sum = k[0] == 'metanoias' ? L.reduce((a, e) => a + (e.metanoias || 0), 0) : null;
      const last = L.filter(e => e[k[0]]).map(e => e.day).sort().pop();
      return `<button class='rw ${st.key == k[0] ? 'on' : ''}' data-k='${k[0]}' onclick=vwKey(this.dataset.k)><div>${k[1]}<span>${sum === null ? n + ' من ' + total + ' يوم' : sum + ' في ' + n + ' يوم'}${st.tab == 'ac' && last ? ' · آخر مرة ' + fmt(last) : ''}</span></div><span class=bar><i style='display:block;width:${Math.round(n / total * 100)}%'></i></span></button>`;
    }).join('');
  }

  function readings(L) {
    let out = '';
    [['ot', 'العهد القديم'], ['nt', 'العهد الجديد']].forEach(([t, name]) => {
      const books = {};
      L.forEach(e => Object.entries(read(e)[t]).forEach(([b, l]) => { books[b] = books[b] || new Set(); l.forEach(c => books[b].add(String(c))); }));
      const total = Object.values(books).reduce((a, s) => a + s.size, 0);
      out += `<div class=card><h3>📖 ${name} <span class=m>${total} إصحاح</span></h3>` + (total ? Object.entries(books).map(([b, s]) => `<div class=bk3><b>${esc(b)}</b><div>${[...s].sort((a, c) => parseFloat(a) - parseFloat(c)).map(c => `<span class=chp>${esc(c)}</span>`).join('')}</div></div>`).join('') : '<p class=m>لا توجد قراءات</p>') + '</div>';
    });
    const sb = L.filter(e => (e.books || '').trim()).sort((a, b) => a.day < b.day ? 1 : -1);
    return out + `<div class=card><h3>📚 الكتب الروحية</h3>` + (sb.length ? sb.map(e => `<div class=bk3><b>${fmt(e.day)}</b><div>${esc(e.books)}</div></div>`).join('') : '<p class=m>لا توجد كتب</p>') + '</div>';
  }

  function detail() {
    const e = SV_D.E[st.day];
    let h = `<div class='card dl'><b>${wf(st.day)} ${fmt(st.day)}</b> ${e && ok(e) ? '⭐' : ''}`;
    if (!e) return h + '<p class=m>ماسجلش حاجة في اليوم ده</p></div>';
    h += '<div>' + CK.filter(k => e[k[0]]).map(k => `<span class=chp>${k[1]}</span>`).join('') + (e.metanoias > 0 ? `<span class='chp y'>🙏 ${e.metanoias}</span>` : '') + '</div>';
    return h + (e.bible ? `<p>📖 ${esc(bt(e.bible))}</p>` : '') + (e.books ? `<p>📚 ${esc(e.books)}</p>` : '') + '</div>';
  }

  function inner() {
    const all = days(), L = all.map(d => SV_D.E[d]).filter(Boolean);
    const lastLog = L.length ? L[L.length - 1].day : '';
    const ago = lastLog ? dn(D.me.today) - dn(lastLog) : -1;
    const [y, m] = mon.split('-').map(Number);
    const blank = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 1) % 7;
    const tabs = [['pr', '🙏 الصلوات'], ['bi', '📖 القراءات'], ['ac', '⛪ النشاط']];
    let h = `<div class=top><div><b>${L.length}/${all.length}</b><span>أيام سجلها</span></div><div><b>${L.filter(ok).length}</b><span>⭐ أيام كاملة</span></div><div><b>${ago < 0 ? '—' : ago == 0 ? 'النهارده' : ago == 1 ? 'امبارح' : fmt(lastLog)}</b><span>آخر تسجيل</span></div></div>`;
    h += '<div class=seg>' + tabs.map(t => `<button class='${st.tab == t[0] ? 'on' : ''}' data-t='${t[0]}' onclick=vwTab(this.dataset.t)>${t[1]}</button>`).join('') + '</div>';
    h += '<div class=card><div class=cal>' + ['سبت', 'أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'].map(x => `<small>${x}</small>`).join('') + '<i></i>'.repeat(blank)
      + all.map((d, i) => `<button class='l${level(SV_D.E[d])} ${st.day == d ? 'on' : ''}' data-d='${d}' onclick=vwDay(this.dataset.d)>${i + 1}</button>`).join('')
      + `</div><p class=m style=margin-bottom:0>اضغط على أي يوم تشوف تفاصيله. اللون الأغمق = أكتر.</p></div>`;
    if (st.day) h += detail();
    if (st.tab == 'pr') h += `<div class=card>${bars(PR, L, all.length)}</div>`;
    else if (st.tab == 'ac') h += `<div class=card>${bars(AC, L, all.length)}</div>`;
    else h += readings(L);
    return h;
  }

  const redraw = () => { const v = $('vw'); if (v) v.innerHTML = inner(); };
  window.vwTab = t => { st.tab = t; st.key = ''; redraw(); };
  window.vwKey = k => { st.key = st.key == k ? '' : k; redraw(); };
  window.vwDay = d => { st.day = st.day == d ? '' : d; redraw(); };

  const svHtml0 = svHtml;
  svHtml = function () {
    if (st.id != S.sv.servant) st = { id: S.sv.servant, mon: mon, tab: 'pr', day: '', key: '' };
    if (st.mon != mon) Object.assign(st, { mon: mon, day: '', key: '' });
    return svHtml0().replace(statsHtml(SV_D.E) + dailyHtml(SV_D.E), () => `<div class=vw id=vw>${inner()}</div>`);
  };
})();
