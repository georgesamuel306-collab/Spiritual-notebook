// صفحة المتابعة عند المشرف: تابين (الخدمات / الخدام) والخدام مرتبين من حضانة لآخر خدمة مع قدّم / لم يقدّم
(() => {
  const css = document.createElement('style');
  css.textContent = `.ft{display:flex;gap:6px;background:var(--card);border-radius:18px;padding:5px;margin:12px 0;box-shadow:0 4px 16px rgba(15,52,96,.09)}
.ft button{flex:1;border:0;background:none;border-radius:14px;padding:10px 2px;font:inherit;font-weight:800;font-size:15px;color:var(--mut)}
.ft button.on{background:linear-gradient(135deg,var(--b),var(--b2));color:#fff}
.fl{display:flex;flex-direction:column;gap:10px;margin:10px 0}
.fr{display:flex;align-items:center;gap:12px;background:var(--card);border-radius:18px;padding:12px 14px;font:inherit;color:var(--ink);text-align:right;box-shadow:0 3px 14px rgba(15,52,96,.08);transition:.15s}
.fv{flex:none;width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,var(--b),var(--b2));color:#fff;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:800;font-size:18px}
.fi{flex:1;min-width:0;border:0;background:none;padding:0;font:inherit;color:inherit;text-align:right}
.fr b{display:block;font-size:15px;line-height:1.4;overflow-wrap:anywhere}.fr small{display:block;font-size:12px;color:var(--mut);font-weight:600}
.fr em{display:inline-block;margin-top:5px;font-style:normal;font-weight:800;font-size:12px;border-radius:12px;padding:2px 11px;background:#fde8e6;color:var(--errc)}
.fr em.w{background:#fff1d6;color:#b26a00}
.fr em.y{background:#e2f4e8;color:var(--okc)}
html[data-th=dark] .fr em{background:#3a1d1b}html[data-th=dark] .fr em.w{background:#3a2e12;color:#f0b34a}html[data-th=dark] .fr em.y{background:#173626}
.fa{flex:none;border:0;border-radius:12px;padding:8px 14px;font:inherit;font-weight:800;font-size:13px;background:var(--chip);color:var(--b);transition:.15s}
.fa.u{background:var(--soft);color:var(--mut);font-weight:700}.fa:disabled{opacity:.5}
.fq{width:100%;box-sizing:border-box;border:2px solid var(--line);border-radius:16px;background:var(--card);color:var(--ink);font:inherit;font-weight:700;font-size:16px;padding:11px 14px;margin:2px 0 0;text-align:right}
button.smt{font:inherit;color:inherit;cursor:pointer;width:100%}
.flh{text-align:center;margin:8px 0 10px}
.fsv{display:block;margin:0 auto 4px;border:0;border-radius:14px;padding:7px 16px;font:inherit;font-weight:800;font-size:13px;background:var(--chip);color:var(--b)}
.fs{display:flex;gap:8px;margin:10px 0}
.fs span{flex:1;background:var(--card);border-radius:14px;padding:8px 4px;text-align:center;font-size:12px;font-weight:700;color:var(--mut);box-shadow:0 3px 12px rgba(15,52,96,.07)}
.fs span b{display:block;font-family:Cairo,sans-serif;font-size:20px;font-weight:800;color:var(--errc);line-height:1.3}
.fs span.w b{color:#b26a00}.fs span.y b{color:var(--okc)}
@media(hover:hover){.fr:hover{transform:translateY(-1px);box-shadow:0 8px 22px rgba(15,52,96,.14)}.fa:hover{background:var(--b);color:#fff}}`;
  document.head.appendChild(css);

  let ft = 'sv', folAuto = false;
  // أول مرة تفتح تاب الخدام والنافذة مفتوحة: نعرض الشهر اللي بيتسلّم (مثلًا ديسمبر في أول أسبوع من يناير)
  window.folTab = t => {
    ft = t;
    ff = fsv = '';
    if (t == 'sr' && !folAuto) {
      folAuto = true;
      const w = exWin();
      if (w.month && w.month >= START && w.month != mon) {
        mon = w.month;
        return loadSup().then(render).catch(() => render());
      }
    }
    render();
  };

  // المشرف يأكد (أو يلغي) استلام نوتة الخادم للشهر المعروض
  window.folRecv = async b => {
    const s = sup.find(x => x.id == b.dataset.i), on = b.dataset.r == '1';
    if (!s) return;
    if (!on && !confirm('إلغاء تأكيد استلام نوتة ' + s.name + '؟')) return;
    b.disabled = true;
    try {
      await rpc('nb_set_received', { tok: S.tok, p_servant: s.id, p_month: mon + '-01', p_received: on });
      s.received = on;
      render();
      toast(on ? '✓ تم تأكيد الاستلام' : 'تم إلغاء التأكيد');
    } catch (e) {
      b.disabled = false;
      toast(e.message);
    }
  };

  // 0 لم يصدّر، 1 صدّر وفي انتظار الاستلام، 2 قدّم (المشرف أكد الاستلام)
  const stOf = s => s.received ? 2 : s.exported ? 1 : 0;
  const ST = ['لم يصدّر', 'صدّر · في الانتظار', 'قدّم'], SC = ['', 'w', 'y'];

  // صف خادم واحد بحالة التسليم وزرار الاستلام
  const row = (s, show) => `<div class=fr${show ? '' : " style='display:none'"}><i class=fv>${esc(s.name.trim().charAt(0))}</i><button class=fi data-i='${s.id}' onclick=openServant(this.dataset.i)><b>${esc(s.name)}</b><small>${esc((s.services || []).join(' · '))}</small><em class='${SC[stOf(s)]}'>${ST[stOf(s)]}</em></button><button class='fa${s.received ? ' u' : ''}' data-i='${s.id}' data-r='${s.received ? 0 : 1}' onclick=folRecv(this)>${s.received ? 'إلغاء' : '✓ استلمت'}</button></div>`;
  const search = L => `<input class=fq type=search value='${esc(fq)}' placeholder='🔍 ابحث بالاسم أو الرقم أو الخدمة' aria-label='بحث في الخدام' oninput=folSearch(this)><div class=fl>` + L.map(s => row(s, hit(s))).join('') + '</div>' + (L.length ? `<p class=m id=fnone${L.some(hit) ? " style='display:none'" : ''}>مفيش خادم بالبحث ده</p>` : '<p class=m>لا يوجد خدام</p>');

  // كروت ملخص الخدمة/المرحلة بتفتح تاب الخدام متفلتر (ff: الفلتر، fsv: المرحلة)
  let ff = '', fsv = '';
  const FIL = { recv: s => s.received, good: s => s.days_ok >= 10 };
  window.openList = k => {
    ft = 'sr';
    ff = k;
    fsv = S.sv.stage || '';
    fq = '';
    S.sv.stage = null;
    render();
    window.scrollTo(0, 0);
    nav();
  };
  window.folFil = k => { ff = k; render(); };
  window.folStageOff = () => { fsv = ''; render(); };

  // الخدام مرتبين من حضانة لآخر خدمة (اللي مالهمش خدمة من القائمة بره)
  const idx = s => { const i = (s.services || []).map(x => SV.indexOf(x)).filter(i => i >= 0); return i.length ? Math.min(...i) : -1; };
  const byStage = (a, b) => (idx(a) < 0) - (idx(b) < 0) || idx(a) - idx(b) || a.name.localeCompare(b.name, 'ar');
  window.folList = () => sup.filter(s => idx(s) >= 0).sort(byStage);

  // بحث متسامح: الهمزات، ى/ي، ة/ه، التشكيل، والأرقام العربي
  window.arNorm = t => String(t || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g, ' ').trim().toLowerCase();
  let fq = '';
  const hit = s => arNorm(s.name + ' ' + (s.phone || '') + ' ' + (s.services || []).join(' ')).includes(arNorm(fq));
  // بنخفي ونظهر من غير إعادة رسم عشان الكيبورد ما يقفلش
  window.folSearch = el => {
    fq = el.value;
    const m = el.closest('main') || document;
    let n = 0;
    m.querySelectorAll('.fr').forEach(r => {
      const s = sup.find(x => x.id == r.querySelector('.fi').dataset.i);
      const ok = !!s && hit(s);
      r.style.display = ok ? '' : 'none';
      if (ok) n++;
    });
    const none = m.querySelector('#fnone');
    if (none) none.style.display = n ? 'none' : '';
  };

  const supHtml0 = supHtml;
  supHtml = function () {
    const h = supHtml0();
    if (!h || S.sv.stage || S.sv.servant) return h;
    const tabs = `<div class=ft><button class='${ft == 'sv' ? 'on' : ''}' onclick="folTab('sv')">الخدمات</button><button class='${ft == 'sr' ? 'on' : ''}' onclick="folTab('sr')">الخدام</button></div>`;
    const nav = monNav();
    if (ft == 'sv') return h.replace(nav, () => nav + tabs); // التابين تحت الشهر في الصفحتين
    const L = folList();
    const c = [0, 1, 2].map(k => L.filter(s => stOf(s) == k).length);
    // القايمة المفتوحة من كارت بتشمل كل الحسابات عشان عددها يطابق رقم الكارت
    const F = (ff || fsv ? [...sup].sort(byStage) : L).filter(s => (!fsv || (s.services || []).includes(fsv)) && (!FIL[ff] || FIL[ff](s)));
    const chip = (k, t) => `<button class='${(FIL[ff] ? ff : '') == k ? 'on' : ''}' onclick="folFil('${k}')">${t}</button>`;
    const fil = `<div class=ft>${chip('', 'الكل')}${chip('recv', 'اللي قدّموا')}${chip('good', 'المواظبون')}</div>` + (fsv ? `<button class=fsv onclick=folStageOff()>${esc(fsv)} ✕</button>` : '') + (ff || fsv ? `<h3 class=flh>${F.length} خادم</h3>` : '');
    return monNav() + tabs + `<button class=btn onclick=exportFol()>📥 تصدير الذين قدموا والذين لم يقدموا PDF</button><div class=fs><span class=y><b>${c[2]}</b>قدّم</span><span class=w><b>${c[1]}</b>في الانتظار</span><span><b>${c[0]}</b>لم يصدّر</span></div>` + fil + search(F);
  };
})();
