// تصدير الخادم لنوتته: ملف PDF فيه على شكل النوتة الورق، صف لكل يوم من أول الشهر
(() => {
  const xcss = document.createElement('style');
  xcss.textContent = `.xb{background:var(--card);border-radius:14px;padding:9px 12px;margin:8px 0;font-size:13px;font-weight:700;color:var(--mut);text-align:center;line-height:1.7;box-shadow:0 3px 12px rgba(15,52,96,.08)}
.xb.y{color:var(--okc)}.xb.w{color:#b26a00}
html[data-th=dark] .xb.w{color:#f0b34a}
.xr{border:0;background:none;color:var(--b);font:inherit;font-weight:800;text-decoration:underline}
.btn:disabled{opacity:.45;box-shadow:none}`;
  document.head.appendChild(xcss);

  // نفس ترتيب أعمدة النوتة الورق (من اليمين للشمال)
  const WIDTHS = [96, 58, 58, 58, 62, 58, 150, 150, 66, 66, 90, 96, 180];
  const PW = 1240, PH = 1754, SC = 1.5, RIGHT = (PW + WIDTHS.reduce((a, b) => a + b)) / 2;
  const mark = v => v ? '+' : '';

  function bible(s, t) {
    if (!s) return '';
    try {
      const j = JSON.parse(s);
      return Object.keys(j[t] || {}).map(b => b + ' ' + j[t][b].join('، ')).join(' · ');
    } catch (e) {
      return t == 'ot' ? s : '';
    }
  }

  // الأيام: الشهر الحالي لحد النهارده، والشهر اللي فات كله
  function rows(E, who, mo = mon) {
    const [y, m] = mo.split('-').map(Number);
    const last = mo == D.me.today.slice(0, 7) ? +D.me.today.slice(8) : new Date(Date.UTC(y, m, 0)).getUTCDate();
    const out = [];
    const all = [];
    for (let i = 1; i <= last; i++) {
      const d = mo + '-' + pad(i), e = E[d] || {};
      all.push(e);
      out.push([i, mark(e.bakir), mark(e.ghroub), mark(e.nom), mark(e.other_prayer), mark(e.fasting), bible(e.bible, 'ot'), bible(e.bible, 'nt'),
        mark(e.mass), mark(e.communion), mark(e.confession), e.metanoias || '', mark((e.books || '').trim())]);
    }
    // ملخص الشهر: سطر واحد تحت كل عمود
    const n = k => all.filter(e => e[k]).length, read = t => all.filter(e => bible(e.bible, t)).length;
    out.push(['المجموع', n('bakir'), n('ghroub'), n('nom'), n('other_prayer'), n('fasting'), read('ot'), read('nt'),
      n('mass'), n('communion'), n('confession'), all.reduce((a, e) => a + (e.metanoias || 0), 0), all.filter(e => (e.books || '').trim()).length]);
    return out;
  }

  const colX = i => RIGHT - WIDTHS.slice(0, i).reduce((a, b) => a + b, 0);
  const font = (g, size, bold) => g.font = (bold ? 'bold ' : '') + size + 'px Arial, sans-serif';

  // يقسم الكلام على سطور على قد عرض الخانة
  function wrap(g, text, w) {
    const out = [];
    String(text).split('\n').forEach(part => {
      let line = '';
      part.split(' ').forEach(word => {
        const t = line ? line + ' ' + word : word;
        if (g.measureText(t).width <= w) { line = t; return; }
        if (line) out.push(line);
        line = '';
        for (const ch of word) {
          if (line && g.measureText(line + ch).width > w) { out.push(line); line = ''; }
          line += ch;
        }
      });
      out.push(line);
    });
    return out;
  }

  // خانة من عمود i لحد span أعمدة
  function cell(g, i, span, y, h, lines, o) {
    const w = WIDTHS.slice(i, i + span).reduce((a, b) => a + b, 0), x = colX(i) - w;
    if (o.fill) { g.fillStyle = o.fill; g.fillRect(x, y, w, h); }
    g.strokeRect(x, y, w, h);
    g.fillStyle = '#000';
    font(g, o.size, o.bold);
    const lh = o.size * 1.3;
    lines.forEach((t, k) => g.fillText(t, x + w / 2, y + h / 2 + (k - (lines.length - 1) / 2) * lh));
  }

  function header(g, month, me) {
    const left = colX(WIDTHS.length);
    g.textAlign = 'center';
    font(g, 34, true);
    g.fillText('النوتة الروحية', PW / 2, 56);
    g.fillRect(PW / 2 - 115, 78, 230, 2);
    g.textAlign = 'right';
    font(g, 21, false);
    const put = (label, value, x, y) => g.fillText(label + ': ' + (value || ''), x, y, 385);
    put('الاسم', me.name, RIGHT, 118);
    put('المرحلة', (me.services || []).join('، '), RIGHT - 400, 118);
    put('الشهر', month, left + 385, 118);
    put('رقم الهاتف', me.phone, RIGHT, 154);
    put('أب الاعتراف', me.confession_father, RIGHT - 400, 154);

    g.textAlign = 'center';
    const y = 184, o = { size: 18, bold: true, fill: '#d9e6f5' };
    const one = (i, t) => cell(g, i, 1, y, 76, wrap(g, t, WIDTHS[i] - 8), o);
    font(g, o.size, true);
    one(0, 'الأيام');
    cell(g, 1, 4, y, 38, ['الصلاة من الأجبية'], o);
    ['باكر', 'غروب', 'نوم', 'أخرى'].forEach((t, k) => cell(g, 1 + k, 1, y + 38, 38, [t], o));
    one(5, 'الصوم');
    cell(g, 6, 2, y, 38, ['قراءة الكتاب المقدس'], o);
    cell(g, 6, 1, y + 38, 38, ['عهد قديم'], o);
    cell(g, 7, 1, y + 38, 38, ['عهد جديد'], o);
    ['القداس', 'التناول', 'أب الاعتراف', 'الميطانيات', 'الكتاب الروحي'].forEach((t, k) => { font(g, o.size, true); one(8 + k, t); });
    return y + 76;
  }

  // ترسم الصفحات على canvas عشان العربي يطلع مظبوط
  function draw(data, month, who) {
    const pages = [];
    let g, y;
    const page = () => {
      const c = document.createElement('canvas');
      c.width = PW * SC;
      c.height = PH * SC;
      g = c.getContext('2d');
      g.scale(SC, SC);
      g.fillStyle = '#fff';
      g.fillRect(0, 0, PW, PH);
      g.fillStyle = '#000';
      g.strokeStyle = '#000';
      g.lineWidth = 1.2;
      g.direction = 'rtl';
      g.textBaseline = 'middle';
      pages.push(c);
      y = header(g, month, who);
    };
    page();
    data.forEach((r, n) => {
      const total = n == data.length - 1;
      const size = i => (total ? i == 0 : i == 6 || i == 7 || i == 12) ? 21 : 25;
      const lines = r.map((v, i) => { font(g, size(i), total); return wrap(g, v, WIDTHS[i] - 10); });
      const h = Math.max(42, ...lines.map((l, i) => l.length * size(i) * 1.3 + 10));
      if (y + h > PH - 40) page();
      lines.forEach((l, i) => cell(g, i, 1, y, h, l, { size: size(i), bold: total, fill: total ? '#d9e6f5' : '' }));
      y += h;
    });
    return pages;
  }

  // ملف PDF: كل صفحة صورة على مقاس A4
  function pdf(pages) {
    const enc = new TextEncoder(), parts = [], offs = [];
    let len = 0;
    const add = x => { const b = typeof x == 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
    const obj = (n, dict, stream) => {
      offs[n] = len;
      add(n + ' 0 obj\n' + dict + '\n');
      if (stream) { add('stream\n'); add(stream); add('\nendstream\n'); }
      add('endobj\n');
    };
    add('%PDF-1.4\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => (3 + i * 3) + ' 0 R').join(' ')}] >>`);
    pages.forEach((c, i) => {
      const n = 3 + i * 3;
      const jpg = Uint8Array.from(atob(c.toDataURL('image/jpeg', 0.92).split(',')[1]), ch => ch.charCodeAt(0));
      const w = c.width > c.height ? 842 : 595, h = c.width > c.height ? 595 : 842;
      const body = `q ${w} 0 0 ${h} 0 0 cm /I Do Q`;
      obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /I ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`);
      obj(n + 1, `<< /Length ${body.length} >>`, body);
      obj(n + 2, `<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`, jpg);
    });
    const xref = len, count = 3 + pages.length * 3;
    add('xref\n0 ' + count + '\n0000000000 65535 f \n');
    for (let n = 1; n < count; n++) add(String(offs[n]).padStart(10, '0') + ' 00000 n \n');
    add(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return parts;
  }

  async function deliver(pages, name) {
    const file = new File(pdf(pages), name + '.pdf', { type: 'application/pdf' });
    // على الموبايل نفتح المشاركة (حفظ أو واتساب)، ولو مش متاحة ننزل الملف
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name == 'AbortError') return false; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    return true;
  }
  const monthName = (mo = mon) => { const [y, m] = mo.split('-').map(Number); return MN[m - 1] + ' ' + y; };
  const monthNo = (mo = mon) => +mo.slice(5);

  // ---- نافذة التصدير: من آخر جمعة في الشهر لأول جمعة في الشهر الجديد (الطرفين محسوبين) ----
  // بترجّع month (الشهر المفتوح تصديره أو null)، وlast/closes لو مفتوحة، وopens (ميعاد الفتح الجاي) لو مقفولة
  const dowOf = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const ymd = (y, m, d) => y + '-' + pad(m) + '-' + pad(d);
  const firstFri = (y, m) => 1 + (5 - dowOf(y, m, 1) + 7) % 7;
  const lastFri = (y, m) => { const n = new Date(Date.UTC(y, m, 0)).getUTCDate(); return n - (dowOf(y, m, n) + 2) % 7; };
  window.exWin = (today = D.me.today) => {
    const y = +today.slice(0, 4), m = +today.slice(5, 7), d = +today.slice(8);
    const ny = m == 12 ? y + 1 : y, nm = m == 12 ? 1 : m + 1;
    if (d >= lastFri(y, m)) return { month: today.slice(0, 7), closes: ymd(ny, nm, firstFri(ny, nm)) };
    if (d <= firstFri(y, m)) {
      const py = m == 1 ? y - 1 : y, pm = m == 1 ? 12 : m - 1;
      return { month: py + '-' + pad(pm), closes: ymd(y, m, firstFri(y, m)) };
    }
    return { month: null, opens: ymd(y, m, lastFri(y, m)) };
  };
  const prevMo = t => new Date(Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 2, 1)).toISOString().slice(0, 7);

  // الشهور المفتوح تصديرها دلوقتي: التلقائي + اللي المشرف فتحه، ناقص اللي قفله (الأحدث الأول)
  // ميعاد الفتح التلقائي لشهر: [آخر جمعة فيه، أول جمعة في اللي بعده]
  window.exAuto = mo => {
    const y = +mo.slice(0, 4), m = +mo.slice(5), ny = m == 12 ? y + 1 : y, nm = m == 12 ? 1 : m + 1;
    return [ymd(y, m, lastFri(y, m)), ymd(ny, nm, firstFri(ny, nm))];
  };
  const inRange = (r, t) => !!(r.from && r.to && t >= r.from && t <= r.to);
  window.exOpen = () => {
    const w = exWin(), out = [];
    let [y, m] = START.split('-').map(Number);
    for (;;) {
      const v = y + '-' + pad(m);
      if (v > D.me.today.slice(0, 7)) break;
      const st = window.exState ? exState(v) : 'auto';
      if (st == 'open' || (st == 'auto' && v == w.month) || (st == 'range' && inRange(exRange(v), D.me.today))) out.unshift(v);
      if (++m > 12) { m = 1; y++; }
    }
    return out;
  };

  // حالة تسليم الخادم نفسه (صدّر؟ أبونا أكد الاستلام؟) للشهور المفتوحة، أو للشهر اللي فات لو مفيش
  let XS = {}, XSbusy = false;
  const xsMonths = () => { const o = exOpen(); return o.length ? o : [prevMo(D.me.today)].filter(m => m >= START); };
  const stale = m => !XS[m] || Date.now() - XS[m].t > 30000;
  window.loadXS = async (force) => {
    if (XSbusy) return;
    XSbusy = true;
    for (const mo of xsMonths()) {
      if (!force && !stale(mo)) continue;
      try {
        const r = await rpc('nb_my_export', { tok: S.tok, p_month: mo + '-01' });
        XS[mo] = { t: Date.now(), exported: !!r.exported, received: !!r.received };
      } catch (e) {
        XS[mo] = { t: Date.now(), err: true };
      }
    }
    XSbusy = false;
    if (D && S.tab == 'me') render();
  };

  const moName = mo => MN[+mo.slice(5) - 1];
  const dayName = d => wf(d) + ' ' + fmt(d);
  function status(mo, open) {
    const x = XS[mo];
    if (!x) return '';
    if (x.err) return '<div class=xb>تعذر تحميل حالة التسليم <button class=xr onclick=loadXS(true)>إعادة المحاولة</button></div>';
    if (x.received) return `<div class='xb y'>✅ أبونا استلم نوتة ${moName(mo)}</div>`;
    if (x.exported) return `<div class='xb w'>🟠 صدّرت نوتة ${moName(mo)} — ابعتها لأبونا على واتساب وهو هيأكد الاستلام</div>`;
    return open ? `<div class='xb w'>لسه ما صدّرتش نوتة ${moName(mo)}</div>` : '';
  }
  function exBlock() {
    if (!XSbusy && xsMonths().some(stale)) loadXS();
    const w = exWin(), open = exOpen();
    let h = '<div class=xw>';
    if (open.length) {
      h += open.map(mo => `<button class=btn onclick="exportMonth('${mo}')">📥 تصدير نوتة ${moName(mo)} PDF</button><div class=xb>${mo == w.month && exState(mo) == 'auto' ? 'التصدير مفتوح لحد ' + dayName(w.closes) : window.exState && exState(mo) == 'range' ? 'التصدير مفتوح لحد ' + dayName(exRange(mo).to) : 'التصدير مفتوح دلوقتي'}</div>` + status(mo, true)).join('');
    } else {
      // مقفول: إما المشرف قافل الشهر، أو لسه ميعاد الفتح التلقائي ما جاش
      const y = +D.me.today.slice(0, 4), m = +D.me.today.slice(5, 7);
      // أقرب ميعاد محدد بالتاريخ لسه ما جاش
      const soon = [...new Set([D.me.today.slice(0, 7), w.month, prevMo(D.me.today)])]
        .filter(v => v && v >= START && window.exState && exState(v) == 'range' && exRange(v).from > D.me.today)
        .map(v => exRange(v)).sort((a, b) => a.from < b.from ? -1 : 1)[0];
      const st = window.exState ? exState(w.month || D.me.today.slice(0, 7)) : 'auto';
      const why = soon ? `التصدير بيفتح ${dayName(soon.from)} لحد ${dayName(soon.to)}`
        : st != 'auto' ? 'التصدير مقفول دلوقتي'
        : `التصدير بيفتح ${dayName(w.opens || ymd(y, m, lastFri(y, m)))} (آخر جمعة في الشهر) لحد أول جمعة في الشهر الجديد`;
      h += `<button class=btn disabled>📥 تصدير الشهر PDF</button><div class=xb>${why}</div>` + xsMonths().map(mo => status(mo, false)).join('');
    }
    return h + '</div>';
  }

  window.exportMonth = async (mo) => {
    if (!exOpen().includes(mo)) return toast('التصدير مقفول دلوقتي');
    const ok = await deliver(draw(rows(D.E, D.me, mo), monthName(mo), D.me), D.me.name + ' ' + monthNo(mo));
    if (!ok) return;
    // تسجيل إن الخادم صدّر (مش معناها إنها وصلت لأبونا؛ المشرف هو اللي بيأكد الاستلام)
    try {
      await rpc('nb_mark_export', { tok: S.tok, p_month: mo + '-01' });
      XS = {};
      loadXS();
      toast('بعد ما تبعتها لأبونا على واتساب، هو هيأكد الاستلام ✅');
    } catch (e) { toast(e.net ? 'الملف اتعمل، بس حالة التصدير ما اتسجلتش. صدّر تاني لما النت يرجع' : e.message); }
  };
  // المشرف يطلع نوتة أي خادم بنفس شكل نوتة الخادم
  window.exportServant = () => {
    const s = SV_D.servant;
    return deliver(draw(rows(SV_D.E, { name: s.name, phone: s.phone, services: s.services, confession_father: s.father }), monthName(), { name: s.name, phone: s.phone, services: s.services, confession_father: s.father }), s.name + ' ' + monthNo());
  };

  // ---- ملخصات المشرف (صفحة أفقية) ----
  const SW = 1754, SH = 1240;
  const COLS = [['الاسم', 260, s => s.name], ['أيام التسجيل', 92, s => s.days_logged], ['أيام كاملة', 82, s => s.days_ok],
    ['باكر', 74, s => s.bakir], ['غروب', 74, s => s.ghroub], ['نوم', 74, s => s.nom], ['أخرى', 74, s => s.other_prayer],
    ['صوم', 74, s => s.fasting], ['قداس', 74, s => s.mass], ['تناول', 74, s => s.communion], ['اعتراف', 74, s => s.confession],
    ['ميطانيات', 90, s => s.metanoias], ['أيام قراءة', 82, s => s.read_days], ['آخر تسجيل', 120, s => s.last_day ? +s.last_day.slice(8) + '/' + +s.last_day.slice(5, 7) : '—']];
  const SUM = ['days_logged', 'days_ok', 'bakir', 'ghroub', 'nom', 'other_prayer', 'fasting', 'mass', 'communion', 'confession', 'metanoias', 'read_days'];
  const TW = COLS.reduce((a, c) => a + c[1], 0), SR = (SW + TW) / 2;

  // مجموع مجموعة خدام (آخر تسجيل = أحدث واحد)
  function total(list) {
    const t = { name: 'المجموع (' + list.length + ' خادم)' };
    SUM.forEach(k => t[k] = list.reduce((a, s) => a + +s[k], 0));
    t.last_day = list.map(s => s.last_day || '').sort().pop();
    return t;
  }

  function drawSummary(title, groups, month) {
    const pages = [];
    let g, y;
    const row = (s, o) => {
      let x = SR;
      COLS.forEach((c, i) => {
        x -= c[1];
        if (o.fill) { g.fillStyle = o.fill; g.fillRect(x, y, c[1], o.h); }
        g.strokeRect(x, y, c[1], o.h);
        g.fillStyle = o.warn && i > 0 && i < 13 && s.days_logged == 0 ? '#b3261e' : '#000';
        g.font = (o.bold ? 'bold ' : '') + o.size + 'px Arial, sans-serif';
        g.fillText(String(o.head ? c[0] : c[2](s)), x + c[1] / 2, y + o.h / 2, c[1] - 8);
      });
      y += o.h;
    };
    const page = () => {
      const c = document.createElement('canvas');
      c.width = SW * SC; c.height = SH * SC;
      g = c.getContext('2d');
      g.scale(SC, SC);
      g.fillStyle = '#fff'; g.fillRect(0, 0, SW, SH);
      g.strokeStyle = '#000'; g.lineWidth = 1.2; g.direction = 'rtl'; g.textBaseline = 'middle'; g.textAlign = 'center';
      pages.push(c);
      g.fillStyle = '#000'; g.font = 'bold 34px Arial, sans-serif';
      g.fillText('النوتة الروحية - ' + title, SW / 2, 50);
      g.textAlign = 'right'; g.font = '22px Arial, sans-serif';
      g.fillText('الشهر: ' + month, SR, 100);
      g.textAlign = 'center';
      y = 125;
      row(null, { head: true, bold: true, size: 17, h: 52, fill: '#d9e6f5' });
    };
    page();
    groups.forEach(gr => {
      const need = (gr.name ? 46 : 0) + 44 * 2;
      if (y + need > SH - 40) page();
      if (gr.name) {
        g.fillStyle = '#eef3fa'; g.fillRect(SR - TW, y, TW, 46); g.strokeRect(SR - TW, y, TW, 46);
        g.fillStyle = '#000'; g.font = 'bold 24px Arial, sans-serif'; g.textAlign = 'right';
        g.fillText(gr.name, SR - 14, y + 23); g.textAlign = 'center';
        y += 46;
      }
      gr.list.forEach(s => { if (y + 44 > SH - 40) page(); row(s, { size: 22, h: 44, warn: true }); });
      if (y + 44 > SH - 40) page();
      row(total(gr.list), { size: 22, h: 44, bold: true, fill: '#d9e6f5' });
      if (gr.name) y += 14;
    });
    if (groups.length > 1) {
      if (y + 50 > SH - 40) page();
      const seen = new Map();
      groups.forEach(gr => gr.list.forEach(s => seen.set(s.id, s)));
      const t = total([...seen.values()]);
      t.name = 'المجموع العام (' + seen.size + ' خادم)';
      row(t, { size: 22, h: 50, bold: true, fill: '#c3d7ee' });
    }
    return pages;
  }

  async function report() {
    const r = await rpc('nb_sup_report', { tok: S.tok, p_month: mon + '-01' });
    return r.filter(s => (s.services || []).length);
  }
  window.exportStage = async function () {
    try {
      const list = (await report()).filter(s => s.services.includes(S.sv.stage));
      await deliver(drawSummary(S.sv.stage, [{ name: '', list }], monthName()), 'ملخص ' + S.sv.stage + ' ' + monthNo());
    } catch (e) { toast(e.message); }
  };
  window.exportAll = async function () {
    try {
      const all = await report(), names = [...SV];
      all.forEach(s => s.services.forEach(x => { if (!names.includes(x)) names.push(x); }));
      const groups = names.map(n => ({ name: n, list: all.filter(s => s.services.includes(n)) })).filter(x => x.list.length);
      await deliver(drawSummary('ملخص الخدمة كلها', groups, monthName()), 'ملخص الخدمة كلها ' + monthNo());
    } catch (e) { toast(e.message); }
  };

  // ---- كشف أسماء: الذين قدموا / الذين لم يقدموا (للمشرف) ----
  function drawNames(title, list, month) {
    const W = 1240, H = 1754, RH = 62, pages = [], X = W - 80;
    let g, y;
    const page = () => {
      const c = document.createElement('canvas');
      c.width = W * SC; c.height = H * SC;
      g = c.getContext('2d');
      g.scale(SC, SC);
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#000'; g.lineWidth = 1.2; g.direction = 'rtl'; g.textBaseline = 'middle';
      pages.push(c);
      g.fillStyle = '#000'; g.textAlign = 'center'; g.font = 'bold 42px Arial, sans-serif';
      g.fillText(title + ' (' + list.length + ')', W / 2, 80);
      g.textAlign = 'right'; g.font = '26px Arial, sans-serif';
      g.fillText('الشهر: ' + month, X, 140);
      y = 175;
    };
    const cols = [['م', 70], ['الاسم', 420], ['الخدمة', 590]];
    const row = (vals, o) => {
      let x = X;
      cols.forEach((c, i) => {
        x -= c[1];
        if (o.fill) { g.fillStyle = o.fill; g.fillRect(x, y, c[1], RH); }
        g.strokeRect(x, y, c[1], RH);
        g.fillStyle = '#000'; g.textAlign = 'center';
        g.font = (o.bold ? 'bold ' : '') + '26px Arial, sans-serif';
        g.fillText(String(vals[i]), x + c[1] / 2, y + RH / 2, c[1] - 12);
      });
      y += RH;
    };
    page();
    row(['م', 'الاسم', 'الخدمة'], { bold: true, fill: '#d9e6f5' });
    if (!list.length) { g.fillStyle = '#000'; g.textAlign = 'center'; g.fillText('لا يوجد', W / 2, y + 50); }
    list.forEach((s, i) => {
      if (y + RH > H - 60) { page(); row(['م', 'الاسم', 'الخدمة'], { bold: true, fill: '#d9e6f5' }); }
      row([i + 1, s.name, s.services.join(' · ')], {});
    });
    return pages;
  }

  async function deliverFiles(files) {
    if (navigator.canShare && navigator.canShare({ files })) {
      try { return await navigator.share({ files }); } catch (e) { if (e.name == 'AbortError') return; }
    }
    files.forEach((file, i) => setTimeout(() => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    }, i * 600));
  }

  window.exportFol = async function () {
    try {
      const L = folList(), n = monthNo(), mn = monthName();
      const mk = (t, list) => new File(pdf(drawNames(t, list, mn)), t + ' ' + n + '.pdf', { type: 'application/pdf' });
      await deliverFiles([mk('الذين قدموا', L.filter(s => s.received)), mk('الذين لم يقدموا', L.filter(s => !s.received))]);
    } catch (e) { toast(e.message); }
  };

  // زراير التصدير في صفحات المشرف
  const supHtml0 = supHtml;
  supHtml = function () {
    const h = supHtml0();
    if (!h) return h;
    const b = (fn, t) => `<button class=btn onclick=${fn}()>📥 ${t}</button>`;
    if (S.sv.servant && SV_D) return h.replace('<div class=vw id=vw>', () => b('exportServant', 'تصدير نوتة الخادم PDF') + '<div class=vw id=vw>');
    return h.replace('</div><div class=sgrid>', () => '</div>' + (S.sv.stage ? b('exportStage', 'تصدير ملخص المرحلة PDF') : b('exportAll', 'تصدير ملخص الخدمة كلها PDF')) + '<div class=sgrid>');
  };

  const meHtml0 = meHtml;
  meHtml = function () {
    return meHtml0() + exBlock();
  };
  if (D) render();
})();
