const menu = document.querySelector('.menu-button');
const navigation = document.querySelector('#navigation');
const header = document.querySelector('.header');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const motion = document.querySelector('.motion');
const root = document.documentElement;
const setWordmarkMotion = createWordmark();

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
  setWordmarkMotion(enabled);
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

// SVG uses the original DM Sans outlines, in 1000 units per em.
// Its two live counters grow into eyes without stretching the pupils.
function createWordmark() {
  const button = document.querySelector('.wordmark');
  const cursor = document.querySelector('#name .cursor');
  const letters = [...button.querySelector('.letters').children];
  const eyes = [...button.querySelector('.eyes').children].map((group, i) => ({
    group,
    outline: group.querySelector('path'),
    lid: button.querySelector(i ? '#lid-d path' : '#lid-p path'),
    pupil: group.querySelector('use')
  }));
  const stem = button.querySelector('.stem');
  const mix = (a, b, t) => a + (b - a) * t;
  function ease(t) {
    t = Math.min(1, Math.max(0, t));
    return t * t * (3 - 2 * t);
  }
  const pulse = t => Math.sin(Math.PI * ease(t));

  // A rounded left edge gives a capsule. A straight edge gives a capital D.
  function bowl(width, radius, round) {
    const left = radius * round;
    return `M${left} ${-radius} H${width - radius}
            a${radius} ${radius} 0 0 1 0 ${2 * radius} H${left}
            a${left} ${left} 0 0 1 ${-left} ${-left} V${left - radius}
            a${left} ${left} 0 0 1 ${left} ${-left} Z`;
  }

  let gazeX = 0, gazeY = 0, targetX = 0, targetY = 0;
  let mode = '', start = 0, frame = 0, timer;
  let visible = true;
  const durations = { enter: 1900, wave: 1050, glance: 1750 };

  function drawEye(index, x, y, width, radius, spread, opening, look) {
    const { group, outline, lid, pupil } = eyes[index];
    const round = index ? spread : 1;
    const innerRadius = radius - 112;
    const pupilRadius = mix(index ? 138 : 112, 218, spread);
    const travel = (width - 272) / 2 - pupilRadius - 8;
    group.setAttribute('transform', `translate(${x} ${y})`);
    outline.setAttribute('d', bowl(width, radius, round));
    lid.setAttribute('d', bowl(width - 272, innerRadius, round));
    lid.setAttribute('transform', `translate(136 0) scale(1 ${Math.max(.001, opening)})`);
    const px = width / 2 + travel * look;
    const py = gazeY * (innerRadius - pupilRadius - 5) * (1 - spread);
    pupil.setAttribute('transform', `translate(${px} ${py}) scale(${pupilRadius / 100})`);
  }

  function draw(t) {
    const entering = mode === 'enter';
    const waving = mode === 'wave';
    const glancing = mode === 'glance';
    const spread = entering ? 1 - ease((t - 710) / 690) : 0;
    const sweep = glancing ? pulse(t / 1700) : 0;
    const stretch = waving ? pulse(t / 960) : sweep * .56;
    const look = entering
      ? mix(.87 * ease((t - 240) / 280) - 1.74 * ease((t - 550) / 320), gazeX, ease((t - 880) / 530))
      : mix(gazeX, -.95 + 1.9 * ease((t - 630) / 420), sweep);
    const blink = glancing ? pulse((t - 365) / 158) : 0;
    const lift = i => waving ? -130 * pulse((t - i * 87) / 475) : 0;

    // Reserve room on either side as the eyes widen, keeping both ends anchored.
    const left = mix(1340 - 266 * stretch, 135, spread);
    const right = mix(2770 + 225 * stretch, 3590, spread);
    const middle = mix(2020 + 90 * stretch * look, 1862, spread);
    const gap = 25 + spread * 34;
    const drop = entering ? 65 * pulse((t - 1120) / 420) : 0;
    const open = i => entering ? ease((t - 145 - i * 225) / 265) : 1 - blink * .98;
    const rise = i => entering ? ease((t - i * 190) / 240) : 1;
    const radiusP = mix(260, 350, spread);
    drawEye(0, left, mix(592, 490, spread) + lift(3) + drop,
      middle - gap - left, radiusP, spread, open(0), look);
    drawEye(1, middle + gap, 490 + lift(4) + drop,
      right - middle - gap, 350, spread, open(1), look);
    const tail = entering ? ease((t - 975) / 425) : 1;
    stem.setAttribute('y', -248 * tail);
    stem.setAttribute('height', 696 * tail);
    eyes.forEach(({ outline }, i) => {
      outline.setAttribute('transform', `scale(1 ${.025 + .975 * rise(i)})`);
    });

    letters.forEach((letter, i) => {
      const first = i < 3;
      const n = first ? i : i + 2;
      const scale = first ? left / 1454 : (3715 - right) / 1068;
      const x = first ? [0, 540, 884][i] * scale : right + (i === 3 ? 15 : 539) * scale;
      const delay = 810 + [0, 80, 160, 125, 45][i];
      const reveal = entering ? ease((t - delay) / 425) : 1;
      const hop = entering ? pulse((t - delay - 215) / 460) : 0;
      const y = lift(n) + (1 - reveal) * 810 - 98 * hop;
      const tilt = (first ? -1 : 1) * (7 * (1 - reveal) + 1.6 * hop);
      letter.setAttribute('opacity', entering ? ease((t - delay) / 245) : 1);
      letter.setAttribute('transform', `translate(${x} ${y}) scale(${scale} ${mix(.27, 1, reveal)}) rotate(${tilt} 260 590)`);
    });
    const arrow = entering ? ease((t - 1270) / 350) : 1;
    const click = entering ? pulse((t - 1580) / 320) : 0;
    cursor.style.opacity = arrow;
    cursor.style.transform = `translateY(${(arrow - 1) * .22 + lift(7) / 1000}em) scale(${1 - click * .23})`;
  }

  function requestDraw() {
    if (!frame && visible && !button.disabled) frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = 0;
    const elapsed = Math.max(0, now - start);
    if (mode && elapsed >= durations[mode]) {
      mode = '';
      timer = setTimeout(() => play('glance'), 3900);
    }
    gazeX = mix(gazeX, targetX, .22);
    gazeY = mix(gazeY, targetY, .22);
    draw(elapsed);
    if (mode || Math.hypot(gazeX - targetX, gazeY - targetY) > .005) requestDraw();
  }
  function play(effect) {
    if (button.disabled || !visible) return;
    clearTimeout(timer);
    mode = effect;
    start = performance.now();
    requestDraw();
  }
  function setEnabled(enabled) {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    frame = 0;
    button.disabled = !enabled;
    button.title = enabled ? button.getAttribute('aria-label') : '';
    mode = '';
    gazeX = gazeY = targetX = targetY = 0;
    if (enabled && visible) play('enter');
    draw(0);
  }
  function lookAt({ clientX, clientY }) {
    if (!visible || button.disabled) return;
    const box = button.getBoundingClientRect();
    const x = clientX - box.left - box.width * .49;
    const y = clientY - box.top - box.height * .54;
    const distance = Math.max(box.height * .55, Math.hypot(x, y));
    targetX = x / distance;
    targetY = y / distance;
    requestDraw();
  }

  window.addEventListener('pointermove', lookAt, { passive: true });
  window.addEventListener('pointerdown', lookAt, { passive: true });
  button.addEventListener('click', () => play('enter'));
  button.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && mode !== 'enter') play('wave');
  });
  if ('IntersectionObserver' in window) {
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) clearTimeout(timer);
      else if (!mode && !button.disabled) play('wave');
      requestDraw();
    });
    visibility.observe(button);
  }
  button.hidden = false;
  button.parentElement.classList.add('has-mark');
  return setEnabled;
}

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

// Fixed order keeps native snap points stable through swipes and rapid taps.
const shelf = document.querySelector('#shelf');
const projects = [...shelf.querySelectorAll('.project')];
const paging = document.querySelector('.work .switch');
const workCount = paging.querySelector('.counter');
const wrapIndex = i => (i + projects.length) % projects.length;
const countText = i => (i + 1) + ' / ' + projects.length;
const maxScroll = () => shelf.scrollWidth - shelf.clientWidth;
let shown, lastStart;
const positionOf = i => lastStart ? maxScroll() * i / lastStart : 0;
const nearest = () => {
  const step = positionOf(1);
  return step ? Math.max(0, Math.min(lastStart, Math.round(shelf.scrollLeft / step))) : 0;
};
let destination = null;
function updateShelf() {
  const index = nearest();
  if (destination !== null && Math.abs(shelf.scrollLeft - positionOf(destination)) <= 2) destination = null;
  const start = destination ?? index;
  const text = shown === 1 ? countText(start) : (start + 1) + '–' + (start + shown) + ' / ' + projects.length;
  projects.forEach((project, i) => project.parentElement.classList.toggle('active', index === i));
  if (workCount.textContent !== text) workCount.textContent = text;
}
function goToProject(index, smooth = true) {
  if (maxScroll() <= 1) return;
  destination = Math.min(index, lastStart);
  shelf.scrollTo({
    left: positionOf(destination),
    behavior: smooth && !root.classList.contains('still') ? 'smooth' : 'instant'
  });
  updateShelf();
}
function cancelDestination() {
  destination = null;
  updateShelf();
}
function layoutShelf() {
  shown = Number(getComputedStyle(shelf).getPropertyValue('--shown')) || 1;
  lastStart = Math.max(0, projects.length - shown);
  paging.hidden = lastStart === 0;
  cancelDestination();
}
function bindArrows(container, move) {
  container.querySelector('.prev').addEventListener('click', () => move(-1));
  container.querySelector('.next').addEventListener('click', () => move(1));
}
bindArrows(paging, direction => {
  const next = (destination ?? nearest()) + direction;
  goToProject(next < 0 ? lastStart : next > lastStart ? 0 : next);
});
shelf.addEventListener('scroll', updateShelf, { passive: true });
shelf.addEventListener('pointerdown', cancelDestination, { passive: true });
shelf.addEventListener('wheel', cancelDestination, { passive: true });
shelf.addEventListener('focusin', event => {
  const index = projects.indexOf(event.target);
  if (index >= 0 && event.target.matches(':focus-visible')) goToProject(index, false);
});
if ('ResizeObserver' in window) new ResizeObserver(layoutShelf).observe(shelf);
else window.addEventListener('resize', layoutShelf);
window.addEventListener('load', layoutShelf);
layoutShelf();

const switchQuote = document.querySelector('.founder button');
const sayings = document.querySelectorAll('.founder figure');
const sayingCount = switchQuote.querySelector('.number');
let saying = 0;
sayingCount.textContent = '1 / ' + sayings.length;
switchQuote.hidden = false;
switchQuote.addEventListener('click', () => {
  sayings[saying].hidden = true;
  saying = (saying + 1) % sayings.length;
  sayings[saying].hidden = false;
  sayingCount.textContent = (saying + 1) + ' / ' + sayings.length;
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
// Let the browser scroll vertically. A horizontal gesture changes the item.
function onSwipe(element, move) {
  let start;
  element.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  element.addEventListener('touchcancel', () => { start = null; });
  element.addEventListener('touchend', event => {
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5)) move(dx < 0 ? 1 : -1);
    start = null;
  });
}
onSwipe(quotes, selectReview);

const dialog = document.querySelector('dialog');
if (dialog.showModal) {
  const panel = dialog.querySelector('.project-details');
  const cover = panel.querySelector('img');
  const title = panel.querySelector('h2');
  const counter = dialog.querySelector('.counter');
  let selected = 0;
  let opener;
  function showProject(index) {
    selected = index;
    const project = projects[index];
    cover.src = project.querySelector('img').src;
    title.textContent = project.querySelector('h3').textContent.trim();
    panel.querySelector('.category').textContent = project.querySelector('p').textContent;
    panel.querySelector('.description').textContent = project.nextElementSibling.textContent;
    panel.querySelector('a').href = project.href;
    counter.textContent = countText(index);
    panel.scrollTop = 0;
  }
  function changeProject(direction) {
    showProject(wrapIndex(selected + direction));
    if (!root.classList.contains('still')) {
      panel.animate([
        { opacity: .4, transform: 'translateX(' + direction * 4 + '%)' },
        { opacity: 1, transform: 'none' }
      ], { duration: 330, easing: 'ease-out' });
    }
  }
  projects.forEach((project, index) => {
    project.setAttribute('aria-haspopup', 'dialog');
    project.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = project;
      showProject(index);
      dialog.showModal();
      panel.scrollTop = 0;
    });
  });
  bindArrows(dialog, changeProject);
  onSwipe(panel, changeProject);
  document.addEventListener('keydown', event => {
    if (!dialog.open || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      changeProject(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open || (document.activeElement !== opener && document.activeElement !== document.body)) return;
    goToProject(selected, false);
    projects[selected].focus({ preventScroll: true });
  });
}

const example = document.querySelector('.example');
const copy = example.querySelector('button');
if (navigator.clipboard) {
  copy.hidden = false;
  const label = copy.textContent;
  let reset;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(example.querySelector('p').innerText);
      copy.textContent = 'Пример скопирован';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(example.querySelector('p'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copy.textContent = 'Скопируйте выделенный текст';
    }
    clearTimeout(reset);
    reset = setTimeout(() => { copy.textContent = label; }, 3500);
  });
}

// The page stays in normal document flow. Only the artwork travels towards the viewer.
if ('IntersectionObserver' in window) {
  const arrival = new IntersectionObserver(entries => {
    for (const { target, isIntersecting, boundingClientRect } of entries) {
      if (isIntersecting) {
        target.classList.remove('waiting');
        target.classList.add('arrived');
      } else if (boundingClientRect.top >= window.innerHeight && !target.matches(':focus-within')) {
        target.classList.remove('arrived');
        target.classList.add('waiting');
      }
    }
  });
  document.querySelectorAll(
    '.kinetic, .shelf, .books, .story, .founder, .services-intro, .service-list, .practice, .review-heading, .quotes, .send'
  ).forEach(element => arrival.observe(element));
}

// Follow the visitor as they explore the work or move towards the contact link.
for (const stage of document.querySelectorAll('.work, .contact')) {
  const eye = stage.querySelector('.watch');
  const track = event => {
    if (root.classList.contains('still')) return;
    const rect = stage.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    eye.style.setProperty('--look', (12 + x * 76) + '%');
    eye.classList.add('tracking');
  };
  stage.addEventListener('pointermove', track, { passive: true });
  stage.addEventListener('pointerdown', track, { passive: true });
  stage.addEventListener('pointerleave', () => eye.classList.remove('tracking'));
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
