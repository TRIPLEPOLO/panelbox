// Panel Box companion: a small floating character over every page that, now and then, tells a work joke or a few
// words of encouragement, and speaks up when a Claude session finishes or needs you. Tap it for another line;
// drag it to move it (the spot is kept on this device); press and hold it to send it to sleep for an hour (it stays,
// dimmed and quiet; a tap wakes it).
// It only reads what the panel already has (D.work, D.state, approvals): no request of its own, nothing leaves the phone.
import { D, approvals, bridge, haptic, idle } from './main.js';

const SPOT_KEY = 'pb.companion.spot';
const NAP_KEY = 'pb.companion.napUntil';
const EVERY_MS = 20 * 60_000;      // a line of its own this often
const SAY_MS = 14_000;             // how long a bubble stays
const NEWS_GAP_MS = 25_000;        // at most one session announcement this often
const RAM_GAP_MS = 45 * 60_000;    // a high-RAM remark at most this often

const JOKES = [
  '¿Por qué el programador dejó su trabajo? Porque no le daban arrays. 🥁',
  'Mi código no tiene bugs… tiene funcionalidades sorpresa. ✨',
  '—¿Cuántos programadores hacen falta para cambiar una ampolleta? —Ninguno, es un problema de hardware.',
  'Reunión que pudo ser un correo: nivel desbloqueado. 🏆',
  'Hoy hice copia de seguridad de mi copia de seguridad. Por si acaso. 💾',
  'El café no hace preguntas. El café entiende. ☕',
  '¿Sabes qué le dijo el Excel al Word? «Tienes muchas palabras, pero no sabes contar».',
  'Ctrl + Z: lo más parecido a viajar en el tiempo que tenemos. ⏪',
  'Mi lista de pendientes tiene pendientes. Muy meta.',
  '¿Por qué el PC fue al médico? Tenía un virus… y mucha RAM ocupada. 🤒',
  '«Funciona en mi máquina» — yo, cada día.',
  'Un emprendedor no duerme: hace siestas estratégicas. 😴',
];

const CHEERS = [
  'Paso a paso también se llega lejos. 🚶',
  'Lo que hoy avances, mañana ya no lo tienes que hacer. 💪',
  'Hecho es mejor que perfecto. ¡Dale!',
  'Tómate un vaso de agua, tu cerebro te lo agradece. 💧',
  'Estira la espalda un ratito. Yo espero. 🙆',
  'TRIPLEPOLO no se construyó en un día… pero hoy suma otro ladrillo. 🧱',
  'Una tarea a la vez. La que tienes enfrente es la importante.',
  'Celebra lo pequeño: también cuenta. 🎉',
  'Si te trabas, cambia de tarea 10 minutos y vuelve con ojos nuevos.',
  'Respira hondo. Ya resolviste cosas más difíciles que esta.',
  '¡Vas muy bien! Me gusta cómo trabajas. 🧡',
];

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return '¡Buenos días, Rodrigo! ¿Qué construimos hoy? ☀️';
  if (h < 15) return '¡Hola, Rodrigo! ¿Ya almorzaste? 🍽️';
  if (h < 19) return '¡Buenas tardes, Rodrigo! Seguimos con todo. 💪';
  return '¡Buenas noches, Rodrigo! No te quedes hasta muy tarde. 🌙';
};

// Pixel art in the style of Claude Code's little orange buddy: drawn cell by cell (one SVG unit = one pixel, crisp edges)
const O = '#d97757', LIGHT = '#e8916f', DARK = '#b45e3f', INK = '#1b1210';
const TEMPLATE = `
<div class="cp-bubble" aria-live="polite"></div>
<svg class="cp-body" viewBox="-1 -3 16 16" shape-rendering="crispEdges" aria-hidden="true">
  <rect class="cp-shadow" x="2" y="9" width="10" height="1" fill="#000" opacity=".35"/>
  <g class="cp-bob">
    <g class="cp-legs-a" fill="${DARK}"><rect x="3" y="7" width="1" height="2"/><rect x="8" y="7" width="1" height="2"/></g>
    <g class="cp-legs-b" fill="${DARK}"><rect x="5" y="7" width="1" height="2"/><rect x="10" y="7" width="1" height="2"/></g>
    <rect class="cp-arm cp-arm-l" x="0" y="3" width="2" height="2" fill="${O}"/>
    <rect class="cp-arm cp-arm-r" x="12" y="3" width="2" height="2" fill="${O}"/>
    <rect x="2" y="1" width="10" height="6" fill="${O}"/>
    <rect x="2" y="1" width="10" height="1" fill="${LIGHT}"/>
    <rect x="2" y="6" width="10" height="1" fill="${DARK}"/>
    <g class="cp-eyes" fill="${INK}"><rect x="4" y="3" width="1" height="2"/><rect x="9" y="3" width="1" height="2"/></g>
    <g class="cp-zz" fill="#f6c5ae"><rect x="13" y="-2" width="2" height="1"/><rect x="14" y="-1" width="1" height="1"/><rect x="13" y="0" width="2" height="1"/></g>
  </g>
</svg>`;

let el, bubble, hideTimer = 0, lastSaid = '', lastNewsAt = 0, lastRamAt = 0;
let jokeTurn = Math.random() < 0.5;
const prev = new Map();          // session id -> last status seen
let approvalsSeen = 0;

const napping = () => Number(localStorage.getItem(NAP_KEY) || 0) > Date.now();
const visible = () => !idle() && !document.body.classList.contains('night') && !napping();

function say(text, kind = '') {
  if (!el || !visible()) return false;
  lastSaid = text;
  bubble.textContent = text;
  bubble.dataset.kind = kind;
  el.classList.add('talking');
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => el.classList.remove('talking'), SAY_MS);
  return true;
}

function pick(list) {
  let s;
  do s = list[Math.floor(Math.random() * list.length)]; while (list.length > 1 && s === lastSaid);
  return s;
}

const nextLine = () => { jokeTurn = !jokeTurn; return pick(jokeTurn ? JOKES : CHEERS); };

/** Session news from the frames the panel already gets: a finished turn, a session that waits for you. */
function watchWork() {
  const list = D.work?.sessions;
  if (!Array.isArray(list)) return;
  const now = Date.now();
  for (const s of list) {
    if (!s || s.id == null || s.tool !== 'claude') continue;
    const before = prev.get(s.id);
    prev.set(s.id, s.status);
    if (before === undefined || before === s.status || now - lastNewsAt < NEWS_GAP_MS) continue;
    const where = s.project ? ` en «${s.project}»` : '';
    if (s.status === 'waiting') { if (say(`¡Psst! Claude te necesita${where}. 👀`, 'news')) lastNewsAt = now; }
    else if ((before === 'busy' || before === 'shell') && s.status === 'idle') { if (say(`¡Listo! Claude terminó${where}. ¿Le echas un vistazo? ✅`, 'news')) lastNewsAt = now; }
  }
  if (approvals.length > approvalsSeen) say('Claude te pide permiso para algo. ¡Revísalo en la pantalla! 🔐', 'news');
  approvalsSeen = approvals.length;
}

function watchRam() {
  const pc = D.state?.pc;
  if (!pc?.ramTotalGb) return;
  const pct = (pc.ramUsedGb / pc.ramTotalGb) * 100;
  const now = Date.now();
  if (pct >= 93 && now - lastRamAt > RAM_GAP_MS && !el.classList.contains('talking')) {
    if (say(`Uf, la RAM del PC va al ${Math.round(pct)} %. ¿Cerramos alguna pestaña que no uses? 🧠`)) lastRamAt = now;
  }
}

function place(x, y) {
  const w = el.offsetWidth || 96, h = el.offsetHeight || 96;
  const cx = Math.max(4, Math.min(innerWidth - w - 4, x));
  const cy = Math.max(4, Math.min(innerHeight - h - 4, y));
  el.style.left = `${cx}px`;
  el.style.top = `${cy}px`;
  el.classList.toggle('flip', cx > innerWidth / 2); // the bubble opens towards the middle of the screen
  return { x: cx, y: cy };
}

function start() {
  // only in the phone or tablet app: not in the settings page's live preview, the web demo or the browser tests
  if (!bridge) return;
  el = document.createElement('div');
  el.id = 'companion';
  el.innerHTML = TEMPLATE;
  bubble = el.querySelector('.cp-bubble');
  document.body.append(el);

  let spot = null;
  try { spot = JSON.parse(localStorage.getItem(SPOT_KEY) || 'null'); } catch (_) {}
  const home = () => place(24, innerHeight - (el.offsetHeight || 96) - 44);
  if (spot && typeof spot.x === 'number' && typeof spot.y === 'number') place(spot.x, spot.y); else home();
  addEventListener('resize', () => { const r = el.getBoundingClientRect(); place(r.left, r.top); });

  // tap: another line; drag: move; hold still for 0.8 s: nap for an hour
  const body = el.querySelector('.cp-body');
  let down = null, holdTimer = 0;
  body.addEventListener('pointerdown', (e) => {
    const r = el.getBoundingClientRect();
    down = { x: e.clientX, y: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, moved: false };
    body.setPointerCapture?.(e.pointerId);
    holdTimer = setTimeout(() => {
      if (!down || down.moved) return;
      down = null;
      haptic();
      say('Me voy a tomar una siesta de una hora. ¡Llámame si me necesitas! 😴');
      setTimeout(() => { localStorage.setItem(NAP_KEY, String(Date.now() + 60 * 60_000)); el.classList.add('napping'); }, 2500);
    }, 800);
    e.stopPropagation();
  });
  body.addEventListener('pointermove', (e) => {
    if (!down) return;
    if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8) return;
    down.moved = true;
    clearTimeout(holdTimer);
    place(e.clientX - down.ox, e.clientY - down.oy);
    e.stopPropagation();
  });
  const up = (e) => {
    clearTimeout(holdTimer);
    if (!down) return;
    const d = down;
    down = null;
    e.stopPropagation();
    if (d.moved) {
      const r = el.getBoundingClientRect();
      localStorage.setItem(SPOT_KEY, JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top) }));
      return;
    }
    haptic();
    el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop');
    if (napping()) { localStorage.removeItem(NAP_KEY); el.classList.remove('napping'); say('¡Ya desperté! ¿Me extrañaste? 😄'); return; }
    say(nextLine());
  };
  body.addEventListener('pointerup', up);
  body.addEventListener('pointercancel', () => { clearTimeout(holdTimer); down = null; });
  bubble.addEventListener('pointerdown', (e) => { e.stopPropagation(); el.classList.remove('talking'); });

  setTimeout(() => say(greeting()), 4000);
  let lastOwnAt = Date.now();
  setInterval(() => {
    el.classList.toggle('napping', napping());
    el.classList.toggle('away', !visible() && !napping());
    if (!visible()) return;
    watchWork();
    watchRam();
    if (Date.now() - lastOwnAt >= EVERY_MS && !el.classList.contains('talking')) { lastOwnAt = Date.now(); say(nextLine()); }
  }, 3000);
}

if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => setTimeout(start, 1500));
else setTimeout(start, 1500);
