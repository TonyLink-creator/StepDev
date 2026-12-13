const menu = document.querySelector('.menu-button');
const navigation = document.querySelector('#navigation');
const header = document.querySelector('.header');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const motion = document.querySelector('.motion');
const root = document.documentElement;
const eyes = document.querySelector('.eyes');
// Only position pupils when the typeface with the matching counters is ready.
window.addEventListener('load', async () => {
  const fonts = await document.fonts.ready;
  const loaded = [...fonts].some(font => font.family.includes('DM Sans') && font.status === 'loaded');
  eyes.classList.toggle('font-ready', loaded);
});

// Keep a single readable list. Its twin only fills the moving ribbon.
const technologies = document.querySelector('.tape ul');
for (const [index, item] of [...technologies.children].entries()) {
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const shape = document.createElementNS(icon.namespaceURI, 'use');
  shape.setAttribute('href', index % 2 ? '#heart' : '#spark');
  icon.setAttribute('aria-hidden', 'true');
  icon.append(shape);
  item.append(icon);
}
const repeat = technologies.cloneNode(true);
repeat.setAttribute('aria-hidden', 'true');
technologies.after(repeat);

function setMotion(enabled) {
  root.classList.toggle('still', !enabled);
  if (!enabled) eyes.classList.remove('tracking');
  motion.title = enabled ? 'Остановить анимации' : 'Включить анимации';
  motion.setAttribute('aria-label', motion.title);
}
motion.hidden = false;
let paused = false;
try { paused = localStorage.getItem('stepdev.pause') === 'yes'; } catch {}
setMotion(!reducedMotion.matches && !paused);
motion.addEventListener('click', () => {
  paused = !root.classList.contains('still');
  setMotion(!paused);
  try { localStorage.setItem('stepdev.pause', paused ? 'yes' : 'no'); } catch {}
});
reducedMotion.addEventListener('change', () => setMotion(!reducedMotion.matches && !paused));

// The counters of the p and D double as eyes. Update at most once per frame.
let frame;
let idleTimer;
function lookAt({ clientX, clientY }) {
  if (frame || root.classList.contains('still')) return;
  frame = requestAnimationFrame(() => {
    frame = null;
    const box = eyes.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight || !box.width) return;
    const dx = clientX - box.left - box.width / 2;
    const dy = clientY - box.top - box.height / 2;
    const distance = Math.max(box.width, Math.hypot(dx, dy));
    eyes.style.setProperty('--look-x', dx / distance * .036 + 'em');
    eyes.style.setProperty('--look-y', dy / distance * .04 + 'em');
    eyes.classList.add('tracking');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => eyes.classList.remove('tracking'), 2400);
  });
}
window.addEventListener('pointermove', lookAt, { passive: true });
window.addEventListener('pointerdown', lookAt, { passive: true });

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
  shelf.scrollBy({ left: direction * step, behavior: root.classList.contains('still') ? 'instant' : 'smooth' });
}
document.querySelector('.prev').addEventListener('click', () => moveShelf(-1));
document.querySelector('.next').addEventListener('click', () => moveShelf(1));
document.querySelector('.switch').hidden = false;

const switchQuote = document.querySelector('.founder button');
const sayings = document.querySelectorAll('.founder figure');
let saying = 0;
switchQuote.hidden = false;
switchQuote.addEventListener('click', () => {
  sayings[saying].hidden = true;
  saying = (saying + 1) % sayings.length;
  sayings[saying].hidden = false;
  if (!root.classList.contains('still')) {
    switchQuote.querySelector('svg').animate({ transform: ['rotate(0)', 'rotate(180deg)'] }, 300);
    sayings[saying].animate({ opacity: [0, 1] }, 300);
  }
});

// Small, self-contained oral exam practice. No response is collected.
const prompts = [
  ['Почему вы выбрали именно этот язык программирования?', 'Назовите требование проекта и покажите, как конкретная библиотека или возможность языка помогла его выполнить.'],
  ['Как вы проверили, что программа работает правильно?', 'Разберите один обычный случай и один граничный. Сравните ожидаемый результат с тем, что выдала программа.'],
  ['Что произойдёт, если пользователь введёт неверные данные?', 'Покажите на примере, где выполняется проверка и как человек поймёт, что нужно исправить.'],
  ['Что вы изменили бы, если бы у вас был ещё месяц?', 'Выберите одно ограничение текущей версии. Объясните, кому оно мешает и как вы проверите улучшение.'],
  ['Какую задачу решает ваш проект?', 'Представьте одного пользователя. Расскажите, что ему приходилось делать раньше, и покажите тот же сценарий в вашем проекте.']
];
const practice = document.querySelector('.practice');
const hint = practice.querySelector('#hint');
const hintButton = practice.querySelector('[aria-controls="hint"]');
let promptIndex = 0;
function showHint(visible) {
  hint.hidden = !visible;
  hintButton.setAttribute('aria-expanded', String(visible));
  hintButton.textContent = visible ? 'Скрыть' : 'Подсказка';
}
function showQuestion() {
  showHint(false);
  const question = practice.querySelector('.question');
  [question.textContent, hint.textContent] = prompts[promptIndex];
  if (!root.classList.contains('still')) {
    question.animate([{ transform: 'translateY(8px)', opacity: .3 }, { transform: 'none', opacity: 1 }], 220);
  }
}
practice.hidden = false;
showQuestion();
hintButton.addEventListener('click', () => showHint(hint.hidden));
practice.querySelector('.another').addEventListener('click', () => {
  promptIndex = (promptIndex + 1) % prompts.length;
  showQuestion();
});

// Only the front note can be focused. With JS off, all reviews are readable.
const quotes = document.querySelector('.quotes');
const reviews = [...quotes.children];
const controls = document.querySelector('.review-controls');
let current = 0;
function selectReview(direction) {
  current = (current + direction + reviews.length) % reviews.length;
  reviews.forEach((review, index) => {
    const layer = (index - current + reviews.length) % reviews.length;
    review.dataset.layer = layer;
    review.inert = layer !== 0;
    review.setAttribute('aria-hidden', String(layer !== 0));
  });
  controls.querySelector('.counter').textContent = (current + 1) + ' / ' + reviews.length;
  if (direction && !root.classList.contains('still')) {
    reviews[current].animate([
      { transform: 'translateX(' + direction * 3 + '%) rotate(' + direction * 2 + 'deg)', opacity: .45 },
      { transform: 'none', opacity: 1 }
    ], { duration: 300, easing: 'cubic-bezier(.2,.7,.25,1)' });
  }
}
quotes.classList.add('stack');
controls.hidden = false;
selectReview(0);
controls.querySelector('button:first-child').addEventListener('click', () => selectReview(-1));
controls.querySelector('button:last-child').addEventListener('click', () => selectReview(1));
let swipeStart;
quotes.addEventListener('touchstart', event => {
  swipeStart = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
quotes.addEventListener('touchend', event => {
  if (!swipeStart) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - swipeStart.clientX;
  const dy = end.clientY - swipeStart.clientY;
  if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5)) selectReview(dx < 0 ? 1 : -1);
  swipeStart = null;
});

if ('IntersectionObserver' in window) {
  const arrival = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      arrival.unobserve(target);
      if (!root.classList.contains('still')) target.classList.add('arrived');
    }
  }, { threshold: .12 });
  document.querySelectorAll('.books, .founder, .quotes').forEach(element => arrival.observe(element));
}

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
