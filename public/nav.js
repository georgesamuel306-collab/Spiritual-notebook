// زرار الرجوع: يطلع درجة درجة (خادم ← الخدمة ← المتابعة ← اليوم ← خروج)
(() => {
  // اليوم 0، أي صفحة تانية 1، وكل تفاصيل جوه المتابعة درجة زيادة
  const level = () => S.tab == 'day' ? 0 : S.tab == 'sup' ? 1 + (S.sv.stage ? 1 : 0) + (S.sv.servant ? 1 : 0) : 1;
  const depth = () => (history.state && history.state.d) || 0;
  let rewinding = false;

  cur = function () {
    return { t: S.tab, sg: S.sv.stage, sv: S.sv.servant, d: level() };
  };

  // يخلي سجل الرجوع مطابق لمكانك، من غير ما يتراكم مع التنقل بين الصفحات
  nav = function () {
    if (rewinding) return;
    const n = level(), h = depth();
    if (n < h) {
      rewinding = true;
      history.go(n - h);
    } else if (n == h) {
      history.replaceState(cur(), '');
    } else {
      for (let k = h + 1; k <= n; k++) history.pushState(k == n ? cur() : { t: S.tab, sg: k > 1 ? S.sv.stage : null, sv: null, d: k }, '');
    }
  };

  // رجوع إحنا اللي طلبناه: الصفحة مرسومة خلاص، بنظبط السجل بس
  addEventListener('popstate', e => {
    if (!rewinding) return;
    e.stopImmediatePropagation();
    rewinding = false;
    if (depth() == level()) history.replaceState(cur(), '');
    else nav();
  }, true);
})();
