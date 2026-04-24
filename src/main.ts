import './style.css';
import { initHeroScene } from './heroScene';
import { initAboutScene } from './aboutScene';
import { initContactScene } from './contactScene';

// Custom cursor
const dot = document.getElementById('cursor-dot')!;
const ring = document.getElementById('cursor-ring')!;
let cx = window.innerWidth / 2;
let cy = window.innerHeight / 2;
let rx = cx, ry = cy;

document.addEventListener('mousemove', (e) => {
  cx = e.clientX; cy = e.clientY;
});

const animCursor = () => {
  rx += (cx - rx) * 0.12;
  ry += (cy - ry) * 0.12;
  dot.style.left = cx + 'px';
  dot.style.top = cy + 'px';
  ring.style.left = rx + 'px';
  ring.style.top = ry + 'px';
  requestAnimationFrame(animCursor);
};
animCursor();

document.querySelectorAll('a, button').forEach((el) => {
  el.addEventListener('mouseenter', () => document.body.classList.add('cursor-hover'));
  el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover'));
});

// Nav scroll behavior
const nav = document.getElementById('nav')!;
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 50);
});

// Smooth scroll nav links
document.querySelectorAll('[data-nav]').forEach((link) => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const href = (link as HTMLAnchorElement).getAttribute('href')!;
    document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
  });
});

// Three.js Scenes
const heroCanvas = document.getElementById('three-canvas') as HTMLCanvasElement;
initHeroScene(heroCanvas);

// About scene (init when visible)
const aboutCanvas = document.getElementById('about-canvas') as HTMLCanvasElement;
let aboutCleanup: (() => void) | null = null;

const aboutObs = new IntersectionObserver((entries) => {
  if (entries[0].isIntersecting && !aboutCleanup) {
    aboutCleanup = initAboutScene(aboutCanvas);
  }
}, { threshold: 0.1 });
aboutObs.observe(aboutCanvas);

// Contact scene (init when visible)
const contactCanvas = document.getElementById('contact-canvas') as HTMLCanvasElement;
let contactCleanup: (() => void) | null = null;

const contactObs = new IntersectionObserver((entries) => {
  if (entries[0].isIntersecting && !contactCleanup) {
    contactCleanup = initContactScene(contactCanvas);
  }
}, { threshold: 0.05 });
contactObs.observe(contactCanvas);

// Scroll reveal — skill cards
const skillCards = document.querySelectorAll<HTMLElement>('.skill-card');
const skillObs = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      const card = entry.target as HTMLElement;
      const delay = parseInt(card.dataset.delay || '0');
      setTimeout(() => {
        card.classList.add('visible');
        const fill = card.querySelector<HTMLElement>('.skill-fill');
        if (fill) {
          fill.style.width = fill.dataset.pct + '%';
        }
      }, delay);
      skillObs.unobserve(card);
    }
  });
}, { threshold: 0.2 });
skillCards.forEach((c) => skillObs.observe(c));

// Scroll reveal — project items
const projectItems = document.querySelectorAll<HTMLElement>('.project-item');
const projObs = new IntersectionObserver((entries) => {
  entries.forEach((entry, i) => {
    if (entry.isIntersecting) {
      const el = entry.target as HTMLElement;
      setTimeout(() => el.classList.add('visible'), i * 100);
      projObs.unobserve(el);
    }
  });
}, { threshold: 0.15 });
projectItems.forEach((p) => projObs.observe(p));

// Animated stat counters
const statNums = document.querySelectorAll<HTMLElement>('.stat-num');
const statObs = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      const el = entry.target as HTMLElement;
      const target = parseInt(el.dataset.count || '0');
      let start = 0;
      const duration = 1800;
      const startTime = performance.now();

      const tick = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        start = Math.round(eased * target);
        el.textContent = start.toString();
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      statObs.unobserve(el);
    }
  });
}, { threshold: 0.5 });
statNums.forEach((n) => statObs.observe(n));

// Parallax on hero title
window.addEventListener('scroll', () => {
  const scrollY = window.scrollY;
  const heroContent = document.querySelector<HTMLElement>('.hero-content');
  if (heroContent) {
    heroContent.style.transform = `translateY(${scrollY * 0.35}px)`;
    heroContent.style.opacity = String(1 - scrollY / (window.innerHeight * 0.7));
  }
});

// Project item hover effect — track pointer
document.querySelectorAll<HTMLElement>('.project-item').forEach((item) => {
  item.addEventListener('mousemove', (e) => {
    const rect = item.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 10;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 10;
    item.style.setProperty('--rx', x + 'deg');
    item.style.setProperty('--ry', y + 'deg');
  });
});
