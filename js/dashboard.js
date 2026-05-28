// dashboard.js
// Lógica del panel principal: navegación, carga de datos, modales.
// SOLO se carga en dashboard.html (nunca junto a auth.js).
// Todas las funciones son defensivas: comprueban elementos antes de usarlos.

const API_URL = 'http://localhost:8000';

// Horarios y ubicaciones HARDCODEADOS — la API no tiene estos campos.
// (Esto está documentado en la presentación del TFG.)
const HORARIOS = {
  'yoga':     { dia: 'Lunes',     hora: '09:00', sala: 'Sala zen',         ubicacion: 'Planta baja norte' },
  'spinning': { dia: 'Martes',    hora: '18:30', sala: 'Sala cardio',      ubicacion: 'Planta 1 sur' },
  'boxeo':    { dia: 'Miércoles', hora: '20:00', sala: 'Sala de combate',  ubicacion: 'Sótano este' },
  'pilates':  { dia: 'Jueves',    hora: '10:00', sala: 'Sala principal',   ubicacion: 'Planta baja sur' },
  'crossfit': { dia: 'Viernes',   hora: '07:00', sala: 'Zona functional',  ubicacion: 'Planta 1 norte' },
  'natacion': { dia: 'Sábado',    hora: '11:00', sala: 'Piscina cubierta', ubicacion: 'Edificio anexo' }
};
const DIAS = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];

// Si una clase no está mapeada, asignamos un horario coherente por id.
function getHorario(nombre, id) {
  const key = String(nombre || '').toLowerCase().replace(/[^a-z]/g, '');
  if (HORARIOS[key]) return HORARIOS[key];
  return {
    dia: DIAS[id % DIAS.length],
    hora: '17:00',
    sala: 'Sala polivalente',
    ubicacion: 'Planta baja'
  };
}

// === ARRANQUE ===
document.addEventListener('DOMContentLoaded', () => {
  // Control de acceso: si no hay token guardado, vuelta al login.
  if (!localStorage.getItem('token')) {
    window.location.href = 'index.html';
    return;
  }

  initSidebar();
  initLogout();
  initModals();
  initNewClassButton();

  // Carga inicial de datos
  loadStats();
  loadClasses();          // también dispara loadSchedule al terminar
  loadMemberships();
  loadMachines();
  loadMuscles();
  loadProfile();

  // Si la URL trae #seccion (al venir desde ia.html), abrimos esa sección.
  const hash = window.location.hash.replace('#', '');
  if (hash) activateSection(hash);
});

// === SIDEBAR: navegación por DELEGACIÓN DE EVENTOS ===
// Un único listener en el padre. Aunque los .nav-item cambien, sigue funcionando.
function initSidebar() {
  const sidebar = document.querySelector('.sidebar');
  if (!sidebar) return;

  sidebar.addEventListener('click', (e) => {
    const item = e.target.closest('.nav-item[data-section]');
    if (!item) return;       // Si el click fue en un enlace externo (Asistente IA), dejamos pasar.
    e.preventDefault();
    activateSection(item.dataset.section);
  });
}

function activateSection(name) {
  // Cambia la sección visible y marca el ítem activo del sidebar.
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  const target = document.getElementById('section-' + name);
  if (target) target.classList.add('active');

  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const item = document.querySelector(`.nav-item[data-section="${name}"]`);
  if (item) item.classList.add('active');
}

// === LOGOUT ===
function initLogout() {
  const btn = document.getElementById('logoutBtn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userEmail');
    window.location.href = 'index.html';
  });
}

// === ESTADÍSTICAS ===
// Contamos los elementos devueltos por cada GET de listado.
async function loadStats() {
  const endpoints = [
    { url: '/classes/',     elId: 'stat-classes' },
    { url: '/muscles/',     elId: 'stat-muscles' },
    { url: '/users/',       elId: 'stat-users' },
    { url: '/memberships/', elId: 'stat-memberships' }
  ];
  await Promise.all(endpoints.map(async ({ url, elId }) => {
    const el = document.getElementById(elId);
    if (!el) return;
    try {
      const res = await fetch(API_URL + url);
      if (!res.ok) throw new Error();
      const data = await res.json();
      el.textContent = Array.isArray(data) ? data.length : '0';
    } catch {
      el.textContent = '—';
    }
  }));
}

// === CLASES ===
let CLASES_CACHE = [];

async function loadClasses() {
  const grid = document.getElementById('classesGrid');
  const resumen = document.getElementById('dashClasesResumen');

  try {
    const res = await fetch(API_URL + '/classes/');
    CLASES_CACHE = res.ok ? await res.json() : [];
  } catch {
    CLASES_CACHE = [];
  }

  // Si la API no devolvió clases, usamos un set coherente con el horario.
  if (!Array.isArray(CLASES_CACHE) || CLASES_CACHE.length === 0) {
    CLASES_CACHE = [
      { id: 1, name: 'Yoga' },
      { id: 2, name: 'Spinning' },
      { id: 3, name: 'Boxeo' },
      { id: 4, name: 'Pilates' },
      { id: 5, name: 'CrossFit' },
      { id: 6, name: 'Natación' }
    ];
  }

  // Grid principal de la sección "Clases"
  if (grid) {
    grid.innerHTML = CLASES_CACHE.map(cls => {
      const h = getHorario(cls.name, cls.id);
      return `
        <div class="class-card" data-id="${cls.id}">
          <h3>${cls.name}</h3>
          <div class="meta">📅 ${h.dia} · ${h.hora}h</div>
          <div class="meta">📍 ${h.ubicacion}</div>
        </div>`;
    }).join('');

    // Delegación dentro del grid
    grid.addEventListener('click', (e) => {
      const card = e.target.closest('.class-card');
      if (!card) return;
      const id = Number(card.dataset.id);
      const cls = CLASES_CACHE.find(c => c.id === id);
      if (cls) showClassDetail(cls);
    }, { once: false });
  }

  // Resumen breve en el Dashboard
  if (resumen) {
    resumen.innerHTML = CLASES_CACHE.slice(0, 4).map(cls => {
      const h = getHorario(cls.name, cls.id);
      return `
        <div class="class-card">
          <h3>${cls.name}</h3>
          <div class="meta">📅 ${h.dia} · ${h.hora}h</div>
        </div>`;
    }).join('');
  }

  // Cuando ya tenemos clases, pintamos el calendario semanal.
  loadSchedule();
}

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

// === HORARIOS (calendario semanal) ===
function loadSchedule() {
  const cal = document.getElementById('calendar');
  if (!cal) return;

  cal.innerHTML = DIAS.map(dia => {
    const eventos = CLASES_CACHE
      .map(c => ({ c, h: getHorario(c.name, c.id) }))
      .filter(x => x.h.dia === dia)
      .map(x => `
        <div class="day-event">
          <div class="name">${x.c.name}</div>
          <div class="time">${x.h.hora}h · ${x.h.sala}</div>
        </div>`)
      .join('');
    return `
      <div class="day-column">
        <h4>${dia}</h4>
        ${eventos || '<div style="color:var(--muted);font-size:12px;">Sin clases</div>'}
      </div>`;
  }).join('');
}

// === MEMBRESÍAS ===
async function loadMemberships() {
  const tbody = document.getElementById('membershipsBody');
  if (!tbody) return;
  try {
    const res = await fetch(API_URL + '/memberships/');
    const data = res.ok ? await res.json() : [];
    if (!Array.isArray(data) || data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="3" style="color:var(--muted);">No hay membresías</td></tr>';
      return;
    }
    tbody.innerHTML = data.map(m => `
      <tr>
        <td>${m.id ?? '—'}</td>
        <td>${m.name ?? m.title ?? 'Membresía'}</td>
        <td>${m.price != null ? m.price + ' €' : '—'}</td>
      </tr>`).join('');
  } catch {
    tbody.innerHTML = '<tr><td colspan="3" style="color:var(--muted);">Error de carga</td></tr>';
  }
}

// === MÁQUINAS ===
async function loadMachines() {
  const tbody = document.getElementById('machinesBody');
  if (!tbody) return;
  try {
    const res = await fetch(API_URL + '/machines/');
    const data = res.ok ? await res.json() : [];
    if (!Array.isArray(data) || data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="2" style="color:var(--muted);">Sin máquinas</td></tr>';
      return;
    }
    tbody.innerHTML = data.map(m => `<tr><td>${m.id}</td><td>${m.name ?? '—'}</td></tr>`).join('');
  } catch {
    tbody.innerHTML = '<tr><td colspan="2" style="color:var(--muted);">Error de carga</td></tr>';
  }
}

// === MÚSCULOS ===
async function loadMuscles() {
  const tbody = document.getElementById('musclesBody');
  if (!tbody) return;
  try {
    const res = await fetch(API_URL + '/muscles/');
    const data = res.ok ? await res.json() : [];
    if (!Array.isArray(data) || data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="2" style="color:var(--muted);">Sin músculos</td></tr>';
      return;
    }
    tbody.innerHTML = data.map(m => `<tr><td>${m.id}</td><td>${m.name ?? '—'}</td></tr>`).join('');
  } catch {
    tbody.innerHTML = '<tr><td colspan="2" style="color:var(--muted);">Error de carga</td></tr>';
  }
}

// === PERFIL (hardcoded porque la API no tiene /users/me) ===
function loadProfile() {
  const el = document.getElementById('profileEmail');
  if (el) el.textContent = localStorage.getItem('userEmail') || 'usuario@damfit.com';
}

// === MODALES (cierre por backdrop o botón [data-close]) ===
function initModals() {
  document.querySelectorAll('.modal-backdrop').forEach(bd => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd || e.target.matches('[data-close]')) {
        bd.classList.remove('visible');
      }
    });
  });
}

// === BOTÓN "NUEVA CLASE" + FORMULARIO ===
function initNewClassButton() {
  const btn = document.getElementById('newClassBtn');
  const backdrop = document.getElementById('newClassBackdrop');
  const form = document.getElementById('newClassForm');

  if (btn && backdrop) {
    btn.addEventListener('click', () => backdrop.classList.add('visible'));
  }
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('newClassError');
    if (errBox) errBox.classList.remove('visible');

    const name = document.getElementById('newClassName').value.trim();
    if (!name) return;

    try {
      const res = await fetch(API_URL + '/classes/', {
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
      if (errBox) {
        errBox.textContent = 'No se pudo crear la clase. Inténtalo de nuevo.';
        errBox.classList.add('visible');
      }
    }
  });
}