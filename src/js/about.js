const dish = document.getElementById('dish');
const colonies = document.querySelectorAll('.colony');

const MAX_SPEED = 25;
const BOUNCE = 0.9;
const DRAG_START = 6;
const MIN_SPEED = 0.3;

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

let bodies = [];
let radius = 0;
let drag = null;

if (checkElements()) {
  placeColonies();
  dragColonies();
  addEventListener('resize', placeColonies);
  requestAnimationFrame(move);
}

function checkElements() {
  return dish && colonies.length;
}

function placeColonies() {
  radius = dish.clientWidth / 2;

  bodies = [...colonies].map((el, i) => {
    const angle = (i / colonies.length) * Math.PI * 2;
    const speed = reduceMotion ? 0 : 0.4 + Math.random() * 0.4;
    return {
      el,
      size: el.offsetWidth,
      // the blob is smaller than its box, but a long label sticks out past it
      r: Math.max(el.offsetWidth * 0.42, el.querySelector('span').offsetWidth / 2),
      x: Math.cos(angle) * radius * 0.45,
      y: Math.sin(angle) * radius * 0.45,
      vx: Math.cos(angle + 1.6) * speed,
      vy: Math.sin(angle + 1.6) * speed,
    };
  });

  bodies.forEach(draw);
}

function move() {
  for (const body of bodies) {
    if (drag?.body === body) continue;
    keepFloating(body);
    body.x += body.vx;
    body.y += body.vy;
    hitWall(body);
  }

  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      hitEachOther(bodies[i], bodies[j]);
    }
  }

  bodies.forEach(draw);
  requestAnimationFrame(move);
}

// every wall hit loses 10%, without this they all stop after a while
function keepFloating(body) {
  const speed = Math.hypot(body.vx, body.vy);
  if (reduceMotion || speed >= MIN_SPEED) return;
  if (speed === 0) {
    body.vx = MIN_SPEED;
    return;
  }
  body.vx *= MIN_SPEED / speed;
  body.vy *= MIN_SPEED / speed;
}

function hitWall(body) {
  const dist = Math.hypot(body.x, body.y);
  // a small gap keeps colonies off the rim
  const limit = radius * 0.96 - body.r;
  if (dist <= limit) return;

  const nx = body.x / dist;
  const ny = body.y / dist;
  body.x = nx * limit;
  body.y = ny * limit;

  const along = body.vx * nx + body.vy * ny;
  if (along > 0) {
    body.vx -= (1 + BOUNCE) * along * nx;
    body.vy -= (1 + BOUNCE) * along * ny;
  }
}

function hitEachOther(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 1;
  const overlap = a.r + b.r - dist;
  if (overlap <= 0) return;

  const nx = dx / dist;
  const ny = dy / dist;
  a.x -= (nx * overlap) / 2;
  a.y -= (ny * overlap) / 2;
  b.x += (nx * overlap) / 2;
  b.y += (ny * overlap) / 2;

  const along = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (along <= 0) return;
  a.vx -= along * nx;
  a.vy -= along * ny;
  b.vx += along * nx;
  b.vy += along * ny;
}

function draw(body) {
  const x = radius + body.x - body.size / 2;
  const y = radius + body.y - body.size / 2;
  body.el.style.transform = `translate(${x}px, ${y}px)`;
}

function dragColonies() {
  colonies.forEach((el, i) => {
    el.addEventListener('pointerdown', (e) => {
      drag = { body: bodies[i], startX: e.clientX, startY: e.clientY, moved: false };
      el.setPointerCapture(e.pointerId);
      el.classList.add('dragging');
    });

    el.addEventListener('pointermove', (e) => {
      if (!drag || drag.body !== bodies[i]) return;
      const box = dish.getBoundingClientRect();
      const x = e.clientX - box.left - radius;
      const y = e.clientY - box.top - radius;

      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > DRAG_START) drag.moved = true;

      drag.body.vx = x - drag.body.x;
      drag.body.vy = y - drag.body.y;
      drag.body.x = x;
      drag.body.y = y;
      hitWall(drag.body);
    });

    const drop = () => {
      if (!drag) return;
      const body = drag.body;
      const speed = Math.hypot(body.vx, body.vy);
      if (reduceMotion) {
        body.vx = 0;
        body.vy = 0;
      } else if (speed > MAX_SPEED) {
        body.vx *= MAX_SPEED / speed;
        body.vy *= MAX_SPEED / speed;
      }
      el.classList.remove('dragging');
      el.dataset.dragged = drag.moved;
      drag = null;
    };

    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', drop);

    // don't follow the link after a throw
    el.addEventListener('click', (e) => {
      if (el.dataset.dragged === 'true') e.preventDefault();
    });
  });
}
