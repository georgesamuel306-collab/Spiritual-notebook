// التنقل بين الصفحات بالسحب: الصفحتين بيتحركوا جنب بعض زي تقليب الصور
(() => {
  let s = null, busy = false, supBusy = false;
  // أماكن ليها سحب خاص بيها أو بيتكتب فيها
  const skip = '.days,#sh,nav,header,input,textarea,select';
  const css = document.createElement('style');
  css.textContent = '#app{overflow-x:hidden;overflow-x:clip}body{touch-action:pan-y pinch-zoom}';
  document.head.appendChild(css);
  const main = () => document.querySelector('main');
  const tx = x => `translate3d(${x}px,0,0)`;

  // الأرقام ودايرة التقدم تظهر على طول من غير حركة
  function finish(root) {
    root.querySelectorAll('.cu').forEach(n => n.textContent = n.dataset.v);
    root.querySelectorAll('.rg').forEach(r => { r.style.transition = 'none'; r.style.strokeDashoffset = 239 * (1 - r.dataset.p); });
  }

  // نسخة جاهزة من الصفحة المجاورة
  function preview(tab) {
    const g = document.createElement('main'), m = s.m, head = document.querySelector('header');
    g.innerHTML = { day: dayHtml, me: meHtml, cm: cmHtml, sup: supHtml, svc: window.svcHtml }[tab]();
    g.dataset.t = tab;
    g.style.cssText = `margin:0 auto;box-sizing:border-box;width:${m.offsetWidth}px;will-change:transform`;
    // الإطار بيقص اللي برة الشاشة عشان الصفحة كلها ما تتزحزحش
    const box = document.createElement('div');
    box.style.cssText = `position:absolute;left:0;width:100%;top:${head.offsetHeight - 16 + scrollY}px;overflow-x:hidden;overflow-x:clip;pointer-events:none`;
    box.appendChild(g);
    document.body.appendChild(box);
    finish(g);
    if (tab == 'day') {
      updB();
      const days = g.querySelector('.days'), on = g.querySelector('.d.on');
      if (days && on) {
        const a = on.getBoundingClientRect(), b = days.getBoundingClientRect();
        days.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2;
      }
    }
    return g;
  }

  function draw() {
    s.m.style.transform = tx(s.x);
    if (s.g) s.g.style.transform = tx(s.x - s.dir * s.w);
  }
  // يكمل الحركة من مكان الصباع لحد المكان المطلوب
  function slide(st, to) {
    const ms = Math.max(140, Math.min(280, Math.abs(to - st.x) * 0.8));
    const run = (el, off) => el.animate([{ transform: tx(st.x + off) }, { transform: tx(to + off) }], { duration: ms, easing: 'cubic-bezier(.22,.7,.25,1)', fill: 'forwards' });
    const list = [run(st.m, 0)];
    if (st.g) list.push(run(st.g, -st.dir * st.w));
    return Promise.all(list.map(a => a.finished));
  }
  function clean(st) {
    if (st.g) st.g.parentNode.remove();
    st.m.getAnimations().forEach(a => a.cancel());
    st.m.style.transform = st.m.style.willChange = '';
  }
  async function back() {
    const st = s;
    s = null;
    if (!st || !st.drag) return;
    busy = true;
    try { await slide(st, 0); } finally { clean(st); busy = false; }
  }

  addEventListener('touchstart', e => {
    const t = e.touches[0];
    // أطراف الشاشة سايبينها لزرار الرجوع بتاع الموبايل
    if (s || !D || busy || e.touches.length > 1 || $('sh') || !main() || e.target.closest(skip) || t.clientX < 24 || t.clientX > innerWidth - 24) return;
    s = { x0: t.clientX, y0: t.clientY, t0: e.timeStamp, x: 0, drag: false, m: main(), w: innerWidth };
    // بيانات المتابعة تتحمل بدري عشان الصفحة تبان وانت بتسحب
    if (S.role == 'supervisor' && !sup && !supBusy) { supBusy = true; loadSup().catch(() => {}).finally(() => supBusy = false); }
  }, { passive: true });
  addEventListener('touchmove', e => {
    if (!s) return;
    if (e.touches.length > 1) return back();
    const t = e.touches[0], dx = t.clientX - s.x0, dy = t.clientY - s.y0;
    if (!s.drag) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      // حركة لفوق أو لتحت: سيبها للسكرول
      if (Math.abs(dx) < Math.abs(dy) * 1.3) { s = null; return; }
      s.tabs = [...document.querySelectorAll('nav button')].map(b => b.dataset.t);
      s.i = s.tabs.indexOf(S.tab);
      s.drag = true;
      s.from = dx; // يبدأ من الصفر من غير نطة
      s.m.style.willChange = 'transform';
    }
    // التطبيق من اليمين للشمال: السحب لليمين يودي للصفحة اللي بعدها
    const move = dx - s.from, dir = (move || dx) > 0 ? 1 : -1, next = s.tabs[s.i + dir];
    if (dir !== s.dir) {
      if (s.g) s.g.parentNode.remove();
      s.dir = dir;
      s.next = next;
      s.g = next ? preview(next) : null;
    }
    s.x = s.next ? move : move * 0.2; // مقاومة لو مفيش صفحة
    draw();
  }, { passive: true });
  addEventListener('touchcancel', back);
  addEventListener('touchend', async e => {
    if (!s || !s.drag) { s = null; return; }
    const dx = e.changedTouches[0].clientX - s.x0, dist = Math.abs(dx);
    const fast = dist > 40 && dist / (e.timeStamp - s.t0) > 0.4;
    if (!s.next || dx * s.dir < 0 || !(fast || dist > s.w * 0.25)) return back();
    const st = s;
    s = null;
    busy = true;
    try {
      await slide(st, st.dir * st.w);
      // الهيدر يفضل زي ما هو عشان اللوجو ما يرمشش
      const head = document.querySelector('header');
      await go(st.next);
      const fresh = document.querySelector('header');
      if (head && fresh && head !== fresh) fresh.replaceWith(head);
      const m = main();
      if (m) finish(m);
    } finally {
      clean(st);
      busy = false;
    }
  }, { passive: true });
})();
