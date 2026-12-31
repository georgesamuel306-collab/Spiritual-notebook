// آية اليوم فوق النوتة
let verse = null, verseBusy = false;
function verseHtml() {
  return '<div class=card id=vs' + (verse ? '' : ' hidden') + ' style="text-align:center;border:2px solid var(--g)"><div class=g style="margin:0">📖 آية اليوم</div><p id=vsb style="margin:6px 0;font-size:18px;font-weight:700;line-height:2">' + (verse ? esc(verse.body) : '') + '</p><span class=m id=vsr>' + (verse ? esc(verse.ref) : '') + '</span></div>';
}
async function verseLoad() {
  if (!D || verseBusy || (verse && verse.day == cday(new Date()))) return;
  verseBusy = true;
  try {
    verse = await rpc('nb_verse');
    const c = $('vs');
    if (verse && c) {
      $('vsb').textContent = verse.body;
      $('vsr').textContent = verse.ref;
      c.hidden = false;
    }
  } catch (e) {}
  verseBusy = false;
}
const dayHtml0 = dayHtml;
dayHtml = function () {
  return verseHtml() + dayHtml0();
};
const render2 = render;
render = function () {
  render2();
  verseLoad();
};
// الآية تتغير لوحدها مع اليوم الجديد
setInterval(verseLoad, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) verseLoad(); });
if (D) render();
