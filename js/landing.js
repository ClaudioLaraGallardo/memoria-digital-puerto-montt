import * as THREE from 'three';
import { HITOS } from './data.js';
import { buildBay, buildHito, animateHito, focusPart, lights } from './models.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- nav ---------- */
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('solid', scrollY > 40);
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* ---------- reveals ---------- */
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 3) * 80 + 'ms'; io.observe(el); });

/* ---------- contador ---------- */
const counter = document.getElementById('counter');
const cio = new IntersectionObserver(([e]) => {
  if (!e.isIntersecting) return; cio.disconnect();
  const to = +counter.dataset.to, t0 = performance.now(), dur = reduce ? 1 : 1600;
  const step = (t) => { const k = Math.min(1, (t - t0) / dur), v = Math.round(to * (1 - Math.pow(1 - k, 3))); counter.textContent = v.toLocaleString('es-CL'); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}, { threshold: 0.5 });
cio.observe(counter);

/* ---------- renderer helper ---------- */
function makeRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  return r;
}
function fit(r, cam, canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.floor(w * r.getPixelRatio()) || canvas.height !== Math.floor(h * r.getPixelRatio())) {
    r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
}

/* ---------- portada: bahía ---------- */
const bayCanvas = document.getElementById('bay');
const labelsEl = document.getElementById('labels');
const copyEl = document.querySelector('.hero-copy');
let bayR, bayS, bayC, bay, heroVisible = true, pointer = { x: 0, y: 0 };
try {
  bayR = makeRenderer(bayCanvas);
  bayS = new THREE.Scene();
  bayS.background = new THREE.Color(0xBCD3DC);
  bayS.fog = new THREE.Fog(0xBCD3DC, 30, 75);
  bayC = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  const { sun } = lights(bayS);
  sun.position.set(-14, 20, 14); Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 30, bottom: -30, far: 80 }); sun.shadow.mapSize.set(2048, 2048);
  bay = buildBay(); bayS.add(bay);
  labelsEl.innerHTML = HITOS.map((h, i) => `<a class="label" href="#hito-${h.id}" data-i="${i}"><b>${h.n}</b><span>${esc(h.name)}</span></a>`).join('');
  addEventListener('pointermove', (e) => { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; }, { passive: true });
  new IntersectionObserver(([e]) => (heroVisible = e.isIntersecting)).observe(bayCanvas);
} catch (err) { bayCanvas.replaceWith(Object.assign(document.createElement('div'), { className: 'nogl' })); }

const labels = [...labelsEl.querySelectorAll('.label')];
const v = new THREE.Vector3();
function tickBay(t) {
  if (!bay || !heroVisible) return;
  fit(bayR, bayC, bayCanvas);
  const narrow = bayCanvas.clientWidth < 700;
  const sc = Math.min(1, scrollY / innerHeight);
  const a = (reduce ? 0 : Math.sin(t * 0.06) * 0.18) + pointer.x * 0.12;
  const r = narrow ? 52 : 40;
  bayC.position.set(Math.sin(a) * r, 15 + sc * 8 - pointer.y * 3, Math.cos(a) * r);
  bayC.lookAt(narrow ? -2 : -9, narrow ? -4 : 0, -4 + sc * 4);
  if (!reduce) { bay.userData.tick(t); animateHito(bay, t); }
  bayR.render(bayS, bayC);
  const W = bayCanvas.clientWidth, H = bayCanvas.clientHeight;
  const cr = copyEl.getBoundingClientRect();
  bay.userData.anchors.forEach((p, i) => {
    v.copy(p).project(bayC);
    const x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H;
    const inCopy = x > cr.left - 120 && x < cr.right + 40 && y > cr.top - 10 && y < cr.bottom + 40;
    const vis = v.z < 1 && x > 20 && x < W - 20 && y > 80 && y < H - 40 && !inCopy;
    labels[i].style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
    labels[i].style.opacity = vis ? 1 : 0;
    labels[i].style.pointerEvents = vis ? 'auto' : 'none';
  });
}

/* ---------- hitos: visor sticky ---------- */
const stepsEl = document.getElementById('steps');
stepsEl.innerHTML = HITOS.map((h, i) => `
  <article class="step" id="hito-${h.id}" data-i="${i}">
    <span class="n">${h.n}</span>
    <h3>${esc(h.name)}</h3>
    <span class="tag">${esc(h.tag)}</span>
    <p>${esc(h.text)}</p>
    <dl>${h.facts.map((f) => `<dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd>`).join('')}</dl>
  </article>`).join('');
const hCanvas = document.getElementById('hitoGL');
const chips = document.getElementById('chips');
const stageName = document.getElementById('stageName');
let hR, hS, hC, model, cur = -1, rotY = 0.7, rotX = 0.42, dist = 14, drag = null, hVisible = false, spin = 0;
const cache = [];
try {
  hR = makeRenderer(hCanvas);
  hS = new THREE.Scene();
  hC = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  lights(hS);
  hCanvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; hCanvas.setPointerCapture(e.pointerId); });
  hCanvas.addEventListener('pointermove', (e) => { if (!drag) return; rotY -= (e.clientX - drag.x) * 0.01; rotX = Math.max(0.1, Math.min(1.2, rotX + (e.clientY - drag.y) * 0.005)); drag = { x: e.clientX, y: e.clientY }; });
  const end = () => (drag = null); hCanvas.addEventListener('pointerup', end); hCanvas.addEventListener('pointercancel', end);
  new IntersectionObserver(([e]) => (hVisible = e.isIntersecting)).observe(hCanvas);
} catch (err) { /* sin WebGL: queda el texto */ }

function show(i) {
  if (i === cur || !hS) return; cur = i;
  if (model) hS.remove(model);
  model = cache[i] || (cache[i] = buildHito(i));
  model.scale.setScalar(0.01); spin = 1;
  hS.add(model);
  stageName.textContent = `${HITOS[i].n} · ${HITOS[i].name}`;
  chips.innerHTML = `<button aria-pressed="true" data-p="-1">Todo</button>` + HITOS[i].parts.map((p, k) => `<button aria-pressed="false" data-p="${k}">${esc(p)}</button>`).join('');
  focusPart(model, null);
  document.querySelectorAll('.step').forEach((s) => s.classList.toggle('on', +s.dataset.i === i));
}
chips.addEventListener('click', (e) => {
  const b = e.target.closest('[data-p]'); if (!b || !model) return;
  const k = +b.dataset.p; focusPart(model, k < 0 ? null : k);
  chips.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
});
const sio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) show(+e.target.dataset.i); }), { rootMargin: '-45% 0px -45% 0px' });
document.querySelectorAll('.step').forEach((s) => sio.observe(s));
show(0);

function tickHito(t, dt) {
  if (!model || !hVisible) return;
  fit(hR, hC, hCanvas);
  if (!drag && !reduce) rotY += dt * 0.18;
  if (spin > 0) { spin = Math.max(0, spin - dt * 2.2); const k = 1 - spin; model.scale.setScalar(0.01 + 0.99 * (1 - Math.pow(1 - k, 3))); model.rotation.y = spin * 1.2; }
  const d = hCanvas.clientWidth < 500 ? dist + 2.5 : dist;
  hC.position.set(Math.sin(rotY) * Math.cos(rotX) * d, Math.sin(rotX) * d + 0.6, Math.cos(rotY) * Math.cos(rotX) * d);
  hC.lookAt(0, 0.9, 0);
  if (!reduce) animateHito(model, t);
  hR.render(hS, hC);
}

/* ---------- loop ---------- */
let last = performance.now();
function loop(now) {
  const t = now / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now;
  tickBay(t); tickHito(t, dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
