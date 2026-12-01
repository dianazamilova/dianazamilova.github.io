// Блоки 2 и 3, а также 8 и 9: сцена с прокруткой (одна и та же механика, заголовок свой у каждой).
// Страница прокручивается, а сцена стоит на месте (sticky). По мере прокрутки:
//   1) полоса картинок плавно и медленно едет влево, пока главная картинка не окажется по центру экрана;
//   2) главная картинка начинает медленно расти, как только появляется на экране, и к центру экрана уже во весь размер
//      (на десктопе пропорции картинки не меняются, лишнее по краям обрезается экраном; на мобилке кадр плавно меняется на вертикальный);
//   3) потом картинка затемняется, и появляется заголовок «Веб-дизайн».
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;   // без анимации: блоки просто идут друг за другом
  Array.prototype.forEach.call(document.querySelectorAll('.reveal'), initScene);

  function initScene(reveal) {
  var stage = reveal.querySelector('.reveal__stage');
  var track = reveal.querySelector('.gallery__track');
  var main = reveal.querySelector('.gallery__item--project-asset');
  var cover = reveal.querySelector('.section-cover');
  if (!stage || !track || !main || !cover) return;
  var HOLD = parseFloat(reveal.getAttribute('data-hold')) || 0;     // сколько экранов сцена ещё стоит под следующим блоком, который на неё наезжает
  var mainImg = main.querySelector('img');

  /* ---------- настройки сцены (в «экранах» по высоте, 0 = блок встал ровно в экран) ---------- */
  var DRIFT_START = -1;        // полоса начинает ехать влево, когда блок появляется снизу
  var ZOOM_START_DESKTOP = -0.25, ZOOM_START_MOBILE = -0.2;   // когда картинка начинает расти (чем ближе к -1, тем раньше)
  var ZOOM_END = 0.25;            // к этому моменту главная картинка уже во весь размер
  var SHADE_START = 0.25, SHADE_LEN = 0.3;      // затемнение
  var TITLE_START = 0.37, TITLE_LEN = 0.3;   // появление заголовка
  var SCENE_LEN = 0.95;        // сколько экранов сцена стоит на месте после того, как встала в экран

  reveal.classList.add('is-live');

  var wEnd = 0, zoomStart = 0, vh = 0, W = 0, H = 0, left0 = 0, top0 = 0, w0 = 0, h0 = 0, maxShift = 0, D = 0, mobile = false;
  var MOBILE_OFFSET = 0.25;      // на мобилке полоса стартует чуть правее (доля ширины экрана)
  var startOff = 0;
  var crop = (reveal.getAttribute('data-crop') || '82 40.7').split(' ');
  var focusM = parseFloat(reveal.getAttribute('data-focus-mobile'));   // на мобилке: какая часть картинки (доля ширины) окажется по центру экрана в конце
  var FROM_X = parseFloat(crop[0]), FROM_Y = parseFloat(crop[1]);   // кадрирование картинки в полосе, %
  var TO_X = 50, TO_Y = 50;                // кадрирование на весь экран (для мобильной версии меняется ниже)

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function measure() {
    mobile = window.matchMedia('(max-width: 599px), (min-width: 600px) and (max-aspect-ratio: 1/1)').matches;
    TO_X = FROM_X; TO_Y = FROM_Y;   // кадр картинки не меняется
    // исходное положение главной картинки (без наших сдвигов)
    main.style.left = main.style.top = main.style.width = main.style.height = '';
    track.style.transform = '';
    vh = stage.offsetHeight; W = stage.clientWidth; H = vh;
    left0 = main.offsetLeft; top0 = main.offsetTop; w0 = main.offsetWidth; h0 = main.offsetHeight;
    startOff = mobile ? MOBILE_OFFSET * W : 0;
    maxShift = left0 + w0 / 2 - W / 2;     // на сколько надо сдвинуть полосу, чтобы главная картинка встала по центру
    D = SCENE_LEN * vh;
    zoomStart = (mobile ? ZOOM_START_MOBILE : ZOOM_START_DESKTOP) * vh;
    wEnd = Math.max(W, H * w0 / h0);      // во сколько раз картинка вырастет, чтобы закрыть весь экран (пропорции не меняем)
    reveal.style.height = ((1 + HOLD) * vh + D) + 'px';   // плюс экран, если следующий блок наезжает: сцена остаётся на месте
    lastRendered = null;
  }

  var lastRendered = null, lastOff = -1;
  function render(s) {
    s = clamp(s, DRIFT_START * vh, D);
    // Полоса картинок, как только они поднялись, перестаёт ехать вверх и стоит на высоте: от начала увеличения компенсируем прокрутку страницы.
    // Берём настоящую прокрутку (не сглаженную), иначе картинки дёргались бы.
    var real = -reveal.getBoundingClientRect().top;
    var offMax = Math.max(0, -zoomStart);
    var off = clamp(real - zoomStart, 0, offMax);
    if (s === lastRendered && off === lastOff) return;
    lastRendered = s; lastOff = off;

    // 1) полоса едет влево равномерно и медленно, к моменту ZOOM_END главная картинка по центру
    var drift = clamp((s - DRIFT_START * vh) / ((ZOOM_END - DRIFT_START) * vh), 0, 1);
    var shift = -startOff + (maxShift + startOff) * drift;
    track.style.transform = 'translate3d(' + (-shift).toFixed(2) + 'px,' + off.toFixed(2) + 'px,0)';

    // 2) главная картинка растёт: медленно в начале и плавно к концу
    var u = clamp((s - zoomStart) / (ZOOM_END * vh - zoomStart), 0, 1);
    if (u <= 0) {
      main.style.left = main.style.top = main.style.width = main.style.height = '';
      mainImg.style.objectPosition = '';
    } else {
      var e = easeInOut(u);
      var wNow = lerp(w0, wEnd, e);
      var hNow = wNow * h0 / w0;                                 // пропорции картинки не меняем, лишнее обрежется краями экрана
      var cxEnd = (mobile && focusM >= 0 && focusM <= 1) ? W / 2 + (0.5 - focusM) * wEnd : W / 2;   // в конце по центру экрана нужная часть картинки
      var cx = lerp(left0 + w0 / 2 - shift, cxEnd, e);           // центр на экране
      var cy = lerp(top0 + h0 / 2, H / 2 - offMax, e);   // полоса сдвинута вниз на off, поэтому к концу центр ставим с поправкой
      main.style.left = (cx - wNow / 2 + shift).toFixed(2) + 'px';   // плюс сдвиг полосы: она сама едет влево
      main.style.top = (cy - hNow / 2).toFixed(2) + 'px';
      main.style.width = wNow.toFixed(2) + 'px';
      main.style.height = hNow.toFixed(2) + 'px';
      mainImg.style.objectPosition = lerp(FROM_X, TO_X, e).toFixed(2) + '% ' + lerp(FROM_Y, TO_Y, e).toFixed(2) + '%';
    }

    // 3) затемнение и заголовок
    cover.style.setProperty('--shade', clamp((s - SHADE_START * vh) / (SHADE_LEN * vh), 0, 1).toFixed(3));
    cover.style.setProperty('--title', clamp((s - TITLE_START * vh) / (TITLE_LEN * vh), 0, 1).toFixed(3));
  }

  /* ---------- плавность: анимация догоняет прокрутку, поэтому «ступеньки» колёсика сглаживаются ---------- */
  var cur = null, raf = 0, last = 0;
  function target() { return -reveal.getBoundingClientRect().top; }
  function frame(now) {
    raf = 0;
    var t = target();
    if (cur === null) cur = t;
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    cur += (t - cur) * (1 - Math.exp(-dt * 9));
    if (Math.abs(t - cur) < 0.4) cur = t;
    render(cur);
    if (cur !== t) schedule();
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(frame); }

  measure();
  cur = null; schedule();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', function () { measure(); cur = null; schedule(); });
  window.addEventListener('orientationchange', function () { setTimeout(function () { measure(); cur = null; schedule(); }, 200); });
  window.addEventListener('load', function () { measure(); cur = null; schedule(); });
  }
})();

// Блоки 4–7 (десктоп): каждый следующий кейс наезжает на предыдущий, а предыдущий закреплён.
// Наезжает только картинка. Когда верхний край нового блока подходит к верху экрана ближе чем на 20% высоты,
// текст предыдущего блока плавно сменяется новым текстом. Новый текст лежит копией внутри закреплённого предыдущего блока,
// поэтому стоит на месте и не дёргается. Когда новый блок встал на весь экран, показываем его настоящий текст (он ровно на том же месте).
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('.case-stack'), initStack);

  function initStack(stack) {
  if (!document.querySelector('.reveal.is-live')) return;
  var cs = Array.prototype.slice.call(stack.querySelectorAll(':scope > .case'));
  if (cs.length < 2) return;
  var NEXT_AT = 0.2;      // когда до верха экрана остаётся 20% высоты, начинается смена текста

  function realPanel(c) { return c.querySelector(':scope > .case__panel:not(.case__panel--next)'); }
  for (var i = 1; i < cs.length; i++) {
    var src = realPanel(cs[i]);
    if (!src) return;
    var clone = src.cloneNode(true);
    clone.classList.add('case__panel--next');
    clone.setAttribute('aria-hidden', 'true');
    clone.setAttribute('inert', '');
    clone.style.cssText = cs[i].style.cssText;               // те же отступы и размеры текста, что заданы у нового блока
    Array.prototype.forEach.call(clone.querySelectorAll('[id]'), function (n) { n.removeAttribute('id'); });
    Array.prototype.forEach.call(clone.querySelectorAll('a, button'), function (n) { n.setAttribute('tabindex', '-1'); });
    cs[i - 1].appendChild(clone);
  }

  // Кнопка не мигает: у неё просто меняется ссылка на ссылку нового кейса
  var btns = cs.map(function (c) { var p = realPanel(c); return p ? p.querySelector('.case__button') : null; });
  var hrefs = btns.map(function (b) { return b ? b.getAttribute('href') : null; });
  function setHref(i, on) { if (btns[i] && hrefs[i + 1] !== null) btns[i].setAttribute('href', on ? hrefs[i + 1] : hrefs[i]); }

  var mq = window.matchMedia('(max-width: 599px), (min-width: 600px) and (max-aspect-ratio: 1/1)');
  var raf = 0;
  function update() {
    raf = 0;
    if (mq.matches) {                      // мобилка: кейсы просто идут друг за другом
      for (var j = 0; j < cs.length - 1; j++) setHref(j, false);
      stack.classList.remove('is-stacked');
      cs.forEach(function (c) { c.classList.remove('is-next-on', 'is-docked', 'is-next-docked'); });
      return;
    }
    stack.classList.add('is-stacked');
    var vh = window.innerHeight;
    for (var i = 1; i < cs.length; i++) {
      var r = cs[i].getBoundingClientRect().top;
      var on = r <= NEXT_AT * vh;
      cs[i - 1].classList.toggle('is-next-on', on);
      setHref(i - 1, on);
      var docked = r <= 0.5;
      cs[i - 1].classList.toggle('is-next-docked', docked);
      cs[i].classList.toggle('is-docked', docked);
    }
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(update); }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);
  schedule();
  }
})();

// Длинные (низкие и широкие) экраны: у кейсов 10 и 11 текст получает больше места, поэтому растягиваем колонку и чуть увеличиваем шрифт,
// как это получалось у кейсов 4–7. На обычном экране 16:9 коэффициенты равны 1, ничего не меняется.
(function () {
  var root = document.documentElement;
  function fit() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var uw = vw / 1920, uh = vh / 1080;
    var c = Math.min(uw, (uw + uh) / 2, uh * 1.15);
    var sw = Math.min(vh * 2582 / 2160, vw * 0.6724);
    var panel = (vw - sw) / c;                              // ширина текстовой части в единицах макета
    var wk = Math.max(1, Math.min(1.75, panel / 629));      // 629 = ширина текстовой части на экране 1920×1080
    var fk = 1 + (wk - 1) * 0.25;
    root.style.setProperty('--wk', wk.toFixed(3));
    root.style.setProperty('--fk', fk.toFixed(3));
  }
  fit();
  window.addEventListener('resize', fit);
})();
