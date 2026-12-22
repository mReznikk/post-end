const filters = document.querySelectorAll('.filters button');
const rows = document.querySelectorAll('.row');
const list = document.getElementById('rows');
const preview = document.getElementById('preview');

if (checkElements()) {
  filterRows();
  showPreview();
}

function checkElements() {
  return filters.length && rows.length && list && preview;
}

function filterRows() {
  for (const button of filters) {
    button.addEventListener('click', () => {
      const topic = button.dataset.topic;
      filters.forEach((b) => b.setAttribute('aria-pressed', b === button));
      rows.forEach((row) => {
        row.hidden = topic !== 'all' && row.dataset.topic !== topic;
      });
    });
  }
}

function showPreview() {
  list.addEventListener('pointermove', (e) => {
    const row = e.target.closest('a.row');
    preview.hidden = !row;
    if (!row) return;

    const box = list.getBoundingClientRect();
    preview.style.left = `${e.clientX - box.left + 24}px`;
    preview.style.top = `${e.clientY - box.top - preview.offsetHeight / 2}px`;
  });

  list.addEventListener('pointerleave', () => {
    preview.hidden = true;
  });
}
