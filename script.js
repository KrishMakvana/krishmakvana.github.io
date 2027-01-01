const $ = s => document.querySelector(s);

// ---------- Navigation ----------
const bar = $('#top-bar'), nav = $('#nav'), menu = $('#menu-btn');
const setMenu = open => {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
  onScroll();
};
function onScroll() { bar.classList.toggle('solid', scrollY > 40 || nav.classList.contains('open')); }
menu.onclick = () => setMenu(!nav.classList.contains('open'));
nav.onclick = e => { if (e.target.closest('a')) setMenu(false); };
addEventListener('scroll', onScroll, { passive: true });
onScroll();

const spy = new IntersectionObserver(list => {
  for (const e of list) nav.querySelector(`a[href="#${e.target.id}"]`)?.classList.toggle('on', e.isIntersecting);
}, { rootMargin: '-49.9% 0px -50% 0px' });
document.querySelectorAll('main > section').forEach(s => spy.observe(s));

// ---------- Screenshot viewer ----------
const viewer = $('#viewer');
document.querySelectorAll('.shots button').forEach(b => b.onclick = () => {
  const from = b.querySelector('img'), to = viewer.querySelector('img');
  to.src = from.src; to.alt = from.alt;
  viewer.showModal();
});
viewer.onclick = e => { if (e.target.tagName !== 'IMG') viewer.close(); };

// ---------- Copy email ----------
$('#copy').onclick = async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('krishmakvana2354@gmail.com'); b.textContent = 'Copied'; }
  catch { b.textContent = 'Press and hold the address'; }
  setTimeout(() => b.textContent = 'Copy email', 2000);
};
