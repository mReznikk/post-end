const pageHeader = document.querySelector('.header');
const menuButton = document.querySelector('.menu-button');

function checkElements() {
  return pageHeader && menuButton;
}

function toggleMenu() {
  const open = pageHeader.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', open);
  menuButton.textContent = open ? 'Закрыть' : 'Меню';
}

if (checkElements()) {
  menuButton.addEventListener('click', toggleMenu);
}
