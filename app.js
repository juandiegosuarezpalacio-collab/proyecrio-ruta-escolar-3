const APP = {
  students: [],
  queue: [],
  logs: [],
  route: 'Bachillerato - Parte 1',
  currentIndex: 0,
  watchId: null,
  location: null,
  config: {
    sendMode: 'business',
    backendUrl: '',
    apiKey: '',
    testPhone: '3154137032'
  }
};

const ROUTES = ['Bachillerato - Parte 1', 'Bachillerato - Parte 2', 'Primaria', 'Transición'];
const TYPES = [
  ['alistamiento', 'Ruta alistándose'],
  ['barrio', 'Ingreso al barrio'],
  ['cerca', 'Ruta cerca'],
  ['retraso', 'Retraso'],
  ['subio', 'Estudiante subió'],
  ['llegada_colegio', 'Llegada al colegio'],
  ['entrega', 'Entregado'],
  ['personalizado', 'Personalizado']
];

const FALLBACK_STUDENTS = [
  { id: 'b1-1', nombre: 'Juan Pablo', acudiente: 'Mamá', telefono: '3225940033', barrio: 'El Turbai', ruta: 'Bachillerato - Parte 1', orden: 1, lat: 4.5660, lng: -75.7510 },
  { id: 'b1-2', nombre: 'Nicolás Bedoya', acudiente: 'Mamá', telefono: '3128840559', barrio: 'El Turbai', ruta: 'Bachillerato - Parte 1', orden: 2, lat: 4.5664, lng: -75.7514 },
  { id: 'b1-3', nombre: 'Dilan Gañán', acudiente: 'Abuela Teresa', telefono: '3206342481', barrio: 'El Turbai', ruta: 'Bachillerato - Parte 1', orden: 3, lat: 4.5668, lng: -75.7518 },
  { id: 'test-1', nombre: 'Prueba WhatsApp', acudiente: 'Número de prueba', telefono: '3154137032', barrio: 'Centro', ruta: 'Bachillerato - Parte 1', orden: 99 }
];

const $ = (id) => document.getElementById(id);

function loadPersisted() {
  try {
    APP.config = { ...APP.config, ...(JSON.parse(localStorage.getItem('rutaConfigV2') || '{}')) };
    APP.queue = JSON.parse(localStorage.getItem('rutaQueueV2') || '[]');
    const customStudents = JSON.parse(localStorage.getItem('rutaStudentsV2') || 'null');
    if (Array.isArray(customStudents) && customStudents.length) APP.students = customStudents;
  } catch (_) {}
}

function persistConfig() { localStorage.setItem('rutaConfigV2', JSON.stringify(APP.config)); }
function persistQueue() { localStorage.setItem('rutaQueueV2', JSON.stringify(APP.queue)); }
function persistStudents() { localStorage.setItem('rutaStudentsV2', JSON.stringify(APP.students)); }

async function init() {
  bindEvents();
  loadPersisted();
  fillSelects();
  applyConfigToUI();
  await loadStudents();
  renderAll();
  log('Aplicación cargada correctamente.');
}

function bindEvents() {
  document.querySelectorAll('.tab').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
  $('routeSelect').addEventListener('change', (e) => { APP.route = e.target.value; APP.currentIndex = 0; renderAll(); });
  $('btnStartRoute').addEventListener('click', startRoute);
  $('btnStudentBoarded').addEventListener('click', markStudentBoarded);
  $('btnNotifyCurrent').addEventListener('click', () => queueCurrent('cerca'));
  $('btnNotifyBarrio').addEventListener('click', queueCurrentBarrio);
  $('btnRouteReady').addEventListener('click', queueRouteReady);
  $('btnSchoolArrival').addEventListener('click', queueSchoolArrival);
  $('btnRefreshOrder').addEventListener('click', renderOrder);
  $('btnGenerateMessage').addEventListener('click', generateMessagePreview);
  $('btnQueueMessage').addEventListener('click', queueManualMessage);
  $('btnSendNext').addEventListener('click', sendNextQueueItem);
  $('btnSendAll').addEventListener('click', sendAllQueue);
  $('btnAskIA').addEventListener('click', askIA);
  $('btnUseIA').addEventListener('click', () => { $('customMessage').value = $('iaAnswer').textContent; $('messagePreview').value = $('iaAnswer').textContent; switchTab('mensajes'); });
  $('studentForm').addEventListener('submit', saveStudent);
  $('btnClearForm').addEventListener('click', clearForm);
  $('btnSaveConfig').addEventListener('click', saveConfig);
  $('btnTestBackend').addEventListener('click', testBackend);
  $('btnTestMessage').addEventListener('click', sendTestMessage);
  $('btnLoadSample').addEventListener('click', loadSampleConfig);
  $('btnGPS').addEventListener('click', activateGPS);
}

async function loadStudents() {
  if (APP.students.length) return;
  try {
    const response = await fetch('data/estudiantes.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('No se pudo leer estudiantes.json');
    APP.students = await response.json();
  } catch (_) {
    APP.students = [...FALLBACK_STUDENTS];
    log('Se cargó la lista interna de respaldo.');
  }
}

function fillSelects() {
  const options = ROUTES.map((route) => `<option value="${escapeHtml(route)}">${escapeHtml(route)}</option>`).join('');
  $('routeSelect').innerHTML = options;
  $('studentRoute').innerHTML = options;
  $('messageType').innerHTML = TYPES.map(([value, label]) => `<option value="${value}">${label}</option>`).join('');
  refreshTargets();
}

function refreshTargets() {
  const currentOptions = currentRouteStudents().map((s) => `<option value="student:${s.id}">${escapeHtml(s.nombre)} · ${escapeHtml(s.barrio)}</option>`).join('');
  $('messageTarget').innerHTML = `<option value="route">Toda la ruta</option><option value="barrio">Barrio actual</option>${currentOptions}`;
}

function applyConfigToUI() {
  $('sendMode').value = APP.config.sendMode;
  $('backendUrl').value = APP.config.backendUrl;
  $('apiKey').value = APP.config.apiKey;
  $('testPhone').value = APP.config.testPhone;
}

function currentRouteStudents() {
  return APP.students.filter((s) => s.ruta === APP.route).sort((a, b) => Number(a.orden) - Number(b.orden));
}

function currentStudent() {
  return currentRouteStudents()[APP.currentIndex] || null;
}

function renderAll() {
  $('appStatus').textContent = 'Listo';
  $('routeTitle').textContent = APP.route;
  $('routeSelect').value = APP.route;
  refreshTargets();
  renderHero();
  renderOrder();
  renderStudents();
  renderQueue();
  renderLogs();
}

function renderHero() {
  const current = currentStudent();
  const pending = currentRouteStudents().slice(APP.currentIndex).length;
  $('currentStudentName').textContent = current ? current.nombre : 'Ruta terminada';
  $('currentStudentInfo').textContent = current ? `${current.barrio} · ${normalizePhone(current.telefono)}` : 'Sin pendientes';
  $('pendingCount').textContent = String(pending);
  $('modeLabel').textContent = APP.config.sendMode === 'business' ? 'Business' : APP.config.sendMode === 'demo' ? 'Demo' : 'WhatsApp';
  $('businessState').textContent = APP.config.sendMode === 'business' ? 'Listo para backend' : APP.config.sendMode === 'demo' ? 'Solo simulación' : 'Abrir app';
}

function renderOrder() {
  const current = currentStudent();
  $('orderList').innerHTML = currentRouteStudents().map((s) => {
    const done = Number(s.orden) < Number(current?.orden || 999999);
    return `
      <article class="list-item ${current && s.id === current.id ? 'current' : ''}">
        <div class="list-top">
          <div>
            <strong>${s.orden}. ${escapeHtml(s.nombre)}</strong>
            <div class="meta">Acudiente: ${escapeHtml(s.acudiente)}<br>Barrio: ${escapeHtml(s.barrio)}<br>Tel: ${normalizePhone(s.telefono)}</div>
          </div>
          <span class="badge ${done ? 'done' : 'pending'}">${done ? 'recogido' : 'pendiente'}</span>
        </div>
        <div class="action-row">
          <button class="small-btn" onclick="editStudent('${s.id}')">Editar</button>
          <button class="small-btn" onclick="quickQueue('${s.id}','cerca')">Avisar</button>
          <button class="small-btn danger" onclick="deleteStudent('${s.id}')">Borrar</button>
        </div>
      </article>`;
  }).join('') || '<div class="list-item">No hay estudiantes en esta ruta.</div>';
}

function renderStudents() {
  $('studentsList').innerHTML = [...APP.students].sort((a, b) => a.ruta.localeCompare(b.ruta) || Number(a.orden) - Number(b.orden)).map((s) => `
    <article class="list-item">
      <div class="list-top">
        <div>
          <strong>${escapeHtml(s.nombre)}</strong>
          <div class="meta">${escapeHtml(s.ruta)} · orden ${s.orden}<br>${escapeHtml(s.barrio)} · ${normalizePhone(s.telefono)}</div>
        </div>
        <span class="badge queue">${escapeHtml(s.acudiente)}</span>
      </div>
    </article>`).join('');
}

function renderQueue() {
  const pending = APP.queue.filter((item) => item.status !== 'enviado').length;
  $('queueCount').textContent = `${pending} pendientes`;
  $('queueList').innerHTML = APP.queue.map((item, index) => `
    <article class="list-item">
      <div class="list-top">
        <div>
          <strong>${escapeHtml(item.title)}</strong>
          <div class="meta">${escapeHtml(item.phone)}<br>${escapeHtml(item.body)}</div>
        </div>
        <span class="badge queue">${escapeHtml(item.status)}</span>
      </div>
      <div class="action-row">
        <button class="small-btn" onclick="sendQueueItem(${index})">Enviar</button>
        <button class="small-btn danger" onclick="removeQueueItem(${index})">Quitar</button>
      </div>
    </article>`).join('') || '<div class="list-item">No hay mensajes en la bandeja.</div>';
}

function renderLogs() {
  $('logBox').textContent = APP.logs.slice(-40).reverse().join('\n') || 'Sin eventos todavía.';
}

function log(text) {
  APP.logs.push(`[${new Date().toLocaleTimeString('es-CO')}] ${text}`);
  renderLogs();
}

function switchTab(tab) {
  document.querySelectorAll('.tab').forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tab));
  document.querySelectorAll('.panel').forEach((panel) => panel.classList.toggle('active', panel.id === `tab-${tab}`));
}

function buildContext(student, extra = '') {
  return {
    estudiante: student?.nombre || 'el estudiante',
    acudiente: student?.acudiente || 'acudiente',
    barrio: student?.barrio || 'su barrio',
    ruta: APP.route,
    minutos: 10,
    custom: extra,
    lista: RUTA_IA.routeListText(currentRouteStudents())
  };
}

function queueStudentMessage(student, type, custom = '') {
  const tone = $('messageTone').value || 'cercano';
  const body = RUTA_IA.generate(type, tone, buildContext(student, custom));
  APP.queue.push({ title: `${type} · ${student.nombre}`, phone: normalizePhone(student.telefono), body, status: 'pendiente' });
  persistQueue();
  renderQueue();
  log(`Se puso en bandeja un mensaje para ${student.nombre}.`);
}

function queueCurrent(type) {
  const student = currentStudent();
  if (!student) return log('No hay estudiante actual.');
  queueStudentMessage(student, type, $('customMessage').value.trim());
}

function queueCurrentBarrio() {
  const student = currentStudent();
  if (!student) return log('No hay estudiante actual.');
  const sameBarrio = currentRouteStudents().filter((s) => s.barrio === student.barrio);
  sameBarrio.forEach((s) => queueStudentMessage(s, 'barrio'));
}

function queueRouteReady() {
  currentRouteStudents().forEach((s) => queueStudentMessage(s, 'alistamiento'));
}

function queueSchoolArrival() {
  currentRouteStudents().forEach((s) => queueStudentMessage(s, 'llegada_colegio'));
}

function generateMessagePreview() {
  const target = $('messageTarget').value;
  const type = $('messageType').value;
  const tone = $('messageTone').value;
  const custom = $('customMessage').value.trim();
  if (target === 'route') {
    const first = currentRouteStudents()[0];
    $('messagePreview').value = RUTA_IA.generate(type, tone, buildContext(first, custom));
    return;
  }
  if (target === 'barrio') {
    const student = currentStudent();
    $('messagePreview').value = RUTA_IA.generate(type, tone, buildContext(student, custom));
    return;
  }
  const [, id] = target.split(':');
  const student = APP.students.find((s) => s.id === id) || currentStudent();
  $('messagePreview').value = RUTA_IA.generate(type, tone, buildContext(student, custom));
}

function queueManualMessage() {
  const target = $('messageTarget').value;
  const type = $('messageType').value;
  const custom = $('customMessage').value.trim();
  if (target === 'route') {
    currentRouteStudents().forEach((s) => queueStudentMessage(s, type, custom));
    return;
  }
  if (target === 'barrio') {
    return queueCurrentBarrio();
  }
  const [, id] = target.split(':');
  const student = APP.students.find((s) => s.id === id);
  if (student) queueStudentMessage(student, type, custom);
}

async function sendQueueItem(index) {
  const item = APP.queue[index];
  if (!item) return;
  item.status = 'enviando';
  renderQueue();
  try {
    await deliverMessage(item.phone, item.body);
    item.status = 'enviado';
    log(`Mensaje enviado a ${item.phone}.`);
  } catch (error) {
    item.status = 'error';
    log(`Error enviando a ${item.phone}: ${error.message}`);
  }
  persistQueue();
  renderQueue();
}

async function sendNextQueueItem() {
  const nextIndex = APP.queue.findIndex((item) => item.status === 'pendiente' || item.status === 'error');
  if (nextIndex === -1) return log('No hay mensajes pendientes.');
  await sendQueueItem(nextIndex);
}

async function sendAllQueue() {
  for (let i = 0; i < APP.queue.length; i += 1) {
    if (APP.queue[i].status === 'pendiente' || APP.queue[i].status === 'error') {
      await sendQueueItem(i);
    }
  }
}

function removeQueueItem(index) {
  APP.queue.splice(index, 1);
  persistQueue();
  renderQueue();
}

async function deliverMessage(phone, body) {
  const digits = normalizePhone(phone);
  if (!digits) throw new Error('Número inválido.');

  if (APP.config.sendMode === 'demo') {
    await new Promise((r) => setTimeout(r, 150));
    return { ok: true };
  }

  if (APP.config.sendMode === 'open_whatsapp') {
    const encoded = encodeURIComponent(body);
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const url = isMobile ? `https://wa.me/${digits}?text=${encoded}` : `https://web.whatsapp.com/send?phone=${digits}&text=${encoded}`;
    window.open(url, '_blank', 'noopener');
    return { ok: true };
  }

  const base = (APP.config.backendUrl || '').trim().replace(/\/$/, '');
  if (!base) throw new Error('Falta URL del backend.');
  const response = await fetch(`${base}/send`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': APP.config.apiKey || ''
    },
    body: JSON.stringify({ telefono: digits, mensaje: body })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok === false) throw new Error(data.error || 'El backend no respondió bien.');
  return data;
}

function normalizePhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('57') && digits.length === 12) return digits;
  if (digits.length === 10) return `57${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `57${digits.slice(1)}`;
  return digits;
}

function startRoute() {
  APP.currentIndex = 0;
  renderAll();
  log(`Ruta iniciada: ${APP.route}.`);
}

function markStudentBoarded() {
  const student = currentStudent();
  if (!student) return log('No hay más estudiantes pendientes.');
  queueStudentMessage(student, 'subio');
  APP.currentIndex += 1;
  renderAll();
  log(`Se marcó recogido a ${student.nombre}.`);
}

function askIA() {
  $('iaAnswer').textContent = RUTA_IA.ask($('iaQuestion').value, {
    pending: currentRouteStudents().slice(APP.currentIndex).length,
    current: currentStudent()?.nombre || 'sin iniciar'
  });
}

function clearForm() {
  $('studentId').value = '';
  $('studentName').value = '';
  $('studentGuardian').value = '';
  $('studentPhone').value = '';
  $('studentBarrio').value = '';
  $('studentOrder').value = '';
  $('studentLat').value = '';
  $('studentLng').value = '';
  $('studentRoute').value = APP.route;
}

function saveStudent(event) {
  event.preventDefault();
  const id = $('studentId').value || `st-${Date.now()}`;
  const record = {
    id,
    nombre: $('studentName').value.trim(),
    acudiente: $('studentGuardian').value.trim(),
    telefono: normalizePhone($('studentPhone').value),
    ruta: $('studentRoute').value,
    barrio: $('studentBarrio').value.trim(),
    orden: Number($('studentOrder').value),
    lat: Number($('studentLat').value) || null,
    lng: Number($('studentLng').value) || null
  };
  const index = APP.students.findIndex((s) => s.id === id);
  if (index >= 0) APP.students[index] = record; else APP.students.push(record);
  persistStudents();
  clearForm();
  renderAll();
  log(`Estudiante guardado: ${record.nombre}.`);
}

function editStudent(id) {
  const s = APP.students.find((item) => item.id === id);
  if (!s) return;
  $('studentId').value = s.id;
  $('studentName').value = s.nombre;
  $('studentGuardian').value = s.acudiente;
  $('studentPhone').value = normalizePhone(s.telefono);
  $('studentRoute').value = s.ruta;
  $('studentBarrio').value = s.barrio;
  $('studentOrder').value = s.orden;
  $('studentLat').value = s.lat ?? '';
  $('studentLng').value = s.lng ?? '';
  switchTab('estudiantes');
}
window.editStudent = editStudent;

function deleteStudent(id) {
  APP.students = APP.students.filter((s) => s.id !== id);
  persistStudents();
  renderAll();
  log('Estudiante eliminado.');
}
window.deleteStudent = deleteStudent;

function quickQueue(id, type) {
  const student = APP.students.find((s) => s.id === id);
  if (student) queueStudentMessage(student, type);
}
window.quickQueue = quickQueue;

function saveConfig() {
  APP.config.sendMode = $('sendMode').value;
  APP.config.backendUrl = $('backendUrl').value.trim();
  APP.config.apiKey = $('apiKey').value.trim();
  APP.config.testPhone = $('testPhone').value.trim() || '3154137032';
  persistConfig();
  renderHero();
  log(`Configuración guardada. Modo: ${APP.config.sendMode}. Número de prueba: ${normalizePhone(APP.config.testPhone)}.`);
}

async function testBackend() {
  const base = $('backendUrl').value.trim().replace(/\/$/, '');
  if (!base) return log('Primero escribe la URL del backend.');
  try {
    const response = await fetch(`${base}/health`, { headers: { 'x-api-key': $('apiKey').value.trim() } });
    const data = await response.json();
    $('businessState').textContent = data.ok ? 'Conectado' : 'Sin conexión';
    log(data.ok ? 'Backend conectado correctamente.' : `Backend respondió: ${data.error || data.mode || 'sin detalle'}`);
  } catch (error) {
    $('businessState').textContent = 'Sin conexión';
    log(`No fue posible conectar con el backend: ${error.message}`);
  }
}

async function sendTestMessage() {
  saveConfig();
  const phone = normalizePhone(APP.config.testPhone);
  const message = `Prueba de WhatsApp Business desde Ruta Escolar. Número detectado: ${phone}.`;
  APP.queue.push({ title: 'Prueba WhatsApp', phone, body: message, status: 'pendiente' });
  persistQueue();
  renderQueue();
  await sendNextQueueItem();
}

function loadSampleConfig() {
  $('testPhone').value = '3154137032';
  $('sendMode').value = 'business';
  log('Se cargó el número de prueba 3154137032.');
}

function activateGPS() {
  if (!navigator.geolocation) return log('Este celular no soporta geolocalización.');
  if (APP.watchId) navigator.geolocation.clearWatch(APP.watchId);
  APP.watchId = navigator.geolocation.watchPosition((position) => {
    APP.location = { lat: position.coords.latitude, lng: position.coords.longitude };
    $('gpsStatus').textContent = 'GPS activo';
    $('gpsDetails').textContent = `Lat ${APP.location.lat.toFixed(5)} · Lng ${APP.location.lng.toFixed(5)}`;
    const nearest = nearestStudent(APP.location.lat, APP.location.lng);
    $('gpsBarrio').textContent = `Barrio detectado: ${nearest ? nearest.barrio : 'sin referencia'}`;
  }, (error) => {
    log(`Error de GPS: ${error.message}`);
  }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 });
}

function nearestStudent(lat, lng) {
  const withCoords = APP.students.filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lng));
  if (!withCoords.length) return null;
  return withCoords.map((s) => ({ student: s, distance: haversine(lat, lng, s.lat, s.lng) })).sort((a, b) => a.distance - b.distance)[0].student;
}

function haversine(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => deg * Math.PI / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function escapeHtml(text) {
  return String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

window.sendQueueItem = sendQueueItem;
window.removeQueueItem = removeQueueItem;

init();
