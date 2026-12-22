const palette = getComputedStyle(document.documentElement);
const INK = palette.getPropertyValue('--ink').trim();
const SAGE = palette.getPropertyValue('--sage').trim();
const BLUE = palette.getPropertyValue('--blue').trim();
const GREY = palette.getPropertyValue('--grey').trim();

// where each colony lives, as a share of the stage; phones get a narrow zigzag instead
const TESTS = [
  { title: 'Бункер или миф?', lines: ['БУНКЕР', 'ИЛИ МИФ?'], color: GREY, soon: true, x: 0.15, y: 0.22, phone: [0.27, 0.08] },
  { title: 'Кто ты после конца света?', lines: ['КТО ТЫ ПОСЛЕ', 'КОНЦА СВЕТА?'], color: BLUE, x: 0.48, y: 0.17, phone: [0.72, 0.18] },
  { title: 'Как падают империи?', lines: ['КАК ПАДАЮТ', 'ИМПЕРИИ?'], color: GREY, soon: true, x: 0.82, y: 0.22, phone: [0.28, 0.33] },
  { title: 'Что ты спасёшь?', lines: ['ЧТО ТЫ', 'СПАСЁШЬ?'], color: GREY, soon: true, x: 0.8, y: 0.58, phone: [0.72, 0.43] },
  { title: 'Где ты спрячешься?', lines: ['ГДЕ ТЫ', 'СПРЯЧЕШЬСЯ?'], color: GREY, soon: true, x: 0.2, y: 0.58, phone: [0.28, 0.58] },
  { title: 'Кто ест пластик?', lines: ['КТО ЕСТ', 'ПЛАСТИК?'], color: GREY, soon: true, x: 0.5, y: 0.62, phone: [0.72, 0.68] },
];

// which colonies are joined by a strand
const STRANDS = [[0, 1], [1, 2], [2, 3], [3, 5], [5, 4], [4, 0], [1, 4]];

const PULL = 0.0025;
const HOME_PULL = 0.035;
const DAMPING = 0.87;
const DRAG_PULL = 0.22;
const DRAG_DAMPING = 0.62;

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const stage = document.getElementById('stage');
const canvas = document.getElementById('stage-canvas');
const start = document.getElementById('start');

let ctx;
let w = 0;
let h = 0;
let scale = 1;
let colonies = [];
let strands = [];
let picked = 1;
let drag = null;
let raf = 0;

if (checkElements()) {
  document.fonts.load('20px Zhirok').finally(setup);
  dragColonies();
  restartOnResize();
}

function checkElements() {
  return stage && canvas && start;
}

function setup() {
  cancelAnimationFrame(raf);

  const dpr = Math.min(2, devicePixelRatio || 1);
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // drawn for 1440, smaller screens get smaller colonies but not tiny ones
  scale = Math.max(0.45, Math.min(1, w / 1440));

  const rand = seededRandom(11);
  colonies = TESTS.map((test) => makeColony(test, rand));
  strands = STRANDS.map(([a, b]) => ({
    a: colonies[a],
    b: colonies[b],
    rest: Math.hypot(colonies[a].homeX - colonies[b].homeX, colonies[a].homeY - colonies[b].homeY),
  }));

  pick(picked);
  raf = requestAnimationFrame(frame);
}

function makeColony(test, rand) {
  const r = (62 + rand() * 18) * scale;
  const circles = [{ x: 0, y: 0, r }];

  for (let i = 0; i < 9; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = r * (0.45 + rand() * 0.5);
    circles.push({ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist * 0.85, r: r * (0.35 + rand() * 0.35) });
  }

  // a couple of short arms with a bump at the end
  for (let k = 0; k < 2 + Math.floor(rand() * 2); k++) {
    let angle = rand() * Math.PI * 2;
    let x = 0;
    let y = 0;
    for (let j = 0; j < 4; j++) {
      angle += (rand() - 0.5) * 0.6;
      x += Math.cos(angle) * r * 0.32;
      y += Math.sin(angle) * r * 0.32;
      circles.push({ x: x * 1.6, y: y * 1.6, r: r * (0.3 - j * 0.03) + (j === 3 ? r * 0.12 : 0) });
    }
  }

  const inside = (x, y) => circles.some((c) => (x - c.x) ** 2 + (y - c.y) ** 2 < (c.r - 7 * scale) ** 2);
  const spores = [];
  for (let n = 0; n < 900 && spores.length < 120; n++) {
    const x = (rand() - 0.5) * r * 3.4;
    const y = (rand() - 0.5) * r * 3.4;
    const fromCentre = Math.hypot(x, y) / (r * 1.7);
    if (inside(x, y) && rand() < 1.05 - fromCentre) {
      spores.push({ x, y, size: (2.4 + rand() * 2.4) * scale, angle: rand() * 3 });
    }
  }

  const [x, y] = w <= 600 ? test.phone : [test.x, test.y];
  const homeX = x * w;
  const homeY = y * h;
  return { ...test, r, circles, spores, homeX, homeY, x: homeX, y: homeY, vx: 0, vy: 0, phase: rand() * 6 };
}

function frame(now) {
  move(now / 1000);
  draw();
  raf = requestAnimationFrame(frame);
}

function move(time) {
  for (const s of strands) {
    const dx = s.b.x - s.a.x;
    const dy = s.b.y - s.a.y;
    const len = Math.hypot(dx, dy) || 1;
    const force = (len - s.rest) * PULL;
    s.a.vx += (dx / len) * force;
    s.a.vy += (dy / len) * force;
    s.b.vx -= (dx / len) * force;
    s.b.vy -= (dy / len) * force;
  }

  colonies.forEach((c, i) => {
    if (drag?.index === i) {
      c.vx = (c.vx + (drag.x - drag.offsetX - c.x) * DRAG_PULL) * DRAG_DAMPING;
      c.vy = (c.vy + (drag.y - drag.offsetY - c.y) * DRAG_PULL) * DRAG_DAMPING;
    } else {
      const drift = reduceMotion ? 0 : 4 * scale;
      const homeX = c.homeX + Math.sin(time * 0.9 + c.phase) * drift;
      const homeY = c.homeY + Math.cos(time * 0.7 + c.phase) * drift;
      const damping = reduceMotion ? 0.6 : DAMPING;
      c.vx = (c.vx + (homeX - c.x) * HOME_PULL) * damping;
      c.vy = (c.vy + (homeY - c.y) * HOME_PULL) * damping;
    }
    c.x += c.vx;
    c.y += c.vy;
  });
}

function draw() {
  ctx.clearRect(0, 0, w, h);

  // ink first, 4px bigger, so the colour on top leaves an outline
  const outline = new Path2D();
  for (const s of strands) {
    addStrand(outline, s, 4, 0);
    addStrand(outline, s, 4, 1);
  }
  colonies.forEach((c) => addColony(outline, c, 4));
  ctx.fillStyle = INK;
  ctx.fill(outline);

  // each half of a strand takes the colour of the colony it grows from
  for (const s of strands) {
    for (const half of [0, 1]) {
      const path = new Path2D();
      addStrand(path, s, 0, half);
      ctx.fillStyle = half === 0 ? s.a.color : s.b.color;
      ctx.fill(path);
    }
  }

  const spores = new Path2D();
  for (const c of colonies) {
    const body = new Path2D();
    const squash = addColony(body, c, 0);
    ctx.fillStyle = c.color;
    ctx.fill(body);

    for (const s of c.spores) {
      const [x, y] = squash(s.x, s.y);
      spores.moveTo(x + s.size * Math.cos(s.angle), y + s.size * Math.sin(s.angle));
      spores.ellipse(x, y, s.size, s.size * 0.68, s.angle, 0, Math.PI * 2);
    }
  }
  ctx.fillStyle = INK;
  ctx.fill(spores);

  drawLabels();
}

// stretches the colony along the way it's moving; returns the same transform for its spores
function addColony(path, c, grow) {
  const stretch = Math.min(0.22, Math.hypot(c.vx, c.vy) * 0.012);
  const angle = Math.atan2(c.vy, c.vx);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  const squash = (px, py) => {
    const along = (px * cos + py * sin) * (1 + stretch);
    const across = (py * cos - px * sin) * (1 - stretch);
    return [c.x + along * cos - across * sin, c.y + along * sin + across * cos];
  };

  for (const circle of c.circles) {
    const [x, y] = squash(circle.x, circle.y);
    const r = circle.r + grow;
    path.moveTo(x + r, y);
    path.arc(x, y, r, 0, Math.PI * 2);
  }

  return squash;
}

// half 0 runs from a to the middle, half 1 from the middle to b; the middle thins out when pulled
function addStrand(path, s, grow, half) {
  const dx = s.b.x - s.a.x;
  const dy = s.b.y - s.a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const base = 16 * scale;
  const middle = Math.max(2, base * 0.55 * (s.rest / len) ** 1.6) + grow;
  const end = base + 8 * scale + grow;
  const midX = s.a.x + dx / 2;
  const midY = s.a.y + dy / 2;

  const [x0, y0, w0, x1, y1, w1] = half === 0
    ? [s.a.x, s.a.y, end, midX, midY, middle]
    : [midX, midY, middle, s.b.x, s.b.y, end];

  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const wc = ((w0 + w1) / 2) * 0.8;

  path.moveTo(x0 + nx * w0, y0 + ny * w0);
  path.quadraticCurveTo(cx + nx * wc, cy + ny * wc, x1 + nx * w1, y1 + ny * w1);
  path.lineTo(x1 - nx * w1, y1 - ny * w1);
  path.quadraticCurveTo(cx - nx * wc, cy - ny * wc, x0 - nx * w0, y0 - ny * w0);
  path.closePath();
}

function drawLabels() {
  const size = Math.max(11, 19 * scale);
  const lineHeight = size * 1.25;

  ctx.font = `${size}px Zhirok`;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.35;
  ctx.strokeStyle = SAGE;
  ctx.fillStyle = INK;

  colonies.forEach((c, i) => {
    const top = c.y + c.r * 1.55 + size;
    c.lines.forEach((line, j) => {
      ctx.strokeText(line, c.x, top + j * lineHeight);
      ctx.fillText(line, c.x, top + j * lineHeight);
    });
    if (i === picked) {
      ctx.fillRect(c.x - 24 * scale, top + c.lines.length * lineHeight - size * 0.3, 48 * scale, 5 * scale);
    }
  });
}

function dragColonies() {
  const point = (e) => {
    const box = canvas.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };

  canvas.addEventListener('pointerdown', (e) => {
    const [x, y] = point(e);
    let index = -1;
    let closest = Infinity;
    colonies.forEach((c, i) => {
      const dist = Math.hypot(c.x - x, c.y - y);
      if (dist < c.r * 1.5 && dist < closest) {
        closest = dist;
        index = i;
      }
    });
    if (index < 0) return;

    const c = colonies[index];
    drag = { index, x, y, offsetX: x - c.x, offsetY: y - c.y, startX: x, startY: y };
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('dragging');
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    [drag.x, drag.y] = point(e);
  });

  const drop = () => {
    if (!drag) return;
    if (Math.hypot(drag.x - drag.startX, drag.y - drag.startY) < 6) pick(drag.index);
    drag = null;
    canvas.classList.remove('dragging');
  };

  canvas.addEventListener('pointerup', drop);
  canvas.addEventListener('pointercancel', drop);
}

function pick(index) {
  // grey colonies are tests that aren't ready yet
  if (TESTS[index].soon) return;
  picked = index;
  start.textContent = `Начать: ${TESTS[index].title}`;
}

function restartOnResize() {
  let timer;
  let lastWidth = innerWidth;

  addEventListener('resize', () => {
    if (innerWidth === lastWidth) return;
    lastWidth = innerWidth;
    clearTimeout(timer);
    timer = setTimeout(setup, 200);
  });
}

// mulberry32, same seed = same colonies
function seededRandom(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
