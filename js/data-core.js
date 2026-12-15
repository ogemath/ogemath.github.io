/* ============================================================
   Справочник ОГЭ по математике — общие помощники и хранилище
   ============================================================ */

// Красивая дробь: frac('a + b', '2')
const frac = (num, den) =>
  '<span class="frac"><span class="num">' + num + '</span><span class="den">' + den + '</span></span>';

// Красивый корень: sqrt('D')
const sqrt = (x) => '<span class="sqrt"><span class="rad">' + x + '</span></span>';

// Сюда разделы добавляются из data-algebra.js, data-geometry.js и data-misc.js
const SECTIONS = [];
