// Pointer- and scroll-driven interactions. Everything here answers the visitor;
// continuous motion lives in CSS and is disabled under prefers-reduced-motion.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const $ = s => document.querySelector(s);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

// Hero: devices drift with the pointer at different depths, plus a soft spotlight.
const hero = $('.hero');
if (hero) {
  let frame = 0, event;
  const update = () => {
    frame = 0;
    const r = hero.getBoundingClientRect();
    const x = (event.clientX - r.left) / r.width, y = (event.clientY - r.top) / r.height;
    hero.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    hero.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
    if (!reduced.matches) {
      hero.style.setProperty('--px', ((x - .5) * 2).toFixed(3));
      hero.style.setProperty('--py', ((y - .5) * 2).toFixed(3));
    }
  };
  hero.addEventListener('pointermove', e => {
    if (!finePointer.matches) return;
    event = e;
    frame ||= requestAnimationFrame(update);
  });
  hero.addEventListener('pointerleave', () => {
    hero.style.setProperty('--px', 0);
    hero.style.setProperty('--py', 0);
  });
}

// Project cards tilt toward the pointer with a moving glare.
for (const card of document.querySelectorAll('.project-visual')) {
  card.addEventListener('pointermove', e => {
    if (!finePointer.matches) return;
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    card.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
    card.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
    if (reduced.matches) return;
    card.style.setProperty('--ry', `${((x - .5) * 7).toFixed(2)}deg`);
    card.style.setProperty('--rx', `${((.5 - y) * 6).toFixed(2)}deg`);
  });
  card.addEventListener('pointerleave', () => {
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
  });
}

// Primary buttons lean toward the pointer.
for (const button of document.querySelectorAll('.magnetic')) {
  button.addEventListener('pointermove', e => {
    if (!finePointer.matches || reduced.matches) return;
    const r = button.getBoundingClientRect();
    const x = clamp((e.clientX - r.left - r.width / 2) * .22, -10, 10);
    const y = clamp((e.clientY - r.top - r.height / 2) * .3, -8, 8);
    button.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
  });
  button.addEventListener('pointerleave', () => { button.style.translate = ''; });
}

// Scroll progress bar and the brand star's rotation.
const header = $('.header');
let scrollFrame = 0;
function onScroll() {
  scrollFrame = 0;
  const max = document.documentElement.scrollHeight - innerHeight;
  const progress = max > 0 ? clamp(scrollY / max, 0, 1) : 0;
  header?.style.setProperty('--progress', progress.toFixed(4));
  if (!reduced.matches) document.querySelectorAll('.brand-symbol').forEach(s => s.style.setProperty('--spin', `${(scrollY * .25).toFixed(1)}deg`));
}
addEventListener('scroll', () => { scrollFrame ||= requestAnimationFrame(onScroll); }, {passive: true});
onScroll();

// Scrollspy: highlight the nav link for the section in view.
// #main wraps every section, so the hero stands in for the Home link.
const sections = new Map([...document.querySelectorAll('#navigation a')].map(a => {
  const href = a.getAttribute('href');
  return [href === '#main' ? hero : document.querySelector(href), a];
}).filter(([section]) => section));
if ('IntersectionObserver' in window) {
  const spy = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const active = sections.get(entry.target);
      for (const link of sections.values()) link.classList.toggle('active', link === active);
    }
  }, {rootMargin: '-45% 0px -50% 0px'});
  sections.forEach((_, section) => spy.observe(section));
}

// Count metrics up the first time they appear.
const counters = document.querySelectorAll('[data-count]');
if (counters.length && 'IntersectionObserver' in window && !reduced.matches) {
  const counterObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      counterObserver.unobserve(entry.target);
      const el = entry.target, end = Number(el.dataset.count), start = performance.now(), duration = 1400;
      const tick = now => {
        const t = clamp((now - start) / duration, 0, 1), eased = 1 - Math.pow(1 - t, 4);
        el.textContent = `${(end * eased).toFixed(2)}%`;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }, {threshold: .6});
  counters.forEach(c => counterObserver.observe(c));
}
