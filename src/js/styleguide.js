const MAX_COLONIES = 7;

// seconds after a colony has fully grown
const LIVE_FOR = 5;
const FILL_FADE = 2.5;
const TRACE_FADE = 2;

// characters Zhirok can't draw
const HEADLINE_SKIP = /[-–—.'’‘"“”«»()\[\];]/g;

const palette = getComputedStyle(document.documentElement);
const INK = palette.getPropertyValue('--ink').trim();
const LIME = palette.getPropertyValue('--lime').trim();
const SAGE = palette.getPropertyValue('--sage').trim();
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const cover = document.getElementById('start');
const plantCanvas = document.getElementById('plant');
const readingCanvas = document.getElementById('grow');
const colourButtons = document.querySelectorAll('[data-hex]');
const copied = document.querySelector('.copied');
const testerInput = document.getElementById('tester-input');
const testerOut = document.getElementById('tester-out');
const gridToggle = document.getElementById('grid-toggle');
const chips = document.getElementById('chips');
const tocLinks = document.querySelectorAll('.toc nav a');
const sections = document.querySelectorAll('main section[id]');

function checkElements() {
  return cover && plantCanvas && readingCanvas && copied && testerInput && gridToggle && chips;
}

function plantColonies() {
  const planted = [];
  const startTime = performance.now();
  let canvas = setupCanvas(plantCanvas);

  cover.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button')) return;
    const rect = plantCanvas.getBoundingClientRect();
    const seed = (e.clientX * 31 + e.clientY * 17) | 0;
    const colony = makeColony(e.clientX - rect.left, e.clientY - rect.top, seed, 0.9 + Math.random() * 0.5);
    planted.push({ ...colony, plantedAt: (performance.now() - startTime) / 1000 });
    if (planted.length > MAX_COLONIES) planted.shift();
  });

  addEventListener('resize', () => {
    canvas = setupCanvas(plantCanvas);
  });

  function animate(now) {
    const time = (now - startTime) / 1000;
    canvas.ctx.clearRect(0, 0, canvas.w, canvas.h);

    for (const colony of planted) {
      const age = time - colony.plantedAt;
      const dying = age - colony.end - LIVE_FOR;
      const alive = 1 - clamp(dying / FILL_FADE);
      const trace = 1 - clamp((dying - FILL_FADE) / TRACE_FADE);
      drawColony(canvas, colony, reduceMotion ? 99 : age, reduceMotion ? 1 : alive, LIME, INK, reduceMotion ? 1 : trace);
    }

    while (planted.length && time - planted[0].plantedAt > planted[0].end + LIVE_FOR + FILL_FADE + TRACE_FADE) {
      planted.shift();
    }
    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
}

function growReadingColony() {
  let canvas = setupCanvas(readingCanvas);
  const colony = makeColony(canvas.w * 0.5, canvas.h * 0.55, 7, 0.62);

  function draw() {
    const scrolled = Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
    canvas.ctx.clearRect(0, 0, canvas.w, canvas.h);
    drawColony(canvas, colony, 0.35 + scrolled * (colony.end - 0.2), 1, LIME, SAGE, 1);
  }

  addEventListener('scroll', draw, { passive: true });
  addEventListener('resize', () => {
    canvas = setupCanvas(readingCanvas);
    draw();
  });
  draw();
}

function copyColours() {
  colourButtons.forEach((button) => {
    button.addEventListener('click', async () => {
      const hex = button.dataset.hex;
      try {
        await navigator.clipboard.writeText(hex);
        copied.textContent = `Скопировано: ${hex}`;
      } catch {
        copied.textContent = `Код цвета: ${hex}`;
      }
    });
  });
}

function testHeadline() {
  // headlines are set without this punctuation
  const update = () => {
    testerOut.textContent = testerInput.value.replace(HEADLINE_SKIP, '').replace(/ {2,}/g, ' ');
  };
  testerInput.addEventListener('input', update);
  update();
}

function toggleGrid() {
  gridToggle.addEventListener('click', () => {
    const on = document.body.classList.toggle('show-grid');
    gridToggle.setAttribute('aria-pressed', on);
    gridToggle.textContent = on ? 'Скрыть сетку' : 'Показать сетку';
  });
}

function pickChip() {
  chips.addEventListener('click', (e) => {
    const chip = e.target.closest('button');
    if (!chip) return;
    for (const button of chips.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', button === chip);
    }
  });
}

function markCurrentChapter() {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      for (const link of tocLinks) link.classList.toggle('current', link.hash === `#${entry.target.id}`);
    }
  }, { rootMargin: '-45% 0px -50% 0px' });

  sections.forEach((section) => observer.observe(section));
}

if (checkElements()) {
  plantColonies();
  growReadingColony();
  copyColours();
  testHeadline();
  toggleGrid();
  pickChip();
  markCurrentChapter();
}

// mulberry32, so the same seed always grows the same colony
function seededRandom(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value) {
  return Math.min(1, Math.max(0, value));
}

function makeColony(x, y, seed, size) {
  const rand = seededRandom(seed);
  const circles = [{ x, y, r: 16 * size + rand() * 8 * size, born: 0 }];
  const spores = [];
  const arms = 3 + Math.floor(rand() * 3);
  const startAngle = rand() * 6.28;

  function growArm(px, py, angle, length, radius, time, depth) {
    const step = radius * 0.55;
    for (let i = 0; i < Math.floor(length / step); i++) {
      angle += (rand() - 0.5) * 0.7;
      px += Math.cos(angle) * step;
      py += Math.sin(angle) * step;
      time += (step / 150) * (0.6 + rand() * 0.8);
      circles.push({ x: px, y: py, r: radius * (0.75 + rand() * 0.5), born: time });
      if (depth < 1 && rand() < 0.09) {
        growArm(px, py, angle + (rand() < 0.5 ? -1 : 1) * 0.9, length * 0.5, radius * 0.8, time, depth + 1);
      }
    }
    for (let j = 0; j < 3 + Math.floor(rand() * 3); j++) {
      circles.push({
        x: px + (rand() - 0.5) * radius * 2,
        y: py + (rand() - 0.5) * radius * 2,
        r: radius * (1 + rand() * 0.7),
        born: time + 0.2 + rand() * 0.4,
      });
    }
  }

  for (let k = 0; k < arms; k++) {
    const angle = startAngle + (k * 6.28) / arms + (rand() - 0.5) * 0.8;
    growArm(x, y, angle, (70 + rand() * 110) * size, (9 + rand() * 6) * size, 0.05, 0);
  }

  for (const c of circles) {
    for (let j = 0; j < Math.max(1, Math.round((c.r * c.r) / 60)); j++) {
      const angle = rand() * 6.28;
      const dist = Math.sqrt(rand()) * Math.max(0, c.r - 5);
      if (rand() < 0.9 - c.born * 0.2) {
        spores.push({
          x: c.x + Math.cos(angle) * dist,
          y: c.y + Math.sin(angle) * dist,
          r: 1.4 + rand() * 1.5,
          rotation: rand() * 3,
          born: c.born + 0.3,
        });
      }
    }
  }

  return { circles, spores, end: Math.max(...circles.map((c) => c.born + 0.7)) };
}

function setupCanvas(canvas) {
  const dpr = Math.min(2, devicePixelRatio || 1);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const buffer = document.createElement('canvas');

  for (const c of [canvas, buffer]) {
    c.width = w * dpr;
    c.height = h * dpr;
    c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  return { ctx: canvas.getContext('2d'), buffer, bufferCtx: buffer.getContext('2d'), w, h };
}

// alive fades the fill (live colony → trace); opacity fades the whole thing, trace included
function drawColony(target, colony, age, alive, fill, line, opacity) {
  const { bufferCtx: ctx, buffer, w, h } = target;
  const body = shape(0);
  const dots = new Path2D();

  function shape(extra) {
    const path = new Path2D();
    for (const c of colony.circles) {
      const grown = Math.min(1, (age - c.born) / 0.7);
      if (grown <= 0) continue;
      const r = c.r * grown + extra;
      path.moveTo(c.x + r, c.y);
      path.arc(c.x, c.y, r, 0, 6.2832);
    }
    return path;
  }

  if (opacity <= 0 || !w || !h) return;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = line;
  ctx.fill(shape(3));
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fill(body);
  ctx.globalCompositeOperation = 'source-over';

  if (alive > 0) {
    ctx.globalAlpha = alive;
    ctx.fillStyle = fill;
    ctx.fill(body);
    ctx.globalAlpha = 1;
  }

  for (const s of colony.spores) {
    if (age < s.born) continue;
    dots.moveTo(s.x + s.r, s.y);
    dots.ellipse(s.x, s.y, s.r, s.r * 0.7, s.rotation, 0, 6.2832);
  }
  ctx.fillStyle = line;
  ctx.fill(dots);

  target.ctx.globalAlpha = opacity;
  target.ctx.drawImage(buffer, 0, 0, w, h);
  target.ctx.globalAlpha = 1;
}
