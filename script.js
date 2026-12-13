const menu = document.querySelector('.menu-button');
const navigation = document.querySelector('#navigation');
const header = document.querySelector('.header');

function toggleMenu(open) {
  navigation.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}

header.classList.add('enhanced');
menu.hidden = false;
menu.addEventListener('click', () => {
  const opening = !navigation.classList.contains('open');
  toggleMenu(opening);
  if (opening) navigation.querySelector('a').focus({ preventScroll: true });
});

navigation.addEventListener('click', () => toggleMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
function dismissMenu(event) {
  if (!header.contains(event.target)) toggleMenu(false);
}
document.addEventListener('pointerdown', dismissMenu);
document.addEventListener('focusin', dismissMenu);
matchMedia('(max-width: 56rem)').addEventListener('change', () => toggleMenu(false));

// Keep touch scrolling native. Only move an item if an arrow reaches an edge.
const shelf = document.querySelector('#shelf');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
function moveShelf(direction) {
  const first = shelf.firstElementChild;
  const step = first.nextElementSibling.offsetLeft - first.offsetLeft;
  const end = shelf.scrollWidth - shelf.clientWidth;
  if (direction === 1 && shelf.scrollLeft >= end - 1) {
    shelf.append(first);
    shelf.scrollLeft = end - step;
  } else if (direction === -1 && shelf.scrollLeft <= 1) {
    shelf.prepend(shelf.lastElementChild);
    shelf.scrollLeft = step;
  }
  shelf.scrollBy({ left: direction * step, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
}
document.querySelector('.prev').addEventListener('click', () => moveShelf(-1));
document.querySelector('.next').addEventListener('click', () => moveShelf(1));
document.querySelector('.switch').hidden = false;

const dialog = document.querySelector('dialog');
if (dialog.showModal) {
  for (const project of shelf.querySelectorAll('.project')) {
    project.setAttribute('aria-haspopup', 'dialog');
    project.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      dialog.querySelector('img').src = project.querySelector('img').src;
      dialog.querySelector('h2').textContent = project.querySelector('h3').textContent.trim();
      dialog.querySelector('.category').textContent = project.querySelector('p').textContent;
      dialog.querySelector('.description').textContent = project.nextElementSibling.textContent;
      dialog.querySelector('a').href = project.href;
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  }
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
}

// A four-note startup sound, created only after the visitor presses the computer.
const computer = document.querySelector('.computer');
let audio;
if (window.AudioContext) {
  computer.disabled = false;
  computer.addEventListener('click', async () => {
    if (computer.classList.contains('playing')) return;
    computer.classList.add('playing');
    setTimeout(() => computer.classList.remove('playing'), 1200);
    try {
      audio ??= new AudioContext();
      await audio.resume();
      const start = audio.currentTime;
      [392, 523.25, 659.25, 784].forEach((frequency, index) => {
        const note = audio.createOscillator();
        const volume = audio.createGain();
        const time = start + index * .135;
        note.type = 'triangle';
        note.frequency.value = frequency;
        volume.gain.setValueAtTime(0, time);
        volume.gain.linearRampToValueAtTime(.09, time + .012);
        volume.gain.exponentialRampToValueAtTime(.0001, time + .5);
        note.connect(volume).connect(audio.destination);
        note.start(time);
        note.stop(time + .51);
      });
    } catch {
      computer.disabled = true;
      computer.title = 'Воспроизведение звука недоступно';
    }
  });
}
