const API_URL = 'http://localhost:8000';

// Emails que muestran la insignia de Creador
const CREATOR_EMAILS = [
  'lopezolivajuanjo21@gmail.com'
];

// Nombres legibles para las columnas de las tablas
const KEY_TRANSLATIONS = {
  id: 'ID', name: 'Nombre', title: 'Título', type: 'Tipo', plan_type: 'Tipo de plan',
  price: 'Precio', cost: 'Coste', amount: 'Importe', duration: 'Duración',
  duration_days: 'Duración (días)', duration_months: 'Duración (meses)',
  description: 'Descripción', muscle: 'Músculo', muscles: 'Músculos', muscle_id: 'Músculo',
  muscle_group: 'Grupo muscular', category: 'Categoría', level: 'Nivel',
  created_at: 'Creado', updated_at: 'Actualizado', active: 'Activo', benefits: 'Beneficios'
};

// Peticion con token. Si caduca (401), vuelve al login
async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('token');
  const headers = { ...(options.headers || {}) };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  const res = await fetch(API_URL + path, { ...options, headers });
  if (res.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('userEmail');
    window.location.href = 'index.html';
    throw new Error('Unauthorized');
  }
  return res;
}

// Horarios y ubicaciones fijos (la API no los tiene)
const HORARIOS = {
  'yoga':     { dia: 'Lunes',     hora: '09:00', sala: 'Sala zen',         ubicacion: 'Planta baja norte' },
  'spinning': { dia: 'Martes',    hora: '18:30', sala: 'Sala cardio',      ubicacion: 'Planta 1 sur' },
  'boxeo':    { dia: 'Miércoles', hora: '20:00', sala: 'Sala de combate',  ubicacion: 'Sótano este' },
  'pilates':  { dia: 'Jueves',    hora: '10:00', sala: 'Sala principal',   ubicacion: 'Planta baja sur' },
  'crossfit': { dia: 'Viernes',   hora: '07:00', sala: 'Zona functional',  ubicacion: 'Planta 1 norte' },
  'natacion': { dia: 'Sábado',    hora: '11:00', sala: 'Piscina cubierta', ubicacion: 'Edificio anexo' }
};
const DIAS = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];

// Devuelve el horario de una clase, o uno por defecto si no esta en la lista
function getHorario(nombre, id) {
  const key = String(nombre || '').toLowerCase().replace(/[^a-z]/g, '');
  if (HORARIOS[key]) return HORARIOS[key];
  return { dia: DIAS[id % DIAS.length], hora: '17:00', sala: 'Sala polivalente', ubicacion: 'Planta baja' };
}

// Al cargar la pagina
document.addEventListener('DOMContentLoaded', () => {
  if (!localStorage.getItem('token')) {
    window.location.href = 'index.html';
    return;
  }
  initSidebar();
  initLogout();
  initModals();
  initNewClassButton();
  loadStats();
  loadClasses();
  loadMemberships();
  loadMachines();
  loadMuscles();
  loadProfile();
  const hash = window.location.hash.replace('#', '');
  if (hash) activateSection(hash);
});

// Navegacion del menu lateral
function initSidebar() {
  const sidebar = document.querySelector('.sidebar');
  if (!sidebar) return;
  sidebar.addEventListener('click', (e) => {
    const item = e.target.closest('.nav-item[data-section]');
    if (!item) return;
    e.preventDefault();
    activateSection(item.dataset.section);
  });
}

// Muestra una seccion y marca su boton como activo
function activateSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  const target = document.getElementById('section-' + name);
  if (target) target.classList.add('active');
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const item = document.querySelector(`.nav-item[data-section="${name}"]`);
  if (item) item.classList.add('active');
}

// Cerrar sesion
function initLogout() {
  const btn = document.getElementById('logoutBtn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userEmail');
    window.location.href = 'index.html';
  });
}

// Numero de elementos de cada endpoint en las tarjetas
async function loadStats() {
  const endpoints = [
    { url: '/classes/', elId: 'stat-classes' },
    { url: '/muscles/', elId: 'stat-muscles' },
    { url: '/users/', elId: 'stat-users' },
    { url: '/memberships/', elId: 'stat-memberships' }
  ];
  await Promise.all(endpoints.map(async ({ url, elId }) => {
    const el = document.getElementById(elId);
    if (!el) return;
    try {
      const res = await apiFetch(url);
      if (!res.ok) throw new Error();
      const data = await res.json();
      el.textContent = Array.isArray(data) ? data.length : '0';
    } catch {
      el.textContent = '—';
    }
  }));
}

// Crea una tabla a partir de las claves del primer objeto
function renderDynamicTable(containerId, data) {
  const container = document.getElementById(containerId);
  if (!container) return;
  if (!Array.isArray(data) || data.length === 0) {
    container.innerHTML = '<div class="table-wrapper"><div class="table-empty">No hay datos disponibles</div></div>';
    return;
  }
  // Solo campos simples y arrays, no objetos anidados
  const keys = Object.keys(data[0]).filter(k => {
    const v = data[0][k];
    if (v === null) return true;
    if (Array.isArray(v)) return true;
    return ['string', 'number', 'boolean'].includes(typeof v);
  });
  if (keys.length === 0) {
    container.innerHTML = `<div class="table-wrapper"><div class="table-empty">
      Datos sin campos simples:<br>
      <pre style="text-align:left;color:var(--text);font-size:12px;margin-top:10px;">${escapeHtml(JSON.stringify(data, null, 2))}</pre>
    </div></div>`;
    return;
  }
  const thead = keys.map(k => `<th>${translateKey(k)}</th>`).join('');
  const rows = data.map(item =>
    '<tr>' + keys.map(k => `<td>${formatValue(item[k], k)}</td>`).join('') + '</tr>'
  ).join('');
  container.innerHTML = `<div class="table-wrapper"><table>
      <thead><tr>${thead}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

// Traduce una clave a un nombre legible
function translateKey(k) {
  if (KEY_TRANSLATIONS[k]) return KEY_TRANSLATIONS[k];
  return k.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

// Da formato al valor de una celda
function formatValue(v, key) {
  if (v === null || v === undefined || v === '') return '—';
  if (Array.isArray(v)) {
    if (v.length === 0) return '—';
    if (typeof v[0] === 'object' && v[0] !== null) {
      const names = v.map(x => x.name || x.title || x.id).filter(Boolean);
      return names.length ? names.join(', ') : `${v.length} elementos`;
    }
    return v.join(', ');
  }
  if (typeof v === 'object') return '—';
  if (typeof v === 'boolean') return v ? 'Sí' : 'No';
  if (typeof v === 'number' && /price|cost|amount|precio/i.test(key)) return v + ' €';
  return String(v);
}

// Escapa caracteres para no romper el html
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

// Guarda las clases para reutilizarlas
let CLASES_CACHE = [];

// Carga las clases y pinta las tarjetas
async function loadClasses() {
  const grid = document.getElementById('classesGrid');
  const resumen = document.getElementById('dashClasesResumen');
  try {
    const res = await apiFetch('/classes/');
    CLASES_CACHE = res.ok ? await res.json() : [];
  } catch { CLASES_CACHE = []; }
  // Datos de ejemplo si la API no devuelve nada
  if (!Array.isArray(CLASES_CACHE) || CLASES_CACHE.length === 0) {
    CLASES_CACHE = [
      { id: 1, name: 'Yoga' }, { id: 2, name: 'Spinning' }, { id: 3, name: 'Boxeo' },
      { id: 4, name: 'Pilates' }, { id: 5, name: 'CrossFit' }, { id: 6, name: 'Natación' }
    ];
  }
  if (grid) {
    grid.innerHTML = CLASES_CACHE.map(cls => {
      const h = getHorario(cls.name, cls.id);
      return `<div class="class-card" data-id="${cls.id}">
          <h3>${cls.name}</h3>
          <div class="meta">📅 ${h.dia} · ${h.hora}h</div>
          <div class="meta">📍 ${h.ubicacion}</div>
        </div>`;
    }).join('');
    // Click en una tarjeta abre su detalle
    grid.addEventListener('click', (e) => {
      const card = e.target.closest('.class-card');
      if (!card) return;
      const cls = CLASES_CACHE.find(c => c.id === Number(card.dataset.id));
      if (cls) showClassDetail(cls);
    });
  }
  // Resumen corto en el Panel
  if (resumen) {
    resumen.innerHTML = CLASES_CACHE.slice(0, 4).map(cls => {
      const h = getHorario(cls.name, cls.id);
      return `<div class="class-card"><h3>${cls.name}</h3>
          <div class="meta">📅 ${h.dia} · ${h.hora}h</div></div>`;
    }).join('');
  }
  loadSchedule();
}

// Rellena el modal con los datos de la clase
function showClassDetail(cls) {
  const h = getHorario(cls.name, cls.id);
  const modal = document.getElementById('classModal');
  const backdrop = document.getElementById('classModalBackdrop');
  if (!modal || !backdrop) return;
  modal.querySelector('[data-field="name"]').textContent = cls.name;
  modal.querySelector('[data-field="dia"]').textContent = h.dia;
  modal.querySelector('[data-field="hora"]').textContent = h.hora + 'h';
  modal.querySelector('[data-field="sala"]').textContent = h.sala;
  modal.querySelector('[data-field="ubicacion"]').textContent = h.ubicacion;
  backdrop.classList.add('visible');
}

// Pinta el calendario semanal con las clases
function loadSchedule() {
  const cal = document.getElementById('calendar');
  if (!cal) return;
  cal.innerHTML = DIAS.map(dia => {
    const eventos = CLASES_CACHE
      .map(c => ({ c, h: getHorario(c.name, c.id) }))
      .filter(x => x.h.dia === dia)
      .map(x => `<div class="day-event"><div class="name">${x.c.name}</div>
          <div class="time">${x.h.hora}h · ${x.h.sala}</div></div>`)
      .join('');
    return `<div class="day-column"><h4>${dia}</h4>
        ${eventos || '<div style="color:var(--muted);font-size:12px;">Sin clases</div>'}</div>`;
  }).join('');
}

// Carga las tablas
async function loadMemberships() { await loadDynamic('/memberships/', 'membershipsTable'); }
async function loadMachines()    { await loadDynamic('/machines/',    'machinesTable'); }
async function loadMuscles()     { await loadDynamic('/muscles/',     'musclesTable'); }

// Pide los datos y los pinta, o muestra el error si falla
async function loadDynamic(endpoint, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  try {
    const res = await apiFetch(endpoint);
    if (!res.ok) {
      const txt = await res.text();
      container.innerHTML = `<div class="table-wrapper"><div class="table-empty">
        <strong style="color:var(--error);">Error ${res.status}</strong> en ${endpoint}<br>
        <small style="display:block;margin-top:8px;">${escapeHtml(txt.slice(0, 300))}</small>
      </div></div>`;
      return;
    }
    const data = await res.json();
    renderDynamicTable(containerId, data);
  } catch (err) {
    container.innerHTML = `<div class="table-wrapper"><div class="table-empty">
      <strong style="color:var(--error);">Error de red (posible CORS)</strong><br>
      <small style="display:block;margin-top:8px;">${escapeHtml(err.message || 'desconocido')}</small>
    </div></div>`;
  }
}

// Datos del perfil y la insignia
async function loadProfile() {
  const email = (localStorage.getItem('userEmail') || '').toLowerCase();
  const emailEl = document.getElementById('profileEmail');
  const nameEl = document.getElementById('profileName');
  const membershipEl = document.getElementById('profileMembership');
  if (emailEl) emailEl.textContent = email || '—';
  // Buscamos el nombre real del usuario en la api
  let userName = 'Usuario DAMFit';
  try {
    const res = await apiFetch('/users/');
    if (res.ok) {
      const users = await res.json();
      const me = users.find(u => (u.email || '').toLowerCase() === email);
      if (me && me.name) userName = me.name;
    }
  } catch {}
  if (nameEl) nameEl.textContent = userName;
  // Insignia segun si es creador
  if (membershipEl) {
    const isCreator = CREATOR_EMAILS.map(e => e.toLowerCase()).includes(email);
    membershipEl.innerHTML = isCreator
      ? '<span class="badge badge-creator">Creador</span>'
      : '<span class="badge">Premium</span>';
  }
}

// Cierra los modales al pulsar fuera o en cerrar
function initModals() {
  document.querySelectorAll('.modal-backdrop').forEach(bd => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd || e.target.matches('[data-close]')) bd.classList.remove('visible');
    });
  });
}

// Boton y formulario de nueva clase
function initNewClassButton() {
  const btn = document.getElementById('newClassBtn');
  const backdrop = document.getElementById('newClassBackdrop');
  const form = document.getElementById('newClassForm');
  if (btn && backdrop) btn.addEventListener('click', () => backdrop.classList.add('visible'));
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('newClassError');
    if (errBox) errBox.classList.remove('visible');
    const name = document.getElementById('newClassName').value.trim();
    if (!name) return;
    try {
      const res = await apiFetch('/classes/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, machines: [] })
      });
      if (!res.ok) throw new Error();
      backdrop.classList.remove('visible');
      form.reset();
      await loadClasses();
      loadStats();
    } catch {
      if (errBox) { errBox.textContent = 'No se pudo crear la clase.'; errBox.classList.add('visible'); }
    }
  });
}