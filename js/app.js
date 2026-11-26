import * as THREE from 'three';
import { HITOS } from './data.js';
import { buildHito, animateHito, focusPart, lights } from './models.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (new URLSearchParams(location.search).has('embed')) document.body.classList.add('embed');

/* ---------- estado ---------- */
const KEY = 'memoria-digital-pm-v1';
let state = { badges: [] };
try { state = { ...state, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { /* sin almacenamiento */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ok */ } };
const has = (id) => state.badges.includes(id);
const byId = (id) => Math.max(0, HITOS.findIndex((h) => h.id === id));
let cur = 0;

function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.k); toast.k = setTimeout(() => t.classList.remove('on'), 2600); }

/* ---------- 3D compartido ---------- */
let renderer = null, scene, camera, model = null, modelIdx = -1, partFocus = null;
const canvas = document.createElement('canvas');
canvas.setAttribute('aria-label', 'Modelo 3D del hito. Arrastra para girar, pellizca para acercar.');
const BG = new THREE.Color(0x8FA9B3);
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(40, 1, 0.05, 200);
  lights(scene);
} catch (e) { renderer = null; }

const models = [];
function useModel(i) {
  if (!renderer) return;
  if (modelIdx === i && model) return;
  if (model) scene.remove(model);
  model = models[i] || (models[i] = buildHito(i));
  modelIdx = i; partFocus = null; focusPart(model, null);
  model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); model.scale.setScalar(1);
  scene.add(model);
  grow = 1;
}

// controles de órbita / gestos
const view = { yaw: 0.6, pitch: 0.42, dist: 14, auto: true };
const ptrs = new Map(); let pinch0 = 0, dist0 = 0;
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); view.auto = false; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); dist0 = mode === 'cam' ? camScale : view.dist; } });
canvas.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (mode === 'cam') camScale = THREE.MathUtils.clamp(dist0 * d / pinch0, 0.3, 2.5); else view.dist = THREE.MathUtils.clamp(dist0 * pinch0 / d, 7, 30); return; }
  if (mode === 'cam') { camModelYaw += dx * 0.012; if (!orient.active) camLookPitch = THREE.MathUtils.clamp(camLookPitch - dy * 0.003, -0.6, 0.4); }
  else { view.yaw -= dx * 0.01; view.pitch = THREE.MathUtils.clamp(view.pitch + dy * 0.005, 0.08, 1.25); }
});
const up = (e) => { ptrs.delete(e.pointerId); };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (mode === 'cam') camScale = THREE.MathUtils.clamp(camScale - e.deltaY * 0.001, 0.3, 2.5); else view.dist = THREE.MathUtils.clamp(view.dist + e.deltaY * 0.01, 7, 30); }, { passive: false });

/* ---------- modo cámara + giroscopio ---------- */
let mode = '3d', stream = null, camScale = 1, camModelYaw = 0, camLookPitch = -0.15;
const orient = { active: false, alpha: 0, beta: 90, gamma: 0, alpha0: null };
function onOrient(e) { if (e.alpha == null) return; orient.active = true; orient.alpha = e.alpha; orient.beta = e.beta; orient.gamma = e.gamma; if (orient.alpha0 == null) orient.alpha0 = e.alpha; }
const zee = new THREE.Vector3(0, 0, 1), euler = new THREE.Euler(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)), qYaw = new THREE.Quaternion();
function orientCamera() {
  const D = THREE.MathUtils.DEG2RAD;
  const so = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
  euler.set(orient.beta * D, (orient.alpha - orient.alpha0) * D, -orient.gamma * D, 'YXZ');
  camera.quaternion.setFromEuler(euler);
  camera.quaternion.multiply(q1);
  camera.quaternion.multiply(q0.setFromAxisAngle(zee, -so * D));
}
async function startCam() {
  if (!navigator.mediaDevices?.getUserMedia) { toast('Este navegador no permite usar la cámara aquí.'); return false; }
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      try { await DeviceOrientationEvent.requestPermission(); } catch (e) { /* sin giroscopio */ }
    }
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
    const v = $('#cam'); v.srcObject = stream; await v.play().catch(() => {});
    orient.alpha0 = null; orient.active = false;
    addEventListener('deviceorientation', onOrient);
    return true;
  } catch (e) {
    toast('No se pudo abrir la cámara. Revisa los permisos del navegador.');
    return false;
  }
}
function stopCam() {
  removeEventListener('deviceorientation', onOrient);
  if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
  $('#cam').srcObject = null;
}
async function setMode(m) {
  if (m === 'xr') return startXR();
  if (m === 'cam' && mode !== 'cam') { const ok = await startCam(); if (!ok) m = '3d'; }
  if (m !== 'cam') stopCam();
  mode = m;
  $('#s-ar').classList.toggle('cam', m === 'cam');
  document.querySelectorAll('.modes [data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m));
  camScale = 1; camModelYaw = 0.5; camLookPitch = -0.15; view.auto = true;
  $('#arHint').textContent = m === 'cam'
    ? 'Apunta a tu alrededor: el modelo queda frente a ti. Arrastra para girarlo y pellizca para cambiar su tamaño.'
    : 'Arrastra para girar · pellizca para acercar';
}
document.querySelector('.modes').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });

/* ---------- WebXR: RA en el suelo ---------- */
let xr = null;
if (navigator.xr?.isSessionSupported) navigator.xr.isSessionSupported('immersive-ar').then((ok) => { $('#xrBtn').hidden = !ok; }).catch(() => {});
async function startXR() {
  if (!renderer || xr) return;
  try {
    const overlay = $('#xrOverlay');
    const session = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: { root: overlay } });
    stopCam(); overlay.hidden = false;
    renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local');
    await renderer.xr.setSession(session);
    const viewer = await session.requestReferenceSpace('viewer');
    const hitSource = await session.requestHitTestSource({ space: viewer });
    const reticle = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.13, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xE07A3F }));
    reticle.matrixAutoUpdate = false; reticle.visible = false; scene.add(reticle);
    const prevBg = scene.background; scene.background = null;
    model.visible = false; model.scale.setScalar(0.11);
    xr = { session, hitSource, reticle, prevBg, placed: false };
    $('#xrMsg').textContent = 'Mueve el teléfono para detectar el suelo';
    session.addEventListener('select', () => {
      if (!reticle.visible) return;
      model.position.setFromMatrixPosition(reticle.matrix); model.visible = true; xr.placed = true;
      $('#xrMsg').textContent = 'Toca otra parte del suelo para moverlo';
    });
    session.addEventListener('end', endXR);
    cancelAnimationFrame(raf); raf = 0;
    renderer.setAnimationLoop((time, frame) => {
      if (frame) {
        const res = frame.getHitTestResults(hitSource);
        if (res.length) { const pose = res[0].getPose(renderer.xr.getReferenceSpace()); reticle.visible = true; reticle.matrix.fromArray(pose.transform.matrix); if (!xr.placed) $('#xrMsg').textContent = 'Toca la pantalla para poner el hito aquí'; }
        else reticle.visible = false;
      }
      animateHito(model, time / 1000);
      renderer.render(scene, camera);
    });
  } catch (e) { toast('No se pudo iniciar la realidad aumentada en este dispositivo.'); endXR(); }
}
function endXR() {
  if (!renderer) return;
  renderer.setAnimationLoop(null);
  if (xr) { scene.remove(xr.reticle); scene.background = xr.prevBg; xr.hitSource?.cancel?.(); }
  xr = null; renderer.xr.enabled = false;
  $('#xrOverlay').hidden = true;
  if (model) { model.visible = true; model.position.set(0, 0, 0); model.scale.setScalar(1); }
  setMode('3d'); startLoop();
}
$('#xrExit').addEventListener('click', () => xr?.session.end());

/* ---------- loop ---------- */
let raf = 0, last = 0, grow = 0, host = null;
function startLoop() { if (!raf && renderer) raf = requestAnimationFrame(frame); }
function frame(now) {
  raf = requestAnimationFrame(frame);
  if (!host || !model) return;
  const t = now / 1000, dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
  const w = host.clientWidth, h = host.clientHeight;
  if (!w || !h) return;
  if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  if (grow > 0) { grow = Math.max(0, grow - dt * 2); const k = 1 - grow; const s = 1 - Math.pow(1 - k, 3); model.scale.setScalar((mode === 'cam' ? 0.32 * camScale : 1) * Math.max(0.01, s)); }
  if (mode === 'cam' && host.id === 'arStage') {
    scene.background = null;
    camera.position.set(0, 0, 0);
    if (orient.active) orientCamera(); else camera.quaternion.setFromEuler(euler.set(camLookPitch, 0, 0, 'YXZ'));
    model.position.set(0, -1.5, -4.2);
    if (!grow) model.scale.setScalar(0.32 * camScale);
    model.rotation.y = camModelYaw;
  } else {
    scene.background = host.id === 'arStage' ? BG : null;
    if (view.auto && !reduce) view.yaw += dt * 0.25;
    const d = view.dist * (camera.aspect < 0.7 ? 1.15 : 1);
    camera.position.set(Math.sin(view.yaw) * Math.cos(view.pitch) * d, Math.sin(view.pitch) * d + 0.8, Math.cos(view.yaw) * Math.cos(view.pitch) * d);
    camera.lookAt(0, host.id === 'arStage' ? -0.6 : 0.9, 0);
    model.position.set(0, 0, 0); model.rotation.y = 0;
    if (!grow) model.scale.setScalar(1);
  }
  if (!reduce) animateHito(model, t);
  renderer.render(scene, camera);
}
function mount(el) {
  if (!renderer) { el.innerHTML = '<p style="padding:90px 24px;color:#BCD3DC">Tu navegador no puede mostrar modelos 3D.</p>'; return; }
  host = el; el.appendChild(canvas); startLoop();
}

/* ---------- voz del guía ---------- */
function speak(text, btn) {
  const b = $('#bubble');
  if (!('speechSynthesis' in window)) { toast('Tu navegador no puede leer en voz alta.'); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voices = speechSynthesis.getVoices();
  u.voice = voices.find((v) => v.lang === 'es-CL') || voices.find((v) => v.lang?.startsWith('es-419') || v.lang === 'es-US' || v.lang === 'es-MX') || voices.find((v) => v.lang?.startsWith('es')) || null;
  u.lang = u.voice?.lang || 'es-CL'; u.rate = 1;
  u.onstart = () => b.classList.add('talking'); u.onend = u.onerror = () => b.classList.remove('talking');
  speechSynthesis.speak(u);
}

/* ---------- pantallas ---------- */
const screens = { inicio: '#s-home', mapa: '#s-map', hito: '#s-card', ra: '#s-ar', desafio: '#s-quiz', final: '#s-final' };
function show(name) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('on'));
  const el = $(screens[name]); el.classList.add('on'); el.scrollTop = 0;
  if (name !== 'ra') { if (mode === 'cam') setMode('3d'); speechSynthesis?.cancel?.(); }
}
function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  const m = h.match(/^(mapa|hito|ra|desafio)-(.+)$/);
  if (m) cur = byId(m[2]);
  const name = m ? m[1] : (screens[h] ? h : 'inicio');
  ({ inicio: renderHome, mapa: renderMap, hito: renderCard, ra: renderAR, desafio: renderQuiz, final: renderFinal })[name]();
  show(name);
}
addEventListener('hashchange', route);

function renderHome() {
  $('#hList').innerHTML = HITOS.map((h) => `<li><a href="#hito-${h.id}"><span class="n">${h.n}</span><span class="tx"><b>${esc(h.name)}</b><small>${esc(h.tag)}</small></span>${has(h.id) ? '<span class="ok">Insignia</span>' : ''}</a></li>`).join('');
  $('#pText').textContent = `${state.badges.length} de 5 insignias`;
  $('#pBar').style.width = state.badges.length * 20 + '%';
}

function renderMap() {
  $('#pins').innerHTML = HITOS.map((h, i) => `<button class="pin${i === cur ? ' sel' : ''}${has(h.id) ? ' got' : ''}" style="left:${h.map.x}%;top:${h.map.y}%" data-i="${i}" aria-label="Hito ${h.n}: ${esc(h.name)}${has(h.id) ? ', insignia ganada' : ''}">${h.n}</button>`).join('');
  const h = HITOS[cur];
  $('#sheet').innerHTML = `<div class="grab"></div>
    <p class="eyebrow dark">Hito ${h.n} · ${esc(h.tag)}</p>
    <h3>${esc(h.name)}</h3>
    <p>${esc(h.text)}</p>
    <div class="tags"><span>Modelo 3D</span><span>Guía con voz</span><span>Desafío</span>${has(h.id) ? '<span style="background:#DCEFEC">Insignia ganada</span>' : ''}</div>
    <div class="row2"><a class="btn navy" href="#hito-${h.id}">Ver hito</a><a class="btn pri" href="#ra-${h.id}">Ver en RA</a></div>`;
}
$('#pins').addEventListener('click', (e) => { const b = e.target.closest('.pin'); if (!b) return; cur = +b.dataset.i; history.replaceState(null, '', '#mapa-' + HITOS[cur].id); renderMap(); $('#pins .sel')?.focus(); });

function renderCard() {
  const h = HITOS[cur];
  $('#cardBadge').hidden = !has(h.id);
  $('#cardBody').innerHTML = `
    <p class="eyebrow dark">Hito ${h.n} · ${esc(h.tag)}</p>
    <h1>${esc(h.name)}</h1>
    <p class="t">${esc(h.text)}</p>
    <button class="btn listen" id="listen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>Escuchar al guía</button>
    <div class="facts">${h.facts.map((f) => `<div><b>${esc(f[0])}</b><span>${esc(f[1])}</span></div>`).join('')}</div>
    <a class="btn pri" href="#ra-${h.id}">Ver en realidad aumentada</a>
    <a class="btn line dark" href="#desafio-${h.id}">Hacer el desafío</a>
    <p class="small">Contenido de muestra, por validar con la Corporación Cultural.</p>`;
  $('#listen').onclick = () => speak(h.guide);
  useModel(cur); view.auto = true; view.dist = 14; view.pitch = 0.4; mount($('#cardHero'));
}

function renderAR() {
  const h = HITOS[cur];
  $('#arTitle').textContent = `${h.n} · ${h.name}`;
  $('#guideText').textContent = h.guide;
  $('#arBack').href = '#hito-' + h.id;
  $('#toCard').href = '#hito-' + h.id; $('#toQuiz').href = '#desafio-' + h.id;
  $('#parts').innerHTML = `<button aria-pressed="true" data-p="-1">Todo</button>` + h.parts.map((p, k) => `<button aria-pressed="false" data-p="${k}">${esc(p)}</button>`).join('');
  useModel(cur); view.auto = true; view.dist = 21; view.pitch = 0.55;
  setMode(mode === 'cam' ? 'cam' : '3d');
  mount($('#arStage'));
}
$('#parts').addEventListener('click', (e) => {
  const b = e.target.closest('[data-p]'); if (!b || !model) return;
  const k = +b.dataset.p; partFocus = k < 0 ? null : k; focusPart(model, partFocus);
  $('#parts').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
});
$('#arSpeak').addEventListener('click', () => speak(HITOS[cur].guide));

/* foto */
$('#shot').addEventListener('click', () => {
  if (!renderer || !host) return;
  renderer.render(scene, camera);
  const W = canvas.width, H = canvas.height;
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  const g = out.getContext('2d');
  const v = $('#cam');
  if (mode === 'cam' && v.videoWidth) { const s = Math.max(W / v.videoWidth, H / v.videoHeight); const vw = v.videoWidth * s, vh = v.videoHeight * s; g.drawImage(v, (W - vw) / 2, (H - vh) / 2, vw, vh); }
  else { g.fillStyle = '#8FA9B3'; g.fillRect(0, 0, W, H); }
  g.drawImage(canvas, 0, 0);
  const p = Math.round(W * 0.04);
  g.fillStyle = 'rgba(8,27,38,.78)'; g.fillRect(0, H - p * 3, W, p * 3);
  g.fillStyle = '#F6F3EC'; g.font = `600 ${p}px "Space Grotesk", sans-serif`; g.fillText(`${HITOS[cur].name} · Memoria Digital Puerto Montt`, p, H - p * 1.2);
  const url = out.toDataURL('image/png');
  $('#photoImg').src = url; $('#photoSave').href = url; $('#photo').hidden = false;
  out.toBlob((b) => { $('#photoShare').onclick = async () => { try { const f = new File([b], 'memoria-digital.png', { type: 'image/png' }); if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], title: 'Memoria Digital Puerto Montt' }); else toast('Usa «Guardar foto» para descargarla.'); } catch (e) { /* cancelado */ } }; });
});
$('#photoClose').addEventListener('click', () => ($('#photo').hidden = true));

/* desafío */
let qi = 0;
function renderQuiz() {
  qi = 0; const h = HITOS[cur];
  $('#quizBack').href = '#ra-' + h.id;
  $('#qTag').textContent = `Desafío · ${h.name}`;
  drawQ(); drawBadges('#bgs');
}
function drawQ() {
  const h = HITOS[cur], q = h.quiz[qi];
  $('#qProg').innerHTML = h.quiz.map((_, k) => `<i class="${k <= qi ? 'on' : ''}"></i>`).join('');
  $('#qText').textContent = q.q; $('#qFeed').textContent = `Pregunta ${qi + 1} de ${h.quiz.length}`;
  $('#qOpts').innerHTML = q.o.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}<span></span></button>`).join('');
  $('#qNext').textContent = 'Volver al mapa'; $('#qNext').href = '#mapa-' + h.id;
}
$('#qOpts').addEventListener('click', (e) => {
  const b = e.target.closest('.opt'); if (!b || b.disabled) return;
  const h = HITOS[cur], q = h.quiz[qi], k = +b.dataset.k;
  if (k !== q.a) { b.classList.add('no'); b.querySelector('span').textContent = 'Casi'; $('#qFeed').textContent = 'Pista: escucha al guía en la ficha del hito.'; b.disabled = true; return; }
  b.classList.add('ok'); b.querySelector('span').textContent = 'Correcto';
  document.querySelectorAll('.opt').forEach((x) => (x.disabled = true));
  if (qi < h.quiz.length - 1) { $('#qFeed').textContent = '¡Bien! Vamos a la siguiente.'; setTimeout(() => { qi++; drawQ(); }, 900); return; }
  const fresh = !has(h.id);
  if (fresh) { state.badges.push(h.id); save(); }
  drawBadges('#bgs', fresh ? h.id : null);
  const left = 5 - state.badges.length;
  $('#qFeed').textContent = fresh ? `¡Ganaste la insignia de ${h.short}! ${left ? `Te faltan ${left}.` : 'Completaste el recorrido.'}` : 'Ya tenías esta insignia. ¡Bien hecho!';
  if (!left && fresh) { $('#qNext').textContent = 'Ver el relato final'; $('#qNext').href = '#final'; }
  else { const nxt = HITOS.find((x) => !has(x.id)); if (nxt) { $('#qNext').textContent = `Siguiente: ${nxt.name}`; $('#qNext').href = '#mapa-' + nxt.id; } }
});
function drawBadges(sel, fresh) {
  $(sel).innerHTML = HITOS.map((h) => `<div><div class="bg${has(h.id) ? ' got' : ''}${fresh === h.id ? ' new' : ''}" style="--c:${h.color}">${h.n}</div>${esc(h.short)}<span class="sr">${has(h.id) ? '' : ' (pendiente)'}</span></div>`).join('');
}

/* final */
function renderFinal() { drawBadges('#bgsFinal'); if (!reduce) confetti(); }
$('#reset').addEventListener('click', () => { state.badges = []; save(); location.hash = '#inicio'; toast('Recorrido reiniciado'); });
function confetti() {
  const c = $('#confetti'), g = c.getContext('2d');
  const W = (c.width = c.clientWidth * 2), H = (c.height = c.clientHeight * 2);
  const cols = ['#E07A3F', '#3E9C93', '#F6F3EC', '#C9A227', '#5B8DB8'];
  const ps = Array.from({ length: 140 }, () => ({ x: Math.random() * W, y: -Math.random() * H, r: 6 + Math.random() * 10, vy: 3 + Math.random() * 5, vx: -2 + Math.random() * 4, a: Math.random() * 6, c: cols[(Math.random() * cols.length) | 0] }));
  let n = 0;
  (function f() { g.clearRect(0, 0, W, H); ps.forEach((p) => { p.y += p.vy; p.x += p.vx; p.a += 0.1; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); g.restore(); }); if (n++ < 260) requestAnimationFrame(f); else g.clearRect(0, 0, W, H); })();
}

/* arranque */
if ('speechSynthesis' in window) speechSynthesis.getVoices();
route();
