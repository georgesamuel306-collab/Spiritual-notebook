// تاب "خدمتي" لأمين الخدمة: خدام خدمته وحالة تقديمهم + الفصول (من غير تفاصيل النوتة)
(() => {
  const css = document.createElement('style');
  css.textContent = `.cls{display:block;width:100%;border:0;font:inherit;color:var(--ink);text-align:right;background:var(--card);border-radius:18px;padding:12px 14px;margin:8px 0;box-shadow:0 3px 14px rgba(15,52,96,.08)}
.cls b{display:block;font-size:16px;color:var(--b)}.cls span{display:block;font-size:13px;color:var(--mut);font-weight:600;line-height:1.8}
a.fa{text-decoration:none}`;
  document.head.appendChild(css);

  const ST = ['لم يصدّر', 'صدّر · في الانتظار', 'قدّم'], SC = ['', 'w', 'y'];
  const stOf = x => x.received ? 2 : x.exported ? 1 : 0;
  const amin = () => !!(D && D.me.amin_of && D.me.amin_of.length);
  let data = null, err = '', month = '', svc = '', part = 'sv', busy = false, key = '';

  // الشهر اللي بيتسلّم لو النافذة مفتوحة، وإلا الشهر الحالي
  const firstMonth = () => { const w = exWin(); return w.month && w.month >= START ? w.month : D.me.today.slice(0, 7); };
  const myKey = () => (D.me.phone || D.me.name) + '|' + D.me.amin_of.join();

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
  function reset() { data = null; err = ''; }

  window.svcMonth = d => {
    const [y, m] = month.split('-').map(Number);
    const n = new Date(Date.UTC(y, m - 1 + +d, 1)).toISOString().slice(0, 7);
    if (n < START || n > D.me.today.slice(0, 7)) return;
    month = n; reset(); render();
  };
  window.svcPick = i => { svc = D.me.amin_of[+i]; render(); };
  window.svcPart = p => { part = p; render(); };
  window.svcRetry = () => { reset(); render(); };

  const cur3 = () => data && (data.find(x => x.service == svc) || data[0]);

  function row(x, classes) {
    const names = classes.filter(c => c.servants.includes(x.id)).map(c => c.name);
    const wa = nd(x.phone || '').replace(/\D/g, '').replace(/^0(?=1)/, '20');
    return `<div class=fr><i class=fv>${esc(x.name.trim().charAt(0))}</i><div class=fi><b>${esc(x.name)}</b><small>${names.length ? '🏫 ' + esc(names.join(' · ')) : 'من غير فصل'}</small><em class='${SC[stOf(x)]}'>${ST[stOf(x)]}</em></div>${stOf(x) == 2 ? '' : `<a class=fa href='https://wa.me/${wa}' target=_blank rel=noopener>💬 واتساب</a>`}</div>`;
  }

  function html() {
    if (!month) month = firstMonth();
    if (key != myKey()) { key = myKey(); reset(); }
    if (!D.me.amin_of.includes(svc)) svc = D.me.amin_of[0];
    let h = '';
    if (D.me.amin_of.length > 1) h += `<div class=pills style='justify-content:center;margin-top:28px'>${D.me.amin_of.map((v, i) => `<button class='pill ${v == svc ? 'on' : ''}' onclick=svcPick(${i})>${esc(v)}</button>`).join('')}</div>`;
    else h += `<h3 class=cmt style='padding-top:32px'>${esc(svc)}</h3>`;
    h += `<div class=ft><button class='${part == 'sv' ? 'on' : ''}' onclick="svcPart('sv')">👥 الخدام</button><button class='${part == 'cl' ? 'on' : ''}' onclick="svcPart('cl')">🏫 الفصول</button></div>`;
    if (err) return h + `<div class=card style='text-align:center'><p>${esc(err)}</p><button class='btn s' onclick=svcRetry()>إعادة المحاولة</button></div>`;
    if (!data) { load2(); return h + '<p class=m style=text-align:center>جاري التحميل...</p>'; }
    const g = cur3();
    if (!g) return h;
    if (part == 'cl') {
      const name = id => (g.servants.find(x => x.id == id) || {}).name;
      return h + `<button class=sadd onclick="classEdit('')">＋ إضافة فصل</button>` + (g.classes.map(c => `<button class=cls data-i='${c.id}' onclick=classEdit(this.dataset.i)><b>${esc(c.name)}</b><span>${esc(c.servants.map(name).filter(Boolean).join('، ') || 'لسه من غير خدام')}</span></button>`).join('') || '<p class=m style=text-align:center>لسه مفيش فصول</p>');
    }
    const [y, m] = month.split('-').map(Number);
    const c = [0, 1, 2].map(k => g.servants.filter(x => stOf(x) == k).length);
    return h + `<div class=mn><button ${month > START ? '' : 'disabled'} onclick=svcMonth(-1)>›</button><b>${MN[m - 1]} ${y}</b><button ${month < D.me.today.slice(0, 7) ? '' : 'disabled'} onclick=svcMonth(1)>‹</button></div>`
      + `<div class=fs><span class=y><b>${c[2]}</b>قدّم</span><span class=w><b>${c[1]}</b>في الانتظار</span><span><b>${c[0]}</b>لم يصدّر</span></div>`
      + `<div class=fl>${g.servants.map(x => row(x, g.classes)).join('') || '<p class=m>لسه مفيش خدام مسجلين في الخدمة</p>'}</div>`;
  }

  // ---------- إضافة وتعديل الفصل ----------
  let editing = '';
  const close = () => { const x = $('as'); if (x) x.remove(); };
  window.classEdit = id => {
    const g = cur3();
    if (!g) return;
    const c = g.classes.find(x => x.id == id) || { id: '', name: '', servants: [] };
    editing = c.id;
    close();
    const s = document.createElement('div');
    s.id = 'as';
    s.onclick = e => { if (e.target == s) close(); };
    s.innerHTML = `<div class=asb><div class=agr></div><h3>${c.id ? 'تعديل الفصل' : 'فصل جديد'}</h3><label>اسم الفصل<input id=cn maxlength=40 value='${esc(c.name)}'></label><label>خدام الفصل</label><div class=pills>${g.servants.map(x => `<button type=button class='pill ${c.servants.includes(x.id) ? 'on' : ''}' data-v='${x.id}' onclick="this.classList.toggle('on')">${esc(x.name)}</button>`).join('') || '<p class=m>مفيش خدام في الخدمة لسه</p>'}</div><div class=er id=aer></div><button class=btn onclick=classSave()>حفظ</button>${c.id ? '<div class=acts><button class=sdel onclick=classDel()>🗑 مسح الفصل</button></div>' : ''}</div>`;
    document.body.appendChild(s);
  };
  async function run(f, a, done) {
    const er = $('aer');
    er.textContent = '...';
    document.querySelectorAll('#as button').forEach(b => b.disabled = true);
    try {
      await rpc(f, Object.assign({ tok: S.tok }, a));
      close(); reset(); render(); toast(done);
    } catch (e) {
      er.textContent = e.message;
      document.querySelectorAll('#as button').forEach(b => b.disabled = false);
    }
  }
  window.classSave = () => {
    const name = $('cn').value.trim();
    if (!name) return $('aer').textContent = 'اكتب اسم الفصل';
    run('nb_class_save', { p_id: editing || null, p_service: svc, p_name: name, p_servants: [...document.querySelectorAll('#as .pill.on')].map(x => x.dataset.v) }, '✓ تم الحفظ');
  };
  window.classDel = () => { if (confirm('مسح الفصل؟ الخدام نفسهم مش هيتمسحوا.')) run('nb_class_delete', { p_id: editing }, '✓ تم المسح'); };

  // ---------- التاب ----------
  window.svcHtml = () => amin() ? html() : '';
  // الصفحة بتفضل ظاهرة بآخر بيانات وإحنا بنجيب الجديد
  const go1 = go;
  go = function (t) {
    const r = go1(t);
    if (t == 'svc' && amin()) { err = ''; if (data) load2(); else render(); }
    return r;
  };
  const render5 = render;
  render = function () {
    if (D && S.tab == 'svc' && !amin()) S.tab = 'day';
    render5();
    const bar = amin() && document.querySelector('nav');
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
