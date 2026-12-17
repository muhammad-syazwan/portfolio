/* =====================================================================
   PORTFOLIO SCRIPT  -  extra features only
   All content (text, picture links, email and LinkedIn links) lives in the
   HTML files. This file only adds behaviour:

     1. Mobile menu (hamburger button)
     2. Animated contour-line background
     3. Scroll indicator (section name, percentage, progress line)
     4. Cursor coordinates in the hero section
     5. About me picture slideshow (changes every 5 seconds)
     6. Content fades in while scrolling
   ===================================================================== */

const $  = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];


/* ---------- 1. Mobile menu ---------- */
function initNavMenu() {
  const nav = $('#nav');
  const burger = $('.burger', nav);
  burger.onclick = () => burger.setAttribute('aria-expanded', nav.classList.toggle('open'));
  $$('li a, .nav-cta', nav).forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
  }));
}


/* ---------- 2. Animated contour-line background ---------- */
function initContourBackground() {
  const canvas = $('#bg');
  const ctx = canvas.getContext('2d');

  const CELL = 18;                                    // grid size in px (bigger = faster, rougher)
  const LEVELS = [-2.2, -1.6, -1, -0.4, 0.2, 0.8, 1.4, 2]; // heights where a line is drawn
  const FRAME_GAP = 40;                               // ms between frames (about 25 fps)
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let cols, rows, heights, lastFrame = 0;

  function resize() {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    cols = Math.ceil(canvas.width / CELL) + 1;
    rows = Math.ceil(canvas.height / CELL) + 1;
    heights = new Float32Array((cols + 1) * (rows + 1));
  }

  // Smoothly changing "terrain": a mix of moving waves
  function terrain(x, y, t) {
    return Math.sin(x * 1.7 + t)
         + Math.sin(y * 2.1 - t * 0.8)
         + Math.sin((x + y) * 1.2 + t * 0.6)
         + 0.8 * Math.sin(Math.hypot(x - 2, y - 1.5) * 2.4 - t);
  }

  function drawFrame(now) {
    requestAnimationFrame(drawFrame);
    if (now - lastFrame < FRAME_GAP && !reduceMotion) return;
    lastFrame = now;

    // 1) Calculate the terrain height at every grid corner
    const time = now / 4000, scale = CELL / 260, width = cols + 1;
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        heights[j * width + i] = terrain(i * scale, j * scale, time);
      }
    }

    // 2) Draw contour lines (marching squares): a line crosses a grid square
    //    wherever the height goes from below to above a level.
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--contour');
    ctx.lineWidth = 1.2;
    ctx.beginPath();

    for (const level of LEVELS) {
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const topLeft     = heights[j * width + i];
          const topRight    = heights[j * width + i + 1];
          const bottomRight = heights[(j + 1) * width + i + 1];
          const bottomLeft  = heights[(j + 1) * width + i];
          const x0 = i * CELL, y0 = j * CELL, points = [];

          if ((topLeft < level)    !== (topRight < level))    points.push(x0 + CELL * (level - topLeft) / (topRight - topLeft), y0);
          if ((topRight < level)   !== (bottomRight < level)) points.push(x0 + CELL, y0 + CELL * (level - topRight) / (bottomRight - topRight));
          if ((bottomLeft < level) !== (bottomRight < level)) points.push(x0 + CELL * (level - bottomLeft) / (bottomRight - bottomLeft), y0 + CELL);
          if ((topLeft < level)    !== (bottomLeft < level))  points.push(x0, y0 + CELL * (level - topLeft) / (bottomLeft - topLeft));

          if (points.length >= 4) { ctx.moveTo(points[0], points[1]); ctx.lineTo(points[2], points[3]); }
          if (points.length === 8) { ctx.moveTo(points[4], points[5]); ctx.lineTo(points[6], points[7]); }
        }
      }
    }
    ctx.stroke();
  }

  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(drawFrame);
}


/* ---------- 3. Scroll indicator (section name + percentage + progress line) ---------- */
function initScrollIndicator() {
  const GAP = 110;        // px of empty space above AND below the progress line
  const HIDE_AFTER = 900; // ms without scrolling before the indicator fades out

  // The indicator is created here because it is a scripted feature (not page content)
  const label = document.createElement('div');
  const line  = document.createElement('div');
  label.id = 'scrollind'; label.setAttribute('aria-hidden', 'true'); label.innerHTML = '<span></span><b>0%</b>';
  line.id  = 'sline';     line.setAttribute('aria-hidden', 'true');  line.innerHTML  = '<i></i>';
  line.style.top = line.style.bottom = GAP + 'px';   // same space at top and bottom
  document.body.append(label, line);

  const sections = $$('main [data-name]');
  const navLinks = $$('#nav li a');
  let hideTimer;

  function update() {
    const maxScroll = document.documentElement.scrollHeight - innerHeight;
    const progress = maxScroll > 0 ? Math.min(1, scrollY / maxScroll) : 0;

    // Which section is currently on screen?
    let current = sections[0];
    sections.forEach(section => { if (section.getBoundingClientRect().top < innerHeight * 0.4) current = section; });

    $('span', label).textContent = current ? current.dataset.name : '';
    $('b', label).textContent = Math.round(progress * 100) + '%';
    label.style.top = (GAP + progress * (innerHeight - 2 * GAP)) + 'px';
    $('i', line).style.height = (progress * 100) + '%';
    navLinks.forEach(a => a.classList.toggle('on', !!current && a.getAttribute('href') === 'index.html#' + current.id));

    label.classList.add('live'); line.classList.add('live');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { label.classList.remove('live'); line.classList.remove('live'); }, HIDE_AFTER);
  }

  addEventListener('scroll', update, { passive: true });
  update();
  clearTimeout(hideTimer);
  label.classList.remove('live'); line.classList.remove('live'); // hidden until the first scroll
}


/* ---------- 4. Cursor coordinates (range of Peninsular Malaysia) ---------- */
function initCursorCoordinates() {
  const readout = $('#ll');
  if (!readout) return;

  const LAT_MAX = 6.75, LAT_MIN = 1.2;      // north / south limit
  const LNG_MIN = 99.6, LNG_MAX = 104.6;    // west / east limit

  addEventListener('pointermove', e => {
    const lat = LAT_MAX - (e.clientY / innerHeight) * (LAT_MAX - LAT_MIN);
    const lng = LNG_MIN + (e.clientX / innerWidth)  * (LNG_MAX - LNG_MIN);
    readout.textContent = `${lat.toFixed(5)}° N, ${lng.toFixed(5)}° E`;
  });
}


/* ---------- 5. About me slideshow (changes every 5 seconds) ---------- */
function initAboutSlideshow() {
  const slides = $$('.b-slide .slide');
  const dots = $$('.b-slide .dots button');
  if (!slides.length) return;

  const SECONDS = 5;
  let current = 0, timer;

  function show(index) {
    current = index;
    slides.forEach((slide, i) => slide.classList.toggle('on', i === index));
    dots.forEach((dot, i) => dot.classList.toggle('on', i === index));
  }
  function restartTimer() {
    clearInterval(timer);
    timer = setInterval(() => show((current + 1) % slides.length), SECONDS * 1000);
  }

  dots.forEach((dot, i) => dot.addEventListener('click', () => { show(i); restartTimer(); }));
  show(0);
  restartTimer();
}


/* ---------- 6. Content fades in while scrolling ---------- */
function initRevealOnScroll() {
  const targets = $$('.hero .txt, .pcol, section h2, .box, .card, .skill, .entry, .contact-card');

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -60px 0px' });

  targets.forEach(el => {
    const position = [...el.parentElement.children].indexOf(el);
    el.style.transitionDelay = (position % 3) * 90 + 'ms';   // small stagger between neighbours
    el.classList.add('reveal');
    observer.observe(el);
  });
}


/* ---------- Start everything ---------- */
initNavMenu();
initContourBackground();
initCursorCoordinates();
initAboutSlideshow();
initScrollIndicator();
initRevealOnScroll();

// Jump to a section when the page opens with a link such as experiences.html#tac
if (location.hash) setTimeout(() => { const target = $(location.hash); if (target) target.scrollIntoView(); }, 50);
