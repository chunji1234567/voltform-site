const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

const menu = $('#menu');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', open);
  $('#links').classList.toggle('open', open);
}
menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    toggleMenu(false);
    menu.focus();
  }
});
$('header').addEventListener('focusout', e => {
  if (!$('header').contains(e.relatedTarget)) toggleMenu(false);
});

const views = [
  ['indicator', 'Indicator end', 'Black Voltform charger viewed from the indicator end'],
  ['fan', 'Cooling fan', 'Cooling fan and vents on the opposite end'],
  ['ribs', 'Underside', 'Long cooling fins on the underside of the charger']
];
let index = 0;
const charger = $('#charger');
function turn(step) {
  index = (index + views.length + step) % views.length;
  const [name, label, alt] = views[index];
  charger.srcset = 'assets/' + name + '-900.webp 900w, assets/' + name + '-1800.webp 1800w';
  charger.src = 'assets/' + name + '-900.webp';
  charger.alt = alt;
  all('.views button').forEach((b, i) => b.setAttribute('aria-pressed', index === i));
  if (!reduceMotion.matches) {
    charger.animate([{ opacity: .4, transform: 'translateX(' + step * 10 + 'px)' },
      { opacity: 1, transform: 'translateX(0)' }], { duration: 260, easing: 'ease-out' });
  }
}
all('.views button').forEach((b,i) => b.onclick = () => turn(i-index));
$('.views').onkeydown = e => {
  if (e.key === 'ArrowLeft') turn(-1);
  if (e.key === 'ArrowRight') turn(1);
  if (['ArrowRight','ArrowLeft'].includes(e.key)) all('.views button')[index].focus();
};
const stage = $('#stage');
let drag;
stage.onpointerdown = e => {
  if (!e.isPrimary) return;
  drag = e.clientX;
  stage.setPointerCapture(e.pointerId);
};
stage.onpointerup = e => {
  if (!e.isPrimary || drag == null) return;
  const distance = e.clientX - drag;
  if (Math.abs(distance) > 35) turn(distance > 0 ? -1 : 1);
  drag = null;
};
stage.onpointercancel = () => { drag = null; };

const descriptions = {
  live: $('#detail').textContent,
  settings: 'Choose a battery type and adjust the target current or voltage within your charger’s supported range. The demo shows a current change and its confirmation.',
  report: 'Trace voltage and current across a recorded session. Then open the charge report to check duration, amp-hours and estimated energy.'
};
const video = $('video');
const play = $('#play');
let current = 'live';
let inView = false;
let paused = reduceMotion.matches || Boolean(navigator.connection?.saveData);
function togglePlayback() {
  if (!inView || document.hidden) {
    video.pause();
    return;
  }
  if (video.dataset.id !== current) {
    video.dataset.id = current;
    video.src = 'assets/' + current + '.mp4';
    video.preload = 'auto';
    video.muted = true;
  }
  if (paused) video.pause();
  else video.play().catch(() => { /* Mobile power saving can require an explicit tap. */ });
}
function playLabel() {
  play.innerHTML = video.paused ? '<span aria-hidden="true">▶</span> Play demo' : '<span aria-hidden="true">Ⅱ</span> Pause demo';
}
video.onplay = video.onpause = playLabel;
video.onerror = () => { play.textContent = 'Retry demo'; delete video.dataset.id; };
play.onclick = () => {
  paused = !video.paused;
  inView = true;
  togglePlayback();
};
new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  togglePlayback();
}, {threshold: .12}).observe(video);
document.addEventListener('visibilitychange', togglePlayback);
all('[data-demo]').forEach(control => {
  control.onclick = () => {
    current = control.dataset.demo;
    all('.demos button').forEach(b => b.setAttribute('aria-pressed', b.dataset.demo === current));
    $('#detail').textContent = descriptions[current];
    video.setAttribute('aria-label', 'Voltform app demo. ' + descriptions[current]);
    togglePlayback();
  };
});

$('#print').onclick = () => window.print();

const form = $('#enquiry');
const statusLine = form.querySelector('[role=status]');
const originalStatus = statusLine.textContent;
const companyMail = 'marketing@voltform.app';
function message() {
  const fields = new FormData(form);
  const value = name => fields.get(name).trim() || 'To be confirmed';
  return [
    'Hello Voltform,', '',
    'We are interested in distributing your 1800 W smart battery charger.',
    'Please share trade pricing, minimum order quantity, lead time and available documentation for our market.', '',
    'Company: ' + value('company'),
    'Destination market: ' + value('market'),
    'Battery profile: ' + value('profile'),
    'Expected quantity: ' + value('quantity'),
    'Battery requirements or questions: ' + value('requirements'), '',
    'Please confirm compatibility and the available output current at our required charging voltage.',
    'Thank you.'
  ].join('\r\n');
}
form.oninput = () => {
  statusLine.textContent = originalStatus;
  $('#manual').hidden = true;
};
form.onsubmit = e => {
  e.preventDefault();
  const link = 'mailto:' + companyMail + '?subject=Voltform%20distributor%20enquiry&body=' + encodeURIComponent(message());
  statusLine.textContent = 'If your email app did not open, copy the enquiry and email it to ' + companyMail + '.';
  window.location.href = link;
};
$('#copy').onclick = async () => {
  const text = message();
  try {
    await navigator.clipboard.writeText(text);
    statusLine.textContent = 'Enquiry copied. Paste it into an email to ' + companyMail + '.';
  } catch {
    const manual = $('#manual');
    manual.hidden = false;
    manual.value = text;
    manual.select();
    statusLine.textContent = 'Copy the text below and email it to ' + companyMail + '.';
  }
};

// Only enable enquiries once the local draft handler is ready.
form.hidden = false;
