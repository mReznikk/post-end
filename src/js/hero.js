const palette = getComputedStyle(document.documentElement);
const LIME = palette.getPropertyValue('--lime').trim();
const SAGE = palette.getPropertyValue('--sage').trim();
// one line of the headline per entry; phones get shorter lines
const LINES = ['КОНЕЦ СВЕТА', 'БЛИЖЕ, ЧЕМ', 'КАЖЕТСЯ', 'ИЛИ НЕТ?'];
const PHONE_LINES = ['КОНЕЦ', 'СВЕТА', 'БЛИЖЕ,', 'ЧЕМ', 'КАЖЕТСЯ', 'ИЛИ', 'НЕТ?'];

const SPEED = 230;
const FILL_TIME = 0.8;
const PUSH_RADIUS = 120;
const DELAY = 500;

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const hero = document.getElementById('hero');
const canvas = document.getElementById('hero-canvas');
const heroText = document.querySelector('.hero-text');

let mouse = { x: 0, y: 0, on: false };
let raf = 0;

if (checkElements()) {
  // the headline is drawn on the canvas, so Zhirok has to load first
  document.fonts.load('100px Zhirok').finally(startHero);
  trackMouse();
  restartOnResize();
}

function checkElements() {
  return hero && canvas && heroText;
}

function startHero() {
  cancelAnimationFrame(raf);

  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const view = makeLayer(w, h, canvas);
  const text = makeLayer(w, h);
  const eaten = makeLayer(w, h);
  const colony = makeLayer(w, h);

  drawHeadline(text.ctx, w, h);
  const isLetter = readAlpha(text, w);
  const circles = makeCircles(w, h);
  const end = Math.max(...circles.map((c) => c.born + FILL_TIME));
  const spores = makeSpores(circles, isLetter, w, h, end);

  const start = performance.now() + DELAY;
  let grown = false;

  function frame(now) {
    const time = reduceMotion ? end : Math.max(0, (now - start) / 1000);

    if (!grown) {
      drawColony(colony, eaten, text, circles, Math.min(time, end), w, h);
      grown = time >= end;
    }

    view.ctx.clearRect(0, 0, w, h);
    view.ctx.drawImage(colony.canvas, 0, 0, w, h);
    drawSpores(view.ctx, spores, time);

    raf = requestAnimationFrame(frame);
  }

  raf = requestAnimationFrame(frame);
}

function trackMouse() {
  hero.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: e.clientX - rect.left, y: e.clientY - rect.top, on: true };
  });

  hero.addEventListener('pointerleave', () => {
    mouse.on = false;
  });
}

function restartOnResize() {
  let timer;
  let lastWidth = innerWidth;

  addEventListener('resize', () => {
    // phones fire resize when the address bar hides, but the width stays the same
    if (innerWidth === lastWidth) return;
    lastWidth = innerWidth;
    clearTimeout(timer);
    timer = setTimeout(startHero, 200);
  });
}

function drawHeadline(ctx, w, h) {
  const top = h * 0.04;
  const bottom = h - heroText.offsetTop + h * 0.03;
  const side = Math.min(30, w * 0.04);

  const lines = w <= 600 ? PHONE_LINES : LINES;
  ctx.font = '100px Zhirok';
  const longest = Math.max(...lines.map((line) => ctx.measureText(line).width));
  const sample = ctx.measureText('Н');
  const capHeight = (sample.actualBoundingBoxAscent + sample.actualBoundingBoxDescent) / 100;
  const lineGap = 0.4; // the same air as --leading: Ц and Д hang below the line

  const size = Math.min(
    (h - top - bottom) / (capHeight * (lines.length + (lines.length - 1) * lineGap)),
    (100 * (w - side * 2)) / longest,
  );

  ctx.font = `${size}px Zhirok`;
  ctx.fillStyle = LIME;
  const ascent = ctx.measureText('Н').actualBoundingBoxAscent;
  const step = size * capHeight * (1 + lineGap);

  lines.forEach((line, i) => {
    const width = ctx.measureText(line).width;
    let x = side;
    if (i === 1) x = Math.min(side + size * 0.6, w - width - side);
    if (i === lines.length - 1) x = w - width - side;
    ctx.fillText(line, x, top + ascent + i * step);
  });
}

function readAlpha(layer, w) {
  const data = layer.ctx.getImageData(0, 0, layer.canvas.width, layer.canvas.height).data;
  const dpr = layer.dpr;
  return (x, y) => data[(Math.round(y * dpr) * w * dpr + Math.round(x * dpr)) * 4 + 3] > 140;
}

function makeCircles(w, h) {
  const rand = seededRandom(7);
  const scale = Math.min(1, w / 1440);
  const circles = [];

  function arm(x, y, angle, length, radius, time, depth) {
    const step = radius * 0.5;

    for (let i = 0; i < length / step; i++) {
      angle += (rand() - 0.5) * 0.6;
      x += Math.cos(angle) * step;
      y += Math.sin(angle) * step;
      time += (step / SPEED) * (0.5 + rand());
      circles.push({ x, y, r: radius * (0.8 + rand() * 0.4), born: time });

      if (depth < 2 && rand() < 0.07) {
        const turn = rand() < 0.5 ? -1 : 1;
        arm(x, y, angle + turn, length / 2, radius * 0.8, time, depth + 1);
      }
    }

    for (let j = 0; j < 3 + rand() * 4; j++) {
      circles.push({
        x: x + (rand() - 0.5) * radius * 2,
        y: y + (rand() - 0.5) * radius * 2,
        r: radius * (1 + rand() * 0.8),
        born: time + rand() * 0.6,
      });
    }
  }

  circles.push({ x: w, y: h * 0.75, r: 110 * scale, born: 0 });
  for (const angle of [1, 1.2, 0.9, 1.4]) {
    arm(w, h * 0.75, Math.PI * angle, w * (0.25 + rand() * 0.15), (30 + rand() * 20) * scale, 0.1, 0);
  }

  circles.push({ x: 0, y: h * 0.2, r: 70 * scale, born: 1.3 });
  for (const angle of [0.1, 0.4]) {
    arm(0, h * 0.2, Math.PI * angle, w * 0.2, 28 * scale, 1.3, 1);
  }

  return circles;
}

function makeSpores(circles, isLetter, w, h, end) {
  const rand = seededRandom(11);
  const spores = [];
  const spore = (x, y, born, size, color) => ({ x, y, born, size, angle: rand() * 3, color, dx: 0, dy: 0, vx: 0, vy: 0 });

  const reachedAt = (x, y) => {
    let first = Infinity;
    for (const c of circles) {
      const dist = Math.hypot(x - c.x, y - c.y);
      if (dist < c.r) first = Math.min(first, c.born + (FILL_TIME * dist) / c.r);
    }
    return first;
  };

  for (let y = 3; y < h; y += 6) {
    for (let x = 3; x < w; x += 6) {
      const sx = x + rand() * 3;
      const sy = y + rand() * 3;
      const born = reachedAt(sx, sy);
      if (!isLetter(sx, sy) || born === Infinity) continue;
      spores.push(spore(sx, sy, born, 1.7 + rand() * 1.4, LIME));
    }
  }

  for (let y = 5; y < h; y += 11) {
    for (let x = 5; x < w; x += 11) {
      const sx = x + rand() * 8;
      const sy = y + rand() * 8;
      const born = reachedAt(sx, sy);
      if (isLetter(sx, sy) || born === Infinity) continue;
      if (rand() > 0.1 + 0.5 * (1 - born / end)) continue;
      spores.push(spore(sx, sy, born, 1.5 + rand() * 1.4, SAGE));
    }
  }

  return spores;
}

function drawColony(colony, eaten, text, circles, time, w, h) {
  const ctx = colony.ctx;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = SAGE;
  fillCircles(ctx, circles, time, 4);
  ctx.globalCompositeOperation = 'destination-out';
  fillCircles(ctx, circles, time, 0);

  eaten.ctx.clearRect(0, 0, w, h);
  eaten.ctx.drawImage(text.canvas, 0, 0, w, h);
  eaten.ctx.globalCompositeOperation = 'destination-out';
  fillCircles(eaten.ctx, circles, time, 0);
  eaten.ctx.globalCompositeOperation = 'source-over';

  ctx.globalCompositeOperation = 'destination-over';
  ctx.drawImage(eaten.canvas, 0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
}

function fillCircles(ctx, circles, time, extra) {
  ctx.beginPath();
  for (const c of circles) {
    const grown = Math.min(1, (time - c.born) / FILL_TIME);
    if (grown <= 0) continue;
    const r = c.r * grown + extra;
    ctx.moveTo(c.x + r, c.y);
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  }
  ctx.fill();
}

function drawSpores(ctx, spores, time) {
  const lime = new Path2D();
  const sage = new Path2D();

  for (const s of spores) {
    if (s.born > time) continue;

    if (mouse.on && !reduceMotion) {
      const dx = s.x + s.dx - mouse.x;
      const dy = s.y + s.dy - mouse.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0 && dist < PUSH_RADIUS) {
        const push = (1 - dist / PUSH_RADIUS) * 2.4;
        s.vx += (dx / dist) * push;
        s.vy += (dy / dist) * push;
      }
    }

    s.vx = (s.vx - s.dx * 0.01) * 0.9;
    s.vy = (s.vy - s.dy * 0.01) * 0.9;
    s.dx += s.vx;
    s.dy += s.vy;

    const r = s.size * Math.min(1, (time - s.born) / 0.35);
    const x = s.x + s.dx;
    const y = s.y + s.dy;
    const path = s.color === LIME ? lime : sage;
    path.moveTo(x + r * Math.cos(s.angle), y + r * Math.sin(s.angle));
    path.ellipse(x, y, r, r * 0.7, s.angle, 0, Math.PI * 2);
  }

  ctx.fillStyle = LIME;
  ctx.fill(lime);
  ctx.fillStyle = SAGE;
  ctx.fill(sage);
}

function makeLayer(w, h, c = document.createElement('canvas')) {
  const dpr = Math.min(2, devicePixelRatio || 1);
  c.width = w * dpr;
  c.height = h * dpr;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { canvas: c, ctx, dpr };
}

// mulberry32, same seed = same colony
function seededRandom(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
