// Panel Box companion: a small pixel-art character over every page. Now and then it takes a walk across the screen, sits
// down for a while, tells a work joke or a few words of encouragement, and remarks on what the panel already knows:
// the weather, the next calendar event, the dollar and the UF, big moves in crypto and stocks, AI quotas near their
// limit, GitHub reviews, Claude Code sessions that finish or wait for you, and (when switched on in Settings) new
// Windows notifications from the PC. Tap it for another line; drag it to move it
// (the spot is kept on this device); press and hold it to send it to sleep for an hour (it stays, dimmed and quiet; a
// tap wakes it).
// Its data is what the panel already has (D.*, the crypto widget's cached prices, the agent's /api/stocks) plus the Chile
// indicators from the same public source the Indicadores widget uses, at most once every two hours. No AI service,
// nothing about the user is sent anywhere.
import { D, api, approvals, bridge, haptic, idle, store } from './main.js';
import { cached } from './widgets/helpers.js';

const SPOT_KEY = 'pb.companion.spot';
const NAP_KEY = 'pb.companion.napUntil';
const SAID_KEY = 'pb.companion.said';    // {day, keys}: remarks already made today, so none is repeated
const JOKE_EVERY_MS = 20 * 60_000;      // a joke or a cheer this often when there is nothing to remark on
const REMARK_GAP_MS = 10 * 60_000;      // at most one remark of its own this often (news from Claude does not wait)
const SAY_MS = 14_000;                  // how long a bubble stays
const NEWS_GAP_MS = 25_000;             // at most one session announcement this often
const RAM_GAP_MS = 45 * 60_000;         // a high-RAM remark at most this often
const WALK_SPEED = 90;                  // px per second
const INDICATORS_URL = 'https://api.boostr.cl/economy/indicators.json';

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
  'Estoy dando una vuelta para revisar que todos los píxeles estén en su lugar. Todo en orden. 🫡',
  'Caminar entre widgets cuenta como ejercicio, ¿cierto? 🚶',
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
    <g class="cp-look"><g class="cp-eyes" fill="${INK}"><rect x="4" y="3" width="1" height="2"/><rect x="9" y="3" width="1" height="2"/></g></g>
    <g class="cp-zz" fill="#f6c5ae"><rect x="13" y="-2" width="2" height="1"/><rect x="14" y="-1" width="1" height="1"/><rect x="13" y="0" width="2" height="1"/></g>
  </g>
</svg>`;

let el, bubble, hideTimer = 0, lastSaid = '', lastNewsAt = 0, lastRamAt = 0, lastRemarkAt = 0, lastOwnAt = Date.now();
let jokeTurn = Math.random() < 0.5;
const prev = new Map();          // session id -> last status seen
let approvalsSeen = 0;
let down = null;                 // the pointer on the character, while pressed
let walkEnd = 0, walkTimer = 0, nextWalkAt = Date.now() + 25_000, sitUntil = 0;
let stocks = null, stocksAt = 0, indicators = null, indicatorsAt = 0;
let notifyCursor = 0, notifyNextAt = 0, notifyBusy = false;
const notifyQueue = [];

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const napping = () => Number(localStorage.getItem(NAP_KEY) || 0) > Date.now();
const visible = () => !idle() && !document.body.classList.contains('night') && !napping();
const talking = () => el.classList.contains('talking');
const rand = (a, b) => a + Math.random() * (b - a);
const today = () => new Date().toDateString();
const num = (v, d = 0) => Number(v).toLocaleString('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d });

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

// ---- remarks already made today: each one is said once a day at most
function saidToday() {
  const s = store.get(SAID_KEY, null);
  return s && s.day === today() && Array.isArray(s.keys) ? s.keys : [];
}
function markSaid(key) {
  const keys = saidToday();
  if (!keys.includes(key)) store.set(SAID_KEY, { day: today(), keys: [...keys, key].slice(-200) });
}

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
  if (pct >= 93 && now - lastRamAt > RAM_GAP_MS && now - lastOwnAt > 2 * 60_000 && !talking()) {
    if (say(`Uf, la RAM del PC va al ${Math.round(pct)} %. ¿Cerramos alguna pestaña que no uses? 🧠`)) lastRamAt = now;
  }
}

// ---- what it can remark on: [key, text] pairs, most useful first. A key is said once a day.
const RAIN = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99]);
function weatherRemarks(out) {
  const w = D.weather;
  if (!w?.current) return;
  const code = w.current.weather_code, temp = w.current.temperature_2m;
  if (RAIN.has(code)) out.push(['wx-rain-now', 'Está lloviendo afuera. Si sales, ¡no olvides el paraguas! ☔']);
  const hr = w.hourly;
  if (hr?.time && hr.precipitation_probability) {
    const now = Date.now();
    let max = 0;
    hr.time.forEach((tm, i) => {
      const at = typeof tm === 'number' ? tm * 1000 : new Date(tm).getTime();
      if (at > now && at - now <= 4 * 3600_000) max = Math.max(max, hr.precipitation_probability[i] || 0);
    });
    if (max >= 60 && !RAIN.has(code)) out.push(['wx-rain-soon', `Ojo: hay ${max} % de probabilidad de lluvia en las próximas horas. 🌧️`]);
  }
  const hi = w.daily?.temperature_2m_max?.[0];
  if (hi >= 30) out.push(['wx-hot', `Hoy la máxima llega a ${Math.round(hi)}°. Toma harta agua y busca sombra. 🥵`]);
  if (typeof temp === 'number' && temp <= 7) out.push(['wx-cold', `Afuera hay ${Math.round(temp)}°. ¡Abrígate si sales! 🧣`]);
  const uv = w.daily?.uv_index_max?.[0];
  if (uv >= 9 && new Date().getHours() < 16) out.push(['wx-uv', `El índice UV hoy llega a ${Math.round(uv)}. Bloqueador si sales al sol. 🧴`]);
}

function calendarRemarks(out) {
  const events = D.calendar?.events;
  if (!Array.isArray(events)) return;
  const now = Date.now();
  for (const e of events) {
    if (e.allDay || !e.start) continue;
    const mins = Math.round((e.start - now) / 60_000);
    if (mins >= 5 && mins <= 30) { out.push([`cal-${e.start}-${e.title}`, `En ${mins} minutos tienes «${e.title || 'un evento'}». 📅`]); break; }
  }
}

function indicatorRemarks(out) {
  const d = indicators?.data;
  if (!d) return;
  if (d.dolar?.value) out.push([`fx-usd-${d.dolar.date}`, `El dólar hoy está a $${num(d.dolar.value, 2)}. 💵`]);
  if (d.uf?.value) out.push([`fx-uf-${d.uf.date}`, `La UF de hoy: $${num(d.uf.value, 2)}.`]);
}

function cryptoRemarks(out) {
  // the prices the Crypto widget fetched last (its cache); no request of its own
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || !k.startsWith('nc:cg:')) continue;
    const list = store.get(k, null)?.data;
    if (!Array.isArray(list)) continue;
    for (const c of list) {
      const p = c?.price_change_percentage_24h;
      if (typeof p !== 'number' || Math.abs(p) < 5) continue;
      const sym = String(c.symbol || '').toUpperCase();
      out.push([`cg-${sym}-${p > 0 ? 'up' : 'down'}`, p > 0
        ? `¡${sym} sube ${p.toFixed(1)} % en 24 horas! 🚀`
        : `${sym} baja ${Math.abs(p).toFixed(1)} % en 24 horas. Paciencia. 📉`]);
    }
  }
}

// a short name for a remark: the big indices by their usual names, a long fund name by its ticker
const INDEX_NAMES = { usinx: 'El S&P 500', usdji: 'El Dow Jones', usixic: 'El Nasdaq', hkhsi: 'El Hang Seng', sh000001: 'La bolsa de Shanghái' };
function stockName(q) {
  if (INDEX_NAMES[q.code]) return INDEX_NAMES[q.code];
  const n = String(q.englishName || q.name || '').replace(/\s+Index$/i, '');
  const ticker = String(q.code || '').replace(/^(us|hk|sh|sz)/i, '').toUpperCase();
  return n && n.length <= 22 ? n : /chile/i.test(n) ? `${ticker} (ETF de Chile)` : ticker || n;
}

function stockRemarks(out) {
  for (const q of stocks?.quotes || []) {
    const p = q?.changePct;
    if (typeof p !== 'number' || Math.abs(p) < 1.5) continue;
    const name = stockName(q);
    out.push([`st-${q.code}-${p > 0 ? 'up' : 'down'}`, p > 0
      ? `${name} sube ${p.toFixed(1)} % hoy. 📈`
      : `${name} cae ${Math.abs(p).toFixed(1)} % hoy. 📉`]);
  }
}

function quotaRemarks(out) {
  for (const p of D.quotas?.providers || []) {
    for (const l of p?.limits || []) {
      if (typeof l?.percent !== 'number' || l.percent < 80) continue;
      const step = l.percent >= 95 ? 95 : l.percent >= 90 ? 90 : 80;
      out.push([`q-${p.id}-${l.label || l.name || ''}-${step}`, `Llevas ${Math.round(l.percent)} % de tu límite de ${p.name || p.id}. Úsalo con cariño. ⏳`]);
    }
  }
}

function githubRemarks(out) {
  const g = D.work?.github;
  const n = g?.reviewRequests?.length || 0;
  if (n > 0) out.push([`gh-reviews-${n}`, n === 1 ? 'Tienes 1 revisión pendiente en GitHub. 👀' : `Tienes ${n} revisiones pendientes en GitHub. 👀`]);
}

function clockRemarks(out) {
  const d = new Date(), h = d.getHours(), m = d.getMinutes();
  if (h === 13 && m >= 15) out.push(['t-lunch', '¿Ya almorzaste? Comer bien también es productividad. 🥗']);
  if (h === 16 && m < 30) out.push(['t-break', 'Media tarde: buen momento para pararte, estirarte y tomar agua. 🙆']);
  if (h === 18 && m >= 30) out.push(['t-close', 'Ya va siendo hora de cerrar el día. Anota lo que quedó pendiente para mañana. 📝']);
  if (d.getDay() === 5 && h >= 17) out.push(['t-friday', '¡Viernes! Buen trabajo esta semana, Rodrigo. 🎉']);
  if (d.getDay() === 1 && h < 11) out.push(['t-monday', 'Lunes: elige las tres cosas más importantes de la semana y parte por una. 🎯']);
}

async function refreshSources() {
  const now = Date.now();
  if (now - stocksAt > 15 * 60_000) {
    stocksAt = now;
    try { stocks = await api('/stocks', 'GET', 6000); } catch (_) {}
  }
  if (now - indicatorsAt > 2 * 3600_000) {
    indicatorsAt = now;
    try { indicators = await cached('cp-indicators', INDICATORS_URL, 2 * 3600_000); } catch (_) {}
  }
}

/** Something worth saying now that was not said today, or null. */
function remark() {
  const out = [];
  calendarRemarks(out);
  weatherRemarks(out);
  quotaRemarks(out);
  githubRemarks(out);
  cryptoRemarks(out);
  stockRemarks(out);
  indicatorRemarks(out);
  clockRemarks(out);
  const said = saidToday();
  return out.find(([key]) => !said.includes(key)) || null;
}

// ---- Windows notifications (Settings › Windows notifications, off by default): the agent hands out only the new ones
// after our cursor; while the setting is off it answers {enabled:false} without reading anything, and we ask less often
async function pollNotifications() {
  const now = Date.now();
  if (notifyBusy || now < notifyNextAt) return;
  notifyBusy = true;
  try {
    const r = await api('/work/notifications' + (notifyCursor ? `?after=${notifyCursor}` : ''), 'GET', 4000);
    if (!r?.enabled || r.error) { notifyCursor = 0; notifyNextAt = now + 60_000; return; }
    notifyNextAt = now + 8_000;
    for (const n of r.items || []) if (n?.title) notifyQueue.push(n);
    notifyQueue.splice(0, Math.max(0, notifyQueue.length - 5));
    if (typeof r.cursor === 'number') notifyCursor = r.cursor;
  } catch (_) { notifyNextAt = now + 30_000; }
  finally { notifyBusy = false; }
}

function speakNotification() {
  if (!notifyQueue.length || talking()) return;
  const n = notifyQueue.shift();
  say(`📩 ${n.app}: ${n.title}${n.text ? ' — ' + n.text : ''}`, 'notify');
}

// ---- moving around
function place(x, y) {
  const w = el.offsetWidth || 104, h = el.offsetHeight || 104;
  const cx = Math.max(4, Math.min(innerWidth - w - 4, x));
  const cy = Math.max(4, Math.min(innerHeight - h - 4, y));
  el.style.left = `${cx}px`;
  el.style.top = `${cy}px`;
  el.classList.toggle('flip', cx > innerWidth / 2); // the bubble opens towards the middle of the screen
  return { x: cx, y: cy };
}

/** Stops a walk where the character is right now. */
function halt() {
  if (!el.classList.contains('walking')) return;
  const r = el.getBoundingClientRect();
  el.style.transition = 'none';
  place(r.left, r.top);
  el.classList.remove('walking');
  clearTimeout(walkTimer);
  walkEnd = 0;
}

function walk() {
  const r = el.getBoundingClientRect();
  const w = r.width || 104, h = r.height || 104;
  const top = innerHeight * 0.16;                       // below the bar of PC stats
  const bottom = innerHeight - h - 40;                  // above the page dots
  let x, y;
  for (let i = 0; i < 6; i++) {
    x = rand(8, innerWidth - w - 8);
    // mostly a stroll along the floor it stands on, sometimes off to anywhere on the page
    y = Math.random() < 0.6 ? Math.min(Math.max(r.top, top), bottom) : rand(top, bottom);
    if (Math.hypot(x - r.left, y - r.top) > 160) break;
  }
  const dist = Math.hypot(x - r.left, y - r.top);
  const secs = Math.min(14, Math.max(1.5, dist / WALK_SPEED));
  el.classList.remove('sitting');
  el.classList.toggle('face-left', x < r.left);
  el.classList.add('walking');
  el.style.transition = `left ${secs}s linear, top ${secs}s linear`;
  place(x, y);
  walkEnd = Date.now() + secs * 1000;
  clearTimeout(walkTimer);
  walkTimer = setTimeout(() => {
    el.classList.remove('walking');
    el.style.transition = '';
    walkEnd = 0;
    // a rest after the walk now and then
    if (Math.random() < 0.35) { el.classList.add('sitting'); sitUntil = Date.now() + rand(20_000, 60_000); }
  }, secs * 1000 + 100);
}

function maybeWalk() {
  const now = Date.now();
  if (el.classList.contains('sitting') && now > sitUntil) el.classList.remove('sitting');
  if (now < nextWalkAt || walkEnd || down || talking() || reducedMotion.matches) return;
  if (el.classList.contains('sitting')) return;
  nextWalkAt = now + rand(45_000, 150_000);
  walk();
}

function start() {
  // only in the phone or tablet app: not in the settings page's live preview or the web demo (no bridge), nor in the
  // browser tests, which stand in a bridge of their own but run under automation (navigator.webdriver)
  if (!bridge || navigator.webdriver) return;
  el = document.createElement('div');
  el.id = 'companion';
  el.innerHTML = TEMPLATE;
  bubble = el.querySelector('.cp-bubble');
  document.body.append(el);

  let spot = null;
  try { spot = JSON.parse(localStorage.getItem(SPOT_KEY) || 'null'); } catch (_) {}
  const home = () => place(24, innerHeight - (el.offsetHeight || 104) - 44);
  if (spot && typeof spot.x === 'number' && typeof spot.y === 'number') place(spot.x, spot.y); else home();
  addEventListener('resize', () => { halt(); const r = el.getBoundingClientRect(); place(r.left, r.top); });

  // tap: another line; drag: move; hold still for 0.8 s: nap for an hour
  const body = el.querySelector('.cp-body');
  let holdTimer = 0;
  body.addEventListener('pointerdown', (e) => {
    halt();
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
    el.classList.remove('sitting');
    place(e.clientX - down.ox, e.clientY - down.oy);
    e.stopPropagation();
  });
  const up = (e) => {
    clearTimeout(holdTimer);
    if (!down) return;
    const d = down;
    down = null;
    e.stopPropagation();
    nextWalkAt = Math.max(nextWalkAt, Date.now() + 60_000); // stay a while where it was put or touched
    if (d.moved) {
      const r = el.getBoundingClientRect();
      localStorage.setItem(SPOT_KEY, JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top) }));
      return;
    }
    haptic();
    el.classList.remove('sitting', 'hop'); void el.offsetWidth; el.classList.add('hop');
    if (napping()) { localStorage.removeItem(NAP_KEY); el.classList.remove('napping'); say('¡Ya desperté! ¿Me extrañaste? 😄'); return; }
    // a tap gives something it has not said yet today when there is one, else a joke or a cheer
    const r = Math.random() < 0.5 ? remark() : null;
    if (r) { markSaid(r[0]); say(r[1]); } else say(nextLine());
  };
  body.addEventListener('pointerup', up);
  body.addEventListener('pointercancel', () => { clearTimeout(holdTimer); down = null; });
  bubble.addEventListener('pointerdown', (e) => { e.stopPropagation(); el.classList.remove('talking'); });

  setTimeout(() => say(greeting()), 4000);
  lastRemarkAt = Date.now() - REMARK_GAP_MS + 90_000; // the first remark a minute and a half after the greeting
  setInterval(() => {
    el.classList.toggle('napping', napping());
    el.classList.toggle('away', !visible() && !napping());
    if (!visible()) { halt(); return; }
    watchWork();
    pollNotifications();
    speakNotification();
    watchRam();
    maybeWalk();
    const now = Date.now();
    if (talking() || walkEnd) return;
    if (now - lastRemarkAt >= REMARK_GAP_MS) {
      lastRemarkAt = now;
      refreshSources().then(() => {
        const r = remark();
        if (r && !talking() && say(r[1])) { markSaid(r[0]); lastOwnAt = Date.now(); }
      });
      return;
    }
    if (now - lastOwnAt >= JOKE_EVERY_MS) { lastOwnAt = now; say(nextLine()); }
  }, 3000);
}

if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => setTimeout(start, 1500));
else setTimeout(start, 1500);
