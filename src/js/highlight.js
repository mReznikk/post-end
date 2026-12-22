const touchScreen = matchMedia('(hover: none)');
const listItems = document.querySelectorAll('a.row, a.post, a.test-row');

function checkElements() {
  return listItems.length > 0;
}

// phones have no hover, so the item in the middle of the screen lights up instead
function highlightOnScroll() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => entry.target.classList.toggle('in-view', entry.isIntersecting));
  }, { rootMargin: '-45% 0px -45% 0px' });

  listItems.forEach((item) => observer.observe(item));
}

if (touchScreen.matches && checkElements()) {
  highlightOnScroll();
}
